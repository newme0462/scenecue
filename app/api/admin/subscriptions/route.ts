import { NextRequest, NextResponse } from "next/server";
import { getAdminUser, isAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getMembershipPlans } from "@/lib/wallet";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Admin client unavailable" }, { status: 500 });
  }

  try {
    const [plans, subsRes, periodsRes] = await Promise.all([
      getMembershipPlans(true),
      admin
        .from("customer_subscriptions")
        .select("*, membership_plans(name, price_kobo, monthly_credits)")
        .order("created_at", { ascending: false })
        .limit(100),
      admin
        .from("subscription_billing_periods")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);

    return NextResponse.json({
      plans,
      subscriptions: subsRes.data || [],
      billingPeriods: periodsRes.data || [],
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to load subscriptions" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const adminUser = await getAdminUser();
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Admin client unavailable" }, { status: 500 });
  }

  try {
    const body = await req.json();
    const id = typeof body?.id === "string" ? body.id.trim() : "";
    if (!id) {
      return NextResponse.json({ error: "Plan ID is required." }, { status: 400 });
    }

    const updatePayload: any = {
      updated_at: new Date().toISOString(),
    };
    if (body.name !== undefined) updatePayload.name = String(body.name).trim();
    if (body.price_kobo !== undefined) updatePayload.price_kobo = Math.max(0, Number(body.price_kobo));
    if (body.monthly_credits !== undefined) updatePayload.monthly_credits = Math.max(0, Number(body.monthly_credits));
    if (Array.isArray(body.benefits)) updatePayload.benefits = body.benefits;
    if (body.is_active !== undefined) updatePayload.is_active = Boolean(body.is_active);
    if (body.paystack_plan_code !== undefined) updatePayload.paystack_plan_code = body.paystack_plan_code || null;

    const { data, error } = await admin
      .from("membership_plans")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await admin.from("admin_audit_logs").insert({
      admin_user_id: adminUser.id,
      admin_email: adminUser.email,
      action: "update_membership_plan",
      target_type: "membership_plan",
      target_id: id,
      details: updatePayload,
    });

    return NextResponse.json({ success: true, plan: data });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to update membership plan" }, { status: 500 });
  }
}
