import { NextRequest, NextResponse } from "next/server";
import { getAdminUser, isAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPricingSettings } from "@/lib/wallet";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Admin client unavailable" }, { status: 500 });
  }

  try {
    const [settings, ordersRes, walletsRes, ledgerRes] = await Promise.all([
      getPricingSettings(),
      admin
        .from("credit_purchase_orders")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      admin
        .from("credit_wallets")
        .select("*")
        .order("updated_at", { ascending: false })
        .limit(100),
      admin
        .from("credit_ledger")
        .select("*, prompts(title, slug)")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);

    return NextResponse.json({
      pricingSettings: settings,
      creditOrders: ordersRes.data || [],
      wallets: walletsRes.data || [],
      ledger: ledgerRes.data || [],
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to load credit data" }, { status: 500 });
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
    const creditPriceKobo = Math.max(100, Number(body?.credit_price_kobo) || 10000);
    const minPurchase = Math.max(1, Number(body?.min_credit_purchase) || 5);
    const maxPurchase = Math.max(minPurchase, Number(body?.max_credit_purchase) || 5000);
    const volumeDiscounts = Array.isArray(body?.volume_discounts) ? body.volume_discounts : undefined;

    const payload: any = {
      id: "default",
      credit_price_kobo: creditPriceKobo,
      min_credit_purchase: minPurchase,
      max_credit_purchase: maxPurchase,
      updated_at: new Date().toISOString(),
    };
    if (volumeDiscounts) {
      payload.volume_discounts = volumeDiscounts;
    }

    const { data, error } = await admin
      .from("pricing_settings")
      .upsert(payload, { onConflict: "id" })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await admin.from("admin_audit_logs").insert({
      admin_user_id: adminUser.id,
      admin_email: adminUser.email,
      action: "update_pricing_settings",
      target_type: "pricing_settings",
      target_id: "default",
      details: payload,
    });

    return NextResponse.json({ success: true, pricingSettings: data });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to update settings" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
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
    let targetUserId = typeof body?.userId === "string" ? body.userId.trim() : "";
    const targetEmail = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const delta = parseInt(body?.delta, 10);
    const source = typeof body?.source === "string" ? body.source : "purchased";
    const reason = typeof body?.reason === "string" ? body.reason.trim() : "";

    if (!reason) {
      return NextResponse.json({ error: "An adjustment reason is required for the audit ledger." }, { status: 400 });
    }
    if (!delta || isNaN(delta)) {
      return NextResponse.json({ error: "A non-zero integer credit delta is required." }, { status: 400 });
    }

    if (!targetUserId && targetEmail) {
      const { data: usersData, error: listErr } = await admin.auth.admin.listUsers({ perPage: 1000 });
      if (!listErr && usersData?.users) {
        const match = usersData.users.find((u) => u.email?.toLowerCase() === targetEmail);
        if (match) targetUserId = match.id;
      }
    }

    if (!targetUserId) {
      return NextResponse.json({ error: "Could not find customer account for that email or user ID." }, { status: 404 });
    }

    const { data: rpcRes, error: rpcErr } = await admin.rpc("adjust_wallet_credits", {
      p_user_id: targetUserId,
      p_delta: delta,
      p_source: source,
      p_reason: reason,
      p_admin_id: adminUser.id,
    });

    if (rpcErr) {
      return NextResponse.json({ error: rpcErr.message || "Credit adjustment failed." }, { status: 400 });
    }

    await admin.from("admin_audit_logs").insert({
      admin_user_id: adminUser.id,
      admin_email: adminUser.email,
      action: "manual_credit_adjustment",
      target_type: "credit_wallet",
      target_id: targetUserId,
      details: { delta, source, reason, email: targetEmail || null },
    });

    return NextResponse.json({ success: true, result: rpcRes });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to adjust credits" }, { status: 500 });
  }
}
