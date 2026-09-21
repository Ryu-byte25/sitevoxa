
import api from "@/services/api";

/*
|--------------------------------------------------------------------------
| DOCUMENT SERVICE
|--------------------------------------------------------------------------
|
| SiteVoxa private document architecture:
|
| Browser
|    ↓
| Authenticated SiteVoxa API
|    ↓
| Temporary signed Cloudflare R2 URL
|    ↓
| Private R2 object
|    ↓
| Browser
|
| R2 credentials NEVER reach the browser.
|
|--------------------------------------------------------------------------
*/

const DOCUMENTS_ENDPOINT = "/documents";

/*
|--------------------------------------------------------------------------
| HELPERS
|--------------------------------------------------------------------------
*/

function getResponseData(response) {
  return response?.data?.data ?? response?.data ?? null;
}

function getErrorMessage(
  error,
  fallback = "Unable to complete document request."
) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
}

function createNormalizedError(error, fallback) {
  const normalizedError = new Error(
    getErrorMessage(error, fallback)
  );

  normalizedError.status =
    error?.response?.status ??
    error?.status ??
    null;

  normalizedError.response =
    error?.response ?? null;

  normalizedError.originalError =
    error;

  return normalizedError;
}

function normalizeDocumentId(documentId) {
  if (
    documentId === undefined ||
    documentId === null ||
    !String(documentId).trim()
  ) {
    throw new Error("Document ID is required.");
  }

  return String(documentId).trim();
}

function normalizeProjectId(projectId) {
  if (
    projectId === undefined ||
    projectId === null
  ) {
    return null;
  }

  const normalized = String(projectId).trim();

  return normalized || null;
}

/*
|--------------------------------------------------------------------------
| DOCUMENT NORMALIZATION
|--------------------------------------------------------------------------
*/

function normalizeDocument(document) {
  if (
    !document ||
    typeof document !== "object"
  ) {
    return document;
  }

  return {
    ...document,

    id:
      document.id ??
      document.documentId ??
      null,

    documentId:
      document.documentId ??
      document.id ??
      null,

    projectId:
      document.projectId ??
      document.project_id ??
      null,

    companyId:
      document.companyId ??
      document.company_id ??
      null,

    uploadedBy:
      document.uploadedBy ??
      document.uploaded_by ??
      null,

    fileName:
      document.fileName ??
      document.file_name ??
      document.name ??
      null,

    fileUrl:
      document.fileUrl ??
      document.file_url ??
      null,

    fileSize:
      document.fileSize ??
      document.file_size ??
      null,

    mimeType:
      document.mimeType ??
      document.mime_type ??
      "application/octet-stream",

    documentType:
      document.documentType ??
      document.document_type ??
      "other",

    storageProvider:
      document.storageProvider ??
      document.storage_provider ??
      null,

    storageKey:
      document.storageKey ??
      document.storage_key ??
      null,

    createdAt:
      document.createdAt ??
      document.created_at ??
      null,

    updatedAt:
      document.updatedAt ??
      document.updated_at ??
      null,
  };
}

function normalizeDocuments(documents) {
  if (!Array.isArray(documents)) {
    return [];
  }

  return documents.map(normalizeDocument);
}

/*
|--------------------------------------------------------------------------
| GET DOCUMENTS
|--------------------------------------------------------------------------
*/

export async function getDocuments(options = {}) {
  try {
    const {
      projectId,
      documentType,
    } = options || {};

    const params = {};

    const normalizedProjectId =
      normalizeProjectId(projectId);

    if (normalizedProjectId) {
      params.projectId =
        normalizedProjectId;
    }

    if (
      documentType !== undefined &&
      documentType !== null &&
      String(documentType).trim()
    ) {
      params.documentType =
        String(documentType).trim();
    }

    const response =
      await api.get(
        DOCUMENTS_ENDPOINT,
        {
          params,
        }
      );

    return normalizeDocuments(
      getResponseData(response)
    );
  } catch (error) {
    throw createNormalizedError(
      error,
      "Unable to retrieve documents."
    );
  }
}

/*
|--------------------------------------------------------------------------
| COMPANY DOCUMENTS
|--------------------------------------------------------------------------
*/

export async function getCompanyDocuments(
  options = {}
) {
  return getDocuments(options);
}

