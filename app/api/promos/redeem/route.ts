import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getPromptBySlug, getPromptContent, getPromptCharacterSheet } from "@/lib/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateExpiringDownloadToken } from "@/lib/tokens";
import { getBaseUrl } from "@/lib/urls";
import { createCustomerSessionToken, getCustomerSessionCookieConfig } from "@/lib/customer-session";
import { getCurrentCustomer } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { code, slug } = await req.json();

    if (!code || !slug) {
      return NextResponse.json({ error: "Promo code and prompt slug are required" }, { status: 400 });
    }

    // Enforce Google Authentication for promotional code redemption
    const currentCustomer = await getCurrentCustomer();
    if (!currentCustomer || !currentCustomer.id) {
      return NextResponse.json(
        {
          error: "Please sign in with your Google account before redeeming promotional codes.",
          require_auth: true,
        },
        { status: 401 }
      );
    }

    const cleanEmail = currentCustomer.email.toLowerCase().trim();
    const cleanCode = code.trim().toUpperCase();
    const prompt = await getPromptBySlug(slug);

    if (!prompt) {
      return NextResponse.json({ error: "Prompt not found" }, { status: 404 });
    }

    const adminClient = createAdminClient();
    if (!adminClient) {
      return NextResponse.json({ error: "Database service unavailable" }, { status: 500 });
    }

    // Check if customer already owns this prompt
    if (prompt.id) {
      const { data: existing } = await adminClient
        .from("purchases")
        .select("id")
        .eq("prompt_id", prompt.id)
        .or(`user_id.eq.${currentCustomer.id},buyer_email.eq.${cleanEmail}`)
        .eq("payment_status", "paid")
        .limit(1);

      if (existing && existing.length > 0) {
        return NextResponse.json(
          {
            already_owned: true,
            error: "You already own this prompt! It is already in your library.",
          },
          { status: 409 }
        );
      }
    }

    // Hash the input code using SHA-256 to compare with stored code_hash
    const codeHash = crypto.createHash("sha256").update(cleanCode).digest("hex");

    // 1. Look up promo by hash and active status
    const { data: promo, error: promoErr } = await adminClient
      .from("promo_codes")
      .select("*")
      .eq("code_hash", codeHash)
      .eq("active", true)
      .maybeSingle();

    if (promoErr || !promo) {
      return NextResponse.json({ error: "Invalid or inactive promotional code. Please check the code and try again." }, { status: 400 });
    }

    // 2. Enforce expiration date
    if (promo.expires_at && new Date(promo.expires_at) < new Date()) {
      return NextResponse.json({ error: "This promotional code has expired." }, { status: 400 });
    }

    // 3. Enforce usage limit
    if (promo.uses_count >= promo.max_uses) {
      return NextResponse.json({ error: "This promotional code has reached its maximum redemptions." }, { status: 400 });
    }

    // 4. Verify prompt association if bound to a specific prompt
    if (promo.prompt_id && prompt.id && promo.prompt_id !== prompt.id) {
      return NextResponse.json({ error: "This promotional code is valid for a different prompt in the library." }, { status: 400 });
    }

    // 5. Atomic usage increment (prevents race condition / simultaneous redemptions exceeding max_uses)
    const newUses = promo.uses_count + 1;
    const isActive = newUses < promo.max_uses;

    const { data: updatedPromo, error: updateErr } = await adminClient
      .from("promo_codes")
      .update({
        uses_count: newUses,
        active: isActive,
      })
      .eq("id", promo.id)
      .lt("uses_count", promo.max_uses)
      .select();

    if (updateErr || !updatedPromo || updatedPromo.length === 0) {
      return NextResponse.json({ error: "This promotional code has just reached its maximum redemptions." }, { status: 400 });
    }

    // 6. Generate unique reference and secure 48-hour expiring download token
    const reference = `PROMO_${cleanCode.slice(0, 8)}_${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const { token, expiresAt } = generateExpiringDownloadToken({
      slug: prompt.slug,
      email: cleanEmail,
      reference,
    });

    const origin = getBaseUrl(req);
    const downloadUrl = `${origin}/api/download/paid?token=${encodeURIComponent(token)}`;

    // 7. Persist zero-cost unlock in existing purchases table with user_id
    const customerUserId = currentCustomer.id;

    try {
      const promoPurchase: any = {
        prompt_id: prompt.id,
        buyer_email: cleanEmail,
        paystack_reference: reference,
        amount_kobo: 0,
        currency: "NGN",
        payment_status: "paid",
        checkout_token_hash: token,
        paid_at: new Date().toISOString(),
      };
      if (customerUserId) {
        promoPurchase.user_id = customerUserId;
      }

      try {
        await adminClient.from("purchases").insert(promoPurchase);
      } catch (_) {
        delete promoPurchase.user_id;
        await adminClient.from("purchases").insert(promoPurchase);
      }

      if (customerUserId && prompt.id) {
        try {
          await adminClient.from("customer_entitlements").upsert(
            {
              user_id: customerUserId,
              prompt_id: prompt.id,
              buyer_email: cleanEmail,
              origin_reference: reference,
              granted_at: new Date().toISOString(),
            },
            { onConflict: "user_id,prompt_id" }
          );
        } catch (_) {}
      }
    } catch (insertErr) {
      console.error("Failed to record promo redemption purchase:", insertErr);
    }

    const promptContent = await getPromptContent(prompt.id || prompt.slug, false);
    const characterSheet = await getPromptCharacterSheet(prompt.id || prompt.slug);
    const hasCharacterSheet = Boolean(characterSheet);
    const characterSheetDownloadUrl = hasCharacterSheet
      ? `${origin}/api/download/character-sheet?token=${encodeURIComponent(token)}`
      : null;

    const res = NextResponse.json({
      success: true,
      slug: prompt.slug,
      promptTitle: prompt.title,
      customerEmail: cleanEmail,
      reference,
      downloadUrl,
      promptContent: promptContent || "",
      hasCharacterSheet,
      characterSheetDownloadUrl,
      expiresAt: expiresAt.toISOString(),
    });

    if (cleanEmail) {
      const sessionToken = createCustomerSessionToken(cleanEmail);
      const cookieConfig = getCustomerSessionCookieConfig(sessionToken);
      res.cookies.set(cookieConfig.name, cookieConfig.value, cookieConfig.options as any);
    }

    return res;
  } catch (err: any) {
    console.error("Promo redeem error:", err);
    return NextResponse.json({ error: err?.message || "Internal server error" }, { status: 500 });
  }
}
