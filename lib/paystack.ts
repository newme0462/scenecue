import crypto from "crypto";

export function getValidatedPaystackSecret(): { ok: true; secret: string; mode: "test" | "live" } | { ok: false; error: string } {
  const paystackSecret = process.env.PAYSTACK_SECRET_KEY?.trim();

  if (!paystackSecret || paystackSecret === "sk_test_xxx" || paystackSecret.includes("your_secret_key")) {
    return {
      ok: false,
      error: "Paystack Secret Key is not configured on the server. Please set PAYSTACK_SECRET_KEY.",
    };
  }

  if (paystackSecret.startsWith("pk_")) {
    return {
      ok: false,
      error: "Configuration error: PAYSTACK_SECRET_KEY is currently set to a public key (pk_...). It must be a Secret Key (sk_...).",
    };
  }

  if (paystackSecret.startsWith("sk_live_")) {
    return { ok: true, secret: paystackSecret, mode: "live" };
  }

  if (paystackSecret.startsWith("sk_test_")) {
    return { ok: true, secret: paystackSecret, mode: "test" };
  }

  return {
    ok: false,
    error: "Configuration error: PAYSTACK_SECRET_KEY format unrecognized. Must start with sk_live_ or sk_test_.",
  };
}

export function verifyPaystackSignature(
  rawBody: string,
  signature: string | null | undefined,
  secret: string,
  extraSecrets: Array<string | undefined> = []
): boolean {
  if (!rawBody || !signature) return false;
  const candidates = [secret, ...extraSecrets]
    .map((s) => s?.trim())
    .filter((s): s is string => Boolean(s));

  for (const candidate of candidates) {
    try {
      const expectedSignature = crypto.createHmac("sha512", candidate).update(rawBody).digest("hex");
      const sigBuf = Buffer.from(signature.trim(), "hex");
      const expBuf = Buffer.from(expectedSignature, "hex");
      if (sigBuf.length > 0 && sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf)) {
        return true;
      }
    } catch {
      // Try next candidate secret
    }
  }
  return false;
}

export async function paystackRequest<T = any>(
  path: string,
  options: { method?: "GET" | "POST" | "PUT"; body?: Record<string, any>; secret: string }
): Promise<{ ok: boolean; status: number; data: any; message?: string }> {
  const res = await fetch(`https://api.paystack.co${path}`, {
    method: options.method || "GET",
    headers: {
      Authorization: `Bearer ${options.secret}`,
      "Content-Type": "application/json",
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    cache: "no-store",
  });

  const json = await res.json().catch(() => ({}));
  return {
    ok: res.ok && Boolean(json?.status),
    status: res.status,
    data: json?.data as T,
    message: json?.message,
  };
}
