import {
  createConversation,
  getUserConversations,
  getConversationById,
  getConversationMessages,
  createMessage,
  updateMessage,
  deleteMessage,
  markConversationAsRead,
  getConversationMembers,
  addConversationMember,
  removeConversationMember,
  getUnreadMessageCount,
} from "../services/messageService.js";


/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

function getErrorStatusCode(error) {
  return (
    error?.statusCode ||
    error?.status ||
    500
  );
}


function getErrorMessage(
  error,
  fallback
) {
  return (
    error?.message ||
    fallback
  );
}


/*
|--------------------------------------------------------------------------
| CREATE CONVERSATION
|--------------------------------------------------------------------------
|
| POST /api/messages/conversations
|
| Expected body:
|
| {
|   "title": "Site Team",
|   "projectId": "uuid",
|   "isGroup": true,
|   "memberIds": [
|     "user-uuid-1",
|     "user-uuid-2"
|   ]
| }
|
|--------------------------------------------------------------------------
*/

export async function createConversationController(
  req,
  res
) {
  try {
    const {
      title,
      projectId,
      isGroup,
      memberIds,
    } = req.body;


    const conversation =
      await createConversation({
        companyId:
          req.user.companyId,

        createdBy:
          req.user.id,

        title:
          title || null,

        projectId:
          projectId || null,

        isGroup:
          Boolean(isGroup),

        memberIds:
          Array.isArray(memberIds)
            ? memberIds
            : [],
      });


    return res.status(201).json({
      success: true,

      message:
        "Conversation created successfully.",

      data:
        conversation,
    });
  } catch (error) {
    console.error(
      "Create conversation error:",
      error
    );

    return res.status(
      getErrorStatusCode(error)
    ).json({
      success: false,

      message:
        getErrorMessage(
          error,
          "Unable to create conversation."
        ),
    });
  }
}


/*
|--------------------------------------------------------------------------
| GET USER CONVERSATIONS
|--------------------------------------------------------------------------
|
| GET /api/messages/conversations
|
|--------------------------------------------------------------------------
*/

export async function getUserConversationsController(
  req,
  res
) {
  try {
    const conversations =
      await getUserConversations({
        companyId:
          req.user.companyId,

        userId:
          req.user.id,
      });


    return res.status(200).json({
      success: true,

      data:
        conversations,
    });
  } catch (error) {
    console.error(
      "Get user conversations error:",
      error
    );

    return res.status(
      getErrorStatusCode(error)
    ).json({
      success: false,

      message:
        getErrorMessage(
          error,
          "Unable to retrieve conversations."
        ),
    });
  }
}


/*
|--------------------------------------------------------------------------
| GET SINGLE CONVERSATION
|--------------------------------------------------------------------------
|
| GET /api/messages/conversations/:conversationId
|
|--------------------------------------------------------------------------
*/

export async function getConversationController(
  req,
  res
) {
  try {
    const {
      conversationId,
    } = req.params;


    if (!conversationId) {
      return res.status(400).json({
        success: false,

        message:
          "Conversation ID is required.",
      });
    }


    const conversation =
      await getConversationById({
        conversationId,

        companyId:
          req.user.companyId,

        userId:
          req.user.id,
      });


    return res.status(200).json({
      success: true,

      data:
        conversation,
    });
  } catch (error) {
    console.error(
      "Get conversation error:",
      error
    );

    return res.status(
      getErrorStatusCode(error)
    ).json({
      success: false,

      message:
        getErrorMessage(
          error,
          "Unable to retrieve conversation."
        ),
    });
  }
}


/*
|--------------------------------------------------------------------------
| GET CONVERSATION MESSAGES
|--------------------------------------------------------------------------
|
| GET /api/messages/conversations/:conversationId/messages
|
| Optional query parameters:
|
| ?limit=50
| ?before=<messageId>
|
|--------------------------------------------------------------------------
*/

export async function getConversationMessagesController(
  req,
  res
) {
  try {
    const {
      conversationId,
    } = req.params;


    if (!conversationId) {
      return res.status(400).json({
        success: false,

        message:
          "Conversation ID is required.",
      });
    }


    let limit =
      Number(
        req.query.limit
      ) || 50;


    /*
    |--------------------------------------------------------------------------
    | Protect database from unreasonable requests
    |--------------------------------------------------------------------------
    */

    limit =
      Math.min(
        Math.max(
          limit,
          1
        ),
        100
      );


    const before =
      req.query.before ||
      null;


    const messages =
      await getConversationMessages({
        conversationId,

        companyId:
          req.user.companyId,

        userId:
          req.user.id,

        limit,

        before,
      });


    return res.status(200).json({
      success: true,

      data:
        messages,
    });
  } catch (error) {
    console.error(
      "Get conversation messages error:",
      error
    );

    return res.status(
      getErrorStatusCode(error)
    ).json({
      success: false,

      message:
        getErrorMessage(
          error,
          "Unable to retrieve messages."
        ),
    });
  }
}


