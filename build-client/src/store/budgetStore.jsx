
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

import {
  getProjectBudget,
  updateProjectBudget as updateProjectBudgetApi,
  getProjectExpenses,
  getExpense as getExpenseApi,
  createExpense as createExpenseApi,
  updateExpense as updateExpenseApi,
  deleteExpense as deleteExpenseApi,
  getExpenseCategoryTotals,
} from "@/services/budgetService";

const BudgetContext = createContext(null);

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

function normalizeNumber(value, fallback = 0) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return fallback;
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : fallback;
}

function normalizeDate(value) {
  if (!value) {
    return "";
  }

  return String(value).slice(0, 10);
}

/*
|--------------------------------------------------------------------------
| Normalize expense
|--------------------------------------------------------------------------
*/

function normalizeExpense(expense) {
  if (!expense) {
    return null;
  }

  const createdBy =
    expense.created_by ||
    expense.createdBy ||
    null;

  return {
    ...expense,

    id: expense.id,

    projectId:
      expense.project_id ||
      expense.projectId,

    companyId:
      expense.company_id ||
      expense.companyId,

    createdBy,

    category:
      expense.category ||
      "other",

    description:
      expense.description ||
      "",

    amount: normalizeNumber(
      expense.amount
    ),

    expenseDate: normalizeDate(
      expense.expense_date ||
        expense.expenseDate
    ),

    vendorName:
      expense.vendor_name ||
      expense.vendorName ||
      "",

    referenceNumber:
      expense.reference_number ||
      expense.referenceNumber ||
      "",

    notes:
      expense.notes ||
      "",

    createdAt:
      expense.created_at ||
      expense.createdAt ||
      null,

    updatedAt:
      expense.updated_at ||
      expense.updatedAt ||
      null,

    creator: {
      id: createdBy,

      firstName:
        expense.creator_first_name ||
        expense.creatorFirstName ||
        "",

      lastName:
        expense.creator_last_name ||
        expense.creatorLastName ||
        "",

      email:
        expense.creator_email ||
        expense.creatorEmail ||
        "",
    },
  };
}

/*
|--------------------------------------------------------------------------
| Normalize category total
|--------------------------------------------------------------------------
*/

function normalizeCategoryTotal(item) {
  if (!item) {
    return null;
  }

  return {
    category:
      item.category ||
      "other",

    total: normalizeNumber(
      item.total
    ),

    count: normalizeNumber(
      item.count
    ),
  };
}

/*
|--------------------------------------------------------------------------
| Normalize budget
|--------------------------------------------------------------------------
*/

function normalizeBudget(budget) {
  if (!budget) {
    return null;
  }

  return {
    ...budget,

    projectId:
      budget.project_id ||
      budget.projectId,

    companyId:
      budget.company_id ||
      budget.companyId,

    projectName:
      budget.project_name ||
      budget.projectName ||
      "",

    /*
    |--------------------------------------------------------------------------
    | Allocated budget
    |--------------------------------------------------------------------------
    |
    | NULL means the project does not currently have
    | a budget assigned.
    |
    */

    budget:
      budget.budget === null ||
      budget.budget === undefined
        ? null
        : normalizeNumber(
            budget.budget
          ),

    totalSpent: normalizeNumber(
      budget.total_spent ??
        budget.totalSpent
    ),

    remaining:
      budget.remaining === null ||
      budget.remaining === undefined
        ? null
        : normalizeNumber(
            budget.remaining
          ),

    utilization:
      budget.utilization === null ||
      budget.utilization === undefined
        ? null
        : normalizeNumber(
            budget.utilization
          ),

    expenseCount: normalizeNumber(
      budget.expense_count ??
        budget.expenseCount
    ),

    categoryTotals:
      Array.isArray(
        budget.categoryTotals
      )
        ? budget.categoryTotals
            .map(
              normalizeCategoryTotal
            )
            .filter(Boolean)
        : [],

    recentExpenses:
      Array.isArray(
        budget.recentExpenses
      )
        ? budget.recentExpenses
            .map(normalizeExpense)
            .filter(Boolean)
        : [],
  };
}

