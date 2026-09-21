import {
  getCompanyOverviewReport,
  getProjectSummaryReport,
  getFinancialReport,
  getTaskProgressReport,
  getTeamReport,
  saveReportSnapshot,
  getSavedReports,
} from "../services/reportService.js";

export async function getCompanyOverviewReportController(
  req,
  res
) {
  try {
    const report = await getCompanyOverviewReport(
      req.user.companyId
    );

    return res.status(200).json({
      success: true,
      data: report,
    });
  } catch (error) {
    console.error(
      "Company overview report error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to generate company overview report.",
    });
  }
}

export async function getProjectSummaryReportController(
  req,
  res
) {
  try {
    const { projectId } = req.params;

    const report = await getProjectSummaryReport(
      projectId,
      req.user.companyId
    );

    return res.status(200).json({
      success: true,
      data: report,
    });
  } catch (error) {
    console.error(
      "Project summary report error:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to generate project summary report.",
    });
  }
}

export async function getFinancialReportController(
  req,
  res
) {
  try {
    const { projectId } = req.params;

    const report = await getFinancialReport(
      projectId,
      req.user.companyId
    );

    return res.status(200).json({
      success: true,
      data: report,
    });
  } catch (error) {
    console.error(
      "Financial report error:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to generate financial report.",
    });
  }
}

export async function getTaskProgressReportController(
  req,
  res
) {
  try {
    const { projectId } = req.params;

    const report = await getTaskProgressReport(
      projectId,
      req.user.companyId
    );

    return res.status(200).json({
      success: true,
      data: report,
    });
  } catch (error) {
    console.error(
      "Task progress report error:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to generate task progress report.",
    });
  }
}

export async function getTeamReportController(
  req,
  res
) {
  try {
    const { projectId } = req.params;

    const report = await getTeamReport(
      projectId,
      req.user.companyId
    );

    return res.status(200).json({
      success: true,
      data: report,
    });
  } catch (error) {
    console.error(
      "Team report error:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to generate team report.",
    });
  }
}

export async function saveReportSnapshotController(
  req,
  res
) {
  try {
    const {
      projectId,
      reportType,
      title,
      reportData,
    } = req.body;

    if (!reportType || !title || !reportData) {
      return res.status(400).json({
        success: false,
        message:
          "reportType, title and reportData are required.",
      });
    }

    const snapshot = await saveReportSnapshot({
      companyId: req.user.companyId,
      projectId,
      generatedBy: req.user.id,
      reportType,
      title,
      reportData,
    });

    return res.status(201).json({
      success: true,
      message: "Report saved successfully.",
      data: snapshot,
    });
  } catch (error) {
    console.error(
      "Save report snapshot error:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to save report.",
    });
  }
}

export async function getSavedReportsController(
  req,
  res
) {
  try {
    const reports = await getSavedReports(
      req.user.companyId
    );

    return res.status(200).json({
      success: true,
      data: reports,
    });
  } catch (error) {
    console.error(
      "Get saved reports error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve saved reports.",
    });
  }
}