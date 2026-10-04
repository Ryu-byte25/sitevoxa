import api from "./api";

function withResolvedNames(project) {
  if (!project) return null;

  const clientName =
    project.resolved_client_name ||
    project.client_name ||
    project.clientName ||
    project.client ||
    "";

  const managerName =
    project.resolved_manager_name ||
    project.manager_name ||
    project.managerName ||
    project.manager ||
    "";

  return {
    ...project,
    client: clientName,
    client_name: clientName,
    clientName,
    manager: managerName,
    manager_name: managerName,
    managerName,
  };
}

/*
|--------------------------------------------------------------------------
| Get all projects
|--------------------------------------------------------------------------
*/

export async function getProjects() {
  const response = await api.get("/projects");
  const projects = response.data?.data ?? [];

  return Array.isArray(projects)
    ? projects.map(withResolvedNames)
    : [];
}

/*
|--------------------------------------------------------------------------
| Get one project
|--------------------------------------------------------------------------
*/

export async function getProject(id) {
  if (!id) {
    throw new Error("Project ID is required.");
  }

  const response = await api.get(`/projects/${id}`);

  return withResolvedNames(response.data?.data ?? null);
}

/*
|--------------------------------------------------------------------------
| Create project
|--------------------------------------------------------------------------
*/

export async function createProject(projectData) {
  const response = await api.post("/projects", projectData);

  return withResolvedNames(response.data?.data ?? null);
}

/*
|--------------------------------------------------------------------------
| Update project
|--------------------------------------------------------------------------
*/

export async function updateProject(id, projectData) {
  if (!id) {
    throw new Error("Project ID is required.");
  }

  const response = await api.patch(`/projects/${id}`, projectData);

  return withResolvedNames(response.data?.data ?? null);
}

/*
|--------------------------------------------------------------------------
| Delete project
|--------------------------------------------------------------------------
*/

export async function deleteProject(id) {
  if (!id) {
    throw new Error("Project ID is required.");
  }

  const response = await api.delete(`/projects/${id}`);

  return response.data?.data ?? null;
}

/*
|--------------------------------------------------------------------------
| Get project progress
|--------------------------------------------------------------------------
*/

export async function getProjectProgress(projectId) {
  if (!projectId) {
    throw new Error("Project ID is required.");
  }

  const response = await api.get(`/projects/${projectId}/progress`);

  return response.data?.data ?? null;
}

/*
|--------------------------------------------------------------------------
| Record project progress update
|--------------------------------------------------------------------------
*/

export async function createProjectProgressUpdate(projectId, payload) {
  if (!projectId) {
    throw new Error("Project ID is required.");
  }

  if (!payload) {
    throw new Error("Progress update data is required.");
  }

  const response = await api.post(`/projects/${projectId}/progress`, payload);

  return response.data?.data ?? null;
}

/*
|--------------------------------------------------------------------------
| Create project milestone
|--------------------------------------------------------------------------
*/

export async function createProjectMilestone(projectId, payload) {
  if (!projectId) {
    throw new Error("Project ID is required.");
  }

  if (!payload) {
    throw new Error("Milestone data is required.");
  }

  const response = await api.post(`/projects/${projectId}/milestones`, payload);

  return response.data?.data ?? null;
}

/*
|--------------------------------------------------------------------------
| Update project milestone status
|--------------------------------------------------------------------------
*/

export async function updateProjectMilestoneStatus(
  projectId,
  milestoneId,
  status
) {
  if (!projectId) {
    throw new Error("Project ID is required.");
  }

  if (!milestoneId) {
    throw new Error("Milestone ID is required.");
  }

  if (!status) {
    throw new Error("Milestone status is required.");
  }

  const response = await api.patch(
    `/projects/${projectId}/milestones/${milestoneId}`,
    { status }
  );

  return response.data?.data ?? null;
}

export async function uploadProjectFinishedImage(id,file){
 if(!id||!file)throw new Error("Project and image are required.");
 const formData=new FormData();formData.append("image",file);
 const response=await api.post(`/projects/${id}/finished-image`,formData,{headers:{"Content-Type":"multipart/form-data"}});
 return withResolvedNames(response.data?.data??null);
}
export async function removeProjectFinishedImage(id){
 const response=await api.delete(`/projects/${id}/finished-image`);
 return withResolvedNames(response.data?.data??null);
}
