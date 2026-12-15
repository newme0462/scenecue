import { createClient } from "@supabase/supabase-js";
import { createAdminClient } from "./supabase/admin";

export type Prompt = {
  id?: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  model_name?: string;
  preview_video_url: string;
  thumbnail_url: string | null;
  is_free: boolean;
  price_kobo: number;
  credit_cost?: number | null;
  credit_override?: boolean;
  early_access_pro?: boolean;
  needs_credit_review?: boolean;
  currency?: string;
  status: "published" | "draft" | "archived" | string;
  has_character_sheet?: boolean;
  character_sheet_url?: string | null;
  downloads_count?: number;
  engagement_count?: number;
  genre?: string | null;
  duration_seconds?: number | null;
  aspect_ratio?: string | null;
  is_seasonal_featured?: boolean;
  created_at?: string;
  content?: string;
};

const V = "https://res.cloudinary.com/demo/video/upload/dog.mp4";

// Demo catalogue representing launch models: Seedance 2.0 and Seedance 2.5
export const demoPrompts: Prompt[] = [
  {
    slug: "golf-pov",
    title: "Cinematic POV Golfer Animation",
    description: "Cinematic animated POV from the tee to the fairway with dynamic motion blur and hyper-realistic turf physics.",
    category: "Cinematic Animation",
    tags: ["cinematic", "pov", "3d", "sports", "4k"],
    model_name: "Seedance 2.5",
    preview_video_url: V,
    thumbnail_url: null,
    is_free: true,
    price_kobo: 0,
    status: "published",
    content: "Seedance 2.5 Prompt:\n\n[Scene: First-person POV of a professional golfer standing on the 18th tee box at dusk]\n[Camera: Ultra-wide 16mm lens, GoPro Hero 12 perspective, chest-mounted gimbal stabilization]\n[Motion: Hands grip a titanium driver with slight glove adjustment. The club draws back in a smooth, fluid backswing following a steep arc, then unleashes a powerful downward swing. The clubhead impacts the white golf ball with a sharp audible snap and hyper-detailed grass divot flying forward. The camera tilts slightly upward following the ball arcing into the golden sunset sky across a pristine fairway bordered by towering pine trees.]\n[Lighting: Warm golden hour rim lighting, soft lens flare, realistic volumetric shadows]\n[Parameters: --motion 7 --fps 60 --seedance-model v2.5 --camera fpv_steady]",
  },
  {
    slug: "bedroom-comedy",
    title: "Slapstick Morning Comedy",
    description: "A short animated comedy beat with expressive comedic timing, facial expression tracking, and seamless camera pan.",
    category: "Cartoon Animation",
    tags: ["cartoon", "comedy", "character", "acting"],
    model_name: "Seedance 2.0",
    preview_video_url: V,
    thumbnail_url: null,
    is_free: false,
    price_kobo: 150000,
    has_character_sheet: true,
    character_sheet_url: "https://res.cloudinary.com/demo/image/upload/sample.png",
    status: "published",
    content: "Seedance 2.0 Prompt:\n\n[Scene: Cozy young adult bedroom in morning light, posters on walls, bedside alarm]\n[Characters: Man in pajamas sits up abruptly with comedic panic looking at his ringing phone.]\n[Camera & Motion: Medium shot, starts on alarm clock, snappy whip-pan to character waking up. Slapstick movement tripping out of bed, catching balance with direct deadpan camera look.]\n[Lighting: Natural morning sunlight through blinds, high key comedic warmth]\n[Parameters: --motion 5 --seedance-model v2.0 --camera pan_right]",
  },
  {
    slug: "anime-fight",
    title: "Stylized Rooftop Anime Duel",
    description: "Stylized anime duel with readable high-speed choreography, kinetic smears, and electric impact frames.",
    category: "Anime",
    tags: ["anime", "action", "vfx", "combat", "sakuga"],
    model_name: "Seedance 2.5",
    preview_video_url: V,
    thumbnail_url: null,
    is_free: false,
    price_kobo: 250000,
    status: "published",
    content: "Seedance 2.5 Prompt:\n\n[Scene: Rooftop in neo-Tokyo during torrential rain with neon reflections]\n[Characters: Two martial artists, one wielding twin daggers charged with cyan electricity, the other parrying with an obsidian katana emitting magenta sparks]\n[Camera & Motion: Dynamic 3D anime camera tracking around the clash in a continuous rotating 360-degree orbit. Sudden slow-motion impact freeze frame on blade contact, followed by explosive kinetic rebound. Rain droplets freeze mid-air then shatter outwards.]\n[Style: Studio aesthetic, sakuga animation, chromatic aberration on shockwaves, 4K render]\n[Parameters: --motion 8 --fps 60 --seedance-model v2.5 --camera orbit_360]",
  },
  {
    slug: "courier-chase",
    title: "Stylized 3D Market Pursuit",
    description: "Handheld animated tracking shot following a motorcycle courier navigating a bustling West African market in 3D.",
    category: "3D Animation",
    tags: ["3d", "action", "handheld", "chase", "stylized"],
    model_name: "Seedance 2.0",
    preview_video_url: V,
    thumbnail_url: null,
    is_free: false,
    price_kobo: 200000,
    status: "published",
    content: "Seedance 2.0 Prompt:\n\n[Scene: Bustling outdoor market street in Lagos at mid-afternoon, colorful stalls, yellow danfo buses]\n[Action: Delivery rider on a red motorcycle maneuvering swiftly through tight alleyways, weaving with expert precision]\n[Camera: Low-angle tracking camera following closely behind the rear wheel, dynamic grit, dust kicks up from the tarmac, realistic camera shake simulating authentic handheld pursuit]\n[Lighting: Harsh tropical sunlight with sharp contrast, authentic film grain]\n[Parameters: --motion 7 --seedance-model v2.0 --camera chase_low]",
  },
  {
    slug: "product-orbit",
    title: "3D Luxury Perfume Reveal",
    description: "Slow, elegant 360 animated orbit around a luxury perfume bottle on a reflective pedestal with macro water droplets.",
    category: "Product Animation",
    tags: ["product", "commercial", "luxury", "3d", "animation"],
    model_name: "Seedance 2.5",
    preview_video_url: V,
    thumbnail_url: null,
    is_free: true,
    price_kobo: 0,
    status: "published",
    content: "Seedance 2.5 Prompt:\n\n[Subject: Minimalist emerald glass perfume bottle with gold metallic cap and embossed typography]\n[Setting: Studio stage with seamless matte slate grey background and dark water pool with gentle circular ripples]\n[Camera: Macro 100mm probe lens, silky smooth 360-degree turntable rotation at 1/4 speed. Micro focus shift from water condensation on the glass to the gold atomizer nozzle.]\n[Lighting: Three-point softbox studio lighting, crisp practical lighting, refractive glass caustics shimmering across the floor]\n[Parameters: --motion 3 --fps 60 --render photoreal_studio --seedance-model v2.5]",
  },
  {
    slug: "transformation",
    title: "Ethereal Character Metamorphosis",
    description: "A seamless animated metamorphosis maintaining anatomical consistency while transitioning from human to ethereal spirit.",
    category: "Fantasy Animation",
    tags: ["fantasy", "vfx", "morph", "character", "transformation"],
    model_name: "Seedance 2.0",
    preview_video_url: V,
    thumbnail_url: null,
    is_free: false,
    price_kobo: 300000,
    status: "published",
    content: "Seedance 2.0 Prompt:\n\n[Subject: Young woman standing in an ancient moonlit stone cathedral]\n[Transformation VFX: Character closes eyes, and crystalline bioluminescent gold cracks slowly spread across skin. Her dark hair dissolves into shimmering stardust tendrils. Glowing wings composed of aurora borealis light materialize from her back without jitter.]\n[Camera: Slow push-in tracking shot starting at medium shot and ending in extreme close-up on eyes as they open, revealing glowing iridescent irises.]\n[Quality: Hyper-detailed, seamless optical flow, consistent facial geometry]\n[Parameters: --motion 4 --seedance-model v2.0 --camera push_in]",
  },
];

