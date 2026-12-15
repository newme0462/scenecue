"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useCustomer, type PurchasedPromptSummary } from "@/components/CustomerContext";
import { showToast } from "@/components/Toast";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";
import { naira, type Prompt } from "@/lib/data";
import { prepareOAuthRedirect } from "@/lib/urls";
import PromptCard from "@/components/PromptCard";
import CreditPurchaseWidget from "@/components/CreditPurchaseWidget";
import ThemeToggle from "@/components/ThemeToggle";

export type DashboardTab =
  | "overview"
  | "library"
  | "skills"
  | "assets"
  | "favorites"
  | "credits"
  | "membership"
  | "transactions"
  | "settings";

interface CreatorDashboardProps {
  defaultTab?: DashboardTab;
  recommendedPrompts?: Prompt[];
}

function formatLongDate(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function SidebarIcon({ id }: { id: DashboardTab | "library-link" }) {
  const cls = "h-4 w-4 shrink-0";
  switch (id) {
    case "overview":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="9" rx="1" />
          <rect x="14" y="3" width="7" height="5" rx="1" />
          <rect x="14" y="12" width="7" height="9" rx="1" />
          <rect x="3" y="16" width="7" height="5" rx="1" />
        </svg>
      );
    case "library":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="23 7 16 12 23 17 23 7" />
          <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
        </svg>
      );
    case "skills":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2L2 7l10 5 10-5-10-5z" />
          <path d="M2 17l10 5 10-5" />
          <path d="M2 12l10 5 10-5" />
        </svg>
      );
    case "assets":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
      );
    case "favorites":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
        </svg>
      );
    case "credits":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v10" />
          <path d="M9.5 10.5c0-.9 1.1-1.4 2.5-1.4s2.5.5 2.5 1.4-1.1 1.4-2.5 1.4-2.5.5-2.5 1.4 1.1 1.4 2.5 1.4 2.5-.5 2.5-1.4" />
        </svg>
      );
    case "membership":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 3h12l4 6-10 13L2 9Z" />
          <path d="M2 9h20" />
        </svg>
      );
    case "transactions":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
      );
    case "settings":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
    default:
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m15 18-6-6 6-6" />
        </svg>
      );
  }
}

