import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { db } from "@/db"
import { magicLink, twoFactor } from "better-auth/plugins"
import { Resend } from "resend"
import * as schema from "@/dbs/schema"
import Stripe from "stripe"

const resend = new Resend(process.env.RESEND_API_KEY)

// Exported so checkout route + webhook can import it
export const stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-03-31.basil",
})

export const auth = betterAuth({
  user: {
    deleteUser: { enabled: true },
  },

  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),

  socialProviders: {
    google: {
      prompt: "select_account",
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
    github: {
      clientId: process.env.GITHUB_CLIENT_ID as string,
      clientSecret: process.env.GITHUB_CLIENT_SECRET as string,
    },
  },

  plugins: [
    magicLink({
      sendMagicLink: async ({ email, url }) => {
        const { error } = await resend.emails.send({
          from: "onboarding@resend.dev",
          to: email,
          subject: "Your e-shope login link",
          html: `
            <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px 24px;">
              <h2 style="margin:0 0 8px;font-size:20px;">Sign in to e-shope</h2>
              <p style="color:#666;margin:0 0 24px;font-size:14px;">
                Click the button below — this link expires in 15 minutes.
              </p>
              <a href="${url}"
                style="display:inline-block;padding:12px 28px;background:#84c858;color:#fff;
                       border-radius:8px;text-decoration:none;font-weight:600;font-size:15px;">
                Sign in to e-shope
              </a>
              <p style="color:#999;font-size:12px;margin-top:24px;">
                If you didn't request this, ignore this email.
              </p>
            </div>
          `,
        })
        if (error) throw new Error(`Failed to send magic link: ${error.message}`)
      },
      expiresIn: 60 * 15,
    }),

    twoFactor({
      allowPasswordless: true,
      issuer: "e-shope",
      // ✅ Tell Better Auth where to send the user when 2FA is required on sign-in.
      // Without this, Better Auth doesn't know where to redirect after magic-link
      // verification when twoFactorEnabled = true.
      twoFactorPage: "/two-factor",
    }),
  ],
})
