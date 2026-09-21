
import { randomUUID } from "crypto";

import pool from "../config/database.js";

import {
  uploadDocumentToR2,
  generateDocumentSignedUrl,
  deleteDocumentFromR2,
} from "../services/r2Service.js";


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
  return req.user?.id || null;
}


function sendError(
  res,
  error,
  fallbackMessage
) {
  console.error(
    fallbackMessage,
    error
  );

  const statusCode =
    Number(error?.statusCode) >= 400 &&
    Number(error?.statusCode) < 600
      ? Number(error.statusCode)
      : 500;

  return res.status(statusCode).json({
    success: false,
    message:
      error?.message ||
      fallbackMessage,
  });
}


function normalizeNullableString(value) {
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


function normalizeDocumentName(
  name,
  fallback
) {
  const normalized =
    name === undefined ||
    name === null
      ? ""
      : String(name).trim();

  return (
    normalized ||
    fallback
  );
}


/*
|--------------------------------------------------------------------------
| VERIFY PROJECT OWNERSHIP
|--------------------------------------------------------------------------
*/

async function verifyProjectOwnership(
  projectId,
  companyId
) {
  if (
    !projectId ||
    !companyId
  ) {
    return false;
  }

  const result =
    await pool.query(
      `
        SELECT id
        FROM projects
        WHERE id = $1
          AND company_id = $2
        LIMIT 1
      `,
      [
        projectId,
        companyId,
      ]
    );

  return result.rowCount > 0;
}


/*
|--------------------------------------------------------------------------
| FIND DOCUMENT
|--------------------------------------------------------------------------
|
| Every document lookup is scoped to the authenticated company.
|
|--------------------------------------------------------------------------
*/

async function findDocument(
  documentId,
  companyId
) {
  const result =
    await pool.query(
      `
        SELECT
          d.id,
          d.company_id,
          d.project_id,

          d.name,
          d.file_name,
          d.description,
          d.document_type,

          d.file_url,

          d.file_size,
          d.mime_type,

          d.storage_provider,
          d.storage_key,

          d.uploaded_by,

          d.version,

          d.created_at,
          d.updated_at,

          p.name AS project_name,
          p.project_code,

          u.first_name AS uploader_first_name,
          u.last_name AS uploader_last_name,
          u.email AS uploader_email

        FROM documents d

        LEFT JOIN projects p
          ON p.id = d.project_id

        LEFT JOIN users u
          ON u.id = d.uploaded_by

        WHERE d.id = $1
          AND d.company_id = $2

        LIMIT 1
      `,
      [
        documentId,
        companyId,
      ]
    );

  return (
    result.rows[0] ||
    null
  );
}


/*
|--------------------------------------------------------------------------
| CREATE DOCUMENT RECORD
|--------------------------------------------------------------------------
*/

export async function createDocumentController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);

    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Your company could not be identified.",
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message:
          "Authenticated user could not be identified.",
      });
    }

    const {
      projectId,
      name,
      fileName,
      file_name,
      description,
      documentType,
      document_type,
      fileSize,
      file_size,
      mimeType,
      mime_type,
      storageProvider,
      storage_provider,
      storageKey,
      storage_key,
      fileUrl,
      file_url,
    } = req.body || {};


    const normalizedProjectId =
      normalizeNullableString(
        projectId
      );


    /*
    |--------------------------------------------------------------------------
    | VERIFY PROJECT
    |--------------------------------------------------------------------------
    */

    if (normalizedProjectId) {
      const projectExists =
        await verifyProjectOwnership(
          normalizedProjectId,
          companyId
        );

      if (!projectExists) {
        return res.status(404).json({
          success: false,
          message:
            "Project not found.",
        });
      }
    }


    /*
    |--------------------------------------------------------------------------
    | NORMALIZE STORAGE KEY
    |--------------------------------------------------------------------------
    */

    const normalizedStorageKey =
      normalizeNullableString(
        storageKey ||
        storage_key ||
        fileUrl ||
        file_url
      );


    if (!normalizedStorageKey) {
      return res.status(400).json({
        success: false,
        message:
          "R2 storage key is required.",
      });
    }


    /*
    |--------------------------------------------------------------------------
    | GENERATE DOCUMENT ID
    |--------------------------------------------------------------------------
    */

    const documentId =
      randomUUID();


    const normalizedFileName =
      normalizeNullableString(
        fileName ||
        file_name
      );


    const normalizedName =
      normalizeDocumentName(
        name,
        normalizedFileName ||
          "Untitled document"
      );


    /*
    |--------------------------------------------------------------------------
    | R2 IS PRIVATE
    |--------------------------------------------------------------------------
    |
    | Never store a signed URL in file_url.
    |
    | The storage key is stored instead.
    |
    |--------------------------------------------------------------------------
    */

    const normalizedFileUrl =
      normalizedStorageKey;


    const result =
      await pool.query(
        `
          INSERT INTO documents (
            id,
            company_id,
            project_id,
            name,
            file_name,
            description,
            document_type,
            file_url,
            file_size,
            mime_type,
            storage_provider,
            storage_key,
            uploaded_by
          )

          VALUES (
            $1,
            $2,
            $3,
            $4,
            $5,
            $6,
            $7,
            $8,
            $9,
            $10,
            $11,
            $12,
            $13
          )

          RETURNING *
        `,
        [
          documentId,
          companyId,
          normalizedProjectId,
          normalizedName,
          normalizedFileName,
          normalizeNullableString(
            description
          ),
          normalizeNullableString(
            documentType ||
            document_type
          ) || "other",
          normalizedFileUrl,
          fileSize ||
            file_size ||
            null,
          normalizeNullableString(
            mimeType ||
            mime_type
          ),
          normalizeNullableString(
            storageProvider ||
            storage_provider
          ) || "r2",
          normalizedStorageKey,
          userId,
        ]
      );


    return res.status(201).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to create document."
    );
  }
}


