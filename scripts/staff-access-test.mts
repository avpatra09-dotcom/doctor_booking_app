// Proves the DATABASE (Row Level Security + column permissions) protects the
// staff queue, whatever the screens do.
//
// Creates a throwaway user, checks what they can and can't do before and after
// being added to the staff list, then deletes everything it created.
//
// Run:  npm run staff-access-test   (needs .env.local and both SQL files applied)

import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL!;
const secret = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const publishable = process.env.SUPABASE_PUBLISHABLE_KEY!;
if (!url || !secret || !publishable) {
  console.error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / SUPABASE_PUBLISHABLE_KEY in .env.local");
  process.exit(1);
}

const admin = createClient(url, secret, { auth: { persistSession: false } });
const TEST_DATE = "2099-01-05"; // far-future Monday, never a real patient
const email = `access-test-${randomUUID().slice(0, 8)}@example.com`;
const password = randomUUID();

let failures = 0;
function check(label: string, pass: boolean, detail = "") {
  console.log(`${pass ? "PASS" : "FAIL"}  ${label}${detail ? `  (${detail})` : ""}`);
  if (!pass) failures++;
}

let userId: string | undefined;
try {
  // Setup: one test booking and one throwaway user (not staff yet).
  await admin.from("bookings").delete().eq("slot_date", TEST_DATE);
  const { data: booking, error: bErr } = await admin
    .from("bookings")
    .insert({ slot_date: TEST_DATE, slot_time: "10:00", patient_name: "Access Test", phone: "9000000000" })
    .select("id")
    .single();
  if (bErr) throw new Error(`setup booking: ${bErr.message}`);

  const { data: created, error: uErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (uErr) throw new Error(`setup user: ${uErr.message}`);
  userId = created.user.id;

  // 1. Nobody signed in (public key only).
  const anon = createClient(url, publishable, { auth: { persistSession: false } });
  const a = await anon.from("bookings").select("id").eq("slot_date", TEST_DATE);
  check("public (not signed in) sees no bookings", !a.error && a.data?.length === 0, a.error?.message);

  // 2. Signed in, but NOT on the staff list.
  const user = createClient(url, publishable, { auth: { persistSession: false } });
  const { error: sErr } = await user.auth.signInWithPassword({ email, password });
  if (sErr) throw new Error(`sign in: ${sErr.message}`);

  const r1 = await user.from("bookings").select("id").eq("slot_date", TEST_DATE);
  check("signed-in non-staff sees no bookings", !r1.error && r1.data?.length === 0, r1.error?.message);
  const u1 = await user.from("bookings").update({ status: "arrived" }).eq("id", booking.id).select("id");
  check("signed-in non-staff cannot change status", (u1.data?.length ?? 0) === 0, u1.error?.code);

  // 3. Add them to the staff list.
  const { error: stErr } = await admin.from("staff").insert({ email });
  if (stErr) throw new Error(`add staff: ${stErr.message}`);

  const r2 = await user.from("bookings").select("id, patient_name, phone").eq("slot_date", TEST_DATE);
  check("staff can see the booking", !r2.error && r2.data?.length === 1, r2.error?.message);
  const u2 = await user.from("bookings").update({ status: "arrived" }).eq("id", booking.id).select("status");
  check("staff can change status", !u2.error && u2.data?.[0]?.status === "arrived", u2.error?.message);
  const u3 = await user.from("bookings").update({ status: "sleeping" }).eq("id", booking.id);
  check("staff cannot set an unknown status", u3.error?.code === "23514", u3.error?.code);
  const u4 = await user.from("bookings").update({ patient_name: "Changed" }).eq("id", booking.id);
  check("staff cannot edit the patient name", u4.error?.code === "42501", u4.error?.code);
  const u5 = await user.from("bookings").update({ slot_time: "11:00" }).eq("id", booking.id);
  check("staff cannot move the booking time", u5.error?.code === "42501", u5.error?.code);
  const i1 = await user
    .from("bookings")
    .insert({ slot_date: TEST_DATE, slot_time: "11:00", patient_name: "x", phone: "9000000000" });
  check("staff cannot insert bookings directly", i1.error?.code === "42501", i1.error?.code);
  const d1 = await user.from("bookings").delete().eq("id", booking.id);
  check("staff cannot delete bookings", d1.error?.code === "42501", d1.error?.code);
  const s1 = await user.from("staff").select("email");
  check("staff cannot read the staff list", !!s1.error || s1.data?.length === 0, s1.error?.code);
} catch (e) {
  console.error("Test setup failed:", (e as Error).message);
  failures++;
} finally {
  await admin.from("bookings").delete().eq("slot_date", TEST_DATE);
  await admin.from("staff").delete().eq("email", email);
  if (userId) await admin.auth.admin.deleteUser(userId);
  console.log("Cleaned up test booking, staff row and user.");
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
