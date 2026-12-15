import type { MetadataRoute } from "next";
import { OFFICIAL_CANONICAL_ORIGIN } from "@/lib/urls";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/agent-skills", "/assets", "/ai-tools", "/where-to-use", "/pricing", "/prompts/"],
        disallow: ["/admin", "/account", "/my-purchases", "/dashboard", "/api/", "/recovery"],
      },
    ],
    sitemap: `${OFFICIAL_CANONICAL_ORIGIN}/sitemap.xml`,
  };
}
