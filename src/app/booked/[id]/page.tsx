import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSupabase } from "@/lib/supabase-server";
import { Steps } from "@/components/steps";
import { CalendarIcon, CheckIcon, ClockIcon, DownloadIcon } from "@/components/icons";
import { bookingRef, formatDateLong, formatTime } from "@/lib/slots";

export const metadata = { title: "You're booked" };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function BookedPage({ params }: PageProps<"/booked/[id]">) {
  return (
    <>
      <Steps current={3} />
      <Suspense fallback={<p className="text-slate-700">Loading your booking…</p>}>
        <Confirmation params={params} />
      </Suspense>
    </>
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
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-600 text-white">
          <CheckIcon className="h-7 w-7" />
        </span>
        <h1 className="mt-3 text-3xl font-bold">You&apos;re booked</h1>
        <p className="mt-1">Thank you, {data.patient_name}.</p>
      </div>

      <dl className="mt-6 divide-y divide-slate-200 rounded-2xl bg-white ring-1 ring-slate-200">
        <div className="flex items-center gap-3 p-4">
          <CalendarIcon className="h-6 w-6 shrink-0 text-blue-700" />
          <div>
            <dt className="text-base text-slate-600">Date</dt>
            <dd className="text-xl font-semibold">{formatDateLong(data.slot_date)}</dd>
          </div>
        </div>
        <div className="flex items-center gap-3 p-4">
          <ClockIcon className="h-6 w-6 shrink-0 text-blue-700" />
          <div>
            <dt className="text-base text-slate-600">Time</dt>
            <dd className="text-xl font-semibold">{formatTime(data.slot_time)} (15 minutes)</dd>
          </div>
        </div>
        <div className="flex items-center gap-3 p-4">
          <span className="w-6 shrink-0 text-center text-xl font-bold text-blue-700" aria-hidden="true">
            #
          </span>
          <div>
            <dt className="text-base text-slate-600">Booking reference</dt>
            <dd className="font-mono text-xl font-semibold tracking-wider">{bookingRef(id)}</dd>
          </div>
        </div>
      </dl>

      <a
        href={`/booked/${id}/calendar`}
        download="appointment.ics"
        className="mt-6 flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-lg font-semibold text-white active:bg-blue-800"
      >
        <DownloadIcon className="h-5 w-5" />
        Add to calendar
      </a>

      <p className="mt-4 text-slate-700">Keep this page or take a screenshot for your records.</p>

      <Link
        href="/"
        className="mt-4 flex min-h-14 w-full items-center justify-center rounded-xl border-2 border-slate-300 bg-white px-4 text-lg font-semibold active:bg-slate-100"
      >
        Book another appointment
      </Link>
    </>
  );
}
