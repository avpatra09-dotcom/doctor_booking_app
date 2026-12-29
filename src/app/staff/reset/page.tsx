import { Suspense } from "react";
import type { Metadata } from "next";
import { ContinueForm, LinkProblem } from "./continue-form";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

// The password-reset email links here:
//   /staff/reset?token_hash=...&type=recovery
// Opening the page changes nothing; the code is only used when Continue is tapped.
export default function ResetPage({ searchParams }: PageProps<"/staff/reset">) {
  return (
    <>
      <h1 className="text-3xl font-bold">Reset your password</h1>
      <Suspense fallback={<p className="mt-4 text-slate-700">Loading…</p>}>
        <ResetContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ResetContent({ searchParams }: Pick<PageProps<"/staff/reset">, "searchParams">) {
  const params = await searchParams;
  const tokenHash = typeof params.token_hash === "string" ? params.token_hash : "";
  const type = typeof params.type === "string" ? params.type : "";
  if (!tokenHash || type !== "recovery") return <LinkProblem />;
  return <ContinueForm tokenHash={tokenHash} type={type} />;
}
