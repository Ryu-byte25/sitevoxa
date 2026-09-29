import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, LoaderCircle, XCircle } from "lucide-react";
import { verifyPayment } from "@/services/billingService";

export default function PaymentSuccess() {
  const [params] = useSearchParams();
  const reference = params.get("reference") || params.get("trxref");
  const [state, setState] = useState({ status: "verifying", message: "Verifying your payment securely…" });

  useEffect(() => {
    if (!reference) { setState({ status: "error", message: "No payment reference was returned." }); return; }
    verifyPayment(reference)
      .then(result => setState(result?.payment?.status === "successful" ? { status: "success", message: "Your SiteVoxa subscription is active." } : { status: "pending", message: "Your payment is still being confirmed. Please refresh shortly." }))
      .catch(err => setState({ status: "error", message: err?.response?.data?.message || "We could not verify this payment." }));
  }, [reference]);

  const Icon = state.status === "success" ? CheckCircle2 : state.status === "error" ? XCircle : LoaderCircle;
  return <div className="grid min-h-screen place-items-center bg-background p-6"><div className="w-full max-w-lg rounded-3xl border bg-card p-8 text-center shadow-xl"><Icon className={`mx-auto h-12 w-12 ${state.status === "verifying" ? "animate-spin" : ""}`} /><p className="mt-5 text-xs font-semibold uppercase tracking-[.18em] text-muted-foreground">SiteVoxa checkout</p><h1 className="mt-2 text-2xl font-bold">{state.status === "success" ? "Welcome to SiteVoxa" : state.status === "error" ? "Payment verification issue" : "Confirming payment"}</h1><p className="mt-3 text-sm text-muted-foreground">{state.message}</p>{state.status === "success" && <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center"><Link to="/" className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">Continue to workspace</Link><Link to="/billing" className="rounded-xl border px-5 py-3 text-sm font-semibold">View billing</Link></div>}{state.status === "error" && <Link to="/billing" className="mt-7 inline-block rounded-xl border px-5 py-3 text-sm font-semibold">Open billing</Link>}</div></div>;
}
