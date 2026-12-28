import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { getSupabase } from "@/lib/supabase-server";
import { Steps } from "@/components/steps";
import { CalendarIcon, SunIcon, SunsetIcon } from "@/components/icons";
import {
  checkDate,
  dayParts,
  formatDateLong,
  formatTime,
  freeSlots,
  groupSlots,
  lastBookableDate,
  nextOpenDays,
  todayInClinic,
  type DateCheck,
} from "@/lib/slots";

const DAYS_IN_STRIP = 14;

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <>
      <Steps current={1} />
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
  const days = nextOpenDays(now, DAYS_IN_STRIP);

  return (
    <>
      <section aria-labelledby="pick-day" className="mt-6">
        <h2 id="pick-day" className="text-xl font-semibold">
          Pick a day
        </h2>

        {/* Sideways-scrolling strip of open days. */}
        <ul className="-mx-4 mt-3 flex snap-x gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
          {days.map((d) => {
            const p = dayParts(d);
            const selected = d === date;
            return (
              <li key={d} className="snap-start">
                <Link
                  href={`/?date=${d}`}
                  aria-current={selected ? "date" : undefined}
                  aria-label={`${d === today ? "Today, " : ""}${formatDateLong(d)}`}
                  className={`flex h-20 w-[4.5rem] flex-col items-center justify-center rounded-2xl border-2 ${
                    selected
                      ? "border-blue-700 bg-blue-700 text-white shadow-md"
                      : "border-slate-200 bg-white text-slate-900 active:bg-slate-100"
                  }`}
                >
                  <span className={`text-base font-semibold ${selected ? "text-blue-100" : "text-slate-600"}`}>
                    {d === today ? "Today" : p.weekday}
                  </span>
                  <span className="text-2xl leading-tight font-bold">{p.day}</span>
                  <span className={`text-base ${selected ? "text-blue-100" : "text-slate-600"}`}>{p.month}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Full calendar for later dates. Works without JavaScript. */}
        <details className="mt-2 rounded-2xl bg-white ring-1 ring-slate-200">
          <summary className="flex min-h-12 cursor-pointer items-center gap-2 px-4 font-semibold text-blue-800">
            <CalendarIcon className="h-5 w-5" />
            More dates
          </summary>
          <form action="/" method="get" className="flex gap-2 px-4 pb-4">
            <label htmlFor="date" className="sr-only">
              Choose a date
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
              className="min-h-14 rounded-xl bg-blue-700 px-5 font-semibold text-white active:bg-blue-800"
            >
              Show
            </button>
          </form>
        </details>
      </section>

      <section aria-labelledby="pick-time" className="mt-8">
        <h2 id="pick-time" className="text-xl font-semibold">
          Pick a time
        </h2>
        <p className="mt-1 text-slate-700">{check.ok ? formatDateLong(date) : null}</p>
        {check.ok ? <Slots date={date} now={now} /> : <Notice>{dateProblem(check)}</Notice>}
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
  if (free.length === 0) {
    return <Notice>No free times left on this day. Please pick another day.</Notice>;
  }

  const { morning, afternoon } = groupSlots(free);
  return (
    <div className="mt-4 space-y-6">
      <SlotGroup title="Morning" icon={<SunIcon className="h-5 w-5 text-amber-600" />} date={date} times={morning} />
      <SlotGroup
        title="Afternoon"
        icon={<SunsetIcon className="h-5 w-5 text-orange-600" />}
        date={date}
        times={afternoon}
      />
    </div>
  );
}

function SlotGroup({
  title,
  icon,
  date,
  times,
}: {
  title: string;
  icon: React.ReactNode;
  date: string;
  times: string[];
}) {
  return (
    <div>
      <h3 className="flex items-center gap-2 text-lg font-semibold">
        {icon}
        {title}
        <span className="text-base font-normal text-slate-600">· {times.length} free</span>
      </h3>
      {times.length === 0 ? (
        <p className="mt-2 text-slate-600">All booked.</p>
      ) : (
        <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {times.map((t) => (
            <li key={t}>
              <Link
                href={`/book?date=${date}&time=${t}`}
                className="flex min-h-14 items-center justify-center rounded-xl border-2 border-blue-200 bg-white text-lg font-semibold text-blue-800 active:border-blue-700 active:bg-blue-50"
              >
                {formatTime(t)}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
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
    <p role="status" className="mt-3 rounded-2xl bg-amber-50 p-4 text-amber-900 ring-1 ring-amber-300">
      {children}
    </p>
  );
}

function LoadingSlots() {
  return (
    <div aria-busy="true" className="mt-6">
      <p className="text-slate-700">Loading free times…</p>
      <div className="mt-3 flex gap-2 overflow-hidden">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-20 w-[4.5rem] shrink-0 animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
      <div className="mt-8 grid grid-cols-3 gap-2">
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className="min-h-14 animate-pulse rounded-xl bg-slate-200" />
        ))}
      </div>
    </div>
  );
}
