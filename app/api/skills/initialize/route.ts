import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";
import { getValidatedPaystackSecret, paystackRequest } from "@/lib/paystack";
import { createAdminClient } from "@/lib/supabase/admin";
import { getBaseUrl } from "@/lib/urls";

export async function POST(req: NextRequest) {
  try {
    const customer = await getCurrentCustomer();
    if (!customer || !customer.id) {
      return NextResponse.json(
        { error: "Please sign in with Google to purchase an Agent Skill.", require_auth: true },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const skillId = typeof body?.skillId === "string" ? body.skillId.trim() : "";
    if (!skillId) {
      return NextResponse.json({ error: "Skill ID is required." }, { status: 400 });
    }

    const admin = createAdminClient();
    if (!admin) {
      return NextResponse.json({ error: "Database service unavailable." }, { status: 500 });
    }

    const { data: skill, error: skillErr } = await admin
      .from("agent_skills")
      .select("id, slug, name, price_kobo, currency, status")
      .eq("id", skillId)
      .eq("status", "published")
      .maybeSingle();

    if (skillErr || !skill) {
      return NextResponse.json({ error: "Agent Skill not found or not currently published." }, { status: 404 });
    }

    // Prevent duplicate purchase
    const { data: existing } = await admin
      .from("agent_skill_purchases")
      .select("id")
      .eq("user_id", customer.id)
      .eq("skill_id", skill.id)
      .eq("payment_status", "paid")
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { already_owned: true, error: "You already own this Agent Skill." },
        { status: 409 }
      );
    }

    // Handle free skill if price_kobo === 0
    if (skill.price_kobo === 0) {
      const ref = `SKL_FREE_${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
      const nowIso = new Date().toISOString();
      await admin.from("agent_skill_purchases").insert({
        user_id: customer.id,
        skill_id: skill.id,
        buyer_email: customer.email,
        paystack_reference: ref,
        amount_kobo: 0,
        currency: "NGN",
        payment_status: "paid",
        paid_at: nowIso,
        granted_at: nowIso,
      });
      return NextResponse.json({ free_unlocked: true, reference: ref });
    }

    const paystack = getValidatedPaystackSecret();
    if (!paystack.ok) {
      return NextResponse.json({ error: paystack.error }, { status: 500 });
    }

    const reference = `SKL_${crypto.randomBytes(8).toString("hex").toUpperCase()}`;
    const baseUrl = getBaseUrl(req);
    const callbackUrl = `${baseUrl}/agent-skills/${skill.slug}?verify_ref=${encodeURIComponent(reference)}`;

    const { error: insertErr } = await admin.from("agent_skill_purchases").insert({
      user_id: customer.id,
      skill_id: skill.id,
      buyer_email: customer.email,
      paystack_reference: reference,
      amount_kobo: skill.price_kobo,
      currency: "NGN",
      payment_status: "pending",
    });

    if (insertErr) {
      return NextResponse.json({ error: "Failed to create pending purchase record." }, { status: 500 });
    }

    const initRes = await paystackRequest("/transaction/initialize", {
      method: "POST",
      secret: paystack.secret,
      body: {
        email: customer.email,
        amount: skill.price_kobo,
        currency: "NGN",
        reference,
        callback_url: callbackUrl,
        metadata: {
          purpose: "agent_skill_purchase",
          skill_id: skill.id,
          skill_slug: skill.slug,
          user_id: customer.id,
          customer_email: customer.email,
        },
      },
    });

    if (!initRes.ok || !initRes.data?.authorization_url) {
      await admin
        .from("agent_skill_purchases")
        .update({ payment_status: "failed" })
        .eq("paystack_reference", reference);
      return NextResponse.json(
        { error: initRes.message || "Paystack initialization failed." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      authorization_url: initRes.data.authorization_url,
      reference,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Unexpected checkout error" }, { status: 500 });
  }
}
