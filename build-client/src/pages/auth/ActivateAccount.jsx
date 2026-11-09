import { useEffect, useState } from "react";
import { Building2, Check, Loader2, LockKeyhole, User } from "lucide-react";
import { useLocation, Link } from "react-router-dom";
import { activateGumroadAccount, getGumroadActivation, activatePaystackAccount, getPaystackActivation } from "@/services/authService";

const inputClass = "h-12 w-full rounded-xl border border-border bg-background/90 px-4 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:opacity-60";

export default function ActivateAccount() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const token = params.get("token") || "";\n  const provider = params.get("provider") === "paystack" ? "paystack" : "gumroad";

  const [activation, setActivation] = useState(null);
  const [form, setForm] = useState({
    firstName: "", lastName: "", phone: "", companyName: "", companyEmail: "", companyPhone: "",
    password: "", confirmPassword: "",
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setError("This activation link is missing its token.");
      setLoading(false);
      return;
    }
    (provider === "paystack" ? getPaystackActivation(token) : getGumroadActivation(token))
      .then((data) => {
        setActivation(data);
        setForm((current) => ({
          ...current,
          companyName: data?.companyName || "",
          companyEmail: data?.companyEmail || data?.email || "",
        }));
      })
      .catch((err) => setError(err?.response?.data?.message || "This activation link is invalid or expired."))
      .finally(() => setLoading(false));
  }, [token]);

  function update(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim()) return setError("Enter your first and last name.");
    if (form.password.length < 8) return setError("Your password must be at least 8 characters.");
    if (form.password !== form.confirmPassword) return setError("Your passwords do not match.");

    try {
      setSubmitting(true);
      await (provider === "paystack" ? activatePaystackAccount : activateGumroadAccount)({
        token, firstName: form.firstName, lastName: form.lastName, phone: form.phone,
        password: form.password, companyName: form.companyName,
        companyEmail: form.companyEmail, companyPhone: form.companyPhone,
      });
      window.location.href = "/";
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to activate your SiteVoxa workspace.");
      setSubmitting(false);
    }
  }

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-background"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  return (
    <div className="min-h-screen bg-background px-5 py-10">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white font-bold">SV</div>
          <div><div className="text-xl font-bold">SiteVoxa</div><div className="text-sm text-muted-foreground">Construction Management</div></div>
        </div>

        <div className="rounded-3xl border border-border/70 bg-card/80 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
          {error && <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

          {!activation ? (
            <div className="py-10 text-center">
              <h1 className="text-2xl font-bold">Activation unavailable</h1>
              <p className="mt-2 text-sm text-muted-foreground">Please use the activation link from your SiteVoxa payment email.</p>
              <Link className="mt-6 inline-block font-semibold text-primary" to="/login">Go to sign in</Link>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Building2 className="h-5 w-5" /></div>
                <h1 className="text-3xl font-bold tracking-tight">Your ERP is ready</h1>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">Create your SiteVoxa owner account to open the workspace that was created for your payment.</p>
                <div className="mt-4 rounded-xl bg-primary/5 px-4 py-3 text-sm"><strong>Paid account:</strong> {activation.email}</div>
              </div>

              <form onSubmit={submit} className="space-y-6">
                <section>
                  <div className="mb-4 flex items-center gap-2 text-sm font-semibold"><User className="h-4 w-4 text-primary" /> Your details</div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <input className={inputClass} name="firstName" placeholder="First name" value={form.firstName} onChange={update} disabled={submitting} />
                    <input className={inputClass} name="lastName" placeholder="Last name" value={form.lastName} onChange={update} disabled={submitting} />
                    <input className={inputClass+" sm:col-span-2"} value={activation.email} readOnly />
                    <input className={inputClass+" sm:col-span-2"} name="phone" placeholder="Phone number" value={form.phone} onChange={update} disabled={submitting} />
                  </div>
                </section>

                <section>
                  <div className="mb-4 flex items-center gap-2 text-sm font-semibold"><Building2 className="h-4 w-4 text-primary" /> Company workspace</div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <input className={inputClass+" sm:col-span-2"} name="companyName" placeholder="Company name" value={form.companyName} onChange={update} disabled={submitting} />
                    <input className={inputClass} name="companyEmail" type="email" placeholder="Company email" value={form.companyEmail} onChange={update} disabled={submitting} />
                    <input className={inputClass} name="companyPhone" placeholder="Company phone" value={form.companyPhone} onChange={update} disabled={submitting} />
                  </div>
                </section>

                <section>
                  <div className="mb-4 flex items-center gap-2 text-sm font-semibold"><LockKeyhole className="h-4 w-4 text-primary" /> Secure your account</div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <input className={inputClass} name="password" type="password" placeholder="Password (8+ characters)" value={form.password} onChange={update} disabled={submitting} />
                    <input className={inputClass} name="confirmPassword" type="password" placeholder="Confirm password" value={form.confirmPassword} onChange={update} disabled={submitting} />
                  </div>
                </section>

                <button type="submit" disabled={submitting} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-lg disabled:opacity-60">
                  {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Opening your ERP...</> : <><Check className="h-4 w-4" /> Create account & open ERP</>}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
