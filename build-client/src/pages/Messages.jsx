import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCheck,
  ChevronLeft,
  Edit3,
  Loader2,
  MessageCircle,
  MoreVertical,
  Plus,
  Search,
  Send,
  Trash2,
  Users,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import MessageAttachment from "@/components/messages/MessageAttachment";
import MessageComposerTools from "@/components/messages/MessageComposerTools";
import {
  createConversation,
  getConversations,
  getMessages,
  getConversationMembers,
  addConversationMember,
  removeConversationMember,
  updateGroupConversation,
  markConversationAsRead,
} from "@/services/messageService";
import { getCompanyMembers } from "@/services/companyService";
import { getProjects } from "@/services/projectService";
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

function getInitials(firstName, lastName, email) {
  const first = String(firstName || "").trim().charAt(0);
  const last = String(lastName || "").trim().charAt(0);
  if (first || last) return `${first}${last}`.toUpperCase();
  return String(email || "U").trim().charAt(0).toUpperCase();
}

function formatMessageTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function formatConversationTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }
  return date.toLocaleDateString([], { day: "numeric", month: "short" });
}

function getConversationName(conversation) {
  return conversation?.display_name || conversation?.title || conversation?.project_name || "Conversation";
}

function unwrapSocketPayload(payload, preferredKeys = []) {
  if (!payload) return null;
  if (payload.data && typeof payload.data === "object") return payload.data;
  for (const key of preferredKeys) {
    if (payload[key] && typeof payload[key] === "object") return payload[key];
  }
  return payload;
}

function normalizeMessage(message, currentUserId) {
  if (!message) return null;
  const senderId = message.sender_id || message.senderId || message.sender?.id || null;
  return {
    ...message,
    conversation_id: message.conversation_id || message.conversationId || null,
    sender_id: senderId,
    sender_first_name: message.sender_first_name || message.sender?.firstName || null,
    sender_last_name: message.sender_last_name || message.sender?.lastName || null,
    sender_email: message.sender_email || message.sender?.email || null,
    sender_avatar_url: message.sender_avatar_url || message.sender?.avatarUrl || null,
    attachment_url: message.attachment_url || message.attachmentUrl || null,
    attachment_name: message.attachment_name || message.attachmentName || null,
    attachment_type: message.attachment_type || message.attachmentType || null,
    is_edited: Boolean(message.is_edited ?? message.isEdited),
    edited_at: message.edited_at || message.editedAt || null,
    created_at: message.created_at || message.createdAt || null,
    updated_at: message.updated_at || message.updatedAt || null,
    is_mine: String(senderId) === String(currentUserId),
  };
}

function latestPreview(message) {
  if (message?.message?.trim()) return message.message.trim();
  if (message?.attachment_type?.startsWith?.("audio/")) return "Voice note";
  if (message?.attachment_type?.startsWith?.("image/")) return "Photo";
  if (message?.attachment_type?.startsWith?.("video/")) return "Video";
  if (message?.attachment_url) return message.attachment_name || "Attachment";
  return "New message";
}

