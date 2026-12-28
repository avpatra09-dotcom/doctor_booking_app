import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { getSupabase } from "@/lib/supabase-server";
import { Steps } from "@/components/steps";
import { CalendarIcon, ClockIcon } from "@/components/icons";
import {
  checkDate,
  formatDateLong,
  formatTime,
  isSlotInPast,
  isValidSlotTime,
} from "@/lib/slots";
import { BookingForm } from "./booking-form";

export const metadata = { title: "Your details" };

export default function BookPage({ searchParams }: PageProps<"/book">) {
  return (
    <>
      <Steps current={2} />
      <h1 className="text-3xl font-bold">Your details</h1>
      <Suspense fallback={<p className="mt-4 text-slate-700">Loading…</p>}>
        <BookContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function BookContent({ searchParams }: Pick<PageProps<"/book">, "searchParams">) {
  const params = await searchParams;
  await io();
  const now = new Date();
  const date = typeof params.date === "string" ? params.date : "";
  const time = typeof params.time === "string" ? params.time : "";

  const valid = checkDate(date, now).ok && isValidSlotTime(time) && !isSlotInPast(date, time, now);
  if (!valid) {
    return <Unavailable date={date} message="That time isn't available. Please pick another." />;
  }

  // Friendly early check. The real guard is the database's unique constraint.
  const { data, error } = await getSupabase()
    .from("bookings")
    .select("id")
    .eq("slot_date", date)
    .eq("slot_time", time)
    .maybeSingle();
  if (error) throw new Error(`Could not check slot: ${error.message}`);
  if (data) {
    return <Unavailable date={date} message="Sorry, that time was just booked. Please pick another." />;
  }

  return (
    <>
      <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
        <div className="space-y-1">
          <p className="flex items-center gap-2 text-slate-700">
            <CalendarIcon className="h-5 w-5 text-blue-700" />
            {formatDateLong(date)}
          </p>
          <p className="flex items-center gap-2 text-2xl font-bold">
            <ClockIcon className="h-5 w-5 text-blue-700" />
            {formatTime(time)}
          </p>
        </div>
        <Link
          href={`/?date=${date}`}
          className="flex min-h-12 min-w-12 items-center justify-center rounded-xl px-3 font-semibold text-blue-800 underline active:bg-slate-100"
        >
          Change
        </Link>
      </div>
      <BookingForm date={date} time={time} />
    </>
  );
}

function Unavailable({ date, message }: { date: string; message: string }) {
  return (
    <div role="alert" className="mt-6 rounded-2xl bg-amber-50 p-4 text-amber-900 ring-1 ring-amber-300">
      <p className="font-semibold">{message}</p>
      <Link
        href={date ? `/?date=${encodeURIComponent(date)}` : "/"}
        className="mt-4 flex min-h-14 items-center justify-center rounded-xl bg-blue-700 px-4 text-lg font-semibold text-white active:bg-blue-800"
      >
        See free times
      </Link>
    </div>
  );
}
