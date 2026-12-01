import DropdownSelect from "@/components/ui/DropdownSelect";
import {
  BriefcaseBusiness,
  CheckCircle2,
  ChevronDown,
  Edit3,
  Loader2,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  createWorker,
  deleteWorker,
  getAvailableWorkerMembers,
  getWorkerSummary,
  getWorkers,
  updateWorker,
} from "@/services/workerService";
import { createCompanyMember } from "@/services/projectMemberService";


const STATUS_OPTIONS = [
  {
    value: "all",
    label: "All statuses",
  },
  {
    value: "active",
    label: "Active",
  },
  {
    value: "inactive",
    label: "Inactive",
  },
  {
    value: "on_leave",
    label: "On leave",
  },
];


const AVAILABILITY_OPTIONS = [
  {
    value: "all",
    label: "All availability",
  },
  {
    value: "available",
    label: "Available",
  },
  {
    value: "assigned",
    label: "Assigned",
  },
  {
    value: "unavailable",
    label: "Unavailable",
  },
];


function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}


function getWorkerName(worker) {
  const name = [
    worker?.first_name,
    worker?.last_name,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return name || "Unnamed worker";
}


function getInitials(worker) {
  const name = getWorkerName(worker);
  const parts = name.split(/\s+/);

  if (parts.length === 1) {
    return parts[0]
      .slice(0, 2)
      .toUpperCase();
  }

  return (
    parts[0].charAt(0) +
    parts[parts.length - 1].charAt(0)
  ).toUpperCase();
}


function getStatusClasses(status) {
  switch (status) {
    case "active":
      return "bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-400 dark:ring-emerald-900/50";

    case "inactive":
      return "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700";

    case "on_leave":
      return "bg-amber-50 text-amber-700 ring-amber-100 dark:bg-amber-950/60 dark:text-amber-400 dark:ring-amber-900/50";

    default:
      return "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700";
  }
}


function getAvailabilityClasses(availability) {
  switch (availability) {
    case "available":
      return "bg-green-50 text-green-700 dark:bg-green-950/60 dark:text-green-400";

    case "assigned":
      return "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400";

    case "unavailable":
      return "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";

    default:
      return "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";
  }
}


function humanize(value) {
  if (!value) {
    return "—";
  }

  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}


/* =========================================================
   SUMMARY CARD
========================================================= */

function SummaryCard({
  icon: Icon,
  label,
  value,
  description,
}) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {label}
          </p>

          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {value}
          </p>

          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            {description}
          </p>
        </div>

        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-50 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}


/* =========================================================
   WORKER MODAL
========================================================= */

