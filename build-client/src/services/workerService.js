import api from "@/services/api";


/* =========================================================
   RESPONSE HELPERS
========================================================= */

function getResponseData(
  response
) {
  return (
    response?.data?.data ??
    response?.data ??
    null
  );
}


/* =========================================================
   GET MY WORKER PROJECTS
========================================================= */

export async function getMyWorkerProjects() {
  const response = await api.get("/workers/me/projects");
  const data = getResponseData(response);
  return Array.isArray(data) ? data : [];
}


/* =========================================================
   GET MY WORKER TASKS
========================================================= */

export async function getMyWorkerTasks() {
  const response = await api.get("/workers/me/tasks");
  const data = getResponseData(response);
  return Array.isArray(data) ? data : [];
}


/* =========================================================
   GET WORKERS
========================================================= */

export async function getWorkers({
  search = "",
  trade = "all",
  status = "all",
  availability = "all",
} = {}) {
  const response =
    await api.get(
      "/workers",
      {
        params: {
          search:
            search || undefined,

          trade:
            trade === "all"
              ? undefined
              : trade,

          status:
            status === "all"
              ? undefined
              : status,

          availability:
            availability === "all"
              ? undefined
              : availability,
        },
      }
    );

  const data =
    getResponseData(
      response
    );

  return Array.isArray(data)
    ? data
    : [];
}


/* =========================================================
   GET SUMMARY
========================================================= */

export async function getWorkerSummary() {
  const response =
    await api.get(
      "/workers/summary"
    );

  return (
    getResponseData(
      response
    ) || {
      totalWorkers: 0,
      activeWorkers: 0,
      inactiveWorkers: 0,
      workersOnLeave: 0,
      availableWorkers: 0,
      assignedWorkers: 0,
      unavailableWorkers: 0,
    }
  );
}


/* =========================================================
   GET AVAILABLE COMPANY MEMBERS
========================================================= */

export async function getAvailableWorkerMembers() {
  const response =
    await api.get(
      "/workers/available-members"
    );

  const data =
    getResponseData(
      response
    );

  return Array.isArray(data)
    ? data
    : [];
}


/* =========================================================
   GET SINGLE WORKER
========================================================= */

export async function getWorker(
  workerId
) {
  if (!workerId) {
    throw new Error(
      "Worker ID is required."
    );
  }

  const response =
    await api.get(
      `/workers/${workerId}`
    );

  return getResponseData(
    response
  );
}


/* =========================================================
   CREATE WORKER
========================================================= */

export async function createWorker(
  payload
) {
  if (!payload) {
    throw new Error(
      "Worker data is required."
    );
  }

  const response =
    await api.post(
      "/workers",
      payload
    );

  return getResponseData(
    response
  );
}


/* =========================================================
   UPDATE WORKER
========================================================= */

export async function updateWorker(
  workerId,
  payload
) {
  if (!workerId) {
    throw new Error(
      "Worker ID is required."
    );
  }

  const response =
    await api.patch(
      `/workers/${workerId}`,
      payload
    );

  return getResponseData(
    response
  );
}


/* =========================================================
   DELETE WORKER
========================================================= */

export async function deleteWorker(
  workerId
) {
  if (!workerId) {
    throw new Error(
      "Worker ID is required."
    );
  }

  const response =
    await api.delete(
      `/workers/${workerId}`
    );

  return getResponseData(
    response
  );
}