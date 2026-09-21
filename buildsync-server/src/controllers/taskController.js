import {
  createTask,
  getProjectTasks,
  getTaskById,
  updateTask,
  deleteTask,
} from "../services/taskService.js";

import {
  createActivity,
} from "../services/activityService.js";

import { notify } from "../utils/notificationHelper.js";

/* =========================================================
   CONSTANTS
========================================================= */

const ALLOWED_STATUSES = [
  "todo",
  "in_progress",
  "blocked",
  "completed",
  "cancelled",
];

const ALLOWED_PRIORITIES = [
  "low",
  "medium",
  "high",
  "urgent",
];

/* =========================================================
   HELPERS
========================================================= */

function normalizeAssignment(value) {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return null;
  }

  return String(value).trim() || null;
}

function validateProgress(progress) {
  if (
    progress === undefined ||
    progress === null
  ) {
    return null;
  }

  const numericProgress = Number(progress);

  if (
    !Number.isInteger(numericProgress) ||
    numericProgress < 0 ||
    numericProgress > 100
  ) {
    return "Progress must be an integer between 0 and 100.";
  }

  return null;
}

function validateDates(
  startDate,
  dueDate
) {
  if (!startDate && !dueDate) {
    return null;
  }

  if (
    startDate &&
    Number.isNaN(
      new Date(startDate).getTime()
    )
  ) {
    return "Invalid start date.";
  }

  if (
    dueDate &&
    Number.isNaN(
      new Date(dueDate).getTime()
    )
  ) {
    return "Invalid due date.";
  }

  if (startDate && dueDate) {
    const start = new Date(startDate);
    const due = new Date(dueDate);

    if (due < start) {
      return "Due date cannot be before start date.";
    }
  }

  return null;
}

function normalizeOptionalDate(value) {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return null;
  }

  return value;
}

/* =========================================================
   TASK ACTIVITY
========================================================= */

async function recordTaskActivity({
  req,
  projectId,
  task,
  activityType,
  title,
  description,
  metadata = {},
}) {
  if (!task?.id) {
    return null;
  }

  try {
    return await createActivity({
      companyId: req.user.companyId,
      projectId,
      actorId: req.user.id,
      activityType,
      entityType: "task",
      entityId: task.id,
      title,
      description,
      metadata,
    });
  } catch (error) {
    console.error(
      "Task activity creation error:",
      error
    );

    return null;
  }
}

/* =========================================================
   TASK NOTIFICATION
========================================================= */

async function notifyTaskAssignee({
  req,
  task,
  activityId = null,
  notificationType,
  title,
  message,
  metadata = {},
}) {
  if (!task?.assignee_user_id) {
    return null;
  }

  if (
    String(task.assignee_user_id) ===
    String(req.user.id)
  ) {
    return null;
  }

  return notify({
    companyId: req.user.companyId,
    recipientId: task.assignee_user_id,
    projectId: task.project_id,
    activityId,
    notificationType,
    title,
    message,
    metadata,
  });
}

/* =========================================================
   CREATE TASK
========================================================= */

