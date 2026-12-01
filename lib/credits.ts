import type { Prompt } from "./data";

export interface VolumeDiscountTier {
  min: number;
  max: number | null;
  unit_price_kobo: number;
  discount_percent: number;
}

export interface PricingSettings {
  id: string;
  credit_price_kobo: number;
  min_credit_purchase: number;
  max_credit_purchase: number;
  volume_discounts: VolumeDiscountTier[];
  updated_at?: string;
}

export const DEFAULT_PRICING_SETTINGS: PricingSettings = {
  id: "default",
  credit_price_kobo: 10000, // ₦100 per credit
  min_credit_purchase: 5,
  max_credit_purchase: 5000,
  volume_discounts: [
    { min: 5, max: 49, unit_price_kobo: 10000, discount_percent: 0 },
    { min: 50, max: 99, unit_price_kobo: 9000, discount_percent: 10 },
    { min: 100, max: 249, unit_price_kobo: 8500, discount_percent: 15 },
    { min: 250, max: null, unit_price_kobo: 8000, discount_percent: 20 },
  ],
};

export interface CreditPurchaseQuote {
  quantity: number;
  valid: boolean;
  error?: string;
  baseUnitPriceKobo: number;
  unitPriceKobo: number;
  discountPercent: number;
  undiscountedTotalKobo: number;
  totalKobo: number;
  savingsKobo: number;
  recommendation?: {
    recommendedQuantity: number;
    recommendedTotalKobo: number;
    recommendedUnitPriceKobo: number;
    recommendedDiscountPercent: number;
    cashSavedKobo: number;
    extraCredits: number;
  } | null;
}

/**
 * Determine required credits for a prompt.
 * Standard denomination: 1 SceneCue Credit = ₦100 (10,000 kobo).
 * Preserves admin credit overrides when enabled.
 */
export function getPromptCreditCost(prompt: Pick<Prompt, "is_free" | "price_kobo" | "credit_cost" | "credit_override">): number {
  if (prompt.is_free || !prompt.price_kobo || prompt.price_kobo <= 0) {
    return 0;
  }
  if (prompt.credit_override && typeof prompt.credit_cost === "number" && prompt.credit_cost >= 0) {
    return Math.floor(prompt.credit_cost);
  }
  if (typeof prompt.credit_cost === "number" && prompt.credit_cost > 0) {
    return Math.floor(prompt.credit_cost);
  }
  return Math.ceil(prompt.price_kobo / 10000);
}

/**
 * Check if a paid prompt's cash price is NOT an exact multiple of ₦100.
 */
export function isNonMultipleOfHundredNaira(isFree: boolean, priceKobo: number): boolean {
  if (isFree || priceKobo <= 0) return false;
  return priceKobo % 10000 !== 0;
}

/**
 * Pure deterministic credit purchase quote calculator.
 * Used on both client UI (preview) and server (authoritative validation before Paystack init).
 */
export function calculateCreditPurchaseQuote(
  rawQuantity: number,
  settings: PricingSettings = DEFAULT_PRICING_SETTINGS
): CreditPurchaseQuote {
  const quantity = Math.floor(Number(rawQuantity));
  const baseUnitPriceKobo = settings.credit_price_kobo || 10000;
  const minQty = Math.max(1, settings.min_credit_purchase || 5);
  const maxQty = Math.max(minQty, settings.max_credit_purchase || 5000);

  const tiers = [...(settings.volume_discounts || DEFAULT_PRICING_SETTINGS.volume_discounts)].sort(
    (a, b) => a.min - b.min
  );

  if (!Number.isFinite(quantity) || isNaN(quantity) || quantity < minQty) {
    return {
      quantity: isNaN(quantity) ? 0 : quantity,
      valid: false,
      error: `Minimum credit purchase is ${minQty} credits.`,
      baseUnitPriceKobo,
      unitPriceKobo: baseUnitPriceKobo,
      discountPercent: 0,
      undiscountedTotalKobo: 0,
      totalKobo: 0,
      savingsKobo: 0,
      recommendation: null,
    };
  }

  if (quantity > maxQty) {
    return {
      quantity,
      valid: false,
      error: `Maximum single credit purchase is ${maxQty.toLocaleString()} credits.`,
      baseUnitPriceKobo,
      unitPriceKobo: baseUnitPriceKobo,
      discountPercent: 0,
      undiscountedTotalKobo: quantity * baseUnitPriceKobo,
      totalKobo: quantity * baseUnitPriceKobo,
      savingsKobo: 0,
      recommendation: null,
    };
  }

  // Find matching tier (fallback to base price if below first tier)
  let matchedTier = tiers[0];
  for (const tier of tiers) {
    if (quantity >= tier.min && (tier.max === null || quantity <= tier.max)) {
      matchedTier = tier;
      break;
    }
  }

  const unitPriceKobo = matchedTier ? matchedTier.unit_price_kobo : baseUnitPriceKobo;
  const discountPercent = matchedTier ? matchedTier.discount_percent : 0;
  const undiscountedTotalKobo = quantity * baseUnitPriceKobo;
  const totalKobo = quantity * unitPriceKobo;
  const savingsKobo = Math.max(0, undiscountedTotalKobo - totalKobo);

  // Check if a higher tier threshold actually costs LESS overall due to all-quantity discount
  let recommendation: CreditPurchaseQuote["recommendation"] = null;
  for (const tier of tiers) {
    if (tier.min > quantity && tier.min <= maxQty) {
      const thresholdTotal = tier.min * tier.unit_price_kobo;
      if (thresholdTotal < totalKobo) {
        recommendation = {
          recommendedQuantity: tier.min,
          recommendedTotalKobo: thresholdTotal,
          recommendedUnitPriceKobo: tier.unit_price_kobo,
          recommendedDiscountPercent: tier.discount_percent,
          cashSavedKobo: totalKobo - thresholdTotal,
          extraCredits: tier.min - quantity,
        };
        break;
      }
    }
  }

  return {
    quantity,
    valid: true,
    baseUnitPriceKobo,
    unitPriceKobo,
    discountPercent,
    undiscountedTotalKobo,
    totalKobo,
    savingsKobo,
    recommendation,
  };
}
