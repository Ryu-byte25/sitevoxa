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

import { authenticate, authorize } from "../middleware/authMiddleware.js";
import { authorizeProjectAccess } from "../middleware/projectAccessMiddleware.js";

const router = express.Router();
const storage = multer.memoryStorage();

const allowedMimeTypes = new Set([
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

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter(req, file, callback) {
    if (allowedMimeTypes.has(file.mimetype)) return callback(null, true);
    const error = new Error("This file type is not supported.");
    error.statusCode = 400;
    return callback(error, false);
  },
});

router.use(authenticate);

// Company document listing is filtered again in the controller so non-admin
// users only receive documents from projects assigned to them.
router.get("/", getDocumentsController);

// Uploading/creating records is limited to operational roles. The controller
// verifies assignment when a projectId is supplied.
router.post(
  "/",
  authorize("owner", "admin", "project_manager", "site_engineer"),
  createDocumentController
);
router.post(
  "/upload",
  authorize("owner", "admin", "project_manager", "site_engineer"),
  upload.single("file"),
  uploadDocumentController
);

router.get(
  "/projects/:projectId",
  authorizeProjectAccess(),
  getProjectDocumentsController
);

router.get("/:documentId/view", viewDocumentController);
router.get("/:documentId/view-url", getDocumentViewUrlController);
router.get("/:documentId", getDocumentByIdController);

router.patch(
  "/:documentId",
  authorize("owner", "admin", "project_manager", "site_engineer"),
  updateDocumentController
);
router.delete(
  "/:documentId",
  authorize("owner", "admin", "project_manager"),
  deleteDocumentController
);

router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ success: false, message: "Document size cannot exceed 25 MB." });
    }
    return res.status(400).json({ success: false, message: error.message || "Document upload failed." });
  }

  if (error?.statusCode) {
    return res.status(error.statusCode).json({ success: false, message: error.message || "Document request failed." });
  }

  return next(error);
});

export default router;
