import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createServerSupabase } from "@/lib/supabase/server";
import { CUSTOMER_COOKIE_NAME } from "@/lib/customer-session";
import { generateExpiringDownloadToken } from "@/lib/tokens";
import { getPromptCharacterSheet, getPromptContent } from "@/lib/data";
import { getBaseUrl } from "@/lib/urls";
import { syncCustomerPurchasesAndEntitlements } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // Customers must be authenticated via Google Auth
    if (!user || !user.email) {
      return NextResponse.json({
        authenticated: false,
        user: null,
        email: null,
        purchasedSlugs: [],
        purchases: [],
        receipts: [],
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
      return NextResponse.json(
        { error: "Database client unavailable" },
        { status: 500 }
      );
    }

    // 1. Automatically recognize and associate any previous guest purchases matching this Google email
    await syncCustomerPurchasesAndEntitlements(userId, verifiedEmail);

    // 2. Query all paid purchases belonging to this customer (by user_id OR buyer_email)
    let rawPurchases: any[] = [];

    try {
      const { data, error } = await adminClient
        .from("purchases")
        .select("*, prompts(*)")
        .or(`user_id.eq.${userId},buyer_email.eq.${verifiedEmail}`)
        .eq("payment_status", "paid")
        .order("created_at", { ascending: false });

      if (!error && data) {
        rawPurchases = data;
      }
    } catch (_) {}

    // Fallback: Check purchases table by buyer_email if or-query had issue
    if (rawPurchases.length === 0) {
      const { data, error } = await adminClient
        .from("purchases")
        .select("*, prompts(*)")
        .eq("buyer_email", verifiedEmail)
        .eq("payment_status", "paid")
        .order("created_at", { ascending: false });

      if (!error && data) {
        rawPurchases = data;
      }
    }

    // 3. Distinct de-duplication: Group by prompt_id so each purchased prompt appears ONCE in library
    const uniquePromptsMap = new Map<string, any>();
    const baseUrl = getBaseUrl(req);

    for (const purchase of rawPurchases || []) {
      const prompt = Array.isArray(purchase.prompts) ? purchase.prompts[0] : purchase.prompts;
      const promptId = prompt?.id || purchase.prompt_id;
      const promptSlug = prompt?.slug || purchase.prompt_slug;

      if (!promptId || !promptSlug || uniquePromptsMap.has(promptId)) {
        continue;
      }

      // Generate fresh download token
      const { token, expiresAt } = generateExpiringDownloadToken({
        slug: promptSlug,
        email: verifiedEmail,
        reference: purchase.paystack_reference || purchase.id,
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
        title: prompt?.title || "Purchased Prompt",
        category: prompt?.category || "Animation",
        modelName: prompt?.model_name || "Seedance 2.5",
        thumbnailUrl: prompt?.thumbnail_url || null,
        previewVideoUrl: prompt?.preview_video_url || null,
        paidAt: purchase.paid_at || purchase.created_at,
        reference: purchase.paystack_reference,
        downloadUrl,
        hasCharacterSheet,
        characterSheetDownloadUrl,
        promptContent: content || "",
        expiresAt: expiresAt.toISOString(),
      });
    }

    const purchasesList = Array.from(uniquePromptsMap.values());
    const purchasedSlugs = purchasesList.map((p) => p.slug);

    // 4. Keep payment transaction receipts separate from unique prompt entitlements
    const receipts = (rawPurchases || []).map((p) => {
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

    return NextResponse.json({
      authenticated: true,
      user: userProfile,
      email: verifiedEmail,
      purchasedSlugs,
      purchases: purchasesList,
      receipts,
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

    // Sign out / Clear session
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
    return NextResponse.json(
      { error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
