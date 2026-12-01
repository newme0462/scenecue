import type { Metadata } from "next";
import { Suspense } from "react";
import { CreatorDashboard } from "@/components/CreatorDashboard";

export const metadata: Metadata = {
  title: "Your Saved Prompts — SceneCue",
  description: "View and manage your saved AI animation and cinematic prompt collection.",
};

export default function DashboardFavoritesPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-6xl px-5 py-24 text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
          <p className="mt-3 text-sm font-medium text-ink">Loading your saved prompts...</p>
        </main>
      }
    >
      <CreatorDashboard defaultTab="favorites" />
    </Suspense>
  );
}
