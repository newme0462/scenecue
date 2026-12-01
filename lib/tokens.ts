import crypto from "crypto";

const TOKEN_SECRET =
  process.env.DOWNLOAD_TOKEN_SECRET ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "prompt-library-secure-token-signing-key-2026";

export interface DownloadTokenPayload {
  slug: string;
  email: string;
  reference: string;
  expiresAt: number; // Unix timestamp in milliseconds
}

/**
 * Generate a cryptographically signed expiring token for downloading purchased prompts.
 * Defaults to 48 hours expiration.
 */
export function generateExpiringDownloadToken(
  payload: Omit<DownloadTokenPayload, "expiresAt">,
  ttlHours: number = 48
): { token: string; expiresAt: Date } {
  const expiresAtMs = Date.now() + ttlHours * 60 * 60 * 1000;
  const expiresAt = new Date(expiresAtMs);

  const data = `${payload.slug}:${payload.email.toLowerCase()}:${payload.reference}:${expiresAtMs}`;
  const hmac = crypto.createHmac("sha256", TOKEN_SECRET).update(data).digest("hex");

  // Combined token: base64(data) . hmac
  const token = `${Buffer.from(data).toString("base64url")}.${hmac}`;

  return { token, expiresAt };
}

/**
 * Verify an expiring download token.
 * Returns payload if valid and not expired; otherwise null.
 */
export function verifyExpiringDownloadToken(token: string): DownloadTokenPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;

    const [encodedData, providedHmac] = parts;
    const rawData = Buffer.from(encodedData, "base64url").toString("utf-8");

    const expectedHmac = crypto.createHmac("sha256", TOKEN_SECRET).update(rawData).digest("hex");

    // Timing-safe comparison to prevent timing attacks
    if (!crypto.timingSafeEqual(Buffer.from(providedHmac), Buffer.from(expectedHmac))) {
      return null;
    }

    const [slug, email, reference, expiresAtStr] = rawData.split(":");
    const expiresAt = parseInt(expiresAtStr, 10);

    if (isNaN(expiresAt) || Date.now() > expiresAt) {
      // Expired
      return null;
    }

    return { slug, email, reference, expiresAt };
  } catch (err) {
    console.error("Token verification failed:", err);
    return null;
  }
}
