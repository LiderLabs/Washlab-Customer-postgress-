'use client';

import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@clerk/nextjs';
import { fetchApi } from '@/lib/api-client';
import {
  CustomerBranchDto,
  SubscriptionPlanDto,
  SubscriptionPurchaseResponseDto,
  SubscriptionPurchaseStatusDto,
} from '@/lib/api-types';
import { useCurrentCustomer } from '@/hooks/use-current-customer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { PlanVoucher } from '@/components/VoucherCard';
import type { ReactNode } from 'react';
import { Check, CheckCircle2, Copy, Loader2, Repeat, ShieldCheck } from 'lucide-react';

const PAYSTACK_SRC = 'https://js.paystack.co/v1/inline.js';

function loadPaystack(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') return reject(new Error('No window'));
    if ((window as any).PaystackPop) return resolve();
    const existing = document.querySelector(`script[src="${PAYSTACK_SRC}"]`) as HTMLScriptElement | null;
    const onLoad = () => ((window as any).PaystackPop ? resolve() : reject(new Error('Payment library failed to load')));
    if (existing) {
      existing.addEventListener('load', onLoad);
      existing.addEventListener('error', () => reject(new Error('Payment library failed to load')));
      return;
    }
    const s = document.createElement('script');
    s.src = PAYSTACK_SRC;
    s.async = true;
    s.onload = onLoad;
    s.onerror = () => reject(new Error('Payment library failed to load'));
    document.body.appendChild(s);
  });
}

