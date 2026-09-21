import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft, Building2, CalendarDays, CheckCircle2, CircleDollarSign,
  FileText, Mail, NotebookPen, Phone, Plus, ReceiptText, Upload, ExternalLink, Trash2,
  Sparkles, Users, WalletCards,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

import Button from "@/components/ui/Button";
import Dropdown from "@/components/ui/Dropdown";
import Modal from "@/components/ui/Modal";
import { addClientContact, addClientNote, deleteClientDocument, getClient, getClientDocumentViewUrl, recordClientPayment, updateClient, uploadClientDocument } from "@/services/clientService";

const tabs = [
  ["overview", "Overview", Sparkles], ["projects", "Projects", Building2], ["payments", "Payments", WalletCards],
  ["documents", "Documents", FileText], ["activity", "Activity", CalendarDays], ["contacts", "Contacts", Users],
];

function money(value) { return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(Number(value || 0)); }
function nameOf(c) { return c?.client_type === "company" ? c?.company_name : [c?.first_name, c?.last_name].filter(Boolean).join(" "); }
function initials(c) { return (nameOf(c) || "C").split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase(); }
function formatDate(value) { return value ? new Date(value).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) : "—"; }

function Stat({ icon: Icon, label, value, detail }) { return <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm"><div className="flex items-start justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.13em] text-muted-foreground">{label}</p><p className="mt-2 text-xl font-bold tracking-tight">{value}</p><p className="mt-1 text-xs text-muted-foreground">{detail}</p></div><div className="rounded-xl bg-green-500/10 p-2.5 text-green-600 dark:text-green-400"><Icon size={18} /></div></div></motion.div>; }

