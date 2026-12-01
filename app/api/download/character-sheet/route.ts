import { NextRequest, NextResponse } from "next/server";
import { verifyExpiringDownloadToken } from "@/lib/tokens";
import { getPromptBySlug, getPromptCharacterSheet } from "@/lib/data";
import { createAdminClient } from "@/lib/supabase/admin";

// Block private IP spaces and metadata endpoints to prevent SSRF
function isPrivateHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "::1" ||
    lower === "0.0.0.0" ||
    lower === "169.254.169.254" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }

  // IPv4 private ranges (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 169.254.0.0/16)
  const ipv4Match = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const oct1 = parseInt(ipv4Match[1], 10);
    const oct2 = parseInt(ipv4Match[2], 10);
    if (oct1 === 10) return true;
    if (oct1 === 127) return true;
    if (oct1 === 169 && oct2 === 254) return true;
    if (oct1 === 172 && oct2 >= 16 && oct2 <= 31) return true;
    if (oct1 === 192 && oct2 === 168) return true;
  }

  return false;
}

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

    // 2. Fallback / Secondary verification against purchases table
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
        "Invalid or expired download link. Please request a fresh link via the recovery page.",
        { status: 403 }
      );
    }

    // 3. Load prompt metadata
    const prompt = await getPromptBySlug(promptSlug);
    if (!prompt) {
      return new NextResponse("Prompt not found", { status: 404 });
    }

    if (prompt.is_free) {
      return new NextResponse("Character sheets are only available for premium prompts.", { status: 400 });
    }

    // 4. Securely fetch character sheet URL (never exposed publicly)
    const characterSheetUrl = await getPromptCharacterSheet(prompt.id || prompt.slug);
    if (!characterSheetUrl) {
      return new NextResponse("No character sheet is attached to this prompt.", { status: 404 });
    }

    // 5. URL and SSRF validation
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(characterSheetUrl);
    } catch {
      return new NextResponse("Invalid character sheet URL configuration", { status: 500 });
    }

    if (parsedUrl.protocol !== "https:") {
      return new NextResponse("Character sheet URL must use secure HTTPS", { status: 400 });
    }

    if (isPrivateHost(parsedUrl.hostname)) {
      return new NextResponse("Access to internal host forbidden", { status: 403 });
    }

    const format = searchParams.get("format");
    const safeTitle =
      prompt.title
        .replace(/[<>:"/\\|?*]+/g, "")
        .trim()
        .replace(/\s+/g, "_") || prompt.slug;
    const downloadFilename = `${safeTitle}_Character_Sheet.png`;

    if (format === "json") {
      return NextResponse.json({
        success: true,
        promptTitle: prompt.title,
        hasCharacterSheet: true,
        filename: downloadFilename,
      });
    }

    // 6. Fetch upstream image server-side
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    let upstreamRes: Response;
    try {
      upstreamRes = await fetch(parsedUrl.toString(), {
        signal: controller.signal,
        headers: {
          Accept: "image/png,image/*;q=0.9,*/*;q=0.8",
          "User-Agent": "SceneCue-SecureDelivery/1.0",
        },
      });
    } finally {
      clearTimeout(timeout);
    }

    if (!upstreamRes.ok) {
      return new NextResponse(
        `Failed to retrieve character sheet from storage provider (${upstreamRes.status})`,
        { status: 502 }
      );
    }

    const contentType = upstreamRes.headers.get("content-type") || "image/png";
    const arrayBuffer = await upstreamRes.arrayBuffer();

    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType.includes("image") ? contentType : "image/png",
        "Content-Disposition": `attachment; filename="${downloadFilename}"`,
        "Cache-Control": "private, no-cache, no-store, must-revalidate",
        "Content-Length": arrayBuffer.byteLength.toString(),
      },
    });
  } catch (err: any) {
    console.error("Character sheet download error:", err);
    return new NextResponse("Failed to download character sheet", { status: 500 });
  }
}
