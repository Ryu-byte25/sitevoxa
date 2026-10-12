export { cacheResponse, getCachedResponse, queueFailedMutation, isBrowserOnline } from "./offlineManager";

export function shouldQueueMutation(config) {
  const method = String(config?.method || "get").toLowerCase();
  if (!["post", "put", "patch", "delete"].includes(method)) return false;
  if (config?.offlineQueue === false) return false;
  const data = config?.data;
  if (typeof FormData !== "undefined" && data instanceof FormData) return false;
  if (typeof Blob !== "undefined" && data instanceof Blob) return false;
  const url = String(config?.url || "");
  if (/\/procurement\/requests\/[^/]+\/(approve|reject|submit|purchase-order)$/.test(url)) return false;
  if (url.includes("/auth/login") || url.includes("/auth/register") || url.includes("/messages") || url.includes("/notifications")) return false;
  if (url.includes("/companies/") && url.endsWith("/switch")) return false;
  if (url.includes("/invitations")) return false;
  return true;
}
