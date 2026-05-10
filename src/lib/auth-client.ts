
import { createAuthClient } from "better-auth/react"
import { magicLinkClient, twoFactorClient} from "better-auth/client/plugins"
import { stripeClient } from "@better-auth/stripe/client"

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",

  plugins: [
    magicLinkClient(),

    // ✅ twoFactorPage tells the client plugin where to redirect when the
    // server responds with "2FA required". Without this the plugin doesn't
    // know the page exists and the user is stuck after clicking the magic link.
    twoFactorClient({
      twoFactorPage: "/two-factor",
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
