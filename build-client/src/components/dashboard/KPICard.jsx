
import Card from "@/components/ui/Card";
import {
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";

export default function KPICard({
  title,
  value,
  subtitle,
  icon: Icon,
  color = "green",
  trend = "up",
}) {
  const colors = {
    green: {
      accent: "bg-green-500",
      icon: "bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400",
      text: "text-green-600 dark:text-green-400",
      glow:
        "hover:shadow-green-100/70 dark:hover:shadow-green-950/40",
    },
    blue: {
      accent: "bg-blue-500",
      icon: "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400",
      text: "text-blue-600 dark:text-blue-400",
      glow:
        "hover:shadow-blue-100/70 dark:hover:shadow-blue-950/40",
    },
    amber: {
      accent: "bg-amber-500",
      icon: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400",
      text: "text-amber-600 dark:text-amber-400",
      glow:
        "hover:shadow-amber-100/70 dark:hover:shadow-amber-950/40",
    },
    red: {
      accent: "bg-red-500",
      icon: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400",
      text: "text-red-600 dark:text-red-400",
      glow:
        "hover:shadow-red-100/70 dark:hover:shadow-red-950/40",
    },
    purple: {
      accent: "bg-purple-500",
      icon: "bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-400",
      text: "text-purple-600 dark:text-purple-400",
      glow:
        "hover:shadow-purple-100/70 dark:hover:shadow-purple-950/40",
    },
  };

  const style = colors[color] || colors.green;

  return (
    <Card
      className={`h-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl dark:border-slate-800 dark:bg-slate-900 ${style.glow}`}
    >
      <div className={`h-1.5 w-full ${style.accent}`} />

      <div className="p-7">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {title}
            </p>

            <h2 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {value}
            </h2>

            <div
              className={`mt-5 flex items-center gap-2 text-sm font-medium ${style.text}`}
            >
              {trend === "up" ? (
                <ArrowUpRight size={17} />
              ) : (
                <ArrowDownRight size={17} />
              )}

              <span>{subtitle}</span>
            </div>
          </div>

          <div
            className={`flex h-16 w-16 items-center justify-center rounded-3xl ${style.icon} shadow-sm`}
          >
            <Icon size={30} strokeWidth={2.2} />
          </div>
        </div>
      </div>
    </Card>
  );
}
