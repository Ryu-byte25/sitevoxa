import { randomUUID } from "crypto";
import pool from "../config/database.js";
import { uploadDocumentToR2, generateDocumentSignedUrl, deleteDocumentFromR2 } from "../services/r2Service.js";

function getCompanyId(req) { return req.user?.companyId || req.user?.company_id || null; }
function getUserId(req) { return req.user?.id || null; }
function role(req) { return String(req.user?.role || "").trim().toLowerCase(); }
function companyWide(req) { return ["owner", "admin"].includes(role(req)); }
function normalizeNullableString(value) { if (value === undefined || value === null) return null; const v = String(value).trim(); return v || null; }
function normalizeDocumentName(name, fallback) { const v = name == null ? "" : String(name).trim(); return v || fallback; }
function sendError(res, error, fallbackMessage) { console.error(fallbackMessage, error); const statusCode = Number(error?.statusCode) >= 400 && Number(error?.statusCode) < 600 ? Number(error.statusCode) : 500; return res.status(statusCode).json({ success: false, message: error?.message || fallbackMessage }); }

async function verifyProjectOwnership(projectId, companyId) {
  if (!projectId || !companyId) return false;
  const result = await pool.query("SELECT id FROM projects WHERE id = $1 AND company_id = $2 LIMIT 1", [projectId, companyId]);
  return result.rowCount > 0;
}

async function canAccessProject(req, projectId) {
  if (!projectId) return true;
  if (companyWide(req)) return true;
  const result = await pool.query(
    `SELECT 1 FROM projects p
     WHERE p.id = $1 AND p.company_id = $2
       AND (p.manager_id = $3 OR p.client_id = $3 OR EXISTS (
         SELECT 1 FROM project_members pm
         INNER JOIN company_members cm ON cm.id = pm.company_member_id
         WHERE pm.project_id = p.id AND cm.company_id = p.company_id AND cm.user_id = $3
       )) LIMIT 1`,
    [projectId, getCompanyId(req), getUserId(req)]
  );
  return Boolean(result.rows[0]);
}

async function findDocument(documentId, companyId) {
  const result = await pool.query(
    `SELECT d.*, p.name AS project_name, p.project_code,
            u.first_name AS uploader_first_name, u.last_name AS uploader_last_name, u.email AS uploader_email
     FROM documents d
     LEFT JOIN projects p ON p.id = d.project_id
     LEFT JOIN users u ON u.id = d.uploaded_by
     WHERE d.id = $1 AND d.company_id = $2 LIMIT 1`,
    [documentId, companyId]
  );
  return result.rows[0] || null;
}

async function accessibleDocument(req, documentId) {
  const document = await findDocument(documentId, getCompanyId(req));
  if (!document) return null;
  if (document.project_id && !(await canAccessProject(req, document.project_id))) {
    const error = new Error("You do not have access to this document.");
    error.statusCode = 403;
    throw error;
  }
  return document;
}

