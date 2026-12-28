import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { CLINIC_NAME } from "@/lib/clinic";
import { LogoMark } from "@/components/icons";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `Book an appointment · ${CLINIC_NAME}`, template: `%s · ${CLINIC_NAME}` },
  description: "Book a 15-minute clinic appointment from your phone.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1d4ed8",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex w-full max-w-xl items-center gap-3 px-4 py-3">
            <Link href="/" className="flex min-h-12 items-center gap-3 rounded-lg">
              <LogoMark />
              <span className="text-xl font-bold tracking-tight">{CLINIC_NAME}</span>
            </Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-xl px-4 pt-6 pb-16">{children}</main>
      </body>
    </html>
  );
}
