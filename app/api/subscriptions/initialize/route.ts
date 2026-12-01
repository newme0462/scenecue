import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";
import { getValidatedPaystackSecret, paystackRequest } from "@/lib/paystack";
import { createAdminClient } from "@/lib/supabase/admin";
import { getBaseUrl } from "@/lib/urls";
import { getUserActiveSubscription } from "@/lib/wallet";

export async function POST(req: NextRequest) {
  try {
    const customer = await getCurrentCustomer();
    if (!customer || !customer.id) {
      return NextResponse.json(
        { error: "Please sign in with Google to subscribe to SceneCue Pro.", require_auth: true },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const planId = typeof body?.planId === "string" ? body.planId.trim() : "pro_monthly";

    const existingSub = await getUserActiveSubscription(customer.id);
    if (existingSub?.hasActiveProAccess) {
      return NextResponse.json(
        {
          already_subscribed: true,
          error: "You already have an active SceneCue Pro membership.",
        },
        { status: 409 }
      );
    }

    const admin = createAdminClient();
    if (!admin) {
      return NextResponse.json({ error: "Database unavailable." }, { status: 500 });
    }

    const { data: plan, error: planErr } = await admin
      .from("membership_plans")
      .select("*")
      .eq("id", planId)
      .eq("is_active", true)
      .maybeSingle();

    if (planErr || !plan || plan.billing_interval === "free") {
      return NextResponse.json(
        { error: "The selected subscription plan is not currently available." },
        { status: 400 }
      );
    }

    const paystack = getValidatedPaystackSecret();
    if (!paystack.ok) {
      return NextResponse.json({ error: paystack.error }, { status: 500 });
    }

    // Ensure a valid Paystack Plan exists in the active Paystack mode (test/live)
    let paystackPlanCode = plan.paystack_plan_code?.trim() || "";
    if (paystackPlanCode) {
      const checkPlan = await paystackRequest(`/plan/${encodeURIComponent(paystackPlanCode)}`, {
        method: "GET",
        secret: paystack.secret,
      });
      if (!checkPlan.ok || Number(checkPlan.data?.amount) !== Number(plan.price_kobo)) {
        paystackPlanCode = "";
      }
    }

    if (!paystackPlanCode) {
      const createPlanRes = await paystackRequest("/plan", {
        method: "POST",
        secret: paystack.secret,
        body: {
          name: plan.name,
          interval: plan.billing_interval === "annual" ? "annually" : "monthly",
          amount: plan.price_kobo,
          currency: "NGN",
          description: `${plan.name} (${plan.monthly_credits} credits/month)`,
        },
      });

      if (!createPlanRes.ok || !createPlanRes.data?.plan_code) {
        return NextResponse.json(
          { error: createPlanRes.message || "Could not configure Paystack subscription plan." },
          { status: 502 }
        );
      }

      paystackPlanCode = createPlanRes.data.plan_code;
      await admin
        .from("membership_plans")
        .update({ paystack_plan_code: paystackPlanCode, updated_at: new Date().toISOString() })
        .eq("id", plan.id);
    }

    const baseUrl = getBaseUrl(req);
    const callbackUrl = `${baseUrl}/account?tab=membership&sub_payment=verify`;

    const initRes = await paystackRequest("/transaction/initialize", {
      method: "POST",
      secret: paystack.secret,
      body: {
        email: customer.email,
        amount: plan.price_kobo,
        currency: "NGN",
        plan: paystackPlanCode,
        callback_url: callbackUrl,
        metadata: {
          purpose: "subscription_initial",
          plan_id: plan.id,
          paystack_plan_code: paystackPlanCode,
          user_id: customer.id,
          customer_email: customer.email,
          custom_fields: [
            {
              display_name: "Membership Plan",
              variable_name: "membership_plan",
              value: plan.name,
            },
            {
              display_name: "Customer User ID",
              variable_name: "user_id",
              value: customer.id,
            },
          ],
        },
      },
    });

    if (!initRes.ok || !initRes.data?.authorization_url || !initRes.data?.reference) {
      return NextResponse.json(
        { error: initRes.message || "Failed to initialize Paystack subscription checkout." },
        { status: 400 }
      );
    }

    const { authorization_url, reference, access_code } = initRes.data;

    await admin.from("customer_subscriptions").insert({
      user_id: customer.id,
      plan_id: plan.id,
      buyer_email: customer.email,
      status: "pending",
      initial_reference: reference,
    });

    return NextResponse.json({
      success: true,
      authorization_url,
      reference,
      access_code,
    });
  } catch (err: any) {
    console.error("Subscription initialize error:", err);
    return NextResponse.json(
      { error: err?.message || "Internal server error initializing subscription" },
      { status: 500 }
    );
  }
}
