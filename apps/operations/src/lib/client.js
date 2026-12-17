export class ApiError extends Error{constructor(code,status){super(code);this.status=status;}}
export async function request(path,options={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
 try{
  const headers={...options.headers};if(options.method&&options.method!=='GET')headers['X-Beyond-Intent']='1';
  if(options.body&&!(options.body instanceof FormData))headers['Content-Type']='application/json';
  const result=await fetch(path,{...options,headers,signal:controller.signal,credentials:'same-origin',cache:'no-store'});
  const data=await result.json();if(!result.ok)throw new ApiError(data.error??'request_failed',result.status);return data;
 }finally{clearTimeout(timer);}
}
export const mutationHeaders=revision=>({'If-Match':String(revision),'Idempotency-Key':crypto.randomUUID()});
export const cacheRead=()=>{try{return JSON.parse(localStorage.getItem('beyond_operations_v2_cache')??'null');}catch{return null;}};
export const cacheWrite=data=>{try{localStorage.setItem('beyond_operations_v2_cache',JSON.stringify(data));}catch{/* Server remains authoritative when browser quota is full. */}};
export function downloadJSON(data){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='Beyond_Operations_Backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
