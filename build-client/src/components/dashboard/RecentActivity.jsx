
import {
  FolderKanban,
  CircleCheckBig,
  Clock3,
} from "lucide-react";

import Card from "@/components/ui/Card";
import { useProjects } from "@/store/projectStore";
import timeAgo from "@/utils/timeAgo";

export default function RecentActivity() {
  const { projects } = useProjects();

  const recent = [...projects]
    .sort(
      (a, b) =>
        new Date(b.createdAt || 0) -
        new Date(a.createdAt || 0)
    )
    .slice(0, 6);

  return (
    <Card className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Recent Activity
        </h2>

        <p className="text-sm text-slate-500 dark:text-slate-400">
          Latest updates across your projects
        </p>
      </div>

      <div className="space-y-5">
        {recent.map((project) => (
          <div
            key={project.id}
            className="flex items-start gap-4"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400">
              {project.progress >= 95 ? (
                <CircleCheckBig size={20} />
              ) : (
                <FolderKanban size={20} />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-slate-800 dark:text-slate-100">
                {project.name}
              </p>

              <p className="truncate text-sm text-slate-500 dark:text-slate-400">
                {project.client}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <Clock3 size={15} />

              <span>
                {timeAgo(project.createdAt)}
              </span>
            </div>
          </div>
        ))}

        {recent.length === 0 && (
          <p className="py-10 text-center text-slate-400 dark:text-slate-500">
            No recent activity yet.
          </p>
        )}
      </div>
    </Card>
  );
}
