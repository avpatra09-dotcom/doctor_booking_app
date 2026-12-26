// Proves the database stops double booking.
// Fires 10 inserts for the SAME slot at the same moment, straight at Supabase
// (bypassing the app, the way a bug or a malicious client would).
// Expected: exactly 1 succeeds, 9 fail with 23505 (unique violation).
//
// Run:  npm run race-test     (needs .env.local filled in and the SQL applied)

import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });

// A far-future Monday so the test never collides with real patients.
const TEST_DATE = "2099-01-05";
const TEST_TIME = "09:00";
const ATTEMPTS = 10;

await supabase.from("bookings").delete().eq("slot_date", TEST_DATE);

const results = await Promise.all(
  Array.from({ length: ATTEMPTS }, (_, i) =>
    supabase.from("bookings").insert({
      slot_date: TEST_DATE,
      slot_time: TEST_TIME,
      patient_name: `Race test ${i + 1}`,
      phone: "9000000000",
    }),
  ),
);

const ok = results.filter((r) => !r.error).length;
const rejected = results.filter((r) => r.error?.code === "23505").length;
const other = results.filter((r) => r.error && r.error.code !== "23505");

const { count } = await supabase
  .from("bookings")
  .select("id", { count: "exact", head: true })
  .eq("slot_date", TEST_DATE);

await supabase.from("bookings").delete().eq("slot_date", TEST_DATE);

console.log(`Attempts: ${ATTEMPTS}`);
console.log(`Succeeded: ${ok}`);
console.log(`Rejected as already booked (23505): ${rejected}`);
console.log(`Rows saved for that slot: ${count}`);
for (const r of other) console.log(`Unexpected error: ${r.error!.code} ${r.error!.message}`);

if (ok === 1 && rejected === ATTEMPTS - 1 && count === 1) {
  console.log("PASS: only one person got the slot.");
} else {
  console.log("FAIL: double booking protection did not behave as expected.");
  process.exit(1);
}
