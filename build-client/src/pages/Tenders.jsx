import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Banknote,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  FileText,
  Loader2,
  MapPin,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Trophy,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import DropdownSelect from "@/components/ui/DropdownSelect";
import {

  changeTenderStatus,
  createTender,
  deleteTender,
  getTenderActivities,
  getTenderById,
  getTenders,
  getTenderSummary,
  updateTender,
} from "../services/tenderService";


/*
|--------------------------------------------------------------------------
| CONSTANTS
|--------------------------------------------------------------------------
*/

const STATUS_OPTIONS = [
  "draft",
  "reviewing",
  "preparing",
  "submitted",
  "won",
  "lost",
  "cancelled",
];

const PRIORITY_OPTIONS = [
  "low",
  "normal",
  "high",
  "urgent",
];

const EMPTY_FORM = {
  tenderNumber: "",
  title: "",
  clientName: "",
  contactName: "",
  contactEmail: "",
  contactPhone: "",
  location: "",
  description: "",
  estimatedValue: "",
  bidAmount: "",
  issueDate: "",
  deadline: "",
  status: "draft",
  priority: "normal",
  requirements: "",
  submissionMethod: "",
  submissionReference: "",
  notes: "",
};


/*
|--------------------------------------------------------------------------
| HELPERS
|--------------------------------------------------------------------------
*/

function money(value) {
  const number = Number(value || 0);

  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(number);
}


function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}


function formatDateTime(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}


function statusLabel(value) {
  if (!value) {
    return "Unknown";
  }

  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}


function statusClasses(status) {
  switch (status) {
    case "won":
      return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-300";

    case "submitted":
      return "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/70 dark:bg-blue-950/40 dark:text-blue-300";

    case "reviewing":
      return "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900/70 dark:bg-violet-950/40 dark:text-violet-300";

    case "preparing":
      return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-300";

    case "lost":
      return "border-red-200 bg-red-50 text-red-700 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-300";

    case "cancelled":
      return "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300";

    default:
      return "border-border bg-muted text-muted-foreground";
  }
}


function priorityClasses(priority) {
  switch (priority) {
    case "urgent":
      return "bg-red-500/10 text-red-600 dark:text-red-400";

    case "high":
      return "bg-orange-500/10 text-orange-600 dark:text-orange-400";

    case "low":
      return "bg-slate-500/10 text-slate-500";

    default:
      return "bg-blue-500/10 text-blue-600 dark:text-blue-400";
  }
}


function isDeadlineNear(deadline) {
  if (!deadline) {
    return false;
  }

  const date = new Date(deadline);

  if (Number.isNaN(date.getTime())) {
    return false;
  }

  const difference =
    date.getTime() - Date.now();

  return (
    difference >= 0 &&
    difference <= 7 * 24 * 60 * 60 * 1000
  );
}


function toInputDate(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toISOString().slice(0, 10);
}


function toInputDateTime(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const offset =
    date.getTimezoneOffset();

  const local =
    new Date(
      date.getTime() -
        offset * 60 * 1000
    );

  return local
    .toISOString()
    .slice(0, 16);
}


function tenderToForm(tender) {
  return {
    tenderNumber:
      tender?.tender_number || "",

    title:
      tender?.title || "",

    clientName:
      tender?.client_name ||
      tender?.linked_client_name ||
      "",

    contactName:
      tender?.contact_name || "",

    contactEmail:
      tender?.contact_email || "",

    contactPhone:
      tender?.contact_phone || "",

    location:
      tender?.location || "",

    description:
      tender?.description || "",

    estimatedValue:
      tender?.estimated_value ?? "",

    bidAmount:
      tender?.bid_amount ?? "",

    issueDate:
      toInputDate(
        tender?.issue_date
      ),

    deadline:
      toInputDateTime(
        tender?.deadline
      ),

    status:
      tender?.status || "draft",

    priority:
      tender?.priority || "normal",

    requirements:
      tender?.requirements || "",

    submissionMethod:
      tender?.submission_method || "",

    submissionReference:
      tender?.submission_reference || "",

    notes:
      tender?.notes || "",
  };
}


/*
|--------------------------------------------------------------------------
| SMALL COMPONENTS
|--------------------------------------------------------------------------
*/

