import express from "express";

import {
  validate,
  accept,
  resend,
} from "../controllers/invitationController.js";

import {
  authenticate,
  requireAdmin,
} from "../middleware/authMiddleware.js";

const router =
  express.Router();

/* =========================================================
   PUBLIC INVITATION ROUTES
========================================================= */

/*
|--------------------------------------------------------------------------
| Validate invitation token
|--------------------------------------------------------------------------
|
| No authentication is required because the invited user
| does not have an active account yet.
|
*/

router.post(
  "/validate",
  validate
);

/*
|--------------------------------------------------------------------------
| Accept invitation
|--------------------------------------------------------------------------
|
| No authentication is required.
|
| The invitation token itself proves possession of the
| invitation.
|
*/

router.post(
  "/accept",
  accept
);

/* =========================================================
   ADMIN INVITATION ROUTES
========================================================= */

/*
|--------------------------------------------------------------------------
| Resend invitation
|--------------------------------------------------------------------------
|
| Only company owners/admins can resend invitations.
|
*/

router.post(
  "/resend/:memberId",
  authenticate,
  requireAdmin,
  resend
);

export default router;