import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { checkStaff, getSessionSupabase } from "@/lib/supabase-session";
import {
  dayParts,
  formatClockInClinic,
  formatDateLong,
  formatTime,
  isSlotInPast,
  isValidDate,
  nextOpenDay,
  previousOpenDay,
  todayInClinic,
} from "@/lib/slots";
import { CalendarIcon, ChevronLeftIcon, LogOutIcon, PhoneIcon } from "@/components/icons";
import { setStatus, signOut } from "./actions";
import { AutoRefresh } from "./auto-refresh";

export const metadata: Metadata = { title: "Staff queue", robots: { index: false } };

type Status = "booked" | "arrived" | "done" | "no_show";
type Row = { id: string; slot_time: string; patient_name: string; phone: string; status: Status };
type DayKind = "past" | "today" | "future";

const LABEL: Record<Status, string> = {
  booked: "Booked",
  arrived: "Arrived",
  done: "Done",
  no_show: "No-show",
};

// One colour per status, used for chips, badges and active buttons.
const CHIP: Record<Status, string> = {
  booked: "bg-slate-100 text-slate-900 ring-slate-300",
  arrived: "bg-blue-50 text-blue-900 ring-blue-300",
  done: "bg-green-50 text-green-900 ring-green-300",
  no_show: "bg-red-50 text-red-900 ring-red-300",
};
const ACTIVE_BUTTON: Record<Exclude<Status, "booked">, string> = {
  arrived: "border-blue-700 bg-blue-700 text-white",
  done: "border-green-700 bg-green-700 text-white",
  no_show: "border-red-700 bg-red-700 text-white",
};
const IDLE_BUTTON: Record<Exclude<Status, "booked">, string> = {
  arrived: "border-blue-300 bg-white text-blue-900 active:bg-blue-50",
  done: "border-green-300 bg-white text-green-900 active:bg-green-50",
  no_show: "border-red-300 bg-white text-red-900 active:bg-red-50",
};

export default function StaffPage({ searchParams }: PageProps<"/staff">) {
  return (
    <Suspense fallback={<p className="text-slate-700">Loading the queue…</p>}>
      <Queue searchParams={searchParams} />
    </Suspense>
  );
}

