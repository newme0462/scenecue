import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(req: NextRequest) {
  try {
    const customer = await getCurrentCustomer();
    if (!customer || !customer.id) {
      return NextResponse.json({ error: "Please sign in to download this asset." }, { status: 401 });
    }

    const assetId = req.nextUrl.searchParams.get("assetId")?.trim() || "";
    if (!assetId) {
      return NextResponse.json({ error: "Asset ID is required." }, { status: 400 });
    }

    const admin = createAdminClient();
    if (!admin) {
      return NextResponse.json({ error: "Storage service unavailable." }, { status: 500 });
    }

    const [{ data: purchase }, { data: asset }] = await Promise.all([
      admin
        .from("asset_purchases")
        .select("id")
        .eq("user_id", customer.id)
        .eq("asset_id", assetId)
        .maybeSingle(),
      admin
        .from("creative_assets")
        .select("id, title, is_free, credit_cost, status, storage_bucket, storage_path, downloads_count")
        .eq("id", assetId)
        .maybeSingle(),
    ]);

    if (!asset) {
      return NextResponse.json({ error: "Asset not found." }, { status: 404 });
    }

    const isFreePublished = asset.status === "published" && (asset.is_free || asset.credit_cost === 0);
    if (!purchase && !isFreePublished) {
      return NextResponse.json({ error: "You do not own this asset." }, { status: 403 });
    }

    if (!asset.storage_path) {
      return NextResponse.json(
        { error: "Original asset file has not been uploaded to protected storage yet." },
        { status: 404 }
      );
    }

    const bucket = asset.storage_bucket || "protected-assets";
    const { data: signed, error: signErr } = await admin.storage
      .from(bucket)
      .createSignedUrl(asset.storage_path, 120, { download: true });

    if (signErr || !signed?.signedUrl) {
      return NextResponse.json({ error: "Could not generate signed download link." }, { status: 500 });
    }

    await Promise.all([
      admin.from("product_downloads").insert({
        user_id: customer.id,
        product_type: "asset",
        product_id: asset.id,
      }),
      admin
        .from("creative_assets")
        .update({ downloads_count: (asset.downloads_count || 0) + 1 })
        .eq("id", asset.id),
    ]);

    return NextResponse.json({ downloadUrl: signed.signedUrl, expiresInSeconds: 120 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Download failed" }, { status: 500 });
  }
}
