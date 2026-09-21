
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  CalendarDays,
  ClipboardList,
  CloudDownload,
  DollarSign,
  FileText,
  FolderKanban,
  MessageSquare,
  Plus,
  RefreshCw,
  Users,
  WalletCards,
} from "lucide-react";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import "@/components/dashboard/charts";

import PageContainer from "@/components/layout/PageContainer";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import CreateProjectModal from "@/components/projects/CreateProjectModal";

import { useAuth } from "@/context/AuthContext";
import { getDashboard } from "@/services/dashboardService";
import { formatCurrency } from "@/utils/formatNumber";

const ease = [0.22, 1, 0.36, 1];

function money(value) {
  return `₦${formatCurrency(Number(value || 0))}`;
}

function fullName(user) {
  return (
    [user?.first_name, user?.last_name]
      .filter(Boolean)
      .join(" ")
      .trim() || "there"
  );
}

function titleCase(value) {
  return String(value || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function relativeTime(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const diff = Math.max(0, Date.now() - date.getTime());
  const minutes = Math.floor(diff / 60000);

  if (minutes < 1) return "just now";

  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours}h ago`;
  }

  return `${Math.floor(hours / 24)}d ago`;
}

function statusStyle(status) {
  const key = String(status || "").toLowerCase();

  if (key === "completed") {
    return "bg-purple-500/10 text-purple-600 dark:text-purple-400";
  }

  if (key === "planning") {
    return "bg-blue-500/10 text-blue-600 dark:text-blue-400";
  }

  if (key === "on_hold") {
    return "bg-amber-500/10 text-amber-600 dark:text-amber-400";
  }

  return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
}

function Stat({
  icon: Icon,
  label,
  value,
  detail,
  delay,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.45,
        delay,
        ease,
      }}
      className="min-w-0"
    >
      <Card className="h-full min-w-0 rounded-3xl p-4 sm:p-5">
        <div className="flex min-w-0 items-start justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <p className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground sm:text-xs">
              {label}
            </p>

            <p className="mt-2 truncate text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {value}
            </p>

            <p className="mt-1 truncate text-xs text-muted-foreground">
              {detail}
            </p>
          </div>

          <div className="shrink-0 rounded-2xl border border-emerald-500/15 bg-emerald-500/10 p-2.5 text-emerald-600 dark:text-emerald-400 sm:p-3">
            <Icon size={18} />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

function Section({
  title,
  subtitle,
  action,
  children,
  delay = 0,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.5,
        delay,
        ease,
      }}
      className="min-w-0"
    >
      <Card className="min-w-0 rounded-3xl p-4 sm:p-6 sm:p-7">
        <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight">
              {title}
            </h2>

            {subtitle && (
              <p className="mt-1 text-sm leading-5 text-muted-foreground">
                {subtitle}
              </p>
            )}
          </div>

          {action && (
            <div className="shrink-0">
              {action}
            </div>
          )}
        </div>

        {children}
      </Card>
    </motion.div>
  );
}

function Empty({ text }) {
  return (
    <div className="rounded-2xl border border-dashed border-border p-5 text-center text-sm leading-5 text-muted-foreground sm:p-7">
      {text}
    </div>
  );
}

function QuickLink({
  icon: Icon,
  title,
  text,
  href,
}) {
  return (
    <Link to={href} className="block min-w-0">
      <Card className="h-full min-w-0 rounded-3xl p-4 transition hover:-translate-y-1 sm:p-6">
        <div className="flex min-w-0 items-start gap-3 sm:gap-4">
          <div className="shrink-0 rounded-2xl bg-emerald-500/10 p-2.5 text-emerald-600 dark:text-emerald-400 sm:p-3">
            <Icon size={20} />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="truncate font-bold">
              {title}
            </h3>

            <p className="mt-1 line-clamp-2 text-sm leading-5 text-muted-foreground">
              {text}
            </p>
          </div>

          <ArrowUpRight
            size={16}
            className="mt-1 shrink-0 text-muted-foreground"
          />
        </div>
      </Card>
    </Link>
  );
}

function ChartCard({
  title,
  subtitle,
  children,
  delay = 0,
}) {
  return (
    <motion.div
      initial={{
        opacity: 0,
        y: 18,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: 0.55,
        delay,
        ease,
      }}
      className="h-full min-w-0"
    >
      <Card className="h-full min-w-0 overflow-hidden rounded-3xl p-4 sm:p-6 sm:p-7">
        <div className="mb-5 min-w-0 sm:mb-6">
          <h2 className="truncate text-lg font-bold tracking-tight sm:text-xl">
            {title}
          </h2>

          <p className="mt-1 line-clamp-2 text-sm leading-5 text-muted-foreground">
            {subtitle}
          </p>
        </div>

        {children}
      </Card>
    </motion.div>
  );
}

export default function Dashboard() {
  const {
    user,
    company,
    isClient,
  } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);

  const load = useCallback(
    async (silent = false) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const dashboard = await getDashboard();

        setData(dashboard);
      } catch (error) {
        toast.error(
          error.response?.data?.message ||
            error.message ||
            "Unable to load dashboard."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  const summary = data?.summary || {};

  const projects = data?.projects || [];
  const tasks = data?.tasks || [];
  const events = data?.events || [];
  const activities = data?.activities || [];
  const workers = data?.workers || [];
  const clients = data?.clients || [];
  const documents = data?.documents || [];
  const conversations = data?.conversations || [];
  const expenses = data?.expenses || [];
  const reports = data?.reports || [];

  const greeting = useMemo(() => {
    const hour = new Date().getHours();

    if (hour < 12) {
      return "Good morning";
    }

    if (hour < 18) {
      return "Good afternoon";
    }

    return "Good evening";
  }, []);

  const chartMetrics = useMemo(() => {
    const planningProjects = projects.filter(
      (project) =>
        String(project.status || "").toLowerCase() ===
        "planning"
    ).length;

    const activeProjects = projects.filter((project) => {
      const status = String(project.status || "").toLowerCase();

      return (
        status === "active" ||
        status === "in_progress"
      );
    }).length;

    const completedProjects = projects.filter(
      (project) =>
        String(project.status || "").toLowerCase() ===
        "completed"
    ).length;

    const delayedProjects = projects.filter(
      (project) =>
        String(project.status || "").toLowerCase() ===
        "on_hold"
    ).length;

    const planningBudget = projects
      .filter(
        (project) =>
          String(project.status || "").toLowerCase() ===
          "planning"
      )
      .reduce(
        (sum, project) =>
          sum + Number(project.budget || 0),
        0
      );

    const activeBudget = projects
      .filter((project) => {
        const status = String(
          project.status || ""
        ).toLowerCase();

        return (
          status === "active" ||
          status === "in_progress"
        );
      })
      .reduce(
        (sum, project) =>
          sum + Number(project.budget || 0),
        0
      );

    const completedBudget = projects
      .filter(
        (project) =>
          String(project.status || "").toLowerCase() ===
          "completed"
      )
      .reduce(
        (sum, project) =>
          sum + Number(project.budget || 0),
        0
      );

    const delayedBudget = projects
      .filter(
        (project) =>
          String(project.status || "").toLowerCase() ===
          "on_hold"
      )
      .reduce(
        (sum, project) =>
          sum + Number(project.budget || 0),
        0
      );

    const totalBudget =
      planningBudget +
      activeBudget +
      completedBudget +
      delayedBudget;

    const averageProgress = projects.length
      ? Math.round(
          projects.reduce(
            (sum, project) =>
              sum + Number(project.progress || 0),
            0
          ) / projects.length
        )
      : Number(summary.average_task_progress || 0);

    return {
      planningProjects,
      activeProjects,
      completedProjects,
      delayedProjects,
      planningBudget,
      activeBudget,
      completedBudget,
      delayedBudget,
      totalBudget:
        totalBudget ||
        Number(summary.total_project_budget || 0),
      averageProgress,
      totalProjects:
        Number(summary.total_projects || 0) ||
        projects.length,
    };
  }, [projects, summary]);

  const projectStatusChart = useMemo(
    () => ({
      labels: [
        "Planning",
        "Active",
        "Completed",
        "Delayed",
      ],

      datasets: [
        {
          label: "Projects",

          data: [
            chartMetrics.planningProjects,
            chartMetrics.activeProjects,
            chartMetrics.completedProjects,
            chartMetrics.delayedProjects,
          ],

          backgroundColor: [
            "#3b82f6",
            "#16a34a",
            "#8b5cf6",
            "#ef4444",
          ],

          borderRadius: 12,
          borderSkipped: false,
          maxBarThickness: 50,
        },
      ],
    }),
    [chartMetrics]
  );

  const projectStatusOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,

      plugins: {
        legend: {
          display: false,
        },

        tooltip: {
          backgroundColor: "#0f172a",
          titleColor: "#fff",
          bodyColor: "#fff",
          padding: 12,

          callbacks: {
            label(context) {
              const value =
                Number(context.raw) || 0;

              return `${value} project${
                value === 1 ? "" : "s"
              }`;
            },
          },
        },
      },

      scales: {
        x: {
          grid: {
            display: false,
          },

          ticks: {
            color: "#64748b",

            font: {
              weight: "600",
              size: 11,
            },

            maxRotation: 0,
            minRotation: 0,
          },
        },

        y: {
          beginAtZero: true,

          ticks: {
            precision: 0,
            stepSize: 1,
            color: "#64748b",
            font: {
              size: 10,
            },
          },

          grid: {
            color: "#e2e8f0",
          },
        },
      },
    }),
    []
  );

  const projectProgressItems = useMemo(() => {
    const total =
      chartMetrics.totalProjects || 1;

    return [
      {
        label: "Completed",
        value: chartMetrics.completedProjects,
        percent: Math.round(
          (chartMetrics.completedProjects / total) *
            100
        ),
        color: "#22c55e",
      },

      {
        label: "Active",
        value: chartMetrics.activeProjects,
        percent: Math.round(
          (chartMetrics.activeProjects / total) *
            100
        ),
        color: "#3b82f6",
      },

      {
        label: "Planning",
        value: chartMetrics.planningProjects,
        percent: Math.round(
          (chartMetrics.planningProjects / total) *
            100
        ),
        color: "#a855f7",
      },

      {
        label: "Delayed",
        value: chartMetrics.delayedProjects,
        percent: Math.round(
          (chartMetrics.delayedProjects / total) *
            100
        ),
        color: "#ef4444",
      },
    ];
  }, [chartMetrics]);

  const projectProgressChart = useMemo(
    () => ({
      labels: projectProgressItems.map(
        (item) => item.label
      ),

      datasets: [
        {
          data: projectProgressItems.map(
            (item) => item.value
          ),

          backgroundColor:
            projectProgressItems.map(
              (item) => item.color
            ),

          borderWidth: 0,
        },
      ],
    }),
    [projectProgressItems]
  );

  const projectProgressOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,

      cutout: "72%",

      plugins: {
        legend: {
          display: false,
        },
      },
    }),
    []
  );

  const budgetChartData = useMemo(
    () => ({
      labels: [
        "Planning",
        "Active",
        "Completed",
        "Delayed",
      ],

      datasets: [
        {
          data: [
            chartMetrics.planningBudget,
            chartMetrics.activeBudget,
            chartMetrics.completedBudget,
            chartMetrics.delayedBudget,
          ],

          backgroundColor: [
            "#3b82f6",
            "#16a34a",
            "#8b5cf6",
            "#ef4444",
          ],

          borderWidth: 0,
          hoverOffset: 8,
        },
      ],
    }),
    [chartMetrics]
  );

  const budgetChartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,

      cutout: "72%",

      plugins: {
        legend: {
          display: false,
        },
      },
    }),
    []
  );

  const plannedVsActualData = useMemo(() => {
    const now = new Date();

    return projects
      .map((project) => {
        const startValue =
          project.start_date ||
          project.startDate;

        const endValue =
          project.expected_end_date ||
          project.end_date ||
          project.endDate;

        if (!startValue || !endValue) {
          return null;
        }

        const start = new Date(startValue);
        const end = new Date(endValue);

        if (
          Number.isNaN(start.getTime()) ||
          Number.isNaN(end.getTime()) ||
          end <= start
        ) {
          return null;
        }

        const totalDuration =
          end.getTime() - start.getTime();

        const elapsedDuration =
          now.getTime() - start.getTime();

        const elapsedPercent =
          (elapsedDuration / totalDuration) * 100;

        const plannedProgress = Math.min(
          100,
          Math.max(0, elapsedPercent)
        );

        const actualProgress = Math.min(
          100,
          Math.max(
            0,
            Number(project.progress || 0)
          )
        );

        return {
          projectName:
            project.name ||
            project.project_name ||
            "Project",

          plannedProgress: Math.round(
            plannedProgress
          ),

          actualProgress: Math.round(
            actualProgress
          ),

          start,
          end,
        };
      })
      .filter(Boolean)
      .sort(
        (a, b) =>
          a.end.getTime() -
          b.end.getTime()
      )
      .slice(0, 8);
  }, [projects]);

  const plannedVsActualChart = useMemo(() => {
    if (!plannedVsActualData.length) {
      return {
        labels: [],
        datasets: [],
      };
    }

    return {
      labels: plannedVsActualData.map(
        (item) => item.projectName
      ),

      datasets: [
        {
          label: "Planned progress",

          data: plannedVsActualData.map(
            (item) =>
              item.plannedProgress
          ),

          borderColor: "#94a3b8",
          backgroundColor:
            "rgba(148, 163, 184, 0.12)",

          borderWidth: 2,
          borderDash: [7, 5],

          pointRadius: 4,
          pointHoverRadius: 6,

          tension: 0.35,

          fill: false,
        },

        {
          label: "Actual progress",

          data: plannedVsActualData.map(
            (item) =>
              item.actualProgress
          ),

          borderColor: "#16a34a",
          backgroundColor:
            "rgba(22, 163, 74, 0.12)",

          borderWidth: 3,

          pointRadius: 4,
          pointHoverRadius: 6,

          tension: 0.35,

          fill: true,
        },
      ],
    };
  }, [plannedVsActualData]);

  const plannedVsActualOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,

      interaction: {
        intersect: false,
        mode: "index",
      },

      plugins: {
        legend: {
          position: "top",

          align: "end",

          labels: {
            usePointStyle: true,
            pointStyle: "circle",
            padding: 18,

            color: "#64748b",

            font: {
              size: 11,
              weight: "600",
            },
          },
        },

        tooltip: {
          backgroundColor: "#0f172a",
          titleColor: "#fff",
          bodyColor: "#fff",
          padding: 12,

          callbacks: {
            label(context) {
              return `${context.dataset.label}: ${context.raw}%`;
            },
          },
        },
      },

      scales: {
        x: {
          grid: {
            display: false,
          },

          ticks: {
            color: "#64748b",

            font: {
              size: 10,
              weight: "600",
            },

            maxRotation: 0,
            minRotation: 0,

            callback(value) {
              const label =
                this.getLabelForValue(value);

              return label.length > 18
                ? `${label.slice(0, 18)}…`
                : label;
            },
          },
        },

        y: {
          min: 0,
          max: 100,

          ticks: {
            color: "#64748b",

            callback(value) {
              return `${value}%`;
            },
          },

          grid: {
            color: "#e2e8f0",
          },
        },
      },
    }),
    []
  );

  const progress = Number(
    summary.average_task_progress || 0
  );

  const budgetUtilization = Number(
    summary.budget_utilization || 0
  );

  const topProjects = useMemo(
    () =>
      [...projects]
        .sort(
          (a, b) =>
            Number(b.progress || 0) -
            Number(a.progress || 0)
        )
        .slice(0, 5),
    [projects]
  );

  if (loading && !data) {
    return (
      <PageContainer>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map(
            (_, index) => (
              <div
                key={index}
                className="h-32 animate-pulse rounded-3xl bg-muted"
              />
            )
          )}
        </div>
      </PageContainer>
    );
  }

  return (
    <>
      <PageContainer>
        <motion.div
          initial={{
            opacity: 0,
            y: 12,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration: 0.45,
            ease,
          }}
          className="min-w-0 space-y-6 sm:space-y-8"
        >
          {/* HEADER */}

          <div className="flex min-w-0 flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
                {company?.name ||
                  "SiteVoxa workspace"}
              </p>

              <h1 className="mt-2 break-words text-2xl font-bold tracking-[-0.04em] text-foreground sm:text-3xl md:text-4xl">
                {greeting},{" "}
                {fullName(user)}{" "}
                <span aria-hidden="true">
                  👋
                </span>
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                Your live construction command
                center. Projects, tasks, people,
                documents, money, schedules and
                communications — all in one view.
              </p>
            </div>

            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
              <Button
                variant="outline"
                onClick={() => load(true)}
                disabled={refreshing}
                leftIcon={
                  <RefreshCw
                    size={17}
                    className={
                      refreshing
                        ? "animate-spin"
                        : ""
                    }
                  />
                }
                className="w-full sm:w-auto"
              >
                Refresh
              </Button>

              {!isClient && (
                <Button
                  onClick={() =>
                    setProjectModalOpen(true)
                  }
                  leftIcon={<Plus size={17} />}
                  className="w-full sm:w-auto"
                >
                  New Project
                </Button>
              )}
            </div>
          </div>

          {/* KPI CARDS */}

          <div className="grid min-w-0 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
            <Stat
              icon={FolderKanban}
              label="Projects"
              value={
                summary.total_projects || 0
              }
              detail={`${summary.active_projects || 0} active · ${
                summary.completed_projects || 0
              } completed`}
              delay={0.05}
            />

            <Stat
              icon={ClipboardList}
              label="Tasks"
              value={
                summary.total_tasks || 0
              }
              detail={`${summary.overdue_tasks || 0} overdue · ${
                summary.in_progress_tasks || 0
              } in progress`}
              delay={0.1}
            />

            <Stat
              icon={Users}
              label={
                isClient
                  ? "Clients"
                  : "Workforce"
              }
              value={
                isClient
                  ? summary.total_clients || 0
                  : summary.total_workers || 0
              }
              detail={
                isClient
                  ? `${
                      summary.active_clients || 0
                    } active records`
                  : `${
                      summary.active_workers || 0
                    } active workers`
              }
              delay={0.15}
            />

            <Stat
              icon={WalletCards}
              label="Budget utilization"
              value={`${budgetUtilization}%`}
              detail={`${money(
                summary.total_expenses
              )} spent of ${money(
                summary.total_project_budget
              )}`}
              delay={0.2}
            />
          </div>

          {/* PRIMARY CHARTS */}

          <div className="grid min-w-0 gap-5 md:gap-6 xl:grid-cols-2">
            <ChartCard
              title="Project Status"
              subtitle="Live overview of every project"
              delay={0.25}
            >
              <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
                  <div className="min-w-0 rounded-2xl bg-muted/50 p-3 sm:p-4">
                    <p className="truncate text-[9px] font-semibold uppercase tracking-wide text-muted-foreground sm:text-[10px]">
                      Progress
                    </p>

                    <p className="mt-2 text-lg font-bold sm:text-xl">
                      {chartMetrics.averageProgress}%
                    </p>
                  </div>

                  <div className="min-w-0 rounded-2xl bg-muted/50 p-3 sm:p-4">
                    <p className="truncate text-[9px] font-semibold uppercase tracking-wide text-muted-foreground sm:text-[10px]">
                      Active
                    </p>

                    <p className="mt-2 text-lg font-bold text-emerald-600 dark:text-emerald-400 sm:text-xl">
                      {chartMetrics.activeProjects}
                    </p>
                  </div>

                  <div className="col-span-2 min-w-0 rounded-2xl bg-muted/50 p-3 sm:col-span-1 sm:p-4">
                    <p className="truncate text-[9px] font-semibold uppercase tracking-wide text-muted-foreground sm:text-[10px]">
                      Completed
                    </p>

                    <p className="mt-2 text-lg font-bold text-purple-600 dark:text-purple-400 sm:text-xl">
                      {chartMetrics.completedProjects}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-emerald-500/10 px-4 py-3 text-left sm:shrink-0 sm:text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                    Total
                  </p>

                  <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 sm:text-2xl">
                    {chartMetrics.totalProjects}
                  </p>
                </div>
              </div>

              <div className="mt-6 h-56 min-w-0 sm:mt-7 sm:h-72">
                <Bar
                  data={projectStatusChart}
                  options={projectStatusOptions}
                />
              </div>
            </ChartCard>

            <ChartCard
              title="Budget Overview"
              subtitle="Live allocation across all projects"
              delay={0.3}
            >
              <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Total Budget
                  </p>

                  <h2 className="mt-1 truncate text-xl font-bold text-emerald-600 dark:text-emerald-400 sm:text-2xl">
                    {money(
                      chartMetrics.totalBudget
                    )}
                  </h2>
                </div>

                <div className="self-start rounded-2xl bg-emerald-500/10 px-4 py-3 text-left sm:shrink-0 sm:text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Utilized
                  </p>

                  <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 sm:text-xl">
                    {budgetUtilization}%
                  </p>
                </div>
              </div>

              <div className="mt-5 flex justify-center sm:mt-6">
                <div className="h-44 w-44 sm:h-52 sm:w-52">
                  <Doughnut
                    data={budgetChartData}
                    options={budgetChartOptions}
                  />
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
                {[
                  {
                    title: "Planning",
                    value:
                      chartMetrics.planningBudget,
                    color:
                      "bg-blue-500",
                  },
                  {
                    title: "Active",
                    value:
                      chartMetrics.activeBudget,
                    color:
                      "bg-green-500",
                  },
                  {
                    title: "Completed",
                    value:
                      chartMetrics.completedBudget,
                    color:
                      "bg-purple-500",
                  },
                  {
                    title: "Delayed",
                    value:
                      chartMetrics.delayedBudget,
                    color:
                      "bg-red-500",
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="min-w-0 rounded-2xl border border-border/70 bg-muted/30 p-3 transition hover:-translate-y-0.5 hover:shadow-sm sm:p-4"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-3 w-3 shrink-0 rounded-full ${item.color}`}
                      />

                      <span className="truncate text-sm font-semibold">
                        {item.title}
                      </span>
                    </div>

                    <p className="mt-3 truncate text-sm font-bold sm:text-base">
                      {money(item.value)}
                    </p>
                  </div>
                ))}
              </div>
            </ChartCard>
          </div>

          {/* SECOND CHART ROW */}

          <div className="grid min-w-0 gap-5 md:gap-6 xl:grid-cols-[0.85fr_1.15fr]">
            <ChartCard
              title="Project Progress"
              subtitle="Live distribution of projects"
              delay={0.35}
            >
              <div className="relative mx-auto h-48 w-48 sm:h-56 sm:w-56">
                <Doughnut
                  data={projectProgressChart}
                  options={
                    projectProgressOptions
                  }
                />

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold sm:text-3xl">
                    {
                      chartMetrics.totalProjects
                    }
                  </span>

                  <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground sm:text-xs">
                    Projects
                  </span>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {projectProgressItems.map(
                  (item) => (
                    <div
                      key={item.label}
                      className="flex min-w-0 items-center justify-between gap-3 text-sm"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              item.color,
                          }}
                        />

                        <span className="truncate">
                          {item.label}
                        </span>
                      </div>

                      <span className="shrink-0 font-medium">
                        {item.value}{" "}
                        ({item.percent}%)
                      </span>
                    </div>
                  )
                )}
              </div>
            </ChartCard>

            <ChartCard
              title="Planned vs Actual Progress"
              subtitle="Current progress compared with each project's scheduled timeline"
              delay={0.4}
            >
              {plannedVsActualData.length ? (
                <>
                  <div className="rounded-2xl border border-border/70 bg-muted/20 p-3 sm:p-4">
                    <div className="flex flex-col gap-2 text-xs text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5 sm:gap-y-2">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-0.5 w-6 border-t-2 border-dashed border-slate-400" />
                        Planned schedule position
                      </span>

                      <span className="inline-flex items-center gap-2">
                        <span className="h-0.5 w-6 bg-emerald-500" />
                        Actual progress
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 h-56 min-w-0 overflow-hidden sm:mt-6 sm:h-72">
                    <Line
                      data={plannedVsActualChart}
                      options={
                        plannedVsActualOptions
                      }
                    />
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {plannedVsActualData
                      .slice(0, 4)
                      .map((item) => {
                        const variance =
                          item.actualProgress -
                          item.plannedProgress;

                        return (
                          <div
                            key={item.projectName}
                            className="min-w-0 rounded-2xl border border-border/70 bg-muted/30 p-3 sm:p-4"
                          >
                            <div className="flex min-w-0 items-center justify-between gap-3">
                              <p className="min-w-0 truncate text-sm font-semibold">
                                {item.projectName}
                              </p>

                              <span
                                className={
                                  variance >= 0
                                    ? "shrink-0 rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400"
                                    : "shrink-0 rounded-full bg-red-500/10 px-2 py-1 text-[10px] font-bold text-red-600 dark:text-red-400"
                                }
                              >
                                {variance >= 0
                                  ? "+"
                                  : ""}
                                {variance}%
                              </span>
                            </div>

                            <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                              <span>
                                Planned{" "}
                                {item.plannedProgress}%
                              </span>

                              <span>
                                Actual{" "}
                                {item.actualProgress}%
                              </span>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </>
              ) : (
                <div className="flex min-h-[280px] items-center justify-center sm:min-h-[360px]">
                  <Empty text="Add project start and expected end dates to see planned vs actual progress." />
                </div>
              )}
            </ChartCard>
          </div>

          {/* PORTFOLIO COMMAND CENTER */}

          <Section
            title="Portfolio command center"
            subtitle="Live project progress pulled directly from your workspace."
            delay={0.45}
          >
            <div className="rounded-2xl border border-border/70 bg-muted/30 p-4 sm:p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Average task progress
                  </p>

                  <p className="mt-1 text-2xl font-bold sm:text-3xl">
                    {progress}%
                  </p>
                </div>

                <p className="text-sm text-muted-foreground">
                  {summary.completed_tasks ||
                    0}{" "}
                  completed tasks
                </p>
              </div>

              <div className="mt-5 h-3 overflow-hidden rounded-full bg-muted">
                <motion.div
                  initial={{
                    width: 0,
                  }}
                  animate={{
                    width: `${progress}%`,
                  }}
                  transition={{
                    duration: 1,
                    ease,
                  }}
                  className="h-full rounded-full bg-emerald-500"
                />
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {topProjects.map(
                (project, index) => (
                  <motion.div
                    key={project.id}
                    initial={{
                      opacity: 0,
                      x: -10,
                    }}
                    animate={{
                      opacity: 1,
                      x: 0,
                    }}
                    transition={{
                      delay:
                        0.5 +
                        index * 0.05,
                    }}
                    className="min-w-0 rounded-2xl border border-border/70 p-3 transition hover:-translate-y-0.5 hover:shadow-sm sm:p-4"
                  >
                    <div className="flex min-w-0 items-start justify-between gap-3 sm:items-center sm:gap-4">
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/projects/${project.id}`}
                          className="block truncate font-semibold hover:text-emerald-600 dark:hover:text-emerald-400"
                        >
                          {project.name}
                        </Link>

                        <div className="mt-1 flex min-w-0 flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusStyle(
                              project.status
                            )}`}
                          >
                            {titleCase(
                              project.status
                            )}
                          </span>

                          <span className="text-xs text-muted-foreground">
                            {project.task_count ||
                              0}{" "}
                            tasks
                          </span>
                        </div>
                      </div>

                      <span className="shrink-0 text-sm font-bold">
                        {project.progress ||
                          0}
                        %
                      </span>
                    </div>

                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        initial={{
                          width: 0,
                        }}
                        animate={{
                          width: `${
                            project.progress ||
                            0
                          }%`,
                        }}
                        transition={{
                          duration: 0.7,
                          delay:
                            0.4 +
                            index *
                              0.05,
                        }}
                        className="h-full rounded-full bg-emerald-500"
                      />
                    </div>
                  </motion.div>
                )
              )}

              {!topProjects.length && (
                <Empty text="No projects have been created in this workspace yet." />
              )}
            </div>
          </Section>

          {/* WORKSPACE PULSE */}

          <div className="grid min-w-0 gap-5 md:gap-6 xl:grid-cols-2">
            <Section
              title="Workspace pulse"
              subtitle="Everything needing attention."
              delay={0.5}
            >
              <div className="space-y-3">
                {[
                  [
                    CircleAlert,
                    "Overdue tasks",
                    summary.overdue_tasks ||
                      0,
                    "/tasks",
                  ],
                  [
                    CalendarDays,
                    "Upcoming events",
                    summary.upcoming_events ||
                      0,
                    "/calendar",
                  ],
                  [
                    MessageSquare,
                    "Unread messages",
                    summary.unread_messages ||
                      0,
                    "/messages",
                  ],
                  [
                    FileText,
                    "Documents",
                    summary.total_documents ||
                      0,
                    "/documents",
                  ],
                  [
                    BellIcon,
                    "Notifications",
                    summary.unread_notifications ||
                      0,
                    "/notifications",
                  ],
                ].map(
                  ([
                    Icon,
                    label,
                    value,
                    href,
                  ]) => (
                    <Link
                      key={label}
                      to={href}
                      className="group flex min-w-0 items-center gap-3 rounded-2xl border border-border/70 p-3 transition hover:-translate-y-0.5 hover:border-emerald-500/20 hover:bg-emerald-500/[0.03] sm:p-4"
                    >
                      <span className="shrink-0 rounded-xl bg-emerald-500/10 p-2.5 text-emerald-600 dark:text-emerald-400">
                        <Icon size={17} />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">
                          {label}
                        </span>

                        <span className="block truncate text-xs text-muted-foreground">
                          Open module
                        </span>
                      </span>

                      <strong className="shrink-0 text-lg">
                        {value}
                      </strong>

                      <ArrowUpRight
                        size={15}
                        className="shrink-0 text-muted-foreground transition group-hover:translate-x-0.5"
                      />
                    </Link>
                  )
                )}
              </div>
            </Section>

            <Section
              title="Upcoming work"
              subtitle="Tasks closest to their due dates."
              action={
                <Link
                  className="text-sm font-semibold text-emerald-600"
                  to="/tasks"
                >
                  View all
                </Link>
              }
              delay={0.55}
            >
              <div className="space-y-3">
                {tasks
                  .slice(0, 6)
                  .map((task) => (
                    <Link
                      to={`/projects/${task.project_id}/tasks`}
                      key={task.id}
                      className="flex min-w-0 items-start gap-3 rounded-2xl border border-border/70 p-3 transition hover:bg-muted/40 sm:p-4"
                    >
                      <span className="mt-0.5 shrink-0 rounded-xl bg-amber-500/10 p-2 text-amber-600">
                        <ClipboardList size={16} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {task.title}
                        </p>

                        <p className="mt-1 truncate text-xs text-muted-foreground">
                          {task.project_name}{" "}
                          ·{" "}
                          {task.assignee_name?.trim() ||
                            "Unassigned"}
                        </p>
                      </div>

                      <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-[10px] font-semibold capitalize">
                        {task.priority}
                      </span>
                    </Link>
                  ))}

                {!tasks.length && (
                  <Empty text="No outstanding tasks." />
                )}
              </div>
            </Section>
          </div>

          {/* SCHEDULE + ACTIVITY */}

          <div className="grid min-w-0 gap-5 md:gap-6 xl:grid-cols-2">
            <Section
              title="Schedule"
              subtitle="Upcoming calendar events across your projects."
              action={
                <Link
                  className="text-sm font-semibold text-emerald-600"
                  to="/calendar"
                >
                  Calendar
                </Link>
              }
              delay={0.6}
            >
              <div className="space-y-3">
                {events
                  .slice(0, 6)
                  .map((event) => (
                    <div
                      key={event.id}
                      className="flex min-w-0 items-start gap-3 rounded-2xl border border-border/70 p-3 sm:p-4"
                    >
                      <span className="shrink-0 rounded-xl bg-blue-500/10 p-2 text-blue-600">
                        <CalendarDays size={16} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {event.title}
                        </p>

                        <p className="mt-1 truncate text-xs text-muted-foreground">
                          {new Date(
                            event.start_at
                          ).toLocaleString()}{" "}
                          ·{" "}
                          {event.project_name ||
                            "Company event"}
                        </p>
                      </div>
                    </div>
                  ))}

                {!events.length && (
                  <Empty text="No upcoming events scheduled." />
                )}
              </div>
            </Section>

            <Section
              title="Recent activity"
              subtitle="Live actions from your team."
              delay={0.65}
            >
              <div className="space-y-4">
                {activities
                  .slice(0, 6)
                  .map((item) => (
                    <div
                      key={item.id}
                      className="flex min-w-0 gap-3"
                    >
                      <div className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500 ring-4 ring-emerald-500/10" />

                      <div className="min-w-0">
                        <p className="text-sm leading-5">
                          <strong>
                            {item.actor_name?.trim() ||
                              "System"}
                          </strong>{" "}
                          {item.title?.toLowerCase()}
                        </p>

                        <p className="mt-1 truncate text-xs text-muted-foreground">
                          {item.project_name ||
                            "Workspace"}{" "}
                          ·{" "}
                          {relativeTime(
                            item.created_at
                          )}
                        </p>
                      </div>
                    </div>
                  ))}

                {!activities.length && (
                  <Empty text="Activity will appear here as your team works." />
                )}
              </div>
            </Section>
          </div>

          {/* PEOPLE / DOCUMENTS / FINANCE */}

          <div className="grid min-w-0 gap-5 md:gap-6 xl:grid-cols-2">
            <Section
              title="People & clients"
              subtitle="Your latest relationship and workforce records."
              delay={0.7}
            >
              <div className="space-y-3">
                {(isClient
                  ? clients
                  : workers
                )
                  .slice(0, 6)
                  .map((item) => {
                    const name =
                      item.company_name ||
                      `${item.first_name || ""} ${
                        item.last_name || ""
                      }`.trim() ||
                      "SiteVoxa user";

                    return (
                      <div
                        key={item.id}
                        className="flex min-w-0 items-center gap-3 rounded-2xl border border-border/70 p-3"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-xs font-bold text-emerald-600">
                          {name
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">
                            {name}
                          </p>

                          <p className="truncate text-xs text-muted-foreground">
                            {isClient
                              ? `${
                                  item.project_count ||
                                  0
                                } projects · ${
                                  item.status ||
                                  "active"
                                }`
                              : `${
                                  item.trade ||
                                  "Construction team"
                                } · ${titleCase(
                                  item.availability
                                )}`}
                          </p>
                        </div>
                      </div>
                    );
                  })}

                {!(isClient
                  ? clients
                  : workers
                ).length && (
                  <Empty text="No records yet." />
                )}
              </div>
            </Section>

            <Section
              title="Documents & finance"
              subtitle="Latest operational records."
              delay={0.75}
            >
              <div className="space-y-3">
                {documents
                  .slice(0, 3)
                  .map((doc) => (
                    <Link
                      key={doc.id}
                      to="/documents"
                      className="flex min-w-0 gap-3 rounded-2xl border border-border/70 p-3 transition hover:bg-muted/40"
                    >
                      <FileText
                        size={17}
                        className="mt-0.5 shrink-0 text-emerald-500"
                      />

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {doc.name}
                        </p>

                        <p className="mt-1 truncate text-xs text-muted-foreground">
                          {doc.project_name ||
                            "Company document"}
                        </p>
                      </div>
                    </Link>
                  ))}

                {!isClient &&
                  expenses
                    .slice(0, 3)
                    .map((expense) => (
                      <Link
                        key={expense.id}
                        to="/budget"
                        className="flex min-w-0 gap-3 rounded-2xl border border-border/70 p-3 transition hover:bg-muted/40"
                      >
                        <DollarSign
                          size={17}
                          className="mt-0.5 shrink-0 text-amber-500"
                        />

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">
                            {expense.description}
                          </p>

                          <p className="mt-1 truncate text-xs text-muted-foreground">
                            {expense.project_name}{" "}
                            ·{" "}
                            {new Date(
                              expense.expense_date
                            ).toLocaleDateString()}
                          </p>
                        </div>

                        <strong className="shrink-0 text-sm">
                          {money(
                            expense.amount
                          )}
                        </strong>
                      </Link>
                    ))}

                {!documents.length &&
                  (!expenses.length ||
                    isClient) && (
                    <Empty text="No documents or financial records yet." />
                  )}
              </div>
            </Section>
          </div>

          {/* QUICK LINKS */}

          <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {!isClient && (
              <QuickLink
                icon={CloudDownload}
                title="Site Mode"
                text="Prepare projects for offline field work."
                href="/site-mode"
              />
            )}

            <QuickLink
              icon={MessageSquare}
              title="Messages"
              text={`${conversations.length} recent conversations · ${
                summary.unread_messages || 0
              } unread`}
              href="/messages"
            />

            <QuickLink
              icon={FileText}
              title="Reports"
              text={`${reports.length} saved reports available in this workspace.`}
              href="/reports"
            />
          </div>
        </motion.div>
      </PageContainer>

      <CreateProjectModal
        open={projectModalOpen}
        onClose={() => {
          setProjectModalOpen(false);
          load(true);
        }}
      />
    </>
  );
}

function BellIcon(props) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

function CircleAlert(props) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v4" />
      <path d="M12 16h.01" />
    </svg>
  );
}
