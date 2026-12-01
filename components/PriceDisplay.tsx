"use client";

import { useMemo } from "react";
import { naira } from "@/lib/data";
import { useExchangeRate, formatUsdEstimate } from "@/lib/exchange-rate-client";

interface PriceDisplayProps {
  priceKobo: number;
  isFree?: boolean;
  variant?: "card" | "checkout" | "compact";
  className?: string;
  showDisclaimer?: boolean;
}

export default function PriceDisplay({
  priceKobo,
  isFree = false,
  variant = "card",
  className = "",
  showDisclaimer = false,
}: PriceDisplayProps) {
  const { rate } = useExchangeRate();

  const usdEstimate = useMemo(() => {
    if (isFree || priceKobo <= 0) return null;
    return formatUsdEstimate(priceKobo, rate);
  }, [priceKobo, isFree, rate]);

  const disclaimerText =
    "Approximate USD equivalent. Final conversion rate and any foreign transaction fees are determined by your card issuer or bank.";

  // If free, display standard Free badge/label
  if (isFree || priceKobo <= 0) {
    return <span className={className}>Free</span>;
  }

  // Variant: Card (Compact for PromptCard catalog view)
  if (variant === "card") {
    return (
      <div className={`min-w-0 ${className}`}>
        <span className="font-serif text-base font-semibold text-ink block truncate">
          {naira(priceKobo)}
        </span>
        {usdEstimate && (
          <span
            className="block text-[11px] text-mute font-normal truncate transition-opacity duration-300"
            title={disclaimerText}
          >
            ≈ {usdEstimate} USD
          </span>
        )}
      </div>
    );
  }

  // Variant: Checkout (Prominent for PromptCheckout detail card)
  if (variant === "checkout") {
    return (
      <div className={className}>
        <div className="flex items-baseline gap-2.5 flex-wrap">
          <p className="font-serif text-3xl font-semibold text-ink">
            {naira(priceKobo)}
          </p>
          {usdEstimate && (
            <span
              className="text-sm font-medium text-mute transition-opacity duration-300"
              title={disclaimerText}
            >
              ≈ {usdEstimate} USD
            </span>
          )}
        </div>
        {usdEstimate && (
          <p className="mt-1 text-[11px] text-mute leading-tight">
            Approximate USD equivalent.{" "}
            {showDisclaimer && (
              <span className="text-mute/80">
                Billed in NGN; your bank or card issuer determines final conversion & fees.
              </span>
            )}
          </p>
        )}
      </div>
    );
  }

  // Variant: Compact / inline
  return (
    <span className={`inline-flex items-baseline gap-1.5 ${className}`}>
      <span className="font-semibold text-ink">{naira(priceKobo)}</span>
      {usdEstimate && (
        <span
          className="text-xs text-mute font-normal"
          title={disclaimerText}
        >
          (≈ {usdEstimate} USD)
        </span>
      )}
    </span>
  );
}
