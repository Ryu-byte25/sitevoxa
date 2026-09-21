import DropdownSelect from "@/components/ui/DropdownSelect";
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Clock3,
  Filter,
  ListTodo,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  getProjects,
} from "@/services/projectService";

import {
  createTask,
  deleteTask,
  getProjectTasks,
  updateTask,
} from "@/services/taskService";

import {
  getProjectMembers,
} from "@/services/projectMemberService";


/*
|--------------------------------------------------------------------------
| Constants
|--------------------------------------------------------------------------
*/

const STATUS_OPTIONS = [
  {
    value: "todo",
    label: "To Do",
  },
  {
    value: "in_progress",
    label: "In Progress",
  },
  {
    value: "blocked",
    label: "Blocked",
  },
  {
    value: "completed",
    label: "Completed",
  },
  {
    value: "cancelled",
    label: "Cancelled",
  },
];

const PRIORITY_OPTIONS = [
  {
    value: "low",
    label: "Low",
  },
  {
    value: "medium",
    label: "Medium",
  },
  {
    value: "high",
    label: "High",
  },
  {
    value: "urgent",
    label: "Urgent",
  },
];


/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

function normalizeId(value) {
  if (
    value === undefined ||
    value === null
  ) {
    return "";
  }

  return String(value).trim();
}


function getFullName(member) {
  return [
    member?.first_name,
    member?.last_name,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
}


function getMemberName(member) {
  return (
    getFullName(member) ||
    member?.email ||
    "Unnamed Member"
  );
}


function getInitials(member) {
  const first =
    member?.first_name?.[0] || "";

  const last =
    member?.last_name?.[0] || "";

  return (
    `${first}${last}`.toUpperCase() ||
    "U"
  );
}


function getStatusLabel(status) {
  return (
    STATUS_OPTIONS.find(
      (item) =>
        item.value === status
    )?.label ||
    status ||
    "To Do"
  );
}


function getPriorityLabel(priority) {
  return (
    PRIORITY_OPTIONS.find(
      (item) =>
        item.value === priority
    )?.label ||
    priority ||
    "Medium"
  );
}


function formatDate(date) {
  if (!date) {
    return "No due date";
  }

  const parsed =
    new Date(date);

  if (
    Number.isNaN(
      parsed.getTime()
    )
  ) {
    return "Invalid date";
  }

  return parsed.toLocaleDateString(
    "en-GB",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  );
}


function isOverdue(task) {
  if (
    !task?.due_date ||
    task.status === "completed" ||
    task.status === "cancelled"
  ) {
    return false;
  }

  const due =
    new Date(task.due_date);

  if (
    Number.isNaN(
      due.getTime()
    )
  ) {
    return false;
  }

  const today =
    new Date();

  today.setHours(
    0,
    0,
    0,
    0
  );

  due.setHours(
    0,
    0,
    0,
    0
  );

  return due < today;
}


/*
|--------------------------------------------------------------------------
| Status Badge
|--------------------------------------------------------------------------
*/

function StatusBadge({
  status,
}) {
  const styles = {
    todo:
      "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",

    in_progress:
      "border-blue-100 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/60 dark:text-blue-400",

    blocked:
      "border-red-100 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-400",

    completed:
      "border-green-100 bg-green-50 text-green-700 dark:border-green-900/60 dark:bg-green-950/60 dark:text-green-400",

    cancelled:
      "border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${
        styles[status] ||
        styles.todo
      }`}
    >
      {getStatusLabel(status)}
    </span>
  );
}


/*
|--------------------------------------------------------------------------
| Priority Badge
|--------------------------------------------------------------------------
*/

function PriorityBadge({
  priority,
}) {
  const styles = {
    low:
      "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",

    medium:
      "border-blue-100 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/60 dark:text-blue-400",

    high:
      "border-orange-100 bg-orange-50 text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/60 dark:text-orange-400",

    urgent:
      "border-red-100 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-400",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${
        styles[priority] ||
        styles.medium
      }`}
    >
      {getPriorityLabel(priority)}
    </span>
  );
}


/*
|--------------------------------------------------------------------------
| Member Avatar
|--------------------------------------------------------------------------
*/

function MemberAvatar({
  member,
}) {
  if (!member) {
    return (
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
        <UserRound size={15} />
      </div>
    );
  }

  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-green-100 text-xs font-bold text-green-700 dark:bg-green-950/60 dark:text-green-400">
      {getInitials(member)}
    </div>
  );
}


/*
|--------------------------------------------------------------------------
| Task Modal
|--------------------------------------------------------------------------
*/

