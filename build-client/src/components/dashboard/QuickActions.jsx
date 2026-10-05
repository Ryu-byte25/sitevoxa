import { useNavigate } from "react-router-dom";
import Card from "@/components/ui/Card";
import quickActions from "./quickActionsData";

export default function QuickActions() {
  const navigate = useNavigate();

  return (
    <Card className="border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Quick Actions</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Jump straight into common SiteVoxa workflows.</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.id}
              type="button"
              onClick={() => navigate(action.path)}
              className="group flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-4 text-center transition hover:-translate-y-0.5 hover:border-green-500 hover:bg-green-50 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500/30 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-green-500 dark:hover:bg-green-950/40"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-600 transition group-hover:bg-green-100 dark:bg-green-950/50 dark:text-green-400">
                <Icon size={20} />
              </span>
              <span className="text-center text-sm font-semibold text-slate-700 dark:text-slate-300">{action.title}</span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
