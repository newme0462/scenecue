import { createAdminClient } from "./supabase/admin";
import { DEFAULT_PRICING_SETTINGS, type PricingSettings } from "./credits";

export interface WalletSummary {
  totalBalance: number;
  purchasedBalance: number;
  subscriptionBalance: number;
  promoBalance: number;
  nextSubscriptionExpiry: string | null;
}

export interface MembershipPlan {
  id: string;
  name: string;
  slug: string;
  billing_interval: "free" | "monthly" | "annual";
  price_kobo: number;
  monthly_credits: number;
  paystack_plan_code: string | null;
  paystack_plan_code_test: string | null;
  benefits: string[];
  is_active: boolean;
  is_featured: boolean;
}

export interface CustomerSubscriptionSummary {
  id: string;
  planId: string;
  planName: string;
  status: "pending" | "active" | "non_renewing" | "attention" | "cancelled" | "expired";
  hasActiveProAccess: boolean;
  priceKobo: number;
  monthlyCredits: number;
  paystackSubscriptionCode: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  cancelledAt: string | null;
}

export async function getPricingSettings(): Promise<PricingSettings> {
  const admin = createAdminClient();
  if (!admin) return DEFAULT_PRICING_SETTINGS;

  try {
    const { data, error } = await admin
      .from("pricing_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle();

    if (error || !data) return DEFAULT_PRICING_SETTINGS;

    return {
      id: data.id,
      credit_price_kobo: Number(data.credit_price_kobo) || 10000,
      min_credit_purchase: Number(data.min_credit_purchase) || 5,
      max_credit_purchase: Number(data.max_credit_purchase) || 5000,
      volume_discounts: Array.isArray(data.volume_discounts)
        ? data.volume_discounts
        : DEFAULT_PRICING_SETTINGS.volume_discounts,
      updated_at: data.updated_at,
    };
  } catch {
    return DEFAULT_PRICING_SETTINGS;
  }
}

export async function getMembershipPlans(includeInactive = false): Promise<MembershipPlan[]> {
  const admin = createAdminClient();
  if (!admin) return [];

  try {
    let query = admin.from("membership_plans").select("*").order("price_kobo", { ascending: true });
    if (!includeInactive) {
      query = query.eq("is_active", true);
    }
    const { data, error } = await query;
    if (error || !data) return [];

    return data.map((p: any) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      billing_interval: p.billing_interval,
      price_kobo: Number(p.price_kobo) || 0,
      monthly_credits: Number(p.monthly_credits) || 0,
      paystack_plan_code: p.paystack_plan_code || null,
      paystack_plan_code_test: p.paystack_plan_code_test || null,
      benefits: Array.isArray(p.benefits) ? p.benefits : [],
      is_active: Boolean(p.is_active),
      is_featured: Boolean(p.is_featured),
    }));
  } catch {
    return [];
  }
}

export async function getUserWalletSummary(userId: string): Promise<WalletSummary> {
  const admin = createAdminClient();
  if (!admin || !userId) {
    return {
      totalBalance: 0,
      purchasedBalance: 0,
      subscriptionBalance: 0,
      promoBalance: 0,
      nextSubscriptionExpiry: null,
    };
  }

  try {
    // Expire any elapsed subscription/promo credits atomically before reading
    await admin.rpc("expire_user_credits", { p_user_id: userId });

    const [{ data: wallet }, { data: nextSubAlloc }] = await Promise.all([
      admin.from("credit_wallets").select("*").eq("user_id", userId).maybeSingle(),
      admin
        .from("credit_allocations")
        .select("expires_at")
        .eq("user_id", userId)
        .eq("source", "subscription")
        .gt("remaining_credits", 0)
        .gt("expires_at", new Date().toISOString())
        .order("expires_at", { ascending: true })
        .limit(1)
        .maybeSingle(),
    ]);

    const purchasedBalance = Number(wallet?.purchased_balance) || 0;
    const subscriptionBalance = Number(wallet?.subscription_balance) || 0;
    const promoBalance = Number(wallet?.promo_balance) || 0;

    return {
      totalBalance: purchasedBalance + subscriptionBalance + promoBalance,
      purchasedBalance,
      subscriptionBalance,
      promoBalance,
      nextSubscriptionExpiry: nextSubAlloc?.expires_at || null,
    };
  } catch {
    return {
      totalBalance: 0,
      purchasedBalance: 0,
      subscriptionBalance: 0,
      promoBalance: 0,
      nextSubscriptionExpiry: null,
    };
  }
}

export async function getUserActiveSubscription(userId: string): Promise<CustomerSubscriptionSummary | null> {
  const admin = createAdminClient();
  if (!admin || !userId) return null;

  try {
    const { data: sub, error } = await admin
      .from("customer_subscriptions")
      .select("*, membership_plans(*)")
      .eq("user_id", userId)
      .in("status", ["active", "non_renewing", "attention", "cancelled"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !sub) return null;

    const plan = Array.isArray(sub.membership_plans) ? sub.membership_plans[0] : sub.membership_plans;
    const now = Date.now();
    const periodEndMs = sub.current_period_end ? new Date(sub.current_period_end).getTime() : 0;

    // A cancelled/non_renewing subscription retains Pro access until current_period_end
    const hasActiveProAccess =
      (sub.status === "active" || sub.status === "non_renewing") &&
      (periodEndMs === 0 || periodEndMs > now);

    return {
      id: sub.id,
      planId: sub.plan_id,
      planName: plan?.name || "SceneCue Pro",
      status: sub.status,
      hasActiveProAccess,
      priceKobo: Number(plan?.price_kobo) || 499900,
      monthlyCredits: Number(plan?.monthly_credits) || 75,
      paystackSubscriptionCode: sub.paystack_subscription_code || null,
      currentPeriodStart: sub.current_period_start || null,
      currentPeriodEnd: sub.current_period_end || null,
      cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
      cancelledAt: sub.cancelled_at || null,
    };
  } catch {
    return null;
  }
}

export async function recordWebhookEventOnce(
  eventKey: string,
  eventType: string,
  reference: string | null,
  payload: any
): Promise<boolean> {
  const admin = createAdminClient();
  if (!admin) return false;

  const { error } = await admin.from("payment_events").insert({
    provider: "paystack",
    event_key: eventKey,
    event_type: eventType,
    reference,
    payload,
  });

  // Unique violation (23505) means event was already processed
  if (error) {
    if (error.code === "23505") return false;
    console.warn("recordWebhookEventOnce warning:", error.message);
    return true;
  }

  return true;
}
