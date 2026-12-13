import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function sanitizeNext(nextParam: string | null): string {
  if (!nextParam || !nextParam.startsWith("/") || nextParam.startsWith("//")) return "/";
  if (nextParam.startsWith("/auth/")) return "/";
  return nextParam;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = sanitizeNext(searchParams.get("next"));

  if (!code) {
    return NextResponse.redirect(`${origin}/auth/login?error=missing_oauth_code`);
  }

  const supabase = await createSupabaseServerClient();
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError) {
    return NextResponse.redirect(
      `${origin}/auth/login?error=${encodeURIComponent(exchangeError.message)}`
    );
  }

  // Two-Step Google OAuth check: verify if customer already has a completed public.users row
  const { data: rows, error: rpcError } = await supabase.rpc("login_customer");
  const hasProfile = !rpcError && (Array.isArray(rows) ? rows.length > 0 : Boolean(rows));

  if (!hasProfile) {
    return NextResponse.redirect(
      `${origin}/auth/complete-profile?next=${encodeURIComponent(next)}`
    );
  }

  return NextResponse.redirect(`${origin}${next}`);
}
