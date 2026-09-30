import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, BarChart3, Building2, CalendarDays, Camera, CheckCircle2, ClipboardList, CloudSun, FileText, FolderKanban, HardHat, MessageSquare, ShoppingCart, Users, WalletCards } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const roleConfig = {
  worker: {
    eyebrow: "Field workspace", title: "Your workday, simplified", subtitle: "Stay focused on today's work, site updates and your team.",
    accent: "from-emerald-500 to-teal-500",
    stats: [["Today's tasks", "Open assigned work", ClipboardList, "/tasks"], ["Site mode", "Work reliably on site", HardHat, "/site-mode"], ["Messages", "Talk to your supervisor", MessageSquare, "/messages"], ["Schedule", "See what's coming up", CalendarDays, "/calendar"]],
    actions: [["View my tasks", "See assigned work and update progress.", ClipboardList, "/tasks"], ["Send site update", "Take a photo and send it to the team.", Camera, "/messages"], ["Open Site Mode", "Field-friendly tools for the jobsite.", HardHat, "/site-mode"], ["Check weather", "Plan today's site activity.", CloudSun, "/weather"]],
  },
  site_engineer: {
    eyebrow: "Site operations", title: "Keep the site moving", subtitle: "Coordinate workers, tasks, documents and daily site execution.", accent: "from-cyan-500 to-blue-500",
    stats: [["Projects", "Assigned site projects", FolderKanban, "/projects"], ["Workers", "Coordinate site teams", Users, "/workers"], ["Tasks", "Track field execution", ClipboardList, "/tasks"], ["Procurement", "Materials and requests", ShoppingCart, "/procurement"]],
    actions: [["Site Mode", "Run field operations from one focused view.", HardHat, "/site-mode"], ["Manage workers", "Review people and site assignments.", Users, "/workers"], ["Project documents", "Access drawings and site files.", FileText, "/documents"], ["Send site update", "Share photos and voice notes instantly.", Camera, "/messages"]],
  },
  project_manager: {
    eyebrow: "Project control", title: "Control every moving part", subtitle: "Projects, cost, teams, milestones and client delivery in one command view.", accent: "from-violet-500 to-indigo-500",
    stats: [["Projects", "Monitor project health", FolderKanban, "/projects"], ["Budget", "Cost and commitments", WalletCards, "/budget"], ["Team", "Coordinate workforce", Users, "/workers"], ["Reports", "Performance insights", BarChart3, "/reports"]],
    actions: [["Project portfolio", "Review progress, risk and upcoming milestones.", FolderKanban, "/projects"], ["Budget control", "Track approved budgets and actual spend.", WalletCards, "/budget"], ["Procurement", "Follow purchasing and material activity.", ShoppingCart, "/procurement"], ["Client delivery", "Keep client relationships and projects aligned.", Building2, "/clients"]],
  },
  client: {
    eyebrow: "Client portal", title: "Your project, clearly", subtitle: "Follow progress, schedules, documents and updates without internal company noise.", accent: "from-blue-500 to-cyan-500",
    stats: [["My projects", "See your active work", FolderKanban, "/projects"], ["Schedule", "Upcoming milestones", CalendarDays, "/calendar"], ["Documents", "Project information", FileText, "/documents"], ["Updates", "Latest notifications", CheckCircle2, "/notifications"]],
    actions: [["View projects", "Follow progress and important project details.", FolderKanban, "/projects"], ["Project calendar", "See milestones and scheduled activity.", CalendarDays, "/calendar"], ["Notifications", "Review important project updates.", CheckCircle2, "/notifications"], ["Account settings", "Manage your SiteVoxa profile.", Building2, "/settings"]],
  },
};

function name(user) { return user?.first_name || user?.firstName || "there"; }

export default function RoleDashboard() {
  const { user, company, roleName } = useAuth();
  const config = roleConfig[roleName] || roleConfig.worker;
  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-6 px-4 pb-10 pt-4 sm:px-6 lg:px-8">
      <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-[28px] border border-slate-200/80 bg-slate-950 px-5 py-7 text-white shadow-xl shadow-slate-950/10 sm:px-8 sm:py-9 dark:border-white/10">
        <div className={`absolute -right-20 -top-24 h-72 w-72 rounded-full bg-gradient-to-br ${config.accent} opacity-25 blur-3xl`} />
        <div className="relative max-w-3xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-400">{config.eyebrow}</p>
          <h1 className="mt-3 text-3xl font-black tracking-[-0.04em] sm:text-4xl">Good day, {name(user)}.</h1>
          <p className="mt-2 text-lg font-semibold text-white/90">{config.title}</p>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">{config.subtitle}</p>
          <div className="mt-5 inline-flex rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300">{company?.name || "SiteVoxa workspace"}</div>
        </div>
      </motion.section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {config.stats.map(([label, detail, Icon, path], index) => (
          <motion.div key={label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * index }}>
            <Link to={path} className="group block h-full rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg dark:border-white/[0.07] dark:bg-slate-900 sm:p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"><Icon size={19} /></div>
              <p className="mt-4 text-sm font-bold text-slate-900 dark:text-white">{label}</p>
              <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{detail}</p>
            </Link>
          </motion.div>
        ))}
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">Quick actions</p><h2 className="mt-1 text-xl font-black tracking-tight text-slate-900 dark:text-white">What do you need to do?</h2></div></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {config.actions.map(([title, detail, Icon, path]) => (
            <Link key={title} to={path} className="group flex min-h-36 flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-emerald-500/30 hover:shadow-lg dark:border-white/[0.07] dark:bg-slate-900">
              <div className="flex items-start justify-between"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-950 text-white dark:bg-white dark:text-slate-950"><Icon size={20} /></div><ArrowUpRight size={17} className="text-slate-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-emerald-500" /></div>
              <h3 className="mt-4 text-sm font-bold text-slate-900 dark:text-white">{title}</h3><p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{detail}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
