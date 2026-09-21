import DropdownSelect from "@/components/ui/DropdownSelect";

import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  BarChart3,
  Calendar,
  ChevronDown,
  DollarSign,
  Edit3,
  FileText,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Tag,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";

import { useBudget } from "@/store/budgetStore";
import { useAuth } from "@/context/AuthContext";

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

const formatCurrency = (value) => {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "₦0.00";
  }

  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

const formatDate = (value) => {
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
};

const getInitialExpenseForm = () => ({
  category: "other",
  description: "",
  amount: "",
  expenseDate: new Date().toISOString().split("T")[0],
  vendorName: "",
  referenceNumber: "",
  notes: "",
});

const CATEGORY_OPTIONS = [
  {
    value: "materials",
    label: "Materials",
  },
  {
    value: "labour",
    label: "Labour",
  },
  {
    value: "equipment",
    label: "Equipment",
  },
  {
    value: "transport",
    label: "Transport",
  },
  {
    value: "subcontractor",
    label: "Subcontractor",
  },
  {
    value: "permits",
    label: "Permits",
  },
  {
    value: "professional_fees",
    label: "Professional Fees",
  },
  {
    value: "utilities",
    label: "Utilities",
  },
  {
    value: "other",
    label: "Other",
  },
];

const getCategoryLabel = (category) => {
  const found = CATEGORY_OPTIONS.find(
    (item) => item.value === category
  );

  return found?.label || category || "Other";
};

