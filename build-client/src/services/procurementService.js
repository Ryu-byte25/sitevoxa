import api from "./api";

/*
|--------------------------------------------------------------------------
| RESPONSE HELPER
|--------------------------------------------------------------------------
*/

function getResponseData(response) {
  return response?.data?.data ?? response?.data;
}

/*
|--------------------------------------------------------------------------
| PROCUREMENT SUMMARY
|--------------------------------------------------------------------------
*/

export async function fetchProcurementSummary() {
  const response = await api.get(
    "/procurement/summary"
  );

  return getResponseData(response);
}

/*
|--------------------------------------------------------------------------
| PURCHASE REQUESTS
|--------------------------------------------------------------------------
*/

export async function fetchPurchaseRequests({
  status,
  projectId,
  limit,
} = {}) {
  const params = {};

  if (status) {
    params.status = status;
  }

  if (projectId) {
    params.projectId = projectId;
  }

  if (limit) {
    params.limit = limit;
  }

  const response = await api.get(
    "/procurement/requests",
    {
      params,
    }
  );

  return getResponseData(response);
}

/*
|--------------------------------------------------------------------------
| GET PURCHASE REQUEST
|--------------------------------------------------------------------------
*/

export async function fetchPurchaseRequest(
  purchaseRequestId
) {
  if (!purchaseRequestId) {
    throw new Error(
      "Purchase request ID is required."
    );
  }

  const response = await api.get(
    `/procurement/requests/${purchaseRequestId}`
  );

  return getResponseData(response);
}

/*
|--------------------------------------------------------------------------
| CREATE PURCHASE REQUEST
|--------------------------------------------------------------------------
*/

export async function createPurchaseRequest(
  payload
) {
  if (!payload) {
    throw new Error(
      "Purchase request data is required."
    );
  }

  const response = await api.post(
    "/procurement/requests",
    payload
  );

  return getResponseData(response);
}

/*
|--------------------------------------------------------------------------
| UPDATE PURCHASE REQUEST
|--------------------------------------------------------------------------
*/

export async function updatePurchaseRequest(
  purchaseRequestId,
  payload
) {
  if (!purchaseRequestId) {
    throw new Error(
      "Purchase request ID is required."
    );
  }

  const response = await api.patch(
    `/procurement/requests/${purchaseRequestId}`,
    payload
  );

  return getResponseData(response);
}

/*
|--------------------------------------------------------------------------
| SUBMIT PURCHASE REQUEST
|--------------------------------------------------------------------------
*/

export async function submitPurchaseRequest(
  purchaseRequestId
) {
  if (!purchaseRequestId) {
    throw new Error(
      "Purchase request ID is required."
    );
  }

  const response = await api.post(
    `/procurement/requests/${purchaseRequestId}/submit`
  );

  return getResponseData(response);
}

/*
|--------------------------------------------------------------------------
| APPROVE PURCHASE REQUEST
|--------------------------------------------------------------------------
*/

export async function approvePurchaseRequest(
  purchaseRequestId
) {
  if (!purchaseRequestId) {
    throw new Error(
      "Purchase request ID is required."
    );
  }

  const response = await api.post(
    `/procurement/requests/${purchaseRequestId}/approve`
  );

  return getResponseData(response);
}

/*
|--------------------------------------------------------------------------
| REJECT PURCHASE REQUEST
|--------------------------------------------------------------------------
*/

export async function rejectPurchaseRequest(
  purchaseRequestId,
  reason
) {
  if (!purchaseRequestId) {
    throw new Error(
      "Purchase request ID is required."
    );
  }

  if (!reason?.trim()) {
    throw new Error(
      "A rejection reason is required."
    );
  }

  const response = await api.post(
    `/procurement/requests/${purchaseRequestId}/reject`,
    {
      reason: reason.trim(),
    }
  );

  return getResponseData(response);
}

/*
|--------------------------------------------------------------------------
| PURCHASE ORDERS
|--------------------------------------------------------------------------
*/

export async function fetchPurchaseOrders({
  status,
  projectId,
  supplierId,
  limit,
} = {}) {
  const params = {};

  if (status) {
    params.status = status;
  }

  if (projectId) {
    params.projectId = projectId;
  }

  if (supplierId) {
    params.supplierId = supplierId;
  }

  if (limit) {
    params.limit = limit;
  }

  const response = await api.get(
    "/procurement/orders",
    {
      params,
    }
  );

  return getResponseData(response);
}

/*
|--------------------------------------------------------------------------
| GET PURCHASE ORDER
|--------------------------------------------------------------------------
*/

export async function fetchPurchaseOrder(
  purchaseOrderId
) {
  if (!purchaseOrderId) {
    throw new Error(
      "Purchase order ID is required."
    );
  }

  const response = await api.get(
    `/procurement/orders/${purchaseOrderId}`
  );

  return getResponseData(response);
}

/*
|--------------------------------------------------------------------------
| CREATE PURCHASE ORDER FROM APPROVED REQUEST
|--------------------------------------------------------------------------
*/

export async function createPurchaseOrderFromRequest(
  purchaseRequestId,
  payload
) {
  if (!purchaseRequestId) {
    throw new Error(
      "Purchase request ID is required."
    );
  }

  if (!payload?.supplierId) {
    throw new Error(
      "Supplier is required."
    );
  }

  const response = await api.post(
    `/procurement/requests/${purchaseRequestId}/purchase-order`,
    payload
  );

  return getResponseData(response);
}

/*
|--------------------------------------------------------------------------
| GOODS RECEIPTS
|--------------------------------------------------------------------------
*/

export async function fetchGoodsReceipts({
  purchaseOrderId,
  projectId,
  limit,
} = {}) {
  const params = {};

  if (purchaseOrderId) {
    params.purchaseOrderId =
      purchaseOrderId;
  }

  if (projectId) {
    params.projectId = projectId;
  }

  if (limit) {
    params.limit = limit;
  }

  const response = await api.get(
    "/procurement/receipts",
    {
      params,
    }
  );

  return getResponseData(response);
}

/*
|--------------------------------------------------------------------------
| RECEIVE PURCHASE ORDER
|--------------------------------------------------------------------------
*/

export async function receivePurchaseOrder(
  purchaseOrderId,
  payload
) {
  if (!purchaseOrderId) {
    throw new Error(
      "Purchase order ID is required."
    );
  }

  if (
    !Array.isArray(payload?.items) ||
    payload.items.length === 0
  ) {
    throw new Error(
      "At least one received item is required."
    );
  }

  const response = await api.post(
    `/procurement/orders/${purchaseOrderId}/receive`,
    payload
  );

  return getResponseData(response);
}

/*
|--------------------------------------------------------------------------
| STATUS HELPERS
|--------------------------------------------------------------------------
*/

export function formatProcurementStatus(
  status
) {
  if (!status) {
    return "Unknown";
  }

  return String(status)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}

/*
|--------------------------------------------------------------------------
| CURRENCY HELPER
|--------------------------------------------------------------------------
*/

export function formatProcurementCurrency(
  value,
  currency = "NGN"
) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return new Intl.NumberFormat(
      "en-NG",
      {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }
    ).format(0);
  }

  return new Intl.NumberFormat(
    "en-NG",
    {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }
  ).format(amount);
}