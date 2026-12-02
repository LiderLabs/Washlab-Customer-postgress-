'use client'

import { ClerkProvider } from "@clerk/nextjs"
import { ReactNode } from "react"

const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY

export function AuthProvider({ children }: { children: ReactNode }) {
  if (!clerkKey) {
    return <>{children}</>
  }

  return (
    <ClerkProvider
      publishableKey={clerkKey}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/dashboard"
      signUpFallbackRedirectUrl="/dashboard"
    >
      {children}
    </ClerkProvider>
  )
}
