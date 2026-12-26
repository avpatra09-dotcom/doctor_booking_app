"use client";

import { useActionState } from "react";
import { sendLoginLink, type LoginState } from "./actions";

const initialState: LoginState = { status: "idle" };

export function LoginForm({ linkFailed }: { linkFailed: boolean }) {
  const [state, formAction, pending] = useActionState(sendLoginLink, initialState);

  if (state.status === "sent") {
    return (
      <div role="status" className="mt-6 rounded-xl bg-green-50 p-4 text-green-900 ring-1 ring-green-300">
        <p className="font-semibold">Check your email</p>
        <p className="mt-1">
          If {state.email} is on the staff list, a sign-in link is on its way. Open it on this same
          phone or computer.
        </p>
      </div>
    );
  }

  const message =
    state.status === "invalid"
      ? "Please enter a valid email address."
      : state.status === "rate-limited"
        ? "Too many sign-in emails were sent. Please wait a few minutes and try again."
        : state.status === "error"
          ? "Something went wrong. Please try again."
          : linkFailed
            ? "That sign-in link didn't work or has expired. Please ask for a new one."
            : null;

  return (
    <form action={formAction} className="mt-6 space-y-5">
      <div>
        <label htmlFor="email" className="block font-semibold">
          Staff email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          className="mt-2 block min-h-14 w-full rounded-xl border-2 border-slate-300 bg-white px-4 text-lg"
        />
      </div>

      {message && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-900 ring-1 ring-red-300">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex min-h-14 w-full items-center justify-center rounded-xl bg-blue-700 px-4 text-lg font-semibold text-white active:bg-blue-800 disabled:bg-slate-400"
      >
        {pending ? "Sending…" : "Email me a sign-in link"}
      </button>
    </form>
  );
}
