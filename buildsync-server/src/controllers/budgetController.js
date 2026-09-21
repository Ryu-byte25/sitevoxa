import {
  getProjectBudget,
  updateProjectBudget,
  getProjectExpenses,
  getExpenseById,
  createExpense,
  updateExpense,
  deleteExpense,
  getExpenseCategoryTotals,
  getBudgetDashboard,
  getCompanyBudgetDashboard,
  getClientBudgetDashboard,
  getCompanyExpenses,
  getCompanyExpenseById,
  getCompanyExpenseAnalytics,
} from "../services/budgetService.js";


/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

function getCompanyId(req) {
  return req.user?.companyId;
}


function getUserId(req) {
  return (
    req.user?.userId ||
    req.user?.id
  );
}


function normalizeString(value) {
  if (
    value === undefined ||
    value === null
  ) {
    return null;
  }

  const normalized =
    String(value).trim();

  return normalized || null;
}


function normalizeAmount(value) {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return null;
  }

  const amount =
    Number(value);

  if (
    !Number.isFinite(amount)
  ) {
    return null;
  }

  return amount;
}


function normalizeDate(value) {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return null;
  }

  const date =
    String(value).trim();

  return date || null;
}


function normalizePositiveInteger(
  value,
  fallback
) {
  const parsed =
    Number.parseInt(
      value,
      10
    );

  if (
    !Number.isFinite(parsed) ||
    parsed <= 0
  ) {
    return fallback;
  }

  return parsed;
}


/*
|--------------------------------------------------------------------------
| GET COMPANY BUDGET DASHBOARD
|--------------------------------------------------------------------------
| GET /api/budget
|--------------------------------------------------------------------------
*/

export async function getCompanyBudget(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    const role =
      req.user?.role;

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Company information is missing.",
        code:
          "COMPANY_INFORMATION_MISSING",
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message:
          "User information is missing.",
        code:
          "USER_INFORMATION_MISSING",
      });
    }

    const dashboard =
      await getCompanyBudgetDashboard({
        companyId,
        userId,
        role,
      });

    return res.status(200).json({
      success: true,
      data: dashboard,
    });
  } catch (error) {
    console.error(
      "Get company budget error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to retrieve company budget information.",
      code:
        "COMPANY_BUDGET_RETRIEVAL_FAILED",
    });
  }
}


/*
|--------------------------------------------------------------------------
| GET CLIENT BUDGET DASHBOARD
|--------------------------------------------------------------------------
| GET /api/client/budget
|--------------------------------------------------------------------------
*/

export async function getClientBudget(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Company information is missing.",
        code:
          "COMPANY_INFORMATION_MISSING",
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message:
          "User information is missing.",
        code:
          "USER_INFORMATION_MISSING",
      });
    }

    const dashboard =
      await getClientBudgetDashboard({
        companyId,
        userId,
      });

    return res.status(200).json({
      success: true,
      data: dashboard,
    });
  } catch (error) {
    console.error(
      "Get client budget error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to retrieve your project financial summary.",
      code:
        "CLIENT_BUDGET_RETRIEVAL_FAILED",
    });
  }
}


/*
|--------------------------------------------------------------------------
| GET PROJECT BUDGET DASHBOARD
|--------------------------------------------------------------------------
| GET /api/projects/:projectId/budget
|--------------------------------------------------------------------------
*/

export async function getBudget(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const { projectId } =
      req.params;

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Company information is missing.",
        code:
          "COMPANY_INFORMATION_MISSING",
      });
    }

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message:
          "Project ID is required.",
        code:
          "PROJECT_ID_REQUIRED",
      });
    }

    const dashboard =
      await getBudgetDashboard({
        projectId,
        companyId,
      });

    if (!dashboard) {
      return res.status(404).json({
        success: false,
        message:
          "Project not found.",
        code:
          "PROJECT_NOT_FOUND",
      });
    }

    return res.status(200).json({
      success: true,
      data: dashboard,
    });
  } catch (error) {
    console.error(
      "Get budget error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to retrieve budget information.",
      code:
        "BUDGET_RETRIEVAL_FAILED",
    });
  }
}


