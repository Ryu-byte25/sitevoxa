import express from "express";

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


const router = express.Router();


/*
|--------------------------------------------------------------------------
| Authentication
|--------------------------------------------------------------------------
|
| Every messaging endpoint requires an authenticated SiteVoxa user.
|
| Authentication is handled by the existing middleware, which resolves:
|
| req.user.id
| req.user.companyId
| req.user.companyMemberId
| req.user.role
|
|--------------------------------------------------------------------------
*/

router.use(authenticate);


/*
|--------------------------------------------------------------------------
| CONVERSATIONS
|--------------------------------------------------------------------------
*/


/*
|--------------------------------------------------------------------------
| Create conversation
|--------------------------------------------------------------------------
|
| POST /api/messages/conversations
|
|--------------------------------------------------------------------------
*/

router.post(
  "/conversations",
  createConversationController
);


/*
|--------------------------------------------------------------------------
| Get current user's conversations
|--------------------------------------------------------------------------
|
| GET /api/messages/conversations
|
|--------------------------------------------------------------------------
*/

router.get(
  "/conversations",
  getUserConversationsController
);


/*
|--------------------------------------------------------------------------
| Get unread message count
|--------------------------------------------------------------------------
|
| GET /api/messages/unread-count
|
| IMPORTANT:
| This route must come before:
|
| GET /conversations/:conversationId
|
| otherwise "unread-count" could potentially be interpreted as a
| conversation ID.
|
|--------------------------------------------------------------------------
*/

router.get(
  "/unread-count",
  getUnreadMessageCountController
);


/*
|--------------------------------------------------------------------------
| Get single conversation
|--------------------------------------------------------------------------
|
| GET /api/messages/conversations/:conversationId
|
|--------------------------------------------------------------------------
*/

router.get(
  "/conversations/:conversationId",
  getConversationController
);


/*
|--------------------------------------------------------------------------
| CONVERSATION MESSAGES
|--------------------------------------------------------------------------
*/


/*
|--------------------------------------------------------------------------
| Get messages
|--------------------------------------------------------------------------
|
| GET /api/messages/conversations/:conversationId/messages
|
| Optional:
|
| ?limit=50
| ?before=<messageId>
|
|--------------------------------------------------------------------------
*/

router.get(
  "/conversations/:conversationId/messages",
  getConversationMessagesController
);


/*
|--------------------------------------------------------------------------
| Send message
|--------------------------------------------------------------------------
|
| POST /api/messages/conversations/:conversationId/messages
|
|--------------------------------------------------------------------------
*/

router.post(
  "/conversations/:conversationId/messages",
  createMessageController
);


/*
|--------------------------------------------------------------------------
| MARK CONVERSATION AS READ
|--------------------------------------------------------------------------
|
| PATCH /api/messages/conversations/:conversationId/read
|
|--------------------------------------------------------------------------
*/

router.patch(
  "/conversations/:conversationId/read",
  markConversationAsReadController
);


/*
|--------------------------------------------------------------------------
| CONVERSATION MEMBERS
|--------------------------------------------------------------------------
*/


/*
|--------------------------------------------------------------------------
| Get conversation members
|--------------------------------------------------------------------------
|
| GET /api/messages/conversations/:conversationId/members
|
|--------------------------------------------------------------------------
*/

router.get(
  "/conversations/:conversationId/members",
  getConversationMembersController
);


/*
|--------------------------------------------------------------------------
| Add conversation member
|--------------------------------------------------------------------------
|
| POST /api/messages/conversations/:conversationId/members
|
| Body:
|
| {
|   "userId": "uuid"
| }
|
|--------------------------------------------------------------------------
*/

router.post(
  "/conversations/:conversationId/members",
  addConversationMemberController
);


/*
|--------------------------------------------------------------------------
| Remove conversation member
|--------------------------------------------------------------------------
|
| DELETE /api/messages/conversations/:conversationId/members/:userId
|
|--------------------------------------------------------------------------
*/

router.delete(
  "/conversations/:conversationId/members/:userId",
  removeConversationMemberController
);


/*
|--------------------------------------------------------------------------
| INDIVIDUAL MESSAGES
|--------------------------------------------------------------------------
*/


/*
|--------------------------------------------------------------------------
| Edit message
|--------------------------------------------------------------------------
|
| PATCH /api/messages/:messageId
|
|--------------------------------------------------------------------------
*/

router.patch(
  "/:messageId",
  updateMessageController
);


/*
|--------------------------------------------------------------------------
| Delete message
|--------------------------------------------------------------------------
|
| DELETE /api/messages/:messageId
|
|--------------------------------------------------------------------------
*/

router.delete(
  "/:messageId",
  deleteMessageController
);


/*
|--------------------------------------------------------------------------
| EXPORT
|--------------------------------------------------------------------------
*/

export default router;