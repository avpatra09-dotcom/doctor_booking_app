import { NextResponse, type NextRequest } from "next/server";
import { getSessionSupabase } from "@/lib/supabase-session";

// The email sign-in link lands here with ?code=...; swap it for a session cookie.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const failed = new URL("/staff/login?error=link", request.url);
  if (!code) return NextResponse.redirect(failed);

  const supabase = await getSessionSupabase();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error("staff sign-in link failed", error.status, error.code);
    return NextResponse.redirect(failed);
  }
  return NextResponse.redirect(new URL("/staff", request.url));
}
