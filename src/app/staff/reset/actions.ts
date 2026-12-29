"use server";

import { redirect } from "next/navigation";
import { getSessionSupabase } from "@/lib/supabase-session";

export type VerifyState = { status: "idle" | "expired" | "error" };

// Supabase token hashes are short URL-safe strings; reject anything else early.
const TOKEN_HASH_RE = /^[A-Za-z0-9_-]{10,200}$/;

/**
 * Runs only when the person taps Continue (a POST), never when the link is
 * merely opened, so email scanners and link previews can't use it up.
 */
export async function verifyResetLink(_prev: VerifyState, formData: FormData): Promise<VerifyState> {
  const tokenHash = String(formData.get("token_hash") ?? "");
  const type = String(formData.get("type") ?? "");
  if (!TOKEN_HASH_RE.test(tokenHash) || type !== "recovery") return { status: "expired" };

  // Checks the one-time code and, if valid, signs the person in (session cookie).
  const supabase = await getSessionSupabase();
  const { error } = await supabase.auth.verifyOtp({ type: "recovery", token_hash: tokenHash });
  if (error) {
    if (error.status === 403 || error.status === 400 || error.code === "otp_expired") {
      return { status: "expired" };
    }
    console.error("verifyResetLink failed", error.status, error.code);
    return { status: "error" };
  }
  redirect("/staff/set-password");
}
