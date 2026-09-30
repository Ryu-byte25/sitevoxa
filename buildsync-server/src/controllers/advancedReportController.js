import { getAdvancedCompanyReport,getProjectComparison } from "../services/advancedReportService.js";
const fail=(res,e)=>res.status(e.statusCode||500).json({success:false,message:e.message||"Unable to generate report."});
export async function advancedReportController(req,res){try{return res.json({success:true,data:await getAdvancedCompanyReport(req.user.companyId,req.query)});}catch(e){console.error("Advanced report error",e);return fail(res,e);}}
export async function projectComparisonController(req,res){try{const projectIds=String(req.query.projectIds||"").split(",").filter(Boolean);return res.json({success:true,data:await getProjectComparison(req.user.companyId,{...req.query,projectIds})});}catch(e){console.error("Comparison report error",e);return fail(res,e);}}
