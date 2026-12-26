"use server";

import { headers } from "next/headers";
import { getSessionSupabase } from "@/lib/supabase-session";

export type LoginState = {
  status: "idle" | "sent" | "invalid" | "rate-limited" | "error";
  email?: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function sendLoginLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) return { status: "invalid", email };

  const h = await headers();
  const origin =
    h.get("origin") ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;

  const supabase = await getSessionSupabase();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: false, // only accounts you created in Supabase can sign in
      emailRedirectTo: `${origin}/staff/auth/callback`,
    },
  });

  if (error) {
    if (error.status === 429) return { status: "rate-limited", email };
    // Unknown emails also land here ("Signups not allowed"). Show the same
    // message as success, so the page doesn't reveal who is on the staff list.
    if (error.status !== 400 && error.status !== 422) {
      console.error("sendLoginLink failed", error.status, error.code);
      return { status: "error", email };
    }
  }
  return { status: "sent", email };
}
