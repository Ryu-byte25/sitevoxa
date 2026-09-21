import api from "./api";

export async function getDashboard() {
  const response = await api.get("/dashboard/metrics");
  return response?.data?.data || null;
}
