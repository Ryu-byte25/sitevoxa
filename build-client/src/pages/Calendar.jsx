import DropdownSelect from "@/components/ui/DropdownSelect";
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Edit3,
  ListChecks,
  MapPin,
  Plus,
  RefreshCw,
  Trash2,
  X,
  AlertCircle,
  Filter,
} from "lucide-react";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import api from "@/services/api";
import { useProjects } from "@/store/projectStore";

const EVENT_TYPES = [
  {
    value: "meeting",
    label: "Meeting",
  },
  {
    value: "inspection",
    label: "Inspection",
  },
  {
    value: "deadline",
    label: "Deadline",
  },
  {
    value: "milestone",
    label: "Milestone",
  },
  {
    value: "site_visit",
    label: "Site Visit",
  },
  {
    value: "delivery",
    label: "Delivery",
  },
  {
    value: "other",
    label: "Other",
  },
];

const EVENT_STATUSES = [
  {
    value: "scheduled",
    label: "Scheduled",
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

const PRIORITIES = [
  {
    value: "low",
    label: "Low",
  },
  {
    value: "normal",
    label: "Normal",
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

const EVENT_TYPE_LABELS = Object.fromEntries(
  EVENT_TYPES.map((item) => [item.value, item.label])
);

const STATUS_LABELS = Object.fromEntries(
  EVENT_STATUSES.map((item) => [item.value, item.label])
);

const PRIORITY_LABELS = Object.fromEntries(
  PRIORITIES.map((item) => [item.value, item.label])
);

const EMPTY_FORM = {
  projectId: "",
  taskId: "",
  title: "",
  description: "",
  eventType: "other",
  startAt: "",
  endAt: "",
  allDay: false,
  location: "",
  status: "scheduled",
  priority: "normal",
};

function getApiData(response) {
  return response?.data?.data ?? response?.data ?? null;
}

function extractEvents(response) {
  const payload = getApiData(response);

  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.events)) {
    return payload.events;
  }

  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  if (Array.isArray(payload?.data?.events)) {
    return payload.data.events;
  }

  return [];
}

function extractTasks(response) {
  const payload = getApiData(response);

  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.tasks)) {
    return payload.tasks;
  }

  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  if (Array.isArray(payload?.data?.tasks)) {
    return payload.data.tasks;
  }

  return [];
}

function extractProjects(projectState) {
  if (Array.isArray(projectState)) {
    return projectState;
  }

  if (Array.isArray(projectState?.projects)) {
    return projectState.projects;
  }

  if (Array.isArray(projectState?.data)) {
    return projectState.data;
  }

  return [];
}

function normalizeProject(project) {
  if (!project) {
    return null;
  }

  const id =
    project.id ??
    project.projectId ??
    project.project_id ??
    "";

  if (!id) {
    return null;
  }

  return {
    ...project,
    id,
    name:
      project.name ??
      project.projectName ??
      project.project_name ??
      project.title ??
      "Unnamed Project",
    projectCode:
      project.projectCode ??
      project.project_code ??
      "",
  };
}

function normalizeTask(task) {
  if (!task) {
    return null;
  }

  const id =
    task.id ??
    task.taskId ??
    task.task_id ??
    "";

  if (!id) {
    return null;
  }

  return {
    ...task,
    id,
    title:
      task.title ??
      task.taskTitle ??
      task.task_title ??
      task.name ??
      "Untitled Task",
    status: task.status ?? "todo",
    priority: task.priority ?? "medium",
  };
}

function normalizeEvent(event) {
  if (!event) {
    return null;
  }

  const id = event.id ?? event.eventId ?? event.event_id ?? "";

  if (!id) {
    return null;
  }

  const projectId =
    event.projectId ??
    event.project_id ??
    event.project?.id ??
    "";

  const taskId =
    event.taskId ??
    event.task_id ??
    event.task?.id ??
    "";

  return {
    ...event,
    id,
    projectId,
    taskId,
    title: event.title ?? "Untitled Event",
    description: event.description ?? "",
    eventType:
      event.eventType ??
      event.event_type ??
      "other",
    startAt:
      event.startAt ??
      event.start_at ??
      null,
    endAt:
      event.endAt ??
      event.end_at ??
      null,
    allDay: Boolean(
      event.allDay ??
      event.all_day ??
      false
    ),
    location: event.location ?? "",
    status:
      event.status ??
      "scheduled",
    priority:
      event.priority ??
      "normal",
    projectName:
      event.projectName ??
      event.project_name ??
      event.project?.name ??
      "",
    projectCode:
      event.projectCode ??
      event.project_code ??
      event.project?.projectCode ??
      event.project?.project_code ??
      "",
    taskTitle:
      event.taskTitle ??
      event.task_title ??
      event.task?.title ??
      "",
    createdByName:
      event.createdByName ??
      event.created_by_name ??
      event.createdBy?.name ??
      "",
  };
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function toLocalDateKey(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return "";
  }

  return `${date.getFullYear()}-${pad(
    date.getMonth() + 1
  )}-${pad(date.getDate())}`;
}

function parseDate(value) {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
}