/*
|--------------------------------------------------------------------------
| SEND MESSAGE
|--------------------------------------------------------------------------
|
| POST /api/messages/conversations/:conversationId/messages
|
| Expected body:
|
| {
|   "message": "Hello team"
| }
|
| Optional:
|
| {
|   "attachmentUrl": "...",
|   "attachmentName": "...",
|   "attachmentType": "image/png"
| }
|
|--------------------------------------------------------------------------
*/

export async function createMessageController(
  req,
  res
) {
  try {
    const {
      conversationId,
    } = req.params;


    if (!conversationId) {
      return res.status(400).json({
        success: false,

        message:
          "Conversation ID is required.",
      });
    }


    const {
      message,
      attachmentUrl,
      attachmentName,
      attachmentType,
    } = req.body;


    /*
    |--------------------------------------------------------------------------
    | Validate message content
    |--------------------------------------------------------------------------
    */

    const normalizedMessage =
      typeof message === "string"
        ? message.trim()
        : "";


    const normalizedAttachmentUrl =
      typeof attachmentUrl === "string"
        ? attachmentUrl.trim()
        : "";


    if (
      !normalizedMessage &&
      !normalizedAttachmentUrl
    ) {
      return res.status(400).json({
        success: false,

        message:
          "Message content or an attachment is required.",
      });
    }


    const createdMessage =
      await createMessage({
        conversationId,

        companyId:
          req.user.companyId,

        senderId:
          req.user.id,

        message:
          normalizedMessage ||
          null,

        attachmentUrl:
          normalizedAttachmentUrl ||
          null,

        attachmentName:
          attachmentName ||
          null,

        attachmentType:
          attachmentType ||
          null,
      });


    return res.status(201).json({
      success: true,

      message:
        "Message sent successfully.",

      data:
        createdMessage,
    });
  } catch (error) {
    console.error(
      "Create message error:",
      error
    );

    return res.status(
      getErrorStatusCode(error)
    ).json({
      success: false,

      message:
        getErrorMessage(
          error,
          "Unable to send message."
        ),
    });
  }
}


/*
|--------------------------------------------------------------------------
| UPDATE MESSAGE
|--------------------------------------------------------------------------
|
| PATCH /api/messages/:messageId
|
| Expected body:
|
| {
|   "message": "Updated message"
| }
|
|--------------------------------------------------------------------------
*/

export async function updateMessageController(
  req,
  res
) {
  try {
    const {
      messageId,
    } = req.params;


    if (!messageId) {
      return res.status(400).json({
        success: false,

        message:
          "Message ID is required.",
      });
    }


    const {
      message,
    } = req.body;


    if (
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,

        message:
          "Message content is required.",
      });
    }


    const updatedMessage =
      await updateMessage({
        messageId,

        companyId:
          req.user.companyId,

        userId:
          req.user.id,

        message:
          message.trim(),
      });


    return res.status(200).json({
      success: true,

      message:
        "Message updated successfully.",

      data:
        updatedMessage,
    });
  } catch (error) {
    console.error(
      "Update message error:",
      error
    );

    return res.status(
      getErrorStatusCode(error)
    ).json({
      success: false,

      message:
        getErrorMessage(
          error,
          "Unable to update message."
        ),
    });
  }
}


/*
|--------------------------------------------------------------------------
| DELETE MESSAGE
|--------------------------------------------------------------------------
|
| DELETE /api/messages/:messageId
|
|--------------------------------------------------------------------------
*/

export async function deleteMessageController(
  req,
  res
) {
  try {
    const {
      messageId,
    } = req.params;


    if (!messageId) {
      return res.status(400).json({
        success: false,

        message:
          "Message ID is required.",
      });
    }


    const deletedMessage =
      await deleteMessage({
        messageId,

        companyId:
          req.user.companyId,

        userId:
          req.user.id,
      });


    return res.status(200).json({
      success: true,

      message:
        "Message deleted successfully.",

      data:
        deletedMessage,
    });
  } catch (error) {
    console.error(
      "Delete message error:",
      error
    );

    return res.status(
      getErrorStatusCode(error)
    ).json({
      success: false,

      message:
        getErrorMessage(
          error,
          "Unable to delete message."
        ),
    });
  }
}


/*
|--------------------------------------------------------------------------
| MARK CONVERSATION AS READ
|--------------------------------------------------------------------------
|
| PATCH /api/messages/conversations/:conversationId/read
|
|--------------------------------------------------------------------------
*/

