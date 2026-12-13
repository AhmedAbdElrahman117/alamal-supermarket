import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseEnv } from "@/lib/supabase/env";

const PROTECTED_PREFIXES = ["/checkout", "/orders", "/profile"];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function getSafeNextParam(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  if (raw.startsWith("/auth/")) return "/";
  return raw;
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { pathname, search } = request.nextUrl;
  const isProtected = isProtectedPath(pathname);
  const isAuthRoute =
    pathname === "/auth/login" ||
    pathname === "/auth/signup" ||
    pathname === "/auth/complete-profile";

  // Fast path: public pages don't need a blocking remote Supabase auth round-trip.
  if (!isProtected && !isAuthRoute) {
    return response;
  }

  const { url, publishableKey } = getSupabaseEnv();

  const supabase = createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const needsProfileCheck = Boolean(user) && (isProtected || isAuthRoute);

  let hasCompletedProfile = false;
  if (needsProfileCheck && user) {
    const { data: rows } = await supabase.rpc("login_customer");
    hasCompletedProfile = Array.isArray(rows) ? rows.length > 0 : Boolean(rows);
  }

  // 1. Strict guard on /checkout, /orders, /profile, /favorites
  if (isProtectedPath(pathname)) {
    const returnTo = `${pathname}${search}`;
    if (!user) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/auth/login";
      loginUrl.search = `?next=${encodeURIComponent(returnTo)}`;
      return NextResponse.redirect(loginUrl);
    }
    if (!hasCompletedProfile) {
      const completeUrl = request.nextUrl.clone();
      completeUrl.pathname = "/auth/complete-profile";
      completeUrl.search = `?next=${encodeURIComponent(returnTo)}`;
      return NextResponse.redirect(completeUrl);
    }
  }

  // 2. Guard /auth/complete-profile
  if (pathname === "/auth/complete-profile") {
    if (!user) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/auth/login";
      loginUrl.search = "";
      return NextResponse.redirect(loginUrl);
    }
    if (hasCompletedProfile) {
      const dest = getSafeNextParam(request.nextUrl.searchParams.get("next"));
      const targetUrl = request.nextUrl.clone();
      targetUrl.pathname = dest;
      targetUrl.search = "";
      return NextResponse.redirect(targetUrl);
    }
  }

  // 3. Redirect already-signed-in users away from /auth/login & /auth/signup
  if ((pathname === "/auth/login" || pathname === "/auth/signup") && user) {
    const nextDest = getSafeNextParam(request.nextUrl.searchParams.get("next"));
    const targetUrl = request.nextUrl.clone();
    if (!hasCompletedProfile) {
      targetUrl.pathname = "/auth/complete-profile";
      targetUrl.search = `?next=${encodeURIComponent(nextDest)}`;
    } else {
      targetUrl.pathname = nextDest;
      targetUrl.search = "";
    }
    return NextResponse.redirect(targetUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|api/favicon|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
