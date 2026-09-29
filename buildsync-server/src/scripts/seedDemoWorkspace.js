import "dotenv/config";
import pool from "../config/database.js";

const DEMO_NAME = "ApexBuild Construction (Demo)";
const DEMO_EMAIL = "demo@sitevoxa.local";

async function columnNames(client, table) {
  const { rows } = await client.query(`SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name=$1`, [table]);
  return new Set(rows.map((row) => row.column_name));
}
async function insertDynamic(client, table, values) {
  const cols = await columnNames(client, table); if (!cols.size) return null;
  const entries = Object.entries(values).filter(([key,value]) => cols.has(key) && value !== undefined);
  if (!entries.length) return null;
  const names=entries.map(([key])=>`"${key}"`).join(", "); const params=entries.map((_,i)=>`$${i+1}`).join(", ");
  const {rows}=await client.query(`INSERT INTO ${table} (${names}) VALUES (${params}) RETURNING *`,entries.map(([,v])=>v)); return rows[0]||null;
}
async function main(){
 const ownerEmail=String(process.argv[2]||process.env.DEMO_OWNER_EMAIL||"").trim().toLowerCase(); if(!ownerEmail) throw new Error("Pass your existing SiteVoxa owner email: node src/scripts/seedDemoWorkspace.js you@example.com");
 const client=await pool.connect();
 try{
  await client.query("BEGIN");
  const owner=(await client.query(`SELECT id,email FROM users WHERE LOWER(email)=LOWER($1) LIMIT 1`,[ownerEmail])).rows[0]; if(!owner) throw new Error(`No SiteVoxa user found for ${ownerEmail}.`);
  const ownerRole=(await client.query(`SELECT id FROM roles WHERE name='owner' LIMIT 1`)).rows[0]; if(!ownerRole) throw new Error("Owner role is missing.");
  let company=(await client.query(`SELECT * FROM companies WHERE LOWER(name)=LOWER($1) LIMIT 1`,[DEMO_NAME])).rows[0];
  if(!company) company=await insertDynamic(client,"companies",{name:DEMO_NAME,email:DEMO_EMAIL,phone:"+234 800 000 0000",address:"Abuja, Nigeria"});
  await client.query(`INSERT INTO company_members(company_id,user_id,role_id) VALUES($1,$2,$3) ON CONFLICT(company_id,user_id) DO UPDATE SET role_id=EXCLUDED.role_id`,[company.id,owner.id,ownerRole.id]);

  const projectSeeds=[
   {code:"ABP-001",name:"Apex Heights Residences",location:"Maitama, Abuja",status:"active",budget:485000000,progress:68,start:"2026-02-10",end:"2027-01-30",client:"Northstar Properties Ltd"},
   {code:"ABP-002",name:"Cedar Business Park",location:"Wuse 2, Abuja",status:"active",budget:320000000,progress:42,start:"2026-05-04",end:"2027-05-28",client:"Cedar Capital Partners"},
   {code:"ABP-003",name:"Lugbe Logistics Hub",location:"Lugbe, Abuja",status:"planning",budget:210000000,progress:15,start:"2026-10-12",end:"2027-08-20",client:"FCT Logistics Group"},
   {code:"ABP-004",name:"Riverstone Villas",location:"Jabi, Abuja",status:"completed",budget:178000000,progress:100,start:"2025-03-03",end:"2026-06-18",client:"Northstar Properties Ltd"}
  ];
  const projects=[];
  for(const s of projectSeeds){let p=(await client.query(`SELECT * FROM projects WHERE company_id=$1 AND project_code=$2`,[company.id,s.code])).rows[0]; if(!p)p=await insertDynamic(client,"projects",{company_id:company.id,name:s.name,project_code:s.code,location:s.location,status:s.status,budget:s.budget,progress:s.progress,start_date:s.start,expected_end_date:s.end,actual_end_date:s.status==="completed"?s.end:null,created_by:owner.id}); projects.push(p);}

  const clientSeeds=[
   {company_name:"Northstar Properties Ltd",email:"projects@northstar.example",phone:"+234 803 555 0101",industry:"Real Estate Development",contact:["Amara","Okafor","Development Director"]},
   {company_name:"Cedar Capital Partners",email:"development@cedar.example",phone:"+234 803 555 0102",industry:"Property Investment",contact:["Tunde","Bello","Asset Manager"]},
   {company_name:"FCT Logistics Group",email:"facilities@fctlogistics.example",phone:"+234 803 555 0103",industry:"Logistics",contact:["Ifeoma","Nwosu","Facilities Director"]}
  ];
  const clients={};
  if((await columnNames(client,"clients")).size){for(const s of clientSeeds){let c=(await client.query(`SELECT * FROM clients WHERE company_id=$1 AND LOWER(company_name)=LOWER($2) LIMIT 1`,[company.id,s.company_name])).rows[0]; if(!c)c=await insertDynamic(client,"clients",{company_id:company.id,client_type:"company",company_name:s.company_name,email:s.email,phone:s.phone,status:"active",city:"Abuja",country:"Nigeria",industry:s.industry,assigned_manager_id:owner.id,created_by:owner.id,notes:"Strategic ApexBuild client account used in the SiteVoxa demonstration workspace."}); clients[s.company_name]=c;
    if((await columnNames(client,"client_contacts")).size){const exists=await client.query(`SELECT 1 FROM client_contacts WHERE client_id=$1 AND is_primary=TRUE`,[c.id]); if(!exists.rowCount) await insertDynamic(client,"client_contacts",{client_id:c.id,first_name:s.contact[0],last_name:s.contact[1],role_title:s.contact[2],email:s.email,phone:s.phone,is_primary:true});}
  }}
  for(const s of projectSeeds){const p=projects.find(x=>x.project_code===s.code),c=clients[s.client]; if(p&&c) await client.query(`UPDATE projects SET client_record_id=$1 WHERE id=$2`,[c.id,p.id]);}

  const taskSeeds=[["ABP-001","Complete Level 6 blockwork","in_progress","high",72],["ABP-001","Approve electrical first-fix inspection","todo","urgent",10],["ABP-002","Procure reinforcement for first floor","in_progress","high",60],["ABP-002","Coordinate MEP sleeve drawings","todo","medium",20],["ABP-003","Finalize geotechnical review","in_progress","high",45],["ABP-003","Issue site mobilization plan","todo","medium",0]];
  for(const [code,title,status,priority,progress] of taskSeeds){const p=projects.find(x=>x.project_code===code); if(!p)continue; if(!(await client.query(`SELECT 1 FROM tasks WHERE project_id=$1 AND title=$2`,[p.id,title])).rowCount) await insertDynamic(client,"tasks",{project_id:p.id,created_by:owner.id,title,description:"Operational task for the ApexBuild showcase workspace.",status,priority,progress,due_date:"2026-10-15"});}

  const categorySeeds=["Preliminaries","Concrete & Structure","Masonry & Finishes","MEP Services","External Works"];
  const ratios=[0.08,0.34,0.24,0.22,0.12];
  if((await columnNames(client,"budget_categories")).size){for(const p of projects){for(let i=0;i<categorySeeds.length;i++){if(!(await client.query(`SELECT 1 FROM budget_categories WHERE project_id=$1 AND name=$2`,[p.id,categorySeeds[i]])).rowCount) await insertDynamic(client,"budget_categories",{company_id:company.id,project_id:p.id,name:categorySeeds[i],description:`${categorySeeds[i]} cost plan`,allocated_amount:Number(p.budget||0)*ratios[i],sort_order:i+1,created_by:owner.id});}}}
  if((await columnNames(client,"expenses")).size){const expenseSeeds=[["ABP-001","Concrete supply - September",28500000,"Julius Materials Ltd","materials"],["ABP-001","Electrical first-fix materials",14750000,"VoltEdge Systems","materials"],["ABP-002","Reinforcement steel delivery",22100000,"Prime Steel Nigeria","materials"],["ABP-002","Concrete pumping services",6800000,"Capital Concrete Services","subcontractor"],["ABP-003","Geotechnical investigation",4250000,"GeoCore Consult","professional"]]; for(const [code,desc,amount,vendor,cat] of expenseSeeds){const p=projects.find(x=>x.project_code===code); if(p&&!(await client.query(`SELECT 1 FROM expenses WHERE project_id=$1 AND description=$2`,[p.id,desc])).rowCount) await insertDynamic(client,"expenses",{company_id:company.id,project_id:p.id,created_by:owner.id,category:cat,description:desc,amount,expense_date:"2026-09-25",vendor_name:vendor,reference_number:`DEM-${code}-${amount}`});}}
  if((await columnNames(client,"budget_commitments")).size){const commitmentSeeds=[["ABP-001","Façade glazing package",38500000,"Crystal Facades Ltd"],["ABP-002","First-floor reinforcement package",31200000,"Prime Steel Nigeria"],["ABP-003","Site mobilization and temporary works",18500000,"BuildServe Contractors"]]; for(const [code,title,amount,vendor] of commitmentSeeds){const p=projects.find(x=>x.project_code===code); if(p&&!(await client.query(`SELECT 1 FROM budget_commitments WHERE project_id=$1 AND title=$2`,[p.id,title])).rowCount) await insertDynamic(client,"budget_commitments",{company_id:company.id,project_id:p.id,created_by:owner.id,title,vendor_name:vendor,reference_number:`PO-${code}-01`,commitment_type:"purchase_order",status:"committed",amount,committed_date:"2026-09-20",expected_date:"2026-10-20"});}}

  if((await columnNames(client,"client_payments")).size){const payments=[["Northstar Properties Ltd","ABP-001",145000000],["Cedar Capital Partners","ABP-002",96000000],["FCT Logistics Group","ABP-003",42000000]]; for(const [cn,code,amount] of payments){const c=clients[cn],p=projects.find(x=>x.project_code===code); if(c&&p&&!(await client.query(`SELECT 1 FROM client_payments WHERE client_id=$1 AND project_id=$2 AND amount=$3`,[c.id,p.id,amount])).rowCount) await insertDynamic(client,"client_payments",{company_id:company.id,client_id:c.id,project_id:p.id,amount,payment_date:"2026-09-18",payment_method:"bank_transfer",reference_number:`PAY-${code}-SEP`,notes:"Certified progress payment",recorded_by:owner.id});}}

  if((await columnNames(client,"calendar_events")).size){const events=[["ABP-001","Weekly site coordination","meeting","normal"],["ABP-001","Client progress inspection","inspection","high"],["ABP-002","Concrete pour - first floor","milestone","high"]]; for(const [code,title,type,priority] of events){const p=projects.find(x=>x.project_code===code); if(p&&!(await client.query(`SELECT 1 FROM calendar_events WHERE project_id=$1 AND title=$2`,[p.id,title])).rowCount) await insertDynamic(client,"calendar_events",{company_id:company.id,project_id:p.id,created_by:owner.id,title,description:"Scheduled ApexBuild project activity.",start_at:"2026-10-06T09:00:00+01:00",end_at:"2026-10-06T11:00:00+01:00",event_type:type,status:"scheduled",priority});}}

  await client.query("COMMIT"); console.log("\n✅ ApexBuild enriched demo workspace is ready."); console.log(`Company: ${DEMO_NAME}`); console.log(`Owner: ${owner.email}`); console.log(`Projects: ${projects.length}`); console.log("Added client links, contacts, financials, commitments, payments, tasks and calendar activity.\n");
 }catch(error){await client.query("ROLLBACK"); console.error("❌ Demo seed failed:",error.message); process.exitCode=1;}finally{client.release();await pool.end();}
}
main();
