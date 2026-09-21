import { AnimatePresence, motion } from "framer-motion";
import {
  Archive,
  ArrowUpRight,
  Building2,
  ChevronRight,
  CircleDollarSign,
  Plus,
  Search,
  Sparkles,
  Users,
  WalletCards,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import Button from "@/components/ui/Button";
import Dropdown from "@/components/ui/Dropdown";
import Modal from "@/components/ui/Modal";
import { getClientDashboard, getClients, createClient, archiveClient } from "@/services/clientService";

const statusOptions = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "archived", label: "Archived" },
];

const typeOptions = [
  { value: "all", label: "All client types" },
  { value: "company", label: "Companies" },
  { value: "individual", label: "Individuals" },
];

const initialForm = {
  clientType: "individual",
  firstName: "",
  lastName: "",
  companyName: "",
  email: "",
  phone: "",
  secondaryPhone: "",
  address: "",
  city: "",
  state: "",
  country: "Nigeria",
  registrationNumber: "",
  taxId: "",
  industry: "",
  website: "",
  status: "active",
  notes: "",
};

function money(value) {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(Number(value || 0));
}

function clientName(client) {
  return client.client_type === "company"
    ? client.company_name || "Company client"
    : [client.first_name, client.last_name].filter(Boolean).join(" ") || "Individual client";
}

function initials(client) {
  const name = clientName(client);
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function StatCard({ icon: Icon, label, value, detail, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay }}
      className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-green-500/5 blur-2xl transition-transform duration-500 group-hover:scale-150" />
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">{value}</p>
          <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
        </div>
        <div className="rounded-xl border border-green-500/15 bg-green-500/10 p-2.5 text-green-600 dark:text-green-400">
          <Icon size={19} />
        </div>
      </div>
    </motion.div>
  );
}

