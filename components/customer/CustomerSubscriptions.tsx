'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@clerk/nextjs';
import { fetchApi } from '@/lib/api-client';
import { CustomerSubscriptionDto } from '@/lib/api-types';
import { Loader2, Repeat, Copy } from 'lucide-react';
import { toast } from 'sonner';
import SubscriptionPlans from './SubscriptionPlans';
import { OwnedVoucher } from '@/components/VoucherCard';

export default function CustomerSubscriptions() {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const [subscriptions, setSubscriptions] = useState<CustomerSubscriptionDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setSubscriptions([]);
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    const loadSubscriptions = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const token = await getToken();
        const result = await fetchApi<CustomerSubscriptionDto[]>('/v1/customer/subscriptions/me', { token });
        if (!cancelled) setSubscriptions(result);
      } catch (error) {
        if (!cancelled) {
          const message = error instanceof Error ? error.message : 'Failed to load subscriptions';
          setLoadError(message);
          toast.error(message);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    void loadSubscriptions();
    return () => {
      cancelled = true;
    };
  }, [getToken, isLoaded, isSignedIn]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Subscriptions</h1>
        <p className="text-muted-foreground mt-1">Your laundry packages and remaining washes</p>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">My subscriptions</h2>
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : loadError ? (
          <p className="text-sm text-destructive">{loadError}</p>
        ) : subscriptions.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
            <Repeat className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">You don&apos;t have a subscription yet. Pick a package below.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {subscriptions.map((subscription) => (
              <div key={subscription.id} className="space-y-2">
                <OwnedVoucher sub={subscription} />
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                  onClick={() => {
                    navigator.clipboard?.writeText(subscription.code);
                    toast.success('Code copied!');
                  }}
                >
                  <Copy className="w-3 h-3" /> Copy code {subscription.code}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <SubscriptionPlans heading="Buy a package" />
    </div>
  );
}
