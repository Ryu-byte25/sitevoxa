import { useEffect, useState } from "react";
import { CreditCard, CalendarDays, CheckCircle2, ReceiptText } from "lucide-react";
import { getPaymentHistory, getSubscription } from "@/services/billingService";

const money = (minor, currency) => new Intl.NumberFormat(undefined, { style: "currency", currency: currency || "USD" }).format(Number(minor || 0) / 100);
const date = value => value ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value)) : "—";

export default function Billing() {
  const [subscription, setSubscription] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getSubscription(), getPaymentHistory()])
      .then(([sub, history]) => { setSubscription(sub); setPayments(history); })
      .catch(err => setError(err?.response?.data?.message || "Unable to load billing information."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-6 sm:p-8"><p className="text-sm text-muted-foreground">Loading billing…</p></div>;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Company settings</p><h1 className="mt-2 text-2xl font-bold sm:text-3xl">Billing & Subscription</h1><p className="mt-2 text-sm text-muted-foreground">Your SiteVoxa plan, renewal period and payment history.</p></div>
      {error && <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{error}</div>}
      {!subscription ? <div className="rounded-2xl border bg-card p-6"><h2 className="font-semibold">No active subscription</h2><p className="mt-2 text-sm text-muted-foreground">Choose a plan from the SiteVoxa website to activate this workspace.</p></div> : <>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border bg-card p-5 shadow-sm"><div className="flex items-center gap-2 text-sm text-muted-foreground"><CreditCard className="h-4 w-4"/>Current plan</div><div className="mt-3 text-2xl font-bold">{subscription.plan_name}</div><div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600"><CheckCircle2 className="h-3.5 w-3.5"/>{subscription.status}</div></div>
          <div className="rounded-2xl border bg-card p-5 shadow-sm"><div className="flex items-center gap-2 text-sm text-muted-foreground"><CalendarDays className="h-4 w-4"/>Billing</div><div className="mt-3 text-2xl font-bold capitalize">{subscription.billing_cycle}</div><p className="mt-2 text-sm text-muted-foreground">Renews {date(subscription.current_period_end)}</p></div>
          <div className="rounded-2xl border bg-card p-5 shadow-sm"><div className="flex items-center gap-2 text-sm text-muted-foreground"><ReceiptText className="h-4 w-4"/>Payment provider</div><div className="mt-3 text-2xl font-bold capitalize">{subscription.provider || "—"}</div><p className="mt-2 text-sm text-muted-foreground">Billed in {subscription.currency}</p></div>
        </div>
        <div className="overflow-hidden rounded-2xl border bg-card shadow-sm"><div className="border-b p-5"><h2 className="font-semibold">Payment history</h2></div><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-muted/40 text-muted-foreground"><tr><th className="px-5 py-3 font-medium">Date</th><th className="px-5 py-3 font-medium">Plan</th><th className="px-5 py-3 font-medium">Amount</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium">Reference</th></tr></thead><tbody>{payments.length ? payments.map(p => <tr key={p.id} className="border-t"><td className="px-5 py-4">{date(p.paid_at || p.created_at)}</td><td className="px-5 py-4">{p.plan_name}</td><td className="px-5 py-4 font-medium">{money(p.amount_minor, p.currency)}</td><td className="px-5 py-4 capitalize">{p.status}</td><td className="px-5 py-4 font-mono text-xs text-muted-foreground">{p.reference}</td></tr>) : <tr><td colSpan="5" className="px-5 py-8 text-center text-muted-foreground">No payments yet.</td></tr>}</tbody></table></div></div>
      </>}
    </div>
  );
}
