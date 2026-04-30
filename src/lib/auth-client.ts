import { createAuthClient } from "better-auth/react"
import { magicLinkClient, twoFactorClient } from "better-auth/client/plugins"; 


export const authClient = createAuthClient({
    /** The base URL of the server (optional if you're using the same domain) */
    baseURL: "http://localhost:3000",

    plugins: [
        magicLinkClient() ,
        twoFactorClient() 

    ],

    
})

export const signInWithGoogle = async () => {
  const data = await authClient.signIn.social({
    provider: "google",
    callbackURL: "/dashboard",
    newUserCallbackURL: "/onboarding",
});
};

export const signInWithGithub = async () => {
    const data = await authClient.signIn.social({
        provider: "github",
        callbackURL: "/dashboard",
        newUserCallbackURL: "/onboarding",
    })
}

export const { signIn, signUp, useSession, signOut} = createAuthClient()