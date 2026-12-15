import { createAdminClient } from "./supabase/admin";
import { AI_PLATFORMS } from "./platforms-data";

export interface AgentSkillExample {
  input: string;
  output: string;
}

export interface AgentSkill {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  cover_image_url: string | null;
  price_kobo: number;
  regular_price_kobo: number | null;
  currency: string;
  features: string[];
  supported_workflows: string[];
  compatibility: string[];
  preview_examples: AgentSkillExample[];
  usage_instructions: string;
  licensing_terms: string;
  file_format: string;
  current_version: string;
  status: "draft" | "published" | "archived";
  is_flagship: boolean;
  is_featured: boolean;
  sort_order: number;
  downloads_count: number;
  created_at: string;
  updated_at: string;
}

export interface AgentSkillVersion {
  id: string;
  skill_id: string;
  version: string;
  release_notes: string;
  file_format: string;
  created_at: string;
}

export type AssetCategory =
  | "characters"
  | "backgrounds"
  | "props"
  | "expressions"
  | "storyboards"
  | "objects";

export interface CreativeAsset {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: AssetCategory;
  animation_style: string;
  asset_type: "individual" | "pack";
  cover_image_url: string | null;
  preview_gallery: string[];
  included_files: { name: string; format?: string; size?: string }[];
  file_formats: string[];
  resolution: string | null;
  asset_count: number;
  recommended_use_cases: string[];
  identity_prompt: string | null;
  licensing_terms: string;
  credit_cost: number;
  is_free: boolean;
  is_featured: boolean;
  is_christmas: boolean;
  status: "draft" | "published" | "archived";
  downloads_count: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export type AIToolCategory =
  | "AI Video Generators"
  | "AI Image Generators"
  | "AI Video Upscalers"
  | "AI Voice Generators"
  | "AI Sound and Music Tools"
  | "AI Video Editors";

export interface AIToolRecord {
  id: string;
  slug: string;
  name: string;
  website_url: string;
  category: AIToolCategory;
  where_to_use_category: string | null;
  short_description: string;
  what_you_can_do: string | null;
  logo_url: string | null;
  fallback_initials: string;
  pricing_tier: "free" | "freemium" | "paid";
  free_tier_details: string;
  paid_tier_details: string | null;
  supported_models: { name: string; status?: string; notes?: string; aliases?: string[] }[];
  capabilities: string[];
  max_duration_seconds: number | null;
  limitations: string | null;
  last_verified_at: string;
  show_in_where_to_use: boolean;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
  click_count: number;
}

const PUBLIC_SKILL_COLUMNS =
  "id, slug, name, tagline, description, cover_image_url, price_kobo, regular_price_kobo, currency, features, supported_workflows, compatibility, preview_examples, usage_instructions, licensing_terms, file_format, current_version, status, is_flagship, is_featured, sort_order, downloads_count, created_at, updated_at";

const PUBLIC_ASSET_COLUMNS =
  "id, slug, title, description, category, animation_style, asset_type, cover_image_url, preview_gallery, included_files, file_formats, resolution, asset_count, recommended_use_cases, identity_prompt, licensing_terms, credit_cost, is_free, is_featured, is_christmas, status, downloads_count, sort_order, created_at, updated_at";

export async function getPublishedAgentSkills(): Promise<AgentSkill[]> {
  try {
    const admin = createAdminClient();
    if (!admin) return [];
    const { data, error } = await admin
      .from("agent_skills")
      .select(PUBLIC_SKILL_COLUMNS)
      .eq("status", "published")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error || !data) return [];
    return data as AgentSkill[];
  } catch {
    return [];
  }
}

export async function getAgentSkillBySlug(slug: string): Promise<{
  skill: AgentSkill | null;
  versions: AgentSkillVersion[];
  related: AgentSkill[];
}> {
  try {
    const admin = createAdminClient();
    if (!admin) return { skill: null, versions: [], related: [] };

    const { data: skill, error } = await admin
      .from("agent_skills")
      .select(PUBLIC_SKILL_COLUMNS)
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (error || !skill) return { skill: null, versions: [], related: [] };

    const [versionsRes, relatedRes] = await Promise.all([
      admin
        .from("agent_skill_versions")
        .select("id, skill_id, version, release_notes, file_format, created_at")
        .eq("skill_id", skill.id)
        .order("created_at", { ascending: false }),
      admin
        .from("agent_skills")
        .select(PUBLIC_SKILL_COLUMNS)
        .eq("status", "published")
        .neq("id", skill.id)
        .order("sort_order", { ascending: true })
        .limit(3),
    ]);

    return {
      skill: skill as AgentSkill,
      versions: (versionsRes.data || []) as AgentSkillVersion[],
      related: (relatedRes.data || []) as AgentSkill[],
    };
  } catch {
    return { skill: null, versions: [], related: [] };
  }
}

export async function getPublishedAssets(): Promise<CreativeAsset[]> {
  try {
    const admin = createAdminClient();
    if (!admin) return [];
    const { data, error } = await admin
      .from("creative_assets")
      .select(PUBLIC_ASSET_COLUMNS)
      .eq("status", "published")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error || !data) return [];
    return data as CreativeAsset[];
  } catch {
    return [];
  }
}

