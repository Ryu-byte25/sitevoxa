import { useProjects } from "@/store/projectStore";

const badgeColors = {
  Planning:
    "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400",
  "On Track":
    "bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400",
  "In Progress":
    "bg-yellow-100 text-yellow-700 dark:bg-yellow-950/60 dark:text-yellow-400",
  Completed:
    "bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-400",
  Delayed:
    "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400",
};

export default function RecentProjects() {
  const { projects } = useProjects();

  const recentProjects = [...projects]
    .sort((a, b) => b.id - a.id)
    .slice(0, 5);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Recent Projects
        </h2>

        <button
          type="button"
          className="text-sm font-medium text-green-600 transition hover:text-green-700 dark:text-green-400 dark:hover:text-green-300"
        >
          View All
        </button>
      </div>

      {recentProjects.length === 0 ? (
        <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
          <p className="text-slate-500 dark:text-slate-400">
            No projects available.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr className="border-b border-slate-200 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-3 text-left font-medium">
                  Project
                </th>

                <th className="text-left font-medium">
                  Client
                </th>

                <th className="text-left font-medium">
                  Manager
                </th>

                <th className="text-left font-medium">
                  Progress
                </th>

                <th className="text-left font-medium">
                  Status
                </th>

                <th className="text-left font-medium">
                  Budget
                </th>

                <th className="text-left font-medium">
                  Due Date
                </th>
              </tr>
            </thead>

            <tbody>
              {recentProjects.map((project) => (
                <tr
                  key={project.id}
                  className="border-b border-slate-100 text-slate-700 transition hover:bg-slate-50 dark:border-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800/50"
                >
                  <td className="py-4 font-medium text-slate-900 dark:text-slate-100">
                    {project.name}
                  </td>

                  <td>{project.client}</td>

                  <td>{project.manager}</td>

                  <td className="w-56 pr-6">
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-2 rounded-full bg-green-600 transition-all duration-500"
                        style={{
                          width: `${project.progress}%`,
                        }}
                      />
                    </div>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {project.progress}%
                    </p>
                  </td>

                  <td>
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                        badgeColors[project.status] ||
                        "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {project.status}
                    </span>
                  </td>

                  <td className="whitespace-nowrap text-slate-900 dark:text-slate-100">
                    {project.budget}
                  </td>

                  <td className="whitespace-nowrap">
                    {project.due}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}