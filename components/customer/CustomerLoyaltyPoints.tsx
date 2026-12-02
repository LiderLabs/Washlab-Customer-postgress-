"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@clerk/nextjs"
import { fetchApi } from "@/lib/api-client"
import { CustomerLoyaltyBalanceDto, CustomerLoyaltyTransactionDto } from "@/lib/api-types"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { LoyaltyTransactionTable } from "./LoyaltyTransactionTable"
import { TransactionDetailsDialog } from "./TransactionDetailsDialog"
import { Award, Gift, Target, Loader2, History } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

export default function CustomerLoyaltyPoints() {
  const { getToken, isLoaded, isSignedIn } = useAuth()
  const [selectedTransaction, setSelectedTransaction] = useState<CustomerLoyaltyTransactionDto | null>(null)
  const [loyaltyBalance, setLoyaltyBalance] = useState<CustomerLoyaltyBalanceDto | null>(null)
  const [allTransactions, setAllTransactions] = useState<CustomerLoyaltyTransactionDto[]>([])
  const [isLoadingBalance, setIsLoadingBalance] = useState(true)
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(true)
  const [isLoadingMoreTransactions, setIsLoadingMoreTransactions] = useState(false)
  const [hasMoreTransactions, setHasMoreTransactions] = useState(false)

  useEffect(() => {
    if (!isLoaded) return
    if (!isSignedIn) {
      setIsLoadingBalance(false)
      setIsLoadingTransactions(false)
      return
    }

    let cancelled = false
    const loadLoyalty = async () => {
      try {
        const token = await getToken()
        const [balance, transactions] = await Promise.all([
          fetchApi<CustomerLoyaltyBalanceDto>("/v1/customers/loyalty", { token }),
          fetchApi<CustomerLoyaltyTransactionDto[]>("/v1/customers/loyalty/transactions?limit=20&offset=0", { token }),
        ])
        if (cancelled) return
        setLoyaltyBalance(balance)
        setAllTransactions(transactions)
        setHasMoreTransactions(transactions.length === 20)
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "Failed to load loyalty information")
        }
      } finally {
        if (!cancelled) {
          setIsLoadingBalance(false)
          setIsLoadingTransactions(false)
        }
      }
    }

    void loadLoyalty()
    return () => {
      cancelled = true
    }
  }, [getToken, isLoaded, isSignedIn])

  const loadMoreTransactions = async () => {
    if (isLoadingMoreTransactions) return
    setIsLoadingMoreTransactions(true)
    try {
      const token = await getToken()
      const nextTransactions = await fetchApi<CustomerLoyaltyTransactionDto[]>(
        `/v1/customers/loyalty/transactions?limit=20&offset=${allTransactions.length}`,
        { token }
      )
      setAllTransactions((transactions) => [...transactions, ...nextTransactions])
      setHasMoreTransactions(nextTransactions.length === 20)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load more transactions")
    } finally {
      setIsLoadingMoreTransactions(false)
    }
  }

  const currentPoints = loyaltyBalance?.points ?? 0
  const totalEarned = loyaltyBalance?.totalEarned ?? 0

  const currentProgress = currentPoints % 10
  const pointsUntilNextReward = 10 - currentProgress
  const progressPercentage = (currentProgress / 10) * 100
  const freeWashesEarned = Math.floor(totalEarned / 10)

  const hasEarnedReward = currentPoints >= 10 && currentProgress === 0

  return (
    <div className='space-y-6'>
      <div>
        <h1 className='text-3xl font-bold'>Loyalty Points</h1>
        <p className='text-muted-foreground mt-1'>
          Track your loyalty points and rewards
        </p>
      </div>

      {/* Stats Cards - Total Earned removed */}
      <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium'>Current Balance</CardTitle>
            <Award className='h-4 w-4 text-muted-foreground' />
          </CardHeader>
          <CardContent>
            {isLoadingBalance ? (
              <Loader2 className='h-6 w-6 animate-spin text-muted-foreground' />
            ) : (
              <>
                <div className='text-2xl font-bold'>{currentPoints}</div>
                <p className='text-xs text-muted-foreground'>Available points</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium'>Free Washes Earned</CardTitle>
            <Gift className='h-4 w-4 text-muted-foreground' />
          </CardHeader>
          <CardContent>
            {isLoadingBalance ? (
              <Loader2 className='h-6 w-6 animate-spin text-muted-foreground' />
            ) : (
              <>
                <div className='text-2xl font-bold'>{freeWashesEarned}</div>
                <p className='text-xs text-muted-foreground'>Rewards earned</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium'>Next Reward</CardTitle>
            <Target className='h-4 w-4 text-muted-foreground' />
          </CardHeader>
          <CardContent>
            {isLoadingBalance ? (
              <Loader2 className='h-6 w-6 animate-spin text-muted-foreground' />
            ) : (
              <>
                <div className='text-2xl font-bold'>
                  {hasEarnedReward ? "🎉 Ready!" : pointsUntilNextReward}
                </div>
                <p className='text-xs text-muted-foreground'>
                  {hasEarnedReward ? "Free wash available" : "points to next reward"}
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Progress Card */}
      <Card>
        <CardHeader>
          <CardTitle>Progress to Next Reward</CardTitle>
          <CardDescription>Earn 10 points to get a free wash</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingBalance ? (
            <div className='flex items-center justify-center py-8'>
              <Loader2 className='h-8 w-8 animate-spin text-muted-foreground' />
            </div>
          ) : (
            <div className='space-y-4'>
              <div className='space-y-2'>
                <div className='flex items-center justify-between text-sm'>
                  <span className='font-medium'>
                    {hasEarnedReward ? "🎉 Free wash earned!" : `${pointsUntilNextReward} points to go`}
                  </span>
                  <span className='text-muted-foreground'>{currentProgress}/10 points</span>
                </div>
                <div className='relative h-4 w-full overflow-hidden rounded-full bg-muted'>
                  <div
                    className={cn(
                      "h-full transition-all duration-500",
                      hasEarnedReward
                        ? "bg-gradient-to-r from-green-500 to-emerald-500"
                        : "bg-gradient-to-r from-purple-500 to-pink-500"
                    )}
                    style={{ width: `${hasEarnedReward ? 100 : progressPercentage}%` }}
                  />
                </div>
              </div>
              {hasEarnedReward && (
                <div className='rounded-lg bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 p-4'>
                  <p className='text-sm font-medium text-green-900 dark:text-green-100'>
                    🎉 Congratulations! You&apos;ve earned a free wash! Redeem it on your next order.
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Transaction History */}
      <Card>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <History className='h-5 w-5' />
            Transaction History
          </CardTitle>
          <CardDescription>View all your loyalty point transactions</CardDescription>
        </CardHeader>
        <CardContent>
          <LoyaltyTransactionTable
            transactions={allTransactions}
            isLoading={isLoadingTransactions}
            onViewDetails={setSelectedTransaction}
          />
          {hasMoreTransactions && (
            <div className='flex justify-center mt-6'>
              <Button
                variant='outline'
                onClick={() => void loadMoreTransactions()}
                disabled={isLoadingMoreTransactions}
              >
                {isLoadingMoreTransactions ? (
                  <>
                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                    Loading...
                  </>
                ) : (
                  "Load More"
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedTransaction && (
        <TransactionDetailsDialog
          open={!!selectedTransaction}
          onOpenChange={(open) => !open && setSelectedTransaction(null)}
          transaction={selectedTransaction}
        />
      )}
    </div>
  )
}