import { NextRequest, NextResponse } from "next/server";
import { getPromptBySlug } from "@/lib/data";
import { calculateCreditPurchaseQuote } from "@/lib/credits";
import { getValidatedPaystackSecret, verifyPaystackSignature } from "@/lib/paystack";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateExpiringDownloadToken } from "@/lib/tokens";
import { getPricingSettings, recordWebhookEventOnce } from "@/lib/wallet";

function addBillingPeriod(startDate: Date, interval: string): Date {
  const end = new Date(startDate.getTime());
  if (interval === "annual") {
    end.setFullYear(end.getFullYear() + 1);
  } else {
    end.setMonth(end.getMonth() + 1);
  }
  return end;
}

export async function POST(req: NextRequest) {
  try {
    const paystack = getValidatedPaystackSecret();
    if (!paystack.ok) {
      console.error("Paystack webhook received but PAYSTACK_SECRET_KEY is invalid/missing.");
      return new NextResponse("Server configuration error", { status: 500 });
    }

    const rawBody = await req.text();
    const signature = req.headers.get("x-paystack-signature")?.trim();

    if (!signature) {
      return new NextResponse("Missing Paystack signature header", { status: 400 });
    }

    if (!verifyPaystackSignature(rawBody, signature, paystack.secret, [process.env.PAYSTACK_WEBHOOK_SECRET])) {
      console.warn("Paystack webhook: invalid HMAC signature attempt detected.");
      return new NextResponse("Invalid signature", { status: 401 });
    }

    let event: any;
    try {
      event = JSON.parse(rawBody);
    } catch {
      return new NextResponse("Invalid JSON payload", { status: 400 });
    }

    const adminClient = createAdminClient();
    const data = event?.data || {};
    if (data?.domain && data.domain !== paystack.mode) {
      return new NextResponse(`Webhook ignored (mode mismatch: ${data.domain} vs ${paystack.mode})`, {
        status: 200,
      });
    }
    const eventType = String(event?.event || "unknown");
    const reference = data?.reference || data?.subscription_code || data?.invoice_code || null;
    const eventKey = `${eventType}:${data?.id || reference || ""}:${data?.paid_at || data?.createdAt || ""}`;

    // Deduplicate identical webhook deliveries
    const isNewEvent = await recordWebhookEventOnce(eventKey, eventType, reference, event);
    if (!isNewEvent) {
      return new NextResponse("Webhook acknowledged (duplicate event)", { status: 200 });
    }

    if (!adminClient) {
      return new NextResponse("Webhook acknowledged (db unavailable)", { status: 200 });
    }

    // -------------------------------------------------------------------------
    // 1. CHARGE.SUCCESS (Prompt, Credit Top-up, Collection, or Subscription)
    // -------------------------------------------------------------------------
    if (eventType === "charge.success") {
      if (data.status !== "success" || !reference) {
        return new NextResponse("Event acknowledged (not success)", { status: 200 });
      }

      const amountKobo = Number(data.amount);
      const currency = data.currency || "NGN";
      if (currency !== "NGN") {
        return new NextResponse("Event acknowledged (non-NGN currency ignored)", { status: 200 });
      }

      const metadata = data.metadata || {};
      const purpose = metadata.purpose;
      const customerEmail = (
        data.customer?.email ||
        metadata.customer_email ||
        metadata.email ||
        ""
      ).trim().toLowerCase();

      // A. Custom Credit Purchase Fulfillment
      if (purpose === "credit_purchase") {
        const { data: order } = await adminClient
          .from("credit_purchase_orders")
          .select("*")
          .eq("paystack_reference", reference)
          .maybeSingle();

        const userId = order?.user_id || metadata.user_id;
        const creditsQty = Number(order?.credits_quantity || metadata.credits_quantity || 0);

        if (userId && creditsQty > 0 && !order?.fulfilled_at) {
          const settings = await getPricingSettings();
          const quote = calculateCreditPurchaseQuote(creditsQty, settings);
          const expectedAmount = order?.amount_kobo || quote.totalKobo;

          if (quote.valid && amountKobo >= expectedAmount) {
            const nowIso = new Date().toISOString();
            let shouldGrant = false;

            if (order) {
              const { data: updated } = await adminClient
                .from("credit_purchase_orders")
                .update({
                  payment_status: "paid",
                  paid_at: data.paid_at || nowIso,
                  fulfilled_at: nowIso,
                  updated_at: nowIso,
                })
                .eq("id", order.id)
                .is("fulfilled_at", null)
                .select("id")
                .maybeSingle();
              shouldGrant = Boolean(updated?.id);
            } else {
              const { data: inserted } = await adminClient
                .from("credit_purchase_orders")
                .insert({
                  user_id: userId,
                  buyer_email: customerEmail,
                  credits_quantity: creditsQty,
                  unit_price_kobo: quote.unitPriceKobo,
                  discount_percent: quote.discountPercent,
                  amount_kobo: amountKobo,
                  currency: "NGN",
                  paystack_reference: reference,
                  payment_status: "paid",
                  paid_at: data.paid_at || nowIso,
                  fulfilled_at: nowIso,
                })
                .select("id")
                .maybeSingle();
              shouldGrant = Boolean(inserted?.id);
            }

            if (shouldGrant) {
              await adminClient.rpc("grant_credit_allocation", {
                p_user_id: userId,
                p_source: "purchased",
                p_credits: creditsQty,
                p_expires_at: null,
                p_entry_type: "credit_purchase",
                p_reference: reference,
                p_reason: `Purchased ${creditsQty} SceneCue credits`,
              });
            }
          }
        }
        return new NextResponse("Credit purchase webhook processed", { status: 200 });
      }

      // A2. Agent Skill One-Time Purchase Fulfillment
      if (purpose === "agent_skill_purchase") {
        const { data: order } = await adminClient
          .from("agent_skill_purchases")
          .select("*")
          .eq("paystack_reference", reference)
          .maybeSingle();

        const userId = order?.user_id || metadata.user_id;
        const skillId = order?.skill_id || metadata.skill_id;

        if (userId && skillId) {
          const { data: skill } = await adminClient
            .from("agent_skills")
            .select("id, price_kobo")
            .eq("id", skillId)
            .maybeSingle();

          const expectedAmount = order?.amount_kobo ?? skill?.price_kobo ?? 0;
          if (skill && amountKobo >= expectedAmount && order?.payment_status !== "paid") {
            const nowIso = new Date().toISOString();
            if (order) {
              await adminClient
                .from("agent_skill_purchases")
                .update({
                  payment_status: "paid",
                  paid_at: data.paid_at || nowIso,
                  granted_at: nowIso,
                  updated_at: nowIso,
                })
                .eq("id", order.id)
                .neq("payment_status", "paid");
            } else if (customerEmail) {
              await adminClient.from("agent_skill_purchases").insert({
                user_id: userId,
                skill_id: skillId,
                buyer_email: customerEmail,
                paystack_reference: reference,
                amount_kobo: amountKobo,
                currency: "NGN",
                payment_status: "paid",
                paid_at: data.paid_at || nowIso,
                granted_at: nowIso,
              });
            }
          }
        }
        return new NextResponse("Agent skill purchase webhook processed", { status: 200 });
      }

      // B. Collection Purchase Fulfillment
      if (purpose === "collection_purchase") {
        const { data: order } = await adminClient
          .from("collection_purchases")
          .select("*")
          .eq("paystack_reference", reference)
          .maybeSingle();

        const userId = order?.user_id || metadata.user_id;
        const collectionId = order?.collection_id || metadata.collection_id;
        const expectedAmount = order?.amount_kobo || Number(metadata.expected_amount_kobo || 0);

        if (userId && collectionId && amountKobo >= expectedAmount && order?.payment_status !== "paid") {
          const nowIso = new Date().toISOString();
          if (order) {
            await adminClient
              .from("collection_purchases")
              .update({ payment_status: "paid", paid_at: data.paid_at || nowIso })
              .eq("id", order.id);
          } else {
            await adminClient.from("collection_purchases").insert({
              user_id: userId,
              collection_id: collectionId,
              buyer_email: customerEmail,
              payment_method: "paystack",
              paystack_reference: reference,
              amount_kobo: amountKobo,
              credits_spent: 0,
              payment_status: "paid",
              paid_at: data.paid_at || nowIso,
            });
          }

          const { data: items } = await adminClient
            .from("collection_items")
            .select("prompt_id")
            .eq("collection_id", collectionId);

          if (items && items.length > 0) {
            await adminClient.from("customer_entitlements").upsert(
              items.map((it: any) => ({
                user_id: userId,
                prompt_id: it.prompt_id,
                buyer_email: customerEmail,
                origin_reference: reference,
                unlock_source: "collection",
                credits_spent: 0,
                collection_id: collectionId,
                granted_at: nowIso,
              })),
              { onConflict: "user_id,prompt_id" }
            );
          }
        }
        return new NextResponse("Collection webhook processed", { status: 200 });
      }

      // C. Subscription Initial Charge OR Recurring Renewal Charge
      const planCode = typeof data.plan === "string" ? data.plan : data.plan?.plan_code;
      if (purpose === "subscription_initial" || planCode) {
        // Match subscription by initial_reference, paystack_customer_code + plan, or metadata.user_id (never email alone!)
        let subRow: any = null;

        const { data: byRef } = await adminClient
          .from("customer_subscriptions")
          .select("*")
          .eq("initial_reference", reference)
          .maybeSingle();
        subRow = byRef;

        if (!subRow && data.customer?.customer_code) {
          const { data: byCust } = await adminClient
            .from("customer_subscriptions")
            .select("*")
            .eq("paystack_customer_code", data.customer.customer_code)
            .in("status", ["active", "non_renewing", "attention", "pending"])
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          subRow = byCust;
        }

        if (!subRow && metadata.user_id) {
          const { data: byUser } = await adminClient
            .from("customer_subscriptions")
            .select("*")
            .eq("user_id", metadata.user_id)
            .in("status", ["active", "non_renewing", "attention", "pending"])
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          subRow = byUser;
        }

        if (subRow) {
          const { data: plan } = await adminClient
            .from("membership_plans")
            .select("*")
            .eq("id", subRow.plan_id)
            .maybeSingle();

          if (plan && amountKobo >= Number(plan.price_kobo)) {
            // Check idempotency via subscription_billing_periods
            const { data: existingPeriod } = await adminClient
              .from("subscription_billing_periods")
              .select("id")
              .eq("paystack_reference", reference)
              .maybeSingle();

            if (!existingPeriod) {
              const paidAt = data.paid_at ? new Date(data.paid_at) : new Date();
              const periodEnd = addBillingPeriod(paidAt, plan.billing_interval);

              await adminClient
                .from("customer_subscriptions")
                .update({
                  status: "active",
                  paystack_customer_code: data.customer?.customer_code || subRow.paystack_customer_code,
                  paystack_authorization_code:
                    data.authorization?.authorization_code || subRow.paystack_authorization_code,
                  current_period_start: paidAt.toISOString(),
                  current_period_end: periodEnd.toISOString(),
                  cancel_at_period_end: false,
                  updated_at: new Date().toISOString(),
                })
                .eq("id", subRow.id);

              const { data: insertedPeriod, error: pErr } = await adminClient
                .from("subscription_billing_periods")
                .insert({
                  subscription_id: subRow.id,
                  user_id: subRow.user_id,
                  paystack_reference: reference,
                  amount_kobo: amountKobo,
                  credits_allocated: plan.monthly_credits,
                  period_start: paidAt.toISOString(),
                  period_end: periodEnd.toISOString(),
                  status: "paid",
                })
                .select("id")
                .maybeSingle();

              if (!pErr && insertedPeriod?.id && plan.monthly_credits > 0) {
                await adminClient.rpc("grant_credit_allocation", {
                  p_user_id: subRow.user_id,
                  p_source: "subscription",
                  p_credits: plan.monthly_credits,
                  p_expires_at: periodEnd.toISOString(),
                  p_entry_type: "subscription_allocation",
                  p_reference: reference,
                  p_reason: `${plan.name} monthly credit allocation`,
                  p_subscription_id: subRow.id,
                  p_billing_period_id: insertedPeriod.id,
                });
              }
            }
          }
        }
        return new NextResponse("Subscription charge webhook processed", { status: 200 });
      }

      // D. Existing Individual Prompt Purchase Flow
      let promptSlug = metadata.prompt_slug?.trim();
      const { data: existingPurchase } = await adminClient
        .from("purchases")
        .select("id, payment_status, prompt_id, user_id")
        .eq("paystack_reference", reference)
        .maybeSingle();

      if (existingPurchase && existingPurchase.payment_status === "paid") {
        return new NextResponse("Webhook acknowledged (already paid)", { status: 200 });
      }

      if (!promptSlug && existingPurchase?.prompt_id) {
        const { data: pData } = await adminClient
          .from("prompts")
          .select("slug")
          .eq("id", existingPurchase.prompt_id)
          .maybeSingle();
        if (pData?.slug) promptSlug = pData.slug;
      }

      if (promptSlug && customerEmail) {
        const prompt = await getPromptBySlug(promptSlug);
        if (prompt && amountKobo >= prompt.price_kobo) {
          const { token } = generateExpiringDownloadToken({
            slug: prompt.slug,
            email: customerEmail,
            reference,
          });

          const userId = existingPurchase?.user_id || metadata.user_id || null;
          const purchaseRecord: any = {
            prompt_id: prompt.id,
            buyer_email: customerEmail,
            paystack_reference: reference,
            amount_kobo: amountKobo,
            currency,
            payment_status: "paid",
            checkout_token_hash: token,
            paid_at: data.paid_at || new Date().toISOString(),
          };
          if (userId) purchaseRecord.user_id = userId;

          await adminClient.from("purchases").upsert(purchaseRecord, { onConflict: "paystack_reference" });

          if (userId && prompt.id) {
            await adminClient.from("customer_entitlements").upsert(
              {
                user_id: userId,
                prompt_id: prompt.id,
                buyer_email: customerEmail,
                origin_reference: reference,
                unlock_source: "purchase",
                credits_spent: 0,
                granted_at: data.paid_at || new Date().toISOString(),
              },
              { onConflict: "user_id,prompt_id" }
            );
          }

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
        }
      }
    }

    // -------------------------------------------------------------------------
    // 2. SUBSCRIPTION LIFECYCLE EVENTS (No credits granted on create alone!)
    // -------------------------------------------------------------------------
    else if (eventType === "subscription.create") {
      const subCode = data.subscription_code;
      const emailToken = data.email_token;
      const custCode = data.customer?.customer_code;

      if (subCode && custCode) {
        const { data: subRow } = await adminClient
          .from("customer_subscriptions")
          .select("id")
          .eq("paystack_customer_code", custCode)
          .in("status", ["active", "pending"])
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (subRow) {
          await adminClient
            .from("customer_subscriptions")
            .update({
              paystack_subscription_code: subCode,
              paystack_email_token: emailToken || null,
              current_period_end: data.next_payment_date || undefined,
              updated_at: new Date().toISOString(),
            })
            .eq("id", subRow.id);
        }
      }
    } else if (eventType === "subscription.not_renew") {
      const subCode = data.subscription_code;
      if (subCode) {
        await adminClient
          .from("customer_subscriptions")
          .update({
            status: "non_renewing",
            cancel_at_period_end: true,
            cancelled_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("paystack_subscription_code", subCode);
      }
    } else if (eventType === "subscription.disable") {
      const subCode = data.subscription_code;
      if (subCode) {
        await adminClient
          .from("customer_subscriptions")
          .update({
            status: "cancelled",
            cancel_at_period_end: true,
            cancelled_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("paystack_subscription_code", subCode);
      }
    } else if (eventType === "invoice.payment_failed") {
      const subCode = data.subscription?.subscription_code;
      if (subCode) {
        await adminClient
          .from("customer_subscriptions")
          .update({
            status: "attention",
            updated_at: new Date().toISOString(),
          })
          .eq("paystack_subscription_code", subCode);
      }
    } else if (eventType === "charge.failed") {
      if (reference) {
        await adminClient
          .from("purchases")
          .update({ payment_status: "failed" })
          .eq("paystack_reference", reference)
          .eq("payment_status", "pending");

        await adminClient
          .from("credit_purchase_orders")
          .update({ payment_status: "failed", updated_at: new Date().toISOString() })
          .eq("paystack_reference", reference)
          .eq("payment_status", "pending");

        await adminClient
          .from("collection_purchases")
          .update({ payment_status: "failed" })
          .eq("paystack_reference", reference)
          .eq("payment_status", "pending");
      }
    } else if (eventType === "refund.processed") {
      const txRef = data.transaction_reference || reference;
      if (txRef) {
        await adminClient
          .from("purchases")
          .update({ payment_status: "refunded" })
          .eq("paystack_reference", txRef);

        await adminClient
          .from("credit_purchase_orders")
          .update({ payment_status: "refunded", updated_at: new Date().toISOString() })
          .eq("paystack_reference", txRef);
      }
    }

    return new NextResponse("Webhook processed successfully", { status: 200 });
  } catch (err: any) {
    console.error("Paystack webhook processing exception:", err?.message || err);
    return new NextResponse("Internal server error", { status: 500 });
  }
}