function StatusBadge({ status }) {
  return (
    <span
      className={[
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold",
        statusClasses(status),
      ].join(" ")}
    >
      {statusLabel(status)}
    </span>
  );
}


function PriorityBadge({ priority }) {
  return (
    <span
      className={[
        "inline-flex rounded-full px-2 py-1 text-[11px] font-bold uppercase tracking-wide",
        priorityClasses(priority),
      ].join(" ")}
    >
      {priority || "normal"}
    </span>
  );
}


function SummaryCard({
  icon: Icon,
  label,
  value,
  helper,
}) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            {label}
          </p>

          <p className="mt-2 text-2xl font-bold tracking-tight">
            {value}
          </p>

          {helper ? (
            <p className="mt-1 text-xs text-muted-foreground">
              {helper}
            </p>
          ) : null}
        </div>

        <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-600 dark:text-emerald-400">
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}


function EmptyState({ onCreate }) {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center px-6 text-center">
      <div className="rounded-2xl bg-emerald-500/10 p-4 text-emerald-600">
        <FileText size={30} />
      </div>

      <h3 className="mt-4 text-lg font-bold">
        No tenders found
      </h3>

      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        Track tender opportunities, bid values,
        deadlines, submissions and outcomes from
        one workspace.
      </p>

      <button
        type="button"
        onClick={onCreate}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
      >
        <Plus size={17} />
        Create tender
      </button>
    </div>
  );
}


/*
|--------------------------------------------------------------------------
| MODAL
|--------------------------------------------------------------------------
*/

