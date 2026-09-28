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
| GET TENDERS
|--------------------------------------------------------------------------
*/

export async function getTenders(params = {}) {
  const response = await api.get(
    "/tenders",
    {
      params,
    }
  );

  return getResponseData(response);
}


/*
|--------------------------------------------------------------------------
| GET TENDER SUMMARY
|--------------------------------------------------------------------------
*/

export async function getTenderSummary() {
  const response = await api.get(
    "/tenders/summary"
  );

  return getResponseData(response);
}


/*
|--------------------------------------------------------------------------
| GET SINGLE TENDER
|--------------------------------------------------------------------------
*/

export async function getTenderById(tenderId) {
  if (!tenderId) {
    throw new Error(
      "Tender ID is required."
    );
  }

  const response = await api.get(
    `/tenders/${tenderId}`
  );

  return getResponseData(response);
}


/*
|--------------------------------------------------------------------------
| CREATE TENDER
|--------------------------------------------------------------------------
*/

export async function createTender(payload) {
  const response = await api.post(
    "/tenders",
    payload
  );

  return getResponseData(response);
}


/*
|--------------------------------------------------------------------------
| UPDATE TENDER
|--------------------------------------------------------------------------
*/

export async function updateTender(
  tenderId,
  payload
) {
  if (!tenderId) {
    throw new Error(
      "Tender ID is required."
    );
  }

  const response = await api.patch(
    `/tenders/${tenderId}`,
    payload
  );

  return getResponseData(response);
}


/*
|--------------------------------------------------------------------------
| CHANGE TENDER STATUS
|--------------------------------------------------------------------------
*/

export async function changeTenderStatus(
  tenderId,
  payload
) {
  if (!tenderId) {
    throw new Error(
      "Tender ID is required."
    );
  }

  const response = await api.patch(
    `/tenders/${tenderId}/status`,
    payload
  );

  return getResponseData(response);
}


/*
|--------------------------------------------------------------------------
| GET TENDER ACTIVITIES
|--------------------------------------------------------------------------
*/

export async function getTenderActivities(
  tenderId
) {
  if (!tenderId) {
    throw new Error(
      "Tender ID is required."
    );
  }

  const response = await api.get(
    `/tenders/${tenderId}/activities`
  );

  return getResponseData(response);
}


/*
|--------------------------------------------------------------------------
| DELETE TENDER
|--------------------------------------------------------------------------
*/

export async function deleteTender(tenderId) {
  if (!tenderId) {
    throw new Error(
      "Tender ID is required."
    );
  }

  const response = await api.delete(
    `/tenders/${tenderId}`
  );

  return getResponseData(response);
}


/*
|--------------------------------------------------------------------------
| EXPORT
|--------------------------------------------------------------------------
*/

const tenderService = {
  getTenders,
  getTenderSummary,
  getTenderById,
  createTender,
  updateTender,
  changeTenderStatus,
  getTenderActivities,
  deleteTender,
};

export default tenderService;