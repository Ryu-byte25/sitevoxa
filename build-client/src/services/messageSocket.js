import { io } from "socket.io-client";

import {
  API_BASE_URL,
  getAuthToken,
} from "./api";


/*
|--------------------------------------------------------------------------
| MESSAGE SOCKET
|--------------------------------------------------------------------------
|
| Frontend Socket.IO service.
|
|--------------------------------------------------------------------------
*/


/*
|--------------------------------------------------------------------------
| SOCKET URL
|--------------------------------------------------------------------------
*/

const SOCKET_URL =
  String(API_BASE_URL)
    .replace(/\/api\/?$/, "")
    .replace(/\/+$/, "");


/*
|--------------------------------------------------------------------------
| SOCKET STATE
|--------------------------------------------------------------------------
*/

let socket = null;


/*
|--------------------------------------------------------------------------
| CREATE SOCKET
|--------------------------------------------------------------------------
*/

export function connectMessageSocket() {
  const token =
    getAuthToken();

  if (!token) {
    throw new Error(
      "Authentication token is required for Socket.IO."
    );
  }


  /*
  |--------------------------------------------------------------------------
  | Reuse existing connection
  |--------------------------------------------------------------------------
  */

  if (
    socket &&
    socket.connected
  ) {
    return socket;
  }


  /*
  |--------------------------------------------------------------------------
  | Create connection
  |--------------------------------------------------------------------------
  */

  socket =
    io(SOCKET_URL, {
      transports: [
        "websocket",
        "polling",
      ],

      autoConnect: true,

      reconnection: true,

      reconnectionAttempts:
        Infinity,

      reconnectionDelay:
        1000,

      reconnectionDelayMax:
        10000,

      timeout:
        20000,

      auth: {
        token,
      },

      withCredentials: true,
    });


  /*
  |--------------------------------------------------------------------------
  | Connection events
  |--------------------------------------------------------------------------
  */

  socket.on(
    "connect",
    () => {
      console.log(
        "SiteVoxa Socket.IO connected:",
        socket.id
      );
    }
  );


  socket.on(
    "disconnect",
    (reason) => {
      console.log(
        "SiteVoxa Socket.IO disconnected:",
        reason
      );
    }
  );


  socket.on(
    "connect_error",
    (error) => {
      console.error(
        "SiteVoxa Socket.IO connection error:",
        error?.message ||
          error
      );
    }
  );


  socket.on(
    "reconnect_attempt",
    (attempt) => {
      console.log(
        `SiteVoxa Socket.IO reconnect attempt #${attempt}`
      );
    }
  );


  socket.on(
    "reconnect",
    (attempt) => {
      console.log(
        `SiteVoxa Socket.IO reconnected after ${attempt} attempt(s).`
      );
    }
  );


  socket.on(
    "reconnect_error",
    (error) => {
      console.error(
        "SiteVoxa Socket.IO reconnect error:",
        error?.message ||
          error
      );
    }
  );


  return socket;
}


/*
|--------------------------------------------------------------------------
| GET SOCKET
|--------------------------------------------------------------------------
*/

export function getMessageSocket() {
  return socket;
}


/*
|--------------------------------------------------------------------------
| DISCONNECT SOCKET
|--------------------------------------------------------------------------
*/

export function disconnectMessageSocket() {
  if (!socket) {
    return;
  }

  socket.removeAllListeners();

  socket.disconnect();

  socket = null;
}


/*
|--------------------------------------------------------------------------
| SOCKET ACKNOWLEDGEMENT HELPER
|--------------------------------------------------------------------------
*/

function emitWithAcknowledgement(
  event,
  payload,
  timeoutMessage = "Socket request timed out."
) {
  if (!socket) {
    throw new Error(
      "Socket.IO is not connected."
    );
  }

  if (!socket.connected) {
    throw new Error(
      "Socket.IO connection is not currently available."
    );
  }

  return new Promise(
    (resolve, reject) => {
      let settled = false;

      const timeout =
        setTimeout(() => {
          if (settled) {
            return;
          }

          settled = true;

          reject(
            new Error(
              timeoutMessage
            )
          );
        }, 15000);


      socket.emit(
        event,
        payload,
        (response) => {
          if (settled) {
            return;
          }

          settled = true;

          clearTimeout(
            timeout
          );


          if (
            response?.success ===
            false
          ) {
            reject(
              new Error(
                response.message ||
                  "Unable to process socket request."
              )
            );

            return;
          }


          if (
            response?.error
          ) {
            reject(
              new Error(
                response.error
              )
            );

            return;
          }


          resolve(
            response?.data ??
            response?.message ??
            response
          );
        }
      );
    }
  );
}


/*
|--------------------------------------------------------------------------
| SEND MESSAGE
|--------------------------------------------------------------------------
*/

