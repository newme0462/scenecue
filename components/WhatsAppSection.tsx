import WhatsAppIcon from "./WhatsAppIcon";
import YouTubeIcon from "./YouTubeIcon";

export default function WhatsAppSection() {
  const WHATSAPP_CHANNEL_URL = "https://whatsapp.com/channel/0029VbDpgRLAjPXDYj9DmP04";
  const YOUTUBE_CHANNEL_URL = "https://youtube.com/@scenecuechannel?si=2Y_oxt6tpQUnpJtd";

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-5 py-8 sm:py-12 scroll-mt-20">
      <div className="relative overflow-hidden rounded-3xl border border-line bg-card p-6 sm:p-10 md:p-12 shadow-xs transition">
        {/* Subtle decorative glow */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-accent/5 blur-3xl dark:bg-accent/10" />

        {/* Section Header */}
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-subtle px-3 py-1 text-xs font-semibold text-accent">
            <span>Official Community Channels</span>
          </div>

          <h2 className="mt-3.5 sm:mt-4 font-serif text-2xl sm:text-3xl font-semibold text-ink md:text-4xl">
            Join the SceneCue Community
          </h2>

          <p className="mt-2.5 sm:mt-3 text-sm leading-relaxed text-mute md:text-base">
            Get exclusive promotional unlock codes on WhatsApp, and follow our official YouTube channel for
            upcoming AI animation tutorials, motion breakdowns, and prompt walkthroughs.
          </p>
        </div>

        {/* Dual Cards Grid */}
        <div className="mt-8 grid gap-5 sm:gap-6 md:grid-cols-2">
          {/* Card 1: Official WhatsApp Channel */}
          <div className="card-cinematic flex flex-col justify-between rounded-2xl border border-emerald-500/30 bg-card/90 backdrop-blur-xs p-6 sm:p-7 shadow-xs hover:border-emerald-500/60 hover:shadow-lg transition-all">
            <div>
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  <WhatsAppIcon className="h-3.5 w-3.5 fill-current text-[#25D366]" />
                  <span>WhatsApp Broadcast</span>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live & Active
                </span>
              </div>

              <h3 className="mt-4 font-serif text-xl sm:text-2xl font-bold text-ink">
                Promo Codes & Release Alerts
              </h3>

              <p className="mt-2 text-xs leading-relaxed text-mute">
                Follow our official WhatsApp Channel for instant announcements, limited-time promo code drops,
                free prompt giveaways, and new library additions.
              </p>

              <div className="mt-5 space-y-2 text-xs text-mute">
                <div className="flex items-center gap-2.5">
                  <span className="text-emerald-500 font-bold">✓</span>
                  <span>Exclusive 100% free promo code drops</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-emerald-500 font-bold">✓</span>
                  <span>New prompt release announcements</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-emerald-500 font-bold">✓</span>
                  <span>Direct updates from DicksonGrafiks Academy</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-emerald-500/20">
              <a
                href={WHATSAPP_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 py-3.5 text-xs font-semibold text-white shadow-md shadow-emerald-500/20 transition-all hover:bg-[#20ba59] hover:shadow-lg hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-emerald-500/50 focus-visible:outline-none min-h-[46px]"
              >
                <WhatsAppIcon className="h-4 w-4 fill-current" />
                <span>Follow on WhatsApp</span>
                <span className="text-[11px] opacity-90">↗</span>
              </a>
              <p className="mt-2 text-center text-[11px] text-mute">
                Free to follow • Verified official channel
              </p>
            </div>
          </div>

          {/* Card 2: Official YouTube Channel */}
          <div className="card-cinematic flex flex-col justify-between rounded-2xl border border-red-500/30 bg-card/90 backdrop-blur-xs p-6 sm:p-7 shadow-xs hover:border-red-500/60 hover:shadow-lg transition-all">
            <div>
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-800 dark:text-red-300">
                  <YouTubeIcon className="h-3.5 w-3.5 fill-current text-[#FF0000]" />
                  <span>YouTube Channel</span>
                </div>
                <span className="text-[11px] font-mono font-medium text-mute">
                  @scenecuechannel
                </span>
              </div>

              <h3 className="mt-4 font-serif text-xl sm:text-2xl font-bold text-ink">
                Animation Tutorials & Showcases
              </h3>

              <p className="mt-2 text-xs leading-relaxed text-mute">
                Subscribe to our YouTube channel for upcoming prompt formulation breakdowns, camera pacing
                masterclasses, character consistency tips, and visual showcase videos.
              </p>

              <div className="mt-5 space-y-2 text-xs text-mute">
                <div className="flex items-center gap-2.5">
                  <span className="text-red-500 font-bold">✓</span>
                  <span>Upcoming AI animation breakdowns</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-red-500 font-bold">✓</span>
                  <span>Camera pacing & cinematic prompt masterclasses</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-red-500 font-bold">✓</span>
                  <span>Video guides from DicksonGrafiks Academy</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-red-500/20">
              <a
                href={YOUTUBE_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#FF0000] px-5 py-3.5 text-xs font-semibold text-white shadow-md shadow-red-500/20 transition-all hover:bg-[#e00000] hover:shadow-lg hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-red-500/50 focus-visible:outline-none min-h-[46px]"
              >
                <YouTubeIcon className="h-4 w-4 fill-current" />
                <span>Subscribe on YouTube</span>
                <span className="text-[11px] opacity-90">↗</span>
              </a>
              <p className="mt-2 text-center text-[11px] text-mute">
                Subscribe now for upcoming tutorial releases
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
