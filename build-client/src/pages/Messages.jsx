import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  AlertCircle,
  Check,
  CheckCheck,
  ChevronLeft,
  Edit3,
  Loader2,
  MessageCircle,
  MoreVertical,
  Paperclip,
  Plus,
  Search,
  Send,
  Trash2,
  Users,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";

import {
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  getConversations,
  getMessages,
  getConversationMembers,
  markConversationAsRead,
} from "@/services/messageService";

import {
  connectMessageSocket,
  disconnectMessageSocket,
  isMessageSocketConnected,
  joinConversation,
  leaveConversation,
  onConversationMemberAdded,
  onConversationMemberRemoved,
  onConversationUpdated,
  onConversationRead,
  onMessageDeleted,
  onMessageUpdated,
  onNewMessage,
  onMessageError,
  sendMessageSocket,
  editMessageSocket,
  deleteMessageSocket,
  markConversationReadSocket,
} from "@/services/messageSocket";

/*
|--------------------------------------------------------------------------
| HELPERS
|--------------------------------------------------------------------------
*/

function getInitials(firstName, lastName, email) {
  const first = String(firstName || "")
    .trim()
    .charAt(0);

  const last = String(lastName || "")
    .trim()
    .charAt(0);

  if (first || last) {
    return `${first}${last}`.toUpperCase();
  }

  return String(email || "U")
    .trim()
    .charAt(0)
    .toUpperCase();
}

function formatMessageTime(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatConversationTime(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const now = new Date();

  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });
  }

  return date.toLocaleDateString([], {
    day: "numeric",
    month: "short",
  });
}

function getConversationName(conversation) {
  return (
    conversation?.display_name ||
    conversation?.title ||
    conversation?.project_name ||
    "Conversation"
  );
}

function getMessageText(message) {
  return message?.message || "";
}

/*
|--------------------------------------------------------------------------
| SOCKET PAYLOAD HELPERS
|--------------------------------------------------------------------------
*/

function unwrapSocketPayload(payload, preferredKeys = []) {
  if (!payload) {
    return null;
  }

  if (
    payload.data &&
    typeof payload.data === "object"
  ) {
    return payload.data;
  }

  for (const key of preferredKeys) {
    if (
      payload[key] &&
      typeof payload[key] === "object"
    ) {
      return payload[key];
    }
  }

  return payload;
}

function normalizeSocketMessage(message, currentUserId) {
  if (!message) {
    return null;
  }

  const senderId =
    message.sender_id ||
    message.senderId ||
    message.sender?.id ||
    null;

  return {
    ...message,

    conversation_id:
      message.conversation_id ||
      message.conversationId ||
      null,

    sender_id: senderId,

    sender_first_name:
      message.sender_first_name ||
      message.sender?.firstName ||
      null,

    sender_last_name:
      message.sender_last_name ||
      message.sender?.lastName ||
      null,

    sender_email:
      message.sender_email ||
      message.sender?.email ||
      null,

    sender_avatar_url:
      message.sender_avatar_url ||
      message.sender?.avatarUrl ||
      null,

    attachment_url:
      message.attachment_url ||
      message.attachmentUrl ||
      null,

    attachment_name:
      message.attachment_name ||
      message.attachmentName ||
      null,

    attachment_type:
      message.attachment_type ||
      message.attachmentType ||
      null,

    is_edited: Boolean(
      message.is_edited ??
        message.isEdited
    ),

    edited_at:
      message.edited_at ||
      message.editedAt ||
      null,

    created_at:
      message.created_at ||
      message.createdAt ||
      null,

    updated_at:
      message.updated_at ||
      message.updatedAt ||
      null,

    is_mine:
      String(senderId) ===
      String(currentUserId),
  };
}

/*
|--------------------------------------------------------------------------
| MAIN COMPONENT
|--------------------------------------------------------------------------
*/

