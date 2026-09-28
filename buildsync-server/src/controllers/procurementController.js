import {
  listPurchaseRequests,
  getPurchaseRequest,
  createPurchaseRequest,
  updatePurchaseRequest,
  submitPurchaseRequest,
  approvePurchaseRequest,
  rejectPurchaseRequest,
  listPurchaseOrders,
  getPurchaseOrder,
  createPurchaseOrderFromRequest,
  listGoodsReceipts,
  receivePurchaseOrder,
  getProcurementSummary,
} from "../services/procurementService.js";

/*
|--------------------------------------------------------------------------
| HELPERS
|--------------------------------------------------------------------------
*/

function sendError(
  res,
  error,
  fallbackMessage = "Something went wrong."
) {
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

/*
|--------------------------------------------------------------------------
| PROCUREMENT SUMMARY
|--------------------------------------------------------------------------
*/

export async function getProcurementSummaryController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const summary =
      await getProcurementSummary(
        companyId
      );

    return res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to load procurement summary."
    );
  }
}

/*
|--------------------------------------------------------------------------
| LIST PURCHASE REQUESTS
|--------------------------------------------------------------------------
*/

export async function listPurchaseRequestsController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const {
      status,
      projectId,
      limit,
    } = req.query;

    const requests =
      await listPurchaseRequests({
        companyId,
        status,
        projectId,
        limit,
      });

    return res.status(200).json({
      success: true,
      data: requests,
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to load purchase requests."
    );
  }
}

/*
|--------------------------------------------------------------------------
| GET PURCHASE REQUEST
|--------------------------------------------------------------------------
*/

export async function getPurchaseRequestController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const {
      purchaseRequestId,
    } = req.params;

    const request =
      await getPurchaseRequest(
        purchaseRequestId,
        companyId
      );

    return res.status(200).json({
      success: true,
      data: request,
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to load purchase request."
    );
  }
}

/*
|--------------------------------------------------------------------------
| CREATE PURCHASE REQUEST
|--------------------------------------------------------------------------
*/

export async function createPurchaseRequestController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    const {
      projectId,
      budgetCategoryId,
      title,
      description,
      priority,
      requiredDate,
      notes,
      items,
    } = req.body;

    const request =
      await createPurchaseRequest({
        companyId,
        userId,
        projectId,
        budgetCategoryId,
        title,
        description,
        priority,
        requiredDate,
        notes,
        items,
      });

    return res.status(201).json({
      success: true,
      message:
        "Purchase request created successfully.",
      data: request,
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to create purchase request."
    );
  }
}

/*
|--------------------------------------------------------------------------
| UPDATE PURCHASE REQUEST
|--------------------------------------------------------------------------
*/

export async function updatePurchaseRequestController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const {
      purchaseRequestId,
    } = req.params;

    const {
      title,
      description,
      priority,
      requiredDate,
      budgetCategoryId,
      notes,
    } = req.body;

    const request =
      await updatePurchaseRequest({
        purchaseRequestId,
        companyId,
        title,
        description,
        priority,
        requiredDate,
        budgetCategoryId,
        notes,
      });

    return res.status(200).json({
      success: true,
      message:
        "Purchase request updated successfully.",
      data: request,
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to update purchase request."
    );
  }
}

/*
|--------------------------------------------------------------------------
| SUBMIT PURCHASE REQUEST
|--------------------------------------------------------------------------
*/

export async function submitPurchaseRequestController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    const {
      purchaseRequestId,
    } = req.params;

    const request =
      await submitPurchaseRequest({
        purchaseRequestId,
        companyId,
        userId,
      });

    return res.status(200).json({
      success: true,
      message:
        "Purchase request submitted for approval.",
      data: request,
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to submit purchase request."
    );
  }
}

/*
|--------------------------------------------------------------------------
| APPROVE PURCHASE REQUEST
|--------------------------------------------------------------------------
*/

export async function approvePurchaseRequestController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    const {
      purchaseRequestId,
    } = req.params;

    const request =
      await approvePurchaseRequest({
        purchaseRequestId,
        companyId,
        userId,
      });

    return res.status(200).json({
      success: true,
      message:
        "Purchase request approved successfully.",
      data: request,
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to approve purchase request."
    );
  }
}

/*
|--------------------------------------------------------------------------
| REJECT PURCHASE REQUEST
|--------------------------------------------------------------------------
*/

export async function rejectPurchaseRequestController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    const {
      purchaseRequestId,
    } = req.params;

    const {
      reason,
    } = req.body;

    const request =
      await rejectPurchaseRequest({
        purchaseRequestId,
        companyId,
        userId,
        reason,
      });

    return res.status(200).json({
      success: true,
      message:
        "Purchase request rejected.",
      data: request,
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to reject purchase request."
    );
  }
}

/*
|--------------------------------------------------------------------------
| LIST PURCHASE ORDERS
|--------------------------------------------------------------------------
*/

export async function listPurchaseOrdersController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const {
      status,
      projectId,
      supplierId,
      limit,
    } = req.query;

    const orders =
      await listPurchaseOrders({
        companyId,
        status,
        projectId,
        supplierId,
        limit,
      });

    return res.status(200).json({
      success: true,
      data: orders,
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to load purchase orders."
    );
  }
}

/*
|--------------------------------------------------------------------------
| GET PURCHASE ORDER
|--------------------------------------------------------------------------
*/

export async function getPurchaseOrderController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const {
      purchaseOrderId,
    } = req.params;

    const order =
      await getPurchaseOrder(
        purchaseOrderId,
        companyId
      );

    return res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to load purchase order."
    );
  }
}

/*
|--------------------------------------------------------------------------
| CREATE PURCHASE ORDER FROM PURCHASE REQUEST
|--------------------------------------------------------------------------
*/

export async function createPurchaseOrderFromRequestController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    const {
      purchaseRequestId,
    } = req.params;

    const {
      supplierId,
      expectedDate,
      tax,
      notes,
    } = req.body;

    const order =
      await createPurchaseOrderFromRequest({
        purchaseRequestId,
        companyId,
        userId,
        supplierId,
        expectedDate,
        tax,
        notes,
      });

    return res.status(201).json({
      success: true,
      message:
        "Purchase order created successfully.",
      data: order,
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to create purchase order."
    );
  }
}

/*
|--------------------------------------------------------------------------
| LIST GOODS RECEIPTS
|--------------------------------------------------------------------------
*/

export async function listGoodsReceiptsController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const {
      purchaseOrderId,
      projectId,
      limit,
    } = req.query;

    const receipts =
      await listGoodsReceipts({
        companyId,
        purchaseOrderId,
        projectId,
        limit,
      });

    return res.status(200).json({
      success: true,
      data: receipts,
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to load goods receipts."
    );
  }
}

/*
|--------------------------------------------------------------------------
| RECEIVE PURCHASE ORDER
|--------------------------------------------------------------------------
*/

export async function receivePurchaseOrderController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    const {
      purchaseOrderId,
    } = req.params;

    const {
      deliveryReference,
      receivedDate,
      notes,
      items,
    } = req.body;

    const result =
      await receivePurchaseOrder({
        purchaseOrderId,
        companyId,
        userId,
        deliveryReference,
        receivedDate,
        notes,
        items,
      });

    return res.status(201).json({
      success: true,
      message:
        "Goods receipt recorded successfully.",
      data: result,
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to receive purchase order."
    );
  }
}