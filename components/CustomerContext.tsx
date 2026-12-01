"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";
import { prepareOAuthRedirect } from "@/lib/urls";
import { showToast } from "./Toast";
import type { Prompt } from "@/lib/data";
import { DEFAULT_PRICING_SETTINGS, type PricingSettings } from "@/lib/credits";
import type { CustomerSubscriptionSummary, MembershipPlan, WalletSummary } from "@/lib/wallet";

export interface PurchasedPromptSummary {
  promptId: string;
  slug: string;
  title: string;
  category: string;
  modelName: string;
  thumbnailUrl: string | null;
  previewVideoUrl: string | null;
  paidAt: string;
  reference?: string;
  unlockSource?: string;
  creditsSpent?: number;
  downloadUrl: string;
  hasCharacterSheet?: boolean;
  characterSheetDownloadUrl?: string | null;
  promptContent?: string;
  expiresAt?: string;
}

export interface CustomerReceipt {
  id: string;
  reference: string;
  promptTitle: string;
  promptSlug: string;
  amountKobo: number;
  currency: string;
  paidAt: string;
  paymentStatus: string;
}

export interface CreditLedgerEntry {
  id: string;
  entryType: string;
  source: string;
  amount: number;
  balanceAfter: number;
  purchasedBalanceAfter: number;
  subscriptionBalanceAfter: number;
  promoBalanceAfter: number;
  promptTitle: string | null;
  promptSlug: string | null;
  collectionName: string | null;
  reference: string | null;
  reason: string | null;
  createdAt: string;
}

export interface UnifiedTransaction {
  id: string;
  date: string;
  type: string;
  description: string;
  amountKobo: number;
  credits: number | null;
  reference: string;
  status: string;
}

export interface CustomerUserProfile {
  id: string | null;
  email: string;
  name: string;
  avatarUrl: string | null;
  provider: string;
}

interface CustomerContextType {
  isAuthenticated: boolean;
  user: CustomerUserProfile | null;
  customerEmail: string | null;
  purchasedSlugs: string[];
  purchases: PurchasedPromptSummary[];
  receipts: CustomerReceipt[];
  wallet: WalletSummary | null;
  subscription: CustomerSubscriptionSummary | null;
  hasActiveProAccess: boolean;
  creditLedger: CreditLedgerEntry[];
  transactions: UnifiedTransaction[];
  ownedCollectionIds: string[];
  pricingSettings: PricingSettings;
  membershipPlans: MembershipPlan[];
  favoritePromptIds: string[];
  savedPrompts: Prompt[];
  loadingFavorites: boolean;
  loading: boolean;
  refreshSession: () => Promise<void>;
  refreshFavorites: () => Promise<void>;
  signOut: () => Promise<void>;
  isPurchased: (slug: string) => boolean;
  isFavorite: (promptId?: string) => boolean;
  toggleFavorite: (promptId: string, promptTitle?: string) => Promise<boolean>;
}

const CustomerContext = createContext<CustomerContextType>({
  isAuthenticated: false,
  user: null,
  customerEmail: null,
  purchasedSlugs: [],
  purchases: [],
  receipts: [],
  wallet: null,
  subscription: null,
  hasActiveProAccess: false,
  creditLedger: [],
  transactions: [],
  ownedCollectionIds: [],
  pricingSettings: DEFAULT_PRICING_SETTINGS,
  membershipPlans: [],
  favoritePromptIds: [],
  savedPrompts: [],
  loadingFavorites: false,
  loading: true,
  refreshSession: async () => {},
  refreshFavorites: async () => {},
  signOut: async () => {},
  isPurchased: () => false,
  isFavorite: () => false,
  toggleFavorite: async () => false,
});

