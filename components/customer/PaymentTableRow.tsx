"use client"

import { CustomerPaymentDto } from "@/lib/api-types"
import { Button } from "@/components/ui/button"
import { PaymentStatusBadge } from "./PaymentStatusBadge"
import { PaymentMethodBadge } from "./PaymentMethodBadge"
import {
  TableRow,
  TableCell,
} from "@/components/ui/table"
import {
  Eye,
  Calendar,
  DollarSign,
  CreditCard,
  Package,
} from "lucide-react"
import { format } from "date-fns"

interface PaymentTableRowProps {
  payment: CustomerPaymentDto
  onViewDetails: (payment: CustomerPaymentDto) => void
}

export const PaymentTableRow = ({
  payment,
  onViewDetails,
}: PaymentTableRowProps) => {
  return (
    <TableRow className="hover:bg-muted/50 cursor-pointer" onClick={() => onViewDetails(payment)}>
      {/* Transaction ID */}
      <TableCell className="font-medium whitespace-nowrap">
        <div className="flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-muted-foreground shrink-0" />
          <span className="font-mono text-sm">{payment.id.slice(-8).toUpperCase()}</span>
        </div>
      </TableCell>

      {/* Order Number */}
      <TableCell className="whitespace-nowrap">
        {payment.orderNumber ? (
          <div className="flex items-center gap-2">
            <Package className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-sm">{payment.orderNumber}</span>
          </div>
        ) : (
          <span className="text-sm text-muted-foreground">N/A</span>
        )}
      </TableCell>

      {/* Amount */}
      <TableCell className="whitespace-nowrap">
        <div className="flex items-center gap-1">
          <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="font-semibold">
            {payment.currency} {(Number(payment.amountPesewas) / 100).toFixed(2)}
          </span>
        </div>
      </TableCell>

      {/* Payment Method */}
      <TableCell className="whitespace-nowrap">
        <PaymentMethodBadge method={payment.method} />
      </TableCell>

      {/* Status */}
      <TableCell className="whitespace-nowrap">
        <PaymentStatusBadge status={payment.status} size="sm" />
      </TableCell>

      {/* Date */}
      <TableCell className="whitespace-nowrap">
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Calendar className="h-3.5 w-3.5" />
          <span>{format(new Date(payment.createdAt), "MMM d, yyyy")}</span>
        </div>
      </TableCell>

      {/* Actions */}
      <TableCell className="whitespace-nowrap">
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation()
            onViewDetails(payment)
          }}
        >
          <Eye className="h-4 w-4 mr-2" />
          View
        </Button>
      </TableCell>
    </TableRow>
  )
}

