import api from "@/services/api";
export const erpService = {
  summary: async () => (await api.get("/erp/summary")).data.data,
  list: async (resource) => (await api.get(`/erp/${resource}`)).data.data,
  create: async (resource, payload) => (await api.post(`/erp/${resource}`, payload)).data.data,
  update: async (resource, id, payload) => (await api.patch(`/erp/${resource}/${id}`, payload)).data.data,
  remove: async (resource, id) => (await api.delete(`/erp/${resource}/${id}`)).data,
};