/*
|--------------------------------------------------------------------------
| UPLOAD DOCUMENT
|--------------------------------------------------------------------------
|
| Browser
|   ↓
| SiteVoxa API
|   ↓
| Multer memoryStorage
|   ↓
| Cloudflare R2
|   ↓
| PostgreSQL
|
|--------------------------------------------------------------------------
*/

export async function uploadDocumentController(
  req,
  res
) {
  let uploadedR2Object = null;

  try {
    const companyId =
      getCompanyId(req);

    const userId =
      getUserId(req);


    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Your company could not be identified.",
      });
    }


    if (!userId) {
      return res.status(401).json({
        success: false,
        message:
          "Authenticated user could not be identified.",
      });
    }


    /*
    |--------------------------------------------------------------------------
    | MULTER FILE
    |--------------------------------------------------------------------------
    */

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message:
          "Please select a document to upload.",
      });
    }


    const {
      projectId,
      name,
      description,
      documentType,
    } = req.body || {};


    const normalizedProjectId =
      normalizeNullableString(
        projectId
      );


    /*
    |--------------------------------------------------------------------------
    | VERIFY PROJECT
    |--------------------------------------------------------------------------
    */

    if (normalizedProjectId) {
      const projectExists =
        await verifyProjectOwnership(
          normalizedProjectId,
          companyId
        );

      if (!projectExists) {
        return res.status(404).json({
          success: false,
          message:
            "The selected project was not found.",
        });
      }
    }


    /*
    |--------------------------------------------------------------------------
    | GENERATE DOCUMENT UUID
    |--------------------------------------------------------------------------
    */

    const documentId =
      randomUUID();


    const documentName =
      normalizeDocumentName(
        name,
        req.file.originalname
      );


    const normalizedDescription =
      normalizeNullableString(
        description
      );


    const normalizedDocumentType =
      normalizeNullableString(
        documentType
      ) || "other";


    const fileName =
      req.file.originalname;


    const mimeType =
      req.file.mimetype ||
      "application/octet-stream";


    const fileSize =
      req.file.size ||
      req.file.buffer?.length ||
      null;


    /*
    |--------------------------------------------------------------------------
    | UPLOAD TO R2
    |--------------------------------------------------------------------------
    */

    uploadedR2Object =
      await uploadDocumentToR2(
        req.file,
        {
          companyId,
          projectId:
            normalizedProjectId,
          documentId,
        }
      );


    if (
      !uploadedR2Object?.key
    ) {
      return res.status(500).json({
        success: false,
        message:
          "Cloudflare R2 did not return a storage key.",
      });
    }


    const storageKey =
      uploadedR2Object.key;


    /*
    |--------------------------------------------------------------------------
    | SAVE DATABASE RECORD
    |--------------------------------------------------------------------------
    */

    try {
      const result =
        await pool.query(
          `
            INSERT INTO documents (
              id,
              company_id,
              project_id,
              name,
              file_name,
              description,
              document_type,
              file_url,
              file_size,
              mime_type,
              storage_provider,
              storage_key,
              uploaded_by
            )

            VALUES (
              $1,
              $2,
              $3,
              $4,
              $5,
              $6,
              $7,
              $8,
              $9,
              $10,
              $11,
              $12,
              $13
            )

            RETURNING *
          `,
          [
            documentId,
            companyId,
            normalizedProjectId,
            documentName,
            fileName,
            normalizedDescription,
            normalizedDocumentType,
            storageKey,
            fileSize,
            mimeType,
            "r2",
            storageKey,
            userId,
          ]
        );


      return res.status(201).json({
        success: true,
        data:
          result.rows[0],
      });
    } catch (databaseError) {
      /*
      |--------------------------------------------------------------------------
      | R2 CLEANUP
      |--------------------------------------------------------------------------
      */

      if (
        uploadedR2Object?.key
      ) {
        try {
          await deleteDocumentFromR2(
            uploadedR2Object.key
          );
        } catch (cleanupError) {
          console.error(
            "Failed to clean up R2 object after database failure:",
            cleanupError
          );
        }
      }

      throw databaseError;
    }
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to upload document."
    );
  }
}