export async function createTaskController(
  req,
  res
) {
  try {
    const { projectId } = req.params;

    const {
      assignedProjectMemberId,
      title,
      description,
      status,
      priority,
      progress,
      startDate,
      dueDate,
    } = req.body;

    const normalizedAssignment =
      normalizeAssignment(
        assignedProjectMemberId
      );

    if (
      !title ||
      !String(title).trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Task title is required.",
      });
    }

    const normalizedTitle =
      String(title).trim();

    if (
      normalizedTitle.length > 255
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Task title cannot exceed 255 characters.",
      });
    }

    if (
      status !== undefined &&
      status !== null &&
      !ALLOWED_STATUSES.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid task status.",
        allowedStatuses:
          ALLOWED_STATUSES,
      });
    }

    if (
      priority !== undefined &&
      priority !== null &&
      !ALLOWED_PRIORITIES.includes(priority)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid task priority.",
        allowedPriorities:
          ALLOWED_PRIORITIES,
      });
    }

    const progressError =
      validateProgress(progress);

    if (progressError) {
      return res.status(400).json({
        success: false,
        message: progressError,
      });
    }

    const effectiveStatus =
      status || "todo";

    const effectiveProgress =
      effectiveStatus === "completed"
        ? 100
        : progress === undefined ||
          progress === null
        ? 0
        : Number(progress);

    const normalizedStartDate =
      normalizeOptionalDate(startDate);

    const normalizedDueDate =
      normalizeOptionalDate(dueDate);

    const dateError =
      validateDates(
        normalizedStartDate,
        normalizedDueDate
      );

    if (dateError) {
      return res.status(400).json({
        success: false,
        message: dateError,
      });
    }

    const task = await createTask({
      projectId,
      companyId: req.user.companyId,
      userId: req.user.id,
      assignedProjectMemberId:
        normalizedAssignment,
      title: normalizedTitle,
      description,
      status: effectiveStatus,
      priority: priority || "medium",
      progress: effectiveProgress,
      startDate: normalizedStartDate,
      dueDate: normalizedDueDate,
    });

    const completeTask =
      await getTaskById(
        projectId,
        task.id,
        req.user.companyId
      );

    const responseTask =
      completeTask || task;

    const activity =
      await recordTaskActivity({
        req,
        projectId,
        task: responseTask,
        activityType: "created",
        title:
          `Task created: ${responseTask.title}`,
        description:
          `A new task "${responseTask.title}" was created.`,
        metadata: {
          taskTitle:
            responseTask.title,
          status:
            responseTask.status,
          priority:
            responseTask.priority,
        },
      });

    if (responseTask.assignee_user_id) {
      await notifyTaskAssignee({
        req,
        task: responseTask,
        activityId:
          activity?.id || null,
        notificationType:
          "task_assigned",
        title:
          "New task assigned",
        message:
          `You have been assigned the task "${responseTask.title}".`,
        metadata: {
          action: "created",
          taskId:
            responseTask.id,
          taskTitle:
            responseTask.title,
          priority:
            responseTask.priority,
        },
      });
    }

    return res.status(201).json({
      success: true,
      message:
        "Task created successfully.",
      data: responseTask,
    });
  } catch (error) {
    console.error(
      "Create task error:",
      error
    );

    return res.status(
      error.statusCode || 500
    ).json({
      success: false,
      message:
        error.message ||
        "Unable to create task.",
    });
  }
}

/* =========================================================
   GET PROJECT TASKS
========================================================= */

export async function getProjectTasksController(
  req,
  res
) {
  try {
    const { projectId } = req.params;

    const tasks =
      await getProjectTasks(
        projectId,
        req.user.companyId
      );

    return res.status(200).json({
      success: true,
      data: tasks,
    });
  } catch (error) {
    console.error(
      "Get project tasks error:",
      error
    );

    return res.status(
      error.statusCode || 500
    ).json({
      success: false,
      message:
        error.message ||
        "Unable to retrieve project tasks.",
    });
  }
}

/* =========================================================
   GET SINGLE TASK
========================================================= */

