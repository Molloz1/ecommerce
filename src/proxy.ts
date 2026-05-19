import { NextRequest, NextResponse } from "next/server"
import { needs2FAChallenge } from "@/lib/two-factor-guard"

const AUTH_REQUIRED = ["/dashboard", "/cart", "/checkout", "/orders", "/account"]

const PUBLIC_PATHS = [
  "/signin",
  "/two-factor", // MUST be public — prevents redirect loop
  "/onboarding",
  "/auth/check-2fa",
  "/api/",
  "/_next/",
  "/favicon.ico",
  "/uploads",
]

const isPublic = (pathname: string) =>
  PUBLIC_PATHS.some((p) => pathname.startsWith(p))

const needsAuth = (pathname: string) =>
  AUTH_REQUIRED.some((p) => pathname.startsWith(p))

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Let public paths through immediately
  if (isPublic(pathname)) return NextResponse.next()

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ??
    `${req.nextUrl.protocol}//${req.nextUrl.host}`

  // ── Fetch session ─────────────────────────────────────────────────────────
  let session: any = null
  try {
    const res = await fetch(`${appUrl}/api/auth/get-session`, {
      headers: {
        cookie: req.headers.get("cookie") ?? "",
        "x-middleware-check": "1",
      },
      cache: "no-store",
    })
    if (res.ok) session = await res.json()
  } catch {
    // Session fetch failed — let the page handle it
    return NextResponse.next()
  }

  const cookieHeader = req.headers.get("cookie") ?? ""
  const user = session?.user
  const mustVerify2FA =
    user &&
    needs2FAChallenge(session, cookieHeader)

  // ── 2FA required → force to /two-factor ───────────────────────────────────
  if (mustVerify2FA && !pathname.startsWith("/two-factor")) {
    const dest = new URL("/two-factor", req.url)
    const callback =
      pathname + (req.nextUrl.search ? req.nextUrl.search : "")
    dest.searchParams.set("callbackURL", callback || "/dashboard")
    return NextResponse.redirect(dest)
  }

  // ── No session on protected route → /signin ───────────────────────────────
  if (!user && needsAuth(pathname)) {
    return NextResponse.redirect(
      new URL(`/signin?callbackURL=${encodeURIComponent(pathname)}`, req.url)
    )
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}