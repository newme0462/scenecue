import { NextRequest, NextResponse } from "next/server";
import { getAdminUser, isAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Admin client unavailable" }, { status: 500 });
  }

  try {
    const [themesRes, skillsRes, assetsRes, toolsRes, skillPurchasesRes, assetPurchasesRes] =
      await Promise.all([
        admin.from("seasonal_themes").select("*").order("created_at", { ascending: false }),
        admin.from("agent_skills").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
        admin.from("creative_assets").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
        admin.from("ai_tools").select("*").order("sort_order", { ascending: true }).order("name", { ascending: true }),
        admin
          .from("agent_skill_purchases")
          .select("*, agent_skills(name, slug)")
          .order("created_at", { ascending: false })
          .limit(100),
        admin
          .from("asset_purchases")
          .select("*, creative_assets(title, slug, category)")
          .order("granted_at", { ascending: false })
          .limit(100),
      ]);

    const skillPurchases = skillPurchasesRes.data || [];
    const assetPurchases = assetPurchasesRes.data || [];
    const paidSkills = skillPurchases.filter((p: any) => p.payment_status === "paid");

    const analytics = {
      skillSalesCount: paidSkills.length,
      skillRevenueKobo: paidSkills.reduce((sum: number, p: any) => sum + (Number(p.amount_kobo) || 0), 0),
      assetPurchasesCount: assetPurchases.length,
      assetCreditsSpent: assetPurchases.reduce((sum: number, p: any) => sum + (Number(p.credits_spent) || 0), 0),
      topAssets: (assetsRes.data || [])
        .slice()
        .sort((a: any, b: any) => (b.downloads_count || 0) - (a.downloads_count || 0))
        .slice(0, 5),
      topTools: (toolsRes.data || [])
        .slice()
        .sort((a: any, b: any) => (b.click_count || 0) - (a.click_count || 0))
        .slice(0, 5),
    };

    return NextResponse.json({
      seasonalThemes: themesRes.data || [],
      skills: skillsRes.data || [],
      assets: assetsRes.data || [],
      tools: toolsRes.data || [],
      skillPurchases,
      assetPurchases,
      analytics,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to load marketplace data" }, { status: 500 });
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
    const resource = String(body?.resource || "");
    const data = body?.data || {};

    if (resource === "seasonal_theme") {
      if (body?.action === "restore_default") {
        await admin.from("seasonal_themes").update({ is_active: false }).neq("slug", "");
        await admin.from("admin_audit_logs").insert({
          admin_user_id: adminUser.id,
          admin_email: adminUser.email,
          action: "restore_default_branding",
          target_type: "seasonal_themes",
          target_id: "all",
          details: {},
        });
        return NextResponse.json({ success: true });
      }

      const payload = {
        slug: slugify(data.slug || data.name || "seasonal-theme"),
        name: String(data.name || "").trim(),
        is_active: Boolean(data.is_active),
        eyebrow: String(data.eyebrow || "THE SEASON OF IMAGINATION").trim(),
        headline: String(data.headline || "").trim(),
        subtext: String(data.subtext || "").trim(),
        primary_cta_label: String(data.primary_cta_label || "Explore Animations").trim(),
        primary_cta_href: String(data.primary_cta_href || "/#browse").trim(),
        secondary_cta_label: String(data.secondary_cta_label || "Explore Agent Skills").trim(),
        secondary_cta_href: String(data.secondary_cta_href || "/agent-skills").trim(),
        hero_image_url: data.hero_image_url || null,
        logo_url: data.logo_url || null,
        enable_snowfall: Boolean(data.enable_snowfall),
        decoration_intensity: ["minimal", "subtle", "festive"].includes(data.decoration_intensity)
          ? data.decoration_intensity
          : "subtle",
        show_santa_hat: Boolean(data.show_santa_hat),
        featured_categories: Array.isArray(data.featured_categories) ? data.featured_categories : [],
        featured_tags: Array.isArray(data.featured_tags) ? data.featured_tags : [],
        timezone: "Africa/Lagos",
        starts_at: data.starts_at || null,
        expires_at: data.expires_at || null,
      };

      const res = data.id
        ? await admin.from("seasonal_themes").update(payload).eq("id", data.id).select().single()
        : await admin.from("seasonal_themes").insert(payload).select().single();

      if (res.error) return NextResponse.json({ error: res.error.message }, { status: 400 });

      await admin.from("admin_audit_logs").insert({
        admin_user_id: adminUser.id,
        admin_email: adminUser.email,
        action: data.id ? "update_seasonal_theme" : "create_seasonal_theme",
        target_type: "seasonal_themes",
        target_id: res.data.id,
        details: { name: payload.name, is_active: payload.is_active },
      });

      return NextResponse.json({ success: true, item: res.data });
    }

    if (resource === "skill") {
      const status = ["draft", "published", "archived"].includes(data.status) ? data.status : "draft";
      if (status === "published" && !data.storage_path) {
        return NextResponse.json(
          { error: "Cannot publish an Agent Skill without uploading the Skill file (SKILL.md or ZIP)." },
          { status: 400 }
        );
      }

      const payload: any = {
        slug: slugify(data.slug || data.name || ""),
        name: String(data.name || "").trim(),
        tagline: String(data.tagline || "").trim(),
        description: String(data.description || "").trim(),
        cover_image_url: data.cover_image_url || null,
        price_kobo: Math.max(0, Number(data.price_kobo) || 0),
        regular_price_kobo: data.regular_price_kobo ? Math.max(0, Number(data.regular_price_kobo)) : null,
        features: Array.isArray(data.features) ? data.features : [],
        supported_workflows: Array.isArray(data.supported_workflows) ? data.supported_workflows : [],
        compatibility: Array.isArray(data.compatibility) ? data.compatibility : [],
        usage_instructions: String(data.usage_instructions || "").trim(),
        file_format: String(data.file_format || "SKILL.md").trim(),
        current_version: String(data.current_version || "1.0.0").trim(),
        storage_bucket: "protected-skills",
        storage_path: data.storage_path || null,
        status,
        is_flagship: Boolean(data.is_flagship),
        is_featured: Boolean(data.is_featured),
      };

      const res = data.id
        ? await admin.from("agent_skills").update(payload).eq("id", data.id).select().single()
        : await admin.from("agent_skills").insert(payload).select().single();

      if (res.error) return NextResponse.json({ error: res.error.message }, { status: 400 });

      await admin.from("admin_audit_logs").insert({
        admin_user_id: adminUser.id,
        admin_email: adminUser.email,
        action: data.id ? "update_agent_skill" : "create_agent_skill",
        target_type: "agent_skills",
        target_id: res.data.id,
        details: { name: payload.name, status: payload.status, price_kobo: payload.price_kobo },
      });

      return NextResponse.json({ success: true, item: res.data });
    }

    if (resource === "asset") {
      const status = ["draft", "published", "archived"].includes(data.status) ? data.status : "draft";
      if (status === "published" && !data.storage_path) {
        return NextResponse.json(
          { error: "Cannot publish an Asset without uploading the protected original file." },
          { status: 400 }
        );
      }

      const payload: any = {
        slug: slugify(data.slug || data.title || ""),
        title: String(data.title || "").trim(),
        description: String(data.description || "").trim(),
        category: data.category || "characters",
        animation_style: String(data.animation_style || "3D Animation").trim(),
        asset_type: data.asset_type === "pack" ? "pack" : "individual",
        cover_image_url: data.cover_image_url || null,
        file_formats: Array.isArray(data.file_formats) && data.file_formats.length ? data.file_formats : ["PNG"],
        resolution: data.resolution || null,
        asset_count: Math.max(1, Number(data.asset_count) || 1),
        recommended_use_cases: Array.isArray(data.recommended_use_cases) ? data.recommended_use_cases : [],
        identity_prompt: data.identity_prompt || null,
        credit_cost: Math.max(0, Number(data.credit_cost) || 0),
        is_free: Boolean(data.is_free) || Number(data.credit_cost) === 0,
        is_featured: Boolean(data.is_featured),
        is_christmas: Boolean(data.is_christmas),
        storage_bucket: "protected-assets",
        storage_path: data.storage_path || null,
        status,
      };

      const res = data.id
        ? await admin.from("creative_assets").update(payload).eq("id", data.id).select().single()
        : await admin.from("creative_assets").insert(payload).select().single();

      if (res.error) return NextResponse.json({ error: res.error.message }, { status: 400 });

      await admin.from("admin_audit_logs").insert({
        admin_user_id: adminUser.id,
        admin_email: adminUser.email,
        action: data.id ? "update_creative_asset" : "create_creative_asset",
        target_type: "creative_assets",
        target_id: res.data.id,
        details: { title: payload.title, status: payload.status, credit_cost: payload.credit_cost },
      });

      return NextResponse.json({ success: true, item: res.data });
    }

    if (resource === "tool") {
      const payload: any = {
        slug: slugify(data.slug || data.name || ""),
        name: String(data.name || "").trim(),
        website_url: String(data.website_url || "").trim(),
        category: data.category || "AI Video Generators",
        where_to_use_category: data.where_to_use_category || null,
        short_description: String(data.short_description || "").trim(),
        logo_url: data.logo_url || null,
        fallback_initials: String(data.fallback_initials || data.name?.slice(0, 2) || "AI").toUpperCase(),
        pricing_tier: ["free", "freemium", "paid"].includes(data.pricing_tier) ? data.pricing_tier : "freemium",
        free_tier_details: String(data.free_tier_details || "").trim(),
        supported_models: Array.isArray(data.supported_models) ? data.supported_models : [],
        capabilities: Array.isArray(data.capabilities) ? data.capabilities : [],
        max_duration_seconds: data.max_duration_seconds ? Number(data.max_duration_seconds) : null,
        limitations: data.limitations || null,
        last_verified_at: data.last_verified_at || new Date().toISOString().slice(0, 10),
        show_in_where_to_use: Boolean(data.show_in_where_to_use),
        is_featured: Boolean(data.is_featured),
        is_active: data.is_active !== false,
        sort_order: Number(data.sort_order) || 0,
      };

      const res = data.id
        ? await admin.from("ai_tools").update(payload).eq("id", data.id).select().single()
        : await admin.from("ai_tools").insert(payload).select().single();

      if (res.error) return NextResponse.json({ error: res.error.message }, { status: 400 });

      await admin.from("admin_audit_logs").insert({
        admin_user_id: adminUser.id,
        admin_email: adminUser.email,
        action: data.id ? "update_ai_tool" : "create_ai_tool",
        target_type: "ai_tools",
        target_id: res.data.id,
        details: { name: payload.name, is_active: payload.is_active },
      });

      return NextResponse.json({ success: true, item: res.data });
    }

    return NextResponse.json({ error: "Unknown resource type." }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Operation failed" }, { status: 500 });
  }
}
