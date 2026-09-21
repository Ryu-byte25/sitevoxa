import DropdownSelect from "@/components/ui/DropdownSelect";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  DollarSign,
  FileBarChart,
  FileText,
  Loader2,
  RefreshCw,
  Save,
  Search,
  Target,
  TrendingUp,
  Users,
  WalletCards,
  X,
} from "lucide-react";

import api from "../services/api";

/* =========================================================
   CONSTANTS
========================================================= */

const REPORT_TABS = [
  {
    id: "overview",
    label: "Overview",
    icon: BarChart3,
  },
  {
    id: "project",
    label: "Project Reports",
    icon: BriefcaseBusiness,
  },
  {
    id: "saved",
    label: "Saved Reports",
    icon: FileText,
  },
];

const PROJECT_REPORT_TYPES = [
  {
    id: "summary",
    label: "Project Summary",
    description:
      "Project health, tasks, team, calendar and financial status.",
    icon: FileBarChart,
    endpoint: (projectId) =>
      `/projects/${projectId}/reports/summary`,
  },
  {
    id: "financial",
    label: "Financial Report",
    description:
      "Budget utilization, expenses, categories and monthly spending.",
    icon: DollarSign,
    endpoint: (projectId) =>
      `/projects/${projectId}/reports/financial`,
  },
  {
    id: "tasks",
    label: "Task Progress",
    description:
      "Task completion, progress, priorities, overdue work and status distribution.",
    icon: Target,
    endpoint: (projectId) =>
      `/projects/${projectId}/reports/tasks`,
  },
  {
    id: "team",
    label: "Team Report",
    description:
      "Project members, assigned work, completion rates and individual progress.",
    icon: Users,
    endpoint: (projectId) =>
      `/projects/${projectId}/reports/team`,
  },
];

const EMPTY_OVERVIEW = {
  generatedAt: null,

  projects: {
    total: 0,
    active: 0,
    completed: 0,
    planning: 0,
  },

  tasks: {
    total: 0,
    todo: 0,
    inProgress: 0,
    blocked: 0,
    completed: 0,
    overdue: 0,
    averageProgress: 0,
  },

  team: {
    totalMembers: 0,
  },

  financial: {
    totalBudget: 0,
    totalSpent: 0,
    remainingBudget: 0,
    budgetUtilization: 0,
    expenseCount: 0,
  },
};

/* =========================================================
   HELPERS
========================================================= */

function normalizeResponseData(response) {
  return (
    response?.data?.data ??
    response?.data ??
    {}
  );
}

function normalizeNumber(value) {
  const number = Number(value);

  return Number.isFinite(number) ? number : 0;
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-NG", {
    maximumFractionDigits: 0,
  }).format(normalizeNumber(value));
}

function formatMoney(value) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(normalizeNumber(value));
}

function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatPercent(value) {
  return `${normalizeNumber(value).toFixed(1)}%`;
}

function calculatePercentage(value, total) {
  const numerator = normalizeNumber(value);
  const denominator = normalizeNumber(total);

  if (denominator <= 0) {
    return 0;
  }

  return (numerator / denominator) * 100;
}

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

function getReportTitle(reportType, project) {
  const projectName =
    project?.name ||
    project?.projectName ||
    "Project";

  const report =
    PROJECT_REPORT_TYPES.find(
      (item) => item.id === reportType
    );

  return `${report?.label || "Report"} — ${projectName}`;
}

function getReportTypeFromEndpoint(type) {
  switch (type) {
    case "summary":
      return "project_summary";

    case "financial":
      return "financial";

    case "tasks":
      return "task_progress";

    case "team":
      return "team";

    default:
      return "custom";
  }
}

/* =========================================================
   SHARED UI
========================================================= */

function SectionCard({
  title,
  description,
  action,
  children,
  className = "",
}) {
  return (
    <section
      className={`rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none ${className}`}
    >
      {(title || description || action) && (
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {title ? (
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {title}
              </h2>
            ) : null}

            {description ? (
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {description}
              </p>
            ) : null}
          </div>

          {action}
        </div>
      )}

      {children}
    </section>
  );
}

