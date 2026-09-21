import express from "express";

import {
  createExpenseController,
  getCompanyExpensesController,
  getProjectExpensesController,
  getExpenseController,
  updateExpenseController,
  deleteExpenseController,
  getProjectBudgetSummaryController,
} from "../controllers/expenseController.js";

import { authenticate } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticate);

/*
 * Company expenses
 */
router.post(
  "/expenses",
  createExpenseController
);

router.get(
  "/expenses",
  getCompanyExpensesController
);

/*
 * Project expenses
 */
router.get(
  "/projects/:projectId/expenses",
  getProjectExpensesController
);

/*
 * Project budget summary
 */
router.get(
  "/projects/:projectId/budget-summary",
  getProjectBudgetSummaryController
);

/*
 * Single expense
 */
router.get(
  "/expenses/:expenseId",
  getExpenseController
);

router.patch(
  "/expenses/:expenseId",
  updateExpenseController
);

router.delete(
  "/expenses/:expenseId",
  deleteExpenseController
);

export default router;