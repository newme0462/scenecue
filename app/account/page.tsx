import { Suspense } from "react";
import { getPrompts } from "@/lib/data";
import { CreatorDashboard } from "@/components/CreatorDashboard";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const prompts = await getPrompts();

  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-6xl px-5 py-24 text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
          <p className="mt-3 text-sm font-medium text-ink">Loading Creator Dashboard...</p>
        </main>
      }
    >
      <CreatorDashboard defaultTab="overview" recommendedPrompts={prompts} />
    </Suspense>
  );
}
