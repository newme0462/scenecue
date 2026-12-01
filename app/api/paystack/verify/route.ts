import { NextRequest, NextResponse } from "next/server";
import { getPromptBySlug, getPromptContent, getPromptCharacterSheet } from "@/lib/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateExpiringDownloadToken } from "@/lib/tokens";
import { getBaseUrl } from "@/lib/urls";
import { createCustomerSessionToken, getCustomerSessionCookieConfig } from "@/lib/customer-session";
import { getCurrentCustomer } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const reference = searchParams.get("reference")?.trim();

    if (!reference) {
      return NextResponse.json(
        { error: "Transaction reference is required for payment verification." },
        { status: 400 }
      );
    }

    // 1. Validate server-side Paystack Secret Key
    const paystackSecret = process.env.PAYSTACK_SECRET_KEY?.trim();
    if (!paystackSecret || paystackSecret === "sk_test_xxx" || paystackSecret.includes("your_secret_key")) {
      return NextResponse.json(
        {
          error:
            "Server payment configuration missing. Please ensure PAYSTACK_SECRET_KEY is configured in your server environment.",
        },
        { status: 500 }
      );
    }

    if (!paystackSecret.startsWith("sk_live_") && !paystackSecret.startsWith("sk_test_")) {
      return NextResponse.json(
        {
          error:
            "Configuration error: PAYSTACK_SECRET_KEY must start with 'sk_live_' (for production) or 'sk_test_' (for test mode).",
        },
        { status: 500 }
      );
    }

    // 2. Query Paystack official verification endpoint
    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${paystackSecret}`,
        },
        cache: "no-store",
      }
    );

    const verifyData = await verifyRes.json().catch(() => ({}));

    if (!verifyRes.ok || !verifyData.status || verifyData.data?.status !== "success") {
      const gatewayMessage =
        verifyData.message ||
        verifyData.data?.gateway_response ||
        "Payment verification was unsuccessful on Paystack.";
      return NextResponse.json({ error: gatewayMessage, verified: false }, { status: 400 });
    }

    const txData = verifyData.data;
    const expectedMode = paystackSecret.startsWith("sk_live_") ? "live" : "test";
    if (txData.domain && txData.domain !== expectedMode) {
      return NextResponse.json(
        { error: `Transaction mode mismatch: cannot verify a ${txData.domain} transaction in ${expectedMode} mode.` },
        { status: 400 }
      );
    }
    const paidAmountKobo = Number(txData.amount);
    const paidCurrency = txData.currency || "NGN";
    const customerEmail = (
      txData.customer?.email ||
      txData.metadata?.customer_email ||
      txData.metadata?.email ||
      ""
    ).trim().toLowerCase();

    // Resolve customer user_id (from metadata, authenticated session, or pending record)
    let userId: string | null = txData.metadata?.user_id || null;
    if (!userId) {
      const currentCustomer = await getCurrentCustomer();
      if (currentCustomer?.id) {
        userId = currentCustomer.id;
      }
    }

    // 3. Resolve purchased prompt slug
    let promptSlug = txData.metadata?.prompt_slug?.trim();

    const adminClient = createAdminClient();

    // If metadata was missing or stripped, recover prompt association and user_id from database
    if (adminClient) {
      try {
        const { data: pendingPurchase } = await adminClient
          .from("purchases")
          .select("*, prompts(slug)")
          .eq("paystack_reference", reference)
          .maybeSingle();

        if (pendingPurchase) {
          if (!promptSlug) {
            const promptData = Array.isArray(pendingPurchase.prompts)
              ? pendingPurchase.prompts[0]
              : pendingPurchase.prompts;
            promptSlug = promptData?.slug || pendingPurchase.prompt_slug;
          }
          if (!userId && pendingPurchase.user_id) {
            userId = pendingPurchase.user_id;
          }
        }
      } catch (dbLookupErr) {
        console.warn("Could not query pending purchase for fallback data:", dbLookupErr);
      }
    }

    if (!promptSlug) {
      return NextResponse.json(
        { error: "Transaction verification error: Missing prompt reference metadata." },
        { status: 400 }
      );
    }

    // 4. Validate against trusted database prompt record & pricing
    const prompt = await getPromptBySlug(promptSlug);
    if (!prompt) {
      return NextResponse.json(
        { error: "The prompt associated with this purchase could not be found." },
        { status: 404 }
      );
    }

    // Currency verification: SceneCue operates in Nigerian Naira
    if (paidCurrency !== "NGN") {
      return NextResponse.json(
        { error: `Unexpected currency ${paidCurrency}. Transactions must be denominated in NGN.` },
        { status: 400 }
      );
    }

    // Amount verification: paid amount must strictly meet or exceed trusted catalog price
    if (paidAmountKobo < prompt.price_kobo) {
      return NextResponse.json(
        {
          error: `Payment underpaid. Required: ₦${(prompt.price_kobo / 100).toLocaleString()}, Received: ₦${(
            paidAmountKobo / 100
          ).toLocaleString()}`,
          verified: false,
        },
        { status: 400 }
      );
    }

    // 5. Check if purchase has already been verified (Idempotency)
    let alreadyPaid = false;
    if (adminClient) {
      try {
        const { data: existingPurchase } = await adminClient
          .from("purchases")
          .select("payment_status")
          .eq("paystack_reference", reference)
          .maybeSingle();

        if (existingPurchase && existingPurchase.payment_status === "paid") {
          alreadyPaid = true;
        }
      } catch (_) {}
    }

    // 6. Generate cryptographically signed 48-hour download token
    const { token, expiresAt } = generateExpiringDownloadToken({
      slug: prompt.slug,
      email: customerEmail || "customer@scenecue.internal",
      reference,
    });

    const baseUrl = getBaseUrl(req);
    const downloadUrl = `${baseUrl}/api/download/paid?token=${encodeURIComponent(token)}`;

    // 7. Persist verified purchase in Supabase
    if (adminClient) {
      try {
        const purchaseRecord: any = {
          prompt_id: prompt.id,
          buyer_email: customerEmail,
          paystack_reference: reference,
          amount_kobo: paidAmountKobo,
          currency: paidCurrency,
          payment_status: "paid",
          checkout_token_hash: token,
          paid_at: txData.paid_at || new Date().toISOString(),
        };

        if (userId) {
          purchaseRecord.user_id = userId;
        }

        try {
          const { error: upsertErr } = await adminClient
            .from("purchases")
            .upsert(purchaseRecord, { onConflict: "paystack_reference" });

          if (upsertErr) {
            console.error("Database update error for verified purchase:", upsertErr);
          }
        } catch (_) {
          // If user_id column is not yet present, retry without user_id
          delete purchaseRecord.user_id;
          await adminClient
            .from("purchases")
            .upsert(purchaseRecord, { onConflict: "paystack_reference" });
        }

        // Also record permanent unique entitlement in customer_entitlements
        if (userId && prompt.id) {
          try {
            await adminClient.from("customer_entitlements").upsert(
              {
                user_id: userId,
                prompt_id: prompt.id,
                buyer_email: customerEmail,
                origin_reference: reference,
                granted_at: txData.paid_at || new Date().toISOString(),
              },
              { onConflict: "user_id,prompt_id" }
            );
          } catch (_) {
            // Entitlements table may not be migrated yet; purchases table serves as source of truth
          }
        }

        // Increment downloads_count only if not previously recorded as paid
        if (!alreadyPaid && prompt.id) {
          try {
            const { data: currentPrompt } = await adminClient
              .from("prompts")
              .select("downloads_count")
              .eq("id", prompt.id)
              .maybeSingle();

            if (currentPrompt && typeof currentPrompt.downloads_count === "number") {
              await adminClient
                .from("prompts")
                .update({ downloads_count: currentPrompt.downloads_count + 1 })
                .eq("id", prompt.id);
            }
          } catch (_) {}
        }
      } catch (dbErr) {
        console.error("Failed to persist verified purchase in Supabase:", dbErr);
      }
    }

    // 8. Retrieve sensitive prompt directives and character sheet
    const promptContent = await getPromptContent(prompt.id || prompt.slug, false);
    const characterSheet = await getPromptCharacterSheet(prompt.id || prompt.slug);
    const hasCharacterSheet = Boolean(characterSheet);
    const characterSheetDownloadUrl = hasCharacterSheet
      ? `${baseUrl}/api/download/character-sheet?token=${encodeURIComponent(token)}`
      : null;

    const res = NextResponse.json({
      success: true,
      verified: true,
      slug: prompt.slug,
      promptTitle: prompt.title,
      customerEmail,
      reference,
      downloadUrl,
      promptContent: promptContent || "",
      hasCharacterSheet,
      characterSheetDownloadUrl,
      expiresAt: expiresAt.toISOString(),
    });

    // Establish permanent 30-day verified customer ownership session on this device
    if (customerEmail) {
      const sessionToken = createCustomerSessionToken(customerEmail);
      const cookieConfig = getCustomerSessionCookieConfig(sessionToken);
      res.cookies.set(cookieConfig.name, cookieConfig.value, cookieConfig.options as any);
    }

    return res;
  } catch (err: any) {
    console.error("Paystack transaction verification error:", err?.message || err);
    return NextResponse.json(
      { error: err?.message || "Internal server error during transaction verification." },
      { status: 500 }
    );
  }
}
