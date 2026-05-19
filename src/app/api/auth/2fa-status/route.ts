import { NextResponse } from "next/server"
import { headers } from "next/headers"
import { getAuthSession } from "@/lib/auth-session"
import { needs2FAChallenge } from "@/lib/two-factor-guard"

export async function GET() {
  const session = await getAuthSession()
  if (!session) {
    return NextResponse.json({ needsVerification: false })
  }

  const cookieHeader = (await headers()).get("cookie") ?? ""
  return NextResponse.json({
    needsVerification: needs2FAChallenge(session, cookieHeader),
  })
}
