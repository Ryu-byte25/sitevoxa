import api from "@/services/api";
import { getCompanyIdFromToken } from "./offlineManager";
import { deleteSitePackage, getSitePackages, saveSitePackage } from "./offlineStore";

const ENDPOINTS = (projectId) => [
  { key: "project", url: `/projects/${projectId}` },
  { key: "tasks", url: `/projects/${projectId}/tasks` },
  { key: "members", url: `/projects/${projectId}/members` },
  { key: "calendar", url: `/projects/${projectId}/calendar` },
  { key: "documents", url: `/documents/projects/${projectId}` },
  { key: "budget", url: `/projects/${projectId}/budget`, optional: true },
  { key: "expenses", url: `/projects/${projectId}/expenses`, optional: true },
];

function tokenCompanyId() {
  return getCompanyIdFromToken(localStorage.getItem("buildsync-token"));
}

async function requestAndCache(url) {
  const response = await api.get(url, { offlineQueue: false });
  return response?.data?.data ?? response?.data ?? null;
}

export async function getCachedProjectList() {
  const response = await api.get("/projects");
  return response?.data?.data ?? response?.data ?? [];
}

export async function downloadProjectForOffline(project, onProgress) {
  if (!project?.id) throw new Error("Project ID is required.");
  if (typeof navigator !== "undefined" && !navigator.onLine) throw new Error("Connect to the internet before downloading a project for offline use.");

  const companyId = tokenCompanyId();
  const id = String(project.id);
  const endpoints = ENDPOINTS(id);
  const data = {};
  const errors = [];

  for (let index = 0; index < endpoints.length; index += 1) {
    const endpoint = endpoints[index];
    try {
      data[endpoint.key] = await requestAndCache(endpoint.url);
    } catch (error) {
      if (!endpoint.optional) errors.push({ key: endpoint.key, message: error?.response?.data?.message || error?.message || "Unable to download" });
    }
    onProgress?.({ completed: index + 1, total: endpoints.length, key: endpoint.key });
  }

  if (!data.project) throw new Error("SiteVoxa could not download the project package.");

  const pkg = {
    id: `${companyId}:${id}`,
    companyId,
    projectId: id,
    project: data.project,
    resources: Object.keys(data),
    downloadedAt: Date.now(),
    version: 1,
    incomplete: errors.length > 0,
    errors,
  };

  await saveSitePackage(pkg);
  return pkg;
}

export async function refreshProjectPackage(pkg, onProgress) {
  return downloadProjectForOffline({ id: pkg.projectId, ...(pkg.project || {}) }, onProgress);
}

export async function listOfflineProjects() {
  return getSitePackages(tokenCompanyId());
}

export async function removeOfflineProject(projectId) {
  const companyId = tokenCompanyId();
  await deleteSitePackage(`${companyId}:${projectId}`);
}
