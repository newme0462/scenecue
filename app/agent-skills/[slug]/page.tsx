import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAgentSkillBySlug, getUserOwnedSkillIds } from "@/lib/marketplace";
import { getCurrentCustomer } from "@/lib/auth";
import { naira } from "@/lib/data";
import { getCanonicalUrl } from "@/lib/urls";
import SkillPurchaseButton from "@/components/SkillPurchaseButton";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { skill } = await getAgentSkillBySlug(slug);
  if (!skill) {
    return { title: "Agent Skill Not Found" };
  }
  return {
    title: `${skill.name} — Agent Skill`,
    description: skill.description || skill.tagline,
    alternates: {
      canonical: getCanonicalUrl(`/agent-skills/${skill.slug}`),
    },
  };
}

export default async function AgentSkillDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [{ skill, versions, related }, customer] = await Promise.all([
    getAgentSkillBySlug(slug),
    getCurrentCustomer(),
  ]);

  if (!skill) {
    notFound();
  }

  const ownedIds = customer?.id ? await getUserOwnedSkillIds(customer.id) : [];
  const isOwned = ownedIds.includes(skill.id);
  const hasDiscount =
    typeof skill.regular_price_kobo === "number" &&
    skill.regular_price_kobo > skill.price_kobo;

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-5 py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-2 text-xs text-mute">
        <Link href="/" className="hover:text-ink transition">Home</Link>
        <span>/</span>
        <Link href="/agent-skills" className="hover:text-ink transition">Agent Skills</Link>
        <span>/</span>
        <span className="font-medium text-ink truncate">{skill.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Main Content */}
        <div className="lg:col-span-8 space-y-8">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {skill.is_flagship && (
                <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-3 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                  Flagship Skill
                </span>
              )}
              <span className="rounded-full bg-subtle border border-line px-3 py-0.5 text-[11px] font-medium text-ink">
                {skill.file_format}
              </span>
              <span className="rounded-full bg-subtle border border-line px-3 py-0.5 text-[11px] font-medium text-mute">
                v{skill.current_version}
              </span>
            </div>

            <h1 className="mt-3 font-serif text-3xl sm:text-4xl font-bold text-ink">
              {skill.name}
            </h1>
            {skill.tagline && (
              <p className="mt-1.5 text-sm sm:text-base font-medium text-accent">{skill.tagline}</p>
            )}
            <p className="mt-4 text-sm sm:text-base text-mute leading-relaxed">
              {skill.description}
            </p>
          </div>

          {skill.cover_image_url && (
            <div className="overflow-hidden rounded-2xl border border-line bg-subtle aspect-[16/9]">
              <img
                src={skill.cover_image_url}
                alt={skill.name}
                className="h-full w-full object-cover"
              />
            </div>
          )}

          {/* Features */}
          {skill.features?.length > 0 && (
            <section className="rounded-2xl border border-line bg-card p-6">
              <h2 className="font-serif text-xl font-semibold text-ink">Capabilities &amp; Features</h2>
              <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {skill.features.map((f, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-mute">
                    <span className="text-accent mt-0.5 shrink-0">✓</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Supported Workflows & Compatibility */}
          <div className="grid gap-5 sm:grid-cols-2">
            {skill.supported_workflows?.length > 0 && (
              <section className="rounded-2xl border border-line bg-card p-6">
                <h2 className="font-serif text-lg font-semibold text-ink">Supported Workflows</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {skill.supported_workflows.map((w, idx) => (
                    <span
                      key={idx}
                      className="rounded-full border border-line bg-subtle px-3 py-1 text-xs font-medium text-ink"
                    >
                      {w}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {skill.compatibility?.length > 0 && (
              <section className="rounded-2xl border border-line bg-card p-6">
                <h2 className="font-serif text-lg font-semibold text-ink">Compatible AI Assistants</h2>
                <ul className="mt-3 space-y-1.5 text-xs text-mute">
                  {skill.compatibility.map((c, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-accent shrink-0" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* Example Inputs and Outputs */}
          {skill.preview_examples?.length > 0 && (
            <section className="rounded-2xl border border-line bg-card p-6 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-ink">Example Inputs &amp; Outputs</h2>
              <div className="space-y-4">
                {skill.preview_examples.map((ex, idx) => (
                  <div key={idx} className="rounded-xl border border-line bg-subtle/50 p-4 space-y-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-mute">Creator Idea Input</span>
                      <p className="mt-1 text-xs text-ink">{ex.input}</p>
                    </div>
                    <div className="border-t border-line/60 pt-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-accent">Directed Prompt Output</span>
                      <pre className="mt-1 whitespace-pre-wrap font-mono text-[11px] text-ink/90 leading-relaxed">
                        {ex.output}
                      </pre>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Usage Instructions */}
          {skill.usage_instructions && (
            <section className="rounded-2xl border border-line bg-card p-6">
              <h2 className="font-serif text-xl font-semibold text-ink">Usage Instructions</h2>
              <div className="mt-3 whitespace-pre-line text-xs sm:text-sm text-mute leading-relaxed">
                {skill.usage_instructions}
              </div>
            </section>
          )}

          {/* Version History */}
          {versions.length > 0 && (
            <section className="rounded-2xl border border-line bg-card p-6">
              <h2 className="font-serif text-xl font-semibold text-ink">Release History</h2>
              <div className="mt-3 space-y-3">
                {versions.map((v) => (
                  <div key={v.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-line/50 pb-3 last:border-0 last:pb-0">
                    <div>
                      <span className="text-xs font-semibold text-ink">Version {v.version}</span>
                      <span className="ml-2 text-[11px] text-mute">({v.file_format})</span>
                      {v.release_notes && <p className="mt-0.5 text-xs text-mute">{v.release_notes}</p>}
                    </div>
                    <span className="text-[11px] text-mute shrink-0">
                      {new Date(v.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Purchase Sidebar */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-line bg-card p-6 shadow-sm space-y-5">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-mute">One-Time Purchase</span>
              <div className="mt-2 flex items-baseline gap-2.5">
                <span className="font-serif text-3xl font-bold text-ink">
                  {skill.price_kobo > 0 ? naira(skill.price_kobo) : "Free"}
                </span>
                {hasDiscount && (
                  <span className="text-sm text-mute line-through">
                    {naira(skill.regular_price_kobo!)}
                  </span>
                )}
              </div>
            </div>

            <Suspense fallback={<div className="h-12 w-full animate-pulse rounded-full bg-subtle" />}>
              <SkillPurchaseButton
                skillId={skill.id}
                skillSlug={skill.slug}
                skillName={skill.name}
                priceKobo={skill.price_kobo}
                isOwnedInitially={isOwned}
              />
            </Suspense>

            <dl className="space-y-2.5 border-t border-line pt-4 text-xs">
              <div className="flex justify-between">
                <dt className="text-mute">File Format</dt>
                <dd className="font-medium text-ink">{skill.file_format}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-mute">Current Version</dt>
                <dd className="font-medium text-ink">v{skill.current_version}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-mute">Last Updated</dt>
                <dd className="font-medium text-ink">
                  {new Date(skill.updated_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </dd>
              </div>
            </dl>

            <div className="border-t border-line pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-mute">Licensing</p>
              <p className="mt-1 text-[11px] text-mute leading-relaxed">{skill.licensing_terms}</p>
            </div>
          </div>
        </aside>
      </div>

      {/* Related Skills */}
      {related.length > 0 && (
        <section className="mt-14 border-t border-line pt-10">
          <h2 className="font-serif text-2xl font-semibold text-ink mb-5">Related Agent Skills</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <Link
                key={r.id}
                href={`/agent-skills/${r.slug}`}
                className="rounded-2xl border border-line bg-card p-5 hover:border-accent/50 transition"
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider text-accent">{r.file_format}</span>
                <h3 className="mt-1.5 font-serif text-lg font-semibold text-ink">{r.name}</h3>
                <p className="mt-1 text-xs text-mute line-clamp-2">{r.description}</p>
                <p className="mt-3 text-sm font-bold text-ink">
                  {r.price_kobo > 0 ? naira(r.price_kobo) : "Free"}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