/*
|--------------------------------------------------------------------------
| GET ALL COMPANY DOCUMENTS
|--------------------------------------------------------------------------
*/

export async function getDocumentsController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);


    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Your company could not be identified.",
      });
    }


    const {
      projectId,
      documentType,
    } = req.query || {};


    const values = [
      companyId,
    ];


    const conditions = [
      "d.company_id = $1",
    ];


    if (projectId) {
      values.push(projectId);

      conditions.push(
        `d.project_id = $${values.length}`
      );
    }


    if (documentType) {
      values.push(documentType);

      conditions.push(
        `d.document_type = $${values.length}`
      );
    }


    const result =
      await pool.query(
        `
          SELECT
            d.id,
            d.company_id,
            d.project_id,

            d.name,
            d.file_name,
            d.description,
            d.document_type,

            d.file_url,

            d.file_size,
            d.mime_type,

            d.storage_provider,
            d.storage_key,

            d.uploaded_by,

            d.version,

            d.created_at,
            d.updated_at,

            p.name AS project_name,
            p.project_code,

            u.first_name AS uploader_first_name,
            u.last_name AS uploader_last_name,
            u.email AS uploader_email

          FROM documents d

          LEFT JOIN projects p
            ON p.id = d.project_id

          LEFT JOIN users u
            ON u.id = d.uploaded_by

          WHERE ${conditions.join(
            " AND "
          )}

          ORDER BY
            d.created_at DESC
        `,
        values
      );


    return res.json({
      success: true,
      data:
        result.rows,
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to retrieve documents."
    );
  }
}


/*
|--------------------------------------------------------------------------
| GET PROJECT DOCUMENTS
|--------------------------------------------------------------------------
*/

export async function getProjectDocumentsController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const {
      projectId,
    } = req.params;


    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Your company could not be identified.",
      });
    }


    const projectExists =
      await verifyProjectOwnership(
        projectId,
        companyId
      );


    if (!projectExists) {
      return res.status(404).json({
        success: false,
        message:
          "Project not found.",
      });
    }


    const result =
      await pool.query(
        `
          SELECT
            d.id,
            d.company_id,
            d.project_id,

            d.name,
            d.file_name,
            d.description,
            d.document_type,

            d.file_url,

            d.file_size,
            d.mime_type,

            d.storage_provider,
            d.storage_key,

            d.uploaded_by,

            d.version,

            d.created_at,
            d.updated_at,

            p.name AS project_name,
            p.project_code,

            u.first_name AS uploader_first_name,
            u.last_name AS uploader_last_name,
            u.email AS uploader_email

          FROM documents d

          LEFT JOIN projects p
            ON p.id = d.project_id

          LEFT JOIN users u
            ON u.id = d.uploaded_by

          WHERE d.company_id = $1
            AND d.project_id = $2

          ORDER BY
            d.created_at DESC
        `,
        [
          companyId,
          projectId,
        ]
      );


    return res.json({
      success: true,
      data:
        result.rows,
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to retrieve project documents."
    );
  }
}


