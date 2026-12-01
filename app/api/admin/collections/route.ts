import { NextRequest, NextResponse } from "next/server";
import { getAdminUser, isAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Admin client unavailable" }, { status: 500 });
  }

  try {
    const { data, error } = await admin
      .from("prompt_collections")
      .select("*, collection_items(prompt_id, sort_order)")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const formatted = (data || []).map((c: any) => ({
      ...c,
      promptIds: (c.collection_items || [])
        .sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0))
        .map((i: any) => i.prompt_id),
    }));

    return NextResponse.json({ collections: formatted });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to fetch collections" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const adminUser = await getAdminUser();
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Admin client unavailable" }, { status: 500 });
  }

  try {
    const body = await req.json();
    const name = String(body?.name || "").trim();
    const slug = String(body?.slug || name)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");

    if (!name || !slug) {
      return NextResponse.json({ error: "Collection name and valid slug are required." }, { status: 400 });
    }

    const promptIds: string[] = Array.isArray(body?.promptIds) ? body.promptIds : [];

    const { data: col, error } = await admin
      .from("prompt_collections")
      .insert({
        name,
        slug,
        description: String(body?.description || "").trim(),
        cover_image_url: body?.cover_image_url ? String(body.cover_image_url).trim() : null,
        cash_price_kobo: Math.max(0, Number(body?.cash_price_kobo) || 0),
        credit_price: Math.max(0, Number(body?.credit_price) || 0),
        pro_included: Boolean(body?.pro_included),
        pro_exclusive: Boolean(body?.pro_exclusive),
        status: body?.status || "draft",
      })
      .select()
      .single();

    if (error || !col) {
      return NextResponse.json({ error: error?.message || "Failed to create collection" }, { status: 400 });
    }

    if (promptIds.length > 0) {
      await admin.from("collection_items").insert(
        promptIds.map((pid, idx) => ({
          collection_id: col.id,
          prompt_id: pid,
          sort_order: idx,
        }))
      );
    }

    await admin.from("admin_audit_logs").insert({
      admin_user_id: adminUser.id,
      admin_email: adminUser.email,
      action: "create_collection",
      target_type: "prompt_collection",
      target_id: col.id,
      details: { name, slug, promptCount: promptIds.length },
    });

    return NextResponse.json({ success: true, collection: { ...col, promptIds } });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to create collection" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const adminUser = await getAdminUser();
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Admin client unavailable" }, { status: 500 });
  }

  try {
    const body = await req.json();
    const id = body?.id;
    if (!id) {
      return NextResponse.json({ error: "Collection ID is required." }, { status: 400 });
    }

    const updatePayload: any = {
      updated_at: new Date().toISOString(),
    };
    if (body.name !== undefined) updatePayload.name = String(body.name).trim();
    if (body.slug !== undefined) updatePayload.slug = String(body.slug).trim().toLowerCase();
    if (body.description !== undefined) updatePayload.description = String(body.description).trim();
    if (body.cover_image_url !== undefined) updatePayload.cover_image_url = body.cover_image_url ? String(body.cover_image_url).trim() : null;
    if (body.cash_price_kobo !== undefined) updatePayload.cash_price_kobo = Math.max(0, Number(body.cash_price_kobo));
    if (body.credit_price !== undefined) updatePayload.credit_price = Math.max(0, Number(body.credit_price));
    if (body.pro_included !== undefined) updatePayload.pro_included = Boolean(body.pro_included);
    if (body.pro_exclusive !== undefined) updatePayload.pro_exclusive = Boolean(body.pro_exclusive);
    if (body.status !== undefined) updatePayload.status = body.status;

    const { data: col, error } = await admin
      .from("prompt_collections")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (Array.isArray(body.promptIds)) {
      await admin.from("collection_items").delete().eq("collection_id", id);
      if (body.promptIds.length > 0) {
        await admin.from("collection_items").insert(
          body.promptIds.map((pid: string, idx: number) => ({
            collection_id: id,
            prompt_id: pid,
            sort_order: idx,
          }))
        );
      }
    }

    return NextResponse.json({ success: true, collection: col });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to update collection" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Admin client unavailable" }, { status: 500 });
  }

  const id = new URL(req.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Collection ID is required." }, { status: 400 });
  }

  const { error } = await admin.from("prompt_collections").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}
