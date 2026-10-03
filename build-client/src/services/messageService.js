import api from "./api";

function normalizeError(error, fallbackMessage) {
  const responseData = error?.response?.data;
  const normalized = new Error(
    responseData?.message || error?.message || fallbackMessage
  );
  normalized.status = error?.response?.status;
  normalized.code = responseData?.code;
  normalized.response = error?.response;
  return normalized;
}

export async function getConversations() {
  try {
    const response = await api.get("/messages/conversations");
    return response?.data?.data ?? response?.data?.conversations ?? response?.data ?? [];
  } catch (error) { throw normalizeError(error, "Unable to load conversations."); }
}

export async function getConversation(conversationId) {
  if (!conversationId) throw new Error("Conversation ID is required.");
  try {
    const response = await api.get(`/messages/conversations/${conversationId}`);
    return response?.data?.data ?? response?.data?.conversation ?? response?.data;
  } catch (error) { throw normalizeError(error, "Unable to load conversation."); }
}

export async function createConversation({ title = null, projectId = null, isGroup = false, memberIds = [] }) {
  try {
    const response = await api.post("/messages/conversations", { title, projectId, isGroup, memberIds });
    return response?.data?.data ?? response?.data?.conversation ?? response?.data;
  } catch (error) { throw normalizeError(error, "Unable to create conversation."); }
}

export async function getMessages(conversationId, { limit = 50, before = null } = {}) {
  if (!conversationId) throw new Error("Conversation ID is required.");
  try {
    const params = { limit };
    if (before) params.before = before;
    const response = await api.get(`/messages/conversations/${conversationId}/messages`, { params });
    return response?.data?.data ?? response?.data?.messages ?? response?.data ?? [];
  } catch (error) { throw normalizeError(error, "Unable to load messages."); }
}

export async function uploadMessageAttachment(conversationId, file, onUploadProgress) {
  if (!conversationId) throw new Error("Conversation ID is required.");
  if (!file) throw new Error("Choose a file to upload.");
  const formData = new FormData();
  formData.append("file", file);
  try {
    const response = await api.post(
      `/messages/conversations/${conversationId}/attachments`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" }, onUploadProgress }
    );
    return response?.data?.data ?? response?.data;
  } catch (error) { throw normalizeError(error, "Unable to upload attachment."); }
}

export async function getMessageAttachmentUrl(conversationId, key) {
  if (!conversationId || !key) throw new Error("Attachment information is incomplete.");
  try {
    const response = await api.get(
      `/messages/conversations/${conversationId}/attachments/url`,
      { params: { key } }
    );
    return response?.data?.data?.url ?? response?.data?.url ?? null;
  } catch (error) { throw normalizeError(error, "Unable to open attachment."); }
}

export async function createMessage({ conversationId, message = null, attachmentUrl = null, attachmentName = null, attachmentType = null }) {
  if (!conversationId) throw new Error("Conversation ID is required.");
  if (!String(message || "").trim() && !attachmentUrl) throw new Error("Message content or an attachment is required.");
  try {
    const response = await api.post(`/messages/conversations/${conversationId}/messages`, {
      message: message ? String(message).trim() : null,
      attachmentUrl, attachmentName, attachmentType,
    });
    return response?.data?.data ?? response?.data?.message ?? response?.data;
  } catch (error) { throw normalizeError(error, "Unable to send message."); }
}

export async function updateMessage(messageId, message) {
  if (!messageId) throw new Error("Message ID is required.");
  if (!String(message || "").trim()) throw new Error("Message content is required.");
  try {
    const response = await api.patch(`/messages/${messageId}`, { message: String(message).trim() });
    return response?.data?.data ?? response?.data?.message ?? response?.data;
  } catch (error) { throw normalizeError(error, "Unable to edit message."); }
}

export async function deleteMessage(messageId) {
  if (!messageId) throw new Error("Message ID is required.");
  try {
    const response = await api.delete(`/messages/${messageId}`);
    return response?.data?.data ?? response?.data?.message ?? response?.data;
  } catch (error) { throw normalizeError(error, "Unable to delete message."); }
}

export async function markConversationAsRead(conversationId) {
  if (!conversationId) throw new Error("Conversation ID is required.");
  try {
    const response = await api.patch(`/messages/conversations/${conversationId}/read`);
    return response?.data?.data ?? response?.data;
  } catch (error) { throw normalizeError(error, "Unable to mark conversation as read."); }
}

export async function getConversationMembers(conversationId) {
  if (!conversationId) throw new Error("Conversation ID is required.");
  try {
    const response = await api.get(`/messages/conversations/${conversationId}/members`);
    return response?.data?.data ?? response?.data?.members ?? response?.data ?? [];
  } catch (error) { throw normalizeError(error, "Unable to load conversation members."); }
}

export async function addConversationMember(conversationId, userId) {
  if (!conversationId) throw new Error("Conversation ID is required.");
  if (!userId) throw new Error("User ID is required.");
  try {
    const response = await api.post(`/messages/conversations/${conversationId}/members`, { userId });
    return response?.data?.data ?? response?.data?.member ?? response?.data;
  } catch (error) { throw normalizeError(error, "Unable to add conversation member."); }
}

export async function removeConversationMember(conversationId, userId) {
  if (!conversationId) throw new Error("Conversation ID is required.");
  if (!userId) throw new Error("User ID is required.");
  try {
    const response = await api.delete(`/messages/conversations/${conversationId}/members/${userId}`);
    return response?.data?.data ?? response?.data?.member ?? response?.data;
  } catch (error) { throw normalizeError(error, "Unable to remove conversation member."); }
}

export async function getUnreadMessageCount() {
  try {
    const response = await api.get("/messages/unread-count");
    return Number(response?.data?.data?.unreadCount ?? response?.data?.unreadCount ?? response?.data?.data ?? response?.data ?? 0);
  } catch (error) { throw normalizeError(error, "Unable to load unread message count."); }
}


export async function updateGroupConversation(conversationId, { title, projectId = null }) {
  if (!conversationId) throw new Error("Conversation ID is required.");
  try {
    const response = await api.patch(`/messages/conversations/${conversationId}`, { title, projectId });
    return response?.data?.data ?? response?.data;
  } catch (error) { throw normalizeError(error, "Unable to update group."); }
}
