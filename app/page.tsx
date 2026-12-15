import Link from "next/link";
import HeroSpotlight from "@/components/HeroSpotlight";
import Catalogue from "@/components/Catalogue";
import FAQSection from "@/components/FAQSection";
import WhatsAppSection from "@/components/WhatsAppSection";
import HowToUseButton from "@/components/HowToUseButton";
import PromptCard from "@/components/PromptCard";
import { getPrompts } from "@/lib/data";
import { getActiveSeasonalTheme } from "@/lib/seasonal";

export const revalidate = 60;

export default async function Home() {
  const [prompts, seasonalTheme] = await Promise.all([
    getPrompts(),
    getActiveSeasonalTheme(),
  ]);

  const seasonalPrompts = seasonalTheme
    ? prompts.filter((p) => {
        const tagSet = new Set((seasonalTheme.featured_tags || []).map((t) => t.toLowerCase()));
        return (
          p.is_seasonal_featured ||
          (p.tags || []).some((t) => tagSet.has(t.toLowerCase())) ||
          p.title.toLowerCase().includes("santa") ||
          p.title.toLowerCase().includes("christmas")
        );
      })
    : [];

  const animationCategories = [
    {
      title: "3D Animation",
      desc: "Stylized 3D characters, spatial environments, and animated worlds.",
      badge: "Stylized 3D",
      gradient: "from-blue-500/20 via-cyan-500/10 to-transparent",
      accentBorder: "group-hover:border-blue-500/50",
      iconSvg: (
        <svg className="h-6 w-6 text-blue-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
          <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
          <line x1="12" y1="22.08" x2="12" y2="12" />
        </svg>
      ),
    },
    {
      title: "Anime",
      desc: "Anime-inspired combat, kinetic sakuga motion, and dramatic transformations.",
      badge: "Action & Sakuga",
      gradient: "from-amber-500/20 via-orange-500/10 to-transparent",
      accentBorder: "group-hover:border-amber-500/50",
      iconSvg: (
        <svg className="h-6 w-6 text-amber-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      ),
    },
    {
      title: "Cartoon Animation",
      desc: "Expressive comedic timing, lively character physics, and story beats.",
      badge: "Character & Humor",
      gradient: "from-emerald-500/20 via-teal-500/10 to-transparent",
      accentBorder: "group-hover:border-emerald-500/50",
      iconSvg: (
        <svg className="h-6 w-6 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <path d="M8 14s1.5 2 4 2 4-2 4-2" />
          <line x1="9" y1="9" x2="9.01" y2="9" />
          <line x1="15" y1="9" x2="15.01" y2="9" />
        </svg>
      ),
    },
    {
      title: "Fantasy Animation",
      desc: "Magical environments, mystical creatures, spells, and heroic quests.",
      badge: "Magical Worlds",
      gradient: "from-purple-500/20 via-pink-500/10 to-transparent",
      accentBorder: "group-hover:border-purple-500/50",
      iconSvg: (
        <svg className="h-6 w-6 text-purple-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
        </svg>
      ),
    },
    {
      title: "Cinematic Animation",
      desc: "Dramatic sequences, movie-style lighting, lens flares, and theatrical camera arcs.",
      badge: "Dramatic & Film",
      gradient: "from-rose-500/20 via-red-500/10 to-transparent",
      accentBorder: "group-hover:border-rose-500/50",
      iconSvg: (
        <svg className="h-6 w-6 text-rose-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
          <line x1="7" y1="2" x2="7" y2="22" />
          <line x1="17" y1="2" x2="17" y2="22" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <line x1="2" y1="7" x2="7" y2="7" />
          <line x1="2" y1="17" x2="7" y2="17" />
          <line x1="17" y1="17" x2="22" y2="17" />
          <line x1="17" y1="7" x2="22" y2="7" />
        </svg>
      ),
    },
    {
      title: "Motion Graphics",
      desc: "Animated typography, kinetic logos, dynamic transitions, and visual effects.",
      badge: "Typography & VFX",
      gradient: "from-cyan-500/20 via-teal-500/10 to-transparent",
      accentBorder: "group-hover:border-cyan-500/50",
      iconSvg: (
        <svg className="h-6 w-6 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 17 12 22 22 17" />
          <polyline points="2 12 12 17 22 12" />
        </svg>
      ),
    },
    {
      title: "Product Animation",
      desc: "3D product reveals, commercial turntable orbits, and luxury brand aesthetics.",
      badge: "Commercial 3D",
      gradient: "from-emerald-500/20 via-lime-500/10 to-transparent",
      accentBorder: "group-hover:border-emerald-500/50",
      iconSvg: (
        <svg className="h-6 w-6 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M6 3h12l4 6-10 13L2 9Z" />
          <path d="M11 3 8 9l4 13 4-13-3-6" />
          <path d="M2 9h20" />
        </svg>
      ),
    },
  ];

  const steps = [
    {
      step: "01",
      title: "Watch the Scene",
      desc: "Inspect authentic, unedited video demonstrations. Evaluate real motion, timing, camera movement, and aesthetic fidelity before choosing.",
      icon: (
        <svg className="h-5 w-5 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polygon points="5 3 19 12 5 21 5 3" />
        </svg>
      ),
    },
    {
      step: "02",
      title: "Unlock Prompt",
      desc: "Download free prompt directives instantly, or complete a seamless one-time Naira checkout via Paystack with Google Sign-in.",
      icon: (
        <svg className="h-5 w-5 text-teal-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      ),
    },
    {
      step: "03",
      title: "Receive Clean Directives",
      desc: "Get instant access to clean .txt prompt directives with camera directives, styling tokens, motion weights, and character sheets.",
      icon: (
        <svg className="h-5 w-5 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <polyline points="10 9 9 9 8 9" />
        </svg>
      ),
    },
    {
      step: "04",
      title: "Generate Anywhere",
      desc: "Use your prompt in Seedance, Kling, Runway, Dreamina, Google Flow, or any leading AI video platform worldwide.",
      icon: (
        <svg className="h-5 w-5 text-purple-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
      ),
    },
  ];

  const benefits = [
    {
      title: "Made in Africa. Created for the World.",
      desc: "SceneCue empowers global animators, creative studios, and AI storytellers with production-ready prompts calibrated for world-class visual storytelling.",
      badge: "Global Studio Quality",
    },
    {
      title: "Calibrated Animation Parameters",
      desc: "Engineered specifically for generative video dynamics: camera trajectories, character consistency, style weights, and temporal motion fluidity.",
      badge: "Zero Trial & Error",
    },
    {
      title: "Video Preview Proof for Every Scene",
      desc: "AI video generation consumes valuable GPU credits. Watch the authentic video demonstration before copying the prompt to guarantee results.",
      badge: "Verified Video Output",
    },
    {
      title: "Permanent Ownership & TXT Delivery",
      desc: "No recurring subscriptions or lock-in. Permanent access with clean .txt file downloads containing camera directives, styling tokens, and generator parameters.",
      badge: "Lifetime Access",
    },
  ];

  return (
    <main className="relative">
      {/* 1. CINEMATIC HERO SECTION (Visual-First with Interactive Video Reel & Seasonal Experience) */}
      <HeroSpotlight prompts={prompts} seasonalTheme={seasonalTheme} />

      {/* 1B. SEASONAL FEATURED ANIMATIONS (Only shown when seasonal theme is active & real matching prompts exist) */}
      {seasonalTheme && seasonalPrompts.length > 0 && (
        <section className="border-t border-amber-500/20 bg-gradient-to-b from-amber-500/5 via-transparent to-transparent py-10 sm:py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                  {seasonalTheme.name}
                </span>
                <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-ink">
                  Featured Christmas Animations
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-mute">
                  Festive comedy, action, and cinematic storytelling prompts ready to inspire your holiday creations.
                </p>
              </div>
              <a
                href="#browse"
                className="text-xs font-semibold text-accent hover:underline shrink-0"
              >
                Browse all animations →
              </a>
            </div>
            <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {seasonalPrompts.slice(0, 4).map((p) => (
                <PromptCard key={p.slug} p={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 1C. FOUR PILLARS OF SCENECUE */}
      <section className="border-t border-line bg-subtle/20 py-10 sm:py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <a
              href="#browse"
              className="group rounded-2xl border border-line bg-card/90 p-5 transition hover:border-accent/50 hover:-translate-y-0.5"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-accent">Explore Animations</span>
              <h2 className="mt-1.5 font-serif text-lg font-semibold text-ink group-hover:text-accent transition">
                Curated Video Prompts
              </h2>
              <p className="mt-1 text-xs text-mute leading-relaxed">
                Discover inspiring animations and professionally crafted prompts with real video previews.
              </p>
            </a>
            <Link
              href="/agent-skills"
              className="group rounded-2xl border border-line bg-card/90 p-5 transition hover:border-accent/50 hover:-translate-y-0.5"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-500">Agent Skills</span>
              <h2 className="mt-1.5 font-serif text-lg font-semibold text-ink group-hover:text-accent transition">
                AI Animation Directors
              </h2>
              <p className="mt-1 text-xs text-mute leading-relaxed">
                Give your AI assistant professional animation direction, storytelling, and prompting skills.
              </p>
            </Link>
            <Link
              href="/assets"
              className="group rounded-2xl border border-line bg-card/90 p-5 transition hover:border-accent/50 hover:-translate-y-0.5"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-500">Asset Store</span>
              <h2 className="mt-1.5 font-serif text-lg font-semibold text-ink group-hover:text-accent transition">
                Characters &amp; Worlds
              </h2>
              <p className="mt-1 text-xs text-mute leading-relaxed">
                Unlock character reference sheets and cinematic backgrounds built for AI animation consistency.
              </p>
            </Link>
            <Link
              href="/ai-tools"
              className="group rounded-2xl border border-line bg-card/90 p-5 transition hover:border-accent/50 hover:-translate-y-0.5"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-purple-500">AI Tools</span>
              <h2 className="mt-1.5 font-serif text-lg font-semibold text-ink group-hover:text-accent transition">
                Curated AI Platforms
              </h2>
              <p className="mt-1 text-xs text-mute leading-relaxed">
                Find carefully selected platforms to generate, voice, upscale, and edit your AI animations.
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. SEARCH AND EXPLORE PROMPTS (Catalogue Component - Placed prominently near the top!) */}
      <Catalogue prompts={prompts} />

      {/* 3. BROWSE ANIMATION CATEGORIES */}
      <section id="categories" className="border-t border-line bg-subtle/20 py-14 sm:py-20 scroll-mt-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-5">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-semibold uppercase tracking-wider text-accent">
              Curated Disciplines
            </span>
            <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-ink md:text-4xl">
              Browse by Creative Style
            </h2>
            <p className="mt-2.5 text-xs sm:text-sm text-mute leading-relaxed">
              Find production-calibrated prompts tailored for your animated storytelling style, characters, and visual effects.
            </p>
          </div>

          <div className="mt-10 sm:mt-12 grid gap-4 sm:gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {animationCategories.map((c) => (
              <a
                key={c.title}
                href="#browse"
                className={`card-cinematic group relative flex flex-col justify-between rounded-2xl border border-line bg-card/90 backdrop-blur-xs p-5 sm:p-6 shadow-xs ${c.accentBorder} focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-line/80 bg-subtle/80 shadow-2xs">
                      {c.iconSvg}
                    </div>
                    <span className="rounded-full bg-subtle border border-line/80 px-2.5 py-0.5 text-[10px] font-semibold text-accent">
                      {c.badge}
                    </span>
                  </div>
                  <h3 className="mt-4 font-serif text-base sm:text-lg font-semibold text-ink group-hover:text-accent transition">
                    {c.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-mute">{c.desc}</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-line/50 pt-3 text-xs font-semibold text-accent">
                  <span>Explore style</span>
                  <span className="transition-transform group-hover:translate-x-1">→</span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* 4. HOW SCENECUE WORKS */}
      <section id="how-it-works" className="border-t border-line py-16 sm:py-24 scroll-mt-20 relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-96 w-[600px] rounded-full bg-emerald-500/5 blur-3xl dark:bg-emerald-500/10" aria-hidden="true" />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-5">
          <div className="text-center max-w-xl mx-auto">
            <span className="text-xs font-semibold uppercase tracking-wider text-accent">
              Frictionless Process
            </span>
            <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-ink md:text-4xl">
              How SceneCue Works
            </h2>
            <p className="mt-2.5 text-xs sm:text-sm text-mute leading-relaxed">
              Watch the scene. Get the prompt. Bring your animated ideas to life in four simple steps.
            </p>
          </div>

          <div className="mt-10 sm:mt-14 grid gap-5 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((st) => (
              <div
                key={st.step}
                className="card-cinematic relative rounded-2xl border border-line bg-card/90 backdrop-blur-xs p-6 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-2xl font-bold text-accent/60">{st.step}</span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-subtle border border-line/60">
                      {st.icon}
                    </div>
                  </div>
                  <h3 className="mt-4 font-serif text-base sm:text-lg font-semibold text-ink">{st.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-mute">{st.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. WHY CREATORS CHOOSE SCENECUE */}
      <section className="border-t border-line bg-subtle/20 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-5">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-accent">
              Africa-First, Globally Accessible
            </span>
            <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-ink md:text-4xl">
              Why Creators Choose SceneCue
            </h2>
            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-mute">
              AI video rendering consumes valuable GPU credits. SceneCue eliminates expensive trial-and-error by
              giving you verified prompts backed by live video demonstrations.
            </p>
          </div>

          <div className="mt-10 sm:mt-12 grid gap-5 sm:gap-6 grid-cols-1 sm:grid-cols-2">
            {benefits.map((b) => (
              <div
                key={b.title}
                className="card-cinematic rounded-2xl border border-line bg-card/95 backdrop-blur-xs p-6 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <span className="rounded-full bg-accent/10 border border-accent/20 px-2.5 py-0.5 text-[10px] font-semibold text-accent uppercase tracking-wider">
                    {b.badge}
                  </span>
                  <h3 className="mt-3.5 font-serif text-base sm:text-lg font-semibold text-ink">{b.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-mute">{b.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. OFFICIAL COMMUNITY CHANNELS */}
      <WhatsAppSection />

      {/* 7. FREQUENTLY ASKED QUESTIONS */}
      <FAQSection />

      {/* 8. CINEMATIC CLOSING CALL TO ACTION */}
      <section className="mx-auto max-w-6xl px-4 sm:px-5 pb-16 sm:pb-24">
        <div className="relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-gradient-to-b from-card via-card to-subtle p-8 sm:p-12 md:p-16 text-center shadow-xl">
          {/* Subtle glow */}
          <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-[500px] rounded-full bg-emerald-500/15 blur-3xl" aria-hidden="true" />

          <div className="relative max-w-2xl mx-auto">
            <span className="inline-block rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              Made in Africa. Created for the World.
            </span>
            <h2 className="mt-4 font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-ink leading-tight">
              Bring your imagination to life with SceneCue.
            </h2>
            <p className="mt-3.5 text-xs sm:text-sm text-mute leading-relaxed max-w-lg mx-auto">
              Explore verified prompt demonstrations freely. Sign in with Google to unlock premium scenes with transparent one-time checkout.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3 sm:gap-4">
              <a
                href="#browse"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-8 py-3.5 text-sm font-semibold text-white shadow-md shadow-accent/20 transition hover:bg-accent-hover hover:shadow-lg focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none min-h-[46px]"
              >
                <span>Explore Prompts Now</span>
                <span>↓</span>
              </a>
              <Link
                href="/my-purchases"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-line bg-card px-6 py-3.5 text-sm font-semibold text-ink shadow-2xs transition hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none min-h-[46px]"
              >
                <span>My Purchases</span>
                <span>→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
