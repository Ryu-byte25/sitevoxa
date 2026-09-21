import Card from "@/components/ui/Card";
import quickActions from "./quickActionsData";

export default function QuickActions() {
  return (
    <Card className="border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
      <h2 className="mb-5 text-lg font-semibold text-slate-900 dark:text-slate-100">
        Quick Actions
      </h2>

      <div className="grid grid-cols-2 gap-3">
        {quickActions.map((action) => {
          const Icon = action.icon;

          return (
            <button
              key={action.id}
              type="button"
              className="flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-4 text-center transition hover:border-green-500 hover:bg-green-50 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-green-500 dark:hover:bg-green-950/40"
            >
              <Icon
                size={22}
                className="text-green-600 dark:text-green-400"
              />

              <span className="text-center text-sm font-medium text-slate-700 dark:text-slate-300">
                {action.title}
              </span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}