"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionSupabase } from "@/lib/supabase-session";
import { AFTER_AUTH_COOKIE } from "@/lib/staff-auth";

export type SignInState = {
  status: "idle" | "invalid" | "wrong-credentials" | "rate-limited" | "error";
  email?: string;
};

export type ResetState = {
  status: "idle" | "invalid" | "sent" | "rate-limited" | "error";
  email?: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readEmail(formData: FormData): string {
  return String(formData.get("email") ?? "").trim().toLowerCase();
}

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = readEmail(formData);
  const password = String(formData.get("password") ?? "");
  if (!EMAIL_RE.test(email) || !password) return { status: "invalid", email };

  const supabase = await getSessionSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.status === 429) return { status: "rate-limited", email };
    // Same message for unknown email and wrong password: don't reveal which.
    if (error.status === 400) return { status: "wrong-credentials", email };
    console.error("staff signIn failed", error.status, error.code);
    return { status: "error", email };
  }
  redirect("/staff"); // the queue page checks the staff list
}

export async function sendPasswordReset(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const email = readEmail(formData);
  if (!EMAIL_RE.test(email) || email.length > 254) return { status: "invalid", email };

  const h = await headers();
  const origin =
    h.get("origin") ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;

  // After the emailed link is exchanged for a session, go to "set a new password".
  (await cookies()).set(AFTER_AUTH_COOKIE, "set-password", {
    httpOnly: true,
    sameSite: "lax",
    secure: origin.startsWith("https://"),
    path: "/staff",
    maxAge: 60 * 60,
  });

  const supabase = await getSessionSupabase();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/staff/auth/callback`,
  });
  if (error) {
    if (error.status === 429) return { status: "rate-limited", email };
    console.error("sendPasswordReset failed", error.status, error.code);
    return { status: "error", email };
  }
  // Same answer whether or not the account exists.
  return { status: "sent", email };
}