/*
|--------------------------------------------------------------------------
| UPDATE PROJECT BUDGET
|--------------------------------------------------------------------------
| PATCH /api/projects/:projectId/budget
|--------------------------------------------------------------------------
*/

export async function updateBudget(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const { projectId } =
      req.params;

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Company information is missing.",
        code:
          "COMPANY_INFORMATION_MISSING",
      });
    }

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message:
          "Project ID is required.",
        code:
          "PROJECT_ID_REQUIRED",
      });
    }

    const budget =
      normalizeAmount(
        req.body?.budget
      );

    if (budget === null) {
      return res.status(400).json({
        success: false,
        message:
          "A valid budget amount is required.",
        code:
          "INVALID_BUDGET_AMOUNT",
      });
    }

    if (budget < 0) {
      return res.status(400).json({
        success: false,
        message:
          "Budget cannot be negative.",
        code:
          "NEGATIVE_BUDGET",
      });
    }

    const contingencyAmount = normalizeAmount(req.body?.contingencyAmount) ?? 0;

    if (contingencyAmount < 0) {
      return res.status(400).json({ success: false, message: "Contingency cannot be negative.", code: "NEGATIVE_CONTINGENCY" });
    }

    const updatedBudget =
      await updateProjectBudget({
        projectId,
        companyId,
        budget,
        contingencyAmount,
        reason: String(req.body?.reason || "Budget updated").trim(),
        referenceNumber: String(req.body?.referenceNumber || "").trim() || null,
        userId: getUserId(req),
      });

    if (!updatedBudget) {
      return res.status(404).json({
        success: false,
        message:
          "Project not found.",
        code:
          "PROJECT_NOT_FOUND",
      });
    }

    return res.status(200).json({
      success: true,
      message:
        "Project budget updated successfully.",
      data: updatedBudget,
    });
  } catch (error) {
    console.error(
      "Update budget error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to update project budget.",
      code:
        "BUDGET_UPDATE_FAILED",
    });
  }
}


/*
|--------------------------------------------------------------------------
| LIST PROJECT EXPENSES
|--------------------------------------------------------------------------
| GET /api/projects/:projectId/expenses
|--------------------------------------------------------------------------
*/

export async function listExpenses(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const { projectId } =
      req.params;

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Company information is missing.",
        code:
          "COMPANY_INFORMATION_MISSING",
      });
    }

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message:
          "Project ID is required.",
        code:
          "PROJECT_ID_REQUIRED",
      });
    }

    const category =
      normalizeString(
        req.query?.category
      );

    const search =
      normalizeString(
        req.query?.search
      );

    const startDate =
      normalizeDate(
        req.query?.startDate
      );

    const endDate =
      normalizeDate(
        req.query?.endDate
      );

    const expenses =
      await getProjectExpenses({
        projectId,
        companyId,
        category,
        search,
        startDate,
        endDate,
      });

    return res.status(200).json({
      success: true,
      data: expenses,
    });
  } catch (error) {
    console.error(
      "List expenses error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to retrieve expenses.",
      code:
        "EXPENSE_RETRIEVAL_FAILED",
    });
  }
}


/*
|--------------------------------------------------------------------------
| GET SINGLE PROJECT EXPENSE
|--------------------------------------------------------------------------
| GET /api/projects/:projectId/expenses/:expenseId
|--------------------------------------------------------------------------
*/

export async function getExpense(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const {
      projectId,
      expenseId,
    } = req.params;

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Company information is missing.",
        code:
          "COMPANY_INFORMATION_MISSING",
      });
    }

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message:
          "Project ID is required.",
        code:
          "PROJECT_ID_REQUIRED",
      });
    }

    if (!expenseId) {
      return res.status(400).json({
        success: false,
        message:
          "Expense ID is required.",
        code:
          "EXPENSE_ID_REQUIRED",
      });
    }

    const expense =
      await getExpenseById({
        projectId,
        companyId,
        expenseId,
      });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message:
          "Expense not found.",
        code:
          "EXPENSE_NOT_FOUND",
      });
    }

    return res.status(200).json({
      success: true,
      data: expense,
    });
  } catch (error) {
    console.error(
      "Get expense error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to retrieve expense.",
      code:
        "EXPENSE_RETRIEVAL_FAILED",
    });
  }
}


