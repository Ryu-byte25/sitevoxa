import {
  createProject,
  getCompanyProjects,
  getProjectById,
  updateProject,
  deleteProject,
  getProjectProgressData,
  recordProjectProgressUpdate,
  createProjectMilestoneRecord,
  updateProjectMilestoneStatusRecord,
} from "../services/projectService.js";

import { notify } from "../utils/notificationHelper.js";

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

function normalizeString(value) {
  if (
    value === undefined ||
    value === null
  ) {
    return null;
  }

  const normalized =
    String(value).trim();

  return normalized || null;
}

function getCompanyId(req) {
  return (
    req.user?.companyId ||
    req.user?.company_id ||
    null
  );
}

function getUserId(req) {
  return (
    req.user?.userId ||
    req.user?.id ||
    null
  );
}

function parseOptionalNumber(value) {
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

/*
|--------------------------------------------------------------------------
| CREATE PROJECT
|--------------------------------------------------------------------------
*/

export async function create(req, res) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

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
      project_code,
      description,
      location,
      status,
      budget,
      progress,
      startDate,
      start_date,
      expectedEndDate,
      expected_end_date,
      managerId,
      manager_id,
      managerName,
      manager_name,
      clientId,
      client_id,
      clientName,
      client_name,
      clientRecordId,
      client_record_id,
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
          projectCode ??
          project_code,

        description,
        location,
        status,

        budget:
          parseOptionalNumber(
            budget
          ),

        progress:
          progress ?? 0,

        startDate:
          startDate ??
          start_date,

        expectedEndDate:
          expectedEndDate ??
          expected_end_date,

        managerId:
          managerId ??
          manager_id,

        managerName:
          managerName ??
          manager_name,

        clientId:
          clientId ??
          client_id,

        clientName:
          clientName ??
          client_name,

        clientRecordId:
          clientRecordId ??
          client_record_id,
      });

    await notify({
      companyId,
      recipientId: userId,
      projectId: project.id,

      notificationType:
        "project_update",

      title:
        "Project created",

      message:
        `"${project.name}" was created.`,

      metadata: {
        action: "created",
        projectId:
          project.id,
        projectName:
          project.name,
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

    return res.status(500).json({
      success: false,
      message:
        "Unable to create project.",
    });
  }
}

/*
|--------------------------------------------------------------------------
| LIST PROJECTS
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
        "Unable to load projects.",
    });
  }
}

/*
|--------------------------------------------------------------------------
| GET ONE PROJECT
|--------------------------------------------------------------------------
*/

export async function getOne(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const { id } =
      req.params;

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
        "Unable to load project.",
    });
  }
}

/*
|--------------------------------------------------------------------------
| UPDATE PROJECT
|--------------------------------------------------------------------------
*/

export async function update(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    const { id } =
      req.params;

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
      project_code,
      description,
      location,
      status,
      budget,
      progress,
      startDate,
      start_date,
      expectedEndDate,
      expected_end_date,
      actualEndDate,
      actual_end_date,
      managerId,
      manager_id,
      managerName,
      manager_name,
      clientId,
      client_id,
      clientName,
      client_name,
      clientRecordId,
      client_record_id,
    } = req.body;

    const project =
      await updateProject({
        projectId: id,
        companyId,

        name:
          name === undefined
            ? undefined
            : normalizeString(
                name
              ),

        projectCode:
          projectCode ??
          project_code,

        description,
        location,
        status,

        budget:
          budget === undefined
            ? undefined
            : parseOptionalNumber(
                budget
              ),

        progress,

        startDate:
          startDate ??
          start_date,

        expectedEndDate:
          expectedEndDate ??
          expected_end_date,

        actualEndDate:
          actualEndDate ??
          actual_end_date,

        managerId:
          managerId ??
          manager_id,

        managerName:
          managerName ??
          manager_name,

        clientId:
          clientId ??
          client_id,

        clientName:
          clientName ??
          client_name,

        clientRecordId:
          clientRecordId ??
          client_record_id,
      });

    if (!project) {
      return res.status(404).json({
        success: false,
        message:
          "Project not found.",
      });
    }

    await notify({
      companyId,
      recipientId: userId,
      projectId: id,

      notificationType:
        "project_update",

      title:
        "Project updated",

      message:
        `"${project.name}" was updated.`,

      metadata: {
        action: "updated",
        projectId:
          project.id,
        projectName:
          project.name,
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

export async function remove(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    const { id } =
      req.params;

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
    | The project is already deleted here, so no projectId is supplied as the
    | notification's foreign-key project reference.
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
        projectId:
          project.id,
        projectName:
          project.name,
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

/*
|--------------------------------------------------------------------------
| GET PROJECT PROGRESS
|--------------------------------------------------------------------------
*/

export async function getProgress(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const { id } =
      req.params;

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

    const data =
      await getProjectProgressData(
        id,
        companyId
      );

    if (!data) {
      return res.status(404).json({
        success: false,
        message:
          "Project not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error(
      "Get project progress error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to load project progress.",
    });
  }
}

/*
|--------------------------------------------------------------------------
| RECORD PROJECT PROGRESS
|--------------------------------------------------------------------------
*/

export async function recordProgress(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    const { id } =
      req.params;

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

    const {
      actualProgress,
      plannedProgress,
      note,
    } = req.body;

    if (
      actualProgress === undefined ||
      actualProgress === null ||
      actualProgress === ""
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Actual progress is required.",
      });
    }

    const data =
      await recordProjectProgressUpdate({
        projectId: id,
        companyId,
        userId,
        actualProgress,
        plannedProgress,
        note,
      });

    if (!data) {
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
      projectId: id,

      notificationType:
        "project_update",

      title:
        "Project progress updated",

      message:
        `"${data.project.name}" progress is now ${data.project.progress}%.`,

      metadata: {
        action:
          "progress_updated",

        projectId: id,

        projectName:
          data.project.name,

        progress:
          data.project.progress,
      },
    });

    return res.status(201).json({
      success: true,
      message:
        "Project progress updated.",
      data,
    });
  } catch (error) {
    console.error(
      "Record project progress error:",
      error
    );

    const validationError =
      error.message ===
        "Actual progress must be between 0 and 100." ||
      error.message ===
        "Planned progress must be between 0 and 100.";

    return res
      .status(
        validationError
          ? 400
          : 500
      )
      .json({
        success: false,

        message:
          validationError
            ? error.message
            : "Unable to record project progress.",
      });
  }
}