/*
|--------------------------------------------------------------------------
| PROJECT DOCUMENTS
|--------------------------------------------------------------------------
*/

export async function getProjectDocuments(
  projectId
) {
  const normalizedProjectId =
    normalizeProjectId(projectId);

  if (!normalizedProjectId) {
    throw new Error(
      "Project ID is required."
    );
  }

  return getDocuments({
    projectId:
      normalizedProjectId,
  });
}

/*
|--------------------------------------------------------------------------
| GET DOCUMENT BY ID
|--------------------------------------------------------------------------
*/

export async function getDocumentById(
  documentId
) {
  const normalizedDocumentId =
    normalizeDocumentId(documentId);

  try {
    const response =
      await api.get(
        `${DOCUMENTS_ENDPOINT}/${encodeURIComponent(
          normalizedDocumentId
        )}`
      );

    return normalizeDocument(
      getResponseData(response)
    );
  } catch (error) {
    throw createNormalizedError(
      error,
      "Unable to retrieve document."
    );
  }
}

/*
|--------------------------------------------------------------------------
| COMPATIBILITY ALIAS
|--------------------------------------------------------------------------
*/

export async function getDocument(
  documentId
) {
  return getDocumentById(documentId);
}

/*
|--------------------------------------------------------------------------
| CREATE DOCUMENT
|--------------------------------------------------------------------------
*/

export async function createDocument(
  file,
  options = {}
) {
  return uploadDocument(
    file,
    options
  );
}

/*
|--------------------------------------------------------------------------
| GET SIGNED DOCUMENT URL
|--------------------------------------------------------------------------
|
| Preferred backend endpoint:
|
| GET /documents/:documentId/view-url
|
| Backend:
|
| 1. Authenticates the SiteVoxa user.
| 2. Checks document/company permissions.
| 3. Finds the R2 storage key.
| 4. Generates a temporary signed R2 URL.
| 5. Returns the URL.
|
|--------------------------------------------------------------------------
*/

export async function getDocumentViewUrl(
  documentId
) {
  const normalizedDocumentId =
    normalizeDocumentId(documentId);

  try {
    const response =
      await api.get(
        `${DOCUMENTS_ENDPOINT}/${encodeURIComponent(
          normalizedDocumentId
        )}/view-url`
      );

    const data =
      getResponseData(response);

    const url =
      typeof data === "string"
        ? data
        : data?.url;

    if (!url) {
      throw new Error(
        "The server did not return a document access URL."
      );
    }

    return {
      ...(typeof data === "object" &&
      data
        ? data
        : {}),

      url,

      documentId:
        data?.documentId ??
        normalizedDocumentId,

      fileName:
        data?.fileName ??
        data?.file_name ??
        null,

      mimeType:
        data?.mimeType ??
        data?.mime_type ??
        "application/octet-stream",

      expiresIn:
        data?.expiresIn ??
        900,

      expiresAt:
        data?.expiresAt ??
        null,
    };
  } catch (error) {
    throw createNormalizedError(
      error,
      "Unable to generate document access URL."
    );
  }
}

/*
|--------------------------------------------------------------------------
| GET DOCUMENT SIGNED URL
|--------------------------------------------------------------------------
|
| Compatibility export.
|
| Some existing SiteVoxa code calls:
|
| getDocumentSignedUrl()
|
| Keep this export so the existing store/components do not break.
|
|--------------------------------------------------------------------------
*/

export async function getDocumentSignedUrl(
  documentId
) {
  const result =
    await getDocumentViewUrl(
      documentId
    );

  return result;
}

/*
|--------------------------------------------------------------------------
| FETCH AUTHENTICATED DOCUMENT
|--------------------------------------------------------------------------
*/

