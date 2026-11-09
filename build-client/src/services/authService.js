import api from "./api";

export async function login(credentials) {
  const response = await api.post("/auth/login", credentials);

  const data = response.data?.data;

  if (!data?.token) {
    throw new Error(
      "Login succeeded but no authentication token was returned."
    );
  }

  localStorage.setItem("buildsync-token", data.token);

  return data;
}

export async function register(companyData) {
  const response = await api.post("/auth/register", companyData);

  return response.data?.data;
}

export async function getCurrentUser() {
  const response = await api.get("/auth/me");

  return response.data?.data;
}

export function logout() {
  localStorage.removeItem("buildsync-token");
}

export function getToken() {
  return localStorage.getItem("buildsync-token");
}

export function isAuthenticated() {
  return Boolean(getToken());
}

export async function getGumroadActivation(token) {
  const response = await api.get("/payments/gumroad/activate", { params: { token } });
  return response.data?.data;
}

export async function activateGumroadAccount(payload) {
  const response = await api.post("/payments/gumroad/activate", payload);
  const data = response.data?.data;
  if (!data?.token) throw new Error("Activation succeeded but no authentication token was returned.");
  localStorage.setItem("buildsync-token", data.token);
  return data;
}


export async function getPaystackActivation(token) {
  const response = await api.get("/payments/paystack/activate", { params: { token } });
  return response.data?.data;
}

export async function activatePaystackAccount(payload) {
  const response = await api.post("/payments/paystack/activate", payload);
  const data = response.data?.data;
  if (!data?.token) throw new Error("Activation succeeded but no authentication token was returned.");
  localStorage.setItem("buildsync-token", data.token);
  return data;
}