const money = (n: number) => `GHS ${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

type Stage = 'form' | 'creating' | 'paying' | 'confirming' | 'done' | 'error';

export default function SubscriptionPlans({ id, heading = 'Choose your package', promo }: { id?: string; heading?: string; promo?: ReactNode }) {
  const { customer } = useCurrentCustomer();
  const { getToken, isSignedIn } = useAuth();
  const isMember = !!isSignedIn && !!customer;
  const [branches, setBranches] = useState<CustomerBranchDto[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlanDto[] | undefined>(undefined);
  const [branchId, setBranchId] = useState('');
  const savedCampus = customer?.branchId;
  const campusAutoSet = useRef(false);
  const [status, setStatus] = useState<SubscriptionPurchaseStatusDto | null>(null);
  const [isLoadingPlans, setIsLoadingPlans] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadBranches = async () => {
      try {
        const result = await fetchApi<CustomerBranchDto[]>('/v1/branches?limit=100&offset=0');
        if (!cancelled) setBranches(result);
      } catch (error) {
        if (!cancelled) toast.error(error instanceof Error ? error.message : 'Failed to load branches');
      }
    };
    void loadBranches();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (campusAutoSet.current || !isMember || !savedCampus) return;
    if (!branches.some((branch) => branch.id === savedCampus)) return;
    campusAutoSet.current = true;
    setBranchId(savedCampus);
  }, [isMember, savedCampus, branches]);

  useEffect(() => {
    if (!branchId) {
      setPlans(undefined);
      return;
    }
    let cancelled = false;
    const loadPlans = async () => {
      setIsLoadingPlans(true);
      try {
        const result = await fetchApi<SubscriptionPlanDto[]>(
          `/v1/customer/subscriptions/plans?branchId=${encodeURIComponent(branchId)}`
        );
        if (!cancelled) setPlans(result);
      } catch (error) {
        if (!cancelled) {
          setPlans([]);
          toast.error(error instanceof Error ? error.message : 'Failed to load packages');
        }
      } finally {
        if (!cancelled) setIsLoadingPlans(false);
      }
    };
    void loadPlans();
    return () => {
      cancelled = true;
    };
  }, [branchId]);

  const [plan, setPlan] = useState<SubscriptionPlanDto | null>(null);
  const [stage, setStage] = useState<Stage>('form');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [reference, setReference] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const confirmedRef = useRef(false);
  const doneRef = useRef(false);

  const close = () => {
    if (stage === 'creating' || stage === 'paying' || stage === 'confirming') return;
    setPlan(null);
    setStage('form');
    setReference(null);
    setStatus(null);
    confirmedRef.current = false;
    doneRef.current = false;
    setCopied(false);
  };

  const confirmPayment = async (ref: string) => {
    setStage('confirming');
    for (let i = 0; i < 8 && !doneRef.current; i++) {
      try {
        const result = await fetchApi<SubscriptionPurchaseStatusDto>('/v1/customer/subscriptions/verify', {
          method: 'POST',
          body: { reference: ref },
        });
        setStatus(result);
        if (result.paymentStatus === 'success' && result.subscriptionStatus === 'active') {
          doneRef.current = true;
          setStage('done');
          return;
        }
      } catch (error) {
        console.error('Subscription verification attempt failed:', error);
      }
      await new Promise((r) => setTimeout(r, 2500));
    }
    if (!doneRef.current) setStage('error');
  };

  const buy = async () => {
    if (!plan) return;
    if (!isMember) {
      if (name.trim().length < 2) return toast.error('Please enter your name');
      if (phone.replace(/\D/g, '').length < 9) return toast.error('Please enter a valid phone number');
    }
    if (plan.applicableBranches?.length && !branchId) {
      return toast.error('Please select your campus first');
    }
    const key = process.env.NEXT_PUBLIC_PAYSTACK_KEY;
    if (!key) return toast.error('Payments are not configured yet. Please try again later.');

    setStage('creating');
    try {
      const token = isMember ? await getToken() : null;
      const init = isMember
        ? await fetchApi<SubscriptionPurchaseResponseDto>('/v1/customer/subscriptions/buy', {
            method: 'POST',
            token,
            body: { planId: plan.id, purchaseBranchId: branchId || undefined },
          })
        : await fetchApi<SubscriptionPurchaseResponseDto>('/v1/customer/subscriptions/guest-buy', {
            method: 'POST',
            body: {
            planId: plan.id,
            customerName: name.trim(),
            phoneNumber: phone.trim(),
            email: email.trim() || undefined,
              purchaseBranchId: branchId || undefined,
            },
          });
      setReference(init.reference);
      await loadPaystack();

      const phoneDigits = (isMember ? customer?.phoneNumber ?? '' : phone).replace(/\D/g, '');
      const payEmail = init.email || (isMember ? customer?.email : '') || `customer+${phoneDigits}@washlab.com`;

      confirmedRef.current = false;
      setStage('paying');
      const handler = (window as any).PaystackPop.setup({
        key,
        email: payEmail,
        amount: Number(init.amountPesewas),
        currency: 'GHS',
        ref: init.reference,
        channels: ['card', 'mobile_money'],
        callback: function () {
          confirmedRef.current = true;
          confirmPayment(init.reference);
        },
        onClose: function () {
          if (confirmedRef.current) return;
          // The window can close because the network dropped AFTER the customer approved on their phone.
          // Never claim "not charged". Check once; the webhook / recovery job will also activate it.
          setStage('form');
          const ref = init.reference;
          fetchApi<SubscriptionPurchaseStatusDto>('/v1/customer/subscriptions/verify', {
            method: 'POST',
            body: { reference: ref },
          })
            .then((result) => {
              setStatus(result);
              if (result.paymentStatus === 'success' && result.subscriptionStatus === 'active') {
                doneRef.current = true;
                setStage('done');
              } else {
                toast.info('Payment window closed. If you already approved the payment, your subscription will appear automatically.');
              }
            })
            .catch(() => {
              toast.info('Payment window closed. If you already approved the payment, your subscription will appear automatically.');
            });
        },
      });
      handler.openIframe();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not start payment');
      setStage('form');
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    toast.success('Code copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const couponsRef = useRef<HTMLDivElement>(null);
  const campusName = branches.find((branch) => branch.id === branchId)?.name;
  const pickCampus = (value: string) => {
    setBranchId(value);
    if (value && typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => couponsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    }
  };

  return (
    <div id={id} className="scroll-mt-24">
      <style>{'@keyframes wl-pop{0%,100%{transform:scale(1);box-shadow:0 0 0 0 hsl(var(--primary) / 0.5)}50%{transform:scale(1.04);box-shadow:0 0 0 10px hsl(var(--primary) / 0)}}.wl-pop{animation:wl-pop 1.8s ease-in-out infinite}@media (prefers-reduced-motion:reduce){.wl-pop{animation:none}}'}</style>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14 items-start">
        {/* LEFT: campus selection */}
        <div className="space-y-6 lg:sticky lg:top-44">
          <div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground">{heading}</h2>
            <p className="text-sm text-muted-foreground mt-2">Each wash is a full load: washing and drying included.</p>
          </div>
          <div>
            <Label htmlFor="wl-campus" className="text-base">Your campus</Label>
            <select
              id="wl-campus"
              value={branchId}
              onChange={(e) => pickCampus(e.target.value)}
              className="mt-2 w-full h-12 px-4 rounded-xl border-2 border-border bg-background text-base focus:outline-none focus:border-primary"
            >
              <option value="">Select campus...</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>{branch.name}</option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground mt-2">
              {branchId ? (isMember && branchId === savedCampus ? 'Showing packages for ' + (campusName ?? 'your campus') + ' (your campus). You can change it above.' : 'Showing packages for ' + (campusName ?? 'your campus') + '.') : 'Pick your campus to see the packages available there.'}
            </p>
          </div>
        </div>

        {/* RIGHT: promo images until a campus is chosen, then the coupons */}
        <div ref={couponsRef} className="scroll-mt-24 min-w-0">
          {!branchId ? (
            promo ?? (
              <div className="rounded-3xl border-2 border-dashed border-border p-10 text-center text-muted-foreground">
                <Repeat className="w-10 h-10 mx-auto mb-3 opacity-40" />
                <p className="text-sm">Select your campus to see the packages.</p>
              </div>
            )
          ) : isLoadingPlans || plans === undefined ? (
            <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
          ) : plans.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Repeat className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No packages available for {campusName ?? 'this campus'} yet.</p>
            </div>
          ) : (
            <div className="space-y-5">
              {plans.map((p) => (
                <div key={p.id} className="wl-coupon space-y-3">
                  <PlanVoucher plan={p} />
                  <Button className="wl-pop w-full h-12 font-bold" onClick={() => { setPlan(p); setStage('form'); }}>
                    Buy now
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Dialog open={!!plan && stage !== 'paying'} onOpenChange={(o) => !o && close()}>
        <DialogContent className="max-w-md">
          {stage === 'done' && status?.subscription ? (
            <div className="text-center space-y-4 py-2">
              <CheckCircle2 className="w-14 h-14 text-green-600 mx-auto" />
              <div>
                <DialogTitle className="text-xl">You&apos;re subscribed!</DialogTitle>
                <DialogDescription className="mt-1">
                  {status.subscription.planName} · {status.subscription.loadsTotal} full washes
                </DialogDescription>
              </div>
              <div className="rounded-2xl bg-primary/10 p-4">
                <p className="text-xs text-muted-foreground mb-1">Your subscription code</p>
                <p className="text-3xl font-mono font-extrabold tracking-wider text-primary">{status.subscription.code}</p>
                <Button variant="outline" size="sm" className="mt-3 gap-2" onClick={() => copyCode(status.subscription!.code)}>
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copied' : 'Copy code'}
                </Button>
              </div>
              <div className="text-left text-sm text-muted-foreground space-y-2 rounded-xl bg-muted/50 p-3">
                <p className="flex gap-2"><ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
                  Save this code. At the laundromat, give the attendant your code or phone number. You&apos;ll be sent a
                  verification code to read out. Never share it with anyone else.
                </p>
              </div>
              {!isMember && (
                <p className="text-xs text-muted-foreground">
                  Tip: sign up with this phone number to see your subscription and remaining washes in your account.
                </p>
              )}
              <Button className="w-full" onClick={() => { doneRef.current = true; close(); }}>Done</Button>
            </div>
          ) : stage === 'confirming' ? (
            <div className="text-center space-y-3 py-8">
              <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
              <DialogTitle>Confirming your payment…</DialogTitle>
              <DialogDescription>Please don&apos;t close this window.</DialogDescription>
            </div>
          ) : stage === 'error' ? (
            <div className="text-center space-y-3 py-6">
              <DialogTitle>We&apos;re still confirming your payment</DialogTitle>
              <DialogDescription>
                If you were charged, your subscription activates automatically, even if your connection dropped. This
                screen updates by itself. If it doesn&apos;t appear within 10 minutes, contact support with this reference:
              </DialogDescription>
              <p className="font-mono text-xs break-all bg-muted rounded-lg p-2">{reference}</p>
              <Button variant="outline" onClick={() => { doneRef.current = false; if (reference) confirmPayment(reference); }}>
                Check again
              </Button>
            </div>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>{plan?.name}</DialogTitle>
                <DialogDescription>
                  {plan && `${money(Number(plan.pricePesewas) / 100)} · ${plan.loadsIncluded} full washes · valid ${plan.validityDays} days`}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                {isMember ? (
                  <div className="rounded-xl bg-muted/50 p-3 text-sm">
                    Buying as <span className="font-semibold">{customer?.name}</span>
                    {customer?.phoneNumber ? <> · {customer.phoneNumber}</> : null}
                  </div>
                ) : (
                  <>
                    <div>
                      <Label>Full name</Label>
                      <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="mt-1" />
                    </div>
                    <div>
                      <Label>Phone number</Label>
                      <Input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" placeholder="024 123 4567" className="mt-1" />
                      <p className="text-xs text-muted-foreground mt-1">
                        Use the number the attendant can verify. The WhatsApp code is sent to it.
                      </p>
                    </div>
                    <div>
                      <Label>Email (optional)</Label>
                      <Input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="For your payment receipt" className="mt-1" />
                    </div>
                  </>
                )}

                <Button className="w-full h-12" onClick={buy} disabled={stage === 'creating' || stage === 'paying'}>
                  {stage === 'creating' || stage === 'paying' ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  {stage === 'paying' ? 'Waiting for payment…' : `Pay ${plan ? money(Number(plan.pricePesewas) / 100) : ''}`}
                </Button>
                <p className="text-[11px] text-center text-muted-foreground">Secure payment by Paystack · Card or Mobile Money</p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
