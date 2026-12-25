import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase";

export type OperatorRole = "admin" | "commander" | "rescuer" | "viewer";

export interface AuthCheckResult {
  ok: boolean;
  mode: "supabase-jwt" | "demo-mode" | "denied";
  userId?: string;
  email?: string;
  role?: OperatorRole;
  reason?: string;
}

/**
 * Verifies an operator API request using Supabase Auth Bearer JWT + RBAC role lookup
 * in `public.profiles`.
 *
 * When Supabase is NOT configured yet (zero-config local/hackathon demo preview),
 * returns `mode: "demo-mode"` unless `STRICT_API_AUTH=true` is explicitly set.
 */
export async function requireOperatorAuth(
  request: Request,
  allowedRoles: OperatorRole[] = ["admin", "commander", "rescuer"]
): Promise<AuthCheckResult> {
  const strictAuth = process.env.STRICT_API_AUTH === "true";

  if (!isSupabaseConfigured()) {
    if (strictAuth) {
      return { ok: false, mode: "denied", reason: "Auth backend not configured (STRICT_API_AUTH=true)." };
    }
    return {
      ok: true,
      mode: "demo-mode",
      role: "commander",
      email: "demo-commander@resqmesh.local",
    };
  }

  const authHeader = request.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;

  if (!token) {
    // Allow explicit demo preview mode when Supabase is connected ONLY if opt-in flag is set
    if (process.env.ALLOW_UNAUTH_DEMO_MUTATIONS === "true" && !strictAuth) {
      return { ok: true, mode: "demo-mode", role: "commander" };
    }
    return { ok: false, mode: "denied", reason: "Missing Authorization Bearer token." };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return { ok: false, mode: "denied", reason: "Supabase environment variables missing." };
  }

  const client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const { data: userData, error: userError } = await client.auth.getUser(token);
  if (userError || !userData.user) {
    return { ok: false, mode: "denied", reason: "Invalid or expired access token." };
  }

  const { data: profile } = await client
    .from("profiles")
    .select("role")
    .eq("id", userData.user.id)
    .maybeSingle();

  const role = (profile?.role as OperatorRole | undefined) ?? "viewer";
  if (!allowedRoles.includes(role)) {
    return {
      ok: false,
      mode: "denied",
      userId: userData.user.id,
      email: userData.user.email,
      role,
      reason: `Role '${role}' lacks permission for this action.`,
    };
  }

  return {
    ok: true,
    mode: "supabase-jwt",
    userId: userData.user.id,
    email: userData.user.email,
    role,
  };
}
