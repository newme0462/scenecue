"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { naira } from "@/lib/data";
import SearchablePromptSelect from "@/components/SearchablePromptSelect";
import AdminEcosystemPanel from "@/components/AdminEcosystemPanel";
import AdminMarketplacePanel, { type MarketplaceAdminMode } from "@/components/AdminMarketplacePanel";

interface PromptItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  model_name?: string;
  tags: string[];
  preview_video_url: string;
  thumbnail_url: string | null;
  is_free: boolean;
  price_kobo: number;
  credit_cost?: number | null;
  credit_override?: boolean;
  early_access_pro?: boolean;
  needs_credit_review?: boolean;
  status: "published" | "draft" | "archived" | string;
  has_character_sheet?: boolean;
  character_sheet_url?: string | null;
  content?: string;
  created_at?: string;
}

interface PromoCodeItem {
  id: string;
  prompt_id: string;
  prompt_title: string;
  prompt_slug: string;
  label: string;
  max_uses: number;
  uses_count: number;
  active: boolean;
  expires_at: string | null;
  created_at: string;
}

interface PurchaseItem {
  id: string;
  prompt_slug?: string;
  customer_email: string;
  reference: string;
  amount_kobo: number;
  payment_method: string;
  status: string;
  created_at: string;
}

type TabType =
  | "Overview"
  | "Prompts"
  | "Add prompt"
  | "Edit prompt"
  | "Agent Skills"
  | "Asset Store"
  | "AI Tools"
  | "Seasonal Themes"
  | "Marketplace Analytics"
  | "Credits"
  | "Memberships"
  | "Promo codes"
  | "Purchases";

