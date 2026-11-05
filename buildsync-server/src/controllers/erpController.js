import pool from "../config/database.js";

const resources = {
  suppliers: { table: "suppliers", fields: ["name","contact_name","email","phone","address","status","notes"], required: ["name"] },
  "purchase-orders": { table: "purchase_orders", fields: ["project_id","supplier_id","po_number","status","order_date","expected_date","subtotal","tax","total","notes"], required: ["po_number"], projectScoped: true },
  inventory: { table: "inventory_items", fields: ["name","sku","unit","quantity","reorder_level","unit_cost","location"], required: ["name"] },
  equipment: { table: "equipment", fields: ["project_id","name","asset_code","category","status","operator_name","next_maintenance_date","hourly_cost","notes"], required: ["name"], projectScoped: true },
  "daily-reports": { table: "daily_site_reports", fields: ["project_id","report_date","weather","workforce_count","work_completed","materials_delivered","equipment_used","delays_issues","safety_notes","notes"], required: ["project_id"], projectScoped: true },
  timesheets: { table: "timesheets", fields: ["worker_id","project_id","work_date","hours","overtime_hours","hourly_rate","status","notes"], required: [], projectScoped: true },
  invoices: { table: "finance_invoices", fields: ["project_id","client_id","invoice_number","type","status","issue_date","due_date","amount","amount_paid","notes"], required: ["invoice_number"], projectScoped: true, managementOnly: true },
  crm: { table: "crm_opportunities", fields: ["name","client_name","contact_email","stage","estimated_value","probability","expected_close_date","notes"], required: ["name"], managementOnly: true },
  "cost-codes": { table: "cost_codes", fields: ["code","name","category","description","active"], required: ["code","name"], managementOnly: true },
  contracts: { table: "contracts", fields: ["project_id","client_id","contract_number","title","status","original_value","approved_changes","revised_value","start_date","end_date","retention_percent","notes"], required: ["contract_number","title"], projectScoped: true, managementOnly: true },
  "change-orders": { table: "change_orders", fields: ["project_id","contract_id","change_number","title","description","status","amount","schedule_days","reason"], required: ["project_id","change_number","title"], projectScoped: true, managementOnly: true },
  rfis: { table: "rfis", fields: ["project_id","rfi_number","subject","question","answer","status","priority","assigned_to","due_date"], required: ["project_id","rfi_number","subject","question"], projectScoped: true },
  submittals: { table: "submittals", fields: ["project_id","submittal_number","title","category","specification_section","manufacturer","status","reviewed_by","due_date","review_notes","attachment_url"], required: ["project_id","submittal_number","title"], projectScoped: true },
  drawings: { table: "drawings", fields: ["project_id","drawing_number","title","discipline","revision","revision_date","status","supersedes_id","file_url","notes"], required: ["project_id","drawing_number","title"], projectScoped: true },
  inspections: { table: "inspections", fields: ["project_id","inspection_number","title","inspection_type","status","scheduled_date","completed_date","inspector_id","result","checklist","notes"], required: ["project_id","inspection_number","title"], projectScoped: true },
  issues: { table: "issues", fields: ["project_id","issue_number","title","description","category","severity","status","assigned_to","due_date"], required: ["project_id","issue_number","title"], projectScoped: true },
  "punch-list": { table: "punch_items", fields: ["project_id","item_number","title","description","location","priority","status","assigned_to","due_date"], required: ["project_id","item_number","title"], projectScoped: true },
  safety: { table: "safety_incidents", fields: ["project_id","incident_number","incident_date","title","description","severity","injury_reported","lost_time","location","corrective_action","status"], required: ["project_id","incident_number","title"], projectScoped: true },
  meetings: { table: "meetings", fields: ["project_id","title","meeting_date","location","meeting_type","agenda","minutes","action_items"], required: ["title","meeting_date"], projectScoped: true },
  schedule: { table: "schedule_activities", fields: ["project_id","name","activity_code","start_date","end_date","percent_complete","status","predecessor_id","responsible_user_id","cost_code_id","budget_amount","actual_amount","notes"], required: ["project_id","name"], projectScoped: true },
  "material-transactions": { table: "material_transactions", fields: ["project_id","inventory_item_id","transaction_type","quantity","reference_type","reference_id","notes"], required: ["inventory_item_id","transaction_type","quantity"], projectScoped: true },
  approvals: { table: "approvals", fields: ["project_id","resource_type","resource_id","action","status","comment"], required: ["resource_type","resource_id"], projectScoped: true, managementOnly: true },
  audit: { table: "audit_logs", fields: [], required: [], readOnly: true, managementOnly: true }
};

