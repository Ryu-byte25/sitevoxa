
import api from "./api";


/*
|--------------------------------------------------------------------------
| Budget Service
|--------------------------------------------------------------------------
|
| Project-level Budget:
|
|   GET    /projects/:projectId/budget
|   PATCH  /projects/:projectId/budget
|
| Project Expenses:
|
|   GET    /projects/:projectId/expenses
|   GET    /projects/:projectId/expenses/summary/categories
|   GET    /projects/:projectId/expenses/:expenseId
|   POST   /projects/:projectId/expenses
|   PATCH  /projects/:projectId/expenses/:expenseId
|   DELETE /projects/:projectId/expenses/:expenseId
|
| Company-level Budget:
|
|   GET    /budget
|
|--------------------------------------------------------------------------
*/


/*
|--------------------------------------------------------------------------
| Validation Helpers
|--------------------------------------------------------------------------
*/

function requireProjectId(projectId) {
  if (!projectId) {
    throw new Error("Project ID is required.");
  }

  return projectId;
}


function requireExpenseId(expenseId) {
  if (!expenseId) {
    throw new Error("Expense ID is required.");
  }

  return expenseId;
}


/*
|--------------------------------------------------------------------------
| GLOBAL COMPANY BUDGET
|--------------------------------------------------------------------------
|
| GET /api/budget
|
|--------------------------------------------------------------------------
*/

export async function getCompanyBudget() {
  const response = await api.get("/budget");

  return response.data?.data ?? null;
}


/*
|--------------------------------------------------------------------------
| PROJECT BUDGET
|--------------------------------------------------------------------------
|
| GET /api/projects/:projectId/budget
|
|--------------------------------------------------------------------------
*/

export async function getProjectBudget(
  projectId
) {
  const id = requireProjectId(
    projectId
  );

  const response = await api.get(
    `/projects/${id}/budget`
  );

  return response.data?.data ?? null;
}


/*
|--------------------------------------------------------------------------
| UPDATE PROJECT BUDGET
|--------------------------------------------------------------------------
|
| PATCH /api/projects/:projectId/budget
|
|--------------------------------------------------------------------------
*/

export async function updateProjectBudget(
  projectId,
  budget
) {
  const id = requireProjectId(
    projectId
  );

  const numericBudget = Number(
    budget
  );

  if (
    !Number.isFinite(
      numericBudget
    ) ||
    numericBudget < 0
  ) {
    throw new Error(
      "Budget must be a valid non-negative number."
    );
  }

  const response = await api.patch(
    `/projects/${id}/budget`,
    {
      budget: numericBudget,
    }
  );

  return response.data?.data ?? null;
}


/*
|--------------------------------------------------------------------------
| GET PROJECT EXPENSES
|--------------------------------------------------------------------------
|
| GET /api/projects/:projectId/expenses
|
|--------------------------------------------------------------------------
*/

export async function getProjectExpenses(
  projectId,
  filters = {}
) {
  const id = requireProjectId(
    projectId
  );

  const params = {};

  if (filters.category) {
    params.category =
      filters.category;
  }

  if (filters.search) {
    params.search =
      filters.search;
  }

  if (filters.startDate) {
    params.startDate =
      filters.startDate;
  }

  if (filters.endDate) {
    params.endDate =
      filters.endDate;
  }

  const response = await api.get(
    `/projects/${id}/expenses`,
    {
      params,
    }
  );

  return response.data?.data ?? [];
}


/*
|--------------------------------------------------------------------------
| GET SINGLE EXPENSE
|--------------------------------------------------------------------------
|
| GET /api/projects/:projectId/expenses/:expenseId
|
|--------------------------------------------------------------------------
*/

export async function getExpense(
  projectId,
  expenseId
) {
  const id = requireProjectId(
    projectId
  );

  const expense =
    requireExpenseId(
      expenseId
    );

  const response = await api.get(
    `/projects/${id}/expenses/${expense}`
  );

  return response.data?.data ?? null;
}


