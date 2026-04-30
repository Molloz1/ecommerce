import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import Profile from './components/Profile'
import BackButton from '@/components/BackButton'


export const metadata = {
  title: 'Profile Settings',
}

export default async function Page() {
  const session = await auth.api.getSession({
    headers: await headers()
  })

  if (!session) {
    redirect('/signin')
  }

  return (
    <main className="w-full h-screen p-10 flex flex-row justify-center">
        <BackButton/>
        <Profile user={{
          ...session.user,
          emailVerified: session.user.emailVerified ? new Date() : null,
          twoFactorEnabled: session.user.twoFactorEnabled ?? false
        }} />
     
    </main>
  )
}