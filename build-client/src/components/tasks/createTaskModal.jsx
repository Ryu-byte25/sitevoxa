import DropdownSelect from "@/components/ui/DropdownSelect";
import {
  CalendarDays,
  Loader2,
  RefreshCw,
  X,
} from "lucide-react";

import {
  useEffect,
  useState,
} from "react";

import { useTasks } from "@/store/taskStore";

import { getProjectMembers } from "@/services/projectMemberService";


const INITIAL_FORM = {
  title: "",
  description: "",
  status: "todo",
  priority: "medium",
  progress: 0,
  startDate: "",
  dueDate: "",
  assignedProjectMemberId: "",
};


function getDateValue(value) {
  if (!value) {
    return "";
  }

  const stringValue = String(value);

  return stringValue.length >= 10
    ? stringValue.slice(0, 10)
    : "";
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


export default function CreateTaskModal({
  open,
  onClose,
  projectId,
  editingTask = null,
}) {
  const {
    createTask,
    updateTask,
    saving,
  } = useTasks();

  const [form, setForm] =
    useState(INITIAL_FORM);

  const [error, setError] =
    useState("");

  const [members, setMembers] =
    useState([]);

  const [loadingMembers, setLoadingMembers] =
    useState(false);


  /*
  |--------------------------------------------------------------------------
  | Load project members
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!open || !projectId) {
      return;
    }

    let cancelled = false;

    async function loadMembers() {
      try {
        setLoadingMembers(true);

        const data =
          await getProjectMembers(
            projectId
          );

        if (cancelled) {
          return;
        }

        setMembers(
          Array.isArray(data)
            ? data
            : []
        );
      } catch (err) {
        if (cancelled) {
          return;
        }

        console.error(
          "Failed to load project members:",
          err
        );

        setMembers([]);

        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Unable to load project members."
        );
      } finally {
        if (!cancelled) {
          setLoadingMembers(false);
        }
      }
    }

    loadMembers();

    return () => {
      cancelled = true;
    };
  }, [
    open,
    projectId,
  ]);


  /*
  |--------------------------------------------------------------------------
  | Populate form when editing
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!open) {
      return;
    }

    if (editingTask) {
      setForm({
        title:
          editingTask.title || "",

        description:
          editingTask.description || "",

        status:
          editingTask.status || "todo",

        priority:
          editingTask.priority || "medium",

        progress:
          Number(
            editingTask.progress || 0
          ),

        startDate:
          getDateValue(
            editingTask.start_date
          ),

        dueDate:
          getDateValue(
            editingTask.due_date
          ),

        assignedProjectMemberId:
          editingTask.assigned_project_member_id
            ? String(
                editingTask.assigned_project_member_id
              )
            : "",
      });
    } else {
      setForm({
        ...INITIAL_FORM,
      });
    }

    setError("");
  }, [
    open,
    editingTask,
  ]);


  /*
  |--------------------------------------------------------------------------
  | Close
  |--------------------------------------------------------------------------
  */

  function handleClose() {
    if (saving) {
      return;
    }

    setError("");

    onClose();
  }


  /*
  |--------------------------------------------------------------------------
  | Form change
  |--------------------------------------------------------------------------
  */

  function handleChange(event) {
    const {
      name,
      value,
    } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }


  /*
  |--------------------------------------------------------------------------
  | Submit
  |--------------------------------------------------------------------------
  */

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");

    if (!projectId) {
      setError(
        "Project ID is required."
      );

      return;
    }

    if (!form.title.trim()) {
      setError(
        "Task title is required."
      );

      return;
    }

    const progress =
      Number(form.progress);

    if (
      !Number.isInteger(progress) ||
      progress < 0 ||
      progress > 100
    ) {
      setError(
        "Progress must be between 0 and 100."
      );

      return;
    }

    if (
      form.startDate &&
      form.dueDate &&
      form.dueDate <
        form.startDate
    ) {
      setError(
        "Due date cannot be before start date."
      );

      return;
    }

    const payload = {
      title:
        form.title.trim(),

      description:
        form.description.trim(),

      status:
        form.status,

      priority:
        form.priority,

      progress:
        form.status === "completed"
          ? 100
          : progress,

      startDate:
        form.startDate || null,

      dueDate:
        form.dueDate || null,

      assignedProjectMemberId:
        form.assignedProjectMemberId ||
        null,
    };

    try {
      if (editingTask) {
        await updateTask(
          projectId,
          editingTask.id,
          {
            ...payload,

            /*
             * The task service uses this flag
             * to determine whether assignment
             * should be included in PATCH.
             */
            assignmentProvided:
              true,
          }
        );
      } else {
        await createTask(
          projectId,
          payload
        );
      }

      onClose();
    } catch (err) {
      console.error(
        "Task save error:",
        err
      );

      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to save task."
      );
    }
  }


  if (!open) {
    return null;
  }


  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">

      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl">

        {/* HEADER */}

        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-5 sm:px-7">

          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {editingTask
                ? "Edit Task"
                : "Create Task"}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {editingTask
                ? "Update the task details."
                : "Add a new task to this project."}
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={19} />
          </button>

        </div>


        {/* FORM */}

        <form
          onSubmit={handleSubmit}
          className="space-y-6 p-6 sm:p-7"
        >

          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </div>
          )}


          {/* TITLE */}

          <div>

            <label
              htmlFor="task-title"
              className="text-sm font-semibold text-slate-700"
            >
              Task Title
            </label>

            <input
              id="task-title"
              name="title"
              value={form.title}
              onChange={handleChange}
              maxLength={255}
              disabled={saving}
              placeholder="e.g. Complete foundation excavation"
              className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:cursor-not-allowed disabled:bg-slate-50"
            />

          </div>


          {/* DESCRIPTION */}

          <div>

            <label
              htmlFor="task-description"
              className="text-sm font-semibold text-slate-700"
            >
              Description
            </label>

            <textarea
              id="task-description"
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={4}
              disabled={saving}
              placeholder="Describe what needs to be completed..."
              className="mt-2 w-full resize-none rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:cursor-not-allowed disabled:bg-slate-50"
            />

          </div>


          {/* STATUS + PRIORITY */}

          <div className="grid gap-5 sm:grid-cols-2">

            <div>

              <label
                htmlFor="task-status"
                className="text-sm font-semibold text-slate-700"
              >
                Status
              </label>

              <DropdownSelect
                id="task-status"
                name="status"
                value={form.status}
                onChange={handleChange}
                disabled={saving}
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:cursor-not-allowed disabled:bg-slate-50"
              >

                <option value="todo">
                  To Do
                </option>

                <option value="in_progress">
                  In Progress
                </option>

                <option value="blocked">
                  Blocked
                </option>

                <option value="completed">
                  Completed
                </option>

                <option value="cancelled">
                  Cancelled
                </option>

              </DropdownSelect>

            </div>


            <div>

              <label
                htmlFor="task-priority"
                className="text-sm font-semibold text-slate-700"
              >
                Priority
              </label>

              <DropdownSelect
                id="task-priority"
                name="priority"
                value={form.priority}
                onChange={handleChange}
                disabled={saving}
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:cursor-not-allowed disabled:bg-slate-50"
              >

                <option value="low">
                  Low
                </option>

                <option value="medium">
                  Medium
                </option>

                <option value="high">
                  High
                </option>

                <option value="urgent">
                  Urgent
                </option>

              </DropdownSelect>

            </div>

          </div>


          {/* PROGRESS */}

          <div>

            <div className="flex items-center justify-between">

              <label
                htmlFor="task-progress"
                className="text-sm font-semibold text-slate-700"
              >
                Progress
              </label>

              <span className="text-sm font-bold text-green-600">
                {form.status ===
                "completed"
                  ? 100
                  : form.progress}
                %
              </span>

            </div>

            <input
              id="task-progress"
              name="progress"
              type="range"
              min="0"
              max="100"
              step="1"
              value={
                form.status ===
                "completed"
                  ? 100
                  : form.progress
              }
              disabled={
                saving ||
                form.status ===
                  "completed"
              }
              onChange={handleChange}
              className="mt-3 w-full accent-green-600"
            />

          </div>


          {/* DATES */}

          <div className="grid gap-5 sm:grid-cols-2">

            <div>

              <label
                htmlFor="task-start-date"
                className="text-sm font-semibold text-slate-700"
              >
                Start Date
              </label>

              <div className="relative mt-2">

                <CalendarDays
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="task-start-date"
                  name="startDate"
                  type="date"
                  value={
                    form.startDate
                  }
                  onChange={handleChange}
                  disabled={saving}
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:cursor-not-allowed disabled:bg-slate-50"
                />

              </div>

            </div>


            <div>

              <label
                htmlFor="task-due-date"
                className="text-sm font-semibold text-slate-700"
              >
                Due Date
              </label>

              <div className="relative mt-2">

                <CalendarDays
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="task-due-date"
                  name="dueDate"
                  type="date"
                  min={
                    form.startDate ||
                    undefined
                  }
                  value={
                    form.dueDate
                  }
                  onChange={handleChange}
                  disabled={saving}
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:cursor-not-allowed disabled:bg-slate-50"
                />

              </div>

            </div>

          </div>


          {/* ASSIGNMENT */}

          <div>

            <label
              htmlFor="task-assignee"
              className="text-sm font-semibold text-slate-700"
            >
              Assignee
            </label>

            <div className="relative mt-2">

              <DropdownSelect
                id="task-assignee"
                name="assignedProjectMemberId"
                value={
                  form.assignedProjectMemberId
                }
                onChange={handleChange}
                disabled={
                  saving ||
                  loadingMembers
                }
                className="w-full appearance-none rounded-2xl border border-slate-200 bg-white px-4 py-3 pr-10 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:cursor-not-allowed disabled:bg-slate-50"
              >

                <option value="">
                  Unassigned
                </option>

                {members.map(
                  (member) => (
                    <option
                      key={member.id}
                      value={member.id}
                    >
                      {getMemberName(
                        member
                      )}
                    </option>
                  )
                )}

              </DropdownSelect>

              {loadingMembers && (
                <RefreshCw
                  size={16}
                  className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 animate-spin text-slate-400"
                />
              )}

            </div>

            <p className="mt-2 text-xs text-slate-400">
              {loadingMembers
                ? "Loading project members..."
                : members.length > 0
                ? `${members.length} project ${
                    members.length === 1
                      ? "member"
                      : "members"
                  } available for assignment.`
                : "No project members are currently available for assignment."}
            </p>

          </div>


          {/* ACTIONS */}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">

            <button
              type="button"
              onClick={handleClose}
              disabled={saving}
              className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                saving ||
                loadingMembers ||
                !form.title.trim()
              }
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-green-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
            >

              {saving && (
                <Loader2
                  size={17}
                  className="animate-spin"
                />
              )}

              {saving
                ? "Saving..."
                : editingTask
                ? "Save Changes"
                : "Create Task"}

            </button>

          </div>

        </form>

      </div>

    </div>
  );
}