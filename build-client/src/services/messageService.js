
import api from "./api";


/*
|--------------------------------------------------------------------------
| MESSAGE SERVICE
|--------------------------------------------------------------------------
|
| Frontend service for SiteVoxa messaging.
|
| Backend base:
|
|   /api/messages
|
| Responsibilities:
|
| - Conversations
| - Messages
| - Conversation members
| - Read status
| - Unread count
| - Creating conversations
| - Adding/removing members
| - Editing/deleting messages
|
|--------------------------------------------------------------------------
*/


/*
|--------------------------------------------------------------------------
| ERROR NORMALIZER
|--------------------------------------------------------------------------
*/

function normalizeError(
  error,
  fallbackMessage
) {
  const responseData =
    error?.response?.data;

  const message =
    responseData?.message ||
    error?.message ||
    fallbackMessage;

  const normalized =
    new Error(message);

  normalized.status =
    error?.response?.status;

  normalized.code =
    responseData?.code;

  normalized.response =
    error?.response;

  return normalized;
}


/*
|--------------------------------------------------------------------------
| GET CONVERSATIONS
|--------------------------------------------------------------------------
|
| Backend:
|
| GET /api/messages/conversations
|
| Axios baseURL:
|
| /api
|
| Therefore:
|
| GET /messages/conversations
|
|--------------------------------------------------------------------------
*/

export async function getConversations() {
  try {
    const response =
      await api.get(
        "/messages/conversations"
      );

    return (
      response?.data?.data ??
      response?.data?.conversations ??
      response?.data ??
      []
    );
  } catch (error) {
    throw normalizeError(
      error,
      "Unable to load conversations."
    );
  }
}


/*
|--------------------------------------------------------------------------
| GET SINGLE CONVERSATION
|--------------------------------------------------------------------------
|
| Backend:
|
| GET /api/messages/conversations/:conversationId
|
|--------------------------------------------------------------------------
*/

export async function getConversation(
  conversationId
) {
  if (!conversationId) {
    throw new Error(
      "Conversation ID is required."
    );
  }

  try {
    const response =
      await api.get(
        `/messages/conversations/${conversationId}`
      );

    return (
      response?.data?.data ??
      response?.data?.conversation ??
      response?.data
    );
  } catch (error) {
    throw normalizeError(
      error,
      "Unable to load conversation."
    );
  }
}


/*
|--------------------------------------------------------------------------
| CREATE CONVERSATION
|--------------------------------------------------------------------------
|
| Backend:
|
| POST /api/messages/conversations
|
|--------------------------------------------------------------------------
*/

export async function createConversation({
  title = null,
  projectId = null,
  isGroup = false,
  memberIds = [],
}) {
  try {
    const response =
      await api.post(
        "/messages/conversations",
        {
          title,
          projectId,
          isGroup,
          memberIds,
        }
      );

    return (
      response?.data?.data ??
      response?.data?.conversation ??
      response?.data
    );
  } catch (error) {
    throw normalizeError(
      error,
      "Unable to create conversation."
    );
  }
}


/*
|--------------------------------------------------------------------------
| GET MESSAGES
|--------------------------------------------------------------------------
|
| Backend:
|
| GET /api/messages/conversations/:conversationId/messages
|
|--------------------------------------------------------------------------
*/

export async function getMessages(
  conversationId,
  {
    limit = 50,
    before = null,
  } = {}
) {
  if (!conversationId) {
    throw new Error(
      "Conversation ID is required."
    );
  }

  try {
    const params = {
      limit,
    };

    if (before) {
      params.before = before;
    }

    const response =
      await api.get(
        `/messages/conversations/${conversationId}/messages`,
        {
          params,
        }
      );

    return (
      response?.data?.data ??
      response?.data?.messages ??
      response?.data ??
      []
    );
  } catch (error) {
    throw normalizeError(
      error,
      "Unable to load messages."
    );
  }
}


/*
|--------------------------------------------------------------------------
| CREATE MESSAGE
|--------------------------------------------------------------------------
|
| REST fallback / persistence endpoint.
|
| Real-time sending should normally be handled
| through Socket.IO by Messages.jsx.
|
| Backend:
|
| POST /api/messages/conversations/:conversationId/messages
|
|--------------------------------------------------------------------------
*/

export async function createMessage({
  conversationId,
  message = null,
  attachmentUrl = null,
  attachmentName = null,
  attachmentType = null,
}) {
  if (!conversationId) {
    throw new Error(
      "Conversation ID is required."
    );
  }

  if (
    !String(message || "").trim() &&
    !attachmentUrl
  ) {
    throw new Error(
      "Message content or an attachment is required."
    );
  }

  try {
    const response =
      await api.post(
        `/messages/conversations/${conversationId}/messages`,
        {
          message:
            message
              ? String(message).trim()
              : null,

          attachmentUrl,
          attachmentName,
          attachmentType,
        }
      );

    return (
      response?.data?.data ??
      response?.data?.message ??
      response?.data
    );
  } catch (error) {
    throw normalizeError(
      error,
      "Unable to send message."
    );
  }
}


