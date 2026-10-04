import pool from "../config/database.js";

const PROJECT_SELECT = `
  SELECT
    p.id, p.company_id, p.name, p.project_code, p.description, p.location,
    p.status, p.budget, p.progress, p.start_date, p.expected_end_date,
    p.actual_end_date, p.manager_id, p.manager_name, p.client_id,
    p.client_name, p.client_record_id, p.finished_image_key, p.finished_image_name, p.finished_image_updated_at, p.created_by, p.created_at, p.updated_at,
    manager.first_name AS manager_first_name, manager.last_name AS manager_last_name, manager.email AS manager_email,
    portal_client.first_name AS client_first_name, portal_client.last_name AS client_last_name, portal_client.email AS client_email,
    managed_client.client_type AS client_record_type, managed_client.company_name AS client_company_name,
    managed_client.first_name AS client_record_first_name, managed_client.last_name AS client_record_last_name, managed_client.email AS client_record_email,
    COALESCE(NULLIF(TRIM(p.client_name), ''),NULLIF(TRIM(managed_client.company_name), ''),NULLIF(TRIM(CONCAT_WS(' ', managed_client.first_name, managed_client.last_name)), ''),NULLIF(TRIM(CONCAT_WS(' ', portal_client.first_name, portal_client.last_name)), '')) AS resolved_client_name,
    COALESCE(NULLIF(TRIM(p.manager_name), ''),NULLIF(TRIM(CONCAT_WS(' ', manager.first_name, manager.last_name)), '')) AS resolved_manager_name,
    creator.first_name AS creator_first_name, creator.last_name AS creator_last_name
  FROM projects p
  LEFT JOIN users manager ON manager.id = p.manager_id
  LEFT JOIN users portal_client ON portal_client.id = p.client_id
  LEFT JOIN clients managed_client ON managed_client.id = p.client_record_id AND managed_client.company_id = p.company_id
  INNER JOIN users creator ON creator.id = p.created_by
`;

export async function createProject({companyId,userId,name,projectCode,description,location,status,budget,progress,startDate,expectedEndDate,managerId,managerName,clientId,clientName,clientRecordId}) {
  const safeProgress=Math.max(0,Math.min(100,Number(progress)||0));
  const result=await pool.query(`INSERT INTO projects (company_id,name,project_code,description,location,status,budget,progress,start_date,expected_end_date,manager_id,manager_name,client_id,client_name,client_record_id,created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING id`,[companyId,name.trim(),projectCode?.trim()||null,description?.trim()||null,location?.trim()||null,status||"planning",budget??null,safeProgress,startDate||null,expectedEndDate||null,managerId||null,managerName?.trim()||null,clientId||null,clientName?.trim()||null,clientRecordId||null,userId]);
  return getProjectById(result.rows[0].id,companyId);
}

// Owners/admins can see every project in their company. Everyone else only sees
// projects they are directly assigned to as manager/client or explicitly added
// through project_members.
export async function getAccessibleProjects(companyId,userId,companyRole){
  const role=String(companyRole||"").trim().toLowerCase();
  if(role==="owner"||role==="admin"){
    const result=await pool.query(`${PROJECT_SELECT} WHERE p.company_id=$1 ORDER BY p.created_at DESC`,[companyId]);
    return result.rows;
  }
  const result=await pool.query(`${PROJECT_SELECT}
    WHERE p.company_id=$1
      AND (
        p.manager_id=$2
        OR p.client_id=$2
        OR EXISTS (
          SELECT 1 FROM project_members pm
          INNER JOIN company_members cm ON cm.id=pm.company_member_id
          WHERE pm.project_id=p.id AND cm.company_id=$1 AND cm.user_id=$2
        )
      )
    ORDER BY p.created_at DESC`,[companyId,userId]);
  return result.rows;
}

