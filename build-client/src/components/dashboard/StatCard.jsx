import Card from "@/components/ui/Card";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

export default function StatCard({
  title,
  value,
  change,
  icon: Icon,
  color = "green",
}) {
  const positive = change?.startsWith("+");

  const colors = {
    green: "bg-green-100 text-green-600",
    blue: "bg-blue-100 text-blue-600",
    amber: "bg-amber-100 text-amber-600",
    red: "bg-red-100 text-red-600",
    purple: "bg-purple-100 text-purple-600",
  };

  return (
    <Card className="group h-full overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-green-200 hover:shadow-xl">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium tracking-wide text-slate-500">
            {title}
          </p>

          <h2 className="mt-3 truncate text-3xl font-bold leading-none tracking-tight text-slate-900">
            {value}
          </h2>

          {change && (
            <div
              className={`mt-5 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                positive
                  ? "bg-green-100 text-green-700"
                  : "bg-red-100 text-red-700"
              }`}
            >
              {positive ? (
                <ArrowUpRight size={14} />
              ) : (
                <ArrowDownRight size={14} />
              )}

              {change}
            </div>
          )}
        </div>

        <div
          className={`flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110 ${
            colors[color] || colors.green
          }`}
        >
          {Icon && <Icon size={26} />}
        </div>
      </div>
    </Card>
  );
}