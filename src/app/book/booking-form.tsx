"use client";

import { useActionState } from "react";
import Link from "next/link";
import { bookSlot, type BookingState } from "./actions";

const initialState: BookingState = { status: "idle" };

const inputClass =
  "mt-2 block min-h-14 w-full rounded-xl border-2 border-slate-300 bg-white px-4 text-lg focus:border-blue-700";

export function BookingForm({ date, time }: { date: string; time: string }) {
  const [state, formAction, pending] = useActionState(bookSlot, initialState);

  if (state.status === "taken") {
    return (
      <div role="alert" className="mt-6 rounded-2xl bg-amber-50 p-4 text-amber-900 ring-1 ring-amber-300">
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
    <form action={formAction} className="mt-6">
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="time" value={time} />

      <div className="space-y-5 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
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
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="phone" className="block font-semibold">
            Phone number
          </label>
          <p id="phone-hint" className="text-base text-slate-600">
            10 digits, or with +91
          </p>
          <input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            required
            autoComplete="tel"
            aria-describedby="phone-hint"
            placeholder="98765 43210"
            defaultValue={state.fields?.phone}
            className={inputClass}
          />
        </div>
      </div>

      {state.message && (
        <p role="alert" className="mt-4 rounded-2xl bg-red-50 p-4 text-red-900 ring-1 ring-red-300">
          {state.message}
        </p>
      )}

      {/* Pinned to the bottom of the phone screen, within thumb reach. */}
      <div className="sticky bottom-0 -mx-4 mt-6 border-t border-slate-200 bg-slate-50/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
        <button
          type="submit"
          disabled={pending}
          className="flex min-h-14 w-full items-center justify-center rounded-xl bg-blue-700 px-4 text-lg font-semibold text-white shadow-md active:bg-blue-800 disabled:bg-slate-400"
        >
          {pending ? "Booking…" : "Confirm booking"}
        </button>
      </div>
    </form>
  );
}
