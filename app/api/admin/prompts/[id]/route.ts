import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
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

    const isFreePrompt = is_free !== undefined ? Boolean(is_free) : false;
    const cleanSheetUrl =
      !isFreePrompt && character_sheet_url && typeof character_sheet_url === "string"
        ? character_sheet_url.trim()
        : character_sheet_url === "" || isFreePrompt
        ? null
        : undefined;

    if (cleanSheetUrl && !cleanSheetUrl.startsWith("https://")) {
      return NextResponse.json({ error: "Character sheet URL must be a valid HTTPS link." }, { status: 400 });
    }

    // 1. Update prompts metadata
    const updatePayload: any = {};
    if (title !== undefined) updatePayload.title = title.trim();
    if (slug !== undefined) updatePayload.slug = slug.trim();
    if (description !== undefined) updatePayload.description = description.trim();
    if (category !== undefined) updatePayload.category = category.trim();
    if (model_name !== undefined) updatePayload.model_name = model_name.trim();
    if (tags !== undefined) {
      updatePayload.tags = Array.isArray(tags) ? tags : tags.split(",").map((t: string) => t.trim()).filter(Boolean);
    }
    if (preview_video_url !== undefined) updatePayload.preview_video_url = preview_video_url.trim();
    if (thumbnail_url !== undefined) updatePayload.thumbnail_url = thumbnail_url ? thumbnail_url.trim() : null;
    if (is_free !== undefined) {
      updatePayload.is_free = Boolean(is_free);
      if (is_free) {
        updatePayload.price_kobo = 0;
        updatePayload.credit_cost = 0;
        updatePayload.credit_override = false;
        updatePayload.needs_credit_review = false;
      }
    }
    if (price_kobo !== undefined && !updatePayload.is_free) {
      const pKobo = Number(price_kobo);
      updatePayload.price_kobo = pKobo;
      updatePayload.needs_credit_review = pKobo % 10000 !== 0;
      if (!credit_override) {
        updatePayload.credit_cost = Math.ceil(pKobo / 10000);
      }
    }
    if (credit_override !== undefined && !updatePayload.is_free) {
      updatePayload.credit_override = Boolean(credit_override);
      if (credit_override && credit_cost !== undefined) {
        updatePayload.credit_cost = Math.max(0, Number(credit_cost));
      } else if (!credit_override && updatePayload.price_kobo !== undefined) {
        updatePayload.credit_cost = Math.ceil(updatePayload.price_kobo / 10000);
      }
    } else if (credit_cost !== undefined && !updatePayload.is_free) {
      updatePayload.credit_cost = Math.max(0, Number(credit_cost));
    }
    if (early_access_pro !== undefined) {
      updatePayload.early_access_pro = Boolean(early_access_pro);
    }
    if (status !== undefined) updatePayload.status = status;
    if (cleanSheetUrl !== undefined) {
      updatePayload.has_character_sheet = Boolean(cleanSheetUrl);
    }

    let { data: updatedPrompt, error: promptErr } = await adminClient
      .from("prompts")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single();

    // Fallback if has_character_sheet column hasn't been migrated yet
    if (promptErr && promptErr.code === "42703") {
      delete updatePayload.has_character_sheet;
      const retry = await adminClient
        .from("prompts")
        .update(updatePayload)
        .eq("id", id)
        .select()
        .single();
      updatedPrompt = retry.data;
      promptErr = retry.error;
    }

    if (promptErr) {
      return NextResponse.json({ error: promptErr.message }, { status: 400 });
    }

    // 2. Update prompt content and character sheet if provided
    const contentPayload: any = { prompt_id: id };
    if (content !== undefined) contentPayload.full_prompt = content.trim();
    if (cleanSheetUrl !== undefined) contentPayload.character_sheet_url = cleanSheetUrl;

    if (Object.keys(contentPayload).length > 1) {
      let { error: contentErr } = await adminClient
        .from("prompt_contents")
        .upsert(contentPayload, { onConflict: "prompt_id" });

      if (contentErr && contentErr.code === "42703") {
        delete contentPayload.character_sheet_url;
        if (cleanSheetUrl) {
          contentPayload.generation_notes = `CHARACTER_SHEET_URL: ${cleanSheetUrl}`;
        } else if (cleanSheetUrl === null) {
          contentPayload.generation_notes = "";
        }
        await adminClient
          .from("prompt_contents")
          .upsert(contentPayload, { onConflict: "prompt_id" });
      }
    }

    return NextResponse.json({
      success: true,
      prompt: {
        ...updatedPrompt,
        has_character_sheet: Boolean(cleanSheetUrl),
        character_sheet_url: cleanSheetUrl,
        content,
      },
    });
  } catch (err: any) {
    console.error("Update prompt error:", err);
    return NextResponse.json({ error: err?.message || "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const adminClient = createAdminClient();
  if (!adminClient) {
    return NextResponse.json({ error: "Admin client unavailable" }, { status: 500 });
  }

  try {
    const { error } = await adminClient.from("prompts").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Delete failed" }, { status: 500 });
  }
}
