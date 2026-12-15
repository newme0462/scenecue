import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentCustomer } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const toolId = typeof body?.toolId === "string" ? body.toolId.trim() : "";
    if (!toolId || !/^[0-9a-f-]{36}$/i.test(toolId)) {
      return NextResponse.json({ ok: false }, { status: 200 });
    }

    const admin = createAdminClient();
    if (!admin) return NextResponse.json({ ok: false }, { status: 200 });

    const customer = await getCurrentCustomer().catch(() => null);
    const { data: tool } = await admin
      .from("ai_tools")
      .select("id, click_count")
      .eq("id", toolId)
      .maybeSingle();

    if (tool) {
      await Promise.all([
        admin
          .from("ai_tools")
          .update({ click_count: (tool.click_count || 0) + 1 })
          .eq("id", tool.id),
        admin.from("product_downloads").insert({
          user_id: customer?.id || null,
          product_type: "tool_click",
          product_id: tool.id,
        }),
      ]);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
