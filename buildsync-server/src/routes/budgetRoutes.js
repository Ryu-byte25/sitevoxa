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
import { authenticate, authorize } from "../middleware/authMiddleware.js";
import { authorizeProjectAccess } from "../middleware/projectAccessMiddleware.js";

const router = express.Router();
router.use(authenticate);

// Company financial overview. The service scopes project managers to projects
// assigned to them; owners/admins receive the company-wide view.
router.get("/budget", authorize("owner", "admin", "project_manager"), getCompanyBudget);
router.get("/budget/expenses/analytics", authorize("owner", "admin", "project_manager"), getCompanyExpenseAnalyticsController);
router.get("/budget/expenses", authorize("owner", "admin", "project_manager"), listCompanyExpenses);
router.get("/budget/expenses/:expenseId", authorize("owner", "admin", "project_manager"), getCompanyExpense);

// Client-safe financial overview remains separate from internal budget data.
router.get("/client/budget", authorize("client"), getClientBudget);

// Internal project budget. Site engineers may view operational financials only
// when assigned to the project. Directly assigned project managers are accepted
// even when an older project has no project_members row.
router.get(
  "/projects/:projectId/budget",
  authorize("owner", "admin", "project_manager", "site_engineer"),
  authorizeProjectAccess(),
  getBudget
);

// Budget and expense mutations are operational management actions. Owners/admins
// can act on any company project; project managers can act only on projects they
// manage. Site engineers/clients/workers cannot mutate financial records.
router.patch(
  "/projects/:projectId/budget",
  authorize("owner", "admin", "project_manager"),
  authorizeProjectAccess("project_manager"),
  updateBudget
);

router.get(
  "/projects/:projectId/expenses",
  authorize("owner", "admin", "project_manager", "site_engineer"),
  authorizeProjectAccess(),
  listExpenses
);
router.get(
  "/projects/:projectId/expenses/summary/categories",
  authorize("owner", "admin", "project_manager", "site_engineer"),
  authorizeProjectAccess(),
  getCategoryTotals
);
router.post(
  "/projects/:projectId/expenses",
  authorize("owner", "admin", "project_manager"),
  authorizeProjectAccess("project_manager"),
  createExpenseController
);
router.get(
  "/projects/:projectId/expenses/:expenseId",
  authorize("owner", "admin", "project_manager", "site_engineer"),
  authorizeProjectAccess(),
  getExpense
);
router.patch(
  "/projects/:projectId/expenses/:expenseId",
  authorize("owner", "admin", "project_manager"),
  authorizeProjectAccess("project_manager"),
  updateExpenseController
);
router.delete(
  "/projects/:projectId/expenses/:expenseId",
  authorize("owner", "admin"),
  authorizeProjectAccess(),
  deleteExpenseController
);

export default router;