export async function fetchAuthenticatedDocument(
  documentId,
  options = {}
) {
  const normalizedDocumentId =
    normalizeDocumentId(documentId);

  const {
    signal,
    cache = "no-store",
  } = options || {};

  try {
    /*
    |--------------------------------------------------------------------------
    | STEP 1
    |--------------------------------------------------------------------------
    |
    | Authenticated request to SiteVoxa.
    |
    */

    const access =
      await getDocumentViewUrl(
        normalizedDocumentId
      );

    const signedUrl =
      access?.url;

    if (!signedUrl) {
      throw new Error(
        "The server did not return a valid signed document URL."
      );
    }

    /*
    |--------------------------------------------------------------------------
    | STEP 2
    |--------------------------------------------------------------------------
    |
    | Fetch the private R2 object using the signed URL.
    |
    | Do NOT send SiteVoxa authentication credentials to R2.
    |
    */

    let response;

    try {
      response =
        await fetch(
          signedUrl,
          {
            method: "GET",

            signal,

            cache,

            credentials: "omit",
          }
        );
    } catch (r2Error) {
      const error =
        new Error(
          "The document could not be opened. The private R2 file could not be reached by the browser."
        );

      error.status = 0;

      error.originalError =
        r2Error;

      throw error;
    }

    /*
    |--------------------------------------------------------------------------
    | STEP 3
    |--------------------------------------------------------------------------
    */

    if (!response.ok) {
      let responseText = "";

      try {
        responseText =
          await response.text();
      } catch {
        responseText = "";
      }

      const error =
        new Error(
          responseText ||
            `The document could not be opened (HTTP ${response.status}).`
        );

      error.status =
        response.status;

      error.response =
        response;

      throw error;
    }

    /*
    |--------------------------------------------------------------------------
    | STEP 4
    |--------------------------------------------------------------------------
    */

    const blob =
      await response.blob();

    if (
      !blob ||
      blob.size === 0
    ) {
      throw new Error(
        "The document was retrieved but contains no data."
      );
    }

    const mimeType =
      access?.mimeType ||
      blob.type ||
      "application/octet-stream";

    const fileName =
      access?.fileName ||
      null;

    const objectUrl =
      URL.createObjectURL(
        new Blob(
          [blob],
          {
            type: mimeType,
          }
        )
      );

    return {
      blob,

      objectUrl,

      url:
        objectUrl,

      signedUrl,

      documentId:
        normalizedDocumentId,

      fileName,

      mimeType,

      size:
        blob.size,

      expiresIn:
        access?.expiresIn ??
        900,

      expiresAt:
        access?.expiresAt ??
        null,

      response,
    };
  } catch (error) {
    if (
      error?.status === 0 ||
      error?.status >= 400
    ) {
      throw error;
    }

    throw createNormalizedError(
      error,
      "The document could not be opened."
    );
  }
}

/*
|--------------------------------------------------------------------------
| DOWNLOAD AUTHENTICATED DOCUMENT
|--------------------------------------------------------------------------
*/

export async function downloadAuthenticatedDocument(
  documentId,
  options = {}
) {
  const result =
    await fetchAuthenticatedDocument(
      documentId,
      options
    );

  const downloadName =
    result.fileName ||
    `document-${documentId}`;

  const downloadUrl =
    URL.createObjectURL(
      new Blob(
        [result.blob],
        {
          type:
            result.mimeType ||
            result.blob.type ||
            "application/octet-stream",
        }
      )
    );

  const anchor =
    document.createElement("a");

  anchor.href =
    downloadUrl;

  anchor.download =
    downloadName;

  anchor.style.display =
    "none";

  document.body.appendChild(
    anchor
  );

  anchor.click();

  anchor.remove();

  setTimeout(() => {
    URL.revokeObjectURL(
      downloadUrl
    );
  }, 1000);

  return {
    ...result,

    downloadName,
  };
}

/*
|--------------------------------------------------------------------------
| OPEN DOCUMENT
|--------------------------------------------------------------------------
*/

export async function openDocument(
  documentId
) {
  const access =
    await getDocumentViewUrl(
      documentId
    );

  if (!access?.url) {
    throw new Error(
      "Unable to open document."
    );
  }

  const newWindow =
    window.open(
      access.url,
      "_blank",
      "noopener,noreferrer"
    );

  if (!newWindow) {
    throw new Error(
      "The document could not be opened because the browser blocked the new window."
    );
  }

  return {
    ...access,

    url:
      access.url,
  };
}

/*
|--------------------------------------------------------------------------
| DOWNLOAD DOCUMENT
|--------------------------------------------------------------------------
*/

export async function downloadDocument(
  documentId,
  options = {}
) {
  return downloadAuthenticatedDocument(
    documentId,
    options
  );
}

/*
|--------------------------------------------------------------------------
| UPLOAD DOCUMENT
|--------------------------------------------------------------------------
*/

