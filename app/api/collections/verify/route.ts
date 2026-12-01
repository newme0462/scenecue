import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";
import { getValidatedPaystackSecret, paystackRequest } from "@/lib/paystack";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const reference = searchParams.get("reference")?.trim();

    if (!reference) {
      return NextResponse.json({ error: "Transaction reference is required." }, { status: 400 });
    }

    const paystack = getValidatedPaystackSecret();
    if (!paystack.ok) {
      return NextResponse.json({ error: paystack.error }, { status: 500 });
    }

    const admin = createAdminClient();
    if (!admin) {
      return NextResponse.json({ error: "Database unavailable." }, { status: 500 });
    }

    const customer = await getCurrentCustomer();

    const verifyRes = await paystackRequest(`/transaction/verify/${encodeURIComponent(reference)}`, {
      method: "GET",
      secret: paystack.secret,
    });

    if (!verifyRes.ok || verifyRes.data?.status !== "success") {
      return NextResponse.json({ error: "Collection payment verification failed.", verified: false }, { status: 400 });
    }

    const tx = verifyRes.data;
    const paidAmountKobo = Number(tx.amount);
    const metadata = tx.metadata || {};

    const { data: order } = await admin
      .from("collection_purchases")
      .select("*")
      .eq("paystack_reference", reference)
      .maybeSingle();

    const userId = order?.user_id || metadata.user_id || customer?.id;
    const collectionId = order?.collection_id || metadata.collection_id;
    const buyerEmail = (order?.buyer_email || tx.customer?.email || metadata.customer_email || customer?.email || "").toLowerCase();

    if (!userId || !collectionId) {
      return NextResponse.json({ error: "Missing collection order metadata." }, { status: 400 });
    }

    if (customer?.id && customer.id !== userId) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 403 });
    }

    const expectedAmountKobo = order?.amount_kobo || Number(metadata.expected_amount_kobo || 0);
    if (expectedAmountKobo > 0 && paidAmountKobo < expectedAmountKobo) {
      return NextResponse.json({ error: "Payment underpaid for collection." }, { status: 400 });
    }

    if (order?.payment_status === "paid") {
      return NextResponse.json({ success: true, verified: true, alreadyFulfilled: true, collectionId });
    }

    const nowIso = new Date().toISOString();
    if (order) {
      await admin
        .from("collection_purchases")
        .update({ payment_status: "paid", paid_at: tx.paid_at || nowIso })
        .eq("id", order.id);
    } else {
      await admin.from("collection_purchases").insert({
        user_id: userId,
        collection_id: collectionId,
        buyer_email: buyerEmail,
        payment_method: "paystack",
        paystack_reference: reference,
        amount_kobo: paidAmountKobo,
        credits_spent: 0,
        payment_status: "paid",
        paid_at: tx.paid_at || nowIso,
      });
    }

    const { data: items } = await admin
      .from("collection_items")
      .select("prompt_id")
      .eq("collection_id", collectionId);

    if (items && items.length > 0) {
      await admin.from("customer_entitlements").upsert(
        items.map((it: any) => ({
          user_id: userId,
          prompt_id: it.prompt_id,
          buyer_email: buyerEmail,
          origin_reference: reference,
          unlock_source: "collection",
          credits_spent: 0,
          collection_id: collectionId,
          granted_at: nowIso,
        })),
        { onConflict: "user_id,prompt_id" }
      );
    }

    return NextResponse.json({ success: true, verified: true, collectionId, reference });
  } catch (err: any) {
    console.error("Collection verify error:", err);
    return NextResponse.json({ error: err?.message || "Internal server error" }, { status: 500 });
  }
}
