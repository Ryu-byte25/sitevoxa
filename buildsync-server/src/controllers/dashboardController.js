
import {
  getDashboardMetrics,
  getProjectMetrics,
} from "../services/dashboardService.js";

export async function getDashboardMetricsController(req, res) {
  try {
    const metrics = await getDashboardMetrics(
      req.user.companyId,
      req.user.id,
      req.user.role
    );

    return res.status(200).json({
      success: true,
      data: metrics,
    });
  } catch (error) {
    console.error(
      "Get dashboard metrics error:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to retrieve dashboard metrics.",
    });
  }
}

export async function getProjectMetricsController(req, res) {
  try {
    const { projectId } = req.params;

    const metrics = await getProjectMetrics(
      projectId,
      req.user.companyId
    );

    return res.status(200).json({
      success: true,
      data: metrics,
    });
  } catch (error) {
    console.error(
      "Get project metrics error:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to retrieve project metrics.",
    });
  }
}