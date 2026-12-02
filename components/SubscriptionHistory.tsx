'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@clerk/nextjs';
import { fetchApi } from '@/lib/api-client';
import { CustomerSubscriptionDto } from '@/lib/api-types';
import { Loader2, Copy } from 'lucide-react';
import { toast } from 'sonner';

const dateTime = (value: string | null) =>
  value ? new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
const date = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const money = (pesewas: number | string) =>
  `₵${(Number(pesewas) / 100).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

const STATUS: Record<string, string> = {
  active: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  expired: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  exhausted: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  cancelled: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};

/** Lists subscriptions returned by the customer REST API. */
export function SubscriptionHistory() {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const [subscriptions, setSubscriptions] = useState<CustomerSubscriptionDto[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let cancelled = false;
    const loadSubscriptions = async () => {
      setIsLoading(true);
      try {
        const token = await getToken();
        const result = await fetchApi<CustomerSubscriptionDto[]>('/v1/customer/subscriptions/me', { token });
        if (!cancelled) setSubscriptions(result);
      } catch (error) {
        if (!cancelled) toast.error(error instanceof Error ? error.message : 'Failed to load subscriptions');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    void loadSubscriptions();
    return () => {
      cancelled = true;
    };
  }, [getToken, isLoaded, isSignedIn]);

  if (!isSignedIn) return null;
  if (isLoading) return <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>;
  if (subscriptions.length === 0) return null;

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">My packages</h2>
      {subscriptions.map((subscription) => {
        const progress = subscription.loadsTotal
          ? Math.round((subscription.loadsRemaining / subscription.loadsTotal) * 100)
          : 0;
        return (
          <div key={subscription.id} className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-foreground">{subscription.planName}</p>
                <p className="text-xs text-muted-foreground font-mono">{subscription.code}</p>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full capitalize ${STATUS[subscription.status] ?? 'bg-muted text-muted-foreground'}`}>
                {subscription.status.replace(/_/g, ' ')}
              </span>
            </div>

            <div className="mt-4">
              <div className="flex justify-between text-sm">
                <span><b className="text-foreground">{subscription.loadsRemaining}</b> <span className="text-muted-foreground">of {subscription.loadsTotal} washes left</span></span>
                <span className="text-muted-foreground">{progress}%</span>
              </div>
              <div className="mt-1.5 h-2 rounded-full bg-muted overflow-hidden">
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-y-1 text-sm">
              <dt className="text-muted-foreground">Bought</dt><dd className="text-right">{dateTime(subscription.createdAt)}</dd>
              <dt className="text-muted-foreground">Amount</dt><dd className="text-right">{money(subscription.planPricePesewas)}</dd>
              <dt className="text-muted-foreground">Valid until</dt><dd className="text-right">{date(subscription.expiresAt)}</dd>
            </dl>

            <button
              type="button"
              className="mt-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => {
                navigator.clipboard?.writeText(subscription.code);
                toast.success('Code copied!');
              }}
            >
              <Copy className="w-3 h-3" /> Copy code {subscription.code}
            </button>
          </div>
        );
      })}
    </section>
  );
}

export default SubscriptionHistory;
