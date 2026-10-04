import DropdownSelect from "@/components/ui/DropdownSelect";

import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  Clock3,
  DollarSign,
  Edit3,
  FileText,
  ListChecks,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
  WalletCards,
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

import { getProject } from "@/services/projectService";
import api from "@/services/api";
import { useProjects } from "@/store/projectStore";

import CreateProjectModal from "@/components/projects/CreateProjectModal";
import ProjectTeam from "@/components/projects/ProjectTeam";
import ProjectDocuments from "@/components/documents/ProjectDocuments";
import StatusBadge from "@/components/projects/StatusBadge";

import TaskSection from "@/components/tasks/taskSection";


/*
|--------------------------------------------------------------------------
| GENERAL HELPERS
|--------------------------------------------------------------------------
*/

function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value).slice(0, 10);
  }

  return date.toLocaleDateString("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}


function formatBudget(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "₦0";
  }

  return `₦${amount.toLocaleString("en-NG", {
    maximumFractionDigits: 0,
  })}`;
}


function getProgress(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return 0;
  }

  return Math.max(
    0,
    Math.min(100, number)
  );
}


function getClientName(project) {
  return (
    project?.clientName ||
    project?.client_name ||
    project?.client ||
    project?.client_first_name ||
    "—"
  );
}


function getManagerName(project) {
  if (
    project?.managerName ||
    project?.manager_name
  ) {
    return (
      project.managerName ||
      project.manager_name
    );
  }

  if (
    project?.manager_first_name ||
    project?.manager_last_name
  ) {
    return [
      project.manager_first_name,
      project.manager_last_name,
    ]
      .filter(Boolean)
      .join(" ");
  }

  return project?.manager || "—";
}


function getCreatorName(project) {
  if (
    project?.creator_first_name ||
    project?.creator_last_name
  ) {
    return [
      project.creator_first_name,
      project.creator_last_name,
    ]
      .filter(Boolean)
      .join(" ");
  }

  return "—";
}


function getProjectStatus(project) {
  return project?.status || "planning";
}


function formatPercentage(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "0%";
  }

  return `${Math.round(number * 10) / 10}%`;
}


function getApiData(response) {
  return (
    response?.data?.data ??
    response?.data ??
    response ??
    null
  );
}


function getReportErrorMessage(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
}


function getFullName(member) {
  if (member?.name) {
    return member.name;
  }

  return [
    member?.firstName,
    member?.first_name,
    member?.lastName,
    member?.last_name,
  ]
    .filter(Boolean)
    .join(" ") || "Unknown member";
}


function formatReportMonth(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString("en-NG", {
    month: "short",
    year: "numeric",
  });
}


function calculateTaskPercentage(
  value,
  total
) {
  const numerator = Number(value);
  const denominator = Number(total);

  if (
    !Number.isFinite(numerator) ||
    !Number.isFinite(denominator) ||
    denominator <= 0
  ) {
    return 0;
  }

  return Math.max(
    0,
    Math.min(
      100,
      (numerator / denominator) * 100
    )
  );
}


/*
|--------------------------------------------------------------------------
| CALENDAR HELPERS
|--------------------------------------------------------------------------
*/

const CALENDAR_EVENT_TYPES = [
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


const CALENDAR_STATUSES = [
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


const CALENDAR_PRIORITIES = [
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


const CALENDAR_TYPE_STYLES = {
  meeting:
    "border-blue-200 bg-blue-50 text-blue-700",
  inspection:
    "border-purple-200 bg-purple-50 text-purple-700",
  deadline:
    "border-red-200 bg-red-50 text-red-700",
  milestone:
    "border-amber-200 bg-amber-50 text-amber-700",
  site_visit:
    "border-green-200 bg-green-50 text-green-700",
  delivery:
    "border-cyan-200 bg-cyan-50 text-cyan-700",
  other:
    "border-slate-200 bg-slate-50 text-slate-700",
};


function getEventTypeLabel(value) {
  return (
    CALENDAR_EVENT_TYPES.find(
      (item) => item.value === value
    )?.label ||
    String(value || "Other")
      .replace(/_/g, " ")
      .replace(/\b\w/g, (letter) =>
        letter.toUpperCase()
      )
  );
}


function getEventTypeStyle(value) {
  return (
    CALENDAR_TYPE_STYLES[value] ||
    CALENDAR_TYPE_STYLES.other
  );
}


function normalizeCalendarEvent(event) {
  if (!event) {
    return null;
  }

  return {
    ...event,

    id:
      event.id ||
      event.eventId,

    projectId:
      event.projectId ||
      event.project_id ||
      event.project?.id ||
      null,

    taskId:
      event.taskId ||
      event.task_id ||
      event.task?.id ||
      null,

    title:
      event.title ||
      "Untitled event",

    description:
      event.description || "",

    eventType:
      event.eventType ||
      event.event_type ||
      "other",

    startAt:
      event.startAt ||
      event.start_at,

    endAt:
      event.endAt ||
      event.end_at ||
      null,

    allDay:
      Boolean(
        event.allDay ??
          event.all_day ??
          false
      ),

    location:
      event.location || "",

    status:
      event.status || "scheduled",

    priority:
      event.priority || "normal",

    projectName:
      event.projectName ||
      event.project_name ||
      event.project?.name ||
      "",

    projectCode:
      event.projectCode ||
      event.project_code ||
      event.project?.projectCode ||
      event.project?.project_code ||
      "",

    taskTitle:
      event.taskTitle ||
      event.task_title ||
      event.task?.title ||
      "",
  };
}


function extractCalendarEvents(response) {
  const root =
    response?.data ??
    response ??
    null;

  const candidates = [
    root?.data?.events,
    root?.events,
    root?.data?.data?.events,
    root?.data,
    root,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate
        .map(normalizeCalendarEvent)
        .filter(
          (event) =>
            event?.id &&
            event?.startAt
        );
    }
  }

  return [];
}


function extractTasks(response) {
  const root =
    response?.data ??
    response ??
    null;

  const candidates = [
    root?.data?.tasks,
    root?.tasks,
    root?.data?.data?.tasks,
    root?.data,
    root,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate;
    }
  }

  return [];
}


function normalizeTask(task) {
  if (!task) {
    return null;
  }

  return {
    ...task,

    id:
      task.id ||
      task.taskId,

    title:
      task.title ||
      task.name ||
      "Untitled task",

    status:
      task.status || "todo",

    dueDate:
      task.dueDate ||
      task.due_date ||
      null,
  };
}


function startOfDay(date) {
  const value = new Date(date);

  value.setHours(
    0,
    0,
    0,
    0
  );

  return value;
}


function endOfDay(date) {
  const value = new Date(date);

  value.setHours(
    23,
    59,
    59,
    999
  );

  return value;
}


function isSameDay(first, second) {
  if (!first || !second) {
    return false;
  }

  return (
    first.getFullYear() ===
      second.getFullYear() &&
    first.getMonth() ===
      second.getMonth() &&
    first.getDate() ===
      second.getDate()
  );
}


function formatTime(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleTimeString(
    "en-NG",
    {
      hour: "numeric",
      minute: "2-digit",
    }
  );
}


function formatEventDateTime(event) {
  if (!event?.startAt) {
    return "—";
  }

  const start = new Date(
    event.startAt
  );

  if (Number.isNaN(start.getTime())) {
    return "—";
  }

  const date = start.toLocaleDateString(
    "en-NG",
    {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );

  if (event.allDay) {
    return `${date} • All day`;
  }

  const startTime =
    formatTime(event.startAt);

  if (!event.endAt) {
    return `${date} • ${startTime}`;
  }

  const end = new Date(
    event.endAt
  );

  if (Number.isNaN(end.getTime())) {
    return `${date} • ${startTime}`;
  }

  if (
    isSameDay(start, end)
  ) {
    return `${date} • ${startTime} – ${formatTime(
      event.endAt
    )}`;
  }

  return `${date} • ${startTime} – ${end.toLocaleDateString(
    "en-NG",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  )} ${formatTime(event.endAt)}`;
}


function toDateTimeLocalValue(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const year =
    date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  const hours = String(
    date.getHours()
  ).padStart(2, "0");

  const minutes = String(
    date.getMinutes()
  ).padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}


function fromDateTimeLocalValue(
  value
) {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString();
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


function getCalendarCells(monthDate) {
  const firstDay =
    getMonthStart(monthDate);

  const lastDay =
    getMonthEnd(monthDate);

  const firstWeekday =
    firstDay.getDay();

  const totalDays =
    lastDay.getDate();

  const cells = [];

  for (
    let index = 0;
    index < 42;
    index += 1
  ) {
    const dayOffset =
      index - firstWeekday;

    const date = new Date(
      monthDate.getFullYear(),
      monthDate.getMonth(),
      dayOffset + 1
    );

    cells.push(date);
  }

  return cells;
}


function eventOccursOnDate(
  event,
  date
) {
  if (!event?.startAt) {
    return false;
  }

  const start = new Date(
    event.startAt
  );

  if (Number.isNaN(start.getTime())) {
    return false;
  }

  const dayStart =
    startOfDay(date);

  const dayEnd =
    endOfDay(date);

  const eventStart =
    start;

  let eventEnd = event.endAt
    ? new Date(event.endAt)
    : new Date(eventStart);

  if (
    Number.isNaN(
      eventEnd.getTime()
    )
  ) {
    eventEnd = new Date(
      eventStart
    );
  }

  if (
    event.allDay &&
    !event.endAt
  ) {
    return isSameDay(
      eventStart,
      date
    );
  }

  return (
    eventStart <= dayEnd &&
    eventEnd >= dayStart
  );
}


function getInitialEventForm(
  projectId,
  event = null
) {
  if (event) {
    return {
      projectId:
        event.projectId ||
        projectId ||
        "",

      taskId:
        event.taskId || "",

      title:
        event.title || "",

      description:
        event.description || "",

      eventType:
        event.eventType || "other",

      startAt:
        toDateTimeLocalValue(
          event.startAt
        ),

      endAt:
        toDateTimeLocalValue(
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
    };
  }

  const now =
    new Date();

  now.setMinutes(
    Math.ceil(
      now.getMinutes() / 30
    ) * 30,
    0,
    0
  );

  const end =
    new Date(now);

  end.setHours(
    end.getHours() + 1
  );

  return {
    projectId:
      projectId || "",

    taskId: "",

    title: "",

    description: "",

    eventType: "other",

    startAt:
      toDateTimeLocalValue(
        now
      ),

    endAt:
      toDateTimeLocalValue(
        end
      ),

    allDay: false,

    location: "",

    status: "scheduled",

    priority: "normal",
  };
}


/*
|--------------------------------------------------------------------------
| STAT CARD
|--------------------------------------------------------------------------
*/

function StatCard({
  icon: Icon,
  label,
  value,
  description,
}) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {label}
          </p>

          <p className="mt-2 text-2xl font-bold text-slate-900">
            {value}
          </p>

          {description && (
            <p className="mt-1 text-xs text-slate-500">
              {description}
            </p>
          )}
        </div>

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-green-50">
          <Icon
            size={20}
            className="text-green-600"
          />
        </div>
      </div>
    </div>
  );
}


/*
|--------------------------------------------------------------------------
| DETAIL ITEM
|--------------------------------------------------------------------------
*/

function DetailItem({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100">
        <Icon
          size={17}
          className="text-slate-600"
        />
      </div>

      <div className="min-w-0">
        <p className={`text-xs font-medium uppercase tracking-wide ${project.finished_image_url ? "text-green-100/70" : "text-slate-400"}`}>
          {label}
        </p>

        <p className="mt-1 break-words font-medium text-slate-800">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}


/*
|--------------------------------------------------------------------------
| REPORT METRIC
|--------------------------------------------------------------------------
*/

function ReportMetric({
  icon: Icon,
  label,
  value,
  description,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
            {label}
          </p>

          <p className="mt-2 text-xl font-bold text-slate-900">
            {value}
          </p>

          {description && (
            <p className="mt-1 text-xs text-slate-500">
              {description}
            </p>
          )}
        </div>

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white">
          <Icon
            size={17}
            className="text-green-600"
          />
        </div>
      </div>
    </div>
  );
}


/*
|--------------------------------------------------------------------------
| REPORT PROGRESS BAR
|--------------------------------------------------------------------------
*/

function ReportProgressBar({
  value,
  label,
  rightLabel,
}) {
  const progress =
    getProgress(value);

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-slate-700">
          {label}
        </span>

        <span className="text-sm font-semibold text-slate-800">
          {rightLabel ??
            `${progress}%`}
        </span>
      </div>

      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-green-600 transition-all duration-500"
          style={{
            width: `${progress}%`,
          }}
        />
      </div>
    </div>
  );
}


/*
|--------------------------------------------------------------------------
| REPORT EMPTY STATE
|--------------------------------------------------------------------------
*/

function ReportEmptyState({
  message =
    "No report data is available yet.",
}) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center">
      <BarChart3
        size={24}
        className="mx-auto text-slate-400"
      />

      <p className="mt-3 text-sm font-medium text-slate-600">
        {message}
      </p>
    </div>
  );
}