export async function createDocumentController(req, res) {
  try {
    const companyId = getCompanyId(req), userId = getUserId(req);
    if (!companyId || !userId) return res.status(401).json({ success: false, message: "Authenticated company and user are required." });
    const b = req.body || {};
    const projectId = normalizeNullableString(b.projectId);
    if (projectId) {
      if (!(await verifyProjectOwnership(projectId, companyId))) return res.status(404).json({ success: false, message: "Project not found." });
      if (!(await canAccessProject(req, projectId))) return res.status(403).json({ success: false, message: "You do not have access to this project." });
    }
    const storageKey = normalizeNullableString(b.storageKey || b.storage_key || b.fileUrl || b.file_url);
    if (!storageKey) return res.status(400).json({ success: false, message: "R2 storage key is required." });
    const fileName = normalizeNullableString(b.fileName || b.file_name);
    const result = await pool.query(
      `INSERT INTO documents (id,company_id,project_id,name,file_name,description,document_type,file_url,file_size,mime_type,storage_provider,storage_key,uploaded_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [randomUUID(), companyId, projectId, normalizeDocumentName(b.name, fileName || "Untitled document"), fileName,
       normalizeNullableString(b.description), normalizeNullableString(b.documentType || b.document_type) || "other", storageKey,
       b.fileSize || b.file_size || null, normalizeNullableString(b.mimeType || b.mime_type), normalizeNullableString(b.storageProvider || b.storage_provider) || "r2", storageKey, userId]
    );
    return res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) { return sendError(res, error, "Unable to create document."); }
}

export async function uploadDocumentController(req, res) {
  let uploadedR2Object = null;
  try {
    const companyId = getCompanyId(req), userId = getUserId(req);
    if (!companyId || !userId) return res.status(401).json({ success: false, message: "Authenticated company and user are required." });
    if (!req.file) return res.status(400).json({ success: false, message: "Please select a document to upload." });
    const { projectId: rawProjectId, name, description, documentType } = req.body || {};
    const projectId = normalizeNullableString(rawProjectId);
    if (projectId) {
      if (!(await verifyProjectOwnership(projectId, companyId))) return res.status(404).json({ success: false, message: "The selected project was not found." });
      if (!(await canAccessProject(req, projectId))) return res.status(403).json({ success: false, message: "You do not have access to this project." });
    }
    const documentId = randomUUID();
    uploadedR2Object = await uploadDocumentToR2(req.file, { companyId, projectId, documentId });
    if (!uploadedR2Object?.key) return res.status(500).json({ success: false, message: "Cloudflare R2 did not return a storage key." });
    const storageKey = uploadedR2Object.key;
    try {
      const result = await pool.query(
        `INSERT INTO documents (id,company_id,project_id,name,file_name,description,document_type,file_url,file_size,mime_type,storage_provider,storage_key,uploaded_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'r2',$11,$12) RETURNING *`,
        [documentId, companyId, projectId, normalizeDocumentName(name, req.file.originalname), req.file.originalname,
         normalizeNullableString(description), normalizeNullableString(documentType) || "other", storageKey,
         req.file.size || req.file.buffer?.length || null, req.file.mimetype || "application/octet-stream", storageKey, userId]
      );
      return res.status(201).json({ success: true, data: result.rows[0] });
    } catch (databaseError) {
      try { await deleteDocumentFromR2(storageKey); } catch (cleanupError) { console.error("R2 cleanup failed:", cleanupError); }
      throw databaseError;
    }
  } catch (error) { return sendError(res, error, "Unable to upload document."); }
}

export async function getDocumentsController(req, res) {
  try {
    const companyId = getCompanyId(req);
    if (!companyId) return res.status(401).json({ success: false, message: "Your company could not be identified." });
    const values = [companyId], conditions = ["d.company_id = $1"];
    if (req.query.projectId) { values.push(req.query.projectId); conditions.push(`d.project_id = $${values.length}`); }
    if (req.query.documentType) { values.push(req.query.documentType); conditions.push(`d.document_type = $${values.length}`); }
    const result = await pool.query(
      `SELECT d.*, p.name AS project_name, p.project_code, u.first_name AS uploader_first_name, u.last_name AS uploader_last_name, u.email AS uploader_email
       FROM documents d LEFT JOIN projects p ON p.id=d.project_id LEFT JOIN users u ON u.id=d.uploaded_by
       WHERE ${conditions.join(" AND ")} ORDER BY d.created_at DESC`, values);
    if (companyWide(req)) return res.json({ success: true, data: result.rows });
    const accessible = [];
    for (const document of result.rows) if (!document.project_id || (await canAccessProject(req, document.project_id))) accessible.push(document);
    return res.json({ success: true, data: accessible });
  } catch (error) { return sendError(res, error, "Unable to retrieve documents."); }
}

export async function getProjectDocumentsController(req, res) {
  try {
    const companyId = getCompanyId(req), { projectId } = req.params;
    const result = await pool.query(
      `SELECT d.*, p.name AS project_name, p.project_code, u.first_name AS uploader_first_name, u.last_name AS uploader_last_name, u.email AS uploader_email
       FROM documents d LEFT JOIN projects p ON p.id=d.project_id LEFT JOIN users u ON u.id=d.uploaded_by
       WHERE d.company_id=$1 AND d.project_id=$2 ORDER BY d.created_at DESC`, [companyId, projectId]);
    return res.json({ success: true, data: result.rows });
  } catch (error) { return sendError(res, error, "Unable to retrieve project documents."); }
}

export async function getDocumentByIdController(req, res) {
  try { const document = await accessibleDocument(req, req.params.documentId); if (!document) return res.status(404).json({success:false,message:"Document not found."}); return res.json({success:true,data:document}); }
  catch(error){ return sendError(res,error,"Unable to retrieve document."); }
}

async function signedDocumentResponse(req, res, redirect = false) {
  const document = await accessibleDocument(req, req.params.documentId);
  if (!document) return res.status(404).json({success:false,message:"Document not found."});
  if (document.storage_provider !== "r2" || !document.storage_key) return res.status(404).json({success:false,message:"This document has no stored R2 object."});
  const signedUrl = await generateDocumentSignedUrl(document.storage_key,{expiresIn:3600});
  const url = typeof signedUrl === "string" ? signedUrl : signedUrl?.url;
  if (!url) return res.status(500).json({success:false,message:"Unable to generate document access URL."});
  res.setHeader("Cache-Control","private, no-store");
  if (redirect) return res.redirect(302,url);
  return res.json({success:true,data:{url,documentId:document.id,fileName:document.file_name||document.name,mimeType:document.mime_type||"application/octet-stream",expiresIn:typeof signedUrl==="object"?signedUrl.expiresIn:3600,expiresAt:typeof signedUrl==="object"?signedUrl.expiresAt:null}});
}

export async function getDocumentViewUrlController(req,res){ try{return await signedDocumentResponse(req,res,false);}catch(error){return sendError(res,error,"Unable to generate document view URL.");} }
export async function viewDocumentController(req,res){ try{return await signedDocumentResponse(req,res,true);}catch(error){return sendError(res,error,"Unable to open document.");} }

export async function updateDocumentController(req,res){
  try{
    const companyId=getCompanyId(req), existing=await accessibleDocument(req,req.params.documentId);
    if(!existing)return res.status(404).json({success:false,message:"Document not found."});
    const b=req.body||{}; let projectId=existing.project_id;
    if(b.projectId!==undefined){ projectId=normalizeNullableString(b.projectId); if(projectId && !(await canAccessProject(req,projectId)))return res.status(403).json({success:false,message:"You do not have access to the selected project."}); }
    const result=await pool.query(`UPDATE documents SET project_id=$1,name=$2,description=$3,document_type=$4,updated_at=NOW() WHERE id=$5 AND company_id=$6 RETURNING *`,[
      projectId,b.name!==undefined?normalizeDocumentName(b.name,existing.file_name||existing.name):existing.name,
      b.description!==undefined?normalizeNullableString(b.description):existing.description,
      b.documentType!==undefined||b.document_type!==undefined?normalizeNullableString(b.documentType||b.document_type)||"other":existing.document_type,
      req.params.documentId,companyId]);
    return res.json({success:true,data:result.rows[0]});
  }catch(error){return sendError(res,error,"Unable to update document.");}
}

export async function deleteDocumentController(req,res){
  try{
    const companyId=getCompanyId(req), document=await accessibleDocument(req,req.params.documentId);
    if(!document)return res.status(404).json({success:false,message:"Document not found."});
    if(document.storage_key)await deleteDocumentFromR2(document.storage_key);
    await pool.query("DELETE FROM documents WHERE id=$1 AND company_id=$2",[req.params.documentId,companyId]);
    return res.json({success:true,message:"Document deleted successfully."});
  }catch(error){return sendError(res,error,"Unable to delete document.");}
}

export const createDocument=createDocumentController;
export const uploadDocument=uploadDocumentController;
export const getDocuments=getDocumentsController;
export const getCompanyDocuments=getDocumentsController;
export const getCompanyDocumentsController=getDocumentsController;
export const getProjectDocuments=getProjectDocumentsController;
export const getDocumentById=getDocumentByIdController;
export const getDocument=getDocumentByIdController;
export const getDocumentViewUrl=getDocumentViewUrlController;
export const updateDocument=updateDocumentController;
export const deleteDocument=deleteDocumentController;
