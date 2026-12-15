import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedAgentSkills, getUserOwnedSkillIds } from "@/lib/marketplace";
import { getCurrentCustomer } from "@/lib/auth";
import { naira } from "@/lib/data";
import { getCanonicalUrl } from "@/lib/urls";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Agent Skills — Give Your AI Professional Animation Skills",
  description:
    "Downloadable AI instruction files (SKILL.md & packages) that turn Claude, ChatGPT, and Gemini into professional AI animation directors and prompt engineers.",
  alternates: {
    canonical: getCanonicalUrl("/agent-skills"),
  },
};

const UPCOMING_SPECIALIZED_SKILLS = [
  { name: "Cinematic Action Director", focus: "Dynamic camera choreography, impact framing & kinetic pacing" },
  { name: "Fight Choreography Director", focus: "Readable combat beats, sakuga smears & multi-angle duels" },
  { name: "Comedy Animation Director", focus: "Expressive slapstick timing, deadpan reactions & comedic beats" },
  { name: "Natural Voice & Dialogue Director", focus: "Realistic spoken cadence, lip-sync cues & emotional delivery" },
  { name: "Character Consistency Expert", focus: "Identity-locked character descriptions across multi-shot scenes" },
  { name: "Cinematography Director", focus: "Lens selection, lighting setups, depth-of-field & camera rigs" },
  { name: "Storyboard Director", focus: "Sequential shot lists, transitions & visual narrative pacing" },
  { name: "Emotional Storytelling Director", focus: "Subtle micro-expressions, atmosphere & heartfelt character arcs" },
  { name: "Commercial Animation Director", focus: "Luxury product reveals, brand pacing & ad-ready hooks" },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Purchase a Skill",
    desc: "Choose a specialized animation Skill with a one-time purchase.",
  },
  {
    step: "02",
    title: "Download the Instruction File",
    desc: "Get the SKILL.md instruction file or supporting ZIP package.",
  },
  {
    step: "03",
    title: "Give It to Your AI Assistant",
    desc: "Upload or paste the instructions into Claude, ChatGPT, Gemini, or any compatible AI.",
  },
  {
    step: "04",
    title: "Share Your Idea or Reference",
    desc: "Describe an animation idea, story, or upload a character/scene reference image.",
  },
  {
    step: "05",
    title: "Receive Director-Grade Prompts",
    desc: "Get a professionally structured prompt ready for your external AI video generator.",
  },
];

