import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getBaseUrl, sanitizeNextPath } from "@/lib/urls";
import { createCustomerSessionToken, getCustomerSessionCookieConfig } from "@/lib/customer-session";
import { syncCustomerPurchasesAndEntitlements } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const rawNext =
    searchParams.get("next") ||
    request.cookies.get("scenecue_auth_next")?.value ||
    "/account";
  const safeNext = sanitizeNextPath(rawNext, "/account");
  const baseUrl = getBaseUrl(request);
  const redirectTarget = new URL(safeNext, baseUrl);

  if (code) {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
          set(name: string, value: string, options: CookieOptions) {
            cookieStore.set({ name, value, ...options });
          },
          remove(name: string, options: CookieOptions) {
            cookieStore.set({ name, value: "", ...options, maxAge: 0 });
          },
        },
      }
    );

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data?.user?.email) {
      const userEmail = data.user.email.toLowerCase().trim();
      const userId = data.user.id;

      // Automatically recognize and claim all previous guest purchases matching this verified Google email
      await syncCustomerPurchasesAndEntitlements(userId, userEmail);

      // Establish customer session cookie for maximum cross-component compatibility
      const response = NextResponse.redirect(redirectTarget);
      const sessionToken = createCustomerSessionToken(userEmail);
      const cookieConfig = getCustomerSessionCookieConfig(sessionToken);

      response.cookies.set(
        cookieConfig.name,
        cookieConfig.value,
        cookieConfig.options as any
      );

      // Clean up fallback cookie
      response.cookies.delete("scenecue_auth_next");

      return response;
    }

    if (error) {
      console.error("Supabase OAuth code exchange error:", error.message);
    }
  }

  // Redirect to destination or account dashboard
  const fallbackResponse = NextResponse.redirect(redirectTarget);
  fallbackResponse.cookies.delete("scenecue_auth_next");
  return fallbackResponse;
}