function formatDateTime(value) {
  const date = parseDate(value);

  if (!date) {
    return "—";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatTime(value) {
  const date = parseDate(value);

  if (!date) {
    return "";
  }

  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function formatDateOnly(value) {
  const date = parseDate(value);

  if (!date) {
    return "—";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
  }).format(date);
}

function getMonthStart(date) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    1
  );
}

function getMonthEnd(date) {
  return new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0
  );
}

function getCalendarRange(date) {
  const monthStart = getMonthStart(date);
  const monthEnd = getMonthEnd(date);

  const firstDay = new Date(
    monthStart.getFullYear(),
    monthStart.getMonth(),
    monthStart.getDate() -
      monthStart.getDay()
  );

  const lastDay = new Date(
    monthEnd.getFullYear(),
    monthEnd.getMonth(),
    monthEnd.getDate() +
      (6 - monthEnd.getDay())
  );

  const start = new Date(
    firstDay.getFullYear(),
    firstDay.getMonth(),
    firstDay.getDate()
  );

  const end = new Date(
    lastDay.getFullYear(),
    lastDay.getMonth(),
    lastDay.getDate(),
    23,
    59,
    59,
    999
  );

  return {
    start,
    end,
  };
}

function toApiDateTime(date) {
  if (!date) {
    return "";
  }

  const parsed =
    date instanceof Date
      ? date
      : new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return parsed.toISOString();
}

