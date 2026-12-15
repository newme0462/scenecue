import type { Metadata } from "next";
import { Newsreader, DM_Sans } from "next/font/google";
import Link from "next/link";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import WhatsAppIcon from "@/components/WhatsAppIcon";
import YouTubeIcon from "@/components/YouTubeIcon";
import TikTokIcon from "@/components/TikTokIcon";
import ToastContainer from "@/components/Toast";
import OnboardingGuide from "@/components/OnboardingGuide";
import WhereToUseIntroPopup from "@/components/WhereToUseIntroPopup";
import HowToUseButton from "@/components/HowToUseButton";
import UserNav from "@/components/UserNav";
import MobileMenu from "@/components/MobileMenu";
import SeasonalSnowfall from "@/components/SeasonalSnowfall";
import { CustomerProvider } from "@/components/CustomerContext";
import { getActiveSeasonalTheme } from "@/lib/seasonal";
import { OFFICIAL_CANONICAL_ORIGIN } from "@/lib/urls";
import "./globals.css";

const serif = Newsreader({ subsets: ["latin"], variable: "--font-serif" });
const sans = DM_Sans({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  metadataBase: new URL(OFFICIAL_CANONICAL_ORIGIN),
  title: {
    default: "SceneCue — Your Next Animation Starts Here",
    template: "%s | SceneCue",
  },
  description:
    "Discover inspiring AI animation ideas, professional prompts, powerful agent skills, premium characters, cinematic backgrounds and curated AI animation tools.",
  keywords: [
    "SceneCue",
    "AI animation",
    "AI animation prompts",
    "AI agent skills",
    "AI animation asset store",
    "AI video tools",
    "animated storytelling",
    "Seedance animation prompts",
    "3D animation AI",
    "Anime AI video prompts",
    "Cinematic animation",
    "DicksonGrafiks Academy",
  ],
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-light-32.png", sizes: "32x32", type: "image/png", media: "(prefers-color-scheme: light)" },
      { url: "/icon-dark-32.png", sizes: "32x32", type: "image/png", media: "(prefers-color-scheme: dark)" },
      { url: "/icon-light-16.png", sizes: "16x16", type: "image/png", media: "(prefers-color-scheme: light)" },
      { url: "/icon-dark-16.png", sizes: "16x16", type: "image/png", media: "(prefers-color-scheme: dark)" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  manifest: "/site.webmanifest",
  verification: {
    google: "BPFvmTkzcfMQJHNF_ZX6SZr6CzQQJb5Nq4bXFuLbGT4",
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const seasonalTheme = await getActiveSeasonalTheme();

  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        {/* Favicon & Web App Icons */}
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/icon-light-32.png" type="image/png" sizes="32x32" media="(prefers-color-scheme: light)" />
        <link rel="icon" href="/icon-dark-32.png" type="image/png" sizes="32x32" media="(prefers-color-scheme: dark)" />
        <link rel="icon" href="/icon-light-16.png" type="image/png" sizes="16x16" media="(prefers-color-scheme: light)" />
        <link rel="icon" href="/icon-dark-16.png" type="image/png" sizes="16x16" media="(prefers-color-scheme: dark)" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />
        <link rel="manifest" href="/site.webmanifest" />

        {/* Anti-flicker inline theme script */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const stored = localStorage.getItem('theme');
                if (stored === 'light') {
                  document.documentElement.classList.remove('dark');
                } else {
                  document.documentElement.classList.add('dark');
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col justify-between selection:bg-accent selection:text-white">
        <CustomerProvider>
          <SeasonalSnowfall
            enabled={Boolean(seasonalTheme?.enable_snowfall)}
            intensity={seasonalTheme?.decoration_intensity || "subtle"}
          />
          {/* Header Navigation */}
          <header id="site-header" className="sticky top-0 z-50 border-b border-line bg-canvas/85 backdrop-blur-xl transition-all duration-200">
            <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-5 py-3 sm:py-3.5">
              <Logo
                className="h-7 sm:h-8 md:h-9"
                showSantaHat={Boolean(seasonalTheme?.show_santa_hat)}
                customLogoUrl={seasonalTheme?.logo_url}
              />

              <nav className="flex items-center gap-2 sm:gap-3.5 md:gap-5 text-sm font-medium">
                <Link href="/#browse" className="text-mute hover:text-ink transition hidden md:inline-block">
                  Explore Animations
                </Link>
                <Link href="/agent-skills" className="text-mute hover:text-ink transition hidden md:inline-block">
                  Agent Skills
                </Link>
                <Link href="/assets" className="text-mute hover:text-ink transition hidden lg:inline-block">
                  Asset Store
                </Link>
                <Link href="/ai-tools" className="text-mute hover:text-ink transition hidden lg:inline-block">
                  AI Tools
                </Link>
                <Link href="/pricing" className="text-mute hover:text-ink transition hidden sm:inline-block">
                  Pricing
                </Link>
                <UserNav />
                <ThemeToggle />
                <MobileMenu />
              </nav>
            </div>
          </header>

          {/* Page Content */}
          <div className="flex-1">{children}</div>

          {/* Footer */}
          <footer className="mt-20 border-t border-line bg-subtle/20 py-12 sm:py-16 transition-colors">
            <div className="mx-auto max-w-6xl px-4 sm:px-5">
              <div className="grid gap-10 md:grid-cols-12 md:gap-8 pb-10 border-b border-line/60">
                {/* Brand & Mission */}
                <div className="md:col-span-5 max-w-sm">
                  <Logo
                    className="h-7 sm:h-8"
                    showSantaHat={Boolean(seasonalTheme?.show_santa_hat)}
                    customLogoUrl={seasonalTheme?.logo_url}
                  />
                  <p className="mt-2.5 text-xs font-semibold text-accent tracking-wide">
                    The Creative Hub for AI Animation — Discover. Imagine. Animate.
                  </p>
                  <p className="mt-1.5 text-xs text-mute leading-relaxed">
                    Discover inspiring animation ideas, expertly crafted prompts, powerful agent skills,
                    characters, backgrounds, and curated AI animation tools.
                  </p>
                  <p className="mt-3 text-[11px] font-semibold tracking-wider uppercase text-mute">
                    Made in Africa. Created for the world.
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <a
                      href="https://whatsapp.com/channel/0029VbDpgRLAjPXDYj9DmP04"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/40 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 transition hover:border-emerald-500 hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                    >
                      <WhatsAppIcon className="h-4 w-4 fill-current text-[#25D366]" />
                      <span>WhatsApp Channel</span>
                      <span className="text-[10px] opacity-80">↗</span>
                    </a>

                    <a
                      href="https://youtube.com/@scenecuechannel?si=2Y_oxt6tpQUnpJtd"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-50/70 dark:bg-red-950/40 px-3.5 py-1.5 text-xs font-semibold text-red-800 dark:text-red-300 transition hover:border-red-500 hover:bg-red-100 dark:hover:bg-red-900/60"
                    >
                      <YouTubeIcon className="h-4 w-4 fill-current text-[#FF0000]" />
                      <span>SceneCue on YouTube</span>
                      <span className="text-[10px] opacity-80">↗</span>
                    </a>

                    <a
                      href="https://www.tiktok.com/@scenecue"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full border border-line bg-card/80 dark:bg-card px-3.5 py-1.5 text-xs font-semibold text-ink transition hover:border-accent hover:bg-subtle"
                    >
                      <TikTokIcon className="h-4 w-4 fill-current text-ink" />
                      <span>TikTok @scenecue</span>
                      <span className="text-[10px] opacity-80">↗</span>
                    </a>
                  </div>
                </div>

                {/* Column 1: Creative Hub */}
                <div className="md:col-span-2 space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink">Creative Hub</p>
                  <ul className="space-y-2 text-xs text-mute">
                    <li>
                      <Link href="/#browse" className="hover:text-ink transition">
                        Explore Animations
                      </Link>
                    </li>
                    <li>
                      <Link href="/agent-skills" className="hover:text-ink transition">
                        Agent Skills
                      </Link>
                    </li>
                    <li>
                      <Link href="/assets" className="hover:text-ink transition">
                        Asset Store
                      </Link>
                    </li>
                    <li>
                      <Link href="/ai-tools" className="hover:text-ink transition">
                        AI Tools
                      </Link>
                    </li>
                    <li>
                      <Link href="/where-to-use" className="hover:text-ink transition">
                        Where to Use
                      </Link>
                    </li>
                    <li>
                      <Link href="/pricing" className="hover:text-ink transition">
                        Pricing & Credits
                      </Link>
                    </li>
                  </ul>
                </div>

                {/* Column 2: Account & Community */}
                <div className="md:col-span-3 space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink">Account & Support</p>
                  <ul className="space-y-2 text-xs text-mute">
                    <li>
                      <Link href="/my-purchases" className="hover:text-ink transition">
                        My Purchases
                      </Link>
                    </li>
                    <li>
                      <Link href="/dashboard/favorites" className="hover:text-ink transition">
                        Saved Prompts
                      </Link>
                    </li>
                    <li>
                      <Link href="/#faq" className="hover:text-ink transition">
                        Frequently Asked Questions
                      </Link>
                    </li>
                    <li>
                      <HowToUseButton variant="footer" />
                    </li>
                    <li>
                      <a
                        href="https://wa.me/2348146054930"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-ink transition flex items-center gap-1"
                      >
                        <span>Direct WhatsApp Assistance</span>
                        <span className="text-[10px]">↗</span>
                      </a>
                    </li>
                  </ul>
                </div>

                {/* Column 3: Legal & Trust */}
                <div className="md:col-span-2 space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink">Legal</p>
                  <ul className="space-y-2 text-xs text-mute">
                    <li>
                      <Link href="/privacy" className="hover:text-ink transition">
                        Privacy Policy
                      </Link>
                    </li>
                    <li>
                      <Link href="/terms" className="hover:text-ink transition">
                        Terms of Service
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Bottom Copyright Bar */}
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-mute">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1">
                  <p>© {new Date().getFullYear()} SceneCue. All rights reserved.</p>
                  <span className="hidden sm:inline text-line">•</span>
                  <Link href="/privacy" className="hover:text-ink hover:underline transition">
                    Privacy Policy
                  </Link>
                  <span className="text-line">•</span>
                  <Link href="/terms" className="hover:text-ink hover:underline transition">
                    Terms of Service
                  </Link>
                </div>
                <p className="font-medium text-ink/90">
                  A Product of <span className="font-semibold text-accent">DicksonGrafiks Academy</span>
                </p>
              </div>
            </div>
          </footer>

        {/* Global Notifications & Interactive Onboarding */}
        <ToastContainer />
        <OnboardingGuide />
        <WhereToUseIntroPopup />
        </CustomerProvider>
      </body>
    </html>
  );
}
