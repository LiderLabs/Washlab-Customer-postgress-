"use client"

import { Badge } from "@/components/ui/badge"
import { Wallet, CreditCard, DollarSign } from "lucide-react"

interface PaymentMethodBadgeProps {
  method: string
  variant?: "default" | "outline"
}

const methodConfig: Record<
  string,
  { label: string; icon: typeof Wallet }
> = {
  mobile_money: { label: "Mobile Money", icon: Wallet },
  card: { label: "Card", icon: CreditCard },
  cash: { label: "Cash", icon: DollarSign },
}

export const PaymentMethodBadge = ({
  method,
  variant = "outline",
}: PaymentMethodBadgeProps) => {
  const { label, icon: Icon } = methodConfig[method] || {
    label: method.replace(/_/g, " "),
    icon: Wallet,
  }

  return (
    <Badge variant={variant} className="gap-1.5">
      <Icon className="h-3 w-3" />
      {label}
    </Badge>
  )
}