/*
|--------------------------------------------------------------------------
| CREATE EXPENSE
|--------------------------------------------------------------------------
| POST /api/projects/:projectId/expenses
|--------------------------------------------------------------------------
*/

export async function createExpenseController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    const { projectId } =
      req.params;

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Company information is missing.",
        code:
          "COMPANY_INFORMATION_MISSING",
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message:
          "User information is missing.",
        code:
          "USER_INFORMATION_MISSING",
      });
    }

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message:
          "Project ID is required.",
        code:
          "PROJECT_ID_REQUIRED",
      });
    }

    const {
      category,
      description,
      amount,
      expenseDate,
      vendorName,
      referenceNumber,
      notes,
    } = req.body || {};

    const normalizedCategory =
      normalizeString(category) ||
      "other";

    const normalizedDescription =
      normalizeString(description);

    const normalizedAmount =
      normalizeAmount(amount);

    const normalizedExpenseDate =
      normalizeDate(expenseDate);

    const normalizedVendorName =
      normalizeString(vendorName);

    const normalizedReferenceNumber =
      normalizeString(
        referenceNumber
      );

    const normalizedNotes =
      normalizeString(notes);

    if (!normalizedDescription) {
      return res.status(400).json({
        success: false,
        message:
          "Expense description is required.",
        code:
          "EXPENSE_DESCRIPTION_REQUIRED",
      });
    }

    if (normalizedAmount === null) {
      return res.status(400).json({
        success: false,
        message:
          "A valid expense amount is required.",
        code:
          "INVALID_EXPENSE_AMOUNT",
      });
    }

    if (normalizedAmount <= 0) {
      return res.status(400).json({
        success: false,
        message:
          "Expense amount must be greater than zero.",
        code:
          "INVALID_EXPENSE_AMOUNT",
      });
    }

    const expense =
      await createExpense({
        projectId,
        companyId,
        userId,
        category:
          normalizedCategory,
        description:
          normalizedDescription,
        amount:
          normalizedAmount,
        expenseDate:
          normalizedExpenseDate ||
          undefined,
        vendorName:
          normalizedVendorName,
        referenceNumber:
          normalizedReferenceNumber,
        notes:
          normalizedNotes,
      });

    return res.status(201).json({
      success: true,
      message:
        "Expense created successfully.",
      data: expense,
    });
  } catch (error) {
    console.error(
      "Create expense error:",
      error
    );

    if (
      error?.code === "23503"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "The specified project or user is invalid.",
        code:
          "INVALID_REFERENCE",
      });
    }

    return res.status(500).json({
      success: false,
      message:
        "Unable to create expense.",
      code:
        "EXPENSE_CREATION_FAILED",
    });
  }
}


/*
|--------------------------------------------------------------------------
| UPDATE EXPENSE
|--------------------------------------------------------------------------
| PATCH /api/projects/:projectId/expenses/:expenseId
|--------------------------------------------------------------------------
*/