/*
|--------------------------------------------------------------------------
| CREATE EXPENSE
|--------------------------------------------------------------------------
|
| POST /api/projects/:projectId/expenses
|
|--------------------------------------------------------------------------
*/

export async function createExpense(
  projectId,
  expenseData
) {
  const id = requireProjectId(
    projectId
  );

  if (
    !expenseData ||
    typeof expenseData !== "object"
  ) {
    throw new Error(
      "Expense data is required."
    );
  }

  const response = await api.post(
    `/projects/${id}/expenses`,
    expenseData
  );

  return response.data?.data ?? null;
}


/*
|--------------------------------------------------------------------------
| UPDATE EXPENSE
|--------------------------------------------------------------------------
|
| PATCH /api/projects/:projectId/expenses/:expenseId
|
|--------------------------------------------------------------------------
*/

export async function updateExpense(
  projectId,
  expenseId,
  expenseData
) {
  const id = requireProjectId(
    projectId
  );

  const expense =
    requireExpenseId(
      expenseId
    );

  if (
    !expenseData ||
    typeof expenseData !== "object"
  ) {
    throw new Error(
      "Expense data is required."
    );
  }

  const response = await api.patch(
    `/projects/${id}/expenses/${expense}`,
    expenseData
  );

  return response.data?.data ?? null;
}


/*
|--------------------------------------------------------------------------
| DELETE EXPENSE
|--------------------------------------------------------------------------
|
| DELETE /api/projects/:projectId/expenses/:expenseId
|
|--------------------------------------------------------------------------
*/

export async function deleteExpense(
  projectId,
  expenseId
) {
  const id = requireProjectId(
    projectId
  );

  const expense =
    requireExpenseId(
      expenseId
    );

  const response = await api.delete(
    `/projects/${id}/expenses/${expense}`
  );

  return response.data?.data ?? null;
}


/*
|--------------------------------------------------------------------------
| GET EXPENSE CATEGORY TOTALS
|--------------------------------------------------------------------------
|
| IMPORTANT:
| This exact export name is retained because
| budgetStore.jsx imports it.
|
| GET /api/projects/:projectId/expenses/summary/categories
|
|--------------------------------------------------------------------------
*/

export async function getExpenseCategoryTotals(
  projectId
) {
  const id = requireProjectId(
    projectId
  );

  const response = await api.get(
    `/projects/${id}/expenses/summary/categories`
  );

  return response.data?.data ?? [];
}


/*
|--------------------------------------------------------------------------
| GET CATEGORY TOTALS
|--------------------------------------------------------------------------
|
| Alias retained for components that use
| getCategoryTotals().
|
|--------------------------------------------------------------------------
*/

export async function getCategoryTotals(
  projectId
) {
  return getExpenseCategoryTotals(
    projectId
  );
}


/*
|--------------------------------------------------------------------------
| GET PROJECT BUDGET DASHBOARD
|--------------------------------------------------------------------------
|
| GET /api/projects/:projectId/budget
|
|--------------------------------------------------------------------------
*/

export async function getBudget(
  projectId
) {
  const id = requireProjectId(
    projectId
  );

  const response = await api.get(
    `/projects/${id}/budget`
  );

  return response.data?.data ?? null;
}


/*
|--------------------------------------------------------------------------
| GET PROJECT EXPENSES ALIAS
|--------------------------------------------------------------------------
|
| Compatibility alias for existing
| budgetStore.jsx consumers.
|
|--------------------------------------------------------------------------
*/

export async function getExpenses(
  projectId,
  filters = {}
) {
  return getProjectExpenses(
    projectId,
    filters
  );
}


/*
|--------------------------------------------------------------------------
| GET EXPENSE CATEGORIES ALIAS
|--------------------------------------------------------------------------
|
| Compatibility alias for existing
| budgetStore.jsx consumers.
|
|--------------------------------------------------------------------------
*/

export async function getCategories(
  projectId
) {
  return getExpenseCategoryTotals(
    projectId
  );
}
