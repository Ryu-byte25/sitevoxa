import express from "express";

import {
  list,
  create,
  resendInvitation,
  remove,
} from "../controllers/companyMemberController.js";

import {
  authenticate,
  requireAdmin,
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
| COMPANY MEMBERS
|--------------------------------------------------------------------------
*/

/*
 * All authenticated company members
 * can view the directory.
 */
router.get(
  "/",
  list
);

/*
 * Only owner/admin can create members.
 */
router.post(
  "/",
  requireAdmin,
  create
);

/*
 * Only owner/admin can remove members.
 *
 * memberId = company_members.id
 */
router.post(
  "/:memberId/resend-invitation",
  requireAdmin,
  resendInvitation
);

router.delete(
  "/:memberId",
  requireAdmin,
  remove
);

export default router;