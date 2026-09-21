
import express from "express";
import multer from "multer";

import {
  createDocumentController,
  uploadDocumentController,
  getDocumentsController,
  getProjectDocumentsController,
  getDocumentByIdController,
  getDocumentViewUrlController,
  viewDocumentController,
  updateDocumentController,
  deleteDocumentController,
} from "../controllers/documentController.js";

import { authenticate } from "../middleware/authMiddleware.js";


const router = express.Router();


/*
|--------------------------------------------------------------------------
| MULTER
|--------------------------------------------------------------------------
|
| Documents are temporarily held in memory.
|
| The SiteVoxa application server does NOT permanently store uploaded
| documents.
|
| The file is passed to the configured object-storage service and the
| database stores the storage metadata.
|
|--------------------------------------------------------------------------
*/

const storage =
  multer.memoryStorage();


/*
|--------------------------------------------------------------------------
| ALLOWED MIME TYPES
|--------------------------------------------------------------------------
*/

const allowedMimeTypes =
  new Set([
    "application/pdf",

    "application/msword",

    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",

    "application/vnd.ms-excel",

    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",

    "application/vnd.ms-powerpoint",

    "application/vnd.openxmlformats-officedocument.presentationml.presentation",

    "text/plain",

    "text/csv",

    "application/zip",

    "application/x-zip-compressed",

    "image/jpeg",

    "image/png",

    "image/webp",

    "image/gif",
  ]);


/*
|--------------------------------------------------------------------------
| MULTER UPLOAD CONFIGURATION
|--------------------------------------------------------------------------
*/

const upload =
  multer({
    storage,

    limits: {
      fileSize:
        25 * 1024 * 1024,
    },

    fileFilter(
      req,
      file,
      callback
    ) {
      if (
        allowedMimeTypes.has(
          file.mimetype
        )
      ) {
        return callback(
          null,
          true
        );
      }

      const error =
        new Error(
          "This file type is not supported."
        );

      error.statusCode =
        400;

      return callback(
        error,
        false
      );
    },
  });


/*
|--------------------------------------------------------------------------
| AUTHENTICATION
|--------------------------------------------------------------------------
|
| Every document endpoint requires an authenticated SiteVoxa user.
|
|--------------------------------------------------------------------------
*/

router.use(
  authenticate
);


/*
|--------------------------------------------------------------------------
| COMPANY DOCUMENTS
|--------------------------------------------------------------------------
|
| Final endpoint:
|
| GET /api/documents
|
|--------------------------------------------------------------------------
*/

router.get(
  "/",
  getDocumentsController
);


/*
|--------------------------------------------------------------------------
| CREATE DOCUMENT RECORD
|--------------------------------------------------------------------------
|
| Final endpoint:
|
| POST /api/documents
|
| Kept for compatibility with existing documentService callers that
| create a document database record after an external upload.
|
|--------------------------------------------------------------------------
*/

router.post(
  "/",
  createDocumentController
);


/*
|--------------------------------------------------------------------------
| UPLOAD DOCUMENT
|--------------------------------------------------------------------------
|
| Final endpoint:
|
| POST /api/documents/upload
|
|--------------------------------------------------------------------------
*/

router.post(
  "/upload",
  upload.single("file"),
  uploadDocumentController
);


/*
|--------------------------------------------------------------------------
| PROJECT DOCUMENTS
|--------------------------------------------------------------------------
|
| Final endpoint:
|
| GET /api/documents/projects/:projectId
|
|--------------------------------------------------------------------------
*/

router.get(
  "/projects/:projectId",
  getProjectDocumentsController
);


/*
|--------------------------------------------------------------------------
| DOCUMENT VIEW
|--------------------------------------------------------------------------
|
| Final endpoint:
|
| GET /api/documents/:documentId/view
|
| This must remain before the generic /:documentId route.
|
|--------------------------------------------------------------------------
*/

router.get(
  "/:documentId/view",
  viewDocumentController
);


/*
|--------------------------------------------------------------------------
| SIGNED VIEW URL
|--------------------------------------------------------------------------
|
| Final endpoint:
|
| GET /api/documents/:documentId/view-url
|
|--------------------------------------------------------------------------
*/

router.get(
  "/:documentId/view-url",
  getDocumentViewUrlController
);


/*
|--------------------------------------------------------------------------
| SINGLE DOCUMENT
|--------------------------------------------------------------------------
|
| Final endpoint:
|
| GET /api/documents/:documentId
|
|--------------------------------------------------------------------------
*/

router.get(
  "/:documentId",
  getDocumentByIdController
);


/*
|--------------------------------------------------------------------------
| UPDATE DOCUMENT
|--------------------------------------------------------------------------
|
| Final endpoint:
|
| PATCH /api/documents/:documentId
|
|--------------------------------------------------------------------------
*/

router.patch(
  "/:documentId",
  updateDocumentController
);


/*
|--------------------------------------------------------------------------
| DELETE DOCUMENT
|--------------------------------------------------------------------------
|
| Final endpoint:
|
| DELETE /api/documents/:documentId
|
|--------------------------------------------------------------------------
*/

router.delete(
  "/:documentId",
  deleteDocumentController
);


/*
|--------------------------------------------------------------------------
| MULTER ERROR HANDLER
|--------------------------------------------------------------------------
*/

router.use(
  (
    error,
    req,
    res,
    next
  ) => {
    if (
      error instanceof
      multer.MulterError
    ) {
      if (
        error.code ===
        "LIMIT_FILE_SIZE"
      ) {
        return res.status(400).json({
          success: false,

          message:
            "Document size cannot exceed 25 MB.",
        });
      }

      return res.status(400).json({
        success: false,

        message:
          error.message ||
          "Document upload failed.",
      });
    }


    if (
      error?.statusCode
    ) {
      return res.status(
        error.statusCode
      ).json({
        success: false,

        message:
          error.message ||
          "Document request failed.",
      });
    }


    return next(error);
  }
);


export default router;
