// Run from the CUSTOMER repo root: node apply-voucher-customer.cjs
// Needs components/VoucherCard.tsx copied in first.
// Swaps the coupon cards (subscribe page) and the "My subscriptions" cards for the voucher design.
// Payment, Paystack and verify code is NOT touched.
const fs = require('fs');
const path = require('path');

if (!fs.existsSync(path.join('components', 'VoucherCard.tsx'))) {
  console.error('components\\VoucherCard.tsx is missing. Copy it there first.'); process.exit(1);
}
const count = (s, a) => s.split(a).length - 1;
function load(f) {
  if (!fs.existsSync(f)) { console.error('Not found: ' + f); process.exit(1); }
  const raw = fs.readFileSync(f, 'utf8');
  return { f, crlf: raw.includes('\r\n'), text: raw.replace(/\r\n/g, '\n') };
}
function save(d) { fs.writeFileSync(d.f, d.crlf ? d.text.replace(/\n/g, '\r\n') : d.text, 'utf8'); }
function once(d, name, from, to) {
  const n = count(d.text, from);
  if (n !== 1) { console.error('Anchor mismatch in ' + d.f + ' (' + name + '): found ' + n + ', expected 1. Nothing changed.'); process.exit(1); }
  d.text = d.text.replace(from, () => to);
}

const plans = load(path.join('components', 'customer', 'SubscriptionPlans.tsx'));
const mine = load(path.join('components', 'customer', 'CustomerSubscriptions.tsx'));
if (plans.text.includes('PlanVoucher') && mine.text.includes('OwnedVoucher')) { console.log('Already applied. Nothing to do.'); process.exit(0); }

// ---------- SubscriptionPlans.tsx
if (!plans.text.includes('PlanVoucher')) {
  if (!plans.text.includes('wl-coupon')) { console.error('Run apply-campus-coupons.cjs first (coupon block not found). Nothing changed.'); process.exit(1); }
  once(plans, 'import', "import { toast } from 'sonner';", "import { toast } from 'sonner';\nimport { PlanVoucher } from '@/components/VoucherCard';");
  const startMarker = "{plans.map((p: any) => (\n                <div key={p._id} className=\"wl-coupon";
  const a = plans.text.indexOf(startMarker);
  if (a < 0 || count(plans.text, startMarker) !== 1) { console.error('Could not find the coupon list. Nothing changed.'); process.exit(1); }
  const endMarker = "\n              ))}\n";
  const b = plans.text.indexOf(endMarker, a);
  if (b < 0) { console.error('Could not find the end of the coupon list. Nothing changed.'); process.exit(1); }
  const replacement = [
    "{plans.map((p: any) => (",
    "                <div key={p._id} className=\"wl-coupon space-y-3\">",
    "                  <PlanVoucher plan={p} />",
    "                  <Button className=\"wl-pop w-full h-12 font-bold\" onClick={() => { setPlan(p); setStage('form'); }}>",
    "                    Buy now",
    "                  </Button>",
    "                </div>",
    "              ))}",
  ].join('\n');
  plans.text = plans.text.slice(0, a) + replacement + plans.text.slice(b + endMarker.length - 1);
}

// ---------- CustomerSubscriptions.tsx
if (!mine.text.includes('OwnedVoucher')) {
  once(mine, 'import', "import SubscriptionPlans from './SubscriptionPlans';", "import SubscriptionPlans from './SubscriptionPlans';\nimport { OwnedVoucher } from '@/components/VoucherCard';");
  const startA = "              const pct = s.loadsTotal ? Math.round((s.loadsRemaining / s.loadsTotal) * 100) : 0;\n              return (\n                <Card key={s._id}>";
  const endA = "                </Card>\n              );\n            })}";
  if (count(mine.text, startA) !== 1 || count(mine.text, endA) !== 1) { console.error('Anchor mismatch in CustomerSubscriptions.tsx (subscription card). Nothing changed.'); process.exit(1); }
  const a = mine.text.indexOf(startA);
  const b = mine.text.indexOf(endA);
  if (b < a) { console.error('Anchors out of order. Nothing changed.'); process.exit(1); }
  const replacement = [
    "              return (",
    "                <div key={s._id} className=\"space-y-2\">",
    "                  <OwnedVoucher sub={s} />",
    "                  <button",
    "                    type=\"button\"",
    "                    className=\"inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground\"",
    "                    onClick={() => { navigator.clipboard?.writeText(s.code); toast.success('Code copied!'); }}",
    "                  >",
    "                    <Copy className=\"w-3 h-3\" /> Copy code {s.code}",
    "                  </button>",
    "                </div>",
    "              );",
    "            })}",
  ].join('\n');
  mine.text = mine.text.slice(0, a) + replacement + mine.text.slice(b + endA.length);
}

save(plans); save(mine);
console.log('Applied. (git is your backup: git checkout to undo)');
