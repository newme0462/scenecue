import { NextRequest, NextResponse } from "next/server";
import { createClient as createServerSupabase } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(req: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({
        authenticated: false,
        favorites: [],
        favoritePromptIds: [],
      });
    }

    const admin = createAdminClient() || supabase;

    // Fetch favorites for the authenticated user, joining public prompt metadata
    const { data, error } = await admin
      .from("prompt_favorites")
      .select(`
        prompt_id,
        created_at,
        prompts (
          id,
          slug,
          title,
          description,
          category,
          tags,
          model_name,
          preview_video_url,
          thumbnail_url,
          is_free,
          price_kobo,
          currency,
          status,
          created_at,
          has_character_sheet
        )
      `)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching favorites:", error);
      return NextResponse.json(
        { error: "Failed to fetch saved prompts" },
        { status: 500 }
      );
    }

    const favoritePromptIds: string[] = [];
    const favorites = (data || [])
      .map((item: any) => {
        if (item.prompt_id) {
          favoritePromptIds.push(item.prompt_id);
        }
        return item.prompts;
      })
      .filter(Boolean);

    return NextResponse.json({
      authenticated: true,
      favorites,
      favoritePromptIds,
    });
  } catch (err: any) {
    console.error("Favorites GET error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required to save prompts", authenticated: false },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { promptId } = body;

    if (!promptId) {
      return NextResponse.json(
        { error: "Prompt ID is required" },
        { status: 400 }
      );
    }

    const admin = createAdminClient() || supabase;

    // Insert into prompt_favorites (ignore if already exists)
    const { error } = await admin
      .from("prompt_favorites")
      .upsert(
        {
          user_id: user.id,
          prompt_id: promptId,
        },
        { onConflict: "user_id,prompt_id", ignoreDuplicates: true }
      );

    if (error) {
      console.error("Error saving favorite:", error);
      return NextResponse.json(
        { error: "Failed to save prompt to collection" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      saved: true,
      promptId,
    });
  } catch (err: any) {
    console.error("Favorites POST error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required", authenticated: false },
        { status: 401 }
      );
    }

    let promptId = req.nextUrl.searchParams.get("promptId");
    if (!promptId) {
      const body = await req.json().catch(() => ({}));
      promptId = body?.promptId;
    }

    if (!promptId) {
      return NextResponse.json(
        { error: "Prompt ID is required" },
        { status: 400 }
      );
    }

    const admin = createAdminClient() || supabase;

    const { error } = await admin
      .from("prompt_favorites")
      .delete()
      .eq("user_id", user.id)
      .eq("prompt_id", promptId);

    if (error) {
      console.error("Error removing favorite:", error);
      return NextResponse.json(
        { error: "Failed to remove prompt from collection" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      saved: false,
      promptId,
    });
  } catch (err: any) {
    console.error("Favorites DELETE error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