function Empty({ icon: Icon, title, text, action }) { return <div className="rounded-2xl border border-dashed border-border p-10 text-center"><div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-muted text-muted-foreground"><Icon size={19} /></div><h3 className="mt-4 font-semibold">{title}</h3><p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{text}</p>{action}</div>; }

export default function ClientDetails() {
  const { clientId } = useParams();
  const navigate = useNavigate();
  const [client, setClient] = useState(null);
  const [tab, setTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState("");
  const [contact, setContact] = useState({ firstName: "", lastName: "", roleTitle: "", email: "", phone: "", isPrimary: false });
  const [payment, setPayment] = useState({ amount: "", paymentDate: new Date().toISOString().slice(0,10), paymentMethod: "bank_transfer", projectId: "", referenceNumber: "", notes: "" });
  const [editForm, setEditForm] = useState(null);
  const [uploadingDocument, setUploadingDocument] = useState(false);
  const [documentInputKey, setDocumentInputKey] = useState(0);

  async function load() { setLoading(true); try { setClient(await getClient(clientId)); } catch (error) { toast.error(error.response?.data?.message || error.message || "Unable to load client."); } finally { setLoading(false); } }
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [clientId]);

  useEffect(() => {
    if (!client) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEditForm({
      clientType: client.client_type || "individual", firstName: client.first_name || "", lastName: client.last_name || "",
      companyName: client.company_name || "", email: client.email || "", phone: client.phone || "", secondaryPhone: client.secondary_phone || "",
      address: client.address || "", city: client.city || "", state: client.state || "", country: client.country || "Nigeria",
      registrationNumber: client.registration_number || "", taxId: client.tax_id || "", industry: client.industry || "", website: client.website || "",
      status: client.status || "active", notes: client.notes || "",
    });
  }, [client]);

  const paymentMethods = useMemo(() => ["bank_transfer", "cash", "card", "cheque", "other"].map((value) => ({ value, label: value.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()) })), []);

  async function saveNote(e) { e.preventDefault(); setSaving(true); try { await addClientNote(clientId, note); toast.success("Internal note added"); setNote(""); setModal(null); await load(); } catch (error) { toast.error(error.response?.data?.message || "Unable to add note."); } finally { setSaving(false); } }
  async function saveContact(e) { e.preventDefault(); setSaving(true); try { await addClientContact(clientId, contact); toast.success("Contact added"); setContact({ firstName:"",lastName:"",roleTitle:"",email:"",phone:"",isPrimary:false }); setModal(null); await load(); } catch (error) { toast.error(error.response?.data?.message || "Unable to add contact."); } finally { setSaving(false); } }
  async function saveEdit(e) {
    e.preventDefault(); setSaving(true);
    try { await updateClient(clientId, editForm); toast.success("Client updated"); setModal(null); await load(); }
    catch (error) { toast.error(error.response?.data?.message || "Unable to update client."); }
    finally { setSaving(false); }
  }

  async function savePayment(e) { e.preventDefault(); setSaving(true); try { await recordClientPayment(clientId, payment); toast.success("Payment recorded"); setPayment({ amount:"",paymentDate:new Date().toISOString().slice(0,10),paymentMethod:"bank_transfer",projectId:"",referenceNumber:"",notes:"" }); setModal(null); await load(); } catch (error) { toast.error(error.response?.data?.message || "Unable to record payment."); } finally { setSaving(false); } }

  async function handleDocumentUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingDocument(true);
    try {
      await uploadClientDocument(clientId, file, { name: file.name });
      toast.success("Client document uploaded");
      setDocumentInputKey((value) => value + 1);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Unable to upload document.");
    } finally { setUploadingDocument(false); }
  }

  async function openDocument(documentId) {
    try {
      const result = await getClientDocumentViewUrl(clientId, documentId);
      if (result?.url) window.open(result.url, "_blank", "noopener,noreferrer");
    } catch (error) { toast.error(error.response?.data?.message || "Unable to open document."); }
  }

  async function removeDocument(documentId) {
    if (!window.confirm("Delete this client document?")) return;
    try { await deleteClientDocument(clientId, documentId); toast.success("Document deleted"); await load(); }
    catch (error) { toast.error(error.response?.data?.message || "Unable to delete document."); }
  }

  if (loading) return <div className="mx-auto max-w-[1500px] space-y-5"><div className="h-40 animate-pulse rounded-3xl bg-muted" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({length:4}).map((_,i)=><div key={i} className="h-28 animate-pulse rounded-2xl bg-muted" />)}</div></div>;
  if (!client) return <Empty icon={Users} title="Client not found" text="The client may have been archived or you may not have access to this record." action={<Button className="mt-5" onClick={() => navigate("/clients")} leftIcon={<ArrowLeft size={16} />}>Back to clients</Button>} />;

  const financial = client.financial || {};
  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-6">
      <motion.div initial={{ opacity:0, y:-8 }} animate={{ opacity:1,y:0 }} className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-sm">
        <div className="border-b border-border/70 bg-[radial-gradient(circle_at_top_right,rgba(34,197,94,0.12),transparent_36%)] p-5 sm:p-7">
          <Link to="/clients" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground transition hover:text-foreground"><ArrowLeft size={15}/> Clients</Link>
          <div className="mt-6 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between"><div className="flex items-center gap-4"><div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-green-500/10 text-lg font-bold text-green-700 dark:text-green-400">{initials(client)}</div><div><div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{nameOf(client)}</h1><span className="rounded-full bg-green-500/10 px-2.5 py-1 text-xs font-semibold capitalize text-green-700 dark:text-green-400">{client.status}</span></div><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground"><span className="inline-flex items-center gap-1.5"><Mail size={14}/>{client.email || "No email"}</span>{client.phone && <span className="inline-flex items-center gap-1.5"><Phone size={14}/>{client.phone}</span>}</div></div></div><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setModal("edit")}>Edit client</Button><Button variant="outline" leftIcon={<NotebookPen size={16}/>} onClick={() => setModal("note")}>Add note</Button><Button variant="outline" leftIcon={<Users size={16}/>} onClick={() => setModal("contact")}>Add contact</Button><Button leftIcon={<ReceiptText size={16}/>} onClick={() => setModal("payment")}>Record payment</Button></div></div>
        </div>
        <div className="flex gap-1 overflow-x-auto px-3 pt-2 sm:px-5">{tabs.map(([id,label,Icon])=><button key={id} onClick={()=>setTab(id)} className={`relative inline-flex shrink-0 items-center gap-2 rounded-t-xl px-3 py-3 text-xs font-semibold transition ${tab===id?"text-green-700 dark:text-green-400":"text-muted-foreground hover:text-foreground"}`}><Icon size={15}/>{label}{tab===id&&<motion.span layoutId="client-tab" className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-green-500"/>}</button>)}</div>
      </motion.div>

      <AnimatePresence mode="wait"><motion.div key={tab} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-5}} transition={{duration:.2}}>
        {tab === "overview" && <div className="space-y-5"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Stat icon={Building2} label="Projects" value={client.project_count} detail="Linked projects"/><Stat icon={CircleDollarSign} label="Contract value" value={money(financial.contractValue)} detail="Current project budgets"/><Stat icon={WalletCards} label="Paid" value={money(financial.paidValue)} detail={`${Math.round(financial.paymentProgress || 0)}% collected`}/><Stat icon={CircleDollarSign} label="Outstanding" value={money(financial.outstandingValue)} detail="Balance across projects"/></div>
          <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]"><section className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm"><div className="flex items-center justify-between"><div><h2 className="font-semibold">Payment progress</h2><p className="mt-1 text-xs text-muted-foreground">Collected against linked project budgets</p></div><span className="text-lg font-bold text-green-600 dark:text-green-400">{Math.round(financial.paymentProgress || 0)}%</span></div><div className="mt-5 h-3 overflow-hidden rounded-full bg-muted"><motion.div initial={{width:0}} animate={{width:`${Math.min(financial.paymentProgress || 0,100)}%`}} transition={{duration:.9,ease:"easeOut"}} className="h-full rounded-full bg-gradient-to-r from-green-600 to-emerald-400"/></div><div className="mt-3 flex justify-between text-xs text-muted-foreground"><span>{money(financial.paidValue)} received</span><span>{money(financial.contractValue)} contract value</span></div></section><section className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm"><h2 className="font-semibold">Client information</h2><div className="mt-4 space-y-3 text-sm">{[["Type",client.client_type], ["Location",[client.city,client.state,client.country].filter(Boolean).join(", ") || "Not provided"], ["Industry",client.industry || "Not provided"], ["Manager",[client.manager_first_name,client.manager_last_name].filter(Boolean).join(" ") || "Not assigned"]].map(([label,value])=><div key={label} className="flex items-center justify-between gap-4 border-b border-border/50 pb-3"><span className="text-muted-foreground">{label}</span><span className="text-right font-medium capitalize">{value}</span></div>)}</div></section></div>
          <section className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm"><div className="flex items-center justify-between"><div><h2 className="font-semibold">Recent activity</h2><p className="mt-1 text-xs text-muted-foreground">The latest relationship events</p></div><button className="text-xs font-semibold text-green-600" onClick={()=>setTab("activity")}>View all</button></div><ActivityList items={(client.activity||[]).slice(0,5)} /></section>
        </div>}

        {tab === "projects" && <section className="rounded-2xl border border-border/70 bg-card shadow-sm"><div className="border-b border-border/70 p-5"><h2 className="font-semibold">Client projects</h2><p className="mt-1 text-xs text-muted-foreground">Projects connected to this client relationship.</p></div>{client.projects?.length ? <div className="divide-y divide-border/60">{client.projects.map(p=><Link key={p.id} to={`/projects/${p.id}`} className="flex flex-col gap-3 p-5 transition hover:bg-muted/40 sm:flex-row sm:items-center"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-500/10 text-green-600"><Building2 size={18}/></div><div className="min-w-0 flex-1"><p className="font-semibold">{p.name}</p><p className="mt-1 text-xs text-muted-foreground">{p.location || "No location"} · {p.project_code || "No project code"}</p></div><div className="sm:w-44"><div className="flex justify-between text-xs"><span className="text-muted-foreground">Progress</span><span className="font-semibold">{Number(p.progress||0)}%</span></div><div className="mt-1.5 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-green-500" style={{width:`${Number(p.progress||0)}%`}}/></div></div><div className="sm:w-36 text-left sm:text-right"><p className="font-semibold">{money(p.budget)}</p><p className="mt-1 text-xs capitalize text-muted-foreground">{p.status?.replaceAll("_"," ")}</p></div></Link>)}</div> : <div className="p-8"><Empty icon={Building2} title="No linked projects" text="Link projects to this client as you build the relationship record." /></div>}</section>}

        {tab === "payments" && <section className="rounded-2xl border border-border/70 bg-card shadow-sm"><div className="flex flex-col gap-4 border-b border-border/70 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-semibold">Payment history</h2><p className="mt-1 text-xs text-muted-foreground">Every payment recorded against this client.</p></div><Button size="sm" leftIcon={<Plus size={15}/>} onClick={()=>setModal("payment")}>Record payment</Button></div>{client.payments?.length ? <div className="divide-y divide-border/60">{client.payments.map(p=><div key={p.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-500/10 text-green-600"><CheckCircle2 size={18}/></div><div className="flex-1"><p className="font-semibold">{money(p.amount)}</p><p className="mt-1 text-xs text-muted-foreground">{p.project_name || "Unassigned project"} · {formatDate(p.payment_date)}</p></div><div className="text-left sm:text-right"><p className="text-sm font-medium capitalize">{p.payment_method?.replaceAll("_"," ")}</p><p className="mt-1 text-xs text-muted-foreground">{p.reference_number || "No reference"}</p></div></div>)}</div> : <div className="p-8"><Empty icon={WalletCards} title="No payments yet" text="Record the first payment to start building the client's financial history." action={<Button className="mt-5" onClick={()=>setModal("payment")} leftIcon={<Plus size={15}/>}>Record payment</Button>} /></div>}</section>}

        {tab === "documents" && <section className="rounded-2xl border border-border/70 bg-card shadow-sm"><div className="flex flex-col gap-4 border-b border-border/70 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-semibold">Client documents</h2><p className="mt-1 text-xs text-muted-foreground">Relationship-level contracts, identification and correspondence stay separate from project documents.</p></div><label className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-green-700 ${uploadingDocument ? "pointer-events-none opacity-60" : ""}`}><Upload size={16}/>{uploadingDocument ? "Uploading..." : "Upload document"}<input key={documentInputKey} type="file" className="hidden" onChange={handleDocumentUpload} /></label></div><div className="p-5">{client.documents?.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{client.documents.map(d=><div key={d.id} className="group rounded-2xl border border-border p-4 transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-start gap-3"><div className="rounded-xl bg-green-500/10 p-2 text-green-600"><FileText size={18}/></div><div className="min-w-0 flex-1"><p className="truncate font-semibold">{d.name}</p><p className="mt-1 text-xs capitalize text-muted-foreground">{d.document_type || "Document"} · {formatDate(d.created_at)}</p></div></div><div className="mt-4 flex gap-2"><button onClick={()=>openDocument(d.id)} className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-semibold transition hover:bg-muted"><ExternalLink size={14}/> Open</button><button onClick={()=>removeDocument(d.id)} className="rounded-xl border border-red-500/15 px-3 py-2 text-red-600 transition hover:bg-red-500/10"><Trash2 size={14}/></button></div></div>)}</div> : <Empty icon={FileText} title="No client documents" text="Upload contracts, identification, agreements and correspondence. Files are stored privately in Cloudflare R2." />}</div></section>}

        {tab === "activity" && <section className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm"><h2 className="font-semibold">Activity timeline</h2><p className="mt-1 text-xs text-muted-foreground">A chronological history of the client relationship.</p><ActivityList items={client.activity || []} /></section>}

        {tab === "contacts" && <section className="rounded-2xl border border-border/70 bg-card shadow-sm"><div className="flex items-center justify-between border-b border-border/70 p-5"><div><h2 className="font-semibold">Client contacts</h2><p className="mt-1 text-xs text-muted-foreground">Multiple contacts can belong to one company client.</p></div><Button size="sm" leftIcon={<Plus size={15}/>} onClick={()=>setModal("contact")}>Add contact</Button></div>{client.contacts?.length ? <div className="grid gap-3 p-5 md:grid-cols-2 xl:grid-cols-3">{client.contacts.map(c=><div key={c.id} className="rounded-2xl border border-border p-4"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-xs font-bold">{[c.first_name,c.last_name].filter(Boolean).map(x=>x[0]).join("").toUpperCase()}</div><div><div className="flex items-center gap-2"><p className="font-semibold">{[c.first_name,c.last_name].filter(Boolean).join(" ")}</p>{c.is_primary&&<span className="rounded-full bg-green-500/10 px-2 py-0.5 text-[10px] font-semibold text-green-600">Primary</span>}</div><p className="mt-1 text-xs text-muted-foreground">{c.role_title || "Contact"}</p></div></div><div className="mt-4 space-y-2 text-xs text-muted-foreground"><p className="flex items-center gap-2"><Mail size={13}/>{c.email || "No email"}</p><p className="flex items-center gap-2"><Phone size={13}/>{c.phone || "No phone"}</p></div></div>)}</div> : <div className="p-8"><Empty icon={Users} title="No contacts yet" text="Add the people you deal with at this client organization." /></div>}</section>}
      </motion.div></AnimatePresence>


      <Modal open={modal === "edit"} onClose={()=>!saving&&setModal(null)} title="Edit client" size="lg">
        {editForm && <form onSubmit={saveEdit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">Client type<Dropdown value={editForm.clientType} onChange={(v)=>setEditForm({...editForm,clientType:v})} options={[{value:"individual",label:"Individual"},{value:"company",label:"Company"}]} className="mt-1.5"/></label>
            <label className="text-sm font-medium">Status<Dropdown value={editForm.status} onChange={(v)=>setEditForm({...editForm,status:v})} options={[{value:"active",label:"Active"},{value:"inactive",label:"Inactive"},{value:"archived",label:"Archived"}]} className="mt-1.5"/></label>
          </div>
          {editForm.clientType === "company" ? <input required value={editForm.companyName} onChange={(e)=>setEditForm({...editForm,companyName:e.target.value})} className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm" placeholder="Company name"/> : <div className="grid gap-4 sm:grid-cols-2"><input required value={editForm.firstName} onChange={(e)=>setEditForm({...editForm,firstName:e.target.value})} className="h-11 rounded-xl border border-border bg-background px-3 text-sm" placeholder="First name"/><input value={editForm.lastName} onChange={(e)=>setEditForm({...editForm,lastName:e.target.value})} className="h-11 rounded-xl border border-border bg-background px-3 text-sm" placeholder="Last name"/></div>}
          <div className="grid gap-4 sm:grid-cols-2"><input type="email" value={editForm.email} onChange={(e)=>setEditForm({...editForm,email:e.target.value})} className="h-11 rounded-xl border border-border bg-background px-3 text-sm" placeholder="Email"/><input value={editForm.phone} onChange={(e)=>setEditForm({...editForm,phone:e.target.value})} className="h-11 rounded-xl border border-border bg-background px-3 text-sm" placeholder="Phone"/></div>
          <div className="grid gap-4 sm:grid-cols-3">{[["city","City"],["state","State"],["country","Country"]].map(([key,label])=><input key={key} value={editForm[key]} onChange={(e)=>setEditForm({...editForm,[key]:e.target.value})} className="h-11 rounded-xl border border-border bg-background px-3 text-sm" placeholder={label}/>)}</div>
          <textarea value={editForm.notes} onChange={(e)=>setEditForm({...editForm,notes:e.target.value})} rows={4} className="w-full resize-none rounded-xl border border-border bg-background p-3 text-sm" placeholder="Internal notes"/>
          <div className="flex justify-end gap-2 border-t border-border pt-4"><Button variant="outline" type="button" onClick={()=>setModal(null)}>Cancel</Button><Button loading={saving} type="submit">Save changes</Button></div>
        </form>}
      </Modal>
      <Modal open={modal === "note"} onClose={()=>!saving&&setModal(null)} title="Add internal note"><form onSubmit={saveNote} className="space-y-4"><textarea required value={note} onChange={(e)=>setNote(e.target.value)} rows={5} autoFocus className="w-full resize-none rounded-xl border border-border bg-background p-3 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/15" placeholder="This note is visible to your internal SiteVoxa team only."/><div className="flex justify-end gap-2"><Button variant="outline" type="button" onClick={()=>setModal(null)}>Cancel</Button><Button loading={saving} type="submit">Save note</Button></div></form></Modal>
      <Modal open={modal === "contact"} onClose={()=>!saving&&setModal(null)} title="Add contact"><form onSubmit={saveContact} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><input required value={contact.firstName} onChange={(e)=>setContact({...contact,firstName:e.target.value})} className="h-11 rounded-xl border border-border bg-background px-3 text-sm" placeholder="First name"/><input value={contact.lastName} onChange={(e)=>setContact({...contact,lastName:e.target.value})} className="h-11 rounded-xl border border-border bg-background px-3 text-sm" placeholder="Last name"/></div><input value={contact.roleTitle} onChange={(e)=>setContact({...contact,roleTitle:e.target.value})} className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm" placeholder="Role / title"/><div className="grid gap-4 sm:grid-cols-2"><input type="email" value={contact.email} onChange={(e)=>setContact({...contact,email:e.target.value})} className="h-11 rounded-xl border border-border bg-background px-3 text-sm" placeholder="Email"/><input value={contact.phone} onChange={(e)=>setContact({...contact,phone:e.target.value})} className="h-11 rounded-xl border border-border bg-background px-3 text-sm" placeholder="Phone"/></div><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={contact.isPrimary} onChange={(e)=>setContact({...contact,isPrimary:e.target.checked})} className="accent-green-600"/> Primary contact</label><div className="flex justify-end gap-2"><Button variant="outline" type="button" onClick={()=>setModal(null)}>Cancel</Button><Button loading={saving} type="submit">Add contact</Button></div></form></Modal>
      <Modal open={modal === "payment"} onClose={()=>!saving&&setModal(null)} title="Record payment"><form onSubmit={savePayment} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium">Amount<input required type="number" min="0.01" step="0.01" value={payment.amount} onChange={(e)=>setPayment({...payment,amount:e.target.value})} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm" placeholder="5000000"/></label><label className="text-sm font-medium">Date<input required type="date" value={payment.paymentDate} onChange={(e)=>setPayment({...payment,paymentDate:e.target.value})} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm"/></label></div><label className="text-sm font-medium">Payment method<Dropdown value={payment.paymentMethod} onChange={(v)=>setPayment({...payment,paymentMethod:v})} options={paymentMethods} className="mt-1.5"/></label><label className="text-sm font-medium">Project<Dropdown value={payment.projectId} onChange={(v)=>setPayment({...payment,projectId:v})} options={[{value:"",label:"Unassigned project"},...(client.projects||[]).map(p=>({value:p.id,label:p.name}))]} className="mt-1.5"/></label><input value={payment.referenceNumber} onChange={(e)=>setPayment({...payment,referenceNumber:e.target.value})} className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm" placeholder="Reference number"/><textarea value={payment.notes} onChange={(e)=>setPayment({...payment,notes:e.target.value})} rows={3} className="w-full resize-none rounded-xl border border-border bg-background p-3 text-sm" placeholder="Notes"/><div className="flex justify-end gap-2"><Button variant="outline" type="button" onClick={()=>setModal(null)}>Cancel</Button><Button loading={saving} type="submit">Record payment</Button></div></form></Modal>
    </div>
  );
}

function ActivityList({ items }) { return items?.length ? <div className="mt-5 space-y-4">{items.map((item)=><div key={item.id} className="flex gap-3"><div className="relative flex w-6 justify-center"><span className="mt-1.5 h-2.5 w-2.5 rounded-full bg-green-500 ring-4 ring-green-500/10"/></div><div className="flex-1 border-b border-border/50 pb-4"><div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"><p className="text-sm font-semibold">{item.title}</p><span className="text-[11px] text-muted-foreground">{formatDate(item.created_at)}</span></div><p className="mt-1 text-xs text-muted-foreground">{item.description || "SiteVoxa activity"}{item.project_name ? ` · ${item.project_name}` : ""}</p></div></div>)}</div> : <div className="mt-5"><Empty icon={CalendarDays} title="No activity yet" text="Client activity will appear here as the relationship develops." /></div>; }
