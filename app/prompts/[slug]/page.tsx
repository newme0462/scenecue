import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import PromptCard from "@/components/PromptCard";
import PromptCheckout from "@/components/PromptCheckout";
import SharePromptButton from "@/components/SharePromptButton";
import SavePromptButton from "@/components/SavePromptButton";
import { getPrompts, getPromptBySlug, getPromptContent } from "@/lib/data";
import { getCurrentCustomer } from "@/lib/auth";
import { getVerifiedCustomerEmail } from "@/lib/customer-session";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPromptShareUrl, getCanonicalUrl } from "@/lib/urls";

interface PromptPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PromptPageProps): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPromptBySlug(slug);

  if (!p) {
    return {
      title: "Prompt Not Found — SceneCue",
      description: "The requested AI animation prompt could not be found in the SceneCue library.",
    };
  }

  const model = p.model_name || "Seedance 2.5";
  const title = `${p.title} — SceneCue`;
  const description =
    p.description ||
    `Watch video preview and get verified ${model} AI animation directives for "${p.title}" on SceneCue.`;
  const canonicalUrl = getPromptShareUrl(p.slug);
  const imageUrl = p.thumbnail_url || getCanonicalUrl("/apple-icon.png");

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "SceneCue",
      locale: "en_US",
      type: "video.other",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: `${p.title} AI Animation Preview`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function PromptPage({ params }: PromptPageProps) {
  const { slug } = await params;
  const p = await getPromptBySlug(slug);

  if (!p) {
    notFound();
  }

  const model = p.model_name || "Seedance 2.5";

  // Check if visitor has verified customer ownership of this prompt
  const [verifiedEmail, currentCustomer] = await Promise.all([
    getVerifiedCustomerEmail(),
    getCurrentCustomer(),
  ]);
  let initialContent = p.is_free ? await getPromptContent(p.id || p.slug, true) : null;

  if (!initialContent && p.id && (verifiedEmail || currentCustomer?.id)) {
    const adminClient = createAdminClient();
    if (adminClient) {
      try {
        if (currentCustomer?.id) {
          const { data: ent } = await adminClient
            .from("customer_entitlements")
            .select("id")
            .eq("prompt_id", p.id)
            .eq("user_id", currentCustomer.id)
            .maybeSingle();
          if (ent) {
            initialContent = await getPromptContent(p.id, false);
          }
        }
        if (!initialContent && verifiedEmail) {
          const { data: purchase } = await adminClient
            .from("purchases")
            .select("id")
            .eq("prompt_id", p.id)
            .eq("buyer_email", verifiedEmail)
            .eq("payment_status", "paid")
            .maybeSingle();

          if (purchase) {
            initialContent = await getPromptContent(p.id, false);
          }
        }
      } catch (_) {}
    }
  }

  const all = await getPrompts();
  const related = all
    .filter((x) => x.category === p.category && x.slug !== p.slug)
    .slice(0, 3);

  return (
    <main className="mx-auto max-w-5xl px-4 sm:px-5 py-6 sm:py-8 md:py-12">
      {/* Breadcrumb Navigation & Share Button */}
      <div className="mb-4 sm:mb-6 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-mute">
          <Link href="/" className="hover:text-accent font-medium transition shrink-0 flex items-center gap-1">
            <span>←</span>
            <span>Back to library</span>
          </Link>
          <span className="text-line">/</span>
          <span className="font-mono text-ink shrink-0">{model}</span>
          <span className="text-line">/</span>
          <span className="text-mute shrink-0">{p.category}</span>
          <span className="text-line">/</span>
          <span className="truncate max-w-[140px] sm:max-w-[260px] text-ink font-medium">{p.title}</span>
        </div>

        <div className="flex items-center gap-2">
          <SavePromptButton
            promptId={p.id}
            title={p.title}
          />
          <SharePromptButton
            slug={p.slug}
            title={p.title}
            category={p.category}
            modelName={model}
          />
        </div>
      </div>

      {/* Cinema Screen Video Stage with Ambient Ambilight Glow */}
      <div className="relative">
        <div
          className="pointer-events-none absolute -inset-2 rounded-3xl bg-gradient-to-tr from-emerald-500/20 via-teal-500/10 to-cyan-500/20 blur-2xl opacity-60 dark:opacity-40"
          aria-hidden="true"
        />

        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-line bg-black shadow-2xl">
          {/* Top Video Stage Bar */}
          <div className="absolute top-3 inset-x-3 z-10 flex items-center justify-between pointer-events-none">
            <span className="rounded-full bg-black/75 backdrop-blur-md border border-white/15 px-3 py-1 text-[11px] font-mono font-semibold tracking-wider uppercase text-white shadow-sm">
              {model}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-950/80 backdrop-blur-md border border-emerald-500/40 px-3 py-1 text-[11px] font-semibold text-emerald-300 shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Verified Demonstration
            </span>
          </div>

          <video
            src={p.preview_video_url}
            poster={p.thumbnail_url ?? undefined}
            controls
            playsInline
            className="aspect-video w-full object-contain bg-black"
          />
        </div>
      </div>

      {/* Main Content Layout: Details + Checkout Aside */}
      <div className="mt-8 sm:mt-10 grid gap-8 md:grid-cols-[1fr_360px] lg:grid-cols-[1fr_380px]">
        {/* Left Column: Title, Metadata & Specifications */}
        <div>
          {/* Metadata Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-accent/15 border border-accent/25 px-3 py-0.5 text-xs font-semibold text-accent font-mono">
              {model}
            </span>
            <span className="rounded-full bg-subtle border border-line px-3 py-0.5 text-xs font-medium text-mute">
              {p.category}
            </span>
            {!p.is_free && p.has_character_sheet && (
              <span className="rounded-full bg-purple-500/15 border border-purple-500/30 px-3 py-0.5 text-xs font-semibold text-purple-700 dark:text-purple-300 flex items-center gap-1">
                <span>🖼️</span> Includes Character Sheet
              </span>
            )}
            <span className="text-xs text-mute hidden xs:inline">•</span>
            <span className="text-xs text-mute hidden xs:inline">Instant .TXT Deliverable</span>
          </div>

          {/* Title */}
          <h1 className="mt-4 font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-ink leading-tight">
            {p.title}
          </h1>

          {/* Description */}
          <p className="mt-3.5 sm:mt-4 max-w-prose text-sm md:text-base leading-relaxed text-mute">
            {p.description}
          </p>

          {/* Technical Specifications Panel */}
          <div className="mt-8 rounded-2xl border border-line bg-card/90 backdrop-blur-xs p-5 sm:p-6 shadow-xs">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-accent flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              <span>Prompt Technical Specifications</span>
            </h2>

            <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl border border-line/60 bg-subtle/50 p-3">
                <span className="text-mute text-[11px] uppercase tracking-wider block">Target AI Model</span>
                <p className="font-semibold text-ink mt-1 font-mono">{model}</p>
              </div>

              <div className="rounded-xl border border-line/60 bg-subtle/50 p-3">
                <span className="text-mute text-[11px] uppercase tracking-wider block">Deliverable</span>
                <p className="font-semibold text-ink mt-1">
                  {!p.is_free && p.has_character_sheet
                    ? "Directives (.txt) + Character Sheet"
                    : "Prompt Directives (.txt)"}
                </p>
              </div>

              <div className="rounded-xl border border-line/60 bg-subtle/50 p-3">
                <span className="text-mute text-[11px] uppercase tracking-wider block">Commercial License</span>
                <p className="font-semibold text-ink mt-1">Personal & Client Projects</p>
              </div>

              <div className="rounded-xl border border-line/60 bg-subtle/50 p-3">
                <span className="text-mute text-[11px] uppercase tracking-wider block">Checkout Currency</span>
                <p className="font-semibold text-ink mt-1">NGN (Nigerian Naira via Paystack)</p>
              </div>
            </div>

            {/* Link to Platform Directory */}
            <div className="mt-4 pt-4 border-t border-line/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <span className="text-mute">Wondering where to run this model?</span>
              <Link
                href={`/where-to-use?model=${encodeURIComponent(model)}`}
                className="font-semibold text-accent hover:underline inline-flex items-center gap-1 shrink-0"
              >
                <span>Find platforms supporting {model}</span>
                <span className="text-[11px]">→</span>
              </Link>
            </div>
          </div>

          {/* Tags */}
          {p.tags && p.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {p.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-line bg-subtle/60 px-3 py-1 text-xs text-mute font-mono"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Checkout & Instant Download Action */}
        <aside className="space-y-4">
          <Suspense
            fallback={
              <div className="h-64 rounded-2xl border border-line bg-card p-6 animate-pulse" />
            }
          >
            <PromptCheckout prompt={p} initialContent={initialContent} />
          </Suspense>

          <div className="flex items-center justify-between rounded-2xl border border-line bg-card/90 backdrop-blur-xs px-4 py-3.5 text-xs shadow-2xs">
            <div className="flex items-center gap-2 text-mute">
              <span>🔗</span>
              <span>Share this scene</span>
            </div>
            <SharePromptButton slug={p.slug} title={p.title} category={p.category} modelName={model} />
          </div>
        </aside>
      </div>

      {/* Related Prompts in Category */}
      {!!related.length && (
        <section className="mt-16 sm:mt-24 border-t border-line pt-10 sm:pt-14">
          <div className="flex items-center justify-between mb-6">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-accent">More to Explore</span>
              <h2 className="mt-1 font-serif text-xl sm:text-2xl font-bold text-ink">
                Related {p.category} Prompts
              </h2>
            </div>
            <Link href="/#browse" className="text-xs font-semibold text-accent hover:underline flex items-center gap-1">
              <span>Browse all</span>
              <span>→</span>
            </Link>
          </div>

          <div className="grid gap-5 sm:gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
            {related.map((r) => (
              <PromptCard key={r.slug} p={r} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
