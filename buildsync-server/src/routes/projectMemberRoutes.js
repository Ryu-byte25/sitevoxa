import express from "express";

import {
  add,
  list,
  update,
  remove,
} from "../controllers/projectMemberController.js";

import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeProjectAccess } from "../middleware/projectAccessMiddleware.js";

const router = express.Router();

router.use(authenticate);

// Any user with access to the project can view its team.
router.get(
  "/:projectId/members",
  authorizeProjectAccess(),
  list
);

// Project managers assigned directly or through project_members,
// plus company owners/admins, can manage the project team.
router.post(
  "/:projectId/members",
  authorizeProjectAccess("project_manager"),
  add
);

router.patch(
  "/:projectId/members/:memberId",
  authorizeProjectAccess("project_manager"),
  update
);

router.delete(
  "/:projectId/members/:memberId",
  authorizeProjectAccess("project_manager"),
  remove
);

export default router;