export async function uploadDocument(
  file,
  options = {}
) {
  if (!file) {
    throw new Error(
      "Please select a document to upload."
    );
  }

  const {
    projectId,
    name,
    description,
    documentType,
    onUploadProgress,
    signal,
  } = options || {};

  const formData =
    new FormData();

  formData.append(
    "file",
    file
  );

  const normalizedProjectId =
    normalizeProjectId(
      projectId
    );

  if (normalizedProjectId) {
    formData.append(
      "projectId",
      normalizedProjectId
    );
  }

  if (
    name !== undefined &&
    name !== null
  ) {
    formData.append(
      "name",
      String(name)
    );
  }

  if (
    description !== undefined &&
    description !== null
  ) {
    formData.append(
      "description",
      String(description)
    );
  }

  if (
    documentType !== undefined &&
    documentType !== null
  ) {
    formData.append(
      "documentType",
      String(documentType)
    );
  }

  try {
    const response =
      await api.post(
        `${DOCUMENTS_ENDPOINT}/upload`,
        formData,
        {
          signal,

          onUploadProgress,
        }
      );

    return normalizeDocument(
      getResponseData(response)
    );
  } catch (error) {
    throw createNormalizedError(
      error,
      "Unable to upload document."
    );
  }
}

/*
|--------------------------------------------------------------------------
| UPDATE DOCUMENT
|--------------------------------------------------------------------------
*/

export async function updateDocument(
  documentId,
  updates = {}
) {
  const normalizedDocumentId =
    normalizeDocumentId(
      documentId
    );

  if (
    !updates ||
    typeof updates !== "object"
  ) {
    throw new Error(
      "Document updates are required."
    );
  }

  try {
    const response =
      await api.patch(
        `${DOCUMENTS_ENDPOINT}/${encodeURIComponent(
          normalizedDocumentId
        )}`,
        updates
      );

    return normalizeDocument(
      getResponseData(response)
    );
  } catch (error) {
    throw createNormalizedError(
      error,
      "Unable to update document."
    );
  }
}

/*
|--------------------------------------------------------------------------
| DELETE DOCUMENT
|--------------------------------------------------------------------------
*/

export async function deleteDocument(
  documentId
) {
  const normalizedDocumentId =
    normalizeDocumentId(
      documentId
    );

  try {
    const response =
      await api.delete(
        `${DOCUMENTS_ENDPOINT}/${encodeURIComponent(
          normalizedDocumentId
        )}`
      );

    return (
      getResponseData(response) || {
        success: true,
      }
    );
  } catch (error) {
    throw createNormalizedError(
      error,
      "Unable to delete document."
    );
  }
}

/*
|--------------------------------------------------------------------------
| COMPATIBILITY EXPORTS
|--------------------------------------------------------------------------
*/

export const getDocumentsService =
  getDocuments;

export const getCompanyDocumentsService =
  getCompanyDocuments;

export const getProjectDocumentsService =
  getProjectDocuments;

export const getDocumentByIdService =
  getDocumentById;

export const getDocumentViewUrlService =
  getDocumentViewUrl;

export const getDocumentSignedUrlService =
  getDocumentSignedUrl;

export const fetchDocument =
  fetchAuthenticatedDocument;

export const fetchAuthenticatedFile =
  fetchAuthenticatedDocument;

export const downloadDocumentService =
  downloadDocument;

export const downloadAuthenticatedFile =
  downloadAuthenticatedDocument;

export const uploadDocumentService =
  uploadDocument;

export const createDocumentService =
  createDocument;

export const updateDocumentService =
  updateDocument;

export const deleteDocumentService =
  deleteDocument;

/*
|--------------------------------------------------------------------------
| DEFAULT EXPORT
|--------------------------------------------------------------------------
*/

const documentService = {
  getDocuments,

  getCompanyDocuments,

  getProjectDocuments,

  getDocumentById,

  getDocument,

  createDocument,

  getDocumentViewUrl,

  getDocumentSignedUrl,

  fetchAuthenticatedDocument,

  fetchDocument,

  fetchAuthenticatedFile,

  downloadAuthenticatedDocument,

  downloadDocument,

  openDocument,

  uploadDocument,

  updateDocument,

  deleteDocument,
};

export default documentService;