import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import { magicLink } from "better-auth/plugins";  
import { Resend } from "resend";
import * as schema from "@/dbs/schema"
import { twoFactor } from "better-auth/plugins"


const resend = new Resend(process.env.RESEND_API_KEY);

export const auth = betterAuth({
  
    user: {
        deleteUser: { 
            enabled: true
        } 
    },
    
    database: drizzleAdapter(db, {
        provider: "pg", 
        schema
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
          from: 'onboarding@resend.dev',
          to: email,
          subject: "Your e-shope login link",
          html: `
            <p>Click the link below to sign in to e-shope:</p>
            <a href="${url}" style="...">Sign in</a>
            <p>This link expires in 15 minutes.</p>
          `,
        });

        if (error) {
          throw new Error(`Failed to send magic link: ${error.message}`);
        }
      },
      expiresIn: 60 * 15, // 15 minutes (optional, default is 5 min)
    }),

     twoFactor({
      allowPasswordless: true,  // ← the correct option, not skipPasswordVerification
      issuer: "e-shope",
    }),

  ],
});