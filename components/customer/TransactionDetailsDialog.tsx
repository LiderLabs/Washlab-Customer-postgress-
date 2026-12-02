"use client"

import { CustomerLoyaltyTransactionDto } from "@/lib/api-types"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Calendar, Award, FileText, Package } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { Separator } from "@/components/ui/separator"

interface TransactionDetailsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  transaction: CustomerLoyaltyTransactionDto
}

export const TransactionDetailsDialog = ({
  open,
  onOpenChange,
  transaction,
}: TransactionDetailsDialogProps) => {
  const pointsChange = transaction.pointsDelta > 0 ? `+${transaction.pointsDelta}` : `${transaction.pointsDelta}`
  const isPositive = transaction.pointsDelta > 0
  const typeLabel = transaction.pointsDelta > 0 ? "Earned" : transaction.pointsDelta < 0 ? "Redeemed" : "Adjusted"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Transaction Details</DialogTitle>
          <DialogDescription>
            View detailed information about this loyalty point transaction
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Award className="h-4 w-4" />
              <span>Transaction Type</span>
            </div>
            <div className="font-medium">{typeLabel}</div>
          </div>

          <Separator />

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Award className="h-4 w-4" />
              <span>Points Change</span>
            </div>
            <div className="text-2xl font-bold">
              <span
                className={cn(
                  isPositive ? "text-green-600 dark:text-green-400" : "text-orange-600 dark:text-orange-400"
                )}
              >
                {pointsChange}
              </span>
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Award className="h-4 w-4" />
              <span>Balance After</span>
            </div>
            <div className="text-lg font-semibold">{transaction.balanceAfter} points</div>
          </div>

          {transaction.orderId && (
            <>
              <Separator />
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Package className="h-4 w-4" />
                  <span>Order ID</span>
                </div>
                <p className="text-sm font-medium">{transaction.orderId}</p>
              </div>
            </>
          )}

          {transaction.reason && (
            <>
              <Separator />
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <FileText className="h-4 w-4" />
                  <span>Description</span>
                </div>
                <p className="text-sm">{transaction.reason}</p>
              </div>
            </>
          )}

          <Separator />

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>Date & Time</span>
            </div>
            <p className="text-sm">
              {format(new Date(transaction.createdAt), "MMMM d, yyyy 'at' h:mm a")}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