export default function Messages() {
  const navigate = useNavigate();

  const [searchParams] =
    useSearchParams();

  const requestedConversationId =
    searchParams.get("conversationId");

  /*
  |--------------------------------------------------------------------------
  | DATA
  |--------------------------------------------------------------------------
  */

  const [
    conversations,
    setConversations,
  ] = useState([]);

  const [
    selectedConversationId,
    setSelectedConversationId,
  ] = useState(null);

  const [
    messages,
    setMessages,
  ] = useState([]);

  const [
    readReceipts,
    setReadReceipts,
  ] = useState({});

  /*
  |--------------------------------------------------------------------------
  | UI
  |--------------------------------------------------------------------------
  */

  const [
    search,
    setSearch,
  ] = useState("");

  const [
    draft,
    setDraft,
  ] = useState("");

  const [
    editingMessageId,
    setEditingMessageId,
  ] = useState(null);

  const [
    editingDraft,
    setEditingDraft,
  ] = useState("");

  const [
    openMenuId,
    setOpenMenuId,
  ] = useState(null);

  const [
    showMobileConversation,
    setShowMobileConversation,
  ] = useState(false);

  /*
  |--------------------------------------------------------------------------
  | LOADING
  |--------------------------------------------------------------------------
  */

  const [
    loadingConversations,
    setLoadingConversations,
  ] = useState(true);

  const [
    loadingMessages,
    setLoadingMessages,
  ] = useState(false);

  const [
    sending,
    setSending,
  ] = useState(false);

  const [
    savingEdit,
    setSavingEdit,
  ] = useState(false);

  const [
    deletingMessageId,
    setDeletingMessageId,
  ] = useState(null);

  /*
  |--------------------------------------------------------------------------
  | SOCKET
  |--------------------------------------------------------------------------
  */

  const [
    socketConnected,
    setSocketConnected,
  ] = useState(
    isMessageSocketConnected()
  );

  /*
  |--------------------------------------------------------------------------
  | ERROR
  |--------------------------------------------------------------------------
  */

  const [
    error,
    setError,
  ] = useState("");

  /*
  |--------------------------------------------------------------------------
  | REFS
  |--------------------------------------------------------------------------
  */

  const messagesEndRef =
    useRef(null);

  const textareaRef =
    useRef(null);

  const selectedConversationRef =
    useRef(null);

  const conversationsRef =
    useRef([]);

  const loadConversationsRef =
    useRef(null);

  /*
  |--------------------------------------------------------------------------
  | CURRENT CONVERSATION
  |--------------------------------------------------------------------------
  */

  const selectedConversation =
    useMemo(
      () =>
        conversations.find(
          (conversation) =>
            String(conversation.id) ===
            String(selectedConversationId)
        ) || null,
      [
        conversations,
        selectedConversationId,
      ]
    );

  const otherParticipantReadAt =
    useMemo(() => {
      if (
        !selectedConversationId ||
        !selectedConversation
      ) {
        return null;
      }

      const currentUserId =
        selectedConversation.current_user_id;

      const receipts =
        readReceipts[
          String(selectedConversationId)
        ] || {};

      const otherReadTimes =
        Object.entries(receipts)
          .filter(
            ([userId]) =>
              String(userId) !==
              String(currentUserId)
          )
          .map(([, readAt]) =>
            new Date(readAt).getTime()
          )
          .filter(Number.isFinite);

      if (!otherReadTimes.length) {
        return null;
      }

      return Math.max(
        ...otherReadTimes
      );
    }, [
      readReceipts,
      selectedConversation,
      selectedConversationId,
    ]);

  /*
  |--------------------------------------------------------------------------
  | KEEP REFS CURRENT
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    selectedConversationRef.current =
      selectedConversationId;
  }, [selectedConversationId]);

  useEffect(() => {
    conversationsRef.current =
      conversations;
  }, [conversations]);

  /*
  |--------------------------------------------------------------------------
  | FILTER CONVERSATIONS
  |--------------------------------------------------------------------------
  */

  const filteredConversations =
    useMemo(() => {
      const query =
        search.trim().toLowerCase();

      if (!query) {
        return conversations;
      }

      return conversations.filter(
        (conversation) => {
          const name =
            getConversationName(
              conversation
            ).toLowerCase();

          const latest =
            String(
              conversation.latest_message ||
                ""
            ).toLowerCase();

          return (
            name.includes(query) ||
            latest.includes(query)
          );
        }
      );
    }, [conversations, search]);

  /*
  |--------------------------------------------------------------------------
  | SCROLL
  |--------------------------------------------------------------------------
  */

  const scrollToBottom =
    useCallback(
      (behavior = "smooth") => {
        requestAnimationFrame(() => {
          messagesEndRef.current?.scrollIntoView(
            {
              behavior,
              block: "end",
            }
          );
        });
      },
      []
    );

  /*
  |--------------------------------------------------------------------------
  | LOAD CONVERSATIONS
  |--------------------------------------------------------------------------
  */

  const loadConversations =
    useCallback(
      async () => {
        setLoadingConversations(true);
        setError("");

        try {
          const data =
            await getConversations();

          const normalized =
            Array.isArray(data)
              ? data
              : [];

          setConversations(
            normalized
          );

          setSelectedConversationId(
            (current) => {
              if (
                current &&
                normalized.some(
                  (conversation) =>
                    String(
                      conversation.id
                    ) ===
                    String(current)
                )
              ) {
                return current;
              }

              if (
                requestedConversationId &&
                normalized.some(
                  (conversation) =>
                    String(
                      conversation.id
                    ) ===
                    String(
                      requestedConversationId
                    )
                )
              ) {
                return requestedConversationId;
              }

              return (
                normalized[0]?.id ||
                null
              );
            }
          );
        } catch (requestError) {
          console.error(
            "Unable to load SiteVoxa conversations:",
            requestError
          );

          setError(
            requestError?.message ||
              "Unable to load conversations."
          );
        } finally {
          setLoadingConversations(false);
        }
      },
      [requestedConversationId]
    );

  useEffect(() => {
    loadConversationsRef.current =
      loadConversations;
  }, [loadConversations]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  /*
  |--------------------------------------------------------------------------
  | DIRECTORY -> MESSAGES
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (
      !requestedConversationId ||
      conversations.length === 0
    ) {
      return;
    }

    const exists =
      conversations.some(
        (conversation) =>
          String(conversation.id) ===
          String(requestedConversationId)
      );

    if (!exists) {
      return;
    }

    setSelectedConversationId(
      requestedConversationId
    );

    setShowMobileConversation(true);
  }, [
    requestedConversationId,
    conversations,
  ]);

  /*
  |--------------------------------------------------------------------------
  | SOCKET INITIALIZATION
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    let mounted = true;
    let socket = null;

    let cleanupNewMessage = () => {};
    let cleanupUpdated = () => {};
    let cleanupDeleted = () => {};
    let cleanupConversationUpdated = () => {};
    let cleanupConversationRead = () => {};
    let cleanupMemberAdded = () => {};
    let cleanupMemberRemoved = () => {};
    let cleanupSocketError = () => {};

    const handleConnect = () => {
      if (!mounted) {
        return;
      }

      setSocketConnected(true);
    };

    const handleDisconnect = () => {
      if (!mounted) {
        return;
      }

      setSocketConnected(false);
    };

    try {
      socket =
        connectMessageSocket();

      socket.on(
        "connect",
        handleConnect
      );

      socket.on(
        "disconnect",
        handleDisconnect
      );

      cleanupNewMessage =
        onNewMessage(
          (payload) => {
            if (!mounted) {
              return;
            }

            const incomingMessage =
              unwrapSocketPayload(
                payload,
                ["message"]
              );

            if (!incomingMessage) {
              return;
            }

            const incomingConversationId =
              incomingMessage?.conversation_id ||
              incomingMessage?.conversationId;

            if (!incomingConversationId) {
              return;
            }

            const currentConversationId =
              selectedConversationRef.current;

            const currentConversationRecord =
              conversationsRef.current.find(
                (conversation) =>
                  String(
                    conversation.id
                  ) ===
                  String(
                    currentConversationId
                  )
              );

            const currentUserId =
              currentConversationRecord
                ?.current_user_id;

            const normalized =
              normalizeSocketMessage(
                incomingMessage,
                currentUserId
              );

            if (!normalized) {
              return;
            }

            if (
              String(
                incomingConversationId
              ) ===
              String(
                currentConversationId
              )
            ) {
              setMessages(
                (currentMessages) => {
                  const exists =
                    normalized.id &&
                    currentMessages.some(
                      (message) =>
                        String(
                          message.id
                        ) ===
                        String(
                          normalized.id
                        )
                    );

                  if (exists) {
                    return currentMessages;
                  }

                  return [
                    ...currentMessages,
                    normalized,
                  ];
                }
              );

              scrollToBottom();

              if (!normalized.is_mine) {
                markConversationAsRead(
                  incomingConversationId
                ).catch(
                  (readError) => {
                    console.warn(
                      "Unable to mark incoming message as read:",
                      readError
                    );
                  }
                );

                if (
                  isMessageSocketConnected()
                ) {
                  markConversationReadSocket(
                    incomingConversationId
                  ).catch(
                    (readError) => {
                      console.warn(
                        "Unable to broadcast read receipt:",
                        readError
                      );
                    }
                  );
                }
              }
            }

            setConversations(
              (current) => {
                const existing =
                  current.find(
                    (conversation) =>
                      String(
                        conversation.id
                      ) ===
                      String(
                        incomingConversationId
                      )
                  );

                if (!existing) {
                  loadConversationsRef.current?.();
                  return current;
                }

                const isOwnMessage =
                  String(
                    normalized.sender_id
                  ) ===
                  String(
                    existing.current_user_id ||
                      currentUserId ||
                      ""
                  );

                const isCurrentConversation =
                  String(
                    incomingConversationId
                  ) ===
                  String(
                    selectedConversationRef.current
                  );

                const next =
                  current.map(
                    (conversation) => {
                      if (
                        String(
                          conversation.id
                        ) !==
                        String(
                          incomingConversationId
                        )
                      ) {
                        return conversation;
                      }

                      return {
                        ...conversation,

                        latest_message:
                          normalized.message,

                        latest_message_created_at:
                          normalized.created_at,

                        updated_at:
                          normalized.updated_at ||
                          conversation.updated_at,

                        unread_count:
                          isCurrentConversation
                            ? 0
                            : Number(
                                conversation.unread_count ||
                                  0
                              ) +
                              (isOwnMessage
                                ? 0
                                : 1),
                      };
                    }
                  );

                const updatedConversation =
                  next.find(
                    (conversation) =>
                      String(
                        conversation.id
                      ) ===
                      String(
                        incomingConversationId
                      )
                  );

                return [
                  updatedConversation,
                  ...next.filter(
                    (conversation) =>
                      String(
                        conversation.id
                      ) !==
                      String(
                        incomingConversationId
                      )
                  ),
                ];
              }
            );
          }
        );

      cleanupUpdated =
        onMessageUpdated(
          (payload) => {
            if (!mounted) {
              return;
            }

            const updatedMessage =
              unwrapSocketPayload(
                payload,
                ["message"]
              );

            if (!updatedMessage) {
              return;
            }

            const currentConversationRecord =
              conversationsRef.current.find(
                (conversation) =>
                  String(
                    conversation.id
                  ) ===
                  String(
                    selectedConversationRef.current
                  )
              );

            const normalized =
              normalizeSocketMessage(
                updatedMessage,
                currentConversationRecord
                  ?.current_user_id
              );

            if (!normalized) {
              return;
            }

            setMessages(
              (currentMessages) =>
                currentMessages.map(
                  (message) =>
                    String(
                      message.id
                    ) ===
                    String(
                      normalized.id
                    )
                      ? {
                          ...message,
                          ...normalized,
                        }
                      : message
                )
            );

            setConversations(
              (current) =>
                current.map(
                  (conversation) =>
                    String(
                      conversation.id
                    ) ===
                    String(
                      normalized.conversation_id
                    )
                      ? {
                          ...conversation,
                          latest_message:
                            normalized.message,
                          latest_message_created_at:
                            normalized.updated_at ||
                            normalized.created_at,
                        }
                      : conversation
                )
            );
          }
        );

      cleanupDeleted =
        onMessageDeleted(
          (payload) => {
            if (!mounted) {
              return;
            }

            const deletedMessage =
              unwrapSocketPayload(
                payload,
                ["message"]
              );

            const deletedId =
              deletedMessage?.id ||
              deletedMessage?.messageId ||
              payload?.messageId ||
              payload?.id;

            if (!deletedId) {
              return;
            }

            setMessages(
              (currentMessages) =>
                currentMessages.filter(
                  (message) =>
                    String(
                      message.id
                    ) !==
                    String(
                      deletedId
                    )
                )
            );

            loadConversationsRef.current?.();
          }
        );

      cleanupConversationRead =
        onConversationRead(
          (payload) => {
            if (!mounted) {
              return;
            }

            const read =
              unwrapSocketPayload(
                payload,
                ["read"]
              );

            const conversationId =
              read?.conversationId ||
              read?.conversation_id;

            const userId =
              read?.userId ||
              read?.user_id;

            const readAt =
              read?.readAt ||
              read?.read_at;

            if (
              !conversationId ||
              !userId ||
              !readAt
            ) {
              return;
            }

            setReadReceipts(
              (current) => ({
                ...current,
                [String(conversationId)]: {
                  ...(current[
                    String(conversationId)
                  ] || {}),
                  [String(userId)]:
                    readAt,
                },
              })
            );
          }
        );

      cleanupConversationUpdated =
        onConversationUpdated(() => {
          loadConversationsRef.current?.();
        });

      cleanupMemberAdded =
        onConversationMemberAdded(() => {
          loadConversationsRef.current?.();
        });

      cleanupMemberRemoved =
        onConversationMemberRemoved(() => {
          loadConversationsRef.current?.();
        });

      cleanupSocketError =
        onMessageError(
          (payload) => {
            if (!mounted) {
              return;
            }

            const message =
              payload?.message ||
              payload?.error ||
              "A messaging operation failed.";

            console.error(
              "SiteVoxa socket error:",
              payload
            );

            setError(message);
          }
        );

      if (mounted) {
        setSocketConnected(
          Boolean(socket?.connected)
        );
      }
    } catch (socketError) {
      console.error(
        "Unable to initialize SiteVoxa messaging socket:",
        socketError
      );

      if (mounted) {
        setSocketConnected(false);

        setError(
          socketError?.message ||
            "Unable to connect to messaging."
        );
      }
    }

    return () => {
      mounted = false;

      cleanupNewMessage();
      cleanupUpdated();
      cleanupDeleted();
      cleanupConversationUpdated();
      cleanupConversationRead();
      cleanupMemberAdded();
      cleanupMemberRemoved();
      cleanupSocketError();

      if (socket) {
        socket.off(
          "connect",
          handleConnect
        );

        socket.off(
          "disconnect",
          handleDisconnect
        );
      }

      disconnectMessageSocket();
    };
  }, [scrollToBottom]);

  /*
  |--------------------------------------------------------------------------
  | LOAD SELECTED CONVERSATION
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!selectedConversationId) {
      setMessages([]);
      return undefined;
    }

    let cancelled = false;

    async function loadConversationMessages() {
      setLoadingMessages(true);
      setError("");

      const previousConversationId =
        selectedConversationRef.current;

      try {
        if (
          previousConversationId &&
          String(
            previousConversationId
          ) !==
          String(
            selectedConversationId
          )
        ) {
          try {
            leaveConversation(
              previousConversationId
            );
          } catch (socketError) {
            console.warn(
              "Unable to leave previous conversation room:",
              socketError
            );
          }
        }

        selectedConversationRef.current =
          selectedConversationId;

        try {
          joinConversation(
            selectedConversationId
          );
        } catch (socketError) {
          console.warn(
            "Unable to join conversation room:",
            socketError
          );
        }

        const data =
          await getMessages(
            selectedConversationId,
            {
              limit: 100,
            }
          );

        if (cancelled) {
          return;
        }

        const normalizedMessages =
          Array.isArray(data)
            ? data
            : [];

        const currentConversationRecord =
          conversationsRef.current.find(
            (conversation) =>
              String(
                conversation.id
              ) ===
              String(
                selectedConversationId
              )
          );

        const currentUserId =
          currentConversationRecord
            ?.current_user_id;

        setMessages(
          normalizedMessages.map(
            (message) =>
              normalizeSocketMessage(
                message,
                currentUserId
              )
          )
        );

        try {
          const members =
            await getConversationMembers(
              selectedConversationId
            );

          const normalizedMembers =
            Array.isArray(members)
              ? members
              : [];

          setReadReceipts(
            (current) => {
              const nextConversationReceipts = {
                ...(current[
                  String(
                    selectedConversationId
                  )
                ] || {}),
              };

              normalizedMembers.forEach(
                (member) => {
                  const memberUserId =
                    member.user_id ||
                    member.userId ||
                    member.user?.id;

                  const lastReadAt =
                    member.last_read_at ||
                    member.lastReadAt;

                  if (
                    memberUserId &&
                    lastReadAt
                  ) {
                    nextConversationReceipts[
                      String(memberUserId)
                    ] = lastReadAt;
                  }
                }
              );

              return {
                ...current,
                [String(
                  selectedConversationId
                )]:
                  nextConversationReceipts,
              };
            }
          );
        } catch (memberError) {
          console.warn(
            "Unable to load conversation read receipts:",
            memberError
          );
        }

        try {
          await markConversationAsRead(
            selectedConversationId
          );

          if (
            isMessageSocketConnected()
          ) {
            await markConversationReadSocket(
              selectedConversationId
            );
          }
        } catch (readError) {
          console.warn(
            "Unable to mark conversation as read:",
            readError
          );
        }

        if (cancelled) {
          return;
        }

        setConversations(
          (current) =>
            current.map(
              (conversation) =>
                String(
                  conversation.id
                ) ===
                String(
                  selectedConversationId
                )
                  ? {
                      ...conversation,
                      unread_count: 0,
                    }
                  : conversation
            )
        );

        setShowMobileConversation(true);

        requestAnimationFrame(() => {
          scrollToBottom("auto");
        });
      } catch (requestError) {
        if (cancelled) {
          return;
        }

        console.error(
          "Unable to load conversation messages:",
          requestError
        );

        setMessages([]);

        setError(
          requestError?.message ||
            "Unable to load messages."
        );
      } finally {
        if (!cancelled) {
          setLoadingMessages(false);
        }
      }
    }

    loadConversationMessages();

    return () => {
      cancelled = true;
    };
  }, [
    selectedConversationId,
    scrollToBottom,
  ]);

  /*
  |--------------------------------------------------------------------------
  | SELECT CONVERSATION
  |--------------------------------------------------------------------------
  */

  const handleSelectConversation =
    useCallback(
      (conversationId) => {
        if (!conversationId) {
          return;
        }

        setSelectedConversationId(
          conversationId
        );

        setOpenMenuId(null);
        setError("");
        setShowMobileConversation(true);
      },
      []
    );

  /*
  |--------------------------------------------------------------------------
  | NEW CONVERSATION
  |--------------------------------------------------------------------------
  */

  const handleNewConversation =
    useCallback(() => {
      navigate("/directory");
    }, [navigate]);

  /*
  |--------------------------------------------------------------------------
  | SEND MESSAGE
  |--------------------------------------------------------------------------
  */

  const handleSendMessage =
    useCallback(
      async () => {
        const text =
          draft.trim();

        if (
          !selectedConversationId ||
          !text ||
          sending
        ) {
          return;
        }

        setSending(true);
        setError("");

        try {
          const sentMessage =
            await sendMessageSocket({
              conversationId:
                selectedConversationId,
              message: text,
            });

          if (sentMessage?.id) {
            const currentConversationRecord =
              conversationsRef.current.find(
                (conversation) =>
                  String(
                    conversation.id
                  ) ===
                  String(
                    selectedConversationId
                  )
              );

            const normalized =
              normalizeSocketMessage(
                sentMessage,
                currentConversationRecord
                  ?.current_user_id
              );

            if (normalized) {
              setMessages(
                (currentMessages) => {
                  const exists =
                    currentMessages.some(
                      (message) =>
                        String(
                          message.id
                        ) ===
                        String(
                          normalized.id
                        )
                    );

                  if (exists) {
                    return currentMessages;
                  }

                  return [
                    ...currentMessages,
                    {
                      ...normalized,
                      is_mine: true,
                    },
                  ];
                }
              );
            }
          }

          setDraft("");

          scrollToBottom();

          setConversations(
            (current) =>
              current
                .map(
                  (conversation) =>
                    String(
                      conversation.id
                    ) ===
                    String(
                      selectedConversationId
                    )
                      ? {
                          ...conversation,
                          latest_message:
                            text,
                          latest_message_created_at:
                            new Date().toISOString(),
                          unread_count: 0,
                        }
                      : conversation
                )
                .sort(
                  (a, b) =>
                    new Date(
                      b.latest_message_created_at ||
                        b.updated_at ||
                        b.created_at ||
                        0
                    ).getTime() -
                    new Date(
                      a.latest_message_created_at ||
                        a.updated_at ||
                        a.created_at ||
                        0
                    ).getTime()
                )
          );
        } catch (socketError) {
          console.error(
            "Unable to send SiteVoxa message:",
            socketError
          );

          setError(
            socketError?.message ||
              "Unable to send message."
          );
        } finally {
          setSending(false);
          textareaRef.current?.focus();
        }
      },
      [
        draft,
        selectedConversationId,
        sending,
        scrollToBottom,
      ]
    );

  /*
  |--------------------------------------------------------------------------
  | ENTER TO SEND
  |--------------------------------------------------------------------------
  */

  const handleComposerKeyDown =
    useCallback(
      (event) => {
        if (
          event.key === "Enter" &&
          !event.shiftKey
        ) {
          event.preventDefault();
          handleSendMessage();
        }
      },
      [handleSendMessage]
    );

  /*
  |--------------------------------------------------------------------------
  | START EDIT
  |--------------------------------------------------------------------------
  */

  const handleStartEdit =
    useCallback((message) => {
      if (!message?.id) {
        return;
      }

      setEditingMessageId(message.id);
      setEditingDraft(
        message.message || ""
      );
      setOpenMenuId(null);
      setError("");
    }, []);

  /*
  |--------------------------------------------------------------------------
  | CANCEL EDIT
  |--------------------------------------------------------------------------
  */

  const handleCancelEdit =
    useCallback(() => {
      setEditingMessageId(null);
      setEditingDraft("");
      setError("");
    }, []);

  /*
  |--------------------------------------------------------------------------
  | SAVE EDIT
  |--------------------------------------------------------------------------
  */

  const handleSaveEdit =
    useCallback(
      async () => {
        const cleanText =
          editingDraft.trim();

        if (
          !editingMessageId ||
          !cleanText ||
          savingEdit
        ) {
          return;
        }

        setSavingEdit(true);
        setError("");

        try {
          const updated =
            await editMessageSocket({
              messageId:
                editingMessageId,
              message: cleanText,
            });

          const currentConversationRecord =
            conversationsRef.current.find(
              (conversation) =>
                String(
                  conversation.id
                ) ===
                String(
                  selectedConversationRef.current
                )
            );

          const normalized =
            normalizeSocketMessage(
              updated,
              currentConversationRecord
                ?.current_user_id
            );

          if (!normalized) {
            throw new Error(
              "The updated message could not be read."
            );
          }

          setMessages(
            (currentMessages) =>
              currentMessages.map(
                (message) =>
                  String(
                    message.id
                  ) ===
                  String(
                    editingMessageId
                  )
                    ? {
                        ...message,
                        ...normalized,
                        is_mine: true,
                      }
                    : message
              )
          );

          setConversations(
            (current) =>
              current.map(
                (conversation) =>
                  String(
                    conversation.id
                  ) ===
                  String(
                    normalized.conversation_id ||
                      ""
                  )
                    ? {
                        ...conversation,
                        latest_message:
                          normalized.message,
                        latest_message_created_at:
                          normalized.updated_at ||
                          normalized.created_at,
                      }
                    : conversation
              )
          );

          setEditingMessageId(null);
          setEditingDraft("");
          setOpenMenuId(null);
        } catch (socketError) {
          console.error(
            "Unable to edit message:",
            socketError
          );

          setError(
            socketError?.message ||
              "Unable to edit message."
          );
        } finally {
          setSavingEdit(false);
        }
      },
      [
        editingMessageId,
        editingDraft,
        savingEdit,
      ]
    );

  /*
  |--------------------------------------------------------------------------
  | DELETE MESSAGE
  |--------------------------------------------------------------------------
  */

  const handleDeleteMessage =
    useCallback(
      async (messageId) => {
        if (
          !messageId ||
          deletingMessageId
        ) {
          return;
        }

        const confirmed =
          window.confirm(
            "Delete this message?"
          );

        if (!confirmed) {
          return;
        }

        setOpenMenuId(null);
        setDeletingMessageId(messageId);
        setError("");

        try {
          await deleteMessageSocket(
            messageId
          );

          setMessages(
            (currentMessages) =>
              currentMessages.filter(
                (message) =>
                  String(
                    message.id
                  ) !==
                  String(messageId)
              )
          );

          await loadConversations();
        } catch (socketError) {
          console.error(
            "Unable to delete message:",
            socketError
          );

          setError(
            socketError?.message ||
              "Unable to delete message."
          );
        } finally {
          setDeletingMessageId(null);
        }
      },
      [
        deletingMessageId,
        loadConversations,
      ]
    );

  /*
  |--------------------------------------------------------------------------
  | MOBILE BACK
  |--------------------------------------------------------------------------
  */

  const handleBackToConversations =
    useCallback(() => {
      setShowMobileConversation(false);
    }, []);

  /*
  |--------------------------------------------------------------------------
  | RENDER
  |--------------------------------------------------------------------------
  */

  return (
    <div className="flex h-[calc(100dvh-7rem)] min-h-0 min-w-0 w-full max-w-full overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="flex h-full min-h-0 min-w-0 w-full max-w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">

        {/* =====================================================
            CONVERSATION SIDEBAR
        ===================================================== */}

        <aside
          className={[
            "flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:w-[360px] lg:min-w-[360px] lg:max-w-[360px]",
            showMobileConversation
              ? "hidden lg:flex"
              : "flex",
          ].join(" ")}
        >
          <div className="shrink-0 border-b border-slate-200 px-5 pb-4 pt-5 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-100">
                  Messages
                </h1>

                <p className="mt-1 truncate text-sm text-slate-500 dark:text-slate-400">
                  Stay connected with your team.
                </p>
              </div>

              <button
                type="button"
                onClick={
                  handleNewConversation
                }
                className="ml-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-white transition hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700"
                title="New conversation"
              >
                <Plus size={19} />
              </button>
            </div>

            <div className="relative mt-4">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
              />

              <input
                type="text"
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value
                  )
                }
                placeholder="Search conversations..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-600 dark:focus:bg-slate-900"
              />
            </div>

            <div className="mt-3 flex items-center gap-2 text-xs">
              {socketConnected ? (
                <>
                  <Wifi
                    size={14}
                    className="text-emerald-500 dark:text-emerald-400"
                  />

                  <span className="text-emerald-600 dark:text-emerald-400">
                    Real-time connected
                  </span>
                </>
              ) : (
                <>
                  <WifiOff
                    size={14}
                    className="text-amber-500 dark:text-amber-400"
                  />

                  <span className="text-amber-600 dark:text-amber-400">
                    Reconnecting...
                  </span>
                </>
              )}
            </div>
          </div>

          {error && (
            <div className="mx-4 mt-4 flex min-w-0 items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400">
              <AlertCircle
                size={17}
                className="mt-0.5 shrink-0"
              />

              <div className="min-w-0 flex-1 break-words">
                {error}
              </div>

              <button
                type="button"
                onClick={() =>
                  setError("")
                }
                className="shrink-0 text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
              >
                <X size={16} />
              </button>
            </div>
          )}

          <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
            {loadingConversations ? (
              <div className="flex h-48 items-center justify-center">
                <Loader2
                  size={24}
                  className="animate-spin text-slate-400 dark:text-slate-500"
                />
              </div>
            ) : filteredConversations.length ===
              0 ? (
              <div className="flex h-full flex-col items-center justify-center px-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
                  <MessageCircle
                    size={28}
                    className="text-slate-400 dark:text-slate-500"
                  />
                </div>

                <h2 className="mt-4 text-base font-semibold text-slate-800 dark:text-slate-100">
                  No conversations
                </h2>

                <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
                  {search
                    ? "No conversations match your search."
                    : "Start a conversation from the Company Directory."}
                </p>

                {!search && (
                  <button
                    type="button"
                    onClick={
                      handleNewConversation
                    }
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700"
                  >
                    <Users size={15} />
                    Open Directory
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredConversations.map(
                  (conversation) => {
                    const active =
                      String(
                        conversation.id
                      ) ===
                      String(
                        selectedConversationId
                      );

                    const unread =
                      Number(
                        conversation.unread_count ||
                          0
                      );

                    return (
                      <button
                        key={
                          conversation.id
                        }
                        type="button"
                        onClick={() =>
                          handleSelectConversation(
                            conversation.id
                          )
                        }
                        className={[
                          "flex w-full min-w-0 items-center gap-3 px-5 py-4 text-left transition",
                          active
                            ? "bg-slate-100 dark:bg-slate-800"
                            : "hover:bg-slate-50 dark:hover:bg-slate-800/60",
                        ].join(" ")}
                      >
                        <div className="relative shrink-0">
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white dark:bg-slate-700">
                            {getInitials(
                              conversation.creator_first_name,
                              conversation.creator_last_name,
                              conversation.creator_email
                            )}
                          </div>

                          {unread > 0 && (
                            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white dark:bg-blue-500">
                              {unread > 99
                                ? "99+"
                                : unread}
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex min-w-0 items-center justify-between gap-2">
                            <h3
                              className={[
                                "min-w-0 truncate text-sm",
                                unread > 0
                                  ? "font-bold text-slate-950 dark:text-slate-100"
                                  : "font-semibold text-slate-800 dark:text-slate-200",
                              ].join(" ")}
                            >
                              {getConversationName(
                                conversation
                              )}
                            </h3>

                            <span className="shrink-0 text-[11px] text-slate-400 dark:text-slate-500">
                              {formatConversationTime(
                                conversation.latest_message_created_at ||
                                  conversation.updated_at ||
                                  conversation.created_at
                              )}
                            </span>
                          </div>

                          <p
                            className={[
                              "mt-1 truncate text-xs",
                              unread > 0
                                ? "font-medium text-slate-700 dark:text-slate-300"
                                : "text-slate-500 dark:text-slate-400",
                            ].join(" ")}
                          >
                            {conversation.latest_message ||
                              "No messages yet."}
                          </p>
                        </div>
                      </button>
                    );
                  }
                )}
              </div>
            )}
          </div>
        </aside>

        {/* =====================================================
            CHAT PANEL
        ===================================================== */}

        <main
          className={[
            "flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-50 dark:bg-slate-950",
            showMobileConversation
              ? "flex"
              : "hidden lg:flex",
          ].join(" ")}
        >
          {!selectedConversation ? (
            <div className="flex h-full min-w-0 flex-col items-center justify-center px-6 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
                <MessageCircle
                  size={34}
                  className="text-slate-400 dark:text-slate-500"
                />
              </div>

              <h2 className="mt-5 text-xl font-bold text-slate-900 dark:text-slate-100">
                Your messages
              </h2>

              <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
                Select a conversation or
                find someone in your Company
                Directory.
              </p>

              <button
                type="button"
                onClick={
                  handleNewConversation
                }
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                <Users size={16} />
                Open Directory
              </button>
            </div>
          ) : (
            <>
              {/* =================================================
                  CHAT HEADER
              ================================================= */}

              <header className="flex h-[76px] min-w-0 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={
                    handleBackToConversations
                  }
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden"
                >
                  <ChevronLeft size={21} />
                </button>

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white dark:bg-slate-700">
                  {getInitials(
                    selectedConversation.creator_first_name,
                    selectedConversation.creator_last_name,
                    selectedConversation.creator_email
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-base font-bold text-slate-900 dark:text-slate-100">
                    {getConversationName(
                      selectedConversation
                    )}
                  </h2>

                  <div className="mt-0.5 flex min-w-0 items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="shrink-0">
                      {selectedConversation.is_group
                        ? `${selectedConversation.member_count || 0} members`
                        : "Direct conversation"}
                    </span>

                    {selectedConversation.project_name && (
                      <>
                        <span className="shrink-0">
                          •
                        </span>

                        <span className="min-w-0 truncate">
                          {
                            selectedConversation.project_name
                          }
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div
                  className={[
                    "hidden shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium sm:flex",
                    socketConnected
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                      : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400",
                  ].join(" ")}
                >
                  {socketConnected ? (
                    <Check size={14} />
                  ) : (
                    <Loader2
                      size={14}
                      className="animate-spin"
                    />
                  )}

                  {socketConnected
                    ? "Live"
                    : "Connecting"}
                </div>

                <button
                  type="button"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  title="Conversation options"
                >
                  <MoreVertical size={19} />
                </button>
              </header>

              {/* =================================================
                  MESSAGE AREA
              ================================================= */}

              <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-6 sm:px-6">
                {loadingMessages ? (
                  <div className="flex h-full items-center justify-center">
                    <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                      <Loader2
                        size={20}
                        className="animate-spin"
                      />

                      Loading messages...
                    </div>
                  </div>
                ) : messages.length ===
                  0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
                      <MessageCircle
                        size={28}
                        className="text-slate-400 dark:text-slate-500"
                      />
                    </div>

                    <h3 className="mt-4 text-sm font-semibold text-slate-800 dark:text-slate-100">
                      No messages yet
                    </h3>

                    <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500 dark:text-slate-400">
                      Send the first message to
                      start the conversation.
                    </p>
                  </div>
                ) : (
                  <div className="mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-3">
                    {messages.map(
                      (message) => {
                        const isMine =
                          Boolean(
                            message.is_mine
                          );

                          const messageCreatedAt =
                            new Date(
                              message.created_at ||
                                0
                            ).getTime();

                          const hasBeenRead =
                            isMine &&
                            Number.isFinite(
                              messageCreatedAt
                            ) &&
                            Number.isFinite(
                              otherParticipantReadAt
                            ) &&
                            messageCreatedAt <=
                              otherParticipantReadAt;

                        const editing =
                          String(
                            editingMessageId
                          ) ===
                          String(
                            message.id
                          );

                        const deleting =
                          String(
                            deletingMessageId
                          ) ===
                          String(
                            message.id
                          );

                        return (
                          <div
                            key={
                              message.id
                            }
                            className={[
                              "group flex w-full min-w-0",
                              isMine
                                ? "justify-end"
                                : "justify-start",
                            ].join(" ")}
                          >
                            <div
                              className={[
                                "flex max-w-[85%] min-w-0 items-end gap-2 sm:max-w-[70%]",
                                isMine
                                  ? "flex-row-reverse"
                                  : "flex-row",
                              ].join(" ")}
                            >
                              {!isMine && (
                                <div className="mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                  {getInitials(
                                    message.sender_first_name,
                                    message.sender_last_name,
                                    message.sender_email
                                  )}
                                </div>
                              )}

                              <div className="relative min-w-0">
                                {!isMine && (
                                  <div className="mb-1 ml-1 truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                    {[
                                      message.sender_first_name,
                                      message.sender_last_name,
                                    ]
                                      .filter(
                                        Boolean
                                      )
                                      .join(" ") ||
                                      message.sender_email}
                                  </div>
                                )}

                                {editing ? (
                                  <div className="rounded-2xl border border-slate-300 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900">
                                    <textarea
                                      value={
                                        editingDraft
                                      }
                                      onChange={(
                                        event
                                      ) =>
                                        setEditingDraft(
                                          event.target.value
                                        )
                                      }
                                      rows={3}
                                      autoFocus
                                      disabled={
                                        savingEdit
                                      }
                                      className="w-full resize-none bg-transparent text-sm text-slate-800 outline-none disabled:opacity-60 dark:text-slate-100"
                                    />

                                    <div className="mt-2 flex justify-end gap-2">
                                      <button
                                        type="button"
                                        onClick={
                                          handleCancelEdit
                                        }
                                        disabled={
                                          savingEdit
                                        }
                                        className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800"
                                      >
                                        Cancel
                                      </button>

                                      <button
                                        type="button"
                                        disabled={
                                          savingEdit ||
                                          !editingDraft.trim()
                                        }
                                        onClick={
                                          handleSaveEdit
                                        }
                                        className="flex items-center gap-1.5 rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-700 dark:hover:bg-slate-600"
                                      >
                                        {savingEdit && (
                                          <Loader2
                                            size={12}
                                            className="animate-spin"
                                          />
                                        )}

                                        Save
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div
                                    className={[
                                      "relative min-w-0 rounded-2xl px-4 py-3 shadow-sm",
                                      isMine
                                        ? "rounded-br-md bg-slate-950 text-white dark:bg-slate-800"
                                        : "rounded-bl-md border border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100",
                                    ].join(" ")}
                                  >
                                    {message.message && (
                                      <p className="whitespace-pre-wrap break-words text-sm leading-6">
                                        {getMessageText(
                                          message
                                        )}
                                      </p>
                                    )}

                                    {message.attachment_url && (
                                      <a
                                        href={
                                          message.attachment_url
                                        }
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="mt-2 flex min-w-0 items-center gap-2 rounded-xl border border-white/20 bg-black/5 px-3 py-2 text-xs underline dark:bg-white/5"
                                      >
                                        <Paperclip
                                          size={14}
                                          className="shrink-0"
                                        />

                                        <span className="min-w-0 truncate">
                                          {message.attachment_name ||
                                            "Attachment"}
                                        </span>
                                      </a>
                                    )}

                                    <div
                                      className={[
                                        "mt-1.5 flex items-center justify-end gap-1.5 text-[10px]",
                                        isMine
                                          ? "text-slate-400"
                                          : "text-slate-400 dark:text-slate-500",
                                      ].join(" ")}
                                    >
                                      {message.is_edited && (
                                        <span>
                                          edited
                                        </span>
                                      )}

                                      <span>
                                        {formatMessageTime(
                                          message.created_at
                                        )}
                                      </span>

                                      {isMine && (
                                        <CheckCheck
                                          size={13}
                                          className={
                                            hasBeenRead
                                              ? "text-emerald-500"
                                              : "text-slate-400 dark:text-slate-500"
                                          }
                                          aria-label={
                                            hasBeenRead
                                              ? "Read"
                                              : "Unread"
                                          }
                                        />
                                      )}
                                    </div>

                                    {isMine && (
                                      <div className="absolute -right-2 -top-3 hidden group-hover:block">
                                        <div className="relative">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setOpenMenuId(
                                                (
                                                  current
                                                ) =>
                                                  String(
                                                    current
                                                  ) ===
                                                  String(
                                                    message.id
                                                  )
                                                    ? null
                                                    : message.id
                                              )
                                            }
                                            className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                                          >
                                            <MoreVertical
                                              size={14}
                                            />
                                          </button>

                                          {String(
                                            openMenuId
                                          ) ===
                                            String(
                                              message.id
                                            ) && (
                                            <div className="absolute right-0 top-8 z-20 w-32 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleStartEdit(
                                                    message
                                                  )
                                                }
                                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                                              >
                                                <Edit3
                                                  size={14}
                                                />

                                                Edit
                                              </button>

                                              <button
                                                type="button"
                                                disabled={
                                                  deleting
                                                }
                                                onClick={() =>
                                                  handleDeleteMessage(
                                                    message.id
                                                  )
                                                }
                                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/40"
                                              >
                                                {deleting ? (
                                                  <Loader2
                                                    size={14}
                                                    className="animate-spin"
                                                  />
                                                ) : (
                                                  <Trash2
                                                    size={14}
                                                  />
                                                )}

                                                Delete
                                              </button>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      }
                    )}

                    <div
                      ref={messagesEndRef}
                    />
                  </div>
                )}
              </div>

              {/* =================================================
                  COMPOSER
              ================================================= */}

              <div className="shrink-0 border-t border-slate-200 bg-white p-4 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="mx-auto max-w-4xl">
                  <div className="flex min-w-0 items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 transition focus-within:border-slate-400 focus-within:bg-white dark:border-slate-800 dark:bg-slate-950 dark:focus-within:border-slate-600 dark:focus-within:bg-slate-900">
                    <button
                      type="button"
                      className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      title="Attach file"
                    >
                      <Paperclip size={19} />
                    </button>

                    <textarea
                      ref={textareaRef}
                      value={draft}
                      onChange={(event) =>
                        setDraft(
                          event.target.value
                        )
                      }
                      onKeyDown={
                        handleComposerKeyDown
                      }
                      rows={1}
                      placeholder={
                        socketConnected
                          ? "Write a message..."
                          : "Connecting to messaging..."
                      }
                      disabled={
                        !socketConnected ||
                        sending
                      }
                      className="max-h-32 min-h-10 min-w-0 flex-1 resize-none bg-transparent px-1 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60 dark:text-slate-100 dark:placeholder:text-slate-500"
                    />

                    <button
                      type="button"
                      onClick={
                        handleSendMessage
                      }
                      disabled={
                        !socketConnected ||
                        !draft.trim() ||
                        sending
                      }
                      className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
                      title="Send message"
                    >
                      {sending ? (
                        <Loader2
                          size={18}
                          className="animate-spin"
                        />
                      ) : (
                        <Send size={18} />
                      )}
                    </button>
                  </div>

                  <p className="mt-2 px-1 text-[11px] text-slate-400 dark:text-slate-500">
                    Press Enter to send • Shift + Enter
                    for a new line
                  </p>
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}