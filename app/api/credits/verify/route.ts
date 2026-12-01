import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";
import { calculateCreditPurchaseQuote } from "@/lib/credits";
import { getValidatedPaystackSecret, paystackRequest } from "@/lib/paystack";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPricingSettings, getUserWalletSummary } from "@/lib/wallet";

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
      return NextResponse.json({ error: "Database service unavailable." }, { status: 500 });
    }

    const customer = await getCurrentCustomer();

    const verifyRes = await paystackRequest(`/transaction/verify/${encodeURIComponent(reference)}`, {
      method: "GET",
      secret: paystack.secret,
    });

    if (!verifyRes.ok || verifyRes.data?.status !== "success") {
      return NextResponse.json(
        { error: verifyRes.message || "Credit payment verification failed on Paystack.", verified: false },
        { status: 400 }
      );
    }

    const tx = verifyRes.data;
    if (tx.domain && tx.domain !== paystack.mode) {
      return NextResponse.json(
        { error: `Transaction mode mismatch: cannot verify a ${tx.domain} transaction in ${paystack.mode} mode.` },
        { status: 400 }
      );
    }
    const paidAmountKobo = Number(tx.amount);
    const paidCurrency = tx.currency || "NGN";

    if (paidCurrency !== "NGN") {
      return NextResponse.json(
        { error: `Unexpected currency ${paidCurrency}. Expected NGN.` },
        { status: 400 }
      );
    }

    // Load pending order if it exists
    const { data: order } = await admin
      .from("credit_purchase_orders")
      .select("*")
      .eq("paystack_reference", reference)
      .maybeSingle();

    const metadata = tx.metadata || {};
    const purpose = metadata.purpose;

    if (!order && purpose !== "credit_purchase") {
      return NextResponse.json(
        { error: "This transaction is not a valid credit purchase order." },
        { status: 400 }
      );
    }

    const targetUserId = order?.user_id || metadata.user_id || customer?.id;
    if (!targetUserId) {
      return NextResponse.json({ error: "Could not resolve customer account for credit order." }, { status: 400 });
    }

    // If a logged-in customer hits verify, verify ownership
    if (customer?.id && customer.id !== targetUserId) {
      return NextResponse.json({ error: "Unauthorized: Transaction belongs to a different account." }, { status: 403 });
    }

    const creditsQuantity = Number(order?.credits_quantity || metadata.credits_quantity);
    if (!creditsQuantity || creditsQuantity <= 0) {
      return NextResponse.json({ error: "Invalid credit quantity on transaction." }, { status: 400 });
    }

    // Independently validate expected price server-side
    const settings = await getPricingSettings();
    const serverQuote = calculateCreditPurchaseQuote(creditsQuantity, settings);
    const expectedAmountKobo = order?.amount_kobo || serverQuote.totalKobo;

    if (!serverQuote.valid || paidAmountKobo < expectedAmountKobo) {
      return NextResponse.json(
        { error: "Payment amount does not match the required credit package total." },
        { status: 400 }
      );
    }

    // Idempotent fulfillment: atomically mark order paid & fulfilled once
    if (order?.fulfilled_at && order?.payment_status === "paid") {
      const wallet = await getUserWalletSummary(targetUserId);
      return NextResponse.json({
        success: true,
        verified: true,
        alreadyFulfilled: true,
        creditsAdded: creditsQuantity,
        reference,
        wallet,
      });
    }

    const nowIso = new Date().toISOString();
    let shouldGrant = false;

    if (order) {
      const { data: updatedOrder } = await admin
        .from("credit_purchase_orders")
        .update({
          payment_status: "paid",
          paid_at: tx.paid_at || nowIso,
          fulfilled_at: nowIso,
          updated_at: nowIso,
        })
        .eq("id", order.id)
        .is("fulfilled_at", null)
        .select("id")
        .maybeSingle();

      shouldGrant = Boolean(updatedOrder?.id);
    } else {
      const { data: insertedOrder } = await admin
        .from("credit_purchase_orders")
        .insert({
          user_id: targetUserId,
          buyer_email: (tx.customer?.email || metadata.customer_email || customer?.email || "").toLowerCase(),
          credits_quantity: creditsQuantity,
          unit_price_kobo: serverQuote.unitPriceKobo,
          discount_percent: serverQuote.discountPercent,
          amount_kobo: paidAmountKobo,
          currency: "NGN",
          paystack_reference: reference,
          payment_status: "paid",
          paid_at: tx.paid_at || nowIso,
          fulfilled_at: nowIso,
        })
        .select("id")
        .maybeSingle();

      shouldGrant = Boolean(insertedOrder?.id);
    }

    if (shouldGrant) {
      const { error: grantErr } = await admin.rpc("grant_credit_allocation", {
        p_user_id: targetUserId,
        p_source: "purchased",
        p_credits: creditsQuantity,
        p_expires_at: null,
        p_entry_type: "credit_purchase",
        p_reference: reference,
        p_reason: `Purchased ${creditsQuantity} SceneCue credits (₦${(paidAmountKobo / 100).toLocaleString()})`,
      });

      if (grantErr) {
        console.error("Failed to grant purchased credits:", grantErr);
        return NextResponse.json({ error: "Payment verified, but wallet crediting failed. Contact support." }, { status: 500 });
      }
    }

    const wallet = await getUserWalletSummary(targetUserId);

    return NextResponse.json({
      success: true,
      verified: true,
      creditsAdded: creditsQuantity,
      reference,
      wallet,
    });
  } catch (err: any) {
    console.error("Credit verify error:", err);
    return NextResponse.json(
      { error: err?.message || "Internal server error during credit verification" },
      { status: 500 }
    );
  }
}