export async function updateExpenseController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const {
      projectId,
      expenseId,
    } = req.params;

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Company information is missing.",
        code:
          "COMPANY_INFORMATION_MISSING",
      });
    }

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message:
          "Project ID is required.",
        code:
          "PROJECT_ID_REQUIRED",
      });
    }

    if (!expenseId) {
      return res.status(400).json({
        success: false,
        message:
          "Expense ID is required.",
        code:
          "EXPENSE_ID_REQUIRED",
      });
    }

    const {
      category,
      description,
      amount,
      expenseDate,
      vendorName,
      referenceNumber,
      notes,
    } = req.body || {};

    if (
      description !== undefined &&
      !normalizeString(description)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Expense description cannot be empty.",
        code:
          "INVALID_EXPENSE_DESCRIPTION",
      });
    }

    let normalizedAmount;

    if (amount !== undefined) {
      normalizedAmount =
        normalizeAmount(amount);

      if (
        normalizedAmount === null
      ) {
        return res.status(400).json({
          success: false,
          message:
            "A valid expense amount is required.",
          code:
            "INVALID_EXPENSE_AMOUNT",
        });
      }

      if (
        normalizedAmount <= 0
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Expense amount must be greater than zero.",
          code:
            "INVALID_EXPENSE_AMOUNT",
        });
      }
    }

    const expense =
      await updateExpense({
        expenseId,
        projectId,
        companyId,

        category:
          category !== undefined
            ? normalizeString(category)
            : undefined,

        description:
          description !== undefined
            ? normalizeString(
                description
              )
            : undefined,

        amount:
          normalizedAmount,

        expenseDate:
          expenseDate !== undefined
            ? normalizeDate(
                expenseDate
              )
            : undefined,

        vendorName:
          vendorName !== undefined
            ? normalizeString(
                vendorName
              )
            : undefined,

        referenceNumber:
          referenceNumber !== undefined
            ? normalizeString(
                referenceNumber
              )
            : undefined,

        notes:
          notes !== undefined
            ? normalizeString(notes)
            : undefined,
      });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message:
          "Expense not found.",
        code:
          "EXPENSE_NOT_FOUND",
      });
    }

    return res.status(200).json({
      success: true,
      message:
        "Expense updated successfully.",
      data: expense,
    });
  } catch (error) {
    console.error(
      "Update expense error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to update expense.",
      code:
        "EXPENSE_UPDATE_FAILED",
    });
  }
}


/*
|--------------------------------------------------------------------------
| DELETE EXPENSE
|--------------------------------------------------------------------------
| DELETE /api/projects/:projectId/expenses/:expenseId
|--------------------------------------------------------------------------
*/

export async function deleteExpenseController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const {
      projectId,
      expenseId,
    } = req.params;

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Company information is missing.",
        code:
          "COMPANY_INFORMATION_MISSING",
      });
    }

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message:
          "Project ID is required.",
        code:
          "PROJECT_ID_REQUIRED",
      });
    }

    if (!expenseId) {
      return res.status(400).json({
        success: false,
        message:
          "Expense ID is required.",
        code:
          "EXPENSE_ID_REQUIRED",
      });
    }

    const expense =
      await deleteExpense({
        expenseId,
        projectId,
        companyId,
      });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message:
          "Expense not found.",
        code:
          "EXPENSE_NOT_FOUND",
      });
    }

    return res.status(200).json({
      success: true,
      message:
        "Expense deleted successfully.",
      data: expense,
    });
  } catch (error) {
    console.error(
      "Delete expense error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to delete expense.",
      code:
        "EXPENSE_DELETE_FAILED",
    });
  }
}


/*
|--------------------------------------------------------------------------
| CATEGORY TOTALS
|--------------------------------------------------------------------------
| GET /api/projects/:projectId/expenses/summary/categories
|--------------------------------------------------------------------------
*/

export async function getCategoryTotals(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const { projectId } =
      req.params;

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Company information is missing.",
        code:
          "COMPANY_INFORMATION_MISSING",
      });
    }

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message:
          "Project ID is required.",
        code:
          "PROJECT_ID_REQUIRED",
      });
    }

    const categories =
      await getExpenseCategoryTotals({
        projectId,
        companyId,
      });

    return res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    console.error(
      "Get category totals error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to retrieve expense categories.",
      code:
        "CATEGORY_TOTALS_RETRIEVAL_FAILED",
    });
  }
}


/*
|--------------------------------------------------------------------------
| COMPANY EXPENSE EXPLORER
|--------------------------------------------------------------------------
| GET /api/budget/expenses
|--------------------------------------------------------------------------
|
| Query parameters:
|
| search
| projectId
| personId
| category
| vendor
| startDate
| endDate
| minAmount
| maxAmount
| page
| limit
|
|--------------------------------------------------------------------------
*/

