import Link from "next/link";

export default function NotFound() {
  return (
    <div className="rounded-xl bg-white p-5 ring-1 ring-slate-200">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="mt-2 text-slate-700">We couldn&apos;t find that booking or page.</p>
      <Link
        href="/"
        className="mt-4 flex min-h-14 w-full items-center justify-center rounded-xl bg-blue-700 px-4 text-lg font-semibold text-white active:bg-blue-800"
      >
        Book an appointment
      </Link>
    </div>
  );
}
