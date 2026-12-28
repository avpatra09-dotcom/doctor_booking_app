import type { NextRequest } from "next/server";
import { getSupabase } from "@/lib/supabase-server";
import { bookingIcs } from "@/lib/ics";
import { CLINIC_NAME } from "@/lib/clinic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Downloads an .ics file so the patient can add the visit to their phone calendar.
export async function GET(_request: NextRequest, ctx: RouteContext<"/booked/[id]/calendar">) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return new Response("Not found", { status: 404 });

  const { data, error } = await getSupabase()
    .from("bookings")
    .select("slot_date, slot_time")
    .eq("id", id)
    .maybeSingle();
  if (error) return new Response("Could not load booking", { status: 500 });
  if (!data) return new Response("Not found", { status: 404 });

  const ics = bookingIcs({
    id,
    date: data.slot_date,
    time: data.slot_time,
    clinicName: CLINIC_NAME,
    now: new Date(),
  });

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="appointment.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}
