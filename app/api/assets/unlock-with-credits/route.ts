import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUserWalletSummary } from "@/lib/wallet";

export async function POST(req: NextRequest) {
  try {
    const customer = await getCurrentCustomer();
    if (!customer || !customer.id) {
      return NextResponse.json(
        { error: "Please sign in with Google to unlock assets.", require_auth: true },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const assetId = typeof body?.assetId === "string" ? body.assetId.trim() : "";
    if (!assetId) {
      return NextResponse.json({ error: "Asset ID is required." }, { status: 400 });
    }

    const admin = createAdminClient();
    if (!admin) {
      return NextResponse.json({ error: "Database service unavailable." }, { status: 500 });
    }

    const { data: asset, error: assetErr } = await admin
      .from("creative_assets")
      .select("id, title, credit_cost, is_free, status")
      .eq("id", assetId)
      .eq("status", "published")
      .maybeSingle();

    if (assetErr || !asset) {
      return NextResponse.json({ error: "Asset not found." }, { status: 404 });
    }

    if (asset.is_free || asset.credit_cost === 0) {
      const { data: existing } = await admin
        .from("asset_purchases")
        .select("id")
        .eq("user_id", customer.id)
        .eq("asset_id", asset.id)
        .maybeSingle();

      if (existing) {
        return NextResponse.json({ already_owned: true, error: "You already own this asset!" }, { status: 409 });
      }

      const ref = `AST_FREE_${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
      await admin.from("asset_purchases").insert({
        user_id: customer.id,
        asset_id: asset.id,
        buyer_email: customer.email,
        origin_reference: ref,
        credits_spent: 0,
        unlock_source: "free",
        granted_at: new Date().toISOString(),
      });

      const wallet = await getUserWalletSummary(customer.id);
      return NextResponse.json({ success: true, reference: ref, creditsSpent: 0, wallet });
    }

    // Atomic credit deduction & entitlement grant
    const { data: rpcResult, error: rpcErr } = await admin.rpc("spend_credits_for_asset", {
      p_user_id: customer.id,
      p_user_email: customer.email,
      p_asset_id: asset.id,
      p_credit_cost: asset.credit_cost,
    });

    if (rpcErr) {
      return NextResponse.json({ error: "Could not process asset unlock." }, { status: 500 });
    }

    if (!rpcResult?.ok) {
      if (rpcResult?.code === "already_owned") {
        return NextResponse.json({ already_owned: true, error: "You already own this asset!" }, { status: 409 });
      }
      if (rpcResult?.code === "insufficient_credits") {
        return NextResponse.json(
          {
            insufficient_credits: true,
            available: rpcResult.available,
            required: rpcResult.required,
            shortage: rpcResult.shortage,
            error: `You need ${rpcResult.shortage} more credit${rpcResult.shortage === 1 ? "" : "s"} to unlock this asset.`,
          },
          { status: 402 }
        );
      }
      return NextResponse.json({ error: rpcResult?.error || "Asset unlock failed." }, { status: 400 });
    }

    const wallet = await getUserWalletSummary(customer.id);
    return NextResponse.json({
      success: true,
      reference: rpcResult.reference,
      creditsSpent: asset.credit_cost,
      wallet,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Unexpected error" }, { status: 500 });
  }
}
