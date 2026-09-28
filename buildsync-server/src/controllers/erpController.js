import pool from "../config/database.js";

const resources = {
  suppliers: { table: "suppliers", fields: ["name","contact_name","email","phone","address","status","notes"], required: ["name"] },
  "purchase-orders": { table: "purchase_orders", fields: ["project_id","supplier_id","po_number","status","order_date","expected_date","subtotal","tax","total","notes"], required: ["po_number"] },
  inventory: { table: "inventory_items", fields: ["name","sku","unit","quantity","reorder_level","unit_cost","location"], required: ["name"] },
  equipment: { table: "equipment", fields: ["project_id","name","asset_code","category","status","operator_name","next_maintenance_date","hourly_cost","notes"], required: ["name"] },
  "daily-reports": { table: "daily_site_reports", fields: ["project_id","report_date","weather","workforce_count","work_completed","materials_delivered","equipment_used","delays_issues","safety_notes","notes"], required: ["project_id"] },
  timesheets: { table: "timesheets", fields: ["worker_id","project_id","work_date","hours","overtime_hours","hourly_rate","status","notes"], required: [] },
  invoices: { table: "finance_invoices", fields: ["project_id","client_id","invoice_number","type","status","issue_date","due_date","amount","amount_paid","notes"], required: ["invoice_number"] },
  crm: { table: "crm_opportunities", fields: ["name","client_name","contact_email","stage","estimated_value","probability","expected_close_date","notes"], required: ["name"] },
};

function spec(req) { return resources[req.params.resource]; }
function clean(body, fields) { return Object.fromEntries(fields.filter(k => body[k] !== undefined).map(k => [k, body[k] === "" ? null : body[k]])); }

export async function listErp(req, res, next) {
  try {
    const s = spec(req); if (!s) return res.status(404).json({ success:false, message:"Unknown ERP resource." });
    const { rows } = await pool.query(`SELECT * FROM ${s.table} WHERE company_id = $1 ORDER BY created_at DESC LIMIT 500`, [req.user.companyId]);
    res.json({ success:true, data:rows });
  } catch (e) { next(e); }
}

export async function createErp(req, res, next) {
  try {
    const s = spec(req); if (!s) return res.status(404).json({ success:false, message:"Unknown ERP resource." });
    for (const key of s.required) if (!req.body[key]) return res.status(400).json({ success:false, message:`${key} is required.` });
    const data = clean(req.body, s.fields);
    if (s.table === "daily_site_reports") data.created_by = req.user.id;
    if (s.table === "purchase_orders") data.created_by = req.user.id;
    const keys = ["company_id", ...Object.keys(data)]; const values = [req.user.companyId, ...Object.values(data)];
    const params = values.map((_, i) => `$${i+1}`).join(",");
    const { rows } = await pool.query(`INSERT INTO ${s.table} (${keys.join(",")}) VALUES (${params}) RETURNING *`, values);
    res.status(201).json({ success:true, data:rows[0] });
  } catch (e) { if (e.code === "23505") return res.status(409).json({success:false,message:"A record with that identifier already exists."}); next(e); }
}

export async function updateErp(req, res, next) {
  try {
    const s = spec(req); if (!s) return res.status(404).json({ success:false, message:"Unknown ERP resource." });
    const data = clean(req.body, s.fields); const keys = Object.keys(data);
    if (!keys.length) return res.status(400).json({success:false,message:"No valid fields supplied."});
    const set = keys.map((k,i)=>`${k}=$${i+1}`).join(",");
    const values = [...Object.values(data), req.params.id, req.user.companyId];
    const { rows } = await pool.query(`UPDATE ${s.table} SET ${set}, updated_at=NOW() WHERE id=$${keys.length+1} AND company_id=$${keys.length+2} RETURNING *`, values);
    if (!rows[0]) return res.status(404).json({success:false,message:"Record not found."}); res.json({success:true,data:rows[0]});
  } catch(e){ next(e); }
}

export async function deleteErp(req,res,next){
  try { const s=spec(req); if(!s) return res.status(404).json({success:false,message:"Unknown ERP resource."});
    const r=await pool.query(`DELETE FROM ${s.table} WHERE id=$1 AND company_id=$2 RETURNING id`,[req.params.id,req.user.companyId]);
    if(!r.rowCount) return res.status(404).json({success:false,message:"Record not found."}); res.json({success:true});
  } catch(e){next(e);}
}

export async function erpSummary(req,res,next){
  try { const c=req.user.companyId; const q=await pool.query(`SELECT
    (SELECT COUNT(*) FROM suppliers WHERE company_id=$1) suppliers,
    (SELECT COUNT(*) FROM purchase_orders WHERE company_id=$1) purchase_orders,
    (SELECT COALESCE(SUM(total),0) FROM purchase_orders WHERE company_id=$1 AND status <> 'cancelled') committed,
    (SELECT COUNT(*) FROM inventory_items WHERE company_id=$1 AND quantity <= reorder_level) low_stock,
    (SELECT COUNT(*) FROM equipment WHERE company_id=$1) equipment,
    (SELECT COUNT(*) FROM daily_site_reports WHERE company_id=$1) daily_reports,
    (SELECT COALESCE(SUM(hours + overtime_hours),0) FROM timesheets WHERE company_id=$1) labour_hours,
    (SELECT COALESCE(SUM(amount-amount_paid),0) FROM finance_invoices WHERE company_id=$1 AND type='receivable') receivables,
    (SELECT COALESCE(SUM(estimated_value * probability / 100.0),0) FROM crm_opportunities WHERE company_id=$1 AND stage NOT IN ('won','lost')) weighted_pipeline`,[c]);
    res.json({success:true,data:q.rows[0]});
  } catch(e){next(e);}
}
