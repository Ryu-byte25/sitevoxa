import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AlertCircle, ArrowRight, CalendarDays, CheckCircle2, Clock3, FolderKanban, MapPin, MessageSquare, RefreshCw, ShieldCheck, Smartphone, SunMedium } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { getProjects } from "@/services/projectService";
import { getProjectTasks, updateTask } from "@/services/taskService";

const statusLabels = { todo: "To do", in_progress: "In progress", blocked: "Blocked", completed: "Completed", cancelled: "Cancelled" };
const priorityStyles = { urgent: "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400", high: "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-400", medium: "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400", low: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300" };

function formatDate(value) {
  if (!value) return "No due date";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "No due date" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function TaskCard({ task, projectName, onUpdate }) {
  const [busy, setBusy] = useState(false);
  async function change(status, progress) {
    setBusy(true);
    try { await updateTask({ projectId: task.project_id, taskId: task.id, status, progress }); onUpdate(); toast.success(status === "completed" ? "Task completed" : "Task updated"); }
    catch (e) { toast.error(e?.response?.data?.message || e.message || "Unable to update task"); }
    finally { setBusy(false); }
  }
  return <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/[.07] dark:bg-slate-900">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0"><p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">{projectName}</p><h3 className="mt-1 text-base font-bold">{task.title}</h3></div>
      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${priorityStyles[task.priority] || priorityStyles.medium}`}>{task.priority || "medium"}</span>
    </div>
    {task.description && <p className="mt-2 line-clamp-2 text-sm leading-5 text-slate-500 dark:text-slate-400">{task.description}</p>}
    <div className="mt-4 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400"><span className="inline-flex items-center gap-1"><CalendarDays size={14}/>{formatDate(task.due_date)}</span><span className="inline-flex items-center gap-1"><Clock3 size={14}/>{task.progress || 0}%</span></div>
    <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${task.progress || 0}%` }} /></div>
    <div className="mt-4 flex gap-2">
      {task.status !== "in_progress" && task.status !== "completed" && <button disabled={busy} onClick={() => change("in_progress", Math.max(Number(task.progress || 0), 10))} className="flex-1 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white disabled:opacity-50">Start task</button>}
      {task.status === "in_progress" && <button disabled={busy} onClick={() => change("completed", 100)} className="flex-1 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white disabled:opacity-50">Mark complete</button>}
      {task.status === "completed" && <div className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"><CheckCircle2 size={15}/>Completed</div>}
      <Link to={`/projects/${task.project_id}`} className="flex items-center justify-center rounded-xl border border-slate-200 px-3 dark:border-white/[.08]"><ArrowRight size={16}/></Link>
    </div>
  </article>;
}

export default function WorkerPortal({ view = "dashboard" }) {
  const { user, company } = useAuth();
  const location = useLocation();
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const rows = await getProjects();
      const projectRows = Array.isArray(rows) ? rows : [];
      setProjects(projectRows);
      const results = await Promise.all(projectRows.map(async p => { try { return await getProjectTasks(p.id); } catch { return []; } }));
      const mine = results.flat().filter(t => String(t.assignee_user_id || "") === String(user?.id || ""));
      setTasks(mine);
    } catch (e) { toast.error(e?.response?.data?.message || e.message || "Unable to load your workspace"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [location.pathname, user?.id]);

  const projectName = useMemo(() => Object.fromEntries(projects.map(p => [String(p.id), p.name || p.project_name || "Project"])), [projects]);
  const openTasks = tasks.filter(t => !["completed","cancelled"].includes(t.status));
  const completed = tasks.filter(t => t.status === "completed");
  const inProgress = tasks.filter(t => t.status === "in_progress");

  if (view === "tasks") return <div className="mx-auto w-full max-w-5xl space-y-6"><PageHeading eyebrow="My work" title="My tasks" subtitle="Everything assigned to you across your active sites." action={<button onClick={load} className="rounded-xl border border-slate-200 p-2.5 dark:border-white/[.08]"><RefreshCw size={17}/></button>}/>{loading ? <Loading/> : openTasks.length ? <div className="grid gap-4 lg:grid-cols-2">{openTasks.map(t => <TaskCard key={t.id} task={t} projectName={projectName[String(t.project_id)]} onUpdate={load}/>)}</div> : <Empty icon={CheckCircle2} title="You're all caught up" text="No open tasks are currently assigned to you."/>}</div>;

  if (view === "projects") return <div className="mx-auto w-full max-w-5xl space-y-6"><PageHeading eyebrow="My sites" title="My projects" subtitle="Sites where you're assigned to work." action={<button onClick={load} className="rounded-xl border border-slate-200 p-2.5 dark:border-white/[.08]"><RefreshCw size={17}/></button>}/>{loading ? <Loading/> : projects.length ? <div className="grid gap-4 sm:grid-cols-2">{projects.map(p => <Link key={p.id} to={`/projects/${p.id}`} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-white/[.07] dark:bg-slate-900"><div className="flex items-start justify-between gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400"><FolderKanban size={20}/></div><ArrowRight size={17} className="text-slate-300"/></div><h3 className="mt-4 text-base font-bold">{p.name || p.project_name || "Project"}</h3><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{p.location || "Construction site"}</p><div className="mt-4 flex items-center justify-between text-xs"><span className="capitalize text-slate-500">{String(p.status || "active").replace(/_/g, " ")}</span><span className="font-bold text-emerald-600">Open site →</span></div></Link>)}</div> : <Empty icon={FolderKanban} title="No assigned projects" text="Your project assignments will appear here."/>}</div>;

  return <div className="mx-auto w-full max-w-5xl space-y-6">
    <section className="relative overflow-hidden rounded-[28px] bg-slate-950 px-5 py-7 text-white shadow-xl sm:px-8 sm:py-9"><div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-gradient-to-br from-emerald-400 to-teal-400 opacity-25 blur-3xl"/><div className="relative"><p className="text-[11px] font-bold uppercase tracking-[.2em] text-emerald-400">Worker workspace</p><h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Good day, {user?.first_name || "there"}.</h1><p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">Your tasks, sites and field tools — without the company admin clutter.</p><div className="mt-5 inline-flex rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300">{company?.name || "SiteVoxa workspace"}</div></div></section>

    <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Stat icon={CheckCircle2} label="Open tasks" value={openTasks.length}/>
      <Stat icon={Clock3} label="In progress" value={inProgress.length}/>
      <Stat icon={ShieldCheck} label="Completed" value={completed.length}/>
      <Stat icon={FolderKanban} label="My projects" value={projects.length}/>
    </section>

    <section className="grid gap-4 lg:grid-cols-[1.4fr_.6fr]">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/[.07] dark:bg-slate-900">
        <div className="flex items-end justify-between gap-3"><div><p className="text-[11px] font-bold uppercase tracking-[.16em] text-emerald-600">Next up</p><h2 className="mt-1 text-xl font-black">Today's work</h2></div><Link to="/tasks" className="text-xs font-bold text-emerald-600">View all</Link></div>
        <div className="mt-4 space-y-3">{loading ? <Loading/> : openTasks.slice(0,3).map(t => <TaskCard key={t.id} task={t} projectName={projectName[String(t.project_id)]} onUpdate={load}/>)}{!loading && !openTasks.length && <Empty icon={CheckCircle2} title="Nothing urgent" text="You're all caught up."/>}</div>
      </div>
      <div className="space-y-4">
        <QuickLink icon={MessageSquare} title="Talk to your team" text="Message your supervisor or project team." to="/messages"/>
        <QuickLink icon={CloudIcon} title="Site Mode" text="Field-friendly tools for work on site." to="/site-mode"/>
        <QuickLink icon={CalendarDays} title="Schedule" text="See upcoming site activity." to="/calendar"/>
      </div>
    </section>
  </div>;
}

function PageHeading({ eyebrow, title, subtitle, action }) { return <div className="flex items-end justify-between gap-4"><div><p className="text-[11px] font-bold uppercase tracking-[.18em] text-emerald-600">{eyebrow}</p><h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">{title}</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p></div>{action}</div>; }
function Stat({ icon: Icon, label, value }) { return <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/[.07] dark:bg-slate-900"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400"><Icon size={17}/></div><p className="mt-3 text-xs font-semibold text-slate-500">{label}</p><p className="mt-1 text-2xl font-black">{value}</p></div>; }
function QuickLink({ icon: Icon, title, text, to }) { return <Link to={to} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-white/[.07] dark:bg-slate-900"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-white dark:bg-white dark:text-slate-950"><Icon size={19}/></div><div className="min-w-0 flex-1"><p className="text-sm font-bold">{title}</p><p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{text}</p></div><ArrowRight size={16} className="text-slate-300"/></Link>; }
function Loading(){return <div className="flex items-center justify-center rounded-2xl border border-dashed border-slate-200 p-10 text-sm text-slate-500 dark:border-white/[.08]"><RefreshCw size={17} className="mr-2 animate-spin"/>Loading your workspace…</div>; }
function Empty({ icon: Icon, title, text }) { return <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 p-10 text-center dark:border-white/[.08]"><Icon size={28} className="text-emerald-500"/><p className="mt-3 font-bold">{title}</p><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{text}</p></div>; }
function CloudIcon(props){ return <Smartphone {...props}/>; }
