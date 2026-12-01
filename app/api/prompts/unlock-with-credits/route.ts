import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomer, syncCustomerPurchasesAndEntitlements } from "@/lib/auth";
import { getPromptCreditCost } from "@/lib/credits";
import { getPromptBySlug, getPromptCharacterSheet, getPromptContent } from "@/lib/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateExpiringDownloadToken } from "@/lib/tokens";
import { getBaseUrl } from "@/lib/urls";
import { getUserActiveSubscription, getUserWalletSummary } from "@/lib/wallet";

export async function POST(req: NextRequest) {
  try {
    const customer = await getCurrentCustomer();
    if (!customer || !customer.id) {
      return NextResponse.json(
        { error: "Please sign in with Google to unlock prompts using SceneCue credits.", require_auth: true },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const slug = typeof body?.slug === "string" ? body.slug.trim() : "";

    if (!slug) {
      return NextResponse.json({ error: "Prompt slug is required." }, { status: 400 });
    }

    await syncCustomerPurchasesAndEntitlements(customer.id, customer.email);

    const prompt = await getPromptBySlug(slug);
    if (!prompt || !prompt.id) {
      return NextResponse.json({ error: "Prompt not found." }, { status: 404 });
    }

    if (prompt.is_free) {
      return NextResponse.json({ error: "This prompt is free and does not require credits." }, { status: 400 });
    }

    // Early access check for Pro-only early releases
    if (prompt.early_access_pro) {
      const sub = await getUserActiveSubscription(customer.id);
      if (!sub?.hasActiveProAccess) {
        return NextResponse.json(
          {
            error: "This prompt is currently in SceneCue Pro Early Access.",
            early_access_pro: true,
          },
          { status: 403 }
        );
      }
    }

    const creditCost = getPromptCreditCost(prompt);
    if (creditCost <= 0) {
      return NextResponse.json({ error: "This prompt does not have a valid credit cost." }, { status: 400 });
    }

    const admin = createAdminClient();
    if (!admin) {
      return NextResponse.json({ error: "Database service unavailable." }, { status: 500 });
    }

    // Atomic database transaction: locks wallet, expires stale sub credits, checks ownership, deducts nearest-expiry first
    const { data: rpcResult, error: rpcErr } = await admin.rpc("spend_credits_for_prompt", {
      p_user_id: customer.id,
      p_user_email: customer.email,
      p_prompt_id: prompt.id,
      p_credit_cost: creditCost,
    });

    if (rpcErr) {
      console.error("spend_credits_for_prompt RPC error:", rpcErr);
      return NextResponse.json({ error: "Could not process credit unlock. Please try again." }, { status: 500 });
    }

    if (!rpcResult?.ok) {
      if (rpcResult?.code === "already_owned") {
        return NextResponse.json(
          { already_owned: true, error: "You already own this prompt!" },
          { status: 409 }
        );
      }
      if (rpcResult?.code === "insufficient_credits") {
        return NextResponse.json(
          {
            insufficient_credits: true,
            available: rpcResult.available,
            required: rpcResult.required,
            shortage: rpcResult.shortage,
            error: `You need ${rpcResult.shortage} more credit${rpcResult.shortage === 1 ? "" : "s"} to unlock this prompt.`,
          },
          { status: 402 }
        );
      }
      return NextResponse.json({ error: rpcResult?.error || "Credit unlock failed." }, { status: 400 });
    }

    const reference = rpcResult.reference;
    const { token, expiresAt } = generateExpiringDownloadToken({
      slug: prompt.slug,
      email: customer.email,
      reference,
    });

    const baseUrl = getBaseUrl(req);
    const downloadUrl = `${baseUrl}/api/download/paid?token=${encodeURIComponent(token)}`;
    const promptContent = await getPromptContent(prompt.id, false);
    const characterSheet = await getPromptCharacterSheet(prompt.id);
    const hasCharacterSheet = Boolean(characterSheet);
    const characterSheetDownloadUrl = hasCharacterSheet
      ? `${baseUrl}/api/download/character-sheet?token=${encodeURIComponent(token)}`
      : null;

    const wallet = await getUserWalletSummary(customer.id);

    return NextResponse.json({
      success: true,
      slug: prompt.slug,
      promptTitle: prompt.title,
      reference,
      creditsSpent: creditCost,
      downloadUrl,
      promptContent: promptContent || "",
      hasCharacterSheet,
      characterSheetDownloadUrl,
      expiresAt: expiresAt.toISOString(),
      wallet,
    });
  } catch (err: any) {
    console.error("Unlock with credits error:", err);
    return NextResponse.json(
      { error: err?.message || "Internal server error unlocking prompt with credits" },
      { status: 500 }
    );
  }
}
