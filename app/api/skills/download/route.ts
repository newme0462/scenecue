import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(req: NextRequest) {
  try {
    const customer = await getCurrentCustomer();
    if (!customer || !customer.id) {
      return NextResponse.json({ error: "Please sign in to download your Skill." }, { status: 401 });
    }

    const skillId = req.nextUrl.searchParams.get("skillId")?.trim() || "";
    if (!skillId) {
      return NextResponse.json({ error: "Skill ID is required." }, { status: 400 });
    }

    const admin = createAdminClient();
    if (!admin) {
      return NextResponse.json({ error: "Storage service unavailable." }, { status: 500 });
    }

    // Verify ownership (remains accessible even if admin later unpublishes the skill)
    const { data: purchase } = await admin
      .from("agent_skill_purchases")
      .select("id")
      .eq("user_id", customer.id)
      .eq("skill_id", skillId)
      .eq("payment_status", "paid")
      .maybeSingle();

    if (!purchase) {
      return NextResponse.json({ error: "You do not own this Agent Skill." }, { status: 403 });
    }

    const { data: skill } = await admin
      .from("agent_skills")
      .select("id, name, storage_bucket, storage_path, downloads_count")
      .eq("id", skillId)
      .maybeSingle();

    if (!skill || !skill.storage_path) {
      return NextResponse.json(
        { error: "Skill file has not been uploaded to protected storage yet." },
        { status: 404 }
      );
    }

    const bucket = skill.storage_bucket || "protected-skills";
    const { data: signed, error: signErr } = await admin.storage
      .from(bucket)
      .createSignedUrl(skill.storage_path, 120, { download: true });

    if (signErr || !signed?.signedUrl) {
      return NextResponse.json({ error: "Could not generate signed download link." }, { status: 500 });
    }

    // Record download telemetry
    await Promise.all([
      admin.from("product_downloads").insert({
        user_id: customer.id,
        product_type: "skill",
        product_id: skill.id,
      }),
      admin
        .from("agent_skills")
        .update({ downloads_count: (skill.downloads_count || 0) + 1 })
        .eq("id", skill.id),
    ]);

    return NextResponse.json({ downloadUrl: signed.signedUrl, expiresInSeconds: 120 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Download failed" }, { status: 500 });
  }
}
