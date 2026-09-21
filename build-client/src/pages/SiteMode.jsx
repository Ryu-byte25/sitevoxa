import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Cloud, CloudDownload, CloudOff, Database, Download, HardHat, Loader2, RefreshCw, Trash2, Wifi } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useOffline } from "@/context/OfflineContext";
import { getProjects } from "@/services/projectService";
import { downloadProjectForOffline, listOfflineProjects, removeOfflineProject, refreshProjectPackage } from "@/offline/siteMode";

function projectName(project) { return project?.name || project?.project_name || "Untitled project"; }
function formatDate(value) { return value ? new Date(value).toLocaleDateString("en-NG", { day: "2-digit", month: "short", year: "numeric" }) : "—"; }

export default function SiteMode() {
  const { online } = useOffline();
  const [projects, setProjects] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(null);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [remoteProjects, offlineProjects] = await Promise.all([
        getProjects().catch(() => []),
        listOfflineProjects(),
      ]);
      setProjects(remoteProjects || []);
      setPackages(offlineProjects || []);
    } catch (err) { setError(err?.message || "Unable to load Site Mode."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const packageByProject = useMemo(() => new Map(packages.map((item) => [String(item.projectId), item])), [packages]);

  const download = async (project) => {
    setError(""); setDownloading(String(project.id)); setProgress({ completed: 0, total: 7 });
    try {
      const pkg = await downloadProjectForOffline(project, setProgress);
      setPackages((current) => [...current.filter((item) => item.id !== pkg.id), pkg]);
    } catch (err) { setError(err?.message || "Unable to prepare this project for offline use."); }
    finally { setDownloading(null); setProgress(null); }
  };

  const refresh = async (pkg) => {
    setError(""); setDownloading(String(pkg.projectId)); setProgress({ completed: 0, total: 7 });
    try {
      const next = await refreshProjectPackage(pkg, setProgress);
      setPackages((current) => [...current.filter((item) => item.id !== next.id), next]);
    } catch (err) { setError(err?.message || "Unable to refresh the offline package."); }
    finally { setDownloading(null); setProgress(null); }
  };

  const remove = async (projectId) => {
    await removeOfflineProject(projectId);
    setPackages((current) => current.filter((item) => String(item.projectId) !== String(projectId)));
  };

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <div className="relative overflow-hidden rounded-[2rem] border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400"><HardHat size={15} /> Site Mode</div><h1 className="mt-3 text-3xl font-black tracking-[-0.045em] text-foreground sm:text-4xl">Take the project to the site.</h1><p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">Download a project's working data before you leave reliable internet. Tasks, team, schedule, documents metadata, budget data and project details stay available on this device.</p></div>
          <div className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold ${online ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600" : "border-amber-500/20 bg-amber-500/10 text-amber-600"}`}>{online ? <Wifi size={14} /> : <CloudOff size={14} />}{online ? "Connected — ready to download" : "Offline — using saved site data"}</div>
        </div>
      </div>

      {error && <div className="rounded-2xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-600">{error}</div>}

      <section>
        <div className="mb-4 flex items-end justify-between gap-4"><div><h2 className="text-lg font-bold text-foreground">Your projects</h2><p className="mt-1 text-sm text-muted-foreground">Prepare the projects your team actually needs on site.</p></div><button onClick={load} className="rounded-xl border border-border bg-card p-2.5 text-muted-foreground transition hover:bg-accent hover:text-foreground" title="Refresh"><RefreshCw size={17} /></button></div>
        {loading ? <div className="rounded-2xl border border-border bg-card p-8 text-sm text-muted-foreground">Loading projects…</div> : projects.length === 0 ? <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">No projects available yet.</div> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{projects.map((project) => {
          const pkg = packageByProject.get(String(project.id));
          const busy = downloading === String(project.id);
          return <motion.article layout key={project.id} whileHover={{ y: -3 }} className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <div className="border-b border-border bg-muted/30 p-5"><div className="flex items-start justify-between gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600"><Database size={19} /></div>{pkg && <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${pkg.incomplete ? "bg-amber-500/10 text-amber-600" : "bg-emerald-500/10 text-emerald-600"}`}>{pkg.incomplete ? "Partial package" : "Ready offline"}</span>}</div><h3 className="mt-4 truncate text-base font-bold text-foreground">{projectName(project)}</h3><p className="mt-1 text-xs text-muted-foreground">{project.location || project.address || "Project workspace"}</p></div>
            <div className="space-y-3 p-5"><div className="grid grid-cols-2 gap-2 text-xs"><div className="rounded-xl bg-muted/60 p-3"><p className="text-muted-foreground">Offline resources</p><p className="mt-1 font-bold text-foreground">{pkg?.resources?.length || 0}/7</p></div><div className="rounded-xl bg-muted/60 p-3"><p className="text-muted-foreground">Downloaded</p><p className="mt-1 font-bold text-foreground">{pkg ? formatDate(pkg.downloadedAt) : "Not yet"}</p></div></div>{busy && progress && <div><div className="mb-1 flex justify-between text-[11px] font-semibold text-muted-foreground"><span>Preparing site package…</span><span>{Math.round((progress.completed / progress.total) * 100)}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-muted"><motion.div className="h-full rounded-full bg-emerald-500" animate={{ width: `${(progress.completed / progress.total) * 100}%` }} /></div></div>}<div className="flex gap-2"><button disabled={!online || busy} onClick={() => pkg ? refresh(pkg) : download(project)} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50">{busy ? <Loader2 size={15} className="animate-spin" /> : pkg ? <RefreshCw size={15} /> : <Download size={15} />}{busy ? "Preparing…" : pkg ? "Refresh package" : "Make available offline"}</button>{pkg && <button onClick={() => remove(project.id)} className="rounded-xl border border-border p-2.5 text-muted-foreground transition hover:border-red-500/20 hover:bg-red-500/5 hover:text-red-500" title="Remove offline package"><Trash2 size={15} /></button>}</div></div>
          </motion.article>;
        })}</div>}
      </section>

      <AnimatePresence>{packages.length > 0 && <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-start gap-3 rounded-2xl border border-emerald-500/15 bg-emerald-500/5 p-4 text-sm"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" /><div><p className="font-bold text-foreground">Site data is stored on this device</p><p className="mt-1 text-muted-foreground">If the connection disappears, open the same project normally and SiteVoxa will serve previously cached project data.</p></div></motion.div>}</AnimatePresence>
    </div>
  );
}