export default function AdminDashboard() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<TabType>("Overview");
  const [loading, setLoading] = useState(true);
  const [prompts, setPrompts] = useState<PromptItem[]>([]);
  const [promos, setPromos] = useState<PromoCodeItem[]>([]);
  const [purchases, setPurchases] = useState<PurchaseItem[]>([]);
  const [stats, setStats] = useState({ totalRevenueKobo: 0, totalSalesCount: 0 });

  // Prompt Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formCategory, setFormCategory] = useState("3D Animation");
  const [formModel, setFormModel] = useState("Seedance 2.5");
  const [formTags, setFormTags] = useState("animation, stylized, 4k");
  const [formVideoUrl, setFormVideoUrl] = useState("");
  const [formThumbnailUrl, setFormThumbnailUrl] = useState("");
  const [formCharacterSheetUrl, setFormCharacterSheetUrl] = useState("");
  const [formIsFree, setFormIsFree] = useState(false);
  const [formPriceNaira, setFormPriceNaira] = useState("1500");
  const [formCreditOverride, setFormCreditOverride] = useState(false);
  const [formCreditCost, setFormCreditCost] = useState("15");
  const [formEarlyAccessPro, setFormEarlyAccessPro] = useState(false);
  const [formStatus, setFormStatus] = useState("published");
  const [formDescription, setFormDescription] = useState("");
  const [formContent, setFormContent] = useState("");
  const [savingPrompt, setSavingPrompt] = useState(false);
  const [formMessage, setFormMessage] = useState<{ text: string; error?: boolean } | null>(null);

  // Promo Form State
  const [promoPromptId, setPromoPromptId] = useState("");
  const [promoLabel, setPromoLabel] = useState("");
  const [promoCodeInput, setPromoCodeInput] = useState("");
  const [promoMaxUses, setPromoMaxUses] = useState("10");
  const [promoDays, setPromoDays] = useState("30");
  const [creatingPromo, setCreatingPromo] = useState(false);
  const [newlyCreatedCode, setNewlyCreatedCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Prompts Search & Filter State
  const [promptSearchQuery, setPromptSearchQuery] = useState("");
  const [promptCategoryFilter, setPromptCategoryFilter] = useState("All");
  const [promptStatusFilter, setPromptStatusFilter] = useState("All");

  // Promo Codes Search & Filter State
  const [promoSearchQuery, setPromoSearchQuery] = useState("");
  const [promoStatusFilter, setPromoStatusFilter] = useState("All");

  const fetchAllData = async () => {
    try {
      setLoading(true);

      const [promptsRes, promosRes, purchasesRes] = await Promise.all([
        fetch("/api/admin/prompts"),
        fetch("/api/admin/promos"),
        fetch("/api/admin/purchases"),
      ]);

      if (promptsRes.status === 401) {
        router.push("/admin/login");
        return;
      }

      if (promptsRes.ok) {
        const data = await promptsRes.json();
        setPrompts(data.prompts || []);
        if (data.prompts?.length && !promoPromptId) {
          setPromoPromptId(data.prompts[0].id);
        }
      }

      if (promosRes.ok) {
        const data = await promosRes.json();
        setPromos(data.promos || []);
      }

      if (purchasesRes.ok) {
        const data = await purchasesRes.json();
        setPurchases(data.purchases || []);
        if (data.stats) {
          setStats(data.stats);
        }
      }
    } catch (err) {
      console.error("Failed to load admin data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } catch {
      router.push("/admin/login");
    }
  };

  const handleTogglePublish = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === "published" ? "draft" : "published";
    try {
      const res = await fetch(`/api/admin/prompts/${id}/publish`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        setPrompts((prev) =>
          prev.map((p) => (p.id === id ? { ...p, status: nextStatus } : p))
        );
      }
    } catch (err) {
      console.error("Toggle publish failed:", err);
    }
  };

  const handleDeletePrompt = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to permanently delete "${title}"?`)) return;

    try {
      const res = await fetch(`/api/admin/prompts/${id}`, { method: "DELETE" });
      if (res.ok) {
        setPrompts((prev) => prev.filter((p) => p.id !== id));
      }
    } catch (err) {
      console.error("Delete prompt failed:", err);
    }
  };

  const handleStartEdit = (p: PromptItem) => {
    setEditingId(p.id);
    setFormTitle(p.title);
    setFormSlug(p.slug);
    setFormCategory(p.category);
    setFormModel(p.model_name || "Seedance 2.5");
    setFormTags(Array.isArray(p.tags) ? p.tags.join(", ") : "");
    setFormVideoUrl(p.preview_video_url);
    setFormThumbnailUrl(p.thumbnail_url || "");
    setFormCharacterSheetUrl(p.character_sheet_url || "");
    setFormIsFree(p.is_free);
    setFormPriceNaira((p.price_kobo / 100).toString());
    setFormCreditOverride(Boolean(p.credit_override));
    setFormCreditCost(
      p.credit_cost !== undefined && p.credit_cost !== null
        ? String(p.credit_cost)
        : String(Math.ceil((p.price_kobo || 0) / 10000))
    );
    setFormEarlyAccessPro(Boolean(p.early_access_pro));
    setFormStatus(p.status);
    setFormDescription(p.description);
    setFormContent(p.content || "");
    setFormMessage(null);
    setActiveTab("Add prompt");
  };

  const handleResetForm = () => {
    setEditingId(null);
    setFormTitle("");
    setFormSlug("");
    setFormCategory("3D Animation");
    setFormModel("Seedance 2.5");
    setFormTags("animation, stylized, 4k");
    setFormVideoUrl("");
    setFormThumbnailUrl("");
    setFormCharacterSheetUrl("");
    setFormIsFree(false);
    setFormPriceNaira("1500");
    setFormCreditOverride(false);
    setFormCreditCost("15");
    setFormEarlyAccessPro(false);
    setFormStatus("published");
    setFormDescription("");
    setFormContent("");
    setFormMessage(null);
  };

  const handleSavePrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrompt(true);
    setFormMessage(null);

    const priceKobo = formIsFree ? 0 : Math.round(parseFloat(formPriceNaira || "0") * 100);

    const payload = {
      title: formTitle,
      slug: formSlug || formTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      category: formCategory,
      model_name: formModel.trim() || "Seedance 2.5",
      tags: formTags.split(",").map((t) => t.trim()).filter(Boolean),
      preview_video_url: formVideoUrl,
      thumbnail_url: formThumbnailUrl || null,
      is_free: formIsFree,
      price_kobo: priceKobo,
      credit_override: !formIsFree && formCreditOverride,
      credit_cost: formIsFree ? 0 : formCreditOverride ? parseInt(formCreditCost || "0", 10) : Math.ceil(priceKobo / 10000),
      early_access_pro: formEarlyAccessPro,
      character_sheet_url: !formIsFree && formCharacterSheetUrl ? formCharacterSheetUrl.trim() : null,
      status: formStatus,
      description: formDescription,
      content: formContent,
    };

    try {
      const url = editingId ? `/api/admin/prompts/${editingId}` : "/api/admin/prompts";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to save prompt");
      }

      setFormMessage({
        text: editingId ? "Prompt updated successfully!" : "Prompt created successfully!",
      });

      fetchAllData();

      if (!editingId) {
        handleResetForm();
      }
    } catch (err: any) {
      setFormMessage({ text: err.message, error: true });
    } finally {
      setSavingPrompt(false);
    }
  };

  const handleGenerateRandomPromoCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "PROMO-";
    for (let i = 0; i < 4; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
    code += "-";
    for (let i = 0; i < 4; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
    setPromoCodeInput(code);
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingPromo(true);
    setNewlyCreatedCode(null);
    setCopiedCode(false);

    try {
      const expiryDate = new Date(Date.now() + parseInt(promoDays, 10) * 24 * 60 * 60 * 1000).toISOString();

      const res = await fetch("/api/admin/promos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt_id: promoPromptId || (prompts[0] ? prompts[0].id : null),
          label: promoLabel.trim() || `Promo: ${promoCodeInput.trim().toUpperCase()}`,
          code: promoCodeInput.trim().toUpperCase(),
          max_uses: parseInt(promoMaxUses, 10) || 10,
          expires_at: expiryDate,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create promo code");
      }

      setNewlyCreatedCode(data.rawCode);
      setPromoCodeInput("");
      setPromoLabel("");
      fetchAllData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setCreatingPromo(false);
    }
  };

  const handleDeletePromo = async (id: string) => {
    if (!confirm("Are you sure you want to delete this promotional code?")) return;
    try {
      const res = await fetch(`/api/admin/promos?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setPromos((prev) => prev.filter((p) => p.id !== id));
      }
    } catch (err) {
      console.error("Delete promo code error:", err);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const publishedCount = prompts.filter((p) => p.status === "published").length;
  const draftCount = prompts.filter((p) => p.status === "draft").length;

  // Dynamic category list from library prompts
  const promptCategories = useMemo(() => {
    const unique = Array.from(new Set(prompts.map((p) => p.category))).filter(Boolean);
    return ["All", ...unique];
  }, [prompts]);

  // Filter library prompts by search query, category, and status
  const filteredPrompts = useMemo(() => {
    const q = promptSearchQuery.trim().toLowerCase();
    return prompts.filter((p) => {
      if (promptStatusFilter !== "All" && p.status !== promptStatusFilter) {
        return false;
      }
      if (promptCategoryFilter !== "All" && p.category.toLowerCase() !== promptCategoryFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      const title = p.title || "";
      const slug = p.slug || "";
      const category = p.category || "";
      const model = p.model_name || "Seedance 2.5";
      const tags = Array.isArray(p.tags) ? p.tags.join(" ") : (typeof p.tags === "string" ? p.tags : "");
      const haystack = `${title} ${slug} ${category} ${model} ${tags}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [prompts, promptSearchQuery, promptCategoryFilter, promptStatusFilter]);

  // Filter promo codes by search query and status
  const filteredPromos = useMemo(() => {
    const q = promoSearchQuery.trim().toLowerCase();
    return promos.filter((pr) => {
      const isExpired = pr.expires_at ? new Date(pr.expires_at) < new Date() : false;
      const isExhausted = pr.uses_count >= pr.max_uses;
      const isActive = pr.active && !isExhausted && !isExpired;

      if (promoStatusFilter === "Active" && !isActive) return false;
      if (promoStatusFilter === "Inactive" && pr.active) return false;
      if (promoStatusFilter === "Expired" && !isExpired) return false;
      if (promoStatusFilter === "Exhausted" && !isExhausted) return false;

      if (!q) return true;
      const label = pr.label || "";
      const title = pr.prompt_title || "";
      const slug = pr.prompt_slug || "";
      const haystack = `${label} ${title} ${slug}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [promos, promoSearchQuery, promoStatusFilter]);

  const statCards = [
    ["Total Prompts", prompts.length],
    ["Published", publishedCount],
    ["Drafts", draftCount],
    ["Verified Sales", stats.totalSalesCount],
    ["Total Revenue", naira(stats.totalRevenueKobo)],
  ];

  const inputClass =
    "mt-1.5 w-full rounded-xl border border-line bg-subtle px-3.5 py-2.5 text-base sm:text-sm text-ink outline-none transition focus:border-accent";

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-5 py-6 sm:py-8 md:py-12">
      {/* Top Header */}
      <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-accent">Staff Portal</span>
          <h1 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-ink">Admin Dashboard</h1>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/"
            target="_blank"
            className="rounded-full border border-line bg-card px-4 py-2 text-xs font-medium text-mute hover:border-accent hover:text-ink transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
          >
            Live Site ↗
          </Link>
          <button
            onClick={handleLogout}
            className="rounded-full bg-subtle border border-line px-4 py-2 text-xs font-medium text-ink hover:border-red-400 hover:text-red-600 transition focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:outline-none"
          >
            Sign out
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-6 md:gap-8 md:flex-row">
        {/* Sidebar Nav */}
        <aside className="md:w-52 shrink-0">
          <nav className="flex items-center md:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-2 md:pb-0">
            {(
              [
                "Overview",
                "Prompts",
                editingId ? "Edit prompt" : "Add prompt",
                "Agent Skills",
                "Asset Store",
                "AI Tools",
                "Seasonal Themes",
                "Marketplace Analytics",
                "Credits",
                "Memberships",
                "Promo codes",
                "Purchases",
              ] as TabType[]
            ).map(
              (n) => {
                const isSelected = activeTab === (n === "Edit prompt" ? "Add prompt" : n);
                return (
                  <button
                    key={n}
                    onClick={() => {
                      if (n !== "Edit prompt" && editingId) {
                        handleResetForm();
                      }
                      setActiveTab(n === "Edit prompt" ? "Add prompt" : n);
                    }}
                    className={`whitespace-nowrap rounded-xl px-3.5 sm:px-4 py-2 sm:py-2.5 text-left text-xs sm:text-sm font-medium transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none min-h-[38px] ${
                      isSelected
                        ? "bg-accent text-paper font-semibold shadow-xs"
                        : "text-mute hover:bg-card hover:text-ink border border-transparent hover:border-line"
                    }`}
                  >
                    {n}
                  </button>
                );
              }
            )}
          </nav>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 space-y-6 sm:space-y-8 min-w-0">
          {/* TAB 1: OVERVIEW */}
          {activeTab === "Overview" && (
            <div className="space-y-6 sm:space-y-8">
              {/* Stat Cards */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {statCards.map(([label, val]) => (
                  <div key={label.toString()} className="rounded-2xl border border-line bg-card p-3.5 sm:p-4 shadow-2xs">
                    <p className="text-xs font-medium text-mute">{label}</p>
                    <p className="mt-1 font-serif text-xl sm:text-2xl font-bold text-ink">{val}</p>
                  </div>
                ))}
              </div>

              {/* Recent Prompts Quick View */}
              <div className="rounded-2xl border border-line bg-card p-4 sm:p-6 shadow-2xs">
                <div className="flex items-center justify-between border-b border-line pb-4">
                  <h2 className="font-serif text-xl font-semibold text-ink">Recent Prompts</h2>
                  <button
                    onClick={() => {
                      handleResetForm();
                      setActiveTab("Add prompt");
                    }}
                    className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-paper hover:bg-accent-hover transition"
                  >
                    + New Prompt
                  </button>
                </div>

                <div className="mt-4 sm:hidden text-[11px] text-mute flex items-center justify-between pb-1">
                  <span>Swipe table horizontally</span>
                  <span>→</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm min-w-[580px]">
                    <thead className="text-xs uppercase tracking-wider text-mute border-b border-line">
                      <tr>
                        <th className="py-2.5">Title</th>
                        <th>Model</th>
                        <th>Category</th>
                        <th>Access</th>
                        <th>Price</th>
                        <th>Status</th>
                        <th className="text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/60">
                      {prompts.slice(0, 5).map((p) => (
                        <tr key={p.id || p.slug}>
                          <td className="py-3 font-medium text-ink">{p.title}</td>
                          <td>
                            <span className="rounded-md border border-line bg-subtle px-2 py-0.5 text-xs font-medium text-ink">
                              {p.model_name || "Seedance 2.5"}
                            </span>
                          </td>
                          <td className="text-mute">{p.category}</td>
                          <td>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                p.is_free ? "bg-accent/10 text-accent" : "bg-subtle text-ink"
                              }`}
                            >
                              {p.is_free ? "Free" : "Premium"}
                            </span>
                          </td>
                          <td className="text-ink">{p.is_free ? "₦0" : naira(p.price_kobo)}</td>
                          <td>
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                p.status === "published"
                                  ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
                                  : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300"
                              }`}
                            >
                              {p.status}
                            </span>
                          </td>
                          <td className="text-right">
                            <button
                              onClick={() => handleStartEdit(p)}
                              className="text-xs font-semibold text-accent hover:underline"
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PROMPTS LIST */}
          {activeTab === "Prompts" && (
            <div className="rounded-2xl border border-line bg-card p-6 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-ink">All Library Prompts</h2>
                  <p className="mt-1 text-xs text-mute">Manage and publish prompts from your Supabase database.</p>
                </div>
                <button
                  onClick={() => {
                    handleResetForm();
                    setActiveTab("Add prompt");
                  }}
                  className="rounded-full bg-accent px-4 py-2 text-xs font-semibold text-paper hover:bg-accent-hover transition"
                >
                  + Add New Prompt
                </button>
              </div>

              {/* Prompts Search & Filter Toolbar */}
              <div className="mt-4 space-y-3">
                <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
                  {/* Search Input */}
                  <div className="relative flex-1">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mute pointer-events-none">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="11" cy="11" r="8" />
                        <path d="m21 21-4.3-4.3" />
                      </svg>
                    </span>
                    <input
                      type="text"
                      value={promptSearchQuery}
                      onChange={(e) => setPromptSearchQuery(e.target.value)}
                      placeholder="Search title, slug, model, category, tags..."
                      aria-label="Search library prompts"
                      className="w-full rounded-xl border border-line bg-subtle pl-10 pr-9 py-2 text-base sm:text-xs text-ink outline-none transition focus:border-accent focus:ring-1 focus:ring-accent"
                    />
                    {promptSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setPromptSearchQuery("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full text-xs text-mute hover:text-ink hover:bg-card transition"
                        aria-label="Clear prompt search"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {/* Filter Selects */}
                  <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                    {/* Category Filter */}
                    <select
                      value={promptCategoryFilter}
                      onChange={(e) => setPromptCategoryFilter(e.target.value)}
                      className="rounded-xl border border-line bg-subtle px-3 py-2 text-xs text-ink outline-none transition focus:border-accent"
                      aria-label="Filter by category"
                    >
                      <option value="All">All Categories</option>
                      {promptCategories
                        .filter((c) => c !== "All")
                        .map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                    </select>

                    {/* Status Filter */}
                    <select
                      value={promptStatusFilter}
                      onChange={(e) => setPromptStatusFilter(e.target.value)}
                      className="rounded-xl border border-line bg-subtle px-3 py-2 text-xs text-ink outline-none transition focus:border-accent"
                      aria-label="Filter by status"
                    >
                      <option value="All">All Statuses</option>
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                      <option value="archived">Archived</option>
                    </select>

                    {/* Reset Button */}
                    {(promptSearchQuery.trim() !== "" ||
                      promptCategoryFilter !== "All" ||
                      promptStatusFilter !== "All") && (
                      <button
                        type="button"
                        onClick={() => {
                          setPromptSearchQuery("");
                          setPromptCategoryFilter("All");
                          setPromptStatusFilter("All");
                        }}
                        className="rounded-xl border border-line bg-subtle px-3 py-2 text-xs font-medium text-mute hover:text-ink hover:border-accent transition shrink-0"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                {/* Match Counter */}
                <div className="flex items-center justify-between text-xs text-mute px-1">
                  <span>
                    Showing <strong className="text-ink">{filteredPrompts.length}</strong> of {prompts.length} prompt
                    {prompts.length === 1 ? "" : "s"}
                    {(promptSearchQuery.trim() ||
                      promptCategoryFilter !== "All" ||
                      promptStatusFilter !== "All") && " (filtered)"}
                  </span>
                </div>
              </div>

              <div className="mt-4 sm:hidden text-[11px] text-mute flex items-center justify-between pb-1">
                <span>Swipe table horizontally</span>
                <span>→</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[620px]">
                  <thead className="border-b border-line text-xs uppercase tracking-wider text-mute">
                    <tr>
                      <th className="py-3">Title</th>
                      <th>Model</th>
                      <th>Category</th>
                      <th>Access</th>
                      <th>Price</th>
                      <th>Status</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60">
                    {filteredPrompts.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center">
                          <div className="mx-auto max-w-sm space-y-2">
                            <div className="text-2xl">🔍</div>
                            <p className="text-sm font-medium text-ink">
                              No prompts match your search or filter
                            </p>
                            <p className="text-xs text-mute">
                              {promptSearchQuery
                                ? `No results found for "${promptSearchQuery}". Try adjusting your keywords or clearing the filter.`
                                : "No prompts match the active category or status filter."}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setPromptSearchQuery("");
                                setPromptCategoryFilter("All");
                                setPromptStatusFilter("All");
                              }}
                              className="mt-3 inline-flex items-center rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-paper hover:bg-accent-hover transition"
                            >
                              Reset Filters
                            </button>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredPrompts.map((p) => (
                        <tr key={p.id || p.slug} className="hover:bg-subtle/40 transition">
                          <td className="py-3 font-medium text-ink">
                            <Link
                              href={`/prompts/${p.slug}`}
                              target="_blank"
                              className="hover:text-accent hover:underline"
                            >
                              {p.title}
                            </Link>
                            {(p.has_character_sheet || p.character_sheet_url) && (
                              <span className="ml-2 inline-flex items-center rounded-md bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/60 px-1.5 py-0.5 text-[10px] font-semibold text-purple-700 dark:text-purple-300">
                                PNG Sheet
                              </span>
                            )}
                            <div className="text-[11px] text-mute">/{p.slug}</div>
                          </td>
                          <td>
                            <span className="rounded-md border border-line bg-subtle px-2 py-0.5 text-xs font-medium text-ink">
                              {p.model_name || "Seedance 2.5"}
                            </span>
                          </td>
                          <td className="text-mute">{p.category}</td>
                          <td>{p.is_free ? "Free" : "Premium"}</td>
                          <td className="font-medium text-ink">
                            {p.is_free ? "₦0" : naira(p.price_kobo)}
                            {!p.is_free && (
                              <span className="ml-1.5 text-[10px] font-semibold text-accent">
                                ({p.credit_override && p.credit_cost !== null && p.credit_cost !== undefined ? p.credit_cost : Math.ceil(p.price_kobo / 10000)} cr)
                              </span>
                            )}
                            {p.needs_credit_review && (
                              <span className="ml-1.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                Review ₦100
                              </span>
                            )}
                          </td>
                          <td>
                            <button
                              onClick={() => handleTogglePublish(p.id, p.status)}
                              className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition ${
                                p.status === "published"
                                  ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 hover:opacity-80"
                                  : "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 hover:opacity-80"
                              }`}
                              title="Click to toggle status"
                            >
                              {p.status === "published" ? "Published ✓" : "Draft ✎"}
                            </button>
                          </td>
                          <td className="space-x-3 text-right">
                            <button
                              onClick={() => handleStartEdit(p)}
                              className="text-xs font-semibold text-accent hover:underline"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeletePrompt(p.id, p.title)}
                              className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: ADD / EDIT PROMPT */}
          {activeTab === "Add prompt" && (
            <div className="rounded-2xl border border-line bg-card p-6 md:p-8 shadow-2xs">
              <div className="flex items-center justify-between border-b border-line pb-4">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-ink">
                    {editingId ? "Edit Prompt" : "Create New Prompt"}
                  </h2>
                  <p className="mt-1 text-xs text-mute">
                    Metadata is stored in `prompts` and full prompt text is secured in `prompt_contents`.
                  </p>
                </div>
                {editingId && (
                  <button
                    onClick={handleResetForm}
                    className="rounded-full border border-line px-3.5 py-1 text-xs text-mute hover:text-ink transition"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              {formMessage && (
                <div
                  className={`mt-4 rounded-xl p-3.5 text-xs font-medium ${
                    formMessage.error
                      ? "border border-red-300 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300"
                      : "border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300"
                  }`}
                >
                  {formMessage.text}
                </div>
              )}

              <form onSubmit={handleSavePrompt} className="mt-6 space-y-5">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="text-xs font-medium uppercase tracking-wider text-mute">
                      Title *
                    </label>
                    <input
                      required
                      value={formTitle}
                      onChange={(e) => {
                        setFormTitle(e.target.value);
                        if (!editingId && !formSlug) {
                          setFormSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
                        }
                      }}
                      placeholder="e.g. Courier Street Chase"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium uppercase tracking-wider text-mute">
                      Slug URL *
                    </label>
                    <input
                      required
                      value={formSlug}
                      onChange={(e) => setFormSlug(e.target.value)}
                      placeholder="courier-street-chase"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <label className="text-xs font-medium uppercase tracking-wider text-mute">
                      AI Video Model *
                    </label>
                    <input
                      list="model-list"
                      required
                      value={formModel}
                      onChange={(e) => setFormModel(e.target.value)}
                      placeholder="e.g. Seedance 2.5, Kling AI"
                      className={inputClass}
                    />
                    <datalist id="model-list">
                      <option value="Seedance 2.5" />
                      <option value="Kling AI" />
                      <option value="Runway Gen-3" />
                      <option value="Luma Dream Machine" />
                      <option value="Hailuo / Minimax" />
                      <option value="Sora" />
                      <option value="Pika 2.0" />
                      <option value="Wan 2.1" />
                    </datalist>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {["Seedance 2.5", "Seedance 2.0", "Kling AI", "Runway Gen-3", "Luma", "Sora"].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setFormModel(m === "Luma" ? "Luma Dream Machine" : m)}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition ${
                            formModel === m || (m === "Luma" && formModel === "Luma Dream Machine")
                              ? "bg-accent text-paper"
                              : "border border-line bg-subtle text-mute hover:text-ink"
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium uppercase tracking-wider text-mute">
                      Animation Category *
                    </label>
                    <input
                      list="category-list"
                      required
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      placeholder="e.g. 3D Animation, Anime..."
                      className={inputClass}
                    />
                    <datalist id="category-list">
                      <option value="3D Animation" />
                      <option value="Anime" />
                      <option value="Cartoon Animation" />
                      <option value="Fantasy Animation" />
                      <option value="Cinematic Animation" />
                      <option value="Motion Graphics" />
                      <option value="Product Animation" />
                    </datalist>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {[
                        "3D Animation",
                        "Anime",
                        "Cartoon",
                        "Fantasy",
                        "Cinematic",
                        "Motion Graphics",
                        "Product",
                      ].map((cShort) => {
                        const full =
                          cShort === "Cartoon"
                            ? "Cartoon Animation"
                            : cShort === "Fantasy"
                            ? "Fantasy Animation"
                            : cShort === "Cinematic"
                            ? "Cinematic Animation"
                            : cShort === "Product"
                            ? "Product Animation"
                            : cShort;
                        return (
                          <button
                            key={cShort}
                            type="button"
                            onClick={() => setFormCategory(full)}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition ${
                              formCategory === full
                                ? "bg-accent text-paper"
                                : "border border-line bg-subtle text-mute hover:text-ink"
                            }`}
                          >
                            {cShort}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium uppercase tracking-wider text-mute">
                      Status
                    </label>
                    <select
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value)}
                      className={inputClass}
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-mute">
                    Tags (comma-separated)
                  </label>
                  <input
                    value={formTags}
                    onChange={(e) => setFormTags(e.target.value)}
                    placeholder="cinematic, action, drone, 4k"
                    className={inputClass}
                  />
                </div>

                {/* Pricing / Access */}
                <div className="rounded-xl border border-line bg-subtle/50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center gap-6">
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={formIsFree}
                        onChange={(e) => setFormIsFree(e.target.checked)}
                        className="h-4 w-4 rounded text-accent"
                      />
                      <span>Make this prompt Free (Instant TXT Download)</span>
                    </label>

                    {!formIsFree && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium uppercase tracking-wider text-mute">
                          Price in Naira (₦):
                        </span>
                        <input
                          type="number"
                          min="100"
                          step="50"
                          value={formPriceNaira}
                          onChange={(e) => {
                            setFormPriceNaira(e.target.value);
                            if (!formCreditOverride) {
                              const nVal = parseFloat(e.target.value || "0");
                              setFormCreditCost(String(Math.ceil(nVal / 100)));
                            }
                          }}
                          className="w-32 rounded-lg border border-line bg-card px-3 py-1.5 text-sm text-ink outline-none focus:border-accent"
                        />
                      </div>
                    )}
                  </div>

                  {!formIsFree && (
                    <div className="flex flex-wrap items-center gap-6 pt-2 border-t border-line/60 text-xs">
                      <label className="flex cursor-pointer items-center gap-2 text-ink">
                        <input
                          type="checkbox"
                          checked={formCreditOverride}
                          onChange={(e) => setFormCreditOverride(e.target.checked)}
                          className="h-4 w-4 rounded text-accent"
                        />
                        <span>Override default credit cost (1 credit = ₦100)</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <span className="text-mute uppercase tracking-wider text-[11px]">Credits:</span>
                        <input
                          type="number"
                          min="0"
                          disabled={!formCreditOverride}
                          value={formCreditOverride ? formCreditCost : Math.ceil((parseFloat(formPriceNaira || "0")) / 100)}
                          onChange={(e) => setFormCreditCost(e.target.value)}
                          className="w-24 rounded-lg border border-line bg-card px-3 py-1 text-sm text-ink disabled:opacity-60"
                        />
                      </div>

                      <label className="flex cursor-pointer items-center gap-2 text-purple-700 dark:text-purple-300 font-medium">
                        <input
                          type="checkbox"
                          checked={formEarlyAccessPro}
                          onChange={(e) => setFormEarlyAccessPro(e.target.checked)}
                          className="h-4 w-4 rounded text-purple-600"
                        />
                        <span>SceneCue Pro Early Access</span>
                      </label>
                    </div>
                  )}
                </div>

                {/* Cloudinary Preview Video URL & Live Player */}
                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-mute">
                    Cloudinary Preview Video URL *
                  </label>
                  <input
                    required
                    type="url"
                    value={formVideoUrl}
                    onChange={(e) => setFormVideoUrl(e.target.value)}
                    placeholder="https://res.cloudinary.com/demo/video/upload/dog.mp4"
                    className={inputClass}
                  />

                  {formVideoUrl && (
                    <div className="mt-3 overflow-hidden rounded-xl border border-line bg-black">
                      <p className="bg-ink/80 px-3 py-1 text-[11px] text-paper">
                        Live Cloudinary Player Preview
                      </p>
                      <video
                        src={formVideoUrl}
                        controls
                        playsInline
                        className="aspect-video max-h-60 w-full object-contain"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-mute">
                    Thumbnail Image URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={formThumbnailUrl}
                    onChange={(e) => setFormThumbnailUrl(e.target.value)}
                    placeholder="https://res.cloudinary.com/..."
                    className={inputClass}
                  />
                </div>

                {/* Character Sheet PNG URL (Optional for Premium Prompts) */}
                <div
                  className={`rounded-xl border p-4 transition ${
                    formIsFree
                      ? "border-line/40 bg-subtle/20 opacity-60"
                      : "border-line bg-subtle/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium uppercase tracking-wider text-mute">
                      Character Sheet PNG URL (Optional)
                    </label>
                    <span className="text-[11px] font-semibold text-accent">
                      {formIsFree ? "Disabled for Free Prompts" : "Premium Feature"}
                    </span>
                  </div>

                  {formIsFree ? (
                    <p className="mt-2 text-xs text-mute italic">
                      Free prompts only include prompt directives. Downloadable PNG character sheets can only be attached to paid premium prompts.
                    </p>
                  ) : (
                    <>
                      <input
                        type="url"
                        value={formCharacterSheetUrl}
                        onChange={(e) => setFormCharacterSheetUrl(e.target.value)}
                        placeholder="https://res.cloudinary.com/demo/image/upload/character-sheet.png"
                        className={inputClass}
                      />
                      <p className="mt-1.5 text-[11px] text-mute">
                        Paste a direct HTTPS image URL (PNG from Cloudinary or trusted image host). Stored securely and delivered only after verified payment or code redemption.
                      </p>

                      {formCharacterSheetUrl && (
                        <div className="mt-3 flex items-start gap-4 rounded-xl border border-line bg-card p-3">
                          <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg border border-line bg-black/10">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={formCharacterSheetUrl}
                              alt="Character Sheet Preview"
                              className="h-full w-full object-contain"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = "none";
                              }}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-ink truncate">Attached Character Sheet</p>
                            <p className="mt-0.5 text-[11px] text-mute truncate">{formCharacterSheetUrl}</p>
                            <div className="mt-2 flex items-center gap-2">
                              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                                ✓ Sheet Attached
                              </span>
                              <button
                                type="button"
                                onClick={() => setFormCharacterSheetUrl("")}
                                className="text-[11px] font-medium text-red-600 hover:underline dark:text-red-400"
                              >
                                Remove Sheet
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>

                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-mute">
                    Short Description (Public Catalog) *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Brief description explaining the visual look and camera pacing..."
                    className={inputClass}
                  />
                </div>

                {/* Full Prompt Text in prompt_contents */}
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium uppercase tracking-wider text-mute">
                      Full Prompt Text (`prompt_contents.full_prompt`) *
                    </label>
                    <span className="text-xs font-semibold text-accent">Protected by RLS</span>
                  </div>
                  <textarea
                    required
                    rows={6}
                    value={formContent}
                    onChange={(e) => setFormContent(e.target.value)}
                    placeholder="Seedance 2.5 Prompt: [Scene: ...] [Camera: ...] [Parameters: --motion 7 --fps 60]"
                    className={`${inputClass} font-mono text-xs`}
                  />
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={savingPrompt}
                    className="rounded-full bg-accent px-6 py-3 text-sm font-semibold text-paper shadow-xs transition hover:bg-accent-hover disabled:opacity-50"
                  >
                    {savingPrompt
                      ? "Saving..."
                      : editingId
                      ? "Update Prompt"
                      : "Save & Publish Prompt"}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      onClick={handleResetForm}
                      className="rounded-full border border-line bg-subtle px-5 py-3 text-sm font-medium text-mute hover:text-ink transition"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}

          {(activeTab === "Credits" || activeTab === "Memberships") && (
            <AdminEcosystemPanel mode={activeTab} prompts={prompts} />
          )}

          {(activeTab === "Agent Skills" ||
            activeTab === "Asset Store" ||
            activeTab === "AI Tools" ||
            activeTab === "Seasonal Themes" ||
            activeTab === "Marketplace Analytics") && (
            <AdminMarketplacePanel mode={activeTab as MarketplaceAdminMode} />
          )}

          {/* TAB 4: PROMOTIONAL CODES (SECURE HASHING) */}
          {activeTab === "Promo codes" && (
            <div className="space-y-6">
              {/* Newly Created Code Notification Banner */}
              {newlyCreatedCode && (
                <div className="rounded-2xl border-2 border-accent bg-accent/10 dark:bg-accent/20 p-6 shadow-md">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-accent">
                        Code Created & Hashed Successfully
                      </span>
                      <h3 className="mt-1 font-mono text-2xl font-bold text-ink tracking-widest">
                        {newlyCreatedCode}
                      </h3>
                      <p className="mt-2 text-xs text-mute max-w-md">
                        Copy this code now. To guarantee database privacy, this code is saved in Supabase
                        strictly as a SHA-256 hash (`code_hash`) and cannot be viewed again in plaintext.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(newlyCreatedCode)}
                      className="rounded-full bg-accent px-5 py-2.5 text-xs font-bold text-paper hover:bg-accent-hover transition shadow-xs"
                    >
                      {copiedCode ? "Copied! ✓" : "Copy Code"}
                    </button>
                  </div>
                </div>
              )}

              {/* Create Promo Code Card */}
              <div className="rounded-2xl border border-line bg-card p-6 shadow-2xs">
                <h2 className="font-serif text-xl font-semibold text-ink">Create Promotional Code</h2>
                <p className="mt-1 text-xs text-mute">
                  Generate secure codes allowing visitors to unlock specific prompts 100% free without a credit card.
                </p>

                <form onSubmit={handleCreatePromo} className="mt-6 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-medium uppercase tracking-wider text-mute">
                        Target Prompt *
                      </label>
                      <SearchablePromptSelect
                        prompts={prompts}
                        selectedId={promoPromptId}
                        onSelect={(id) => setPromoPromptId(id)}
                        disabled={creatingPromo}
                      />
                    </div>

                    <div>
                      <label className="text-xs font-medium uppercase tracking-wider text-mute">
                        Campaign Label
                      </label>
                      <input
                        value={promoLabel}
                        onChange={(e) => setPromoLabel(e.target.value)}
                        placeholder="e.g. VIP Creator Giveaway"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="sm:col-span-1">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-medium uppercase tracking-wider text-mute">
                          Code String
                        </label>
                        <button
                          type="button"
                          onClick={handleGenerateRandomPromoCode}
                          className="text-[11px] font-semibold text-accent hover:underline"
                        >
                          Auto-generate
                        </button>
                      </div>
                      <input
                        value={promoCodeInput}
                        onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                        placeholder="e.g. VIP-LAUNCH-2026"
                        className={`${inputClass} font-mono uppercase`}
                      />
                    </div>

                    <div>
                      <label className="text-xs font-medium uppercase tracking-wider text-mute">
                        Max Redemptions
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={promoMaxUses}
                        onChange={(e) => setPromoMaxUses(e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="text-xs font-medium uppercase tracking-wider text-mute">
                        Validity (Days)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={promoDays}
                        onChange={(e) => setPromoDays(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={creatingPromo}
                    className="rounded-full bg-accent px-6 py-2.5 text-xs font-semibold text-paper hover:bg-accent-hover transition disabled:opacity-50"
                  >
                    {creatingPromo ? "Generating & Hashing..." : "Generate Promo Code"}
                  </button>
                </form>
              </div>

              {/* Promo Codes Table */}
              <div className="rounded-2xl border border-line bg-card p-6 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-4">
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-ink">
                      Active Codes ({promos.length})
                    </h3>
                    <p className="mt-0.5 text-xs text-mute">
                      Search, monitor redemptions, and manage promotional campaign codes.
                    </p>
                  </div>
                </div>

                {/* Search & Filter Toolbar */}
                <div className="mt-4 space-y-3">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    {/* Search Input */}
                    <div className="relative flex-1">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mute pointer-events-none">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <circle cx="11" cy="11" r="8" />
                          <path d="m21 21-4.3-4.3" />
                        </svg>
                      </span>
                      <input
                        type="text"
                        value={promoSearchQuery}
                        onChange={(e) => setPromoSearchQuery(e.target.value)}
                        placeholder="Search code label, target prompt title, slug..."
                        aria-label="Search promotional codes"
                        className="w-full rounded-xl border border-line bg-subtle pl-10 pr-9 py-2 text-base sm:text-xs text-ink outline-none transition focus:border-accent focus:ring-1 focus:ring-accent"
                      />
                      {promoSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setPromoSearchQuery("")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full text-xs text-mute hover:text-ink hover:bg-card transition"
                          aria-label="Clear promo search"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    {/* Status Filter */}
                    <div className="flex items-center gap-2">
                      <select
                        value={promoStatusFilter}
                        onChange={(e) => setPromoStatusFilter(e.target.value)}
                        className="rounded-xl border border-line bg-subtle px-3 py-2 text-xs text-ink outline-none transition focus:border-accent"
                        aria-label="Filter promo codes by status"
                      >
                        <option value="All">All Statuses</option>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                        <option value="Expired">Expired</option>
                        <option value="Exhausted">Exhausted</option>
                      </select>

                      {(promoSearchQuery.trim() !== "" || promoStatusFilter !== "All") && (
                        <button
                          type="button"
                          onClick={() => {
                            setPromoSearchQuery("");
                            setPromoStatusFilter("All");
                          }}
                          className="rounded-xl border border-line bg-subtle px-3 py-2 text-xs font-medium text-mute hover:text-ink hover:border-accent transition shrink-0"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Match Counter */}
                  <div className="flex items-center justify-between text-xs text-mute px-1">
                    <span>
                      Showing <strong className="text-ink">{filteredPromos.length}</strong> of {promos.length} code
                      {promos.length === 1 ? "" : "s"}
                      {(promoSearchQuery.trim() || promoStatusFilter !== "All") && " (filtered)"}
                    </span>
                  </div>
                </div>

                <div className="mt-4 sm:hidden text-[11px] text-mute flex items-center justify-between pb-1">
                  <span>Swipe table horizontally</span>
                  <span>→</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm min-w-[580px]">
                    <thead className="border-b border-line text-xs uppercase tracking-wider text-mute">
                      <tr>
                        <th className="py-2.5">Campaign Label</th>
                        <th>Target Prompt</th>
                        <th>Redemptions</th>
                        <th>Status</th>
                        <th>Expires</th>
                        <th className="text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/60">
                      {filteredPromos.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-12 text-center">
                            <div className="mx-auto max-w-sm space-y-2">
                              <div className="text-2xl">🎟️</div>
                              <p className="text-sm font-medium text-ink">
                                No promotional codes match your criteria
                              </p>
                              <p className="text-xs text-mute">
                                {promoSearchQuery
                                  ? `No codes match "${promoSearchQuery}". Try adjusting your keywords or clearing the filter.`
                                  : promos.length === 0
                                  ? "No promotional codes created yet."
                                  : "No codes match the active status filter."}
                              </p>
                              {(promoSearchQuery.trim() !== "" || promoStatusFilter !== "All") && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPromoSearchQuery("");
                                    setPromoStatusFilter("All");
                                  }}
                                  className="mt-3 inline-flex items-center rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-paper hover:bg-accent-hover transition"
                                >
                                  Reset Filters
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ) : (
                        filteredPromos.map((pr) => {
                          const isExpired = pr.expires_at ? new Date(pr.expires_at) < new Date() : false;
                          const isExhausted = pr.uses_count >= pr.max_uses;
                          return (
                            <tr key={pr.id} className="hover:bg-subtle/40 transition">
                              <td className="py-3 font-medium text-ink">{pr.label}</td>
                              <td className="text-mute text-xs">
                                <div>{pr.prompt_title}</div>
                                {pr.prompt_slug && (
                                  <div className="text-[10px] text-mute/80 font-mono">
                                    /{pr.prompt_slug}
                                  </div>
                                )}
                              </td>
                              <td className="font-mono text-xs">
                                {pr.uses_count} / {pr.max_uses}
                              </td>
                              <td>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                    pr.active && !isExhausted && !isExpired
                                      ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
                                      : "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300"
                                  }`}
                                >
                                  {pr.active && !isExhausted && !isExpired
                                    ? "Active"
                                    : isExpired
                                    ? "Expired"
                                    : !pr.active
                                    ? "Inactive"
                                    : "Exhausted"}
                                </span>
                              </td>
                              <td className="text-xs text-mute">
                                {pr.expires_at ? new Date(pr.expires_at).toLocaleDateString() : "Never"}
                              </td>
                              <td className="text-right">
                                <button
                                  onClick={() => handleDeletePromo(pr.id)}
                                  className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline"
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: PURCHASES */}
          {activeTab === "Purchases" && (
            <div className="rounded-2xl border border-line bg-card p-6 shadow-2xs">
              <h2 className="font-serif text-xl font-semibold text-ink">Recorded Purchases & Unlocks ({purchases.length})</h2>
              <div className="mt-4 sm:hidden text-[11px] text-mute flex items-center justify-between pb-1">
                <span>Swipe table horizontally</span>
                <span>→</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[540px]">
                  <thead className="border-b border-line text-xs uppercase tracking-wider text-mute">
                    <tr>
                      <th className="py-3">Date</th>
                      <th>Reference</th>
                      <th>Customer Email</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60">
                    {purchases.map((pc) => (
                      <tr key={pc.id || pc.reference} className="hover:bg-subtle/40 transition">
                        <td className="py-3 text-xs text-mute">
                          {new Date(pc.created_at).toLocaleDateString()}
                        </td>
                        <td className="font-mono text-xs text-ink">{pc.reference}</td>
                        <td className="font-medium text-ink">{pc.customer_email}</td>
                        <td className="font-medium text-ink">{naira(pc.amount_kobo)}</td>
                        <td>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              pc.status === "paid" || pc.status === "success"
                                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
                                : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300"
                            }`}
                          >
                            {pc.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!purchases.length && (
                  <p className="py-8 text-center text-xs text-mute">No customer purchases recorded yet.</p>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
