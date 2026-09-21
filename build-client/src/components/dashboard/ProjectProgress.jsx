
import Card from "@/components/ui/Card";
import { Doughnut } from "react-chartjs-2";
import { useProjects } from "@/store/projectStore";
import { getDashboardMetrics } from "@/utils/dashboardMetrics";

export default function ProjectProgress() {
  const { projects } = useProjects();
  const metrics = getDashboardMetrics(projects);

  const total = metrics.totalProjects || 1;

  const items = [
    {
      label: "Completed",
      value: metrics.completedProjects,
      percent: Math.round(
        (metrics.completedProjects / total) * 100
      ),
      color: "#22c55e",
    },
    {
      label: "Active",
      value: metrics.activeProjects,
      percent: Math.round(
        (metrics.activeProjects / total) * 100
      ),
      color: "#3b82f6",
    },
    {
      label: "Planning",
      value: metrics.planningProjects,
      percent: Math.round(
        (metrics.planningProjects / total) * 100
      ),
      color: "#a855f7",
    },
    {
      label: "Delayed",
      value: metrics.delayedProjects,
      percent: Math.round(
        (metrics.delayedProjects / total) * 100
      ),
      color: "#ef4444",
    },
  ];

  const chartData = {
    labels: items.map((i) => i.label),
    datasets: [
      {
        data: items.map((i) => i.value),
        backgroundColor: items.map((i) => i.color),
        borderWidth: 0,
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
      },
    },
  };

  return (
    <Card className="flex h-[500px] flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
      <h2 className="mb-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
        Project Progress
      </h2>

      <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">
        Live distribution of all projects
      </p>

      <div className="h-56">
        <Doughnut
          data={chartData}
          options={options}
        />
      </div>

      <div className="mt-6 space-y-3">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between text-sm"
          >
            <div className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-full"
                style={{
                  backgroundColor: item.color,
                }}
              />

              <span className="text-slate-700 dark:text-slate-300">
                {item.label}
              </span>
            </div>

            <span className="font-medium text-slate-900 dark:text-slate-100">
              {item.value} ({item.percent}%)
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
