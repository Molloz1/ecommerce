"use client"
import { Button } from '@/components/ui/button';
import { authClient } from '@/lib/auth-client';
import { useRouter } from 'next/navigation';

import React from 'react'

export default function Signout() {
    const router = useRouter()
    async function handleSignout(){
        await authClient.signOut({
        fetchOptions: {
            onSuccess: () => {
            router.push("/signin"); // redirect to login page
            },
        },
        });
    }
  return (
    <div>
      <Button onClick={()=>handleSignout()}>log out</Button>
    </div>
  )
}
