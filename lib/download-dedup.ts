import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "scenecue_dl_dedup";
const COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes per prompt per browser session

function parseEntries(raw: string | undefined): Array<{ id: string; ts: number }> {
  if (!raw) return [];
  const now = Date.now();
  return raw
    .split(",")
    .map((part) => {
      const [id, tsStr] = part.split(":");
      const ts = parseInt(tsStr, 10);
      return id && !isNaN(ts) && now - ts < COOLDOWN_MS ? { id, ts } : null;
    })
    .filter((x): x is { id: string; ts: number } => x !== null)
    .slice(-20);
}

/**
 * Returns true if this authorized download should increment prompts.downloads_count.
 * Ignores prefetch/preview requests and repeated downloads of the same prompt within 15 minutes.
 */
export function shouldCountDownload(req: NextRequest, promptId: string): boolean {
  const purpose = (req.headers.get("purpose") || req.headers.get("x-purpose") || "").toLowerCase();
  if (purpose === "prefetch" || purpose === "preview") {
    return false;
  }

  const entries = parseEntries(req.cookies.get(COOKIE_NAME)?.value);
  return !entries.some((e) => e.id === promptId);
}

/**
 * Records the prompt download in an HTTP-only deduplication cookie on the response.
 */
export function attachDownloadDedupCookie(res: NextResponse, req: NextRequest, promptId: string): void {
  const now = Date.now();
  const entries = parseEntries(req.cookies.get(COOKIE_NAME)?.value).filter((e) => e.id !== promptId);
  entries.push({ id: promptId, ts: now });

  const value = entries
    .slice(-20)
    .map((e) => `${e.id}:${e.ts}`)
    .join(",");

  res.cookies.set(COOKIE_NAME, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 15 * 60,
  });
}