async function Queue({ searchParams }: Pick<PageProps<"/staff">, "searchParams">) {
  const supabase = await getSessionSupabase();
  const who = await checkStaff(supabase);
  if (who.status === "signed-out") redirect("/staff/login");
  if (who.status === "not-staff") {
    return (
      <div role="alert" className="rounded-2xl bg-amber-50 p-5 text-amber-900 ring-1 ring-amber-300">
        <h1 className="text-2xl font-bold">Not on the staff list</h1>
        <p className="mt-2">
          You&apos;re signed in as {who.email}, but this email isn&apos;t on the staff list. Ask the
          clinic admin to add it.
        </p>
        <SignOutButton wide />
      </div>
    );
  }

  const params = await searchParams;
  await io();
  const now = new Date();
  const today = todayInClinic(now);
  // ?date=YYYY-MM-DD chooses the day; anything missing or malformed means today.
  const date = typeof params.date === "string" && isValidDate(params.date) ? params.date : today;
  const kind: DayKind = date === today ? "today" : date < today ? "past" : "future";

  // Runs as the signed-in staff member; Row Level Security allows it.
  const { data, error } = await supabase
    .from("bookings")
    .select("id, slot_time, patient_name, phone, status")
    .eq("slot_date", date)
    .order("slot_time");
  if (error) throw new Error(`Could not load queue: ${error.message}`);
  const rows = data as Row[];

  const count = (s: Status) => rows.filter((r) => r.status === s).length;
  const unmarked = (r: Row) =>
    r.status === "booked" && (kind === "past" || (kind === "today" && isSlotInPast(date, r.slot_time.slice(0, 5), now)));
  // Next patient (today only): first booking still "Booked" whose time hasn't passed.
  const nextId =
    kind === "today" ? rows.find((r) => r.status === "booked" && !unmarked(r))?.id : undefined;

  return (
    <>
      {kind === "today" && <AutoRefresh seconds={30} />}

      {/* Pinned header: stays visible while scrolling the list. */}
      <header className="sticky top-0 z-10 -mx-4 border-b border-slate-200 bg-slate-50/95 px-4 pt-2 pb-3 backdrop-blur">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{kind === "today" ? "Today's queue" : "Queue"}</h1>
            <p className="text-base text-slate-700">
              {formatDateLong(date)}
              {kind === "today" && <> · Updated {formatClockInClinic(now)}</>}
            </p>
          </div>
          <SignOutButton />
        </div>

        <DateBar date={date} today={today} />

        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Summary">
          <Chip status="booked" label={`${rows.length} total`} />
          {kind !== "future" && (
            <>
              <Chip status="arrived" label={`${count("arrived")} arrived`} />
              <Chip status="done" label={`${count("done")} done`} />
              <Chip status="no_show" label={`${count("no_show")} no-show`} />
            </>
          )}
        </ul>
      </header>

      {kind === "future" && rows.length > 0 && (
        <p className="mt-4 text-base text-slate-700">Upcoming day: statuses can be set on the day.</p>
      )}

      {rows.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-white p-5 text-slate-700 ring-1 ring-slate-200">
          {kind === "today"
            ? "No bookings today yet. New bookings appear here automatically."
            : kind === "past"
              ? "No bookings on this day."
              : "No bookings yet for this day."}
        </p>
      ) : (
        <ol className="mt-4 space-y-3">
          {rows.map((r) => {
            const isNext = r.id === nextId;
            const missed = unmarked(r);
            return (
              <li
                key={r.id}
                className={`rounded-2xl bg-white p-3 ${
                  isNext ? "ring-4 ring-blue-600" : "ring-1 ring-slate-200"
                } ${missed ? "opacity-70" : ""}`}
              >
                {isNext && (
                  <p className="mb-1 inline-block rounded-full bg-blue-700 px-3 py-0.5 text-base font-semibold text-white">
                    Next patient
                  </p>
                )}
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 text-lg">
                    <span className="font-bold">{formatTime(r.slot_time)}</span>
                    <span className="mx-2 text-slate-400">·</span>
                    <span className="font-semibold break-words">{r.patient_name}</span>
                  </p>
                  <span className={`shrink-0 rounded-full px-3 py-0.5 text-base font-semibold ring-1 ${CHIP[r.status]}`}>
                    {missed ? "Not marked" : LABEL[r.status]}
                  </span>
                </div>
                <a
                  href={`tel:${r.phone}`}
                  className="inline-flex min-h-12 items-center gap-2 text-lg font-semibold text-blue-800"
                >
                  <PhoneIcon className="h-5 w-5" />
                  {r.phone}
                </a>

                {kind !== "future" && (
                  <form action={setStatus} className="mt-1 grid grid-cols-3 gap-2">
                    <input type="hidden" name="id" value={r.id} />
                    {(["arrived", "done", "no_show"] as const).map((s) => (
                      <button
                        key={s}
                        type="submit"
                        name="status"
                        value={s}
                        aria-pressed={r.status === s}
                        className={`min-h-12 rounded-xl border-2 px-1 text-base font-semibold ${
                          r.status === s ? ACTIVE_BUTTON[s] : IDLE_BUTTON[s]
                        }`}
                      >
                        {LABEL[s]}
                      </button>
                    ))}
                    {r.status !== "booked" && (
                      <button
                        type="submit"
                        name="status"
                        value="booked"
                        className="col-span-3 min-h-12 rounded-xl text-base font-semibold text-slate-700 underline active:bg-slate-100"
                      >
                        Undo (back to Booked)
                      </button>
                    )}
                  </form>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <p className="mt-8 text-base text-slate-600">Signed in as {who.email}</p>
      <Link
        href="/staff/set-password"
        className="mt-2 inline-flex min-h-12 items-center font-semibold text-blue-800 underline"
      >
        Change password
      </Link>
    </>
  );
}

/** ◀ Previous day · date · Next day ▶, plus Today and a calendar picker. */
function DateBar({ date, today }: { date: string; today: string }) {
  const prev = previousOpenDay(date);
  const next = nextOpenDay(date);
  const p = dayParts(date);
  const navButton =
    "flex min-h-12 min-w-12 items-center justify-center gap-1 rounded-xl border-2 border-slate-300 bg-white px-3 font-semibold text-slate-900 active:bg-slate-100";

  return (
    <nav aria-label="Choose day" className="mt-3">
      <div className="flex items-center gap-2">
        <Link href={`/staff?date=${prev}`} className={navButton} aria-label={`Previous day, ${formatDateLong(prev)}`}>
          <ChevronLeftIcon className="h-5 w-5" />
          <span>Prev</span>
        </Link>
        <p className="flex-1 text-center text-lg font-bold" aria-live="polite">
          {date === today ? "Today" : `${p.weekday} ${p.day} ${p.month}`}
        </p>
        <Link href={`/staff?date=${next}`} className={navButton} aria-label={`Next day, ${formatDateLong(next)}`}>
          <span>Next</span>
          <ChevronLeftIcon className="h-5 w-5 rotate-180" />
        </Link>
      </div>

      <div className="mt-2 flex gap-2">
        {date !== today && (
          <Link
            href="/staff"
            className="flex min-h-12 items-center justify-center rounded-xl bg-blue-700 px-4 font-semibold text-white active:bg-blue-800"
          >
            Today
          </Link>
        )}
        {/* Calendar jump. Plain GET form: works without JavaScript. */}
        <form action="/staff" method="get" className="flex flex-1 gap-2">
          <label htmlFor="staff-date" className="sr-only">
            Pick a date
          </label>
          <input
            id="staff-date"
            name="date"
            type="date"
            defaultValue={date}
            className="min-h-12 min-w-0 flex-1 rounded-xl border-2 border-slate-300 bg-white px-2 text-base"
          />
          <button
            type="submit"
            aria-label="Show this date"
            className="flex min-h-12 min-w-12 items-center justify-center rounded-xl border-2 border-slate-300 bg-white px-3 font-semibold active:bg-slate-100"
          >
            <CalendarIcon className="h-5 w-5" />
            <span className="ml-1">Go</span>
          </button>
        </form>
      </div>
    </nav>
  );
}

function Chip({ status, label }: { status: Status; label: string }) {
  return <li className={`rounded-full px-3 py-1 text-base font-semibold ring-1 ${CHIP[status]}`}>{label}</li>;
}

function SignOutButton({ wide = false }: { wide?: boolean }) {
  return (
    <form action={signOut} className={wide ? "mt-4" : ""}>
      <button
        type="submit"
        aria-label="Sign out"
        className={`flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-xl border-2 border-slate-300 bg-white px-3 font-semibold text-slate-900 active:bg-slate-100 ${
          wide ? "w-full text-lg" : ""
        }`}
      >
        <LogOutIcon className="h-5 w-5" />
        {wide && "Sign out"}
      </button>
    </form>
  );
}
