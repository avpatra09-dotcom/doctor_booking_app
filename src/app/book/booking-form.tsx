"use client";

import { useActionState } from "react";
import Link from "next/link";
import { bookSlot, type BookingState } from "./actions";

const initialState: BookingState = { status: "idle" };

export function BookingForm({ date, time }: { date: string; time: string }) {
  const [state, formAction, pending] = useActionState(bookSlot, initialState);

  if (state.status === "taken") {
    return (
      <div role="alert" className="mt-6 rounded-xl bg-amber-50 p-4 text-amber-900 ring-1 ring-amber-300">
        <p className="font-semibold">{state.message}</p>
        <Link
          href={`/?date=${date}`}
          className="mt-4 flex min-h-14 items-center justify-center rounded-xl bg-blue-700 px-4 text-lg font-semibold text-white active:bg-blue-800"
        >
          See other free times
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="mt-6 space-y-5">
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="time" value={time} />

      <div>
        <label htmlFor="name" className="block font-semibold">
          Your name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          maxLength={100}
          autoComplete="name"
          defaultValue={state.fields?.name}
          className="mt-2 block min-h-14 w-full rounded-xl border-2 border-slate-300 bg-white px-4 text-lg"
        />
      </div>

      <div>
        <label htmlFor="phone" className="block font-semibold">
          Phone number
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          required
          autoComplete="tel"
          placeholder="98765 43210"
          defaultValue={state.fields?.phone}
          className="mt-2 block min-h-14 w-full rounded-xl border-2 border-slate-300 bg-white px-4 text-lg"
        />
      </div>

      {state.message && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-900 ring-1 ring-red-300">
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex min-h-14 w-full items-center justify-center rounded-xl bg-blue-700 px-4 text-lg font-semibold text-white active:bg-blue-800 disabled:bg-slate-400"
      >
        {pending ? "Booking…" : "Confirm booking"}
      </button>

      <Link
        href={`/?date=${date}`}
        className="flex min-h-14 w-full items-center justify-center rounded-xl border-2 border-slate-300 bg-white px-4 text-lg font-semibold active:bg-slate-100"
      >
        Choose a different time
      </Link>
    </form>
  );
}
