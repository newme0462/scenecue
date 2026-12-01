import { NextResponse } from "next/server";
import { getMembershipPlans, getPricingSettings } from "@/lib/wallet";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [settings, plans] = await Promise.all([
      getPricingSettings(),
      getMembershipPlans(false),
    ]);

    return NextResponse.json({
      success: true,
      pricingSettings: settings,
      membershipPlans: plans,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to load pricing configuration" },
      { status: 500 }
    );
  }
}
