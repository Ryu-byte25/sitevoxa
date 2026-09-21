import api from "./api";

/*
|--------------------------------------------------------------------------
| Get all projects
|--------------------------------------------------------------------------
*/

export async function getProjects() {
  const response = await api.get("/projects");

  return response.data?.data ?? [];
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

  const response = await api.get(
    `/projects/${id}`
  );

  return response.data?.data ?? null;
}

/*
|--------------------------------------------------------------------------
| Create project
|--------------------------------------------------------------------------
*/

export async function createProject(
  projectData
) {
  const response = await api.post(
    "/projects",
    projectData
  );

  return response.data?.data ?? null;
}

/*
|--------------------------------------------------------------------------
| Update project
|--------------------------------------------------------------------------
*/

export async function updateProject(
  id,
  projectData
) {
  if (!id) {
    throw new Error(
      "Project ID is required."
    );
  }

  const response = await api.patch(
    `/projects/${id}`,
    projectData
  );

  return response.data?.data ?? null;
}

/*
|--------------------------------------------------------------------------
| Delete project
|--------------------------------------------------------------------------
*/

export async function deleteProject(id) {
  if (!id) {
    throw new Error(
      "Project ID is required."
    );
  }

  const response = await api.delete(
    `/projects/${id}`
  );

  return response.data?.data ?? null;
}