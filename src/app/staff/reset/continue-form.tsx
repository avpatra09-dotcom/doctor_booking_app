"use client";

import { useActionState } from "react";
import Link from "next/link";
import { verifyResetLink, type VerifyState } from "./actions";

export function ContinueForm({ tokenHash, type }: { tokenHash: string; type: string }) {
  const [state, action, pending] = useActionState(verifyResetLink, { status: "idle" } as VerifyState);

  if (state.status !== "idle") return <LinkProblem error={state.status === "error"} />;

  return (
    <form action={action} className="mt-6 space-y-4">
      <input type="hidden" name="token_hash" value={tokenHash} />
      <input type="hidden" name="type" value={type} />
      <p className="rounded-2xl bg-white p-4 text-slate-700 ring-1 ring-slate-200">
        Tap Continue to choose a new password.
      </p>
      <button
        type="submit"
        disabled={pending}
        className="flex min-h-14 w-full items-center justify-center rounded-xl bg-blue-700 px-4 text-lg font-semibold text-white active:bg-blue-800 disabled:bg-slate-400"
      >
        {pending ? "Checking…" : "Continue"}
      </button>
    </form>
  );
}

/** Shown when the link is missing, expired or already used. */
export function LinkProblem({ error = false }: { error?: boolean }) {
  return (
    <div role="alert" className="mt-6 space-y-4">
      <div className="rounded-2xl bg-amber-50 p-4 text-amber-900 ring-1 ring-amber-300">
        <p className="font-semibold">
          {error ? "Something went wrong checking this link." : "This link has expired or was already used."}
        </p>
        <p className="mt-1">Reset links work once and only for a limited time. Please ask for a new one.</p>
      </div>
      <Link
        href="/staff/login?forgot=1"
        className="flex min-h-14 w-full items-center justify-center rounded-xl bg-blue-700 px-4 text-lg font-semibold text-white active:bg-blue-800"
      >
        Send a new link
      </Link>
    </div>
  );
}