export async function getTaskController(
  req,
  res
) {
  try {
    const {
      projectId,
      taskId,
    } = req.params;

    const task =
      await getTaskById(
        projectId,
        taskId,
        req.user.companyId
      );

    if (!task) {
      return res.status(404).json({
        success: false,
        message:
          "Task not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: task,
    });
  } catch (error) {
    console.error(
      "Get task error:",
      error
    );

    return res.status(
      error.statusCode || 500
    ).json({
      success: false,
      message:
        error.message ||
        "Unable to retrieve task.",
    });
  }
}

/* =========================================================
   UPDATE TASK
========================================================= */

export async function updateTaskController(
  req,
  res
) {
  try {
    const {
      projectId,
      taskId,
    } = req.params;

    const {
      assignedProjectMemberId,
      title,
      description,
      status,
      priority,
      progress,
      startDate,
      dueDate,
      completedAt,
    } = req.body;

    const assignmentProvided =
      Object.prototype.hasOwnProperty.call(
        req.body,
        "assignedProjectMemberId"
      );

    const normalizedAssignment =
      normalizeAssignment(
        assignedProjectMemberId
      );

    if (
      status !== undefined &&
      status !== null &&
      !ALLOWED_STATUSES.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid task status.",
        allowedStatuses:
          ALLOWED_STATUSES,
      });
    }

    if (
      priority !== undefined &&
      priority !== null &&
      !ALLOWED_PRIORITIES.includes(priority)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid task priority.",
        allowedPriorities:
          ALLOWED_PRIORITIES,
      });
    }

    const progressError =
      validateProgress(progress);

    if (progressError) {
      return res.status(400).json({
        success: false,
        message:
          progressError,
      });
    }

    if (title !== undefined) {
      const normalizedTitle =
        title === null
          ? ""
          : String(title).trim();

      if (!normalizedTitle) {
        return res.status(400).json({
          success: false,
          message:
            "Task title cannot be empty.",
        });
      }

      if (
        normalizedTitle.length > 255
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Task title cannot exceed 255 characters.",
        });
      }
    }

    const previousTask =
      await getTaskById(
        projectId,
        taskId,
        req.user.companyId
      );

    if (!previousTask) {
      return res.status(404).json({
        success: false,
        message:
          "Task not found.",
      });
    }

    const effectiveStartDate =
      startDate !== undefined
        ? normalizeOptionalDate(startDate)
        : previousTask.start_date;

    const effectiveDueDate =
      dueDate !== undefined
        ? normalizeOptionalDate(dueDate)
        : previousTask.due_date;

    const dateError =
      validateDates(
        effectiveStartDate,
        effectiveDueDate
      );

    if (dateError) {
      return res.status(400).json({
        success: false,
        message:
          dateError,
      });
    }

    const effectiveStatus =
      status !== undefined
        ? status
        : previousTask.status;

    let effectiveProgress;

    if (
      effectiveStatus === "completed"
    ) {
      effectiveProgress = 100;
    } else if (
      progress !== undefined
    ) {
      effectiveProgress =
        Number(progress);
    } else {
      effectiveProgress =
        Number(previousTask.progress);
    }

    let effectiveCompletedAt;

    if (
      effectiveStatus === "completed"
    ) {
      if (
        completedAt !== undefined &&
        completedAt !== null &&
        completedAt !== ""
      ) {
        effectiveCompletedAt =
          completedAt;
      } else {
        effectiveCompletedAt =
          previousTask.completed_at ||
          null;
      }
    } else {
      effectiveCompletedAt = null;
    }

    const task =
      await updateTask({
        projectId,
        taskId,
        companyId:
          req.user.companyId,
        assignedProjectMemberId:
          normalizedAssignment,
        title,
        description,
        status,
        priority,
        progress:
          effectiveProgress,
        startDate:
          startDate !== undefined
            ? normalizeOptionalDate(startDate)
            : undefined,
        dueDate:
          dueDate !== undefined
            ? normalizeOptionalDate(dueDate)
            : undefined,
        completedAt:
          effectiveCompletedAt,
        assignmentProvided,
      });

    if (!task) {
      return res.status(404).json({
        success: false,
        message:
          "Task not found.",
      });
    }

    const updatedTask =
      await getTaskById(
        projectId,
        taskId,
        req.user.companyId
      );

    const responseTask =
      updatedTask || task;

    const previousAssignee =
      previousTask.assigned_project_member_id ||
      null;

    const newAssignee =
      responseTask.assigned_project_member_id ||
      null;

    const assignmentChanged =
      assignmentProvided &&
      String(newAssignee || "") !==
        String(previousAssignee || "");

    const isCompleted =
      responseTask.status === "completed" &&
      previousTask.status !== "completed";

    const statusChanged =
      responseTask.status !==
      previousTask.status;

    const priorityChanged =
      priority !== undefined &&
      responseTask.priority !==
        previousTask.priority;

    const progressChanged =
      progress !== undefined &&
      Number(responseTask.progress) !==
        Number(previousTask.progress);

    let activityType = "updated";

    if (isCompleted) {
      activityType = "completed";
    } else if (assignmentChanged) {
      activityType = "assigned";
    } else if (statusChanged) {
      activityType = "status_changed";
    }

    const activity =
      await recordTaskActivity({
        req,
        projectId,
        task: responseTask,
        activityType,
        title:
          `Task updated: ${responseTask.title}`,
        description:
          `Task "${responseTask.title}" was updated.`,
        metadata: {
          taskTitle:
            responseTask.title,
          previousStatus:
            previousTask.status,
          newStatus:
            responseTask.status,
          previousPriority:
            previousTask.priority,
          newPriority:
            responseTask.priority,
          previousProgress:
            previousTask.progress,
          newProgress:
            responseTask.progress,
          previousAssignee,
          newAssignee,
          assignmentChanged,
          priorityChanged,
          progressChanged,
        },
      });

    if (responseTask.assignee_user_id) {
      if (isCompleted) {
        await notifyTaskAssignee({
          req,
          task: responseTask,
          activityId:
            activity?.id || null,
          notificationType:
            "task_completed",
          title:
            "Task completed",
          message:
            `The task "${responseTask.title}" has been completed.`,
          metadata: {
            action: "completed",
            taskId:
              responseTask.id,
            taskTitle:
              responseTask.title,
          },
        });
      } else if (assignmentChanged) {
        await notifyTaskAssignee({
          req,
          task: responseTask,
          activityId:
            activity?.id || null,
          notificationType:
            "task_assigned",
          title:
            "Task assigned",
          message:
            `You have been assigned the task "${responseTask.title}".`,
          metadata: {
            action: "assigned",
            taskId:
              responseTask.id,
            taskTitle:
              responseTask.title,
          },
        });
      } else {
        await notifyTaskAssignee({
          req,
          task: responseTask,
          activityId:
            activity?.id || null,
          notificationType:
            "task_updated",
          title:
            "Task updated",
          message:
            `The task "${responseTask.title}" has been updated.`,
          metadata: {
            action: "updated",
            taskId:
              responseTask.id,
            taskTitle:
              responseTask.title,
            status:
              responseTask.status,
            progress:
              responseTask.progress,
          },
        });
      }
    }

    return res.status(200).json({
      success: true,
      message:
        "Task updated successfully.",
      data: responseTask,
    });
  } catch (error) {
    console.error(
      "Update task error:",
      error
    );

    return res.status(
      error.statusCode || 500
    ).json({
      success: false,
      message:
        error.message ||
        "Unable to update task.",
    });
  }
}

