import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  FolderKanban,
  MapPin,
  User,
  Users,
  Wallet,
} from "lucide-react";

function formatDate(date) {
  if (!date) {
    return "Not set";
  }

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Not set";
  }

  return parsed.toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    }
  );
}

function formatCurrency(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "Not set";
  }

  const amount = Number(value);

  if (Number.isNaN(amount)) {
    return "Not set";
  }

  return new Intl.NumberFormat(
    "en-NG",
    {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0,
    }
  ).format(amount);
}

function getStatusLabel(status) {
  const labels = {
    planning: "Planning",
    "on-track": "On Track",
    "in-progress": "In Progress",
    completed: "Completed",
    delayed: "Delayed",
    on_hold: "On Hold",
    "on-hold": "On Hold",
    cancelled: "Cancelled",
  };

  return (
    labels[status] ||
    status ||
    "Not set"
  );
}

function getStatusClasses(status) {
  const styles = {
    planning:
      "bg-slate-100 text-slate-700",
    "on-track":
      "bg-green-50 text-green-700",
    "in-progress":
      "bg-blue-50 text-blue-700",
    completed:
      "bg-emerald-50 text-emerald-700",
    delayed:
      "bg-red-50 text-red-700",
    on_hold:
      "bg-amber-50 text-amber-700",
    "on-hold":
      "bg-amber-50 text-amber-700",
    cancelled:
      "bg-red-50 text-red-700",
  };

  return (
    styles[status] ||
    "bg-slate-100 text-slate-700"
  );
}

function getProgress(project) {
  const value = Number(
    project?.progress
  );

  if (Number.isNaN(value)) {
    return 0;
  }

  return Math.max(
    0,
    Math.min(100, value)
  );
}

function getPersonName(
  firstName,
  lastName,
  fallback
) {
  const name = [
    firstName,
    lastName,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return name || fallback || "Not assigned";
}

function InfoItem({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50">
        <Icon
          size={17}
          className="text-slate-500"
        />
      </div>

      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
          {label}
        </p>

        <p className="mt-1 break-words text-sm font-semibold text-slate-800">
          {value}
        </p>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  description,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {label}
          </p>

          <p className="mt-2 text-xl font-bold text-slate-900">
            {value}
          </p>

          {description && (
            <p className="mt-1 text-xs text-slate-400">
              {description}
            </p>
          )}
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50">
          <Icon
            size={18}
            className="text-green-600"
          />
        </div>
      </div>
    </div>
  );
}

export default function ProjectOverview({
  project,
}) {
  if (!project) {
    return (
      <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex min-h-[220px] items-center justify-center text-center">
          <div>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50">
              <FolderKanban
                size={22}
                className="text-slate-400"
              />
            </div>

            <h2 className="mt-4 font-semibold text-slate-800">
              Project information unavailable
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              We couldn't load the project details.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const progress = getProgress(project);

  const managerName =
    project.manager_name ||
    getPersonName(
      project.manager_first_name,
      project.manager_last_name,
      "Not assigned"
    );

  const clientName =
    project.client_name ||
    getPersonName(
      project.client_first_name,
      project.client_last_name,
      "Not assigned"
    );

  return (
    <div className="space-y-6">
      {/* ---------------------------------------------------------------- */}
      {/* Project Summary */}
      {/* ---------------------------------------------------------------- */}

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getStatusClasses(
                  project.status
                )}`}
              >
                {getStatusLabel(
                  project.status
                )}
              </span>

              {project.project_code && (
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {project.project_code}
                </span>
              )}
            </div>

            <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
              {project.name ||
                "Unnamed Project"}
            </h2>

            {project.location && (
              <div className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                <MapPin size={15} />
                <span>
                  {project.location}
                </span>
              </div>
            )}
          </div>

          <div className="w-full max-w-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700">
                Project Progress
              </span>

              <span className="text-sm font-bold text-green-600">
                {progress}%
              </span>
            </div>

            <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-green-600 transition-all duration-500"
                style={{
                  width: `${progress}%`,
                }}
              />
            </div>

            <p className="mt-2 text-xs text-slate-400">
              Overall completion
            </p>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Snapshot */}
      {/* ---------------------------------------------------------------- */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={CheckCircle2}
          label="Progress"
          value={`${progress}%`}
          description="Overall completion"
        />

        <StatCard
          icon={Wallet}
          label="Budget"
          value={formatCurrency(
            project.budget
          )}
          description="Approved project budget"
        />

        <StatCard
          icon={CalendarDays}
          label="Start Date"
          value={formatDate(
            project.start_date
          )}
          description="Project commencement"
        />

        <StatCard
          icon={Clock3}
          label="Expected End"
          value={formatDate(
            project.expected_end_date
          )}
          description="Planned completion"
        />
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* Main Information */}
      {/* ---------------------------------------------------------------- */}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)]">
        {/* Description */}

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50">
              <FileText
                size={18}
                className="text-green-600"
              />
            </div>

            <div>
              <h3 className="font-bold text-slate-900">
                Project Description
              </h3>

              <p className="mt-0.5 text-xs text-slate-400">
                Overview of the project scope
              </p>
            </div>
          </div>

          {project.description ? (
            <p className="mt-6 whitespace-pre-wrap text-sm leading-7 text-slate-600">
              {project.description}
            </p>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-8 text-center">
              <FileText
                size={22}
                className="mx-auto text-slate-300"
              />

              <p className="mt-3 text-sm font-medium text-slate-500">
                No project description
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Add a description when editing the
                project.
              </p>
            </div>
          )}
        </section>

        {/* People */}

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50">
              <Users
                size={18}
                className="text-green-600"
              />
            </div>

            <div>
              <h3 className="font-bold text-slate-900">
                Project People
              </h3>

              <p className="mt-0.5 text-xs text-slate-400">
                Key people responsible for the project
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <InfoItem
              icon={User}
              label="Project Manager"
              value={managerName}
            />

            <InfoItem
              icon={Users}
              label="Client"
              value={clientName}
            />
          </div>
        </section>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* Project Details */}
      {/* ---------------------------------------------------------------- */}

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50">
            <FolderKanban
              size={18}
              className="text-green-600"
            />
          </div>

          <div>
            <h3 className="font-bold text-slate-900">
              Project Details
            </h3>

            <p className="mt-0.5 text-xs text-slate-400">
              Key information about this project
            </p>
          </div>
        </div>

        <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <InfoItem
            icon={FolderKanban}
            label="Project Code"
            value={
              project.project_code ||
              "Not set"
            }
          />

          <InfoItem
            icon={MapPin}
            label="Location"
            value={
              project.location ||
              "Not set"
            }
          />

          <InfoItem
            icon={CalendarDays}
            label="Start Date"
            value={formatDate(
              project.start_date
            )}
          />

          <InfoItem
            icon={Clock3}
            label="Expected End"
            value={formatDate(
              project.expected_end_date
            )}
          />

          <InfoItem
            icon={CheckCircle2}
            label="Actual End"
            value={formatDate(
              project.actual_end_date
            )}
          />

          <InfoItem
            icon={Wallet}
            label="Budget"
            value={formatCurrency(
              project.budget
            )}
          />
        </div>
      </section>
    </div>
  );
}