export default async function AgentSkillsPage() {
  const [skills, customer] = await Promise.all([
    getPublishedAgentSkills(),
    getCurrentCustomer(),
  ]);

  const ownedIds = customer?.id ? await getUserOwnedSkillIds(customer.id) : [];
  const ownedSet = new Set(ownedIds);

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-5 py-10 sm:py-14">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-line bg-card/90 p-6 sm:p-10 md:p-12 shadow-sm">
        <div
          className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-amber-500/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-accent">
            SceneCue Agent Skills
          </span>
          <h1 className="mt-4 font-serif text-3xl sm:text-5xl font-bold tracking-tight text-ink leading-[1.1]">
            Give Your AI Professional Animation Skills.
          </h1>
          <p className="mt-4 text-sm sm:text-base text-mute leading-relaxed">
            Transform your favourite AI assistant into a professional animation director, storyteller and prompt engineer.
          </p>
          <p className="mt-3 text-xs text-mute leading-relaxed border-l-2 border-accent/50 pl-3">
            Note: Agent Skills teach your AI assistant how to write and direct professional animation prompts. An external AI video generator (see{" "}
            <Link href="/ai-tools" className="text-accent hover:underline font-medium">
              AI Tools
            </Link>
            ) produces the final video. Purchasing a Skill does not include unlimited access to third-party AI services.
          </p>
        </div>
      </section>

      {/* How Agent Skills Work */}
      <section className="mt-12">
        <div className="mb-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-accent">How It Works</span>
          <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-ink">
            From Idea to Directed Prompt in 5 Steps
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {HOW_IT_WORKS.map((item) => (
            <div key={item.step} className="rounded-2xl border border-line bg-card p-5 flex flex-col justify-between">
              <div>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-accent/15 text-xs font-bold text-accent">
                  {item.step}
                </span>
                <h3 className="mt-3 font-serif text-base font-semibold text-ink">{item.title}</h3>
                <p className="mt-1.5 text-xs text-mute leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Published Skills Marketplace */}
      <section className="mt-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-accent">Available Skills</span>
            <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-ink">
              Professional AI Animation Skills
            </h2>
          </div>
          <span className="text-xs text-mute">
            {skills.length} published {skills.length === 1 ? "skill" : "skills"}
          </span>
        </div>

        {skills.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {skills.map((skill) => {
              const isOwned = ownedSet.has(skill.id);
              const hasDiscount =
                typeof skill.regular_price_kobo === "number" &&
                skill.regular_price_kobo > skill.price_kobo;

              return (
                <Link
                  key={skill.id}
                  href={`/agent-skills/${skill.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-line bg-card p-6 transition hover:border-accent/60 hover:-translate-y-0.5 shadow-2xs"
                >
                  <div>
                    {skill.cover_image_url && (
                      <div className="mb-4 aspect-[16/9] overflow-hidden rounded-xl border border-line bg-subtle">
                        <img
                          src={skill.cover_image_url}
                          alt={skill.name}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-accent/10 border border-accent/25 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">
                        {skill.is_flagship ? "Flagship Skill" : skill.file_format}
                      </span>
                      <span className="text-[11px] text-mute">v{skill.current_version}</span>
                    </div>
                    <h3 className="mt-3 font-serif text-xl font-semibold text-ink group-hover:text-accent transition">
                      {skill.name}
                    </h3>
                    {skill.tagline && (
                      <p className="mt-1 text-xs font-medium text-accent">{skill.tagline}</p>
                    )}
                    <p className="mt-2 text-xs text-mute leading-relaxed line-clamp-3">
                      {skill.description}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-line/60 pt-4">
                    <div>
                      {isOwned ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          Owned ✓
                        </span>
                      ) : (
                        <div className="flex items-baseline gap-2">
                          <span className="text-base font-bold text-ink">
                            {skill.price_kobo > 0 ? naira(skill.price_kobo) : "Free"}
                          </span>
                          {hasDiscount && (
                            <span className="text-xs text-mute line-through">
                              {naira(skill.regular_price_kobo!)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-accent group-hover:translate-x-0.5 transition-transform">
                      View Details →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          /* Honest state when flagship skill is still in unpublished draft awaiting approved SKILL.md */
          <div className="rounded-3xl border border-dashed border-accent/40 bg-card/70 p-8 sm:p-10">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                Preparing Flagship Release
              </span>
              <h3 className="mt-3 font-serif text-2xl font-semibold text-ink">
                SceneCue Animation Director Pro
              </h3>
              <p className="mt-1 text-xs font-medium text-accent">
                Your Personal AI Animation Director.
              </p>
              <p className="mt-3 text-sm text-mute leading-relaxed">
                Our flagship instruction file is currently in final quality assurance and is not yet open for purchase. Once the approved <code className="rounded bg-subtle px-1.5 py-0.5 text-xs">SKILL.md</code> package is published by our team, it will appear here for instant download.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Specialized Skills Roadmap */}
      <section className="mt-14 border-t border-line pt-12">
        <div className="max-w-2xl mb-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-mute">Upcoming Specialization</span>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-ink">
            Specialized Director Skills Roadmap
          </h2>
          <p className="mt-1.5 text-xs text-mute leading-relaxed">
            Dedicated domain Skills designed to give your AI assistant deep mastery in specific animation disciplines.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {UPCOMING_SPECIALIZED_SKILLS.map((item) => (
            <div key={item.name} className="rounded-2xl border border-line/80 bg-subtle/30 p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-base font-semibold text-ink">{item.name}</h3>
                <span className="rounded-full border border-line bg-card px-2 py-0.5 text-[10px] font-medium text-mute shrink-0">
                  Upcoming
                </span>
              </div>
              <p className="mt-1.5 text-xs text-mute leading-relaxed">{item.focus}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
