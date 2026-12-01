import { NextRequest, NextResponse } from "next/server";
import { getPromptBySlug } from "@/lib/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { getBaseUrl } from "@/lib/urls";
import { getCurrentCustomer, syncCustomerPurchasesAndEntitlements } from "@/lib/auth";
import { getUserActiveSubscription } from "@/lib/wallet";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { slug } = body;

    if (!slug || typeof slug !== "string") {
      return NextResponse.json(
        { error: "Prompt slug is required" },
        { status: 400 }
      );
    }

    // 1. Enforce Google Account Authentication
    // Customers must sign in with Google before purchasing premium prompts.
    const customer = await getCurrentCustomer();
    if (!customer || !customer.id) {
      return NextResponse.json(
        {
          error: "Please sign in with your Google account before purchasing premium prompts.",
          require_auth: true,
        },
        { status: 401 }
      );
    }

    // Use verified Google account email from server session (never trust client-supplied email)
    const cleanEmail = customer.email.toLowerCase().trim();

    // 2. Automatically sync and recognize any previous guest purchases for this Google account
    await syncCustomerPurchasesAndEntitlements(customer.id, cleanEmail);

    // 2. Fetch prompt from database (trusted server-side price)
    const prompt = await getPromptBySlug(slug.trim());
    if (!prompt) {
      return NextResponse.json({ error: "Prompt not found" }, { status: 404 });
    }

    if (prompt.is_free) {
      return NextResponse.json(
        { error: "This prompt is free. Please download it directly without payment." },
        { status: 400 }
      );
    }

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

    if (!prompt.price_kobo || prompt.price_kobo <= 0) {
      return NextResponse.json(
        { error: "This prompt has invalid pricing configured." },
        { status: 400 }
      );
    }

    // 3. SERVER-SIDE OWNERSHIP & DUPLICATE PREVENTION
    // Check whether this user_id or buyer_email already owns this prompt
    const adminClient = createAdminClient();
    if (adminClient && prompt.id) {
      // Check customer_entitlements first (if table exists)
      try {
        const { data: existingEntitlements } = await adminClient
          .from("customer_entitlements")
          .select("id")
          .eq("prompt_id", prompt.id)
          .or(`user_id.eq.${customer.id},buyer_email.eq.${cleanEmail}`)
          .limit(1);

        if (existingEntitlements && existingEntitlements.length > 0) {
          return NextResponse.json(
            {
              already_owned: true,
              error:
                "You already own this prompt! You do not need to pay again. Please open your prompt from your library.",
            },
            { status: 409 }
          );
        }
      } catch (_) {
        // Table may not exist yet before migration; fallback to purchases
      }

      // Check purchases table by user_id or buyer_email
      try {
        const { data: existingPurchases } = await adminClient
          .from("purchases")
          .select("id, payment_status, paystack_reference, user_id, buyer_email")
          .eq("prompt_id", prompt.id)
          .or(`user_id.eq.${customer.id},buyer_email.eq.${cleanEmail}`)
          .eq("payment_status", "paid")
          .limit(1);

        if (existingPurchases && existingPurchases.length > 0) {
          return NextResponse.json(
            {
              already_owned: true,
              error:
                "You already own this prompt! You do not need to pay again. Please open your prompt from your library.",
            },
            { status: 409 }
          );
        }
      } catch (checkErr) {
        // If user_id column doesn't exist yet, fallback to querying by buyer_email
        const { data: emailPurchases } = await adminClient
          .from("purchases")
          .select("id, payment_status, paystack_reference")
          .eq("prompt_id", prompt.id)
          .eq("buyer_email", cleanEmail)
          .eq("payment_status", "paid")
          .limit(1);

        if (emailPurchases && emailPurchases.length > 0) {
          return NextResponse.json(
            {
              already_owned: true,
              error:
                "You already own this prompt! You do not need to pay again. Please open your prompt from your library.",
            },
            { status: 409 }
          );
        }
      }
    }

    // 4. Validate Paystack Secret Key configuration (Supports both sk_live_ and sk_test_)
    const paystackSecret = process.env.PAYSTACK_SECRET_KEY?.trim();
    if (!paystackSecret || paystackSecret === "sk_test_xxx" || paystackSecret.includes("your_secret_key")) {
      return NextResponse.json(
        {
          error:
            "Paystack Secret Key is not configured on the server. Please set PAYSTACK_SECRET_KEY in your environment variables.",
        },
        { status: 500 }
      );
    }

    if (paystackSecret.startsWith("pk_")) {
      return NextResponse.json(
        {
          error:
            "Configuration error: PAYSTACK_SECRET_KEY is currently set to a public key (starting with pk_). It must be your Paystack Secret Key (starting with sk_live_ or sk_test_).",
        },
        { status: 500 }
      );
    }

    if (!paystackSecret.startsWith("sk_live_") && !paystackSecret.startsWith("sk_test_")) {
      return NextResponse.json(
        {
          error:
            "Configuration error: PAYSTACK_SECRET_KEY format unrecognized. It must start with either 'sk_live_' (for live payments) or 'sk_test_' (for test mode).",
        },
        { status: 500 }
      );
    }

    // 5. Resolve production base URL and callback URL
    const baseUrl = getBaseUrl(req);
    const callbackUrl = `${baseUrl}/prompts/${encodeURIComponent(prompt.slug)}?payment=verify`;

    // 6. Initialize transaction via Paystack official API
    const paystackPayload = {
      email: cleanEmail,
      amount: prompt.price_kobo,
      currency: "NGN",
      callback_url: callbackUrl,
      metadata: {
        prompt_slug: prompt.slug,
        prompt_id: prompt.id || null,
        prompt_title: prompt.title,
        customer_email: cleanEmail,
        user_id: customer.id,
        user_name: customer.name,
        custom_fields: [
          {
            display_name: "Prompt Title",
            variable_name: "prompt_title",
            value: prompt.title,
          },
          {
            display_name: "Customer User ID",
            variable_name: "user_id",
            value: customer.id,
          },
          {
            display_name: "Category",
            variable_name: "category",
            value: prompt.category || "AI Animation",
          },
          {
            display_name: "AI Model",
            variable_name: "model_name",
            value: prompt.model_name || "Seedance 2.5",
          },
        ],
      },
    };

    const paystackRes = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${paystackSecret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(paystackPayload),
    });

    const paystackData = await paystackRes.json().catch(() => ({}));

    if (!paystackRes.ok || !paystackData.status) {
      console.error("Paystack initialization failed:", paystackData.message || paystackData);
      return NextResponse.json(
        { error: paystackData.message || "Failed to initialize Paystack checkout. Please try again." },
        { status: 400 }
      );
    }

    const { authorization_url, reference, access_code } = paystackData.data || {};

    if (!authorization_url || !reference) {
      return NextResponse.json(
        { error: "Paystack did not return a valid checkout URL or transaction reference." },
        { status: 502 }
      );
    }

    // 7. Safely persist pending purchase record in Supabase with user_id
    if (adminClient) {
      try {
        // Try inserting with user_id
        await adminClient.from("purchases").insert({
          prompt_id: prompt.id,
          buyer_email: cleanEmail,
          user_id: customer.id,
          paystack_reference: reference,
          amount_kobo: prompt.price_kobo,
          currency: "NGN",
          payment_status: "pending",
          checkout_token_hash: `pending_${reference}`,
        });
      } catch (dbErr: any) {
        // Fallback without user_id if column not migrated yet
        try {
          await adminClient.from("purchases").insert({
            prompt_id: prompt.id,
            buyer_email: cleanEmail,
            paystack_reference: reference,
            amount_kobo: prompt.price_kobo,
            currency: "NGN",
            payment_status: "pending",
            checkout_token_hash: `pending_${reference}`,
          });
        } catch (_) {}
      }
    }

    return NextResponse.json({
      success: true,
      authorization_url,
      reference,
      access_code,
    });
  } catch (err: any) {
    console.error("Paystack checkout init exception:", err?.message || err);
    return NextResponse.json(
      { error: err?.message || "Internal server error during payment initialization" },
      { status: 500 }
    );
  }
}
