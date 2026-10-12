export { cacheResponse, getCachedResponse, queueFailedMutation, isBrowserOnline } from "./offlineManager";

// Only field data-entry creations are safe to retry after a network outage.
// Financial approvals, deletes, messages and account changes must remain online.
export function shouldQueueMutation(config) {
  const method = String(config?.method || "get").toLowerCase();
  const url = String(config?.url || "").split("?")[0].replace(/\/$/, "");
  if (method !== "post" || config?.offlineQueue === false) return false;
  if (!["/erp/daily-reports", "/procurement/requests"].includes(url)) return false;
  const data = config?.data;
  if (typeof FormData !== "undefined" && data instanceof FormData) return false;
  if (typeof Blob !== "undefined" && data instanceof Blob) return false;
  if (typeof ArrayBuffer !== "undefined" && data instanceof ArrayBuffer) return false;
  return data == null || typeof data === "string" || (typeof data === "object" && !Array.isArray(data));
}
