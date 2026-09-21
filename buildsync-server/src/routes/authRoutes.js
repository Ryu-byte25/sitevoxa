import express from "express";

import {
  register,
  login,
  getCurrentUser,
} from "../controllers/authController.js";

import {
  authenticate,
} from "../middleware/authMiddleware.js";


const router =
  express.Router();


/* =========================================================
   PUBLIC AUTHENTICATION
========================================================= */

router.post(
  "/register",
  register
);


router.post(
  "/login",
  login
);


/* =========================================================
   AUTHENTICATED USER
========================================================= */

router.get(
  "/me",
  authenticate,
  getCurrentUser
);


export default router;