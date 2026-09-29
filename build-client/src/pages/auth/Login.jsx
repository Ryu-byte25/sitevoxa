import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, Loader2, LockKeyhole, Mail, ArrowRight } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function Login() {
  const { login, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate(); const location = useLocation();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false); const [loading, setLoading] = useState(false); const [error, setError] = useState("");

  useEffect(() => { if (!authLoading && isAuthenticated) navigate(location.state?.from?.pathname || "/", { replace: true }); }, [authLoading,isAuthenticated,location.state,navigate]);
  if (authLoading) return <div className="flex min-h-screen items-center justify-center bg-background"><div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin"/>Loading SiteVoxa...</div></div>;
  if (isAuthenticated) return null;

  async function handleSubmit(event) {
    event.preventDefault(); setError(""); const normalizedEmail=email.trim().toLowerCase();
    if (!normalizedEmail) return setError("Please enter your email address."); if (!password) return setError("Please enter your password.");
    try { setLoading(true); await login({email:normalizedEmail,password}); navigate(location.state?.from?.pathname || "/",{replace:true}); }
    catch (e) { setError(e?.response?.data?.message || e?.message || "Unable to sign in. Please check your credentials and try again."); }
    finally { setLoading(false); }
  }

  return <motion.div initial={{opacity:0}} animate={{opacity:1}} className="min-h-screen bg-background"><div className="grid min-h-screen lg:grid-cols-2">
    <motion.div initial={{opacity:0,x:-24}} animate={{opacity:1,x:0}} className="relative hidden overflow-hidden bg-primary lg:flex lg:flex-col lg:justify-between"><div className="absolute inset-0 bg-black/10"/><div className="relative z-10 p-10"><div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-primary shadow-lg"><span className="text-lg font-bold">SV</span></div><div><p className="text-xl font-bold text-white">SiteVoxa</p><p className="text-sm text-white/70">Construction Management</p></div></div></div><div className="relative z-10 max-w-xl p-10 pb-16"><p className="mb-4 text-sm font-medium uppercase tracking-[0.2em] text-white/60">Welcome back</p><h1 className="text-4xl font-bold leading-tight text-white xl:text-5xl">Manage your projects.<br/>Build with confidence.</h1><p className="mt-6 max-w-lg text-base leading-7 text-white/75">Keep your construction projects, teams, documents, tasks and communication connected in one powerful workspace.</p></div></motion.div>
    <motion.div initial={{opacity:0,x:24}} animate={{opacity:1,x:0}} className="flex min-h-screen items-center justify-center px-6 py-12"><div className="w-full max-w-md">
      <div className="mb-8"><div className="mb-4 flex items-center justify-between gap-4"><span className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Secure workspace access</span><Link to="/register" className="group inline-flex items-center gap-1.5 text-sm font-semibold text-primary">Create account<ArrowRight className="h-3.5 w-3.5"/></Link></div><h2 className="text-3xl font-bold tracking-tight">Sign in</h2><p className="mt-2 text-sm text-muted-foreground">Sign in to access your SiteVoxa workspace.</p></div>
      {location.state?.passwordReset && <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Password updated. You can sign in with your new password.</div>}
      <AnimatePresence>{error&&<motion.div initial={{opacity:0}} animate={{opacity:1}} className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</motion.div>}</AnimatePresence>
      <form onSubmit={handleSubmit} className="space-y-5"><div><label htmlFor="email" className="mb-2 block text-sm font-medium">Email address</label><div className="relative"><Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><input id="email" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@company.com" className="h-12 w-full rounded-xl border border-border bg-background pl-10 pr-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"/></div></div>
      <div><div className="mb-2 flex items-center justify-between"><label htmlFor="password" className="text-sm font-medium">Password</label><Link to="/forgot-password" className="text-sm font-semibold text-primary hover:opacity-80">Forgot password?</Link></div><div className="relative"><LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><input id="password" type={showPassword?"text":"password"} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" className="h-12 w-full rounded-xl border border-border bg-background pl-10 pr-11 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"/><button type="button" onClick={()=>setShowPassword(v=>!v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">{showPassword?<EyeOff className="h-4 w-4"/>:<Eye className="h-4 w-4"/>}</button></div></div>
      <button type="submit" disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60">{loading&&<Loader2 className="h-4 w-4 animate-spin"/>}{loading?"Signing in...":"Sign in"}</button></form><p className="mt-8 text-center text-xs text-muted-foreground">Secure access to your SiteVoxa workspace.</p>
    </div></motion.div>
  </div></motion.div>;
}