function StatusBadge({ status }: { status: string }) {
  const normalized = (status || "paid").toLowerCase();
  const styles =
    normalized === "paid" || normalized === "success" || normalized === "active"
      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
      : normalized === "pending"
      ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20"
      : "bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/20";

  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${styles}`}>
      {status}
    </span>
  );
}

export function CreatorDashboard({
  defaultTab = "overview",
  recommendedPrompts = [],
}: CreatorDashboardProps) {
  const {
    isAuthenticated,
    customerEmail,
    purchases,
    wallet,
    subscription,
    hasActiveProAccess,
    creditLedger,
    transactions,
    membershipPlans,
    savedPrompts,
    loadingFavorites,
    user,
    loading,
    refreshSession,
    signOut,
  } = useCustomer();

  const searchParams = useSearchParams();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<DashboardTab>(defaultTab);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  // Library filters
  const [libSearch, setLibSearch] = useState("");
  const [libCategory, setLibCategory] = useState("All");
  const [libSort, setLibSort] = useState<"newest" | "title">("newest");

  // Favorites filters
  const [favSearch, setFavSearch] = useState("");
  const [favCategory, setFavCategory] = useState("All");

  // Transactions filters & pagination
  const [txTypeFilter, setTxTypeFilter] = useState("All");
  const [txPage, setTxPage] = useState(1);
  const txPerPage = 10;

  // Membership actions
  const [subActionLoading, setSubActionLoading] = useState(false);
  const [verifyingSub, setVerifyingSub] = useState(false);

  // My Skills & My Assets
  const [mySkills, setMySkills] = useState<any[]>([]);
  const [myAssets, setMyAssets] = useState<any[]>([]);
  const [downloadingItem, setDownloadingItem] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      setMySkills([]);
      setMyAssets([]);
      return;
    }
    fetch("/api/customer/library")
      .then((r) => r.json())
      .then((d) => {
        setMySkills(d?.mySkills || []);
        setMyAssets(d?.myAssets || []);
      })
      .catch(() => {});
  }, [isAuthenticated]);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (
      tabParam === "overview" ||
      tabParam === "library" ||
      tabParam === "skills" ||
      tabParam === "assets" ||
      tabParam === "favorites" ||
      tabParam === "credits" ||
      tabParam === "membership" ||
      tabParam === "transactions" ||
      tabParam === "settings"
    ) {
      setActiveTab(tabParam);
    } else if (tabParam === "saved") {
      setActiveTab("favorites");
    } else if (tabParam === "receipts") {
      setActiveTab("transactions");
    }
  }, [searchParams]);

  useEffect(() => {
    const subPayment = searchParams.get("sub_payment");
    const reference = searchParams.get("reference") || searchParams.get("trxref");
    if (subPayment === "verify" && reference && !verifyingSub) {
      setVerifyingSub(true);
      setActiveTab("membership");
      fetch(`/api/subscriptions/verify?reference=${encodeURIComponent(reference)}`)
        .then((r) => r.json())
        .then(async (data) => {
          if (data?.success && data?.verified) {
            await refreshSession();
            showToast(
              `Welcome to SceneCue Pro! ${data.creditsAdded} monthly credits added.`,
              "success"
            );
            const url = new URL(window.location.href);
            url.searchParams.delete("sub_payment");
            url.searchParams.delete("reference");
            url.searchParams.delete("trxref");
            router.replace(url.pathname + url.search, { scroll: false });
          } else {
            showToast(data?.error || "Subscription verification failed.", "error");
          }
        })
        .catch(() => {
          showToast("Network error verifying subscription.", "error");
        })
        .finally(() => setVerifyingSub(false));
    }
  }, [searchParams, verifyingSub, refreshSession, router]);

  const handleGoogleSignIn = async () => {
    try {
      const supabase = createBrowserSupabase();
      const redirectTo = prepareOAuthRedirect("/account");
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) showToast(error.message, "error");
    } catch (err: any) {
      showToast(err.message || "Failed to initialize Google sign-in", "error");
    }
  };

  const handleCopyPrompt = async (item: PurchasedPromptSummary) => {
    let text = item.promptContent;
    if (!text && item.downloadUrl) {
      try {
        const res = await fetch(item.downloadUrl + "&format=json");
        const data = await res.json();
        if (data.promptContent) text = data.promptContent;
      } catch (_) {}
    }
    if (!text) {
      showToast("Could not retrieve prompt text to copy.", "error");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSlug(item.slug);
      showToast(`Prompt "${item.title}" copied!`, "success");
      setTimeout(() => setCopiedSlug(null), 2000);
    } catch {
      showToast("Failed to copy prompt to clipboard.", "error");
    }
  };

  const handleUpgradeToPro = async () => {
    setSubActionLoading(true);
    try {
      const res = await fetch("/api/subscriptions/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: "pro_monthly" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start Pro subscription.");
      if (data.authorization_url) {
        window.location.href = data.authorization_url;
      }
    } catch (err: any) {
      showToast(err.message || "Subscription error", "error");
    } finally {
      setSubActionLoading(false);
    }
  };

  const handleManageSub = async (action: "cancel" | "reactivate" | "manage_link") => {
    if (
      action === "cancel" &&
      !confirm(
        "Cancel auto-renewal? You will keep your SceneCue Pro benefits and remaining monthly credits until the end of your current paid billing period."
      )
    ) {
      return;
    }

    setSubActionLoading(true);
    try {
      const res = await fetch("/api/subscriptions/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed.");

      if (action === "manage_link" && data.manageUrl) {
        window.open(data.manageUrl, "_blank", "noopener,noreferrer");
        return;
      }

      await refreshSession();
      showToast(data.message || "Membership updated.", "success");
    } catch (err: any) {
      showToast(err.message || "Could not update membership", "error");
    } finally {
      setSubActionLoading(false);
    }
  };

  const libCategories = useMemo(
    () => ["All", ...Array.from(new Set(purchases.map((p) => p.category))).filter(Boolean)],
    [purchases]
  );

  const filteredLibrary = useMemo(() => {
    const q = libSearch.trim().toLowerCase();
    const list = purchases.filter((item) => {
      if (libCategory !== "All" && item.category !== libCategory) return false;
      if (!q) return true;
      return `${item.title} ${item.category} ${item.modelName}`.toLowerCase().includes(q);
    });
    if (libSort === "title") {
      list.sort((a, b) => a.title.localeCompare(b.title));
    } else {
      list.sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime());
    }
    return list;
  }, [purchases, libSearch, libCategory, libSort]);

  const favCategories = useMemo(
    () => ["All", ...Array.from(new Set(savedPrompts.map((p) => p.category))).filter(Boolean)],
    [savedPrompts]
  );

  const filteredFavorites = useMemo(() => {
    const q = favSearch.trim().toLowerCase();
    return savedPrompts.filter((p) => {
      if (favCategory !== "All" && p.category !== favCategory) return false;
      if (!q) return true;
      return `${p.title} ${p.description} ${p.category} ${p.model_name || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [savedPrompts, favSearch, favCategory]);

  const txTypes = useMemo(
    () => ["All", ...Array.from(new Set(transactions.map((t) => t.type)))],
    [transactions]
  );

  const filteredTransactions = useMemo(() => {
    if (txTypeFilter === "All") return transactions;
    return transactions.filter((t) => t.type === txTypeFilter);
  }, [transactions, txTypeFilter]);

  const totalTxPages = Math.max(1, Math.ceil(filteredTransactions.length / txPerPage));
  const paginatedTransactions = filteredTransactions.slice(
    (txPage - 1) * txPerPage,
    txPage * txPerPage
  );

  const ownedSet = useMemo(() => new Set(purchases.map((p) => p.slug)), [purchases]);
  const unownedRecommendations = useMemo(
    () => recommendedPrompts.filter((p) => !p.is_free && !ownedSet.has(p.slug)).slice(0, 3),
    [recommendedPrompts, ownedSet]
  );

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-5 py-24 text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
        <p className="mt-3 text-sm font-medium text-ink">Loading Creator Dashboard...</p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="mx-auto max-w-xl px-4 sm:px-5 py-12 sm:py-16 md:py-24">
        <div className="rounded-3xl border border-line bg-card p-6 sm:p-8 md:p-12 text-center shadow-xs">
          <Link
            href="/"
            className="text-xs uppercase tracking-wider text-mute hover:text-ink transition inline-flex items-center gap-1"
          >
            ← Back to library
          </Link>

          <div className="mt-6 flex justify-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-2xl">
              🎬
            </span>
          </div>

          <h1 className="mt-4 font-serif text-2xl sm:text-3xl font-semibold text-ink md:text-4xl">
            SceneCue Creator Dashboard
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-mute max-w-sm mx-auto">
            Sign in with Google to access your prompt library, SceneCue credits wallet, Pro membership, and saved favourites across all devices.
          </p>

          <div className="mt-6 sm:mt-8">
            <button
              onClick={handleGoogleSignIn}
              className="inline-flex w-full min-h-[48px] items-center justify-center gap-3 rounded-full border border-line bg-card px-6 py-3.5 text-sm font-semibold text-ink shadow-xs transition hover:border-accent hover:bg-subtle cursor-pointer"
            >
              <span>Continue with Google</span>
            </button>
            <p className="mt-3 text-[11px] text-mute">
              By continuing, you agree to SceneCue&apos;s{" "}
              <Link href="/terms" className="underline hover:text-ink">Terms of Service</Link> and{" "}
              <Link href="/privacy" className="underline hover:text-ink">Privacy Policy</Link>.
            </p>
          </div>
        </div>
      </main>
    );
  }

  const navItems: { id: DashboardTab; label: string; badge?: string | number }[] = [
    { id: "overview", label: "Overview" },
    { id: "library", label: "My Library", badge: purchases.length },
    { id: "skills", label: "My Skills", badge: mySkills.length },
    { id: "assets", label: "My Assets", badge: myAssets.length },
    { id: "favorites", label: "Favourites", badge: savedPrompts.length },
    { id: "credits", label: "Credits", badge: wallet?.totalBalance ?? 0 },
    { id: "membership", label: "Membership", badge: hasActiveProAccess ? "Pro" : undefined },
    { id: "transactions", label: "Transactions" },
    { id: "settings", label: "Settings" },
  ];

  const proPlan = membershipPlans.find((p) => p.id === "pro_monthly");
  const monthlyAllowance = subscription?.monthlyCredits || proPlan?.monthly_credits || 75;
  const monthlyRemaining = wallet?.subscriptionBalance ?? 0;
  const monthlyUsed = Math.max(0, monthlyAllowance - monthlyRemaining);
  const monthlyRemainingPct = hasActiveProAccess
    ? Math.min(100, Math.max(0, Math.round((monthlyRemaining / Math.max(1, monthlyAllowance)) * 100)))
    : 0;
  const expirationDate = wallet?.nextSubscriptionExpiry || subscription?.currentPeriodEnd || null;

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-5 py-6 sm:py-10">
      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
        {/* Responsive Sidebar */}
        <aside className="lg:w-64 shrink-0">
          <div className="rounded-2xl border border-line bg-card p-4 shadow-2xs space-y-4">
            {/* Compact User Profile */}
            <div className="flex items-center gap-3 pb-3 border-b border-line/60">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="h-10 w-10 rounded-full border border-line object-cover shrink-0"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-sm font-bold text-white shrink-0">
                  {(user?.name || customerEmail || "U")[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink truncate">{user?.name}</p>
                <p className="text-[11px] text-mute truncate">{customerEmail}</p>
              </div>
            </div>

            {/* Navigation with minimal consistent icons */}
            <nav className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center justify-between gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-medium transition cursor-pointer ${
                      active
                        ? "bg-accent text-white font-semibold shadow-xs"
                        : "text-mute hover:bg-subtle hover:text-ink"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <SidebarIcon id={item.id} />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-subtle text-ink border border-line"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="pt-2 border-t border-line/60 hidden lg:block">
              <Link
                href="/#browse"
                className="flex items-center justify-between rounded-xl border border-line bg-subtle/50 px-3.5 py-2.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent transition"
              >
                <span className="flex items-center gap-2">
                  <SidebarIcon id="library-link" />
                  <span>Prompt Library</span>
                </span>
                <span>↗</span>
              </Link>
            </div>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <section className="flex-1 min-w-0 space-y-6">
          {/* OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-line bg-card p-5 sm:p-6 shadow-2xs">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                    Creator Workspace
                  </span>
                  <h1 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-ink">
                    Welcome back, {user?.name?.split(" ")[0] || "Creator"}
                  </h1>
                  <p className="mt-1 text-xs text-mute">
                    Manage your unlocked prompts, SceneCue credits, and membership plan.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab("credits")}
                    className="rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover transition cursor-pointer"
                  >
                    + Buy Credits
                  </button>
                  {!hasActiveProAccess && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("membership")}
                      className="rounded-full border border-accent/40 bg-accent/10 px-4 py-2 text-xs font-semibold text-accent hover:bg-accent hover:text-white transition cursor-pointer"
                    >
                      Upgrade to Pro
                    </button>
                  )}
                </div>
              </div>

              {/* Real Account Metrics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-line bg-card p-4 shadow-2xs space-y-1.5">
                  <p className="text-xs text-mute">Available Credits</p>
                  <p className="font-serif text-2xl font-bold text-ink">
                    {wallet?.totalBalance ?? 0}
                  </p>
                  <div className="text-[11px] text-mute space-y-0.5">
                    <p>Purchased (Never Expire): <strong className="text-ink">{wallet?.purchasedBalance ?? 0}</strong></p>
                    <p>Monthly Credits: <strong className="text-ink">{wallet?.subscriptionBalance ?? 0}</strong></p>
                  </div>
                </div>

                <div className="rounded-2xl border border-line bg-card p-4 shadow-2xs space-y-1.5">
                  <p className="text-xs text-mute">Membership Plan</p>
                  <p className="font-serif text-xl font-bold text-ink">
                    {hasActiveProAccess ? "SceneCue Pro" : "Explorer (Free)"}
                  </p>
                  <p className="text-[11px] text-mute">
                    {subscription?.currentPeriodEnd && hasActiveProAccess
                      ? `${subscription.cancelAtPeriodEnd ? "Ends" : "Renews"} ${formatLongDate(
                          subscription.currentPeriodEnd
                        )}`
                      : "Pay-as-you-go access"}
                  </p>
                </div>

                <div className="rounded-2xl border border-line bg-card p-4 shadow-2xs space-y-1.5">
                  <p className="text-xs text-mute">Owned Prompts</p>
                  <p className="font-serif text-2xl font-bold text-ink">
                    {purchases.length}
                  </p>
                  <p className="text-[11px] text-mute">Permanent library access</p>
                </div>

                <div className="rounded-2xl border border-line bg-card p-4 shadow-2xs space-y-1.5">
                  <p className="text-xs text-mute">Saved Favourites</p>
                  <p className="font-serif text-2xl font-bold text-ink">
                    {savedPrompts.length}
                  </p>
                  <p className="text-[11px] text-mute">Bookmarked scenes</p>
                </div>
              </div>

              {/* Subtle Monthly Credit Usage Progress Bar (when Pro active) */}
              {hasActiveProAccess && (
                <div className="rounded-2xl border border-line bg-card p-4 sm:p-5 shadow-2xs space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-ink">Monthly Credits Allowance</span>
                    <span className="text-mute">
                      <strong className="text-ink">{monthlyRemaining}</strong> of {monthlyAllowance} remaining ({monthlyUsed} used)
                      {expirationDate ? ` • Expires ${formatLongDate(expirationDate)}` : ""}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
                    <div
                      className="h-full rounded-full bg-accent transition-all duration-300"
                      style={{ width: `${monthlyRemainingPct}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Recently Unlocked & Recent Transactions */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-line bg-card p-5 shadow-2xs">
                  <div className="flex items-center justify-between pb-3 border-b border-line/60">
                    <h2 className="font-serif text-lg font-semibold text-ink">Recently Unlocked</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab("library")}
                      className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                    >
                      View all →
                    </button>
                  </div>
                  {purchases.length === 0 ? (
                    <p className="py-6 text-xs text-mute text-center">
                      No unlocked premium prompts yet.
                    </p>
                  ) : (
                    <div className="mt-3 divide-y divide-line/60">
                      {purchases.slice(0, 4).map((p) => (
                        <div key={p.promptId || p.slug} className="py-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <Link
                              href={`/prompts/${p.slug}`}
                              className="h-10 w-14 rounded-lg overflow-hidden border border-line bg-black/20 shrink-0 block"
                            >
                              {p.thumbnailUrl ? (
                                <img
                                  src={p.thumbnailUrl}
                                  alt={p.title}
                                  className="h-full w-full object-cover"
                                />
                              ) : p.previewVideoUrl ? (
                                <video
                                  src={p.previewVideoUrl}
                                  muted
                                  playsInline
                                  preload="metadata"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-[10px] text-mute">
                                  Scene
                                </div>
                              )}
                            </Link>
                            <div className="min-w-0">
                              <Link
                                href={`/prompts/${p.slug}`}
                                className="text-xs font-semibold text-ink hover:text-accent truncate block"
                              >
                                {p.title}
                              </Link>
                              <p className="text-[11px] text-mute truncate">
                                {p.modelName} • {formatLongDate(p.paidAt)}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyPrompt(p)}
                            className="shrink-0 rounded-full border border-line bg-subtle px-3 py-1 text-[11px] font-semibold text-ink hover:border-accent cursor-pointer"
                          >
                            {copiedSlug === p.slug ? "Copied!" : "Copy"}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-line bg-card p-5 shadow-2xs">
                  <div className="flex items-center justify-between pb-3 border-b border-line/60">
                    <h2 className="font-serif text-lg font-semibold text-ink">Recent Transactions</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab("transactions")}
                      className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                    >
                      View all →
                    </button>
                  </div>
                  {transactions.length === 0 ? (
                    <p className="py-6 text-xs text-mute text-center">
                      No payment transactions recorded yet.
                    </p>
                  ) : (
                    <div className="mt-3 divide-y divide-line/60">
                      {transactions.slice(0, 4).map((t) => (
                        <div key={t.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <p className="font-semibold text-ink truncate">{t.description}</p>
                            <p className="text-[11px] text-mute">
                              {t.type} • {formatLongDate(t.date)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <StatusBadge status={t.status} />
                            <span className="font-semibold text-ink">
                              {t.amountKobo > 0 ? naira(t.amountKobo) : `${t.credits || 0} Credits`}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Recommended Prompts */}
              {unownedRecommendations.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-lg font-semibold text-ink">
                      Recommended for Your Next Scene
                    </h2>
                    <Link href="/#browse" className="text-xs font-semibold text-accent hover:underline">
                      Browse library →
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {unownedRecommendations.map((p) => (
                      <PromptCard key={p.id || p.slug} p={p} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MY LIBRARY */}
          {activeTab === "library" && (
            <div className="space-y-5">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-ink">My Prompt Library</h2>
                <p className="text-xs text-mute">
                  Permanent access to every prompt unlocked via purchase, credits, or promo codes.
                </p>
              </div>

              {purchases.length > 0 && (
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={libSearch}
                    onChange={(e) => setLibSearch(e.target.value)}
                    placeholder="Search your unlocked prompts..."
                    className="flex-1 rounded-xl border border-line bg-card px-4 py-2 text-xs text-ink outline-none focus:border-accent"
                  />
                  <select
                    value={libCategory}
                    onChange={(e) => setLibCategory(e.target.value)}
                    className="rounded-xl border border-line bg-card px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                  >
                    {libCategories.map((c) => (
                      <option key={c} value={c}>{c === "All" ? "All Categories" : c}</option>
                    ))}
                  </select>
                  <select
                    value={libSort}
                    onChange={(e) => setLibSort(e.target.value as "newest" | "title")}
                    className="rounded-xl border border-line bg-card px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                  >
                    <option value="newest">Newest Unlocked</option>
                    <option value="title">Title (A–Z)</option>
                  </select>
                </div>
              )}

              {filteredLibrary.length === 0 ? (
                <div className="rounded-2xl border border-line bg-card p-10 text-center">
                  <h3 className="font-serif text-xl font-semibold text-ink">
                    {purchases.length === 0 ? "Your Library is Empty" : "No Matching Prompts"}
                  </h3>
                  <p className="mt-1 text-xs text-mute max-w-md mx-auto">
                    {purchases.length === 0
                      ? `No unlocked prompts under ${customerEmail} yet.`
                      : "Try adjusting your search or category filter."}
                  </p>
                  <div className="mt-5">
                    <Link
                      href="/#browse"
                      className="inline-block rounded-full bg-accent px-6 py-2.5 text-xs font-semibold text-white hover:bg-accent-hover transition"
                    >
                      Explore Prompts
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredLibrary.map((item) => (
                    <div
                      key={item.promptId || item.slug}
                      className="flex flex-col justify-between overflow-hidden rounded-2xl border border-line bg-card shadow-xs"
                    >
                      {item.previewVideoUrl && (
                        <div className="aspect-video w-full bg-black overflow-hidden">
                          <video
                            src={item.previewVideoUrl}
                            poster={item.thumbnailUrl ?? undefined}
                            muted
                            loop
                            playsInline
                            preload="metadata"
                            onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                            onMouseLeave={(e) => e.currentTarget.pause()}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}
                      <div className="p-4 sm:p-5 flex-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold uppercase tracking-wider text-accent">
                            {item.category}
                          </span>
                          <span className="rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 capitalize">
                            {item.unlockSource === "credits"
                              ? `${item.creditsSpent || ""} Credits`
                              : item.unlockSource || "Owned"}
                          </span>
                        </div>
                        <h3 className="mt-2 font-serif text-lg font-semibold text-ink">{item.title}</h3>
                        <p className="mt-1 text-[11px] text-mute">
                          Model: <strong className="text-ink">{item.modelName}</strong> • Unlocked{" "}
                          {formatLongDate(item.paidAt)}
                        </p>
                        {item.promptContent && (
                          <pre className="mt-3 max-h-24 overflow-y-auto whitespace-pre-wrap rounded-xl border border-line bg-subtle/50 p-3 font-mono text-[11px] text-ink select-all">
                            {item.promptContent}
                          </pre>
                        )}
                      </div>
                      <div className="border-t border-line/60 bg-subtle/30 p-3.5 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => handleCopyPrompt(item)}
                            className="min-h-[38px] rounded-full bg-accent px-3 py-2 text-xs font-semibold text-white hover:bg-accent-hover transition cursor-pointer"
                          >
                            {copiedSlug === item.slug ? "✓ Copied!" : "📋 Copy Prompt"}
                          </button>
                          <a
                            href={item.downloadUrl}
                            className="flex min-h-[38px] items-center justify-center rounded-full border border-line bg-card px-3 py-2 text-xs font-semibold text-ink hover:border-accent transition"
                          >
                            📥 Download .txt
                          </a>
                        </div>
                        {item.hasCharacterSheet && item.characterSheetDownloadUrl && (
                          <a
                            href={item.characterSheetDownloadUrl}
                            className="flex min-h-[36px] w-full items-center justify-center rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1.5 text-xs font-semibold text-purple-700 dark:text-purple-300"
                          >
                            🖼️ Download Character Sheet (.png)
                          </a>
                        )}
                        <div className="text-right">
                          <Link href={`/prompts/${item.slug}`} className="text-[11px] text-accent hover:underline">
                            Open Full Prompt →
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MY SKILLS */}
          {activeTab === "skills" && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-ink">My Skills</h2>
                  <p className="text-xs text-mute">
                    Purchased AI Agent Skills with permanent download access and version updates.
                  </p>
                </div>
                <Link
                  href="/agent-skills"
                  className="rounded-full border border-line bg-card px-4 py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent transition self-start"
                >
                  Explore Agent Skills →
                </Link>
              </div>

              {mySkills.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line bg-card/70 p-8 text-center">
                  <p className="font-serif text-lg font-semibold text-ink">No Agent Skills purchased yet</p>
                  <p className="mt-1 text-xs text-mute">
                    Equip your AI assistant with professional animation direction skills.
                  </p>
                  <Link
                    href="/agent-skills"
                    className="mt-4 inline-flex rounded-full bg-accent px-5 py-2 text-xs font-semibold text-white"
                  >
                    Browse Agent Skills
                  </Link>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {mySkills.map((row) => {
                    const s = row.agent_skills;
                    if (!s) return null;
                    return (
                      <div key={row.id} className="rounded-2xl border border-line bg-card p-5 flex flex-col justify-between space-y-4">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-full bg-accent/10 border border-accent/25 px-2.5 py-0.5 text-[10px] font-semibold text-accent">
                              {s.file_format} • v{s.current_version}
                            </span>
                            <span className="text-[11px] text-mute">
                              Purchased {formatLongDate(row.paid_at || row.granted_at || row.created_at)}
                            </span>
                          </div>
                          <h3 className="mt-2.5 font-serif text-lg font-semibold text-ink">{s.name}</h3>
                          {s.tagline && <p className="text-xs text-accent">{s.tagline}</p>}
                          {s.usage_instructions && (
                            <p className="mt-2 text-xs text-mute line-clamp-3 whitespace-pre-line">
                              {s.usage_instructions}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 pt-2 border-t border-line/60">
                          <button
                            type="button"
                            disabled={downloadingItem === s.id}
                            onClick={async () => {
                              setDownloadingItem(s.id);
                              try {
                                const res = await fetch(`/api/skills/download?skillId=${encodeURIComponent(s.id)}`);
                                const d = await res.json();
                                if (!res.ok) throw new Error(d.error || "Download failed");
                                if (d.downloadUrl) window.location.href = d.downloadUrl;
                              } catch (e: any) {
                                showToast(e?.message || "Download failed", "error");
                              } finally {
                                setDownloadingItem(null);
                              }
                            }}
                            className="flex-1 rounded-full bg-accent hover:bg-accent-hover px-4 py-2 text-xs font-semibold text-white transition cursor-pointer disabled:opacity-60"
                          >
                            {downloadingItem === s.id ? "Preparing..." : "Download Skill"}
                          </button>
                          {s.status === "published" && (
                            <Link
                              href={`/agent-skills/${s.slug}`}
                              className="rounded-full border border-line px-3.5 py-2 text-xs font-medium text-ink hover:border-accent"
                            >
                              Details
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* MY ASSETS */}
          {activeTab === "assets" && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-ink">My Assets</h2>
                  <p className="text-xs text-mute">
                    Unlocked characters, backgrounds, and asset packs with secure original downloads.
                  </p>
                </div>
                <Link
                  href="/assets"
                  className="rounded-full border border-line bg-card px-4 py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent transition self-start"
                >
                  Explore Asset Store →
                </Link>
              </div>

              {myAssets.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line bg-card/70 p-8 text-center">
                  <p className="font-serif text-lg font-semibold text-ink">No creative assets unlocked yet</p>
                  <p className="mt-1 text-xs text-mute">
                    Explore characters and cinematic backgrounds in the SceneCue Asset Store.
                  </p>
                  <Link
                    href="/assets"
                    className="mt-4 inline-flex rounded-full bg-accent px-5 py-2 text-xs font-semibold text-white"
                  >
                    Browse Asset Store
                  </Link>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {myAssets.map((row) => {
                    const a = row.creative_assets;
                    if (!a) return null;
                    return (
                      <div key={row.id} className="rounded-2xl border border-line bg-card overflow-hidden flex flex-col justify-between">
                        <div>
                          <div className="aspect-[16/10] bg-subtle overflow-hidden">
                            {a.cover_image_url ? (
                              <img src={a.cover_image_url} alt={a.title} className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-xs text-mute">Asset</div>
                            )}
                          </div>
                          <div className="p-4">
                            <div className="flex items-center justify-between gap-2 text-[10px] text-mute">
                              <span className="capitalize font-semibold text-accent">{a.category}</span>
                              <span>{formatLongDate(row.granted_at)}</span>
                            </div>
                            <h3 className="mt-1 font-serif text-base font-semibold text-ink">{a.title}</h3>
                            <p className="mt-0.5 text-[11px] text-mute">
                              {a.asset_type === "pack" ? `Pack • ${a.asset_count} files` : "Individual"} • {(a.file_formats || ["PNG"]).join(", ")}
                            </p>
                          </div>
                        </div>
                        <div className="p-4 pt-0 flex items-center gap-2">
                          <button
                            type="button"
                            disabled={downloadingItem === a.id}
                            onClick={async () => {
                              setDownloadingItem(a.id);
                              try {
                                const res = await fetch(`/api/assets/download?assetId=${encodeURIComponent(a.id)}`);
                                const d = await res.json();
                                if (!res.ok) throw new Error(d.error || "Download failed");
                                if (d.downloadUrl) window.location.href = d.downloadUrl;
                              } catch (e: any) {
                                showToast(e?.message || "Download failed", "error");
                              } finally {
                                setDownloadingItem(null);
                              }
                            }}
                            className="flex-1 rounded-full bg-accent hover:bg-accent-hover px-4 py-2 text-xs font-semibold text-white transition cursor-pointer disabled:opacity-60"
                          >
                            {downloadingItem === a.id ? "Preparing..." : "Secure Download"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* FAVOURITES */}
          {activeTab === "favorites" && (
            <div className="space-y-5">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-ink">Saved Favourites</h2>
                <p className="text-xs text-mute">
                  Prompts you bookmarked for future projects. Owned and unowned states are clearly marked.
                </p>
              </div>

              {savedPrompts.length > 0 && (
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={favSearch}
                    onChange={(e) => setFavSearch(e.target.value)}
                    placeholder="Search saved prompts..."
                    className="flex-1 rounded-xl border border-line bg-card px-4 py-2 text-xs text-ink outline-none focus:border-accent"
                  />
                  <select
                    value={favCategory}
                    onChange={(e) => setFavCategory(e.target.value)}
                    className="rounded-xl border border-line bg-card px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                  >
                    {favCategories.map((c) => (
                      <option key={c} value={c}>{c === "All" ? "All Categories" : c}</option>
                    ))}
                  </select>
                </div>
              )}

              {loadingFavorites ? (
                <div className="py-12 text-center text-xs text-mute">Loading saved prompts...</div>
              ) : filteredFavorites.length === 0 ? (
                <div className="rounded-2xl border border-line bg-card p-10 text-center">
                  <h3 className="font-serif text-xl font-semibold text-ink">No saved prompts</h3>
                  <p className="mt-1 text-xs text-mute">
                    Tap the bookmark button on any prompt card to save it here.
                  </p>
                  <Link
                    href="/#browse"
                    className="mt-4 inline-block rounded-full bg-accent px-5 py-2.5 text-xs font-semibold text-white"
                  >
                    Browse Prompts
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredFavorites.map((p) => (
                    <PromptCard key={p.id || p.slug} p={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CREDITS */}
          {activeTab === "credits" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-accent/30 bg-accent/5 p-5">
                  <p className="text-xs text-mute">Total Available Credits</p>
                  <p className="mt-1 font-serif text-3xl font-bold text-ink">
                    {wallet?.totalBalance ?? 0}
                  </p>
                  <p className="mt-1 text-[11px] text-mute">1 credit = ₦100 prompt value</p>
                </div>
                <div className="rounded-2xl border border-line bg-card p-5">
                  <p className="text-xs text-mute">Purchased Credits</p>
                  <p className="mt-1 font-serif text-2xl font-bold text-ink">
                    {wallet?.purchasedBalance ?? 0}
                  </p>
                  <p className="mt-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                    Never expire
                  </p>
                </div>
                <div className="rounded-2xl border border-line bg-card p-5">
                  <p className="text-xs text-mute">Monthly Credits</p>
                  <p className="mt-1 font-serif text-2xl font-bold text-ink">
                    {wallet?.subscriptionBalance ?? 0}
                  </p>
                  <p className="mt-1 text-[11px] text-mute">
                    {expirationDate
                      ? `Expires ${formatLongDate(expirationDate)}`
                      : "Spent first before purchased credits"}
                  </p>
                </div>
              </div>

              {hasActiveProAccess && (
                <div className="rounded-2xl border border-line bg-card p-4 sm:p-5 shadow-2xs space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-ink">Monthly Credits Usage</span>
                    <span className="text-mute">
                      <strong className="text-ink">{monthlyRemaining}</strong> / {monthlyAllowance} remaining
                      {expirationDate ? ` • Expires ${formatLongDate(expirationDate)}` : ""}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
                    <div
                      className="h-full rounded-full bg-accent transition-all duration-300"
                      style={{ width: `${monthlyRemainingPct}%` }}
                    />
                  </div>
                </div>
              )}

              <CreditPurchaseWidget returnPath="/account?tab=credits" />

              <div className="rounded-2xl border border-line bg-card p-5 shadow-2xs">
                <h3 className="font-serif text-lg font-semibold text-ink pb-3 border-b border-line/60">
                  Credit Ledger &amp; History
                </h3>
                {creditLedger.length === 0 ? (
                  <p className="py-8 text-center text-xs text-mute">
                    No credit transactions yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[520px]">
                      <thead className="text-[11px] uppercase tracking-wider text-mute border-b border-line">
                        <tr>
                          <th className="py-3">Date</th>
                          <th>Activity</th>
                          <th>Source</th>
                          <th>Change</th>
                          <th>Balance After</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line/60">
                        {creditLedger.map((entry) => (
                          <tr key={entry.id}>
                            <td className="py-3 text-mute">
                              {formatLongDate(entry.createdAt)}
                            </td>
                            <td className="py-3">
                              <p className="font-medium text-ink">
                                {entry.promptTitle || entry.reason || entry.entryType}
                              </p>
                              {entry.reference && (
                                <p className="text-[10px] font-mono text-mute">{entry.reference}</p>
                              )}
                            </td>
                            <td className="capitalize text-mute">
                              {entry.source === "subscription" ? "Monthly Credits" : entry.source}
                            </td>
                            <td
                              className={`font-mono font-bold ${
                                entry.amount >= 0
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-ink"
                              }`}
                            >
                              {entry.amount >= 0 ? `+${entry.amount}` : entry.amount}
                            </td>
                            <td className="font-mono text-ink">{entry.balanceAfter}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MEMBERSHIP */}
          {activeTab === "membership" && (
            <div className="space-y-6">
              {verifyingSub && (
                <div className="rounded-xl border border-accent/30 bg-accent/10 p-4 text-xs text-ink">
                  Verifying your SceneCue Pro subscription with Paystack...
                </div>
              )}

              <div className="rounded-2xl border border-line bg-card p-6 shadow-2xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line/60 pb-4">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                      Current Membership
                    </span>
                    <h2 className="mt-1 font-serif text-2xl font-semibold text-ink">
                      {hasActiveProAccess ? "SceneCue Pro" : "SceneCue Explorer (Free)"}
                    </h2>
                    {subscription && (
                      <p className="mt-1 text-xs text-mute">
                        Status:{" "}
                        <strong className="text-ink uppercase">{subscription.status}</strong>
                        {subscription.currentPeriodEnd && (
                          <>
                            {" "}
                            • {subscription.cancelAtPeriodEnd ? "Access until" : "Next renewal"}{" "}
                            <strong>
                              {formatLongDate(subscription.currentPeriodEnd)}
                            </strong>
                          </>
                        )}
                      </p>
                    )}
                  </div>

                  {hasActiveProAccess ? (
                    <div className="flex flex-wrap gap-2">
                      {subscription?.paystackSubscriptionCode && (
                        <button
                          type="button"
                          disabled={subActionLoading}
                          onClick={() => handleManageSub("manage_link")}
                          className="rounded-full border border-line bg-subtle px-4 py-2 text-xs font-semibold text-ink hover:border-accent transition cursor-pointer"
                        >
                          Manage Payment Method
                        </button>
                      )}
                      {subscription?.status === "non_renewing" ? (
                        <button
                          type="button"
                          disabled={subActionLoading}
                          onClick={() => handleManageSub("reactivate")}
                          className="rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover transition cursor-pointer"
                        >
                          Reactivate Auto-Renewal
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={subActionLoading}
                          onClick={() => handleManageSub("cancel")}
                          className="rounded-full border border-red-300 bg-red-50 dark:bg-red-950/30 dark:border-red-900 px-4 py-2 text-xs font-semibold text-red-700 dark:text-red-300 hover:opacity-90 transition cursor-pointer"
                        >
                          Cancel Subscription
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={subActionLoading}
                      onClick={handleUpgradeToPro}
                      className="rounded-full bg-accent px-6 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-accent-hover transition cursor-pointer"
                    >
                      {subActionLoading
                        ? "Connecting..."
                        : `Upgrade to Pro — ${naira(proPlan?.price_kobo || 499900)}/month`}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="rounded-xl border border-line bg-subtle/40 p-4 space-y-2">
                    <p className="font-semibold text-ink">SceneCue Explorer (Free)</p>
                    <p className="text-mute">
                      Free prompts, video previews, favourites, Where to Use directory, individual prompt &amp; credit purchases.
                    </p>
                  </div>
                  <div className="rounded-xl border border-accent/30 bg-accent/5 p-4 space-y-2">
                    <p className="font-semibold text-ink">
                      SceneCue Pro ({naira(proPlan?.price_kobo || 499900)}/month)
                    </p>
                    <p className="text-mute">
                      {proPlan?.monthly_credits || 75} monthly credits (₦7,500 value) and early access to selected new prompts.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TRANSACTIONS */}
          {activeTab === "transactions" && (
            <div className="rounded-2xl border border-line bg-card p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line/60 pb-4">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-ink">
                    Payment &amp; Transaction History
                  </h2>
                  <p className="text-xs text-mute">
                    All prompt purchases, credit top-ups, and subscription renewals.
                  </p>
                </div>
                <select
                  value={txTypeFilter}
                  onChange={(e) => {
                    setTxTypeFilter(e.target.value);
                    setTxPage(1);
                  }}
                  className="rounded-xl border border-line bg-subtle px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                >
                  {txTypes.map((t) => (
                    <option key={t} value={t}>{t === "All" ? "All Types" : t}</option>
                  ))}
                </select>
              </div>

              {paginatedTransactions.length === 0 ? (
                <p className="py-10 text-center text-xs text-mute">No transactions found.</p>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[600px]">
                      <thead className="border-b border-line text-[11px] uppercase tracking-wider text-mute">
                        <tr>
                          <th className="py-3">Date</th>
                          <th>Type</th>
                          <th>Details</th>
                          <th>Amount / Credits</th>
                          <th>Reference</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line/60">
                        {paginatedTransactions.map((tx) => (
                          <tr key={tx.id}>
                            <td className="py-3 text-mute">
                              {formatLongDate(tx.date)}
                            </td>
                            <td className="font-medium text-ink">{tx.type}</td>
                            <td className="text-mute">{tx.description}</td>
                            <td className="font-semibold text-ink">
                              {tx.amountKobo > 0 ? naira(tx.amountKobo) : "—"}
                              {tx.credits ? ` (${tx.credits} Credits)` : ""}
                            </td>
                            <td className="font-mono text-[11px] text-mute">{tx.reference}</td>
                            <td>
                              <StatusBadge status={tx.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {totalTxPages > 1 && (
                    <div className="flex items-center justify-between pt-3 border-t border-line/60 text-xs">
                      <span className="text-mute">
                        Page {txPage} of {totalTxPages}
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={txPage <= 1}
                          onClick={() => setTxPage((p) => p - 1)}
                          className="rounded-full border border-line px-3 py-1 disabled:opacity-40 cursor-pointer"
                        >
                          Previous
                        </button>
                        <button
                          type="button"
                          disabled={txPage >= totalTxPages}
                          onClick={() => setTxPage((p) => p + 1)}
                          className="rounded-full border border-line px-3 py-1 disabled:opacity-40 cursor-pointer"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* SETTINGS */}
          {activeTab === "settings" && (
            <div className="rounded-2xl border border-line bg-card p-6 shadow-2xs space-y-6">
              <div>
                <h2 className="font-serif text-xl font-semibold text-ink">Account Settings</h2>
                <p className="text-xs text-mute">
                  Manage your profile, appearance, and session security.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 text-xs">
                <div className="rounded-xl border border-line bg-subtle/40 p-4">
                  <span className="text-mute uppercase tracking-wider text-[10px]">Name</span>
                  <p className="mt-1 font-semibold text-ink">{user?.name}</p>
                </div>
                <div className="rounded-xl border border-line bg-subtle/40 p-4">
                  <span className="text-mute uppercase tracking-wider text-[10px]">Verified Google Email</span>
                  <p className="mt-1 font-semibold text-ink">{customerEmail}</p>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-line bg-subtle/40 p-4">
                <div>
                  <p className="text-xs font-semibold text-ink">Theme Appearance</p>
                  <p className="text-[11px] text-mute">Switch between Light and Dark mode</p>
                </div>
                <ThemeToggle />
              </div>

              <div className="pt-4 border-t border-line/60 flex justify-between items-center">
                <p className="text-[11px] text-mute">
                  Signed in securely via Google OAuth.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    signOut();
                    showToast("Signed out successfully.", "info");
                  }}
                  className="rounded-full border border-red-300 px-5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/30 transition cursor-pointer"
                >
                  Sign out
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
