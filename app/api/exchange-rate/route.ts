import { NextResponse } from "next/server";

// Fallback in-memory rate initialized to null
let memoryCachedRate: { rate: number; timestamp: number } | null = null;
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

export const revalidate = 3600; // Next.js ISR revalidation: 1 hour

export async function GET() {
  const now = Date.now();

  // 1. If we have a fresh in-memory rate within TTL, return it immediately
  if (memoryCachedRate && now - memoryCachedRate.timestamp < CACHE_TTL_MS) {
    return NextResponse.json(
      {
        success: true,
        currency: "USD",
        ngnPerUsd: memoryCachedRate.rate,
        cached: true,
        updatedAt: new Date(memoryCachedRate.timestamp).toISOString(),
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      }
    );
  }

  // 2. Attempt Primary Provider: open.er-api.com
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      next: { revalidate: 3600 },
      headers: { Accept: "application/json" },
    });

    if (res.ok) {
      const data = await res.json();
      const ngnRate = Number(data?.rates?.NGN);

      if (ngnRate && !isNaN(ngnRate) && ngnRate > 100) {
        memoryCachedRate = { rate: ngnRate, timestamp: now };
        return NextResponse.json(
          {
            success: true,
            currency: "USD",
            ngnPerUsd: ngnRate,
            source: "open.er-api.com",
            updatedAt: new Date().toISOString(),
          },
          {
            headers: {
              "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
            },
          }
        );
      }
    }
  } catch (primaryErr) {
    console.warn("Primary exchange rate fetch failed, trying secondary:", primaryErr);
  }

  // 3. Attempt Secondary Fallback Provider: api.exchangerate-api.com
  try {
    const fallbackRes = await fetch("https://api.exchangerate-api.com/v4/latest/USD", {
      next: { revalidate: 3600 },
      headers: { Accept: "application/json" },
    });

    if (fallbackRes.ok) {
      const fallbackData = await fallbackRes.json();
      const ngnRate = Number(fallbackData?.rates?.NGN);

      if (ngnRate && !isNaN(ngnRate) && ngnRate > 100) {
        memoryCachedRate = { rate: ngnRate, timestamp: now };
        return NextResponse.json(
          {
            success: true,
            currency: "USD",
            ngnPerUsd: ngnRate,
            source: "exchangerate-api.com",
            updatedAt: new Date().toISOString(),
          },
          {
            headers: {
              "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
            },
          }
        );
      }
    }
  } catch (secondaryErr) {
    console.warn("Secondary exchange rate fetch failed:", secondaryErr);
  }

  // 4. If both live fetches failed, fall back to last known in-memory rate if available
  if (memoryCachedRate) {
    return NextResponse.json(
      {
        success: true,
        currency: "USD",
        ngnPerUsd: memoryCachedRate.rate,
        stale: true,
        updatedAt: new Date(memoryCachedRate.timestamp).toISOString(),
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  }

  // 5. Complete failure: Return graceful error without crashing
  return NextResponse.json(
    {
      success: false,
      currency: "USD",
      ngnPerUsd: null,
      error: "Exchange rate temporarily unavailable",
    },
    { status: 200 }
  );
}
