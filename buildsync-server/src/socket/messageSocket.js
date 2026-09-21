import pool from "../config/database.js";


/*
|--------------------------------------------------------------------------
| MESSAGE SOCKET
|--------------------------------------------------------------------------
|
| Real-time SiteVoxa messaging.
|
| Responsibilities:
|
| - Authenticate users through socketAuth middleware
| - Join conversation rooms
| - Leave conversation rooms
| - Send messages
| - Edit messages
| - Delete messages
| - Persist all message changes in PostgreSQL
| - Broadcast real-time message events
| - Typing indicators
| - Read receipts
| - Online/offline presence
| - Conversation membership validation
| - Company isolation
|
|--------------------------------------------------------------------------
*/


/*
|--------------------------------------------------------------------------
| ROOM HELPERS
|--------------------------------------------------------------------------
*/

function conversationRoom(conversationId) {
  return `conversation:${conversationId}`;
}


function companyRoom(companyId) {
  return `company:${companyId}`;
}


function userRoom(userId) {
  return `user:${userId}`;
}


/*
|--------------------------------------------------------------------------
| VALIDATE CONVERSATION ACCESS
|--------------------------------------------------------------------------
*/

async function getConversationAccess(
  conversationId,
  userId,
  companyId
) {
  const result = await pool.query(
    `
    SELECT
      c.id,
      c.company_id,
      c.project_id,
      c.created_by,
      c.title,
      c.is_group,

      cm.id AS membership_id,
      cm.joined_at,
      cm.last_read_at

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
      companyId,
      userId,
    ]
  );

  return result.rows[0] || null;
}


/*
|--------------------------------------------------------------------------
| GET MESSAGE
|--------------------------------------------------------------------------
|
| Used after create/update so every Socket.IO message has the same
| structure as messages loaded through the REST API.
|
|--------------------------------------------------------------------------
*/

async function getMessageById(
  messageId,
  companyId
) {
  const result = await pool.query(
    `
    SELECT
      m.id,
      m.conversation_id,
      m.sender_id,
      m.message,
      m.attachment_url,
      m.attachment_name,
      m.attachment_type,
      m.is_edited,
      m.edited_at,
      m.created_at,
      m.updated_at,

      u.first_name AS sender_first_name,
      u.last_name AS sender_last_name,
      u.email AS sender_email,
      u.avatar_url AS sender_avatar_url

    FROM messages m

    INNER JOIN conversations c
      ON c.id = m.conversation_id

    LEFT JOIN users u
      ON u.id = m.sender_id

    WHERE m.id = $1
      AND c.company_id = $2

    LIMIT 1
    `,
    [
      messageId,
      companyId,
    ]
  );

  return result.rows[0] || null;
}


/*
|--------------------------------------------------------------------------
| NORMALIZE MESSAGE
|--------------------------------------------------------------------------
*/

function normalizeMessage(row) {
  if (!row) {
    return null;
  }

  return {
    /*
    |--------------------------------------------------------------------------
    | Primary snake_case representation
    |--------------------------------------------------------------------------
    */

    id: row.id,

    conversation_id:
      row.conversation_id,

    sender_id:
      row.sender_id,

    sender_first_name:
      row.sender_first_name || null,

    sender_last_name:
      row.sender_last_name || null,

    sender_email:
      row.sender_email || null,

    sender_avatar_url:
      row.sender_avatar_url || null,

    message:
      row.message,

    attachment_url:
      row.attachment_url || null,

    attachment_name:
      row.attachment_name || null,

    attachment_type:
      row.attachment_type || null,

    is_edited:
      Boolean(row.is_edited),

    edited_at:
      row.edited_at || null,

    created_at:
      row.created_at,

    updated_at:
      row.updated_at,

    /*
    |--------------------------------------------------------------------------
    | Backward-compatible camelCase representation
    |--------------------------------------------------------------------------
    */

    conversationId:
      row.conversation_id,

    senderId:
      row.sender_id,

    sender: {
      id:
        row.sender_id,

      firstName:
        row.sender_first_name || null,

      lastName:
        row.sender_last_name || null,

      email:
        row.sender_email || null,

      avatarUrl:
        row.sender_avatar_url || null,
    },

    attachmentUrl:
      row.attachment_url || null,

    attachmentName:
      row.attachment_name || null,

    attachmentType:
      row.attachment_type || null,

    isEdited:
      Boolean(row.is_edited),

    editedAt:
      row.edited_at || null,

    createdAt:
      row.created_at,

    updatedAt:
      row.updated_at,
  };
}


/*
|--------------------------------------------------------------------------
| CREATE MESSAGE
|--------------------------------------------------------------------------
*/

async function createMessage({
  conversationId,
  senderId,
  companyId,
  message,
  attachmentUrl = null,
  attachmentName = null,
  attachmentType = null,
}) {
  const access =
    await getConversationAccess(
      conversationId,
      senderId,
      companyId
    );

  if (!access) {
    const error = new Error(
      "You do not have access to this conversation."
    );

    error.code =
      "CONVERSATION_ACCESS_DENIED";

    throw error;
  }

  const cleanMessage =
    typeof message === "string"
      ? message.trim()
      : "";

  if (
    !cleanMessage &&
    !attachmentUrl
  ) {
    const error = new Error(
      "Message cannot be empty."
    );

    error.code =
      "MESSAGE_EMPTY";

    throw error;
  }

  const result = await pool.query(
    `
    INSERT INTO messages (
      conversation_id,
      sender_id,
      message,
      attachment_url,
      attachment_name,
      attachment_type
    )
    VALUES (
      $1,
      $2,
      $3,
      $4,
      $5,
      $6
    )
    RETURNING id
    `,
    [
      conversationId,
      senderId,
      cleanMessage || null,
      attachmentUrl,
      attachmentName,
      attachmentType,
    ]
  );

  const messageId =
    result.rows[0]?.id;

  if (!messageId) {
    const error = new Error(
      "Message could not be created."
    );

    error.code =
      "MESSAGE_CREATE_FAILED";

    throw error;
  }

  await pool.query(
    `
    UPDATE conversations
    SET updated_at = NOW()
    WHERE id = $1
      AND company_id = $2
    `,
    [
      conversationId,
      companyId,
    ]
  );

  const row =
    await getMessageById(
      messageId,
      companyId
    );

  if (!row) {
    const error = new Error(
      "Message was created but could not be retrieved."
    );

    error.code =
      "MESSAGE_RETRIEVAL_FAILED";

    throw error;
  }

  return normalizeMessage(row);
}


/*
|--------------------------------------------------------------------------
| UPDATE MESSAGE
|--------------------------------------------------------------------------
*/

async function editMessage({
  messageId,
  userId,
  companyId,
  message,
}) {
  const cleanMessage =
    typeof message === "string"
      ? message.trim()
      : "";

  if (!cleanMessage) {
    const error = new Error(
      "Message cannot be empty."
    );

    error.code =
      "MESSAGE_EMPTY";

    throw error;
  }

  /*
  |--------------------------------------------------------------------------
  | Find message and verify company
  |--------------------------------------------------------------------------
  */

  const existingResult =
    await pool.query(
      `
      SELECT
        m.id,
        m.conversation_id,
        m.sender_id

      FROM messages m

      INNER JOIN conversations c
        ON c.id = m.conversation_id

      WHERE m.id = $1
        AND c.company_id = $2

      LIMIT 1
      `,
      [
        messageId,
        companyId,
      ]
    );

  const existing =
    existingResult.rows[0];

  if (!existing) {
    const error = new Error(
      "Message not found."
    );

    error.code =
      "MESSAGE_NOT_FOUND";

    throw error;
  }

  /*
  |--------------------------------------------------------------------------
  | Only message owner may edit
  |--------------------------------------------------------------------------
  */

  if (
    String(existing.sender_id) !==
    String(userId)
  ) {
    const error = new Error(
      "You can only edit your own messages."
    );

    error.code =
      "MESSAGE_EDIT_FORBIDDEN";

    throw error;
  }

  /*
  |--------------------------------------------------------------------------
  | Verify conversation membership
  |--------------------------------------------------------------------------
  */

  const access =
    await getConversationAccess(
      existing.conversation_id,
      userId,
      companyId
    );

  if (!access) {
    const error = new Error(
      "You do not have access to this conversation."
    );

    error.code =
      "CONVERSATION_ACCESS_DENIED";

    throw error;
  }

  /*
  |--------------------------------------------------------------------------
  | Update message
  |--------------------------------------------------------------------------
  */

  const updateResult =
    await pool.query(
      `
      UPDATE messages
      SET
        message = $1,
        is_edited = TRUE,
        edited_at = NOW(),
        updated_at = NOW()

      WHERE id = $2
        AND sender_id = $3

      RETURNING id
      `,
      [
        cleanMessage,
        messageId,
        userId,
      ]
    );

  if (
    updateResult.rowCount !== 1
  ) {
    const error = new Error(
      "Unable to edit message."
    );

    error.code =
      "MESSAGE_UPDATE_FAILED";

    throw error;
  }

  /*
  |--------------------------------------------------------------------------
  | Update conversation timestamp
  |--------------------------------------------------------------------------
  */

  await pool.query(
    `
    UPDATE conversations
    SET updated_at = NOW()
    WHERE id = $1
      AND company_id = $2
    `,
    [
      existing.conversation_id,
      companyId,
    ]
  );

  /*
  |--------------------------------------------------------------------------
  | Get complete updated message
  |--------------------------------------------------------------------------
  */

  const row =
    await getMessageById(
      messageId,
      companyId
    );

  if (!row) {
    const error = new Error(
      "Message was updated but could not be retrieved."
    );

    error.code =
      "MESSAGE_RETRIEVAL_FAILED";

    throw error;
  }

  return normalizeMessage(row);
}


/*
|--------------------------------------------------------------------------
| DELETE MESSAGE
|--------------------------------------------------------------------------
*/

async function removeMessage({
  messageId,
  userId,
  companyId,
}) {
  /*
  |--------------------------------------------------------------------------
  | Find message and verify company
  |--------------------------------------------------------------------------
  */

  const existingResult =
    await pool.query(
      `
      SELECT
        m.id,
        m.conversation_id,
        m.sender_id

      FROM messages m

      INNER JOIN conversations c
        ON c.id = m.conversation_id

      WHERE m.id = $1
        AND c.company_id = $2

      LIMIT 1
      `,
      [
        messageId,
        companyId,
      ]
    );

  const existing =
    existingResult.rows[0];

  if (!existing) {
    const error = new Error(
      "Message not found."
    );

    error.code =
      "MESSAGE_NOT_FOUND";

    throw error;
  }

  /*
  |--------------------------------------------------------------------------
  | Only message owner may delete
  |--------------------------------------------------------------------------
  */

  if (
    String(existing.sender_id) !==
    String(userId)
  ) {
    const error = new Error(
      "You can only delete your own messages."
    );

    error.code =
      "MESSAGE_DELETE_FORBIDDEN";

    throw error;
  }

  /*
  |--------------------------------------------------------------------------
  | Verify conversation membership
  |--------------------------------------------------------------------------
  */

  const access =
    await getConversationAccess(
      existing.conversation_id,
      userId,
      companyId
    );

  if (!access) {
    const error = new Error(
      "You do not have access to this conversation."
    );

    error.code =
      "CONVERSATION_ACCESS_DENIED";

    throw error;
  }

  /*
  |--------------------------------------------------------------------------
  | Delete message
  |--------------------------------------------------------------------------
  */

  const deleteResult =
    await pool.query(
      `
      DELETE FROM messages
      WHERE id = $1
        AND sender_id = $2
      `,
      [
        messageId,
        userId,
      ]
    );

  if (
    deleteResult.rowCount !== 1
  ) {
    const error = new Error(
      "Unable to delete message."
    );

    error.code =
      "MESSAGE_DELETE_FAILED";

    throw error;
  }

  /*
  |--------------------------------------------------------------------------
  | Update conversation timestamp
  |--------------------------------------------------------------------------
  */

  await pool.query(
    `
    UPDATE conversations
    SET updated_at = NOW()
    WHERE id = $1
      AND company_id = $2
    `,
    [
      existing.conversation_id,
      companyId,
    ]
  );

  /*
  |--------------------------------------------------------------------------
  | Return deletion information
  |--------------------------------------------------------------------------
  */

  return {
    id:
      messageId,

    messageId:
      messageId,

    conversation_id:
      existing.conversation_id,

    conversationId:
      existing.conversation_id,

    deletedBy:
      userId,

    deletedAt:
      new Date().toISOString(),
  };
}


/*
|--------------------------------------------------------------------------
| MARK CONVERSATION AS READ
|--------------------------------------------------------------------------
*/

async function markConversationRead({
  conversationId,
  userId,
  companyId,
}) {
  const access =
    await getConversationAccess(
      conversationId,
      userId,
      companyId
    );

  if (!access) {
    const error = new Error(
      "You do not have access to this conversation."
    );

    error.code =
      "CONVERSATION_ACCESS_DENIED";

    throw error;
  }

  await pool.query(
    `
    UPDATE conversation_members
    SET last_read_at = NOW()
    WHERE conversation_id = $1
      AND user_id = $2
    `,
    [
      conversationId,
      userId,
    ]
  );

  return {
    conversationId,

    userId,

    readAt:
      new Date().toISOString(),
  };
}


/*
|--------------------------------------------------------------------------
| SOCKET ERROR
|--------------------------------------------------------------------------
*/

function emitSocketError(
  socket,
  event,
  error,
  acknowledgement
) {
  const response = {
    success: false,

    event,

    code:
      error?.code ||
      "MESSAGE_SOCKET_ERROR",

    message:
      error?.message ||
      "Unable to process messaging request.",
  };

  socket.emit(
    "message:error",
    response
  );

  if (
    typeof acknowledgement ===
    "function"
  ) {
    acknowledgement(
      response
    );
  }
}


/*
|--------------------------------------------------------------------------
| REGISTER MESSAGE SOCKET
|--------------------------------------------------------------------------
*/

export function registerMessageSocket(
  io
) {
  io.on(
    "connection",
    (socket) => {
      const user =
        socket.user;

      /*
      |--------------------------------------------------------------------------
      | Defensive authentication
      |--------------------------------------------------------------------------
      */

      if (!user?.id) {
        console.error(
          `Unauthenticated message socket rejected: ${socket.id}`
        );

        socket.disconnect(
          true
        );

        return;
      }

      console.log(
        `Message socket connected: ${socket.id} | user=${user.id}`
      );


      /*
      |--------------------------------------------------------------------------
      | PERSONAL USER ROOM
      |--------------------------------------------------------------------------
      */

      socket.join(
        userRoom(
          user.id
        )
      );


      /*
      |--------------------------------------------------------------------------
      | COMPANY ROOM
      |--------------------------------------------------------------------------
      */

      if (user.companyId) {
        socket.join(
          companyRoom(
            user.companyId
          )
        );
      }


      /*
      |--------------------------------------------------------------------------
      | PRESENCE ONLINE
      |--------------------------------------------------------------------------
      */

      if (user.companyId) {
        socket.broadcast
          .to(
            companyRoom(
              user.companyId
            )
          )
          .emit(
            "presence:online",
            {
              userId:
                user.id,

              companyId:
                user.companyId,
            }
          );
      }


      /*
      |--------------------------------------------------------------------------
      | JOIN CONVERSATION
      |--------------------------------------------------------------------------
      */

      socket.on(
        "conversation:join",
        async (
          payload = {},
          acknowledgement
        ) => {
          try {
            const {
              conversationId,
            } = payload;

            if (!conversationId) {
              const error =
                new Error(
                  "Conversation ID is required."
                );

              error.code =
                "CONVERSATION_ID_REQUIRED";

              throw error;
            }

            const access =
              await getConversationAccess(
                conversationId,
                user.id,
                user.companyId
              );

            if (!access) {
              const error =
                new Error(
                  "You do not have access to this conversation."
                );

              error.code =
                "CONVERSATION_ACCESS_DENIED";

              throw error;
            }

            const room =
              conversationRoom(
                conversationId
              );

            await socket.join(
              room
            );

            const response = {
              success: true,

              conversationId,
            };

            socket.emit(
              "conversation:joined",
              {
                conversationId,
              }
            );

            if (
              typeof acknowledgement ===
              "function"
            ) {
              acknowledgement(
                response
              );
            }
          } catch (error) {
            console.error(
              "Conversation join error:",
              error
            );

            emitSocketError(
              socket,
              "conversation:join",
              error,
              acknowledgement
            );
          }
        }
      );


      /*
      |--------------------------------------------------------------------------
      | LEAVE CONVERSATION
      |--------------------------------------------------------------------------
      */

      socket.on(
        "conversation:leave",
        async (
          payload = {},
          acknowledgement
        ) => {
          try {
            const {
              conversationId,
            } = payload;

            if (!conversationId) {
              const response = {
                success: false,

                code:
                  "CONVERSATION_ID_REQUIRED",

                message:
                  "Conversation ID is required.",
              };

              if (
                typeof acknowledgement ===
                "function"
              ) {
                acknowledgement(
                  response
                );
              }

              return;
            }

            await socket.leave(
              conversationRoom(
                conversationId
              )
            );

            const response = {
              success: true,

              conversationId,
            };

            socket.emit(
              "conversation:left",
              {
                conversationId,
              }
            );

            if (
              typeof acknowledgement ===
              "function"
            ) {
              acknowledgement(
                response
              );
            }
          } catch (error) {
            console.error(
              "Conversation leave error:",
              error
            );

            emitSocketError(
              socket,
              "conversation:leave",
              error,
              acknowledgement
            );
          }
        }
      );


      /*
      |--------------------------------------------------------------------------
      | SEND MESSAGE
      |--------------------------------------------------------------------------
      */

      socket.on(
        "message:send",
        async (
          payload = {},
          acknowledgement
        ) => {
          try {
            const {
              conversationId,
              message,
              attachmentUrl,
              attachmentName,
              attachmentType,
            } = payload;

            if (!conversationId) {
              const error =
                new Error(
                  "Conversation ID is required."
                );

              error.code =
                "CONVERSATION_ID_REQUIRED";

              throw error;
            }

            const savedMessage =
              await createMessage({
                conversationId,

                senderId:
                  user.id,

                companyId:
                  user.companyId,

                message,

                attachmentUrl:
                  attachmentUrl ||
                  null,

                attachmentName:
                  attachmentName ||
                  null,

                attachmentType:
                  attachmentType ||
                  null,
              });

            const room =
              conversationRoom(
                conversationId
              );

            /*
            |--------------------------------------------------------------------------
            | ACKNOWLEDGE FIRST
            |--------------------------------------------------------------------------
            */

            if (
              typeof acknowledgement ===
              "function"
            ) {
              acknowledgement({
                success: true,

                data:
                  savedMessage,
              });
            }

            /*
            |--------------------------------------------------------------------------
            | REAL-TIME BROADCAST
            |--------------------------------------------------------------------------
            */

            io.to(
              room
            ).emit(
              "message:new",
              savedMessage
            );

            /*
            |--------------------------------------------------------------------------
            | Backward compatibility
            |--------------------------------------------------------------------------
            */

            socket.emit(
              "message:sent",
              savedMessage
            );

            console.log(
              `Message sent: ${savedMessage.id} | conversation=${conversationId} | sender=${user.id}`
            );
          } catch (error) {
            console.error(
              "Message send error:",
              error
            );

            emitSocketError(
              socket,
              "message:send",
              error,
              acknowledgement
            );
          }
        }
      );


      /*
      |--------------------------------------------------------------------------
      | EDIT MESSAGE
      |--------------------------------------------------------------------------
      */

      socket.on(
        "message:edit",
        async (
          payload = {},
          acknowledgement
        ) => {
          try {
            const {
              messageId,
              message,
            } = payload;

            if (!messageId) {
              const error =
                new Error(
                  "Message ID is required."
                );

              error.code =
                "MESSAGE_ID_REQUIRED";

              throw error;
            }

            const updatedMessage =
              await editMessage({
                messageId,

                userId:
                  user.id,

                companyId:
                  user.companyId,

                message,
              });

            const room =
              conversationRoom(
                updatedMessage.conversation_id
              );

            /*
            |--------------------------------------------------------------------------
            | ACKNOWLEDGE SUCCESS
            |--------------------------------------------------------------------------
            */

            if (
              typeof acknowledgement ===
              "function"
            ) {
              acknowledgement({
                success: true,

                data:
                  updatedMessage,
              });
            }

            /*
            |--------------------------------------------------------------------------
            | BROADCAST UPDATED MESSAGE
            |--------------------------------------------------------------------------
            */

            io.to(
              room
            ).emit(
              "message:updated",
              updatedMessage
            );

            console.log(
              `Message edited: ${messageId} | user=${user.id}`
            );
          } catch (error) {
            console.error(
              "Message edit error:",
              error
            );

            emitSocketError(
              socket,
              "message:edit",
              error,
              acknowledgement
            );
          }
        }
      );


      /*
      |--------------------------------------------------------------------------
      | DELETE MESSAGE
      |--------------------------------------------------------------------------
      */

      socket.on(
        "message:delete",
        async (
          payload = {},
          acknowledgement
        ) => {
          try {
            const {
              messageId,
            } = payload;

            if (!messageId) {
              const error =
                new Error(
                  "Message ID is required."
                );

              error.code =
                "MESSAGE_ID_REQUIRED";

              throw error;
            }

            const deletedMessage =
              await removeMessage({
                messageId,

                userId:
                  user.id,

                companyId:
                  user.companyId,
              });

            const room =
              conversationRoom(
                deletedMessage.conversation_id
              );

            /*
            |--------------------------------------------------------------------------
            | ACKNOWLEDGE SUCCESS
            |--------------------------------------------------------------------------
            */

            if (
              typeof acknowledgement ===
              "function"
            ) {
              acknowledgement({
                success: true,

                data:
                  deletedMessage,
              });
            }

            /*
            |--------------------------------------------------------------------------
            | BROADCAST DELETE
            |--------------------------------------------------------------------------
            */

            io.to(
              room
            ).emit(
              "message:deleted",
              deletedMessage
            );

            console.log(
              `Message deleted: ${messageId} | user=${user.id}`
            );
          } catch (error) {
            console.error(
              "Message delete error:",
              error
            );

            emitSocketError(
              socket,
              "message:delete",
              error,
              acknowledgement
            );
          }
        }
      );


      /*
      |--------------------------------------------------------------------------
      | TYPING START
      |--------------------------------------------------------------------------
      */

      socket.on(
        "typing:start",
        async (
          payload = {}
        ) => {
          try {
            const {
              conversationId,
            } = payload;

            if (!conversationId) {
              return;
            }

            const access =
              await getConversationAccess(
                conversationId,
                user.id,
                user.companyId
              );

            if (!access) {
              return;
            }

            socket
              .to(
                conversationRoom(
                  conversationId
                )
              )
              .emit(
                "typing:start",
                {
                  conversationId,

                  userId:
                    user.id,

                  firstName:
                    user.firstName ||
                    null,

                  lastName:
                    user.lastName ||
                    null,
                }
              );
          } catch (error) {
            console.error(
              "Typing start error:",
              error
            );
          }
        }
      );


      /*
      |--------------------------------------------------------------------------
      | TYPING STOP
      |--------------------------------------------------------------------------
      */

      socket.on(
        "typing:stop",
        async (
          payload = {}
        ) => {
          try {
            const {
              conversationId,
            } = payload;

            if (!conversationId) {
              return;
            }

            const access =
              await getConversationAccess(
                conversationId,
                user.id,
                user.companyId
              );

            if (!access) {
              return;
            }

            socket
              .to(
                conversationRoom(
                  conversationId
                )
              )
              .emit(
                "typing:stop",
                {
                  conversationId,

                  userId:
                    user.id,
                }
              );
          } catch (error) {
            console.error(
              "Typing stop error:",
              error
            );
          }
        }
      );


      /*
      |--------------------------------------------------------------------------
      | READ RECEIPT
      |--------------------------------------------------------------------------
      */

      socket.on(
        "conversation:read",
        async (
          payload = {},
          acknowledgement
        ) => {
          try {
            const {
              conversationId,
            } = payload;

            if (!conversationId) {
              const error =
                new Error(
                  "Conversation ID is required."
                );

              error.code =
                "CONVERSATION_ID_REQUIRED";

              throw error;
            }

            const read =
              await markConversationRead({
                conversationId,

                userId:
                  user.id,

                companyId:
                  user.companyId,
              });

            io.to(
              conversationRoom(
                conversationId
              )
            ).emit(
              "conversation:read",
              read
            );

            if (
              typeof acknowledgement ===
              "function"
            ) {
              acknowledgement({
                success: true,

                data:
                  read,
              });
            }
          } catch (error) {
            console.error(
              "Conversation read error:",
              error
            );

            emitSocketError(
              socket,
              "conversation:read",
              error,
              acknowledgement
            );
          }
        }
      );


      /*
      |--------------------------------------------------------------------------
      | DISCONNECT
      |--------------------------------------------------------------------------
      */

      socket.on(
        "disconnect",
        (
          reason
        ) => {
          console.log(
            `Message socket disconnected: ${socket.id} | user=${user.id} | reason=${reason}`
          );

          if (user.companyId) {
            socket.broadcast
              .to(
                companyRoom(
                  user.companyId
                )
              )
              .emit(
                "presence:offline",
                {
                  userId:
                    user.id,

                  companyId:
                    user.companyId,
                }
              );
          }
        }
      );
    }
  );
}