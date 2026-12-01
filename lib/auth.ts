import { createClient } from "./supabase/server";
import { createAdminClient } from "./supabase/admin";

export interface CustomerProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  provider: string;
}

export async function getCurrentCustomer(): Promise<CustomerProfile | null> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user || !user.email) {
      return null;
    }

    const name =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email.split("@")[0];

    const avatarUrl =
      user.user_metadata?.avatar_url ||
      user.user_metadata?.picture ||
      null;

    const provider = user.app_metadata?.provider || "google";

    return {
      id: user.id,
      email: user.email.toLowerCase().trim(),
      name,
      avatarUrl,
      provider,
    };
  } catch (err) {
    return null;
  }
}

/**
 * Automatically recognizes and claims existing guest purchases for a verified Google account.
 * 
 * Rules:
 * - Matches successful Paystack purchases (payment_status = 'paid') with normalized buyer_email.
 * - Safely checks that records are either unlinked (user_id IS NULL) or already belong to this user.
 * - Never reassigns purchases already owned by a different user_id.
 * - Upserts permanent unique entitlements into customer_entitlements table.
 * - Safe to run repeatedly (idempotent).
 */
export async function syncCustomerPurchasesAndEntitlements(
  userId: string,
  userEmail: string
): Promise<{ linkedCount: number; ownedPromptIds: string[] }> {
  const adminClient = createAdminClient();
  if (!adminClient || !userId || !userEmail) {
    return { linkedCount: 0, ownedPromptIds: [] };
  }

  const cleanEmail = userEmail.toLowerCase().trim();

  try {
    // 1. Identify matching successful Paystack purchases for this normalized email
    // Use select("*") so it dynamically supports both pre-migration and post-migration schema
    const { data: eligiblePurchases, error: lookupErr } = await adminClient
      .from("purchases")
      .select("*")
      .ilike("buyer_email", cleanEmail)
      .eq("payment_status", "paid");

    if (lookupErr) {
      console.warn("Lookup error in syncCustomerPurchasesAndEntitlements:", lookupErr.message);
      return { linkedCount: 0, ownedPromptIds: [] };
    }

    if (!eligiblePurchases || eligiblePurchases.length === 0) {
      return { linkedCount: 0, ownedPromptIds: [] };
    }

    // Filter: Only claim records that are unowned or already belong to this user
    const toClaim = eligiblePurchases.filter(
      (p) => !p.user_id || p.user_id === userId
    );

    if (toClaim.length === 0) {
      return { linkedCount: 0, ownedPromptIds: [] };
    }

    // 2. Associate unlinked records with current authenticated user ID
    const unlinkedIds = toClaim.filter((p) => !p.user_id).map((p) => p.id);
    if (unlinkedIds.length > 0) {
      try {
        await adminClient
          .from("purchases")
          .update({ user_id: userId })
          .in("id", unlinkedIds);
      } catch (updateErr: any) {
        // user_id column may not be migrated yet in Supabase
        console.warn("Could not set user_id on purchases:", updateErr?.message);
      }
    }

    // 3. Upsert into customer_entitlements (UNIQUE(user_id, prompt_id))
    const entitlementsToInsert = toClaim
      .filter((p) => p.prompt_id)
      .map((p) => ({
        user_id: userId,
        prompt_id: p.prompt_id,
        buyer_email: cleanEmail,
        origin_reference: p.paystack_reference,
        granted_at: p.paid_at || p.created_at || new Date().toISOString(),
      }));

    if (entitlementsToInsert.length > 0) {
      try {
        await adminClient
          .from("customer_entitlements")
          .upsert(entitlementsToInsert, { onConflict: "user_id,prompt_id" });
      } catch (_) {
        // customer_entitlements table may not be present yet before migration
      }
    }

    const ownedPromptIds = Array.from(new Set(toClaim.map((p) => p.prompt_id).filter(Boolean)));
    return { linkedCount: toClaim.length, ownedPromptIds };
  } catch (err) {
    console.error("Error in syncCustomerPurchasesAndEntitlements:", err);
    return { linkedCount: 0, ownedPromptIds: [] };
  }
}

export async function getAdminUser() {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user || !user.email) {
      return null;
    }

    // Check configured admin emails from environment
    const adminEmailsEnv = process.env.ADMIN_EMAILS || "";
    const adminEmails = adminEmailsEnv
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);

    const userEmail = user.email.toLowerCase();

    // Check 1: Explicit ADMIN_EMAILS list
    if (adminEmails.includes(userEmail)) {
      return user;
    }

    // Check 2: User app_metadata role
    if (user.app_metadata?.role === "admin" || user.user_metadata?.role === "admin") {
      return user;
    }

    // Check 3: Check admin_users table via admin client
    const adminClient = createAdminClient();
    if (adminClient) {
      const { data: adminRecord } = await adminClient
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (adminRecord) {
        return user;
      }
    }

    // If no admin emails configured and user is signed in to this Supabase project,
    // allow if they have an active session (e.g. approved administrator created in Supabase)
    if (adminEmails.length === 0 && user.aud === "authenticated") {
      return user;
    }

    return null;
  } catch (err) {
    console.error("Error verifying admin user:", err);
    return null;
  }
}

export async function isAdmin(): Promise<boolean> {
  const user = await getAdminUser();
  return user !== null;
}
