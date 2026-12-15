/**
 * SceneCue — Researched AI Video Platform & Model Directory Data
 * Verified dataset as of November 1, 2026.
 *
 * Maintenance guidelines:
 * 1. Do not invent model names, pricing tiers, or free entitlements.
 * 2. Distinguish general platform access from model-specific entitlements.
 * 3. Update the `verificationDate` when records are reviewed.
 */

export type ModelStatus =
  | "Confirmed on platform"
  | "Advertised by platform"
  | "Available only in comparisons"
  | "Requires paid plan"
  | "Unverified";

export type AccessTier = "free" | "trial" | "paid";

export type GenerationType =
  | "Text-to-Video"
  | "Image-to-Video"
  | "Reference-to-Video"
  | "Unverified";

export interface PlatformModel {
  name: string;
  status: ModelStatus;
  notes?: string;
  aliases?: string[];
}

export interface AIPlatform {
  id: string;
  name: string;
  url: string;
  category: "Native Platform" | "Multi-Model Aggregator" | "Model Arena" | "Studio & Editor" | "AI Tool Discovery";
  shortDescription: string;
  whatYouCanDo?: string;
  customCtaLabel?: string;
  isDiscoveryDirectory?: boolean;
  logoSrc: string;
  logoAlt: string;
  fallbackInitials: string;
  accessTiers: AccessTier[];
  freeTierDetails: string;
  paidTierDetails?: string;
  generationTypes: GenerationType[];
  models: PlatformModel[];
  modelAvailabilityNotes: string;
  verificationDate: string; // e.g. "November 1, 2026"
  isThirdPartyService?: boolean;
  unverifiedModelNotice?: boolean;
  officialDocumentationUrl?: string;
}

