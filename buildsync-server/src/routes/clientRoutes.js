import express from "express";
import { uploadDocumentFile, handleDocumentUploadError } from "../middleware/documentUploadMiddleware.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";
import {
  archive,
  contact,
  create,
  dashboard,
  getOne,
  list,
  note,
  payment,
  project,
  update,
  uploadDocument,
  documentViewUrl,
  removeDocument,
} from "../controllers/clientController.js";

const router = express.Router();
const internalRoles = ["owner", "admin", "project_manager"];

router.use(authenticate);
router.use(authorize(...internalRoles));

router.get("/dashboard", dashboard);
router.get("/", list);
router.post("/", create);
router.get("/:id", getOne);
router.patch("/:id", update);
router.post("/:id/archive", archive);
router.post("/:id/contacts", contact);
router.post("/:id/notes", note);
router.post("/:id/payments", payment);
router.post("/:id/projects/:projectId", project);
router.post("/:id/documents", uploadDocumentFile, uploadDocument);
router.get("/:id/documents/:documentId/view-url", documentViewUrl);
router.delete("/:id/documents/:documentId", removeDocument);
router.use(handleDocumentUploadError);

export default router;
