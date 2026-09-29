import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, Loader2, LockKeyhole } from "lucide-react";
import api from "@/services/api";

export default function ResetPassword() {
  const [params] = useSearchParams(); const navigate = useNavigate();
  const token = params.get("token") || "";
  const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false); const [loading, setLoading] = useState(false); const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault(); setError("");
    if (!token) return setError("This reset link is missing its security token. Request a new link.");
    if (password.length < 8) return setError("Password must be at least 8 characters long.");
    if (password !== confirm) return setError("The passwords do not match.");
    try {
      setLoading(true); await api.post("/auth/reset-password", { token, password });
      navigate("/login", { replace: true, state: { passwordReset: true } });
    } catch (err) { setError(err?.response?.data?.message || "Unable to reset your password."); }
    finally { setLoading(false); }
  }

  return <div className="flex min-h-screen items-center justify-center bg-background px-6 py-12"><div className="w-full max-w-md">
    <p className="text-sm font-semibold text-primary">SITEVOXA</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Choose a new password</h1><p className="mt-3 mb-8 text-sm text-muted-foreground">Use at least 8 characters. Your reset link can only be used once.</p>
    {error && <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
    <form onSubmit={submit} className="space-y-5">
      {[{id:"password",label:"New password",value:password,set:setPassword},{id:"confirm",label:"Confirm new password",value:confirm,set:setConfirm}].map((field)=><div key={field.id}><label htmlFor={field.id} className="mb-2 block text-sm font-medium">{field.label}</label><div className="relative"><LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><input id={field.id} type={show?"text":"password"} required value={field.value} onChange={(e)=>field.set(e.target.value)} className="h-12 w-full rounded-xl border border-border bg-background pl-10 pr-11 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"/>{field.id==="password" && <button type="button" onClick={()=>setShow(v=>!v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">{show?<EyeOff className="h-4 w-4"/>:<Eye className="h-4 w-4"/>}</button>}</div></div>)}
      <button disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-60">{loading&&<Loader2 className="h-4 w-4 animate-spin"/>}{loading?"Updating...":"Reset password"}</button>
    </form><p className="mt-6 text-center text-sm text-muted-foreground"><Link className="font-semibold text-primary" to="/login">Return to sign in</Link></p>
  </div></div>;
}