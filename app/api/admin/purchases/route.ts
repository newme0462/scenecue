import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const adminClient = createAdminClient();
  if (!adminClient) {
    return NextResponse.json({ error: "Admin client unavailable" }, { status: 500 });
  }

  try {
    const { data: purchases, error } = await adminClient
      .from("purchases")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const formatted = (purchases || []).map((p: any) => ({
      ...p,
      reference: p.paystack_reference || p.reference || p.id,
      customer_email: p.buyer_email || p.customer_email || "Guest",
      status: p.payment_status || p.status || "pending",
      payment_method: p.payment_method || "paystack",
    }));

    const paidPurchases = formatted.filter((p: any) => p.status === "paid" || p.status === "success");
    const totalRevenueKobo = paidPurchases.reduce((acc: number, p: any) => acc + (Number(p.amount_kobo) || 0), 0);
    const totalSalesCount = paidPurchases.length;

    // Identify duplicate charges for admin review
    const customerPromptMap = new Map<string, any[]>();
    for (const p of paidPurchases) {
      const key = `${p.customer_email}::${p.prompt_id || p.prompt_slug}`;
      if (!customerPromptMap.has(key)) {
        customerPromptMap.set(key, []);
      }
      customerPromptMap.get(key)!.push(p);
    }

    const duplicateChargesForReview: any[] = [];
    for (const [, group] of customerPromptMap.entries()) {
      if (group.length > 1) {
        duplicateChargesForReview.push({
          customerEmail: group[0].customer_email,
          promptId: group[0].prompt_id,
          promptSlug: group[0].prompt_slug,
          occurrences: group.length,
          transactions: group.map((t) => ({
            id: t.id,
            reference: t.reference,
            amount_kobo: t.amount_kobo,
            paid_at: t.paid_at || t.created_at,
          })),
        });
      }
    }

    return NextResponse.json({
      purchases: formatted,
      duplicateChargesForReview,
      stats: {
        totalRevenueKobo,
        totalSalesCount,
        duplicateIncidentsCount: duplicateChargesForReview.length,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to fetch purchases" }, { status: 500 });
  }
}
