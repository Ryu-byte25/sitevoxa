import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Clock3, CloudOff, RefreshCw, RotateCcw, Trash2, Wifi, XCircle } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useOffline } from "@/context/OfflineContext";
import { getCompanyIdFromToken } from "@/offline/offlineManager";
import { getQueuedMutations, deleteQueuedMutation } from "@/offline/offlineStore";

function formatTime(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-NG", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

function labelForUrl(url = "") {
  if (url.includes("/tasks")) return "Task update";
  if (url.includes("/projects")) return "Project update";
  if (url.includes("/clients")) return "Client update";
  if (url.includes("/workers")) return "Worker update";
  if (url.includes("/budget") || url.includes("/expenses")) return "Budget update";
  if (url.includes("/calendar")) return "Calendar update";
  if (url.includes("/documents")) return "Document update";
  return "Workspace update";
}

export default function SyncCenter() {
  const { online, pendingChanges, syncing, lastSyncedAt, syncNow } = useOffline();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const companyId = getCompanyIdFromToken(localStorage.getItem("buildsync-token"));

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const all = await getQueuedMutations();
      setItems(all.filter((item) => item.companyId === companyId));
    } finally { setLoading(false); }
  }, [companyId]);

  useEffect(() => { refresh(); }, [refresh, pendingChanges, syncing]);

  const companyItems = useMemo(() => items.filter(Boolean), [items]);

  const removeItem = async (id) => {
    await deleteQueuedMutation(id);
    await refresh();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">Offline operations</p>
          <h1 className="mt-2 text-3xl font-black tracking-[-0.04em] text-foreground">Sync Center</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">See what SiteVoxa has saved locally, what is waiting to reach the server, and when your workspace last synchronized.</p>
        </div>
        <button onClick={syncNow} disabled={!online || syncing || pendingChanges === 0} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50">
          <RefreshCw size={17} className={syncing ? "animate-spin" : ""} /> {syncing ? "Syncing…" : "Sync now"}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm"><div className="flex items-center gap-3"><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${online ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"}`}>{online ? <Wifi size={19} /> : <CloudOff size={19} />}</span><div><p className="text-xs font-semibold text-muted-foreground">Connection</p><p className="mt-0.5 font-bold text-foreground">{online ? "Online" : "Offline"}</p></div></div></div>
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600"><Clock3 size={19} /></span><div><p className="text-xs font-semibold text-muted-foreground">Waiting to sync</p><p className="mt-0.5 font-bold text-foreground">{pendingChanges} {pendingChanges === 1 ? "change" : "changes"}</p></div></div></div>
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600"><CheckCircle2 size={19} /></span><div><p className="text-xs font-semibold text-muted-foreground">Last sync</p><p className="mt-0.5 font-bold text-foreground">{formatTime(lastSyncedAt)}</p></div></div></div>
      </div>

      <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <div className="border-b border-border px-5 py-4 sm:px-6"><h2 className="font-bold text-foreground">Pending changes</h2><p className="mt-1 text-xs text-muted-foreground">Changes are replayed in the order they were created.</p></div>
        {loading ? <div className="p-8 text-sm text-muted-foreground">Loading sync queue…</div> : companyItems.length === 0 ? <div className="flex flex-col items-center justify-center px-6 py-14 text-center"><CheckCircle2 size={42} className="text-emerald-500" /><h3 className="mt-4 font-bold text-foreground">Everything is synchronized</h3><p className="mt-1 max-w-md text-sm text-muted-foreground">New changes made while offline will appear here automatically.</p></div> : <div className="divide-y divide-border">{companyItems.map((item) => <motion.div layout key={item.id} className="flex items-center gap-4 px-5 py-4 sm:px-6"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600"><Clock3 size={18} /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-foreground">{labelForUrl(item.url)}</p><span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-bold uppercase text-muted-foreground">{item.method}</span></div><p className="mt-1 truncate text-xs text-muted-foreground">{item.url}</p><p className="mt-1 text-[11px] text-muted-foreground/70">Saved {formatTime(item.createdAt)}{item.lastError ? ` • ${item.lastError}` : ""}</p></div><button onClick={() => removeItem(item.id)} className="rounded-xl p-2 text-muted-foreground transition hover:bg-red-500/10 hover:text-red-500" title="Remove queued change"><Trash2 size={16} /></button></motion.div>)}</div>}
      </section>

      {!online && <div className="flex items-start gap-3 rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm"><CloudOff size={18} className="mt-0.5 shrink-0 text-amber-600" /><div><p className="font-bold text-foreground">You are working offline</p><p className="mt-1 text-muted-foreground">SiteVoxa will keep supported changes on this device and sync them when the connection returns.</p></div></div>}
    </div>
  );
}
