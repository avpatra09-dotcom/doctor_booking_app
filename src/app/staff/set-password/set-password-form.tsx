"use client";

import { useActionState } from "react";
import { PasswordInput } from "@/components/password-input";
import { MIN_PASSWORD_LENGTH } from "@/lib/staff-auth";
import { setNewPassword, type SetPasswordState } from "./actions";

const MESSAGES: Partial<Record<SetPasswordState["status"], string>> = {
  "too-short": `Please use at least ${MIN_PASSWORD_LENGTH} characters.`,
  mismatch: "The two passwords don't match.",
  weak: "That password is too easy to guess. Please choose a stronger one.",
  same: "That's your current password. Please choose a new one.",
  "signed-out": "Your session has expired. Please sign in again or ask for a new reset link.",
  error: "Something went wrong. Please try again.",
};

export function SetPasswordForm() {
  const [state, action, pending] = useActionState(setNewPassword, { status: "idle" } as SetPasswordState);
  const message = MESSAGES[state.status];

  return (
    <form action={action} className="mt-6 space-y-5">
      <div className="space-y-5 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
        <p id="pw-hint" className="text-slate-700">
          At least {MIN_PASSWORD_LENGTH} characters.
        </p>
        <PasswordInput
          id="password"
          name="password"
          label="New password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          describedBy="pw-hint"
        />
        <PasswordInput
          id="confirm"
          name="confirm"
          label="Type it again"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
        />
      </div>

      {message && (
        <p role="alert" className="rounded-2xl bg-red-50 p-4 text-red-900 ring-1 ring-red-300">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex min-h-14 w-full items-center justify-center rounded-xl bg-blue-700 px-4 text-lg font-semibold text-white active:bg-blue-800 disabled:bg-slate-400"
      >
        {pending ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}
