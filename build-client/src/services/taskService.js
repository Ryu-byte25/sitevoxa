import api from "@/services/api";

/*
|--------------------------------------------------------------------------
| Task Service
|--------------------------------------------------------------------------
| All task requests are scoped to a project.
|
| Backend routes:
|
| POST   /projects/:projectId/tasks
| GET    /projects/:projectId/tasks
| GET    /projects/:projectId/tasks/:taskId
| PATCH  /projects/:projectId/tasks/:taskId
| DELETE /projects/:projectId/tasks/:taskId
|--------------------------------------------------------------------------
*/


/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

function requireProjectId(projectId) {
  if (!projectId) {
    throw new Error("Project ID is required.");
  }

  return String(projectId);
}

function requireTaskId(taskId) {
  if (!taskId) {
    throw new Error("Task ID is required.");
  }

  return String(taskId);
}


/*
|--------------------------------------------------------------------------
| Get all tasks for a project
|--------------------------------------------------------------------------
*/

export async function getProjectTasks(projectId) {
  const safeProjectId =
    requireProjectId(projectId);

  const response = await api.get(
    `/projects/${safeProjectId}/tasks`
  );

  return response?.data?.data || [];
}


/*
|--------------------------------------------------------------------------
| Get single task
|--------------------------------------------------------------------------
*/

export async function getTaskById(
  projectId,
  taskId
) {
  const safeProjectId =
    requireProjectId(projectId);

  const safeTaskId =
    requireTaskId(taskId);

  const response = await api.get(
    `/projects/${safeProjectId}/tasks/${safeTaskId}`
  );

  return response?.data?.data || null;
}


/*
|--------------------------------------------------------------------------
| Backwards-compatible alias
|--------------------------------------------------------------------------
*/

export const getTask =
  getTaskById;


/*
|--------------------------------------------------------------------------
| Create task
|--------------------------------------------------------------------------
|
| Object-style API:
|
| createTask({
|   projectId,
|   title,
|   description,
|   assignedProjectMemberId,
|   status,
|   priority,
|   progress,
|   startDate,
|   dueDate
| })
|
|--------------------------------------------------------------------------
*/

export async function createTask(taskData = {}) {
  const {
    projectId,
    assignedProjectMemberId,
    title,
    description,
    status,
    priority,
    progress,
    startDate,
    dueDate,
  } = taskData;

  const safeProjectId =
    requireProjectId(projectId);

  if (
    !title ||
    !String(title).trim()
  ) {
    throw new Error(
      "Task title is required."
    );
  }

  const numericProgress =
    progress === undefined ||
    progress === null ||
    progress === ""
      ? 0
      : Number(progress);

  if (
    !Number.isInteger(
      numericProgress
    ) ||
    numericProgress < 0 ||
    numericProgress > 100
  ) {
    throw new Error(
      "Progress must be between 0 and 100."
    );
  }

  const payload = {
    title:
      String(title).trim(),

    description:
      description
        ? String(description).trim()
        : "",

    status:
      status || "todo",

    priority:
      priority || "medium",

    progress:
      numericProgress,

    startDate:
      startDate || null,

    dueDate:
      dueDate || null,

    assignedProjectMemberId:
      assignedProjectMemberId ||
      null,
  };

  const response = await api.post(
    `/projects/${safeProjectId}/tasks`,
    payload
  );

  return response?.data?.data || null;
}


/*
|--------------------------------------------------------------------------
| Update task
|--------------------------------------------------------------------------
|
| Object-style API:
|
| updateTask({
|   projectId,
|   taskId,
|   title,
|   description,
|   assignedProjectMemberId,
|   assignmentProvided,
|   status,
|   priority,
|   progress,
|   startDate,
|   dueDate,
|   completedAt
| })
|
|--------------------------------------------------------------------------
*/

export async function updateTask(
  taskData = {}
) {
  const {
    projectId,
    taskId,
    assignedProjectMemberId,
    title,
    description,
    status,
    priority,
    progress,
    startDate,
    dueDate,
    completedAt,
    assignmentProvided,
  } = taskData;

  const safeProjectId =
    requireProjectId(projectId);

  const safeTaskId =
    requireTaskId(taskId);

  /*
  |--------------------------------------------------------------------------
  | Build PATCH payload
  |--------------------------------------------------------------------------
  */

  const payload = {};

  if (title !== undefined) {
    const trimmedTitle =
      String(title).trim();

    if (!trimmedTitle) {
      throw new Error(
        "Task title is required."
      );
    }

    payload.title =
      trimmedTitle;
  }

  if (description !== undefined) {
    payload.description =
      description === null
        ? ""
        : String(description);
  }

  if (status !== undefined) {
    payload.status =
      status;
  }

  if (priority !== undefined) {
    payload.priority =
      priority;
  }

  if (
    progress !== undefined &&
    progress !== null &&
    progress !== ""
  ) {
    const numericProgress =
      Number(progress);

    if (
      !Number.isInteger(
        numericProgress
      ) ||
      numericProgress < 0 ||
      numericProgress > 100
    ) {
      throw new Error(
        "Progress must be between 0 and 100."
      );
    }

    payload.progress =
      numericProgress;
  }

  if (startDate !== undefined) {
    payload.startDate =
      startDate || null;
  }

  if (dueDate !== undefined) {
    payload.dueDate =
      dueDate || null;
  }

  if (completedAt !== undefined) {
    payload.completedAt =
      completedAt || null;
  }

  /*
  |--------------------------------------------------------------------------
  | Assignment
  |--------------------------------------------------------------------------
  | assignmentProvided tells us that the user intentionally
  | changed the assignee.
  |
  | null means explicitly unassign the task.
  |--------------------------------------------------------------------------
  */

  if (
    assignmentProvided === true
  ) {
    payload.assignedProjectMemberId =
      assignedProjectMemberId ||
      null;
  }

  /*
  |--------------------------------------------------------------------------
  | PATCH request
  |--------------------------------------------------------------------------
  */

  const response = await api.patch(
    `/projects/${safeProjectId}/tasks/${safeTaskId}`,
    payload
  );

  return response?.data?.data || null;
}


/*
|--------------------------------------------------------------------------
| Delete task
|--------------------------------------------------------------------------
*/

export async function deleteTask(
  projectId,
  taskId
) {
  const safeProjectId =
    requireProjectId(projectId);

  const safeTaskId =
    requireTaskId(taskId);

  const response = await api.delete(
    `/projects/${safeProjectId}/tasks/${safeTaskId}`
  );

  return response?.data?.data || null;
}