"use client"

import { useAuth, useUser } from "@clerk/nextjs"
import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { ApiError, fetchApi } from "@/lib/api-client"
import { CustomerProfileDto } from "@/lib/api-types"

interface CustomerRoleDto {
  isAdmin: boolean
  isAttendant: boolean
  isCustomer: boolean
}

export function useCurrentCustomer() {
  const { user: clerkUser, isLoaded: isClerkLoaded } = useUser()
  const { getToken, isLoaded: isAuthLoaded, isSignedIn } = useAuth()
  const [customer, setCustomer] = useState<CustomerProfileDto | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAdminOrAttendant, setIsAdminOrAttendant] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!isClerkLoaded || !isAuthLoaded) return
    if (!isSignedIn) {
      setCustomer(null)
      setIsAdminOrAttendant(false)
      setError(null)
      setIsLoading(false)
      return
    }

    let cancelled = false
    const loadCustomer = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const token = await getToken()
        const role = await fetchApi<CustomerRoleDto>("/v1/customers/check-role", { token })
        if (cancelled) return
        const staff = role.isAdmin || role.isAttendant
        setIsAdminOrAttendant(staff)
        if (staff || !role.isCustomer) {
          setCustomer(null)
          return
        }

        try {
          const profile = await fetchApi<CustomerProfileDto>("/v1/customers/profile", { token })
          if (!cancelled) setCustomer(profile)
        } catch (profileError) {
          if (profileError instanceof ApiError && profileError.status === 404) {
            if (!cancelled) setCustomer(null)
          } else {
            throw profileError
          }
        }
      } catch (loadError) {
        if (cancelled) return
        const message = loadError instanceof Error ? loadError.message : "Failed to load customer profile"
        setError(message)
        setCustomer(null)
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void loadCustomer()
    return () => {
      cancelled = true
    }
  }, [getToken, isAuthLoaded, isClerkLoaded, isSignedIn])

  const needsProfileCompletion =
    !!isSignedIn &&
    !isLoading &&
    !error &&
    !isAdminOrAttendant &&
    !customer &&
    pathname !== "/dashboard/complete-profile" &&
    pathname !== "/unauthorized"

  useEffect(() => {
    if (!isLoading && isAdminOrAttendant && pathname !== "/unauthorized") {
      router.push("/unauthorized")
    }
  }, [isAdminOrAttendant, isLoading, pathname, router])

  useEffect(() => {
    if (needsProfileCompletion) router.push("/dashboard/complete-profile")
  }, [needsProfileCompletion, router])

  const status = customer?.status
  const isActive = status ? status === "active" : !!customer
  const isBlocked = status === "blocked"
  const isSuspended = status === "suspended"
  const isRestricted = status === "restricted"

  return {
    clerkUser,
    customer,
    isLoading: !isClerkLoaded || !isAuthLoaded || isLoading,
    error,
    isActive,
    isBlocked,
    isSuspended,
    isRestricted,
    customerId: customer?.id,
    isAuthenticated: !!isSignedIn,
    isAdminOrAttendant,
    canPlaceOrders: isActive && !isBlocked && !isSuspended,
    needsProfileCompletion,
  }
}
