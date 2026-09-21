
import {
  createProject,
  getCompanyProjects,
  getProjectById,
  updateProject,
  deleteProject,
} from "../services/projectService.js";

import { notify } from "../utils/notificationHelper.js";

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

function getCompanyId(req) {
  return req.user?.companyId;
}

function getUserId(req) {
  return req.user?.userId || req.user?.id;
}

function normalizeString(value) {
  if (value === undefined || value === null) {
    return null;
  }

  const normalized = String(value).trim();

  return normalized || null;
}

function normalizeNumber(value) {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : null;
}

function normalizeProgress(value) {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return 0;
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return 0;
  }

  return Math.max(
    0,
    Math.min(100, number)
  );
}

/*
|--------------------------------------------------------------------------
| CREATE PROJECT
|--------------------------------------------------------------------------
*/

export async function create(req, res) {
  try {
    const companyId = getCompanyId(req);
    const userId = getUserId(req);

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Company information is missing.",
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message:
          "User information is missing.",
      });
    }

    const {
      name,
      projectCode,
      description,
      location,
      status,
      budget,
      progress,
      startDate,
      expectedEndDate,
      managerId,
      managerName,
      clientId,
      clientName,
      clientRecordId,
    } = req.body;

    const normalizedName =
      normalizeString(name);

    if (!normalizedName) {
      return res.status(400).json({
        success: false,
        message:
          "Project name is required.",
      });
    }

    const project =
      await createProject({
        companyId,
        userId,

        name: normalizedName,

        projectCode:
          normalizeString(projectCode),

        description:
          normalizeString(description),

        location:
          normalizeString(location),

        status:
          normalizeString(status) ||
          "planning",

        budget:
          normalizeNumber(budget),

        progress:
          normalizeProgress(progress),

        startDate:
          normalizeString(startDate),

        expectedEndDate:
          normalizeString(
            expectedEndDate
          ),

        managerId:
          normalizeString(managerId),

        managerName:
          normalizeString(managerName),

        clientId:
          normalizeString(clientId),

        clientName:
          normalizeString(clientName),

        clientRecordId:
          normalizeString(clientRecordId),
      });

    /*
    |--------------------------------------------------------------------------
    | Notification
    |--------------------------------------------------------------------------
    |
    | Notify the user who created the project.
    |
    | We will later expand this to notify project
    | managers, members, clients, etc.
    |
    */

    await notify({
      companyId,
      recipientId: userId,
      projectId: project.id,

      notificationType:
        "project_update",

      title:
        "Project created",

      message:
        `"${project.name}" was created successfully.`,

      metadata: {
        action: "created",
        projectId: project.id,
        projectName: project.name,
      },
    });

    return res.status(201).json({
      success: true,
      message:
        "Project created successfully.",
      data: project,
    });
  } catch (error) {
    console.error(
      "Create project error:",
      error
    );

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message:
          "A project with this project code already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message:
        "Unable to create project.",
    });
  }
}

/*
|--------------------------------------------------------------------------
| LIST COMPANY PROJECTS
|--------------------------------------------------------------------------
*/

export async function list(req, res) {
  try {
    const companyId =
      getCompanyId(req);

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Company information is missing.",
      });
    }

    const projects =
      await getCompanyProjects(
        companyId
      );

    return res.status(200).json({
      success: true,
      data: projects,
    });
  } catch (error) {
    console.error(
      "List projects error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to retrieve projects.",
    });
  }
}

/*
|--------------------------------------------------------------------------
| GET SINGLE PROJECT
|--------------------------------------------------------------------------
*/

export async function getOne(req, res) {
  try {
    const companyId =
      getCompanyId(req);

    const { id } = req.params;

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Company information is missing.",
      });
    }

    if (!id) {
      return res.status(400).json({
        success: false,
        message:
          "Project ID is required.",
      });
    }

    const project =
      await getProjectById(
        id,
        companyId
      );

    if (!project) {
      return res.status(404).json({
        success: false,
        message:
          "Project not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: project,
    });
  } catch (error) {
    console.error(
      "Get project error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to retrieve project.",
    });
  }
}

/*
|--------------------------------------------------------------------------
| UPDATE PROJECT
|--------------------------------------------------------------------------
*/

