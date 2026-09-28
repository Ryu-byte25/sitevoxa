import express from "express";

import {
  getTendersController,
  getTenderSummaryController,
  getTenderByIdController,
  createTenderController,
  updateTenderController,
  changeTenderStatusController,
  getTenderActivitiesController,
  deleteTenderController,
} from "../controllers/tenderController.js";

import {
  authenticate,
} from "../middleware/authMiddleware.js";


const router = express.Router();


/*
|--------------------------------------------------------------------------
| AUTHENTICATION
|--------------------------------------------------------------------------
*/

router.use(authenticate);


/*
|--------------------------------------------------------------------------
| TENDER COLLECTION
|--------------------------------------------------------------------------
|
| GET  /api/tenders
| POST /api/tenders
|
|--------------------------------------------------------------------------
*/

router.get(
  "/",
  getTendersController
);

router.post(
  "/",
  createTenderController
);


/*
|--------------------------------------------------------------------------
| TENDER SUMMARY
|--------------------------------------------------------------------------
|
| IMPORTANT:
|
| This route must appear BEFORE "/:tenderId".
|
|--------------------------------------------------------------------------
*/

router.get(
  "/summary",
  getTenderSummaryController
);


/*
|--------------------------------------------------------------------------
| SINGLE TENDER
|--------------------------------------------------------------------------
|
| GET    /api/tenders/:tenderId
| PATCH  /api/tenders/:tenderId
| DELETE /api/tenders/:tenderId
|
|--------------------------------------------------------------------------
*/

router.get(
  "/:tenderId",
  getTenderByIdController
);

router.patch(
  "/:tenderId",
  updateTenderController
);

router.delete(
  "/:tenderId",
  deleteTenderController
);


/*
|--------------------------------------------------------------------------
| TENDER STATUS
|--------------------------------------------------------------------------
|
| PATCH /api/tenders/:tenderId/status
|
|--------------------------------------------------------------------------
*/

router.patch(
  "/:tenderId/status",
  changeTenderStatusController
);


/*
|--------------------------------------------------------------------------
| TENDER ACTIVITY
|--------------------------------------------------------------------------
|
| GET /api/tenders/:tenderId/activities
|
|--------------------------------------------------------------------------
*/

router.get(
  "/:tenderId/activities",
  getTenderActivitiesController
);


export default router;