function ClientForm({ form, setForm, onSubmit, saving, onCancel }) {
  const set = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="rounded-2xl border border-green-500/15 bg-green-500/[0.04] p-4">
        <div className="flex gap-3">
          <Sparkles className="mt-0.5 text-green-600 dark:text-green-400" size={18} />
          <div><p className="text-sm font-semibold">Build a complete client record</p><p className="mt-1 text-xs text-muted-foreground">This record becomes the relationship hub for projects, payments and activity.</p></div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">Client type<Dropdown value={form.clientType} onChange={(v) => set("clientType", v)} options={[{ value: "individual", label: "Individual" }, { value: "company", label: "Company" }]} className="mt-1.5" /></label>
        <label className="text-sm font-medium">Status<Dropdown value={form.status} onChange={(v) => set("status", v)} options={statusOptions.filter((o) => o.value !== "all")} className="mt-1.5" /></label>
      </div>

      {form.clientType === "company" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium sm:col-span-2">Company name<input required value={form.companyName} onChange={(e) => set("companyName", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-500/15" placeholder="ABC Properties Ltd" /></label>
          <label className="text-sm font-medium">Registration number<input value={form.registrationNumber} onChange={(e) => set("registrationNumber", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/15" /></label>
          <label className="text-sm font-medium">Tax ID<input value={form.taxId} onChange={(e) => set("taxId", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/15" /></label>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">First name<input required value={form.firstName} onChange={(e) => set("firstName", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/15" placeholder="John" /></label>
          <label className="text-sm font-medium">Last name<input value={form.lastName} onChange={(e) => set("lastName", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/15" placeholder="Okafor" /></label>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">Email<input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/15" placeholder="client@example.com" /></label>
        <label className="text-sm font-medium">Phone<input value={form.phone} onChange={(e) => set("phone", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/15" placeholder="+234..." /></label>
      </div>

      <label className="block text-sm font-medium">Address<input value={form.address} onChange={(e) => set("address", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/15" /></label>
      <div className="grid gap-4 sm:grid-cols-3">
        {[["city","City"],["state","State"],["country","Country"]].map(([name,label]) => <label key={name} className="text-sm font-medium">{label}<input value={form[name]} onChange={(e) => set(name,e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/15" /></label>)}
      </div>
      <label className="block text-sm font-medium">Internal notes<textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={3} className="mt-1.5 w-full resize-none rounded-xl border border-border bg-background px-3.5 py-3 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/15" placeholder="Preferences, communication notes, special requirements..." /></label>

      <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end"><Button variant="outline" type="button" onClick={onCancel}>Cancel</Button><Button type="submit" loading={saving} leftIcon={<Plus size={17} />}>Create client</Button></div>
    </form>
  );
}

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [items, metrics] = await Promise.all([getClients(), getClientDashboard()]);
      setClients(items); setDashboard(metrics);
    } catch (error) { toast.error(error.response?.data?.message || error.message || "Unable to load clients."); }
    finally { setLoading(false); }
  }

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => clients.filter((client) => {
    const haystack = [clientName(client), client.email, client.phone, client.company_name].filter(Boolean).join(" ").toLowerCase();
    return haystack.includes(query.toLowerCase()) && (status === "all" || client.status === status) && (type === "all" || client.client_type === type);
  }), [clients, query, status, type]);

  async function submit(e) {
    e.preventDefault(); setSaving(true);
    try { await createClient(form); toast.success("Client created"); setModalOpen(false); setForm(initialForm); await load(); }
    catch (error) { toast.error(error.response?.data?.message || error.message || "Unable to create client."); }
    finally { setSaving(false); }
  }

  async function archive(id) {
    if (!window.confirm("Archive this client? They will remain in your records but leave the active client list.")) return;
    try { await archiveClient(id); toast.success("Client archived"); await load(); }
    catch (error) { toast.error(error.response?.data?.message || "Unable to archive client."); }
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-3xl border border-border/70 bg-card p-6 shadow-sm sm:p-7">
        <div className="pointer-events-none absolute right-0 top-0 h-44 w-72 bg-[radial-gradient(circle_at_top_right,rgba(34,197,94,0.14),transparent_68%)]" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div><div className="mb-3 inline-flex items-center gap-2 rounded-full border border-green-500/15 bg-green-500/10 px-3 py-1 text-xs font-semibold text-green-700 dark:text-green-400"><Sparkles size={13} /> Relationship hub</div><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Clients</h1><p className="mt-2 max-w-2xl text-sm text-muted-foreground">Manage client relationships, project value, payments and the history behind every construction engagement.</p></div>
          <Button leftIcon={<Plus size={17} />} onClick={() => setModalOpen(true)}>Add client</Button>
        </div>
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="Total clients" value={dashboard?.total_clients ?? "—"} detail={`${dashboard?.active_clients ?? 0} currently active`} delay={0.05} />
        <StatCard icon={Building2} label="Active clients" value={dashboard?.active_clients ?? "—"} detail="Relationship accounts" delay={0.1} />
        <StatCard icon={CircleDollarSign} label="Portfolio value" value={money(dashboard?.total_contract_value)} detail="Linked project budgets" delay={0.15} />
        <StatCard icon={WalletCards} label="Outstanding" value={money(dashboard?.total_outstanding_value)} detail="Across linked projects" delay={0.2} />
      </div>

      <section className="rounded-2xl border border-border/70 bg-card shadow-sm">
        <div className="flex flex-col gap-4 border-b border-border/70 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div><h2 className="font-semibold">Client directory</h2><p className="mt-1 text-xs text-muted-foreground">{filtered.length} of {clients.length} client records</p></div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative min-w-0 sm:w-64"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/15" placeholder="Search clients..." /></div>
            <div className="w-full sm:w-40"><Dropdown value={status} onChange={setStatus} options={statusOptions} /></div>
            <div className="w-full sm:w-44"><Dropdown value={type} onChange={setType} options={typeOptions} /></div>
          </div>
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[900px]"><thead><tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"><th className="px-5 py-3">Client</th><th>Projects</th><th>Contract value</th><th>Paid</th><th>Outstanding</th><th>Status</th><th className="pr-5 text-right"> </th></tr></thead>
            <tbody>{loading ? Array.from({ length: 5 }).map((_, i) => <tr key={i} className="border-b border-border/50"><td colSpan={7} className="px-5 py-5"><div className="h-10 animate-pulse rounded-xl bg-muted" /></td></tr>) : <AnimatePresence initial={false}>{filtered.map((client, index) => <motion.tr key={client.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.025 }} className="group border-b border-border/50 transition-colors hover:bg-muted/40">
              <td className="px-5 py-4"><Link to={`/clients/${client.id}`} className="flex items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-500/10 text-xs font-bold text-green-700 dark:text-green-400">{initials(client)}</div><div className="min-w-0"><p className="truncate font-semibold">{clientName(client)}</p><p className="truncate text-xs text-muted-foreground">{client.email || client.phone || "No contact details"}</p></div></Link></td>
              <td className="text-sm">{client.project_count}</td><td className="text-sm font-medium">{money(client.contract_value)}</td><td className="text-sm">{money(client.paid_value)}</td><td className="text-sm font-semibold">{money(client.outstanding_value)}</td>
              <td><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${client.status === "active" ? "bg-green-500/10 text-green-700 dark:text-green-400" : client.status === "archived" ? "bg-muted text-muted-foreground" : "bg-amber-500/10 text-amber-700 dark:text-amber-400"}`}>{client.status}</span></td>
              <td className="pr-5 text-right"><div className="flex justify-end gap-1"><Link to={`/clients/${client.id}`} className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"><ArrowUpRight size={17} /></Link><button onClick={() => archive(client.id)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-red-500/10 hover:text-red-600"><Archive size={16} /></button></div></td>
            </motion.tr>)}</AnimatePresence>}</tbody>
          </table>
        </div>

        <div className="divide-y divide-border/60 md:hidden">{loading ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="p-4"><div className="h-24 animate-pulse rounded-xl bg-muted" /></div>) : filtered.map((client) => <Link key={client.id} to={`/clients/${client.id}`} className="block p-4 transition hover:bg-muted/40"><div className="flex items-start gap-3"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-500/10 text-xs font-bold text-green-700 dark:text-green-400">{initials(client)}</div><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-3"><p className="truncate font-semibold">{clientName(client)}</p><ChevronRight size={16} className="text-muted-foreground" /></div><p className="mt-0.5 text-xs text-muted-foreground">{client.project_count} projects · {money(client.outstanding_value)} outstanding</p><div className="mt-3 flex items-center justify-between"><span className="text-xs text-muted-foreground">{client.email || client.phone || "No contact details"}</span><span className="rounded-full bg-green-500/10 px-2 py-1 text-[10px] font-semibold capitalize text-green-700 dark:text-green-400">{client.status}</span></div></div></div></Link>)}</div>

        {!loading && filtered.length === 0 && <div className="p-12 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-green-500/10 text-green-600"><Users size={21} /></div><h3 className="mt-4 font-semibold">No clients found</h3><p className="mt-1 text-sm text-muted-foreground">Try adjusting your search or filters.</p></div>}
      </section>

      <Modal open={modalOpen} onClose={() => !saving && setModalOpen(false)} title="Add client" size="lg"><ClientForm form={form} setForm={setForm} onSubmit={submit} saving={saving} onCancel={() => setModalOpen(false)} /></Modal>
    </div>
  );
}
