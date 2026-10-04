import { useEffect, useState } from "react";

import Button from "@/components/ui/Button";
import FormInput from "./FormInput";
import FormSelect from "./FormSelect";
import Dropdown from "@/components/ui/Dropdown";
import { getClients } from "@/services/clientService";
import { getCompanyMembers } from "@/services/companyService";
import { priorityOptions, statusOptions } from "./formOptions";
import { useProjects } from "@/store/projectStore";
import { uploadProjectFinishedImage, removeProjectFinishedImage } from "@/services/projectService";

const initialForm = { name:"", projectCode:"", client:"", clientId:"", manager:"", managerId:"", location:"", budget:"", progress:0, startDate:"", endDate:"", priority:"medium", status:"planning", description:"" };
function getUiStatus(status){switch(status){case"planning":return"planning";case"active":return"in-progress";case"on_hold":return"delayed";case"completed":return"completed";case"cancelled":return"delayed";case"Planning":return"planning";case"On Track":return"on-track";case"In Progress":return"in-progress";case"Delayed":return"delayed";case"Completed":return"completed";default:return"planning";}}
function getDateValue(value){return value?String(value).slice(0,10):"";}
function memberRole(member){return String(member?.role_name||member?.role||member?.roleName||"").trim().toLowerCase();}
function memberName(member){return [member?.first_name||member?.firstName,member?.last_name||member?.lastName].filter(Boolean).join(" ")||member?.email||"Unnamed member";}
function memberUserId(member){return member?.user_id||member?.userId||member?.id||"";}

