import React from 'react'
import { Onboarding } from './components/Onboarding'

export default function page() {
  return (
    <div>
       <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background p-6 md:p-10">
      <div className="w-full max-w-sm">

        <Onboarding/>
      </div>
      </div>
    </div>
  )
}
