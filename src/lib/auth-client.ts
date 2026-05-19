import { createAuthClient } from "better-auth/react"
import { stripeClient } from "@better-auth/stripe/client"
import { magicLinkClient, twoFactorClient } from "better-auth/client/plugins"

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",

  plugins: [
    magicLinkClient(),

    twoFactorClient({
      twoFactorPage: "/two-factor",
      onTwoFactorRedirect() {
        const params = new URLSearchParams(window.location.search)
        const callbackURL =
          params.get("callbackURL") ?? window.location.pathname ?? "/dashboard"
        window.location.href = `/two-factor?callbackURL=${encodeURIComponent(callbackURL)}`
      },
    }),

    stripeClient(),
  ],
})

const postLoginUrl = (destination: string) =>
  `/auth/check-2fa?callbackURL=${encodeURIComponent(destination)}`

export const signInWithGoogle = async () => {
  await authClient.signIn.social({
    provider: "google",
    callbackURL: postLoginUrl("/dashboard"),
    newUserCallbackURL: "/onboarding",
  })
}

export const signInWithGithub = async () => {
  await authClient.signIn.social({
    provider: "github",
    callbackURL: postLoginUrl("/dashboard"),
    newUserCallbackURL: "/onboarding",
  })
}

export const { signIn, signUp, useSession, signOut } = authClient