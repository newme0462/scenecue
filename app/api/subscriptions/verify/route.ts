import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";
import { getValidatedPaystackSecret, paystackRequest } from "@/lib/paystack";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUserActiveSubscription, getUserWalletSummary } from "@/lib/wallet";

function addBillingPeriod(startDate: Date, interval: string): Date {
  const end = new Date(startDate.getTime());
  if (interval === "annual") {
    end.setFullYear(end.getFullYear() + 1);
  } else {
    end.setMonth(end.getMonth() + 1);
  }
  return end;
}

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
      return NextResponse.json(
        { error: verifyRes.message || "Subscription payment verification failed on Paystack.", verified: false },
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
    const currency = tx.currency || "NGN";
    const metadata = tx.metadata || {};

    if (currency !== "NGN") {
      return NextResponse.json({ error: `Unexpected currency ${currency}. Expected NGN.` }, { status: 400 });
    }

    const { data: subRow } = await admin
      .from("customer_subscriptions")
      .select("*")
      .eq("initial_reference", reference)
      .maybeSingle();

    const targetUserId = subRow?.user_id || metadata.user_id || customer?.id;
    const planId = subRow?.plan_id || metadata.plan_id || "pro_monthly";

    if (!targetUserId) {
      return NextResponse.json({ error: "Could not resolve customer account for subscription." }, { status: 400 });
    }

    if (customer?.id && customer.id !== targetUserId) {
      return NextResponse.json({ error: "Unauthorized: Subscription belongs to another account." }, { status: 403 });
    }

    const { data: plan } = await admin
      .from("membership_plans")
      .select("*")
      .eq("id", planId)
      .maybeSingle();

    if (!plan || paidAmountKobo < Number(plan.price_kobo)) {
      return NextResponse.json({ error: "Subscription payment amount did not match plan price." }, { status: 400 });
    }

    // Check if this billing period was already fulfilled (idempotency)
    const { data: existingPeriod } = await admin
      .from("subscription_billing_periods")
      .select("id, credits_allocated")
      .eq("paystack_reference", reference)
      .maybeSingle();

    if (existingPeriod) {
      const [subscription, wallet] = await Promise.all([
        getUserActiveSubscription(targetUserId),
        getUserWalletSummary(targetUserId),
      ]);
      return NextResponse.json({
        success: true,
        verified: true,
        alreadyFulfilled: true,
        creditsAdded: existingPeriod.credits_allocated,
        subscription,
        wallet,
      });
    }

    const paidAt = tx.paid_at ? new Date(tx.paid_at) : new Date();
    const periodEnd = addBillingPeriod(paidAt, plan.billing_interval);
    const nowIso = new Date().toISOString();

    // Update or create customer_subscriptions row
    let subscriptionId = subRow?.id;
    const subUpdate = {
      status: "active",
      paystack_customer_code: tx.customer?.customer_code || null,
      paystack_authorization_code: tx.authorization?.authorization_code || null,
      current_period_start: paidAt.toISOString(),
      current_period_end: periodEnd.toISOString(),
      cancel_at_period_end: false,
      updated_at: nowIso,
    };

    if (subscriptionId) {
      await admin.from("customer_subscriptions").update(subUpdate).eq("id", subscriptionId);
    } else {
      const { data: insertedSub } = await admin
        .from("customer_subscriptions")
        .insert({
          user_id: targetUserId,
          plan_id: plan.id,
          buyer_email: (tx.customer?.email || metadata.customer_email || customer?.email || "").toLowerCase(),
          initial_reference: reference,
          ...subUpdate,
        })
        .select("id")
        .single();
      subscriptionId = insertedSub?.id;
    }

    // Also try fetching Paystack subscription code for this customer + plan if not yet populated by webhook
    if (subscriptionId && plan.paystack_plan_code && tx.customer?.id) {
      try {
        const listSubs = await paystackRequest(
          `/subscription?customer=${encodeURIComponent(tx.customer.id)}&plan=${encodeURIComponent(plan.paystack_plan_code)}`,
          { method: "GET", secret: paystack.secret }
        );
        const matchSub = Array.isArray(listSubs.data) ? listSubs.data[0] : null;
        if (matchSub?.subscription_code) {
          await admin
            .from("customer_subscriptions")
            .update({
              paystack_subscription_code: matchSub.subscription_code,
              paystack_email_token: matchSub.email_token || null,
              current_period_end: matchSub.next_payment_date || periodEnd.toISOString(),
            })
            .eq("id", subscriptionId);
        }
      } catch (_) {}
    }

    // Insert billing period with unique paystack_reference guard
    const { data: insertedPeriod, error: periodErr } = await admin
      .from("subscription_billing_periods")
      .insert({
        subscription_id: subscriptionId,
        user_id: targetUserId,
        paystack_reference: reference,
        amount_kobo: paidAmountKobo,
        credits_allocated: plan.monthly_credits,
        period_start: paidAt.toISOString(),
        period_end: periodEnd.toISOString(),
        status: "paid",
      })
      .select("id")
      .maybeSingle();

    if (!periodErr && insertedPeriod?.id && plan.monthly_credits > 0) {
      await admin.rpc("grant_credit_allocation", {
        p_user_id: targetUserId,
        p_source: "subscription",
        p_credits: plan.monthly_credits,
        p_expires_at: periodEnd.toISOString(),
        p_entry_type: "subscription_allocation",
        p_reference: reference,
        p_reason: `${plan.name} monthly credit allocation (${plan.monthly_credits} credits)`,
        p_subscription_id: subscriptionId,
        p_billing_period_id: insertedPeriod.id,
      });
    }

    const [subscription, wallet] = await Promise.all([
      getUserActiveSubscription(targetUserId),
      getUserWalletSummary(targetUserId),
    ]);

    return NextResponse.json({
      success: true,
      verified: true,
      creditsAdded: plan.monthly_credits,
      subscription,
      wallet,
    });
  } catch (err: any) {
    console.error("Subscription verify error:", err);
    return NextResponse.json(
      { error: err?.message || "Internal server error verifying subscription" },
      { status: 500 }
    );
  }
}
