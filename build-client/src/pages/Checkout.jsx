import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, CheckCircle2, LoaderCircle } from "lucide-react";
import api from "@/services/api";
import { initializePublicCheckout } from "@/services/billingService";

const plans = [
  { id:"starter", name:"Starter", description:"For smaller construction teams." },
  { id:"professional", name:"Professional", description:"For growing project teams." },
  { id:"business", name:"Business", description:"For multi-project operations." },
];

export default function Checkout() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [market,setMarket] = useState({market:"international",currency:"USD"});
  const [plan,setPlan] = useState(() => ["starter","professional","business"].includes(searchParams.get("plan")) ? searchParams.get("plan") : "professional");
  const [billingCycle,setBillingCycle] = useState(() => ["monthly","annual"].includes(searchParams.get("billing")) ? searchParams.get("billing") : "annual");
  const [email,setEmail] = useState("");
  const [companyName,setCompanyName] = useState("");
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");

  useEffect(() => { api.get("/payments/market").then(({data}) => setMarket(data?.pricing || market)).catch(()=>{}); }, []);
  const prices = useMemo(() => {
    const ngn = {starter:[40000,400000],professional:[80000,800000],business:[150000,1500000]};
    const usd = {starter:[399.99,3999],professional:[799.99,7999],business:[1499.99,14999]};
    return (market.market==="nigeria"?ngn:usd)[plan][billingCycle==="monthly"?0:1];
  },[market,plan,billingCycle]);

  async function submit(e) {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      const checkout = await initializePublicCheckout({email,companyName,planId:plan,billingCycle});
      if (!checkout?.authorizationUrl) throw new Error("Paystack checkout URL was not returned.");
      window.location.assign(checkout.authorizationUrl);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Unable to start payment.");
      setLoading(false);
    }
  }

  return <div className="min-h-screen bg-background px-4 py-10 sm:px-6">
    <div className="mx-auto max-w-4xl">
      <div className="mb-8 text-center"><p className="text-xs font-bold uppercase tracking-[.2em] text-primary">SiteVoxa</p><h1 className="mt-2 text-3xl font-bold">Start your construction workspace</h1><p className="mt-2 text-muted-foreground">Pay securely, then create your owner account in one step.</p></div>
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
        <div className="space-y-5 rounded-3xl border bg-card p-6 shadow-sm">
          <div><h2 className="font-semibold">Choose your plan</h2><div className="mt-3 grid gap-3 sm:grid-cols-3">{plans.map(p=><button type="button" key={p.id} onClick={()=>setPlan(p.id)} className={`rounded-2xl border p-4 text-left transition ${plan===p.id?"border-primary bg-primary/5":"hover:bg-muted/40"}`}><div className="font-semibold">{p.name}</div><p className="mt-1 text-xs text-muted-foreground">{p.description}</p>{plan===p.id&&<CheckCircle2 className="mt-3 h-4 w-4 text-primary"/>}</button>)}</div></div>
          <div><h2 className="font-semibold">Billing</h2><div className="mt-3 flex gap-2 rounded-xl bg-muted p-1"><button type="button" onClick={()=>setBillingCycle("monthly")} className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold ${billingCycle==="monthly"?"bg-background shadow-sm":""}`}>Monthly</button><button type="button" onClick={()=>setBillingCycle("annual")} className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold ${billingCycle==="annual"?"bg-background shadow-sm":""}`}>Annual</button></div></div>
          <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium">Email<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border bg-background px-3 py-3 outline-none focus:ring-2 focus:ring-primary/30" placeholder="you@company.com"/></label><label className="text-sm font-medium">Company name<input required value={companyName} onChange={e=>setCompanyName(e.target.value)} className="mt-2 w-full rounded-xl border bg-background px-3 py-3 outline-none focus:ring-2 focus:ring-primary/30" placeholder="Your Construction Company"/></label></div>
          {error&&<div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</div>}
          <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 text-sm font-bold text-primary-foreground disabled:opacity-60">{loading?<LoaderCircle className="h-4 w-4 animate-spin"/>:<ArrowRight className="h-4 w-4"/>}{loading?"Opening secure payment…":"Continue to Paystack"}</button>
        </div>
        <div className="h-fit rounded-3xl border bg-card p-6 shadow-sm"><p className="text-sm text-muted-foreground">Selected plan</p><div className="mt-2 text-2xl font-bold">{plans.find(p=>p.id===plan)?.name}</div><div className="mt-6 text-4xl font-bold">{new Intl.NumberFormat(undefined,{style:"currency",currency:market.currency}).format(prices)}<span className="text-sm font-medium text-muted-foreground">/{billingCycle==="annual"?"year":"month"}</span></div><p className="mt-2 text-sm text-muted-foreground">Market: {market.market==="nigeria"?"Nigeria":"International"} · {market.currency}</p><ul className="mt-6 space-y-3 text-sm text-muted-foreground"><li>✓ Private company workspace</li><li>✓ Unlimited team members</li><li>✓ Construction operations ERP</li><li>✓ Secure owner account activation</li></ul></div>
      </form>
    </div>
  </div>;
}