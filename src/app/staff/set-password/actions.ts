"use server";

import { redirect } from "next/navigation";
import { getSessionSupabase } from "@/lib/supabase-session";
import { MIN_PASSWORD_LENGTH } from "@/lib/staff-auth";

export type SetPasswordState = {
  status: "idle" | "too-short" | "mismatch" | "weak" | "same" | "signed-out" | "error";
};

export async function setNewPassword(
  _prev: SetPasswordState,
  formData: FormData,
): Promise<SetPasswordState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < MIN_PASSWORD_LENGTH) return { status: "too-short" };
  if (password !== confirm) return { status: "mismatch" };

  const supabase = await getSessionSupabase();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { status: "signed-out" };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "weak_password") return { status: "weak" };
    if (error.code === "same_password") return { status: "same" };
    console.error("setNewPassword failed", error.status, error.code);
    return { status: "error" };
  }
  redirect("/staff");
}
