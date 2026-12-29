"use client";

import { useActionState, useState } from "react";
import { PasswordInput } from "@/components/password-input";
import { sendPasswordReset, signIn, type ResetState, type SignInState } from "./actions";

const inputClass =
  "mt-2 block min-h-14 w-full rounded-xl border-2 border-slate-300 bg-white px-4 text-lg focus:border-blue-700";
const primaryButton =
  "flex min-h-14 w-full items-center justify-center rounded-xl bg-blue-700 px-4 text-lg font-semibold text-white active:bg-blue-800 disabled:bg-slate-400";
const linkButton =
  "flex min-h-12 w-full items-center justify-center rounded-xl text-lg font-semibold text-blue-800 underline active:bg-slate-100";

export function LoginForm({ linkFailed }: { linkFailed: boolean }) {
  const [mode, setMode] = useState<"sign-in" | "reset">("sign-in");
  return mode === "sign-in" ? (
    <SignInForm linkFailed={linkFailed} onForgot={() => setMode("reset")} />
  ) : (
    <ResetForm onBack={() => setMode("sign-in")} />
  );
}

function SignInForm({ linkFailed, onForgot }: { linkFailed: boolean; onForgot: () => void }) {
  const [state, action, pending] = useActionState(signIn, { status: "idle" } as SignInState);

  const message =
    state.status === "wrong-credentials"
      ? "Email or password is incorrect."
      : state.status === "invalid"
        ? "Please enter your email and password."
        : state.status === "rate-limited"
          ? "Too many attempts. Please wait a few minutes and try again."
          : state.status === "error"
            ? "Something went wrong. Please try again."
            : linkFailed
              ? "That reset link didn't work or has expired. Please ask for a new one."
              : null;

  return (
    <form action={action} className="mt-6 space-y-5">
      <div className="space-y-5 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
        <div>
          <label htmlFor="email" className="block font-semibold">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            required
            defaultValue={state.email}
            className={inputClass}
          />
        </div>
        <PasswordInput id="password" name="password" label="Password" autoComplete="current-password" />
      </div>

      {message && (
        <p role="alert" className="rounded-2xl bg-red-50 p-4 text-red-900 ring-1 ring-red-300">
          {message}
        </p>
      )}

      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <button type="button" onClick={onForgot} className={linkButton}>
        Forgot password?
      </button>
    </form>
  );
}

function ResetForm({ onBack }: { onBack: () => void }) {
  const [state, action, pending] = useActionState(sendPasswordReset, { status: "idle" } as ResetState);

  if (state.status === "sent") {
    return (
      <div className="mt-6 space-y-4">
        <div role="status" className="rounded-2xl bg-green-50 p-4 text-green-900 ring-1 ring-green-300">
          <p className="font-semibold">Check your email</p>
          <p className="mt-1">
            If {state.email} is a staff account, a link to set a new password is on its way. Open it on
            this same phone or computer.
          </p>
        </div>
        <button type="button" onClick={onBack} className={linkButton}>
          Back to sign in
        </button>
      </div>
    );
  }

  const message =
    state.status === "invalid"
      ? "Please enter a valid email address."
      : state.status === "rate-limited"
        ? "Too many emails were sent. Please wait a few minutes and try again."
        : state.status === "error"
          ? "Something went wrong. Please try again."
          : null;

  return (
    <form action={action} className="mt-6 space-y-5">
      <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
        <p className="text-slate-700">Enter your staff email and we&apos;ll send a link to set a new password.</p>
        <label htmlFor="reset-email" className="mt-4 block font-semibold">
          Email
        </label>
        <input
          id="reset-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          required
          defaultValue={state.email}
          className={inputClass}
        />
      </div>

      {message && (
        <p role="alert" className="rounded-2xl bg-red-50 p-4 text-red-900 ring-1 ring-red-300">
          {message}
        </p>
      )}

      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Sending…" : "Email me a reset link"}
      </button>
      <button type="button" onClick={onBack} className={linkButton}>
        Back to sign in
      </button>
    </form>
  );
}