/*
|--------------------------------------------------------------------------
| GET SINGLE DOCUMENT
|--------------------------------------------------------------------------
*/

export async function getDocumentByIdController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const {
      documentId,
    } = req.params;


    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Your company could not be identified.",
      });
    }


    const document =
      await findDocument(
        documentId,
        companyId
      );


    if (!document) {
      return res.status(404).json({
        success: false,
        message:
          "Document not found.",
      });
    }


    return res.json({
      success: true,
      data:
        document,
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to retrieve document."
    );
  }
}


/*
|--------------------------------------------------------------------------
| GENERATE DOCUMENT VIEW URL
|--------------------------------------------------------------------------
|
| THIS IS THE PRIMARY DOCUMENT ACCESS ENDPOINT.
|
| Browser
|   ↓
| authenticated SiteVoxa API
|   ↓
| PostgreSQL company authorization
|   ↓
| R2 signed URL
|   ↓
| browser retrieves private object
|
|--------------------------------------------------------------------------
*/

export async function getDocumentViewUrlController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const {
      documentId,
    } = req.params;


    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Your company could not be identified.",
      });
    }


    const document =
      await findDocument(
        documentId,
        companyId
      );


    if (!document) {
      return res.status(404).json({
        success: false,
        message:
          "Document not found.",
      });
    }


    if (
      document.storage_provider !== "r2"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "This document is not stored in Cloudflare R2.",
      });
    }


    if (
      !document.storage_key
    ) {
      return res.status(404).json({
        success: false,
        message:
          "This document has no stored R2 object.",
      });
    }


    const signedUrl =
      await generateDocumentSignedUrl(
        document.storage_key,
        {
          expiresIn: 3600,
        }
      );


    const url =
      typeof signedUrl === "string"
        ? signedUrl
        : signedUrl?.url;


    if (!url) {
      return res.status(500).json({
        success: false,
        message:
          "Unable to generate document access URL.",
      });
    }


    res.setHeader(
      "Cache-Control",
      "private, no-store"
    );


    return res.json({
      success: true,

      data: {
        url,

        documentId:
          document.id,

        fileName:
          document.file_name ||
          document.name,

        mimeType:
          document.mime_type ||
          "application/octet-stream",

        expiresIn:
          typeof signedUrl === "object"
            ? signedUrl.expiresIn
            : 3600,

        expiresAt:
          typeof signedUrl === "object"
            ? signedUrl.expiresAt
            : null,
      },
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to generate document view URL."
    );
  }
}


/*
|--------------------------------------------------------------------------
| VIEW DOCUMENT
|--------------------------------------------------------------------------
|
| Compatibility endpoint for direct browser navigation.
|
| The frontend document viewer should use /view-url instead.
|
|--------------------------------------------------------------------------
*/

export async function viewDocumentController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const {
      documentId,
    } = req.params;


    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Your company could not be identified.",
      });
    }


    const document =
      await findDocument(
        documentId,
        companyId
      );


    if (!document) {
      return res.status(404).json({
        success: false,
        message:
          "Document not found.",
      });
    }


    if (
      document.storage_provider !== "r2"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "This document is not stored in Cloudflare R2.",
      });
    }


    if (
      !document.storage_key
    ) {
      return res.status(404).json({
        success: false,
        message:
          "This document has no stored R2 object.",
      });
    }


    const signedUrl =
      await generateDocumentSignedUrl(
        document.storage_key,
        {
          expiresIn: 3600,
        }
      );


    const url =
      typeof signedUrl === "string"
        ? signedUrl
        : signedUrl?.url;


    if (!url) {
      return res.status(500).json({
        success: false,
        message:
          "Unable to generate document access URL.",
      });
    }


    res.setHeader(
      "Cache-Control",
      "private, no-store"
    );


    return res.redirect(
      302,
      url
    );
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to open document."
    );
  }
}


