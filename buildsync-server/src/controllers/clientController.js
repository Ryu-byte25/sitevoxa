import { randomUUID } from "crypto";
import pool from "../config/database.js";
import {
  uploadDocumentToR2,
  generateDocumentSignedUrl,
  deleteDocumentFromR2,
} from "../services/r2service.js";
import {
  addNote,
  archiveClient,
  createClient,
  createContact,
  getClientDashboard,
  getClientProfile,
  listClients,
  linkProject,
  recordPayment,
  updateClient,
  recordClientActivity,
} from "../services/clientService.js";

function companyId(req) { return req.user?.companyId; }
function userId(req) { return req.user?.userId || req.user?.id; }

function sendError(res, error, fallback) {
  const status = Number(error?.statusCode) || (error?.code === "23505" ? 409 : 500);
  return res.status(status).json({ success: false, message: error?.code === "23505" ? "A record with these details already exists." : (error?.message || fallback) });
}

export async function dashboard(req, res) {
  try { return res.json({ success: true, data: await getClientDashboard(companyId(req)) }); }
  catch (error) { console.error("Client dashboard error:", error); return sendError(res, error, "Unable to load client dashboard."); }
}

export async function list(req, res) {
  try { return res.json({ success: true, data: await listClients(companyId(req)) }); }
  catch (error) { console.error("Client list error:", error); return sendError(res, error, "Unable to retrieve clients."); }
}

export async function getOne(req, res) {
  try {
    const data = await getClientProfile(req.params.id, companyId(req));
    if (!data) return res.status(404).json({ success: false, message: "Client not found." });
    return res.json({ success: true, data });
  } catch (error) { console.error("Client profile error:", error); return sendError(res, error, "Unable to retrieve client."); }
}

export async function create(req, res) {
  try { return res.status(201).json({ success: true, data: await createClient({ companyId: companyId(req), userId: userId(req), data: req.body || {} }) }); }
  catch (error) { console.error("Create client error:", error); return sendError(res, error, "Unable to create client."); }
}

export async function update(req, res) {
  try {
    const data = await updateClient({ clientId: req.params.id, companyId: companyId(req), userId: userId(req), data: req.body || {} });
    if (!data) return res.status(404).json({ success: false, message: "Client not found." });
    return res.json({ success: true, data });
  } catch (error) { console.error("Update client error:", error); return sendError(res, error, "Unable to update client."); }
}

export async function archive(req, res) {
  try {
    const data = await archiveClient({ clientId: req.params.id, companyId: companyId(req), userId: userId(req) });
    if (!data) return res.status(404).json({ success: false, message: "Client not found." });
    return res.json({ success: true, data });
  } catch (error) { console.error("Archive client error:", error); return sendError(res, error, "Unable to archive client."); }
}

export async function contact(req, res) {
  try {
    const data = await createContact({ clientId: req.params.id, companyId: companyId(req), data: req.body || {} });
    if (!data) return res.status(404).json({ success: false, message: "Client not found." });
    return res.status(201).json({ success: true, data });
  } catch (error) { console.error("Create contact error:", error); return sendError(res, error, "Unable to create contact."); }
}

export async function note(req, res) {
  try {
    const data = await addNote({ clientId: req.params.id, companyId: companyId(req), userId: userId(req), body: req.body?.body });
    if (!data) return res.status(404).json({ success: false, message: "Client not found." });
    return res.status(201).json({ success: true, data });
  } catch (error) { console.error("Create client note error:", error); return sendError(res, error, "Unable to add note."); }
}

export async function payment(req, res) {
  try {
    const data = await recordPayment({ clientId: req.params.id, companyId: companyId(req), userId: userId(req), data: req.body || {} });
    if (!data) return res.status(404).json({ success: false, message: "Client not found." });
    return res.status(201).json({ success: true, data });
  } catch (error) { console.error("Record client payment error:", error); return sendError(res, error, "Unable to record payment."); }
}

export async function project(req, res) {
  try {
    const data = await linkProject({ clientId: req.params.id, projectId: req.params.projectId, companyId: companyId(req), userId: userId(req) });
    if (!data) return res.status(404).json({ success: false, message: "Client or project not found." });
    return res.json({ success: true, data });
  } catch (error) { console.error("Link client project error:", error); return sendError(res, error, "Unable to link project."); }
}


export async function uploadDocument(req, res) {
  try {
    const cid = companyId(req);
    const uid = userId(req);
    const client = await getClientProfile(req.params.id, cid);
    if (!client) return res.status(404).json({ success: false, message: "Client not found." });
    if (!req.file) return res.status(400).json({ success: false, message: "A document file is required." });

    const documentId = randomUUID();
    const storage = await uploadDocumentToR2(req.file, { companyId: cid, projectId: `client-${req.params.id}`, documentId });
    const name = String(req.body?.name || req.file.originalname || "Client document").trim();
    const result = await pool.query(`
      INSERT INTO client_documents (id, company_id, client_id, name, file_name, document_type, description, file_size, mime_type, storage_provider, storage_key, uploaded_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id, name, file_name, document_type, description, file_size, mime_type, storage_provider, created_at
    `, [documentId, cid, req.params.id, name, req.file.originalname, req.body?.documentType || null, req.body?.description || null, req.file.size, req.file.mimetype, storage.storageProvider, storage.key, uid]);
    await recordClientActivity({ companyId: cid, clientId: req.params.id, actorId: uid, activityType: "document_uploaded", title: "Client document uploaded", description: name });
    return res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) { console.error("Upload client document error:", error); return sendError(res, error, "Unable to upload client document."); }
}

export async function documentViewUrl(req, res) {
  try {
    const result = await pool.query(`SELECT storage_key, file_name, mime_type FROM client_documents WHERE id = $1 AND client_id = $2 AND company_id = $3 LIMIT 1`, [req.params.documentId, req.params.id, companyId(req)]);
    if (!result.rows[0]) return res.status(404).json({ success: false, message: "Client document not found." });
    const signed = await generateDocumentSignedUrl(result.rows[0].storage_key, { expiresIn: 900, responseContentType: result.rows[0].mime_type, responseContentDisposition: `inline; filename="${String(result.rows[0].file_name || "document").replace(/"/g, "")}"` });
    return res.json({ success: true, data: signed });
  } catch (error) { console.error("Client document view URL error:", error); return sendError(res, error, "Unable to open client document."); }
}

export async function removeDocument(req, res) {
  try {
    const result = await pool.query(`SELECT storage_key FROM client_documents WHERE id = $1 AND client_id = $2 AND company_id = $3 LIMIT 1`, [req.params.documentId, req.params.id, companyId(req)]);
    if (!result.rows[0]) return res.status(404).json({ success: false, message: "Client document not found." });
    await deleteDocumentFromR2(result.rows[0].storage_key);
    await pool.query(`DELETE FROM client_documents WHERE id = $1 AND client_id = $2 AND company_id = $3`, [req.params.documentId, req.params.id, companyId(req)]);
    return res.json({ success: true, message: "Client document deleted." });
  } catch (error) { console.error("Delete client document error:", error); return sendError(res, error, "Unable to delete client document."); }
}
