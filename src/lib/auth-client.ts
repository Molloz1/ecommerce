import { createAuthClient } from "better-auth/react"
import { magicLinkClient, twoFactorClient } from "better-auth/client/plugins"
import { stripeClient } from "@better-auth/stripe/client"

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",

  plugins: [
    magicLinkClient(),
    twoFactorClient(),
    stripeClient(),
  ],
})

// ── Social sign-in helpers ────────────────────────────────────────────────────
export const signInWithGoogle = async () => {
  await authClient.signIn.social({
    provider: "google",
    callbackURL: "/dashboard",
    newUserCallbackURL: "/onboarding",
  })
}

export const signInWithGithub = async () => {
  await authClient.signIn.social({
    provider: "github",
    callbackURL: "/dashboard",
    newUserCallbackURL: "/onboarding",
  })
}

// Named exports for direct use in components
export const { signIn, signUp, useSession, signOut } = authClient