export const naira = (kobo: number) => "₦" + (kobo / 100).toLocaleString("en-NG");

/**
 * Check whether a prompt was published within the previous seven (7) days.
 * Automatically reflects the actual publication date and expires without manual changes.
 */
export function isPromptNew(createdAt?: string): boolean {
  if (!createdAt) return false;
  const createdDate = new Date(createdAt);
  const now = new Date();
  const diffTime = now.getTime() - createdDate.getTime();
  const diffDays = diffTime / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= 7;
}

/**
 * Public catalog query: returns published prompts enriched with dynamic genuine engagement metrics.
 */
export async function getPrompts(): Promise<Prompt[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return demoPrompts.map((p, idx) => ({
      ...p,
      created_at: p.created_at || (idx < 2 ? new Date(Date.now() - 2 * 86400000).toISOString() : new Date(Date.now() - 14 * 86400000).toISOString()),
      engagement_count: idx === 1 ? 5 : idx === 2 ? 3 : idx === 0 ? 2 : 0,
    }));
  }

  try {
    const supabase = createClient(url, key);
    
    // First attempt query including downloads_count, has_character_sheet, and 2.0 credit fields
    let { data, error } = await supabase
      .from("prompts")
      .select("id, slug, title, description, category, tags, model_name, preview_video_url, thumbnail_url, is_free, price_kobo, credit_cost, credit_override, early_access_pro, needs_credit_review, currency, status, created_at, has_character_sheet, downloads_count")
      .eq("status", "published")
      .order("created_at", { ascending: false });

    // Fallback if downloads_count column is not yet present
    if (error && error.code === "42703") {
      const fallback = await supabase
        .from("prompts")
        .select("id, slug, title, description, category, tags, model_name, preview_video_url, thumbnail_url, is_free, price_kobo, currency, status, created_at, has_character_sheet")
        .eq("status", "published")
        .order("created_at", { ascending: false });

      // Secondary fallback if has_character_sheet is also not yet present
      if (fallback.error && fallback.error.code === "42703") {
        const rawFallback = await supabase
          .from("prompts")
          .select("id, slug, title, description, category, tags, model_name, preview_video_url, thumbnail_url, is_free, price_kobo, currency, status, created_at")
          .eq("status", "published")
          .order("created_at", { ascending: false });
        data = (rawFallback.data || []).map((p) => ({
          ...p,
          has_character_sheet: false,
          downloads_count: 0,
          credit_cost: null,
          credit_override: false,
          early_access_pro: false,
          needs_credit_review: false,
        }));
        error = rawFallback.error;
      } else {
        data = (fallback.data || []).map((p) => ({
          ...p,
          downloads_count: 0,
          credit_cost: null,
          credit_override: false,
          early_access_pro: false,
          needs_credit_review: false,
        }));
        error = fallback.error;
      }
    }

    if (error) {
      console.error("Supabase prompt loading error:", error.message);
      return demoPrompts;
    }

    if (!data || data.length === 0) {
      return demoPrompts;
    }

    // Query genuine verified purchases from purchases table
    let purchaseCounts: Record<string, number> = {};
    const adminClient = createAdminClient();
    if (adminClient) {
      try {
        const { data: purchases } = await adminClient
          .from("purchases")
          .select("prompt_id")
          .eq("payment_status", "paid");

        if (purchases) {
          for (const pu of purchases) {
            if (pu.prompt_id) {
              purchaseCounts[pu.prompt_id] = (purchaseCounts[pu.prompt_id] || 0) + 1;
            }
          }
        }
      } catch (purErr) {
        console.error("Purchases metrics error:", purErr);
      }
    }

    // Attach verified engagement count (purchases + downloads)
    const formatted: Prompt[] = data.map((p: any) => {
      const pPurchases = p.id ? purchaseCounts[p.id] || 0 : 0;
      const pDownloads = Number(p.downloads_count) || 0;
      const engagement = pPurchases + pDownloads;
      return {
        ...p,
        downloads_count: pDownloads,
        engagement_count: engagement,
      };
    });

    return formatted;
  } catch (error) {
    console.error("SceneCue: Unable to retrieve published prompts", error);
    return demoPrompts;
  }
}

