import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { io } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";

export function sessionEnv() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY. See .env.example.",
    );
  }
  return { url, key };
}

/**
 * Supabase client acting AS the signed-in staff member (session in cookies).
 * Uses the publishable key, so the database's Row Level Security decides what
 * this user may see and change.
 */
export async function getSessionSupabase(): Promise<SupabaseClient> {
  // Read cookies first: it marks this as per-request work, so nothing here
  // runs at build time (where env vars may be absent).
  const cookieStore = await cookies();
  // Supabase reads the clock (Date.now) as soon as the client starts, to check
  // the session's expiry. io() tells Next.js that's per-request work.
  await io();
  const { url, key } = sessionEnv();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called while rendering a page, where cookies can't be set.
          // Fine: src/proxy.ts refreshes the session cookie on every /staff request.
        }
      },
    },
  });
}

export type StaffCheck =
  | { status: "signed-out" }
  | { status: "not-staff"; email: string }
  | { status: "staff"; email: string };

/** Who is signed in, and are they on the staff list? */
export async function checkStaff(supabase: SupabaseClient): Promise<StaffCheck> {
  const { data } = await supabase.auth.getClaims();
  const email = data?.claims?.email as string | undefined;
  if (!data?.claims || !email) return { status: "signed-out" };

  const { data: isStaff, error } = await supabase.rpc("is_staff");
  if (error) throw new Error(`Could not check staff list: ${error.message}`);
  return isStaff ? { status: "staff", email } : { status: "not-staff", email };
}