export default function Messages() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedConversationId = searchParams.get("conversationId");

  const [conversations, setConversations] = useState([]);
  const [selectedConversationId, setSelectedConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [readReceipts, setReadReceipts] = useState({});
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editingDraft, setEditingDraft] = useState("");
  const [openMenuId, setOpenMenuId] = useState(null);
  const [showMobileConversation, setShowMobileConversation] = useState(false);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingMessageId, setDeletingMessageId] = useState(null);
  const [socketConnected, setSocketConnected] = useState(isMessageSocketConnected());
  const [error, setError] = useState("");
  const [showNewConversationMenu, setShowNewConversationMenu] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groupTitle, setGroupTitle] = useState("");
  const [directoryMembers, setDirectoryMembers] = useState([]);
  const [selectedGroupMembers, setSelectedGroupMembers] = useState([]);
  const [loadingGroupMembers, setLoadingGroupMembers] = useState(false);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [groupError, setGroupError] = useState("");
  const [projects, setProjects] = useState([]);
  const [groupProjectId, setGroupProjectId] = useState("");
  const [conversationMembers, setConversationMembers] = useState([]);
  const [showConversationInfo, setShowConversationInfo] = useState(false);
  const [messageSearch, setMessageSearch] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [managingMemberId, setManagingMemberId] = useState(null);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const selectedConversationRef = useRef(null);
  const conversationsRef = useRef([]);
  const loadConversationsRef = useRef(null);

  const selectedConversation = useMemo(
    () => conversations.find((item) => String(item.id) === String(selectedConversationId)) || null,
    [conversations, selectedConversationId]
  );

  const filteredConversations = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return conversations;
    return conversations.filter((conversation) =>
      getConversationName(conversation).toLowerCase().includes(query) ||
      String(conversation.latest_message || "").toLowerCase().includes(query)
    );
  }, [conversations, search]);

  const visibleMessages = useMemo(() => {
    const query = messageSearch.trim().toLowerCase();
    if (!query) return messages;
    return messages.filter((item) => String(item.message || "").toLowerCase().includes(query) || String(item.attachment_name || "").toLowerCase().includes(query));
  }, [messages, messageSearch]);

  const otherParticipantReadAt = useMemo(() => {
    if (!selectedConversationId || !selectedConversation) return null;
    const receipts = readReceipts[String(selectedConversationId)] || {};
    const values = Object.entries(receipts)
      .filter(([userId]) => String(userId) !== String(selectedConversation.current_user_id))
      .map(([, value]) => new Date(value).getTime())
      .filter(Number.isFinite);
    return values.length ? Math.max(...values) : null;
  }, [readReceipts, selectedConversation, selectedConversationId]);

  useEffect(() => { selectedConversationRef.current = selectedConversationId; }, [selectedConversationId]);
  useEffect(() => { conversationsRef.current = conversations; }, [conversations]);

  const scrollToBottom = useCallback((behavior = "smooth") => {
    requestAnimationFrame(() => messagesEndRef.current?.scrollIntoView({ behavior, block: "end" }));
  }, []);

  const loadConversations = useCallback(async () => {
    setLoadingConversations(true);
    setError("");
    try {
      const data = await getConversations();
      const normalized = Array.isArray(data) ? data : [];
      setConversations(normalized);
      setSelectedConversationId((current) => {
        if (current && normalized.some((item) => String(item.id) === String(current))) return current;
        if (requestedConversationId && normalized.some((item) => String(item.id) === String(requestedConversationId))) {
          return requestedConversationId;
        }
        return normalized[0]?.id || null;
      });
    } catch (requestError) {
      console.error("Unable to load conversations:", requestError);
      setError(requestError?.message || "Unable to load conversations.");
    } finally {
      setLoadingConversations(false);
    }
  }, [requestedConversationId]);

  useEffect(() => { loadConversationsRef.current = loadConversations; }, [loadConversations]);
  useEffect(() => { loadConversations(); }, [loadConversations]);

  useEffect(() => {
    if (!requestedConversationId || !conversations.length) return;
    if (conversations.some((item) => String(item.id) === String(requestedConversationId))) {
      setSelectedConversationId(requestedConversationId);
      setShowMobileConversation(true);
    }
  }, [requestedConversationId, conversations]);

  const addOrReplaceMessage = useCallback((rawMessage, forceMine = false) => {
    if (!rawMessage) return;
    const conversationId = rawMessage.conversation_id || rawMessage.conversationId || selectedConversationRef.current;
    const record = conversationsRef.current.find((item) => String(item.id) === String(conversationId));
    const normalized = normalizeMessage(rawMessage, record?.current_user_id);
    if (!normalized) return;
    if (forceMine) normalized.is_mine = true;

    if (String(conversationId) === String(selectedConversationRef.current)) {
      setMessages((current) => {
        const index = current.findIndex((item) => normalized.id && String(item.id) === String(normalized.id));
        if (index < 0) return [...current, normalized];
        const next = [...current];
        next[index] = { ...next[index], ...normalized };
        return next;
      });
      scrollToBottom();
    }

    setConversations((current) => {
      const index = current.findIndex((item) => String(item.id) === String(conversationId));
      if (index < 0) return current;
      const existing = current[index];
      const isCurrent = String(conversationId) === String(selectedConversationRef.current);
      const isOwn = String(normalized.sender_id) === String(existing.current_user_id);
      const updated = {
        ...existing,
        latest_message: latestPreview(normalized),
        latest_message_created_at: normalized.created_at || new Date().toISOString(),
        unread_count: isCurrent ? 0 : Number(existing.unread_count || 0) + (isOwn ? 0 : 1),
      };
      return [updated, ...current.filter((_, i) => i !== index)];
    });
  }, [scrollToBottom]);

  useEffect(() => {
    let mounted = true;
    let socket;
    const cleanups = [];
    const onConnect = () => mounted && setSocketConnected(true);
    const onDisconnect = () => mounted && setSocketConnected(false);

    try {
      socket = connectMessageSocket();
      socket.on("connect", onConnect);
      socket.on("disconnect", onDisconnect);

      cleanups.push(onNewMessage((payload) => {
        if (!mounted) return;
        const incoming = unwrapSocketPayload(payload, ["message"]);
        if (!incoming) return;
        addOrReplaceMessage(incoming);
        const conversationId = incoming.conversation_id || incoming.conversationId;
        const record = conversationsRef.current.find((item) => String(item.id) === String(conversationId));
        const senderId = incoming.sender_id || incoming.senderId || incoming.sender?.id;
        if (String(conversationId) === String(selectedConversationRef.current) && String(senderId) !== String(record?.current_user_id)) {
          markConversationAsRead(conversationId).catch(() => {});
          if (isMessageSocketConnected()) markConversationReadSocket(conversationId).catch(() => {});
        }
      }));

      cleanups.push(onMessageUpdated((payload) => {
        if (!mounted) return;
        const updated = unwrapSocketPayload(payload, ["message"]);
        if (updated) addOrReplaceMessage(updated);
      }));

      cleanups.push(onMessageDeleted((payload) => {
        if (!mounted) return;
        const deleted = unwrapSocketPayload(payload, ["message"]);
        const id = deleted?.id || deleted?.messageId || payload?.messageId || payload?.id;
        if (id) setMessages((current) => current.filter((item) => String(item.id) !== String(id)));
        loadConversationsRef.current?.();
      }));

      cleanups.push(onConversationRead((payload) => {
        if (!mounted) return;
        const read = unwrapSocketPayload(payload, ["read"]);
        const conversationId = read?.conversationId || read?.conversation_id;
        const userId = read?.userId || read?.user_id;
        const readAt = read?.readAt || read?.read_at;
        if (!conversationId || !userId || !readAt) return;
        setReadReceipts((current) => ({
          ...current,
          [String(conversationId)]: {
            ...(current[String(conversationId)] || {}),
            [String(userId)]: readAt,
          },
        }));
      }));

      cleanups.push(onConversationUpdated(() => loadConversationsRef.current?.()));
      cleanups.push(onConversationMemberAdded(() => loadConversationsRef.current?.()));
      cleanups.push(onConversationMemberRemoved(() => loadConversationsRef.current?.()));
      cleanups.push(onMessageError((payload) => mounted && setError(payload?.message || payload?.error || "A messaging operation failed.")));
      setSocketConnected(Boolean(socket?.connected));
    } catch (socketError) {
      console.error("Unable to initialize messaging socket:", socketError);
      setSocketConnected(false);
      setError(socketError?.message || "Unable to connect to messaging.");
    }

    return () => {
      mounted = false;
      cleanups.forEach((cleanup) => cleanup?.());
      socket?.off("connect", onConnect);
      socket?.off("disconnect", onDisconnect);
      disconnectMessageSocket();
    };
  }, [addOrReplaceMessage]);

  useEffect(() => {
    if (!selectedConversationId) { setMessages([]); return undefined; }
    let cancelled = false;
    async function loadSelected() {
      setLoadingMessages(true);
      setError("");
      try {
        const previous = selectedConversationRef.current;
        if (previous && String(previous) !== String(selectedConversationId)) {
          try { leaveConversation(previous); } catch { /* noop */ }
        }
        selectedConversationRef.current = selectedConversationId;
        try { joinConversation(selectedConversationId); } catch { /* noop */ }

        const data = await getMessages(selectedConversationId, { limit: 100 });
        if (cancelled) return;
        const record = conversationsRef.current.find((item) => String(item.id) === String(selectedConversationId));
        setMessages((Array.isArray(data) ? data : []).map((item) => normalizeMessage(item, record?.current_user_id)));

        try {
          const members = await getConversationMembers(selectedConversationId);
          const receipts = {};
          (Array.isArray(members) ? members : []).forEach((member) => {
            const id = member.user_id || member.userId || member.user?.id;
            const at = member.last_read_at || member.lastReadAt;
            if (id && at) receipts[String(id)] = at;
          });
          setReadReceipts((current) => ({ ...current, [String(selectedConversationId)]: receipts }));
          setConversationMembers(Array.isArray(members) ? members : []);
        } catch { /* receipts are non-critical */ }

        await markConversationAsRead(selectedConversationId).catch(() => {});
        if (isMessageSocketConnected()) await markConversationReadSocket(selectedConversationId).catch(() => {});
        if (cancelled) return;
        setConversations((current) => current.map((item) => String(item.id) === String(selectedConversationId) ? { ...item, unread_count: 0 } : item));
        setShowMobileConversation(true);
        scrollToBottom("auto");
      } catch (requestError) {
        if (!cancelled) {
          console.error("Unable to load messages:", requestError);
          setMessages([]);
          setError(requestError?.message || "Unable to load messages.");
        }
      } finally {
        if (!cancelled) setLoadingMessages(false);
      }
    }
    loadSelected();
    return () => { cancelled = true; };
  }, [selectedConversationId, scrollToBottom]);

  const handleSendMessage = useCallback(async () => {
    const rawText = draft.trim();
    const text = replyTo ? `↩ Reply to ${[replyTo.sender_first_name, replyTo.sender_last_name].filter(Boolean).join(" ") || replyTo.sender_email || "message"}: “${String(replyTo.message || replyTo.attachment_name || "Attachment").slice(0, 90)}”\n${rawText}` : rawText;
    if (!selectedConversationId || !text || sending) return;
    setSending(true);
    setError("");
    try {
      const sent = await sendMessageSocket({ conversationId: selectedConversationId, message: text });
      if (sent) addOrReplaceMessage(sent, true);
      setDraft("");
      setReplyTo(null);
      scrollToBottom();
    } catch (socketError) {
      console.error("Unable to send message:", socketError);
      setError(socketError?.message || "Unable to send message.");
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  }, [addOrReplaceMessage, draft, replyTo, scrollToBottom, selectedConversationId, sending]);

  const handleComposerKeyDown = useCallback((event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  }, [handleSendMessage]);

  const handleMediaSent = useCallback((sent) => {
    if (sent) addOrReplaceMessage(sent, true);
    scrollToBottom();
  }, [addOrReplaceMessage, scrollToBottom]);

  const handleMediaError = useCallback((mediaError) => {
    console.error("Unable to send attachment:", mediaError);
    setError(mediaError?.message || "Unable to send attachment.");
  }, []);

  const handleSaveEdit = useCallback(async () => {
    const text = editingDraft.trim();
    if (!editingMessageId || !text || savingEdit) return;
    setSavingEdit(true);
    setError("");
    try {
      const updated = await editMessageSocket({ messageId: editingMessageId, message: text });
      if (updated) addOrReplaceMessage(updated, true);
      setEditingMessageId(null);
      setEditingDraft("");
    } catch (socketError) {
      setError(socketError?.message || "Unable to edit message.");
    } finally {
      setSavingEdit(false);
    }
  }, [addOrReplaceMessage, editingDraft, editingMessageId, savingEdit]);

  const handleDeleteMessage = useCallback(async (messageId) => {
    if (!messageId || deletingMessageId || !window.confirm("Delete this message?")) return;
    setDeletingMessageId(messageId);
    setOpenMenuId(null);
    setError("");
    try {
      await deleteMessageSocket(messageId);
      setMessages((current) => current.filter((item) => String(item.id) !== String(messageId)));
      await loadConversations();
    } catch (socketError) {
      setError(socketError?.message || "Unable to delete message.");
    } finally {
      setDeletingMessageId(null);
    }
  }, [deletingMessageId, loadConversations]);

  const openGroupModal = useCallback(async () => {
    setShowGroupModal(true);
    setGroupTitle("");
    setSelectedGroupMembers([]);
    setGroupError("");
    setLoadingGroupMembers(true);
    try {
      const [data, projectData] = await Promise.all([getCompanyMembers(), getProjects().catch(() => [])]);
      setProjects(Array.isArray(projectData) ? projectData : []);
      setGroupProjectId("");
      setDirectoryMembers((Array.isArray(data) ? data : []).filter((member) => member?.user_id || member?.userId));
    } catch (requestError) {
      setGroupError(requestError?.message || "Unable to load company members.");
    } finally {
      setLoadingGroupMembers(false);
    }
  }, []);

  const toggleGroupMember = useCallback((userId) => {
    setSelectedGroupMembers((current) => current.includes(userId) ? current.filter((id) => id !== userId) : [...current, userId]);
  }, []);

  const handleCreateGroup = useCallback(async () => {
    const title = groupTitle.trim();
    if (!title) { setGroupError("Group name is required."); return; }
    if (selectedGroupMembers.length < 1) { setGroupError("Select at least one team member."); return; }
    setCreatingGroup(true);
    setGroupError("");
    try {
      const conversation = await createConversation({ title, projectId: groupProjectId || null, isGroup: true, memberIds: selectedGroupMembers });
      const id = conversation?.id || conversation?.conversation_id || conversation?.conversationId;
      if (!id) throw new Error("Group created but no conversation ID was returned.");
      setShowGroupModal(false);
      await loadConversations();
      setSelectedConversationId(id);
      setShowMobileConversation(true);
    } catch (requestError) {
      setGroupError(requestError?.message || "Unable to create group chat.");
    } finally {
      setCreatingGroup(false);
    }
  }, [groupTitle, groupProjectId, selectedGroupMembers, loadConversations]);

  return (
    <div className="flex h-[calc(100dvh-7rem)] min-h-0 w-full overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="flex h-full min-h-0 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <aside className={["flex h-full w-full flex-col overflow-hidden border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:w-[360px] lg:min-w-[360px]", showMobileConversation ? "hidden lg:flex" : "flex"].join(" ")}>
          <div className="shrink-0 border-b border-slate-200 px-5 pb-4 pt-5 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-tight">Messages</h1>
                <p className="mt-1 truncate text-sm text-slate-500 dark:text-slate-400">Stay connected with your team.</p>
              </div>
              <div className="relative ml-3"><button type="button" onClick={() => setShowNewConversationMenu((current) => !current)} className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-slate-800" title="New conversation" aria-label="New conversation"><Plus size={19} /></button>{showNewConversationMenu && <><button type="button" className="fixed inset-0 z-40 cursor-default" aria-label="Close new conversation menu" onClick={() => setShowNewConversationMenu(false)} /><div className="absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 text-slate-800 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"><button type="button" onClick={() => { setShowNewConversationMenu(false); navigate("/directory"); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800"><MessageCircle size={17} /><div><div className="text-sm font-semibold">Direct message</div><div className="text-[11px] text-slate-500">Talk with one person</div></div></button><button type="button" onClick={() => { setShowNewConversationMenu(false); openGroupModal(); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800"><Users size={17} /><div><div className="text-sm font-semibold">Create group</div><div className="text-[11px] text-slate-500">Chat with multiple team members</div></div></button></div></>}</div>
            </div>
            <div className="relative mt-4">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search conversations..." className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm outline-none focus:border-slate-400 dark:border-slate-800 dark:bg-slate-950" />
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs">
              {socketConnected ? <><Wifi size={14} className="text-emerald-500" /><span className="text-emerald-600 dark:text-emerald-400">Real-time connected</span></> : <><WifiOff size={14} className="text-amber-500" /><span className="text-amber-600 dark:text-amber-400">Reconnecting...</span></>}
            </div>
          </div>

          {error && <div className="mx-4 mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400"><AlertCircle size={17} className="mt-0.5 shrink-0" /><div className="min-w-0 flex-1 break-words">{error}</div><button type="button" onClick={() => setError("")}><X size={16} /></button></div>}

          <div className="min-h-0 flex-1 overflow-y-auto">
            {loadingConversations ? <div className="flex h-48 items-center justify-center"><Loader2 size={24} className="animate-spin text-slate-400" /></div> : filteredConversations.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-8 text-center"><MessageCircle size={30} className="text-slate-400" /><h2 className="mt-4 font-semibold">No conversations</h2><p className="mt-1 text-sm text-slate-500">{search ? "No conversations match your search." : "Start a conversation from the Company Directory."}</p>{!search && <button type="button" onClick={() => navigate("/directory")} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-semibold text-white"><Users size={15} />Open Directory</button>}</div>
            ) : <div className="divide-y divide-slate-100 dark:divide-slate-800">{filteredConversations.map((conversation) => {
              const active = String(conversation.id) === String(selectedConversationId);
              const unread = Number(conversation.unread_count || 0);
              return <button key={conversation.id} type="button" onClick={() => { setSelectedConversationId(conversation.id); setShowMobileConversation(true); setOpenMenuId(null); setError(""); }} className={["flex w-full items-center gap-3 px-5 py-4 text-left transition", active ? "bg-slate-100 dark:bg-slate-800" : "hover:bg-slate-50 dark:hover:bg-slate-800/60"].join(" ")}>
                <div className="relative shrink-0"><div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white dark:bg-slate-700">{getInitials(conversation.creator_first_name, conversation.creator_last_name, conversation.creator_email)}</div>{unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">{unread > 99 ? "99+" : unread}</span>}</div>
                <div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><h3 className={["truncate text-sm", unread ? "font-bold" : "font-semibold"].join(" ")}>{getConversationName(conversation)}</h3><span className="shrink-0 text-[11px] text-slate-400">{formatConversationTime(conversation.latest_message_created_at || conversation.updated_at || conversation.created_at)}</span></div><p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">{conversation.latest_message || "No messages yet."}</p></div>
              </button>;
            })}</div>}
          </div>
        </aside>

        <main className={["flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-50 dark:bg-slate-950", showMobileConversation ? "flex" : "hidden lg:flex"].join(" ")}>
          {!selectedConversation ? <div className="flex h-full flex-col items-center justify-center px-6 text-center"><MessageCircle size={38} className="text-slate-400" /><h2 className="mt-5 text-xl font-bold">Your messages</h2><p className="mt-2 text-sm text-slate-500">Select a conversation or find someone in your Company Directory.</p></div> : <>
            <header className="flex h-[76px] shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
              <button type="button" onClick={() => setShowMobileConversation(false)} className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"><ChevronLeft size={21} /></button>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white dark:bg-slate-700">{getInitials(selectedConversation.creator_first_name, selectedConversation.creator_last_name, selectedConversation.creator_email)}</div>
              <div className="min-w-0 flex-1"><h2 className="truncate text-base font-bold">{getConversationName(selectedConversation)}</h2><div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{selectedConversation.is_group ? `${selectedConversation.member_count || 0} members` : "Direct conversation"}{selectedConversation.project_name ? ` • ${selectedConversation.project_name}` : ""}</div></div>
              <button type="button" onClick={async () => { setShowConversationInfo(true); try { const data = await getCompanyMembers(); setDirectoryMembers(Array.isArray(data) ? data : []); } catch { /* member list already has current participants */ } }} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" title="Conversation info"><Users size={17} /></button><div className={["hidden items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium sm:flex", socketConnected ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400" : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"].join(" ")}>{socketConnected ? <Check size={14} /> : <Loader2 size={14} className="animate-spin" />}{socketConnected ? "Live" : "Connecting"}</div>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6">
              <div className="mx-auto mb-4 flex w-full max-w-4xl items-center gap-2"><Search size={15} className="text-slate-400" /><input value={messageSearch} onChange={(e) => setMessageSearch(e.target.value)} placeholder="Search in this conversation..." className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none dark:border-slate-800 dark:bg-slate-900" />{selectedConversation.project_id && <button type="button" onClick={() => setDraft(`📌 Project: ${selectedConversation.project_name || "Open project"} — /projects/${selectedConversation.project_id}`)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold dark:border-slate-800 dark:bg-slate-900">Share project</button>}</div>{loadingMessages ? <div className="flex h-full items-center justify-center gap-3 text-sm text-slate-500"><Loader2 size={20} className="animate-spin" />Loading messages...</div> : visibleMessages.length === 0 ? <div className="flex h-full flex-col items-center justify-center text-center"><MessageCircle size={30} className="text-slate-400" /><h3 className="mt-4 text-sm font-semibold">No messages yet</h3><p className="mt-1 text-xs text-slate-500">Send the first message to start the conversation.</p></div> : (
                <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">{visibleMessages.map((message) => {
                  const isMine = Boolean(message.is_mine);
                  const created = new Date(message.created_at || 0).getTime();
                  const hasBeenRead = isMine && Number.isFinite(created) && Number.isFinite(otherParticipantReadAt) && created <= otherParticipantReadAt;
                  const editing = String(editingMessageId) === String(message.id);
                  const deleting = String(deletingMessageId) === String(message.id);
                  return <div key={message.id} className={["group flex w-full", isMine ? "justify-end" : "justify-start"].join(" ")}><div className={["flex max-w-[88%] items-end gap-2 sm:max-w-[72%]", isMine ? "flex-row-reverse" : "flex-row"].join(" ")}>
                    {!isMine && <div className="mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{getInitials(message.sender_first_name, message.sender_last_name, message.sender_email)}</div>}
                    <div className="relative min-w-0">{!isMine && <div className="mb-1 ml-1 truncate text-[11px] font-semibold text-slate-500">{[message.sender_first_name, message.sender_last_name].filter(Boolean).join(" ") || message.sender_email}</div>}
                      {editing ? <div className="rounded-2xl border border-slate-300 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900"><textarea value={editingDraft} onChange={(e) => setEditingDraft(e.target.value)} rows={3} autoFocus disabled={savingEdit} className="w-full resize-none bg-transparent text-sm outline-none" /><div className="mt-2 flex justify-end gap-2"><button type="button" onClick={() => { setEditingMessageId(null); setEditingDraft(""); }} className="rounded-lg px-3 py-1.5 text-xs">Cancel</button><button type="button" disabled={savingEdit || !editingDraft.trim()} onClick={handleSaveEdit} className="flex items-center gap-1.5 rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">{savingEdit && <Loader2 size={12} className="animate-spin" />}Save</button></div></div> : (
                        <div className={["relative min-w-0 rounded-2xl px-4 py-3 shadow-sm", isMine ? "rounded-br-md bg-slate-950 text-white dark:bg-slate-800" : "rounded-bl-md border border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"].join(" ")}>
                          {message.message && <p className="whitespace-pre-wrap break-words text-sm leading-6">{message.message}</p>}
                          {message.attachment_url && <MessageAttachment conversationId={selectedConversationId} message={message} isMine={isMine} />}
                          <div className="mt-1.5 flex items-center justify-end gap-1.5 text-[10px] text-slate-400">{message.is_edited && <span>edited</span>}<span>{formatMessageTime(message.created_at)}</span>{isMine && <CheckCheck size={13} className={hasBeenRead ? "text-emerald-500" : "text-slate-400"} aria-label={hasBeenRead ? "Read" : "Unread"} />}</div>
                          <button type="button" onClick={() => setReplyTo(message)} className={["absolute top-1/2 -translate-y-1/2 rounded-full p-1.5 text-slate-400 opacity-0 transition group-hover:opacity-100 hover:bg-slate-200 dark:hover:bg-slate-700", isMine ? "-left-8" : "-right-8"].join(" ")} title="Reply">↩</button>{isMine && <div className="absolute -left-11 top-1 z-30"><div className="relative"><button type="button" onClick={() => setOpenMenuId((current) => String(current) === String(message.id) ? null : message.id)} className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-md dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300" title="Message actions" aria-label="Message actions"><MoreVertical size={18} /></button>{String(openMenuId) === String(message.id) && <div className="absolute left-0 top-10 z-40 w-32 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-slate-800 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">{message.message?.trim() && <button type="button" onClick={() => { setEditingMessageId(message.id); setEditingDraft(message.message || ""); setOpenMenuId(null); }} className="flex w-full items-center gap-2 px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800"><Edit3 size={14} />Edit</button>}<button type="button" disabled={deleting} onClick={() => handleDeleteMessage(message.id)} className="flex w-full items-center gap-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/30">{deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}Delete</button></div>}</div></div>}
                        </div>
                      )}
                    </div>
                  </div></div>;
                })}<div ref={messagesEndRef} /></div>
              )}
            </div>

            <div className="shrink-0 border-t border-slate-200 bg-white p-4 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="mx-auto max-w-4xl">
                {replyTo && <div className="mb-2 flex items-center justify-between rounded-xl border-l-4 border-slate-500 bg-slate-50 px-3 py-2 text-xs dark:bg-slate-950"><div className="min-w-0"><div className="font-semibold">Replying to {[replyTo.sender_first_name, replyTo.sender_last_name].filter(Boolean).join(" ") || replyTo.sender_email || "message"}</div><div className="truncate text-slate-500">{replyTo.message || replyTo.attachment_name || "Attachment"}</div></div><button type="button" onClick={() => setReplyTo(null)}><X size={15} /></button></div>}
                <div className="flex min-w-0 items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 transition focus-within:border-slate-400 focus-within:bg-white dark:border-slate-800 dark:bg-slate-950 dark:focus-within:border-slate-600 dark:focus-within:bg-slate-900">
                  <MessageComposerTools conversationId={selectedConversationId} disabled={!socketConnected || sending} onSent={handleMediaSent} onError={handleMediaError} />
                  <textarea ref={textareaRef} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={handleComposerKeyDown} rows={1} placeholder={socketConnected ? "Write a message..." : "Connecting to messaging..."} disabled={!socketConnected || sending} className="max-h-32 min-h-10 min-w-0 flex-1 resize-none bg-transparent px-1 py-2.5 text-sm outline-none placeholder:text-slate-400 disabled:opacity-60" />
                  <button type="button" onClick={handleSendMessage} disabled={!socketConnected || !draft.trim() || sending} className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 dark:bg-slate-700 dark:disabled:bg-slate-800" title="Send message">{sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}</button>
                </div>
                <p className="mt-2 px-1 text-[11px] text-slate-400">Attach files, take photos or record voice notes • Enter to send • Shift + Enter for a new line</p>
              </div>
            </div>
          </>}
        </main>
      </div>

      {showConversationInfo && selectedConversation && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowConversationInfo(false); }}><div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900"><div className="flex items-center justify-between"><div><h2 className="font-bold">{getConversationName(selectedConversation)}</h2><p className="text-xs text-slate-500">{selectedConversation.is_group ? `${conversationMembers.length} members` : "Direct conversation"}</p></div><button type="button" onClick={() => setShowConversationInfo(false)}><X size={18} /></button></div>{selectedConversation.project_name && <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-950">Linked project: <strong>{selectedConversation.project_name}</strong></div>}<div className="mt-4 max-h-72 space-y-1 overflow-y-auto">{conversationMembers.map((member) => { const id = member.user_id || member.userId; const mine = String(id) === String(selectedConversation.current_user_id); const creator = String(id) === String(selectedConversation.created_by); return <div key={id} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-slate-50 dark:hover:bg-slate-800"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-white">{getInitials(member.first_name, member.last_name, member.email)}</div><div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{[member.first_name, member.last_name].filter(Boolean).join(" ") || member.email}{mine ? " (You)" : ""}</div><div className="text-[11px] text-slate-500">{creator ? "Group creator" : member.last_read_at ? `Read ${formatConversationTime(member.last_read_at)}` : "Not read yet"}</div></div>{selectedConversation.is_group && String(selectedConversation.created_by) === String(selectedConversation.current_user_id) && !mine && <button type="button" disabled={managingMemberId === id} onClick={async () => { setManagingMemberId(id); try { await removeConversationMember(selectedConversation.id, id); const members = await getConversationMembers(selectedConversation.id); setConversationMembers(members); await loadConversations(); } catch (e) { setError(e?.message || "Unable to remove member."); } finally { setManagingMemberId(null); } }} className="rounded-lg px-2 py-1 text-xs text-red-600 hover:bg-red-50">Remove</button>}</div>; })}</div>{selectedConversation.is_group && String(selectedConversation.created_by) === String(selectedConversation.current_user_id) && <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800"><select defaultValue="" onChange={async (e) => { const id = e.target.value; if (!id) return; setManagingMemberId(id); try { await addConversationMember(selectedConversation.id, id); const members = await getConversationMembers(selectedConversation.id); setConversationMembers(members); await loadConversations(); } catch(err) { setError(err?.message || "Unable to add member."); } finally { setManagingMemberId(null); e.target.value = ""; } }} className="mb-2 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"><option value="">+ Add team member</option>{directoryMembers.filter((m) => { const id = m.user_id || m.userId; return id && !conversationMembers.some((cm) => String(cm.user_id || cm.userId) === String(id)); }).map((m) => { const id = m.user_id || m.userId; return <option key={id} value={id}>{[m.first_name || m.firstName, m.last_name || m.lastName].filter(Boolean).join(" ") || m.email}</option>; })}</select><button type="button" onClick={async () => { const next = window.prompt("Group name", selectedConversation.title || ""); if (!next?.trim()) return; try { await updateGroupConversation(selectedConversation.id, { title: next.trim(), projectId: selectedConversation.project_id || null }); await loadConversations(); } catch(e) { setError(e?.message || "Unable to rename group."); } }} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-700">Rename group</button></div>}</div></div>}

      {showGroupModal && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !creatingGroup) setShowGroupModal(false); }}>
        <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-800"><div><h2 className="text-lg font-bold">Create group chat</h2><p className="mt-1 text-xs text-slate-500">Bring your SiteVoxa team into one conversation.</p></div><button type="button" disabled={creatingGroup} onClick={() => setShowGroupModal(false)} className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={18} /></button></div>
          <div className="space-y-4 p-5">
            <div><label className="mb-1.5 block text-xs font-semibold">Group name</label><input value={groupTitle} onChange={(e) => setGroupTitle(e.target.value)} placeholder="e.g. Sunrise Estate — Site Team" maxLength={255} className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-slate-400 dark:border-slate-700 dark:bg-slate-950" /></div>
            <div><label className="mb-1.5 block text-xs font-semibold">Link to project <span className="font-normal text-slate-400">(optional)</span></label><select value={groupProjectId} onChange={(e) => setGroupProjectId(e.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none dark:border-slate-700 dark:bg-slate-950"><option value="">General group</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></div><div><div className="mb-2 flex items-center justify-between"><label className="text-xs font-semibold">Members</label><span className="text-[11px] text-slate-500">{selectedGroupMembers.length} selected</span></div><div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700">{loadingGroupMembers ? <div className="flex h-32 items-center justify-center"><Loader2 size={20} className="animate-spin" /></div> : directoryMembers.length === 0 ? <div className="p-5 text-center text-sm text-slate-500">No active company members found.</div> : directoryMembers.map((member) => { const id = member.user_id || member.userId; const name = [member.first_name || member.firstName, member.last_name || member.lastName].filter(Boolean).join(" ") || member.email || "Team member"; const selected = selectedGroupMembers.includes(id); return <button key={id} type="button" onClick={() => toggleGroupMember(id)} className="flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">{getInitials(member.first_name || member.firstName, member.last_name || member.lastName, member.email)}</div><div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{name}</div><div className="truncate text-xs text-slate-500">{member.role_name || member.role || member.email}</div></div><div className={["flex h-5 w-5 items-center justify-center rounded-md border", selected ? "border-slate-950 bg-slate-950 text-white dark:border-white dark:bg-white dark:text-slate-950" : "border-slate-300 dark:border-slate-600"].join(" ")}>{selected && <Check size={13} />}</div></button>; })}</div></div>
            {groupError && <div className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-xs text-red-700 dark:bg-red-950/30 dark:text-red-400"><AlertCircle size={15} className="mt-0.5 shrink-0" />{groupError}</div>}
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-200 p-4 dark:border-slate-800"><button type="button" disabled={creatingGroup} onClick={() => setShowGroupModal(false)} className="rounded-xl px-4 py-2.5 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800">Cancel</button><button type="button" disabled={creatingGroup || !groupTitle.trim() || selectedGroupMembers.length < 1} onClick={handleCreateGroup} className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 dark:bg-white dark:text-slate-950">{creatingGroup ? <Loader2 size={16} className="animate-spin" /> : <Users size={16} />}Create group</button></div>
        </div>
      </div>}
    </div>
  );
}
