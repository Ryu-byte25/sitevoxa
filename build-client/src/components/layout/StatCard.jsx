
import { TrendingUp } from "lucide-react";

export default function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  trendLabel,
}) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:shadow-none dark:hover:shadow-lg">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {title}
          </p>

          <h3 className="mt-3 text-4xl font-bold text-slate-900 dark:text-slate-100">
            {value}
          </h3>
        </div>

        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-green-100 dark:bg-green-950/60">
          {Icon && (
            <Icon
              size={28}
              className="text-green-700 dark:text-green-400"
            />
          )}
        </div>
      </div>

      <div className="mt-6 flex items-center gap-2">
        <TrendingUp
          size={16}
          className="text-green-600 dark:text-green-400"
        />

        <span className="font-semibold text-green-600 dark:text-green-400">
          {trend}
        </span>

        <span className="text-sm text-slate-500 dark:text-slate-400">
          {trendLabel}
        </span>
      </div>
    </div>
  );
}