export async function getAssetBySlug(slug: string): Promise<{
  asset: CreativeAsset | null;
  related: CreativeAsset[];
}> {
  try {
    const admin = createAdminClient();
    if (!admin) return { asset: null, related: [] };

    const { data: asset, error } = await admin
      .from("creative_assets")
      .select(PUBLIC_ASSET_COLUMNS)
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (error || !asset) return { asset: null, related: [] };

    const { data: related } = await admin
      .from("creative_assets")
      .select(PUBLIC_ASSET_COLUMNS)
      .eq("status", "published")
      .eq("category", asset.category)
      .neq("id", asset.id)
      .order("sort_order", { ascending: true })
      .limit(3);

    return {
      asset: asset as CreativeAsset,
      related: (related || []) as CreativeAsset[],
    };
  } catch {
    return { asset: null, related: [] };
  }
}

export async function getUserOwnedSkillIds(userId: string): Promise<string[]> {
  try {
    const admin = createAdminClient();
    if (!admin || !userId) return [];
    const { data, error } = await admin
      .from("agent_skill_purchases")
      .select("skill_id")
      .eq("user_id", userId)
      .eq("payment_status", "paid");
    if (error || !data) return [];
    return data.map((r: any) => r.skill_id).filter(Boolean);
  } catch {
    return [];
  }
}

export async function getUserOwnedAssetIds(userId: string): Promise<string[]> {
  try {
    const admin = createAdminClient();
    if (!admin || !userId) return [];
    const { data, error } = await admin
      .from("asset_purchases")
      .select("asset_id")
      .eq("user_id", userId);
    if (error || !data) return [];
    return data.map((r: any) => r.asset_id).filter(Boolean);
  } catch {
    return [];
  }
}

function mapStaticPlatformsToAITools(): AIToolRecord[] {
  const migoo: AIToolRecord = {
    id: "migoo-ai",
    slug: "migoo-ai",
    name: "Migoo AI",
    website_url: "https://migoo.ai/",
    category: "AI Video Generators",
    where_to_use_category: "Multi-Model Aggregator",
    short_description:
      "AI video generation and storytelling platform integrating Alibaba's HappyWan long-form video model and Seedance workflows.",
    what_you_can_do:
      "Generate continuous multi-shot animated scenes up to 45 seconds using HappyWan, with multimodal referencing and prompt-based video editing.",
    logo_url: null,
    fallback_initials: "MG",
    pricing_tier: "freemium",
    free_tier_details:
      "Offers introductory free generation access / welcome credits upon account sign-in; ongoing usage may require platform credits.",
    paid_tier_details: "Paid credit packs and subscription tiers unlock higher generation volume.",
    supported_models: [
      {
        name: "HappyWan",
        status: "Confirmed on platform",
        notes: "Supports up to 45s continuous video generation with multi-shot storytelling & dialogue",
        aliases: ["HappyWan", "Wan"],
      },
      {
        name: "Seedance",
        status: "Confirmed on platform",
        notes: "Available for stylized & cinematic AI animation",
      },
    ],
    capabilities: ["Text-to-Video", "Image-to-Video", "Reference-to-Video", "Long-form 45s Generation"],
    max_duration_seconds: 45,
    limitations: "Account sign-in required. Free generation access is subject to platform welcome credit limits.",
    last_verified_at: "2026-12-14",
    show_in_where_to_use: true,
    is_featured: true,
    is_active: true,
    sort_order: 1,
    click_count: 0,
  };

  const mapped: AIToolRecord[] = AI_PLATFORMS.filter((p) => !p.isDiscoveryDirectory).map((p, idx) => ({
    id: p.id,
    slug: p.id,
    name: p.name,
    website_url: p.url,
    category: p.category === "Studio & Editor" ? "AI Video Editors" : "AI Video Generators",
    where_to_use_category: p.category,
    short_description: p.shortDescription,
    what_you_can_do: p.whatYouCanDo || null,
    logo_url: p.logoSrc,
    fallback_initials: p.fallbackInitials,
    pricing_tier: p.accessTiers.includes("free") ? (p.accessTiers.includes("paid") ? "freemium" : "free") : "paid",
    free_tier_details: p.freeTierDetails,
    paid_tier_details: p.paidTierDetails || null,
    supported_models: p.models,
    capabilities: p.generationTypes,
    max_duration_seconds: null,
    limitations: p.modelAvailabilityNotes,
    last_verified_at: p.verificationDate,
    show_in_where_to_use: true,
    is_featured: idx < 3,
    is_active: true,
    sort_order: idx + 2,
    click_count: 0,
  }));

  return [migoo, ...mapped];
}

export async function getActiveAITools(): Promise<AIToolRecord[]> {
  try {
    const admin = createAdminClient();
    if (!admin) return mapStaticPlatformsToAITools();

    const { data, error } = await admin
      .from("ai_tools")
      .select("*")
      .eq("is_active", true)
      .order("is_featured", { ascending: false })
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (error || !data || data.length === 0) {
      return mapStaticPlatformsToAITools();
    }

    return data as AIToolRecord[];
  } catch {
    return mapStaticPlatformsToAITools();
  }
}

export async function getPromptRecommendedTools(promptId: string): Promise<AIToolRecord[]> {
  try {
    const admin = createAdminClient();
    if (!admin || !promptId) return [];

    const { data, error } = await admin
      .from("prompt_tool_associations")
      .select("recommended_model, notes, sort_order, ai_tools(*)")
      .eq("prompt_id", promptId)
      .order("sort_order", { ascending: true });

    if (error || !data) return [];
    return data
      .map((row: any) => row.ai_tools)
      .filter((t: any): t is AIToolRecord => Boolean(t && t.is_active));
  } catch {
    return [];
  }
}