export function CustomerProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<CustomerUserProfile | null>(null);
  const [customerEmail, setCustomerEmail] = useState<string | null>(null);
  const [purchasedSlugs, setPurchasedSlugs] = useState<string[]>([]);
  const [purchases, setPurchases] = useState<PurchasedPromptSummary[]>([]);
  const [receipts, setReceipts] = useState<CustomerReceipt[]>([]);
  const [wallet, setWallet] = useState<WalletSummary | null>(null);
  const [subscription, setSubscription] = useState<CustomerSubscriptionSummary | null>(null);
  const [creditLedger, setCreditLedger] = useState<CreditLedgerEntry[]>([]);
  const [transactions, setTransactions] = useState<UnifiedTransaction[]>([]);
  const [ownedCollectionIds, setOwnedCollectionIds] = useState<string[]>([]);
  const [pricingSettings, setPricingSettings] = useState<PricingSettings>(DEFAULT_PRICING_SETTINGS);
  const [membershipPlans, setMembershipPlans] = useState<MembershipPlan[]>([]);
  const [favoritePromptIds, setFavoritePromptIds] = useState<string[]>([]);
  const [savedPrompts, setSavedPrompts] = useState<Prompt[]>([]);
  const [loadingFavorites, setLoadingFavorites] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshFavorites = useCallback(async () => {
    try {
      setLoadingFavorites(true);
      const res = await fetch("/api/favorites", { cache: "no-store" });
      const data = await res.json();
      if (data && data.authenticated) {
        setFavoritePromptIds(data.favoritePromptIds || []);
        setSavedPrompts(data.favorites || []);
      } else {
        setFavoritePromptIds([]);
        setSavedPrompts([]);
      }
    } catch (err) {
      console.warn("Failed to refresh favorites:", err);
    } finally {
      setLoadingFavorites(false);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/customer/session", { cache: "no-store" });
      const data = await res.json();

      if (data?.pricingSettings) {
        setPricingSettings(data.pricingSettings);
      }
      if (Array.isArray(data?.membershipPlans)) {
        setMembershipPlans(data.membershipPlans);
      }

      if (data && data.authenticated && data.email) {
        setIsAuthenticated(true);
        setUser(data.user || null);
        setCustomerEmail(data.email);
        setPurchasedSlugs(data.purchasedSlugs || []);
        setPurchases(data.purchases || []);
        setReceipts(data.receipts || []);
        setWallet(data.wallet || null);
        setSubscription(data.subscription || null);
        setCreditLedger(data.creditLedger || []);
        setTransactions(data.transactions || []);
        setOwnedCollectionIds(data.ownedCollectionIds || []);

        try {
          const pendingId = localStorage.getItem("scenecue_pending_favorite");
          if (pendingId) {
            localStorage.removeItem("scenecue_pending_favorite");
            const favRes = await fetch("/api/favorites", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ promptId: pendingId }),
            });
            if (favRes.ok) {
              showToast("Prompt saved to your collection!", "success");
            }
          }
        } catch (_) {}

        refreshFavorites();
      } else {
        setIsAuthenticated(false);
        setUser(null);
        setCustomerEmail(null);
        setPurchasedSlugs([]);
        setPurchases([]);
        setReceipts([]);
        setWallet(null);
        setSubscription(null);
        setCreditLedger([]);
        setTransactions([]);
        setOwnedCollectionIds([]);
        setFavoritePromptIds([]);
        setSavedPrompts([]);
      }
    } catch (err) {
      console.warn("Failed to check customer session:", err);
    } finally {
      setLoading(false);
    }
  }, [refreshFavorites]);

  useEffect(() => {
    refreshSession();

    try {
      const supabase = createBrowserSupabase();
      const {
        data: { subscription: authSub },
      } = supabase.auth.onAuthStateChange(async () => {
        await refreshSession();
      });

      return () => {
        authSub.unsubscribe();
      };
    } catch (_) {}
  }, [refreshSession]);

  const signOut = useCallback(async () => {
    try {
      const supabase = createBrowserSupabase();
      await supabase.auth.signOut();
    } catch (_) {}

    try {
      await fetch("/api/customer/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sign-out" }),
      });
    } catch (_) {}

    setIsAuthenticated(false);
    setUser(null);
    setCustomerEmail(null);
    setPurchasedSlugs([]);
    setPurchases([]);
    setReceipts([]);
    setWallet(null);
    setSubscription(null);
    setCreditLedger([]);
    setTransactions([]);
    setOwnedCollectionIds([]);
    setFavoritePromptIds([]);
    setSavedPrompts([]);
  }, []);

  const isPurchased = useCallback(
    (slug: string) => purchasedSlugs.includes(slug),
    [purchasedSlugs]
  );

  const isFavorite = useCallback(
    (promptId?: string) => (promptId ? favoritePromptIds.includes(promptId) : false),
    [favoritePromptIds]
  );

  const toggleFavorite = useCallback(
    async (promptId: string, promptTitle?: string): Promise<boolean> => {
      if (!promptId) return false;

      if (!isAuthenticated) {
        try {
          localStorage.setItem("scenecue_pending_favorite", promptId);
        } catch (_) {}

        showToast("Please sign in with Google to save prompts to your collection.", "info");

        try {
          const supabase = createBrowserSupabase();
          const currentPath =
            typeof window !== "undefined"
              ? window.location.pathname + window.location.search + window.location.hash
              : "/account";
          const redirectTo = prepareOAuthRedirect(currentPath);

          await supabase.auth.signInWithOAuth({
            provider: "google",
            options: { redirectTo },
          });
        } catch (err: any) {
          showToast(err?.message || "Failed to initialize Google sign-in", "error");
        }
        return false;
      }

      const currentlySaved = favoritePromptIds.includes(promptId);

      if (currentlySaved) {
        setFavoritePromptIds((prev) => prev.filter((id) => id !== promptId));
        setSavedPrompts((prev) => prev.filter((p) => p.id !== promptId));

        try {
          const res = await fetch(`/api/favorites?promptId=${encodeURIComponent(promptId)}`, {
            method: "DELETE",
          });

          if (!res.ok) {
            setFavoritePromptIds((prev) => [...prev, promptId]);
            showToast("Failed to remove prompt from saved collection.", "error");
            return true;
          }

          showToast(
            promptTitle ? `Removed "${promptTitle}" from saved collection.` : "Removed from saved collection.",
            "info"
          );
          return false;
        } catch {
          setFavoritePromptIds((prev) => [...prev, promptId]);
          showToast("Network error removing saved prompt.", "error");
          return true;
        }
      } else {
        setFavoritePromptIds((prev) => [...prev, promptId]);

        try {
          const res = await fetch("/api/favorites", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ promptId }),
          });

          if (!res.ok) {
            setFavoritePromptIds((prev) => prev.filter((id) => id !== promptId));
            showToast("Failed to save prompt to collection.", "error");
            return false;
          }

          showToast(
            promptTitle ? `Saved "${promptTitle}" to your collection!` : "Saved to your collection!",
            "success"
          );
          await refreshFavorites();
          return true;
        } catch {
          setFavoritePromptIds((prev) => prev.filter((id) => id !== promptId));
          showToast("Network error saving prompt.", "error");
          return false;
        }
      }
    },
    [isAuthenticated, favoritePromptIds, refreshFavorites]
  );

  return (
    <CustomerContext.Provider
      value={{
        isAuthenticated,
        user,
        customerEmail,
        purchasedSlugs,
        purchases,
        receipts,
        wallet,
        subscription,
        hasActiveProAccess: Boolean(subscription?.hasActiveProAccess),
        creditLedger,
        transactions,
        ownedCollectionIds,
        pricingSettings,
        membershipPlans,
        favoritePromptIds,
        savedPrompts,
        loadingFavorites,
        loading,
        refreshSession,
        refreshFavorites,
        signOut,
        isPurchased,
        isFavorite,
        toggleFavorite,
      }}
    >
      {children}
    </CustomerContext.Provider>
  );
}

export function useCustomer() {
  return useContext(CustomerContext);
}
