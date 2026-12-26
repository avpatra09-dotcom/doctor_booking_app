import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { getSupabase } from "@/lib/supabase-server";
import {
  checkDate,
  formatDateLong,
  formatDateShort,
  formatTime,
  freeSlots,
  lastBookableDate,
  nextOpenDays,
  todayInClinic,
  type DateCheck,
} from "@/lib/slots";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <>
      <h1 className="text-3xl font-bold">Book an appointment</h1>
      <p className="mt-1 text-slate-700">15-minute visits · Mon–Sat · 9 am to 5 pm</p>
      <Suspense fallback={<LoadingSlots />}>
        <DateAndSlots searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function DateAndSlots({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const params = await searchParams;
  await io(); // read the clock per request, not at build time
  const now = new Date();
  const today = todayInClinic(now);
  const date = typeof params.date === "string" && params.date ? params.date : today;
  const check = checkDate(date, now);

  return (
    <>
      <section aria-labelledby="pick-day" className="mt-6">
        <h2 id="pick-day" className="text-xl font-semibold">
          1. Pick a day
        </h2>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {nextOpenDays(now, 6).map((d) => (
            <Link
              key={d}
              href={`/?date=${d}`}
              aria-current={d === date ? "date" : undefined}
              className={`flex min-h-14 items-center justify-center rounded-xl border-2 px-2 text-center font-semibold ${
                d === date
                  ? "border-blue-700 bg-blue-700 text-white"
                  : "border-slate-300 bg-white text-slate-900 active:bg-slate-100"
              }`}
            >
              {d === today ? "Today" : formatDateShort(d)}
            </Link>
          ))}
        </div>

        {/* Plain GET form: works without JavaScript. */}
        <form action="/" method="get" className="mt-3 flex gap-2">
          <label htmlFor="date" className="sr-only">
            Another date
          </label>
          <input
            id="date"
            name="date"
            type="date"
            min={today}
            max={lastBookableDate(now)}
            defaultValue={check.ok || check.reason === "sunday" ? date : today}
            className="min-h-14 flex-1 rounded-xl border-2 border-slate-300 bg-white px-3 text-lg"
          />
          <button
            type="submit"
            className="min-h-14 rounded-xl border-2 border-slate-900 bg-white px-4 font-semibold active:bg-slate-100"
          >
            Show
          </button>
        </form>
      </section>

      <section aria-labelledby="pick-time" className="mt-8">
        <h2 id="pick-time" className="text-xl font-semibold">
          2. Pick a time
        </h2>
        {check.ok ? (
          <Slots date={date} now={now} />
        ) : (
          <Notice>{dateProblem(check)}</Notice>
        )}
      </section>
    </>
  );
}

async function Slots({ date, now }: { date: string; now: Date }) {
  // Only slot times are read. Names and phone numbers never leave the server.
  const { data, error } = await getSupabase()
    .from("bookings")
    .select("slot_time")
    .eq("slot_date", date);
  if (error) throw new Error(`Could not load slots: ${error.message}`);

  const free = freeSlots(
    date,
    data.map((r) => r.slot_time as string),
    now,
  );

  return (
    <>
      <p className="mt-1 text-slate-700">{formatDateLong(date)}</p>
      {free.length === 0 ? (
        <Notice>No free times left on this day. Please pick another day.</Notice>
      ) : (
        <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {free.map((t) => (
            <li key={t}>
              <Link
                href={`/book?date=${date}&time=${t}`}
                className="flex min-h-14 items-center justify-center rounded-xl border-2 border-blue-700 bg-white text-lg font-semibold text-blue-800 active:bg-blue-50"
              >
                {formatTime(t)}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function dateProblem(check: Exclude<DateCheck, { ok: true }>): string {
  switch (check.reason) {
    case "sunday":
      return "The clinic is closed on Sundays. Please pick another day.";
    case "past":
      return "That day has already passed. Please pick another day.";
    case "too-far":
      return "You can book up to 30 days ahead. Please pick an earlier day.";
    default:
      return "That date doesn't look right. Please pick a day above.";
  }
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="mt-3 rounded-xl bg-amber-50 p-4 text-amber-900 ring-1 ring-amber-300">
      {children}
    </p>
  );
}

function LoadingSlots() {
  return (
    <div aria-busy="true" className="mt-6">
      <p className="text-slate-700">Loading free times…</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className="min-h-14 animate-pulse rounded-xl bg-slate-200" />
        ))}
      </div>
    </div>
  );
}
