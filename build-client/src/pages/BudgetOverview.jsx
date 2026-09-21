import DropdownSelect from "@/components/ui/DropdownSelect";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Building2,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Eye,
  FolderKanban,
  Loader2,
  RefreshCw,
  ReceiptText,
  Search,
  SlidersHorizontal,
  Tag,
  TrendingUp,
  UserRound,
  Users,
  Wallet,
  X,
} from "lucide-react";
import api from "../services/api";

const EMPTY_FILTERS = {
  search: "",
  projectId: "",
  personId: "",
  category: "",
  vendor: "",
  startDate: "",
  endDate: "",
  minAmount: "",
  maxAmount: "",
};

const DEFAULT_PAGINATION = {
  page: 1,
  limit: 25,
  total: 0,
  totalPages: 1,
};

const EMPTY_EXPLORER = {
  expenses: [],
  pagination: DEFAULT_PAGINATION,
  filterOptions: {
    projects: [],
    people: [],
    categories: [],
  },
};

const EMPTY_ANALYTICS = {
  summary: {
    expenseCount: 0,
    totalAmount: 0,
    averageAmount: 0,
    largestAmount: 0,
  },
  categoryBreakdown: [],
  personBreakdown: [],
  projectBreakdown: [],
  monthlyBreakdown: [],
};

const formatCurrency = (value) => {
  const amount = Number(value || 0);

  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(amount);
};

const formatNumber = (value) => {
  return new Intl.NumberFormat("en-NG").format(Number(value || 0));
};

const formatPercentage = (value) => {
  return `${Number(value || 0).toFixed(1)}%`;
};

