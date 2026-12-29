import Link from "next/link";
import type { Metadata } from "next";
import { SetPasswordForm } from "./set-password-form";

export const metadata: Metadata = { title: "Set a new password", robots: { index: false } };

// Reached from the emailed reset link (already signed in by then) or from
// "Change password" on the queue. src/proxy.ts sends signed-out visitors to login.
export default function SetPasswordPage() {
  return (
    <>
      <h1 className="text-3xl font-bold">Set a new password</h1>
      <SetPasswordForm />
      <Link
        href="/staff"
        className="mt-4 flex min-h-12 w-full items-center justify-center rounded-xl text-lg font-semibold text-blue-800 underline active:bg-slate-100"
      >
        Back to the queue
      </Link>
    </>
  );
}