function WorkerModal({
  open,
  worker,
  availableMembers,
  saving,
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(worker);

  const [
    firstName,
    setFirstName,
  ] = useState("");

  const [
    lastName,
    setLastName,
  ] = useState("");

  const [
    email,
    setEmail,
  ] = useState("");

  const [
    phone,
    setPhone,
  ] = useState("");

  const [
    trade,
    setTrade,
  ] = useState("");

  const [
    employmentStatus,
    setEmploymentStatus,
  ] = useState("active");

  const [
    availability,
    setAvailability,
  ] = useState("available");

  const [
    hireDate,
    setHireDate,
  ] = useState("");

  const [
    notes,
    setNotes,
  ] = useState("");

  const [
    error,
    setError,
  ] = useState("");

  useEffect(() => {
    if (!open) {
      return;
    }

    setError("");

    setFirstName(worker?.first_name || "");
    setLastName(worker?.last_name || "");
    setEmail(worker?.email || "");
    setPhone(worker?.phone || "");

    setTrade(
      worker?.trade || ""
    );

    setEmploymentStatus(
      worker?.employment_status || "active"
    );

    setAvailability(
      worker?.availability || "available"
    );

    setHireDate(
      worker?.hire_date
        ? String(worker.hire_date).slice(0, 10)
        : ""
    );

    setNotes(
      worker?.notes || ""
    );
  }, [
    open,
    worker,
  ]);

  if (!open) {
    return null;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");

    if (!isEditing && !firstName.trim()) {
      setError("First name is required.");
      return;
    }

    if (!isEditing && !lastName.trim()) {
      setError("Last name is required.");
      return;
    }

    if (!isEditing && !email.trim()) {
      setError("Email is required.");
      return;
    }

    if (!trade.trim()) {
      setError(
        "Worker trade is required."
      );

      return;
    }

    try {
      await onSubmit({
        ...(isEditing ? {} : {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          phone: phone.trim() || null,
        }),
        trade: trade.trim(),

        employmentStatus,

        availability,

        hireDate: hireDate || null,

        notes: notes.trim() || null,
      });
    } catch (submitError) {
      setError(
        submitError?.response?.data?.message ||
          submitError?.message ||
          "Unable to save worker."
      );
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-slate-950/50 p-3 backdrop-blur-sm sm:p-4"
      onMouseDown={(event) => {
        if (
          event.target ===
          event.currentTarget
        ) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:max-h-[calc(100dvh-2rem)] sm:rounded-3xl">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 dark:border-slate-800 sm:px-6 sm:py-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-green-50 text-green-700 dark:bg-green-950/60 dark:text-green-400">
              <UserRound size={20} />
            </div>

            <div>
              <h2 className="truncate font-bold text-slate-900 dark:text-slate-100">
                {isEditing
                  ? "Edit Worker"
                  : "Add Worker"}
              </h2>

              <p className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400 sm:text-sm">
                {isEditing
                  ? "Update workforce information."
                  : "Add a workforce profile to your company."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-6"
        >
          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          {!isEditing && (
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/20">
              <div className="mb-4">
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">Worker account</p>
                <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">Enter the worker's details. SiteVoxa will create their worker account and email them a secure invitation to set their password.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <input value={firstName} onChange={e=>setFirstName(e.target.value)} placeholder="First name" disabled={saving} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-green-500 focus:ring-4 focus:ring-green-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" />
                <input value={lastName} onChange={e=>setLastName(e.target.value)} placeholder="Last name" disabled={saving} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-green-500 focus:ring-4 focus:ring-green-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" />
                <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address" disabled={saving} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-green-500 focus:ring-4 focus:ring-green-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:col-span-2" />
                <input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Phone number (optional)" disabled={saving} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-green-500 focus:ring-4 focus:ring-green-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:col-span-2" />
              </div>
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Trade / specialty
              </label>

              <input
                value={trade}
                onChange={(event) =>
                  setTrade(
                    event.target.value
                  )
                }
                placeholder="e.g. Electrician"
                disabled={saving}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-600"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Employment status
              </label>

              <DropdownSelect
                value={employmentStatus}
                onChange={(event) =>
                  setEmploymentStatus(
                    event.target.value
                  )
                }
                disabled={saving}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="active">
                  Active
                </option>

                <option value="inactive">
                  Inactive
                </option>

                <option value="on_leave">
                  On leave
                </option>
              </DropdownSelect>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Availability
              </label>

              <DropdownSelect
                value={availability}
                onChange={(event) =>
                  setAvailability(
                    event.target.value
                  )
                }
                disabled={saving}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="available">
                  Available
                </option>

                <option value="assigned">
                  Assigned
                </option>

                <option value="unavailable">
                  Unavailable
                </option>
              </DropdownSelect>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Hire date
              </label>

              <input
                type="date"
                value={hireDate}
                onChange={(event) =>
                  setHireDate(
                    event.target.value
                  )
                }
                disabled={saving}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
              Notes
            </label>

            <textarea
              value={notes}
              onChange={(event) =>
                setNotes(
                  event.target.value
                )
              }
              rows={4}
              placeholder="Optional worker notes..."
              disabled={saving}
              className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-600"
            />
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="w-full rounded-2xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 sm:w-auto"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-green-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {saving && (
                <Loader2
                  size={17}
                  className="animate-spin"
                />
              )}

              {isEditing
                ? "Save changes"
                : "Add worker"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


/* =========================================================
   WORKERS PAGE
========================================================= */

export default function Workers() {
  const [
    workers,
    setWorkers,
  ] = useState([]);

  const [
    summary,
    setSummary,
  ] = useState({
    totalWorkers: 0,
    activeWorkers: 0,
    inactiveWorkers: 0,
    workersOnLeave: 0,
    availableWorkers: 0,
    assignedWorkers: 0,
    unavailableWorkers: 0,
  });

  const [
    availableMembers,
    setAvailableMembers,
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
    saving,
    setSaving,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  const [
    search,
    setSearch,
  ] = useState("");

  const [
    status,
    setStatus,
  ] = useState("all");

  const [
    availability,
    setAvailability,
  ] = useState("all");

  const [
    trade,
    setTrade,
  ] = useState("all");

  const [
    modalOpen,
    setModalOpen,
  ] = useState(false);

  const [
    editingWorker,
    setEditingWorker,
  ] = useState(null);

  const [
    openMenuId,
    setOpenMenuId,
  ] = useState(null);


  const loadWorkers =
    useCallback(
      async ({
        silent = false,
      } = {}) => {
        try {
          if (silent) {
            setRefreshing(true);
          } else {
            setLoading(true);
          }

          setError("");

          const [
            workerData,
            summaryData,
          ] = await Promise.all([
            getWorkers({
              search,
              trade,
              status,
              availability,
            }),

            getWorkerSummary(),
          ]);

          setWorkers(
            Array.isArray(workerData)
              ? workerData
              : []
          );

          setSummary(
            summaryData || {}
          );
        } catch (loadError) {
          console.error(
            "Failed to load workers:",
            loadError
          );

          setError(
            loadError?.response?.data?.message ||
              loadError?.message ||
              "Unable to load workers."
          );
        } finally {
          setLoading(false);
          setRefreshing(false);
        }
      },
      [
        search,
        trade,
        status,
        availability,
      ]
    );


  const loadAvailableMembers =
    useCallback(
      async () => {
        try {
          const data =
            await getAvailableWorkerMembers();

          setAvailableMembers(
            Array.isArray(data)
              ? data
              : []
          );
        } catch (memberError) {
          console.error(
            "Failed to load available members:",
            memberError
          );
        }
      },
      []
    );


  useEffect(() => {
    const timeout =
      window.setTimeout(() => {
        loadWorkers();
      }, 250);

    return () =>
      window.clearTimeout(
        timeout
      );
  }, [
    loadWorkers,
  ]);


  const trades =
    useMemo(() => {
      const values =
        workers
          .map(
            (worker) =>
              worker?.trade
          )
          .filter(Boolean);

      return [
        ...new Set(values),
      ].sort(
        (a, b) =>
          String(a).localeCompare(
            String(b)
          )
      );
    }, [
      workers,
    ]);


  async function handleOpenCreate() {
    setEditingWorker(null);
    setModalOpen(true);
  }


  function handleOpenEdit(worker) {
    setOpenMenuId(null);
    setEditingWorker(worker);
    setModalOpen(true);
  }


  function handleCloseModal() {
    if (saving) {
      return;
    }

    setModalOpen(false);
    setEditingWorker(null);
  }


  async function handleSubmit(payload) {
    setSaving(true);

    try {
      if (editingWorker) {
        const updated =
          await updateWorker(
            editingWorker.id,
            payload
          );

        setWorkers(
          (current) =>
            current.map(
              (worker) =>
                worker.id ===
                editingWorker.id
                  ? {
                      ...worker,
                      ...updated,
                    }
                  : worker
            )
        );
      } else {
        const {
          firstName,
          lastName,
          email,
          phone,
          ...workerPayload
        } = payload;

        const member =
          await createCompanyMember({
            firstName,
            lastName,
            email,
            phone,
            role: "worker",
          });

        const companyMemberId =
          member?.company_member_id ||
          member?.id;

        if (!companyMemberId) {
          throw new Error(
            "The worker account was created, but no company member ID was returned."
          );
        }

        const created =
          await createWorker({
            ...workerPayload,
            companyMemberId,
          });

        setWorkers(
          (current) => [
            created,
            ...current,
          ]
        );

        if (
          member?.invitationEmailSent === false
        ) {
          setError(
            "Worker added, but the invitation email could not be sent. You can retry the invitation from the company members directory."
          );
        }
      }

      setModalOpen(false);
      setEditingWorker(null);

      await loadWorkers({
        silent: true,
      });

      await loadAvailableMembers();
    } finally {
      setSaving(false);
    }
  }


  async function handleDelete(worker) {
    setOpenMenuId(null);

    const confirmed =
      window.confirm(
        `Remove ${getWorkerName(
          worker
        )} from the Workers directory?`
      );

    if (!confirmed) {
      return;
    }

    try {
      setError("");

      await deleteWorker(
        worker.id
      );

      setWorkers(
        (current) =>
          current.filter(
            (item) =>
              item.id !==
              worker.id
          )
      );

      await loadWorkers({
        silent: true,
      });

      await loadAvailableMembers();
    } catch (deleteError) {
      console.error(
        "Failed to delete worker:",
        deleteError
      );

      setError(
        deleteError?.response?.data?.message ||
          deleteError?.message ||
          "Unable to remove worker."
      );
    }
  }


  function handleClearFilters() {
    setSearch("");
    setTrade("all");
    setStatus("all");
    setAvailability("all");
  }


  const hasFilters =
    Boolean(
      search.trim()
    ) ||
    trade !== "all" ||
    status !== "all" ||
    availability !== "all";


  return (
    <div className="space-y-6 pb-10">
      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-green-50 text-green-700 dark:bg-green-950/60 dark:text-green-400">
              <Users size={21} />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Workers
              </h1>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Manage your field workforce and
                construction trades.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() =>
              loadWorkers({
                silent: true,
              })
            }
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:shadow-none dark:hover:bg-slate-800"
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
            onClick={
              handleOpenCreate
            }
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-green-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700"
          >
            <Plus size={17} />

            Add Worker
          </button>
        </div>
      </div>


      {/* =====================================================
          ERROR
      ===================================================== */}

      {error && (
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-900/60 dark:bg-red-950/40">
          <p className="text-sm font-medium text-red-700 dark:text-red-300">
            {error}
          </p>

          <button
            type="button"
            onClick={() =>
              setError("")
            }
            className="text-red-500 transition hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
          >
            <X size={16} />
          </button>
        </div>
      )}


      {/* =====================================================
          SUMMARY
      ===================================================== */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          icon={Users}
          label="Total workers"
          value={
            summary.totalWorkers || 0
          }
          description="Workforce profiles"
        />

        <SummaryCard
          icon={CheckCircle2}
          label="Active workers"
          value={
            summary.activeWorkers || 0
          }
          description="Currently employed"
        />

        <SummaryCard
          icon={BriefcaseBusiness}
          label="Assigned"
          value={
            summary.assignedWorkers || 0
          }
          description="Currently assigned"
        />

        <SummaryCard
          icon={UserRound}
          label="Available"
          value={
            summary.availableWorkers || 0
          }
          description="Ready for assignment"
        />
      </div>


      {/* =====================================================
          FILTERS
      ===================================================== */}

      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              size={17}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(event) =>
                setSearch(
                  event.target.value
                )
              }
              placeholder="Search workers, trades, phone or email..."
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:bg-slate-950"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 xl:flex">
            <div className="relative">
              <DropdownSelect
                value={trade}
                onChange={(event) =>
                  setTrade(
                    event.target.value
                  )
                }
                className="w-full appearance-none rounded-2xl border border-slate-200 bg-white px-4 py-3 pr-10 text-sm font-medium text-slate-700 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="all">
                  All trades
                </option>

                {trades.map(
                  (item) => (
                    <option
                      key={item}
                      value={item}
                    >
                      {item}
                    </option>
                  )
                )}
              </DropdownSelect>

              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </div>

            <div className="relative">
              <DropdownSelect
                value={status}
                onChange={(event) =>
                  setStatus(
                    event.target.value
                  )
                }
                className="w-full appearance-none rounded-2xl border border-slate-200 bg-white px-4 py-3 pr-10 text-sm font-medium text-slate-700 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {STATUS_OPTIONS.map(
                  (option) => (
                    <option
                      key={
                        option.value
                      }
                      value={
                        option.value
                      }
                    >
                      {option.label}
                    </option>
                  )
                )}
              </DropdownSelect>

              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </div>

            <div className="relative">
              <DropdownSelect
                value={availability}
                onChange={(event) =>
                  setAvailability(
                    event.target.value
                  )
                }
                className="w-full appearance-none rounded-2xl border border-slate-200 bg-white px-4 py-3 pr-10 text-sm font-medium text-slate-700 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {AVAILABILITY_OPTIONS.map(
                  (option) => (
                    <option
                      key={
                        option.value
                      }
                      value={
                        option.value
                      }
                    >
                      {option.label}
                    </option>
                  )
                )}
              </DropdownSelect>

              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </div>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={
                handleClearFilters
              }
              className="inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X size={15} />

              Clear
            </button>
          )}
        </div>
      </div>


      {/* =====================================================
          TABLE
      ===================================================== */}

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
        {loading ? (
          <div className="flex flex-col items-center justify-center px-6 py-20">
            <Loader2
              size={28}
              className="animate-spin text-green-600 dark:text-green-400"
            />

            <p className="mt-4 font-semibold text-slate-800 dark:text-slate-200">
              Loading workers...
            </p>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Retrieving your workforce directory.
            </p>
          </div>
        ) : workers.length === 0 ? (
          <div className="px-6 py-20 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <Users size={25} />
            </div>

            <h2 className="mt-5 text-lg font-bold text-slate-900 dark:text-slate-100">
              No workers found
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
              {hasFilters
                ? "Try changing your search or filters."
                : "Add your first workforce member to start managing your construction workers."}
            </p>

            {!hasFilters && (
              <button
                type="button"
                onClick={
                  handleOpenCreate
                }
                className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-green-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-700"
              >
                <Plus size={17} />

                Add Worker
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-[1050px] w-full">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60">
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-400">
                      Worker
                    </th>

                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-400">
                      Trade
                    </th>

                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-400">
                      Current projects
                    </th>

                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-400">
                      Tasks
                    </th>

                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-400">
                      Availability
                    </th>

                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-400">
                      Status
                    </th>

                    <th className="px-6 py-4 text-right text-xs font-bold uppercase tracking-wide text-slate-400">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {workers.map(
                    (worker) => (
                      <tr
                        key={
                          worker.id
                        }
                        className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/50"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 text-sm font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-200">
                              {worker.avatar_url ? (
                                <img
                                  src={
                                    worker.avatar_url
                                  }
                                  alt={getWorkerName(
                                    worker
                                  )}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                getInitials(
                                  worker
                                )
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                                {getWorkerName(
                                  worker
                                )}
                              </p>

                              <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                                {worker.email ||
                                  worker.phone ||
                                  "No contact information"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div>
                            <p className="font-medium text-slate-800 dark:text-slate-200">
                              {worker.trade ||
                                "No trade"}
                            </p>

                            {worker.role_name && (
                              <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
                                {worker.role_name}
                              </p>
                            )}
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <p className="font-semibold text-slate-800 dark:text-slate-200">
                            {worker.active_project_count ||
                              0}
                          </p>

                          <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
                            active project
                            {Number(
                              worker.active_project_count ||
                                0
                            ) === 1
                              ? ""
                              : "s"}
                          </p>
                        </td>

                        <td className="px-6 py-4">
                          <p className="font-semibold text-slate-800 dark:text-slate-200">
                            {worker.task_count ||
                              0}
                          </p>

                          <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
                            assigned task
                            {Number(
                              worker.task_count ||
                                0
                            ) === 1
                              ? ""
                              : "s"}
                          </p>
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${getAvailabilityClasses(
                              worker.availability
                            )}`}
                          >
                            {humanize(
                              worker.availability
                            )}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${getStatusClasses(
                              worker.employment_status
                            )}`}
                          >
                            {humanize(
                              worker.employment_status
                            )}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <div className="relative flex justify-end">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenMenuId(
                                  (current) =>
                                    current ===
                                    worker.id
                                      ? null
                                      : worker.id
                                )
                              }
                              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            >
                              <MoreHorizontal
                                size={18}
                              />
                            </button>

                            {openMenuId ===
                              worker.id && (
                              <div className="absolute right-0 top-11 z-20 w-44 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:shadow-2xl">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenEdit(
                                      worker
                                    )
                                  }
                                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                                >
                                  <Edit3
                                    size={15}
                                  />

                                  Edit worker
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDelete(
                                      worker
                                    )
                                  }
                                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                                >
                                  <Trash2
                                    size={15}
                                  />

                                  Remove worker
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-slate-100 px-6 py-4 dark:border-slate-800">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Showing{" "}
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {workers.length}
                </span>{" "}
                worker
                {workers.length ===
                1
                  ? ""
                  : "s"}
              </p>
            </div>
          </>
        )}
      </div>


      <WorkerModal
        open={modalOpen}
        worker={editingWorker}
        availableMembers={
          availableMembers
        }
        saving={saving}
        onClose={
          handleCloseModal
        }
        onSubmit={
          handleSubmit
        }
      />
    </div>
  );
}