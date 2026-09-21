import express from "express";

import {
  add,
  list,
  update,
  remove,
} from "../controllers/projectMemberController.js";

import {
  authenticate,
  authorizeProject,
} from "../middleware/authMiddleware.js";

const router = express.Router();

/*
|--------------------------------------------------------------------------
| Authentication
|--------------------------------------------------------------------------
|
| Every project-member route requires an authenticated user.
|
*/

router.use(authenticate);

/*
|--------------------------------------------------------------------------
| LIST PROJECT MEMBERS
|--------------------------------------------------------------------------
|
| Any member assigned to the project can view the project team.
|
| Company owners/admins automatically have access through
| authorizeProject().
|
*/

router.get(
  "/:projectId/members",
  authorizeProject(),
  list
);

/*
|--------------------------------------------------------------------------
| ADD PROJECT MEMBER
|--------------------------------------------------------------------------
|
| Only project managers assigned to the project, plus
| company owners/admins, can add members.
|
*/

router.post(
  "/:projectId/members",
  authorizeProject(
    "project_manager"
  ),
  add
);

/*
|--------------------------------------------------------------------------
| UPDATE PROJECT MEMBER
|--------------------------------------------------------------------------
|
| Only project managers assigned to the project, plus
| company owners/admins, can change project roles.
|
*/

router.patch(
  "/:projectId/members/:memberId",
  authorizeProject(
    "project_manager"
  ),
  update
);

/*
|--------------------------------------------------------------------------
| REMOVE PROJECT MEMBER
|--------------------------------------------------------------------------
|
| Only project managers assigned to the project, plus
| company owners/admins, can remove members.
|
*/

router.delete(
  "/:projectId/members/:memberId",
  authorizeProject(
    "project_manager"
  ),
  remove
);

export default router;