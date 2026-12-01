import crypto from "crypto";
import { cookies } from "next/headers";
import { ResponseCookie } from "next/dist/compiled/@edge-runtime/cookies";

const SESSION_SECRET =
  process.env.DOWNLOAD_TOKEN_SECRET ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "scenecue-permanent-customer-ownership-secret-2026";

export const CUSTOMER_COOKIE_NAME = "scenecue_customer_session";

// 30 days session validity
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export interface CustomerSession {
  email: string;
  verifiedAt: number;
  expiresAt: number;
}

/**
 * Generate a cryptographically signed customer session token.
 */
export function createCustomerSessionToken(email: string): string {
  const cleanEmail = email.trim().toLowerCase();
  const verifiedAt = Date.now();
  const expiresAt = verifiedAt + SESSION_TTL_MS;

  const data = `${cleanEmail}:${verifiedAt}:${expiresAt}`;
  const hmac = crypto.createHmac("sha256", SESSION_SECRET).update(data).digest("hex");

  return `${Buffer.from(data).toString("base64url")}.${hmac}`;
}

/**
 * Verify and decode a customer session token.
 * Returns decoded session if valid and unexpired; otherwise null.
 */
export function verifyCustomerSessionToken(token?: string | null): CustomerSession | null {
  if (!token) return null;

  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;

    const [encodedData, providedHmac] = parts;
    const rawData = Buffer.from(encodedData, "base64url").toString("utf-8");

    const expectedHmac = crypto.createHmac("sha256", SESSION_SECRET).update(rawData).digest("hex");

    if (
      providedHmac.length !== expectedHmac.length ||
      !crypto.timingSafeEqual(Buffer.from(providedHmac), Buffer.from(expectedHmac))
    ) {
      return null;
    }

    const [email, verifiedAtStr, expiresAtStr] = rawData.split(":");
    const verifiedAt = parseInt(verifiedAtStr, 10);
    const expiresAt = parseInt(expiresAtStr, 10);

    if (isNaN(expiresAt) || Date.now() > expiresAt) {
      return null;
    }

    return {
      email,
      verifiedAt,
      expiresAt,
    };
  } catch (err) {
    return null;
  }
}

/**
 * Read and verify customer session from incoming request cookies.
 */
export async function getVerifiedCustomerEmail(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(CUSTOMER_COOKIE_NAME)?.value;
    const session = verifyCustomerSessionToken(token);
    return session ? session.email : null;
  } catch {
    return null;
  }
}

/**
 * Helper to construct the HTTP-only cookie configuration.
 */
export function getCustomerSessionCookieConfig(token: string): {
  name: string;
  value: string;
  options: Partial<ResponseCookie>;
} {
  const isProduction = process.env.NODE_ENV === "production";
  return {
    name: CUSTOMER_COOKIE_NAME,
    value: token,
    options: {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60, // 30 days
    },
  };
}
