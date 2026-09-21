import express from "express";

import {
  create,
  list,
  switchWorkspace,
} from "../controllers/companyController.js";

import { authenticate } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticate);

router.get("/", list);
router.post("/", create);
router.post("/:companyId/switch", switchWorkspace);

export default router;
