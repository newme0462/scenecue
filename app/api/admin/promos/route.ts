import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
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
    const { data: promos, error } = await adminClient
      .from("promo_codes")
      .select("id, prompt_id, label, max_uses, uses_count, active, expires_at, created_at, prompts(title, slug)")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const formatted = (promos || []).map((p: any) => {
      const prompt = Array.isArray(p.prompts) ? p.prompts[0] : p.prompts;
      return {
        id: p.id,
        prompt_id: p.prompt_id,
        prompt_title: prompt?.title || "All Prompts",
        prompt_slug: prompt?.slug || "",
        label: p.label || "Promotional Code",
        max_uses: p.max_uses,
        uses_count: p.uses_count,
        active: Boolean(p.active),
        expires_at: p.expires_at,
        created_at: p.created_at,
      };
    });

    return NextResponse.json({ promos: formatted });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to fetch promo codes" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const adminClient = createAdminClient();
  if (!adminClient) {
    return NextResponse.json({ error: "Admin client unavailable" }, { status: 500 });
  }

  try {
    const { label, code, prompt_id, max_uses, expires_at } = await req.json();

    // 1. Generate or format the raw promotional code
    let rawCode = (code || "").trim().toUpperCase();
    if (!rawCode) {
      // Secure random code format: PROMO-XXXX-XXXX
      const randomPart = crypto.randomBytes(4).toString("hex").toUpperCase();
      rawCode = `PROMO-${randomPart.slice(0, 4)}-${randomPart.slice(4)}`;
    }

    // 2. Hash code with SHA-256 (Never store plaintext in database)
    const codeHash = crypto.createHash("sha256").update(rawCode).digest("hex");

    // 3. Ensure a valid prompt_id is present (schema requirement)
    let targetPromptId = prompt_id;
    if (!targetPromptId) {
      const { data: defaultPrompt } = await adminClient
        .from("prompts")
        .select("id")
        .limit(1)
        .single();
      if (!defaultPrompt?.id) {
        return NextResponse.json({ error: "No prompts found in database to associate promo code with." }, { status: 400 });
      }
      targetPromptId = defaultPrompt.id;
    }

    // 4. Default expiration to 30 days if not provided
    const expiryDate = expires_at
      ? new Date(expires_at).toISOString()
      : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const maxUsesCount = max_uses ? Math.max(1, parseInt(max_uses, 10)) : 10;
    const promoLabel = (label || `Promo: ${rawCode}`).trim();

    // 5. Insert using existing database schema
    const { data, error } = await adminClient
      .from("promo_codes")
      .insert({
        prompt_id: targetPromptId,
        label: promoLabel,
        code_hash: codeHash,
        max_uses: maxUsesCount,
        uses_count: 0,
        active: true,
        expires_at: expiryDate,
      })
      .select("id, prompt_id, label, max_uses, uses_count, active, expires_at, created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Return the promo record along with the newly generated raw code for admin to copy
    return NextResponse.json({
      success: true,
      promo: data,
      rawCode,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const adminClient = createAdminClient();
  if (!adminClient) {
    return NextResponse.json({ error: "Admin client unavailable" }, { status: 500 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Promo code ID is required" }, { status: 400 });
    }

    const { error } = await adminClient.from("promo_codes").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Delete failed" }, { status: 500 });
  }
}
