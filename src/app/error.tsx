"use client";

import { useEffect } from "react";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="rounded-xl bg-red-50 p-5 text-red-900 ring-1 ring-red-300">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="mt-2">We couldn&apos;t load this page. Please check your connection and try again.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-4 flex min-h-14 w-full items-center justify-center rounded-xl bg-blue-700 px-4 text-lg font-semibold text-white active:bg-blue-800"
      >
        Try again
      </button>
    </div>
  );
}
