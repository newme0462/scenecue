import type { MetadataRoute } from "next";
import { getPrompts } from "@/lib/data";
import { getPublishedAgentSkills, getPublishedAssets } from "@/lib/marketplace";
import { OFFICIAL_CANONICAL_ORIGIN } from "@/lib/urls";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [prompts, skills, assets] = await Promise.all([
    getPrompts().catch(() => []),
    getPublishedAgentSkills().catch(() => []),
    getPublishedAssets().catch(() => []),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${OFFICIAL_CANONICAL_ORIGIN}/`, changeFrequency: "daily", priority: 1.0 },
    { url: `${OFFICIAL_CANONICAL_ORIGIN}/agent-skills`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${OFFICIAL_CANONICAL_ORIGIN}/assets`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${OFFICIAL_CANONICAL_ORIGIN}/ai-tools`, changeFrequency: "weekly", priority: 0.85 },
    { url: `${OFFICIAL_CANONICAL_ORIGIN}/where-to-use`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${OFFICIAL_CANONICAL_ORIGIN}/pricing`, changeFrequency: "monthly", priority: 0.8 },
  ];

  const promptRoutes: MetadataRoute.Sitemap = prompts.map((p) => ({
    url: `${OFFICIAL_CANONICAL_ORIGIN}/prompts/${p.slug}`,
    lastModified: p.created_at ? new Date(p.created_at) : new Date(),
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const skillRoutes: MetadataRoute.Sitemap = skills.map((s) => ({
    url: `${OFFICIAL_CANONICAL_ORIGIN}/agent-skills/${s.slug}`,
    lastModified: new Date(s.updated_at || s.created_at),
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const assetRoutes: MetadataRoute.Sitemap = assets.map((a) => ({
    url: `${OFFICIAL_CANONICAL_ORIGIN}/assets/${a.slug}`,
    lastModified: new Date(a.updated_at || a.created_at),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...skillRoutes, ...assetRoutes, ...promptRoutes];
}