/*
|--------------------------------------------------------------------------
| Stat Card
|--------------------------------------------------------------------------
*/

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-500 dark:text-slate-400">
            {title}
          </p>

          <p className="mt-2 break-words text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            {value}
          </p>

          {subtitle && (
            <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-50 dark:bg-green-950/40">
          <Icon
            size={21}
            className="text-green-700 dark:text-green-400"
          />
        </div>
      </div>

      {trend !== undefined && (
        <div
          className={`mt-4 flex items-center gap-2 text-xs ${
            trend >= 0
              ? "text-green-600 dark:text-green-400"
              : "text-red-600 dark:text-red-400"
          }`}
        >
          {trend >= 0 ? (
            <TrendingUp size={14} />
          ) : (
            <TrendingDown size={14} />
          )}

          <span>
            {Math.abs(trend).toFixed(1)}% of budget
          </span>
        </div>
      )}
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| Client Financial Status
|--------------------------------------------------------------------------
*/

function getFinancialStatus({
  utilization,
  remaining,
}) {
  if (remaining < 0) {
    return {
      label: "Over Budget",
      description:
        "Project spending has exceeded the approved budget.",
      className:
        "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300",
    };
  }

  if (utilization >= 90) {
    return {
      label: "Approaching Budget Limit",
      description:
        "Project spending is approaching the approved budget.",
      className:
        "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300",
    };
  }

  return {
    label: "On Budget",
    description:
      "Project spending is currently within the approved budget.",
    className:
      "border-green-200 bg-green-50 text-green-700 dark:border-green-900/60 dark:bg-green-950/30 dark:text-green-300",
  };
}

/*
|--------------------------------------------------------------------------
| Expense Modal
|--------------------------------------------------------------------------
*/

function ExpenseModal({
  open,
  expense,
  loading,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(
    getInitialExpenseForm
  );

  const [formError, setFormError] =
    useState("");

  const editing = Boolean(expense);

  useEffect(() => {
    if (!open) {
      return;
    }

    if (expense) {
      setForm({
        category:
          expense.category || "other",

        description:
          expense.description || "",

        amount:
          expense.amount !== undefined &&
          expense.amount !== null
            ? String(expense.amount)
            : "",

        expenseDate:
          expense.expenseDate ||
          new Date()
            .toISOString()
            .split("T")[0],

        vendorName:
          expense.vendorName || "",

        referenceNumber:
          expense.referenceNumber || "",

        notes:
          expense.notes || "",
      });
    } else {
      setForm(
        getInitialExpenseForm()
      );
    }

    setFormError("");
  }, [
    open,
    expense,
  ]);

  if (!open) {
    return null;
  }

  const updateField = (
    field,
    value
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleSubmit = async (
    event
  ) => {
    event.preventDefault();

    setFormError("");

    const amount = Number(
      form.amount
    );

    if (!form.description.trim()) {
      setFormError(
        "Expense description is required."
      );
      return;
    }

    if (
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setFormError(
        "Enter a valid expense amount greater than zero."
      );
      return;
    }

    if (!form.expenseDate) {
      setFormError(
        "Expense date is required."
      );
      return;
    }

    try {
      await onSubmit({
        category:
          form.category,

        description:
          form.description.trim(),

        amount,

        expenseDate:
          form.expenseDate,

        vendorName:
          form.vendorName.trim(),

        referenceNumber:
          form.referenceNumber.trim(),

        notes:
          form.notes.trim(),
      });
    } catch (error) {
      setFormError(
        error?.message ||
          "Unable to save the expense. Please try again."
      );
    }
  };

  const inputClassName =
    "w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-green-500 focus:ring-2 focus:ring-green-500/10 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-green-500 dark:focus:ring-green-500/10 dark:disabled:bg-slate-800/60 dark:disabled:text-slate-500";

  const labelClassName =
    "mb-2 block text-sm font-medium text-gray-700 dark:text-slate-200";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}

        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-5 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              {editing
                ? "Edit Expense"
                : "Add Expense"}
            </h2>

            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
              {editing
                ? "Update this project expense."
                : "Record a new project expense."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}

        <form
          onSubmit={handleSubmit}
          className="p-6"
        >
          {formError && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
              {formError}
            </div>
          )}

          <div className="grid gap-5 md:grid-cols-2">
            {/* Description */}

            <div className="md:col-span-2">
              <label className={labelClassName}>
                Description
              </label>

              <input
                type="text"
                value={
                  form.description
                }
                onChange={(event) =>
                  updateField(
                    "description",
                    event.target.value
                  )
                }
                placeholder="e.g. Cement purchase"
                disabled={loading}
                className={inputClassName}
              />
            </div>

            {/* Amount */}

            <div>
              <label className={labelClassName}>
                Amount
              </label>

              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-gray-500 dark:text-slate-400">
                  ₦
                </span>

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={(event) =>
                    updateField(
                      "amount",
                      event.target.value
                    )
                  }
                  placeholder="0.00"
                  disabled={loading}
                  className={`${inputClassName} pl-9`}
                />
              </div>
            </div>

            {/* Category */}

            <div>
              <label className={labelClassName}>
                Category
              </label>

              <div className="relative">
                <DropdownSelect
                  value={
                    form.category
                  }
                  onChange={(event) =>
                    updateField(
                      "category",
                      event.target.value
                    )
                  }
                  disabled={loading}
                  className={`${inputClassName} appearance-none pr-10`}
                >
                  {CATEGORY_OPTIONS.map(
                    (category) => (
                      <option
                        key={
                          category.value
                        }
                        value={
                          category.value
                        }
                      >
                        {
                          category.label
                        }
                      </option>
                    )
                  )}
                </DropdownSelect>

                <ChevronDown
                  size={17}
                  className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 dark:text-slate-400"
                />
              </div>
            </div>

            {/* Date */}

            <div>
              <label className={labelClassName}>
                Expense Date
              </label>

              <div className="relative">
                <Calendar
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 dark:text-slate-400"
                />

                <input
                  type="date"
                  value={
                    form.expenseDate
                  }
                  onChange={(event) =>
                    updateField(
                      "expenseDate",
                      event.target.value
                    )
                  }
                  disabled={loading}
                  className={`${inputClassName} pl-11`}
                />
              </div>
            </div>

            {/* Vendor */}

            <div>
              <label className={labelClassName}>
                Vendor
              </label>

              <input
                type="text"
                value={
                  form.vendorName
                }
                onChange={(event) =>
                  updateField(
                    "vendorName",
                    event.target.value
                  )
                }
                placeholder="Optional"
                disabled={loading}
                className={inputClassName}
              />
            </div>

            {/* Reference */}

            <div>
              <label className={labelClassName}>
                Reference Number
              </label>

              <input
                type="text"
                value={
                  form.referenceNumber
                }
                onChange={(event) =>
                  updateField(
                    "referenceNumber",
                    event.target.value
                  )
                }
                placeholder="Optional"
                disabled={loading}
                className={inputClassName}
              />
            </div>

            {/* Notes */}

            <div className="md:col-span-2">
              <label className={labelClassName}>
                Notes
              </label>

              <textarea
                rows={4}
                value={form.notes}
                onChange={(event) =>
                  updateField(
                    "notes",
                    event.target.value
                  )
                }
                placeholder="Optional notes about this expense..."
                disabled={loading}
                className={`${inputClassName} resize-none`}
              />
            </div>
          </div>

          {/* Actions */}

          <div className="mt-6 flex justify-end gap-3 border-t border-gray-200 pt-5 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-green-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-green-600 dark:hover:bg-green-500"
            >
              {loading
                ? "Saving..."
                : editing
                  ? "Save Changes"
                  : "Add Expense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| Budget Page
|--------------------------------------------------------------------------
*/

export default function Budget() {
  const {
    projectId,
  } = useParams();

  const navigate =
    useNavigate();

  const {
    user,
    roleName,
  } = useAuth();

  const {
    loadBudget,
    loadExpenses,
    addExpense,
    editExpense,
    removeExpense,
    getBudget,
    getExpenses,
    getCategories,
    isProjectLoading,
    error,
  } = useBudget();

  /*
  |--------------------------------------------------------------------------
  | Normalize Role
  |--------------------------------------------------------------------------
  */

  const normalizedRole =
    String(
      roleName ||
        user?.role ||
        user?.role_name ||
        ""
    )
      .trim()
      .toLowerCase();

  const isClient =
    normalizedRole === "client";

  const canManageBudget =
    [
      "owner",
      "admin",
      "project_manager",
    ].includes(
      normalizedRole
    );

  /*
  |--------------------------------------------------------------------------
  | Expense State
  |--------------------------------------------------------------------------
  */

  const [
    showExpenseModal,
    setShowExpenseModal,
  ] = useState(false);

  const [
    editingExpense,
    setEditingExpense,
  ] = useState(null);

  const [
    expenseLoading,
    setExpenseLoading,
  ] = useState(false);

  const [
    deleteLoading,
    setDeleteLoading,
  ] = useState(null);

  const [
    search,
    setSearch,
  ] = useState("");

  const [
    categoryFilter,
    setCategoryFilter,
  ] = useState("all");

  /*
  |--------------------------------------------------------------------------
  | Load Budget
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!projectId) {
      return;
    }

    loadBudget(
      projectId
    ).catch(() => {});

    if (!isClient) {
      loadExpenses(
        projectId
      ).catch(() => {});
    }
  }, [
    projectId,
    isClient,
    loadBudget,
    loadExpenses,
  ]);

  /*
  |--------------------------------------------------------------------------
  | Store Data
  |--------------------------------------------------------------------------
  */

  const budget = projectId
    ? getBudget(projectId)
    : null;

  const expenses =
    !isClient && projectId
      ? getExpenses(
          projectId
        )
      : [];

  const categories =
    projectId
      ? getCategories(
          projectId
        )
      : [];

  /*
  |--------------------------------------------------------------------------
  | Filter Expenses
  |--------------------------------------------------------------------------
  */

  const filteredExpenses =
    useMemo(() => {
      const normalizedSearch =
        search
          .trim()
          .toLowerCase();

      return expenses.filter(
        (expense) => {
          const matchesCategory =
            categoryFilter ===
              "all" ||
            expense.category ===
              categoryFilter;

          if (
            !matchesCategory
          ) {
            return false;
          }

          if (
            !normalizedSearch
          ) {
            return true;
          }

          return [
            expense.description,
            expense.vendorName,
            expense.referenceNumber,
            expense.category,
          ]
            .filter(Boolean)
            .some(
              (value) =>
                String(value)
                  .toLowerCase()
                  .includes(
                    normalizedSearch
                  )
            );
        }
      );
    }, [
      expenses,
      search,
      categoryFilter,
    ]);

  /*
  |--------------------------------------------------------------------------
  | Derived Budget Values
  |--------------------------------------------------------------------------
  */

  const budgetAmount =
    Number(
      budget?.budget ?? 0
    );

  const totalSpent =
    Number(
      budget?.totalSpent ?? 0
    );

  const remaining =
    Number(
      budget?.remaining ??
        budgetAmount -
          totalSpent
    );

  const utilization =
    Number(
      budget?.utilization ??
        (
          budgetAmount > 0
            ? (
                totalSpent /
                budgetAmount
              ) *
              100
            : 0
        )
    );

  const expenseCount =
    Number(
      budget?.expenseCount ??
        expenses.length
    );

  const contingencyAmount = Number(budget?.contingencyAmount || 0);
  const committedAmount = Number(budget?.committedAmount || 0);
  const forecast = Number(budget?.forecast ?? totalSpent + committedAmount);
  const forecastVariance = Number(budget?.forecastVariance ?? budgetAmount - forecast);
  const availableAfterCommitments = Number(budget?.availableAfterCommitments ?? budgetAmount - forecast);
  const forecastUtilization = Number(budget?.forecastUtilization ?? (budgetAmount > 0 ? (forecast / budgetAmount) * 100 : 0));
  const budgetCategories = Array.isArray(budget?.categories) ? budget.categories : [];
  const commitments = Array.isArray(budget?.commitments) ? budget.commitments : [];
  const revisions = Array.isArray(budget?.revisions) ? budget.revisions : [];

  const financialStatus =
    getFinancialStatus({
      utilization,
      remaining,
    });

  /*
  |--------------------------------------------------------------------------
  | Expense Handlers
  |--------------------------------------------------------------------------
  */

  const handleAddExpense =
    async (data) => {
      if (!projectId) {
        throw new Error(
          "Project ID is required."
        );
      }

      if (!canManageBudget) {
        throw new Error(
          "You do not have permission to add expenses."
        );
      }

      setExpenseLoading(
        true
      );

      try {
        await addExpense(
          projectId,
          data
        );

        setShowExpenseModal(
          false
        );

        setEditingExpense(
          null
        );
      } finally {
        setExpenseLoading(
          false
        );
      }
    };

  const handleEditExpense =
    async (data) => {
      if (
        !projectId ||
        !editingExpense?.id
      ) {
        throw new Error(
          "Expense ID is required."
        );
      }

      if (!canManageBudget) {
        throw new Error(
          "You do not have permission to edit expenses."
        );
      }

      setExpenseLoading(
        true
      );

      try {
        await editExpense(
          projectId,
          editingExpense.id,
          data
        );

        setShowExpenseModal(
          false
        );

        setEditingExpense(
          null
        );
      } finally {
        setExpenseLoading(
          false
        );
      }
    };

  const handleDeleteExpense =
    async (expense) => {
      if (
        !projectId ||
        !expense?.id
      ) {
        return;
      }

      if (!canManageBudget) {
        return;
      }

      const confirmed =
        window.confirm(
          `Delete "${expense.description}"? This action cannot be undone.`
        );

      if (!confirmed) {
        return;
      }

      setDeleteLoading(
        expense.id
      );

      try {
        await removeExpense(
          projectId,
          expense.id
        );
      } finally {
        setDeleteLoading(
          null
        );
      }
    };

  /*
  |--------------------------------------------------------------------------
  | Refresh
  |--------------------------------------------------------------------------
  */

  const handleRefresh =
    async () => {
      if (!projectId) {
        return;
      }

      if (isClient) {
        await loadBudget(
          projectId
        );

        return;
      }

      await Promise.all([
        loadBudget(
          projectId
        ),
        loadExpenses(
          projectId
        ),
      ]);
    };

  /*
  |--------------------------------------------------------------------------
  | Expense Modal Controls
  |--------------------------------------------------------------------------
  */

  const openCreateExpense =
    () => {
      if (!canManageBudget) {
        return;
      }

      setEditingExpense(
        null
      );

      setShowExpenseModal(
        true
      );
    };

  const openEditExpense =
    (expense) => {
      if (!canManageBudget) {
        return;
      }

      setEditingExpense(
        expense
      );

      setShowExpenseModal(
        true
      );
    };

  /*
  |--------------------------------------------------------------------------
  | Missing Project ID
  |--------------------------------------------------------------------------
  */

  if (!projectId) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <Wallet
            size={42}
            className="mx-auto text-gray-400 dark:text-slate-500"
          />

          <h1 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">
            Project not found
          </h1>

          <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">
            A project ID is required to view the budget.
          </p>

          <button
            type="button"
            onClick={() =>
              navigate(
                "/projects"
              )
            }
            className="mt-5 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-green-700 dark:bg-green-600 dark:hover:bg-green-500"
          >
            Back to Projects
          </button>
        </div>
      </div>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Loading
  |--------------------------------------------------------------------------
  */

  const loading =
    isProjectLoading(
      projectId
    );

  if (
    loading &&
    !budget
  ) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="h-7 w-40 animate-pulse rounded bg-gray-200 dark:bg-slate-800" />

            <div className="mt-2 h-4 w-64 animate-pulse rounded bg-gray-200 dark:bg-slate-800" />
          </div>

          <div className="h-10 w-32 animate-pulse rounded-xl bg-gray-200 dark:bg-slate-800" />
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({
            length: 4,
          }).map(
            (_, index) => (
              <div
                key={index}
                className="h-32 animate-pulse rounded-2xl bg-gray-200 dark:bg-slate-800"
              />
            )
          )}
        </div>

        <div className="h-96 animate-pulse rounded-2xl bg-gray-200 dark:bg-slate-800" />
      </div>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Client Budget View
  |--------------------------------------------------------------------------
  */

  if (isClient) {
    return (
      <div className="space-y-6">
        {/* Header */}

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() =>
                navigate(
                  `/projects/${projectId}`
                )
              }
              className="mt-1 rounded-xl border border-gray-200 bg-white p-2.5 text-gray-600 transition hover:bg-gray-50 hover:text-gray-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              title="Back to project"
            >
              <ArrowLeft
                size={19}
              />
            </button>

            <div>
              <div className="flex items-center gap-2">
                <Wallet
                  size={22}
                  className="text-green-600 dark:text-green-400"
                />

                <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                  Project Budget
                </h1>
              </div>

              <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                {budget?.projectName
                  ? `${budget.projectName} financial overview`
                  : "Project financial overview"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={
              handleRefresh
            }
            disabled={
              loading
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw
              size={16}
              className={
                loading
                  ? "animate-spin"
                  : ""
              }
            />

            Refresh
          </button>
        </div>

        {/* Error */}

        {error && (
          <div className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
            <span>
              {error}
            </span>

            <button
              type="button"
              onClick={
                handleRefresh
              }
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Financial Summary */}

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Approved Budget"
            value={formatCurrency(
              budgetAmount
            )}
            subtitle="Approved project budget"
            icon={DollarSign}
          />

          <StatCard
            title="Amount Spent"
            value={formatCurrency(
              totalSpent
            )}
            subtitle="Total project spending"
            icon={Receipt}
            trend={
              utilization
            }
          />

          <StatCard
            title="Remaining"
            value={formatCurrency(
              remaining
            )}
            subtitle={
              remaining < 0
                ? "Budget exceeded"
                : "Available budget"
            }
            icon={Wallet}
          />

          <StatCard
            title="Budget Used"
            value={`${utilization.toFixed(
              1
            )}%`}
            subtitle="Project budget utilization"
            icon={TrendingUp}
          />
        </div>

        {/* Financial Status */}

        <div
          className={`rounded-2xl border p-6 ${financialStatus.className}`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide opacity-80">
                Financial Status
              </p>

              <h2 className="mt-1 text-xl font-bold">
                {financialStatus.label}
              </h2>

              <p className="mt-1 text-sm opacity-80">
                {
                  financialStatus.description
                }
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs font-medium opacity-80">
                Budget Utilization
              </p>

              <p className="mt-1 text-2xl font-bold">
                {utilization.toFixed(
                  1
                )}
                %
              </p>
            </div>
          </div>
        </div>

        {/* Budget Progress */}

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white">
                Budget Utilization
              </h2>

              <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                Project spending compared with the approved budget.
              </p>
            </div>

            <div className="text-sm font-semibold text-gray-900 dark:text-white">
              {formatCurrency(
                totalSpent
              )}{" "}
              /{" "}
              {formatCurrency(
                budgetAmount
              )}
            </div>
          </div>

          <div className="mt-5 h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                remaining < 0
                  ? "bg-red-500"
                  : utilization >= 90
                    ? "bg-amber-500"
                    : "bg-green-600 dark:bg-green-500"
              }`}
              style={{
                width: `${Math.min(
                  Math.max(
                    utilization,
                    0
                  ),
                  100
                )}%`,
              }}
            />
          </div>

          <div className="mt-2 flex justify-between text-xs text-gray-500 dark:text-slate-400">
            <span>
              ₦0
            </span>

            <span>
              {utilization >
              100
                ? "Budget exceeded"
                : `${utilization.toFixed(
                    1
                  )}% used`}
            </span>

            <span>
              {formatCurrency(
                budgetAmount
              )}
            </span>
          </div>
        </div>

        {/* Spending by Category */}

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white">
              Spending by Category
            </h2>

            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
              High-level view of how the project budget is being used.
            </p>
          </div>

          {categories.length ===
          0 ? (
            <div className="py-10 text-center">
              <Receipt
                size={32}
                className="mx-auto text-gray-300 dark:text-slate-600"
              />

              <p className="mt-3 text-sm text-gray-500 dark:text-slate-400">
                No category spending recorded yet.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map(
                (category) => {
                  const amount =
                    Number(
                      category.total ??
                        0
                    );

                  const percentage =
                    totalSpent >
                    0
                      ? (
                          amount /
                          totalSpent
                        ) *
                        100
                      : 0;

                  return (
                    <div
                      key={
                        category.category ||
                        category.id
                      }
                      className="rounded-xl border border-gray-200 p-4 dark:border-slate-800 dark:bg-slate-950/40"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-medium text-gray-700 dark:text-slate-300">
                          {getCategoryLabel(
                            category.category
                          )}
                        </span>

                        <span className="text-sm font-semibold text-gray-900 dark:text-white">
                          {formatCurrency(
                            amount
                          )}
                        </span>
                      </div>

                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-green-600 dark:bg-green-500"
                          style={{
                            width: `${Math.min(
                              percentage,
                              100
                            )}%`,
                          }}
                        />
                      </div>

                      <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">
                        {percentage.toFixed(
                          1
                        )}
                        % of total spending
                      </p>
                    </div>
                  );
                }
              )}
            </div>
          )}
        </div>

        {/* Client Information */}

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-50 dark:bg-green-950/40">
              <FileText
                size={20}
                className="text-green-700 dark:text-green-400"
              />
            </div>

            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white">
                About this financial overview
              </h2>

              <p className="mt-1 text-sm leading-6 text-gray-500 dark:text-slate-400">
                This overview provides the current financial position of your project, including the approved budget, spending, remaining balance, and high-level spending categories.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Internal Budget View
  |--------------------------------------------------------------------------
  */

  return (
    <>
      <div className="space-y-6">
        {/* Header */}

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() =>
                navigate(
                  `/projects/${projectId}`
                )
              }
              className="mt-1 rounded-xl border border-gray-200 bg-white p-2.5 text-gray-600 transition hover:bg-gray-50 hover:text-gray-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              title="Back to project"
            >
              <ArrowLeft
                size={19}
              />
            </button>

            <div>
              <div className="flex items-center gap-2">
                <Wallet
                  size={22}
                  className="text-green-600 dark:text-green-400"
                />

                <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                  Budget
                </h1>
              </div>

              <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                {budget?.projectName
                  ? `${budget.projectName} budget and expenses`
                  : "Manage this project's budget and expenses"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={
                handleRefresh
              }
              disabled={
                loading
              }
              className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw
                size={16}
                className={
                  loading
                    ? "animate-spin"
                    : ""
                }
              />

              Refresh
            </button>

            <button
              type="button"
              onClick={
                openCreateExpense
              }
              className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-green-700 dark:bg-green-600 dark:hover:bg-green-500"
            >
              <Plus
                size={17}
              />

              Add Expense
            </button>
          </div>
        </div>

        {/* Error */}

        {error && (
          <div className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
            <span>
              {error}
            </span>

            <button
              type="button"
              onClick={
                handleRefresh
              }
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Cost Control Summary */}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {[
            ["Approved Budget", budgetAmount, DollarSign, "text-slate-900 dark:text-white"],
            ["Committed", committedAmount, FileText, "text-amber-700 dark:text-amber-300"],
            ["Actual Spent", totalSpent, Receipt, "text-blue-700 dark:text-blue-300"],
            ["Forecast", forecast, TrendingUp, forecastVariance < 0 ? "text-red-700 dark:text-red-300" : "text-green-700 dark:text-green-300"],
            ["Variance", forecastVariance, forecastVariance < 0 ? TrendingDown : TrendingUp, forecastVariance < 0 ? "text-red-700 dark:text-red-300" : "text-green-700 dark:text-green-300"],
          ].map(([title, value, Icon, valueClass]) => (
            <div key={title} className="group rounded-2xl border border-gray-200/80 bg-white/90 p-5 shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/80">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">{title}</p>
                  <p className={`mt-2 text-xl font-bold tracking-tight ${valueClass}`}>{formatCurrency(value)}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400">
                  <Icon size={19} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Forecast Control */}

        <div className="grid gap-5 lg:grid-cols-[1.35fr_.65fr]">
          <div className="rounded-2xl border border-gray-200/80 bg-white/90 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <div>
                <div className="flex items-center gap-2">
                  <BarChart3 size={19} className="text-green-600 dark:text-green-400" />
                  <h2 className="font-semibold text-gray-900 dark:text-white">Cost Control</h2>
                </div>
                <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">Actual costs and commitments projected against the approved budget.</p>
              </div>
              <span className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${forecastVariance < 0 ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300" : "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300"}`}>
                {forecastVariance < 0 ? "Forecast over budget" : "Forecast within budget"}
              </span>
            </div>

            <div className="mt-7">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-medium text-gray-700 dark:text-slate-300">Forecast utilization</span>
                <span className="font-semibold text-gray-900 dark:text-white">{forecastUtilization.toFixed(1)}%</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-slate-800">
                <div className={`h-full rounded-full transition-all ${forecastVariance < 0 ? "bg-red-500" : forecastUtilization >= 90 ? "bg-amber-500" : "bg-green-600 dark:bg-green-500"}`} style={{ width: `${Math.min(Math.max(forecastUtilization, 0), 100)}%` }} />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-3 text-xs text-gray-500 dark:text-slate-400">
                <span>Actual<br /><strong className="text-gray-800 dark:text-slate-200">{formatCurrency(totalSpent)}</strong></span>
                <span>Committed<br /><strong className="text-gray-800 dark:text-slate-200">{formatCurrency(committedAmount)}</strong></span>
                <span className="text-right">Forecast<br /><strong className="text-gray-800 dark:text-slate-200">{formatCurrency(forecast)}</strong></span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200/80 bg-white/90 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">Contingency</p>
            <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(contingencyAmount)}</p>
            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">Protected project allowance outside current actual spend.</p>
            <div className="mt-6 rounded-xl bg-gray-50 p-4 dark:bg-slate-950/60">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500 dark:text-slate-400">Available after commitments</span>
                <span className={`font-semibold ${availableAfterCommitments < 0 ? "text-red-600 dark:text-red-400" : "text-gray-900 dark:text-white"}`}>{formatCurrency(availableAfterCommitments)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Budget Allocation */}

        <div className="rounded-2xl border border-gray-200/80 bg-white/90 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white">Budget Allocation</h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">Compare planned category allocations with actual project costs.</p>
            </div>
            <span className="text-xs font-medium text-gray-500 dark:text-slate-400">{budgetCategories.length} categor{budgetCategories.length === 1 ? "y" : "ies"}</span>
          </div>
          {budgetCategories.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-gray-300 px-5 py-8 text-center dark:border-slate-700">
              <Tag size={22} className="mx-auto text-gray-400 dark:text-slate-500" />
              <p className="mt-2 text-sm font-medium text-gray-700 dark:text-slate-300">No budget categories configured</p>
              <p className="mt-1 text-xs text-gray-500 dark:text-slate-500">Category allocations will appear here when they are added.</p>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {budgetCategories.map((category) => {
                const allocation = Number(category.allocatedAmount || 0);
                const actual = Number((categories.find(c => c.category === category.name?.toLowerCase() || c.category === category.name)?.total) || 0);
                const pct = allocation > 0 ? (actual / allocation) * 100 : 0;
                return (
                  <div key={category.id} className="rounded-xl border border-gray-200 p-4 dark:border-slate-800 dark:bg-slate-950/30">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div><p className="text-sm font-semibold text-gray-900 dark:text-white">{category.name}</p><p className="text-xs text-gray-500 dark:text-slate-400">Allocated {formatCurrency(allocation)}</p></div>
                      <p className={`text-sm font-semibold ${pct > 100 ? "text-red-600 dark:text-red-400" : "text-gray-900 dark:text-white"}`}>{formatCurrency(actual)} <span className="text-xs font-normal text-gray-500">actual</span></p>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-slate-800"><div className={`h-full rounded-full ${pct > 100 ? "bg-red-500" : pct >= 90 ? "bg-amber-500" : "bg-green-600 dark:bg-green-500"}`} style={{width:`${Math.min(Math.max(pct,0),100)}%`}} /></div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Commitments + Revision History */}

        <div className="grid gap-5 xl:grid-cols-2">
          <div className="rounded-2xl border border-gray-200/80 bg-white/90 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
            <div className="border-b border-gray-200 p-6 dark:border-slate-800">
              <div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold text-gray-900 dark:text-white">Commitments</h2><p className="mt-1 text-sm text-gray-500 dark:text-slate-400">Committed costs not yet reflected as actual expenses.</p></div><span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">{commitments.length}</span></div>
            </div>
            <div className="max-h-[360px] overflow-y-auto">
              {commitments.length === 0 ? <div className="px-6 py-12 text-center"><FileText size={24} className="mx-auto text-gray-400 dark:text-slate-500" /><p className="mt-2 text-sm text-gray-500 dark:text-slate-400">No active commitments.</p></div> : commitments.map(item => <div key={item.id} className="border-b border-gray-100 px-6 py-4 last:border-0 dark:border-slate-800"><div className="flex justify-between gap-4"><div className="min-w-0"><p className="truncate text-sm font-semibold text-gray-900 dark:text-white">{item.title}</p><p className="mt-1 text-xs text-gray-500 dark:text-slate-400">{item.vendorName || "No vendor"} · {item.status.replace(/_/g," ")}</p></div><p className="shrink-0 text-sm font-semibold text-gray-900 dark:text-white">{formatCurrency(item.amount)}</p></div></div>)}
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200/80 bg-white/90 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
            <div className="border-b border-gray-200 p-6 dark:border-slate-800"><h2 className="font-semibold text-gray-900 dark:text-white">Budget Revisions</h2><p className="mt-1 text-sm text-gray-500 dark:text-slate-400">A traceable history of approved budget changes.</p></div>
            <div className="max-h-[360px] overflow-y-auto">
              {revisions.length === 0 ? <div className="px-6 py-12 text-center"><RefreshCw size={24} className="mx-auto text-gray-400 dark:text-slate-500" /><p className="mt-2 text-sm text-gray-500 dark:text-slate-400">No revisions recorded.</p></div> : revisions.map(item => <div key={item.id} className="border-b border-gray-100 px-6 py-4 last:border-0 dark:border-slate-800"><div className="flex items-start justify-between gap-4"><div><p className="text-sm font-semibold text-gray-900 dark:text-white">{item.reason}</p><p className="mt-1 text-xs text-gray-500 dark:text-slate-400">{formatDate(item.createdAt)} · {item.createdBy}</p></div><p className={`shrink-0 text-sm font-semibold ${item.adjustmentAmount >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>{item.adjustmentAmount >= 0 ? "+" : ""}{formatCurrency(item.adjustmentAmount)}</p></div></div>)}
            </div>
          </div>
        </div>

        {/* Expenses */}

        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {/* Expense Header */}

          <div className="border-b border-gray-200 p-6 dark:border-slate-800">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <h2 className="font-semibold text-gray-900 dark:text-white">
                  Expenses
                </h2>

                <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                  Record and manage project expenses.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                {/* Search */}

                <div className="relative">
                  <Search
                    size={17}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
                  />

                  <input
                    type="search"
                    value={
                      search
                    }
                    onChange={(
                      event
                    ) =>
                      setSearch(
                        event.target.value
                      )
                    }
                    placeholder="Search expenses..."
                    className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-green-500 focus:ring-2 focus:ring-green-500/10 sm:w-56 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-green-500 dark:focus:ring-green-500/10"
                  />
                </div>

                {/* Category filter */}

                <div className="relative">
                  <DropdownSelect
                    value={
                      categoryFilter
                    }
                    onChange={(
                      event
                    ) =>
                      setCategoryFilter(
                        event.target.value
                      )
                    }
                    className="w-full appearance-none rounded-xl border border-gray-300 bg-white px-4 py-2.5 pr-9 text-sm text-gray-900 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-500/10 sm:w-48 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:border-green-500 dark:focus:ring-green-500/10"
                  >
                    <option value="all">
                      All Categories
                    </option>

                    {CATEGORY_OPTIONS.map(
                      (
                        category
                      ) => (
                        <option
                          key={
                            category.value
                          }
                          value={
                            category.value
                          }
                        >
                          {
                            category.label
                          }
                        </option>
                      )
                    )}
                  </DropdownSelect>

                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-slate-400"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Expense Table */}

          {filteredExpenses.length ===
          0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 dark:bg-slate-800">
                <FileText
                  size={25}
                  className="text-gray-400 dark:text-slate-500"
                />
              </div>

              <h3 className="mt-4 text-sm font-semibold text-gray-900 dark:text-white">
                {expenses.length ===
                0
                  ? "No expenses yet"
                  : "No matching expenses"}
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500 dark:text-slate-400">
                {expenses.length ===
                0
                  ? "Start recording project expenses to keep your budget accurate."
                  : "Try changing your search or category filter."}
              </p>

              {expenses.length ===
                0 && (
                <button
                  type="button"
                  onClick={
                    openCreateExpense
                  }
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-green-700 dark:bg-green-600 dark:hover:bg-green-500"
                >
                  <Plus
                    size={17}
                  />

                  Add First Expense
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px]">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/70 text-left dark:border-slate-800 dark:bg-slate-950/60">
                    <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Expense
                    </th>

                    <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Category
                    </th>

                    <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Vendor
                    </th>

                    <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Date
                    </th>

                    <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Amount
                    </th>

                    <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredExpenses.map(
                    (expense) => (
                      <tr
                        key={
                          expense.id
                        }
                        className="border-b border-gray-100 last:border-b-0 hover:bg-gray-50/60 dark:border-slate-800 dark:hover:bg-slate-800/50"
                      >
                        <td className="px-6 py-4">
                          <div className="max-w-xs">
                            <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                              {
                                expense.description
                              }
                            </p>

                            {expense.referenceNumber && (
                              <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                                Ref:{" "}
                                {
                                  expense.referenceNumber
                                }
                              </p>
                            )}
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <span className="inline-flex rounded-lg bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 dark:bg-green-950/40 dark:text-green-300">
                            {getCategoryLabel(
                              expense.category
                            )}
                          </span>
                        </td>

                        <td className="px-6 py-4 text-sm text-gray-600 dark:text-slate-300">
                          {
                            expense.vendorName ||
                            "—"
                          }
                        </td>

                        <td className="px-6 py-4 text-sm text-gray-600 dark:text-slate-300">
                          {formatDate(
                            expense.expenseDate
                          )}
                        </td>

                        <td className="px-6 py-4 text-right">
                          <span className="text-sm font-semibold text-gray-900 dark:text-white">
                            {formatCurrency(
                              expense.amount
                            )}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                openEditExpense(
                                  expense
                                )
                              }
                              disabled={
                                deleteLoading ===
                                expense.id
                              }
                              className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                              title="Edit expense"
                            >
                              <Edit3
                                size={16}
                              />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteExpense(
                                  expense
                                )
                              }
                              disabled={
                                deleteLoading ===
                                expense.id
                              }
                              className="rounded-lg p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                              title="Delete expense"
                            >
                              {deleteLoading ===
                              expense.id ? (
                                <RefreshCw
                                  size={16}
                                  className="animate-spin"
                                />
                              ) : (
                                <Trash2
                                  size={16}
                                />
                              )}
                            </button>
                          </div>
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

      {/* Expense Modal */}

      <ExpenseModal
        open={
          showExpenseModal
        }
        expense={
          editingExpense
        }
        loading={
          expenseLoading
        }
        onClose={() => {
          if (
            !expenseLoading
          ) {
            setShowExpenseModal(
              false
            );

            setEditingExpense(
              null
            );
          }
        }}
        onSubmit={
          editingExpense
            ? handleEditExpense
            : handleAddExpense
        }
      />
    </>
  );
}