export async function listCompanyExpenses(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    const role =
      req.user?.role;

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Company information is missing.",
        code:
          "COMPANY_INFORMATION_MISSING",
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message:
          "User information is missing.",
        code:
          "USER_INFORMATION_MISSING",
      });
    }

    const search =
      normalizeString(
        req.query?.search
      );

    const projectId =
      normalizeString(
        req.query?.projectId
      );

    const personId =
      normalizeString(
        req.query?.personId
      );

    const category =
      normalizeString(
        req.query?.category
      );

    const vendor =
      normalizeString(
        req.query?.vendor
      );

    const startDate =
      normalizeDate(
        req.query?.startDate
      );

    const endDate =
      normalizeDate(
        req.query?.endDate
      );

    const minAmount =
      normalizeAmount(
        req.query?.minAmount
      );

    const maxAmount =
      normalizeAmount(
        req.query?.maxAmount
      );

    if (
      minAmount !== null &&
      minAmount < 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Minimum amount cannot be negative.",
        code:
          "INVALID_MIN_AMOUNT",
      });
    }

    if (
      maxAmount !== null &&
      maxAmount < 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Maximum amount cannot be negative.",
        code:
          "INVALID_MAX_AMOUNT",
      });
    }

    if (
      minAmount !== null &&
      maxAmount !== null &&
      minAmount > maxAmount
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Minimum amount cannot be greater than maximum amount.",
        code:
          "INVALID_AMOUNT_RANGE",
      });
    }

    const page =
      normalizePositiveInteger(
        req.query?.page,
        1
      );

    const limit =
      Math.min(
        100,
        normalizePositiveInteger(
          req.query?.limit,
          25
        )
      );

    const result =
      await getCompanyExpenses({
        companyId,
        userId,
        role,

        projectId,
        category,
        vendor,
        personId,
        search,

        startDate,
        endDate,

        minAmount,
        maxAmount,

        page,
        limit,
      });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error(
      "List company expenses error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to retrieve company expenses.",
      code:
        "COMPANY_EXPENSE_RETRIEVAL_FAILED",
    });
  }
}


/*
|--------------------------------------------------------------------------
| GET COMPANY EXPENSE
|--------------------------------------------------------------------------
| GET /api/budget/expenses/:expenseId
|--------------------------------------------------------------------------
*/

export async function getCompanyExpense(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    const role =
      req.user?.role;

    const { expenseId } =
      req.params;

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Company information is missing.",
        code:
          "COMPANY_INFORMATION_MISSING",
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message:
          "User information is missing.",
        code:
          "USER_INFORMATION_MISSING",
      });
    }

    if (!expenseId) {
      return res.status(400).json({
        success: false,
        message:
          "Expense ID is required.",
        code:
          "EXPENSE_ID_REQUIRED",
      });
    }

    const expense =
      await getCompanyExpenseById({
        companyId,
        userId,
        role,
        expenseId,
      });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message:
          "Expense not found.",
        code:
          "EXPENSE_NOT_FOUND",
      });
    }

    return res.status(200).json({
      success: true,
      data: expense,
    });
  } catch (error) {
    console.error(
      "Get company expense error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to retrieve expense.",
      code:
        "COMPANY_EXPENSE_RETRIEVAL_FAILED",
    });
  }
}


/*
|--------------------------------------------------------------------------
| COMPANY EXPENSE ANALYTICS
|--------------------------------------------------------------------------
| GET /api/budget/expenses/analytics
|--------------------------------------------------------------------------
*/

export async function getCompanyExpenseAnalyticsController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    const role =
      req.user?.role;

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Company information is missing.",
        code:
          "COMPANY_INFORMATION_MISSING",
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message:
          "User information is missing.",
        code:
          "USER_INFORMATION_MISSING",
      });
    }

    const result =
      await getCompanyExpenseAnalytics({
        companyId,
        userId,
        role,

        projectId:
          normalizeString(
            req.query?.projectId
          ),

        category:
          normalizeString(
            req.query?.category
          ),

        vendor:
          normalizeString(
            req.query?.vendor
          ),

        personId:
          normalizeString(
            req.query?.personId
          ),

        search:
          normalizeString(
            req.query?.search
          ),

        startDate:
          normalizeDate(
            req.query?.startDate
          ),

        endDate:
          normalizeDate(
            req.query?.endDate
          ),

        minAmount:
          normalizeAmount(
            req.query?.minAmount
          ),

        maxAmount:
          normalizeAmount(
            req.query?.maxAmount
          ),
      });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error(
      "Get company expense analytics error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to retrieve expense analytics.",
      code:
        "EXPENSE_ANALYTICS_RETRIEVAL_FAILED",
    });
  }
}