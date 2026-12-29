import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { getSessionSupabase } from "@/lib/supabase-session";
import { AFTER_AUTH_COOKIE } from "@/lib/staff-auth";

// Emailed links (password reset) land here with ?code=...; swap it for a session cookie.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const failed = new URL("/staff/login?error=link", request.url);
  if (!code) return NextResponse.redirect(failed);

  const supabase = await getSessionSupabase();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error("staff email link failed", error.status, error.code);
    return NextResponse.redirect(failed);
  }

  const cookieStore = await cookies();
  const after = cookieStore.get(AFTER_AUTH_COOKIE)?.value;
  cookieStore.delete({ name: AFTER_AUTH_COOKIE, path: "/staff" });
  const dest = after === "set-password" ? "/staff/set-password" : "/staff";
  return NextResponse.redirect(new URL(dest, request.url));
}