export const AI_PLATFORMS: AIPlatform[] = [
  {
    id: "migoo-ai",
    name: "Migoo AI",
    url: "https://migoo.ai/",
    category: "Multi-Model Aggregator",
    shortDescription:
      "AI video generation and storytelling platform integrating Alibaba's HappyWan long-form video model and Seedance workflows.",
    whatYouCanDo:
      "Generate continuous multi-shot animated scenes up to 45 seconds using HappyWan, with multimodal character/environment referencing and prompt-based video editing.",
    logoSrc: "",
    logoAlt: "Migoo AI logo",
    fallbackInitials: "MG",
    accessTiers: ["free", "paid"],
    freeTierDetails:
      "Offers introductory free generation access / welcome credits upon account sign-in; ongoing usage may require platform credits.",
    paidTierDetails:
      "Paid credit packs and subscription tiers unlock higher generation volume and priority processing.",
    generationTypes: ["Text-to-Video", "Image-to-Video", "Reference-to-Video"],
    models: [
      {
        name: "HappyWan",
        status: "Confirmed on platform",
        notes: "Supports up to 45 seconds of continuous multi-shot video generation with dialogue",
        aliases: ["HappyWan", "Wan"],
      },
      {
        name: "Seedance",
        status: "Confirmed on platform",
        notes: "Available for stylized and cinematic AI animation workflows",
        aliases: ["Seedance"],
      },
    ],
    modelAvailabilityNotes:
      "Account sign-in required. Free generation access is subject to platform welcome credit limits and queue availability.",
    verificationDate: "December 14, 2026",
    officialDocumentationUrl: "https://migoo.ai/",
  },
  {
    id: "google-flow",
    name: "Google Flow",
    url: "https://labs.google/fx/tools/flow",
    category: "Native Platform",
    shortDescription:
      "Google's experimental generative video studio powered by Veo and Gemini models with daily free credits.",
    whatYouCanDo:
      "Generate cinematic scenes and rapid visual drafts using Google's native Veo 3.1 and Gemini multimodal tools with 50 daily free credits.",
    logoSrc: "/platform-logos/google-flow.png",
    logoAlt: "Google Flow official logo",
    fallbackInitials: "GF",
    accessTiers: ["free", "paid"],
    freeTierDetails: "Free plan advertises 50 daily Flow credits. Model availability varies by plan and region.",
    paidTierDetails: "Higher credit limits and priority queueing available for Google workspace and AI subscribers.",
    generationTypes: ["Text-to-Video", "Image-to-Video"],
    models: [
      {
        name: "Veo 3.1",
        status: "Confirmed on platform",
        notes: "Model availability varies by user plan and geographical region",
        aliases: ["Veo", "Veo 3", "v3.1"],
      },
      {
        name: "Gemini Omni / Omni Flash",
        status: "Confirmed on platform",
        notes: "Multimodal generative assistant and rapid draft generation",
        aliases: ["Gemini", "Omni", "Omni Flash"],
      },
    ],
    modelAvailabilityNotes:
      "Veo 3.1 access depends on regional Google Labs availability and account standing. Daily credit allotment resets every 24 hours.",
    verificationDate: "November 1, 2026",
    officialDocumentationUrl: "https://labs.google/fx/tools/flow",
  },
  {
    id: "pixverse",
    name: "PixVerse",
    url: "https://app.pixverse.ai/",
    category: "Multi-Model Aggregator",
    shortDescription:
      "Popular video platform hosting both its native V6/C1 engine and external partner models on premium tiers.",
    whatYouCanDo:
      "Create high-energy stylized animations with native V6 Max and C1 engines, or generate with Seedance 2.5 on paid subscription tiers.",
    logoSrc: "/platform-logos/pixverse.svg",
    logoAlt: "PixVerse official brand logo",
    fallbackInitials: "PV",
    accessTiers: ["free", "paid"],
    freeTierDetails: "Free tier offers limited daily credits valid only for native PixVerse models.",
    paidTierDetails:
      "Subscription plans unlock third-party models including Seedance 2.5, MiniMax H3, and Wan 3.0.",
    generationTypes: ["Text-to-Video", "Image-to-Video"],
    models: [
      {
        name: "PixVerse V6 Max",
        status: "Confirmed on platform",
        notes: "Native flagship model accessible on free and paid tiers",
        aliases: ["V6", "V6 Max"],
      },
      {
        name: "PixVerse C1",
        status: "Confirmed on platform",
        notes: "Cinematic native styling engine",
        aliases: ["C1"],
      },
      {
        name: "PixVerse V5.6 & V5",
        status: "Confirmed on platform",
        notes: "Legacy and rapid generation variants",
        aliases: ["V5", "V5.6"],
      },
      {
        name: "Seedance 2.5",
        status: "Requires paid plan",
        notes: "Advertised on paid tiers; not available on free daily credits",
        aliases: ["Seedance", "v2.5"],
      },
      {
        name: "Seedance 2.0",
        status: "Requires paid plan",
        notes: "Advertised on paid tiers",
        aliases: ["Seedance", "v2.0"],
      },
      {
        name: "MiniMax H3",
        status: "Requires paid plan",
        notes: "Advertised on paid plans",
        aliases: ["MiniMax", "H3"],
      },
      {
        name: "Wan 3.0",
        status: "Requires paid plan",
        notes: "Advertised on paid plans",
        aliases: ["Wan", "v3.0"],
      },
      {
        name: "Gemini Omni Flash",
        status: "Requires paid plan",
        notes: "Advertised on paid plans",
        aliases: ["Gemini", "Flash"],
      },
      {
        name: "Kling O3",
        status: "Requires paid plan",
        notes: "Advertised on paid plans",
        aliases: ["Kling", "O3"],
      },
    ],
    modelAvailabilityNotes:
      "Important: Free daily credits apply strictly to native PixVerse models. Third-party partner models (Seedance, Wan, MiniMax, Kling) require an active paid subscription tier.",
    verificationDate: "November 1, 2026",
    officialDocumentationUrl: "https://app.pixverse.ai/",
  },
  {
    id: "runway",
    name: "Runway",
    url: "https://runwayml.com/",
    category: "Studio & Editor",
    shortDescription:
      "Industry-standard creative studio featuring Gen-4.5 native video models alongside select partner integrations.",
    whatYouCanDo:
      "Produce cinematic film shots with native Gen-4.5, apply nuanced actor performance with Act-Two, and direct precise camera motion.",
    logoSrc: "/platform-logos/runway.png",
    logoAlt: "Runway official brand logo",
    fallbackInitials: "RW",
    accessTiers: ["free", "paid"],
    freeTierDetails: "Free plan includes 125 one-time credits with model selection restrictions.",
    paidTierDetails:
      "Standard and Pro tiers provide monthly recurring credits, custom training, and expanded model surfaces.",
    generationTypes: ["Text-to-Video", "Image-to-Video", "Reference-to-Video"],
    models: [
      {
        name: "Gen-4.5",
        status: "Confirmed on platform",
        notes: "Flagship native photoreal video engine",
        aliases: ["Gen", "Gen-4", "Gen-4.5"],
      },
      {
        name: "Gen-4 Video & Turbo",
        status: "Confirmed on platform",
        notes: "Rapid native generation with high motion fidelity",
        aliases: ["Gen-4 Video", "Gen-4 Turbo"],
      },
      {
        name: "Aleph 2.0 & Act-Two",
        status: "Confirmed on platform",
        notes: "Character acting, expressive performance, and reference-guided animation",
        aliases: ["Aleph", "Act-Two"],
      },
      {
        name: "Seedance models",
        status: "Requires paid plan",
        notes: "Offered on select product surfaces and enterprise/paid subscriptions",
        aliases: ["Seedance", "Seedance 2.5", "Seedance 2.0"],
      },
      {
        name: "Veo, Kling, MiniMax & Wan",
        status: "Requires paid plan",
        notes: "Availability varies by subscription tier and product surface",
        aliases: ["Veo", "Kling", "MiniMax", "Wan"],
      },
    ],
    modelAvailabilityNotes:
      "Runway's free plan provides 125 one-time initial credits. Access to specific advanced third-party models depends on active tier, enterprise agreements, and workspace configuration.",
    verificationDate: "November 1, 2026",
    officialDocumentationUrl: "https://runwayml.com/pricing",
  },
  {
    id: "arena-ai",
    name: "Arena AI",
    url: "https://arena.ai/",
    category: "Model Arena",
    shortDescription:
      "Public LLM and video evaluation arena featuring blind side-by-side prompt comparisons across major foundation models.",
    whatYouCanDo:
      "Compare video generation quality across leading models (Seedance 2.5, Wan 3.0, Veo 3.1, MiniMax) in free blind head-to-head battles.",
    logoSrc: "/platform-logos/arena-ai.png",
    logoAlt: "Arena AI official brand logo",
    fallbackInitials: "AA",
    accessTiers: ["free"],
    freeTierDetails: "Free access with limited generations per session, subject to community account rules.",
    generationTypes: ["Text-to-Video"],
    models: [
      {
        name: "Seedance 2.5",
        status: "Available only in comparisons",
        notes: "Evaluated in randomized side-by-side battle pairs",
        aliases: ["Seedance", "v2.5"],
      },
      {
        name: "Seedance 2.0",
        status: "Available only in comparisons",
        notes: "Evaluated in randomized side-by-side battle pairs",
        aliases: ["Seedance", "v2.0"],
      },
      {
        name: "Wan 3.0",
        status: "Available only in comparisons",
        notes: "Evaluated in randomized side-by-side battle pairs",
        aliases: ["Wan", "v3.0"],
      },
      {
        name: "MiniMax H3",
        status: "Available only in comparisons",
        notes: "Evaluated in randomized side-by-side battle pairs",
        aliases: ["MiniMax", "H3"],
      },
      {
        name: "Veo 3.1",
        status: "Available only in comparisons",
        notes: "Evaluated in randomized side-by-side battle pairs",
        aliases: ["Veo", "v3.1"],
      },
      {
        name: "Kling models",
        status: "Available only in comparisons",
        notes: "Evaluated in randomized side-by-side battle pairs",
        aliases: ["Kling", "Kling 1.5", "Kling 3.0"],
      },
    ],
    modelAvailabilityNotes:
      "Critical Note: Video Arena operates as a blind, randomized benchmark. You cannot select or isolate a specific video model directly in battle mode; the platform generates two unlabelled outputs from randomized models for voting.",
    verificationDate: "November 1, 2026",
    officialDocumentationUrl: "https://arena.ai/",
  },
  {
    id: "seedancehub",
    name: "SeedanceHub",
    url: "https://seedancehub.io/",
    category: "Multi-Model Aggregator",
    shortDescription:
      "Independent third-party platform dedicated to hosting Seedance family models with free initial test credits.",
    whatYouCanDo:
      "Generate high-motion animation clips and character sequences powered by the Seedance model family with starter credits.",
    logoSrc: "/platform-logos/seedancehub.png",
    logoAlt: "SeedanceHub brand logo",
    fallbackInitials: "SH",
    accessTiers: ["free", "paid"],
    freeTierDetails: "Advertises free starter credits for new accounts to test prompt generations.",
    paidTierDetails: "Credit packs and subscription top-ups available for extended generation.",
    generationTypes: ["Text-to-Video", "Image-to-Video"],
    isThirdPartyService: true,
    models: [
      {
        name: "Seedance 2.5",
        status: "Advertised by platform",
        notes: "Advertised flagship high-resolution model",
        aliases: ["Seedance", "v2.5"],
      },
      {
        name: "Seedance 2.0",
        status: "Advertised by platform",
        notes: "Advertised standard animated model",
        aliases: ["Seedance", "v2.0"],
      },
      {
        name: "Seedance 2.0 Mini",
        status: "Advertised by platform",
        notes: "Advertised rapid preview generation model",
        aliases: ["Seedance Mini", "v2.0 Mini"],
      },
      {
        name: "Seedance Fast variants",
        status: "Advertised by platform",
        notes: "Advertised low-latency iteration variants",
        aliases: ["Seedance Fast", "Fast"],
      },
    ],
    modelAvailabilityNotes:
      "Independent Service Notice: SeedanceHub is an independent third-party provider and is not affiliated with the core foundation model developers. Starter credits are subject to platform terms and server availability.",
    verificationDate: "November 1, 2026",
    officialDocumentationUrl: "https://seedancehub.io/",
  },
  {
    id: "dreamina",
    name: "Dreamina",
    url: "https://dreamina.capcut.com/",
    category: "Studio & Editor",
    shortDescription:
      "CapCut-affiliated creative AI web application advertising Seedance and Veo video generation engines.",
    whatYouCanDo:
      "Turn text prompts into animated stories and video clips using Seedance and Veo engines within CapCut's web creation interface.",
    logoSrc: "/platform-logos/dreamina.png",
    logoAlt: "Dreamina official brand logo",
    fallbackInitials: "DM",
    accessTiers: ["free", "paid"],
    freeTierDetails: "Daily free points or promotional allowances provided depending on region and account status.",
    paidTierDetails: "VIP subscription tiers provide higher daily generation points and faster processing queues.",
    generationTypes: ["Text-to-Video", "Image-to-Video"],
    models: [
      {
        name: "Seedance 2.5",
        status: "Advertised by platform",
        notes: "Advertised on platform; availability varies by region",
        aliases: ["Seedance", "v2.5"],
      },
      {
        name: "Seedance 2.0",
        status: "Advertised by platform",
        notes: "Advertised on platform",
        aliases: ["Seedance", "v2.0"],
      },
      {
        name: "Seedance 2.0 Mini",
        status: "Advertised by platform",
        notes: "Advertised lightweight model",
        aliases: ["Seedance Mini", "v2.0 Mini"],
      },
      {
        name: "Veo 3.1",
        status: "Advertised by platform",
        notes: "Advertised on platform; regional restrictions apply",
        aliases: ["Veo", "v3.1"],
      },
    ],
    modelAvailabilityNotes:
      "Verification Note: Model availability and free point allowances vary significantly across global regions and account types. Older documentation or promotional posts should not be taken as a guarantee of current model availability.",
    verificationDate: "November 1, 2026",
    officialDocumentationUrl: "https://dreamina.capcut.com/",
  },
  {
    id: "luma",
    name: "Luma Dream Machine",
    url: "https://app.lumalabs.ai/",
    category: "Native Platform",
    shortDescription:
      "Creators of the Ray3 series, offering native high-frame-rate cinematic camera simulation alongside select partner models.",
    whatYouCanDo:
      "Render realistic physical motion, camera pans, and continuous scene trajectories with native Ray3.2 and third-party models.",
    logoSrc: "/platform-logos/luma.png",
    logoAlt: "Luma Dream Machine official brand logo",
    fallbackInitials: "LM",
    accessTiers: ["trial", "paid"],
    freeTierDetails: "Trial credits available upon signup; generation queues and model availability are restricted.",
    paidTierDetails: "Standard, Pro, and Premier subscriptions provide high priority, commercial rights, and partner model access.",
    generationTypes: ["Text-to-Video", "Image-to-Video", "Reference-to-Video"],
    models: [
      {
        name: "Ray3.2",
        status: "Confirmed on platform",
        notes: "Native flagship model featuring accurate camera motion and physical coherence",
        aliases: ["Ray", "Ray3", "Ray3.2"],
      },
      {
        name: "Ray3.14",
        status: "Confirmed on platform",
        notes: "Native rapid iteration model",
        aliases: ["Ray", "Ray3.14"],
      },
      {
        name: "Seedance 2.0",
        status: "Requires paid plan",
        notes: "Third-party partner model; verify account entitlements",
        aliases: ["Seedance", "v2.0"],
      },
      {
        name: "Kling 3.0 & Kling Omni",
        status: "Requires paid plan",
        notes: "Third-party partner models on supported tiers",
        aliases: ["Kling", "Kling 3.0", "Kling Omni"],
      },
      {
        name: "Veo 3.1",
        status: "Requires paid plan",
        notes: "Third-party model; entitlement varies by subscription",
        aliases: ["Veo", "v3.1"],
      },
    ],
    modelAvailabilityNotes:
      "Access and free allowances are tier-restricted. Always verify whether a third-party partner model is enabled for your active plan prior to purchasing credits.",
    verificationDate: "November 1, 2026",
    officialDocumentationUrl: "https://lumalabs.ai/pricing",
  },
  {
    id: "dola-ai",
    name: "Dola AI",
    url: "https://www.dola.com/",
    category: "Multi-Model Aggregator",
    shortDescription:
      "Consumer AI creation application with confirmed text-to-video capabilities across mobile and web interfaces.",
    whatYouCanDo:
      "Quickly convert descriptive SceneCue prompts into short animation clips across desktop and mobile creation apps.",
    logoSrc: "/platform-logos/dola-ai.png",
    logoAlt: "Dola AI official mascot logo",
    fallbackInitials: "DA",
    accessTiers: ["free", "paid"],
    freeTierDetails: "Free account access with daily generation quotas and standard processing speeds.",
    paidTierDetails: "Subscription plans offer unlimited or higher-priority video generation credits.",
    generationTypes: ["Text-to-Video", "Image-to-Video"],
    unverifiedModelNotice: true,
    models: [
      {
        name: "Model list not publicly verified",
        status: "Unverified",
        notes:
          "Video generation confirmed, but exact underlying foundation model names are not officially disclosed by dola.com",
        aliases: ["Dola", "Custom"],
      },
    ],
    modelAvailabilityNotes:
      "Verification Policy: Dola AI officially supports video generation on dola.com. However, exact underlying model names are not publicly verified. To maintain editorial integrity, SceneCue strictly excludes unconfirmed third-party claims from non-official sources like dolai.art or dolaai.app.",
    verificationDate: "November 1, 2026",
    officialDocumentationUrl: "https://www.dola.com/",
  },
  {
    id: "theres-an-ai-for-that",
    name: "There's An AI For That",
    url: "https://theresanaiforthat.com/",
    category: "AI Tool Discovery",
    shortDescription:
      "Discover AI tools for almost any creative task. Explore platforms for text-to-video, image-to-video, animation, editing and much more.",
    whatYouCanDo:
      "Not sure which AI platform to try? Search for the task you want to accomplish and discover AI tools that can help.",
    logoSrc: "/platform-logos/theresanaiforthat.svg",
    logoAlt: "There's An AI For That official logo",
    fallbackInitials: "TA",
    accessTiers: ["free"],
    freeTierDetails:
      "Free public AI directory search. Individual listed creative platforms maintain their own separate pricing, daily limits, or free tiers.",
    generationTypes: ["Text-to-Video", "Image-to-Video"],
    isDiscoveryDirectory: true,
    customCtaLabel: "EXPLORE AI TOOLS ↗",
    models: [
      {
        name: "AI Directory Search (10,000+ Tools)",
        status: "Confirmed on platform",
        notes: "Task-based search index covering AI video creators, 3D animators, upscalers, and visual editors",
        aliases: ["Directory", "Search", "Index", "Discovery"],
      },
    ],
    modelAvailabilityNotes:
      "Important Notice: There's An AI For That is an AI tools discovery directory, NOT an AI video-generation platform itself. It helps users discover external AI tools by searching for tasks. Not every listed tool is free or provides native video generation.",
    verificationDate: "November 20, 2026",
    officialDocumentationUrl: "https://theresanaiforthat.com/",
  },
];

/**
 * Common AI model search dictionary with alias expansions.
 */
export const MODEL_ALIAS_MAP: Record<string, string[]> = {
  seedance: ["seedance 2.5", "seedance 2.0", "seedance 2.0 mini", "seedance fast", "seedance models"],
  veo: ["veo 3.1", "veo models"],
  kling: ["kling o3", "kling 3.0", "kling omni", "kling models"],
  minimax: ["minimax h3", "minimax models"],
  wan: ["wan 3.0", "wan models"],
  gen: ["gen-4.5", "gen-4 video", "gen-4 turbo", "aleph 2.0", "act-two"],
  ray: ["ray3.2", "ray3.14"],
  gemini: ["gemini omni / omni flash", "gemini omni flash"],
  pixverse: ["pixverse v6 max", "pixverse c1", "pixverse v6", "pixverse v5.6 & v5"],
};

/**
 * Extract unique normalized model names for quick filter chips.
 */
export const POPULAR_DIRECTORY_MODELS = [
  "All Models",
  "Seedance 2.5",
  "Seedance 2.0",
  "Veo 3.1",
  "Wan 3.0",
  "MiniMax H3",
  "Gen-4.5",
  "Ray3.2",
  "Kling models",
  "PixVerse V6 Max",
];
