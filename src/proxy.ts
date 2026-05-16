import { NextRequest, NextResponse } from "next/server"

const AUTH_REQUIRED = ["/dashboard", "/cart", "/checkout", "/orders", "/account"]

const PUBLIC_PATHS = [
  "/signin",
  "/two-factor", // MUST be public — prevents redirect loop
  "/onboarding",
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

  const user = session?.user
  const twoFactorPending =
    session?.session?.twoFactorPending === true ||
    session?.twoFactorPending === true

  // ── 2FA pending → force to /two-factor ───────────────────────────────────
  // Checked BEFORE auth guard so a 2FA-pending user on a protected route
  // goes to /two-factor, not back to /signin
  if (user && twoFactorPending) {
    const dest = new URL("/two-factor", req.url)
    dest.searchParams.set("callbackURL", pathname)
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