export async function markConversationAsReadController(
  req,
  res
) {
  try {
    const {
      conversationId,
    } = req.params;


    if (!conversationId) {
      return res.status(400).json({
        success: false,

        message:
          "Conversation ID is required.",
      });
    }


    const result =
      await markConversationAsRead({
        conversationId,

        companyId:
          req.user.companyId,

        userId:
          req.user.id,
      });


    return res.status(200).json({
      success: true,

      message:
        "Conversation marked as read.",

      data:
        result,
    });
  } catch (error) {
    console.error(
      "Mark conversation as read error:",
      error
    );

    return res.status(
      getErrorStatusCode(error)
    ).json({
      success: false,

      message:
        getErrorMessage(
          error,
          "Unable to mark conversation as read."
        ),
    });
  }
}


/*
|--------------------------------------------------------------------------
| GET CONVERSATION MEMBERS
|--------------------------------------------------------------------------
|
| GET /api/messages/conversations/:conversationId/members
|
|--------------------------------------------------------------------------
*/

export async function getConversationMembersController(
  req,
  res
) {
  try {
    const {
      conversationId,
    } = req.params;


    if (!conversationId) {
      return res.status(400).json({
        success: false,

        message:
          "Conversation ID is required.",
      });
    }


    const members =
      await getConversationMembers({
        conversationId,

        companyId:
          req.user.companyId,

        userId:
          req.user.id,
      });


    return res.status(200).json({
      success: true,

      data:
        members,
    });
  } catch (error) {
    console.error(
      "Get conversation members error:",
      error
    );

    return res.status(
      getErrorStatusCode(error)
    ).json({
      success: false,

      message:
        getErrorMessage(
          error,
          "Unable to retrieve conversation members."
        ),
    });
  }
}


/*
|--------------------------------------------------------------------------
| ADD CONVERSATION MEMBER
|--------------------------------------------------------------------------
|
| POST /api/messages/conversations/:conversationId/members
|
| Expected body:
|
| {
|   "userId": "uuid"
| }
|
|--------------------------------------------------------------------------
*/

export async function addConversationMemberController(
  req,
  res
) {
  try {
    const {
      conversationId,
    } = req.params;


    if (!conversationId) {
      return res.status(400).json({
        success: false,

        message:
          "Conversation ID is required.",
      });
    }


    const {
      userId,
    } = req.body;


    if (!userId) {
      return res.status(400).json({
        success: false,

        message:
          "User ID is required.",
      });
    }


    const member =
      await addConversationMember({
        conversationId,

        companyId:
          req.user.companyId,

        requesterId:
          req.user.id,

        userId,
      });


    return res.status(201).json({
      success: true,

      message:
        "Conversation member added successfully.",

      data:
        member,
    });
  } catch (error) {
    console.error(
      "Add conversation member error:",
      error
    );

    return res.status(
      getErrorStatusCode(error)
    ).json({
      success: false,

      message:
        getErrorMessage(
          error,
          "Unable to add conversation member."
        ),
    });
  }
}


/*
|--------------------------------------------------------------------------
| REMOVE CONVERSATION MEMBER
|--------------------------------------------------------------------------
|
| DELETE /api/messages/conversations/:conversationId/members/:userId
|
|--------------------------------------------------------------------------
*/

export async function removeConversationMemberController(
  req,
  res
) {
  try {
    const {
      conversationId,
      userId,
    } = req.params;


    if (!conversationId) {
      return res.status(400).json({
        success: false,

        message:
          "Conversation ID is required.",
      });
    }


    if (!userId) {
      return res.status(400).json({
        success: false,

        message:
          "User ID is required.",
      });
    }


    const removedMember =
      await removeConversationMember({
        conversationId,

        companyId:
          req.user.companyId,

        requesterId:
          req.user.id,

        userId,
      });


    return res.status(200).json({
      success: true,

      message:
        "Conversation member removed successfully.",

      data:
        removedMember,
    });
  } catch (error) {
    console.error(
      "Remove conversation member error:",
      error
    );

    return res.status(
      getErrorStatusCode(error)
    ).json({
      success: false,

      message:
        getErrorMessage(
          error,
          "Unable to remove conversation member."
        ),
    });
  }
}


/*
|--------------------------------------------------------------------------
| GET UNREAD MESSAGE COUNT
|--------------------------------------------------------------------------
|
| GET /api/messages/unread-count
|
|--------------------------------------------------------------------------
*/

export async function getUnreadMessageCountController(
  req,
  res
) {
  try {
    const unreadCount =
      await getUnreadMessageCount({
        companyId:
          req.user.companyId,

        userId:
          req.user.id,
      });


    return res.status(200).json({
      success: true,

      data: {
        unreadCount:
          Number(
            unreadCount || 0
          ),
      },
    });
  } catch (error) {
    console.error(
      "Get unread message count error:",
      error
    );

    return res.status(
      getErrorStatusCode(error)
    ).json({
      success: false,

      message:
        getErrorMessage(
          error,
          "Unable to retrieve unread message count."
        ),
    });
  }
}