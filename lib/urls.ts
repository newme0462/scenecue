import { NextRequest } from "next/server";

/**
 * Sanitizes a post-login redirect path to strictly ensure it is a safe relative path
 * on the current host, preventing open redirect vulnerabilities.
 */
export function sanitizeNextPath(nextParam: string | null | undefined, fallback = "/account"): string {
  if (!nextParam || typeof nextParam !== "string") {
    return fallback;
  }

  let trimmed = nextParam.trim();
  if (!trimmed) {
    return fallback;
  }

  // Handle URL-encoded strings (e.g. %2Faccount or %2Fprompts%2F...)
  try {
    if (trimmed.includes("%")) {
      const decoded = decodeURIComponent(trimmed);
      if (decoded.startsWith("/")) {
        trimmed = decoded;
      }
    }
  } catch (_) {}

  // Must begin with a single slash (or hash for in-page anchors like /#browse)
  // Must NOT begin with // (protocol-relative URLs) or /\ or /%2f
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }

  // Reject paths containing protocols, control chars, or backslashes
  if (
    trimmed.includes("://") ||
    trimmed.includes("\\") ||
    trimmed.toLowerCase().includes("javascript:") ||
    trimmed.toLowerCase().includes("data:") ||
    /[\x00-\x1F\x7F]/.test(trimmed)
  ) {
    return fallback;
  }

  return trimmed;
}

/**
 * Official canonical production domain for SceneCue.
 * Configured in Vercel as NEXT_PUBLIC_SITE_URL=https://scenecue.xyz
 * Used for all public share links, Open Graph, Twitter cards, and SEO canonical links.
 */
export const OFFICIAL_CANONICAL_ORIGIN = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://scenecue.xyz"
).replace(/\/+$/, "");

/**
 * Generates an authoritative canonical URL guaranteed to use the official domain.
 * e.g. getCanonicalUrl("/prompts/my-slug") -> "https://scenecue.xyz/prompts/my-slug"
 */
export function getCanonicalUrl(path = "/"): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${OFFICIAL_CANONICAL_ORIGIN}${cleanPath}`;
}

/**
 * Generates an official public share URL for any prompt.
 * Always resolves to https://scenecue.xyz/prompts/{slug}, even when tested locally or on preview branches.
 */
export function getPromptShareUrl(slug: string): string {
  return getCanonicalUrl(`/prompts/${encodeURIComponent(slug)}`);
}

/**
 * Robust base URL resolver for SceneCue across development, Vercel preview, and production.
 * 
 * Hierarchy:
 * 1. If running in browser: window.location.origin
 * 2. If request context is provided (req): Extract dynamic host from x-forwarded-host / host headers.
 *    This ensures Preview deployments (e.g. scenecue-fqrn25izr-dickson-grafiks.vercel.app) always
 *    stay on their own preview hostname.
 * 3. If VERCEL_ENV === 'preview': Prioritize VERCEL_URL (the preview deployment URL).
 * 4. If VERCEL_ENV === 'production': Prioritize NEXT_PUBLIC_APP_URL, VERCEL_PROJECT_PRODUCTION_URL, then VERCEL_URL.
 * 5. Default fallback for local development: NEXT_PUBLIC_APP_URL or "http://localhost:3000".
 */
export function getBaseUrl(req?: NextRequest): string {
  // 1. Client-side execution in browser
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, "");
  }

  // 2. Dynamic Request Context (Highest priority on server — matches the exact host the client connected to)
  if (req) {
    // Check forwarded host (set by Vercel Edge / Reverse Proxies / Load Balancers)
    const forwardedHost = req.headers.get("x-forwarded-host")?.trim();
    const forwardedProto = req.headers.get("x-forwarded-proto")?.trim();

    if (forwardedHost) {
      const primaryHost = forwardedHost.split(",")[0].trim();
      const isLocal = primaryHost.includes("localhost") || primaryHost.includes("127.0.0.1");
      const proto = isLocal ? "http" : (forwardedProto || "https");
      return `${proto}://${primaryHost}`.replace(/\/+$/, "");
    }

    // Fallback to standard Host header on request
    const host = req.headers.get("host")?.trim();
    if (host) {
      const primaryHost = host.split(",")[0].trim();
      const isLocal = primaryHost.includes("localhost") || primaryHost.includes("127.0.0.1");
      const proto = isLocal ? "http" : "https";
      return `${proto}://${primaryHost}`.replace(/\/+$/, "");
    }

    // NextRequest nextUrl origin
    if (req.nextUrl?.origin && !req.nextUrl.origin.includes("null")) {
      return req.nextUrl.origin.replace(/\/+$/, "");
    }
  }

  // 3. Environment Variables fallback when req is not provided:
  const vercelEnv = (process.env.VERCEL_ENV || process.env.NEXT_PUBLIC_VERCEL_ENV)?.toLowerCase().trim();

  // A. Vercel Preview Deployments: ALWAYS prioritize VERCEL_URL over production URLs
  if (vercelEnv === "preview") {
    const vercelUrl =
      process.env.VERCEL_URL?.trim() ||
      process.env.NEXT_PUBLIC_VERCEL_URL?.trim() ||
      process.env.VERCEL_BRANCH_URL?.trim();
    if (vercelUrl) {
      return `https://${vercelUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
    }
  }

  // B. Vercel Production Deployments: Prioritize production domain
  if (vercelEnv === "production") {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
    if (appUrl && !appUrl.includes("localhost") && !appUrl.includes("127.0.0.1")) {
      return appUrl.replace(/\/+$/, "");
    }

    const prodUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
    if (prodUrl) {
      return `https://${prodUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
    }

    const vercelUrl = process.env.VERCEL_URL?.trim();
    if (vercelUrl) {
      return `https://${vercelUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
    }
  }

  // C. Local development / Other environments
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (appUrl && !appUrl.includes("localhost") && !appUrl.includes("127.0.0.1")) {
    if (vercelEnv !== "preview") {
      return appUrl.replace(/\/+$/, "");
    }
  }

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }

  return appUrl ? appUrl.replace(/\/+$/, "") : "http://localhost:3000";
}

/**
 * Generates the full OAuth callback redirect URL on the client,
 * incorporating the safe relative path.
 */
export function getOAuthCallbackUrl(nextPath = "/account"): string {
  const safeNext = sanitizeNextPath(nextPath, "/account");
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
  }
  return `/auth/callback?next=${encodeURIComponent(safeNext)}`;
}

/**
 * Prepares OAuth redirect URL and sets client-side cookie fallback.
 * Can be called safely from any client component initiating OAuth.
 */
export function prepareOAuthRedirect(nextPath = "/account"): string {
  const safeNext = sanitizeNextPath(nextPath, "/account");
  if (typeof document !== "undefined") {
    try {
      // Set 10-minute fallback cookie so callback route can retrieve destination
      // even if OAuth provider / proxy strips query parameters.
      document.cookie = `scenecue_auth_next=${encodeURIComponent(safeNext)}; path=/; max-age=600; SameSite=Lax`;
    } catch (_) {}
  }
  return getOAuthCallbackUrl(safeNext);
}