/**
 * Fetch a single prompt by its unique slug.
 */
export async function getPromptBySlug(slug: string): Promise<Prompt | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return demoPrompts.find((p) => p.slug === slug) || null;
  }

  try {
    const supabase = createClient(url, key);
    
    let { data, error } = await supabase
      .from("prompts")
      .select("id, slug, title, description, category, tags, model_name, preview_video_url, thumbnail_url, is_free, price_kobo, credit_cost, credit_override, early_access_pro, needs_credit_review, currency, status, created_at, has_character_sheet")
      .eq("slug", slug)
      .maybeSingle();

    if (error && error.code === "42703") {
      const fallback = await supabase
        .from("prompts")
        .select("id, slug, title, description, category, tags, model_name, preview_video_url, thumbnail_url, is_free, price_kobo, currency, status, created_at")
        .eq("slug", slug)
        .maybeSingle();
      data = fallback.data
        ? {
            ...fallback.data,
            has_character_sheet: false,
            credit_cost: null,
            credit_override: false,
            early_access_pro: false,
            needs_credit_review: false,
          }
        : null;
      error = fallback.error;
    }

    if (error || !data) {
      return demoPrompts.find((p) => p.slug === slug) || null;
    }

    return data as Prompt;
  } catch {
    return demoPrompts.find((p) => p.slug === slug) || null;
  }
}

/**
 * Fetch prompt content for free prompts (or via admin client for paid).
 */
