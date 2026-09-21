import "./charts";

import { Bar } from "react-chartjs-2";

import Card from "@/components/ui/Card";

import { useProjects } from "@/store/projectStore";
import { getDashboardMetrics } from "@/utils/dashboardMetrics";

export default function ProgressChart() {
  const { projects = [] } = useProjects();

  const metrics =
    getDashboardMetrics(projects);

  const data = {
    labels: [
      "Planning",
      "Active",
      "Completed",
      "Delayed",
    ],

    datasets: [
      {
        label: "Projects",

        data: [
          metrics.planningProjects,
          metrics.activeProjects,
          metrics.completedProjects,
          metrics.delayedProjects,
        ],

        backgroundColor: [
          "#3b82f6",
          "#16a34a",
          "#8b5cf6",
          "#ef4444",
        ],

        borderRadius: 12,

        borderSkipped: false,

        maxBarThickness: 50,
      },
    ],
  };

  const options = {
    responsive: true,

    maintainAspectRatio: false,

    plugins: {
      legend: {
        display: false,
      },

      tooltip: {
        backgroundColor: "#0f172a",

        titleColor: "#fff",

        bodyColor: "#fff",

        padding: 12,

        callbacks: {
          label(context) {
            const value =
              Number(context.raw) || 0;

            return `${value} project${
              value === 1 ? "" : "s"
            }`;
          },
        },
      },
    },

    scales: {
      x: {
        grid: {
          display: false,
        },

        ticks: {
          color: "#64748b",

          font: {
            weight: "600",
          },
        },
      },

      y: {
        beginAtZero: true,

        ticks: {
          precision: 0,

          stepSize: 1,

          color: "#64748b",
        },

        grid: {
          color: "#e2e8f0",
        },
      },
    },
  };

  return (
    <Card className="h-full rounded-3xl border border-slate-200 p-7 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Project Status
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Live overview of every project
          </p>
        </div>

        <div className="rounded-2xl bg-green-50 px-4 py-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-green-700">
            Total
          </p>

          <p className="text-2xl font-bold text-green-700">
            {metrics.totalProjects}
          </p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-3 gap-4">
        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Average Progress
          </p>

          <p className="mt-2 text-2xl font-bold text-slate-900">
            {metrics.averageProgress}%
          </p>
        </div>

        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Active
          </p>

          <p className="mt-2 text-2xl font-bold text-green-600">
            {metrics.activeProjects}
          </p>
        </div>

        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Completed
          </p>

          <p className="mt-2 text-2xl font-bold text-purple-600">
            {metrics.completedProjects}
          </p>
        </div>
      </div>

      <div className="mt-8 h-80">
        <Bar
          data={data}
          options={options}
        />
      </div>
    </Card>
  );
}