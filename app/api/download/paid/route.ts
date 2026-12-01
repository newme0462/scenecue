import { NextRequest, NextResponse } from "next/server";
import { verifyExpiringDownloadToken } from "@/lib/tokens";
import { getPromptBySlug, getPromptContent } from "@/lib/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { attachDownloadDedupCookie, shouldCountDownload } from "@/lib/download-dedup";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");

    if (!token) {
      return new NextResponse("Missing download access token", { status: 400 });
    }

    // 1. Verify cryptographic token signature and expiration
    const payload = verifyExpiringDownloadToken(token);
    let promptSlug = payload?.slug;
    let customerEmail = payload?.email;

    // 2. Fallback / Secondary check against database
    if (!payload) {
      const adminClient = createAdminClient();
      if (adminClient) {
        const { data: purchase } = await adminClient
          .from("purchases")
          .select("*, prompts(slug)")
          .or(`checkout_token_hash.eq.${token},access_token.eq.${token}`)
          .maybeSingle();

        if (purchase) {
          const promptData = Array.isArray(purchase.prompts) ? purchase.prompts[0] : purchase.prompts;
          promptSlug = promptData?.slug || purchase.prompt_slug;
          customerEmail = purchase.buyer_email || purchase.customer_email;
        }
      }
    }

    if (!promptSlug) {
      return new NextResponse(
        "Invalid or expired download link. Please request a fresh download link via the recovery page.",
        { status: 403 }
      );
    }

    const format = searchParams.get("format");
    const prompt = await getPromptBySlug(promptSlug);
    if (!prompt) {
      return new NextResponse("Prompt not found", { status: 404 });
    }

    const content = await getPromptContent(prompt.id || prompt.slug, false);
    if (!content) {
      return new NextResponse("Prompt content not found", { status: 404 });
    }

    const modelName = prompt.model_name || "Seedance 2.5";
    const safeTitle =
      prompt.title
        .replace(/[<>:"/\\|?*]+/g, "")
        .trim()
        .replace(/\s+/g, "_") || prompt.slug;

    const fileBody = `================================================================================
SCENECUE — AI ANIMATION & CINEMATIC PROMPT
================================================================================
Title: ${prompt.title}
Animation Category: ${prompt.category}
AI Model: ${modelName}
Tags: ${(prompt.tags || []).join(", ")}
Licensed to: ${customerEmail || "Verified Purchaser"}
Source: SceneCue (A Product of DicksonGrafiks Academy)
Date: ${new Date().toISOString().split("T")[0]}
================================================================================

FULL PROMPT DIRECTIVES:
--------------------------------------------------------------------------------
${content}
--------------------------------------------------------------------------------

GENERATION NOTES:
- Calibrated Engine: Copy directly into ${modelName}.
- Camera & Framing: Calibrated for high-fidelity animation motion and character continuity.
- License: Commercial and personal animation creative rights granted.
================================================================================
`;

    if (format === "json") {
      return NextResponse.json({
        success: true,
        promptTitle: prompt.title,
        category: prompt.category,
        modelName,
        promptContent: content,
        fileBody,
        filename: `${safeTitle}.txt`,
      });
    }

    // Safely increment downloads_count only on authorized, non-duplicate downloads
    const countThisDownload = Boolean(prompt.id && shouldCountDownload(req, prompt.id));
    if (countThisDownload && prompt.id) {
      const adminClient = createAdminClient();
      if (adminClient) {
        try {
          const { data: p } = await adminClient
            .from("prompts")
            .select("downloads_count")
            .eq("id", prompt.id)
            .maybeSingle();
          if (p && typeof p.downloads_count === "number") {
            await adminClient
              .from("prompts")
              .update({ downloads_count: p.downloads_count + 1 })
              .eq("id", prompt.id);
          }
        } catch (_) {}
      }
    }

    const res = new NextResponse(fileBody, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${safeTitle}.txt"`,
        "Cache-Control": "private, no-cache, no-store, must-revalidate",
      },
    });
    if (prompt.id) {
      attachDownloadDedupCookie(res, req, prompt.id);
    }
    return res;
  } catch (err: any) {
    console.error("Paid download error:", err);
    return new NextResponse("Failed to download purchased prompt", { status: 500 });
  }
}
