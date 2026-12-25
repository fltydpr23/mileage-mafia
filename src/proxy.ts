import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getRegistrationStatus } from "@/lib/registration";

const ALLOWED_PRE_SEASON_PREFIXES = [
  "/welcome",
  "/registrations-2027",
  "/onboarding-2027",
  "/waiting-room",
  "/2026",
  "/rules",
  "/admin",
] as const;

/**
 * Until registration closes on 15 January 2027 (23:59:59 IST),
 * keep the 2027 Season 3 leaderboard and dashboard pages hidden under wraps.
 * Any direct visit to /, /leaderboard, /pot, /challenges, /runners/*, etc.
 * redirects cleanly to /welcome.
 *
 * Bypassed automatically in local development (`NODE_ENV === "development"`)
 * or when `UNLOCK_SEASON_SITE=1` is set in the environment.
 */
export function proxy(request: NextRequest) {
  if (
    process.env.NODE_ENV === "development" ||
    process.env.UNLOCK_SEASON_SITE === "1" ||
    getRegistrationStatus() === "closed"
  ) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;

  const isAllowed = ALLOWED_PRE_SEASON_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isAllowed) {
    return NextResponse.next();
  }

  const target = request.nextUrl.clone();
  target.pathname = "/welcome";
  target.search = "";
  return NextResponse.redirect(target);
}

export const config = {
  matcher: [
    /*
     * Match all page routes except:
     * - /api (API route handlers)
     * - /_next (Next.js internals, chunks, static media)
     * - /_vercel (Vercel Analytics / Speed Insights beacons)
     * - Static public files with extensions (.png, .jpg, .mp4, .webm, .mp3, .ico, .svg, etc.)
     */
    "/((?!api|_next/static|_next/image|_vercel|favicon.ico|.*\\.[a-zA-Z0-9]+$).*)",
  ],
};
