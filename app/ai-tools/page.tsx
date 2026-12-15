import type { Metadata } from "next";
import Link from "next/link";
import { getActiveAITools } from "@/lib/marketplace";
import { getCanonicalUrl } from "@/lib/urls";
import AIToolsClient from "@/components/AIToolsClient";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "AI Tools — Find the Right Tools for Your Next Animation",
  description:
    "Explore carefully selected external AI platforms for video generation, character creation, voice production, upscaling, and animation enhancement.",
  alternates: {
    canonical: getCanonicalUrl("/ai-tools"),
  },
};

export default async function AIToolsPage() {
  const tools = await getActiveAITools();

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-5 py-10 sm:py-14">
      <section className="rounded-3xl border border-line bg-card/90 p-6 sm:p-10 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-purple-600 dark:text-purple-300">
              Curated External Directory
            </span>
            <h1 className="mt-4 font-serif text-3xl sm:text-5xl font-bold tracking-tight text-ink leading-[1.1]">
              Find the Right Tools for Your Next Animation.
            </h1>
            <p className="mt-3 text-sm sm:text-base text-mute leading-relaxed">
              Explore carefully selected AI platforms for video generation, character creation, voice production and animation enhancement.
            </p>
          </div>

          <Link
            href="/where-to-use"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-subtle px-4 py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent transition shrink-0 self-start md:self-auto"
          >
            <span>Where to Use Prompts</span>
            <span>→</span>
          </Link>
        </div>
      </section>

      <AIToolsClient tools={tools} />
    </main>
  );
}
