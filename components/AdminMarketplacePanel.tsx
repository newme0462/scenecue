"use client";

import { useEffect, useState } from "react";
import { naira } from "@/lib/data";

export type MarketplaceAdminMode =
  | "Agent Skills"
  | "Asset Store"
  | "AI Tools"
  | "Seasonal Themes"
  | "Marketplace Analytics";

function toLagosDatetimeLocal(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  // Africa/Lagos is UTC+1 (no DST)
  const lagosMs = d.getTime() + 60 * 60 * 1000;
  return new Date(lagosMs).toISOString().slice(0, 16);
}

function fromLagosDatetimeLocal(localStr: string): string | null {
  if (!localStr) return null;
  return `${localStr}:00+01:00`;
}

export default function AdminMarketplacePanel({ mode }: { mode: MarketplaceAdminMode }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  const [themes, setThemes] = useState<any[]>([]);
  const [skills, setSkills] = useState<any[]>([]);
  const [assets, setAssets] = useState<any[]>([]);
  const [tools, setTools] = useState<any[]>([]);
  const [skillPurchases, setSkillPurchases] = useState<any[]>([]);
  const [assetPurchases, setAssetPurchases] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>({});

  // Seasonal theme editor state
  const [themeForm, setThemeForm] = useState<any>(null);

  // Skill editor state
  const [skillForm, setSkillForm] = useState<any>(null);

  // Asset editor state
  const [assetForm, setAssetForm] = useState<any>(null);

  // AI Tool editor state
  const [toolForm, setToolForm] = useState<any>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/marketplace");
      const data = await res.json();
      if (res.ok) {
        setThemes(data.seasonalThemes || []);
        setSkills(data.skills || []);
        setAssets(data.assets || []);
        setTools(data.tools || []);
        setSkillPurchases(data.skillPurchases || []);
        setAssetPurchases(data.assetPurchases || []);
        setAnalytics(data.analytics || {});
        if ((data.seasonalThemes || []).length > 0 && !themeForm) {
          const t = data.seasonalThemes[0];
          setThemeForm({
            ...t,
            starts_at_local: toLagosDatetimeLocal(t.starts_at),
            expires_at_local: toLagosDatetimeLocal(t.expires_at),
            featured_categories_csv: (t.featured_categories || []).join(", "),
            featured_tags_csv: (t.featured_tags || []).join(", "),
          });
        }
      } else {
        setMessage({ text: data?.error || "Failed to load marketplace data.", error: true });
      }
    } catch (e: any) {
      setMessage({ text: e?.message || "Failed to load data.", error: true });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setMessage(null);
    loadAll();
  }, [mode]);

  const uploadFile = async (
    file: File,
    bucket: "protected-skills" | "protected-assets" | "public-media",
    folder: string,
    fieldKey: string,
    onSuccess: (res: { path: string; publicUrl: string | null }) => void
  ) => {
    setUploadingField(fieldKey);
    setMessage(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", bucket);
      fd.append("folder", folder);

      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Upload failed");
      onSuccess({ path: data.path, publicUrl: data.publicUrl });
      setMessage({ text: `Uploaded ${file.name} securely to ${bucket}.` });
    } catch (e: any) {
      setMessage({ text: e?.message || "Upload failed.", error: true });
    } finally {
      setUploadingField(null);
    }
  };

  const inputCls =
    "mt-1 w-full rounded-xl border border-line bg-subtle px-3.5 py-2 text-xs text-ink outline-none focus:border-accent";

  if (loading) {
    return (
      <div className="rounded-2xl border border-line bg-card p-8 text-center text-xs text-mute animate-pulse">
        Loading {mode}...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {message && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            message.error
              ? "border-red-500/30 bg-red-500/10 text-red-500"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* 1. SEASONAL THEMES */}
      {mode === "Seasonal Themes" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-line bg-card p-5">
            <div>
              <h2 className="font-serif text-xl font-semibold text-ink">Seasonal Themes Manager</h2>
              <p className="text-xs text-mute">
                Schedule seasonal overlays (timezone: Africa/Lagos) or restore default SceneCue branding anytime.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-line px-4 py-2 text-xs font-semibold text-ink hover:border-accent"
              >
                Preview Site ↗
              </a>
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm("Disable all seasonal themes and restore default SceneCue branding?")) return;
                  setSaving(true);
                  const res = await fetch("/api/admin/marketplace", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ resource: "seasonal_theme", action: "restore_default" }),
                  });
                  setSaving(false);
                  if (res.ok) {
                    setMessage({ text: "Default SceneCue branding restored." });
                    loadAll();
                  }
                }}
                className="rounded-full border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-500 hover:bg-red-500/20 cursor-pointer"
              >
                Restore Default Branding
              </button>
            </div>
          </div>

          {themeForm && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSaving(true);
                setMessage(null);
                const payload = {
                  ...themeForm,
                  starts_at: fromLagosDatetimeLocal(themeForm.starts_at_local),
                  expires_at: fromLagosDatetimeLocal(themeForm.expires_at_local),
                  featured_categories: String(themeForm.featured_categories_csv || "")
                    .split(",")
                    .map((s: string) => s.trim())
                    .filter(Boolean),
                  featured_tags: String(themeForm.featured_tags_csv || "")
                    .split(",")
                    .map((s: string) => s.trim())
                    .filter(Boolean),
                };
                const res = await fetch("/api/admin/marketplace", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ resource: "seasonal_theme", data: payload }),
                });
                const d = await res.json();
                setSaving(false);
                if (!res.ok) {
                  setMessage({ text: d?.error || "Failed to save theme.", error: true });
                } else {
                  setMessage({ text: "Seasonal theme saved successfully." });
                  loadAll();
                }
              }}
              className="rounded-2xl border border-line bg-card p-6 space-y-5"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs font-medium text-ink">
                  Theme Name
                  <input
                    className={inputCls}
                    value={themeForm.name || ""}
                    onChange={(e) => setThemeForm({ ...themeForm, name: e.target.value })}
                    required
                  />
                </label>
                <label className="text-xs font-medium text-ink">
                  Eyebrow Text
                  <input
                    className={inputCls}
                    value={themeForm.eyebrow || ""}
                    onChange={(e) => setThemeForm({ ...themeForm, eyebrow: e.target.value })}
                  />
                </label>
                <label className="text-xs font-medium text-ink sm:col-span-2">
                  Headline
                  <input
                    className={inputCls}
                    value={themeForm.headline || ""}
                    onChange={(e) => setThemeForm({ ...themeForm, headline: e.target.value })}
                    required
                  />
                </label>
                <label className="text-xs font-medium text-ink sm:col-span-2">
                  Subtext
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={themeForm.subtext || ""}
                    onChange={(e) => setThemeForm({ ...themeForm, subtext: e.target.value })}
                    required
                  />
                </label>
                <label className="text-xs font-medium text-ink">
                  Primary CTA Label
                  <input
                    className={inputCls}
                    value={themeForm.primary_cta_label || ""}
                    onChange={(e) => setThemeForm({ ...themeForm, primary_cta_label: e.target.value })}
                  />
                </label>
                <label className="text-xs font-medium text-ink">
                  Primary CTA Destination
                  <input
                    className={inputCls}
                    value={themeForm.primary_cta_href || ""}
                    onChange={(e) => setThemeForm({ ...themeForm, primary_cta_href: e.target.value })}
                  />
                </label>
                <label className="text-xs font-medium text-ink">
                  Secondary CTA Label
                  <input
                    className={inputCls}
                    value={themeForm.secondary_cta_label || ""}
                    onChange={(e) => setThemeForm({ ...themeForm, secondary_cta_label: e.target.value })}
                  />
                </label>
                <label className="text-xs font-medium text-ink">
                  Secondary CTA Destination
                  <input
                    className={inputCls}
                    value={themeForm.secondary_cta_href || ""}
                    onChange={(e) => setThemeForm({ ...themeForm, secondary_cta_href: e.target.value })}
                  />
                </label>
                <label className="text-xs font-medium text-ink">
                  Activation Date (Africa/Lagos)
                  <input
                    type="datetime-local"
                    className={inputCls}
                    value={themeForm.starts_at_local || ""}
                    onChange={(e) => setThemeForm({ ...themeForm, starts_at_local: e.target.value })}
                  />
                </label>
                <label className="text-xs font-medium text-ink">
                  Expiration Date (Africa/Lagos)
                  <input
                    type="datetime-local"
                    className={inputCls}
                    value={themeForm.expires_at_local || ""}
                    onChange={(e) => setThemeForm({ ...themeForm, expires_at_local: e.target.value })}
                  />
                </label>
                <label className="text-xs font-medium text-ink">
                  Decoration Intensity
                  <select
                    className={inputCls}
                    value={themeForm.decoration_intensity || "subtle"}
                    onChange={(e) => setThemeForm({ ...themeForm, decoration_intensity: e.target.value })}
                  >
                    <option value="minimal">Minimal</option>
                    <option value="subtle">Subtle (Recommended)</option>
                    <option value="festive">Festive</option>
                  </select>
                </label>
                <label className="text-xs font-medium text-ink">
                  Featured Tags (comma-separated)
                  <input
                    className={inputCls}
                    value={themeForm.featured_tags_csv || ""}
                    onChange={(e) => setThemeForm({ ...themeForm, featured_tags_csv: e.target.value })}
                  />
                </label>

                <div className="text-xs font-medium text-ink">
                  Seasonal Hero Image (Optional)
                  <input
                    type="file"
                    accept="image/*"
                    className="mt-1.5 block text-xs text-mute"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        uploadFile(f, "public-media", "seasonal", "theme_hero", ({ publicUrl }) =>
                          setThemeForm((prev: any) => ({ ...prev, hero_image_url: publicUrl }))
                        );
                      }
                    }}
                  />
                  {uploadingField === "theme_hero" && <span className="text-[11px] text-accent">Uploading...</span>}
                  {themeForm.hero_image_url && (
                    <p className="mt-1 text-[11px] text-emerald-500 truncate">{themeForm.hero_image_url}</p>
                  )}
                </div>

                <div className="text-xs font-medium text-ink">
                  Optional Seasonal Logo Override
                  <input
                    type="file"
                    accept="image/*"
                    className="mt-1.5 block text-xs text-mute"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        uploadFile(f, "public-media", "seasonal", "theme_logo", ({ publicUrl }) =>
                          setThemeForm((prev: any) => ({ ...prev, logo_url: publicUrl }))
                        );
                      }
                    }}
                  />
                  {uploadingField === "theme_logo" && <span className="text-[11px] text-accent">Uploading...</span>}
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-2">
                <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(themeForm.is_active)}
                    onChange={(e) => setThemeForm({ ...themeForm, is_active: e.target.checked })}
                  />
                  <span>Theme Active</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(themeForm.enable_snowfall)}
                    onChange={(e) => setThemeForm({ ...themeForm, enable_snowfall: e.target.checked })}
                  />
                  <span>Enable Snowfall</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(themeForm.show_santa_hat)}
                    onChange={(e) => setThemeForm({ ...themeForm, show_santa_hat: e.target.checked })}
                  />
                  <span>Show Santa Hat on Logo</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-accent hover:bg-accent-hover px-6 py-2.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Seasonal Theme"}
              </button>
            </form>
          )}
        </div>
      )}

      {/* 2. AGENT SKILLS */}
      {mode === "Agent Skills" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between rounded-2xl border border-line bg-card p-5">
            <div>
              <h2 className="font-serif text-xl font-semibold text-ink">Agent Skills Management</h2>
              <p className="text-xs text-mute">
                Upload protected SKILL.md or ZIP packages, configure Naira pricing, and manage draft/published status.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setSkillForm({
                  name: "",
                  slug: "",
                  tagline: "",
                  description: "",
                  price_kobo: 1000000,
                  regular_price_kobo: 1500000,
                  file_format: "SKILL.md",
                  current_version: "1.0.0",
                  status: "draft",
                  features_text: "",
                  usage_instructions: "",
                })
              }
              className="rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              + New Skill
            </button>
          </div>

          {skillForm && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (skillForm.status === "published" && !window.confirm(`Publish "${skillForm.name}" to the live marketplace?`)) {
                  return;
                }
                setSaving(true);
                const payload = {
                  ...skillForm,
                  features: String(skillForm.features_text || "")
                    .split("\n")
                    .map((s: string) => s.trim())
                    .filter(Boolean),
                };
                const res = await fetch("/api/admin/marketplace", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ resource: "skill", data: payload }),
                });
                const d = await res.json();
                setSaving(false);
                if (!res.ok) setMessage({ text: d?.error || "Save failed", error: true });
                else {
                  setMessage({ text: "Agent Skill saved." });
                  setSkillForm(null);
                  loadAll();
                }
              }}
              className="rounded-2xl border border-accent/40 bg-card p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-lg font-semibold text-ink">
                  {skillForm.id ? `Edit: ${skillForm.name}` : "Create Agent Skill"}
                </h3>
                <button type="button" onClick={() => setSkillForm(null)} className="text-xs text-mute hover:text-ink cursor-pointer">
                  Cancel
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs font-medium text-ink">
                  Skill Name
                  <input className={inputCls} value={skillForm.name} onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })} required />
                </label>
                <label className="text-xs font-medium text-ink">
                  Tagline
                  <input className={inputCls} value={skillForm.tagline || ""} onChange={(e) => setSkillForm({ ...skillForm, tagline: e.target.value })} />
                </label>
                <label className="text-xs font-medium text-ink">
                  Launch Price (₦ Naira)
                  <input
                    type="number"
                    className={inputCls}
                    value={Math.round((skillForm.price_kobo || 0) / 100)}
                    onChange={(e) => setSkillForm({ ...skillForm, price_kobo: (Number(e.target.value) || 0) * 100 })}
                  />
                </label>
                <label className="text-xs font-medium text-ink">
                  Regular Price (₦ Naira, optional)
                  <input
                    type="number"
                    className={inputCls}
                    value={skillForm.regular_price_kobo ? Math.round(skillForm.regular_price_kobo / 100) : ""}
                    onChange={(e) =>
                      setSkillForm({
                        ...skillForm,
                        regular_price_kobo: e.target.value ? Number(e.target.value) * 100 : null,
                      })
                    }
                  />
                </label>
                <label className="text-xs font-medium text-ink">
                  Version
                  <input className={inputCls} value={skillForm.current_version || "1.0.0"} onChange={(e) => setSkillForm({ ...skillForm, current_version: e.target.value })} />
                </label>
                <label className="text-xs font-medium text-ink">
                  Status
                  <select className={inputCls} value={skillForm.status} onChange={(e) => setSkillForm({ ...skillForm, status: e.target.value })}>
                    <option value="draft">Draft (Unpublished)</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </label>
                <label className="text-xs font-medium text-ink sm:col-span-2">
                  Description
                  <textarea rows={3} className={inputCls} value={skillForm.description || ""} onChange={(e) => setSkillForm({ ...skillForm, description: e.target.value })} />
                </label>
                <label className="text-xs font-medium text-ink sm:col-span-2">
                  Features (one per line)
                  <textarea rows={3} className={inputCls} value={skillForm.features_text || ""} onChange={(e) => setSkillForm({ ...skillForm, features_text: e.target.value })} />
                </label>

                <div className="text-xs font-medium text-ink">
                  Protected Skill File (SKILL.md or .zip)
                  <input
                    type="file"
                    accept=".md,.txt,.zip,.pdf"
                    className="mt-1.5 block text-xs text-mute"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        uploadFile(f, "protected-skills", "skills", "skill_file", ({ path }) =>
                          setSkillForm((prev: any) => ({
                            ...prev,
                            storage_path: path,
                            file_format: f.name.endsWith(".zip") ? "ZIP Package" : "SKILL.md",
                          }))
                        );
                      }
                    }}
                  />
                  {uploadingField === "skill_file" && <span className="text-[11px] text-accent">Uploading...</span>}
                  {skillForm.storage_path && <p className="mt-1 text-[11px] text-emerald-500">Stored: {skillForm.storage_path}</p>}
                </div>

                <div className="text-xs font-medium text-ink">
                  Cover Artwork (Public Preview)
                  <input
                    type="file"
                    accept="image/*"
                    className="mt-1.5 block text-xs text-mute"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        uploadFile(f, "public-media", "skill-covers", "skill_cover", ({ publicUrl }) =>
                          setSkillForm((prev: any) => ({ ...prev, cover_image_url: publicUrl }))
                        );
                      }
                    }}
                  />
                  {uploadingField === "skill_cover" && <span className="text-[11px] text-accent">Uploading...</span>}
                </div>
              </div>

              <button type="submit" disabled={saving} className="rounded-full bg-accent px-6 py-2.5 text-xs font-semibold text-white cursor-pointer">
                {saving ? "Saving..." : "Save Agent Skill"}
              </button>
            </form>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {skills.map((s) => (
              <div key={s.id} className="rounded-2xl border border-line bg-card p-5 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                      s.status === "published" ? "bg-emerald-500/15 text-emerald-500" : "bg-amber-500/15 text-amber-500"
                    }`}>
                      {s.status}
                    </span>
                    <span className="text-[11px] text-mute">v{s.current_version} • {s.downloads_count || 0} downloads</span>
                  </div>
                  <h3 className="mt-2 font-serif text-lg font-semibold text-ink">{s.name}</h3>
                  <p className="text-xs text-mute mt-1">{naira(s.price_kobo)}</p>
                  <p className="text-[11px] text-mute mt-1">
                    File: {s.storage_path ? "Uploaded ✓" : "Not uploaded (Draft only)"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSkillForm({
                      ...s,
                      features_text: (s.features || []).join("\n"),
                    })
                  }
                  className="rounded-full border border-line px-4 py-1.5 text-xs font-semibold text-ink hover:border-accent self-start cursor-pointer"
                >
                  Edit Skill
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. ASSET STORE */}
      {mode === "Asset Store" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between rounded-2xl border border-line bg-card p-5">
            <div>
              <h2 className="font-serif text-xl font-semibold text-ink">Asset Store Management</h2>
              <p className="text-xs text-mute">
                Upload characters and backgrounds (protected originals separate from public previews) with credit pricing.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setAssetForm({
                  title: "",
                  description: "",
                  category: "characters",
                  animation_style: "3D Animation",
                  asset_type: "individual",
                  credit_cost: 5,
                  asset_count: 1,
                  resolution: "4096x4096",
                  status: "draft",
                })
              }
              className="rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              + New Asset
            </button>
          </div>

          {assetForm && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (assetForm.status === "published" && !window.confirm(`Publish "${assetForm.title}" to Asset Store?`)) {
                  return;
                }
                setSaving(true);
                const res = await fetch("/api/admin/marketplace", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ resource: "asset", data: assetForm }),
                });
                const d = await res.json();
                setSaving(false);
                if (!res.ok) setMessage({ text: d?.error || "Save failed", error: true });
                else {
                  setMessage({ text: "Asset saved." });
                  setAssetForm(null);
                  loadAll();
                }
              }}
              className="rounded-2xl border border-accent/40 bg-card p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-lg font-semibold text-ink">
                  {assetForm.id ? `Edit: ${assetForm.title}` : "Create Creative Asset"}
                </h3>
                <button type="button" onClick={() => setAssetForm(null)} className="text-xs text-mute cursor-pointer">
                  Cancel
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs font-medium text-ink">
                  Asset Title
                  <input className={inputCls} value={assetForm.title} onChange={(e) => setAssetForm({ ...assetForm, title: e.target.value })} required />
                </label>
                <label className="text-xs font-medium text-ink">
                  Category
                  <select className={inputCls} value={assetForm.category} onChange={(e) => setAssetForm({ ...assetForm, category: e.target.value })}>
                    <option value="characters">Characters</option>
                    <option value="backgrounds">Backgrounds &amp; Environments</option>
                    <option value="props">Props</option>
                    <option value="expressions">Expression Packs</option>
                    <option value="storyboards">Storyboard Packs</option>
                    <option value="objects">Objects</option>
                  </select>
                </label>
                <label className="text-xs font-medium text-ink">
                  Type
                  <select className={inputCls} value={assetForm.asset_type} onChange={(e) => setAssetForm({ ...assetForm, asset_type: e.target.value })}>
                    <option value="individual">Individual Asset</option>
                    <option value="pack">Asset Pack</option>
                  </select>
                </label>
                <label className="text-xs font-medium text-ink">
                  Credit Price
                  <input type="number" className={inputCls} value={assetForm.credit_cost} onChange={(e) => setAssetForm({ ...assetForm, credit_cost: Number(e.target.value) || 0 })} />
                </label>
                <label className="text-xs font-medium text-ink">
                  Animation Style
                  <input className={inputCls} value={assetForm.animation_style || "3D Animation"} onChange={(e) => setAssetForm({ ...assetForm, animation_style: e.target.value })} />
                </label>
                <label className="text-xs font-medium text-ink">
                  Status
                  <select className={inputCls} value={assetForm.status} onChange={(e) => setAssetForm({ ...assetForm, status: e.target.value })}>
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </label>
                <label className="text-xs font-medium text-ink sm:col-span-2">
                  Description
                  <textarea rows={2} className={inputCls} value={assetForm.description || ""} onChange={(e) => setAssetForm({ ...assetForm, description: e.target.value })} />
                </label>
                <div className="text-xs font-medium text-ink">
                  Public Cover Preview (PNG/JPG/WEBP)
                  <input
                    type="file"
                    accept="image/*"
                    className="mt-1.5 block text-xs text-mute"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        uploadFile(f, "public-media", "asset-previews", "asset_cover", ({ publicUrl }) =>
                          setAssetForm((prev: any) => ({ ...prev, cover_image_url: publicUrl }))
                        );
                      }
                    }}
                  />
                  {uploadingField === "asset_cover" && <span className="text-[11px] text-accent">Uploading...</span>}
                </div>
                <div className="text-xs font-medium text-ink">
                  Protected Original File (PNG/WEBP/PDF/ZIP)
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.pdf,.zip"
                    className="mt-1.5 block text-xs text-mute"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        uploadFile(f, "protected-assets", "originals", "asset_orig", ({ path }) =>
                          setAssetForm((prev: any) => ({ ...prev, storage_path: path }))
                        );
                      }
                    }}
                  />
                  {uploadingField === "asset_orig" && <span className="text-[11px] text-accent">Uploading...</span>}
                  {assetForm.storage_path && <p className="mt-1 text-[11px] text-emerald-500">Protected: {assetForm.storage_path}</p>}
                </div>
              </div>

              <button type="submit" disabled={saving} className="rounded-full bg-accent px-6 py-2.5 text-xs font-semibold text-white cursor-pointer">
                {saving ? "Saving..." : "Save Asset"}
              </button>
            </form>
          )}

          {assets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-card p-8 text-center text-xs text-mute">
              No assets created yet. Click &ldquo;+ New Asset&rdquo; to upload your first character or background.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {assets.map((a) => (
                <div key={a.id} className="rounded-2xl border border-line bg-card p-4 space-y-2">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="uppercase font-semibold text-accent">{a.category}</span>
                    <span className="uppercase font-semibold text-mute">{a.status}</span>
                  </div>
                  <h3 className="font-serif text-base font-semibold text-ink">{a.title}</h3>
                  <p className="text-xs text-mute">{a.credit_cost} Credits • {a.downloads_count || 0} downloads</p>
                  <button
                    type="button"
                    onClick={() => setAssetForm(a)}
                    className="rounded-full border border-line px-3 py-1 text-xs font-semibold text-ink hover:border-accent cursor-pointer"
                  >
                    Edit
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. AI TOOLS & WHERE TO USE */}
      {mode === "AI Tools" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between rounded-2xl border border-line bg-card p-5">
            <div>
              <h2 className="font-serif text-xl font-semibold text-ink">AI Tools &amp; Where to Use</h2>
              <p className="text-xs text-mute">
                Manage external AI platforms, supported models, verification dates, and Where to Use visibility.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setToolForm({
                  name: "",
                  website_url: "",
                  category: "AI Video Generators",
                  pricing_tier: "freemium",
                  short_description: "",
                  free_tier_details: "",
                  limitations: "",
                  max_duration_seconds: "",
                  last_verified_at: new Date().toISOString().slice(0, 10),
                  show_in_where_to_use: true,
                  is_featured: false,
                  is_active: true,
                  sort_order: 10,
                })
              }
              className="rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              + Add AI Tool
            </button>
          </div>

          {toolForm && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSaving(true);
                const res = await fetch("/api/admin/marketplace", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ resource: "tool", data: toolForm }),
                });
                const d = await res.json();
                setSaving(false);
                if (!res.ok) setMessage({ text: d?.error || "Save failed", error: true });
                else {
                  setMessage({ text: "AI Tool saved." });
                  setToolForm(null);
                  loadAll();
                }
              }}
              className="rounded-2xl border border-accent/40 bg-card p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-lg font-semibold text-ink">
                  {toolForm.id ? `Edit: ${toolForm.name}` : "Add AI Tool"}
                </h3>
                <button type="button" onClick={() => setToolForm(null)} className="text-xs text-mute cursor-pointer">
                  Cancel
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs font-medium text-ink">
                  Platform Name
                  <input className={inputCls} value={toolForm.name} onChange={(e) => setToolForm({ ...toolForm, name: e.target.value })} required />
                </label>
                <label className="text-xs font-medium text-ink">
                  Public Website URL
                  <input type="url" className={inputCls} value={toolForm.website_url} onChange={(e) => setToolForm({ ...toolForm, website_url: e.target.value })} required />
                </label>
                <label className="text-xs font-medium text-ink">
                  Category
                  <select className={inputCls} value={toolForm.category} onChange={(e) => setToolForm({ ...toolForm, category: e.target.value })}>
                    <option value="AI Video Generators">AI Video Generators</option>
                    <option value="AI Image Generators">AI Image Generators</option>
                    <option value="AI Video Upscalers">AI Video Upscalers</option>
                    <option value="AI Voice Generators">AI Voice Generators</option>
                    <option value="AI Sound and Music Tools">AI Sound and Music Tools</option>
                    <option value="AI Video Editors">AI Video Editors</option>
                  </select>
                </label>
                <label className="text-xs font-medium text-ink">
                  Pricing Tier
                  <select className={inputCls} value={toolForm.pricing_tier} onChange={(e) => setToolForm({ ...toolForm, pricing_tier: e.target.value })}>
                    <option value="free">Free</option>
                    <option value="freemium">Freemium</option>
                    <option value="paid">Paid</option>
                  </select>
                </label>
                <label className="text-xs font-medium text-ink">
                  Max Duration (seconds, optional)
                  <input type="number" className={inputCls} value={toolForm.max_duration_seconds || ""} onChange={(e) => setToolForm({ ...toolForm, max_duration_seconds: e.target.value })} />
                </label>
                <label className="text-xs font-medium text-ink">
                  Last Verified Date
                  <input type="date" className={inputCls} value={toolForm.last_verified_at || ""} onChange={(e) => setToolForm({ ...toolForm, last_verified_at: e.target.value })} />
                </label>
                <label className="text-xs font-medium text-ink sm:col-span-2">
                  Short Description
                  <textarea rows={2} className={inputCls} value={toolForm.short_description || ""} onChange={(e) => setToolForm({ ...toolForm, short_description: e.target.value })} />
                </label>
                <label className="text-xs font-medium text-ink sm:col-span-2">
                  Limitations
                  <input className={inputCls} value={toolForm.limitations || ""} onChange={(e) => setToolForm({ ...toolForm, limitations: e.target.value })} />
                </label>
              </div>
              <div className="flex flex-wrap gap-5">
                <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
                  <input type="checkbox" checked={Boolean(toolForm.show_in_where_to_use)} onChange={(e) => setToolForm({ ...toolForm, show_in_where_to_use: e.target.checked })} />
                  <span>Show in Where to Use</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
                  <input type="checkbox" checked={Boolean(toolForm.is_featured)} onChange={(e) => setToolForm({ ...toolForm, is_featured: e.target.checked })} />
                  <span>Featured</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
                  <input type="checkbox" checked={Boolean(toolForm.is_active)} onChange={(e) => setToolForm({ ...toolForm, is_active: e.target.checked })} />
                  <span>Active</span>
                </label>
              </div>
              <button type="submit" disabled={saving} className="rounded-full bg-accent px-6 py-2.5 text-xs font-semibold text-white cursor-pointer">
                {saving ? "Saving..." : "Save AI Tool"}
              </button>
            </form>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tools.map((t) => (
              <div key={t.id} className="rounded-2xl border border-line bg-card p-4 space-y-2">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-semibold text-accent">{t.category}</span>
                  <span className={t.is_active ? "text-emerald-500" : "text-red-500"}>
                    {t.is_active ? "Active" : "Disabled"}
                  </span>
                </div>
                <h3 className="font-serif text-base font-semibold text-ink">{t.name}</h3>
                <p className="text-[11px] text-mute">
                  Verified: {t.last_verified_at} • {t.click_count || 0} clicks
                </p>
                <button
                  type="button"
                  onClick={() => setToolForm(t)}
                  className="rounded-full border border-line px-3 py-1 text-xs font-semibold text-ink hover:border-accent cursor-pointer"
                >
                  Edit Tool
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. MARKETPLACE ANALYTICS */}
      {mode === "Marketplace Analytics" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-line bg-card p-5">
              <p className="text-[11px] uppercase tracking-wider text-mute">Agent Skill Sales</p>
              <p className="mt-1 font-serif text-2xl font-bold text-ink">{analytics.skillSalesCount || 0}</p>
            </div>
            <div className="rounded-2xl border border-line bg-card p-5">
              <p className="text-[11px] uppercase tracking-wider text-mute">Skill Revenue</p>
              <p className="mt-1 font-serif text-2xl font-bold text-emerald-500">
                {naira(analytics.skillRevenueKobo || 0)}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-card p-5">
              <p className="text-[11px] uppercase tracking-wider text-mute">Asset Purchases</p>
              <p className="mt-1 font-serif text-2xl font-bold text-ink">{analytics.assetPurchasesCount || 0}</p>
            </div>
            <div className="rounded-2xl border border-line bg-card p-5">
              <p className="text-[11px] uppercase tracking-wider text-mute">Asset Credits Spent</p>
              <p className="mt-1 font-serif text-2xl font-bold text-accent">{analytics.assetCreditsSpent || 0}</p>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-line bg-card p-5">
              <h3 className="font-serif text-lg font-semibold text-ink mb-3">Top External AI Tool Clicks</h3>
              {(analytics.topTools || []).length === 0 ? (
                <p className="text-xs text-mute">No tool click data recorded yet.</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {analytics.topTools.map((t: any) => (
                    <li key={t.id} className="flex justify-between border-b border-line/50 pb-2 last:border-0">
                      <span className="font-medium text-ink">{t.name}</span>
                      <span className="text-mute">{t.click_count || 0} clicks</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-line bg-card p-5">
              <h3 className="font-serif text-lg font-semibold text-ink mb-3">Most Downloaded Assets</h3>
              {(analytics.topAssets || []).length === 0 ? (
                <p className="text-xs text-mute">No asset downloads recorded yet.</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {analytics.topAssets.map((a: any) => (
                    <li key={a.id} className="flex justify-between border-b border-line/50 pb-2 last:border-0">
                      <span className="font-medium text-ink">{a.title}</span>
                      <span className="text-mute">{a.downloads_count || 0} downloads</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
