import { createAuthClient } from "better-auth/react"
import { stripeClient } from "@better-auth/stripe/client"
import { magicLinkClient, twoFactorClient } from "better-auth/client/plugins"

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",

  plugins: [
    magicLinkClient(),

    twoFactorClient({
      onTwoFactorRedirect({ twoFactorMethods }) {
        // Redirect to your 2FA page with the current path as callbackURL
        const callbackURL = window.location.pathname
        window.location.href = `/two-factor?callbackURL=${encodeURIComponent(callbackURL)}`
      },
    }),

    stripeClient(),
  ],
})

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

export const { signIn, signUp, useSession, signOut } = authClient