function TenderModal({
  open,
  mode,
  form,
  setForm,
  saving,
  onClose,
  onSubmit,
}) {
  if (!open) {
    return null;
  }

  function change(event) {
    const {
      name,
      value,
    } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Close tender form"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      <div className="relative z-10 flex h-[96dvh] max-h-[96dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl border border-border bg-background shadow-2xl sm:h-auto sm:max-h-[92vh] sm:rounded-3xl">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-6 sm:py-4">
          <div>
            <h2 className="text-lg font-bold sm:text-xl">
              {mode === "edit"
                ? "Edit tender"
                : "New tender"}
            </h2>

            <p className="mt-1 max-w-[260px] text-xs leading-5 text-muted-foreground sm:max-w-none sm:text-sm">
              {mode === "edit"
                ? "Update tender and bid information."
                : "Add a tender to the SiteVoxa pipeline."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <X size={19} />
          </button>
        </div>

        <form
          onSubmit={onSubmit}
          className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain"
        >
          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:gap-5 sm:p-6">
            <Field
              label="Tender title"
              required
            >
              <input
                name="title"
                value={form.title}
                onChange={change}
                required
                placeholder="Construction of office complex"
                className={inputClass}
              />
            </Field>

            <Field label="Tender number">
              <input
                name="tenderNumber"
                value={form.tenderNumber}
                onChange={change}
                placeholder="TND-2026-001"
                className={inputClass}
              />
            </Field>

            <Field label="Client">
              <input
                name="clientName"
                value={form.clientName}
                onChange={change}
                placeholder="Client or organisation"
                className={inputClass}
              />
            </Field>

            <Field label="Location">
              <input
                name="location"
                value={form.location}
                onChange={change}
                placeholder="Abuja, Nigeria"
                className={inputClass}
              />
            </Field>

            <Field label="Contact name">
              <input
                name="contactName"
                value={form.contactName}
                onChange={change}
                placeholder="Contact person"
                className={inputClass}
              />
            </Field>

            <Field label="Contact email">
              <input
                type="email"
                name="contactEmail"
                value={form.contactEmail}
                onChange={change}
                placeholder="contact@example.com"
                className={inputClass}
              />
            </Field>

            <Field label="Contact phone">
              <input
                name="contactPhone"
                value={form.contactPhone}
                onChange={change}
                placeholder="+234..."
                className={inputClass}
              />
            </Field>

            <Field label="Priority">
              <DropdownSelect
                name="priority"
                value={form.priority}
                onChange={change}
                className={inputClass}
              >
                {PRIORITY_OPTIONS.map(
                  (priority) => (
                    <option
                      key={priority}
                      value={priority}
                    >
                      {statusLabel(priority)}
                    </option>
                  )
                )}
              </DropdownSelect>
            </Field>

            <Field label="Estimated value">
              <input
                type="number"
                min="0"
                step="0.01"
                name="estimatedValue"
                value={form.estimatedValue}
                onChange={change}
                placeholder="0"
                className={inputClass}
              />
            </Field>

            <Field label="Bid amount">
              <input
                type="number"
                min="0"
                step="0.01"
                name="bidAmount"
                value={form.bidAmount}
                onChange={change}
                placeholder="0"
                className={inputClass}
              />
            </Field>

            <Field label="Issue date">
              <input
                type="date"
                name="issueDate"
                value={form.issueDate}
                onChange={change}
                className={inputClass}
              />
            </Field>

            <Field label="Submission deadline">
              <input
                type="datetime-local"
                name="deadline"
                value={form.deadline}
                onChange={change}
                className={inputClass}
              />
            </Field>

            <Field label="Status">
              <DropdownSelect
                name="status"
                value={form.status}
                onChange={change}
                className={inputClass}
              >
                {STATUS_OPTIONS.map(
                  (status) => (
                    <option
                      key={status}
                      value={status}
                    >
                      {statusLabel(status)}
                    </option>
                  )
                )}
              </DropdownSelect>
            </Field>

            <Field label="Submission method">
              <input
                name="submissionMethod"
                value={form.submissionMethod}
                onChange={change}
                placeholder="Portal, email, physical..."
                className={inputClass}
              />
            </Field>

            <Field
              label="Submission reference"
              full
            >
              <input
                name="submissionReference"
                value={form.submissionReference}
                onChange={change}
                placeholder="Submission receipt or reference"
                className={inputClass}
              />
            </Field>

            <Field
              label="Description"
              full
            >
              <textarea
                name="description"
                value={form.description}
                onChange={change}
                rows={4}
                placeholder="Tender scope and description..."
                className={textareaClass}
              />
            </Field>

            <Field
              label="Requirements"
              full
            >
              <textarea
                name="requirements"
                value={form.requirements}
                onChange={change}
                rows={4}
                placeholder="Tender requirements, qualifications and deliverables..."
                className={textareaClass}
              />
            </Field>

            <Field
              label="Notes"
              full
            >
              <textarea
                name="notes"
                value={form.notes}
                onChange={change}
                rows={3}
                placeholder="Internal notes..."
                className={textareaClass}
              />
            </Field>
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border bg-muted/20 px-4 py-3.5 sm:flex-row sm:justify-end sm:px-6 sm:py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-10 w-full rounded-xl border border-border px-4 py-2.5 text-sm font-semibold transition hover:bg-muted disabled:opacity-50 sm:w-auto"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {saving ? (
                <Loader2
                  size={17}
                  className="animate-spin"
                />
              ) : mode === "edit" ? (
                <Pencil size={16} />
              ) : (
                <Plus size={17} />
              )}

              {saving
                ? "Saving..."
                : mode === "edit"
                  ? "Save changes"
                  : "Create tender"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


function Field({
  label,
  required = false,
  full = false,
  children,
}) {
  return (
    <label
      className={
        full
          ? "sm:col-span-2"
          : ""
      }
    >
      <span className="mb-2 block text-sm font-semibold">
        {label}

        {required ? (
          <span className="ml-1 text-red-500">
            *
          </span>
        ) : null}
      </span>

      {children}
    </label>
  );
}


const inputClass =
  "h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none transition placeholder:text-muted-foreground/60 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15";

const textareaClass =
  "w-full resize-y rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none transition placeholder:text-muted-foreground/60 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15";


/*
|--------------------------------------------------------------------------
| DETAILS PANEL
|--------------------------------------------------------------------------
*/

function TenderDetails({
  tender,
  activities,
  loading,
  onClose,
  onEdit,
  onStatus,
  onDelete,
}) {
  if (!tender) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[90] bg-black/40 backdrop-blur-[2px]">
      <button
        type="button"
        aria-label="Close tender details"
        onClick={onClose}
        className="absolute inset-0"
      />

      <aside className="absolute inset-y-0 right-0 z-10 flex w-full max-w-2xl flex-col border-l border-border bg-background shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-5 sm:px-6">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <StatusBadge
                status={tender.status}
              />

              <PriorityBadge
                priority={tender.priority}
              />
            </div>

            <h2 className="truncate text-xl font-bold sm:text-2xl">
              {tender.title}
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              {tender.tender_number ||
                "No tender number"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-xl border border-border p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <X size={19} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="space-y-6 p-5 sm:p-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <DetailCard
                icon={Building2}
                label="Client"
                value={
                  tender.linked_client_name ||
                  tender.client_name ||
                  "—"
                }
              />

              <DetailCard
                icon={MapPin}
                label="Location"
                value={tender.location || "—"}
              />

              <DetailCard
                icon={CircleDollarSign}
                label="Estimated value"
                value={money(
                  tender.estimated_value
                )}
              />

              <DetailCard
                icon={Banknote}
                label="Bid amount"
                value={
                  tender.bid_amount === null ||
                  tender.bid_amount === undefined
                    ? "—"
                    : money(tender.bid_amount)
                }
              />

              <DetailCard
                icon={CalendarDays}
                label="Deadline"
                value={formatDateTime(
                  tender.deadline
                )}
              />

              <DetailCard
                icon={Clock3}
                label="Created"
                value={formatDate(
                  tender.created_at
                )}
              />
            </div>

            {tender.description ? (
              <DetailSection
                title="Description"
                value={tender.description}
              />
            ) : null}

            {tender.requirements ? (
              <DetailSection
                title="Requirements"
                value={tender.requirements}
              />
            ) : null}

            {(tender.contact_name ||
              tender.contact_email ||
              tender.contact_phone) ? (
              <div>
                <h3 className="text-sm font-bold">
                  Contact
                </h3>

                <div className="mt-3 rounded-2xl border border-border bg-card p-4 text-sm">
                  {tender.contact_name ? (
                    <p className="font-semibold">
                      {tender.contact_name}
                    </p>
                  ) : null}

                  {tender.contact_email ? (
                    <p className="mt-1 text-muted-foreground">
                      {tender.contact_email}
                    </p>
                  ) : null}

                  {tender.contact_phone ? (
                    <p className="mt-1 text-muted-foreground">
                      {tender.contact_phone}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}

            <div>
              <h3 className="text-sm font-bold">
                Workflow
              </h3>

              <div className="mt-3 flex flex-wrap gap-2">
                {tender.status !==
                  "reviewing" ? (
                  <StatusButton
                    onClick={() =>
                      onStatus("reviewing")
                    }
                  >
                    Review
                  </StatusButton>
                ) : null}

                {tender.status !==
                  "preparing" ? (
                  <StatusButton
                    onClick={() =>
                      onStatus("preparing")
                    }
                  >
                    Prepare
                  </StatusButton>
                ) : null}

                {tender.status !==
                  "submitted" ? (
                  <StatusButton
                    onClick={() =>
                      onStatus("submitted")
                    }
                    icon={Send}
                  >
                    Submit
                  </StatusButton>
                ) : null}

                {tender.status !== "won" ? (
                  <StatusButton
                    onClick={() =>
                      onStatus("won")
                    }
                    icon={Trophy}
                  >
                    Won
                  </StatusButton>
                ) : null}

                {tender.status !== "lost" ? (
                  <StatusButton
                    onClick={() =>
                      onStatus("lost")
                    }
                    icon={XCircle}
                  >
                    Lost
                  </StatusButton>
                ) : null}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold">
                Activity
              </h3>

              <div className="mt-3 space-y-3">
                {loading ? (
                  <div className="flex items-center gap-2 rounded-xl border border-border p-4 text-sm text-muted-foreground">
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                    Loading activity...
                  </div>
                ) : activities.length ? (
                  activities.map(
                    (activity) => (
                      <div
                        key={activity.id}
                        className="rounded-xl border border-border bg-card p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-sm font-medium">
                            {activity.message}
                          </p>

                          <span className="shrink-0 text-[11px] text-muted-foreground">
                            {formatDateTime(
                              activity.created_at
                            )}
                          </span>
                        </div>

                        {activity.user_name ? (
                          <p className="mt-2 text-xs text-muted-foreground">
                            {activity.user_name}
                          </p>
                        ) : null}
                      </div>
                    )
                  )
                ) : (
                  <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                    No activity recorded yet.
                  </p>
                )}
              </div>
            </div>

            {tender.notes ? (
              <DetailSection
                title="Notes"
                value={tender.notes}
              />
            ) : null}
          </div>
        </div>

        <div className="flex gap-3 border-t border-border bg-background p-4 sm:px-6">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold transition hover:bg-muted"
          >
            <Pencil size={16} />
            Edit
          </button>

          <button
            type="button"
            onClick={onDelete}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950/30"
          >
            <Trash2 size={16} />
            Delete
          </button>
        </div>
      </aside>
    </div>
  );
}


function DetailCard({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon size={16} />

        <span className="text-xs font-semibold uppercase tracking-wide">
          {label}
        </span>
      </div>

      <p className="mt-3 break-words text-sm font-semibold">
        {value}
      </p>
    </div>
  );
}


function DetailSection({
  title,
  value,
}) {
  return (
    <div>
      <h3 className="text-sm font-bold">
        {title}
      </h3>

      <div className="mt-3 whitespace-pre-wrap rounded-2xl border border-border bg-card p-4 text-sm leading-6 text-muted-foreground">
        {value}
      </div>
    </div>
  );
}


function StatusButton({
  children,
  onClick,
  icon: Icon,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold transition hover:bg-muted"
    >
      {Icon ? <Icon size={14} /> : null}
      {children}
    </button>
  );
}


/*
|--------------------------------------------------------------------------
| MAIN PAGE
|--------------------------------------------------------------------------
*/

export default function Tenders() {
  const [tenders, setTenders] =
    useState([]);

  const [summary, setSummary] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [search, setSearch] =
    useState("");

  const [statusFilter, setStatusFilter] =
    useState("all");

  const [priorityFilter, setPriorityFilter] =
    useState("all");

  const [modalOpen, setModalOpen] =
    useState(false);

  const [modalMode, setModalMode] =
    useState("create");

  const [form, setForm] =
    useState(EMPTY_FORM);

  const [saving, setSaving] =
    useState(false);

  const [selectedTender, setSelectedTender] =
    useState(null);

  const [activities, setActivities] =
    useState([]);

  const [
    loadingActivities,
    setLoadingActivities,
  ] = useState(false);


  /*
  |--------------------------------------------------------------------------
  | LOAD DATA
  |--------------------------------------------------------------------------
  */

  const loadData = useCallback(
    async ({
      silent = false,
    } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const [
          tenderData,
          summaryData,
        ] = await Promise.all([
          getTenders({
            limit: 100,
          }),

          getTenderSummary(),
        ]);

        setTenders(
          Array.isArray(tenderData)
            ? tenderData
            : []
        );

        setSummary(
          summaryData || null
        );
      } catch (error) {
        console.error(
          "Failed to load tenders:",
          error
        );

        toast.error(
          error?.response?.data?.message ||
            "Unable to load tenders."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );


  useEffect(() => {
    loadData();
  }, [loadData]);


  /*
  |--------------------------------------------------------------------------
  | FILTERED DATA
  |--------------------------------------------------------------------------
  */

  const filteredTenders =
    useMemo(() => {
      const query =
        search.trim().toLowerCase();

      return tenders.filter(
        (tender) => {
          if (
            statusFilter !== "all" &&
            tender.status !== statusFilter
          ) {
            return false;
          }

          if (
            priorityFilter !== "all" &&
            tender.priority !== priorityFilter
          ) {
            return false;
          }

          if (!query) {
            return true;
          }

          const searchable = [
            tender.title,
            tender.tender_number,
            tender.client_name,
            tender.linked_client_name,
            tender.location,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

          return searchable.includes(
            query
          );
        }
      );
    }, [
      tenders,
      search,
      statusFilter,
      priorityFilter,
    ]);


  /*
  |--------------------------------------------------------------------------
  | MODAL ACTIONS
  |--------------------------------------------------------------------------
  */

  function openCreate() {
    setModalMode("create");
    setForm({
      ...EMPTY_FORM,
    });
    setModalOpen(true);
  }


  function openEdit(tender) {
    setModalMode("edit");
    setForm(
      tenderToForm(tender)
    );
    setModalOpen(true);
  }


  function closeModal() {
    if (saving) {
      return;
    }

    setModalOpen(false);
  }


  async function handleSubmit(
    event
  ) {
    event.preventDefault();

    if (!form.title.trim()) {
      toast.error(
        "Tender title is required."
      );

      return;
    }

    const payload = {
      tenderNumber:
        form.tenderNumber || null,

      title:
        form.title.trim(),

      clientName:
        form.clientName || null,

      contactName:
        form.contactName || null,

      contactEmail:
        form.contactEmail || null,

      contactPhone:
        form.contactPhone || null,

      location:
        form.location || null,

      description:
        form.description || null,

      estimatedValue:
        form.estimatedValue === ""
          ? 0
          : Number(
              form.estimatedValue
            ),

      bidAmount:
        form.bidAmount === ""
          ? null
          : Number(form.bidAmount),

      issueDate:
        form.issueDate || null,

      deadline:
        form.deadline
          ? new Date(
              form.deadline
            ).toISOString()
          : null,

      status:
        form.status,

      priority:
        form.priority,

      requirements:
        form.requirements || null,

      submissionMethod:
        form.submissionMethod ||
        null,

      submissionReference:
        form.submissionReference ||
        null,

      notes:
        form.notes || null,
    };

    setSaving(true);

    try {
      let saved;

      if (
        modalMode === "edit" &&
        selectedTender?.id
      ) {
        saved =
          await updateTender(
            selectedTender.id,
            payload
          );

        toast.success(
          "Tender updated."
        );
      } else {
        saved =
          await createTender(
            payload
          );

        toast.success(
          "Tender created."
        );
      }

      setModalOpen(false);

      await loadData({
        silent: true,
      });

      if (
        modalMode === "edit" &&
        saved?.id
      ) {
        await openTender(saved.id);
      }
    } catch (error) {
      console.error(
        "Failed to save tender:",
        error
      );

      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to save tender."
      );
    } finally {
      setSaving(false);
    }
  }


  /*
  |--------------------------------------------------------------------------
  | DETAILS
  |--------------------------------------------------------------------------
  */

  async function openTender(
    tenderId
  ) {
    try {
      const tender =
        await getTenderById(
          tenderId
        );

      setSelectedTender(tender);
      setActivities([]);
      setLoadingActivities(true);

      try {
        const activityData =
          await getTenderActivities(
            tenderId
          );

        setActivities(
          Array.isArray(activityData)
            ? activityData
            : []
        );
      } catch (error) {
        console.error(
          "Failed to load tender activity:",
          error
        );

        setActivities([]);
      } finally {
        setLoadingActivities(false);
      }
    } catch (error) {
      console.error(
        "Failed to load tender:",
        error
      );

      toast.error(
        error?.response?.data?.message ||
          "Unable to load tender."
      );
    }
  }


  /*
  |--------------------------------------------------------------------------
  | STATUS
  |--------------------------------------------------------------------------
  */

  async function handleStatus(
    status
  ) {
    if (!selectedTender?.id) {
      return;
    }

    let lossReason;

    if (status === "lost") {
      lossReason =
        window.prompt(
          "Why was this tender lost?"
        );

      if (
        !lossReason ||
        !lossReason.trim()
      ) {
        return;
      }
    }

    try {
      await changeTenderStatus(
        selectedTender.id,
        {
          status,
          lossReason:
            lossReason || undefined,
        }
      );

      toast.success(
        `Tender marked as ${statusLabel(
          status
        )}.`
      );

      await loadData({
        silent: true,
      });

      await openTender(
        selectedTender.id
      );
    } catch (error) {
      console.error(
        "Failed to update tender status:",
        error
      );

      toast.error(
        error?.response?.data?.message ||
          "Unable to update tender status."
      );
    }
  }


  /*
  |--------------------------------------------------------------------------
  | DELETE
  |--------------------------------------------------------------------------
  */

  async function handleDelete() {
    if (!selectedTender?.id) {
      return;
    }

    const confirmed =
      window.confirm(
        `Delete "${selectedTender.title}"? This action cannot be undone.`
      );

    if (!confirmed) {
      return;
    }

    try {
      await deleteTender(
        selectedTender.id
      );

      toast.success(
        "Tender deleted."
      );

      setSelectedTender(null);
      setActivities([]);

      await loadData({
        silent: true,
      });
    } catch (error) {
      console.error(
        "Failed to delete tender:",
        error
      );

      toast.error(
        error?.response?.data?.message ||
          "Unable to delete tender."
      );
    }
  }


  /*
  |--------------------------------------------------------------------------
  | RENDER
  |--------------------------------------------------------------------------
  */

  return (
    <div className="min-h-full bg-background">
      <div className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        {/* HEADER */}

        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
              SiteVoxa CRM
            </p>

            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              CRM & Tenders
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Manage construction tender
              opportunities, bid preparation,
              submission deadlines and outcomes.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                loadData({
                  silent: true,
                })
              }
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-3 py-2.5 text-sm font-semibold transition hover:bg-muted disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={
                  refreshing
                    ? "animate-spin"
                    : ""
                }
              />

              <span className="hidden sm:inline">
                Refresh
              </span>
            </button>

            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              <Plus size={17} />
              New tender
            </button>
          </div>
        </div>


        {/* SUMMARY */}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            icon={FileText}
            label="Total tenders"
            value={
              summary?.total_tenders ??
              tenders.length
            }
            helper="All tender records"
          />

          <SummaryCard
            icon={Clock3}
            label="Active"
            value={
              summary?.active_tenders ??
              0
            }
            helper="Draft, review & preparation"
          />

          <SummaryCard
            icon={Send}
            label="Submitted"
            value={
              summary?.submitted_tenders ??
              0
            }
            helper="Awaiting decision"
          />

          <SummaryCard
            icon={Trophy}
            label="Won value"
            value={money(
              summary?.won_bid_value
            )}
            helper={`${summary?.won_tenders ?? 0} won tender(s)`}
          />
        </div>


        {/* FILTERS */}

        <div className="mt-6 rounded-2xl border border-border/70 bg-card p-4 shadow-sm">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_180px_180px]">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value
                  )
                }
                placeholder="Search tenders, clients, numbers or locations..."
                className="h-11 w-full rounded-xl border border-border bg-background pl-10 pr-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15"
              />
            </div>

            <DropdownSelect
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(
                  event.target.value
                )
              }
              className={inputClass}
            >
              <option value="all">
                All statuses
              </option>

              {STATUS_OPTIONS.map(
                (status) => (
                  <option
                    key={status}
                    value={status}
                  >
                    {statusLabel(status)}
                  </option>
                )
              )}
            </DropdownSelect>

            <DropdownSelect
              value={priorityFilter}
              onChange={(event) =>
                setPriorityFilter(
                  event.target.value
                )
              }
              className={inputClass}
            >
              <option value="all">
                All priorities
              </option>

              {PRIORITY_OPTIONS.map(
                (priority) => (
                  <option
                    key={priority}
                    value={priority}
                  >
                    {statusLabel(priority)}
                  </option>
                )
              )}
            </DropdownSelect>
          </div>
        </div>


        {/* CONTENT */}

        <div className="mt-5 overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm">
          {loading ? (
            <div className="flex min-h-[360px] items-center justify-center">
              <div className="text-center">
                <Loader2 className="mx-auto h-7 w-7 animate-spin text-emerald-600" />

                <p className="mt-3 text-sm text-muted-foreground">
                  Loading tender pipeline...
                </p>
              </div>
            </div>
          ) : !filteredTenders.length ? (
            <EmptyState
              onCreate={openCreate}
            />
          ) : (
            <>
              {/* DESKTOP TABLE */}

              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full">
                  <thead className="border-b border-border bg-muted/30">
                    <tr className="text-left text-xs font-bold uppercase tracking-wide text-muted-foreground">
                      <th className="px-5 py-4">
                        Tender
                      </th>

                      <th className="px-5 py-4">
                        Client
                      </th>

                      <th className="px-5 py-4">
                        Deadline
                      </th>

                      <th className="px-5 py-4">
                        Bid value
                      </th>

                      <th className="px-5 py-4">
                        Status
                      </th>

                      <th className="px-5 py-4">
                        Priority
                      </th>

                      <th className="w-14 px-5 py-4" />
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-border">
                    {filteredTenders.map(
                      (tender) => (
                        <tr
                          key={tender.id}
                          onClick={() =>
                            openTender(
                              tender.id
                            )
                          }
                          className="cursor-pointer transition hover:bg-muted/40"
                        >
                          <td className="px-5 py-4">
                            <div className="max-w-xs">
                              <p className="truncate text-sm font-semibold">
                                {tender.title}
                              </p>

                              <p className="mt-1 text-xs text-muted-foreground">
                                {tender.tender_number ||
                                  "No reference"}
                              </p>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <p className="max-w-[220px] truncate text-sm">
                              {tender.linked_client_name ||
                                tender.client_name ||
                                "—"}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2 text-sm">
                              {isDeadlineNear(
                                tender.deadline
                              ) ? (
                                <AlertTriangle
                                  size={15}
                                  className="text-amber-500"
                                />
                              ) : (
                                <CalendarDays
                                  size={15}
                                  className="text-muted-foreground"
                                />
                              )}

                              {formatDate(
                                tender.deadline
                              )}
                            </div>
                          </td>

                          <td className="px-5 py-4 text-sm font-semibold">
                            {tender.bid_amount !==
                              null &&
                            tender.bid_amount !==
                              undefined
                              ? money(
                                  tender.bid_amount
                                )
                              : money(
                                  tender.estimated_value
                                )}
                          </td>

                          <td className="px-5 py-4">
                            <StatusBadge
                              status={
                                tender.status
                              }
                            />
                          </td>

                          <td className="px-5 py-4">
                            <PriorityBadge
                              priority={
                                tender.priority
                              }
                            />
                          </td>

                          <td className="px-5 py-4">
                            <ChevronRight
                              size={18}
                              className="text-muted-foreground"
                            />
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>


              {/* MOBILE CARDS */}

              <div className="divide-y divide-border lg:hidden">
                {filteredTenders.map(
                  (tender) => (
                    <button
                      type="button"
                      key={tender.id}
                      onClick={() =>
                        openTender(
                          tender.id
                        )
                      }
                      className="w-full p-4 text-left transition hover:bg-muted/40 sm:p-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold">
                            {tender.title}
                          </p>

                          <p className="mt-1 truncate text-xs text-muted-foreground">
                            {tender.tender_number ||
                              "No tender number"}
                          </p>
                        </div>

                        <ChevronRight
                          size={18}
                          className="mt-1 shrink-0 text-muted-foreground"
                        />
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <StatusBadge
                          status={
                            tender.status
                          }
                        />

                        <PriorityBadge
                          priority={
                            tender.priority
                          }
                        />
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <p className="text-xs text-muted-foreground">
                            Client
                          </p>

                          <p className="mt-1 truncate font-medium">
                            {tender.linked_client_name ||
                              tender.client_name ||
                              "—"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-muted-foreground">
                            Bid value
                          </p>

                          <p className="mt-1 truncate font-medium">
                            {tender.bid_amount !==
                              null &&
                            tender.bid_amount !==
                              undefined
                              ? money(
                                  tender.bid_amount
                                )
                              : money(
                                  tender.estimated_value
                                )}
                          </p>
                        </div>
                      </div>

                      <div
                        className={[
                          "mt-4 flex items-center gap-2 text-xs",
                          isDeadlineNear(
                            tender.deadline
                          )
                            ? "font-semibold text-amber-600"
                            : "text-muted-foreground",
                        ].join(" ")}
                      >
                        <CalendarDays
                          size={14}
                        />

                        Deadline{" "}
                        {formatDate(
                          tender.deadline
                        )}
                      </div>
                    </button>
                  )
                )}
              </div>
            </>
          )}
        </div>


        {/* PIPELINE FOOTER */}

        {!loading &&
        filteredTenders.length ? (
          <div className="mt-4 flex flex-col gap-2 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>
              Showing{" "}
              {filteredTenders.length} of{" "}
              {tenders.length} tender(s)
            </p>

            <p>
              Estimated pipeline:{" "}
              <span className="font-semibold text-foreground">
                {money(
                  summary?.total_estimated_value
                )}
              </span>
            </p>
          </div>
        ) : null}
      </div>


      {/* CREATE / EDIT */}

      <TenderModal
        open={modalOpen}
        mode={modalMode}
        form={form}
        setForm={setForm}
        saving={saving}
        onClose={closeModal}
        onSubmit={handleSubmit}
      />


      {/* DETAILS */}

      <TenderDetails
        tender={selectedTender}
        activities={activities}
        loading={loadingActivities}
        onClose={() => {
          setSelectedTender(null);
          setActivities([]);
        }}
        onEdit={() =>
          openEdit(
            selectedTender
          )
        }
        onStatus={
          handleStatus
        }
        onDelete={
          handleDelete
        }
      />
    </div>
  );
}