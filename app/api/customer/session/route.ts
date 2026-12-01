import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createServerSupabase } from "@/lib/supabase/server";
import { CUSTOMER_COOKIE_NAME } from "@/lib/customer-session";
import { generateExpiringDownloadToken } from "@/lib/tokens";
import { getPromptCharacterSheet, getPromptContent } from "@/lib/data";
import { getBaseUrl } from "@/lib/urls";
import { syncCustomerPurchasesAndEntitlements } from "@/lib/auth";
import {
  getMembershipPlans,
  getPricingSettings,
  getUserActiveSubscription,
  getUserWalletSummary,
} from "@/lib/wallet";

export async function GET(req: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const [pricingSettings, membershipPlans] = await Promise.all([
      getPricingSettings(),
      getMembershipPlans(false),
    ]);

    if (!user || !user.email) {
      return NextResponse.json({
        authenticated: false,
        user: null,
        email: null,
        purchasedSlugs: [],
        purchases: [],
        receipts: [],
        wallet: null,
        subscription: null,
        creditLedger: [],
        transactions: [],
        ownedCollectionIds: [],
        pricingSettings,
        membershipPlans,
      });
    }

    const verifiedEmail = user.email.toLowerCase().trim();
    const userId = user.id;

    const userProfile = {
      id: user.id,
      email: verifiedEmail,
      name:
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        verifiedEmail.split("@")[0],
      avatarUrl:
        user.user_metadata?.avatar_url ||
        user.user_metadata?.picture ||
        null,
      provider: user.app_metadata?.provider || "google",
    };

    const adminClient = createAdminClient();
    if (!adminClient) {
      return NextResponse.json({ error: "Database client unavailable" }, { status: 500 });
    }

    // 1. Sync any legacy guest purchases matching verified Google email
    await syncCustomerPurchasesAndEntitlements(userId, verifiedEmail);

    // 2. Fetch wallet, subscription, entitlements, purchases, credit orders, billing periods, ledger, collections
    const [
      wallet,
      subscription,
      entitlementsRes,
      purchasesRes,
      creditOrdersRes,
      subPeriodsRes,
      collectionPurchasesRes,
      ledgerRes,
    ] = await Promise.all([
      getUserWalletSummary(userId),
      getUserActiveSubscription(userId),
      adminClient
        .from("customer_entitlements")
        .select("*, prompts(*)")
        .eq("user_id", userId)
        .order("granted_at", { ascending: false }),
      adminClient
        .from("purchases")
        .select("*, prompts(*)")
        .or(`user_id.eq.${userId},buyer_email.eq.${verifiedEmail}`)
        .eq("payment_status", "paid")
        .order("created_at", { ascending: false }),
      adminClient
        .from("credit_purchase_orders")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
      adminClient
        .from("subscription_billing_periods")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
      adminClient
        .from("collection_purchases")
        .select("*, prompt_collections(name, slug)")
        .eq("user_id", userId)
        .eq("payment_status", "paid")
        .order("created_at", { ascending: false }),
      adminClient
        .from("credit_ledger")
        .select("*, prompts(title, slug), prompt_collections(name, slug)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(60),
    ]);

    const rawEntitlements = entitlementsRes.data || [];
    const rawPurchases = purchasesRes.data || [];

    // 3. Merge entitlements & paid purchases deduplicated by prompt_id
    const uniquePromptsMap = new Map<string, any>();
    const baseUrl = getBaseUrl(req);

    const addPromptToLibrary = async (
      prompt: any,
      promptId: string,
      promptSlug: string,
      unlockedAt: string,
      reference: string,
      unlockSource: string,
      creditsSpent: number
    ) => {
      if (!promptId || !promptSlug || uniquePromptsMap.has(promptId)) return;

      const { token, expiresAt } = generateExpiringDownloadToken({
        slug: promptSlug,
        email: verifiedEmail,
        reference: reference || promptId,
      });

      const downloadUrl = `${baseUrl}/api/download/paid?token=${encodeURIComponent(token)}`;
      const characterSheet = await getPromptCharacterSheet(promptId);
      const hasCharacterSheet = Boolean(characterSheet);
      const characterSheetDownloadUrl = hasCharacterSheet
        ? `${baseUrl}/api/download/character-sheet?token=${encodeURIComponent(token)}`
        : null;
      const content = await getPromptContent(promptId, false);

      uniquePromptsMap.set(promptId, {
        promptId,
        slug: promptSlug,
        title: prompt?.title || "Unlocked Prompt",
        category: prompt?.category || "Animation",
        modelName: prompt?.model_name || "Seedance 2.5",
        thumbnailUrl: prompt?.thumbnail_url || null,
        previewVideoUrl: prompt?.preview_video_url || null,
        paidAt: unlockedAt,
        reference,
        unlockSource,
        creditsSpent,
        downloadUrl,
        hasCharacterSheet,
        characterSheetDownloadUrl,
        promptContent: content || "",
        expiresAt: expiresAt.toISOString(),
      });
    };

    for (const ent of rawEntitlements) {
      const prompt = Array.isArray(ent.prompts) ? ent.prompts[0] : ent.prompts;
      const promptId = prompt?.id || ent.prompt_id;
      const promptSlug = prompt?.slug;
      await addPromptToLibrary(
        prompt,
        promptId,
        promptSlug,
        ent.granted_at || ent.created_at,
        ent.origin_reference || ent.id,
        ent.unlock_source || "purchase",
        Number(ent.credits_spent) || 0
      );
    }

    for (const purchase of rawPurchases) {
      const prompt = Array.isArray(purchase.prompts) ? purchase.prompts[0] : purchase.prompts;
      const promptId = prompt?.id || purchase.prompt_id;
      const promptSlug = prompt?.slug || purchase.prompt_slug;
      await addPromptToLibrary(
        prompt,
        promptId,
        promptSlug,
        purchase.paid_at || purchase.created_at,
        purchase.paystack_reference || purchase.id,
        "purchase",
        0
      );
    }

    const purchasesList = Array.from(uniquePromptsMap.values());
    const purchasedSlugs = purchasesList.map((p) => p.slug);

    // 4. Legacy receipts (for backwards compatibility)
    const receipts = rawPurchases.map((p: any) => {
      const prompt = Array.isArray(p.prompts) ? p.prompts[0] : p.prompts;
      return {
        id: p.id,
        reference: p.paystack_reference || p.reference || p.id,
        promptTitle: prompt?.title || p.prompt_slug || "Prompt Access",
        promptSlug: prompt?.slug || p.prompt_slug,
        amountKobo: p.amount_kobo,
        currency: p.currency || "NGN",
        paidAt: p.paid_at || p.created_at,
        paymentStatus: p.payment_status,
      };
    });

    // 5. Unified financial transactions list
    const transactions: any[] = [];

    for (const p of rawPurchases) {
      const prompt = Array.isArray(p.prompts) ? p.prompts[0] : p.prompts;
      transactions.push({
        id: `pur_${p.id}`,
        date: p.paid_at || p.created_at,
        type: "Prompt Purchase",
        description: prompt?.title || p.prompt_slug || "Premium Prompt",
        amountKobo: Number(p.amount_kobo) || 0,
        credits: null,
        reference: p.paystack_reference || p.id,
        status: p.payment_status || "paid",
      });
    }

    for (const co of creditOrdersRes.data || []) {
      transactions.push({
        id: `crd_${co.id}`,
        date: co.paid_at || co.created_at,
        type: "Credit Purchase",
        description: `${co.credits_quantity} SceneCue Credits${co.discount_percent > 0 ? ` (${co.discount_percent}% off)` : ""}`,
        amountKobo: Number(co.amount_kobo) || 0,
        credits: Number(co.credits_quantity) || 0,
        reference: co.paystack_reference,
        status: co.payment_status,
      });
    }

    for (const sp of subPeriodsRes.data || []) {
      transactions.push({
        id: `sub_${sp.id}`,
        date: sp.created_at,
        type: "SceneCue Pro Renewal",
        description: `Monthly subscription (${sp.credits_allocated} credits)`,
        amountKobo: Number(sp.amount_kobo) || 0,
        credits: Number(sp.credits_allocated) || 0,
        reference: sp.paystack_reference,
        status: sp.status,
      });
    }

    for (const cp of collectionPurchasesRes.data || []) {
      const col = Array.isArray(cp.prompt_collections) ? cp.prompt_collections[0] : cp.prompt_collections;
      transactions.push({
        id: `col_${cp.id}`,
        date: cp.paid_at || cp.created_at,
        type: "Collection Unlock",
        description: col?.name || "Prompt Collection",
        amountKobo: Number(cp.amount_kobo) || 0,
        credits: cp.credits_spent ? Number(cp.credits_spent) : null,
        reference: cp.paystack_reference || cp.id,
        status: cp.payment_status,
      });
    }

    transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const creditLedger = (ledgerRes.data || []).map((entry: any) => {
      const prompt = Array.isArray(entry.prompts) ? entry.prompts[0] : entry.prompts;
      const col = Array.isArray(entry.prompt_collections) ? entry.prompt_collections[0] : entry.prompt_collections;
      return {
        id: entry.id,
        entryType: entry.entry_type,
        source: entry.source,
        amount: Number(entry.amount),
        balanceAfter: Number(entry.balance_after),
        purchasedBalanceAfter: Number(entry.purchased_balance_after),
        subscriptionBalanceAfter: Number(entry.subscription_balance_after),
        promoBalanceAfter: Number(entry.promo_balance_after),
        promptTitle: prompt?.title || null,
        promptSlug: prompt?.slug || null,
        collectionName: col?.name || null,
        reference: entry.reference,
        reason: entry.reason,
        createdAt: entry.created_at,
      };
    });

    const ownedCollectionIds = (collectionPurchasesRes.data || []).map((c: any) => c.collection_id);

    return NextResponse.json({
      authenticated: true,
      user: userProfile,
      email: verifiedEmail,
      purchasedSlugs,
      purchases: purchasesList,
      receipts,
      wallet,
      subscription,
      creditLedger,
      transactions,
      ownedCollectionIds,
      pricingSettings,
      membershipPlans,
    });
  } catch (err: any) {
    console.error("Customer session GET exception:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to retrieve customer session" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { action } = body;

    if (action === "sign-out") {
      const res = NextResponse.json({ success: true, message: "Signed out successfully." });
      res.cookies.set(CUSTOMER_COOKIE_NAME, "", {
        path: "/",
        maxAge: 0,
        httpOnly: true,
      });

      try {
        const supabase = await createServerSupabase();
        await supabase.auth.signOut();
      } catch (_) {}

      return res;
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err: any) {
    console.error("Customer session POST exception:", err);
    return NextResponse.json({ error: err?.message || "Internal server error" }, { status: 500 });
  }
}
