import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Building2,
  Check,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  Phone,
  User,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";
import { register as registerAccount } from "@/services/authService";

const pageTransition = {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
};

const inputClass =
  "h-12 w-full rounded-xl border border-border bg-background/90 pl-10 pr-4 text-sm outline-none transition-all duration-200 placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60";

function Field({ icon: Icon, label, id, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input id={id} className={inputClass} {...props} />
      </div>
    </div>
  );
}

export default function Register() {
  const { isAuthenticated, loading: authLoading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    companyName: "",
    companyEmail: "",
    companyPhone: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate("/", { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate]);

  const passwordChecks = useMemo(
    () => ({
      length: form.password.length >= 8,
      match:
        Boolean(form.confirmPassword) &&
        form.password === form.confirmPassword,
    }),
    [form.password, form.confirmPassword]
  );

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const values = Object.fromEntries(
      Object.entries(form).map(([key, value]) => [key, value.trim()])
    );

    if (!values.firstName || !values.lastName) {
      setError("Please enter your first and last name.");
      return;
    }

    if (!values.companyName) {
      setError("Please enter your company name.");
      return;
    }

    if (!values.email) {
      setError("Please enter your email address.");
      return;
    }

    if (!values.password || values.password.length < 8) {
      setError("Your password must be at least 8 characters long.");
      return;
    }

    if (values.password !== values.confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      await registerAccount({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email.toLowerCase(),
        phone: values.phone || undefined,
        password: values.password,
        companyName: values.companyName,
        companyEmail: values.companyEmail || values.email.toLowerCase(),
        companyPhone: values.companyPhone || values.phone || undefined,
      });

      // Registration creates the company + owner. Sign the new owner in immediately
      // so onboarding flows directly into the new workspace.
      await login({
        email: values.email.toLowerCase(),
        password: values.password,
      });

      setSuccess("Your SiteVoxa workspace is ready. Opening it now…");

      const destination = location.state?.from?.pathname || "/";
      window.setTimeout(() => navigate(destination, { replace: true }), 350);
    } catch (registrationError) {
      console.error("Registration failed:", registrationError);
      setError(
        registrationError?.response?.data?.message ||
          registrationError?.message ||
          "Unable to create your SiteVoxa account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  if (authLoading || isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-green-400/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="grid min-h-screen lg:grid-cols-[0.9fr_1.1fr]">
        <motion.div
          initial={{ opacity: 0, x: -35 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative hidden overflow-hidden bg-primary lg:flex lg:flex-col lg:justify-between"
        >
          <div className="absolute inset-0 bg-black/10" />
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            className="relative z-10 p-10"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-primary shadow-xl">
                <span className="text-lg font-bold">BS</span>
              </div>
              <div>
                <p className="text-xl font-bold text-white">SiteVoxa</p>
                <p className="text-sm text-white/70">Construction Management</p>
              </div>
            </div>
          </motion.div>

          <div className="relative z-10 max-w-xl p-10 pb-16">
            <motion.div {...pageTransition}>
              <p className="mb-4 text-sm font-medium uppercase tracking-[0.2em] text-white/60">
                Start building smarter
              </p>
              <h1 className="text-4xl font-bold leading-tight text-white xl:text-5xl">
                One workspace.
                <br />
                Every project connected.
              </h1>
              <p className="mt-6 max-w-lg text-base leading-7 text-white/75">
                Create your company workspace and bring projects, people, documents,
                budgets, tasks and communication into one operating system.
              </p>

              <div className="mt-10 space-y-4">
                {["Built for construction teams", "Separate workspaces for every company", "Secure role-based access"].map(
                  (item, index) => (
                    <motion.div
                      key={item}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.35 + index * 0.08 }}
                      className="flex items-center gap-3 text-sm text-white/80"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10">
                        <Check className="h-4 w-4" />
                      </span>
                      {item}
                    </motion.div>
                  )
                )}
              </div>
            </motion.div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 35 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8"
        >
          <div className="w-full max-w-2xl">
            <div className="mb-8 flex items-center justify-between gap-4">
              <Link to="/login" className="group flex items-center gap-3 lg:hidden">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white shadow-lg transition-transform duration-200 group-hover:scale-105">
                  <span className="text-lg font-bold">BS</span>
                </span>
                <span>
                  <span className="block text-xl font-bold">SiteVoxa</span>
                  <span className="block text-sm text-muted-foreground">Construction Management</span>
                </span>
              </Link>
              <div className="ml-auto text-right text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link to="/login" className="font-semibold text-primary transition-colors hover:opacity-80">
                  Sign in
                </Link>
              </div>
            </div>

            <motion.div {...pageTransition} className="rounded-3xl border border-border/70 bg-card/80 p-6 shadow-2xl shadow-black/5 backdrop-blur-xl sm:p-8">
              <div className="mb-8">
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Building2 className="h-5 w-5" />
                </div>
                <h2 className="text-3xl font-bold tracking-tight">Create your account</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Your account automatically becomes the owner of the new company workspace.
                </p>
              </div>

              <AnimatePresence mode="wait">
                {error && (
                  <motion.div
                    key="error"
                    initial={{ opacity: 0, height: 0, y: -6 }}
                    animate={{ opacity: 1, height: "auto", y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -6 }}
                    className="mb-5 overflow-hidden rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300"
                  >
                    {error}
                  </motion.div>
                )}
                {success && (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, height: 0, y: -6 }}
                    animate={{ opacity: 1, height: "auto", y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -6 }}
                    className="mb-5 overflow-hidden rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-900/40 dark:bg-green-950/30 dark:text-green-300"
                  >
                    {success}
                  </motion.div>
                )}
              </AnimatePresence>

              <form onSubmit={handleSubmit} className="space-y-7">
                <section>
                  <div className="mb-4 flex items-center gap-2 text-sm font-semibold">
                    <User className="h-4 w-4 text-primary" />
                    Your details
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field icon={User} label="First name" id="firstName" name="firstName" value={form.firstName} onChange={updateField} placeholder="John" autoComplete="given-name" disabled={loading} />
                    <Field icon={User} label="Last name" id="lastName" name="lastName" value={form.lastName} onChange={updateField} placeholder="Doe" autoComplete="family-name" disabled={loading} />
                    <Field icon={Mail} label="Email address" id="email" name="email" type="email" value={form.email} onChange={updateField} placeholder="you@company.com" autoComplete="email" disabled={loading} />
                    <Field icon={Phone} label="Phone number" id="phone" name="phone" type="tel" value={form.phone} onChange={updateField} placeholder="+234 ..." autoComplete="tel" disabled={loading} />
                  </div>
                </section>

                <section>
                  <div className="mb-4 flex items-center gap-2 text-sm font-semibold">
                    <Building2 className="h-4 w-4 text-primary" />
                    Company workspace
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <Field icon={Building2} label="Company name" id="companyName" name="companyName" value={form.companyName} onChange={updateField} placeholder="Your Construction Company Ltd." autoComplete="organization" disabled={loading} />
                    </div>
                    <Field icon={Mail} label="Company email" id="companyEmail" name="companyEmail" type="email" value={form.companyEmail} onChange={updateField} placeholder="hello@company.com" autoComplete="work email" disabled={loading} />
                    <Field icon={Phone} label="Company phone" id="companyPhone" name="companyPhone" type="tel" value={form.companyPhone} onChange={updateField} placeholder="+234 ..." autoComplete="organization" disabled={loading} />
                  </div>
                </section>

                <section>
                  <div className="mb-4 flex items-center gap-2 text-sm font-semibold">
                    <LockKeyhole className="h-4 w-4 text-primary" />
                    Secure your account
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="password" className="mb-2 block text-sm font-medium">Password</label>
                      <div className="relative">
                        <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input id="password" name="password" type={showPassword ? "text" : "password"} value={form.password} onChange={updateField} placeholder="At least 8 characters" autoComplete="new-password" disabled={loading} className={`${inputClass} pr-11`} />
                        <button type="button" onClick={() => setShowPassword((value) => !value)} disabled={loading} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground" aria-label={showPassword ? "Hide password" : "Show password"}>
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="confirmPassword" className="mb-2 block text-sm font-medium">Confirm password</label>
                      <div className="relative">
                        <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input id="confirmPassword" name="confirmPassword" type={showConfirmPassword ? "text" : "password"} value={form.confirmPassword} onChange={updateField} placeholder="Re-enter your password" autoComplete="new-password" disabled={loading} className={`${inputClass} pr-11`} />
                        <button type="button" onClick={() => setShowConfirmPassword((value) => !value)} disabled={loading} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground" aria-label={showConfirmPassword ? "Hide confirmation" : "Show confirmation"}>
                          {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <span className={`inline-flex items-center gap-1.5 ${passwordChecks.length ? "text-primary" : ""}`}>
                      <Check className="h-3.5 w-3.5" /> 8+ characters
                    </span>
                    <span className={`inline-flex items-center gap-1.5 ${passwordChecks.match ? "text-primary" : ""}`}>
                      <Check className="h-3.5 w-3.5" /> Passwords match
                    </span>
                  </div>
                </section>

                <motion.button
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.99 }}
                  type="submit"
                  disabled={loading}
                  className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/15 transition-all duration-200 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating workspace...
                    </>
                  ) : (
                    <>
                      Create account
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </>
                  )}
                </motion.button>
              </form>

              <p className="mt-6 text-center text-xs leading-5 text-muted-foreground">
                By creating an account, you create a new isolated SiteVoxa workspace
                that you own and can later invite your team into.
              </p>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