/*
|--------------------------------------------------------------------------
| UPDATE MESSAGE
|--------------------------------------------------------------------------
|
| Backend:
|
| PATCH /api/messages/:messageId
|
|--------------------------------------------------------------------------
*/

export async function updateMessage(
  messageId,
  message
) {
  if (!messageId) {
    throw new Error(
      "Message ID is required."
    );
  }

  if (
    !String(message || "").trim()
  ) {
    throw new Error(
      "Message content is required."
    );
  }

  try {
    const response =
      await api.patch(
        `/messages/${messageId}`,
        {
          message:
            String(message).trim(),
        }
      );

    return (
      response?.data?.data ??
      response?.data?.message ??
      response?.data
    );
  } catch (error) {
    throw normalizeError(
      error,
      "Unable to edit message."
    );
  }
}


/*
|--------------------------------------------------------------------------
| DELETE MESSAGE
|--------------------------------------------------------------------------
|
| Backend:
|
| DELETE /api/messages/:messageId
|
|--------------------------------------------------------------------------
*/

export async function deleteMessage(
  messageId
) {
  if (!messageId) {
    throw new Error(
      "Message ID is required."
    );
  }

  try {
    const response =
      await api.delete(
        `/messages/${messageId}`
      );

    return (
      response?.data?.data ??
      response?.data?.message ??
      response?.data
    );
  } catch (error) {
    throw normalizeError(
      error,
      "Unable to delete message."
    );
  }
}


/*
|--------------------------------------------------------------------------
| MARK CONVERSATION AS READ
|--------------------------------------------------------------------------
|
| Backend:
|
| PATCH /api/messages/conversations/:conversationId/read
|
|--------------------------------------------------------------------------
*/

export async function markConversationAsRead(
  conversationId
) {
  if (!conversationId) {
    throw new Error(
      "Conversation ID is required."
    );
  }

  try {
    const response =
      await api.patch(
        `/messages/conversations/${conversationId}/read`
      );

    return (
      response?.data?.data ??
      response?.data
    );
  } catch (error) {
    throw normalizeError(
      error,
      "Unable to mark conversation as read."
    );
  }
}


/*
|--------------------------------------------------------------------------
| GET CONVERSATION MEMBERS
|--------------------------------------------------------------------------
|
| Backend:
|
| GET /api/messages/conversations/:conversationId/members
|
|--------------------------------------------------------------------------
*/

export async function getConversationMembers(
  conversationId
) {
  if (!conversationId) {
    throw new Error(
      "Conversation ID is required."
    );
  }

  try {
    const response =
      await api.get(
        `/messages/conversations/${conversationId}/members`
      );

    return (
      response?.data?.data ??
      response?.data?.members ??
      response?.data ??
      []
    );
  } catch (error) {
    throw normalizeError(
      error,
      "Unable to load conversation members."
    );
  }
}


/*
|--------------------------------------------------------------------------
| ADD CONVERSATION MEMBER
|--------------------------------------------------------------------------
|
| Backend:
|
| POST /api/messages/conversations/:conversationId/members
|
|--------------------------------------------------------------------------
*/

export async function addConversationMember(
  conversationId,
  userId
) {
  if (!conversationId) {
    throw new Error(
      "Conversation ID is required."
    );
  }

  if (!userId) {
    throw new Error(
      "User ID is required."
    );
  }

  try {
    const response =
      await api.post(
        `/messages/conversations/${conversationId}/members`,
        {
          userId,
        }
      );

    return (
      response?.data?.data ??
      response?.data?.member ??
      response?.data
    );
  } catch (error) {
    throw normalizeError(
      error,
      "Unable to add conversation member."
    );
  }
}


/*
|--------------------------------------------------------------------------
| REMOVE CONVERSATION MEMBER
|--------------------------------------------------------------------------
|
| Backend:
|
| DELETE /api/messages/conversations/:conversationId/members/:userId
|
|--------------------------------------------------------------------------
*/

export async function removeConversationMember(
  conversationId,
  userId
) {
  if (!conversationId) {
    throw new Error(
      "Conversation ID is required."
    );
  }

  if (!userId) {
    throw new Error(
      "User ID is required."
    );
  }

  try {
    const response =
      await api.delete(
        `/messages/conversations/${conversationId}/members/${userId}`
      );

    return (
      response?.data?.data ??
      response?.data?.member ??
      response?.data
    );
  } catch (error) {
    throw normalizeError(
      error,
      "Unable to remove conversation member."
    );
  }
}


/*
|--------------------------------------------------------------------------
| GET UNREAD COUNT
|--------------------------------------------------------------------------
|
| Backend:
|
| GET /api/messages/unread-count
|
|--------------------------------------------------------------------------
*/

export async function getUnreadMessageCount() {
  try {
    const response =
      await api.get(
        "/messages/unread-count"
      );

    return Number(
      response?.data?.data?.unreadCount ??
      response?.data?.unreadCount ??
      response?.data?.data ??
      response?.data ??
      0
    );
  } catch (error) {
    throw normalizeError(
      error,
      "Unable to load unread message count."
    );
  }
}
