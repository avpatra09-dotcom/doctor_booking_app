"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { getSessionSupabase } from "@/lib/supabase-session";
import { todayInClinic } from "@/lib/slots";

const STATUSES = ["booked", "arrived", "done", "no_show"] as const;
type Status = (typeof STATUSES)[number];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function setStatus(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as Status;
  if (!UUID_RE.test(id) || !STATUSES.includes(status)) return;

  // Runs as the signed-in user: the database only allows this for staff,
  // and only on the status columns.
  const supabase = await getSessionSupabase();
  const { error } = await supabase
    .from("bookings")
    .update({ status, status_updated_at: new Date().toISOString() })
    .eq("id", id)
    // No marking future appointments: only today or earlier (clinic time).
    .lte("slot_date", todayInClinic(new Date()));
  if (error) console.error("setStatus failed", error.code, error.message);

  refresh();
}

export async function signOut(): Promise<void> {
  const supabase = await getSessionSupabase();
  await supabase.auth.signOut();
  redirect("/staff/login");
}
