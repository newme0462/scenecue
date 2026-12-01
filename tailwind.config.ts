import type { Config } from "tailwindcss";

export default {
  darkMode: "selector",
  content: ["./app/**/*.tsx", "./components/**/*.tsx"],
  theme: {
    extend: {
      colors: {
        canvas: "var(--bg-canvas)",
        card: "var(--bg-card)",
        subtle: "var(--bg-subtle)",
        line: "var(--border-line)",
        ink: "var(--text-ink)",
        mute: "var(--text-mute)",
        accent: "var(--color-accent)",
        "accent-hover": "var(--color-accent-hover)",
        paper: "var(--bg-canvas)",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Newsreader", "Georgia", "serif"],
        sans: ["var(--font-sans)", "DM Sans", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
