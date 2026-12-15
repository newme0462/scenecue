import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";
import { getValidatedPaystackSecret, paystackRequest } from "@/lib/paystack";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: NextRequest) {
  try {
    const customer = await getCurrentCustomer();
    if (!customer || !customer.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const reference = typeof body?.reference === "string" ? body.reference.trim() : "";
    if (!reference) {
      return NextResponse.json({ error: "Payment reference is required." }, { status: 400 });
    }

    const admin = createAdminClient();
    const paystack = getValidatedPaystackSecret();
    if (!admin || !paystack.ok) {
      return NextResponse.json({ error: "Service unavailable." }, { status: 500 });
    }

    const { data: purchase } = await admin
      .from("agent_skill_purchases")
      .select("*")
      .eq("paystack_reference", reference)
      .eq("user_id", customer.id)
      .maybeSingle();

    if (!purchase) {
      return NextResponse.json({ error: "Purchase record not found." }, { status: 404 });
    }

    if (purchase.payment_status === "paid") {
      return NextResponse.json({ verified: true, already_paid: true, skillId: purchase.skill_id });
    }

    const verifyRes = await paystackRequest(`/transaction/verify/${encodeURIComponent(reference)}`, {
      method: "GET",
      secret: paystack.secret,
    });

    if (!verifyRes.ok || verifyRes.data?.status !== "success") {
      return NextResponse.json({ error: "Payment not verified as successful." }, { status: 402 });
    }

    const tx = verifyRes.data;
    if (tx.currency !== "NGN" || Number(tx.amount) < Number(purchase.amount_kobo)) {
      return NextResponse.json({ error: "Payment amount or currency mismatch." }, { status: 400 });
    }

    const nowIso = new Date().toISOString();
    const { data: updated } = await admin
      .from("agent_skill_purchases")
      .update({
        payment_status: "paid",
        paid_at: tx.paid_at || nowIso,
        granted_at: nowIso,
        updated_at: nowIso,
      })
      .eq("id", purchase.id)
      .neq("payment_status", "paid")
      .select()
      .maybeSingle();

    return NextResponse.json({
      verified: true,
      fulfilled: Boolean(updated),
      skillId: purchase.skill_id,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Verification failed" }, { status: 500 });
  }
}
