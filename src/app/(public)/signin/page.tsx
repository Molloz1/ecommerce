
import { auth } from '@/lib/auth';
import { Signin } from './components/Signin' // path to your Better Auth server instance
import { headers } from "next/headers";
import { redirect } from 'next/navigation';





export default async function page() {

  const session = await auth.api.getSession({
    headers: await headers() // you need to pass the headers object.
  })
    if(session){
      redirect("/dashboard")
    }
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background p-6 md:p-10">
      <div className="w-full max-w-sm">
      <Signin/>
      </div>
    </div>
  )
}
