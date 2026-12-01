"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";
import { prepareOAuthRedirect } from "@/lib/urls";
import { showToast } from "./Toast";
import type { Prompt } from "@/lib/data";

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
  const [favoritePromptIds, setFavoritePromptIds] = useState<string[]>([]);
  const [savedPrompts, setSavedPrompts] = useState<Prompt[]>([]);
  const [loadingFavorites, setLoadingFavorites] = useState(false);
  const [loading, setLoading] = useState(true);

  // Refresh saved favorites from /api/favorites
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

      if (data && data.authenticated && data.email) {
        setIsAuthenticated(true);
        setUser(data.user || null);
        setCustomerEmail(data.email);
        setPurchasedSlugs(data.purchasedSlugs || []);
        setPurchases(data.purchases || []);
        setReceipts(data.receipts || []);

        // Process any pending favorite action initiated prior to Google sign-in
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

        // Load authenticated customer favorites
        refreshFavorites();
      } else {
        setIsAuthenticated(false);
        setUser(null);
        setCustomerEmail(null);
        setPurchasedSlugs([]);
        setPurchases([]);
        setReceipts([]);
        setFavoritePromptIds([]);
        setSavedPrompts([]);
      }
    } catch (err) {
      console.warn("Failed to check customer session:", err);
    } finally {
      setLoading(false);
    }
  }, [refreshFavorites]);

  // Sync with Supabase Auth state in real time
  useEffect(() => {
    refreshSession();

    try {
      const supabase = createBrowserSupabase();
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(async () => {
        await refreshSession();
      });

      return () => {
        subscription.unsubscribe();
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
    setFavoritePromptIds([]);
    setSavedPrompts([]);
  }, []);

  const isPurchased = useCallback(
    (slug: string) => {
      return purchasedSlugs.includes(slug);
    },
    [purchasedSlugs]
  );

  const isFavorite = useCallback(
    (promptId?: string) => {
      if (!promptId) return false;
      return favoritePromptIds.includes(promptId);
    },
    [favoritePromptIds]
  );

  const toggleFavorite = useCallback(
    async (promptId: string, promptTitle?: string): Promise<boolean> => {
      if (!promptId) return false;

      // Unauthenticated visitor -> Preserve intent & trigger Google login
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
        // Optimistically remove from state
        setFavoritePromptIds((prev) => prev.filter((id) => id !== promptId));
        setSavedPrompts((prev) => prev.filter((p) => p.id !== promptId));

        try {
          const res = await fetch(`/api/favorites?promptId=${encodeURIComponent(promptId)}`, {
            method: "DELETE",
          });

          if (!res.ok) {
            // Revert on failure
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
        // Optimistically add to state
        setFavoritePromptIds((prev) => [...prev, promptId]);

        try {
          const res = await fetch("/api/favorites", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ promptId }),
          });

          if (!res.ok) {
            // Revert on failure
            setFavoritePromptIds((prev) => prev.filter((id) => id !== promptId));
            showToast("Failed to save prompt to collection.", "error");
            return false;
          }

          showToast(
            promptTitle ? `Saved "${promptTitle}" to your collection!` : "Saved to your collection!",
            "success"
          );
          // Refresh full list in background so savedPrompts has the full prompt record
          refreshFavorites();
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
