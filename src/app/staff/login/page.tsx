import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Staff sign in", robots: { index: false } };

export default function StaffLoginPage({ searchParams }: PageProps<"/staff/login">) {
  return (
    <>
      <h1 className="text-3xl font-bold">Staff sign in</h1>
      <p className="mt-1 text-slate-700">We&apos;ll email you a link. No password needed.</p>
      <Suspense fallback={<LoginForm linkFailed={false} />}>
        <LoginWithParams searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function LoginWithParams({ searchParams }: Pick<PageProps<"/staff/login">, "searchParams">) {
  const params = await searchParams;
  return <LoginForm linkFailed={params.error === "link"} />;
}