export async function getPromptContent(promptIdOrSlug: string, isFree: boolean = false): Promise<string | null> {
  const demoMatch = demoPrompts.find((p) => p.slug === promptIdOrSlug || p.id === promptIdOrSlug);

  const adminClient = createAdminClient();
  if (adminClient) {
    try {
      let pId = promptIdOrSlug;
      if (!pId.includes("-") || pId.length < 30) {
        const { data: p } = await adminClient.from("prompts").select("id").eq("slug", promptIdOrSlug).maybeSingle();
        if (p?.id) pId = p.id;
      }

      const { data, error } = await adminClient
        .from("prompt_contents")
        .select("*")
        .eq("prompt_id", pId)
        .maybeSingle();

      if (!error && data) {
        return data.full_prompt || data.content || null;
      }
    } catch (err) {
      console.error("Error querying prompt content:", err);
    }
  }

  return demoMatch?.content || null;
}

/**
 * Securely fetch character sheet PNG URL for a paid prompt via service-role admin client.
 * Returns null if free prompt or if no character sheet is attached.
 */
export async function getPromptCharacterSheet(promptIdOrSlug: string): Promise<string | null> {
  const demoMatch = demoPrompts.find((p) => p.slug === promptIdOrSlug || p.id === promptIdOrSlug);
  if (demoMatch?.is_free) return null;

  const adminClient = createAdminClient();
  if (adminClient) {
    try {
      let pId = promptIdOrSlug;
      if (!pId.includes("-") || pId.length < 30) {
        const { data: p } = await adminClient.from("prompts").select("id, is_free").eq("slug", promptIdOrSlug).maybeSingle();
        if (p?.is_free) return null;
        if (p?.id) pId = p.id;
      }

      const { data, error } = await adminClient
        .from("prompt_contents")
        .select("*")
        .eq("prompt_id", pId)
        .maybeSingle();

      if (!error && data) {
        if (data.character_sheet_url && typeof data.character_sheet_url === "string") {
          return data.character_sheet_url.trim();
        }
        // Fallback check in generation_notes if column hasn't been added yet
        if (data.generation_notes && typeof data.generation_notes === "string" && data.generation_notes.includes("CHARACTER_SHEET_URL:")) {
          const match = data.generation_notes.match(/CHARACTER_SHEET_URL:\s*(https:\/\/[^\s\n\r]+)/i);
          if (match && match[1]) {
            return match[1].trim();
          }
        }
      }
    } catch (err) {
      console.error("Error querying character sheet URL:", err);
    }
  }

  return demoMatch?.character_sheet_url || null;
}


export type PromptCollection = {
  id: string;
  slug: string;
  name: string;
  description: string;
  cover_image_url: string | null;
  cash_price_kobo: number;
  credit_price: number;
  pro_included: boolean;
  pro_exclusive: boolean;
  status: "draft" | "published" | "archived" | string;
  sort_order: number;
  created_at?: string;
  prompts: Prompt[];
  combinedValueKobo: number;
  combinedCreditValue: number;
};

export async function getPublishedCollections(): Promise<PromptCollection[]> {
  const admin = createAdminClient();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!admin && (!url || !key)) return [];

  const client = admin || createClient(url!, key!);

  try {
    const { data, error } = await client
      .from("prompt_collections")
      .select(`
        *,
        collection_items (
          sort_order,
          prompts (
            id, slug, title, description, category, tags, model_name,
            preview_video_url, thumbnail_url, is_free, price_kobo,
            credit_cost, credit_override, early_access_pro, status, created_at, has_character_sheet
          )
        )
      `)
      .eq("status", "published")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error || !data) return [];

    return data.map((col: any) => {
      const items = (col.collection_items || [])
        .sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0))
        .map((ci: any) => ci.prompts)
        .filter((p: any) => p && p.status === "published");

      const combinedValueKobo = items.reduce((sum: number, p: any) => sum + (p.is_free ? 0 : Number(p.price_kobo) || 0), 0);
      const combinedCreditValue = items.reduce((sum: number, p: any) => {
        if (p.is_free) return sum;
        if (p.credit_override && typeof p.credit_cost === "number") return sum + p.credit_cost;
        return sum + Math.ceil((Number(p.price_kobo) || 0) / 10000);
      }, 0);

      return {
        id: col.id,
        slug: col.slug,
        name: col.name,
        description: col.description || "",
        cover_image_url: col.cover_image_url || null,
        cash_price_kobo: Number(col.cash_price_kobo) || 0,
        credit_price: Number(col.credit_price) || 0,
        pro_included: Boolean(col.pro_included),
        pro_exclusive: Boolean(col.pro_exclusive),
        status: col.status,
        sort_order: Number(col.sort_order) || 0,
        created_at: col.created_at,
        prompts: items,
        combinedValueKobo,
        combinedCreditValue,
      };
    });
  } catch {
    return [];
  }
}

export async function getCollectionBySlug(slug: string): Promise<PromptCollection | null> {
  const all = await getPublishedCollections();
  return all.find((c) => c.slug === slug) || null;
}
