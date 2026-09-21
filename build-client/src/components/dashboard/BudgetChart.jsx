
import "./charts";

import { Doughnut } from "react-chartjs-2";
import Card from "@/components/ui/Card";

import { useProjects } from "@/store/projectStore";
import { getDashboardMetrics } from "@/utils/dashboardMetrics";

import { formatCurrency } from "@/utils/formatNumber";

export default function BudgetChart() {
  const { projects } = useProjects();

  const metrics = getDashboardMetrics(projects);

  const data = {
    labels: [
      "Planning",
      "Active",
      "Completed",
      "Delayed",
    ],
    datasets: [
      {
        data: [
          metrics.planningBudget,
          metrics.activeBudget,
          metrics.completedBudget,
          metrics.delayedBudget,
        ],
        backgroundColor: [
          "#3b82f6",
          "#16a34a",
          "#8b5cf6",
          "#ef4444",
        ],
        borderWidth: 0,
        hoverOffset: 8,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "72%",
    plugins: {
      legend: {
        display: false,
        labels: {
          color: "#94a3b8",
        },
      },
    },
  };

  const items = [
    {
      title: "Planning",
      value: metrics.planningBudget,
      color: "bg-blue-500",
    },
    {
      title: "Active",
      value: metrics.activeBudget,
      color: "bg-green-500",
    },
    {
      title: "Completed",
      value: metrics.completedBudget,
      color: "bg-purple-500",
    },
    {
      title: "Delayed",
      value: metrics.delayedBudget,
      color: "bg-red-500",
    },
  ];

  return (
    <Card className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Budget Overview
          </h2>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Live allocation across all projects
          </p>
        </div>

        <div className="text-right">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Total Budget
          </p>

          <h2 className="mt-1 text-3xl font-bold text-green-600 dark:text-green-400">
            {formatCurrency(metrics.totalBudget)}
          </h2>
        </div>
      </div>

      <div className="mt-8 flex justify-center">
        <div className="h-56 w-56">
          <Doughnut
            data={data}
            options={options}
          />
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4">
        {items.map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-slate-200 bg-slate-50 p-4 transition hover:shadow-sm dark:border-slate-800 dark:bg-slate-950 dark:hover:shadow-md"
          >
            <div className="flex items-center gap-2">
              <span
                className={`h-3 w-3 rounded-full ${item.color}`}
              />

              <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {item.title}
              </span>
            </div>

            <p className="mt-3 text-lg font-bold text-slate-900 dark:text-slate-100">
              {formatCurrency(item.value)}
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}
