import api from "./api";

export async function uploadMessageAttachment(conversationId, file) {
  if (!conversationId || !file) throw new Error("Conversation and file are required.");

  const form = new FormData();
  form.append("file", file, file.name || "attachment");

  const response = await api.post(
    `/messages/conversations/${conversationId}/attachments`,
    form,
    { headers: { "Content-Type": "multipart/form-data" } }
  );

  return response?.data?.data;
}

export async function getMessageAttachmentUrl(conversationId, key) {
  const response = await api.get(
    `/messages/conversations/${conversationId}/attachments/url`,
    { params: { key } }
  );
  return response?.data?.data?.url;
}
