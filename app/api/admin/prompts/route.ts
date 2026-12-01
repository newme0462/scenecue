import { NextRequest, NextResponse } from "next/server";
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
    const { data: prompts, error } = await adminClient
      .from("prompts")
      .select("*, prompt_contents(*)")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const formatted = (prompts || []).map((p: any) => {
      const pc = Array.isArray(p.prompt_contents) ? p.prompt_contents[0] : p.prompt_contents;
      let sheetUrl = pc?.character_sheet_url || null;
      if (!sheetUrl && pc?.generation_notes && typeof pc.generation_notes === "string" && pc.generation_notes.includes("CHARACTER_SHEET_URL:")) {
        const match = pc.generation_notes.match(/CHARACTER_SHEET_URL:\s*(https:\/\/[^\s\n\r]+)/i);
        if (match) sheetUrl = match[1];
      }
      return {
        ...p,
        has_character_sheet: Boolean(p.has_character_sheet || sheetUrl),
        character_sheet_url: sheetUrl,
        content: pc?.full_prompt || pc?.content || "",
      };
    });

    return NextResponse.json({ prompts: formatted });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to fetch prompts" }, { status: 500 });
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
    const body = await req.json();
    const {
      title,
      slug,
      description,
      category,
      model_name,
      tags,
      preview_video_url,
      thumbnail_url,
      is_free,
      price_kobo,
      credit_cost,
      credit_override,
      early_access_pro,
      status,
      content,
      character_sheet_url,
    } = body;

    if (!title || !description || !category || !preview_video_url || !content) {
      return NextResponse.json({ error: "Title, description, category, preview video URL, and prompt text are required." }, { status: 400 });
    }

    const cleanSheetUrl = !is_free && character_sheet_url && typeof character_sheet_url === "string"
      ? character_sheet_url.trim()
      : null;

    if (cleanSheetUrl && !cleanSheetUrl.startsWith("https://")) {
      return NextResponse.json({ error: "Character sheet URL must be a valid HTTPS link." }, { status: 400 });
    }

    // Generate slug from title if not provided
    const cleanSlug = (slug || title)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");

    const resolvedPriceKobo = is_free ? 0 : Number(price_kobo || 0);
    const hasCreditOverride = !is_free && Boolean(credit_override);
    const resolvedCreditCost = is_free
      ? 0
      : hasCreditOverride && credit_cost !== undefined && credit_cost !== null
      ? Math.max(0, Number(credit_cost))
      : Math.ceil(resolvedPriceKobo / 10000);
    const needsCreditReview = !is_free && resolvedPriceKobo % 10000 !== 0;

    // 1. Insert metadata into prompts
    const promptPayload: any = {
      title: title.trim(),
      slug: cleanSlug,
      description: description.trim(),
      category: category.trim(),
      model_name: model_name ? model_name.trim() : "Seedance 2.5",
      tags: Array.isArray(tags) ? tags : (tags || "").split(",").map((t: string) => t.trim()).filter(Boolean),
      preview_video_url: preview_video_url.trim(),
      thumbnail_url: thumbnail_url ? thumbnail_url.trim() : null,
      is_free: Boolean(is_free),
      price_kobo: resolvedPriceKobo,
      credit_cost: resolvedCreditCost,
      credit_override: hasCreditOverride,
      early_access_pro: Boolean(early_access_pro),
      needs_credit_review: needsCreditReview,
      has_character_sheet: Boolean(cleanSheetUrl),
      status: status || "draft",
    };

    let { data: prompt, error: promptErr } = await adminClient
      .from("prompts")
      .insert(promptPayload)
      .select()
      .single();

    // Fallback if has_character_sheet column hasn't been added yet
    if (promptErr && promptErr.code === "42703") {
      delete promptPayload.has_character_sheet;
      const retry = await adminClient
        .from("prompts")
        .insert(promptPayload)
        .select()
        .single();
      prompt = retry.data;
      promptErr = retry.error;
    }

    if (promptErr || !prompt) {
      return NextResponse.json({ error: promptErr?.message || "Failed to create prompt" }, { status: 400 });
    }

    // 2. Insert full prompt content into prompt_contents
    const contentPayload: any = {
      prompt_id: prompt.id,
      full_prompt: content.trim(),
      character_sheet_url: cleanSheetUrl,
    };

    let { error: contentErr } = await adminClient.from("prompt_contents").insert(contentPayload);

    // Fallback if character_sheet_url column hasn't been added yet: save into generation_notes
    if (contentErr && contentErr.code === "42703") {
      delete contentPayload.character_sheet_url;
      if (cleanSheetUrl) {
        contentPayload.generation_notes = `CHARACTER_SHEET_URL: ${cleanSheetUrl}`;
      }
      const retryContent = await adminClient.from("prompt_contents").insert(contentPayload);
      contentErr = retryContent.error;
    }

    if (contentErr) {
      // Rollback prompt
      await adminClient.from("prompts").delete().eq("id", prompt.id);
      return NextResponse.json({ error: contentErr.message }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      prompt: {
        ...prompt,
        has_character_sheet: Boolean(cleanSheetUrl),
        character_sheet_url: cleanSheetUrl,
        content: content.trim(),
      },
    });
  } catch (err: any) {
    console.error("Create prompt error:", err);
    return NextResponse.json({ error: err?.message || "Internal server error" }, { status: 500 });
  }
}
