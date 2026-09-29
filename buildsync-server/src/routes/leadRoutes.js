import express from "express";
import rateLimit from "express-rate-limit";
import { createDemoLead } from "../controllers/leadController.js";

const router = express.Router();

const demoLeadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many demo requests. Please try again later." },
});

router.post("/demo", demoLeadLimiter, createDemoLead);

export default router;