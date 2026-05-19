import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { getAuthSession } from "@/lib/auth-session"
import { VERIFIED_COOKIE } from "@/lib/two-factor-guard"

/** Mark the current session as 2FA-verified (after TOTP / backup code). */
export async function POST() {
  const session = await getAuthSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const sessionId = (session as { session?: { id?: string } }).session?.id
  if (!sessionId) {
    return NextResponse.json({ error: "No session" }, { status: 400 })
  }

  const jar = await cookies()
  jar.set(VERIFIED_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days — same session
    secure: process.env.NODE_ENV === "production",
  })

  return NextResponse.json({ ok: true })
}