export async function getCompanyProjects(companyId){const result=await pool.query(`${PROJECT_SELECT} WHERE p.company_id=$1 ORDER BY p.created_at DESC`,[companyId]);return result.rows;}
export async function getProjectById(projectId,companyId){const result=await pool.query(`${PROJECT_SELECT} WHERE p.id=$1 AND p.company_id=$2 LIMIT 1`,[projectId,companyId]);return result.rows[0]||null;}
export async function updateProject({projectId,companyId,name,projectCode,description,location,status,budget,progress,startDate,expectedEndDate,actualEndDate,managerId,managerName,clientId,clientName,clientRecordId}) {const safeProgress=progress===undefined||progress===null?null:Math.max(0,Math.min(100,Number(progress)||0));const result=await pool.query(`UPDATE projects SET name=COALESCE($1,name),project_code=COALESCE($2,project_code),description=COALESCE($3,description),location=COALESCE($4,location),status=COALESCE($5,status),budget=COALESCE($6,budget),progress=COALESCE($7,progress),start_date=COALESCE($8,start_date),expected_end_date=COALESCE($9,expected_end_date),actual_end_date=COALESCE($10,actual_end_date),manager_id=COALESCE($11,manager_id),manager_name=COALESCE($12,manager_name),client_id=COALESCE($13,client_id),client_name=COALESCE($14,client_name),client_record_id=COALESCE($15,client_record_id),updated_at=NOW() WHERE id=$16 AND company_id=$17 RETURNING id`,[name?.trim()||null,projectCode?.trim()||null,description?.trim()||null,location?.trim()||null,status||null,budget??null,safeProgress,startDate||null,expectedEndDate||null,actualEndDate||null,managerId||null,managerName?.trim()||null,clientId||null,clientName?.trim()||null,clientRecordId||null,projectId,companyId]);if(!result.rows.length)return null;return getProjectById(projectId,companyId);}
export async function deleteProject(projectId,companyId){const result=await pool.query(`DELETE FROM projects WHERE id=$1 AND company_id=$2 RETURNING id,name`,[projectId,companyId]);return result.rows[0]||null;}
export async function getProjectProgressData(projectId,companyId){const projectResult=await pool.query(`SELECT id,name,progress,start_date,expected_end_date,actual_end_date,status FROM projects WHERE id=$1 AND company_id=$2 LIMIT 1`,[projectId,companyId]);const project=projectResult.rows[0];if(!project)return null;const updatesResult=await pool.query(`SELECT ppu.id,ppu.actual_progress,ppu.planned_progress,ppu.note,ppu.recorded_at,ppu.created_at,ppu.created_by,u.first_name,u.last_name FROM project_progress_updates ppu LEFT JOIN users u ON u.id=ppu.created_by WHERE ppu.project_id=$1 AND ppu.company_id=$2 ORDER BY ppu.recorded_at ASC`,[projectId,companyId]);const milestonesResult=await pool.query(`SELECT id,title,description,target_date,weight,status,completed_at,created_by,created_at,updated_at FROM project_milestones WHERE project_id=$1 AND company_id=$2 ORDER BY target_date ASC NULLS LAST,created_at ASC`,[projectId,companyId]);let plannedProgressToday=null;const latestPlanned=[...updatesResult.rows].reverse().find(item=>item.planned_progress!==null);if(latestPlanned)plannedProgressToday=Number(latestPlanned.planned_progress);else if(project.start_date&&project.expected_end_date){const start=new Date(project.start_date),end=new Date(project.expected_end_date),now=new Date(),total=end.getTime()-start.getTime(),elapsed=now.getTime()-start.getTime();if(total>0)plannedProgressToday=Math.max(0,Math.min(100,Math.round((elapsed/total)*100)));}const actualProgress=Number(project.progress||0);return {project,actual_progress:actualProgress,planned_progress_today:plannedProgressToday,variance:plannedProgressToday===null?null:actualProgress-plannedProgressToday,milestones:milestonesResult.rows,updates:updatesResult.rows};}
export async function recordProjectProgressUpdate({projectId,companyId,userId,actualProgress,plannedProgress=null,note=null}){const actual=Number(actualProgress);if(!Number.isFinite(actual)||actual<0||actual>100)throw new Error("Actual progress must be between 0 and 100.");let planned=null;if(plannedProgress!==null&&plannedProgress!==undefined&&plannedProgress!==""){planned=Number(plannedProgress);if(!Number.isFinite(planned)||planned<0||planned>100)throw new Error("Planned progress must be between 0 and 100.");}const client=await pool.connect();try{await client.query("BEGIN");const projectResult=await client.query(`UPDATE projects SET progress=$1,updated_at=NOW() WHERE id=$2 AND company_id=$3 RETURNING id,name,progress`,[actual,projectId,companyId]);if(!projectResult.rows.length){await client.query("ROLLBACK");return null;}const updateResult=await client.query(`INSERT INTO project_progress_updates(company_id,project_id,created_by,actual_progress,planned_progress,note) VALUES($1,$2,$3,$4,$5,$6) RETURNING *`,[companyId,projectId,userId,actual,planned,note?.trim()||null]);await client.query("COMMIT");return {project:projectResult.rows[0],update:updateResult.rows[0]};}catch(error){await client.query("ROLLBACK");throw error;}finally{client.release();}}
export async function createProjectMilestoneRecord({projectId,companyId,userId,title,description=null,targetDate=null,weight=0}){const cleanTitle=String(title||"").trim();if(!cleanTitle)throw new Error("Milestone title is required.");const safeWeight=Number(weight||0);if(!Number.isFinite(safeWeight)||safeWeight<0||safeWeight>100)throw new Error("Milestone weight must be between 0 and 100.");const exists=await pool.query(`SELECT id FROM projects WHERE id=$1 AND company_id=$2 LIMIT 1`,[projectId,companyId]);if(!exists.rows.length)return null;const result=await pool.query(`INSERT INTO project_milestones(company_id,project_id,title,description,target_date,weight,status,created_by) VALUES($1,$2,$3,$4,$5,$6,'pending',$7) RETURNING *`,[companyId,projectId,cleanTitle,description?.trim()||null,targetDate||null,safeWeight,userId]);return result.rows[0];}
export async function updateProjectMilestoneStatusRecord({projectId,milestoneId,companyId,status}){const allowed=["pending","in_progress","completed","delayed","cancelled"];if(!allowed.includes(status))throw new Error("Invalid milestone status.");const result=await pool.query(`UPDATE project_milestones SET status=$1,completed_at=CASE WHEN $1='completed' THEN COALESCE(completed_at,NOW()) ELSE NULL END,updated_at=NOW() WHERE id=$2 AND project_id=$3 AND company_id=$4 RETURNING *`,[status,milestoneId,projectId,companyId]);return result.rows[0]||null;}


export async function setProjectFinishedImage({projectId,companyId,key,name}){
 const result=await pool.query(`UPDATE projects SET finished_image_key=$1,finished_image_name=$2,finished_image_updated_at=NOW(),updated_at=NOW() WHERE id=$3 AND company_id=$4 RETURNING id`,[key,name||null,projectId,companyId]);
 return result.rows.length?getProjectById(projectId,companyId):null;
}
export async function clearProjectFinishedImage({projectId,companyId}){
 const result=await pool.query(`UPDATE projects SET finished_image_key=NULL,finished_image_name=NULL,finished_image_updated_at=NULL,updated_at=NOW() WHERE id=$1 AND company_id=$2 RETURNING id`,[projectId,companyId]);
 return result.rows.length?getProjectById(projectId,companyId):null;
}