export default function ProjectForm({onCancel,editingProject,onProjectUpdated}){
 const {addProject,updateProject,loadProjects}=useProjects();
 const [form,setForm]=useState(initialForm); const [saving,setSaving]=useState(false); const [finishedImage,setFinishedImage]=useState(null); const [removeFinishedImage,setRemoveFinishedImage]=useState(false); const [clients,setClients]=useState([]); const [members,setMembers]=useState([]); const [directoryLoading,setDirectoryLoading]=useState(true);
 useEffect(()=>{let active=true;Promise.allSettled([getClients(),getCompanyMembers()]).then(([clientResult,memberResult])=>{if(!active)return;if(clientResult.status==="fulfilled")setClients(clientResult.value||[]);if(memberResult.status==="fulfilled")setMembers(memberResult.value||[]);setDirectoryLoading(false);});return()=>{active=false;};},[]);
 useEffect(()=>{if(!editingProject){setForm(initialForm);setFinishedImage(null);setRemoveFinishedImage(false);return;}setForm({name:editingProject.name||"",projectCode:editingProject.projectCode||editingProject.project_code||"",client:editingProject.clientName||editingProject.client_name||editingProject.client||"",clientId:editingProject.clientRecordId||editingProject.client_record_id||"",manager:editingProject.managerName||editingProject.manager_name||editingProject.manager||"",managerId:editingProject.managerId||editingProject.manager_id||"",location:editingProject.location||"",budget:editingProject.budget??"",progress:Number(editingProject.progress)||0,startDate:getDateValue(editingProject.startDate||editingProject.start_date),endDate:getDateValue(editingProject.endDate||editingProject.expectedEndDate||editingProject.expected_end_date||editingProject.due),priority:editingProject.priority?.toLowerCase()||"medium",status:getUiStatus(editingProject.status),description:editingProject.description||""});},[editingProject]);
 function handleChange(e){const{name,value}=e.target;setForm(prev=>({...prev,[name]:value}));}
 const managers=members.filter(member=>["owner","admin","project_manager"].includes(memberRole(member))&&memberUserId(member));
 async function handleSubmit(e){e.preventDefault();if(saving)return;if(!form.name.trim())return alert("Project name is required.");if(!form.client.trim())return alert("Client is required.");if(!form.managerId)return alert("Select a project manager from the directory.");const progress=Math.max(0,Math.min(100,Number(form.progress)||0));const status=progress>=100?"completed":form.status;const projectData={name:form.name.trim(),projectCode:form.projectCode.trim(),clientName:form.client.trim(),clientRecordId:form.clientId||null,managerName:form.manager.trim(),managerId:form.managerId||null,location:form.location.trim(),budget:form.budget,progress,startDate:form.startDate||null,expectedEndDate:form.endDate||null,endDate:form.endDate||null,priority:form.priority,status,description:form.description.trim(),clientId:null,actualEndDate:null};try{setSaving(true);let saved;if(editingProject)saved=await updateProject(editingProject.id,projectData);else saved=await addProject(projectData);
const savedId=saved?.id||editingProject?.id;
if(savedId&&removeFinishedImage&&!finishedImage)saved=await removeProjectFinishedImage(savedId);
if(savedId&&finishedImage)saved=await uploadProjectFinishedImage(savedId,finishedImage);
if(savedId&&(finishedImage||removeFinishedImage))await loadProjects();
onProjectUpdated?.(saved);
setForm(initialForm);setFinishedImage(null);setRemoveFinishedImage(false);onCancel();}catch(error){console.error("Project save failed:",error);alert(error?.message||"Unable to save project.");}finally{setSaving(false);}}
 return <form onSubmit={handleSubmit} className="space-y-6">
  <div className="grid gap-5 md:grid-cols-2">
   <FormInput label="Project Name" name="name" value={form.name} onChange={handleChange} placeholder="Green Estate Phase II"/>
   <FormInput label="Project Code" name="projectCode" value={form.projectCode} onChange={handleChange} placeholder="GEP-002"/>
   <div><label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">Client</label><Dropdown value={form.clientId} onChange={value=>{const selected=clients.find(client=>String(client.id)===String(value));setForm(current=>({...current,clientId:value,client:selected?(selected.client_type==="company"?selected.company_name:[selected.first_name,selected.last_name].filter(Boolean).join(" ")):""}));}} options={[{value:"",label:"Select a client"},...clients.map(client=>({value:client.id,label:client.client_type==="company"?client.company_name:[client.first_name,client.last_name].filter(Boolean).join(" ")}))]} placeholder="Select a client"/>{clients.length===0&&<p className="mt-1.5 text-xs text-slate-500">No client records available yet. Add a client first.</p>}</div>
   <div><label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">Project Manager</label><Dropdown value={form.managerId} onChange={value=>{const selected=managers.find(member=>String(memberUserId(member))===String(value));setForm(current=>({...current,managerId:value,manager:selected?memberName(selected):""}));}} options={[{value:"",label:directoryLoading?"Loading directory…":"Select from directory"},...managers.map(member=>({value:memberUserId(member),label:`${memberName(member)}${memberRole(member)?` · ${memberRole(member).replaceAll("_"," ")}`:""}`}))]} placeholder="Select from directory"/><p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">Choose an owner, admin or project manager already in your company directory.</p></div>
   <FormInput label="Location" name="location" value={form.location} onChange={handleChange} placeholder="Abuja, Nigeria"/>
   <FormInput type="number" label="Budget" name="budget" value={form.budget} onChange={handleChange} placeholder="63000000" min={0}/>
   <FormInput type="number" label="Progress (%)" name="progress" value={form.progress} onChange={handleChange} placeholder="0" min={0} max={100}/>
   <FormInput type="date" label="Start Date" name="startDate" value={form.startDate} onChange={handleChange}/>
   <FormInput type="date" label="End Date" name="endDate" value={form.endDate} onChange={handleChange}/>
   <FormSelect label="Priority" name="priority" value={form.priority} onChange={handleChange} options={priorityOptions}/>
   <FormSelect label="Status" name="status" value={form.status} onChange={handleChange} options={statusOptions}/>
  </div>
  <div className="rounded-2xl border border-green-100 bg-green-50/60 p-4 dark:border-green-900/40 dark:bg-green-950/20">
   <label className="mb-2 block text-sm font-semibold text-slate-800 dark:text-slate-100">Finished Project Image</label>
   <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">Upload the render or reference showing what the completed project should look like.</p>
   {(finishedImage||(!removeFinishedImage&&editingProject?.finished_image_url))&&<img src={finishedImage?URL.createObjectURL(finishedImage):editingProject.finished_image_url} alt="Finished project preview" className="mb-3 h-36 w-full rounded-2xl object-cover sm:h-44"/>}
   <div className="flex flex-wrap items-center gap-3"><label className="cursor-pointer rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-700">Choose image<input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e=>{const file=e.target.files?.[0]||null;setFinishedImage(file);if(file)setRemoveFinishedImage(false);}}/></label>
   {(finishedImage||editingProject?.finished_image_url)&&<button type="button" className="text-sm font-semibold text-red-600 hover:text-red-700" onClick={()=>{setFinishedImage(null);setRemoveFinishedImage(true);}}>Remove image</button>}</div>
   <p className="mt-2 text-xs text-slate-500">JPG, PNG or WebP · maximum 12 MB</p>
  </div>
  <div><label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">Description</label><textarea name="description" rows={5} value={form.description} onChange={handleChange} placeholder="Describe the project..." className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white"/></div>
  <div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={onCancel} disabled={saving}>Cancel</Button><Button type="submit" variant="primary" disabled={saving}>{saving?"Saving...":editingProject?"Save Changes":"Create Project"}</Button></div>
 </form>;
}
