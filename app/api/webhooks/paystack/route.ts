import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getPromptBySlug } from "@/lib/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateExpiringDownloadToken } from "@/lib/tokens";

export async function POST(req: NextRequest) {
  try {
    const paystackSecret = process.env.PAYSTACK_SECRET_KEY?.trim();
    if (!paystackSecret) {
      console.error("Paystack webhook received but PAYSTACK_SECRET_KEY is not configured.");
      return new NextResponse("Server configuration error", { status: 500 });
    }

    // 1. Read raw body as text for cryptographic HMAC signature verification
    const rawBody = await req.text();
    const signature = req.headers.get("x-paystack-signature")?.trim();

    if (!signature) {
      return new NextResponse("Missing Paystack signature header", { status: 400 });
    }

    // 2. Validate HMAC SHA-512 signature against Paystack Secret Key (Live or Test)
    const expectedSignature = crypto
      .createHmac("sha512", paystackSecret)
      .update(rawBody)
      .digest("hex");

    const signatureBuffer = Buffer.from(signature, "hex");
    const expectedBuffer = Buffer.from(expectedSignature, "hex");

    if (
      signatureBuffer.length === 0 ||
      expectedBuffer.length === 0 ||
      signatureBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)
    ) {
      console.warn("Paystack webhook: invalid HMAC signature attempt detected.");
      return new NextResponse("Invalid signature", { status: 401 });
    }

    // 3. Parse JSON event payload
    let event: any;
    try {
      event = JSON.parse(rawBody);
    } catch {
      return new NextResponse("Invalid JSON payload", { status: 400 });
    }

    const adminClient = createAdminClient();

    // 4. Handle "charge.success" event
    if (event.event === "charge.success") {
      const data = event.data;
      if (!data || data.status !== "success") {
        return new NextResponse("Event acknowledged (status not success)", { status: 200 });
      }

      const reference = data.reference;
      const amountKobo = Number(data.amount);
      const currency = data.currency || "NGN";
      const customerEmail = (
        data.customer?.email ||
        data.metadata?.customer_email ||
        data.metadata?.email ||
        ""
      ).trim().toLowerCase();

      let promptSlug = data.metadata?.prompt_slug?.trim();

      if (!reference) {
        return new NextResponse("Event missing transaction reference", { status: 400 });
      }

      // Idempotency: Check if this purchase is already recorded as paid
      if (adminClient) {
        try {
          const { data: existingPurchase } = await adminClient
            .from("purchases")
            .select("id, payment_status, prompt_id")
            .eq("paystack_reference", reference)
            .maybeSingle();

          if (existingPurchase && existingPurchase.payment_status === "paid") {
            // Already processed by verification endpoint or prior webhook
            return new NextResponse("Webhook acknowledged (already paid)", { status: 200 });
          }

          if (!promptSlug && existingPurchase?.prompt_id) {
            const { data: pData } = await adminClient
              .from("prompts")
              .select("slug")
              .eq("id", existingPurchase.prompt_id)
              .maybeSingle();
            if (pData?.slug) {
              promptSlug = pData.slug;
            }
          }
        } catch (dbErr) {
          console.warn("Could not check existing purchase idempotency:", dbErr);
        }
      }

      if (promptSlug && customerEmail) {
        const prompt = await getPromptBySlug(promptSlug);

        // Security check: Verify amount meets or exceeds trusted catalog price
        if (prompt && amountKobo >= prompt.price_kobo) {
          const { token } = generateExpiringDownloadToken({
            slug: prompt.slug,
            email: customerEmail,
            reference,
          });

          if (adminClient) {
            try {
              await adminClient.from("purchases").upsert(
                {
                  prompt_id: prompt.id,
                  buyer_email: customerEmail,
                  paystack_reference: reference,
                  amount_kobo: amountKobo,
                  currency,
                  payment_status: "paid",
                  checkout_token_hash: token,
                  paid_at: data.paid_at || new Date().toISOString(),
                },
                { onConflict: "paystack_reference" }
              );

              // Increment download count for the prompt
              if (prompt.id) {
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
            } catch (persistErr) {
              console.error("Webhook purchase persistence error:", persistErr);
            }
          }
        }
      }
    } else if (event.event === "charge.failed") {
      const data = event.data;
      const reference = data?.reference;
      if (reference && adminClient) {
        try {
          await adminClient
            .from("purchases")
            .update({ payment_status: "failed" })
            .eq("paystack_reference", reference)
            .eq("payment_status", "pending");
        } catch (_) {}
      }
    }

    // Acknowledge receipt to Paystack with HTTP 200
    return new NextResponse("Webhook processed successfully", { status: 200 });
  } catch (err: any) {
    console.error("Paystack webhook processing exception:", err?.message || err);
    return new NextResponse("Internal server error", { status: 500 });
  }
}
