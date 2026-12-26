import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { checkStaff, getSessionSupabase } from "@/lib/supabase-session";
import { formatDateLong, formatTime, todayInClinic } from "@/lib/slots";
import { setStatus, signOut } from "./actions";
import { AutoRefresh } from "./auto-refresh";

export const metadata: Metadata = { title: "Today's queue", robots: { index: false } };

type Status = "booked" | "arrived" | "done" | "no_show";
type Row = { id: string; slot_time: string; patient_name: string; phone: string; status: Status };

const STATUS_LABEL: Record<Status, string> = {
  booked: "Booked",
  arrived: "Arrived",
  done: "Done",
  no_show: "No-show",
};

const STATUS_BADGE: Record<Status, string> = {
  booked: "bg-slate-100 text-slate-800 ring-slate-300",
  arrived: "bg-blue-50 text-blue-900 ring-blue-300",
  done: "bg-green-50 text-green-900 ring-green-300",
  no_show: "bg-red-50 text-red-900 ring-red-300",
};

export default function StaffPage() {
  return (
    <Suspense fallback={<p className="text-slate-700">Loading today&apos;s queue…</p>}>
      <Queue />
    </Suspense>
  );
}

async function Queue() {
  const supabase = await getSessionSupabase();
  const who = await checkStaff(supabase);
  if (who.status === "signed-out") redirect("/staff/login");
  if (who.status === "not-staff") {
    return (
      <div role="alert" className="rounded-xl bg-amber-50 p-5 text-amber-900 ring-1 ring-amber-300">
        <h1 className="text-2xl font-bold">Not on the staff list</h1>
        <p className="mt-2">
          You&apos;re signed in as {who.email}, but this email isn&apos;t on the staff list. Ask the
          clinic admin to add it.
        </p>
        <SignOutButton />
      </div>
    );
  }

  await io();
  const today = todayInClinic(new Date());

  // Runs as the signed-in staff member; Row Level Security allows it.
  const { data, error } = await supabase
    .from("bookings")
    .select("id, slot_time, patient_name, phone, status")
    .eq("slot_date", today)
    .order("slot_time");
  if (error) throw new Error(`Could not load queue: ${error.message}`);
  const rows = data as Row[];

  const count = (s: Status) => rows.filter((r) => r.status === s).length;

  return (
    <>
      <AutoRefresh seconds={30} />
      <header>
        <h1 className="text-3xl font-bold">Today&apos;s queue</h1>
        <p className="mt-1 text-slate-700">{formatDateLong(today)}</p>
        <p className="mt-3 rounded-xl bg-white p-3 font-semibold ring-1 ring-slate-200">
          {rows.length} booked · {count("arrived")} arrived · {count("done")} done ·{" "}
          {count("no_show")} no-show
        </p>
      </header>

      {rows.length === 0 ? (
        <p className="mt-6 rounded-xl bg-white p-5 text-slate-700 ring-1 ring-slate-200">
          No bookings today yet. New bookings appear here automatically.
        </p>
      ) : (
        <ol className="mt-6 space-y-4">
          {rows.map((r) => (
            <li key={r.id} className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-2xl font-bold">{formatTime(r.slot_time)}</p>
                  <p className="text-xl">{r.patient_name}</p>
                  <a
                    href={`tel:${r.phone}`}
                    className="mt-1 inline-flex min-h-12 items-center text-lg font-semibold text-blue-800 underline"
                  >
                    {r.phone}
                  </a>
                </div>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-base font-semibold ring-1 ${STATUS_BADGE[r.status]}`}
                >
                  {STATUS_LABEL[r.status]}
                </span>
              </div>

              <form action={setStatus} className="mt-3 grid grid-cols-3 gap-2">
                <input type="hidden" name="id" value={r.id} />
                <StatusButton status="arrived" current={r.status} />
                <StatusButton status="done" current={r.status} />
                <StatusButton status="no_show" current={r.status} />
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
            </li>
          ))}
        </ol>
      )}

      <footer className="mt-8 text-slate-700">
        <p>Signed in as {who.email}</p>
        <SignOutButton />
      </footer>
    </>
  );
}

function StatusButton({ status, current }: { status: Status; current: Status }) {
  const active = status === current;
  return (
    <button
      type="submit"
      name="status"
      value={status}
      aria-pressed={active}
      className={`min-h-14 rounded-xl border-2 px-1 text-base font-semibold ${
        active
          ? "border-slate-900 bg-slate-900 text-white"
          : "border-slate-300 bg-white text-slate-900 active:bg-slate-100"
      }`}
    >
      {STATUS_LABEL[status]}
    </button>
  );
}

function SignOutButton() {
  return (
    <form action={signOut} className="mt-3">
      <button
        type="submit"
        className="flex min-h-14 w-full items-center justify-center rounded-xl border-2 border-slate-300 bg-white px-4 text-lg font-semibold text-slate-900 active:bg-slate-100"
      >
        Sign out
      </button>
    </form>
  );
}