function StatCard({
  label,
  value,
  description,
  icon: Icon,
  tone = "slate",
}) {
  const toneClasses = {
    slate:
      "bg-slate-50 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    blue:
      "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400",
    emerald:
      "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400",
    amber:
      "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400",
    rose:
      "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400",
    violet:
      "bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {label}
          </p>

          <p className="mt-2 break-words text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {value}
          </p>

          {description ? (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {description}
            </p>
          ) : null}
        </div>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            toneClasses[tone] || toneClasses.slate
          }`}
        >
          <Icon size={19} />
        </div>
      </div>
    </div>
  );
}

function ProgressBar({
  value,
  className = "",
}) {
  const percentage = Math.min(
    100,
    Math.max(0, normalizeNumber(value))
  );

  return (
    <div
      className={`h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 ${className}`}
    >
      <div
        className="h-full rounded-full bg-green-600 transition-all dark:bg-green-500"
        style={{
          width: `${percentage}%`,
        }}
      />
    </div>
  );
}

function EmptyState({
  icon: Icon = FileText,
  title,
  description,
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        <Icon size={21} />
      </div>

      <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-slate-100">
        {title}
      </h3>

      <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
        {description}
      </p>
    </div>
  );
}

/* =========================================================
   OVERVIEW
========================================================= */

function OverviewReport({
  report,
  loading,
  onRefresh,
}) {
  if (loading) {
    return (
      <div className="flex min-h-[420px] items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Loader2
            size={18}
            className="animate-spin"
          />
          Generating company overview...
        </div>
      </div>
    );
  }

  const projects =
    report?.projects ||
    EMPTY_OVERVIEW.projects;

  const tasks =
    report?.tasks ||
    EMPTY_OVERVIEW.tasks;

  const team =
    report?.team ||
    EMPTY_OVERVIEW.team;

  const financial =
    report?.financial ||
    EMPTY_OVERVIEW.financial;

  const taskCompletionRate =
    calculatePercentage(
      tasks.completed,
      tasks.total
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            Company overview
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            Business performance
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
            A live overview of your projects, workload,
            team and financial position.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total projects"
          value={formatNumber(projects.total)}
          description={`${formatNumber(
            projects.active
          )} currently active`}
          icon={BriefcaseBusiness}
          tone="blue"
        />

        <StatCard
          label="Total tasks"
          value={formatNumber(tasks.total)}
          description={`${formatPercent(
            taskCompletionRate
          )} completed`}
          icon={CheckCircle2}
          tone="emerald"
        />

        <StatCard
          label="Team members"
          value={formatNumber(
            team.totalMembers
          )}
          description="Company members"
          icon={Users}
          tone="violet"
        />

        <StatCard
          label="Total spent"
          value={formatMoney(
            financial.totalSpent
          )}
          description={`${formatPercent(
            financial.budgetUtilization
          )} of total budget`}
          icon={WalletCards}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <SectionCard
          title="Project portfolio"
          description="Current project distribution"
          className="xl:col-span-2"
        >
          <div className="grid grid-cols-2 divide-x divide-slate-100 dark:divide-slate-800 sm:grid-cols-4">
            <OverviewMetric
              label="Total"
              value={projects.total}
            />

            <OverviewMetric
              label="Active"
              value={projects.active}
            />

            <OverviewMetric
              label="Planning"
              value={projects.planning}
            />

            <OverviewMetric
              label="Completed"
              value={projects.completed}
            />
          </div>
        </SectionCard>

        <SectionCard
          title="Budget health"
          description="Company-wide financial position"
        >
          <div className="space-y-5 p-5">
            <FinancialLine
              label="Total budget"
              value={formatMoney(
                financial.totalBudget
              )}
            />

            <FinancialLine
              label="Total spent"
              value={formatMoney(
                financial.totalSpent
              )}
            />

            <FinancialLine
              label="Remaining"
              value={formatMoney(
                financial.remainingBudget
              )}
            />

            <div>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-500 dark:text-slate-400">
                  Utilization
                </span>

                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {formatPercent(
                    financial.budgetUtilization
                  )}
                </span>
              </div>

              <ProgressBar
                value={
                  financial.budgetUtilization
                }
              />
            </div>

            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-950">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Recorded expenses
              </p>

              <p className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
                {formatNumber(
                  financial.expenseCount
                )}
              </p>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionCard
          title="Task health"
          description="Current task workload"
        >
          <div className="space-y-4 p-5">
            <TaskHealthRow
              label="To do"
              value={tasks.todo}
              total={tasks.total}
            />

            <TaskHealthRow
              label="In progress"
              value={tasks.inProgress}
              total={tasks.total}
            />

            <TaskHealthRow
              label="Blocked"
              value={tasks.blocked}
              total={tasks.total}
            />

            <TaskHealthRow
              label="Completed"
              value={tasks.completed}
              total={tasks.total}
            />

            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
              <SmallMetric
                label="Average progress"
                value={formatPercent(
                  tasks.averageProgress
                )}
              />

              <SmallMetric
                label="Overdue"
                value={formatNumber(
                  tasks.overdue
                )}
                danger={
                  normalizeNumber(
                    tasks.overdue
                  ) > 0
                }
              />
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="Team health"
          description="Current company membership"
        >
          <div className="grid grid-cols-1 p-5 sm:grid-cols-2">
            <OverviewMetric
              label="Total members"
              value={team.totalMembers}
            />

            <OverviewMetric
              label="Assigned across company"
              value={team.totalMembers}
            />
          </div>

          <div className="border-t border-slate-100 p-5 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400">
                <Users size={18} />
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {formatNumber(
                    team.totalMembers
                  )}{" "}
                  company members
                </p>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Members registered under this company
                </p>
              </div>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-start gap-3">
          <Activity
            size={18}
            className="mt-0.5 shrink-0 text-slate-500 dark:text-slate-400"
          />

          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Report generated
            </p>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {formatDateTime(
                report?.generatedAt
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function OverviewMetric({
  label,
  value,
}) {
  return (
    <div className="px-4 py-3 text-center">
      <p className="text-xl font-bold text-slate-900 dark:text-slate-100">
        {formatNumber(value)}
      </p>

      <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
        {label}
      </p>
    </div>
  );
}

function FinancialLine({
  label,
  value,
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm text-slate-500 dark:text-slate-400">
        {label}
      </span>

      <span className="text-right text-sm font-semibold text-slate-900 dark:text-slate-100">
        {value}
      </span>
    </div>
  );
}

function SmallMetric({
  label,
  value,
  danger = false,
}) {
  return (
    <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-950">
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
        {label}
      </p>

      <p
        className={`mt-1 text-lg font-bold ${
          danger
            ? "text-rose-600 dark:text-rose-400"
            : "text-slate-900 dark:text-slate-100"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function TaskHealthRow({
  label,
  value,
  total,
}) {
  const percentage =
    calculatePercentage(
      value,
      total
    );

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
          {label}
        </span>

        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {formatNumber(value)}
        </span>
      </div>

      <ProgressBar value={percentage} />
    </div>
  );
}

/* =========================================================
   PROJECT REPORTS
========================================================= */

function ProjectReports({
  projects,
  selectedProjectId,
  setSelectedProjectId,
  selectedType,
  setSelectedType,
  report,
  loading,
  error,
  onGenerate,
  onSave,
}) {
  const selectedProject =
    projects.find(
      (project) =>
        String(
          project.id ||
            project.projectId
        ) ===
        String(selectedProjectId)
    ) || null;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          Project reporting
        </p>

        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          Generate project reports
        </h1>

        <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
          Choose a project and generate a live report
          from your current SiteVoxa data.
        </p>
      </div>

      <SectionCard
        title="Report configuration"
        description="Select the project and report you want to generate."
      >
        <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-2">
          <SelectField
            label="Project"
            value={selectedProjectId}
            onChange={(event) =>
              setSelectedProjectId(
                event.target.value
              )
            }
            icon={BriefcaseBusiness}
            options={projects.map(
              (project) => ({
                value:
                  project.id ||
                  project.projectId,
                label:
                  project.name ||
                  project.projectName ||
                  "Unnamed Project",
              })
            )}
            placeholder="Select a project"
          />

          <SelectField
            label="Report type"
            value={selectedType}
            onChange={(event) =>
              setSelectedType(
                event.target.value
              )
            }
            icon={FileBarChart}
            options={PROJECT_REPORT_TYPES.map(
              (type) => ({
                value: type.id,
                label: type.label,
              })
            )}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 p-5 dark:border-slate-800 sm:grid-cols-2 xl:grid-cols-4">
          {PROJECT_REPORT_TYPES.map(
            (type) => {
              const Icon = type.icon;

              const active =
                selectedType ===
                type.id;

              return (
                <button
                  key={type.id}
                  type="button"
                  onClick={() =>
                    setSelectedType(
                      type.id
                    )
                  }
                  className={`rounded-xl border p-4 text-left transition ${
                    active
                      ? "border-green-600 bg-green-600 text-white dark:border-green-500 dark:bg-green-600"
                      : "border-slate-200 bg-white hover:border-green-300 hover:bg-green-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-green-800 dark:hover:bg-green-950/30"
                  }`}
                >
                  <Icon
                    size={18}
                    className={
                      active
                        ? "text-white"
                        : "text-slate-500 dark:text-slate-400"
                    }
                  />

                  <p
                    className={`mt-3 text-sm font-semibold ${
                      active
                        ? "text-white"
                        : "text-slate-900 dark:text-slate-100"
                    }`}
                  >
                    {type.label}
                  </p>

                  <p
                    className={`mt-1 text-xs leading-5 ${
                      active
                        ? "text-green-50"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {type.description}
                  </p>
                </button>
              );
            }
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 p-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={onGenerate}
            disabled={
              loading ||
              !selectedProjectId
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-green-600 dark:hover:bg-green-500"
          >
            {loading ? (
              <Loader2
                size={16}
                className="animate-spin"
              />
            ) : (
              <BarChart3 size={16} />
            )}

            {loading
              ? "Generating..."
              : "Generate report"}
          </button>
        </div>
      </SectionCard>

      {error ? (
        <ErrorBanner message={error} />
      ) : null}

      {report ? (
        <GeneratedProjectReport
          type={selectedType}
          report={report}
          project={selectedProject}
          onSave={onSave}
        />
      ) : (
        <SectionCard>
          <EmptyState
            icon={FileBarChart}
            title="No report generated"
            description="Select a project and report type above, then generate a live report."
          />
        </SectionCard>
      )}
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  icon: Icon,
  placeholder,
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
        {label}
      </label>

      <div className="relative">
        <Icon
          size={17}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />

        <DropdownSelect
          value={value}
          onChange={onChange}
          className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-10 text-sm text-slate-900 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-green-500 dark:focus:ring-green-950/50"
        >
          {placeholder ? (
            <option value="">
              {placeholder}
            </option>
          ) : null}

          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </DropdownSelect>

        <ChevronDown
          size={17}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
      </div>
    </div>
  );
}

/* =========================================================
   GENERATED REPORT ROUTER
========================================================= */

function GeneratedProjectReport({
  type,
  report,
  project,
  onSave,
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Generated report
          </p>

          <h2 className="mt-1 break-words text-xl font-bold text-slate-900 dark:text-slate-100">
            {getReportTitle(
              type,
              project
            )}
          </h2>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Generated{" "}
            {formatDateTime(
              report.generatedAt
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onSave({
              type,
              report,
              project,
            })
          }
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Save size={16} />
          Save report
        </button>
      </div>

      {type === "summary" ? (
        <ProjectSummaryReport
          report={report}
        />
      ) : null}

      {type === "financial" ? (
        <FinancialReport
          report={report}
        />
      ) : null}

      {type === "tasks" ? (
        <TaskProgressReport
          report={report}
        />
      ) : null}

      {type === "team" ? (
        <TeamReport
          report={report}
        />
      ) : null}
    </div>
  );
}

/* =========================================================
   PROJECT SUMMARY
========================================================= */

function ProjectSummaryReport({
  report,
}) {
  const summary =
    report.summary || {};

  const tasks =
    report.tasks || {};

  const expenses =
    report.expenses || {};

  const teamMembers =
    normalizeNumber(
      summary.teamMembers
    );

  const taskCompletionRate =
    calculatePercentage(
      tasks.completed,
      tasks.total
    );

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Task progress"
          value={formatPercent(
            tasks.averageProgress
          )}
          description={`${formatNumber(
            tasks.completed
          )} of ${formatNumber(
            tasks.total
          )} tasks completed`}
          icon={Target}
          tone="blue"
        />

        <StatCard
          label="Budget used"
          value={formatPercent(
            summary.budgetUtilization
          )}
          description={formatMoney(
            summary.spent
          )}
          icon={WalletCards}
          tone="amber"
        />

        <StatCard
          label="Team members"
          value={formatNumber(
            teamMembers
          )}
          description="Assigned to project"
          icon={Users}
          tone="violet"
        />

        <StatCard
          label="Overdue tasks"
          value={formatNumber(
            tasks.overdue
          )}
          description={`${formatPercent(
            taskCompletionRate
          )} completed`}
          icon={AlertTriangle}
          tone={
            normalizeNumber(
              tasks.overdue
            ) > 0
              ? "rose"
              : "emerald"
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionCard
          title="Task status"
          description="Current project workload"
        >
          <div className="space-y-4 p-5">
            <TaskHealthRow
              label="To do"
              value={tasks.todo}
              total={tasks.total}
            />

            <TaskHealthRow
              label="In progress"
              value={tasks.inProgress}
              total={tasks.total}
            />

            <TaskHealthRow
              label="Blocked"
              value={tasks.blocked}
              total={tasks.total}
            />

            <TaskHealthRow
              label="Completed"
              value={tasks.completed}
              total={tasks.total}
            />
          </div>
        </SectionCard>

        <SectionCard
          title="Project resources"
          description="Connected project activity"
        >
          <div className="grid grid-cols-1 divide-y divide-slate-100 dark:divide-slate-800 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <ResourceMetric
              icon={Users}
              label="Members"
              value={summary.teamMembers}
            />

            <ResourceMetric
              icon={CalendarDays}
              label="Upcoming events"
              value={
                summary.upcomingEvents
              }
            />

            <ResourceMetric
              icon={DollarSign}
              label="Expenses"
              value={expenses.count}
            />
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Financial position"
        description="Current project budget and expenditure"
      >
        <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-3">
          <FinancialLine
            label="Budget"
            value={formatMoney(
              summary.budget
            )}
          />

          <FinancialLine
            label="Spent"
            value={formatMoney(
              summary.spent
            )}
          />

          <FinancialLine
            label="Remaining"
            value={formatMoney(
              summary.remaining
            )}
          />
        </div>

        <div className="border-t border-slate-100 p-5 dark:border-slate-800">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-500 dark:text-slate-400">
              Budget utilization
            </span>

            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {formatPercent(
                summary.budgetUtilization
              )}
            </span>
          </div>

          <ProgressBar
            value={
              summary.budgetUtilization
            }
          />
        </div>
      </SectionCard>
    </>
  );
}

function ResourceMetric({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="flex items-center gap-3 p-5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        <Icon size={17} />
      </div>

      <div>
        <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
          {formatNumber(value)}
        </p>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          {label}
        </p>
      </div>
    </div>
  );
}

/* =========================================================
   FINANCIAL REPORT
========================================================= */

function FinancialReport({
  report,
}) {
  const summary =
    report.summary || {};

  const categories =
    Array.isArray(report.categories)
      ? report.categories
      : [];

  const monthly =
    Array.isArray(report.monthly)
      ? report.monthly
      : [];

  const maxMonthlyAmount =
    monthly.length > 0
      ? Math.max(
          ...monthly.map((item) =>
            normalizeNumber(
              item.totalAmount
            )
          )
        )
      : 0;

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total spent"
          value={formatMoney(
            summary.totalSpent
          )}
          description={`${formatNumber(
            summary.expenseCount
          )} expenses`}
          icon={DollarSign}
          tone="amber"
        />

        <StatCard
          label="Remaining budget"
          value={formatMoney(
            summary.remainingBudget
          )}
          description={`Budget ${formatMoney(
            summary.budget
          )}`}
          icon={WalletCards}
          tone="emerald"
        />

        <StatCard
          label="Average expense"
          value={formatMoney(
            summary.averageExpense
          )}
          description="Per recorded expense"
          icon={TrendingUp}
          tone="blue"
        />

        <StatCard
          label="Largest expense"
          value={formatMoney(
            summary.largestExpense
          )}
          description={`${formatPercent(
            summary.budgetUtilization
          )} budget utilized`}
          icon={AlertTriangle}
          tone="rose"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <SectionCard
          title="Spending by category"
          description="Where project money is being spent"
        >
          {categories.length === 0 ? (
            <EmptyState
              icon={DollarSign}
              title="No expenses recorded"
              description="There are no expenses available for this project yet."
            />
          ) : (
            <div className="space-y-5 p-5">
              {categories.map(
                (item) => (
                  <div
                    key={
                      item.category ||
                      "uncategorized"
                    }
                  >
                    <div className="mb-2 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold capitalize text-slate-900 dark:text-slate-100">
                          {item.category ||
                            "Other"}
                        </p>

                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {formatNumber(
                            item.expenseCount
                          )}{" "}
                          expenses
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {formatMoney(
                            item.totalAmount
                          )}
                        </p>

                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {formatPercent(
                            item.percentage
                          )}
                        </p>
                      </div>
                    </div>

                    <ProgressBar
                      value={
                        item.percentage
                      }
                    />
                  </div>
                )
              )}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Expense summary"
          description="Current project expenditure"
        >
          <div className="space-y-4 p-5">
            <FinancialLine
              label="Budget"
              value={formatMoney(
                summary.budget
              )}
            />

            <FinancialLine
              label="Total spent"
              value={formatMoney(
                summary.totalSpent
              )}
            />

            <FinancialLine
              label="Remaining"
              value={formatMoney(
                summary.remainingBudget
              )}
            />

            <FinancialLine
              label="Expense count"
              value={formatNumber(
                summary.expenseCount
              )}
            />

            <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-500 dark:text-slate-400">
                  Budget utilization
                </span>

                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {formatPercent(
                    summary.budgetUtilization
                  )}
                </span>
              </div>

              <ProgressBar
                value={
                  summary.budgetUtilization
                }
              />
            </div>
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Monthly spending"
        description="Expense trend over time"
      >
        {monthly.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No monthly data"
            description="Monthly spending will appear here after expenses are recorded."
          />
        ) : (
          <div className="space-y-4 p-5">
            {monthly.map(
              (item) => {
                const amount =
                  normalizeNumber(
                    item.totalAmount
                  );

                const width =
                  maxMonthlyAmount > 0
                    ? (amount /
                        maxMonthlyAmount) *
                      100
                    : 0;

                return (
                  <div
                    key={
                      item.month ||
                      item.monthLabel
                    }
                  >
                    <div className="mb-2 flex items-center justify-between gap-4">
                      <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                        {item.monthLabel ||
                          formatDate(
                            item.month
                          )}
                      </span>

                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {formatMoney(
                          amount
                        )}
                      </span>
                    </div>

                    <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-green-600 transition-all dark:bg-green-500"
                        style={{
                          width: `${width}%`,
                        }}
                      />
                    </div>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {formatNumber(
                        item.expenseCount
                      )}{" "}
                      expenses
                    </p>
                  </div>
                );
              }
            )}
          </div>
        )}
      </SectionCard>
    </>
  );
}

/* =========================================================
   TASK PROGRESS REPORT
========================================================= */

function TaskProgressReport({
  report,
}) {
  const summary =
    report.summary || {};

  const statuses =
    report.statuses || {};

  const priorities =
    Array.isArray(report.priorities)
      ? report.priorities
      : [];

  const statusItems = [
    {
      key: "todo",
      label: "To do",
      value: statuses.todo,
    },
    {
      key: "inProgress",
      label: "In progress",
      value: statuses.inProgress,
    },
    {
      key: "blocked",
      label: "Blocked",
      value: statuses.blocked,
    },
    {
      key: "completed",
      label: "Completed",
      value: statuses.completed,
    },
    {
      key: "cancelled",
      label: "Cancelled",
      value: statuses.cancelled,
    },
  ];

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total tasks"
          value={formatNumber(
            summary.totalTasks
          )}
          description={`${formatPercent(
            summary.completionRate
          )} completed`}
          icon={Target}
          tone="blue"
        />

        <StatCard
          label="Overall progress"
          value={formatPercent(
            summary.averageProgress
          )}
          description="Average task progress"
          icon={TrendingUp}
          tone="emerald"
        />

        <StatCard
          label="Overdue"
          value={formatNumber(
            summary.overdueTasks
          )}
          description="Tasks past due date"
          icon={Clock3}
          tone={
            normalizeNumber(
              summary.overdueTasks
            ) > 0
              ? "rose"
              : "emerald"
          }
        />

        <StatCard
          label="Cancelled"
          value={formatNumber(
            summary.cancelledTasks
          )}
          description="Cancelled tasks"
          icon={X}
          tone="slate"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <SectionCard
          title="Task status"
          description="Distribution by current status"
        >
          <div className="space-y-5 p-5">
            {statusItems.map(
              (item) => {
                const percentage =
                  calculatePercentage(
                    item.value,
                    summary.totalTasks
                  );

                return (
                  <div
                    key={item.key}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                        {item.label}
                      </span>

                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {formatNumber(
                          item.value
                        )}
                      </span>
                    </div>

                    <ProgressBar
                      value={
                        percentage
                      }
                    />

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {formatPercent(
                        percentage
                      )}{" "}
                      of all tasks
                    </p>
                  </div>
                );
              }
            )}
          </div>
        </SectionCard>

        <SectionCard
          title="Task priority"
          description="Task distribution by priority"
        >
          {priorities.length === 0 ? (
            <EmptyState
              icon={AlertTriangle}
              title="No priority data"
              description="Task priorities will appear here when tasks exist."
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {priorities.map(
                (item) => (
                  <div
                    key={
                      item.priority ||
                      "unknown"
                    }
                    className="px-5 py-4"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-sm font-semibold capitalize text-slate-900 dark:text-slate-100">
                        {item.priority ||
                          "Unknown"}
                      </span>

                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {formatNumber(
                          item.count
                        )}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {formatPercent(
                          item.percentage
                        )}
                      </span>

                      <span>
                        {formatNumber(
                          item.count
                        )}{" "}
                        tasks
                      </span>
                    </div>

                    <div className="mt-2">
                      <ProgressBar
                        value={
                          item.percentage
                        }
                      />
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="Progress range"
        description="Task progress across the project"
      >
        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
          <SmallMetric
            label="Average"
            value={formatPercent(
              report.progress?.average
            )}
          />

          <SmallMetric
            label="Minimum"
            value={formatPercent(
              report.progress?.minimum
            )}
          />

          <SmallMetric
            label="Maximum"
            value={formatPercent(
              report.progress?.maximum
            )}
          />
        </div>
      </SectionCard>
    </>
  );
}

/* =========================================================
   TEAM REPORT
========================================================= */

function TeamReport({
  report,
}) {
  const summary =
    report.summary || {};

  const members =
    Array.isArray(report.members)
      ? report.members
      : [];

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Team members"
          value={formatNumber(
            summary.totalMembers
          )}
          description="Assigned to project"
          icon={Users}
          tone="violet"
        />

        <StatCard
          label="Assigned tasks"
          value={formatNumber(
            summary.assignedTasks
          )}
          description="Across team members"
          icon={Target}
          tone="blue"
        />

        <StatCard
          label="Completed tasks"
          value={formatNumber(
            summary.completedAssignedTasks
          )}
          description="Completed by team"
          icon={CheckCircle2}
          tone="emerald"
        />

        <StatCard
          label="Completion rate"
          value={formatPercent(
            summary.overallCompletionRate
          )}
          description="Team task completion"
          icon={TrendingUp}
          tone="amber"
        />
      </div>

      <SectionCard
        title="Team performance"
        description="Workload and progress by project member"
      >
        {members.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No team members"
            description="No members are currently assigned to this project."
          />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {members.map(
              (member) => (
                <TeamMemberRow
                  key={
                    member.projectMemberId ||
                    member.userId
                  }
                  member={member}
                />
              )
            )}
          </div>
        )}
      </SectionCard>
    </>
  );
}

function TeamMemberRow({
  member,
}) {
  const firstName =
    member.firstName || "";

  const lastName =
    member.lastName || "";

  const fullName =
    member.name ||
    `${firstName} ${lastName}`.trim() ||
    member.email ||
    "Unnamed member";

  const tasks =
    member.tasks || {};

  const initials =
    [
      firstName,
      lastName,
    ]
      .filter(Boolean)
      .map((name) =>
        name.charAt(0).toUpperCase()
      )
      .join("")
      .slice(0, 2) ||
    fullName
      .split(" ")
      .filter(Boolean)
      .map((name) =>
        name.charAt(0).toUpperCase()
      )
      .join("")
      .slice(0, 2) ||
    "U";

  return (
    <div className="p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-sm font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {member.avatarUrl ? (
              <img
                src={member.avatarUrl}
                alt={fullName}
                className="h-full w-full object-cover"
              />
            ) : (
              initials
            )}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
              {fullName}
            </p>

            <p className="truncate text-xs capitalize text-slate-500 dark:text-slate-400">
              {member.role ||
                "Project member"}
            </p>

            {member.email ? (
              <p className="truncate text-xs text-slate-400 dark:text-slate-500">
                {member.email}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[520px]">
          <SmallMetric
            label="Assigned"
            value={formatNumber(
              tasks.total
            )}
          />

          <SmallMetric
            label="Completed"
            value={formatNumber(
              tasks.completed
            )}
          />

          <SmallMetric
            label="Blocked"
            value={formatNumber(
              tasks.blocked
            )}
            danger={
              normalizeNumber(
                tasks.blocked
              ) > 0
            }
          />

          <SmallMetric
            label="Completion"
            value={formatPercent(
              tasks.completionRate
            )}
          />
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-slate-500 dark:text-slate-400">
            Average task progress
          </span>

          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {formatPercent(
              tasks.averageProgress
            )}
          </span>
        </div>

        <ProgressBar
          value={
            tasks.averageProgress
          }
        />
      </div>
    </div>
  );
}

/* =========================================================
   SAVED REPORTS
========================================================= */

function SavedReports({
  reports,
  loading,
  error,
  onRefresh,
  onView,
}) {
  const [search, setSearch] =
    useState("");

  const filteredReports =
    useMemo(() => {
      const normalizedSearch =
        search
          .trim()
          .toLowerCase();

      if (!normalizedSearch) {
        return reports;
      }

      return reports.filter(
        (report) =>
          String(
            report.title || ""
          )
            .toLowerCase()
            .includes(
              normalizedSearch
            ) ||
          String(
            report.reportTypeLabel ||
              report.reportType ||
              ""
          )
            .toLowerCase()
            .includes(
              normalizedSearch
            ) ||
          String(
            report.projectName ||
              report.project?.name ||
              ""
          )
            .toLowerCase()
            .includes(
              normalizedSearch
            )
      );
    }, [reports, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            Report archive
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            Saved reports
          </h1>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Historical report snapshots saved by your team.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <SectionCard>
        <div className="border-b border-slate-100 p-5 dark:border-slate-800">
          <div className="relative max-w-xl">
            <Search
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(
                  event.target.value
                )
              }
              placeholder="Search saved reports..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-2 focus:ring-green-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-green-500 dark:focus:ring-green-950/50"
            />
          </div>
        </div>

        {error ? (
          <div className="p-5">
            <ErrorBanner
              message={error}
            />
          </div>
        ) : null}

        {loading ? (
          <div className="flex min-h-[260px] items-center justify-center">
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <Loader2
                size={18}
                className="animate-spin"
              />
              Loading saved reports...
            </div>
          </div>
        ) : filteredReports.length ===
          0 ? (
          <EmptyState
            icon={FileText}
            title={
              reports.length === 0
                ? "No saved reports"
                : "No matching reports"
            }
            description={
              reports.length === 0
                ? "Generate a project report and save it to create your report archive."
                : "Try a different search term."
            }
          />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredReports.map(
              (report) => (
                <SavedReportRow
                  key={report.id}
                  report={report}
                  onView={onView}
                />
              )
            )}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

function SavedReportRow({
  report,
  onView,
}) {
  const projectName =
    report.projectName ||
    report.project?.name ||
    null;

  return (
    <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          <FileText size={18} />
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
            {report.title ||
              "Untitled report"}
          </p>

          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span>
              {report.reportTypeLabel ||
                report.reportType ||
                "Report"}
            </span>

            {projectName ? (
              <>
                <span className="text-slate-300 dark:text-slate-700">
                  •
                </span>

                <span>
                  {projectName}
                </span>
              </>
            ) : null}

            <span className="text-slate-300 dark:text-slate-700">
              •
            </span>

            <span>
              {formatDate(
                report.createdAt
              )}
            </span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() =>
          onView(report)
        }
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        View report
      </button>
    </div>
  );
}

/* =========================================================
   ERROR
========================================================= */

function ErrorBanner({
  message,
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-400">
      <AlertTriangle
        size={18}
        className="mt-0.5 shrink-0"
      />

      <div>
        <p className="text-sm font-semibold">
          Something went wrong
        </p>

        <p className="mt-1 text-sm">
          {message}
        </p>
      </div>
    </div>
  );
}

/* =========================================================
   SAVE REPORT MODAL
========================================================= */

function SaveReportModal({
  open,
  title,
  setTitle,
  report,
  onClose,
  onSave,
  saving,
}) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm dark:bg-black/60">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl dark:border dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-5 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Save report
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Save a snapshot of this report for future reference.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-5 p-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
              Report title
            </label>

            <input
              type="text"
              value={title}
              onChange={(event) =>
                setTitle(
                  event.target.value
                )
              }
              maxLength={255}
              placeholder="Enter a report title"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-2 focus:ring-green-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-green-500 dark:focus:ring-green-950/50"
              autoFocus
            />
          </div>

          <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-950">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Snapshot
            </p>

            <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
              The current generated report data will be
              stored exactly as it exists now.
            </p>

            {report?.project?.name ? (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Project:{" "}
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {report.project.name}
                </span>
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 p-5 dark:border-slate-800 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onSave}
            disabled={
              saving ||
              !title.trim()
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-green-600 dark:hover:bg-green-500"
          >
            {saving ? (
              <Loader2
                size={16}
                className="animate-spin"
              />
            ) : (
              <Save size={16} />
            )}

            {saving
              ? "Saving..."
              : "Save report"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   MAIN REPORTS PAGE
========================================================= */

export default function Reports() {
  const [activeTab, setActiveTab] =
    useState("overview");

  const [overview, setOverview] =
    useState(EMPTY_OVERVIEW);

  const [overviewLoading, setOverviewLoading] =
    useState(true);

  const [overviewError, setOverviewError] =
    useState("");

  const [projects, setProjects] =
    useState([]);

  const [projectsLoading, setProjectsLoading] =
    useState(false);

  const [
    selectedProjectId,
    setSelectedProjectId,
  ] = useState("");

  const [
    selectedReportType,
    setSelectedReportType,
  ] = useState("summary");

  const [
    generatedReport,
    setGeneratedReport,
  ] = useState(null);

  const [
    reportLoading,
    setReportLoading,
  ] = useState(false);

  const [reportError, setReportError] =
    useState("");

  const [savedReports, setSavedReports] =
    useState([]);

  const [
    savedReportsLoading,
    setSavedReportsLoading,
  ] = useState(false);

  const [
    savedReportsError,
    setSavedReportsError,
  ] = useState("");

  const [
    saveModalOpen,
    setSaveModalOpen,
  ] = useState(false);

  const [
    saveModalContext,
    setSaveModalContext,
  ] = useState(null);

  const [saveTitle, setSaveTitle] =
    useState("");

  const [saving, setSaving] =
    useState(false);

  /* =======================================================
     LOAD OVERVIEW
  ======================================================= */

  const loadOverview =
    useCallback(async () => {
      setOverviewLoading(true);
      setOverviewError("");

      try {
        const response =
          await api.get(
            "/reports/overview"
          );

        const data =
          normalizeResponseData(
            response
          );

        setOverview({
          ...EMPTY_OVERVIEW,
          ...data,

          projects: {
            ...EMPTY_OVERVIEW.projects,
            ...(data.projects || {}),
          },

          tasks: {
            ...EMPTY_OVERVIEW.tasks,
            ...(data.tasks || {}),
          },

          team: {
            ...EMPTY_OVERVIEW.team,
            ...(data.team || {}),
          },

          financial: {
            ...EMPTY_OVERVIEW.financial,
            ...(data.financial || {}),
          },
        });
      } catch (error) {
        setOverviewError(
          getErrorMessage(
            error,
            "Unable to load company overview."
          )
        );
      } finally {
        setOverviewLoading(false);
      }
    }, []);

  /* =======================================================
     LOAD PROJECTS
  ======================================================= */

  const loadProjects =
    useCallback(async () => {
      setProjectsLoading(true);

      try {
        const response =
          await api.get(
            "/projects"
          );

        const data =
          normalizeResponseData(
            response
          );

        const projectList =
          Array.isArray(data)
            ? data
            : Array.isArray(
                data.projects
              )
            ? data.projects
            : Array.isArray(
                data.items
              )
            ? data.items
            : [];

        setProjects(
          projectList
        );

        setSelectedProjectId(
          (currentProjectId) => {
            if (
              currentProjectId ||
              projectList.length === 0
            ) {
              return currentProjectId;
            }

            const firstProject =
              projectList[0];

            return (
              firstProject.id ||
              firstProject.projectId ||
              ""
            );
          }
        );
      } catch (error) {
        console.error(
          "Load reports projects error:",
          error
        );

        setProjects([]);
      } finally {
        setProjectsLoading(false);
      }
    }, []);

  /* =======================================================
     LOAD SAVED REPORTS
  ======================================================= */

  const loadSavedReports =
    useCallback(async () => {
      setSavedReportsLoading(true);
      setSavedReportsError("");

      try {
        const response =
          await api.get(
            "/reports"
          );

        const data =
          normalizeResponseData(
            response
          );

        setSavedReports(
          Array.isArray(data)
            ? data
            : []
        );
      } catch (error) {
        setSavedReportsError(
          getErrorMessage(
            error,
            "Unable to load saved reports."
          )
        );
      } finally {
        setSavedReportsLoading(false);
      }
    }, []);

  /* =======================================================
     INITIAL LOAD
  ======================================================= */

  useEffect(() => {
    loadOverview();
    loadProjects();
    loadSavedReports();
  }, [
    loadOverview,
    loadProjects,
    loadSavedReports,
  ]);

  /* =======================================================
     GENERATE PROJECT REPORT
  ======================================================= */

  const generateProjectReport =
    useCallback(async () => {
      if (!selectedProjectId) {
        setReportError(
          "Please select a project."
        );

        return;
      }

      const config =
        PROJECT_REPORT_TYPES.find(
          (item) =>
            item.id ===
            selectedReportType
        );

      if (!config) {
        setReportError(
          "Invalid report type."
        );

        return;
      }

      setReportLoading(true);
      setReportError("");
      setGeneratedReport(null);

      try {
        const response =
          await api.get(
            config.endpoint(
              selectedProjectId
            )
          );

        setGeneratedReport(
          normalizeResponseData(
            response
          )
        );
      } catch (error) {
        setReportError(
          getErrorMessage(
            error,
            "Unable to generate project report."
          )
        );
      } finally {
        setReportLoading(false);
      }
    }, [
      selectedProjectId,
      selectedReportType,
    ]);

  /* =======================================================
     OPEN SAVE MODAL
  ======================================================= */

  const openSaveModal =
    useCallback(
      ({
        type,
        report,
        project,
      }) => {
        setSaveModalContext({
          type,
          report,
          project,
        });

        setSaveTitle(
          getReportTitle(
            type,
            project
          )
        );

        setSaveModalOpen(true);
      },
      []
    );

  /* =======================================================
     SAVE SNAPSHOT
  ======================================================= */

  const saveGeneratedReport =
    useCallback(async () => {
      if (
        !saveModalContext?.report
      ) {
        return;
      }

      if (!saveTitle.trim()) {
        return;
      }

      setSaving(true);
      setReportError("");

      try {
        const reportType =
          getReportTypeFromEndpoint(
            saveModalContext.type
          );

        const project =
          saveModalContext.project;

        const projectId =
          project?.id ||
          project?.projectId ||
          saveModalContext.report
            ?.project?.id ||
          saveModalContext.report
            ?.project?.projectId ||
          null;

        await api.post(
          "/reports",
          {
            projectId,
            reportType,
            title:
              saveTitle.trim(),
            reportData:
              saveModalContext.report,
          }
        );

        setSaveModalOpen(false);
        setSaveModalContext(null);
        setSaveTitle("");

        await loadSavedReports();

        setActiveTab("saved");
      } catch (error) {
        setReportError(
          getErrorMessage(
            error,
            "Unable to save report."
          )
        );
      } finally {
        setSaving(false);
      }
    }, [
      saveModalContext,
      saveTitle,
      loadSavedReports,
    ]);

  /* =======================================================
     VIEW SAVED REPORT
  ======================================================= */

  const viewSavedReport =
    useCallback((report) => {
      const reportData =
        report?.reportData;

      if (!reportData) {
        return;
      }

      const reportType =
        report.reportType;

      let frontendType =
        "summary";

      if (
        reportType ===
        "financial"
      ) {
        frontendType = "financial";
      }

      if (
        reportType ===
        "task_progress"
      ) {
        frontendType = "tasks";
      }

      if (
        reportType === "team"
      ) {
        frontendType = "team";
      }

      const project =
        report.project || {
          id: report.projectId,
          name:
            reportData?.project
              ?.name,
          projectCode:
            reportData?.project
              ?.projectCode ||
            reportData?.project
              ?.project_code,
        };

      setSelectedProjectId(
        project?.id ||
          report.projectId ||
          ""
      );

      setSelectedReportType(
        frontendType
      );

      setGeneratedReport(
        reportData
      );

      setActiveTab("project");
    }, []);

  return (
    <>
      <div className="min-h-full bg-slate-50 p-4 transition-colors dark:bg-slate-950 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-[1600px]">
          <div className="mb-6 overflow-x-auto">
            <div className="inline-flex min-w-full rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:min-w-0">
              {REPORT_TABS.map(
                (tab) => {
                  const Icon =
                    tab.icon;

                  const active =
                    activeTab ===
                    tab.id;

                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() =>
                        setActiveTab(
                          tab.id
                        )
                      }
                      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                        active
                          ? "bg-green-600 text-white shadow-sm dark:bg-green-600"
                          : "text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      }`}
                    >
                      <Icon
                        size={16}
                      />

                      {tab.label}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          {activeTab ===
          "overview" ? (
            <>
              {overviewError ? (
                <div className="mb-5">
                  <ErrorBanner
                    message={
                      overviewError
                    }
                  />
                </div>
              ) : null}

              <OverviewReport
                report={
                  overview
                }
                loading={
                  overviewLoading
                }
                onRefresh={
                  loadOverview
                }
              />
            </>
          ) : null}

          {activeTab ===
          "project" ? (
            <>
              {projectsLoading &&
              projects.length ===
                0 ? (
                <div className="flex min-h-[420px] items-center justify-center">
                  <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                    <Loader2
                      size={18}
                      className="animate-spin"
                    />
                    Loading projects...
                  </div>
                </div>
              ) : projects.length ===
                0 ? (
                <SectionCard>
                  <EmptyState
                    icon={
                      BriefcaseBusiness
                    }
                    title="No projects available"
                    description="Create a project before generating project reports."
                  />
                </SectionCard>
              ) : (
                <ProjectReports
                  projects={
                    projects
                  }
                  selectedProjectId={
                    selectedProjectId
                  }
                  setSelectedProjectId={
                    setSelectedProjectId
                  }
                  selectedType={
                    selectedReportType
                  }
                  setSelectedType={
                    setSelectedReportType
                  }
                  report={
                    generatedReport
                  }
                  loading={
                    reportLoading
                  }
                  error={
                    reportError
                  }
                  onGenerate={
                    generateProjectReport
                  }
                  onSave={
                    openSaveModal
                  }
                />
              )}
            </>
          ) : null}

          {activeTab ===
          "saved" ? (
            <SavedReports
              reports={
                savedReports
              }
              loading={
                savedReportsLoading
              }
              error={
                savedReportsError
              }
              onRefresh={
                loadSavedReports
              }
              onView={
                viewSavedReport
              }
            />
          ) : null}
        </div>
      </div>

      <SaveReportModal
        open={
          saveModalOpen
        }
        title={
          saveTitle
        }
        setTitle={
          setSaveTitle
        }
        report={
          saveModalContext?.report
        }
        onClose={() => {
          if (saving) {
            return;
          }

          setSaveModalOpen(
            false
          );

          setSaveModalContext(
            null
          );

          setSaveTitle("");
        }}
        onSave={
          saveGeneratedReport
        }
        saving={
          saving
        }
      />
    </>
  );
}
