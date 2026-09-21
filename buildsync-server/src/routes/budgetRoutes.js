import express from "express";

import {
  getCompanyBudget,
  getClientBudget,

  getBudget,
  updateBudget,

  listExpenses,
  getExpense,

  createExpenseController,
  updateExpenseController,
  deleteExpenseController,

  getCategoryTotals,

  listCompanyExpenses,
  getCompanyExpense,
  getCompanyExpenseAnalyticsController,
} from "../controllers/budgetController.js";

import {
  authenticate,
  authorize,
  authorizeProject,
  authorizeProjectManagerAction,
} from "../middleware/authMiddleware.js";


const router =
  express.Router();


/*
|--------------------------------------------------------------------------
| AUTHENTICATION
|--------------------------------------------------------------------------
*/

router.use(
  authenticate
);


/*
|--------------------------------------------------------------------------
| COMPANY-WIDE BUDGET DASHBOARD
|--------------------------------------------------------------------------
|
| Owner:
|   all company projects
|
| Admin:
|   all company projects
|
| Project manager:
|   only projects they manage
|
|--------------------------------------------------------------------------
*/

router.get(
  "/budget",
  authorize(
    "owner",
    "admin",
    "project_manager"
  ),
  getCompanyBudget
);


/*
|--------------------------------------------------------------------------
| COMPANY-WIDE EXPENSE EXPLORER
|--------------------------------------------------------------------------
|
| IMPORTANT:
| These routes must be defined before:
|
|   /projects/:projectId/expenses/:expenseId
|
| They are completely separate URL paths, so there is no ambiguity,
| but keeping the company-wide section together makes the routing
| structure easier to maintain.
|
|--------------------------------------------------------------------------
*/


/*
|--------------------------------------------------------------------------
| EXPENSE ANALYTICS
|--------------------------------------------------------------------------
|
| GET /api/budget/expenses/analytics
|
|--------------------------------------------------------------------------
*/

router.get(
  "/budget/expenses/analytics",
  authorize(
    "owner",
    "admin",
    "project_manager"
  ),
  getCompanyExpenseAnalyticsController
);


/*
|--------------------------------------------------------------------------
| COMPANY EXPENSE LIST
|--------------------------------------------------------------------------
|
| GET /api/budget/expenses
|
|--------------------------------------------------------------------------
*/

router.get(
  "/budget/expenses",
  authorize(
    "owner",
    "admin",
    "project_manager"
  ),
  listCompanyExpenses
);


/*
|--------------------------------------------------------------------------
| COMPANY EXPENSE DETAIL
|--------------------------------------------------------------------------
|
| GET /api/budget/expenses/:expenseId
|
|--------------------------------------------------------------------------
*/

router.get(
  "/budget/expenses/:expenseId",
  authorize(
    "owner",
    "admin",
    "project_manager"
  ),
  getCompanyExpense
);


/*
|--------------------------------------------------------------------------
| CLIENT-SAFE BUDGET OVERVIEW
|--------------------------------------------------------------------------
*/

router.get(
  "/client/budget",
  authorize("client"),
  getClientBudget
);


/*
|--------------------------------------------------------------------------
| INTERNAL PROJECT BUDGET
|--------------------------------------------------------------------------
*/

router.get(
  "/projects/:projectId/budget",
  authorize(
    "owner",
    "admin",
    "project_manager",
    "site_engineer"
  ),
  authorizeProject(),
  getBudget
);


/*
|--------------------------------------------------------------------------
| UPDATE PROJECT BUDGET
|--------------------------------------------------------------------------
*/

router.patch(
  "/projects/:projectId/budget",
  authorizeProjectManagerAction,
  updateBudget
);


/*
|--------------------------------------------------------------------------
| LIST PROJECT EXPENSES
|--------------------------------------------------------------------------
*/

router.get(
  "/projects/:projectId/expenses",
  authorize(
    "owner",
    "admin",
    "project_manager",
    "site_engineer"
  ),
  authorizeProject(),
  listExpenses
);


/*
|--------------------------------------------------------------------------
| EXPENSE CATEGORY TOTALS
|--------------------------------------------------------------------------
*/

router.get(
  "/projects/:projectId/expenses/summary/categories",
  authorize(
    "owner",
    "admin",
    "project_manager",
    "site_engineer"
  ),
  authorizeProject(),
  getCategoryTotals
);


/*
|--------------------------------------------------------------------------
| CREATE EXPENSE
|--------------------------------------------------------------------------
*/

router.post(
  "/projects/:projectId/expenses",
  authorizeProjectManagerAction,
  createExpenseController
);


/*
|--------------------------------------------------------------------------
| GET SINGLE PROJECT EXPENSE
|--------------------------------------------------------------------------
*/

router.get(
  "/projects/:projectId/expenses/:expenseId",
  authorize(
    "owner",
    "admin",
    "project_manager",
    "site_engineer"
  ),
  authorizeProject(),
  getExpense
);


/*
|--------------------------------------------------------------------------
| UPDATE EXPENSE
|--------------------------------------------------------------------------
*/

router.patch(
  "/projects/:projectId/expenses/:expenseId",
  authorizeProjectManagerAction,
  updateExpenseController
);


/*
|--------------------------------------------------------------------------
| DELETE EXPENSE
|--------------------------------------------------------------------------
*/

router.delete(
  "/projects/:projectId/expenses/:expenseId",
  authorizeProjectManagerAction,
  deleteExpenseController
);


export default router;