import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { getProjects } from "@/services/projectService";
import { erpService } from "@/services/erpService";
import { createPurchaseRequest, fetchPurchaseRequests, approvePurchaseRequest, rejectPurchaseRequest } from "@/services/procurementService";
import { stagePhoto, listPhotos, removePhoto, syncPhotos } from "@/offline/fieldPhotos";
import { useAuth } from "@/context/AuthContext";
import { useOffline } from "@/context/OfflineContext";

export default function FieldOperations() {
 const {online,pendingChanges,syncNow}=useOffline();
 const {roleName}=useAuth();
 const canApprove=["owner","admin","project_manager"].includes(String(roleName||"").toLowerCase());
 const [projects,setProjects]=useState([]),[projectId,setProjectId]=useState("");
 const [tab,setTab]=useState("log"),[busy,setBusy]=useState(false),[requests,setRequests]=useState([]);
 const [log,setLog]=useState({date:new Date().toISOString().slice(0,10),weather:"",labour:"",equipment:"",materials:"",activities:"",issues:""});
 const [material,setMaterial]=useState({title:"",quantity:1,unit:"bags",notes:""});
 const [reasons,setReasons]=useState({});
 const [photos,setPhotos]=useState([]),[photoFile,setPhotoFile]=useState(null),[photoDescription,setPhotoDescription]=useState("");
 async function refreshPhotos(){try{setPhotos(await listPhotos())}catch(e){toast.error(e.message)}}
 useEffect(()=>{refreshPhotos()},[]);
 async function savePhoto(e){e.preventDefault();setBusy(true);try{await stagePhoto(photoFile,projectId,photoDescription);setPhotoFile(null);setPhotoDescription("");await refreshPhotos();toast.success("Photo saved on this device")}catch(e){toast.error(e.message)}finally{setBusy(false)}}
 async function uploadPhotos(){setBusy(true);try{const count=await syncPhotos();await refreshPhotos();toast.success(`${count} photos uploaded`)}catch(e){toast.error(e.message)}finally{setBusy(false)}}
 useEffect(()=>{getProjects().then(v=>{const rows=Array.isArray(v)?v:[];setProjects(rows);setProjectId(rows[0]?.id||"")}).catch(()=>toast.error("Download projects in Site Mode before going offline"))},[]);
 useEffect(()=>{if(tab==="approvals")fetchPurchaseRequests().then(v=>setRequests(Array.isArray(v)?v:[])).catch(()=>toast.error("Could not load approvals"))},[tab]);
 const input="w-full rounded-xl border border-border bg-background p-3 text-sm";
 async function submit(e) {
 e.preventDefault();if(!projectId)return toast.error("Select a project");setBusy(true);
 try {
 if(tab==="log"){await erpService.create("daily-reports",{project_id:projectId,report_date:log.date,weather:log.weather,workforce_count:Number(log.labour)||0,work_completed:log.activities,materials_delivered:log.materials,equipment_used:log.equipment,delays_issues:log.issues,notes:log.activities});}
 else {await createPurchaseRequest({projectId,title:material.title,description:material.notes,priority:"normal",items:[{itemName:material.title,quantity:Number(material.quantity),unit:material.unit,estimatedUnitCost:0}]});}
 toast.success(online?"Saved. Check Sync Center if connection failed.":"Saved for offline sync");
 }catch(err){toast.error(err?.response?.data?.message||err.message)}finally{setBusy(false)}
 }
 async function decide(id,approved) {
 if(!online)return toast.error("Approval requires internet");
 if(!approved&&!reasons[id]?.trim())return toast.error("Rejection reason required");
 setBusy(true);try{if(approved)await approvePurchaseRequest(id);else await rejectPurchaseRequest(id,reasons[id]);setRequests(v=>v.filter(x=>x.id!==id));toast.success(approved?"Approved":"Rejected")}catch(err){toast.error(err?.response?.data?.message||err.message)}finally{setBusy(false)}
 }
 return <div className="mx-auto max-w-3xl space-y-5 pb-20">
 <header className="rounded-3xl bg-emerald-950 p-6 text-white"><p className="text-xs font-bold uppercase tracking-widest text-emerald-300">SiteVoxa Field</p><h1 className="mt-2 text-3xl font-black">Site operations</h1><p className="mt-2 text-sm">{online?"Online":"Offline"} · {pendingChanges} changes awaiting sync</p><button className="mt-3 rounded-xl bg-white/20 px-4 py-2 disabled:opacity-50" disabled={!online||busy} onClick={async()=>{setBusy(true);try{await syncNow();const uploaded=await syncPhotos();await refreshPhotos();toast.success(`Sync complete: ${uploaded} photos uploaded`)}catch(error){toast.error(error.message)}finally{setBusy(false)}}}>Sync now</button></header>
 <label className="block text-sm font-semibold">Project<select className={input+" mt-2"} value={projectId} onChange={e=>setProjectId(e.target.value)}><option value="">Choose project</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name||p.project_name}</option>)}</select></label>
 <nav className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[["log","Daily log"],["material","Materials"],["photos","Photos"],["approvals","Approvals"]].map(([id,label])=><button key={id} onClick={()=>setTab(id)} className={"rounded-xl p-3 text-sm font-bold "+(tab===id?"bg-emerald-600 text-white":"bg-muted")}>{label}</button>)}</nav>
 {tab==="photos"?<section className="space-y-4 rounded-2xl border border-border bg-card p-4"><h2 className="text-lg font-bold">Site photos and delivery evidence</h2><form className="space-y-3" onSubmit={savePhoto}><input className={input} type="file" accept="image/*" capture="environment" required onChange={e=>setPhotoFile(e.target.files?.[0]||null)}/><input className={input} placeholder="Description: work progress, delivery receipt, etc." value={photoDescription} onChange={e=>setPhotoDescription(e.target.value)}/><button disabled={busy||!photoFile||!projectId} className="rounded-xl bg-emerald-600 px-4 py-3 text-white disabled:opacity-50">Save photo offline</button></form><p className="text-sm">{photos.length} photos waiting on this device</p><button disabled={busy||!online||!photos.length} onClick={uploadPhotos} className="rounded-xl bg-emerald-600 px-4 py-3 text-white disabled:opacity-50">Upload pending photos</button>{photos.map(p=><div key={p.id} className="flex items-center justify-between gap-3 border-t py-2 text-sm"><span className="min-w-0 truncate">{p.file.name} · {p.description}</span><button onClick={async()=>{await removePhoto(p.id);await refreshPhotos()}} className="text-red-600">Discard</button></div>)}<p className="text-xs text-muted-foreground">Stored only on this device until uploaded. Do not clear browser data or sign out before syncing.</p></section>:tab!=="approvals"?<form onSubmit={submit} className="space-y-3 rounded-2xl border border-border bg-card p-4"><h2 className="text-lg font-bold">{tab==="log"?"Daily site report":"Material request"}</h2>{tab==="log"?Object.entries(log).map(([key,value])=><label key={key} className="block text-sm capitalize">{key}{["activities","issues"].includes(key)?<textarea className={input+" mt-1"} value={value} onChange={e=>setLog(v=>({...v,[key]:e.target.value}))}/>:<input className={input+" mt-1"} type={key==="date"?"date":"text"} value={value} onChange={e=>setLog(v=>({...v,[key]:e.target.value}))}/>}</label>):Object.entries(material).map(([key,value])=><label key={key} className="block text-sm capitalize">{key}<input className={input+" mt-1"} type={key==="quantity"?"number":"text"} min={key==="quantity"?1:undefined} required={key!=="notes"} value={value} onChange={e=>setMaterial(v=>({...v,[key]:e.target.value}))}/></label>)}<button disabled={busy||!projectId} className="rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white disabled:opacity-50">Save {tab==="log"?"report":"request"}</button><p className="text-xs text-muted-foreground">Offline JSON forms are queued. Photos must be uploaded online. Material requests require submission through Procurement after creation.</p></form>:<section className="space-y-3">{canApprove?requests.filter(r=>["pending","pending_approval","submitted"].includes(r.status)).map(r=><article key={r.id} className="space-y-3 rounded-2xl border border-border bg-card p-4"><h3 className="font-bold">{r.title}</h3><p className="text-sm text-muted-foreground">{r.project_name} · {r.request_number}</p><input className={input} placeholder="Reason for rejection" value={reasons[r.id]||""} onChange={e=>setReasons(v=>({...v,[r.id]:e.target.value}))}/><button disabled={busy||!online} className="mr-2 rounded-xl bg-emerald-600 px-4 py-2 text-white disabled:opacity-50" onClick={()=>decide(r.id,true)}>Approve</button><button disabled={busy||!online} className="rounded-xl border border-red-500 px-4 py-2 text-red-600 disabled:opacity-50" onClick={()=>decide(r.id,false)}>Reject</button></article> ):<p className="text-sm text-muted-foreground">Only project managers and administrators can approve requests.</p>}<Link className="text-emerald-600" to="/procurement">Full procurement →</Link></section>}
 </div>;
}
