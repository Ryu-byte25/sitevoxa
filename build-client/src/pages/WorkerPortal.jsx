import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AlertCircle, ArrowRight, CalendarDays, CheckCircle2, Clock3, FolderKanban, MapPin, MessageSquare, RefreshCw, ShieldCheck, Smartphone, SunMedium } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { getMyWorkerProjects, getMyWorkerTasks } from "@/services/workerService";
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
      const [projectRows, taskRows] = await Promise.all([
        getMyWorkerProjects(),
        getMyWorkerTasks(),
      ]);
      setProjects(projectRows);
      setTasks(taskRows);
    } catch (e) {
      toast.error(e?.response?.data?.message || e.message || "Unable to load your workspace");
    } finally {
      setLoading(false);
    }
  };