/*
|--------------------------------------------------------------------------
| Provider
|--------------------------------------------------------------------------
*/

export function BudgetProvider({
  children,
}) {
  /*
  |--------------------------------------------------------------------------
  | Budget by project
  |--------------------------------------------------------------------------
  */

  const [
    budgets,
    setBudgets,
  ] = useState({});

  /*
  |--------------------------------------------------------------------------
  | Expenses by project
  |--------------------------------------------------------------------------
  */

  const [
    expenses,
    setExpenses,
  ] = useState({});

  /*
  |--------------------------------------------------------------------------
  | Category totals by project
  |--------------------------------------------------------------------------
  */

  const [
    categoryTotals,
    setCategoryTotals,
  ] = useState({});

  /*
  |--------------------------------------------------------------------------
  | Loading
  |--------------------------------------------------------------------------
  */

  const [
    loading,
    setLoading,
  ] = useState({});

  /*
  |--------------------------------------------------------------------------
  | Error
  |--------------------------------------------------------------------------
  */

  const [
    error,
    setError,
  ] = useState(null);

  /*
  |--------------------------------------------------------------------------
  | Set project loading
  |--------------------------------------------------------------------------
  */

  const setProjectLoading =
    useCallback(
      (projectId, value) => {
        setLoading((prev) => ({
          ...prev,
          [projectId]: value,
        }));
      },
      []
    );

  /*
  |--------------------------------------------------------------------------
  | Load budget
  |--------------------------------------------------------------------------
  */

  const loadBudget =
    useCallback(
      async (projectId) => {
        if (!projectId) {
          throw new Error(
            "Project ID is required."
          );
        }

        try {
          setProjectLoading(
            projectId,
            true
          );

          setError(null);

          const data =
            await getProjectBudget(
              projectId
            );

          const normalized =
            normalizeBudget(data);

          setBudgets((prev) => ({
            ...prev,
            [projectId]:
              normalized,
          }));

          /*
          |--------------------------------------------------------------------------
          | The dashboard endpoint already returns
          | category totals and recent expenses.
          |--------------------------------------------------------------------------
          */

          if (normalized) {
            setCategoryTotals(
              (prev) => ({
                ...prev,
                [projectId]:
                  normalized.categoryTotals,
              })
            );

            setExpenses(
              (prev) => ({
                ...prev,
                [projectId]:
                  normalized.recentExpenses,
              })
            );
          }

          return normalized;
        } catch (err) {
          console.error(
            "Failed to load budget:",
            err
          );

          const message =
            err.response?.data
              ?.message ||
            err.message ||
            "Unable to load budget.";

          setError(message);

          throw new Error(message);
        } finally {
          setProjectLoading(
            projectId,
            false
          );
        }
      },
      [setProjectLoading]
    );

  /*
  |--------------------------------------------------------------------------
  | Update budget
  |--------------------------------------------------------------------------
  */

  const updateBudget =
    useCallback(
      async (
        projectId,
        budget
      ) => {
        if (!projectId) {
          throw new Error(
            "Project ID is required."
          );
        }

        try {
          setProjectLoading(
            projectId,
            true
          );

          setError(null);

          const data =
            await updateProjectBudgetApi(
              projectId,
              budget
            );

          const normalized =
            normalizeBudget(data);

          setBudgets((prev) => ({
            ...prev,
            [projectId]:
              normalized,
          }));

          if (normalized) {
            setCategoryTotals(
              (prev) => ({
                ...prev,
                [projectId]:
                  normalized.categoryTotals,
              })
            );

            setExpenses(
              (prev) => ({
                ...prev,
                [projectId]:
                  normalized.recentExpenses,
              })
            );
          }

          return normalized;
        } catch (err) {
          console.error(
            "Failed to update budget:",
            err
          );

          const message =
            err.response?.data
              ?.message ||
            err.message ||
            "Unable to update budget.";

          setError(message);

          throw new Error(message);
        } finally {
          setProjectLoading(
            projectId,
            false
          );
        }
      },
      [setProjectLoading]
    );

  /*
  |--------------------------------------------------------------------------
  | Load all expenses
  |--------------------------------------------------------------------------
  */

  const loadExpenses =
    useCallback(
      async (
        projectId,
        filters = {}
      ) => {
        if (!projectId) {
          throw new Error(
            "Project ID is required."
          );
        }

        try {
          setProjectLoading(
            projectId,
            true
          );

          setError(null);

          const data =
            await getProjectExpenses(
              projectId,
              filters
            );

          const normalized =
            Array.isArray(data)
              ? data
                  .map(
                    normalizeExpense
                  )
                  .filter(Boolean)
              : [];

          setExpenses((prev) => ({
            ...prev,
            [projectId]:
              normalized,
          }));

          return normalized;
        } catch (err) {
          console.error(
            "Failed to load expenses:",
            err
          );

          const message =
            err.response?.data
              ?.message ||
            err.message ||
            "Unable to load expenses.";

          setError(message);

          throw new Error(message);
        } finally {
          setProjectLoading(
            projectId,
            false
          );
        }
      },
      [setProjectLoading]
    );

  /*
  |--------------------------------------------------------------------------
  | Get single expense
  |--------------------------------------------------------------------------
  */

  const getExpense =
    useCallback(
      async (
        projectId,
        expenseId
      ) => {
        if (!projectId) {
          throw new Error(
            "Project ID is required."
          );
        }

        if (!expenseId) {
          throw new Error(
            "Expense ID is required."
          );
        }

        try {
          setError(null);

          const data =
            await getExpenseApi(
              projectId,
              expenseId
            );

          return normalizeExpense(
            data
          );
        } catch (err) {
          console.error(
            "Failed to load expense:",
            err
          );

          const message =
            err.response?.data
              ?.message ||
            err.message ||
            "Unable to load expense.";

          setError(message);

          throw new Error(message);
        }
      },
      []
    );

  /*
  |--------------------------------------------------------------------------
  | Add expense
  |--------------------------------------------------------------------------
  */

  const addExpense =
    useCallback(
      async (
        projectId,
        expenseData
      ) => {
        if (!projectId) {
          throw new Error(
            "Project ID is required."
          );
        }

        try {
          setProjectLoading(
            projectId,
            true
          );

          setError(null);

          const data =
            await createExpenseApi(
              projectId,
              expenseData
            );

          const normalized =
            normalizeExpense(data);

          if (!normalized) {
            throw new Error(
              "Invalid expense response."
            );
          }

          /*
          |--------------------------------------------------------------------------
          | Add to local expense list
          |--------------------------------------------------------------------------
          */

          setExpenses((prev) => ({
            ...prev,

            [projectId]: [
              normalized,
              ...(prev[projectId] ||
                []),
            ],
          }));

          /*
          |--------------------------------------------------------------------------
          | Refresh budget totals
          |--------------------------------------------------------------------------
          */

          const refreshed =
            await getProjectBudget(
              projectId
            );

          const normalizedBudget =
            normalizeBudget(
              refreshed
            );

          setBudgets((prev) => ({
            ...prev,
            [projectId]:
              normalizedBudget,
          }));

          if (normalizedBudget) {
            setCategoryTotals(
              (prev) => ({
                ...prev,
                [projectId]:
                  normalizedBudget.categoryTotals,
              })
            );
          }

          return normalized;
        } catch (err) {
          console.error(
            "Failed to create expense:",
            err
          );

          const message =
            err.response?.data
              ?.message ||
            err.message ||
            "Unable to create expense.";

          setError(message);

          throw new Error(message);
        } finally {
          setProjectLoading(
            projectId,
            false
          );
        }
      },
      [setProjectLoading]
    );

  /*
  |--------------------------------------------------------------------------
  | Update expense
  |--------------------------------------------------------------------------
  */

  const editExpense =
    useCallback(
      async (
        projectId,
        expenseId,
        expenseData
      ) => {
        if (!projectId) {
          throw new Error(
            "Project ID is required."
          );
        }

        if (!expenseId) {
          throw new Error(
            "Expense ID is required."
          );
        }

        try {
          setProjectLoading(
            projectId,
            true
          );

          setError(null);

          const data =
            await updateExpenseApi(
              projectId,
              expenseId,
              expenseData
            );

          const normalized =
            normalizeExpense(data);

          if (!normalized) {
            throw new Error(
              "Invalid expense response."
            );
          }

          setExpenses((prev) => ({
            ...prev,

            [projectId]:
              (
                prev[projectId] ||
                []
              ).map(
                (expense) =>
                  expense.id ===
                  expenseId
                    ? normalized
                    : expense
              ),
          }));

          /*
          |--------------------------------------------------------------------------
          | Refresh budget totals
          |--------------------------------------------------------------------------
          */

          const refreshed =
            await getProjectBudget(
              projectId
            );

          const normalizedBudget =
            normalizeBudget(
              refreshed
            );

          setBudgets((prev) => ({
            ...prev,
            [projectId]:
              normalizedBudget,
          }));

          if (normalizedBudget) {
            setCategoryTotals(
              (prev) => ({
                ...prev,
                [projectId]:
                  normalizedBudget.categoryTotals,
              })
            );
          }

          return normalized;
        } catch (err) {
          console.error(
            "Failed to update expense:",
            err
          );

          const message =
            err.response?.data
              ?.message ||
            err.message ||
            "Unable to update expense.";

          setError(message);

          throw new Error(message);
        } finally {
          setProjectLoading(
            projectId,
            false
          );
        }
      },
      [setProjectLoading]
    );

  /*
  |--------------------------------------------------------------------------
  | Delete expense
  |--------------------------------------------------------------------------
  */

  const removeExpense =
    useCallback(
      async (
        projectId,
        expenseId
      ) => {
        if (!projectId) {
          throw new Error(
            "Project ID is required."
          );
        }

        if (!expenseId) {
          throw new Error(
            "Expense ID is required."
          );
        }

        try {
          setProjectLoading(
            projectId,
            true
          );

          setError(null);

          const deleted =
            await deleteExpenseApi(
              projectId,
              expenseId
            );

          setExpenses((prev) => ({
            ...prev,

            [projectId]:
              (
                prev[projectId] ||
                []
              ).filter(
                (expense) =>
                  expense.id !==
                  expenseId
              ),
          }));

          /*
          |--------------------------------------------------------------------------
          | Refresh budget totals
          |--------------------------------------------------------------------------
          */

          const refreshed =
            await getProjectBudget(
              projectId
            );

          const normalizedBudget =
            normalizeBudget(
              refreshed
            );

          setBudgets((prev) => ({
            ...prev,
            [projectId]:
              normalizedBudget,
          }));

          if (normalizedBudget) {
            setCategoryTotals(
              (prev) => ({
                ...prev,
                [projectId]:
                  normalizedBudget.categoryTotals,
              })
            );
          }

          return deleted;
        } catch (err) {
          console.error(
            "Failed to delete expense:",
            err
          );

          const message =
            err.response?.data
              ?.message ||
            err.message ||
            "Unable to delete expense.";

          setError(message);

          throw new Error(message);
        } finally {
          setProjectLoading(
            projectId,
            false
          );
        }
      },
      [setProjectLoading]
    );

  /*
  |--------------------------------------------------------------------------
  | Load category totals
  |--------------------------------------------------------------------------
  */

  const loadCategoryTotals =
    useCallback(
      async (projectId) => {
        if (!projectId) {
          throw new Error(
            "Project ID is required."
          );
        }

        try {
          setError(null);

          const data =
            await getExpenseCategoryTotals(
              projectId
            );

          const normalized =
            Array.isArray(data)
              ? data
                  .map(
                    normalizeCategoryTotal
                  )
                  .filter(Boolean)
              : [];

          setCategoryTotals(
            (prev) => ({
              ...prev,
              [projectId]:
                normalized,
            })
          );

          return normalized;
        } catch (err) {
          console.error(
            "Failed to load category totals:",
            err
          );

          const message =
            err.response?.data
              ?.message ||
            err.message ||
            "Unable to load expense categories.";

          setError(message);

          throw new Error(message);
        }
      },
      []
    );

  /*
  |--------------------------------------------------------------------------
  | Get loaded budget
  |--------------------------------------------------------------------------
  */

  const getBudget =
    useCallback(
      (projectId) => {
        if (!projectId) {
          return null;
        }

        return (
          budgets[projectId] ||
          null
        );
      },
      [budgets]
    );

  /*
  |--------------------------------------------------------------------------
  | Get loaded expenses
  |--------------------------------------------------------------------------
  */

  const getExpenses =
    useCallback(
      (projectId) => {
        if (!projectId) {
          return [];
        }

        return (
          expenses[projectId] ||
          []
        );
      },
      [expenses]
    );

  /*
  |--------------------------------------------------------------------------
  | Get loaded category totals
  |--------------------------------------------------------------------------
  */

  const getCategories =
    useCallback(
      (projectId) => {
        if (!projectId) {
          return [];
        }

        return (
          categoryTotals[
            projectId
          ] || []
        );
      },
      [categoryTotals]
    );

  /*
  |--------------------------------------------------------------------------
  | Check loading
  |--------------------------------------------------------------------------
  */

  const isProjectLoading =
    useCallback(
      (projectId) => {
        if (!projectId) {
          return false;
        }

        return Boolean(
          loading[projectId]
        );
      },
      [loading]
    );

  /*
  |--------------------------------------------------------------------------
  | Clear project budget state
  |--------------------------------------------------------------------------
  */

  const clearProjectBudget =
    useCallback(
      (projectId) => {
        if (!projectId) {
          return;
        }

        setBudgets((prev) => {
          const next = {
            ...prev,
          };

          delete next[projectId];

          return next;
        });

        setExpenses((prev) => {
          const next = {
            ...prev,
          };

          delete next[projectId];

          return next;
        });

        setCategoryTotals(
          (prev) => {
            const next = {
              ...prev,
            };

            delete next[projectId];

            return next;
          }
        );
      },
      []
    );

  /*
  |--------------------------------------------------------------------------
  | Context value
  |--------------------------------------------------------------------------
  */

  const value = useMemo(
    () => ({
      /*
      |--------------------------------------------------------------------------
      | State
      |--------------------------------------------------------------------------
      */

      budgets,
      expenses,
      categoryTotals,

      loading,
      error,

      /*
      |--------------------------------------------------------------------------
      | Budget
      |--------------------------------------------------------------------------
      */

      loadBudget,
      updateBudget,
      getBudget,

      /*
      |--------------------------------------------------------------------------
      | Expenses
      |--------------------------------------------------------------------------
      */

      loadExpenses,
      getExpense,
      addExpense,
      editExpense,
      removeExpense,
      getExpenses,

      /*
      |--------------------------------------------------------------------------
      | Categories
      |--------------------------------------------------------------------------
      */

      loadCategoryTotals,
      getCategories,

      /*
      |--------------------------------------------------------------------------
      | Utilities
      |--------------------------------------------------------------------------
      */

      isProjectLoading,
      clearProjectBudget,

      setError,
    }),
    [
      budgets,
      expenses,
      categoryTotals,
      loading,
      error,
      loadBudget,
      updateBudget,
      getBudget,
      loadExpenses,
      getExpense,
      addExpense,
      editExpense,
      removeExpense,
      getExpenses,
      loadCategoryTotals,
      getCategories,
      isProjectLoading,
      clearProjectBudget,
    ]
  );

  return (
    <BudgetContext.Provider
      value={value}
    >
      {children}
    </BudgetContext.Provider>
  );
}

/*
|--------------------------------------------------------------------------
| Hook
|--------------------------------------------------------------------------
*/

export function useBudget() {
  const context =
    useContext(BudgetContext);

  if (!context) {
    throw new Error(
      "useBudget must be used inside BudgetProvider."
    );
  }

  return context;
}
