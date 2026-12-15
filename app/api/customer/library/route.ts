import { NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  try {
    const customer = await getCurrentCustomer();
    if (!customer || !customer.id) {
      return NextResponse.json({ mySkills: [], myAssets: [] }, { status: 200 });
    }

    const admin = createAdminClient();
    if (!admin) {
      return NextResponse.json({ mySkills: [], myAssets: [] }, { status: 200 });
    }

    const [skillsRes, assetsRes] = await Promise.all([
      admin
        .from("agent_skill_purchases")
        .select(
          "id, skill_id, paystack_reference, amount_kobo, paid_at, granted_at, created_at, agent_skills(id, slug, name, tagline, cover_image_url, file_format, current_version, usage_instructions, status, updated_at)"
        )
        .eq("user_id", customer.id)
        .eq("payment_status", "paid")
        .order("created_at", { ascending: false }),
      admin
        .from("asset_purchases")
        .select(
          "id, asset_id, origin_reference, credits_spent, unlock_source, granted_at, creative_assets(id, slug, title, category, animation_style, asset_type, cover_image_url, file_formats, resolution, asset_count, status)"
        )
        .eq("user_id", customer.id)
        .order("granted_at", { ascending: false }),
    ]);

    return NextResponse.json({
      mySkills: skillsRes.error ? [] : skillsRes.data || [],
      myAssets: assetsRes.error ? [] : assetsRes.data || [],
    });
  } catch {
    return NextResponse.json({ mySkills: [], myAssets: [] }, { status: 200 });
  }
}
