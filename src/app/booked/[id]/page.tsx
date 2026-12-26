import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSupabase } from "@/lib/supabase-server";
import { formatDateLong, formatTime } from "@/lib/slots";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function BookedPage({ params }: PageProps<"/booked/[id]">) {
  return (
    <Suspense fallback={<p className="text-slate-700">Loading your booking…</p>}>
      <Confirmation params={params} />
    </Suspense>
  );
}

async function Confirmation({ params }: Pick<PageProps<"/booked/[id]">, "params">) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const { data, error } = await getSupabase()
    .from("bookings")
    .select("slot_date, slot_time, patient_name")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not load booking: ${error.message}`);
  if (!data) notFound();

  return (
    <>
      <div className="rounded-2xl bg-green-50 p-5 text-green-900 ring-1 ring-green-300">
        <p className="text-4xl" aria-hidden="true">
          ✓
        </p>
        <h1 className="mt-2 text-3xl font-bold">You&apos;re booked</h1>
        <p className="mt-1">Thank you, {data.patient_name}.</p>
      </div>

      <dl className="mt-6 space-y-4 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
        <div>
          <dt className="text-slate-700">Date</dt>
          <dd className="text-xl font-semibold">{formatDateLong(data.slot_date)}</dd>
        </div>
        <div>
          <dt className="text-slate-700">Time</dt>
          <dd className="text-xl font-semibold">{formatTime(data.slot_time)} (15 minutes)</dd>
        </div>
      </dl>

      <p className="mt-6 text-slate-700">Keep this page or take a screenshot for your records.</p>

      <Link
        href="/"
        className="mt-6 flex min-h-14 w-full items-center justify-center rounded-xl border-2 border-slate-300 bg-white px-4 text-lg font-semibold active:bg-slate-100"
      >
        Book another appointment
      </Link>
    </>
  );
}
