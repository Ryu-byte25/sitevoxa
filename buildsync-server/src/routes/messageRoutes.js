import express from "express";
import pool from "../config/database.js";
import {
  createConversationController,
  getUserConversationsController,
  getConversationController,
  getConversationMessagesController,
  createMessageController,
  updateMessageController,
  deleteMessageController,
  markConversationAsReadController,
  getConversationMembersController,
  addConversationMemberController,
  removeConversationMemberController,
  getUnreadMessageCountController,
} from "../controllers/messageController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import {
  messageMediaUpload,
  handleMessageUploadError,
} from "../middleware/messageUploadMiddleware.js";
import {
  uploadMessageMedia,
  getMessageMediaUrl,
} from "../services/messageMediaService.js";

const router = express.Router();
router.use(authenticate);

async function requireConversationMember(req, res, next) {
  try {
    const conversationId = req.params.conversationId;
    const result = await pool.query(
      `SELECT c.id
       FROM conversations c
       INNER JOIN conversation_members cm ON cm.conversation_id = c.id
       WHERE c.id = $1 AND c.company_id = $2 AND cm.user_id = $3
       LIMIT 1`,
      [conversationId, req.user.companyId, req.user.id]
    );

    if (!result.rows[0]) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this conversation.",
      });
    }

    next();
  } catch (error) {
    next(error);
  }
}

router.post("/conversations", createConversationController);
router.get("/conversations", getUserConversationsController);
router.get("/unread-count", getUnreadMessageCountController);
router.get("/conversations/:conversationId", getConversationController);
// Group owners can rename/project-link their group conversations.
router.patch("/conversations/:conversationId", async (req, res, next) => {
  try {
    const { title, projectId } = req.body || {};
    const result = await pool.query(
      `UPDATE conversations
       SET title = COALESCE(NULLIF(TRIM($1), ''), title),
           project_id = $2,
           updated_at = NOW()
       WHERE id = $3 AND company_id = $4 AND created_by = $5 AND is_group = TRUE
       RETURNING *`,
      [title ?? "", projectId || null, req.params.conversationId, req.user.companyId, req.user.id]
    );
    if (!result.rows[0]) return res.status(403).json({ success: false, message: "Only the group creator can update this group." });
    return res.json({ success: true, data: result.rows[0] });
  } catch (error) { next(error); }
});


router.get("/conversations/:conversationId/messages", getConversationMessagesController);

// Upload first, then send the returned storage key as attachmentUrl.
// The key is intentionally not a public URL; media access is signed below.
router.post(
  "/conversations/:conversationId/attachments",
  requireConversationMember,
  messageMediaUpload.single("file"),
  handleMessageUploadError,
  async (req, res, next) => {
    try {
      const media = await uploadMessageMedia(req.file, {
        companyId: req.user.companyId,
        conversationId: req.params.conversationId,
        userId: req.user.id,
      });

      return res.status(201).json({ success: true, data: media });
    } catch (error) {
      next(error);
    }
  }
);

// Resolve a private attachment key to a short-lived signed R2 URL.
router.get(
  "/conversations/:conversationId/attachments/url",
  requireConversationMember,
  async (req, res, next) => {
    try {
      const key = String(req.query.key || "");
      const expectedPrefix = `sitevoxa/${req.user.companyId}/messages/${req.params.conversationId}/`;
      if (!key.startsWith(expectedPrefix)) {
        return res.status(403).json({ success: false, message: "Invalid message attachment." });
      }

      const url = await getMessageMediaUrl(key);
      return res.json({ success: true, data: { url } });
    } catch (error) {
      next(error);
    }
  }
);

router.post("/conversations/:conversationId/messages", createMessageController);
router.patch("/conversations/:conversationId/read", markConversationAsReadController);
router.get("/conversations/:conversationId/members", getConversationMembersController);
router.post("/conversations/:conversationId/members", addConversationMemberController);
router.delete("/conversations/:conversationId/members/:userId", removeConversationMemberController);
router.patch("/:messageId", updateMessageController);
router.delete("/:messageId", deleteMessageController);

export default router;
