import { createAdminClient } from "./supabase/admin";

export type DecorationIntensity = "minimal" | "subtle" | "festive";

export interface SeasonalTheme {
  id: string;
  slug: string;
  name: string;
  is_active: boolean;
  eyebrow: string;
  headline: string;
  subtext: string;
  primary_cta_label: string;
  primary_cta_href: string;
  secondary_cta_label: string;
  secondary_cta_href: string;
  hero_image_url: string | null;
  logo_url: string | null;
  enable_snowfall: boolean;
  decoration_intensity: DecorationIntensity;
  show_santa_hat: boolean;
  featured_categories: string[];
  featured_tags: string[];
  timezone: string;
  starts_at: string | null;
  expires_at: string | null;
  updated_at?: string;
}

export const DEFAULT_BRAND_HERO = {
  eyebrow: "THE CREATIVE HUB FOR AI ANIMATION",
  headline: "Your Next Animation Starts Here.",
  subtext:
    "Discover inspiring animation ideas, expertly crafted prompts, powerful agent skills and premium creative assets to bring your imagination to life.",
  tagline: "Discover. Imagine. Animate.",
  primaryCtaLabel: "Explore Animations",
  primaryCtaHref: "/#browse",
  secondaryCtaLabel: "Explore Agent Skills",
  secondaryCtaHref: "/agent-skills",
};

/**
 * Default Christmas 2026 configuration used only as a graceful fallback
 * if the seasonal_themes table has not yet been migrated.
 * Automatically expires at 2027-01-01T00:00:00+01:00 (Africa/Lagos).
 */
export const FALLBACK_CHRISTMAS_THEME: SeasonalTheme = {
  id: "fallback-christmas-2026",
  slug: "christmas-2026",
  name: "Christmas Season 2026",
  is_active: true,
  eyebrow: "THE SEASON OF IMAGINATION",
  headline: "Bring Christmas to Life.",
  subtext:
    "Discover magical animation ideas, professional prompts and premium creative assets to make this season unforgettable.",
  primary_cta_label: "Explore Christmas Animations",
  primary_cta_href: "/#browse",
  secondary_cta_label: "Discover Agent Skills",
  secondary_cta_href: "/agent-skills",
  hero_image_url: null,
  logo_url: null,
  enable_snowfall: true,
  decoration_intensity: "subtle",
  show_santa_hat: true,
  featured_categories: ["3D Animation", "Fantasy Animation", "Cinematic Animation"],
  featured_tags: ["christmas", "santa", "holiday", "Christmas Comedy", "Santa Claus"],
  timezone: "Africa/Lagos",
  starts_at: "2026-12-01T00:00:00+01:00",
  expires_at: "2027-01-01T00:00:00+01:00",
};

export function isThemeCurrentlyScheduled(theme: Pick<SeasonalTheme, "is_active" | "starts_at" | "expires_at">, now = new Date()): boolean {
  if (!theme.is_active) return false;
  if (theme.starts_at) {
    const start = new Date(theme.starts_at);
    if (!isNaN(start.getTime()) && now < start) return false;
  }
  if (theme.expires_at) {
    const exp = new Date(theme.expires_at);
    if (!isNaN(exp.getTime()) && now >= exp) return false;
  }
  return true;
}

export async function getActiveSeasonalTheme(): Promise<SeasonalTheme | null> {
  try {
    const admin = createAdminClient();
    if (!admin) {
      return isThemeCurrentlyScheduled(FALLBACK_CHRISTMAS_THEME) ? FALLBACK_CHRISTMAS_THEME : null;
    }

    const { data, error } = await admin
      .from("seasonal_themes")
      .select("*")
      .eq("is_active", true)
      .order("updated_at", { ascending: false });

    if (error) {
      // Table may not exist yet before migration is applied
      if (error.code === "42P01" || error.message?.includes("seasonal_themes")) {
        return isThemeCurrentlyScheduled(FALLBACK_CHRISTMAS_THEME) ? FALLBACK_CHRISTMAS_THEME : null;
      }
      return null;
    }

    if (!data || data.length === 0) {
      return null;
    }

    const now = new Date();
    const active = (data as SeasonalTheme[]).find((t) => isThemeCurrentlyScheduled(t, now));
    return active || null;
  } catch {
    return null;
  }
}

export async function getAllSeasonalThemes(): Promise<SeasonalTheme[]> {
  try {
    const admin = createAdminClient();
    if (!admin) return [FALLBACK_CHRISTMAS_THEME];

    const { data, error } = await admin
      .from("seasonal_themes")
      .select("*")
      .order("created_at", { ascending: false });

    if (error || !data) return [FALLBACK_CHRISTMAS_THEME];
    return data as SeasonalTheme[];
  } catch {
    return [FALLBACK_CHRISTMAS_THEME];
  }
}
