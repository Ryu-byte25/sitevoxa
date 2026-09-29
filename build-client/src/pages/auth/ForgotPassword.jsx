import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Loader2, Mail } from "lucide-react";
import api from "@/services/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault(); setError(""); setMessage("");
    try {
      setLoading(true);
      const { data } = await api.post("/auth/forgot-password", { email: email.trim().toLowerCase() });
      setMessage(data?.message || "If an account exists for that email, a reset link has been sent.");
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to request a password reset right now.");
    } finally { setLoading(false); }
  }

  return <div className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
    <div className="w-full max-w-md">
      <Link to="/login" className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4"/>Back to sign in</Link>
      <div className="mb-8"><p className="text-sm font-semibold text-primary">SITEVOXA</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Forgot your password?</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Enter the email attached to your SiteVoxa account. We’ll send you a secure reset link.</p></div>
      {message && <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300">{message}</div>}
      {error && <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      <form onSubmit={submit} className="space-y-5">
        <div><label htmlFor="email" className="mb-2 block text-sm font-medium">Email address</label><div className="relative"><Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><input id="email" type="email" required autoComplete="email" value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="you@company.com" className="h-12 w-full rounded-xl border border-border bg-background pl-10 pr-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"/></div></div>
        <button disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-60">{loading && <Loader2 className="h-4 w-4 animate-spin"/>}{loading ? "Sending..." : "Send reset link"}</button>
      </form>
    </div>
  </div>;
}