function toDateTimeLocal(value) {
  const date = parseDate(value);

  if (!date) {
    return "";
  }

  return `${date.getFullYear()}-${pad(
    date.getMonth() + 1
  )}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function getEventEndDate(event) {
  const start = parseDate(event.startAt);

  if (!start) {
    return null;
  }

  const end = parseDate(event.endAt);

  if (end && end >= start) {
    return end;
  }

  return start;
}

function eventOccursOnDate(event, date) {
  const start = parseDate(event.startAt);

  if (!start) {
    return false;
  }

  const end = getEventEndDate(event);

  if (!end) {
    return false;
  }

  const dayStart = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );

  const dayEnd = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    23,
    59,
    59,
    999
  );

  return start <= dayEnd && end >= dayStart;
}

function getEventTypeClass(eventType) {
  switch (eventType) {
    case "meeting":
      return "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/60 dark:text-blue-400";

    case "inspection":
      return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-400";

    case "deadline":
      return "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-400";

    case "milestone":
      return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-400";

    case "site_visit":
      return "border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-900/60 dark:bg-purple-950/60 dark:text-purple-400";

    case "delivery":
      return "border-cyan-200 bg-cyan-50 text-cyan-700 dark:border-cyan-900/60 dark:bg-cyan-950/60 dark:text-cyan-400";

    default:
      return "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300";
  }
}

function getEventStatusClass(status) {
  switch (status) {
    case "completed":
      return "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400";

    case "cancelled":
      return "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400";

    default:
      return "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400";
  }
}

function getPriorityClass(priority) {
  switch (priority) {
    case "urgent":
      return "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400";

    case "high":
      return "bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-400";

    case "low":
      return "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";

    default:
      return "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400";
  }
}

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.message ??
    error?.response?.data?.error ??
    error?.message ??
    fallback
  );
}

function getProjectName(projects, projectId) {
  if (!projectId) {
    return "";
  }

  const project = projects.find(
    (item) => item.id === projectId
  );

  return project?.name ?? "";
}

function getInitialForm(projectId = "") {
  return {
    ...EMPTY_FORM,
    projectId,
  };
}

function EventBadge({ event }) {
  const linkedToTask = Boolean(event.taskId);

  return (
    <div
      className={`group w-full rounded-lg border px-2 py-1.5 text-left text-xs ${getEventTypeClass(
        event.eventType
      )}`}
    >
      <div className="flex min-w-0 items-center gap-1.5">
        {linkedToTask ? (
          <ListChecks
            size={12}
            className="shrink-0"
          />
        ) : (
          <Clock3
            size={12}
            className="shrink-0"
          />
        )}

        <span className="truncate font-semibold">
          {event.title}
        </span>
      </div>

      {!event.allDay && event.startAt ? (
        <div className="mt-0.5 truncate opacity-75">
          {formatTime(event.startAt)}
        </div>
      ) : null}

      {linkedToTask ? (
        <div className="mt-0.5 truncate font-medium opacity-80">
          Task: {event.taskTitle || "Linked task"}
        </div>
      ) : null}
    </div>
  );
}

function EventFormModal({
  open,
  form,
  setForm,
  projects,
  tasks,
  tasksLoading,
  editingEvent,
  saving,
  error,
  projectLocked,
  onClose,
  onSubmit,
}) {
  const titleInputRef = useRef(null);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const timer = window.setTimeout(() => {
      titleInputRef.current?.focus();
    }, 50);

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow =
        previousOverflow;

      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const selectedProjectId =
    form.projectId || "";

  const inputClasses =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-emerald-500/10";

  const selectClasses =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:ring-emerald-500/10";

  const labelClasses =
    "mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="calendar-event-modal-title"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:shadow-none"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
              Calendar
            </p>

            <h2
              id="calendar-event-modal-title"
              className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100"
            >
              {editingEvent
                ? "Edit event"
                : "Create event"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close event form"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={onSubmit}
          className="overflow-y-auto px-6 py-6"
        >
          {error ? (
            <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              <AlertCircle
                size={18}
                className="mt-0.5 shrink-0"
              />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label
                htmlFor="calendar-event-title"
                className={labelClasses}
              >
                Title
              </label>

              <input
                ref={titleInputRef}
                id="calendar-event-title"
                type="text"
                value={form.title}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                placeholder="e.g. Site inspection"
                maxLength={255}
                required
                className={inputClasses}
              />
            </div>

            <div>
              <label
                htmlFor="calendar-event-project"
                className={labelClasses}
              >
                Project
              </label>

              {projectLocked ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {getProjectName(
                    projects,
                    selectedProjectId
                  ) || "Current project"}
                </div>
              ) : (
                <DropdownSelect
                  id="calendar-event-project"
                  value={form.projectId}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      projectId:
                        event.target.value,
                      taskId: "",
                    }))
                  }
                  className={selectClasses}
                >
                  <option
                    value=""
                    className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                  >
                    Company-wide event
                  </option>

                  {projects.map((project) => (
                    <option
                      key={project.id}
                      value={project.id}
                      className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                    >
                      {project.name}
                      {project.projectCode
                        ? ` — ${project.projectCode}`
                        : ""}
                    </option>
                  ))}
                </DropdownSelect>
              )}
            </div>

            <div>
              <label
                htmlFor="calendar-event-task"
                className={labelClasses}
              >
                Link to task
              </label>

              <DropdownSelect
                id="calendar-event-task"
                value={form.taskId}
                disabled={
                  !selectedProjectId ||
                  tasksLoading
                }
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    taskId:
                      event.target.value,
                  }))
                }
                className={`${selectClasses} disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 dark:disabled:bg-slate-900 dark:disabled:text-slate-600`}
              >
                <option
                  value=""
                  className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                >
                  {tasksLoading
                    ? "Loading tasks..."
                    : selectedProjectId
                      ? "No linked task"
                      : "Select a project first"}
                </option>

                {tasks.map((task) => (
                  <option
                    key={task.id}
                    value={task.id}
                    className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {task.title}
                  </option>
                ))}
              </DropdownSelect>
            </div>

            <div>
              <label
                htmlFor="calendar-event-type"
                className={labelClasses}
              >
                Event type
              </label>

              <DropdownSelect
                id="calendar-event-type"
                value={form.eventType}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    eventType:
                      event.target.value,
                  }))
                }
                className={selectClasses}
              >
                {EVENT_TYPES.map((item) => (
                  <option
                    key={item.value}
                    value={item.value}
                    className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {item.label}
                  </option>
                ))}
              </DropdownSelect>
            </div>

            <div>
              <label
                htmlFor="calendar-event-status"
                className={labelClasses}
              >
                Status
              </label>

              <DropdownSelect
                id="calendar-event-status"
                value={form.status}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    status: event.target.value,
                  }))
                }
                className={selectClasses}
              >
                {EVENT_STATUSES.map((item) => (
                  <option
                    key={item.value}
                    value={item.value}
                    className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {item.label}
                  </option>
                ))}
              </DropdownSelect>
            </div>

            <div>
              <label
                htmlFor="calendar-event-priority"
                className={labelClasses}
              >
                Priority
              </label>

              <DropdownSelect
                id="calendar-event-priority"
                value={form.priority}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    priority:
                      event.target.value,
                  }))
                }
                className={selectClasses}
              >
                {PRIORITIES.map((item) => (
                  <option
                    key={item.value}
                    value={item.value}
                    className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {item.label}
                  </option>
                ))}
              </DropdownSelect>
            </div>

            <div>
              <label
                htmlFor="calendar-event-start"
                className={labelClasses}
              >
                Start
              </label>

              <input
                id="calendar-event-start"
                type="datetime-local"
                value={form.startAt}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    startAt:
                      event.target.value,
                  }))
                }
                required
                className={inputClasses}
              />
            </div>

            <div>
              <label
                htmlFor="calendar-event-end"
                className={labelClasses}
              >
                End
              </label>

              <input
                id="calendar-event-end"
                type="datetime-local"
                value={form.endAt}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    endAt:
                      event.target.value,
                  }))
                }
                min={form.startAt || undefined}
                className={inputClasses}
              />
            </div>

            <div className="md:col-span-2">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700 dark:bg-slate-950/40">
                <input
                  type="checkbox"
                  checked={form.allDay}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      allDay:
                        event.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 dark:border-slate-600 dark:bg-slate-900"
                />

                <span>
                  <span className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                    All-day event
                  </span>

                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    Use this for milestones,
                    deadlines and other
                    full-day activities.
                  </span>
                </span>
              </label>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="calendar-event-location"
                className={labelClasses}
              >
                Location
              </label>

              <input
                id="calendar-event-location"
                type="text"
                value={form.location}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    location:
                      event.target.value,
                  }))
                }
                placeholder="e.g. Project site"
                maxLength={255}
                className={inputClasses}
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="calendar-event-description"
                className={labelClasses}
              >
                Description
              </label>

              <textarea
                id="calendar-event-description"
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description:
                      event.target.value,
                  }))
                }
                placeholder="Add notes or additional details..."
                rows={4}
                className={`${inputClasses} resize-none`}
              />
            </div>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 dark:border-slate-800 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <>
                  <RefreshCw
                    size={16}
                    className="animate-spin"
                  />
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  {editingEvent
                    ? "Save changes"
                    : "Create event"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EventDetailsModal({
  event,
  onClose,
  onEdit,
  onDelete,
  deleting,
}) {
  useEffect(() => {
    if (!event) {
      return undefined;
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (keyboardEvent) => {
      if (keyboardEvent.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [event, onClose]);

  if (!event) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onMouseDown={(mouseEvent) => {
        if (mouseEvent.target === mouseEvent.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="calendar-event-details-title"
        className="w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:shadow-none"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5 dark:border-slate-800">
          <div className="min-w-0 pr-4">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getEventStatusClass(
                  event.status
                )}`}
              >
                {STATUS_LABELS[event.status] ??
                  event.status}
              </span>

              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getPriorityClass(
                  event.priority
                )}`}
              >
                {PRIORITY_LABELS[
                  event.priority
                ] ?? event.priority}
              </span>
            </div>

            <h2
              id="calendar-event-details-title"
              className="text-xl font-bold text-slate-900 dark:text-slate-100"
            >
              {event.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close event details"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-5 px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <CalendarDays size={18} />
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Event type
              </p>

              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {EVENT_TYPE_LABELS[
                  event.eventType
                ] ?? event.eventType}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Clock3 size={18} />
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Schedule
              </p>

              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {event.allDay
                  ? `${formatDateOnly(
                      event.startAt
                    )} · All day`
                  : formatDateTime(
                      event.startAt
                    )}
              </p>

              {event.endAt &&
              !event.allDay ? (
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Ends{" "}
                  {formatDateTime(
                    event.endAt
                  )}
                </p>
              ) : null}
            </div>
          </div>

          {event.projectName ? (
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <CalendarDays size={18} />
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Project
                </p>

                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {event.projectName}
                </p>

                {event.projectCode ? (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {event.projectCode}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          {event.taskId ? (
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/40">
              <div className="rounded-xl bg-white p-2.5 text-emerald-600 shadow-sm dark:bg-slate-900 dark:text-emerald-400">
                <ListChecks size={18} />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                  Linked task
                </p>

                <p className="mt-1 truncate text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {event.taskTitle ||
                    "Linked project task"}
                </p>
              </div>
            </div>
          ) : null}

          {event.location ? (
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <MapPin size={18} />
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Location
                </p>

                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {event.location}
                </p>
              </div>
            </div>
          ) : null}

          {event.description ? (
            <div>
              <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                Description
              </p>

              <div className="rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {event.description}
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-slate-200 px-6 py-5 dark:border-slate-800 sm:flex-row sm:justify-between">
          <button
            type="button"
            onClick={onDelete}
            disabled={deleting}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            {deleting ? (
              <RefreshCw
                size={16}
                className="animate-spin"
              />
            ) : (
              <Trash2 size={16} />
            )}
            {deleting
              ? "Deleting..."
              : "Delete"}
          </button>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Close
            </button>

            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              <Edit3 size={16} />
              Edit event
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DayEventsModal({
  date,
  events,
  onClose,
  onSelectEvent,
}) {
  useEffect(() => {
    if (!date) {
      return undefined;
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [date, onClose]);

  if (!date) {
    return null;
  }

  const sortedEvents = [...events].sort(
    (a, b) =>
      new Date(a.startAt) -
      new Date(b.startAt)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:shadow-none"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
              Day schedule
            </p>

            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
              {new Intl.DateTimeFormat(
                undefined,
                {
                  dateStyle: "full",
                }
              ).format(date)}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close day schedule"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          {sortedEvents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-700">
              <CalendarDays
                size={28}
                className="mx-auto text-slate-300 dark:text-slate-600"
              />

              <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                No events scheduled
              </p>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                There are no visible events for
                this day.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {sortedEvents.map((event) => (
                <button
                  type="button"
                  key={event.id}
                  onClick={() => {
                    onClose();
                    onSelectEvent(event);
                  }}
                  className="w-full rounded-2xl border border-slate-200 p-4 text-left transition hover:border-emerald-300 hover:bg-emerald-50/30 dark:border-slate-700 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/20"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`rounded-xl border p-2 ${getEventTypeClass(
                        event.eventType
                      )}`}
                    >
                      {event.taskId ? (
                        <ListChecks size={17} />
                      ) : (
                        <Clock3 size={17} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {event.title}
                        </h3>

                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${getEventStatusClass(
                            event.status
                          )}`}
                        >
                          {STATUS_LABELS[
                            event.status
                          ] ??
                            event.status}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {event.allDay
                          ? "All day"
                          : formatTime(
                              event.startAt
                            )}

                        {event.projectName
                          ? ` · ${event.projectName}`
                          : ""}
                      </p>

                      {event.taskId ? (
                        <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                          Task:{" "}
                          {event.taskTitle ||
                            "Linked task"}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ProjectCalendar({
  projectId = null,
  embedded = false,
}) {
  const { projects: projectStore } =
    useProjects();

  const projects = useMemo(
    () =>
      extractProjects(projectStore)
        .map(normalizeProject)
        .filter(Boolean),
    [projectStore]
  );

  const [currentDate, setCurrentDate] =
    useState(() => new Date());

  const [events, setEvents] = useState([]);

  const [tasks, setTasks] = useState([]);

  const [tasksLoading, setTasksLoading] =
    useState(false);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] = useState("");

  const [formError, setFormError] =
    useState("");

  const [showEventForm, setShowEventForm] =
    useState(false);

  const [editingEvent, setEditingEvent] =
    useState(null);

  const [selectedEvent, setSelectedEvent] =
    useState(null);

  const [selectedDay, setSelectedDay] =
    useState(null);

  const [deleting, setDeleting] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [form, setForm] = useState(() =>
    getInitialForm(projectId)
  );

  const [filters, setFilters] = useState({
    projectId: projectId || "",
    eventType: "",
    status: "",
  });

  const requestIdRef = useRef(0);

  const effectiveProjectId =
    projectId || filters.projectId || "";

  const range = useMemo(
    () => getCalendarRange(currentDate),
    [currentDate]
  );

  const loadEvents = useCallback(
    async ({ silent = false } = {}) => {
      const requestId =
        ++requestIdRef.current;

      setError("");

      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        let response;

        if (effectiveProjectId) {
          response = await api.get(
            `/projects/${effectiveProjectId}/calendar`,
            {
              params: {
                startAt:
                  toApiDateTime(range.start),
                endAt:
                  toApiDateTime(range.end),
              },
            }
          );
        } else {
          response = await api.get(
            "/calendar/events",
            {
              params: {
                startAt:
                  toApiDateTime(range.start),
                endAt:
                  toApiDateTime(range.end),
              },
            }
          );
        }

        if (
          requestId !== requestIdRef.current
        ) {
          return;
        }

        const normalized = extractEvents(
          response
        )
          .map(normalizeEvent)
          .filter(Boolean);

        setEvents(normalized);
      } catch (requestError) {
        if (
          requestId !== requestIdRef.current
        ) {
          return;
        }

        setError(
          getErrorMessage(
            requestError,
            "Unable to load calendar events."
          )
        );
      } finally {
        if (
          requestId === requestIdRef.current
        ) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [effectiveProjectId, range]
  );

  const loadTasks = useCallback(
    async (selectedProjectId) => {
      if (!selectedProjectId) {
        setTasks([]);
        return;
      }

      setTasksLoading(true);

      try {
        const response = await api.get(
          `/projects/${selectedProjectId}/tasks`
        );

        const normalized = extractTasks(
          response
        )
          .map(normalizeTask)
          .filter(Boolean);

        setTasks(normalized);
      } catch (requestError) {
        setTasks([]);

        setFormError(
          getErrorMessage(
            requestError,
            "Unable to load project tasks."
          )
        );
      } finally {
        setTasksLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    if (effectiveProjectId) {
      loadTasks(effectiveProjectId);
    } else {
      setTasks([]);
    }
  }, [effectiveProjectId, loadTasks]);

  useEffect(() => {
    if (projectId) {
      setFilters((current) => ({
        ...current,
        projectId,
      }));

      setForm((current) => ({
        ...current,
        projectId,
      }));
    }
  }, [projectId]);

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      if (
        filters.projectId &&
        event.projectId !==
          filters.projectId
      ) {
        return false;
      }

      if (
        filters.eventType &&
        event.eventType !==
          filters.eventType
      ) {
        return false;
      }

      if (
        filters.status &&
        event.status !== filters.status
      ) {
        return false;
      }

      return true;
    });
  }, [events, filters]);

  const eventsByDay = useMemo(() => {
    const map = new Map();

    filteredEvents.forEach((event) => {
      const start = parseDate(
        event.startAt
      );

      const end = getEventEndDate(event);

      if (!start || !end) {
        return;
      }

      const cursor = new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate()
      );

      const finalDate = new Date(
        end.getFullYear(),
        end.getMonth(),
        end.getDate()
      );

      while (cursor <= finalDate) {
        const key = toLocalDateKey(cursor);

        if (!map.has(key)) {
          map.set(key, []);
        }

        map.get(key).push(event);

        cursor.setDate(
          cursor.getDate() + 1
        );
      }
    });

    map.forEach((dayEvents) => {
      dayEvents.sort(
        (a, b) =>
          new Date(a.startAt) -
          new Date(b.startAt)
      );
    });

    return map;
  }, [filteredEvents]);

  const calendarDays = useMemo(() => {
    const days = [];
    const cursor = new Date(
      range.start.getFullYear(),
      range.start.getMonth(),
      range.start.getDate()
    );

    while (cursor <= range.end) {
      days.push(new Date(cursor));

      cursor.setDate(
        cursor.getDate() + 1
      );
    }

    return days;
  }, [range]);

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat(undefined, {
        month: "long",
        year: "numeric",
      }).format(currentDate),
    [currentDate]
  );

  const monthEvents = useMemo(
    () =>
      [...filteredEvents].sort(
        (a, b) =>
          new Date(a.startAt) -
          new Date(b.startAt)
      ),
    [filteredEvents]
  );

  const todayKey = toLocalDateKey(
    new Date()
  );

  const hasFilters =
    Boolean(filters.projectId) ||
    Boolean(filters.eventType) ||
    Boolean(filters.status);

  const clearFilters = () => {
    setFilters({
      projectId: projectId || "",
      eventType: "",
      status: "",
    });
  };

  const goToPreviousMonth = () => {
    setCurrentDate(
      (current) =>
        new Date(
          current.getFullYear(),
          current.getMonth() - 1,
          1
        )
    );
  };

  const goToNextMonth = () => {
    setCurrentDate(
      (current) =>
        new Date(
          current.getFullYear(),
          current.getMonth() + 1,
          1
        )
    );
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const openCreateForm = (
    date = null
  ) => {
    const defaultProjectId =
      projectId ||
      filters.projectId ||
      "";

    let startAt = "";

    if (date) {
      const startDate = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
        9,
        0
      );

      startAt =
        toDateTimeLocal(startDate);
    }

    setEditingEvent(null);

    setFormError("");

    setForm({
      ...getInitialForm(
        defaultProjectId
      ),
      startAt,
      endAt: startAt
        ? toDateTimeLocal(
            new Date(
              new Date(
                startAt
              ).getTime() +
                60 * 60 * 1000
            )
          )
        : "",
    });

    setSelectedEvent(null);
    setShowEventForm(true);
  };

  const openEditForm = (event) => {
    setEditingEvent(event);

    setFormError("");

    setForm({
      projectId:
        event.projectId || "",
      taskId: event.taskId || "",
      title: event.title || "",
      description:
        event.description || "",
      eventType:
        event.eventType || "other",
      startAt:
        toDateTimeLocal(
          event.startAt
        ),
      endAt:
        toDateTimeLocal(
          event.endAt
        ),
      allDay:
        Boolean(event.allDay),
      location:
        event.location || "",
      status:
        event.status || "scheduled",
      priority:
        event.priority || "normal",
    });

    setSelectedEvent(null);
    setShowEventForm(true);
  };

  const closeEventForm = () => {
    if (saving) {
      return;
    }

    setShowEventForm(false);
    setEditingEvent(null);
    setFormError("");

    setForm(
      getInitialForm(
        projectId ||
          filters.projectId ||
          ""
      )
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setSaving(true);
    setFormError("");

    const selectedProjectId =
      projectId ||
      form.projectId ||
      "";

    const payload = {
      projectId:
        selectedProjectId || null,
      taskId:
        form.taskId || null,
      title: form.title.trim(),
      description:
        form.description.trim() || null,
      eventType: form.eventType,
      startAt: form.startAt
        ? new Date(
            form.startAt
          ).toISOString()
        : null,
      endAt: form.endAt
        ? new Date(
            form.endAt
          ).toISOString()
        : null,
      allDay: Boolean(form.allDay),
      location:
        form.location.trim() || null,
      status: form.status,
      priority: form.priority,
    };

    try {
      if (editingEvent) {
        await api.patch(
          `/calendar/events/${editingEvent.id}`,
          payload
        );
      } else {
        await api.post(
          "/calendar/events",
          payload
        );
      }

      closeEventForm();

      await loadEvents({
        silent: true,
      });
    } catch (requestError) {
      setFormError(
        getErrorMessage(
          requestError,
          editingEvent
            ? "Unable to update event."
            : "Unable to create event."
        )
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedEvent) {
      return;
    }

    const confirmed =
      window.confirm(
        `Delete "${selectedEvent.title}"? This action cannot be undone.`
      );

    if (!confirmed) {
      return;
    }

    setDeleting(true);

    try {
      await api.delete(
        `/calendar/events/${selectedEvent.id}`
      );

      setSelectedEvent(null);

      await loadEvents({
        silent: true,
      });
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError,
          "Unable to delete calendar event."
        )
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <section
        id="project-schedule"
        className={
          embedded
            ? "w-full space-y-5"
            : "space-y-6"
        }
      >
        <div className="rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
          <div className="border-b border-slate-200 p-5 dark:border-slate-800 sm:p-6">
            <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                    <CalendarDays size={22} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                      {embedded
                        ? "Project schedule"
                        : "Company calendar"}
                    </p>

                    <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100 sm:text-2xl">
                      {embedded
                        ? "Project Calendar"
                        : "Calendar"}
                    </h2>

                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      {embedded
                        ? "Coordinate project tasks, inspections, deadlines, meetings and site activities."
                        : "Keep projects, tasks, site activities and important events in one place."}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={goToToday}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Today
                </button>

                <button
                  type="button"
                  onClick={() =>
                    loadEvents({
                      silent: true,
                    })
                  }
                  disabled={
                    loading || refreshing
                  }
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <RefreshCw
                    size={16}
                    className={
                      refreshing
                        ? "animate-spin"
                        : ""
                    }
                  />
                  Refresh
                </button>

                <button
                  type="button"
                  onClick={() =>
                    openCreateForm()
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
                >
                  <Plus size={17} />
                  New Event
                </button>
              </div>
            </div>

            <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_auto]">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                {!projectId ? (
                  <div className="min-w-[190px]">
                    <label
                      htmlFor="calendar-project-filter"
                      className="sr-only"
                    >
                      Filter by project
                    </label>

                    <DropdownSelect
                      id="calendar-project-filter"
                      value={
                        filters.projectId
                      }
                      onChange={(event) =>
                        setFilters(
                          (current) => ({
                            ...current,
                            projectId:
                              event.target
                                .value,
                          })
                        )
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option
                        value=""
                        className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                      >
                        All projects
                      </option>

                      {projects.map(
                        (project) => (
                          <option
                            key={project.id}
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
                  </div>
                ) : null}

                <div className="min-w-[150px]">
                  <label
                    htmlFor="calendar-type-filter"
                    className="sr-only"
                  >
                    Filter by event type
                  </label>

                  <DropdownSelect
                    id="calendar-type-filter"
                    value={
                      filters.eventType
                    }
                    onChange={(event) =>
                      setFilters(
                        (current) => ({
                          ...current,
                          eventType:
                            event.target
                              .value,
                        })
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option
                      value=""
                      className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                    >
                      All event types
                    </option>

                    {EVENT_TYPES.map(
                      (item) => (
                        <option
                          key={item.value}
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

                <div className="min-w-[145px]">
                  <label
                    htmlFor="calendar-status-filter"
                    className="sr-only"
                  >
                    Filter by status
                  </label>

                  <DropdownSelect
                    id="calendar-status-filter"
                    value={
                      filters.status
                    }
                    onChange={(event) =>
                      setFilters(
                        (current) => ({
                          ...current,
                          status:
                            event.target
                              .value,
                        })
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option
                      value=""
                      className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                    >
                      All statuses
                    </option>

                    {EVENT_STATUSES.map(
                      (item) => (
                        <option
                          key={item.value}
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

                {hasFilters ? (
                  <button
                    type="button"
                    onClick={
                      clearFilters
                    }
                    className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <X size={15} />
                    Clear
                  </button>
                ) : null}
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <span className="inline-flex items-center gap-2">
                  <Filter size={15} />
                  {filteredEvents.length}{" "}
                  visible event
                  {filteredEvents.length ===
                  1
                    ? ""
                    : "s"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800 sm:px-6">
            <button
              type="button"
              onClick={
                goToPreviousMonth
              }
              aria-label="Previous month"
              className="rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronLeft size={19} />
            </button>

            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {monthLabel}
            </h3>

            <button
              type="button"
              onClick={goToNextMonth}
              aria-label="Next month"
              className="rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronRight size={19} />
            </button>
          </div>

          {error ? (
            <div className="m-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 sm:m-6">
              <AlertCircle
                size={18}
                className="mt-0.5 shrink-0"
              />

              <div className="flex-1">
                <p className="font-semibold">
                  Calendar error
                </p>

                <p className="mt-1">
                  {error}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  loadEvents()
                }
                className="rounded-lg px-2 py-1 text-xs font-semibold hover:bg-red-100 dark:hover:bg-red-950/60"
              >
                Retry
              </button>
            </div>
          ) : null}

          <div className="overflow-x-auto">
            <div className="min-w-[820px]">
              <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
                {[
                  "Sun",
                  "Mon",
                  "Tue",
                  "Wed",
                  "Thu",
                  "Fri",
                  "Sat",
                ].map((day) => (
                  <div
                    key={day}
                    className="px-3 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                  >
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7">
                {calendarDays.map(
                  (day) => {
                    const key =
                      toLocalDateKey(
                        day
                      );

                    const dayEvents =
                      eventsByDay.get(
                        key
                      ) || [];

                    const isCurrentMonth =
                      day.getMonth() ===
                      currentDate.getMonth();

                    const isToday =
                      key === todayKey;

                    const visibleEvents =
                      dayEvents.slice(
                        0,
                        3
                      );

                    const moreCount =
                      Math.max(
                        dayEvents.length -
                          visibleEvents.length,
                        0
                      );

                    return (
                      <div
                        key={key}
                        className={`min-h-[150px] border-b border-r border-slate-200 p-2 transition dark:border-slate-800 ${
                          isCurrentMonth
                            ? "bg-white dark:bg-slate-900"
                            : "bg-slate-50/60 dark:bg-slate-950/40"
                        }`}
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() =>
                              openCreateForm(
                                day
                              )
                            }
                            className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition ${
                              isToday
                                ? "bg-emerald-600 text-white"
                                : isCurrentMonth
                                  ? "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                                  : "text-slate-400 hover:bg-slate-100 dark:text-slate-600 dark:hover:bg-slate-800"
                            }`}
                            aria-label={`Create event on ${new Intl.DateTimeFormat(
                              undefined,
                              {
                                dateStyle:
                                  "medium",
                              }
                            ).format(day)}`}
                          >
                            {day.getDate()}
                          </button>

                          {dayEvents.length >
                          0 ? (
                            <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                              {dayEvents.length}
                            </span>
                          ) : null}
                        </div>

                        <div className="space-y-1.5">
                          {loading ? (
                            <div className="space-y-1.5">
                              <div className="h-7 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
                              <div className="h-7 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
                            </div>
                          ) : (
                            visibleEvents.map(
                              (
                                event
                              ) => (
                                <button
                                  type="button"
                                  key={`${key}-${event.id}`}
                                  onClick={() =>
                                    setSelectedEvent(
                                      event
                                    )
                                  }
                                  className="block w-full"
                                >
                                  <EventBadge
                                    event={
                                      event
                                    }
                                  />
                                </button>
                              )
                            )
                          )}

                          {moreCount >
                          0 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedDay(
                                  day
                                )
                              }
                              className="w-full rounded-lg px-2 py-1 text-left text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                            >
                              +{moreCount}{" "}
                              more
                            </button>
                          ) : null}
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-slate-100">
                  Upcoming schedule
                </h3>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Events currently visible for
                  this calendar.
                </p>
              </div>

              <CalendarDays
                size={20}
                className="text-slate-300 dark:text-slate-600"
              />
            </div>

            <div className="mt-5 space-y-3">
              {monthEvents
                .slice(0, 9)
                .map((event) => (
                  <button
                    type="button"
                    key={event.id}
                    onClick={() =>
                      setSelectedEvent(
                        event
                      )
                    }
                    className="flex w-full items-start gap-3 rounded-2xl border border-slate-200 p-3.5 text-left transition hover:border-emerald-300 hover:bg-emerald-50/20 dark:border-slate-700 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/20"
                  >
                    <div
                      className={`rounded-xl border p-2 ${getEventTypeClass(
                        event.eventType
                      )}`}
                    >
                      {event.taskId ? (
                        <ListChecks size={17} />
                      ) : (
                        <Clock3 size={17} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {event.title}
                        </p>

                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${getEventStatusClass(
                            event.status
                          )}`}
                        >
                          {STATUS_LABELS[
                            event.status
                          ] ??
                            event.status}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {event.allDay
                          ? formatDateOnly(
                              event.startAt
                            )
                          : formatDateTime(
                              event.startAt
                            )}

                        {event.projectName
                          ? ` · ${event.projectName}`
                          : ""}
                      </p>

                      {event.taskId ? (
                        <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                          Task:{" "}
                          {event.taskTitle ||
                            "Linked task"}
                        </p>
                      ) : null}
                    </div>
                  </button>
                ))}

              {monthEvents.length ===
              0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-700">
                  <CalendarDays
                    size={28}
                    className="mx-auto text-slate-300 dark:text-slate-600"
                  />

                  <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                    No events found
                  </p>

                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Create an event to start
                    building the project
                    schedule.
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      openCreateForm()
                    }
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
                  >
                    <Plus size={16} />
                    Create event
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-6">
            <h3 className="font-bold text-slate-900 dark:text-slate-100">
              Calendar overview
            </h3>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Keep an eye on the activity mix
              for the current view.
            </p>

            <div className="mt-5 space-y-3">
              {EVENT_TYPES.map(
                (eventType) => {
                  const count =
                    filteredEvents.filter(
                      (event) =>
                        event.eventType ===
                        eventType.value
                    ).length;

                  return (
                    <div
                      key={eventType.value}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800"
                    >
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        {eventType.label}
                      </span>

                      <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-slate-600 shadow-sm dark:bg-slate-900 dark:text-slate-300">
                        {count}
                      </span>
                    </div>
                  );
                }
              )}
            </div>

            {filteredEvents.some(
              (event) => event.taskId
            ) ? (
              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/40">
                <ListChecks
                  size={18}
                  className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                />

                <div>
                  <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                    Task-linked scheduling
                  </p>

                  <p className="mt-1 text-xs leading-5 text-emerald-700 dark:text-emerald-400">
                    {
                      filteredEvents.filter(
                        (event) =>
                          event.taskId
                      ).length
                    }{" "}
                    event
                    {filteredEvents.filter(
                      (event) =>
                        event.taskId
                    ).length === 1
                      ? ""
                      : "s"}{" "}
                    linked directly to
                    project tasks.
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <EventFormModal
        open={showEventForm}
        form={form}
        setForm={setForm}
        projects={projects}
        tasks={tasks}
        tasksLoading={tasksLoading}
        editingEvent={editingEvent}
        saving={saving}
        error={formError}
        projectLocked={Boolean(
          projectId
        )}
        onClose={closeEventForm}
        onSubmit={handleSubmit}
      />

      <EventDetailsModal
        event={selectedEvent}
        onClose={() =>
          setSelectedEvent(null)
        }
        onEdit={() => {
          if (selectedEvent) {
            openEditForm(
              selectedEvent
            );
          }
        }}
        onDelete={handleDelete}
        deleting={deleting}
      />

      <DayEventsModal
        date={selectedDay}
        events={
          selectedDay
            ? eventsByDay.get(
                toLocalDateKey(
                  selectedDay
                )
              ) || []
            : []
        }
        onClose={() =>
          setSelectedDay(null)
        }
        onSelectEvent={(event) =>
          setSelectedEvent(event)
        }
      />
    </>
  );
}

export default ProjectCalendar;