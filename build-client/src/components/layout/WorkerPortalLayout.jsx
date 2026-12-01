import { Hammer, LayoutDashboard, CheckSquare, FolderKanban, MessageSquare, CloudDownload, LogOut, Moon, Sun, UserRound } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

const links = [
  { label: "Home", path: "/", icon: LayoutDashboard },
  { label: "My Tasks", path: "/tasks", icon: CheckSquare },
  { label: "My Projects", path: "/projects", icon: FolderKanban },
  { label: "Messages", path: "/messages", icon: MessageSquare },
  { label: "Site Mode", path: "/site-mode", icon: CloudDownload },
];

function initials(user) {
  const first = user?.first_name?.trim()?.[0] || "";
  const last = user?.last_name?.trim()?.[0] || "";
  return (`${first}${last}`.toUpperCase() || "W");
}

export default function WorkerPortalLayout() {
  const { user, company, logout } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-slate-900 dark:bg-slate-950 dark:text-white">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 bg-white/95 px-4 py-5 shadow-sm backdrop-blur-xl dark:border-white/[.07] dark:bg-slate-950/95 md:flex">
        <div className="flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm"><Hammer size={20} /></div>
          <div>
            <p className="text-lg font-black tracking-tight">SiteVoxa</p>
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-emerald-600">Worker Portal</p>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-emerald-100 bg-emerald-50 p-3 dark:border-emerald-900/40 dark:bg-emerald-950/20">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 font-bold text-white">{initials(user)}</div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{user?.first_name || "Worker"} {user?.last_name || ""}</p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{company?.name || "Company workspace"}</p>
            </div>
          </div>
        </div>

        <nav className="mt-7 flex-1 space-y-1">
          {links.map(({ label, path, icon: Icon }) => (
            <NavLink key={path} to={path} end={path === "/"} className={({ isActive }) => `flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${isActive ? "bg-emerald-600 text-white shadow-sm" : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[.06]"}`}>
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-white/[.07]">
          <button onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[.06]">
            {resolvedTheme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            {resolvedTheme === "dark" ? "Light mode" : "Dark mode"}
          </button>
          <button onClick={() => { logout(); navigate("/login", { replace: true }); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30">
            <LogOut size={18} /> Sign out
          </button>
        </div>
      </aside>

      <div className="md:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl dark:border-white/[.07] dark:bg-slate-950/90 md:hidden">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white"><Hammer size={18} /></div>
            <div><p className="text-sm font-black">SiteVoxa</p><p className="text-[9px] font-bold uppercase tracking-[.16em] text-emerald-600">Worker Portal</p></div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")} className="rounded-xl p-2.5 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[.06]">
              {resolvedTheme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">{initials(user)}</div>
          </div>
        </header>

        <main className="min-h-[calc(100vh-4rem)] px-4 pb-24 pt-5 sm:px-6 md:min-h-screen md:px-8 md:pb-8 md:pt-8">
          <Outlet />
        </main>
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white/95 px-1 py-2 backdrop-blur-xl dark:border-white/[.07] dark:bg-slate-950/95 md:hidden">
        {links.map(({ label, path, icon: Icon }) => (
          <NavLink key={path} to={path} end={path === "/"} className={({ isActive }) => `flex flex-col items-center gap-1 rounded-xl px-1 py-1.5 text-[10px] font-bold ${isActive ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"}`}>
            <Icon size={19} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
