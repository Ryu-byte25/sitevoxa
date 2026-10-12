import axios from "axios";
import { clearCacheForCompany, countQueuedMutations, deleteQueuedMutation, enqueueMutation, getCache, getQueuedMutations, putCache } from "./offlineStore";

const listeners = new Set();

export function isBrowserOnline() {
  return typeof navigator === "undefined" ? true : navigator.onLine;
}

function emit() {
  for (const listener of listeners) {
    try { listener(); } catch (error) { console.error("SiteVoxa offline listener failed:", error); }
  }
}

export function subscribeOfflineState(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getCompanyIdFromToken(token) {
  try {
    const payload = JSON.parse(atob(String(token).split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload?.companyId ? String(payload.companyId) : "unknown";
  } catch {
    return "unknown";
  }
}

export function getUserIdFromToken(token) {
  try {
    const payload = JSON.parse(atob(String(token).split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload?.userId ? String(payload.userId) : "unknown";
  } catch {
    return "unknown";
  }
}

function stableParams(params) {
  if (!params || typeof params !== "object") return "";
  return Object.keys(params).sort().map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(String(params[key] ?? ""))}`).join("&");
}

export function makeCacheKey(config, companyId) {
  const base = `${config.baseURL || ""}${config.url || ""}`;
  const params = stableParams(config.params);
  return `${companyId}|${config.method || "get"}|${base}${params ? `?${params}` : ""}`;
}

function canSerialize(value) {
  if (value == null) return true;
  if (typeof FormData !== "undefined" && value instanceof FormData) return false;
  if (typeof Blob !== "undefined" && value instanceof Blob) return false;
  if (typeof ArrayBuffer !== "undefined" && value instanceof ArrayBuffer) return false;
  return typeof value === "object" || typeof value === "string" || typeof value === "number" || typeof value === "boolean";
}

function shouldQueue(config) {
  const method = String(config.method || "get").toLowerCase();
  if (!["post", "put", "patch", "delete"].includes(method)) return false;
  if (config.offlineQueue === false) return false;
  if (/\/procurement\/requests\/[^/]+\/(approve|reject|submit|purchase-order)$/.test(String(config.url || ""))) return false;
  if (!canSerialize(config.data)) return false;

  const url = String(config.url || "");
  return !(
    url.includes("/auth/login") ||
    url.includes("/auth/register") ||
    url.includes("/auth/me") === false && url.includes("/invitations") ||
    url.includes("/companies/") && url.endsWith("/switch") ||
    url.includes("/messages") ||
    url.includes("/notifications")
  );
}

function normalizeData(data) {
  if (data == null) return null;
  if (typeof data === "string") {
    try { return JSON.parse(data); } catch { return data; }
  }
  return data;
}

function syntheticOfflineResponse(config) {
  const method = String(config.method || "post").toLowerCase();
  const payload = normalizeData(config.data);
  const offlineId = `offline-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const data = method === "delete" ? null : {
    ...(payload && typeof payload === "object" && !Array.isArray(payload) ? payload : {}),
    id: offlineId,
    _offline: true,
  };
  return {
    data: { data, offlineQueued: true, message: "Saved on this device. SiteVoxa will sync it when you're back online." },
    status: 202,
    statusText: "Accepted",
    headers: {},
    config,
    offlineQueued: true,
  };
}

export async function cacheResponse(config, response) {
  const token = config.headers?.Authorization?.replace(/^Bearer\s+/i, "") || localStorage.getItem("buildsync-token");
  const companyId = getCompanyIdFromToken(token);
  await putCache({
    key: makeCacheKey(config, companyId),
    companyId,
    savedAt: Date.now(),
    data: response.data,
  });
}

export async function getCachedResponse(config) {
  const token = config.headers?.Authorization?.replace(/^Bearer\s+/i, "") || localStorage.getItem("buildsync-token");
  const companyId = getCompanyIdFromToken(token);
  const entry = await getCache(makeCacheKey(config, companyId));
  if (!entry) return null;
  return {
    data: entry.data,
    status: 200,
    statusText: "OK (offline cache)",
    headers: {},
    config,
    offlineCached: true,
    offlineCachedAt: entry.savedAt,
  };
}

export async function queueFailedMutation(config, error) {
  const token = config.headers?.Authorization?.replace(/^Bearer\s+/i, "") || localStorage.getItem("buildsync-token");
  const companyId = getCompanyIdFromToken(token);
  const userId = getUserIdFromToken(token);
  if (companyId === "unknown" || userId === "unknown") throw new Error("Cannot queue changes without a valid user and company.");
  const headers = { ...(config.headers || {}) };
  delete headers.Authorization;
  delete headers.authorization;
  delete headers["Content-Type"];
  delete headers["content-type"];

  await enqueueMutation({
    createdAt: Date.now(),
    companyId,
    userId,
    method: String(config.method || "post").toLowerCase(),
    url: config.url,
    baseURL: config.baseURL,
    params: config.params || null,
    data: normalizeData(config.data),
    headers,
    attempts: 0,
    lastError: error?.message || "Network unavailable",
  });
  emit();
  return syntheticOfflineResponse(config);
}

export async function replayQueuedMutations() {
  if (!isBrowserOnline()) return { synced: 0, remaining: await countQueuedMutations() };
  const queue = await getQueuedMutations();
  let synced = 0;

  for (const item of queue) {
    const token = localStorage.getItem("buildsync-token");
    if (!token || item.companyId !== getCompanyIdFromToken(token) || !item.userId || item.userId !== getUserIdFromToken(token)) continue;
    // Legacy queued operations may include destructive writes; never replay them.
    if (item.method !== "post" || !["/erp/daily-reports", "/procurement/requests"].includes(String(item.url || "").split("?")[0].replace(/\\/$/, ""))) continue;

    try {
      await axios({
        method: item.method,
        url: item.url,
        baseURL: item.baseURL,
        params: item.params || undefined,
        data: item.data,
        headers: { ...item.headers, Authorization: `Bearer ${token}` },
        timeout: 30000,
        _offlineReplay: true,
      });
      await deleteQueuedMutation(item.id);
      await clearCacheForCompany(item.companyId);
      synced += 1;
    } catch (error) {
      // Preserve the mutation. Stop here so requests retain their original order.
      break;
    }
  }

  emit();
  return { synced, remaining: await countQueuedMutations() };
}

export async function getOfflineQueueCount() {
  return countQueuedMutations();
}

export function registerOnlineReplay() {
  const handleOnline = () => { replayQueuedMutations().catch((error) => console.error("SiteVoxa offline sync failed:", error)); };
  window.addEventListener("online", handleOnline);
  if (isBrowserOnline()) handleOnline();
  return () => window.removeEventListener("online", handleOnline);
}