/* =========================================================
   DELETE TASK
========================================================= */

export async function deleteTaskController(
  req,
  res
) {
  try {
    const {
      projectId,
      taskId,
    } = req.params;

    const existingTask =
      await getTaskById(
        projectId,
        taskId,
        req.user.companyId
      );

    if (!existingTask) {
      return res.status(404).json({
        success: false,
        message:
          "Task not found.",
      });
    }

    const assigneeUserId =
      existingTask.assignee_user_id;

    const taskTitle =
      existingTask.title;

    const activity =
      await recordTaskActivity({
        req,
        projectId,
        task: existingTask,
        activityType: "deleted",
        title:
          `Task deleted: ${taskTitle}`,
        description:
          `Task "${taskTitle}" was deleted.`,
        metadata: {
          action: "deleted",
          taskId:
            existingTask.id,
          taskTitle,
        },
      });

    if (assigneeUserId) {
      await notifyTaskAssignee({
        req,
        task: {
          ...existingTask,
          project_id:
            projectId,
          assignee_user_id:
            assigneeUserId,
        },
        activityId:
          activity?.id || null,
        notificationType:
          "task_updated",
        title:
          "Task deleted",
        message:
          `The task "${taskTitle}" assigned to you was deleted.`,
        metadata: {
          action: "deleted",
          taskId:
            existingTask.id,
          taskTitle,
        },
      });
    }

    const task =
      await deleteTask(
        projectId,
        taskId,
        req.user.companyId
      );

    if (!task) {
      return res.status(404).json({
        success: false,
        message:
          "Task not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message:
        "Task deleted successfully.",
      data: task,
    });
  } catch (error) {
    console.error(
      "Delete task error:",
      error
    );

    return res.status(
      error.statusCode || 500
    ).json({
      success: false,
      message:
        error.message ||
        "Unable to delete task.",
    });
  }
}