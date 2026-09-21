import express from "express";

import {
  create,
  list,
  getOne,
  update,
  remove,
} from "../controllers/projectController.js";

import {
  authenticate,
  authorize,
  authorizeProject,
} from "../middleware/authMiddleware.js";

const router = express.Router();

/*
|--------------------------------------------------------------------------
| Authentication
|--------------------------------------------------------------------------
|
| Every project route requires an authenticated user.
|
*/

router.use(authenticate);

/*
|--------------------------------------------------------------------------
| CREATE PROJECT
|--------------------------------------------------------------------------
|
| Creating a project is a company-level operation.
|
| Owners and admins can create projects.
|
*/

router.post(
  "/",
  authorize(
    "owner",
    "admin"
  ),
  create
);

/*
|--------------------------------------------------------------------------
| LIST COMPANY PROJECTS
|--------------------------------------------------------------------------
|
| Authentication is enough here.
|
| The controller/service already scopes the query
| to req.user.companyId.
|
*/

router.get(
  "/",
  list
);

/*
|--------------------------------------------------------------------------
| GET SINGLE PROJECT
|--------------------------------------------------------------------------
|
| The project must:
|
| 1. Belong to the authenticated user's company.
| 2. Be accessible to the authenticated user.
|
| Owner/admin automatically receive company-level access.
| Other users must belong to the project.
|
*/

router.get(
  "/:id",
  authorizeProject(),
  getOne
);

/*
|--------------------------------------------------------------------------
| UPDATE PROJECT
|--------------------------------------------------------------------------
|
| Only project managers assigned to the project,
| plus company owners/admins, can update it.
|
*/

router.patch(
  "/:id",
  authorizeProject(
    "project_manager"
  ),
  update
);

/*
|--------------------------------------------------------------------------
| DELETE PROJECT
|--------------------------------------------------------------------------
|
| Deleting a project is a destructive operation.
|
| Only company owners/admins can delete projects.
|
*/

router.delete(
  "/:id",
  authorize(
    "owner",
    "admin"
  ),
  remove
);

export default router;