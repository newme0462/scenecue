import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error || !data.user) {
      return NextResponse.json({ error: error?.message || "Invalid login credentials" }, { status: 401 });
    }

    // Verify admin privileges
    const adminEmailsEnv = process.env.ADMIN_EMAILS || "";
    const adminEmails = adminEmailsEnv
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);

    const userEmail = data.user.email?.toLowerCase() || "";
    const isExplicitAdmin = adminEmails.includes(userEmail);
    const hasAdminRole = data.user.app_metadata?.role === "admin" || data.user.user_metadata?.role === "admin";

    // If admin emails are configured and this user is not in the list, forbid
    if (adminEmails.length > 0 && !isExplicitAdmin && !hasAdminRole) {
      await supabase.auth.signOut();
      return NextResponse.json({ error: "Access denied: Account is not an authorized administrator." }, { status: 403 });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: data.user.id,
        email: data.user.email,
      },
    });
  } catch (err: any) {
    console.error("Login error:", err);
    return NextResponse.json({ error: err?.message || "Internal server error" }, { status: 500 });
  }
}