function spec(req){return resources[req.params.resource];}
function clean(body,fields){return Object.fromEntries(fields.filter(k=>body[k]!==undefined).map(k=>[k,body[k]===""?null:body[k]]));}
function role(req){return String(req.user?.role||"").trim().toLowerCase();}
function isAdmin(req){return ["owner","admin"].includes(role(req));}
function isManagement(req){return ["owner","admin","project_manager"].includes(role(req));}
async function audit(req, action, resourceType, resourceId, beforeData, afterData){
  try{
    await pool.query(
      `INSERT INTO audit_logs(company_id,user_id,project_id,action,resource_type,resource_id,before_data,after_data,ip_address,user_agent)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [req.user.companyId,req.user.id,afterData?.project_id||beforeData?.project_id||req.project?.id||null,action,resourceType,resourceId,beforeData?JSON.stringify(beforeData):null,afterData?JSON.stringify(afterData):null,req.ip||null,req.get("user-agent")||null]
    );
  }catch(error){ console.error("SiteVoxa audit log failed:",error.message); }
}

async function canAccessProject(req,projectId){
  if(!projectId||isAdmin(req))return true;
  const {rows}=await pool.query(`SELECT 1 FROM projects p WHERE p.id=$1 AND p.company_id=$2 AND (p.manager_id=$3 OR p.client_id=$3 OR EXISTS(SELECT 1 FROM project_members pm JOIN company_members cm ON cm.id=pm.company_member_id WHERE pm.project_id=p.id AND cm.company_id=p.company_id AND cm.user_id=$3)) LIMIT 1`,[projectId,req.user.companyId,req.user.id]);
  return Boolean(rows[0]);
}

function projectAccessClause(startIndex=2){
  return ` AND (project_id IS NULL OR project_id IN (SELECT p.id FROM projects p WHERE p.company_id=$1 AND (p.manager_id=$${startIndex} OR p.client_id=$${startIndex} OR EXISTS(SELECT 1 FROM project_members pm JOIN company_members cm ON cm.id=pm.company_member_id WHERE pm.project_id=p.id AND cm.company_id=p.company_id AND cm.user_id=$${startIndex}))))`;
}

export async function listErp(req,res,next){
  try{
    const s=spec(req);if(!s)return res.status(404).json({success:false,message:"Unknown ERP resource."});
    if(s.managementOnly&&!isManagement(req))return res.status(403).json({success:false,message:"You do not have access to this ERP resource."});
    if(s.readOnly && !isAdmin(req))return res.status(403).json({success:false,message:"Audit trail access is restricted to administrators."});
    let query=`SELECT * FROM ${s.table} WHERE company_id=$1`,values=[req.user.companyId];
    if(s.projectScoped&&!isAdmin(req)){query+=projectAccessClause(2);values.push(req.user.id);}
    query+=" ORDER BY created_at DESC LIMIT 500";
    const {rows}=await pool.query(query,values);return res.json({success:true,data:rows});
  }catch(e){next(e);}
}

export async function createErp(req,res,next){
  try{
    const s=spec(req);if(!s)return res.status(404).json({success:false,message:"Unknown ERP resource."});
    if(s.readOnly)return res.status(405).json({success:false,message:"This ERP resource is read-only."});
    if(s.managementOnly&&!isManagement(req))return res.status(403).json({success:false,message:"You do not have access to this ERP resource."});
    for(const key of s.required)if(!req.body[key])return res.status(400).json({success:false,message:`${key} is required.`});
    const data=clean(req.body,s.fields);
    if(s.projectScoped&&data.project_id&&!(await canAccessProject(req,data.project_id)))return res.status(403).json({success:false,message:"You do not have access to this project."});
    if(["daily_site_reports","purchase_orders","contracts","meetings","schedule_activities","material_transactions"].includes(s.table))data.created_by=req.user.id;
    if(s.table==="rfis")data.raised_by=req.user.id;
    if(s.table==="submittals")data.submitted_by=req.user.id;
    if(s.table==="safety_incidents")data.reported_by=req.user.id;
    if(s.table==="approvals")data.requested_by=req.user.id;
    if(s.table==="change_orders")data.requested_by=req.user.id;
    const keys=["company_id",...Object.keys(data)],values=[req.user.companyId,...Object.values(data)],params=values.map((_,i)=>`$${i+1}`).join(",");
    const {rows}=await pool.query(`INSERT INTO ${s.table} (${keys.join(",")}) VALUES (${params}) RETURNING *`,values);
    await audit(req,"create",req.params.resource,rows[0].id,null,rows[0]);
    return res.status(201).json({success:true,data:rows[0]});
  }catch(e){if(e.code==="23505")return res.status(409).json({success:false,message:"A record with that identifier already exists."});next(e);}
}

export async function updateErp(req,res,next){
  try{
    const s=spec(req);if(!s)return res.status(404).json({success:false,message:"Unknown ERP resource."});
    if(s.readOnly)return res.status(405).json({success:false,message:"This ERP resource is read-only."});
    if(s.managementOnly&&!isManagement(req))return res.status(403).json({success:false,message:"You do not have access to this ERP resource."});
    if(s.projectScoped&&!isAdmin(req)){
      const current=await pool.query(`SELECT project_id FROM ${s.table} WHERE id=$1 AND company_id=$2 LIMIT 1`,[req.params.id,req.user.companyId]);
      if(!current.rows[0])return res.status(404).json({success:false,message:"Record not found."});
      if(current.rows[0].project_id&&!(await canAccessProject(req,current.rows[0].project_id)))return res.status(403).json({success:false,message:"You do not have access to this record."});
    }
    const data=clean(req.body,s.fields),keys=Object.keys(data);if(!keys.length)return res.status(400).json({success:false,message:"No valid fields supplied."});
    if(s.projectScoped&&data.project_id&&!(await canAccessProject(req,data.project_id)))return res.status(403).json({success:false,message:"You do not have access to the selected project."});
    const set=keys.map((k,i)=>`${k}=$${i+1}`).join(","),values=[...Object.values(data),req.params.id,req.user.companyId];
    const {rows}=await pool.query(`UPDATE ${s.table} SET ${set},updated_at=NOW() WHERE id=$${keys.length+1} AND company_id=$${keys.length+2} RETURNING *`,values);
    if(!rows[0])return res.status(404).json({success:false,message:"Record not found."});
    await audit(req,"update",req.params.resource,rows[0].id,null,rows[0]);
    return res.json({success:true,data:rows[0]});
  }catch(e){next(e);}
}

export async function deleteErp(req,res,next){
  try{const s=spec(req);if(!s)return res.status(404).json({success:false,message:"Unknown ERP resource."});const r=await pool.query(`DELETE FROM ${s.table} WHERE id=$1 AND company_id=$2 RETURNING id`,[req.params.id,req.user.companyId]);if(!r.rowCount)return res.status(404).json({success:false,message:"Record not found."});return res.json({success:true});}catch(e){next(e);}
}

export async function erpSummary(req,res,next){
  try{
    const c=req.user.companyId;
    if(!isAdmin(req)){
      const accessible=`SELECT p.id FROM projects p WHERE p.company_id=$1 AND (p.manager_id=$2 OR p.client_id=$2 OR EXISTS(SELECT 1 FROM project_members pm JOIN company_members cm ON cm.id=pm.company_member_id WHERE pm.project_id=p.id AND cm.company_id=p.company_id AND cm.user_id=$2))`;
      const {rows}=await pool.query(`SELECT (SELECT COUNT(*) FROM purchase_orders WHERE company_id=$1 AND (project_id IS NULL OR project_id IN (${accessible}))) purchase_orders,(SELECT COUNT(*) FROM equipment WHERE company_id=$1 AND (project_id IS NULL OR project_id IN (${accessible}))) equipment,(SELECT COUNT(*) FROM daily_site_reports WHERE company_id=$1 AND project_id IN (${accessible})) daily_reports,(SELECT COALESCE(SUM(hours+overtime_hours),0) FROM timesheets WHERE company_id=$1 AND project_id IN (${accessible})) labour_hours`,[c,req.user.id]);
      return res.json({success:true,data:rows[0]});
    }
    const q=await pool.query(`SELECT (SELECT COUNT(*) FROM suppliers WHERE company_id=$1) suppliers,(SELECT COUNT(*) FROM purchase_orders WHERE company_id=$1) purchase_orders,(SELECT COALESCE(SUM(total),0) FROM purchase_orders WHERE company_id=$1 AND status<>'cancelled') committed,(SELECT COUNT(*) FROM inventory_items WHERE company_id=$1 AND quantity<=reorder_level) low_stock,(SELECT COUNT(*) FROM equipment WHERE company_id=$1) equipment,(SELECT COUNT(*) FROM daily_site_reports WHERE company_id=$1) daily_reports,(SELECT COALESCE(SUM(hours+overtime_hours),0) FROM timesheets WHERE company_id=$1) labour_hours,(SELECT COALESCE(SUM(amount-amount_paid),0) FROM finance_invoices WHERE company_id=$1 AND type='receivable') receivables,(SELECT COALESCE(SUM(estimated_value*probability/100.0),0) FROM crm_opportunities WHERE company_id=$1 AND stage NOT IN ('won','lost')) weighted_pipeline`,[c]);
    return res.json({success:true,data:q.rows[0]});
  }catch(e){next(e);}
}
