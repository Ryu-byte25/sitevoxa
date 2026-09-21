import api from "./api";

function unwrap(response) {
  return response.data?.data ?? null;
}

export async function getClientDashboard() {
  return unwrap(await api.get("/clients/dashboard"));
}

export async function getClients() {
  return unwrap(await api.get("/clients")) ?? [];
}

export async function getClient(id) {
  if (!id) throw new Error("Client ID is required.");
  return unwrap(await api.get(`/clients/${id}`));
}

export async function createClient(data) {
  return unwrap(await api.post("/clients", data));
}

export async function updateClient(id, data) {
  if (!id) throw new Error("Client ID is required.");
  return unwrap(await api.patch(`/clients/${id}`, data));
}

export async function archiveClient(id) {
  if (!id) throw new Error("Client ID is required.");
  return unwrap(await api.post(`/clients/${id}/archive`));
}

export async function addClientContact(id, data) {
  return unwrap(await api.post(`/clients/${id}/contacts`, data));
}

export async function addClientNote(id, body) {
  return unwrap(await api.post(`/clients/${id}/notes`, { body }));
}

export async function recordClientPayment(id, data) {
  return unwrap(await api.post(`/clients/${id}/payments`, data));
}

export async function linkClientProject(clientId, projectId) {
  return unwrap(await api.post(`/clients/${clientId}/projects/${projectId}`));
}


export async function uploadClientDocument(clientId, file, metadata = {}) {
  const formData = new FormData();
  formData.append("file", file);
  if (metadata.name) formData.append("name", metadata.name);
  if (metadata.documentType) formData.append("documentType", metadata.documentType);
  if (metadata.description) formData.append("description", metadata.description);
  return unwrap(await api.post(`/clients/${clientId}/documents`, formData));
}

export async function getClientDocumentViewUrl(clientId, documentId) {
  return unwrap(await api.get(`/clients/${clientId}/documents/${documentId}/view-url`));
}

export async function deleteClientDocument(clientId, documentId) {
  return unwrap(await api.delete(`/clients/${clientId}/documents/${documentId}`));
}
