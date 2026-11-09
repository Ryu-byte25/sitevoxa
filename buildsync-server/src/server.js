import { ensureGumroadSchema } from "./services/gumroadSchema.js";
import { loadCompanyAccess } from "./services/companyAccess.js";
import { reconcileGumroadSubscriptions } from "./services/gumroadSyncService.js";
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
import gumroadRoutes from "./routes/gumroadRoutes.js";
import gumroadClaimRoutes from "./routes/gumroadClaimRoutes.js";
import gumroadActivationRoutes from "./routes/gumroadActivationRoutes.js";
import paystackActivationRoutes from "./routes/paystackActivationRoutes.js";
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

// Refuse to serve traffic with an incompatible billing schema.
await ensureGumroadSchema(pool);

const app = express();
// Render terminates TLS at its reverse proxy. Trust exactly that proxy hop so
// express-rate-limit can identify client IPs using X-Forwarded-For.
if (process.env.RENDER === "true") {
  app.set("trust proxy", 1);
}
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
    // Allow curl, Postman, health checks,
    // and server-to-server requests.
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

/*
|--------------------------------------------------------------------------
| Socket.IO
|--------------------------------------------------------------------------
*/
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


/*
|--------------------------------------------------------------------------
| Security
|--------------------------------------------------------------------------
*/

app.use(
  helmet({
    crossOriginResourcePolicy:
      false,
  })
);

app.use(
  cors(corsOptions)
);

/*
|--------------------------------------------------------------------------
| Body Parsing
|--------------------------------------------------------------------------
*/

