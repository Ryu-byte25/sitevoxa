import {
  CheckCircle2,
  Clock,
} from "lucide-react";

import { tasks } from "./tasksData";

const priorityColors = {
  High:
    "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400",
  Medium:
    "bg-yellow-100 text-yellow-700 dark:bg-yellow-950/60 dark:text-yellow-400",
  Low:
    "bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400",
};

export default function UpcomingTasks() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Upcoming Tasks
        </h2>

        <button
          type="button"
          className="text-sm font-medium text-green-600 transition hover:text-green-700 dark:text-green-400 dark:hover:text-green-300"
        >
          View All
        </button>
      </div>

      <div className="space-y-4">
        {tasks.map((task) => (
          <div
            key={task.id}
            className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-4 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
          >
            <div className="flex min-w-0 items-start gap-3">
              {task.completed ? (
                <CheckCircle2
                  className="mt-1 shrink-0 text-green-600 dark:text-green-400"
                  size={20}
                />
              ) : (
                <Clock
                  className="mt-1 shrink-0 text-orange-500 dark:text-orange-400"
                  size={20}
                />
              )}

              <div className="min-w-0">
                <h3 className="truncate font-semibold text-slate-900 dark:text-slate-100">
                  {task.title}
                </h3>

                <p className="truncate text-sm text-slate-500 dark:text-slate-400">
                  {task.project}
                </p>

                <p className="mt-1 truncate text-xs text-slate-400 dark:text-slate-500">
                  Assigned to {task.assignee}
                </p>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                  priorityColors[task.priority] ||
                  "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {task.priority}
              </span>

              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {task.dueDate}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}