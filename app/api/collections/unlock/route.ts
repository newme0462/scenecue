import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";
import { getPromptCreditCost } from "@/lib/credits";
import { getCollectionBySlug } from "@/lib/data";
import { getValidatedPaystackSecret, paystackRequest } from "@/lib/paystack";
import { createAdminClient } from "@/lib/supabase/admin";
import { getBaseUrl } from "@/lib/urls";
import { getUserActiveSubscription, getUserWalletSummary } from "@/lib/wallet";

export async function POST(req: NextRequest) {
  try {
    const customer = await getCurrentCustomer();
    if (!customer || !customer.id) {
      return NextResponse.json(
        { error: "Please sign in with Google to unlock collections.", require_auth: true },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const slug = typeof body?.slug === "string" ? body.slug.trim() : "";
    const method = body?.method as "paystack" | "credits" | "pro";

    if (!slug || !["paystack", "credits", "pro"].includes(method)) {
      return NextResponse.json({ error: "Collection slug and valid unlock method are required." }, { status: 400 });
    }

    const collection = await getCollectionBySlug(slug);
    if (!collection) {
      return NextResponse.json({ error: "Collection not found." }, { status: 404 });
    }

    const admin = createAdminClient();
    if (!admin) {
      return NextResponse.json({ error: "Database unavailable." }, { status: 500 });
    }

    // Check if user already purchased this collection
    const { data: existingColPurchase } = await admin
      .from("collection_purchases")
      .select("id")
      .eq("user_id", customer.id)
      .eq("collection_id", collection.id)
      .eq("payment_status", "paid")
      .limit(1);

    if (existingColPurchase && existingColPurchase.length > 0) {
      return NextResponse.json(
        { already_owned: true, error: "You already own this collection!" },
        { status: 409 }
      );
    }

    // Check which prompts in the collection the user already owns
    const promptIds = collection.prompts.map((p) => p.id).filter(Boolean) as string[];
    const { data: ownedEntitlements } = promptIds.length
      ? await admin
          .from("customer_entitlements")
          .select("prompt_id")
          .eq("user_id", customer.id)
          .in("prompt_id", promptIds)
      : { data: [] };

    const ownedSet = new Set((ownedEntitlements || []).map((e: any) => e.prompt_id));
    const unownedPrompts = collection.prompts.filter((p) => p.id && !ownedSet.has(p.id));

    if (collection.prompts.length > 0 && unownedPrompts.length === 0) {
      return NextResponse.json(
        { already_owned: true, error: "You already own every prompt in this collection!" },
        { status: 409 }
      );
    }

    const sub = await getUserActiveSubscription(customer.id);
    const hasPro = Boolean(sub?.hasActiveProAccess);

    if (collection.pro_exclusive && !hasPro) {
      return NextResponse.json(
        { error: "This collection is exclusive to SceneCue Pro members.", pro_required: true },
        { status: 403 }
      );
    }

    // METHOD 1: Included in SceneCue Pro
    if (method === "pro") {
      if (!collection.pro_included || !hasPro) {
        return NextResponse.json(
          { error: "This collection is not included in your current Pro plan.", pro_required: true },
          { status: 403 }
        );
      }

      const ref = `COL_PRO_${collection.slug.slice(0, 10).toUpperCase()}_${Date.now().toString(36).toUpperCase()}`;
      await admin.from("collection_purchases").insert({
        user_id: customer.id,
        collection_id: collection.id,
        buyer_email: customer.email,
        payment_method: "pro",
        paystack_reference: ref,
        amount_kobo: 0,
        credits_spent: 0,
        payment_status: "paid",
        paid_at: new Date().toISOString(),
      });

      if (unownedPrompts.length > 0) {
        await admin.from("customer_entitlements").upsert(
          unownedPrompts.map((p) => ({
            user_id: customer.id,
            prompt_id: p.id!,
            buyer_email: customer.email,
            origin_reference: ref,
            unlock_source: "collection",
            credits_spent: 0,
            collection_id: collection.id,
            granted_at: new Date().toISOString(),
          })),
          { onConflict: "user_id,prompt_id" }
        );
      }

      return NextResponse.json({
        success: true,
        method: "pro",
        reference: ref,
        unlockedCount: unownedPrompts.length,
      });
    }

    // Calculate transparent remaining-content price if user already owns some prompts
    const totalValueKobo = collection.combinedValueKobo || 1;
    const unownedValueKobo = unownedPrompts.reduce(
      (sum, p) => sum + (p.is_free ? 0 : Number(p.price_kobo) || 0),
      0
    );
    const remainingRatio =
      ownedSet.size === 0 ? 1 : Math.min(1, Math.max(0.1, unownedValueKobo / totalValueKobo));

    // METHOD 2: Unlock with SceneCue Credits
    if (method === "credits") {
      const totalCreditValue = collection.combinedCreditValue || 1;
      const unownedCreditValue = unownedPrompts.reduce((sum, p) => sum + getPromptCreditCost(p), 0);
      const creditRatio =
        ownedSet.size === 0 ? 1 : Math.min(1, Math.max(0.1, unownedCreditValue / totalCreditValue));
      const requiredCredits =
        collection.credit_price > 0
          ? Math.max(1, Math.round(collection.credit_price * creditRatio))
          : Math.max(1, unownedCreditValue);

      const { data: rpcRes, error: rpcErr } = await admin.rpc("spend_credits_for_collection", {
        p_user_id: customer.id,
        p_user_email: customer.email,
        p_collection_id: collection.id,
        p_credit_cost: requiredCredits,
      });

      if (rpcErr) {
        return NextResponse.json({ error: "Could not process collection credit unlock." }, { status: 500 });
      }

      if (!rpcRes?.ok) {
        if (rpcRes?.code === "insufficient_credits") {
          return NextResponse.json(
            {
              insufficient_credits: true,
              available: rpcRes.available,
              required: rpcRes.required,
              shortage: rpcRes.shortage,
              error: `You need ${rpcRes.shortage} more credit${rpcRes.shortage === 1 ? "" : "s"} to unlock this collection.`,
            },
            { status: 402 }
          );
        }
        return NextResponse.json({ error: rpcRes?.error || "Collection unlock failed." }, { status: 400 });
      }

      const wallet = await getUserWalletSummary(customer.id);
      return NextResponse.json({
        success: true,
        method: "credits",
        reference: rpcRes.reference,
        creditsSpent: requiredCredits,
        wallet,
      });
    }

    // METHOD 3: Pay directly via Paystack
    const payableKobo =
      collection.cash_price_kobo > 0
        ? Math.max(10000, Math.round((collection.cash_price_kobo * remainingRatio) / 100) * 100)
        : unownedValueKobo;

    if (payableKobo <= 0) {
      return NextResponse.json({ error: "This collection does not have a valid cash price." }, { status: 400 });
    }

    const paystack = getValidatedPaystackSecret();
    if (!paystack.ok) {
      return NextResponse.json({ error: paystack.error }, { status: 500 });
    }

    const baseUrl = getBaseUrl(req);
    const callbackUrl = `${baseUrl}/collections/${encodeURIComponent(collection.slug)}?collection_payment=verify`;

    const initRes = await paystackRequest("/transaction/initialize", {
      method: "POST",
      secret: paystack.secret,
      body: {
        email: customer.email,
        amount: payableKobo,
        currency: "NGN",
        callback_url: callbackUrl,
        metadata: {
          purpose: "collection_purchase",
          collection_id: collection.id,
          collection_slug: collection.slug,
          user_id: customer.id,
          customer_email: customer.email,
          expected_amount_kobo: payableKobo,
        },
      },
    });

    if (!initRes.ok || !initRes.data?.authorization_url || !initRes.data?.reference) {
      return NextResponse.json(
        { error: initRes.message || "Failed to initialize collection payment." },
        { status: 400 }
      );
    }

    await admin.from("collection_purchases").insert({
      user_id: customer.id,
      collection_id: collection.id,
      buyer_email: customer.email,
      payment_method: "paystack",
      paystack_reference: initRes.data.reference,
      amount_kobo: payableKobo,
      credits_spent: 0,
      payment_status: "pending",
    });

    return NextResponse.json({
      success: true,
      method: "paystack",
      authorization_url: initRes.data.authorization_url,
      reference: initRes.data.reference,
    });
  } catch (err: any) {
    console.error("Collection unlock error:", err);
    return NextResponse.json({ error: err?.message || "Internal server error" }, { status: 500 });
  }
}
