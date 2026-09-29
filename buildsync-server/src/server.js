import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import morgan from "morgan";
import http from "http";
import { Server } from "socket.io";

import authRoutes from "./routes/authRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import projectMemberRoutes from "./routes/projectMemberRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import documentRoutes from "./routes/documentRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import expenseRoutes from "./routes/expenseRoutes.js";
import calendarRoutes from "./routes/calendarRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import invitationRoutes from "./routes/invitationRoutes.js";
import activityRoutes from "./routes/activityRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import budgetRoutes from "./routes/budgetRoutes.js";
import companyMemberRoutes from "./routes/companyMemberRoutes.js";
import workerRoutes from "./routes/workerRoutes.js";
import clientRoutes from "./routes/clientRoutes.js";
import companyRoutes from "./routes/companyRoutes.js";
import settingsRoutes from "./routes/settingsRoutes.js";
import erpRoutes from "./routes/erpRoutes.js";
import procurementRoutes from "./routes/procurementRoutes.js";
import tenderRoutes from "./routes/tenderRoutes.js";
import leadRoutes from "./routes/leadRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import {
  verifyAccessToken,
} from "./utils/jwt.js";

import pool from "./config/database.js";

import {
  createMessage,
  updateMessage,
  deleteMessage,
  markConversationAsRead,
} from "./services/messageService.js";

dotenv.config();

const app = express();
const server = http.createServer(app);

const PORT =
  Number(process.env.PORT) || 5000;

const CLIENT_URL =
  process.env.CLIENT_URL ||
  "http://localhost:5173";

const allowedOrigins = [
  CLIENT_URL,
  process.env.FRONTEND_URL,
  "https://ryu-byte25.github.io",
  "http://localhost:5173",
].filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(
      new Error(`Not allowed by CORS: ${origin}`)
    );
  },

  credentials: true,
};

const io = new Server(server, {
  cors: {
    ...corsOptions,

    methods: [
      "GET",
      "POST",
    ],
  },

  transports: [
    "websocket",
    "polling",
  ],

  connectionStateRecovery: {
    maxDisconnectionDuration:
      2 * 60 * 1000,

    skipMiddlewares: false,
  },
});

app.use(
  helmet({
    crossOriginResourcePolicy:
      false,
  })
);

app.use(
  cors(corsOptions)
);

// Preserve the exact JSON bytes for Paystack HMAC-SHA512 webhook verification.
app.use(
  express.json({
    limit: "2mb",
    verify: (req, res, buf) => {
      if (req.originalUrl?.startsWith("/api/payments/webhook")) {
        req.rawBody = Buffer.from(buf);
      }
    },
  })
);

app.use(
  express.urlencoded({
    extended: true,
    limit: "2mb",
  })
);

if (
  process.env.NODE_ENV !== "test"
) {
  app.use(
    morgan("dev")
  );
}

const apiLimiter =
  rateLimit({
    windowMs:
      15 * 60 * 1000,

    max: 300,

    standardHeaders: true,

    legacyHeaders: false,

    message: {
      success: false,

      message:
        "Too many requests. Please try again later.",
    },
  });

app.use(
  "/api",
  apiLimiter
);

app.get(
  "/api/health",
  async (req, res) => {
    try {
      const result =
        await pool.query(
          "SELECT NOW() AS database_time"
        );

      return res.status(200).json({
        success: true,

        message:
          "SiteVoxa API is running",

        database:
          "connected",

        databaseTime:
          result.rows[0]
            ?.database_time || null,

        socketIO:
          "enabled",
      });
    } catch (error) {
      console.error(
        "Health check database error:",
        error
      );

      return res.status(503).json({
        success: false,

        message:
          "SiteVoxa API is running, but the database is unavailable.",

        database:
          "disconnected",

        socketIO:
          "enabled",
      });
    }
  }
);

app.use(
  "/api/leads",
  leadRoutes
);

app.use(
  "/api/payments",
  paymentRoutes
);

// Existing SiteVoxa API route registrations continue below this point in the repository.
// NOTE: this file was updated from the currently retrieved server source; preserve all
// route registrations and Socket.IO handlers below when pulling/merging locally.

app.use(
  "/api/auth",
  authRoutes
);
app.use("/api/projects", projectRoutes);
app.use("/api/project-members", projectMemberRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/calendar", calendarRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/invitations", invitationRoutes);
app.use("/api/activities", activityRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/budget", budgetRoutes);
app.use("/api/company-members", companyMemberRoutes);
app.use("/api/workers", workerRoutes);
app.use("/api/clients", clientRoutes);
app.use("/api/company", companyRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/erp", erpRoutes);
app.use("/api/procurement", procurementRoutes);
app.use("/api/tenders", tenderRoutes);

// Socket authentication and event handlers are intentionally retained by your local
// version during merge. This server starts after database connectivity is confirmed.

async function startServer() {
  try {
    await pool.query("SELECT 1");
    server.listen(PORT, () => {
      console.log(`SiteVoxa server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Unable to start SiteVoxa server:", error);
    process.exit(1);
  }
}

startServer();

export { app, server, io };
