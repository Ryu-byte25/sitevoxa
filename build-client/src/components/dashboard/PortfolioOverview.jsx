
import Card from "@/components/ui/Card";
import { useProjects } from "@/store/projectStore";
import { getDashboardMetrics } from "@/utils/dashboardMetrics";

const statusColors = {
  Planning:
    "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400",
  "On Track":
    "bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400",
  "In Progress":
    "bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400",
  Completed:
    "bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-400",
  Delayed:
    "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400",
  "At Risk":
    "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400",
};

export default function PortfolioOverview() {
  const { projects } = useProjects();

  const metrics = getDashboardMetrics(projects);

  const topProjects = [...projects]
    .sort((a, b) => b.progress - a.progress)
    .slice(0, 5);

  return (
    <Card className="flex flex-col rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Portfolio Overview
          </h2>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Live progress across all construction projects
          </p>
        </div>

        <div className="text-right">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Overall Progress
          </p>

          <h2 className="text-4xl font-bold text-green-600 dark:text-green-400">
            {metrics.averageProgress}%
          </h2>
        </div>
      </div>

      <div className="mt-6 h-4 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-green-600 transition-all duration-700"
          style={{
            width: `${metrics.averageProgress}%`,
          }}
        />
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4 dark:border-blue-900/40 dark:bg-blue-950/40">
          <p className="text-xs font-semibold uppercase text-blue-600 dark:text-blue-400">
            Planning
          </p>

          <h3 className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100">
            {metrics.planningProjects}
          </h3>
        </div>

        <div className="rounded-2xl border border-green-100 bg-green-50 p-4 dark:border-green-900/40 dark:bg-green-950/40">
          <p className="text-xs font-semibold uppercase text-green-600 dark:text-green-400">
            Active
          </p>

          <h3 className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100">
            {metrics.activeProjects}
          </h3>
        </div>

        <div className="rounded-2xl border border-purple-100 bg-purple-50 p-4 dark:border-purple-900/40 dark:bg-purple-950/40">
          <p className="text-xs font-semibold uppercase text-purple-600 dark:text-purple-400">
            Completed
          </p>

          <h3 className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100">
            {metrics.completedProjects}
          </h3>
        </div>

        <div className="rounded-2xl border border-red-100 bg-red-50 p-4 dark:border-red-900/40 dark:bg-red-950/40">
          <p className="text-xs font-semibold uppercase text-red-600 dark:text-red-400">
            Delayed
          </p>

          <h3 className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100">
            {metrics.delayedProjects}
          </h3>
        </div>
      </div>

      <div className="mt-10">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Top Projects
          </h3>

          <span className="text-sm text-slate-500 dark:text-slate-400">
            Highest progress
          </span>
        </div>

        <div className="space-y-5">
          {topProjects.map((project) => (
            <div key={project.id}>
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-slate-900 dark:text-slate-100">
                    {project.name}
                  </h4>

                  <span
                    className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                      statusColors[project.status] ||
                      "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {project.status}
                  </span>
                </div>

                <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {project.progress}%
                </span>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-green-600 transition-all duration-700"
                  style={{
                    width: `${project.progress}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
