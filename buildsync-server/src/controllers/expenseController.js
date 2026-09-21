import {
  createExpense,
  getCompanyExpenses,
  getProjectExpenses,
  getExpenseById,
  updateExpense,
  deleteExpense,
  getProjectBudgetSummary,
} from "../services/expenseService.js";

export async function createExpenseController(req, res) {
  try {
    const {
      projectId,
      category,
      description,
      amount,
      expenseDate,
      vendorName,
      referenceNumber,
      notes,
    } = req.body;

    if (!projectId || !description || amount === undefined) {
      return res.status(400).json({
        success: false,
        message:
          "projectId, description, and amount are required.",
      });
    }

    if (Number(amount) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Amount must be greater than zero.",
      });
    }

    const expense = await createExpense({
      companyId: req.user.companyId,
      projectId,
      createdBy: req.user.id,
      category,
      description,
      amount,
      expenseDate,
      vendorName,
      referenceNumber,
      notes,
    });

    return res.status(201).json({
      success: true,
      message: "Expense created successfully.",
      data: expense,
    });
  } catch (error) {
    console.error("Create expense error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to create expense.",
    });
  }
}

export async function getCompanyExpensesController(
  req,
  res
) {
  try {
    const expenses = await getCompanyExpenses(
      req.user.companyId
    );

    return res.status(200).json({
      success: true,
      data: expenses,
    });
  } catch (error) {
    console.error(
      "Get company expenses error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to retrieve company expenses.",
    });
  }
}

export async function getProjectExpensesController(
  req,
  res
) {
  try {
    const { projectId } = req.params;

    const expenses = await getProjectExpenses(
      projectId,
      req.user.companyId
    );

    return res.status(200).json({
      success: true,
      data: expenses,
    });
  } catch (error) {
    console.error(
      "Get project expenses error:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to retrieve project expenses.",
    });
  }
}

export async function getExpenseController(req, res) {
  try {
    const { expenseId } = req.params;

    const expense = await getExpenseById(
      expenseId,
      req.user.companyId
    );

    return res.status(200).json({
      success: true,
      data: expense,
    });
  } catch (error) {
    console.error("Get expense error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to retrieve expense.",
    });
  }
}

export async function updateExpenseController(
  req,
  res
) {
  try {
    const { expenseId } = req.params;

    if (
      req.body.amount !== undefined &&
      Number(req.body.amount) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Amount must be greater than zero.",
      });
    }

    const expense = await updateExpense(
      expenseId,
      req.user.companyId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Expense updated successfully.",
      data: expense,
    });
  } catch (error) {
    console.error(
      "Update expense error:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to update expense.",
    });
  }
}

export async function deleteExpenseController(
  req,
  res
) {
  try {
    const { expenseId } = req.params;

    const expense = await deleteExpense(
      expenseId,
      req.user.companyId
    );

    return res.status(200).json({
      success: true,
      message: "Expense deleted successfully.",
      data: expense,
    });
  } catch (error) {
    console.error(
      "Delete expense error:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to delete expense.",
    });
  }
}

export async function getProjectBudgetSummaryController(
  req,
  res
) {
  try {
    const { projectId } = req.params;

    const summary = await getProjectBudgetSummary(
      projectId,
      req.user.companyId
    );

    return res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    console.error(
      "Get project budget summary error:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to retrieve budget summary.",
    });
  }
}