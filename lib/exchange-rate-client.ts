"use client";

import { useEffect, useState } from "react";

// Singleton in-memory rate for the browser session
let cachedRate: number | null = null;
let fetchPromise: Promise<number | null> | null = null;

/**
 * Fetch NGN/USD exchange rate from our cached API route.
 * De-duplicates in-flight requests and caches result in memory.
 */
export async function getClientExchangeRate(): Promise<number | null> {
  if (cachedRate !== null) return cachedRate;
  if (fetchPromise) return fetchPromise;

  fetchPromise = (async () => {
    try {
      const res = await fetch("/api/exchange-rate");
      if (!res.ok) return null;
      const data = await res.json();
      if (data && data.success && typeof data.ngnPerUsd === "number" && data.ngnPerUsd > 0) {
        cachedRate = data.ngnPerUsd;
        return data.ngnPerUsd;
      }
      return null;
    } catch {
      return null;
    } finally {
      fetchPromise = null;
    }
  })();

  return fetchPromise;
}

/**
 * Calculate approximate USD price from price_kobo and NGN/USD rate.
 * Formula: USD = (price_kobo / 100) / (NGN per 1 USD)
 * Returns formatted string like "$1.12" or null if rate unavailable or free.
 */
export function formatUsdEstimate(priceKobo: number, ngnPerUsd: number | null): string | null {
  if (!ngnPerUsd || ngnPerUsd <= 0 || priceKobo <= 0) {
    return null;
  }
  const ngn = priceKobo / 100;
  const usd = ngn / ngnPerUsd;

  if (isNaN(usd) || !isFinite(usd) || usd < 0) {
    return null;
  }

  return "$" + usd.toFixed(2);
}

/**
 * React hook to access the current NGN/USD rate in client components.
 */
export function useExchangeRate() {
  const [rate, setRate] = useState<number | null>(cachedRate);
  const [loading, setLoading] = useState(cachedRate === null);

  useEffect(() => {
    if (cachedRate !== null) {
      setRate(cachedRate);
      setLoading(false);
      return;
    }

    let isMounted = true;
    getClientExchangeRate().then((r) => {
      if (isMounted) {
        setRate(r);
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  return { rate, loading };
}
