import pool from "../config/database.js";

const num=(v)=>Number.isFinite(Number(v))?Number(v):0;
const pct=(a,b)=>b>0?Math.round((num(a)/num(b))*10000)/100:0;
function dates(from,to){return {from:from||null,to:to||null};}
function dateSql(column,start=2){return `($${start}::date IS NULL OR ${column} >= $${start}::date) AND ($${start+1}::date IS NULL OR ${column} <= $${start+1}::date)`;}

export async function getAdvancedCompanyReport(companyId,{from,to,projectId}={}){
  const d=dates(from,to), params=[companyId,d.from,d.to,projectId||null];
  const projectFilter=`p.company_id=$1 AND ($4::uuid IS NULL OR p.id=$4::uuid)`;
  const [portfolio,budget,procurement,labour,invoices,daily]=await Promise.all([
    pool.query(`SELECT p.id,p.name,p.project_code,p.status,p.budget,p.progress,p.start_date,p.expected_end_date,
      COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.project_id=p.id AND ${dateSql("e.expense_date")}),0) actual,
      COALESCE((SELECT SUM(bc.amount) FROM budget_commitments bc WHERE bc.project_id=p.id AND bc.status NOT IN ('cancelled','paid') AND ${dateSql("bc.committed_date")}),0) committed,
      COALESCE((SELECT AVG(t.progress) FROM tasks t WHERE t.project_id=p.id),0) task_progress
      FROM projects p WHERE ${projectFilter} ORDER BY p.created_at DESC`,params),
    pool.query(`SELECT COALESCE(SUM(p.budget),0) budget,
      COALESCE(SUM((SELECT SUM(e.amount) FROM expenses e WHERE e.project_id=p.id AND ${dateSql("e.expense_date")})),0) actual,
      COALESCE(SUM((SELECT SUM(bc.amount) FROM budget_commitments bc WHERE bc.project_id=p.id AND bc.status NOT IN ('cancelled','paid') AND ${dateSql("bc.committed_date")})),0) committed
      FROM projects p WHERE ${projectFilter}`,params),
    pool.query(`SELECT COUNT(*)::int purchase_orders,COALESCE(SUM(po.total),0) po_value,
      COUNT(*) FILTER(WHERE po.status='draft')::int draft_orders,
      COUNT(*) FILTER(WHERE po.status IN ('approved','ordered','sent'))::int open_orders
      FROM purchase_orders po LEFT JOIN projects p ON p.id=po.project_id
      WHERE po.company_id=$1 AND ($4::uuid IS NULL OR po.project_id=$4::uuid) AND ${dateSql("po.order_date")}`,params),
    pool.query(`SELECT COUNT(*)::int entries,COALESCE(SUM(t.hours),0) hours,COALESCE(SUM(t.overtime_hours),0) overtime,
      COALESCE(SUM((t.hours+t.overtime_hours)*t.hourly_rate),0) labour_cost
      FROM timesheets t LEFT JOIN projects p ON p.id=t.project_id
      WHERE t.company_id=$1 AND ($4::uuid IS NULL OR t.project_id=$4::uuid) AND ${dateSql("t.work_date")}`,params),
    pool.query(`SELECT COUNT(*)::int invoices,COALESCE(SUM(fi.amount),0) invoiced,COALESCE(SUM(fi.amount_paid),0) paid,
      COALESCE(SUM(fi.amount-fi.amount_paid),0) outstanding,
      COALESCE(SUM(fi.amount-fi.amount_paid) FILTER(WHERE fi.due_date<CURRENT_DATE AND fi.amount_paid<fi.amount),0) overdue
      FROM finance_invoices fi WHERE fi.company_id=$1 AND fi.type='receivable' AND ($4::uuid IS NULL OR fi.project_id=$4::uuid) AND ${dateSql("fi.issue_date")}`,params),
    pool.query(`SELECT COUNT(*)::int reports,COALESCE(SUM(d.workforce_count),0) workforce_days,
      COUNT(*) FILTER(WHERE NULLIF(TRIM(d.delays_issues),'') IS NOT NULL)::int reports_with_delays,
      COUNT(*) FILTER(WHERE NULLIF(TRIM(d.safety_notes),'') IS NOT NULL)::int reports_with_safety_notes
      FROM daily_site_reports d WHERE d.company_id=$1 AND ($4::uuid IS NULL OR d.project_id=$4::uuid) AND ${dateSql("d.report_date")}`,params),
  ]);
  const b=budget.rows[0]||{}, actual=num(b.actual), committed=num(b.committed), approved=num(b.budget), forecast=actual+committed;
  return {generatedAt:new Date().toISOString(),filters:{from:d.from,to:d.to,projectId:projectId||null},
    financial:{approvedBudget:approved,actual,committed,forecast,variance:approved-forecast,utilization:pct(actual,approved),forecastUtilization:pct(forecast,approved)},
    procurement:procurement.rows[0],labour:labour.rows[0],receivables:invoices.rows[0],siteActivity:daily.rows[0],
    projects:portfolio.rows.map(r=>({...r,budget:num(r.budget),actual:num(r.actual),committed:num(r.committed),forecast:num(r.actual)+num(r.committed),variance:num(r.budget)-num(r.actual)-num(r.committed),task_progress:num(r.task_progress)}))};
}

export async function getProjectComparison(companyId,{from,to,projectIds=[]}={}){
  const report=await getAdvancedCompanyReport(companyId,{from,to});
  const ids=new Set((projectIds||[]).filter(Boolean));
  return {...report,projects:ids.size?report.projects.filter(p=>ids.has(p.id)):report.projects};
}
