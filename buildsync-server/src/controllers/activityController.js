import {
  createActivity,
  getCompanyActivities,
  getProjectActivities,
  getActivityById,
  deleteActivity,
} from "../services/activityService.js";

export async function createActivityController(req, res) {
  try {
    const {
      projectId,
      activityType,
      entityType,
      entityId,
      title,
      description,
      metadata,
    } = req.body;

    if (!activityType || !title) {
      return res.status(400).json({
        success: false,
        message: "activityType and title are required.",
      });
    }

    const activity = await createActivity({
      companyId: req.user.companyId,
      projectId,
      actorId: req.user.id,
      activityType,
      entityType,
      entityId,
      title,
      description,
      metadata,
    });

    return res.status(201).json({
      success: true,
      message: "Activity created successfully.",
      data: activity,
    });
  } catch (error) {
    console.error("Create activity error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create activity.",
    });
  }
}

export async function getCompanyActivitiesController(req, res) {
  try {
    const limit = Math.min(
      Math.max(Number(req.query.limit) || 20, 1),
      100
    );

    const offset = Math.max(
      Number(req.query.offset) || 0,
      0
    );

    const { activityType, entityType } = req.query;

    const activities = await getCompanyActivities(
      req.user.companyId,
      {
        limit,
        offset,
        activityType,
        entityType,
      }
    );

    return res.status(200).json({
      success: true,
      data: activities,
    });
  } catch (error) {
    console.error("Get company activities error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve activities.",
    });
  }
}

export async function getProjectActivitiesController(req, res) {
  try {
    const { projectId } = req.params;

    const limit = Math.min(
      Math.max(Number(req.query.limit) || 20, 1),
      100
    );

    const offset = Math.max(
      Number(req.query.offset) || 0,
      0
    );

    const activities = await getProjectActivities(
      projectId,
      req.user.companyId,
      {
        limit,
        offset,
      }
    );

    return res.status(200).json({
      success: true,
      data: activities,
    });
  } catch (error) {
    console.error("Get project activities error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to retrieve project activities.",
    });
  }
}

export async function getActivityByIdController(req, res) {
  try {
    const { activityId } = req.params;

    const activity = await getActivityById(
      activityId,
      req.user.companyId
    );

    return res.status(200).json({
      success: true,
      data: activity,
    });
  } catch (error) {
    console.error("Get activity error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to retrieve activity.",
    });
  }
}

export async function deleteActivityController(req, res) {
  try {
    const { activityId } = req.params;

    const activity = await deleteActivity(
      activityId,
      req.user.companyId
    );

    return res.status(200).json({
      success: true,
      message: "Activity deleted successfully.",
      data: activity,
    });
  } catch (error) {
    console.error("Delete activity error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to delete activity.",
    });
  }
}