app.use(
  express.json({
    limit: "2mb",

    verify: (req, res, buf) => {
      if (req.originalUrl === "/api/payments/webhook") {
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


/*
|--------------------------------------------------------------------------
| Logging
|--------------------------------------------------------------------------
*/

if (
  process.env.NODE_ENV !== "test"
) {
  app.use(
    morgan("dev")
  );
}


/*
|--------------------------------------------------------------------------
| API Rate Limiting
|--------------------------------------------------------------------------
*/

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


/*
|--------------------------------------------------------------------------
| Health Check
|--------------------------------------------------------------------------
*/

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

        commit: process.env.RENDER_GIT_COMMIT || null,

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


/*
|--------------------------------------------------------------------------
| REST API Routes
|--------------------------------------------------------------------------
*/
app.use(
  "/api/auth",
  authRoutes
);
app.use(
  "/api/leads",
  leadRoutes
);

app.use(
  "/api/payments",
  paymentRoutes
);
app.use("/api/payments/gumroad", gumroadRoutes);
app.use("/api/payments/gumroad", gumroadClaimRoutes);
app.use("/api/payments/gumroad/activate", gumroadActivationRoutes);
app.use("/api/payments/paystack/activate", paystackActivationRoutes);




/*
|--------------------------------------------------------------------------
| Project Routes
|--------------------------------------------------------------------------
|
| IMPORTANT:
|
| projectMemberRoutes must remain before projectRoutes.
|
|--------------------------------------------------------------------------
*/

app.use(
  "/api/projects",
  projectMemberRoutes
);

app.use(
  "/api/projects",
  projectRoutes
);


/*
|--------------------------------------------------------------------------
| Other API Routes
|--------------------------------------------------------------------------
*/

app.use(
  "/api/invitations",
  invitationRoutes
);

app.use(
  "/api",
  taskRoutes
);

app.use(
  "/api",
  budgetRoutes
);

app.use(
  "/api/documents",
  documentRoutes
);

app.use(
  "/api",
  dashboardRoutes
);

app.use(
  "/api",
  expenseRoutes
);

app.use(
  "/api",
  calendarRoutes
);

app.use(
  "/api",
  reportRoutes
);

app.use(
  "/api",
  activityRoutes
);

app.use(
  "/api",
  notificationRoutes
);

/*
|--------------------------------------------------------------------------
| Company Members
|--------------------------------------------------------------------------
*/

app.use(
  "/api/company-members",
  companyMemberRoutes
);


/*
|--------------------------------------------------------------------------
| Workers
|--------------------------------------------------------------------------
|
| Worker endpoints:
|
| GET    /api/workers
| GET    /api/workers/summary
| GET    /api/workers/available-members
| GET    /api/workers/:workerId
| POST   /api/workers
| PUT    /api/workers/:workerId
| DELETE /api/workers/:workerId
|
|--------------------------------------------------------------------------
*/

app.use(
  "/api/workers",
  workerRoutes
);


/*
|--------------------------------------------------------------------------
| Messaging REST API
|--------------------------------------------------------------------------
*/

app.use(
  "/api/messages",
  messageRoutes
);


app.use("/api/companies", companyRoutes);
app.use("/api/settings", settingsRoutes);

app.use("/api/clients", clientRoutes);
app.use("/api/erp", erpRoutes);
app.use("/api/procurement", procurementRoutes);
app.use("/api/tenders", tenderRoutes);
/*
|--------------------------------------------------------------------------
| 404 Handler
|--------------------------------------------------------------------------
*/

app.use(
  (req, res) => {
    return res.status(404).json({
      success: false,

      message:
        "Route not found.",
    });
  }
);


/*
|--------------------------------------------------------------------------
| Global Error Handler
|--------------------------------------------------------------------------
*/

app.use(
  (
    error,
    req,
    res,
    next
  ) => {
    console.error(
      "Unhandled server error:",
      error
    );

    const statusCode =
      error?.statusCode ||
      error?.status ||
      500;

    return res.status(
      statusCode
    ).json({
      success: false,

      message:
        error?.message ||
        "Internal server error.",
    });
  }
);


/* =========================================================
   SOCKET.IO AUTHENTICATION
========================================================= */

/*
|--------------------------------------------------------------------------
| Socket authentication middleware
|--------------------------------------------------------------------------
*/

io.use(
  async (
    socket,
    next
  ) => {
    try {
      let token =
        socket.handshake.auth
          ?.token;

      /*
      |--------------------------------------------------------------------------
      | Support "Bearer <token>"
      |--------------------------------------------------------------------------
      */

      if (
        typeof token ===
        "string"
      ) {
        token =
          token
            .replace(
              /^Bearer\s+/i,
              ""
            )
            .trim();
      }

      /*
      |--------------------------------------------------------------------------
      | Authorization header fallback
      |--------------------------------------------------------------------------
      */

      if (!token) {
        const authorization =
          socket.handshake.headers
            ?.authorization;

        if (
          typeof authorization ===
          "string"
        ) {
          token =
            authorization
              .replace(
                /^Bearer\s+/i,
                ""
              )
              .trim();
        }
      }

      /*
      |--------------------------------------------------------------------------
      | Token required
      |--------------------------------------------------------------------------
      */

      if (!token) {
        return next(
          new Error(
            "Authentication required."
          )
        );
      }

      /*
      |--------------------------------------------------------------------------
      | Verify JWT
      |--------------------------------------------------------------------------
      */

      let decoded;

      try {
        decoded =
          verifyAccessToken(
            token
          );
      } catch (error) {
        if (
          error?.name ===
          "TokenExpiredError"
        ) {
          return next(
            new Error(
              "Your session has expired. Please sign in again."
            )
          );
        }

        if (
          error?.name ===
          "JsonWebTokenError"
        ) {
          return next(
            new Error(
              "Invalid authentication token."
            )
          );
        }

        throw error;
      }

      /*
      |--------------------------------------------------------------------------
      | Validate token identity
      |--------------------------------------------------------------------------
      */

      if (
        !decoded?.userId ||
        !decoded?.companyId
      ) {
        return next(
          new Error(
            "Authentication token is missing required account information."
          )
        );
      }

      /*
      |--------------------------------------------------------------------------
      | Resolve account
      |--------------------------------------------------------------------------
      */

      const result =
        await pool.query(
          `
          SELECT
            u.id,
            u.first_name,
            u.last_name,
            u.email,
            u.phone,
            u.avatar_url,
            u.is_active AS user_is_active,

            c.id AS company_id,
            c.name AS company_name,

            cm.id AS company_member_id,
            cm.role_id,

            r.name AS role_name,
            r.description AS role_description

          FROM users u

          INNER JOIN company_members cm
            ON cm.user_id = u.id

          INNER JOIN companies c
            ON c.id = cm.company_id

          INNER JOIN roles r
            ON r.id = cm.role_id

          WHERE u.id = $1
            AND c.id = $2

          LIMIT 1
          `,
          [
            decoded.userId,
            decoded.companyId,
          ]
        );

      /*
      |--------------------------------------------------------------------------
      | Account not found
      |--------------------------------------------------------------------------
      */

      if (
        result.rows.length ===
        0
      ) {
        return next(
          new Error(
            "Your account or company membership could not be found."
          )
        );
      }

      const account =
        result.rows[0];

      /*
      |--------------------------------------------------------------------------
      | Account active
      |--------------------------------------------------------------------------
      */

      if (
        !account.user_is_active
      ) {
        return next(
          new Error(
            "Your account has been deactivated."
          )
        );
      }

      /*
      |--------------------------------------------------------------------------
      | Normalize role
      |--------------------------------------------------------------------------
      */

      const role =
        String(
          account.role_name ||
            ""
        )
          .trim()
          .toLowerCase();

      if (!role) {
        return next(
          new Error(
            "Your account does not have a valid role."
          )
        );
      }

      /*
      |--------------------------------------------------------------------------
      | Attach authenticated user to socket
      |--------------------------------------------------------------------------
      */

      socket.user = {
        id:
          account.id,

        companyId:
          account.company_id,

        companyMemberId:
          account.company_member_id,

        roleId:
          account.role_id,

        role,

        roleName:
          role,

        firstName:
          account.first_name,

        lastName:
          account.last_name,

        email:
          account.email,

        phone:
          account.phone,

        avatarUrl:
          account.avatar_url,

        companyName:
          account.company_name,
      };

      const access = await loadCompanyAccess(pool, socket.user.companyId);
      if (!access.allowed) {
        const error = new Error("An active company subscription is required.");
        error.data = { code:"SUBSCRIPTION_REQUIRED" };
        return next(error);
      }
      // Check each incoming packet so an already connected socket cannot outlive billing.
      socket.use(async (_packet, done) => {
        try {
          if (!(await loadCompanyAccess(pool, socket.user.companyId)).allowed) {
            socket.disconnect(true);
            return done(new Error("SUBSCRIPTION_REQUIRED"));
          }
          done();
        } catch (error) { done(error); socket.disconnect(true); }
      });
      const accessTimer = setInterval(async () => {
        try { if (!(await loadCompanyAccess(pool,socket.user.companyId)).allowed) socket.disconnect(true); }
        catch { socket.disconnect(true); }
      }, 30000);
      accessTimer.unref();
      socket.on("disconnect", () => clearInterval(accessTimer));
      next();
    } catch (error) {
      console.error(
        "Socket authentication error:",
        error
      );

      next(
        new Error(
          "Unable to authenticate your socket connection."
        )
      );
    }
  }
);


/* =========================================================
   SOCKET HELPERS
========================================================= */


/*
|--------------------------------------------------------------------------
| Conversation room name
|--------------------------------------------------------------------------
*/

function conversationRoom(
  conversationId
) {
  return `conversation:${conversationId}`;
}


/*
|--------------------------------------------------------------------------
| User room
|--------------------------------------------------------------------------
*/

function userRoom(
  userId
) {
  return `user:${userId}`;
}


/*
|--------------------------------------------------------------------------
| Verify conversation access
|--------------------------------------------------------------------------
|
| We intentionally query the database here instead of trusting
| a conversation ID supplied by the client.
|
|--------------------------------------------------------------------------
*/

async function verifySocketConversationAccess(
  socket,
  conversationId
) {
  if (
    !conversationId
  ) {
    throw new Error(
      "Conversation ID is required."
    );
  }

  const result =
    await pool.query(
      `
      SELECT
        c.id,
        c.company_id,
        c.project_id,
        c.created_by,
        c.title,
        c.is_group,
        c.created_at,
        c.updated_at

      FROM conversations c

      INNER JOIN conversation_members cm
        ON cm.conversation_id = c.id

      WHERE c.id = $1
        AND c.company_id = $2
        AND cm.user_id = $3

      LIMIT 1
      `,
      [
        conversationId,
        socket.user.companyId,
        socket.user.id,
      ]
    );

  if (
    result.rows.length ===
    0
  ) {
    const conversationExists =
      await pool.query(
        `
        SELECT id
        FROM conversations
        WHERE id = $1
          AND company_id = $2
        LIMIT 1
        `,
        [
          conversationId,
          socket.user.companyId,
        ]
      );

    if (
      conversationExists.rows.length ===
      0
    ) {
      const error =
        new Error(
          "Conversation not found."
        );

      error.code =
        "CONVERSATION_NOT_FOUND";

      throw error;
    }

    const error =
      new Error(
        "You do not have access to this conversation."
      );

    error.code =
      "CONVERSATION_ACCESS_DENIED";

    throw error;
  }

  return result.rows[0];
}


/*
|--------------------------------------------------------------------------
| Emit socket error
|--------------------------------------------------------------------------
|
| IMPORTANT PRODUCTION FIX:
|
| Socket.IO acknowledgement callbacks are now supported.
|
|--------------------------------------------------------------------------
*/

function emitSocketError(
  socket,
  event,
  error,
  callback
) {
  const response = {
    success: false,

    event,

    message:
      error?.message ||
      "Unable to complete socket operation.",

    code:
      error?.code ||
      "SOCKET_OPERATION_FAILED",
  };

  socket.emit(
    "message:error",
    response
  );

  if (
    typeof callback ===
    "function"
  ) {
    callback(response);
  }
}


/*
|--------------------------------------------------------------------------
| Safely execute socket handler
|--------------------------------------------------------------------------
*/

async function safelyHandle(
  socket,
  event,
  handler,
  callback
) {
  try {
    await handler();
  } catch (error) {
    console.error(
      `Socket event error [${event}]:`,
      error
    );

    emitSocketError(
      socket,
      event,
      error,
      callback
    );
  }
}


/* =========================================================
   SOCKET CONNECTION
========================================================= */

io.on(
  "connection",
  (socket) => {
    console.log(
      `Socket connected: ${socket.id} | User: ${socket.user.id}`
    );

    /*
    |--------------------------------------------------------------------------
    | Join private user room
    |--------------------------------------------------------------------------
    */

    socket.join(
      userRoom(
        socket.user.id
      )
    );


    /*
    |--------------------------------------------------------------------------
    | Notify client that authentication succeeded
    |--------------------------------------------------------------------------
    */

    socket.emit(
      "socket:authenticated",
      {
        success: true,

        socketId:
          socket.id,

        user: {
          id:
            socket.user.id,

          companyId:
            socket.user.companyId,

          companyMemberId:
            socket.user.companyMemberId,

          role:
            socket.user.role,

          firstName:
            socket.user.firstName,

          lastName:
            socket.user.lastName,

          email:
            socket.user.email,

          avatarUrl:
            socket.user.avatarUrl,
        },
      }
    );


    /* =====================================================
       JOIN CONVERSATION
    ===================================================== */

    socket.on(
      "conversation:join",
      async (
        payload = {},
        callback
      ) => {
        await safelyHandle(
          socket,
          "conversation:join",
          async () => {
            const conversationId =
              payload.conversationId;

            const conversation =
              await verifySocketConversationAccess(
                socket,
                conversationId
              );

            const room =
              conversationRoom(
                conversationId
              );

            socket.join(
              room
            );

            socket.emit(
              "conversation:joined",
              {
                success: true,

                conversationId,

                room,
              }
            );

            if (
              typeof callback ===
              "function"
            ) {
              callback({
                success: true,

                conversationId,

                room,
              });
            }

            socket
              .to(room)
              .emit(
                "conversation:user_joined",
                {
                  conversationId,

                  user: {
                    id:
                      socket.user.id,

                    firstName:
                      socket.user.firstName,

                    lastName:
                      socket.user.lastName,

                    avatarUrl:
                      socket.user.avatarUrl,
                  },
                }
              );
          },
          callback
        );
      }
    );


    /* =====================================================
       LEAVE CONVERSATION
    ===================================================== */

    socket.on(
      "conversation:leave",
      async (
        payload = {},
        callback
      ) => {
        await safelyHandle(
          socket,
          "conversation:leave",
          async () => {
            const conversationId =
              payload.conversationId;

            await verifySocketConversationAccess(
              socket,
              conversationId
            );

            const room =
              conversationRoom(
                conversationId
              );

            socket.leave(
              room
            );

            socket.emit(
              "conversation:left",
              {
                success: true,

                conversationId,
              }
            );

            if (
              typeof callback ===
              "function"
            ) {
              callback({
                success: true,

                conversationId,
              });
            }

            socket
              .to(room)
              .emit(
                "conversation:user_left",
                {
                  conversationId,

                  userId:
                    socket.user.id,
                }
              );
          },
          callback
        );
      }
    );


    /* =====================================================
       SEND MESSAGE
    ===================================================== */

    socket.on(
      "message:send",
      async (
        payload = {},
        callback
      ) => {
        await safelyHandle(
          socket,
          "message:send",
          async () => {
            const {
              conversationId,
              message,
              attachmentUrl,
              attachmentName,
              attachmentType,
            } = payload;

            await verifySocketConversationAccess(
              socket,
              conversationId
            );

            const createdMessage =
              await createMessage({
                conversationId,

                companyId:
                  socket.user.companyId,

                senderId:
                  socket.user.id,

                message,

                attachmentUrl,

                attachmentName,

                attachmentType,
              });

            if (
              typeof callback ===
              "function"
            ) {
              callback({
                success: true,

                data:
                  createdMessage,
              });
            }

            const room =
              conversationRoom(
                conversationId
              );

            socket.join(
              room
            );

            io.to(room).emit(
              "message:new",
              {
                success: true,

                data:
                  createdMessage,
              }
            );

            const membersResult =
              await pool.query(
                `
                SELECT
                  user_id

                FROM conversation_members

                WHERE conversation_id = $1
                `,
                [
                  conversationId,
                ]
              );

            for (
              const member of
              membersResult.rows
            ) {
              io.to(
                userRoom(
                  member.user_id
                )
              ).emit(
                "conversation:message",
                {
                  success: true,

                  conversationId,

                  data:
                    createdMessage,
                }
              );
            }
          },
          callback
        );
      }
    );


    /* =====================================================
       EDIT MESSAGE
    ===================================================== */

    socket.on(
      "message:edit",
      async (
        payload = {},
        callback
      ) => {
        await safelyHandle(
          socket,
          "message:edit",
          async () => {
            const {
              messageId,
              message,
            } = payload;

            if (!messageId) {
              throw new Error(
                "Message ID is required."
              );
            }

            const updatedMessage =
              await updateMessage({
                messageId,

                companyId:
                  socket.user.companyId,

                userId:
                  socket.user.id,

                message,
              });

            const room =
              conversationRoom(
                updatedMessage.conversation_id
              );

            io.to(room).emit(
              "message:updated",
              {
                success: true,

                data:
                  updatedMessage,
              }
            );

            if (
              typeof callback ===
              "function"
            ) {
              callback({
                success: true,

                data:
                  updatedMessage,
              });
            }
          },
          callback
        );
      }
    );


    /* =====================================================
       DELETE MESSAGE
    ===================================================== */

    socket.on(
      "message:delete",
      async (
        payload = {},
        callback
      ) => {
        await safelyHandle(
          socket,
          "message:delete",
          async () => {
            const {
              messageId,
            } = payload;

            if (!messageId) {
              throw new Error(
                "Message ID is required."
              );
            }

            const deletedMessage =
              await deleteMessage({
                messageId,

                companyId:
                  socket.user.companyId,

                userId:
                  socket.user.id,
              });

            const room =
              conversationRoom(
                deletedMessage.conversation_id
              );

            io.to(room).emit(
              "message:deleted",
              {
                success: true,

                messageId:
                  deletedMessage.id,

                conversationId:
                  deletedMessage.conversation_id,
              }
            );

            if (
              typeof callback ===
              "function"
            ) {
              callback({
                success: true,

                messageId:
                  deletedMessage.id,

                conversationId:
                  deletedMessage.conversation_id,
              });
            }
          },
          callback
        );
      }
    );


    /* =====================================================
       MARK CONVERSATION READ
    ===================================================== */

    socket.on(
      "conversation:read",
      async (
        payload = {},
        callback
      ) => {
        await safelyHandle(
          socket,
          "conversation:read",
          async () => {
            const {
              conversationId,
            } = payload;

            const readStatus =
              await markConversationAsRead({
                conversationId,

                companyId:
                  socket.user.companyId,

                userId:
                  socket.user.id,
              });

            const room =
              conversationRoom(
                conversationId
              );

            socket
              .to(room)
              .emit(
                "conversation:read",
                {
                  conversationId,

                  userId:
                    socket.user.id,

                  lastReadAt:
                    readStatus.last_read_at,
                }
              );

            if (
              typeof callback ===
              "function"
            ) {
              callback({
                success: true,

                conversationId,

                lastReadAt:
                  readStatus.last_read_at,
              });
            }
          },
          callback
        );
      }
    );


    /* =====================================================
       TYPING START
    ===================================================== */

    socket.on(
      "typing:start",
      async (
        payload = {}
      ) => {
        try {
          const {
            conversationId,
          } = payload;

          await verifySocketConversationAccess(
            socket,
            conversationId
          );

          const room =
            conversationRoom(
              conversationId
            );

          socket
            .to(room)
            .emit(
              "typing:start",
              {
                conversationId,

                user: {
                  id:
                    socket.user.id,

                  firstName:
                    socket.user.firstName,

                  lastName:
                    socket.user.lastName,

                  avatarUrl:
                    socket.user.avatarUrl,
                },
              }
            );
        } catch (error) {
          console.error(
            "typing:start error:",
            error
          );
        }
      }
    );


    /* =====================================================
       TYPING STOP
    ===================================================== */

    socket.on(
      "typing:stop",
      async (
        payload = {}
      ) => {
        try {
          const {
            conversationId,
          } = payload;

          await verifySocketConversationAccess(
            socket,
            conversationId
          );

          const room =
            conversationRoom(
              conversationId
            );

          socket
            .to(room)
            .emit(
              "typing:stop",
              {
                conversationId,

                userId:
                  socket.user.id,
              }
            );
        } catch (error) {
          console.error(
            "typing:stop error:",
            error
          );
        }
      }
    );


    /* =====================================================
       DISCONNECT
    ===================================================== */

    socket.on(
      "disconnect",
      (
        reason
      ) => {
        console.log(
          `Socket disconnected: ${socket.id} | User: ${socket.user.id} | Reason: ${reason}`
        );
      }
    );
  }
);


/*
|--------------------------------------------------------------------------
| Start Server
|--------------------------------------------------------------------------
*/

server.listen(
  PORT,
  () => {
    console.log("");

    console.log(
      "========================================"
    );

    console.log(
      "        SiteVoxa API Server"
    );

    console.log(
      "========================================"
    );

    console.log(
      `API:  http://localhost:${PORT}`
    );

    console.log(
      `Mode: ${process.env.NODE_ENV || "development"}`
    );

    console.log(
      "Socket.IO: enabled"
    );

    console.log(
      "Messaging: real-time enabled"
    );

    console.log(
      "Workers API: enabled"
    );

    console.log(
      "========================================"
    );

    console.log("");
  }
);


/*
|--------------------------------------------------------------------------
| Graceful Shutdown
|--------------------------------------------------------------------------
*/

async function shutdown(
  signal
) {
  console.log(
    `\n${signal} received. Shutting down SiteVoxa server...`
  );

  try {
    await new Promise(
      (resolve) => {
        io.close(
          () => resolve()
        );
      }
    );

    await new Promise(
      (resolve) => {
        server.close(
          () => resolve()
        );
      }
    );

    await pool.end();

    console.log(
      "SiteVoxa server shut down cleanly."
    );

    process.exit(0);
  } catch (error) {
    console.error(
      "Error during server shutdown:",
      error
    );

    process.exit(1);
  }
}


process.on(
  "SIGINT",
  () => shutdown("SIGINT")
);

process.on(
  "SIGTERM",
  () => shutdown("SIGTERM")
);

// Recover missed notifications and expire terms even when Gumroad sends no Ping.
// Advisory locks in sync serialize concurrent replicas and webhook deliveries.
if (process.env.GUMROAD_ACCESS_TOKEN && process.env.GUMROAD_ENTERPRISE_PRODUCT_ID) {
  let reconciling = false;
  const reconcile = async () => {
    if (reconciling) return;
    reconciling = true;
    try { console.log("Gumroad billing reconciliation:", await reconcileGumroadSubscriptions(pool)); }
    catch (error) { console.error("Gumroad billing reconciliation:", error.message); }
    finally { reconciling = false; }
  };
  void reconcile();
  setInterval(reconcile, 15 * 60 * 1000).unref();
}