function TaskModal({
  open,
  onClose,
  onSubmit,
  members,
  task,
  submitting,
  error,
}) {
  const isEditing =
    Boolean(task);

  const [
    title,
    setTitle,
  ] = useState("");

  const [
    description,
    setDescription,
  ] = useState("");

  const [
    assignedMemberId,
    setAssignedMemberId,
  ] = useState("");

  const [
    status,
    setStatus,
  ] = useState("todo");

  const [
    priority,
    setPriority,
  ] = useState("medium");

  const [
    progress,
    setProgress,
  ] = useState(0);

  const [
    startDate,
    setStartDate,
  ] = useState("");

  const [
    dueDate,
    setDueDate,
  ] = useState("");


  /*
  |--------------------------------------------------------------------------
  | Populate form
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!open) {
      return;
    }

    setTitle(
      task?.title || ""
    );

    setDescription(
      task?.description || ""
    );

    setAssignedMemberId(
      task?.assigned_project_member_id
        ? normalizeId(
            task.assigned_project_member_id
          )
        : ""
    );

    setStatus(
      task?.status || "todo"
    );

    setPriority(
      task?.priority || "medium"
    );

    setProgress(
      task?.progress ?? 0
    );

    setStartDate(
      task?.start_date
        ? String(
            task.start_date
          ).slice(0, 10)
        : ""
    );

    setDueDate(
      task?.due_date
        ? String(
            task.due_date
          ).slice(0, 10)
        : ""
    );
  }, [
    open,
    task,
  ]);


  if (!open) {
    return null;
  }


  /*
  |--------------------------------------------------------------------------
  | Submit
  |--------------------------------------------------------------------------
  */

  async function handleSubmit(
    event
  ) {
    event.preventDefault();

    const cleanTitle =
      String(title).trim();

    if (!cleanTitle) {
      return;
    }

    await onSubmit({
      assignedProjectMemberId:
        assignedMemberId
          ? normalizeId(
              assignedMemberId
            )
          : null,

      title:
        cleanTitle,

      description,

      status,

      priority,

      progress:
        Number(progress),

      startDate:
        startDate || null,

      dueDate:
        dueDate || null,

      /*
       * Always true.
       *
       * This means:
       *
       * - selecting a member = assign member
       * - selecting Unassigned = remove assignment
       *
       * Both actions are intentional updates.
       */
      assignmentProvided:
        true,
    });
  }


  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">

      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40">

        <div className="flex items-start justify-between border-b border-slate-100 p-6 dark:border-slate-800">

          <div>

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-green-50 dark:bg-green-950/60">

              <ListTodo
                size={20}
                className="text-green-600 dark:text-green-400"
              />

            </div>

            <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-100">
              {isEditing
                ? "Edit Task"
                : "Create New Task"}
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {isEditing
                ? "Update the task details and assignment."
                : "Create a task and assign responsibility to a project member."}
            </p>

          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X size={19} />
          </button>

        </div>


        {error && (
          <div className="mx-6 mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}


        <form
          onSubmit={handleSubmit}
          className="space-y-5 p-6"
        >

          <div>

            <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
              Task Title
            </label>

            <input
              type="text"
              value={title}
              onChange={(event) =>
                setTitle(
                  event.target.value
                )
              }
              placeholder="e.g. Complete foundation inspection"
              disabled={submitting}
              maxLength={255}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-green-500 dark:focus:ring-green-950/40 dark:disabled:bg-slate-900"
            />

          </div>


          <div>

            <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
              Description
            </label>

            <textarea
              value={description}
              onChange={(event) =>
                setDescription(
                  event.target.value
                )
              }
              placeholder="Describe what needs to be done..."
              rows={4}
              disabled={submitting}
              className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-green-500 dark:focus:ring-green-950/40 dark:disabled:bg-slate-900"
            />

          </div>


          <div className="grid gap-4 sm:grid-cols-2">

            <div>

              <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Assign To
              </label>

              <DropdownSelect
                value={assignedMemberId}
                onChange={(event) =>
                  setAssignedMemberId(
                    event.target.value
                  )
                }
                disabled={
                  submitting
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-green-500 dark:focus:ring-green-950/40 dark:disabled:bg-slate-900"
              >

                <option
                  value=""
                  className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                >
                  Unassigned
                </option>

                {members.map(
                  (member) => (
                    <option
                      key={
                        member.id
                      }
                      value={
                        member.id
                      }
                      className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                    >
                      {getMemberName(
                        member
                      )}
                    </option>
                  )
                )}

              </DropdownSelect>

            </div>


            <div>

              <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Status
              </label>

              <DropdownSelect
                value={status}
                onChange={(event) =>
                  setStatus(
                    event.target.value
                  )
                }
                disabled={
                  submitting
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-green-500 dark:focus:ring-green-950/40 dark:disabled:bg-slate-900"
              >

                {STATUS_OPTIONS.map(
                  (item) => (
                    <option
                      key={
                        item.value
                      }
                      value={
                        item.value
                      }
                      className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                    >
                      {item.label}
                    </option>
                  )
                )}

              </DropdownSelect>

            </div>

          </div>


          <div className="grid gap-4 sm:grid-cols-2">

            <div>

              <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Priority
              </label>

              <DropdownSelect
                value={priority}
                onChange={(event) =>
                  setPriority(
                    event.target.value
                  )
                }
                disabled={
                  submitting
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-green-500 dark:focus:ring-green-950/40 dark:disabled:bg-slate-900"
              >

                {PRIORITY_OPTIONS.map(
                  (item) => (
                    <option
                      key={
                        item.value
                      }
                      value={
                        item.value
                      }
                      className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                    >
                      {item.label}
                    </option>
                  )
                )}

              </DropdownSelect>

            </div>


            <div>

              <label className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-slate-300">

                <span>
                  Progress
                </span>

                <span className="text-green-600 dark:text-green-400">
                  {progress}%
                </span>

              </label>

              <input
                type="range"
                min="0"
                max="100"
                step="1"
                value={progress}
                onChange={(event) =>
                  setProgress(
                    event.target.value
                  )
                }
                disabled={
                  submitting
                }
                className="mt-3 w-full accent-green-600"
              />

            </div>

          </div>


          <div className="grid gap-4 sm:grid-cols-2">

            <div>

              <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Start Date
              </label>

              <input
                type="date"
                value={startDate}
                onChange={(event) =>
                  setStartDate(
                    event.target.value
                  )
                }
                disabled={
                  submitting
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-green-500 dark:focus:ring-green-950/40 dark:disabled:bg-slate-900"
              />

            </div>


            <div>

              <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Due Date
              </label>

              <input
                type="date"
                value={dueDate}
                min={
                  startDate ||
                  undefined
                }
                onChange={(event) =>
                  setDueDate(
                    event.target.value
                  )
                }
                disabled={
                  submitting
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-green-500 dark:focus:ring-green-950/40 dark:disabled:bg-slate-900"
              />

            </div>

          </div>


          <div className="flex justify-end gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">

            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                submitting ||
                !title.trim()
              }
              className="inline-flex items-center gap-2 rounded-2xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >

              {submitting ? (
                <>
                  <RefreshCw
                    size={16}
                    className="animate-spin"
                  />

                  {isEditing
                    ? "Saving..."
                    : "Creating..."}
                </>
              ) : (
                <>
                  <Plus size={16} />

                  {isEditing
                    ? "Save Changes"
                    : "Create Task"}
                </>
              )}

            </button>

          </div>

        </form>

      </div>
    </div>
  );
}


/*
|--------------------------------------------------------------------------
| Main Tasks Page
|--------------------------------------------------------------------------
*/

export default function Tasks() {

  const {
    projectId: routeProjectId,
    id: routeId,
  } = useParams();

  const navigate =
    useNavigate();


  /*
  |--------------------------------------------------------------------------
  | Resolve project ID from either supported route parameter.
  |--------------------------------------------------------------------------
  */

  const routeResolvedProjectId =
    normalizeId(
      routeProjectId ||
      routeId
    );


  const [
    projects,
    setProjects,
  ] = useState([]);


  const [
    selectedProjectId,
    setSelectedProjectId,
  ] = useState(
    routeResolvedProjectId
  );


  const [
    tasks,
    setTasks,
  ] = useState([]);


  const [
    members,
    setMembers,
  ] = useState([]);


  const [
    loadingProjects,
    setLoadingProjects,
  ] = useState(true);


  const [
    loadingTasks,
    setLoadingTasks,
  ] = useState(false);


  const [
    loadingMembers,
    setLoadingMembers,
  ] = useState(false);


  const [
    pageError,
    setPageError,
  ] = useState("");


  const [
    modalError,
    setModalError,
  ] = useState("");


  const [
    isModalOpen,
    setIsModalOpen,
  ] = useState(false);


  const [
    editingTask,
    setEditingTask,
  ] = useState(null);


  const [
    submitting,
    setSubmitting,
  ] = useState(false);


  const [
    deletingTaskId,
    setDeletingTaskId,
  ] = useState(null);


  const [
    search,
    setSearch,
  ] = useState("");


  const [
    statusFilter,
    setStatusFilter,
  ] = useState("all");


  const [
    priorityFilter,
    setPriorityFilter,
  ] = useState("all");


  /*
  |--------------------------------------------------------------------------
  | ACTIVE PROJECT ID
  |--------------------------------------------------------------------------
  | URL is the source of truth.
  |
  | This is the key fix for:
  |
  | "Unable to load tasks"
  | "Project ID is required."
  |--------------------------------------------------------------------------
  */

  const activeProjectId =
    routeResolvedProjectId ||
    normalizeId(
      selectedProjectId
    );


  /*
  |--------------------------------------------------------------------------
  | Keep selected project synchronized with URL.
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (
      routeResolvedProjectId
    ) {
      setSelectedProjectId(
        routeResolvedProjectId
      );
    }
  }, [
    routeResolvedProjectId,
  ]);


  /*
  |--------------------------------------------------------------------------
  | Load projects
  |--------------------------------------------------------------------------
  */

  const loadProjects =
    useCallback(
      async () => {
        try {
          setLoadingProjects(
            true
          );

          setPageError("");

          const data =
            await getProjects();

          const projectList =
            Array.isArray(data)
              ? data
              : [];

          setProjects(
            projectList
          );

          if (
            routeResolvedProjectId
          ) {
            setSelectedProjectId(
              routeResolvedProjectId
            );

            return;
          }

          const currentProject =
            projectList.find(
              (project) =>
                normalizeId(
                  project?.id
                ) ===
                normalizeId(
                  selectedProjectId
                )
            );

          if (
            currentProject
          ) {
            setSelectedProjectId(
              normalizeId(
                currentProject.id
              )
            );

            return;
          }

          if (
            projectList.length
          ) {
            setSelectedProjectId(
              normalizeId(
                projectList[0].id
              )
            );
          } else {
            setSelectedProjectId("");
          }

        } catch (error) {

          console.error(
            "Failed to load projects:",
            error
          );

          setPageError(
            error?.response?.data?.message ||
              error?.message ||
              "Unable to load projects."
          );

        } finally {

          setLoadingProjects(
            false
          );
        }
      },
      [
        routeResolvedProjectId,
        selectedProjectId,
      ]
    );


  /*
  |--------------------------------------------------------------------------
  | Load tasks
  |--------------------------------------------------------------------------
  */

  const loadTasks =
    useCallback(
      async (
        requestedProjectId =
          activeProjectId
      ) => {

        const projectId =
          normalizeId(
            requestedProjectId
          );

        if (!projectId) {
          setTasks([]);
          return;
        }

        try {

          setLoadingTasks(
            true
          );

          setPageError("");

          const data =
            await getProjectTasks(
              projectId
            );

          setTasks(
            Array.isArray(data)
              ? data
              : []
          );

        } catch (error) {

          console.error(
            "Failed to load tasks:",
            error
          );

          setTasks([]);

          setPageError(
            error?.response?.data?.message ||
              error?.message ||
              "Unable to load project tasks."
          );

        } finally {

          setLoadingTasks(
            false
          );
        }
      },
      [
        activeProjectId,
      ]
    );


  /*
  |--------------------------------------------------------------------------
  | Load project members
  |--------------------------------------------------------------------------
  */

  const loadMembers =
    useCallback(
      async (
        requestedProjectId =
          activeProjectId
      ) => {

        const projectId =
          normalizeId(
            requestedProjectId
          );

        if (!projectId) {
          setMembers([]);
          return;
        }

        try {

          setLoadingMembers(
            true
          );

          const data =
            await getProjectMembers(
              projectId
            );

          setMembers(
            Array.isArray(data)
              ? data
              : []
          );

        } catch (error) {

          console.error(
            "Failed to load project members:",
            error
          );

          setMembers([]);

        } finally {

          setLoadingMembers(
            false
          );
        }
      },
      [
        activeProjectId,
      ]
    );


  /*
  |--------------------------------------------------------------------------
  | Initial project load
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    loadProjects();
  }, [
    loadProjects,
  ]);


  /*
  |--------------------------------------------------------------------------
  | Load tasks and members whenever active project changes
  |--------------------------------------------------------------------------
  */

  useEffect(() => {

    if (!activeProjectId) {
      setTasks([]);
      setMembers([]);
      return;
    }

    loadTasks(
      activeProjectId
    );

    loadMembers(
      activeProjectId
    );

  }, [
    activeProjectId,
    loadTasks,
    loadMembers,
  ]);


  /*
  |--------------------------------------------------------------------------
  | Selected project
  |--------------------------------------------------------------------------
  */

  const selectedProject =
    useMemo(
      () =>
        projects.find(
          (project) =>
            normalizeId(
              project?.id
            ) ===
            normalizeId(
              activeProjectId
            )
        ),
      [
        projects,
        activeProjectId,
      ]
    );


  /*
  |--------------------------------------------------------------------------
  | Filter tasks
  |--------------------------------------------------------------------------
  */

  const filteredTasks =
    useMemo(() => {

      const query =
        search
          .trim()
          .toLowerCase();

      return tasks.filter(
        (task) => {

          const matchesSearch =
            !query ||
            task.title
              ?.toLowerCase()
              .includes(query) ||
            task.description
              ?.toLowerCase()
              .includes(query) ||
            task.assignee_first_name
              ?.toLowerCase()
              .includes(query) ||
            task.assignee_last_name
              ?.toLowerCase()
              .includes(query);

          const matchesStatus =
            statusFilter ===
              "all" ||
            task.status ===
              statusFilter;

          const matchesPriority =
            priorityFilter ===
              "all" ||
            task.priority ===
              priorityFilter;

          return (
            matchesSearch &&
            matchesStatus &&
            matchesPriority
          );
        }
      );

    }, [
      tasks,
      search,
      statusFilter,
      priorityFilter,
    ]);


  /*
  |--------------------------------------------------------------------------
  | Task statistics
  |--------------------------------------------------------------------------
  */

  const stats =
    useMemo(
      () => ({
        total:
          tasks.length,

        todo:
          tasks.filter(
            (task) =>
              task.status ===
              "todo"
          ).length,

        inProgress:
          tasks.filter(
            (task) =>
              task.status ===
              "in_progress"
          ).length,

        completed:
          tasks.filter(
            (task) =>
              task.status ===
              "completed"
          ).length,

        overdue:
          tasks.filter(
            (task) =>
              isOverdue(task)
          ).length,
      }),
      [
        tasks,
      ]
    );


  /*
  |--------------------------------------------------------------------------
  | Project selection
  |--------------------------------------------------------------------------
  */

  function handleProjectChange(
    event
  ) {

    const id =
      normalizeId(
        event.target.value
      );

    setSelectedProjectId(
      id
    );

    setSearch("");
    setStatusFilter("all");
    setPriorityFilter("all");

    if (id) {
      navigate(
        `/projects/${id}/tasks`
      );
    }
  }


  /*
  |--------------------------------------------------------------------------
  | Open create modal
  |--------------------------------------------------------------------------
  */

  function handleCreate() {

    if (!activeProjectId) {

      setPageError(
        "Select a project before creating a task."
      );

      return;
    }

    setEditingTask(null);
    setModalError("");
    setIsModalOpen(true);

    loadMembers(
      activeProjectId
    );
  }


  /*
  |--------------------------------------------------------------------------
  | Open edit modal
  |--------------------------------------------------------------------------
  */

  function handleEdit(
    task
  ) {

    if (!activeProjectId) {

      setPageError(
        "Project ID is missing."
      );

      return;
    }

    setEditingTask(task);
    setModalError("");
    setIsModalOpen(true);

    loadMembers(
      activeProjectId
    );
  }


  /*
  |--------------------------------------------------------------------------
  | Close modal
  |--------------------------------------------------------------------------
  */

  function handleCloseModal() {

    if (submitting) {
      return;
    }

    setIsModalOpen(false);
    setEditingTask(null);
    setModalError("");
  }


  /*
  |--------------------------------------------------------------------------
  | Create / Update
  |--------------------------------------------------------------------------
  */

  async function handleSubmit(
    formData
  ) {

    const projectId =
      normalizeId(
        activeProjectId
      );

    if (!projectId) {

      setModalError(
        "Project ID is missing. Please select a project again."
      );

      return;
    }

    try {

      setSubmitting(true);
      setModalError("");
      setPageError("");

      if (editingTask) {

        const taskId =
          normalizeId(
            editingTask?.id
          );

        if (!taskId) {

          throw new Error(
            "Task ID is missing."
          );
        }

        await updateTask({

          projectId,

          taskId,

          ...formData,

        });

      } else {

        await createTask({

          projectId,

          ...formData,

        });
      }

      await loadTasks(
        projectId
      );

      setIsModalOpen(false);
      setEditingTask(null);
      setModalError("");

    } catch (error) {

      console.error(
        "Failed to save task:",
        error
      );

      setModalError(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to save task."
      );

    } finally {

      setSubmitting(false);
    }
  }


  /*
  |--------------------------------------------------------------------------
  | Delete task
  |--------------------------------------------------------------------------
  */

  async function handleDelete(
    task
  ) {

    const projectId =
      normalizeId(
        activeProjectId
      );

    if (!projectId) {

      setPageError(
        "Project ID is missing."
      );

      return;
    }

    const taskId =
      normalizeId(
        task?.id
      );

    if (!taskId) {

      setPageError(
        "Task ID is missing."
      );

      return;
    }

    const confirmed =
      window.confirm(
        `Delete "${task.title}"? This action cannot be undone.`
      );

    if (!confirmed) {
      return;
    }

    try {

      setDeletingTaskId(
        taskId
      );

      setPageError("");

      await deleteTask(
        projectId,
        taskId
      );

      setTasks(
        (current) =>
          current.filter(
            (item) =>
              normalizeId(
                item.id
              ) !== taskId
          )
      );

    } catch (error) {

      console.error(
        "Failed to delete task:",
        error
      );

      setPageError(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to delete task."
      );

    } finally {

      setDeletingTaskId(null);
    }
  }


  /*
  |--------------------------------------------------------------------------
  | Loading projects
  |--------------------------------------------------------------------------
  */

  if (loadingProjects) {

    return (
      <div className="p-6 sm:p-8">

        <div className="animate-pulse">

          <div className="h-8 w-40 rounded-xl bg-slate-100 dark:bg-slate-800" />

          <div className="mt-3 h-4 w-72 rounded bg-slate-100 dark:bg-slate-800" />

          <div className="mt-8 h-16 rounded-3xl bg-slate-100 dark:bg-slate-800" />

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

            {[1, 2, 3, 4].map(
              (item) => (
                <div
                  key={item}
                  className="h-28 rounded-3xl bg-slate-100 dark:bg-slate-800"
                />
              )
            )}

          </div>

        </div>

      </div>
    );
  }


  /*
  |--------------------------------------------------------------------------
  | Main UI
  |--------------------------------------------------------------------------
  */

  return (
    <>

      <div className="space-y-6 bg-slate-50 p-6 sm:p-8 dark:bg-slate-950">

        {/* Header */}

        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">

          <div>

            <div className="flex items-center gap-3">

              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-green-50 dark:bg-green-950/60">

                <ListTodo
                  size={21}
                  className="text-green-600 dark:text-green-400"
                />

              </div>

              <div>

                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
                  Tasks
                </h1>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Manage project work, assignments,
                  deadlines and progress.
                </p>

              </div>

            </div>

          </div>


          <button
            type="button"
            onClick={handleCreate}
            disabled={!activeProjectId}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-green-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-green-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={18} />
            New Task
          </button>

        </div>


        {/* Project selector */}

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">

          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

            <div>

              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                Current Project
              </p>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Choose the project whose tasks you
                want to manage.
              </p>

            </div>


            <div className="relative w-full lg:max-w-sm">

              <DropdownSelect
                value={
                  activeProjectId
                }
                onChange={
                  handleProjectChange
                }
                className="w-full appearance-none rounded-2xl border border-slate-200 bg-white px-4 py-3 pr-10 text-sm font-semibold text-slate-800 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-green-500 dark:focus:ring-green-950/40"
              >

                <option
                  value=""
                  className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                >
                  Select a project
                </option>

                {projects.map(
                  (project) => (
                    <option
                      key={
                        project.id
                      }
                      value={
                        project.id
                      }
                      className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                    >
                      {project.name}
                    </option>
                  )
                )}

              </DropdownSelect>


              <ChevronDown
                size={17}
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

            </div>

          </div>


          {selectedProject && (

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">

              <span className="text-xs text-slate-400">
                Project:
              </span>

              <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700 dark:bg-green-950/60 dark:text-green-400">
                {selectedProject.name}
              </span>

              {selectedProject.project_code && (
                <span className="rounded-full bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {
                    selectedProject.project_code
                  }
                </span>
              )}

            </div>

          )}

        </section>


        {/* Error */}

        {pageError && (

          <div className="flex items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-900/60 dark:bg-red-950/40">

            <div className="flex min-w-0 items-center gap-3">

              <CircleAlert
                size={18}
                className="shrink-0 text-red-600 dark:text-red-400"
              />

              <p className="text-sm font-medium text-red-700 dark:text-red-300">
                {pageError}
              </p>

            </div>


            <button
              type="button"
              onClick={() => {
                loadProjects();

                if (
                  activeProjectId
                ) {
                  loadTasks(
                    activeProjectId
                  );
                }
              }}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-red-700 shadow-sm transition hover:bg-red-100 dark:bg-slate-900 dark:text-red-300 dark:hover:bg-red-950/60"
            >
              <RefreshCw size={14} />
              Retry
            </button>

          </div>

        )}


        {/* Stats */}

        {activeProjectId && (

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">

            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">

              <div className="flex items-center justify-between">

                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-50 dark:bg-slate-800">

                  <ListTodo
                    size={18}
                    className="text-slate-500 dark:text-slate-400"
                  />

                </div>

                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  Total
                </span>

              </div>

              <p className="mt-4 text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats.total}
              </p>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Project tasks
              </p>

            </div>


            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">

              <div className="flex items-center justify-between">

                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-50 dark:bg-slate-800">

                  <Clock3
                    size={18}
                    className="text-slate-500 dark:text-slate-400"
                  />

                </div>

                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  To Do
                </span>

              </div>

              <p className="mt-4 text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats.todo}
              </p>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Waiting to start
              </p>

            </div>


            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">

              <div className="flex items-center justify-between">

                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/60">

                  <RefreshCw
                    size={18}
                    className="text-blue-600 dark:text-blue-400"
                  />

                </div>

                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  Active
                </span>

              </div>

              <p className="mt-4 text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats.inProgress}
              </p>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                In progress
              </p>

            </div>


            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">

              <div className="flex items-center justify-between">

                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-green-50 dark:bg-green-950/60">

                  <CheckCircle2
                    size={18}
                    className="text-green-600 dark:text-green-400"
                  />

                </div>

                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  Done
                </span>

              </div>

              <p className="mt-4 text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats.completed}
              </p>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Completed
              </p>

            </div>


            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">

              <div className="flex items-center justify-between">

                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-950/60">

                  <CircleAlert
                    size={18}
                    className="text-red-600 dark:text-red-400"
                  />

                </div>

                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  Overdue
                </span>

              </div>

              <p className="mt-4 text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats.overdue}
              </p>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Need attention
              </p>

            </div>

          </div>

        )}


        {/* Task workspace */}

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">

          {/* Toolbar */}

          <div className="border-b border-slate-100 p-5 dark:border-slate-800">

            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">

              <div>

                <h2 className="font-bold text-slate-900 dark:text-slate-100">
                  Project Tasks
                </h2>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {filteredTasks.length} of{" "}
                  {tasks.length} tasks shown
                </p>

              </div>


              <div className="flex flex-col gap-3 sm:flex-row">

                {/* Search */}

                <div className="relative min-w-0 sm:w-64">

                  <Search
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="text"
                    value={search}
                    onChange={(event) =>
                      setSearch(
                        event.target.value
                      )
                    }
                    placeholder="Search tasks..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-4 focus:ring-green-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-green-500 dark:focus:ring-green-950/40"
                  />

                </div>


                {/* Status */}

                <div className="relative">

                  <DropdownSelect
                    value={
                      statusFilter
                    }
                    onChange={(event) =>
                      setStatusFilter(
                        event.target.value
                      )
                    }
                    className="appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-3 pr-9 text-sm font-medium text-slate-700 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-green-500 dark:focus:ring-green-950/40"
                  >

                    <option
                      value="all"
                      className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                    >
                      All Status
                    </option>

                    {STATUS_OPTIONS.map(
                      (item) => (
                        <option
                          key={
                            item.value
                          }
                          value={
                            item.value
                          }
                          className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                        >
                          {
                            item.label
                          }
                        </option>
                      )
                    )}

                  </DropdownSelect>


                  <Filter
                    size={14}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                </div>


                {/* Priority */}

                <DropdownSelect
                  value={
                    priorityFilter
                  }
                  onChange={(event) =>
                    setPriorityFilter(
                      event.target.value
                    )
                  }
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-green-500 dark:focus:ring-green-950/40"
                >

                  <option
                    value="all"
                    className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                  >
                    All Priorities
                  </option>

                  {PRIORITY_OPTIONS.map(
                    (item) => (
                      <option
                        key={
                          item.value
                        }
                        value={
                          item.value
                        }
                        className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                      >
                        {
                          item.label
                        }
                      </option>
                    )
                  )}

                </DropdownSelect>


                {/* Refresh */}

                <button
                  type="button"
                  onClick={() =>
                    activeProjectId &&
                    loadTasks(
                      activeProjectId
                    )
                  }
                  disabled={
                    loadingTasks ||
                    !activeProjectId
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >

                  <RefreshCw
                    size={15}
                    className={
                      loadingTasks
                        ? "animate-spin"
                        : ""
                    }
                  />

                  <span className="hidden sm:inline">
                    Refresh
                  </span>

                </button>

              </div>

            </div>

          </div>


          {/* No project */}

          {!activeProjectId ? (

            <div className="px-6 py-16 text-center">

              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 dark:bg-slate-800">

                <ListTodo
                  size={24}
                  className="text-slate-400 dark:text-slate-500"
                />

              </div>

              <h3 className="mt-4 font-semibold text-slate-800 dark:text-slate-100">
                Select a project
              </h3>

              <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
                Choose a project above to view and
                manage its tasks.
              </p>

            </div>

          ) : loadingTasks ? (

            <div className="divide-y divide-slate-100 dark:divide-slate-800">

              {[1, 2, 3, 4].map(
                (item) => (
                  <div
                    key={item}
                    className="animate-pulse p-5"
                  >

                    <div className="flex gap-4">

                      <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800" />

                      <div className="flex-1">

                        <div className="h-4 w-64 rounded bg-slate-100 dark:bg-slate-800" />

                        <div className="mt-2 h-3 w-96 max-w-full rounded bg-slate-100 dark:bg-slate-800" />

                        <div className="mt-4 h-7 w-56 rounded bg-slate-100 dark:bg-slate-800" />

                      </div>

                    </div>

                  </div>
                )
              )}

            </div>

          ) : filteredTasks.length === 0 ? (

            <div className="px-6 py-16 text-center">

              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 dark:bg-slate-800">

                <ListTodo
                  size={24}
                  className="text-slate-400 dark:text-slate-500"
                />

              </div>

              <h3 className="mt-4 font-semibold text-slate-800 dark:text-slate-100">
                {tasks.length === 0
                  ? "No tasks yet"
                  : "No matching tasks"}
              </h3>

              <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
                {tasks.length === 0
                  ? "Create your first task for this project to start tracking work."
                  : "Try changing your search or filters."}
              </p>

              {tasks.length === 0 && (

                <button
                  type="button"
                  onClick={
                    handleCreate
                  }
                  className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
                >
                  <Plus size={16} />
                  Create First Task
                </button>

              )}

            </div>

          ) : (

            <div className="divide-y divide-slate-100 dark:divide-slate-800">

              {filteredTasks.map(
                (task) => {

                  const assignee =
                    task.assignee_user_id
                      ? {
                          id:
                            task.assignee_user_id,

                          first_name:
                            task.assignee_first_name,

                          last_name:
                            task.assignee_last_name,

                          email:
                            task.assignee_email,
                        }
                      : null;


                  const overdue =
                    isOverdue(
                      task
                    );


                  const deleting =
                    normalizeId(
                      deletingTaskId
                    ) ===
                    normalizeId(
                      task.id
                    );


                  return (
                    <div
                      key={
                        task.id
                      }
                      className="group p-5 transition hover:bg-slate-50/70 dark:hover:bg-slate-800/50"
                    >

                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">

                        {/* Main task */}

                        <div className="min-w-0 flex-1">

                          <div className="flex items-start gap-3">

                            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-600 dark:bg-green-950/60 dark:text-green-400">

                              <ListTodo
                                size={17}
                              />

                            </div>


                            <div className="min-w-0">

                              <button
                                type="button"
                                onClick={() =>
                                  handleEdit(
                                    task
                                  )
                                }
                                className="text-left font-semibold text-slate-900 transition hover:text-green-600 dark:text-slate-100 dark:hover:text-green-400"
                              >
                                {
                                  task.title
                                }
                              </button>


                              {task.description && (

                                <p className="mt-1 line-clamp-2 text-sm leading-5 text-slate-500 dark:text-slate-400">
                                  {
                                    task.description
                                  }
                                </p>

                              )}

                            </div>

                          </div>


                          {/* Metadata */}

                          <div className="mt-4 flex flex-wrap items-center gap-2 pl-0 lg:pl-[52px]">

                            <StatusBadge
                              status={
                                task.status
                              }
                            />

                            <PriorityBadge
                              priority={
                                task.priority
                              }
                            />


                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                                overdue
                                  ? "border-red-100 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-400"
                                  : "border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
                              }`}
                            >

                              <CalendarDays
                                size={12}
                              />

                              {formatDate(
                                task.due_date
                              )}

                            </span>


                            {task.progress !==
                              undefined && (

                              <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                                {
                                  task.progress
                                }
                                % complete
                              </span>

                            )}

                          </div>

                        </div>


                        {/* Assignee */}

                        <div className="flex items-center gap-3 lg:w-52">

                          <MemberAvatar
                            member={
                              assignee
                            }
                          />

                          <div className="min-w-0">

                            <p className="text-xs font-medium text-slate-400 dark:text-slate-500">
                              Assigned to
                            </p>

                            <p className="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">
                              {assignee
                                ? getMemberName(
                                    assignee
                                  )
                                : "Unassigned"}
                            </p>

                          </div>

                        </div>


                        {/* Actions */}

                        <div className="flex items-center gap-2 lg:w-36 lg:justify-end">

                          <button
                            type="button"
                            onClick={() =>
                              handleEdit(
                                task
                              )
                            }
                            disabled={
                              deleting
                            }
                            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-white hover:text-slate-900 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                          >
                            Edit
                          </button>


                          <button
                            type="button"
                            onClick={() =>
                              handleDelete(
                                task
                              )
                            }
                            disabled={
                              deleting
                            }
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-red-100 text-red-500 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/50"
                            title="Delete task"
                          >

                            {deleting ? (
                              <RefreshCw
                                size={14}
                                className="animate-spin"
                              />
                            ) : (
                              <Trash2
                                size={14}
                              />
                            )}

                          </button>

                        </div>

                      </div>


                      {/* Progress */}

                      <div className="mt-4 pl-0 lg:pl-[52px]">

                        <div className="flex items-center justify-between text-[11px] font-medium text-slate-400 dark:text-slate-500">

                          <span>
                            Progress
                          </span>

                          <span>
                            {
                              task.progress
                            }%
                          </span>

                        </div>


                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">

                          <div
                            className="h-full rounded-full bg-green-500 transition-all"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(
                                  0,
                                  Number(
                                    task.progress ||
                                      0
                                  )
                                )
                              )}%`,
                            }}
                          />

                        </div>

                      </div>

                    </div>
                  );
                }
              )}

            </div>

          )}

        </section>

      </div>


      {/* Task modal */}

      <TaskModal
        open={
          isModalOpen
        }
        onClose={
          handleCloseModal
        }
        onSubmit={
          handleSubmit
        }
        members={
          members
        }
        task={
          editingTask
        }
        submitting={
          submitting
        }
        error={
          modalError
        }
      />

    </>
  );
}