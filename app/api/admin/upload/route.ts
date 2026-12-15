import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAdminUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

const ALLOWED_BUCKETS = new Set(["protected-skills", "protected-assets", "public-media"]);

export async function POST(req: NextRequest) {
  try {
    const adminUser = await getAdminUser();
    if (!adminUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const bucket = String(formData.get("bucket") || "public-media").trim();
    const folder = String(formData.get("folder") || "uploads")
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .slice(0, 40) || "uploads";

    if (!ALLOWED_BUCKETS.has(bucket)) {
      return NextResponse.json({ error: "Invalid target storage bucket." }, { status: 400 });
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const admin = createAdminClient();
    if (!admin) {
      return NextResponse.json({ error: "Storage service unavailable." }, { status: 500 });
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const uniquePrefix = crypto.randomBytes(6).toString("hex");
    const objectPath = `${folder}/${Date.now()}-${uniquePrefix}-${safeName}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadErr } = await admin.storage
      .from(bucket)
      .upload(objectPath, buffer, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });

    if (uploadErr) {
      return NextResponse.json({ error: uploadErr.message }, { status: 400 });
    }

    let publicUrl: string | null = null;
    if (bucket === "public-media") {
      const { data } = admin.storage.from(bucket).getPublicUrl(objectPath);
      publicUrl = data?.publicUrl || null;
    }

    await admin.from("admin_audit_logs").insert({
      admin_user_id: adminUser.id,
      admin_email: adminUser.email,
      action: "upload_storage_file",
      target_type: bucket,
      target_id: objectPath,
      details: { fileName: file.name, size: file.size, contentType: file.type },
    });

    return NextResponse.json({
      success: true,
      bucket,
      path: objectPath,
      publicUrl,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Upload failed" }, { status: 500 });
  }
}