export function sendMessageSocket({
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


  const cleanMessage =
    typeof message === "string"
      ? message.trim()
      : "";


  if (
    !cleanMessage &&
    !attachmentUrl
  ) {
    throw new Error(
      "Message cannot be empty."
    );
  }


  return emitWithAcknowledgement(
    "message:send",
    {
      conversationId,

      message:
        cleanMessage ||
        null,

      attachmentUrl:
        attachmentUrl ||
        null,

      attachmentName:
        attachmentName ||
        null,

      attachmentType:
        attachmentType ||
        null,
    },
    "Message send timed out."
  );
}


/*
|--------------------------------------------------------------------------
| EDIT MESSAGE
|--------------------------------------------------------------------------
*/

export function editMessageSocket({
  messageId,
  message,
}) {
  if (!messageId) {
    throw new Error(
      "Message ID is required."
    );
  }


  const cleanMessage =
    typeof message === "string"
      ? message.trim()
      : "";


  if (!cleanMessage) {
    throw new Error(
      "Message cannot be empty."
    );
  }


  return emitWithAcknowledgement(
    "message:edit",
    {
      messageId,

      message:
        cleanMessage,
    },
    "Message edit timed out."
  );
}


/*
|--------------------------------------------------------------------------
| DELETE MESSAGE
|--------------------------------------------------------------------------
*/

export function deleteMessageSocket(
  messageId
) {
  if (!messageId) {
    throw new Error(
      "Message ID is required."
    );
  }


  return emitWithAcknowledgement(
    "message:delete",
    {
      messageId,
    },
    "Message delete timed out."
  );
}


/*
|--------------------------------------------------------------------------
| JOIN CONVERSATION
|--------------------------------------------------------------------------
*/

export function joinConversation(
  conversationId
) {
  if (
    !socket ||
    !socket.connected
  ) {
    return false;
  }

  if (!conversationId) {
    return false;
  }

  socket.emit(
    "conversation:join",
    {
      conversationId,
    }
  );

  return true;
}


/*
|--------------------------------------------------------------------------
| LEAVE CONVERSATION
|--------------------------------------------------------------------------
*/

export function leaveConversation(
  conversationId
) {
  if (
    !socket ||
    !socket.connected
  ) {
    return false;
  }

  if (!conversationId) {
    return false;
  }

  socket.emit(
    "conversation:leave",
    {
      conversationId,
    }
  );

  return true;
}


/*
|--------------------------------------------------------------------------
| MARK CONVERSATION AS READ
|--------------------------------------------------------------------------
|
| Tells the backend that the authenticated user has read the
| selected conversation.
|
| The backend updates conversation_members.last_read_at and
| broadcasts conversation:read to everyone in the room.
|
|--------------------------------------------------------------------------
*/

export function markConversationReadSocket(
  conversationId
) {
  if (!conversationId) {
    throw new Error(
      "Conversation ID is required."
    );
  }

  return emitWithAcknowledgement(
    "conversation:read",
    {
      conversationId,
    },
    "Mark conversation as read timed out."
  );
}


/*
|--------------------------------------------------------------------------
| CONVERSATION READ RECEIPT
|--------------------------------------------------------------------------
|
| Listen for read receipts broadcast by the backend.
|
| Payload:
|
| {
|   conversationId,
|   userId,
|   readAt
| }
|
|--------------------------------------------------------------------------
*/

export function onConversationRead(
  callback
) {
  if (!socket) {
    return () => {};
  }

  if (
    typeof callback !==
    "function"
  ) {
    return () => {};
  }

  socket.on(
    "conversation:read",
    callback
  );

  return () => {
    socket.off(
      "conversation:read",
      callback
    );
  };
}


/*
|--------------------------------------------------------------------------
| NEW MESSAGE
|--------------------------------------------------------------------------
*/

export function onNewMessage(
  callback
) {
  if (!socket) {
    return () => {};
  }

  socket.on(
    "message:new",
    callback
  );

  return () => {
    socket.off(
      "message:new",
      callback
    );
  };
}


/*
|--------------------------------------------------------------------------
| MESSAGE UPDATED
|--------------------------------------------------------------------------
*/

export function onMessageUpdated(
  callback
) {
  if (!socket) {
    return () => {};
  }

  socket.on(
    "message:updated",
    callback
  );

  return () => {
    socket.off(
      "message:updated",
      callback
    );
  };
}


/*
|--------------------------------------------------------------------------
| MESSAGE DELETED
|--------------------------------------------------------------------------
*/

export function onMessageDeleted(
  callback
) {
  if (!socket) {
    return () => {};
  }

  socket.on(
    "message:deleted",
    callback
  );

  return () => {
    socket.off(
      "message:deleted",
      callback
    );
  };
}


/*
|--------------------------------------------------------------------------
| SOCKET ERROR
|--------------------------------------------------------------------------
*/

export function onMessageError(
  callback
) {
  if (!socket) {
    return () => {};
  }

  socket.on(
    "message:error",
    callback
  );

  return () => {
    socket.off(
      "message:error",
      callback
    );
  };
}


/*
|--------------------------------------------------------------------------
| CONVERSATION UPDATED
|--------------------------------------------------------------------------
*/

export function onConversationUpdated(
  callback
) {
  if (!socket) {
    return () => {};
  }

  socket.on(
    "conversation:updated",
    callback
  );

  return () => {
    socket.off(
      "conversation:updated",
      callback
    );
  };
}


/*
|--------------------------------------------------------------------------
| CONVERSATION MEMBER ADDED
|--------------------------------------------------------------------------
*/

export function onConversationMemberAdded(
  callback
) {
  if (!socket) {
    return () => {};
  }

  socket.on(
    "conversation:member_added",
    callback
  );

  return () => {
    socket.off(
      "conversation:member_added",
      callback
    );
  };
}


/*
|--------------------------------------------------------------------------
| CONVERSATION MEMBER REMOVED
|--------------------------------------------------------------------------
*/

export function onConversationMemberRemoved(
  callback
) {
  if (!socket) {
    return () => {};
  }

  socket.on(
    "conversation:member_removed",
    callback
  );

  return () => {
    socket.off(
      "conversation:member_removed",
      callback
    );
  };
}


/*
|--------------------------------------------------------------------------
| SOCKET STATUS
|--------------------------------------------------------------------------
*/

export function isMessageSocketConnected() {
  return Boolean(
    socket?.connected
  );
}