export async function update(req, res) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    const { id } = req.params;

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Company information is missing.",
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message:
          "User information is missing.",
      });
    }

    if (!id) {
      return res.status(400).json({
        success: false,
        message:
          "Project ID is required.",
      });
    }

    /*
    |--------------------------------------------------------------------------
    | Make sure the project exists before updating
    |--------------------------------------------------------------------------
    */

    const existingProject =
      await getProjectById(
        id,
        companyId
      );

    if (!existingProject) {
      return res.status(404).json({
        success: false,
        message:
          "Project not found.",
      });
    }

    const {
      name,
      projectCode,
      description,
      location,
      status,
      budget,
      progress,
      startDate,
      expectedEndDate,
      actualEndDate,
      managerId,
      managerName,
      clientId,
      clientName,
      clientRecordId,
    } = req.body;

    if (
      name !== undefined &&
      !normalizeString(name)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Project name cannot be empty.",
      });
    }

    const project =
      await updateProject({
        projectId: id,
        companyId,

        name:
          name !== undefined
            ? normalizeString(name)
            : undefined,

        projectCode:
          projectCode !== undefined
            ? normalizeString(
                projectCode
              )
            : undefined,

        description:
          description !== undefined
            ? normalizeString(
                description
              )
            : undefined,

        location:
          location !== undefined
            ? normalizeString(
                location
              )
            : undefined,

        status:
          status !== undefined
            ? normalizeString(status)
            : undefined,

        budget:
          budget !== undefined
            ? normalizeNumber(budget)
            : undefined,

        progress:
          progress !== undefined
            ? normalizeProgress(
                progress
              )
            : undefined,

        startDate:
          startDate !== undefined
            ? normalizeString(
                startDate
              )
            : undefined,

        expectedEndDate:
          expectedEndDate !== undefined
            ? normalizeString(
                expectedEndDate
              )
            : undefined,

        actualEndDate:
          actualEndDate !== undefined
            ? normalizeString(
                actualEndDate
              )
            : undefined,

        managerId:
          managerId !== undefined
            ? normalizeString(
                managerId
              )
            : undefined,

        managerName:
          managerName !== undefined
            ? normalizeString(
                managerName
              )
            : undefined,

        clientId:
          clientId !== undefined
            ? normalizeString(
                clientId
              )
            : undefined,

        clientName:
          clientName !== undefined
            ? normalizeString(
                clientName
              )
            : undefined,

        clientRecordId:
          clientRecordId !== undefined
            ? normalizeString(
                clientRecordId
              )
            : undefined,
      });

    if (!project) {
      return res.status(404).json({
        success: false,
        message:
          "Project not found.",
      });
    }

    /*
    |--------------------------------------------------------------------------
    | Notification
    |--------------------------------------------------------------------------
    */

    await notify({
      companyId,
      recipientId: userId,
      projectId: project.id,

      notificationType:
        "project_update",

      title:
        "Project updated",

      message:
        `"${project.name}" was updated.`,

      metadata: {
        action: "updated",
        projectId: project.id,
        projectName: project.name,
      },
    });

    return res.status(200).json({
      success: true,
      message:
        "Project updated successfully.",
      data: project,
    });
  } catch (error) {
    console.error(
      "Update project error:",
      error
    );

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message:
          "A project with this project code already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message:
        "Unable to update project.",
    });
  }
}

/*
|--------------------------------------------------------------------------
| DELETE PROJECT
|--------------------------------------------------------------------------
*/

export async function remove(req, res) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    const { id } = req.params;

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Company information is missing.",
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message:
          "User information is missing.",
      });
    }

    if (!id) {
      return res.status(400).json({
        success: false,
        message:
          "Project ID is required.",
      });
    }

    /*
    |--------------------------------------------------------------------------
    | Get project before deleting it
    |--------------------------------------------------------------------------
    |
    | We need the project name for the notification because
    | the database row will no longer exist after deletion.
    |
    */

    const existingProject =
      await getProjectById(
        id,
        companyId
      );

    if (!existingProject) {
      return res.status(404).json({
        success: false,
        message:
          "Project not found.",
      });
    }

    const project =
      await deleteProject(
        id,
        companyId
      );

    if (!project) {
      return res.status(404).json({
        success: false,
        message:
          "Project not found.",
      });
    }

    /*
    |--------------------------------------------------------------------------
    | Notification
    |--------------------------------------------------------------------------
    |
    | The project has been deleted, so we intentionally
    | do not send projectId here if the foreign key uses
    | ON DELETE CASCADE.
    |
    */

    await notify({
      companyId,
      recipientId: userId,

      notificationType:
        "project_update",

      title:
        "Project deleted",

      message:
        `"${project.name}" was deleted.`,

      metadata: {
        action: "deleted",
        projectId: project.id,
        projectName: project.name,
      },
    });

    return res.status(200).json({
      success: true,
      message:
        "Project deleted successfully.",
      data: project,
    });
  } catch (error) {
    console.error(
      "Delete project error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to delete project.",
    });
  }
}
