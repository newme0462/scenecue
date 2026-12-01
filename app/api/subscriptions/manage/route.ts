import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";
import { getValidatedPaystackSecret, paystackRequest } from "@/lib/paystack";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUserActiveSubscription } from "@/lib/wallet";

export async function POST(req: NextRequest) {
  try {
    const customer = await getCurrentCustomer();
    if (!customer || !customer.id) {
      return NextResponse.json({ error: "Authentication required.", require_auth: true }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const action = body?.action;

    const admin = createAdminClient();
    if (!admin) {
      return NextResponse.json({ error: "Database unavailable." }, { status: 500 });
    }

    const { data: sub } = await admin
      .from("customer_subscriptions")
      .select("*")
      .eq("user_id", customer.id)
      .in("status", ["active", "non_renewing", "attention"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!sub) {
      return NextResponse.json({ error: "No active subscription found for your account." }, { status: 404 });
    }

    const paystack = getValidatedPaystackSecret();

    if (action === "cancel") {
      // Disable recurring billing on Paystack if subscription code + token exist
      if (paystack.ok && sub.paystack_subscription_code && sub.paystack_email_token) {
        const disableRes = await paystackRequest("/subscription/disable", {
          method: "POST",
          secret: paystack.secret,
          body: {
            code: sub.paystack_subscription_code,
            token: sub.paystack_email_token,
          },
        });

        if (!disableRes.ok) {
          console.warn("Paystack subscription disable warning:", disableRes.message);
        }
      }

      // Preserve access & subscription credits through current_period_end using non_renewing status
      await admin
        .from("customer_subscriptions")
        .update({
          status: "non_renewing",
          cancel_at_period_end: true,
          cancelled_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", sub.id);

      const updated = await getUserActiveSubscription(customer.id);
      return NextResponse.json({
        success: true,
        message: "Auto-renewal cancelled. You keep Pro access and remaining monthly credits until the end of your paid billing period.",
        subscription: updated,
      });
    }

    if (action === "reactivate") {
      if (paystack.ok && sub.paystack_subscription_code && sub.paystack_email_token) {
        const enableRes = await paystackRequest("/subscription/enable", {
          method: "POST",
          secret: paystack.secret,
          body: {
            code: sub.paystack_subscription_code,
            token: sub.paystack_email_token,
          },
        });

        if (!enableRes.ok) {
          return NextResponse.json(
            { error: enableRes.message || "Could not reactivate subscription on Paystack. Please update your payment method or subscribe again." },
            { status: 400 }
          );
        }
      }

      await admin
        .from("customer_subscriptions")
        .update({
          status: "active",
          cancel_at_period_end: false,
          cancelled_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", sub.id);

      const updated = await getUserActiveSubscription(customer.id);
      return NextResponse.json({
        success: true,
        message: "SceneCue Pro auto-renewal reactivated!",
        subscription: updated,
      });
    }

    if (action === "manage_link") {
      if (!paystack.ok || !sub.paystack_subscription_code) {
        return NextResponse.json(
          { error: "Paystack self-service management link is not yet available for this subscription." },
          { status: 400 }
        );
      }

      const linkRes = await paystackRequest(
        `/subscription/${encodeURIComponent(sub.paystack_subscription_code)}/manage/link`,
        { method: "GET", secret: paystack.secret }
      );

      if (!linkRes.ok || !linkRes.data?.link) {
        return NextResponse.json(
          { error: linkRes.message || "Could not generate payment method management link." },
          { status: 400 }
        );
      }

      return NextResponse.json({
        success: true,
        manageUrl: linkRes.data.link,
      });
    }

    return NextResponse.json({ error: "Unsupported subscription management action." }, { status: 400 });
  } catch (err: any) {
    console.error("Subscription manage error:", err);
    return NextResponse.json(
      { error: err?.message || "Internal server error managing subscription" },
      { status: 500 }
    );
  }
}