const formatDate = (value) => {
  if (!value) return "—";

  const stringValue = String(value);

  const date = /^\d{4}-\d{2}-\d{2}$/.test(stringValue)
    ? new Date(`${stringValue}T00:00:00`)
    : new Date(stringValue);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const formatDateTime = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const getProjectStatusLabel = (status) => {
  if (!status) return "Unknown";

  return String(status)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const getUtilizationClass = (utilization) => {
  const value = Number(utilization || 0);

  if (value > 100) {
    return "bg-red-100 text-red-700";
  }

  if (value >= 90) {
    return "bg-amber-100 text-amber-700";
  }

  return "bg-emerald-100 text-emerald-700";
};

const getCategoryLabel = (category) => {
  if (!category) return "Uncategorized";

  return String(category)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const getCreatorName = (expense) => {
  if (!expense) return "Unknown";

  const fullName = [
    expense.createdByFirstName,
    expense.createdByLastName,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    fullName ||
    expense.createdByName ||
    expense.createdByEmail ||
    "Unknown"
  );
};

const normalizeResponseData = (response) => {
  return response?.data?.data || response?.data || {};
};

const normalizeExplorerResponse = (response) => {
  const data = normalizeResponseData(response);

  return {
    expenses: Array.isArray(data.expenses) ? data.expenses : [],
    pagination: {
      ...DEFAULT_PAGINATION,
      ...(data.pagination || {}),
    },
    filterOptions: {
      projects: Array.isArray(data.filterOptions?.projects)
        ? data.filterOptions.projects
        : [],
      people: Array.isArray(data.filterOptions?.people)
        ? data.filterOptions.people
        : [],
      categories: Array.isArray(data.filterOptions?.categories)
        ? data.filterOptions.categories
        : [],
    },
  };
};

const normalizeAnalyticsResponse = (response) => {
  const data = normalizeResponseData(response);

  return {
    summary: {
      expenseCount: Number(data.summary?.expenseCount || 0),
      totalAmount: Number(data.summary?.totalAmount || 0),
      averageAmount: Number(data.summary?.averageAmount || 0),
      largestAmount: Number(data.summary?.largestAmount || 0),
    },
    categoryBreakdown: Array.isArray(data.categoryBreakdown)
      ? data.categoryBreakdown
      : [],
    personBreakdown: Array.isArray(data.personBreakdown)
      ? data.personBreakdown
      : [],
    projectBreakdown: Array.isArray(data.projectBreakdown)
      ? data.projectBreakdown
      : [],
    monthlyBreakdown: Array.isArray(data.monthlyBreakdown)
      ? data.monthlyBreakdown
      : [],
  };
};

const buildExpenseParams = (filters, page = 1, limit = 25) => {
  const params = {
    page,
    limit,
  };

  Object.entries(filters).forEach(([key, value]) => {
    if (
      value !== "" &&
      value !== null &&
      value !== undefined
    ) {
      const normalized =
        typeof value === "string" ? value.trim() : value;

      if (normalized !== "") {
        params[key] = normalized;
      }
    }
  });

  return params;
};

function SummaryCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconClass,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <p className="mt-2 truncate text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>

          {subtitle && (
            <p className="mt-1 text-xs text-slate-500">
              {subtitle}
            </p>
          )}
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
        >
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

function SectionHeader({
  icon: Icon,
  title,
  description,
  action,
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
          <Icon size={19} />
        </div>

        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {title}
          </h2>

          {description && (
            <p className="mt-0.5 text-sm text-slate-500">
              {description}
            </p>
          )}
        </div>
      </div>

      {action}
    </div>
  );
}

function EmptyState({
  icon: Icon = ReceiptText,
  title,
  description,
}) {
  return (
    <div className="flex min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm">
        <Icon size={22} />
      </div>

      <h3 className="mt-3 text-sm font-semibold text-slate-800">
        {title}
      </h3>

      {description && (
        <p className="mt-1 max-w-md text-sm text-slate-500">
          {description}
        </p>
      )}
    </div>
  );
}

function LoadingState({ text }) {
  return (
    <div className="flex min-h-[180px] items-center justify-center">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Loader2 size={18} className="animate-spin" />
        {text || "Loading..."}
      </div>
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4">
      <div className="flex items-start gap-3">
        <AlertCircle
          size={18}
          className="mt-0.5 shrink-0 text-red-600"
        />

        <div className="flex-1">
          <p className="text-sm font-semibold text-red-800">
            Something went wrong
          </p>

          <p className="mt-1 text-sm text-red-700">
            {message || "Unable to load the requested data."}
          </p>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-100"
            >
              <RefreshCw size={15} />
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function BudgetOverview() {
  const [dashboard, setDashboard] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [draftFilters, setDraftFilters] =
    useState(EMPTY_FILTERS);

  const [explorer, setExplorer] =
    useState(EMPTY_EXPLORER);
  const [explorerLoading, setExplorerLoading] =
    useState(true);
  const [explorerError, setExplorerError] =
    useState("");

  const [analytics, setAnalytics] =
    useState(EMPTY_ANALYTICS);
  const [analyticsLoading, setAnalyticsLoading] =
    useState(true);
  const [analyticsError, setAnalyticsError] =
    useState("");

  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const [selectedExpense, setSelectedExpense] =
    useState(null);
  const [detailLoading, setDetailLoading] =
    useState(false);
  const [detailError, setDetailError] =
    useState("");

  const [filterValidationError, setFilterValidationError] =
    useState("");

  const [refreshing, setRefreshing] = useState(false);

  const limit = 25;

  const loadDashboard = useCallback(async () => {
    try {
      setDashboardError("");

      const response = await api.get("/budget");

      setDashboard(normalizeResponseData(response));
    } catch (error) {
      setDashboardError(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to load budget information."
      );
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  const loadExplorer = useCallback(
    async (currentFilters, currentPage) => {
      try {
        setExplorerLoading(true);
        setExplorerError("");

        const response = await api.get("/budget/expenses", {
          params: buildExpenseParams(
            currentFilters,
            currentPage,
            limit
          ),
        });

        setExplorer(
          normalizeExplorerResponse(response)
        );
      } catch (error) {
        setExplorerError(
          error?.response?.data?.message ||
            error?.message ||
            "Unable to load expenses."
        );
      } finally {
        setExplorerLoading(false);
      }
    },
    []
  );

  const loadAnalytics = useCallback(
    async (currentFilters) => {
      try {
        setAnalyticsLoading(true);
        setAnalyticsError("");

        const response = await api.get(
          "/budget/expenses/analytics",
          {
            params: buildExpenseParams(
              currentFilters,
              1,
              limit
            ),
          }
        );

        setAnalytics(
          normalizeAnalyticsResponse(response)
        );
      } catch (error) {
        setAnalyticsError(
          error?.response?.data?.message ||
            error?.message ||
            "Unable to load expense analytics."
        );
      } finally {
        setAnalyticsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    loadExplorer(filters, page);
  }, [filters, page, loadExplorer]);

  useEffect(() => {
    loadAnalytics(filters);
  }, [filters, loadAnalytics]);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setSelectedExpense(null);
        setDetailError("");
      }
    };

    window.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, []);

  const summary = dashboard?.summary || {};

  const projects = Array.isArray(dashboard?.projects)
    ? dashboard.projects
    : [];

  const categoryTotals = Array.isArray(
    dashboard?.categoryTotals
  )
    ? dashboard.categoryTotals
    : [];

  const recentExpenses = Array.isArray(
    dashboard?.recentExpenses
  )
    ? dashboard.recentExpenses
    : [];

  const totalBudget = Number(
    summary.totalBudget || 0
  );

  const totalSpent = Number(
    summary.totalSpent || 0
  );

  const remainingBudget = Number(
    summary.remainingBudget ??
      totalBudget - totalSpent
  );

  const utilization = Number(
    summary.utilization ??
      (totalBudget > 0
        ? (totalSpent / totalBudget) * 100
        : 0)
  );

  const visibleProjects = Number(
    summary.projectCount ?? projects.length
  );

  const activeProjects = Number(
    summary.activeProjects || 0
  );

  const overBudgetProjects = Number(
    summary.overBudgetProjects || 0
  );

  const appliedFilterCount = useMemo(() => {
    return Object.values(filters).filter(
      (value) => String(value || "").trim() !== ""
    ).length;
  }, [filters]);

  const monthlyMax = useMemo(() => {
    if (!analytics.monthlyBreakdown.length) {
      return 0;
    }

    return Math.max(
      ...analytics.monthlyBreakdown.map((item) =>
        Number(
          item.totalAmount ??
            item.amount ??
            0
        )
      )
    );
  }, [analytics.monthlyBreakdown]);

  const categoryMax = useMemo(() => {
    if (!analytics.categoryBreakdown.length) {
      return 0;
    }

    return Math.max(
      ...analytics.categoryBreakdown.map((item) =>
        Number(
          item.totalAmount ??
            item.amount ??
            0
        )
      )
    );
  }, [analytics.categoryBreakdown]);

  const personMax = useMemo(() => {
    if (!analytics.personBreakdown.length) {
      return 0;
    }

    return Math.max(
      ...analytics.personBreakdown.map((item) =>
        Number(
          item.totalAmount ??
            item.amount ??
            0
        )
      )
    );
  }, [analytics.personBreakdown]);

  const projectMax = useMemo(() => {
    if (!analytics.projectBreakdown.length) {
      return 0;
    }

    return Math.max(
      ...analytics.projectBreakdown.map((item) =>
        Number(
          item.totalAmount ??
            item.amount ??
            0
        )
      )
    );
  }, [analytics.projectBreakdown]);

  const handleDraftChange = (field, value) => {
    setDraftFilters((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const applyFilters = () => {
    setFilterValidationError("");

    const minAmount =
      draftFilters.minAmount === ""
        ? null
        : Number(draftFilters.minAmount);

    const maxAmount =
      draftFilters.maxAmount === ""
        ? null
        : Number(draftFilters.maxAmount);

    if (
      minAmount !== null &&
      (!Number.isFinite(minAmount) ||
        minAmount < 0)
    ) {
      setFilterValidationError(
        "Minimum amount must be a valid positive number."
      );
      return;
    }

    if (
      maxAmount !== null &&
      (!Number.isFinite(maxAmount) ||
        maxAmount < 0)
    ) {
      setFilterValidationError(
        "Maximum amount must be a valid positive number."
      );
      return;
    }

    if (
      minAmount !== null &&
      maxAmount !== null &&
      minAmount > maxAmount
    ) {
      setFilterValidationError(
        "Minimum amount cannot be greater than maximum amount."
      );
      return;
    }

    if (
      draftFilters.startDate &&
      draftFilters.endDate &&
      draftFilters.startDate >
        draftFilters.endDate
    ) {
      setFilterValidationError(
        "Start date cannot be after the end date."
      );
      return;
    }

    const nextFilters = {
      ...draftFilters,
      search: draftFilters.search.trim(),
      vendor: draftFilters.vendor.trim(),
      minAmount:
        draftFilters.minAmount === ""
          ? ""
          : String(minAmount),
      maxAmount:
        draftFilters.maxAmount === ""
          ? ""
          : String(maxAmount),
    };

    setFilters(nextFilters);
    setPage(1);
  };

  const clearFilters = () => {
    setFilterValidationError("");
    setDraftFilters(EMPTY_FILTERS);
    setFilters(EMPTY_FILTERS);
    setPage(1);
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      applyFilters();
    }
  };

  const filterByPerson = (personId) => {
    if (!personId) return;

    const nextFilters = {
      ...filters,
      personId,
    };

    setFilters(nextFilters);
    setDraftFilters(nextFilters);
    setPage(1);
  };

  const filterByProject = (projectId) => {
    if (!projectId) return;

    const nextFilters = {
      ...filters,
      projectId,
    };

    setFilters(nextFilters);
    setDraftFilters(nextFilters);
    setPage(1);
  };

  const openExpense = async (expenseId) => {
    if (!expenseId) return;

    try {
      setSelectedExpense(null);
      setDetailError("");
      setDetailLoading(true);

      const response = await api.get(
        `/budget/expenses/${expenseId}`
      );

      const data =
        normalizeResponseData(response);

      setSelectedExpense(
        data.expense || data
      );
    } catch (error) {
      setDetailError(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to load expense details."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const refreshAll = async () => {
    try {
      setRefreshing(true);

      await Promise.all([
        loadDashboard(),
        loadExplorer(filters, page),
        loadAnalytics(filters),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  if (dashboardLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2
            size={20}
            className="animate-spin"
          />
          Loading budget...
        </div>
      </div>
    );
  }

  if (dashboardError && !dashboard) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <ErrorState
          message={dashboardError}
          onRetry={() => {
            setDashboardLoading(true);
            loadDashboard();
          }}
        />
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6 p-4 sm:p-6 lg:p-8">
        {/* Header */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Wallet
                size={25}
                className="text-slate-700"
              />

              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Budget
              </h1>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              Monitor project budgets, spending and
              expenses across your company.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshAll}
            disabled={refreshing}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            <RefreshCw
              size={16}
              className={
                refreshing ? "animate-spin" : ""
              }
            />
            Refresh
          </button>
        </div>

        {/* Dashboard Warning */}
        {dashboardError && dashboard && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle
                size={18}
                className="mt-0.5 text-amber-600"
              />

              <div>
                <p className="text-sm font-semibold text-amber-800">
                  Budget dashboard warning
                </p>

                <p className="mt-1 text-sm text-amber-700">
                  {dashboardError}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Summary */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Total Budget"
            value={formatCurrency(totalBudget)}
            subtitle={`${formatNumber(
              visibleProjects
            )} visible projects`}
            icon={Wallet}
            iconClass="bg-blue-50 text-blue-700"
          />

          <SummaryCard
            title="Total Spent"
            value={formatCurrency(totalSpent)}
            subtitle={`${formatPercentage(
              utilization
            )} utilized`}
            icon={CircleDollarSign}
            iconClass="bg-amber-50 text-amber-700"
          />

          <SummaryCard
            title="Remaining Budget"
            value={formatCurrency(
              remainingBudget
            )}
            subtitle={
              remainingBudget < 0
                ? "Currently over budget"
                : "Available across visible projects"
            }
            icon={
              remainingBudget < 0
                ? ArrowDownRight
                : ArrowUpRight
            }
            iconClass={
              remainingBudget < 0
                ? "bg-red-50 text-red-700"
                : "bg-emerald-50 text-emerald-700"
            }
          />

          <SummaryCard
            title="Utilization"
            value={formatPercentage(
              utilization
            )}
            subtitle={
              utilization > 100
                ? "Budget exceeded"
                : utilization >= 90
                ? "Approaching budget limit"
                : "Within budget"
            }
            icon={TrendingUp}
            iconClass={
              utilization > 100
                ? "bg-red-50 text-red-700"
                : utilization >= 90
                ? "bg-amber-50 text-amber-700"
                : "bg-emerald-50 text-emerald-700"
            }
          />
        </div>

        {/* Project Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <FolderKanban size={19} />
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Visible Projects
                </p>

                <p className="mt-1 text-xl font-bold text-slate-900">
                  {formatNumber(visibleProjects)}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <CheckCircle2 size={19} />
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Active Projects
                </p>

                <p className="mt-1 text-xl font-bold text-slate-900">
                  {formatNumber(activeProjects)}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-700">
                <AlertCircle size={19} />
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Over Budget
                </p>

                <p className="mt-1 text-xl font-bold text-slate-900">
                  {formatNumber(
                    overBudgetProjects
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Project Budgets / Categories */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.6fr_1fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <SectionHeader
              icon={Building2}
              title="Project Budgets"
              description="Budget utilization across your visible projects."
            />

            {projects.length === 0 ? (
              <EmptyState
                icon={FolderKanban}
                title="No projects found"
                description="There are currently no projects available for your account."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-left">
                      <th className="pb-3 pr-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Project
                      </th>

                      <th className="px-4 pb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Status
                      </th>

                      <th className="px-4 pb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Budget
                      </th>

                      <th className="px-4 pb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Spent
                      </th>

                      <th className="pb-3 pl-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Utilization
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {projects.map((project) => {
                      const budget = Number(
                        project.budget || 0
                      );

                      const spent = Number(
                        project.totalSpent ??
                          project.total_spent ??
                          0
                      );

                      const projectUtilization =
                        Number(
                          project.utilization ??
                            (budget > 0
                              ? (spent / budget) *
                                100
                              : 0)
                        );

                      return (
                        <tr
                          key={project.id}
                          className="border-b border-slate-100 last:border-0"
                        >
                          <td className="py-4 pr-4">
                            <p className="font-medium text-slate-900">
                              {project.name ||
                                "Unnamed Project"}
                            </p>

                            {project.projectCode && (
                              <p className="mt-0.5 text-xs text-slate-500">
                                {
                                  project.projectCode
                                }
                              </p>
                            )}
                          </td>

                          <td className="px-4 py-4">
                            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                              {getProjectStatusLabel(
                                project.status
                              )}
                            </span>
                          </td>

                          <td className="px-4 py-4 text-sm text-slate-700">
                            {formatCurrency(budget)}
                          </td>

                          <td className="px-4 py-4 text-sm font-medium text-slate-800">
                            {formatCurrency(spent)}
                          </td>

                          <td className="py-4 pl-4 text-right">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getUtilizationClass(
                                projectUtilization
                              )}`}
                            >
                              {formatPercentage(
                                projectUtilization
                              )}
                            </span>

                            <div className="mt-2 ml-auto h-1.5 w-28 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${
                                  projectUtilization >
                                  100
                                    ? "bg-red-500"
                                    : projectUtilization >=
                                      90
                                    ? "bg-amber-500"
                                    : "bg-emerald-500"
                                }`}
                                style={{
                                  width: `${Math.min(
                                    projectUtilization,
                                    100
                                  )}%`,
                                }}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <SectionHeader
              icon={Tag}
              title="Spending by Category"
              description="Where project expenses are going."
            />

            {categoryTotals.length === 0 ? (
              <EmptyState
                icon={Tag}
                title="No category data"
                description="Expense category information will appear here once expenses are recorded."
              />
            ) : (
              <div className="space-y-4">
                {categoryTotals.map(
                  (category, index) => {
                    const amount = Number(
                      category.totalAmount ??
                        category.amount ??
                        0
                    );

                    const percentage = Number(
                      category.percentage ??
                        (totalSpent > 0
                          ? (amount /
                              totalSpent) *
                            100
                          : 0)
                    );

                    return (
                      <div
                        key={`${category.category}-${index}`}
                      >
                        <div className="mb-1.5 flex items-center justify-between gap-4">
                          <span className="text-sm font-medium text-slate-700">
                            {getCategoryLabel(
                              category.category
                            )}
                          </span>

                          <span className="text-sm font-semibold text-slate-900">
                            {formatCurrency(amount)}
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-slate-700"
                            style={{
                              width: `${Math.min(
                                percentage,
                                100
                              )}%`,
                            }}
                          />
                        </div>

                        <div className="mt-1 text-right text-xs text-slate-500">
                          {formatPercentage(
                            percentage
                          )}
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            )}
          </section>
        </div>

        {/* EXPENSE EXPLORER */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="p-5">
            <SectionHeader
              icon={ReceiptText}
              title="Expense Explorer"
              description="Search, filter and analyze expenses across your accessible projects."
              action={
                <button
                  type="button"
                  onClick={() =>
                    setShowFilters(
                      (current) => !current
                    )
                  }
                  className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition ${
                    showFilters ||
                    appliedFilterCount > 0
                      ? "border-slate-900 bg-slate-900 text-white hover:bg-slate-800"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <SlidersHorizontal
                    size={16}
                  />
                  Filters

                  {appliedFilterCount > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-bold text-slate-900">
                      {appliedFilterCount}
                    </span>
                  )}
                </button>
              }
            />

            {/* Search */}
            <div className="flex flex-col gap-3 lg:flex-row">
              <div className="relative flex-1">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="text"
                  value={draftFilters.search}
                  onChange={(event) =>
                    handleDraftChange(
                      "search",
                      event.target.value
                    )
                  }
                  onKeyDown={
                    handleSearchKeyDown
                  }
                  placeholder="Search description, vendor, reference, project or person..."
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                />
              </div>

              <button
                type="button"
                onClick={applyFilters}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                <Search size={16} />
                Search
              </button>

              {appliedFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  <X size={16} />
                  Clear
                </button>
              )}
            </div>

            {/* Filters */}
            {showFilters && (
              <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Project
                    </label>

                    <DropdownSelect
                      value={
                        draftFilters.projectId
                      }
                      onChange={(event) =>
                        handleDraftChange(
                          "projectId",
                          event.target.value
                        )
                      }
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-slate-400"
                    >
                      <option value="">
                        All projects
                      </option>

                      {explorer.filterOptions.projects.map(
                        (project) => (
                          <option
                            key={project.id}
                            value={project.id}
                          >
                            {project.name}
                            {project.projectCode
                              ? ` (${project.projectCode})`
                              : ""}
                          </option>
                        )
                      )}
                    </DropdownSelect>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Created By
                    </label>

                    <DropdownSelect
                      value={
                        draftFilters.personId
                      }
                      onChange={(event) =>
                        handleDraftChange(
                          "personId",
                          event.target.value
                        )
                      }
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-slate-400"
                    >
                      <option value="">
                        Everyone
                      </option>

                      {explorer.filterOptions.people.map(
                        (person) => (
                          <option
                            key={person.id}
                            value={person.id}
                          >
                            {[
                              person.firstName,
                              person.lastName,
                            ]
                              .filter(Boolean)
                              .join(" ") ||
                              person.email ||
                              "Unknown"}
                          </option>
                        )
                      )}
                    </DropdownSelect>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Category
                    </label>

                    <DropdownSelect
                      value={
                        draftFilters.category
                      }
                      onChange={(event) =>
                        handleDraftChange(
                          "category",
                          event.target.value
                        )
                      }
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-slate-400"
                    >
                      <option value="">
                        All categories
                      </option>

                      {explorer.filterOptions.categories.map(
                        (category) => (
                          <option
                            key={category}
                            value={category}
                          >
                            {getCategoryLabel(
                              category
                            )}
                          </option>
                        )
                      )}
                    </DropdownSelect>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Vendor
                    </label>

                    <input
                      type="text"
                      value={
                        draftFilters.vendor
                      }
                      onChange={(event) =>
                        handleDraftChange(
                          "vendor",
                          event.target.value
                        )
                      }
                      placeholder="Vendor name"
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-slate-400"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                      From Date
                    </label>

                    <div className="relative">
                      <CalendarDays
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        type="date"
                        value={
                          draftFilters.startDate
                        }
                        onChange={(event) =>
                          handleDraftChange(
                            "startDate",
                            event.target.value
                          )
                        }
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none focus:border-slate-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                      To Date
                    </label>

                    <div className="relative">
                      <CalendarDays
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        type="date"
                        value={
                          draftFilters.endDate
                        }
                        onChange={(event) =>
                          handleDraftChange(
                            "endDate",
                            event.target.value
                          )
                        }
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none focus:border-slate-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Minimum Amount
                    </label>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={
                        draftFilters.minAmount
                      }
                      onChange={(event) =>
                        handleDraftChange(
                          "minAmount",
                          event.target.value
                        )
                      }
                      placeholder="₦0"
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-slate-400"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Maximum Amount
                    </label>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={
                        draftFilters.maxAmount
                      }
                      onChange={(event) =>
                        handleDraftChange(
                          "maxAmount",
                          event.target.value
                        )
                      }
                      placeholder="₦0"
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-slate-400"
                    />
                  </div>
                </div>

                {filterValidationError && (
                  <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                    <AlertCircle
                      size={16}
                      className="mt-0.5 shrink-0"
                    />
                    {filterValidationError}
                  </div>
                )}

                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Reset
                  </button>

                  <button
                    type="button"
                    onClick={applyFilters}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    Apply Filters
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Analytics */}
          <div className="border-t border-slate-200 p-5">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <BarChart3 size={19} />
              </div>

              <div>
                <h3 className="font-semibold text-slate-900">
                  Expense Analytics
                </h3>

                <p className="text-sm text-slate-500">
                  Analytics for the current expense filters.
                </p>
              </div>
            </div>

            {analyticsError ? (
              <ErrorState
                message={analyticsError}
                onRetry={() =>
                  loadAnalytics(filters)
                }
              />
            ) : analyticsLoading ? (
              <LoadingState text="Calculating expense analytics..." />
            ) : (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <SummaryCard
                    title="Expenses"
                    value={formatNumber(
                      analytics.summary
                        .expenseCount
                    )}
                    icon={ReceiptText}
                    iconClass="bg-slate-100 text-slate-700"
                  />

                  <SummaryCard
                    title="Total Amount"
                    value={formatCurrency(
                      analytics.summary
                        .totalAmount
                    )}
                    icon={CircleDollarSign}
                    iconClass="bg-blue-50 text-blue-700"
                  />

                  <SummaryCard
                    title="Average Expense"
                    value={formatCurrency(
                      analytics.summary
                        .averageAmount
                    )}
                    icon={BarChart3}
                    iconClass="bg-amber-50 text-amber-700"
                  />

                  <SummaryCard
                    title="Largest Expense"
                    value={formatCurrency(
                      analytics.summary
                        .largestAmount
                    )}
                    icon={TrendingUp}
                    iconClass="bg-red-50 text-red-700"
                  />
                </div>

                <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
                  {/* Category */}
                  <div className="rounded-xl border border-slate-200 p-4">
                    <div className="mb-4 flex items-center gap-2">
                      <Tag
                        size={17}
                        className="text-slate-500"
                      />

                      <h4 className="font-semibold text-slate-800">
                        By Category
                      </h4>
                    </div>

                    {analytics.categoryBreakdown
                      .length === 0 ? (
                      <p className="text-sm text-slate-500">
                        No category data for these filters.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {analytics.categoryBreakdown
                          .slice(0, 8)
                          .map((item, index) => {
                            const amount =
                              Number(
                                item.totalAmount ??
                                  item.amount ??
                                  0
                              );

                            const width =
                              categoryMax >
                              0
                                ? (amount /
                                    categoryMax) *
                                  100
                                : 0;

                            return (
                              <div
                                key={`category-${index}`}
                              >
                                <div className="mb-1 flex items-center justify-between gap-3">
                                  <span className="truncate text-sm text-slate-700">
                                    {getCategoryLabel(
                                      item.category
                                    )}
                                  </span>

                                  <span className="shrink-0 text-sm font-semibold text-slate-900">
                                    {formatCurrency(
                                      amount
                                    )}
                                  </span>
                                </div>

                                <div className="h-1.5 rounded-full bg-slate-100">
                                  <div
                                    className="h-full rounded-full bg-slate-600"
                                    style={{
                                      width: `${width}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>

                  {/* Person */}
                  <div className="rounded-xl border border-slate-200 p-4">
                    <div className="mb-4 flex items-center gap-2">
                      <Users
                        size={17}
                        className="text-slate-500"
                      />

                      <h4 className="font-semibold text-slate-800">
                        By Person
                      </h4>
                    </div>

                    {analytics.personBreakdown
                      .length === 0 ? (
                      <p className="text-sm text-slate-500">
                        No person data for these filters.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {analytics.personBreakdown
                          .slice(0, 8)
                          .map((item, index) => {
                            const amount =
                              Number(
                                item.totalAmount ??
                                  item.amount ??
                                  0
                              );

                            const width =
                              personMax > 0
                                ? (amount /
                                    personMax) *
                                  100
                                : 0;

                            const personName =
                              [
                                item.firstName,
                                item.lastName,
                              ]
                                .filter(Boolean)
                                .join(" ") ||
                              item.email ||
                              "Unknown";

                            return (
                              <button
                                type="button"
                                key={`person-${item.personId || index}`}
                                onClick={() =>
                                  filterByPerson(
                                    item.personId
                                  )
                                }
                                className="block w-full text-left"
                              >
                                <div className="mb-1 flex items-center justify-between gap-3">
                                  <span className="truncate text-sm text-slate-700">
                                    {personName}
                                  </span>

                                  <span className="shrink-0 text-sm font-semibold text-slate-900">
                                    {formatCurrency(
                                      amount
                                    )}
                                  </span>
                                </div>

                                <div className="h-1.5 rounded-full bg-slate-100">
                                  <div
                                    className="h-full rounded-full bg-slate-600"
                                    style={{
                                      width: `${width}%`,
                                    }}
                                  />
                                </div>
                              </button>
                            );
                          })}
                      </div>
                    )}
                  </div>

                  {/* Project */}
                  <div className="rounded-xl border border-slate-200 p-4">
                    <div className="mb-4 flex items-center gap-2">
                      <FolderKanban
                        size={17}
                        className="text-slate-500"
                      />

                      <h4 className="font-semibold text-slate-800">
                        By Project
                      </h4>
                    </div>

                    {analytics.projectBreakdown
                      .length === 0 ? (
                      <p className="text-sm text-slate-500">
                        No project data for these filters.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {analytics.projectBreakdown
                          .slice(0, 8)
                          .map((item, index) => {
                            const amount =
                              Number(
                                item.totalAmount ??
                                  item.amount ??
                                  0
                              );

                            const width =
                              projectMax >
                              0
                                ? (amount /
                                    projectMax) *
                                  100
                                : 0;

                            return (
                              <button
                                type="button"
                                key={`project-${item.projectId || index}`}
                                onClick={() =>
                                  filterByProject(
                                    item.projectId
                                  )
                                }
                                className="block w-full text-left"
                              >
                                <div className="mb-1 flex items-center justify-between gap-3">
                                  <span className="truncate text-sm text-slate-700">
                                    {item.projectName ||
                                      "Unknown Project"}
                                  </span>

                                  <span className="shrink-0 text-sm font-semibold text-slate-900">
                                    {formatCurrency(
                                      amount
                                    )}
                                  </span>
                                </div>

                                <div className="h-1.5 rounded-full bg-slate-100">
                                  <div
                                    className="h-full rounded-full bg-slate-600"
                                    style={{
                                      width: `${width}%`,
                                    }}
                                  />
                                </div>
                              </button>
                            );
                          })}
                      </div>
                    )}
                  </div>

                  {/* Monthly */}
                  <div className="rounded-xl border border-slate-200 p-4">
                    <div className="mb-4 flex items-center gap-2">
                      <CalendarRange
                        size={17}
                        className="text-slate-500"
                      />

                      <h4 className="font-semibold text-slate-800">
                        Monthly Spending
                      </h4>
                    </div>

                    {analytics.monthlyBreakdown
                      .length === 0 ? (
                      <p className="text-sm text-slate-500">
                        No monthly data for these filters.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {analytics.monthlyBreakdown
                          .slice(-8)
                          .map((item, index) => {
                            const amount =
                              Number(
                                item.totalAmount ??
                                  item.amount ??
                                  0
                              );

                            const width =
                              monthlyMax >
                              0
                                ? (amount /
                                    monthlyMax) *
                                  100
                                : 0;

                            return (
                              <div
                                key={`month-${item.month || index}`}
                              >
                                <div className="mb-1 flex items-center justify-between gap-3">
                                  <span className="text-sm text-slate-700">
                                    {item.monthLabel ||
                                      item.month ||
                                      item.period ||
                                      "Unknown"}
                                  </span>

                                  <span className="text-sm font-semibold text-slate-900">
                                    {formatCurrency(
                                      amount
                                    )}
                                  </span>
                                </div>

                                <div className="h-1.5 rounded-full bg-slate-100">
                                  <div
                                    className="h-full rounded-full bg-slate-600"
                                    style={{
                                      width: `${width}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Explorer Table */}
          <div className="border-t border-slate-200">
            {explorerError ? (
              <div className="p-5">
                <ErrorState
                  message={explorerError}
                  onRetry={() =>
                    loadExplorer(
                      filters,
                      page
                    )
                  }
                />
              </div>
            ) : explorerLoading ? (
              <LoadingState text="Loading expenses..." />
            ) : explorer.expenses.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={ReceiptText}
                  title="No expenses found"
                  description={
                    appliedFilterCount > 0
                      ? "Try changing or clearing your filters."
                      : "Expenses recorded across your accessible projects will appear here."
                  }
                />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1050px]">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-left">
                        <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Expense
                        </th>

                        <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Project
                        </th>

                        <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Category
                        </th>

                        <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Created By
                        </th>

                        <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Date
                        </th>

                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Amount
                        </th>

                        <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Action
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {explorer.expenses.map(
                        (expense) => (
                          <tr
                            key={expense.id}
                            className="border-b border-slate-100 transition hover:bg-slate-50"
                          >
                            <td className="px-5 py-4">
                              <p className="max-w-[260px] truncate text-sm font-semibold text-slate-900">
                                {expense.description ||
                                  "Untitled Expense"}
                              </p>

                              {expense.vendorName && (
                                <p className="mt-0.5 max-w-[260px] truncate text-xs text-slate-500">
                                  {
                                    expense.vendorName
                                  }
                                </p>
                              )}

                              {expense.referenceNumber && (
                                <p className="mt-0.5 text-xs text-slate-400">
                                  Ref:{" "}
                                  {
                                    expense.referenceNumber
                                  }
                                </p>
                              )}
                            </td>

                            <td className="px-4 py-4">
                              <button
                                type="button"
                                onClick={() =>
                                  filterByProject(
                                    expense.projectId
                                  )
                                }
                                className="text-left"
                              >
                                <p className="max-w-[210px] truncate text-sm font-medium text-slate-800 hover:underline">
                                  {expense.projectName ||
                                    "Unknown Project"}
                                </p>

                                {expense.projectCode && (
                                  <p className="mt-0.5 text-xs text-slate-500">
                                    {
                                      expense.projectCode
                                    }
                                  </p>
                                )}
                              </button>
                            </td>

                            <td className="px-4 py-4">
                              <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                                {getCategoryLabel(
                                  expense.category
                                )}
                              </span>
                            </td>

                            <td className="px-4 py-4">
                              <button
                                type="button"
                                onClick={() =>
                                  filterByPerson(
                                    expense.createdBy
                                  )
                                }
                                className="flex items-center gap-2 text-left"
                              >
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                                  <UserRound
                                    size={14}
                                  />
                                </div>

                                <div>
                                  <p className="max-w-[170px] truncate text-sm font-medium text-slate-800 hover:underline">
                                    {getCreatorName(
                                      expense
                                    )}
                                  </p>

                                  {expense.createdByEmail && (
                                    <p className="max-w-[170px] truncate text-xs text-slate-500">
                                      {
                                        expense.createdByEmail
                                      }
                                    </p>
                                  )}
                                </div>
                              </button>
                            </td>

                            <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-600">
                              {formatDate(
                                expense.expenseDate
                              )}
                            </td>

                            <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-bold text-slate-900">
                              {formatCurrency(
                                expense.amount
                              )}
                            </td>

                            <td className="px-5 py-4 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  openExpense(
                                    expense.id
                                  )
                                }
                                title="View expense"
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                              >
                                <Eye size={16} />
                              </button>
                            </td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-slate-500">
                    Showing{" "}
                    <span className="font-medium text-slate-700">
                      {explorer.expenses.length}
                    </span>{" "}
                    of{" "}
                    <span className="font-medium text-slate-700">
                      {formatNumber(
                        explorer.pagination
                          .total
                      )}
                    </span>{" "}
                    expenses
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={
                        Number(
                          explorer.pagination
                            .page
                        ) <= 1
                      }
                      onClick={() =>
                        setPage((current) =>
                          Math.max(
                            current - 1,
                            1
                          )
                        )
                      }
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft
                        size={16}
                      />
                      Previous
                    </button>

                    <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700">
                      {explorer.pagination.page ||
                        1}{" "}
                      /{" "}
                      {explorer.pagination
                        .totalPages || 1}
                    </span>

                    <button
                      type="button"
                      disabled={
                        Number(
                          explorer.pagination
                            .page
                        ) >=
                        Number(
                          explorer.pagination
                            .totalPages || 1
                        )
                      }
                      onClick={() =>
                        setPage((current) =>
                          Math.min(
                            current + 1,
                            Number(
                              explorer.pagination
                                .totalPages ||
                                1
                            )
                          )
                        )
                      }
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                      <ChevronRight
                        size={16}
                      />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Recent Expenses */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <SectionHeader
            icon={ReceiptText}
            title="Recent Expenses"
            description="The latest expenses recorded across your accessible projects."
          />

          {recentExpenses.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              title="No recent expenses"
              description="New project expenses will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px]">
                <thead>
                  <tr className="border-b border-slate-200 text-left">
                    <th className="pb-3 pr-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Description
                    </th>

                    <th className="px-4 pb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Project
                    </th>

                    <th className="px-4 pb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Category
                    </th>

                    <th className="px-4 pb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Date
                    </th>

                    <th className="pb-3 pl-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Amount
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {recentExpenses.map(
                    (expense) => (
                      <tr
                        key={expense.id}
                        className="border-b border-slate-100 last:border-0"
                      >
                        <td className="py-4 pr-4">
                          <p className="max-w-[300px] truncate text-sm font-medium text-slate-800">
                            {expense.description ||
                              "Untitled Expense"}
                          </p>

                          {expense.vendorName && (
                            <p className="mt-0.5 text-xs text-slate-500">
                              {
                                expense.vendorName
                              }
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          <p className="max-w-[220px] truncate text-sm text-slate-700">
                            {expense.projectName ||
                              "Unknown Project"}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                            {getCategoryLabel(
                              expense.category
                            )}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-600">
                          {formatDate(
                            expense.expenseDate
                          )}
                        </td>

                        <td className="whitespace-nowrap py-4 pl-4 text-right text-sm font-bold text-slate-900">
                          {formatCurrency(
                            expense.amount
                          )}
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Expense Detail Modal */}
      {(selectedExpense ||
        detailLoading ||
        detailError) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (
              event.target ===
              event.currentTarget
            ) {
              setSelectedExpense(null);
              setDetailError("");
            }
          }}
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <ReceiptText size={19} />
                </div>

                <div>
                  <h2 className="font-semibold text-slate-900">
                    Expense Details
                  </h2>

                  <p className="text-xs text-slate-500">
                    Full expense record
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedExpense(null);
                  setDetailError("");
                }}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <X size={19} />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto p-5">
              {detailLoading ? (
                <LoadingState text="Loading expense details..." />
              ) : detailError ? (
                <ErrorState
                  message={detailError}
                  onRetry={() => {
                    if (
                      selectedExpense?.id
                    ) {
                      openExpense(
                        selectedExpense.id
                      );
                    }
                  }}
                />
              ) : selectedExpense ? (
                <div className="space-y-5">
                  {/* Amount */}
                  <div className="rounded-2xl bg-slate-900 p-5 text-white">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-300">
                      Expense Amount
                    </p>

                    <p className="mt-2 text-3xl font-bold">
                      {formatCurrency(
                        selectedExpense.amount
                      )}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white">
                        {getCategoryLabel(
                          selectedExpense.category
                        )}
                      </span>

                      {selectedExpense.expenseDate && (
                        <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white">
                          {formatDate(
                            selectedExpense.expenseDate
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Description
                    </p>

                    <p className="text-sm leading-6 text-slate-800">
                      {selectedExpense.description ||
                        "No description provided."}
                    </p>
                  </div>

                  {/* Project / Category */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 p-4">
                      <div className="flex items-center gap-2">
                        <Building2
                          size={16}
                          className="text-slate-500"
                        />

                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Project
                        </p>
                      </div>

                      <p className="mt-2 text-sm font-semibold text-slate-900">
                        {selectedExpense.projectName ||
                          "Unknown Project"}
                      </p>

                      {selectedExpense.projectCode && (
                        <p className="mt-1 text-xs text-slate-500">
                          {
                            selectedExpense.projectCode
                          }
                        </p>
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4">
                      <div className="flex items-center gap-2">
                        <Tag
                          size={16}
                          className="text-slate-500"
                        />

                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Category
                        </p>
                      </div>

                      <p className="mt-2 text-sm font-semibold text-slate-900">
                        {getCategoryLabel(
                          selectedExpense.category
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Vendor / Reference */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Vendor
                      </p>

                      <p className="mt-2 text-sm font-medium text-slate-800">
                        {selectedExpense.vendorName ||
                          "Not provided"}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Reference Number
                      </p>

                      <p className="mt-2 text-sm font-medium text-slate-800">
                        {selectedExpense.referenceNumber ||
                          "Not provided"}
                      </p>
                    </div>
                  </div>

                  {/* Creator */}
                  <div className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                        <UserRound size={18} />
                      </div>

                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Created By
                        </p>

                        <p className="mt-1 text-sm font-semibold text-slate-900">
                          {getCreatorName(
                            selectedExpense
                          )}
                        </p>

                        {selectedExpense.createdByEmail && (
                          <p className="mt-0.5 text-xs text-slate-500">
                            {
                              selectedExpense.createdByEmail
                            }
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Notes */}
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Notes
                    </p>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
                        {selectedExpense.notes ||
                          "No notes provided."}
                      </p>
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Created
                      </p>

                      <p className="mt-1 text-sm text-slate-700">
                        {formatDateTime(
                          selectedExpense.createdAt
                        )}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Last Updated
                      </p>

                      <p className="mt-1 text-sm text-slate-700">
                        {formatDateTime(
                          selectedExpense.updatedAt
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Footer */}
            {selectedExpense &&
              !detailLoading && (
                <div className="flex items-center justify-end border-t border-slate-200 px-5 py-4">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedExpense(null)
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    Close
                  </button>
                </div>
              )}
          </div>
        </div>
      )}
    </>
  );
}

export default BudgetOverview;