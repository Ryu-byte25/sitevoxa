import {
  getTenders,
  getTenderById,
  createTender,
  updateTender,
  changeTenderStatus,
  getTenderActivities,
  getTenderSummary,
  deleteTender,
} from "../services/tenderService.js";


/*
|--------------------------------------------------------------------------
| HELPERS
|--------------------------------------------------------------------------
*/

function getCompanyId(req) {
  return (
    req.user?.companyId ||
    req.user?.company_id ||
    null
  );
}


function getUserId(req) {
  return (
    req.user?.id ||
    req.user?.userId ||
    req.user?.user_id ||
    null
  );
}


function sendError(res, error, fallbackMessage) {
  console.error(
    fallbackMessage,
    error
  );

  return res
    .status(error.statusCode || 500)
    .json({
      success: false,
      message:
        error.message ||
        fallbackMessage,
    });
}


function requireCompany(req) {
  const companyId =
    getCompanyId(req);

  if (!companyId) {
    const error =
      new Error(
        "Company context is required."
      );

    error.statusCode = 400;

    throw error;
  }

  return companyId;
}


/*
|--------------------------------------------------------------------------
| GET TENDERS
|--------------------------------------------------------------------------
*/

export async function getTendersController(
  req,
  res
) {
  try {
    const companyId =
      requireCompany(req);

    const {
      status,
      priority,
      clientId,
      opportunityId,
      search,
      limit,
      offset,
    } = req.query;

    const tenders =
      await getTenders(
        companyId,
        {
          status,
          priority,
          clientId,
          opportunityId,
          search,
          limit,
          offset,
        }
      );

    return res
      .status(200)
      .json({
        success: true,
        data: tenders,
      });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to fetch tenders."
    );
  }
}


/*
|--------------------------------------------------------------------------
| GET TENDER SUMMARY
|--------------------------------------------------------------------------
*/

export async function getTenderSummaryController(
  req,
  res
) {
  try {
    const companyId =
      requireCompany(req);

    const summary =
      await getTenderSummary(
        companyId
      );

    return res
      .status(200)
      .json({
        success: true,
        data: summary,
      });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to fetch tender summary."
    );
  }
}


/*
|--------------------------------------------------------------------------
| GET SINGLE TENDER
|--------------------------------------------------------------------------
*/

export async function getTenderByIdController(
  req,
  res
) {
  try {
    const companyId =
      requireCompany(req);

    const {
      tenderId,
    } = req.params;

    const tender =
      await getTenderById(
        tenderId,
        companyId
      );

    return res
      .status(200)
      .json({
        success: true,
        data: tender,
      });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to fetch tender."
    );
  }
}


/*
|--------------------------------------------------------------------------
| CREATE TENDER
|--------------------------------------------------------------------------
*/

export async function createTenderController(
  req,
  res
) {
  try {
    const companyId =
      requireCompany(req);

    const userId =
      getUserId(req);

    const {
      opportunityId,
      clientId,
      tenderNumber,
      title,
      description,
      location,
      clientName,
      contactName,
      contactEmail,
      contactPhone,
      estimatedValue,
      bidAmount,
      issueDate,
      deadline,
      status,
      priority,
      assignedTo,
      requirements,
      submissionMethod,
      submissionReference,
      notes,
    } = req.body || {};

    const tender =
      await createTender(
        companyId,
        userId,
        {
          opportunityId,
          clientId,
          tenderNumber,
          title,
          description,
          location,
          clientName,
          contactName,
          contactEmail,
          contactPhone,
          estimatedValue,
          bidAmount,
          issueDate,
          deadline,
          status,
          priority,
          assignedTo,
          requirements,
          submissionMethod,
          submissionReference,
          notes,
        }
      );

    return res
      .status(201)
      .json({
        success: true,
        message:
          "Tender created successfully.",
        data: tender,
      });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to create tender."
    );
  }
}


/*
|--------------------------------------------------------------------------
| UPDATE TENDER
|--------------------------------------------------------------------------
*/

export async function updateTenderController(
  req,
  res
) {
  try {
    const companyId =
      requireCompany(req);

    const userId =
      getUserId(req);

    const {
      tenderId,
    } = req.params;

    const tender =
      await updateTender(
        tenderId,
        companyId,
        userId,
        req.body || {}
      );

    return res
      .status(200)
      .json({
        success: true,
        message:
          "Tender updated successfully.",
        data: tender,
      });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to update tender."
    );
  }
}


/*
|--------------------------------------------------------------------------
| CHANGE TENDER STATUS
|--------------------------------------------------------------------------
*/

export async function changeTenderStatusController(
  req,
  res
) {
  try {
    const companyId =
      requireCompany(req);

    const userId =
      getUserId(req);

    const {
      tenderId,
    } = req.params;

    const {
      status,
      lossReason,
      submissionMethod,
      submissionReference,
    } = req.body || {};

    const tender =
      await changeTenderStatus(
        tenderId,
        companyId,
        userId,
        {
          status,
          lossReason,
          submissionMethod,
          submissionReference,
        }
      );

    return res
      .status(200)
      .json({
        success: true,
        message:
          "Tender status updated successfully.",
        data: tender,
      });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to update tender status."
    );
  }
}


/*
|--------------------------------------------------------------------------
| GET TENDER ACTIVITIES
|--------------------------------------------------------------------------
*/

export async function getTenderActivitiesController(
  req,
  res
) {
  try {
    const companyId =
      requireCompany(req);

    const {
      tenderId,
    } = req.params;

    const activities =
      await getTenderActivities(
        tenderId,
        companyId
      );

    return res
      .status(200)
      .json({
        success: true,
        data: activities,
      });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to fetch tender activity."
    );
  }
}


/*
|--------------------------------------------------------------------------
| DELETE TENDER
|--------------------------------------------------------------------------
*/

export async function deleteTenderController(
  req,
  res
) {
  try {
    const companyId =
      requireCompany(req);

    const userId =
      getUserId(req);

    const {
      tenderId,
    } = req.params;

    const deletedTender =
      await deleteTender(
        tenderId,
        companyId,
        userId
      );

    return res
      .status(200)
      .json({
        success: true,
        message:
          "Tender deleted successfully.",
        data: deletedTender,
      });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to delete tender."
    );
  }
}