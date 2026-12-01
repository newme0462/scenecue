import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";
import { calculateCreditPurchaseQuote } from "@/lib/credits";
import { getValidatedPaystackSecret, paystackRequest } from "@/lib/paystack";
import { createAdminClient } from "@/lib/supabase/admin";
import { getBaseUrl, sanitizeNextPath } from "@/lib/urls";
import { getPricingSettings } from "@/lib/wallet";

export async function POST(req: NextRequest) {
  try {
    const customer = await getCurrentCustomer();
    if (!customer || !customer.id) {
      return NextResponse.json(
        { error: "Please sign in with Google to purchase SceneCue credits.", require_auth: true },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const rawQuantity = Number(body?.quantity);
    const returnPath = sanitizeNextPath(body?.returnPath, "/account?tab=credits");

    const settings = await getPricingSettings();
    const quote = calculateCreditPurchaseQuote(rawQuantity, settings);

    if (!quote.valid) {
      return NextResponse.json({ error: quote.error || "Invalid credit quantity" }, { status: 400 });
    }

    const paystack = getValidatedPaystackSecret();
    if (!paystack.ok) {
      return NextResponse.json({ error: paystack.error }, { status: 500 });
    }

    const baseUrl = getBaseUrl(req);
    const separator = returnPath.includes("?") ? "&" : "?";
    const callbackUrl = `${baseUrl}${returnPath}${separator}credit_payment=verify`;

    const paystackRes = await paystackRequest("/transaction/initialize", {
      method: "POST",
      secret: paystack.secret,
      body: {
        email: customer.email,
        amount: quote.totalKobo,
        currency: "NGN",
        callback_url: callbackUrl,
        metadata: {
          purpose: "credit_purchase",
          user_id: customer.id,
          customer_email: customer.email,
          credits_quantity: quote.quantity,
          unit_price_kobo: quote.unitPriceKobo,
          discount_percent: quote.discountPercent,
          custom_fields: [
            {
              display_name: "Purchase Type",
              variable_name: "purchase_type",
              value: `SceneCue Credits (${quote.quantity})`,
            },
            {
              display_name: "Customer User ID",
              variable_name: "user_id",
              value: customer.id,
            },
          ],
        },
      },
    });

    if (!paystackRes.ok || !paystackRes.data?.authorization_url || !paystackRes.data?.reference) {
      return NextResponse.json(
        { error: paystackRes.message || "Failed to initialize credit purchase with Paystack." },
        { status: 400 }
      );
    }

    const { authorization_url, reference, access_code } = paystackRes.data;

    const admin = createAdminClient();
    if (admin) {
      await admin.from("credit_purchase_orders").insert({
        user_id: customer.id,
        buyer_email: customer.email,
        credits_quantity: quote.quantity,
        unit_price_kobo: quote.unitPriceKobo,
        discount_percent: quote.discountPercent,
        amount_kobo: quote.totalKobo,
        currency: "NGN",
        paystack_reference: reference,
        payment_status: "pending",
      });
    }

    return NextResponse.json({
      success: true,
      authorization_url,
      reference,
      access_code,
      quote,
    });
  } catch (err: any) {
    console.error("Credit purchase initialize error:", err);
    return NextResponse.json(
      { error: err?.message || "Internal server error during credit checkout initialization" },
      { status: 500 }
    );
  }
}