/*
|--------------------------------------------------------------------------
| UPDATE DOCUMENT
|--------------------------------------------------------------------------
*/

export async function updateDocumentController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const {
      documentId,
    } = req.params;


    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Your company could not be identified.",
      });
    }


    const existing =
      await findDocument(
        documentId,
        companyId
      );


    if (!existing) {
      return res.status(404).json({
        success: false,
        message:
          "Document not found.",
      });
    }


    const {
      name,
      description,
      documentType,
      document_type,
      projectId,
    } = req.body || {};


    let effectiveProjectId =
      existing.project_id;


    if (
      projectId !== undefined
    ) {
      effectiveProjectId =
        normalizeNullableString(
          projectId
        );


      if (effectiveProjectId) {
        const projectExists =
          await verifyProjectOwnership(
            effectiveProjectId,
            companyId
          );

        if (!projectExists) {
          return res.status(404).json({
            success: false,
            message:
              "The selected project was not found.",
          });
        }
      }
    }


    const effectiveName =
      name !== undefined
        ? normalizeDocumentName(
            name,
            existing.file_name ||
              existing.name
          )
        : existing.name;


    const effectiveDescription =
      description !== undefined
        ? normalizeNullableString(
            description
          )
        : existing.description;


    const effectiveDocumentType =
      documentType !== undefined ||
      document_type !== undefined
        ? normalizeNullableString(
            documentType ||
            document_type
          ) || "other"
        : existing.document_type;


    const result =
      await pool.query(
        `
          UPDATE documents

          SET
            project_id = $1,
            name = $2,
            description = $3,
            document_type = $4,
            updated_at = NOW()

          WHERE id = $5
            AND company_id = $6

          RETURNING *
        `,
        [
          effectiveProjectId,
          effectiveName,
          effectiveDescription,
          effectiveDocumentType,
          documentId,
          companyId,
        ]
      );


    if (
      result.rowCount === 0
    ) {
      return res.status(404).json({
        success: false,
        message:
          "Document not found.",
      });
    }


    return res.json({
      success: true,
      data:
        result.rows[0],
    });
  } catch (error) {
    return sendError(
      res,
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

export async function deleteDocumentController(
  req,
  res
) {
  try {
    const companyId =
      getCompanyId(req);

    const {
      documentId,
    } = req.params;


    if (!companyId) {
      return res.status(401).json({
        success: false,
        message:
          "Your company could not be identified.",
      });
    }


    const document =
      await findDocument(
        documentId,
        companyId
      );


    if (!document) {
      return res.status(404).json({
        success: false,
        message:
          "Document not found.",
      });
    }


    /*
    |--------------------------------------------------------------------------
    | DELETE R2 OBJECT
    |--------------------------------------------------------------------------
    */

    if (
      document.storage_key
    ) {
      await deleteDocumentFromR2(
        document.storage_key
      );
    }


    /*
    |--------------------------------------------------------------------------
    | DELETE DATABASE RECORD
    |--------------------------------------------------------------------------
    */

    const result =
      await pool.query(
        `
          DELETE FROM documents

          WHERE id = $1
            AND company_id = $2
        `,
        [
          documentId,
          companyId,
        ]
      );


    if (
      result.rowCount === 0
    ) {
      return res.status(404).json({
        success: false,
        message:
          "Document not found.",
      });
    }


    return res.json({
      success: true,
      message:
        "Document deleted successfully.",
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to delete document."
    );
  }
}


/*
|--------------------------------------------------------------------------
| COMPATIBILITY ALIASES
|--------------------------------------------------------------------------
*/

export const createDocument =
  createDocumentController;

export const uploadDocument =
  uploadDocumentController;

export const getDocuments =
  getDocumentsController;

export const getCompanyDocuments =
  getDocumentsController;

export const getCompanyDocumentsController =
  getDocumentsController;

export const getProjectDocuments =
  getProjectDocumentsController;

export const getDocumentById =
  getDocumentByIdController;

export const getDocument =
  getDocumentByIdController;

export const getDocumentViewUrl =
  getDocumentViewUrlController;

export const updateDocument =
  updateDocumentController;

export const deleteDocument =
  deleteDocumentController;
