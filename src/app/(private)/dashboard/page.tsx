import React from 'react'
// path to your Better Auth server instance
import { headers } from "next/headers";
import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Signout from './compnents/Signout';


export default async function page() {
    const session = await auth.api.getSession({
    headers: await headers() // you need to pass the headers object.
    })
    if(!session){
        redirect("/signin")
    }
  return (
    <div>
        <div className="">dashboard page this page is for suppliers only </div>
        <Signout/>
    </div>
  )
}