/*
|--------------------------------------------------------------------------
| PROJECT CALENDAR EVENT FORM
|--------------------------------------------------------------------------
*/

function ProjectCalendarEventForm({
  projectId,
  event,
  tasks,
  tasksLoading,
  onClose,
  onSaved,
}) {
  const [
    form,
    setForm,
  ] = useState(() =>
    getInitialEventForm(
      projectId,
      event
    )
  );

  const [
    saving,
    setSaving,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");


  useEffect(() => {
    setForm(
      getInitialEventForm(
        projectId,
        event
      )
    );

    setError("");
  }, [
    projectId,
    event,
  ]);


  useEffect(() => {
    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    function handleKeyDown(
      keyboardEvent
    ) {
      if (
        keyboardEvent.key ===
        "Escape"
      ) {
        if (!saving) {
          onClose();
        }
      }
    }

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [
    onClose,
    saving,
  ]);


  function handleChange(
    field,
    value
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    if (error) {
      setError("");
    }
  }


  async function handleSubmit(
    submitEvent
  ) {
    submitEvent.preventDefault();

    if (saving) {
      return;
    }

    const title =
      form.title.trim();

    if (!title) {
      setError(
        "Event title is required."
      );

      return;
    }

    if (!form.startAt) {
      setError(
        "Start date and time are required."
      );

      return;
    }

    const startAt =
      fromDateTimeLocalValue(
        form.startAt
      );

    const endAt =
      form.endAt
        ? fromDateTimeLocalValue(
            form.endAt
          )
        : null;

    if (!startAt) {
      setError(
        "Please provide a valid start date and time."
      );

      return;
    }

    if (
      form.endAt &&
      !endAt
    ) {
      setError(
        "Please provide a valid end date and time."
      );

      return;
    }

    if (
      endAt &&
      new Date(endAt) <
        new Date(startAt)
    ) {
      setError(
        "End date and time cannot be before the start."
      );

      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        projectId:
          projectId ||
          form.projectId,

        taskId:
          form.taskId || null,

        title,

        description:
          form.description.trim() ||
          null,

        eventType:
          form.eventType,

        startAt,

        endAt,

        allDay:
          Boolean(form.allDay),

        location:
          form.location.trim() ||
          null,

        status:
          form.status,

        priority:
          form.priority,
      };

      let response;

      if (event?.id) {
        response = await api.patch(
          `/calendar/events/${event.id}`,
          payload
        );
      } else {
        response = await api.post(
          "/calendar/events",
          payload
        );
      }

      const saved =
        normalizeCalendarEvent(
          getApiData(response)
        );

      await onSaved(
        saved || payload
      );
    } catch (err) {
      console.error(
        "Failed to save project calendar event:",
        err
      );

      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          "Unable to save calendar event."
      );
    } finally {
      setSaving(false);
    }
  }


  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(mouseEvent) => {
        if (
          mouseEvent.target ===
            mouseEvent.currentTarget &&
          !saving
        ) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-calendar-event-title"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5 sm:p-6">
          <div>
            <h2
              id="project-calendar-event-title"
              className="text-lg font-bold text-slate-900"
            >
              {event
                ? "Edit Project Event"
                : "Create Project Event"}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Schedule an event for this project and optionally link it to a task.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close event form"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </div>


        <form
          onSubmit={handleSubmit}
          className="overflow-y-auto"
        >
          <div className="space-y-5 p-5 sm:p-6">

            {error && (
              <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
                <AlertTriangle
                  size={18}
                  className="mt-0.5 shrink-0 text-red-600"
                />

                <p className="text-sm text-red-700">
                  {error}
                </p>
              </div>
            )}


            <div>
              <label
                htmlFor="project-event-title"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Title
              </label>

              <input
                id="project-event-title"
                type="text"
                value={form.title}
                onChange={(eventChange) =>
                  handleChange(
                    "title",
                    eventChange.target.value
                  )
                }
                maxLength={255}
                placeholder="e.g. Site inspection"
                disabled={saving}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-4 focus:ring-green-100 disabled:bg-slate-50"
              />
            </div>


            <div className="grid gap-5 sm:grid-cols-2">

              <div>
                <label
                  htmlFor="project-event-type"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Event Type
                </label>

                <DropdownSelect
                  id="project-event-type"
                  value={form.eventType}
                  onChange={(eventChange) =>
                    handleChange(
                      "eventType",
                      eventChange.target.value
                    )
                  }
                  disabled={saving}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-100 disabled:bg-slate-50"
                >
                  {CALENDAR_EVENT_TYPES.map(
                    (type) => (
                      <option
                        key={type.value}
                        value={type.value}
                      >
                        {type.label}
                      </option>
                    )
                  )}
                </DropdownSelect>
              </div>


              <div>
                <label
                  htmlFor="project-event-task"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Link to Task
                </label>

                <DropdownSelect
                  id="project-event-task"
                  value={form.taskId}
                  onChange={(eventChange) =>
                    handleChange(
                      "taskId",
                      eventChange.target.value
                    )
                  }
                  disabled={
                    saving ||
                    tasksLoading
                  }
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-100 disabled:bg-slate-50"
                >
                  <option value="">
                    {tasksLoading
                      ? "Loading tasks..."
                      : "No linked task"}
                  </option>

                  {tasks.map(
                    (task) => (
                      <option
                        key={task.id}
                        value={task.id}
                      >
                        {task.title}
                      </option>
                    )
                  )}
                </DropdownSelect>

                {!tasksLoading &&
                  tasks.length === 0 && (
                    <p className="mt-1.5 text-xs text-slate-400">
                      No tasks are currently available for this project.
                    </p>
                  )}
              </div>

            </div>


            <div className="grid gap-5 sm:grid-cols-2">

              <div>
                <label
                  htmlFor="project-event-start"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Start
                </label>

                <input
                  id="project-event-start"
                  type="datetime-local"
                  value={form.startAt}
                  onChange={(eventChange) =>
                    handleChange(
                      "startAt",
                      eventChange.target.value
                    )
                  }
                  disabled={saving}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-100 disabled:bg-slate-50"
                />
              </div>


              <div>
                <label
                  htmlFor="project-event-end"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  End
                </label>

                <input
                  id="project-event-end"
                  type="datetime-local"
                  value={form.endAt}
                  min={form.startAt || undefined}
                  onChange={(eventChange) =>
                    handleChange(
                      "endAt",
                      eventChange.target.value
                    )
                  }
                  disabled={saving}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-100 disabled:bg-slate-50"
                />
              </div>

            </div>


            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <input
                type="checkbox"
                checked={form.allDay}
                onChange={(eventChange) =>
                  handleChange(
                    "allDay",
                    eventChange.target.checked
                  )
                }
                disabled={saving}
                className="h-4 w-4 rounded border-slate-300 text-green-600 focus:ring-green-500"
              />

              <span>
                <span className="block text-sm font-semibold text-slate-800">
                  All-day event
                </span>

                <span className="mt-0.5 block text-xs text-slate-500">
                  Mark this event as an all-day project activity.
                </span>
              </span>
            </label>


            <div>
              <label
                htmlFor="project-event-location"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Location
              </label>

              <input
                id="project-event-location"
                type="text"
                value={form.location}
                onChange={(eventChange) =>
                  handleChange(
                    "location",
                    eventChange.target.value
                  )
                }
                maxLength={255}
                placeholder="e.g. Project site, head office"
                disabled={saving}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-green-500 focus:ring-4 focus:ring-green-100 disabled:bg-slate-50"
              />
            </div>


            <div>
              <label
                htmlFor="project-event-description"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Description
              </label>

              <textarea
                id="project-event-description"
                value={form.description}
                onChange={(eventChange) =>
                  handleChange(
                    "description",
                    eventChange.target.value
                  )
                }
                rows={4}
                placeholder="Add notes or additional information..."
                disabled={saving}
                className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-800 outline-none placeholder:text-slate-400 focus:border-green-500 focus:ring-4 focus:ring-green-100 disabled:bg-slate-50"
              />
            </div>


            <div className="grid gap-5 sm:grid-cols-2">

              <div>
                <label
                  htmlFor="project-event-status"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Status
                </label>

                <DropdownSelect
                  id="project-event-status"
                  value={form.status}
                  onChange={(eventChange) =>
                    handleChange(
                      "status",
                      eventChange.target.value
                    )
                  }
                  disabled={saving}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-100 disabled:bg-slate-50"
                >
                  {CALENDAR_STATUSES.map(
                    (status) => (
                      <option
                        key={status.value}
                        value={status.value}
                      >
                        {status.label}
                      </option>
                    )
                  )}
                </DropdownSelect>
              </div>


              <div>
                <label
                  htmlFor="project-event-priority"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Priority
                </label>

                <DropdownSelect
                  id="project-event-priority"
                  value={form.priority}
                  onChange={(eventChange) =>
                    handleChange(
                      "priority",
                      eventChange.target.value
                    )
                  }
                  disabled={saving}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-100 disabled:bg-slate-50"
                >
                  {CALENDAR_PRIORITIES.map(
                    (priority) => (
                      <option
                        key={
                          priority.value
                        }
                        value={
                          priority.value
                        }
                      >
                        {priority.label}
                      </option>
                    )
                  )}
                </DropdownSelect>
              </div>

            </div>

          </div>


          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50 p-5 sm:flex-row sm:justify-end sm:p-6">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving && (
                <RefreshCw
                  size={16}
                  className="animate-spin"
                />
              )}

              {saving
                ? "Saving..."
                : event
                ? "Save Changes"
                : "Create Event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


/*
|--------------------------------------------------------------------------
| PROJECT CALENDAR EVENT DETAILS
|--------------------------------------------------------------------------
*/

function ProjectCalendarEventDetails({
  event,
  onClose,
  onEdit,
  onDelete,
  deleting,
}) {
  useEffect(() => {
    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    function handleKeyDown(
      keyboardEvent
    ) {
      if (
        keyboardEvent.key ===
        "Escape"
      ) {
        onClose();
      }
    }

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [onClose]);


  if (!event) {
    return null;
  }


  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(mouseEvent) => {
        if (
          mouseEvent.target ===
          mouseEvent.currentTarget
        ) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-calendar-details-title"
        className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="border-b border-slate-200 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${getEventTypeStyle(
                    event.eventType
                  )}`}
                >
                  {getEventTypeLabel(
                    event.eventType
                  )}
                </span>

                {event.taskId && (
                  <span className="rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                    Task linked
                  </span>
                )}
              </div>

              <h2
                id="project-calendar-details-title"
                className="mt-3 text-xl font-bold text-slate-900"
              >
                {event.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close event details"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={19} />
            </button>
          </div>
        </div>


        <div className="space-y-4 p-5 sm:p-6">

          <div className="flex items-start gap-3 rounded-2xl bg-slate-50 p-4">
            <Clock3
              size={18}
              className="mt-0.5 shrink-0 text-slate-500"
            />

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Schedule
              </p>

              <p className="mt-1 text-sm font-medium leading-6 text-slate-800">
                {formatEventDateTime(
                  event
                )}
              </p>
            </div>
          </div>


          {event.location && (
            <div className="flex items-start gap-3 rounded-2xl bg-slate-50 p-4">
              <MapPin
                size={18}
                className="mt-0.5 shrink-0 text-slate-500"
              />

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Location
                </p>

                <p className="mt-1 text-sm font-medium text-slate-800">
                  {event.location}
                </p>
              </div>
            </div>
          )}


          {event.taskTitle && (
            <div className="flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4">
              <ListChecks
                size={18}
                className="mt-0.5 shrink-0 text-green-600"
              />

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-green-600">
                  Linked Task
                </p>

                <p className="mt-1 text-sm font-semibold text-green-900">
                  {event.taskTitle}
                </p>
              </div>
            </div>
          )}


          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-slate-200 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Status
              </p>

              <p className="mt-2 text-sm font-semibold capitalize text-slate-800">
                {String(
                  event.status ||
                    "scheduled"
                ).replace(
                  /_/g,
                  " "
                )}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Priority
              </p>

              <p className="mt-2 text-sm font-semibold capitalize text-slate-800">
                {String(
                  event.priority ||
                    "normal"
                ).replace(
                  /_/g,
                  " "
                )}
              </p>
            </div>
          </div>


          {event.description && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Description
              </p>

              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                {event.description}
              </p>
            </div>
          )}

        </div>


        <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50 p-5 sm:flex-row sm:justify-between sm:p-6">
          <button
            type="button"
            onClick={onDelete}
            disabled={deleting}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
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
              className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Close
            </button>

            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
            >
              <Edit3 size={16} />

              Edit Event
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


/*
|--------------------------------------------------------------------------
| PROJECT CALENDAR
|--------------------------------------------------------------------------
*/

function ProjectCalendar({
  projectId,
  projectName,
  onUpcomingEventsChange,
}) {
  const today = useMemo(
    () => new Date(),
    []
  );

  const [
    currentMonth,
    setCurrentMonth,
  ] = useState(
    () => getMonthStart(today)
  );

  const [
    events,
    setEvents,
  ] = useState([]);

  const [
    tasks,
    setTasks,
  ] = useState([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [
    tasksLoading,
    setTasksLoading,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  const [
    selectedEvent,
    setSelectedEvent,
  ] = useState(null);

  const [
    editingEvent,
    setEditingEvent,
  ] = useState(null);

  const [
    formOpen,
    setFormOpen,
  ] = useState(false);

  const [
    dayEvents,
    setDayEvents,
  ] = useState(null);

  const [
    deletingEvent,
    setDeletingEvent,
  ] = useState(false);

  const [
    filters,
    setFilters,
  ] = useState({
    eventType: "all",
    status: "all",
  });


  const calendarCells =
    useMemo(
      () =>
        getCalendarCells(
          currentMonth
        ),
      [currentMonth]
    );


  const monthStart =
    useMemo(
      () =>
        getMonthStart(
          currentMonth
        ),
      [currentMonth]
    );


  const monthEnd =
    useMemo(
      () =>
        getMonthEnd(
          currentMonth
        ),
      [currentMonth]
    );


  const filteredEvents =
    useMemo(() => {
      return events.filter(
        (event) => {
          if (
            filters.eventType !==
              "all" &&
            event.eventType !==
              filters.eventType
          ) {
            return false;
          }

          if (
            filters.status !==
              "all" &&
            event.status !==
              filters.status
          ) {
            return false;
          }

          return true;
        }
      );
    }, [
      events,
      filters,
    ]);


  const sortedEvents =
    useMemo(() => {
      return [
        ...filteredEvents,
      ].sort(
        (first, second) =>
          new Date(
            first.startAt
          ) -
          new Date(
            second.startAt
          )
      );
    }, [filteredEvents]);


  const upcomingEvents =
    useMemo(() => {
      const now =
        new Date();

      return sortedEvents
        .filter(
          (event) =>
            event.status !==
              "cancelled" &&
            new Date(
              event.startAt
            ) >= now
        )
        .slice(0, 5);
    }, [sortedEvents]);

  useEffect(() => {
    if (typeof onUpcomingEventsChange === "function") {
      onUpcomingEventsChange(upcomingEvents);
    }
  }, [
    onUpcomingEventsChange,
    upcomingEvents,
  ]);


  /*
  |--------------------------------------------------------------------------
  | LOAD EVENTS
  |--------------------------------------------------------------------------
  */

  const loadEvents =
    useCallback(
      async ({
        silent = false,
      } = {}) => {
        if (!projectId) {
          return;
        }

        const controller =
          new AbortController();

        try {
          if (silent) {
            setRefreshing(true);
          } else {
            setLoading(true);
          }

          setError("");

          const start =
            new Date(
              monthStart
            );

          start.setHours(
            0,
            0,
            0,
            0
          );

          const end =
            new Date(
              monthEnd
            );

          end.setHours(
            23,
            59,
            59,
            999
          );

          const response =
            await api.get(
              `/projects/${projectId}/calendar`,
              {
                params: {
                  startAt:
                    start.toISOString(),

                  endAt:
                    end.toISOString(),
                },

                signal:
                  controller.signal,
              }
            );

          setEvents(
            extractCalendarEvents(
              response
            )
          );
        } catch (err) {
          if (
            err?.code ===
              "ERR_CANCELED" ||
            err?.name ===
              "CanceledError"
          ) {
            return;
          }

          console.error(
            "Failed to load project calendar:",
            err
          );

          setError(
            err?.response?.data
              ?.message ||
              err?.response?.data
                ?.error ||
              err?.message ||
              "Unable to load project calendar."
          );
        } finally {
          if (!controller.signal.aborted) {
            setLoading(false);
            setRefreshing(false);
          }
        }

        return () =>
          controller.abort();
      },
      [
        projectId,
        monthStart,
        monthEnd,
      ]
    );


  useEffect(() => {
    let active = true;

    async function fetchEvents() {
      if (!projectId) {
        return;
      }

      try {
        setLoading(true);
        setError("");

        const start =
          new Date(
            monthStart
          );

        start.setHours(
          0,
          0,
          0,
          0
        );

        const end =
          new Date(
            monthEnd
          );

        end.setHours(
          23,
          59,
          59,
          999
        );

        const response =
          await api.get(
            `/projects/${projectId}/calendar`,
            {
              params: {
                startAt:
                  start.toISOString(),

                endAt:
                  end.toISOString(),
              },
            }
          );

        if (active) {
          setEvents(
            extractCalendarEvents(
              response
            )
          );
        }
      } catch (err) {
        if (active) {
          console.error(
            "Failed to load project calendar:",
            err
          );

          setError(
            err?.response?.data
              ?.message ||
              err?.response?.data
                ?.error ||
              err?.message ||
              "Unable to load project calendar."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchEvents();

    return () => {
      active = false;
    };
  }, [
    projectId,
    monthStart,
    monthEnd,
  ]);


  /*
  |--------------------------------------------------------------------------
  | LOAD PROJECT TASKS
  |--------------------------------------------------------------------------
  */

  const loadTasks =
    useCallback(
      async () => {
        if (!projectId) {
          setTasks([]);
          return;
        }

        try {
          setTasksLoading(true);

          const response =
            await api.get(
              `/projects/${projectId}/tasks`
            );

          const loadedTasks =
            extractTasks(
              response
            )
              .map(normalizeTask)
              .filter(
                (task) =>
                  task?.id
              );

          setTasks(
            loadedTasks
          );
        } catch (err) {
          console.error(
            "Failed to load project tasks for calendar:",
            err
          );

          /*
           * Task loading should not break
           * the calendar itself.
           */
          setTasks([]);
        } finally {
          setTasksLoading(false);
        }
      },
      [projectId]
    );


  useEffect(() => {
    loadTasks();
  }, [loadTasks]);


  /*
  |--------------------------------------------------------------------------
  | NAVIGATION
  |--------------------------------------------------------------------------
  */

  function handlePreviousMonth() {
    setCurrentMonth(
      (current) =>
        new Date(
          current.getFullYear(),
          current.getMonth() - 1,
          1
        )
    );
  }


  function handleNextMonth() {
    setCurrentMonth(
      (current) =>
        new Date(
          current.getFullYear(),
          current.getMonth() + 1,
          1
        )
    );
  }


  function handleToday() {
    setCurrentMonth(
      getMonthStart(
        new Date()
      )
    );
  }


  /*
  |--------------------------------------------------------------------------
  | EVENT ACTIONS
  |--------------------------------------------------------------------------
  */

  function handleCreateEvent(
    date = null
  ) {
    setSelectedEvent(null);
    setEditingEvent(null);
    setFormOpen(true);
  }


  function handleOpenEvent(
    event
  ) {
    setSelectedEvent(
      event
    );
  }


  function handleEditEvent() {
    if (!selectedEvent) {
      return;
    }

    setEditingEvent(
      selectedEvent
    );

    setSelectedEvent(null);
    setFormOpen(true);
  }


  function handleCloseForm() {
    setFormOpen(false);
    setEditingEvent(null);
  }


  async function handleSavedEvent() {
    setFormOpen(false);
    setEditingEvent(null);

    await loadEvents({
      silent: true,
    });
  }


  async function handleDeleteEvent() {
    if (
      !selectedEvent?.id ||
      deletingEvent
    ) {
      return;
    }

    const confirmed =
      window.confirm(
        `Delete "${selectedEvent.title}"? This action cannot be undone.`
      );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingEvent(true);
      setError("");

      await api.delete(
        `/calendar/events/${selectedEvent.id}`
      );

      setSelectedEvent(null);

      await loadEvents({
        silent: true,
      });
    } catch (err) {
      console.error(
        "Failed to delete project calendar event:",
        err
      );

      setError(
        err?.response?.data
          ?.message ||
          err?.response?.data
            ?.error ||
          err?.message ||
          "Unable to delete calendar event."
      );
    } finally {
      setDeletingEvent(false);
    }
  }


  function handleDayMore(
    date,
    dateEvents
  ) {
    setDayEvents({
      date,
      events: dateEvents,
    });
  }


  function handleSelectDayEvent(
    event
  ) {
    setDayEvents(null);
    setSelectedEvent(event);
  }


  /*
  |--------------------------------------------------------------------------
  | LOADING
  |--------------------------------------------------------------------------
  */

  if (loading) {
    return (
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 bg-gradient-to-br from-green-50 via-white to-white p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-green-100">
                  <CalendarDays
                    size={21}
                    className={project.finished_image_url ? "text-green-100" : "text-green-700"}
                  />
                </div>

                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Project Calendar
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Schedule project milestones, inspections, deadlines and activities.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex min-h-[360px] items-center justify-center p-8 text-center">
          <div>
            <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-green-600" />

            <p className="font-semibold text-slate-800">
              Loading project calendar...
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Retrieving project events.
            </p>
          </div>
        </div>
      </section>
    );
  }


  /*
  |--------------------------------------------------------------------------
  | RENDER
  |--------------------------------------------------------------------------
  */

  return (
    <>
      <section
        id="project-calendar"
        className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
      >

        {/* HEADER */}

        <div className="border-b border-slate-200 bg-gradient-to-br from-green-50 via-white to-white p-6 sm:p-8">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">

            <div className="flex min-w-0 items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-green-100">
                <CalendarDays
                  size={23}
                  className="text-green-700"
                />
              </div>

              <div className="min-w-0">
                <h2 className="text-xl font-bold text-slate-900">
                  Project Calendar
                </h2>

                <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                  Schedule milestones, deadlines, inspections, site visits and project activities.
                </p>

                {projectName && (
                  <p className="mt-2 text-xs font-semibold text-green-700">
                    {projectName}
                  </p>
                )}
              </div>
            </div>


            <div className="flex flex-wrap gap-2">

              <button
                type="button"
                onClick={() =>
                  loadEvents({
                    silent: true,
                  })
                }
                disabled={refreshing}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-green-200 hover:bg-green-50 hover:text-green-700 disabled:cursor-not-allowed disabled:opacity-60"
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
                  handleCreateEvent()
                }
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700"
              >
                <Plus size={17} />

                New Event
              </button>

            </div>

          </div>
        </div>


        {/* ERROR */}

        {error && (
          <div className="border-b border-red-200 bg-red-50 px-5 py-4 sm:px-6">
            <div className="flex items-start gap-3">
              <AlertTriangle
                size={18}
                className="mt-0.5 shrink-0 text-red-600"
              />

              <div className="min-w-0">
                <p className="text-sm font-semibold text-red-900">
                  Calendar warning
                </p>

                <p className="mt-1 text-sm text-red-700">
                  {error}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setError("")
                }
                aria-label="Dismiss calendar warning"
                className="ml-auto rounded-lg p-1 text-red-400 hover:bg-red-100 hover:text-red-700"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        )}


        {/* FILTERS */}

        <div className="border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">

            <div className="flex flex-col gap-3 sm:flex-row">

              <DropdownSelect
                value={filters.eventType}
                onChange={(event) =>
                  setFilters(
                    (current) => ({
                      ...current,
                      eventType:
                        event.target.value,
                    })
                  )
                }
                aria-label="Filter by event type"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-100"
              >
                <option value="all">
                  All Event Types
                </option>

                {CALENDAR_EVENT_TYPES.map(
                  (type) => (
                    <option
                      key={type.value}
                      value={type.value}
                    >
                      {type.label}
                    </option>
                  )
                )}
              </DropdownSelect>


              <DropdownSelect
                value={filters.status}
                onChange={(event) =>
                  setFilters(
                    (current) => ({
                      ...current,
                      status:
                        event.target.value,
                    })
                  )
                }
                aria-label="Filter by event status"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-100"
              >
                <option value="all">
                  All Statuses
                </option>

                {CALENDAR_STATUSES.map(
                  (status) => (
                    <option
                      key={status.value}
                      value={status.value}
                    >
                      {status.label}
                    </option>
                  )
                )}
              </DropdownSelect>

            </div>


            <p className="text-sm text-slate-500">
              {filteredEvents.length} event
              {filteredEvents.length === 1
                ? ""
                : "s"} this month
            </p>

          </div>
        </div>


        {/* CALENDAR TOOLBAR */}

        <div className="border-b border-slate-200 p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={
                  handlePreviousMonth
                }
                aria-label="Previous month"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-green-200 hover:bg-green-50 hover:text-green-700"
              >
                <ChevronLeft
                  size={18}
                />
              </button>

              <button
                type="button"
                onClick={
                  handleNextMonth
                }
                aria-label="Next month"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-green-200 hover:bg-green-50 hover:text-green-700"
              >
                <ChevronRight
                  size={18}
                />
              </button>

              <button
                type="button"
                onClick={
                  handleToday
                }
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-green-200 hover:bg-green-50 hover:text-green-700"
              >
                Today
              </button>
            </div>


            <h3 className="text-center text-lg font-bold text-slate-900 sm:text-right">
              {currentMonth.toLocaleDateString(
                "en-NG",
                {
                  month: "long",
                  year: "numeric",
                }
              )}
            </h3>

          </div>
        </div>


        {/* CALENDAR GRID */}

        <div className="overflow-x-auto">
          <div className="min-w-[760px]">

            <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
              {[
                "Sun",
                "Mon",
                "Tue",
                "Wed",
                "Thu",
                "Fri",
                "Sat",
              ].map(
                (day) => (
                  <div
                    key={day}
                    className="px-2 py-3 text-center text-xs font-bold uppercase tracking-wide text-slate-400"
                  >
                    {day}
                  </div>
                )
              )}
            </div>


            <div className="grid grid-cols-7">
              {calendarCells.map(
                (date) => {
                  const isCurrentMonth =
                    date.getMonth() ===
                    currentMonth.getMonth();

                  const isToday =
                    isSameDay(
                      date,
                      today
                    );

                  const dateEvents =
                    filteredEvents.filter(
                      (event) =>
                        eventOccursOnDate(
                          event,
                          date
                        )
                    );

                  const visibleEvents =
                    dateEvents.slice(
                      0,
                      3
                    );

                  const remaining =
                    Math.max(
                      0,
                      dateEvents.length -
                        visibleEvents.length
                    );

                  return (
                    <div
                      key={`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`}
                      className={`min-h-[145px] border-b border-r border-slate-200 p-2 transition ${
                        isCurrentMonth
                          ? "bg-white"
                          : "bg-slate-50/70"
                      }`}
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() =>
                            handleCreateEvent(
                              date
                            )
                          }
                          aria-label={`Create event on ${date.toLocaleDateString(
                            "en-NG"
                          )}`}
                          className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition ${
                            isToday
                              ? "bg-green-600 text-white"
                              : isCurrentMonth
                              ? "text-slate-700 hover:bg-green-50 hover:text-green-700"
                              : "text-slate-300 hover:bg-slate-100 hover:text-slate-600"
                          }`}
                        >
                          {date.getDate()}
                        </button>

                        {dateEvents.length >
                          0 && (
                          <span className="text-[10px] font-semibold text-slate-400">
                            {dateEvents.length}
                          </span>
                        )}
                      </div>


                      <div className="space-y-1.5">
                        {visibleEvents.map(
                          (event) => (
                            <button
                              key={`${date.toISOString()}-${event.id}`}
                              type="button"
                              onClick={() =>
                                handleOpenEvent(
                                  event
                                )
                              }
                              className={`block w-full overflow-hidden rounded-lg border px-2 py-1.5 text-left transition hover:-translate-y-0.5 hover:shadow-sm ${getEventTypeStyle(
                                event.eventType
                              )}`}
                              title={
                                event.title
                              }
                            >
                              <div className="flex min-w-0 items-center gap-1.5">
                                {event.taskId && (
                                  <ListChecks
                                    size={11}
                                    className="shrink-0"
                                  />
                                )}

                                <span className="truncate text-[11px] font-semibold">
                                  {event.title}
                                </span>
                              </div>

                              {!event.allDay && (
                                <span className="mt-0.5 block truncate text-[10px] opacity-75">
                                  {formatTime(
                                    event.startAt
                                  )}
                                </span>
                              )}
                            </button>
                          )
                        )}


                        {remaining > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              handleDayMore(
                                date,
                                dateEvents
                              )
                            }
                            className="w-full rounded-lg px-2 py-1 text-left text-[11px] font-semibold text-green-600 transition hover:bg-green-50"
                          >
                            +{remaining} more
                          </button>
                        )}
                      </div>
                    </div>
                  );
                }
              )}
            </div>

          </div>
        </div>


        {/* UPCOMING EVENTS */}

        <div className="border-t border-slate-200 p-5 sm:p-6">
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Upcoming Project Events
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                The next scheduled activities for this project.
              </p>
            </div>

            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              {upcomingEvents.length} upcoming
            </span>
          </div>


          {upcomingEvents.length ===
          0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center">
              <CalendarDays
                size={24}
                className="mx-auto text-slate-400"
              />

              <p className="mt-3 text-sm font-semibold text-slate-600">
                No upcoming events
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Create an event to start scheduling this project.
              </p>

              <button
                type="button"
                onClick={() =>
                  handleCreateEvent()
                }
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-700"
              >
                <Plus size={15} />

                Create Event
              </button>
            </div>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {upcomingEvents.map(
                (event) => (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() =>
                      handleOpenEvent(
                        event
                      )
                    }
                    className="group flex items-start gap-4 rounded-2xl border border-slate-200 p-4 text-left transition hover:border-green-200 hover:bg-green-50/30 hover:shadow-sm"
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${getEventTypeStyle(
                        event.eventType
                      )}`}
                    >
                      <CalendarDays
                        size={17}
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">
                            {event.title}
                          </p>

                          <p className="mt-1 text-xs font-medium text-slate-500">
                            {getEventTypeLabel(
                              event.eventType
                            )}
                          </p>
                        </div>

                        {event.taskId && (
                          <span className="shrink-0 rounded-full bg-green-50 px-2 py-1 text-[10px] font-bold text-green-700">
                            Task
                          </span>
                        )}
                      </div>

                      <p className="mt-2 text-sm text-slate-600">
                        {formatEventDateTime(
                          event
                        )}
                      </p>

                      {event.location && (
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {event.location}
                        </p>
                      )}
                    </div>

                    <ArrowLeft
                      size={16}
                      className="mt-1 rotate-180 shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-green-600"
                    />
                  </button>
                )
              )}
            </div>
          )}

        </div>

      </section>


      {/* EVENT FORM */}

      {formOpen && (
        <ProjectCalendarEventForm
          projectId={projectId}
          event={editingEvent}
          tasks={tasks}
          tasksLoading={
            tasksLoading
          }
          onClose={
            handleCloseForm
          }
          onSaved={
            handleSavedEvent
          }
        />
      )}


      {/* EVENT DETAILS */}

      {selectedEvent && (
        <ProjectCalendarEventDetails
          event={
            selectedEvent
          }
          onClose={() =>
            setSelectedEvent(null)
          }
          onEdit={
            handleEditEvent
          }
          onDelete={
            handleDeleteEvent
          }
          deleting={
            deletingEvent
          }
        />
      )}


      {/* DAY EVENTS */}

      {dayEvents && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(mouseEvent) => {
            if (
              mouseEvent.target ===
              mouseEvent.currentTarget
            ) {
              setDayEvents(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-calendar-day-events"
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 p-5">
              <div>
                <h2
                  id="project-calendar-day-events"
                  className="font-bold text-slate-900"
                >
                  {dayEvents.date.toLocaleDateString(
                    "en-NG",
                    {
                      weekday:
                        "long",
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    }
                  )}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {dayEvents.events.length} scheduled event
                  {dayEvents.events.length ===
                  1
                    ? ""
                    : "s"}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setDayEvents(null)
                }
                aria-label="Close day events"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="max-h-[65vh] space-y-2 overflow-y-auto p-5">
              {dayEvents.events.map(
                (event) => (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() =>
                      handleSelectDayEvent(
                        event
                      )
                    }
                    className="flex w-full items-start gap-3 rounded-2xl border border-slate-200 p-4 text-left transition hover:border-green-200 hover:bg-green-50/40"
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${getEventTypeStyle(
                        event.eventType
                      )}`}
                    >
                      <CalendarDays
                        size={16}
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">
                        {event.title}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {event.allDay
                          ? "All day"
                          : formatTime(
                              event.startAt
                            )}

                        {" • "}

                        {getEventTypeLabel(
                          event.eventType
                        )}
                      </p>

                      {event.taskId && (
                        <p className="mt-1 text-xs font-semibold text-green-600">
                          {event.taskTitle ||
                            "Linked task"}
                        </p>
                      )}
                    </div>
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}


/*
|--------------------------------------------------------------------------
| PROJECT REPORTS
|--------------------------------------------------------------------------
*/

function ProjectReports({
  projectId,
}) {
  const [
    activeReport,
    setActiveReport,
  ] = useState("summary");

  const [
    summaryReport,
    setSummaryReport,
  ] = useState(null);

  const [
    financialReport,
    setFinancialReport,
  ] = useState(null);

  const [
    taskReport,
    setTaskReport,
  ] = useState(null);

  const [
    teamReport,
    setTeamReport,
  ] = useState(null);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState("");

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);


  const loadReports =
    useCallback(
      async ({
        silent = false,
      } = {}) => {
        if (!projectId) {
          return;
        }

        try {
          if (silent) {
            setRefreshing(true);
          } else {
            setLoading(true);
          }

          setError("");

          const [
            summaryResponse,
            financialResponse,
            taskResponse,
            teamResponse,
          ] = await Promise.all([
            api.get(
              `/projects/${projectId}/reports/summary`
            ),

            api.get(
              `/projects/${projectId}/reports/financial`
            ),

            api.get(
              `/projects/${projectId}/reports/tasks`
            ),

            api.get(
              `/projects/${projectId}/reports/team`
            ),
          ]);

          setSummaryReport(
            getApiData(
              summaryResponse
            )
          );

          setFinancialReport(
            getApiData(
              financialResponse
            )
          );

          setTaskReport(
            getApiData(
              taskResponse
            )
          );

          setTeamReport(
            getApiData(
              teamResponse
            )
          );
        } catch (err) {
          console.error(
            "Failed to load project reports:",
            err
          );

          setError(
            getReportErrorMessage(
              err,
              "Unable to load project reports."
            )
          );
        } finally {
          setLoading(false);
          setRefreshing(false);
        }
      },
      [projectId]
    );


  useEffect(() => {
    loadReports();
  }, [loadReports]);


  const reportTabs = [
    {
      id: "summary",
      label: "Summary",
      icon: BarChart3,
    },
    {
      id: "financial",
      label: "Financial",
      icon: DollarSign,
    },
    {
      id: "tasks",
      label: "Tasks",
      icon: ListChecks,
    },
    {
      id: "team",
      label: "Team",
      icon: Users,
    },
  ];


  if (loading) {
    return (
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="mb-4 h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-green-600" />

          <h2 className="font-semibold text-slate-800">
            Loading project reports...
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Calculating project performance and analytics.
          </p>
        </div>
      </section>
    );
  }


  if (
    error &&
    !summaryReport &&
    !financialReport &&
    !taskReport &&
    !teamReport
  ) {
    return (
      <section className="rounded-3xl border border-red-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="rounded-2xl bg-red-50 px-5 py-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-red-100">
            <AlertTriangle
              size={21}
              className="text-red-600"
            />
          </div>

          <h2 className="mt-4 font-bold text-red-900">
            Unable to load project reports
          </h2>

          <p className="mt-2 text-sm text-red-700">
            {error}
          </p>

          <button
            type="button"
            onClick={() =>
              loadReports()
            }
            className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            <RefreshCw size={16} />

            Try Again
          </button>
        </div>
      </section>
    );
  }


  function renderSummaryReport() {
    const report =
      summaryReport;

    if (!report) {
      return (
        <ReportEmptyState />
      );
    }

    const summary =
      report.summary || {};

    const tasks =
      report.tasks || {};

    const expenses =
      report.expenses || {};

    return (
      <div className="space-y-6">

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <ReportMetric
            icon={TrendingUp}
            label="Task Progress"
            value={formatPercentage(
              summary.taskProgress
            )}
            description="Average task progress"
          />

          <ReportMetric
            icon={CircleDollarSign}
            label="Budget Used"
            value={formatPercentage(
              summary.budgetUtilization
            )}
            description={`${formatBudget(
              summary.spent
            )} spent`}
          />

          <ReportMetric
            icon={Users}
            label="Team Members"
            value={
              summary.teamMembers ??
              0
            }
            description="Assigned to project"
          />

          <ReportMetric
            icon={AlertTriangle}
            label="Overdue Tasks"
            value={
              tasks.overdue ?? 0
            }
            description="Incomplete overdue tasks"
          />
        </div>


        <div className="grid gap-6 lg:grid-cols-2">

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50">
                <WalletCards
                  size={19}
                  className="text-green-600"
                />
              </div>

              <div>
                <h3 className="font-bold text-slate-900">
                  Financial Overview
                </h3>

                <p className="text-sm text-slate-500">
                  Current project financial position
                </p>
              </div>
            </div>


            <div className="grid gap-3 sm:grid-cols-3">
              <ReportMetric
                icon={WalletCards}
                label="Budget"
                value={formatBudget(
                  summary.budget
                )}
              />

              <ReportMetric
                icon={DollarSign}
                label="Spent"
                value={formatBudget(
                  summary.spent
                )}
              />

              <ReportMetric
                icon={TrendingUp}
                label="Remaining"
                value={formatBudget(
                  summary.remaining
                )}
              />
            </div>


            <div className="mt-5">
              <ReportProgressBar
                value={
                  summary.budgetUtilization
                }
                label="Budget utilization"
                rightLabel={formatPercentage(
                  summary.budgetUtilization
                )}
              />
            </div>
          </div>


          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50">
                <ListChecks
                  size={19}
                  className="text-green-600"
                />
              </div>

              <div>
                <h3 className="font-bold text-slate-900">
                  Task Overview
                </h3>

                <p className="text-sm text-slate-500">
                  Current task distribution
                </p>
              </div>
            </div>


            <div className="grid gap-3 sm:grid-cols-2">
              <ReportMetric
                icon={ListChecks}
                label="Total Tasks"
                value={
                  tasks.total ?? 0
                }
              />

              <ReportMetric
                icon={CheckCircle2}
                label="Completed"
                value={
                  tasks.completed ??
                  0
                }
              />

              <ReportMetric
                icon={Clock3}
                label="In Progress"
                value={
                  tasks.inProgress ??
                  0
                }
              />

              <ReportMetric
                icon={AlertTriangle}
                label="Blocked"
                value={
                  tasks.blocked ?? 0
                }
              />
            </div>


            <div className="mt-5">
              <ReportProgressBar
                value={
                  summary.taskProgress
                }
                label="Average task progress"
                rightLabel={formatPercentage(
                  summary.taskProgress
                )}
              />
            </div>
          </div>

        </div>


        <div className="grid gap-4 sm:grid-cols-2">
          <ReportMetric
            icon={FileText}
            label="Expenses Recorded"
            value={
              expenses.count ?? 0
            }
            description={`Total: ${formatBudget(
              expenses.total
            )}`}
          />

          <ReportMetric
            icon={CalendarDays}
            label="Upcoming Events"
            value={
              summary.upcomingEvents ??
              0
            }
            description="Scheduled project events"
          />
        </div>

      </div>
    );
  }


  function renderFinancialReport() {
    const report =
      financialReport;

    if (!report) {
      return (
        <ReportEmptyState />
      );
    }

    const summary =
      report.summary || {};

    const categories =
      Array.isArray(
        report.categories
      )
        ? report.categories
        : [];

    const monthly =
      Array.isArray(
        report.monthly
      )
        ? report.monthly
        : [];

    return (
      <div className="space-y-6">

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <ReportMetric
            icon={WalletCards}
            label="Budget"
            value={formatBudget(
              summary.budget
            )}
          />

          <ReportMetric
            icon={DollarSign}
            label="Total Spent"
            value={formatBudget(
              summary.totalSpent
            )}
          />

          <ReportMetric
            icon={TrendingUp}
            label="Remaining"
            value={formatBudget(
              summary.remainingBudget
            )}
          />

          <ReportMetric
            icon={BarChart3}
            label="Utilization"
            value={formatPercentage(
              summary.budgetUtilization
            )}
          />
        </div>


        <div className="grid gap-6 lg:grid-cols-2">

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-5">
              <h3 className="font-bold text-slate-900">
                Expense Categories
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                How project spending is distributed.
              </p>
            </div>


            {categories.length ===
            0 ? (
              <ReportEmptyState
                message="No expenses have been recorded for this project."
              />
            ) : (
              <div className="space-y-5">
                {categories.map(
                  (item) => (
                    <div
                      key={
                        item.category
                      }
                    >
                      <div className="mb-2 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {item.category}
                          </p>

                          <p className="text-xs text-slate-500">
                            {item.expenseCount ??
                              0}{" "}
                            expense
                            {item.expenseCount ===
                            1
                              ? ""
                              : "s"}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-sm font-bold text-slate-900">
                            {formatBudget(
                              item.totalAmount
                            )}
                          </p>

                          <p className="text-xs text-slate-500">
                            {formatPercentage(
                              item.percentage
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-green-600"
                          style={{
                            width: `${getProgress(
                              item.percentage
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  )
                )}
              </div>
            )}
          </div>


          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-5">
              <h3 className="font-bold text-slate-900">
                Expense Statistics
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                High-level spending information.
              </p>
            </div>


            <div className="space-y-3">
              <ReportMetric
                icon={FileText}
                label="Expense Count"
                value={
                  summary.expenseCount ??
                  0
                }
              />

              <ReportMetric
                icon={DollarSign}
                label="Average Expense"
                value={formatBudget(
                  summary.averageExpense
                )}
              />

              <ReportMetric
                icon={TrendingUp}
                label="Largest Expense"
                value={formatBudget(
                  summary.largestExpense
                )}
              />
            </div>
          </div>

        </div>


        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-5">
            <h3 className="font-bold text-slate-900">
              Monthly Spending
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Expense activity grouped by month.
            </p>
          </div>


          {monthly.length === 0 ? (
            <ReportEmptyState
              message="No monthly expense data is available."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px]">
                <thead>
                  <tr className="border-b border-slate-200 text-left">
                    <th className="px-3 py-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Month
                    </th>

                    <th className="px-3 py-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Expenses
                    </th>

                    <th className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Amount
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {monthly.map(
                    (
                      item,
                      index
                    ) => (
                      <tr
                        key={`${item.month}-${index}`}
                        className="border-b border-slate-100 last:border-0"
                      >
                        <td className="px-3 py-4 text-sm font-medium text-slate-800">
                          {formatReportMonth(
                            item.month
                          )}
                        </td>

                        <td className="px-3 py-4 text-sm text-slate-600">
                          {item.expenseCount ??
                            0}
                        </td>

                        <td className="px-3 py-4 text-right text-sm font-semibold text-slate-900">
                          {formatBudget(
                            item.totalAmount
                          )}
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    );
  }


  function renderTaskReport() {
    const report =
      taskReport;

    if (!report) {
      return (
        <ReportEmptyState />
      );
    }

    const summary =
      report.summary || {};

    const statuses =
      report.statuses || {};

    const priorities =
      Array.isArray(
        report.priorities
      )
        ? report.priorities
        : [];

    const progress =
      report.progress || {};

    const statusRows = [
      {
        label: "To Do",
        value:
          statuses.todo ?? 0,
      },
      {
        label: "In Progress",
        value:
          statuses.inProgress ??
          0,
      },
      {
        label: "Blocked",
        value:
          statuses.blocked ?? 0,
      },
      {
        label: "Completed",
        value:
          statuses.completed ??
          0,
      },
      {
        label: "Cancelled",
        value:
          statuses.cancelled ??
          0,
      },
    ];

    return (
      <div className="space-y-6">

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <ReportMetric
            icon={ListChecks}
            label="Total Tasks"
            value={
              summary.totalTasks ??
              0
            }
          />

          <ReportMetric
            icon={CheckCircle2}
            label="Completion Rate"
            value={formatPercentage(
              summary.completionRate
            )}
          />

          <ReportMetric
            icon={TrendingUp}
            label="Average Progress"
            value={formatPercentage(
              summary.averageProgress
            )}
          />

          <ReportMetric
            icon={AlertTriangle}
            label="Overdue"
            value={
              summary.overdueTasks ??
              0
            }
          />
        </div>


        <div className="grid gap-6 lg:grid-cols-2">

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-5">
              <h3 className="font-bold text-slate-900">
                Task Status
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Current distribution of project tasks.
              </p>
            </div>

            <div className="space-y-4">
              {statusRows.map(
                (item) => {
                  const percentage =
                    calculateTaskPercentage(
                      item.value,
                      summary.totalTasks
                    );

                  return (
                    <div
                      key={
                        item.label
                      }
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-sm font-medium text-slate-700">
                          {item.label}
                        </span>

                        <span className="text-sm font-semibold text-slate-800">
                          {item.value}
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-green-600"
                          style={{
                            width: `${percentage}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>


          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-5">
              <h3 className="font-bold text-slate-900">
                Task Priority
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Distribution of tasks by priority.
              </p>
            </div>


            {priorities.length ===
            0 ? (
              <ReportEmptyState
                message="No task priority data is available."
              />
            ) : (
              <div className="space-y-4">
                {priorities.map(
                  (item) => (
                    <div
                      key={
                        item.priority
                      }
                    >
                      <div className="mb-2 flex items-center justify-between gap-4">
                        <span className="text-sm font-semibold capitalize text-slate-800">
                          {String(
                            item.priority ||
                              "unknown"
                          ).replace(
                            /_/g,
                            " "
                          )}
                        </span>

                        <div className="text-right">
                          <span className="text-sm font-bold text-slate-900">
                            {item.count ??
                              0}
                          </span>

                          <span className="ml-2 text-xs text-slate-500">
                            {formatPercentage(
                              item.percentage
                            )}
                          </span>
                        </div>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-green-600"
                          style={{
                            width: `${getProgress(
                              item.percentage
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  )
                )}
              </div>
            )}
          </div>

        </div>


        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-5">
            <h3 className="font-bold text-slate-900">
              Progress Analysis
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Task progress across the project.
            </p>
          </div>


          <div className="grid gap-4 sm:grid-cols-3">
            <ReportMetric
              icon={TrendingUp}
              label="Average"
              value={formatPercentage(
                progress.average
              )}
            />

            <ReportMetric
              icon={BarChart3}
              label="Minimum"
              value={formatPercentage(
                progress.minimum
              )}
            />

            <ReportMetric
              icon={CheckCircle2}
              label="Maximum"
              value={formatPercentage(
                progress.maximum
              )}
            />
          </div>


          <div className="mt-5">
            <ReportProgressBar
              value={
                summary.averageProgress
              }
              label="Overall average task progress"
              rightLabel={formatPercentage(
                summary.averageProgress
              )}
            />
          </div>
        </div>

      </div>
    );
  }


  function renderTeamReport() {
    const report =
      teamReport;

    if (!report) {
      return (
        <ReportEmptyState />
      );
    }

    const summary =
      report.summary || {};

    const members =
      Array.isArray(
        report.members
      )
        ? report.members
        : [];

    return (
      <div className="space-y-6">

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <ReportMetric
            icon={Users}
            label="Team Members"
            value={
              summary.totalMembers ??
              0
            }
          />

          <ReportMetric
            icon={ListChecks}
            label="Assigned Tasks"
            value={
              summary.assignedTasks ??
              0
            }
          />

          <ReportMetric
            icon={CheckCircle2}
            label="Completed Tasks"
            value={
              summary.completedAssignedTasks ??
              0
            }
          />

          <ReportMetric
            icon={UserCheck}
            label="Completion Rate"
            value={formatPercentage(
              summary.overallCompletionRate
            )}
          />
        </div>


        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-5">
            <h3 className="font-bold text-slate-900">
              Team Performance
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Task performance for project members.
            </p>
          </div>


          {members.length ===
          0 ? (
            <ReportEmptyState
              message="No team members are assigned to this project."
            />
          ) : (
            <div className="space-y-4">
              {members.map(
                (member) => {
                  const tasks =
                    member.tasks ||
                    {};

                  return (
                    <div
                      key={
                        member.projectMemberId
                      }
                      className="rounded-2xl border border-slate-200 p-4"
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

                        <div className="flex min-w-0 items-center gap-3">
                          {member.avatarUrl ? (
                            <img
                              src={
                                member.avatarUrl
                              }
                              alt={getFullName(
                                member
                              )}
                              className="h-11 w-11 rounded-full object-cover"
                            />
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-green-100 text-sm font-bold text-green-700">
                              {getFullName(
                                member
                              )
                                .split(
                                  " "
                                )
                                .map(
                                  (
                                    part
                                  ) =>
                                    part[0]
                                )
                                .join("")
                                .slice(
                                  0,
                                  2
                                )
                                .toUpperCase()}
                            </div>
                          )}

                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">
                              {getFullName(
                                member
                              )}
                            </p>

                            <p className="truncate text-xs text-slate-500">
                              {member.role ||
                                "Project member"}
                              {member.email
                                ? ` • ${member.email}`
                                : ""}
                            </p>
                          </div>
                        </div>


                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[480px]">
                          <div>
                            <p className="text-xs text-slate-400">
                              Assigned
                            </p>

                            <p className="mt-1 font-bold text-slate-800">
                              {tasks.total ??
                                0}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-400">
                              Completed
                            </p>

                            <p className="mt-1 font-bold text-slate-800">
                              {tasks.completed ??
                                0}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-400">
                              Progress
                            </p>

                            <p className="mt-1 font-bold text-slate-800">
                              {formatPercentage(
                                tasks.averageProgress
                              )}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-400">
                              Completion
                            </p>

                            <p className="mt-1 font-bold text-green-600">
                              {formatPercentage(
                                tasks.completionRate
                              )}
                            </p>
                          </div>
                        </div>

                      </div>


                      <div className="mt-4">
                        <ReportProgressBar
                          value={
                            tasks.completionRate
                          }
                          label="Task completion"
                          rightLabel={formatPercentage(
                            tasks.completionRate
                          )}
                        />
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          )}
        </div>

      </div>
    );
  }


  function renderActiveReport() {
    if (
      activeReport ===
      "financial"
    ) {
      return renderFinancialReport();
    }

    if (
      activeReport ===
      "tasks"
    ) {
      return renderTaskReport();
    }

    if (
      activeReport ===
      "team"
    ) {
      return renderTeamReport();
    }

    return renderSummaryReport();
  }


  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">

      <div className="border-b border-slate-200 bg-gradient-to-br from-green-50 via-white to-white p-6 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">

          <div className="flex min-w-0 items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-green-100">
              <BarChart3
                size={23}
                className="text-green-700"
              />
            </div>

            <div className="min-w-0">
              <h2 className="text-xl font-bold text-slate-900">
                Project Reports
              </h2>

              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                Real-time performance, financial, task and team analytics for this project.
              </p>

              {summaryReport?.generatedAt && (
                <p className="mt-2 text-xs text-slate-400">
                  Last generated{" "}
                  {formatDate(
                    summaryReport.generatedAt
                  )}
                </p>
              )}
            </div>
          </div>


          <button
            type="button"
            onClick={() =>
              loadReports({
                silent: true,
              })
            }
            disabled={refreshing}
            className="inline-flex w-fit items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-green-200 hover:bg-green-50 hover:text-green-700 disabled:cursor-not-allowed disabled:opacity-60"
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

        </div>
      </div>


      <div className="border-b border-slate-200 px-4 py-3 sm:px-6">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {reportTabs.map(
            (tab) => {
              const Icon =
                tab.icon;

              const isActive =
                activeReport ===
                tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() =>
                    setActiveReport(
                      tab.id
                    )
                  }
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? "bg-green-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon size={16} />

                  {tab.label}
                </button>
              );
            }
          )}
        </div>
      </div>


      <div className="p-5 sm:p-6 lg:p-8">

        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <AlertTriangle
              size={18}
              className="mt-0.5 shrink-0 text-amber-600"
            />

            <div>
              <p className="text-sm font-semibold text-amber-900">
                Report refresh warning
              </p>

              <p className="mt-1 text-sm text-amber-700">
                {error}
              </p>
            </div>
          </div>
        )}

        {renderActiveReport()}

      </div>
    </section>
  );
}


/*
|--------------------------------------------------------------------------
| PROJECT DETAILS
|--------------------------------------------------------------------------
*/

export default function ProjectDetails() {
  const navigate =
    useNavigate();

  const params =
    useParams();

  const projectId =
    params.id ||
    params.projectId;


  const {
    projects,
  } = useProjects();


  const [
    project,
    setProject,
  ] = useState(null);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState("");

  const [
    isEditModalOpen,
    setIsEditModalOpen,
  ] = useState(false);

  const [
    saving,
    setSaving,
  ] = useState(false);

  const [
    upcomingScheduleEvents,
    setUpcomingScheduleEvents,
  ] = useState([]);

  const [
    upcomingScheduleLoading,
    setUpcomingScheduleLoading,
  ] = useState(true);


  const loadProject =
    useCallback(
      async () => {
        if (!projectId) {
          setError(
            "Project ID is missing."
          );

          setLoading(false);

          return;
        }

        try {
          setLoading(true);
          setError("");

          const data =
            await getProject(
              projectId
            );

          if (!data) {
            setProject(null);

            setError(
              "Project not found."
            );

            return;
          }

          setProject(data);
        } catch (err) {
          console.error(
            "Failed to load project:",
            err
          );

          setProject(null);

          setError(
            err?.response?.data
              ?.message ||
              err?.message ||
              "Unable to retrieve project."
          );
        } finally {
          setLoading(false);
        }
      },
      [projectId]
    );


  useEffect(() => {
    loadProject();
  }, [loadProject]);


  useEffect(() => {
    if (
      !projectId ||
      !projects?.length
    ) {
      return;
    }

    const storeProject =
      projects.find(
        (item) =>
          String(item.id) ===
          String(projectId)
      );

    if (storeProject) {
      setProject(
        (current) => ({
          ...(current || {}),
          ...storeProject,
        })
      );
    }
  }, [
    projects,
    projectId,
  ]);

  useEffect(() => {
    let active = true;

    async function loadUpcomingSchedule() {
      if (!projectId) {
        setUpcomingScheduleEvents([]);
        setUpcomingScheduleLoading(false);
        return;
      }

      try {
        setUpcomingScheduleLoading(true);

        const start = new Date();
        start.setSeconds(0, 0);

        const end = new Date(start);
        end.setDate(end.getDate() + 90);
        end.setHours(23, 59, 59, 999);

        const response = await api.get(
          `/projects/${projectId}/calendar`,
          {
            params: {
              startAt: start.toISOString(),
              endAt: end.toISOString(),
            },
          }
        );

        if (!active) {
          return;
        }

        const upcoming = extractCalendarEvents(response)
          .filter(
            (event) =>
              event.status !== "cancelled" &&
              new Date(event.startAt) >= start
          )
          .sort(
            (first, second) =>
              new Date(first.startAt) -
              new Date(second.startAt)
          )
          .slice(0, 3);

        setUpcomingScheduleEvents(upcoming);
      } catch (err) {
        if (active) {
          console.error(
            "Failed to load upcoming project schedule:",
            err
          );
          setUpcomingScheduleEvents([]);
        }
      } finally {
        if (active) {
          setUpcomingScheduleLoading(false);
        }
      }
    }

    loadUpcomingSchedule();

    return () => {
      active = false;
    };
  }, [projectId]);


  const progress =
    useMemo(
      () =>
        getProgress(
          project?.progress
        ),
      [project]
    );


  const clientName =
    getClientName(
      project
    );

  const managerName =
    getManagerName(
      project
    );

  const creatorName =
    getCreatorName(
      project
    );

  const projectStatus =
    getProjectStatus(
      project
    );


  async function handleProjectUpdated(
    updatedProject
  ) {
    if (!updatedProject) {
      return;
    }

    setSaving(true);

    try {
      setProject(
        (current) => ({
          ...(current || {}),
          ...updatedProject,
        })
      );

      await loadProject();

      setIsEditModalOpen(
        false
      );
    } catch (err) {
      console.error(
        "Failed to refresh updated project:",
        err
      );

      setError(
        err?.message ||
          "Project was updated, but the latest details could not be loaded."
      );
    } finally {
      setSaving(false);
    }
  }


  function handleEdit() {
    setIsEditModalOpen(
      true
    );
  }


  function handleCloseEdit() {
    if (saving) {
      return;
    }

    setIsEditModalOpen(
      false
    );
  }


  function handleBack() {
    navigate("/projects");
  }


  function handleOpenBudget() {
    navigate(
      `/projects/${projectId}/budget`
    );
  }


  function handleOpenProgress() {
    navigate(
      `/projects/${projectId}/progress`
    );
  }


  if (loading) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={handleBack}
          className="group inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-green-200 hover:bg-green-50 hover:text-green-700"
        >
          <ArrowLeft
            size={17}
            className="transition-transform duration-200 group-hover:-translate-x-1"
          />

          Back to Projects
        </button>


        <div className="rounded-3xl border border-slate-200 bg-white px-6 py-20 text-center shadow-sm">
          <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-green-600" />

          <p className="font-semibold text-slate-800">
            Loading project...
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Retrieving project information from SiteVoxa.
          </p>
        </div>
      </div>
    );
  }


  if (
    error ||
    !project
  ) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={handleBack}
          className="group inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-green-200 hover:bg-green-50 hover:text-green-700"
        >
          <ArrowLeft
            size={17}
            className="transition-transform duration-200 group-hover:-translate-x-1"
          />

          Back to Projects
        </button>


        <div className="rounded-3xl border border-red-200 bg-red-50 px-6 py-16 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100">
            <FileText
              size={22}
              className="text-red-600"
            />
          </div>

          <h2 className="text-lg font-bold text-red-900">
            Unable to load project
          </h2>

          <p className="mt-2 text-sm text-red-700">
            {error ||
              "The requested project could not be found."}
          </p>

          <button
            type="button"
            onClick={loadProject}
            className="mt-5 rounded-2xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }


  return (
    <>
      <div className="space-y-6">

        {/* BACK + ACTIONS */}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={handleBack}
            className="group inline-flex w-fit items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-green-200 hover:bg-green-50 hover:text-green-700"
          >
            <ArrowLeft
              size={17}
              className="transition-transform duration-200 group-hover:-translate-x-1"
            />

            Back to Projects
          </button>


          <button
            type="button"
            onClick={handleEdit}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-green-700 hover:shadow-md"
          >
            <Pencil size={17} />

            Edit Project
          </button>
        </div>


        {/* PROJECT HEADER */}

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div
            className={`relative border-b border-slate-100 p-6 sm:p-8 ${project.finished_image_url ? "min-h-[260px] sm:min-h-[320px]" : "bg-gradient-to-br from-green-50 via-white to-white"}`}
            style={project.finished_image_url ? {backgroundImage:`linear-gradient(115deg, rgba(2,44,24,.94) 0%, rgba(5,90,48,.82) 42%, rgba(2,18,12,.58) 100%), url("${project.finished_image_url}")`,backgroundSize:"cover",backgroundPosition:"center"} : undefined}
          >
            <div className={`relative z-10 flex h-full flex-col gap-6 lg:flex-row lg:items-start lg:justify-between ${project.finished_image_url ? "sm:pt-12" : ""}`}>

              <div className="flex min-w-0 items-start gap-4">
                <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${project.finished_image_url ? "border border-white/20 bg-white/15 backdrop-blur-md" : "bg-green-100"}`}>
                  <ClipboardList
                    size={26}
                    className="text-green-700"
                  />
                </div>


                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className={`text-2xl font-bold tracking-tight sm:text-3xl ${project.finished_image_url ? "text-white drop-shadow-sm" : "text-slate-900"}`}>
                      {project.name ||
                        "Unnamed Project"}
                    </h1>

                    <StatusBadge
                      status={
                        projectStatus
                      }
                    />
                  </div>


                  <p className={`mt-2 text-sm ${project.finished_image_url ? "text-green-100/90" : "text-slate-500"}`}>
                    {project.projectCode ||
                      project.project_code ||
                      "Construction Project"}
                  </p>


                  {project.description && (
                    <p className={`mt-4 max-w-3xl text-sm leading-6 ${project.finished_image_url ? "text-white/80" : "text-slate-600"}`}>
                      {project.description}
                    </p>
                  )}
                </div>
              </div>


              <div className="shrink-0">
                <div className={`rounded-2xl border px-4 py-3 ${project.finished_image_url ? "border-white/20 bg-black/20 backdrop-blur-md" : "border-slate-200 bg-white"}`}>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Project ID
                  </p>

                  <p className={`mt-1 max-w-[220px] truncate font-mono text-xs ${project.finished_image_url ? "text-white/80" : "text-slate-600"}`}>
                    {project.id}
                  </p>
                </div>
              </div>

            </div>
          </div>


          <div className="p-6 sm:p-8">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Overall Project Progress
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Current completion level
                </p>
              </div>

              <span className="text-2xl font-bold text-green-600">
                {progress}%
              </span>
            </div>


            <div className="h-4 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-green-600 transition-all duration-700 ease-out"
                style={{
                  width: `${progress}%`,
                }}
              />
            </div>
          </div>
        </section>


        {/* OVERVIEW STATS */}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={CheckCircle2}
            label="Total Progress"
            value={`${progress}%`}
            description="Overall project completion"
          />

          <StatCard
            icon={WalletCards}
            label="Budget"
            value={formatBudget(
              project.budget
            )}
            description="Approved project budget"
          />

          <StatCard
            icon={CalendarDays}
            label="Start Date"
            value={formatDate(
              project.start_date ||
                project.startDate
            )}
            description="Project commencement"
          />

          <StatCard
            icon={CalendarDays}
            label="Expected Completion"
            value={formatDate(
              project.expected_end_date ||
                project.expectedEndDate
            )}
            description="Planned project finish"
          />
        </section>


        {/* PROJECT INFORMATION */}

        <section className="grid gap-6 xl:grid-cols-3">

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 xl:col-span-2">
            <div className="mb-7">
              <h2 className="text-lg font-bold text-slate-900">
                Project Information
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Core information associated with this project.
              </p>
            </div>


            <div className="grid gap-7 sm:grid-cols-2">
              <DetailItem
                icon={MapPin}
                label="Location"
                value={
                  project.location
                }
              />

              <DetailItem
                icon={Users}
                label="Client"
                value={clientName}
              />

              <DetailItem
                icon={Users}
                label="Project Manager"
                value={managerName}
              />

              <DetailItem
                icon={Users}
                label="Created By"
                value={creatorName}
              />

              <DetailItem
                icon={CalendarDays}
                label="Start Date"
                value={formatDate(
                  project.start_date ||
                    project.startDate
                )}
              />

              <DetailItem
                icon={CalendarDays}
                label="Expected End Date"
                value={formatDate(
                  project.expected_end_date ||
                    project.expectedEndDate
                )}
              />

              <DetailItem
                icon={CalendarDays}
                label="Actual End Date"
                value={formatDate(
                  project.actual_end_date ||
                    project.actualEndDate
                )}
              />

              <DetailItem
                icon={DollarSign}
                label="Budget"
                value={formatBudget(
                  project.budget
                )}
              />
            </div>
          </div>


          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-7">
              <h2 className="text-lg font-bold text-slate-900">
                Project Snapshot
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Quick status overview.
              </p>
            </div>


            <div className="space-y-5">

              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Status
                </p>

                <div className="mt-3">
                  <StatusBadge
                    status={
                      projectStatus
                    }
                  />
                </div>
              </div>


              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Project Code
                </p>

                <p className="mt-2 font-semibold text-slate-800">
                  {project.projectCode ||
                    project.project_code ||
                    "—"}
                </p>
              </div>


              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Created
                </p>

                <p className="mt-2 font-semibold text-slate-800">
                  {formatDate(
                    project.created_at ||
                      project.createdAt
                  )}
                </p>
              </div>


              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Last Updated
                </p>

                <p className="mt-2 font-semibold text-slate-800">
                  {formatDate(
                    project.updated_at ||
                      project.updatedAt
                  )}
                </p>
              </div>

            </div>
          </div>

        </section>


        {/* DESCRIPTION */}

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50">
              <FileText
                size={19}
                className="text-green-600"
              />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Project Description
              </h2>

              <p className="text-sm text-slate-500">
                Project scope and additional information.
              </p>
            </div>
          </div>


          <div className="rounded-2xl bg-slate-50 p-5">
            <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">
              {project.description ||
                "No project description has been added yet."}
            </p>
          </div>
        </section>


        {/* PROJECT TEAM */}

        <ProjectTeam
          projectId={projectId}
        />


        {/* PROJECT TASKS */}

        <TaskSection
          projectId={projectId}
        />


        {/* PROJECT DOCUMENTS */}

        <ProjectDocuments
          projectId={projectId}
        />


        {/* PROJECT CALENDAR */}

        <ProjectCalendar
          projectId={projectId}
          projectName={
            project.name ||
            "Project"
          }
          onUpcomingEventsChange={
            setUpcomingScheduleEvents
          }
        />


        {/* PROJECT REPORTS */}

        <ProjectReports
          projectId={projectId}
        />


        {/* FINANCIALS */}

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

          <button
            type="button"
            onClick={
              handleOpenBudget
            }
            className="group rounded-3xl border border-slate-200 bg-white p-6 text-left shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-green-200 hover:shadow-md"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-green-50 transition-colors group-hover:bg-green-100">
              <WalletCards
                size={21}
                className="text-green-600"
              />
            </div>

            <div className="mt-4 flex items-center justify-between gap-4">
              <h3 className="font-semibold text-slate-900">
                Budget & Expenses
              </h3>

              <ArrowLeft
                size={17}
                className="rotate-180 text-slate-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-green-600"
              />
            </div>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Track project spending, expenses, budget utilization and remaining funds.
            </p>

            <div className="mt-4 text-sm font-semibold text-green-600">
              Open Budget →
            </div>
          </button>


          <button
            type="button"
            onClick={
              handleOpenProgress
            }
            className="group rounded-3xl border border-slate-200 bg-white p-6 text-left shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-green-200 hover:shadow-md"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-green-50 transition-colors group-hover:bg-green-100">
              <TrendingUp
                size={21}
                className="text-green-600"
              />
            </div>

            <div className="mt-4 flex items-center justify-between gap-4">
              <h3 className="font-semibold text-slate-900">
                Progress Tracking
              </h3>

              <ArrowLeft
                size={17}
                className="rotate-180 text-slate-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-green-600"
              />
            </div>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Record project progress, compare planned and actual completion, and manage project milestones.
            </p>

            <div className="mt-4 text-sm font-semibold text-green-600">
              Open Progress →
            </div>
          </button>


          <button
            type="button"
            onClick={() =>
              document
                .querySelector(
                  "#project-calendar"
                )
                ?.scrollIntoView({
                  behavior:
                    "smooth",
                  block: "start",
                })
            }
            className="group rounded-3xl border border-slate-200 bg-white p-6 text-left shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-green-200 hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-green-50 transition-colors group-hover:bg-green-100">
                <CalendarDays
                  size={21}
                  className="text-green-600"
                />
              </div>

              <ArrowLeft
                size={17}
                className="mt-2 rotate-180 text-slate-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-green-600"
              />
            </div>

            <div className="mt-4">
              <h3 className="font-semibold text-slate-900">
                Project Schedule
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                View and manage milestones, deadlines, inspections, deliveries and other project events.
              </p>
            </div>

            <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 p-3">
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Upcoming
                </p>

                <span className="text-xs font-semibold text-green-600">
                  {upcomingScheduleEvents.length > 0
                    ? `${upcomingScheduleEvents.length} event${upcomingScheduleEvents.length === 1 ? "" : "s"}`
                    : upcomingScheduleLoading
                    ? "Loading..."
                    : "No events"}
                </span>
              </div>

              {upcomingScheduleLoading ? (
                <div className="space-y-2">
                  {[0, 1].map((item) => (
                    <div
                      key={item}
                      className="h-10 animate-pulse rounded-xl bg-white"
                    />
                  ))}
                </div>
              ) : upcomingScheduleEvents.length > 0 ? (
                <div className="space-y-2">
                  {upcomingScheduleEvents.map((event) => (
                    <div
                      key={event.id}
                      className="flex items-center gap-3 rounded-xl bg-white px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-800">
                          {event.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          {formatEventDateTime(event)}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-full border px-2 py-1 text-[10px] font-semibold ${getEventTypeStyle(
                          event.eventType
                        )}`}
                      >
                        {getEventTypeLabel(
                          event.eventType
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  No upcoming events have been scheduled.
                </p>
              )}
            </div>

            <div className="mt-4 text-sm font-semibold text-green-600">
              Open Schedule →
            </div>
          </button>

        </section>

      </div>


      {/* EDIT PROJECT */}

      <CreateProjectModal
        open={isEditModalOpen}
        onClose={
          handleCloseEdit
        }
        editingProject={
          project
        }
        onProjectUpdated={
          handleProjectUpdated
        }
      />
    </>
  );
}
