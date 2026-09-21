import express from "express";

import {
  getWorkersController,
  getWorkerSummaryController,
  getAvailableWorkerMembersController,
  getWorkerController,
  createWorkerController,
  updateWorkerController,
  deleteWorkerController,
} from "../controllers/workerController.js";

import {
  authenticate,
} from "../middleware/authMiddleware.js";


const router =
  express.Router();


/*
|--------------------------------------------------------------------------
| WORKER ROUTES
|--------------------------------------------------------------------------
|
| All worker endpoints require an authenticated SiteVoxa user.
|
|--------------------------------------------------------------------------
*/


/*
|--------------------------------------------------------------------------
| SUMMARY
|--------------------------------------------------------------------------
*/

router.get(
  "/summary",
  authenticate,
  getWorkerSummaryController
);


/*
|--------------------------------------------------------------------------
| AVAILABLE COMPANY MEMBERS
|--------------------------------------------------------------------------
|
| Must appear BEFORE /:workerId so "available-members" is not interpreted
| as a worker UUID.
|
|--------------------------------------------------------------------------
*/

router.get(
  "/available-members",
  authenticate,
  getAvailableWorkerMembersController
);


/*
|--------------------------------------------------------------------------
| WORKERS
|--------------------------------------------------------------------------
*/

router.get(
  "/",
  authenticate,
  getWorkersController
);


/*
|--------------------------------------------------------------------------
| SINGLE WORKER
|--------------------------------------------------------------------------
*/

router.get(
  "/:workerId",
  authenticate,
  getWorkerController
);


/*
|--------------------------------------------------------------------------
| CREATE
|--------------------------------------------------------------------------
*/

router.post(
  "/",
  authenticate,
  createWorkerController
);


/*
|--------------------------------------------------------------------------
| UPDATE
|--------------------------------------------------------------------------
*/

router.patch(
  "/:workerId",
  authenticate,
  updateWorkerController
);


/*
|--------------------------------------------------------------------------
| DELETE
|--------------------------------------------------------------------------
*/

router.delete(
  "/:workerId",
  authenticate,
  deleteWorkerController
);


export default router;