import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock3,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  User,
} from "lucide-react";

import {
  useEffect,
  useState,
} from "react";

import {
  useTasks,
} from "@/store/taskStore";

import CreateTaskModal from "./CreateTaskModal";


function formatDate(value) {
  if (!value) {
    return "No due date";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "No due date";
  }

  return date.toLocaleDateString(
    "en-NG",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
}


function getStatusLabel(status) {
  const labels = {
    todo: "To Do",
    in_progress: "In Progress",
    blocked: "Blocked",
    completed: "Completed",
    cancelled: "Cancelled",
  };

  return (
    labels[status] ||
    "Unknown"
  );
}


function getStatusClasses(status) {
  const classes = {
    todo:
      "bg-slate-100 text-slate-700",

    in_progress:
      "bg-blue-50 text-blue-700",

    blocked:
      "bg-red-50 text-red-700",

    completed:
      "bg-emerald-50 text-emerald-700",

    cancelled:
      "bg-slate-100 text-slate-500",
  };

  return (
    classes[status] ||
    classes.todo
  );
}


function getPriorityLabel(priority) {
  const labels = {
    low: "Low",
    medium: "Medium",
    high: "High",
    urgent: "Urgent",
  };

  return (
    labels[priority] ||
    "Medium"
  );
}


function getPriorityClasses(priority) {
  const classes = {
    low:
      "bg-slate-100 text-slate-600",

    medium:
      "bg-blue-50 text-blue-700",

    high:
      "bg-orange-50 text-orange-700",

    urgent:
      "bg-red-50 text-red-700",
  };

  return (
    classes[priority] ||
    classes.medium
  );
}


function getAssigneeName(task) {
  const name = [
    task.assignee_first_name,
    task.assignee_last_name,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return name || "Unassigned";
}


function TaskStatusIcon({
  status,
}) {
  if (status === "completed") {
    return (
      <CheckCircle2
        size={19}
        className="text-emerald-600"
      />
    );
  }

  if (status === "blocked") {
    return (
      <AlertCircle
        size={19}
        className="text-red-600"
      />
    );
  }

  if (status === "in_progress") {
    return (
      <Clock3
        size={19}
        className="text-blue-600"
      />
    );
  }

  return (
    <Circle
      size={19}
      className="text-slate-400"
    />
  );
}


function Stat({
  label,
  value,
  icon: Icon,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
            {label}
          </p>

          <p className="mt-1 text-xl font-bold text-slate-900">
            {value}
          </p>
        </div>

        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white">
          <Icon
            size={17}
            className="text-green-600"
          />
        </div>
      </div>
    </div>
  );
}


function TaskCard({
  task,
  onEdit,
  onDelete,
}) {
  const progress = Math.max(
    0,
    Math.min(
      100,
      Number(task.progress || 0)
    )
  );

  const assignee =
    getAssigneeName(task);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-slate-300 hover:shadow-sm">
      <div className="flex items-start gap-4">
        <div className="mt-0.5 shrink-0">
          <TaskStatusIcon
            status={task.status}
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h4 className="break-words font-semibold text-slate-900">
                {task.title}
              </h4>

              {task.description && (
                <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-500">
                  {task.description}
                </p>
              )}
            </div>

            <div className="relative flex shrink-0 gap-1">
              <button
                type="button"
                onClick={() =>
                  onEdit(task)
                }
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                title="Edit task"
              >
                <Pencil size={16} />
              </button>

              <button
                type="button"
                onClick={() =>
                  onDelete(task)
                }
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                title="Delete task"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>


          {/* BADGES */}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClasses(
                task.status
              )}`}
            >
              {getStatusLabel(
                task.status
              )}
            </span>

            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${getPriorityClasses(
                task.priority
              )}`}
            >
              {getPriorityLabel(
                task.priority
              )}
            </span>
          </div>


          {/* PROGRESS */}

          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Progress
              </span>

              <span className="text-xs font-bold text-slate-700">
                {progress}%
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-green-600 transition-all duration-500"
                style={{
                  width: `${progress}%`,
                }}
              />
            </div>
          </div>


          {/* META */}

          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <User size={14} />

              <span>
                {assignee}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <CalendarDays
                size={14}
              />

              <span>
                {formatDate(
                  task.due_date
                )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


export default function TaskSection({
  projectId,
}) {
  const {
    tasks,
    loading,
    saving,
    error,
    statistics,
    fetchTasks,
    removeTask,
  } = useTasks();

  const [
    isCreateModalOpen,
    setIsCreateModalOpen,
  ] = useState(false);

  const [
    editingTask,
    setEditingTask,
  ] = useState(null);


  /*
  |--------------------------------------------------------------------------
  | Load tasks when project changes
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!projectId) {
      return;
    }

    fetchTasks(projectId);
  }, [
    projectId,
    fetchTasks,
  ]);


  /*
  |--------------------------------------------------------------------------
  | Create
  |--------------------------------------------------------------------------
  */

  function handleCreate() {
    setEditingTask(null);
    setIsCreateModalOpen(true);
  }


  /*
  |--------------------------------------------------------------------------
  | Edit
  |--------------------------------------------------------------------------
  */

  function handleEdit(task) {
    setEditingTask(task);
    setIsCreateModalOpen(true);
  }


  /*
  |--------------------------------------------------------------------------
  | Close modal
  |--------------------------------------------------------------------------
  */

  function handleCloseModal() {
    if (saving) {
      return;
    }

    setIsCreateModalOpen(false);
    setEditingTask(null);
  }


  /*
  |--------------------------------------------------------------------------
  | Delete
  |--------------------------------------------------------------------------
  */

  async function handleDelete(task) {
    const confirmed =
      window.confirm(
        `Delete "${task.title}"? This action cannot be undone.`
      );

    if (!confirmed) {
      return;
    }

    try {
      await removeTask(
        projectId,
        task.id
      );
    } catch (err) {
      console.error(
        "Failed to delete task:",
        err
      );
    }
  }


  return (
    <>
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {/* HEADER */}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Project Tasks
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Track work, progress, priorities and deadlines for this project.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                fetchTasks(projectId)
              }
              disabled={loading}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              title="Refresh tasks"
            >
              <RefreshCw
                size={16}
                className={
                  loading
                    ? "animate-spin"
                    : ""
                }
              />
            </button>

            <button
              type="button"
              onClick={handleCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
            >
              <Plus size={17} />

              Add Task
            </button>
          </div>
        </div>


        {/* STATISTICS */}

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Stat
            label="Total"
            value={
              statistics.total
            }
            icon={
              ClipboardIcon
            }
          />

          <Stat
            label="To Do"
            value={
              statistics.todo
            }
            icon={Circle}
          />

          <Stat
            label="In Progress"
            value={
              statistics.inProgress
            }
            icon={Clock3}
          />

          <Stat
            label="Completed"
            value={
              statistics.completed
            }
            icon={CheckCircle2}
          />

          <Stat
            label="Blocked"
            value={
              statistics.blocked
            }
            icon={AlertCircle}
          />
        </div>


        {/* ERROR */}

        {error && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0 text-red-600"
            />

            <div>
              <p className="text-sm font-semibold text-red-800">
                Unable to load tasks
              </p>

              <p className="mt-1 text-sm text-red-700">
                {error}
              </p>
            </div>
          </div>
        )}


        {/* LOADING */}

        {loading && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 px-6 py-12 text-center">
            <RefreshCw
              size={24}
              className="mx-auto animate-spin text-green-600"
            />

            <p className="mt-4 text-sm font-semibold text-slate-700">
              Loading tasks...
            </p>
          </div>
        )}


        {/* EMPTY */}

        {!loading &&
          !error &&
          tasks.length === 0 && (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white">
                <ClipboardIcon
                  size={22}
                  className="text-slate-400"
                />
              </div>

              <h3 className="mt-4 font-semibold text-slate-800">
                No tasks yet
              </h3>

              <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                Create the first task for this project to start tracking the work.
              </p>

              <button
                type="button"
                onClick={handleCreate}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
              >
                <Plus size={17} />

                Create First Task
              </button>
            </div>
          )}


        {/* TASK LIST */}

        {!loading &&
          tasks.length > 0 && (
            <div className="mt-6 space-y-3">
              {tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onEdit={
                    handleEdit
                  }
                  onDelete={
                    handleDelete
                  }
                />
              ))}
            </div>
          )}
      </section>


      <CreateTaskModal
        open={isCreateModalOpen}
        onClose={
          handleCloseModal
        }
        projectId={projectId}
        editingTask={
          editingTask
        }
      />
    </>
  );
}


/*
|--------------------------------------------------------------------------
| Small reusable icon for task statistics
|--------------------------------------------------------------------------
*/

function ClipboardIcon({
  size = 18,
  className = "",
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect
        width="16"
        height="18"
        x="4"
        y="3"
        rx="2"
      />

      <path d="M9 3V1h6v2" />

      <path d="M8 8h8" />

      <path d="M8 12h8" />

      <path d="M8 16h5" />
    </svg>
  );
}