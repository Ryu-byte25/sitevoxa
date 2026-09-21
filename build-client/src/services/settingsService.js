import api from "./api";

export async function getSettings() {
  const response = await api.get("/settings");
  return response.data?.data;
}

export async function updateProfile(payload) {
  const response = await api.patch("/settings/profile", payload);
  return response.data?.data;
}

export async function updateCompany(payload) {
  const response = await api.patch("/settings/company", payload);
  return response.data?.data;
}

export async function updateNotifications(notifications) {
  const response = await api.patch("/settings/notifications", { notifications });
  return response.data?.data;
}

export async function updatePreferences(payload) {
  const response = await api.patch("/settings/preferences", payload);
  return response.data?.data;
}

export async function changePassword(payload) {
  const response = await api.patch("/settings/password", payload);
  return response.data;
}
