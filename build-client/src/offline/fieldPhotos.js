import { uploadDocument } from "@/services/documentService";
import { getCompanyIdFromToken } from "@/offline/offlineManager";
const DB="sitevoxa-field-photos",STORE="photos";
function open(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:"id"});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function query(mode,run){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,mode),store=tx.objectStore(STORE);let result;try{result=run(store)}catch(e){reject(e);return}tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);});}
const identity=()=>{const token=localStorage.getItem("buildsync-token");try{const p=JSON.parse(atob(token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")));return {companyId:getCompanyIdFromToken(token),userId:String(p.userId||p.id||p.sub||"")};}catch{return {companyId:"unknown",userId:""};}};
export async function stagePhoto(file,projectId,description){
 if(!file?.type?.startsWith("image/"))throw new Error("Choose an image");
 if(file.size>10*1024*1024)throw new Error("Photos must be under 10 MB");
 if(!projectId)throw new Error("Choose a project");
 const {companyId,userId}=identity();if(companyId==="unknown"||!userId)throw new Error("Sign in before saving photos");
 const item={id:crypto.randomUUID(),companyId,userId,projectId,description,file,createdAt:Date.now()};
 await query("readwrite",s=>s.put(item));return item;
}
export async function listPhotos(){const db=await open();return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).getAll();r.onsuccess=()=>resolve((r.result||[]).filter(v=>v.companyId===identity().companyId&&v.userId===identity().userId&&Boolean(v.userId)).sort((a,b)=>a.createdAt-b.createdAt));r.onerror=()=>reject(r.error);});}
export async function removePhoto(id){return query("readwrite",s=>s.delete(id));}
export async function syncPhotos(){
 if(!navigator.onLine)throw new Error("Connect to the internet first");
 const rows=await listPhotos();let sent=0;
 for(const item of rows){try{await uploadDocument(item.file,{projectId:item.projectId,name:item.file.name,description:item.description,documentType:"other"});await removePhoto(item.id);sent++;}catch(error){throw new Error(`Uploaded ${sent} photos; next upload failed: ${error.message}`);}}
 return sent;
}
