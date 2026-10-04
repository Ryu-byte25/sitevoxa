import { Pencil, Trash2, FolderKanban } from "lucide-react";
import { useNavigate } from "react-router-dom";
import StatusBadge from "./StatusBadge";

function getProgress(value){const n=Number(value);return Number.isFinite(n)?Math.max(0,Math.min(100,n)):0;}
function getClientName(p){return p.clientName||p.client_name||p.client||"—";}
function getManagerName(p){return p.managerName||p.manager_name||p.manager||"—";}
function getDueDate(p){return p.expectedEndDate||p.expected_end_date||p.endDate||p.due||"—";}
function formatDate(value){if(!value||value==="—")return "—";const d=new Date(value);return Number.isNaN(d.getTime())?String(value).slice(0,10):d.toLocaleDateString("en-NG",{day:"2-digit",month:"short",year:"numeric"});}
function formatBudget(value){const n=Number(value);return `₦${(Number.isFinite(n)?n:0).toLocaleString("en-NG",{maximumFractionDigits:0})}`;}

export default function ProjectRow({project,onDelete,onEdit,canEdit=false,canDelete=false,canSeeBudget=false}){
  const navigate=useNavigate(),progress=getProgress(project?.progress),hasActions=canEdit||canDelete,imageUrl=project?.finished_image_url;
  const openProject=()=>project?.id&&navigate(`/projects/${project.id}`);
  return <tr onClick={openProject} className="cursor-pointer border-b border-slate-100 transition-all duration-200 hover:bg-slate-50">
    <td className="px-6 py-5"><div className="flex items-center gap-4">{imageUrl?<img src={imageUrl} alt="" className="h-12 w-16 shrink-0 rounded-2xl border border-green-100 object-cover shadow-sm"/>:<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-green-100"><FolderKanban size={20} className="text-green-700"/></div>}<div className="min-w-0"><h3 className="truncate font-semibold text-slate-900">{project.name||"Unnamed Project"}</h3><p className="mt-1 text-sm text-slate-500">{project.projectCode||project.project_code||"Construction Project"}</p></div></div></td>
    <td className="px-6 py-5 text-slate-600">{getClientName(project)}</td><td className="px-6 py-5 text-slate-600">{getManagerName(project)}</td>
    <td className="px-6 py-5"><div className="w-36"><div className="mb-2 flex items-center justify-between text-xs"><span className="font-medium text-slate-500">Progress</span><span className="font-semibold text-slate-700">{progress}%</span></div><div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200" aria-label={`Project progress: ${progress}%`}><div className="h-full rounded-full bg-green-600 transition-all duration-700 ease-out" style={{width:`${progress}%`}}/></div></div></td>
    {canSeeBudget&&<td className="px-6 py-5 font-medium text-slate-700">{formatBudget(project?.budget)}</td>}
    <td className="px-6 py-5"><StatusBadge status={project?.status}/></td><td className="px-6 py-5 text-slate-600">{formatDate(getDueDate(project))}</td>
    {hasActions&&<td className="px-6 py-5"><div className="flex justify-center gap-2">{canEdit&&<button type="button" onClick={e=>{e.stopPropagation();onEdit?.(project);}} aria-label={`Edit ${project.name||"project"}`} className="rounded-xl p-2 text-blue-600 transition hover:bg-blue-50"><Pencil size={18}/></button>}{canDelete&&<button type="button" onClick={e=>{e.stopPropagation();onDelete?.(project.id);}} aria-label={`Delete ${project.name||"project"}`} className="rounded-xl p-2 text-red-600 transition hover:bg-red-50"><Trash2 size={18}/></button>}</div></td>}
  </tr>;
}