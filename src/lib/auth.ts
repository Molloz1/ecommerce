import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { db } from "@/db"
import { magicLink, twoFactor } from "better-auth/plugins"
import { stripe } from "@better-auth/stripe"
import Stripe from "stripe"
import { Resend } from "resend"
import * as schema from "@/dbs/schema"


const resend = new Resend(process.env.RESEND_API_KEY)

// Shared Stripe instance — import this wherever you need direct Stripe calls
// e.g. import { stripeClient } from "@/lib/auth"
export const stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2026-03-25.dahlia", // Latest API version as of Stripe SDK v22.0.0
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
    // ── Magic Link ───────────────────────────────────────────────────────────
    magicLink({
      sendMagicLink: async ({ email, url }) => {
        const { error } = await resend.emails.send({
          from: "onboarding@resend.dev",
          to: email,
          subject: "Your e-shope login link",
          html: `
            <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px 24px;background:#0a0a0a;border-radius:12px;">
              <h2 style="color:#fff;margin:0 0 8px;font-size:20px;">Sign in to e-shope</h2>
              <p style="color:#888;margin:0 0 28px;font-size:14px;">Click the button below — this link expires in 15 minutes.</p>
              <a href="${url}" style="display:inline-block;padding:13px 28px;background:#84c858;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px;">
                Sign in to e-shope
              </a>
              <p style="color:#555;font-size:12px;margin-top:28px;">If you didn't request this, you can safely ignore this email.</p>
            </div>
          `,
        })
        if (error) throw new Error(`Failed to send magic link: ${error.message}`)
      },
      expiresIn: 60 * 15,
    }),

    // ── Two-Factor Auth ──────────────────────────────────────────────────────

    twoFactor({
      allowPasswordless: true,
      issuer: "e-shope",
    }),

    // ── Stripe ───────────────────────────────────────────────────────────────

    stripe({
      stripeClient,
      stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET!,
      // onPaymentSuccess: async ({ event }) => {
      //   console.log("[stripe] payment succeeded:", event.id)
      // },
      subscription: {
        enabled: false, // flip to true when you add subscription tiers
      },
    }),
  ],
})
