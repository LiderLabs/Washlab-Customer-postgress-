"use client"

import { CustomerPaymentDto } from "@/lib/api-types"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
import { PaymentStatusBadge } from "./PaymentStatusBadge"
import { PaymentMethodBadge } from "./PaymentMethodBadge"
import {
  CreditCard,
  Package,
  Calendar,
  DollarSign,
} from "lucide-react"
import { format } from "date-fns"

interface PaymentDetailsDialogProps {
  payment: CustomerPaymentDto | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export const PaymentDetailsDialog = ({
  payment,
  open,
  onOpenChange,
}: PaymentDetailsDialogProps) => {
  if (!payment) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh]">
        <ScrollArea className="max-h-[85vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-2xl font-bold">
              <CreditCard className="h-7 w-7 text-primary" />
              Payment Details
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Transaction ID: {payment.id.slice(-12).toUpperCase()}
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 space-y-6">
            {/* Status & Amount */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-1">Status</h3>
                <PaymentStatusBadge status={payment.status} size="lg" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-1">Amount</h3>
                <div className="flex items-center gap-2 text-2xl font-bold">
                  <DollarSign className="h-5 w-5" />
                  <span>
                    {payment.currency} {(Number(payment.amountPesewas) / 100).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            <Separator />

            {/* Payment Method */}
            <div>
              <h2 className="text-lg font-semibold flex items-center gap-2 mb-3">
                <CreditCard className="h-5 w-5 text-primary" />
                Payment Method
              </h2>
              <PaymentMethodBadge method={payment.method} variant="default" />
            </div>

            <Separator />

            {/* Order Details */}
            {payment.orderNumber && (
              <>
                <div>
                  <h2 className="text-lg font-semibold flex items-center gap-2 mb-3">
                    <Package className="h-5 w-5 text-primary" />
                    Order Details
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-sm">
                    <p>
                      <span className="text-muted-foreground">Order Number:</span>{" "}
                      <span className="font-medium">{payment.orderNumber}</span>
                    </p>
                  </div>
                </div>
                <Separator />
              </>
            )}

            {/* Transaction Details */}
            <div>
              <h2 className="text-lg font-semibold flex items-center gap-2 mb-3">
                <Calendar className="h-5 w-5 text-primary" />
                Transaction Timeline
              </h2>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-white shrink-0">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Payment Created</p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(payment.createdAt), "MMM d, yyyy 'at' hh:mm a")}
                    </p>
                  </div>
                </div>

              </div>
            </div>

            {/* Track Order Button */}
            {payment.orderNumber && (
              <>
                <Separator />
                <Button
                  className="w-full"
                  onClick={() => onOpenChange(false)}
                  asChild
                >
                  <a href={`/track?order=${payment.orderNumber}`}>
                    <Package className="h-4 w-4 mr-2" />
                    Track This Order
                  </a>
                </Button>
              </>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}