/*
|--------------------------------------------------------------------------
| CREATE PROJECT MILESTONE
|--------------------------------------------------------------------------
*/

export async function createMilestone(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    const { id } =
      req.params;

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

    const {
      title,
      description,
      targetDate,
      weight,
    } = req.body;

    if (!normalizeString(title)) {
      return res.status(400).json({
        success: false,
        message:
          "Milestone title is required.",
      });
    }

    const milestone =
      await createProjectMilestoneRecord({
        projectId: id,
        companyId,
        userId,
        title,
        description,
        targetDate,
        weight,
      });

    if (!milestone) {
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
      projectId: id,

      notificationType:
        "project_update",

      title:
        "Project milestone created",

      message:
        `"${milestone.title}" was added to the project.`,

      metadata: {
        action:
          "milestone_created",

        projectId: id,

        milestoneId:
          milestone.id,

        milestoneTitle:
          milestone.title,
      },
    });

    return res.status(201).json({
      success: true,
      message:
        "Milestone created.",
      data: milestone,
    });
  } catch (error) {
    console.error(
      "Create project milestone error:",
      error
    );

    const validationError =
      error.message ===
        "Milestone title is required." ||
      error.message ===
        "Milestone weight must be between 0 and 100.";

    return res
      .status(
        validationError
          ? 400
          : 500
      )
      .json({
        success: false,

        message:
          validationError
            ? error.message
            : "Unable to create milestone.",
      });
  }
}

/*
|--------------------------------------------------------------------------
| UPDATE PROJECT MILESTONE STATUS
|--------------------------------------------------------------------------
*/

export async function changeMilestoneStatus(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    const {
      id,
      milestoneId,
    } = req.params;

    const { status } =
      req.body;

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Company information is missing.",
      });
    }

    if (
      !id ||
      !milestoneId
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Project and milestone IDs are required.",
      });
    }

    if (!status) {
      return res.status(400).json({
        success: false,
        message:
          "Milestone status is required.",
      });
    }

    const milestone =
      await updateProjectMilestoneStatusRecord({
        projectId: id,
        milestoneId,
        companyId,
        status,
      });

    if (!milestone) {
      return res.status(404).json({
        success: false,
        message:
          "Milestone not found.",
      });
    }

    /*
    |--------------------------------------------------------------------------
    | Notification
    |--------------------------------------------------------------------------
    */

    if (userId) {
      await notify({
        companyId,
        recipientId: userId,
        projectId: id,

        notificationType:
          "project_update",

        title:
          "Milestone updated",

        message:
          `"${milestone.title}" is now ${String(
            milestone.status
          ).replaceAll("_", " ")}.`,

        metadata: {
          action:
            "milestone_status_updated",

          projectId: id,

          milestoneId:
            milestone.id,

          milestoneTitle:
            milestone.title,

          status:
            milestone.status,
        },
      });
    }

    return res.status(200).json({
      success: true,
      message:
        "Milestone updated.",
      data: milestone,
    });
  } catch (error) {
    console.error(
      "Update project milestone error:",
      error
    );

    const validationError =
      error.message ===
      "Invalid milestone status.";

    return res
      .status(
        validationError
          ? 400
          : 500
      )
      .json({
        success: false,

        message:
          validationError
            ? error.message
            : "Unable to update milestone.",
      });
  }
}