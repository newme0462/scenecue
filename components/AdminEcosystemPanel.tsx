"use client";

import { useEffect, useState } from "react";
import { naira } from "@/lib/data";

interface AdminPromptLite {
  id: string;
  title: string;
  slug: string;
  is_free: boolean;
  price_kobo: number;
}

export default function AdminEcosystemPanel({
  mode,
  prompts,
}: {
  mode: "Credits" | "Memberships" | "Collections";
  prompts: AdminPromptLite[];
}) {
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  // Credits state
  const [creditPriceNaira, setCreditPriceNaira] = useState("100");
  const [minPurchase, setMinPurchase] = useState("5");
  const [maxPurchase, setMaxPurchase] = useState("5000");
  const [volumeDiscountsJson, setVolumeDiscountsJson] = useState("");
  const [creditOrders, setCreditOrders] = useState<any[]>([]);
  const [wallets, setWallets] = useState<any[]>([]);
  const [ledger, setLedger] = useState<any[]>([]);
  const [adjEmail, setAdjEmail] = useState("");
  const [adjDelta, setAdjDelta] = useState("10");
  const [adjSource, setAdjSource] = useState("purchased");
  const [adjReason, setAdjReason] = useState("");

  // Memberships state
  const [plans, setPlans] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [billingPeriods, setBillingPeriods] = useState<any[]>([]);

  // Collections state
  const [collections, setCollections] = useState<any[]>([]);
  const [colEditingId, setColEditingId] = useState<string | null>(null);
  const [colName, setColName] = useState("");
  const [colSlug, setColSlug] = useState("");
  const [colDesc, setColDesc] = useState("");
  const [colCover, setColCover] = useState("");
  const [colCashNaira, setColCashNaira] = useState("3000");
  const [colCredits, setColCredits] = useState("30");
  const [colProIncluded, setColProIncluded] = useState(false);
  const [colProExclusive, setColProExclusive] = useState(false);
  const [colStatus, setColStatus] = useState("published");
  const [colPromptIds, setColPromptIds] = useState<string[]>([]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (mode === "Credits") {
        const res = await fetch("/api/admin/credits");
        const data = await res.json();
        if (res.ok) {
          const s = data.pricingSettings;
          setCreditPriceNaira(String((s?.credit_price_kobo || 10000) / 100));
          setMinPurchase(String(s?.min_credit_purchase || 5));
          setMaxPurchase(String(s?.max_credit_purchase || 5000));
          setVolumeDiscountsJson(JSON.stringify(s?.volume_discounts || [], null, 2));
          setCreditOrders(data.creditOrders || []);
          setWallets(data.wallets || []);
          setLedger(data.ledger || []);
        }
      } else if (mode === "Memberships") {
        const res = await fetch("/api/admin/subscriptions");
        const data = await res.json();
        if (res.ok) {
          setPlans(data.plans || []);
          setSubscriptions(data.subscriptions || []);
          setBillingPeriods(data.billingPeriods || []);
        }
      } else if (mode === "Collections") {
        const res = await fetch("/api/admin/collections");
        const data = await res.json();
        if (res.ok) {
          setCollections(data.collections || []);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setMessage(null);
    loadData();
  }, [mode]);

  const inputClass =
    "mt-1.5 w-full rounded-xl border border-line bg-subtle px-3.5 py-2 text-xs text-ink outline-none focus:border-accent";

  if (loading) {
    return (
      <div className="rounded-2xl border border-line bg-card p-8 text-center text-xs text-mute">
        Loading {mode.toLowerCase()} management...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {message && (
        <div
          className={`rounded-xl p-3.5 text-xs font-medium ${
            message.error
              ? "border border-red-300 bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"
              : "border border-emerald-300 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* TAB: CREDITS */}
      {mode === "Credits" && (
        <>
          {/* Pricing Settings */}
          <div className="rounded-2xl border border-line bg-card p-6 shadow-2xs space-y-4">
            <h2 className="font-serif text-xl font-semibold text-ink">
              Credit Pricing & Volume Discount Rules
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-mute">
                  Standard Credit Price (₦)
                </label>
                <input
                  type="number"
                  value={creditPriceNaira}
                  onChange={(e) => setCreditPriceNaira(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-mute">
                  Minimum Purchase
                </label>
                <input
                  type="number"
                  value={minPurchase}
                  onChange={(e) => setMinPurchase(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-mute">
                  Maximum Purchase
                </label>
                <input
                  type="number"
                  value={maxPurchase}
                  onChange={(e) => setMaxPurchase(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-mute">
                Volume Discount Thresholds (JSON)
              </label>
              <textarea
                rows={6}
                value={volumeDiscountsJson}
                onChange={(e) => setVolumeDiscountsJson(e.target.value)}
                className={`${inputClass} font-mono`}
              />
            </div>

            <button
              type="button"
              onClick={async () => {
                setMessage(null);
                try {
                  const parsedDiscounts = JSON.parse(volumeDiscountsJson);
                  const res = await fetch("/api/admin/credits", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      credit_price_kobo: Math.round(Number(creditPriceNaira) * 100),
                      min_credit_purchase: Number(minPurchase),
                      max_credit_purchase: Number(maxPurchase),
                      volume_discounts: parsedDiscounts,
                    }),
                  });
                  const d = await res.json();
                  if (!res.ok) throw new Error(d.error);
                  setMessage({ text: "Pricing settings updated!" });
                } catch (e: any) {
                  setMessage({ text: e.message || "Invalid JSON or save failed", error: true });
                }
              }}
              className="rounded-full bg-accent px-5 py-2 text-xs font-semibold text-white hover:bg-accent-hover transition cursor-pointer"
            >
              Save Credit Pricing Settings
            </button>
          </div>

          {/* Manual Credit Adjustment */}
          <div className="rounded-2xl border border-line bg-card p-6 shadow-2xs space-y-4">
            <h2 className="font-serif text-xl font-semibold text-ink">
              Authorized Customer Credit Adjustment
            </h2>
            <p className="text-xs text-mute">
              Every adjustment writes an immutable audit entry to the credit ledger and admin audit logs.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="text-[11px] font-semibold uppercase text-mute">Customer Email</label>
                <input
                  type="email"
                  value={adjEmail}
                  onChange={(e) => setAdjEmail(e.target.value)}
                  placeholder="creator@gmail.com"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-mute">Credit Delta (+/-)</label>
                <input
                  type="number"
                  value={adjDelta}
                  onChange={(e) => setAdjDelta(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-mute">Source Bucket</label>
                <select
                  value={adjSource}
                  onChange={(e) => setAdjSource(e.target.value)}
                  className={inputClass}
                >
                  <option value="purchased">Purchased (Non-expiring)</option>
                  <option value="promo">Promotional</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-mute">Reason *</label>
                <input
                  type="text"
                  value={adjReason}
                  onChange={(e) => setAdjReason(e.target.value)}
                  placeholder="Refund / Support grant"
                  className={inputClass}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                setMessage(null);
                const res = await fetch("/api/admin/credits", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    email: adjEmail,
                    delta: parseInt(adjDelta, 10),
                    source: adjSource,
                    reason: adjReason,
                  }),
                });
                const d = await res.json();
                if (!res.ok) {
                  setMessage({ text: d.error || "Adjustment failed", error: true });
                } else {
                  setMessage({ text: "Wallet adjusted & logged successfully!" });
                  setAdjReason("");
                  loadData();
                }
              }}
              className="rounded-full bg-accent px-5 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Apply Credit Adjustment
            </button>
          </div>

          {/* Credit Orders & Ledger */}
          <div className="rounded-2xl border border-line bg-card p-6 shadow-2xs space-y-4">
            <h3 className="font-serif text-lg font-semibold text-ink">
              Credit Purchase Orders ({creditOrders.length}) • Active Wallets ({wallets.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[540px]">
                <thead className="border-b border-line text-[11px] uppercase text-mute">
                  <tr>
                    <th className="py-2">Date</th>
                    <th>Email</th>
                    <th>Credits</th>
                    <th>Amount</th>
                    <th>Reference</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {creditOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="py-2.5 text-mute">{new Date(o.created_at).toLocaleDateString()}</td>
                      <td className="text-ink font-medium">{o.buyer_email}</td>
                      <td className="font-mono">{o.credits_quantity}</td>
                      <td>{naira(o.amount_kobo)}</td>
                      <td className="font-mono text-[11px] text-mute">{o.paystack_reference}</td>
                      <td className="uppercase font-semibold text-emerald-600 dark:text-emerald-400">
                        {o.payment_status}
                      </td>
                    </tr>
                  ))}
                  {creditOrders.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-mute">
                        No credit purchase orders yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <h3 className="font-serif text-lg font-semibold text-ink pt-4 border-t border-line">
              Recent Credit Ledger ({ledger.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[540px]">
                <thead className="border-b border-line text-[11px] uppercase text-mute">
                  <tr>
                    <th className="py-2">Date</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Balance After</th>
                    <th>Reason / Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {ledger.slice(0, 25).map((l) => (
                    <tr key={l.id}>
                      <td className="py-2 text-mute">{new Date(l.created_at).toLocaleDateString()}</td>
                      <td className="font-medium text-ink">{l.entry_type}</td>
                      <td className="font-mono font-bold">{l.amount >= 0 ? `+${l.amount}` : l.amount}</td>
                      <td className="font-mono">{l.balance_after}</td>
                      <td className="text-mute">{l.reason || l.reference}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* TAB: MEMBERSHIPS */}
      {mode === "Memberships" && (
        <>
          <div className="rounded-2xl border border-line bg-card p-6 shadow-2xs space-y-4">
            <h2 className="font-serif text-xl font-semibold text-ink">
              Membership Plans Configuration
            </h2>
            <p className="text-xs text-mute">
              Price changes apply to new subscriptions and never silently alter existing Paystack recurring charges.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {plans.map((pl) => (
                <div key={pl.id} className="rounded-xl border border-line bg-subtle/40 p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <strong className="text-sm text-ink">{pl.name}</strong>
                    <span className="rounded-full border border-line px-2 py-0.5 text-[10px]">
                      {pl.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-mute">Price (₦)</label>
                    <input
                      type="number"
                      defaultValue={pl.price_kobo / 100}
                      onBlur={async (e) => {
                        const newKobo = Math.round(Number(e.target.value) * 100);
                        if (newKobo !== pl.price_kobo) {
                          await fetch("/api/admin/subscriptions", {
                            method: "PUT",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: pl.id, price_kobo: newKobo }),
                          });
                          setMessage({ text: `Updated ${pl.name} price.` });
                        }
                      }}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-mute">Monthly Credits</label>
                    <input
                      type="number"
                      defaultValue={pl.monthly_credits}
                      onBlur={async (e) => {
                        const newCredits = parseInt(e.target.value, 10) || 0;
                        if (newCredits !== pl.monthly_credits) {
                          await fetch("/api/admin/subscriptions", {
                            method: "PUT",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: pl.id, monthly_credits: newCredits }),
                          });
                          setMessage({ text: `Updated ${pl.name} monthly credits.` });
                        }
                      }}
                      className={inputClass}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-mute">Interval: {pl.billing_interval}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch("/api/admin/subscriptions", {
                          method: "PUT",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: pl.id, is_active: !pl.is_active }),
                        });
                        loadData();
                      }}
                      className="text-accent font-semibold hover:underline cursor-pointer"
                    >
                      {pl.is_active ? "Disable" : "Activate"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-card p-6 shadow-2xs space-y-4">
            <h3 className="font-serif text-lg font-semibold text-ink">
              Customer Subscriptions ({subscriptions.length}) • Billing Periods ({billingPeriods.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[560px]">
                <thead className="border-b border-line text-[11px] uppercase text-mute">
                  <tr>
                    <th className="py-2">Email</th>
                    <th>Plan</th>
                    <th>Status</th>
                    <th>Period End</th>
                    <th>Paystack Code</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {subscriptions.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 font-medium text-ink">{s.buyer_email}</td>
                      <td>{s.membership_plans?.name || s.plan_id}</td>
                      <td className="uppercase font-semibold">{s.status}</td>
                      <td className="text-mute">
                        {s.current_period_end ? new Date(s.current_period_end).toLocaleDateString() : "—"}
                      </td>
                      <td className="font-mono text-[11px] text-mute">
                        {s.paystack_subscription_code || s.initial_reference}
                      </td>
                    </tr>
                  ))}
                  {subscriptions.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-mute">
                        No customer subscriptions recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* TAB: COLLECTIONS */}
      {mode === "Collections" && (
        <>
          <div className="rounded-2xl border border-line bg-card p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-ink">
                {colEditingId ? "Edit Prompt Collection" : "Create Prompt Collection"}
              </h2>
              {colEditingId && (
                <button
                  type="button"
                  onClick={() => {
                    setColEditingId(null);
                    setColName("");
                    setColSlug("");
                    setColDesc("");
                    setColCover("");
                    setColPromptIds([]);
                  }}
                  className="text-xs text-mute hover:text-ink cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-semibold uppercase text-mute">Collection Name *</label>
                <input
                  value={colName}
                  onChange={(e) => {
                    setColName(e.target.value);
                    if (!colEditingId) {
                      setColSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, ""));
                    }
                  }}
                  placeholder="3D Animation Collection"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-mute">Slug *</label>
                <input
                  value={colSlug}
                  onChange={(e) => setColSlug(e.target.value)}
                  placeholder="3d-animation-collection"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold uppercase text-mute">Description</label>
              <textarea
                rows={2}
                value={colDesc}
                onChange={(e) => setColDesc(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="sm:col-span-2">
                <label className="text-[11px] font-semibold uppercase text-mute">Cover Image URL</label>
                <input
                  value={colCover}
                  onChange={(e) => setColCover(e.target.value)}
                  placeholder="https://res.cloudinary.com/..."
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-mute">Cash Price (₦)</label>
                <input
                  type="number"
                  value={colCashNaira}
                  onChange={(e) => setColCashNaira(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase text-mute">Credit Price</label>
                <input
                  type="number"
                  value={colCredits}
                  onChange={(e) => setColCredits(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={colProIncluded}
                  onChange={(e) => setColProIncluded(e.target.checked)}
                />
                <span>Included in SceneCue Pro</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={colProExclusive}
                  onChange={(e) => setColProExclusive(e.target.checked)}
                />
                <span>Pro-Member Exclusive</span>
              </label>
              <select
                value={colStatus}
                onChange={(e) => setColStatus(e.target.value)}
                className="rounded-lg border border-line bg-subtle px-3 py-1 text-xs"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold uppercase text-mute block mb-2">
                Included Prompts ({colPromptIds.length} selected)
              </label>
              <div className="max-h-48 overflow-y-auto rounded-xl border border-line bg-subtle/30 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {prompts.map((p) => {
                  const checked = colPromptIds.includes(p.id);
                  return (
                    <label key={p.id} className="flex items-center gap-2 cursor-pointer truncate">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) setColPromptIds((prev) => [...prev, p.id]);
                          else setColPromptIds((prev) => prev.filter((id) => id !== p.id));
                        }}
                      />
                      <span className="truncate text-ink">{p.title}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                setMessage(null);
                const payload = {
                  id: colEditingId || undefined,
                  name: colName,
                  slug: colSlug,
                  description: colDesc,
                  cover_image_url: colCover || null,
                  cash_price_kobo: Math.round(Number(colCashNaira || 0) * 100),
                  credit_price: parseInt(colCredits || "0", 10),
                  pro_included: colProIncluded,
                  pro_exclusive: colProExclusive,
                  status: colStatus,
                  promptIds: colPromptIds,
                };
                const res = await fetch("/api/admin/collections", {
                  method: colEditingId ? "PUT" : "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(payload),
                });
                const d = await res.json();
                if (!res.ok) {
                  setMessage({ text: d.error || "Save failed", error: true });
                } else {
                  setMessage({ text: colEditingId ? "Collection updated!" : "Collection created!" });
                  setColEditingId(null);
                  setColName("");
                  setColSlug("");
                  setColDesc("");
                  setColCover("");
                  setColPromptIds([]);
                  loadData();
                }
              }}
              className="rounded-full bg-accent px-6 py-2.5 text-xs font-semibold text-white cursor-pointer"
            >
              {colEditingId ? "Update Collection" : "Save Collection"}
            </button>
          </div>

          <div className="rounded-2xl border border-line bg-card p-6 shadow-2xs space-y-3">
            <h3 className="font-serif text-lg font-semibold text-ink">
              Existing Collections ({collections.length})
            </h3>
            {collections.map((c) => (
              <div
                key={c.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-line p-4 text-xs"
              >
                <div>
                  <p className="font-semibold text-ink">{c.name}</p>
                  <p className="text-mute">
                    /{c.slug} • {c.promptIds?.length || 0} prompts • {naira(c.cash_price_kobo)} / {c.credit_price} cr •{" "}
                    <strong>{c.status}</strong>
                  </p>
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setColEditingId(c.id);
                      setColName(c.name);
                      setColSlug(c.slug);
                      setColDesc(c.description || "");
                      setColCover(c.cover_image_url || "");
                      setColCashNaira(String((c.cash_price_kobo || 0) / 100));
                      setColCredits(String(c.credit_price || 0));
                      setColProIncluded(Boolean(c.pro_included));
                      setColProExclusive(Boolean(c.pro_exclusive));
                      setColStatus(c.status);
                      setColPromptIds(c.promptIds || []);
                    }}
                    className="text-accent font-semibold hover:underline cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirm(`Delete collection "${c.name}"?`)) return;
                      await fetch(`/api/admin/collections?id=${c.id}`, { method: "DELETE" });
                      loadData();
                    }}
                    className="text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
