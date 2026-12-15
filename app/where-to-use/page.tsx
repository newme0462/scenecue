import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import PlatformDirectory from "@/components/PlatformDirectory";
import { getActiveAITools } from "@/lib/marketplace";
import { getCanonicalUrl } from "@/lib/urls";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Where to Use Your Prompts — SceneCue AI Video Directory",
  description:
    "Discover verified AI video platforms and web tools supporting Seedance 2.5, Veo 3.1, Wan 3.0, MiniMax H3, Gen-4.5, and Ray models. Find free starter credits and generation capabilities.",
  alternates: {
    canonical: getCanonicalUrl("/where-to-use"),
  },
  openGraph: {
    title: "Where to Use Your Prompts — SceneCue AI Video Directory",
    description:
      "Explore verified AI video generation platforms, compare model availability, and find free credits for Seedance, Veo, Wan, and Ray.",
    url: getCanonicalUrl("/where-to-use"),
    siteName: "SceneCue",
    images: [
      {
        url: getCanonicalUrl("/apple-icon.png"),
        width: 1200,
        height: 630,
        alt: "Where to Use Your Prompts — SceneCue AI Video Directory",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Where to Use Your Prompts — SceneCue AI Video Directory",
    description:
      "Explore verified AI video generation platforms, compare model availability, and find free credits for Seedance, Veo, Wan, and Ray.",
    images: [getCanonicalUrl("/apple-icon.png")],
  },
};

export default async function WhereToUsePage() {
  const dbTools = await getActiveAITools();
  const whereToUseTools = dbTools.filter((t) => t.show_in_where_to_use);
  const steps = [
    {
      step: "01",
      title: "Choose your platform",
      desc: "Select an AI platform from the directory below that supports your preferred video foundation model and creation style (text-to-video or image-to-video).",
      icon: "🎯",
    },
    {
      step: "02",
      title: "Copy your SceneCue prompt",
      desc: "Open your preferred prompt in SceneCue and copy the complete instructions, including camera trajectory directives, character details, and motion parameters.",
      icon: "📋",
    },
    {
      step: "03",
      title: "Paste and create",
      desc: "Paste the directives into the platform's prompt input and follow its generation settings. If an image or character sheet is provided, upload it to guide the visuals.",
      icon: "🚀",
    },
    {
      step: "04",
      title: "Generate your result",
      desc: "Adjust the available settings if necessary and generate your creation. Different models interpret prompts uniquely, so minor iterations help perfect your scene.",
      icon: "🎨",
    },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-5 py-8 sm:py-12 md:py-16">
      {/* Breadcrumb Header */}
      <div className="mb-4 sm:mb-6 flex items-center gap-2 text-xs text-mute">
        <Link href="/" className="hover:text-ink transition">
          Home
        </Link>
        <span>/</span>
        <span className="font-medium text-ink">Where to Use Your Prompts</span>
      </div>

      {/* Main Hero Header */}
      <div className="border-b border-line pb-8 sm:pb-12">
        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-subtle px-3 py-1 text-xs font-semibold text-accent">
          <span>AI Creative Resource Directory</span>
        </div>

        <h1 className="mt-3.5 sm:mt-4 font-serif text-3xl sm:text-4xl md:text-5xl font-semibold text-ink tracking-tight uppercase">
          WHERE TO USE YOUR PROMPTS
        </h1>

        <p className="mt-3 text-sm md:text-base leading-relaxed text-mute max-w-3xl">
          Not sure where to bring your ideas to life? Explore the AI platforms below, choose one that
          supports your preferred generation model, and start creating.
        </p>
      </div>

      {/* Beginner-Friendly 4-Step Guide */}
      <section className="my-10 sm:my-14 rounded-3xl border border-line bg-card p-6 sm:p-8 md:p-10 shadow-xs">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-accent">
            Simple Beginner Guide
          </span>
          <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-ink">
            How to Use Your Prompts
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-mute">
            Never used an AI video generator before? Follow this simple four-step process to create your first animated scene.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <div
              key={s.step}
              className="flex flex-col justify-between rounded-2xl border border-line bg-subtle/50 p-5 shadow-2xs hover:border-accent/40 transition"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-2xl" aria-hidden="true">
                    {s.icon}
                  </span>
                  <span className="font-mono text-xs font-bold text-accent">
                    STEP {s.step}
                  </span>
                </div>
                <h3 className="mt-4 font-serif text-base font-semibold text-ink">
                  {s.step} — {s.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-mute">
                  {s.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Searchable Platform Directory Component */}
      <section className="my-10 sm:my-14">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-accent">
              Curated Platform Directory
            </span>
            <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-ink">
              Explore AI Video Tools &amp; Model Availability
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-mute">
              Search platforms by name, filter by supported video foundation models, and review free credit options.
            </p>
          </div>
          <Link
            href="/ai-tools"
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-4 py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent transition shrink-0 self-start sm:self-auto"
          >
            <span>Explore AI Tools</span>
            <span>→</span>
          </Link>
        </div>

        <Suspense
          fallback={
            <div className="h-64 rounded-2xl border border-line bg-card p-8 animate-pulse flex items-center justify-center text-xs text-mute">
              Loading AI Video Directory...
            </div>
          }
        >
          <PlatformDirectory dynamicTools={whereToUseTools} />
        </Suspense>
      </section>

      {/* Editorial Accuracy & Maintenance Notice */}
      <section className="mt-12 rounded-2xl border border-line bg-subtle/60 p-6 text-xs text-mute space-y-2">
        <h3 className="font-semibold text-ink text-sm">
          Directory Accuracy & Provider Disclaimers
        </h3>
        <p className="leading-relaxed">
          AI video providers frequently adjust their subscription tiers, daily free credit allotments, and
          third-party model rosters. SceneCue maintains this directory based on direct verification of the
          official platform surfaces as of <strong>November 1, 2026</strong>.
        </p>
        <p className="leading-relaxed">
          <strong>Output Consistency:</strong> Because each foundation model and inference engine applies its
          own sampling methods, latent spaces, and safety guardrails, a prompt will produce subtly different
          visual results across different models and tools. Always review provider pricing and model status
          prior to purchasing credits.
        </p>
      </section>
    </main>
  );
}
