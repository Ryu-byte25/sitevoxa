import {
  BarChart3,
  Building2,
  CalendarDays,
  CheckSquare,
  Check,
  ChevronDown,
  ChevronRight,
  ContactRound,
  FileText,
  FolderKanban,
  Hammer,
  LayoutDashboard,
  Loader2,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  CloudDownload,
  CloudSun,
  RefreshCw,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

const links = [
  { name: "Dashboard", icon: LayoutDashboard, path: "/", roles: ["owner", "admin", "project_manager", "site_engineer", "worker", "client"] },
  { name: "Projects", icon: FolderKanban, path: "/projects", roles: ["owner", "admin", "project_manager", "site_engineer", "client"] },
  { name: "Site Mode", icon: CloudDownload, path: "/site-mode", roles: ["owner", "admin", "project_manager", "site_engineer", "worker"] },
  { name: "Sync Center", icon: RefreshCw, path: "/sync", roles: ["owner", "admin", "project_manager", "site_engineer", "worker", "client"] },
  { name: "Weather", icon: CloudSun, path: "/weather", roles: ["owner", "admin", "project_manager", "site_engineer", "worker", "client"] },
  { name: "Tasks", icon: CheckSquare, path: "/tasks", roles: ["owner", "admin", "project_manager", "site_engineer", "worker"] },
  { name: "Workers", icon: Users, path: "/workers", roles: ["owner", "admin", "project_manager", "site_engineer"] },
  { name: "Clients", icon: Building2, path: "/clients", roles: ["owner", "admin", "project_manager"] },
  { name: "Directory", icon: ContactRound, path: "/directory", roles: ["owner", "admin", "project_manager", "site_engineer", "worker", "client"] },
  { name: "Documents", icon: FileText, path: "/documents", roles: ["owner", "admin", "project_manager", "site_engineer", "worker"] },
  { name: "Messages", icon: MessageSquare, path: "/messages", roles: ["owner", "admin", "project_manager", "site_engineer", "worker"] },
  { name: "Calendar", icon: CalendarDays, path: "/calendar", roles: ["owner", "admin", "project_manager", "site_engineer", "worker", "client"] },
  { name: "Budget", icon: Wallet, path: "/budget", roles: ["owner", "admin", "project_manager", "client"] },
  { name: "Reports", icon: BarChart3, path: "/reports", roles: ["owner", "admin", "project_manager"] },
  { name: "Settings", icon: Settings, path: "/settings", roles: ["owner", "admin", "client"] },
];

function initials(user) {
  const first = user?.first_name?.trim()?.[0] || "B";
  const last = user?.last_name?.trim()?.[0] || "S";
  return `${first}${last}`.toUpperCase();
}

export default function Sidebar({ mobileOpen = false, onClose = () => {}, collapsed = false, onToggle = () => {} }) {
  const {
    user,
    company,
    companies,
    roleName,
    switchCompany,
    createCompany,
    workspaceLoading,
  } = useAuth();

  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [companyError, setCompanyError] = useState("");
  const [creating, setCreating] = useState(false);

  const normalizedRole = String(roleName || "").trim().toLowerCase();
  const visibleLinks = links.filter((link) => link.roles.includes(normalizedRole));
  const displayName = user ? `${user.first_name || ""} ${user.last_name || ""}`.trim() || "SiteVoxa User" : "SiteVoxa User";
  const companyNameDisplay = company?.name || "Your company";
  const role = normalizedRole ? normalizedRole.replace(/_/g, " ") : "workspace member";

  const handleSwitch = async (companyId) => {
    if (companyId === company?.id || workspaceLoading) return;
    setWorkspaceOpen(false);
    try {
      await switchCompany(companyId);
    } catch (error) {
      console.error("Unable to switch workspace:", error);
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setCompanyError("");

    if (!companyName.trim()) {
      setCompanyError("Enter a company name.");
      return;
    }

    setCreating(true);
    try {
      await createCompany({ name: companyName.trim() });
    } catch (error) {
      setCompanyError(error.message || "Unable to create company.");
      setCreating(false);
    }
  };

  return (
    <>
      <button type="button" aria-label="Close navigation" onClick={onClose} className={`fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-[2px] transition-opacity duration-300 md:hidden ${mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"}`} />

      <aside className={`fixed inset-y-0 left-0 z-50 flex h-screen flex-col overflow-hidden border-r border-slate-200/80 bg-white/95 text-slate-900 shadow-[8px_0_35px_rgba(15,23,42,0.06)] backdrop-blur-2xl transition-[width,transform] duration-300 ease-out dark:border-white/[0.07] dark:bg-slate-950/95 dark:text-white dark:shadow-[8px_0_35px_rgba(0,0,0,0.28)] md:w-[76px] md:translate-x-0 lg:w-[272px] ${collapsed ? "lg:w-[76px]" : ""} ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className={`flex h-[76px] shrink-0 items-center border-b border-slate-200/80 dark:border-white/[0.07] md:justify-center md:px-2 lg:justify-start ${collapsed ? "lg:justify-center lg:px-2" : "gap-3 px-5"}`}>
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-slate-950 text-white shadow-lg shadow-slate-950/15 dark:bg-white dark:text-slate-950">
            <div className="absolute inset-0 rounded-[13px] bg-gradient-to-br from-emerald-400/30 to-transparent" />
            <Hammer size={19} strokeWidth={2.2} className="relative" />
          </div>
          <div className={`min-w-0 md:hidden lg:block ${collapsed ? "lg:hidden" : ""}`}>
            <p className="truncate text-[17px] font-bold tracking-[-0.03em]">SiteVoxa</p>
            <p className="truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">Construction OS</p>
          </div>
        </div>

        <div className="relative shrink-0 border-b border-slate-200/80 p-3 dark:border-white/[0.07] md:flex md:justify-center lg:p-4">
          <button type="button" disabled={workspaceLoading} onClick={() => setWorkspaceOpen((value) => !value)} className={`group flex w-full items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-2.5 text-left transition hover:border-emerald-500/30 hover:bg-white dark:border-white/[0.06] dark:bg-white/[0.035] dark:hover:bg-white/[0.055] ${collapsed ? "lg:h-10 lg:w-10 lg:justify-center lg:rounded-xl lg:p-0" : ""}`} title={collapsed ? companyNameDisplay : undefined}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-xs font-bold text-emerald-700 ring-1 ring-emerald-500/15 dark:bg-emerald-400/10 dark:text-emerald-400">{initials(user)}</div>
            <div className={`min-w-0 flex-1 md:hidden lg:block ${collapsed ? "lg:hidden" : ""}`}>
              <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">{companyNameDisplay}</p>
              <p className="mt-0.5 truncate text-[10px] capitalize text-slate-400 dark:text-slate-500">{role}</p>
            </div>
            <ChevronDown size={15} className={`shrink-0 text-slate-400 transition-transform ${workspaceOpen ? "rotate-180" : ""} ${collapsed ? "lg:hidden" : ""}`} />
          </button>

          {workspaceOpen && !collapsed && (
            <div className="absolute left-3 right-3 top-[calc(100%-8px)] z-[70] overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl shadow-slate-950/15 dark:border-white/[0.08] dark:bg-slate-900 dark:shadow-black/40">
              <div className="px-3 pb-2 pt-2">
                <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">Your workspaces</p>
              </div>
              <div className="max-h-56 overflow-y-auto">
                {(companies.length ? companies : company ? [company] : []).map((item) => (
                  <button key={item.id} type="button" onClick={() => handleSwitch(item.id)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-slate-100 dark:hover:bg-white/[0.06]">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"><Building2 size={15} /></div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">{item.name}</p>
                      <p className="truncate text-[10px] capitalize text-slate-400">{item.role?.name || "member"}</p>
                    </div>
                    {item.id === company?.id && <Check size={15} className="text-emerald-500" />}
                  </button>
                ))}
              </div>
              <div className="my-1 border-t border-slate-100 dark:border-white/[0.06]" />
              <button type="button" onClick={() => { setWorkspaceOpen(false); setCreateOpen(true); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-700 dark:text-slate-200 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-400">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10"><Plus size={15} /></span>
                Create new company
              </button>
            </div>
          )}
        </div>

        <div className="px-4 pb-1 pt-4 md:hidden lg:block">
          <p className={`text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-600 ${collapsed ? "lg:hidden" : ""}`}>Workspace</p>
        </div>

        <nav className={`min-h-0 flex-1 overflow-y-auto px-3 py-2 md:px-2 lg:px-3 ${collapsed ? "lg:px-2" : ""}`}>
          <div className="space-y-1">
            {visibleLinks.map((link) => {
              const Icon = link.icon;
              return <NavLink key={link.name} to={link.path} end={link.path === "/"} onClick={onClose} title={collapsed ? link.name : undefined} className={({ isActive }) => `group relative flex min-h-11 items-center overflow-hidden rounded-xl font-medium transition-all duration-200 md:justify-center lg:justify-start ${collapsed ? "justify-center px-2 lg:justify-center" : "gap-3 px-3"} ${isActive ? "bg-slate-950 text-white shadow-[0_7px_20px_rgba(15,23,42,0.16)] dark:bg-white dark:text-slate-950" : "text-slate-500 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.065] dark:hover:text-white"}`}>
                <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-emerald-400 opacity-0 transition-opacity duration-200 group-[.active]:opacity-100" />
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all duration-200 group-hover:scale-105 group-hover:bg-white/10"><Icon size={18} strokeWidth={2} /></span>
                <span className={`truncate text-[13px] md:hidden lg:block ${collapsed ? "lg:hidden" : ""}`}>{link.name}</span>
                {!collapsed && <ChevronRight size={14} className="ml-auto hidden opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-60 lg:block" />}
              </NavLink>;
            })}
          </div>
        </nav>

        <div className="shrink-0 border-t border-slate-200/80 p-3 dark:border-white/[0.07] md:p-2 lg:p-3">
          <button type="button" onClick={onToggle} title={collapsed ? "Expand sidebar" : "Collapse sidebar"} className={`hidden w-full items-center rounded-xl text-slate-500 transition-all duration-200 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.065] dark:hover:text-white lg:flex ${collapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2.5"}`}>
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            {!collapsed && <span className="text-xs font-semibold">Collapse sidebar</span>}
          </button>
          {!collapsed && <div className="mt-2 hidden rounded-xl border border-slate-200/70 bg-slate-50/80 px-3 py-2.5 dark:border-white/[0.05] dark:bg-white/[0.025] lg:block"><p className="truncate text-[10px] font-semibold text-slate-500 dark:text-slate-400">{companyNameDisplay}</p><p className="mt-0.5 text-[9px] uppercase tracking-[0.12em] text-slate-400 dark:text-slate-600">SiteVoxa workspace</p></div>}
        </div>

        <button type="button" onClick={onClose} className="absolute right-3 top-3 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-900 md:hidden dark:hover:bg-white/[0.08] dark:hover:text-white" aria-label="Close navigation"><X size={18} /></button>
      </aside>

      {createOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/[0.08] dark:bg-slate-900">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"><Building2 size={20} /></div>
                <h2 className="text-xl font-bold tracking-tight text-slate-950 dark:text-white">Create a new company</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Start a completely separate SiteVoxa workspace.</p>
              </div>
              <button type="button" onClick={() => setCreateOpen(false)} className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06]"><X size={18} /></button>
            </div>
            <form onSubmit={handleCreate}>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">Company name</label>
              <input autoFocus value={companyName} onChange={(event) => setCompanyName(event.target.value)} placeholder="e.g. Skyline Developments" className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white dark:placeholder:text-slate-500" />
              {companyError && <p className="mt-2 text-xs font-medium text-red-500">{companyError}</p>}
              <div className="mt-6 flex justify-end gap-3">
                <button type="button" onClick={() => setCreateOpen(false)} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.06]">Cancel</button>
                <button disabled={creating} type="submit" className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60">
                  {creating ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                  {creating ? "Creating…" : "Create company"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
