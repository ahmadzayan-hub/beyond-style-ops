import {validateData, transitionDraft} from '../src/lib/core.js';
import {sourceRoutes} from './sources.js';
const collections=['orders','threads','tasks','drafts','templates'];
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
const fail=(code,status=400)=>Object.assign(new Error(code),{status});
export async function digest(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');}
export async function readWorkspace(db){
 const meta=await db.prepare("SELECT * FROM workspaces WHERE id='main'").first();
 if(!meta)return {revision:0,data:null};
 const [records,events]=await Promise.all([db.prepare('SELECT collection,body FROM records ORDER BY position').all(),db.prepare('SELECT * FROM events ORDER BY at DESC LIMIT 1000').all()]);
 const data={version:1,meta:JSON.parse(meta.meta),audit:events.results.map(e=>({...e,detail:JSON.parse(e.detail)})).reverse()};
 for(const c of collections)data[c]=records.results.filter(r=>r.collection===c).map(r=>JSON.parse(r.body));
 return {revision:meta.revision,data};
}
export async function writeWorkspace(db,input,expected,operation,actor,{decision=false,initialize=false,restore=false,sourceUpdate=false,fingerprint:providedFingerprint=null,extraStatements=null}={}){
 if(!Number.isInteger(expected)||expected<0)throw fail('revision_required',428);
 if(!/^[\w-]{8,100}$/.test(operation??''))throw fail('operation_id_required');
 const data=validateData(input);data.audit=[];
 const fingerprint=providedFingerprint??await digest(new TextEncoder().encode(JSON.stringify({data,expected,decision,initialize,restore})));
 const prior=await db.prepare('SELECT * FROM operations WHERE id=?').bind(operation).first();
 if(prior){if(prior.digest!==fingerprint)throw fail('operation_id_reused',409);return {revision:prior.revision,replayed:true};}
 const previous=await readWorkspace(db);
 if(previous.revision!==expected)throw fail('conflict',409);
 if(initialize&&previous.data)throw fail('already_initialized',409);
 const oldDrafts=previous.data?.drafts??[];
 if(!sourceUpdate&&previous.data?.meta.mode==='real'){
  if(data.meta.mode!=='real')throw fail('source_mode_locked',403);
  for(const c of ['orders','tasks','templates'])for(const old of previous.data[c].filter(x=>x.sourceRef?.readOnly)){
   const current=data[c].find(x=>x.id===old.id);if(JSON.stringify(current)!==JSON.stringify(old))throw fail('master_record_read_only',403);
  }
 }
 for(const d of data.drafts){
  const old=oldDrafts.find(x=>x.id===d.id);
  if(restore){d.status='draft';d.decision=null;d.revision=(old?.revision??d.revision)+1;continue;}
  if(!decision&&['approved','rejected'].includes(d.status)&&JSON.stringify(old)!==JSON.stringify(d))throw fail('decision_endpoint_required',403);
  if(!decision&&old&&d.text!==old.text&&(d.status!=='draft'||d.decision!==null||d.revision<=old.revision))throw fail('approval_invalidation_required',403);
 }
 const total=collections.reduce((n,c)=>n+data[c].length,0);
 if(total>5000)throw fail('too_many_records',413);
 const next=expected+1;
 const statements=[];
 if(!previous.data)statements.push(db.prepare("INSERT OR IGNORE INTO workspaces(id,revision,meta) VALUES('main',0,?)").bind('{}'));
 const guard=statements.length;
 statements.push(db.prepare("UPDATE workspaces SET revision=?,last_operation=?,meta=? WHERE id='main' AND revision=?").bind(next,operation,JSON.stringify(data.meta),expected));
 const condition="EXISTS(SELECT 1 FROM workspaces WHERE id='main' AND last_operation=?)";
 for(const c of collections){
  const current=data[c],old=previous.data?.[c]??[];
  for(const gone of old.filter(x=>!current.some(y=>y.id===x.id)))statements.push(db.prepare(`DELETE FROM records WHERE collection=? AND id=? AND ${condition}`).bind(c,gone.id,operation));
  current.forEach((record,i)=>{
   const body=JSON.stringify(record);if(body.length>120000)throw fail('record_too_large',413);
   if(body!==JSON.stringify(old.find(x=>x.id===record.id))||old[i]?.id!==record.id)statements.push(db.prepare(`INSERT INTO records(collection,id,body,position) SELECT ?,?,?,? WHERE ${condition} ON CONFLICT(collection,id) DO UPDATE SET body=excluded.body,position=excluded.position`).bind(c,record.id,body,i,operation));
  });
 }
 if(extraStatements)statements.push(...extraStatements({db,condition,operation,next,previous}));
 if(statements.length>450)throw fail('change_too_large',413);
 const action=decision?'decision_recorded':sourceUpdate?'master_snapshot_imported':restore?'workspace_restored':initialize?'workspace_initialized':'workspace_updated';
 const changed=collections.flatMap(c=>data[c].filter(row=>JSON.stringify(row)!==JSON.stringify(previous.data?.[c]?.find(old=>old.id===row.id))).map(row=>row.id));
 const reviewed=decision?data.drafts.find(d=>['approved','rejected'].includes(d.status)&&JSON.stringify(d)!==JSON.stringify(oldDrafts.find(old=>old.id===d.id))):null;
 const detail=JSON.stringify({ar:`حفظ السجل الداخلي (${changed.slice(0,12).join('، ')}). لم ينفذ أي إجراء خارجي.`,en:`Workspace records saved (${changed.slice(0,12).join(', ')}). No external action executed.`,...(reviewed?{review:{id:reviewed.id,revision:reviewed.revision,text:reviewed.text,status:reviewed.status,decision:reviewed.decision}}:{})});
 statements.push(db.prepare(`INSERT INTO events(id,at,actor,action,entity,detail) SELECT ?,?,?,?,?,? WHERE ${condition}`).bind(crypto.randomUUID(),new Date().toISOString(),actor,action,reviewed?.id??changed.slice(0,8).join(',')??'workspace',detail,operation));
 statements.push(db.prepare(`INSERT INTO operations(id,digest,revision) SELECT ?,?,? WHERE ${condition}`).bind(operation,fingerprint,next,operation));
 const result=await db.batch(statements);
 if(result[guard].meta.changes!==1)throw fail('conflict',409);
 return {revision:next};
}
const allowedFiles={txt:'text/plain',md:'text/markdown',csv:'text/csv',json:'application/json',pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
export function fileType(name,bytes){
 const ext=name.split('.').pop().toLowerCase(),type=allowedFiles[ext];if(!type)throw fail('unsupported_file');
 const start=new TextDecoder().decode(bytes.slice(0,12));
 if(ext==='pdf'&&!start.startsWith('%PDF-'))throw fail('file_signature');
 if(['docx','xlsx'].includes(ext)&&!(bytes[0]===80&&bytes[1]===75&&bytes[2]===3&&bytes[3]===4))throw fail('file_signature');
 if(ext==='png'&&!(bytes[0]===137&&start.slice(1,4)==='PNG'))throw fail('file_signature');
 if(['jpg','jpeg'].includes(ext)&&!(bytes[0]===255&&bytes[1]===216&&bytes[2]===255))throw fail('file_signature');
 if(ext==='webp'&&!(start.startsWith('RIFF')&&start.slice(8)==='WEBP'))throw fail('file_signature');
 return type;
}
export async function api(request,env){
 const url=new URL(request.url),path=url.pathname;
 if(!path.startsWith('/api/'))return null;
 try{
  const mutation=!['GET','HEAD'].includes(request.method);
  if(mutation){if(request.headers.get('x-beyond-intent')!=='1')throw fail('intent_required',403);const origin=request.headers.get('origin');if(origin!==url.origin)throw fail('origin_denied',403);}
  if(path==='/api/health')return json({storage:env.DB?'central':'unavailable',files:!!env.BUCKET,mode:env.LOCAL?'local':'cloud',framework:'React + Vite',ai:'not_connected',repository:'ahmadzayan-hub/beyond-style-ops'});
  if(!env.DB)throw fail('storage_unavailable',503);
  const actor=(request.headers.get('oai-authenticated-user-full-name')||request.headers.get('oai-authenticated-user-email')||'Owner (private workspace)').slice(0,160);
  if(path.startsWith('/api/sources')||path==='/api/catalogue'||path.startsWith('/api/bots/')){const result=await sourceRoutes(request,env,{json,digest,readWorkspace,writeWorkspace,actor});if(result)return result;}
  if(path==='/api/workspace'&&request.method==='GET')return json(await readWorkspace(env.DB));
  if(['/api/workspace','/api/workspace/initialize','/api/workspace/restore','/api/decisions'].includes(path)&&['POST','PUT'].includes(request.method)){
   if(Number(request.headers.get('content-length')||0)>5*1024*1024)throw fail('payload_too_large',413);
   const raw=await request.text();if(raw.length>5*1024*1024)throw fail('payload_too_large',413);
   const body=JSON.parse(raw),operation=request.headers.get('idempotency-key'),expected=Number(request.headers.get('if-match')??-1);
   const fingerprint=await digest(new TextEncoder().encode(JSON.stringify({path,body,expected})));
   const replay=await env.DB.prepare('SELECT * FROM operations WHERE id=?').bind(operation??'').first();
   if(replay){if(replay.digest!==fingerprint)throw fail('operation_id_reused',409);return json({replayed:true,...await readWorkspace(env.DB)});}
   let data=body.data;
   if(path==='/api/decisions'){
    if(!['approved','rejected'].includes(body.status))throw fail('invalid_transition');
    const s=await readWorkspace(env.DB);data=s.data;if(!data)throw fail('not_initialized',409);
    const draft=data.drafts.find(d=>d.id===body.id);
    if(!draft||draft.revision!==body.revision||draft.text!==body.text)throw fail('draft_changed',409);
    transitionDraft(data,body.id,body.status,body.reason??'');draft.decision.actor=actor;
   }
   const result=await writeWorkspace(env.DB,data,expected,operation,actor,{decision:path==='/api/decisions',initialize:path.endsWith('/initialize'),restore:path.endsWith('/restore'),fingerprint});
   return json({...result,...await readWorkspace(env.DB)});
  }
  if(path==='/api/files'&&request.method==='GET'){const rows=await env.DB.prepare('SELECT * FROM attachments ORDER BY created_at DESC').all();return json({files:rows.results});}
  if(path==='/api/files'&&request.method==='POST'){
   if(!env.BUCKET)throw fail('file_storage_unavailable',503);
   if(Number(request.headers.get('content-length')||0)>21*1024*1024)throw fail('file_too_large',413);
   const form=await request.formData(),file=form.get('file'),orderId=String(form.get('orderId')??'');
   if(!file||typeof file.arrayBuffer!=='function'||!file.size||file.size>20*1024*1024)throw fail('file_too_large',413);
   if(orderId&&!await env.DB.prepare("SELECT id FROM records WHERE collection='orders' AND id=?").bind(orderId).first())throw fail('invalid_link');
   const bytes=new Uint8Array(await file.arrayBuffer()),name=file.name.replace(/[\x00-\x1f/\\]/g,'_').slice(0,160),type=fileType(name,bytes),sha256=await digest(bytes);
   const exists=await env.DB.prepare('SELECT * FROM attachments WHERE sha256=? AND order_id=?').bind(sha256,orderId).first();if(exists)return json({file:exists,deduplicated:true});
   const id=crypto.randomUUID(),created_at=new Date().toISOString();await env.BUCKET.put(id,bytes);
   try{await env.DB.batch([env.DB.prepare('INSERT INTO attachments VALUES(?,?,?,?,?,?,?)').bind(id,name,file.size,type,orderId,sha256,created_at),env.DB.prepare('INSERT INTO events VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),created_at,actor,'file_uploaded',id,JSON.stringify({ar:'رفع ملف إلى المساحة الخاصة',en:'File uploaded to private workspace'}))]);}catch(e){await env.BUCKET.delete(id);throw e;}
   return json({file:{id,name,size:file.size,type,order_id:orderId,sha256,created_at}},201);
  }
  if(path.startsWith('/api/files/')&&request.method==='GET'){
   const id=path.split('/').pop(),file=await env.DB.prepare('SELECT * FROM attachments WHERE id=?').bind(id).first();if(!file)throw fail('not_found',404);
   const object=await env.BUCKET.get(id);if(!object)throw fail('not_found',404);
   return new Response(object.body,{headers:{'content-type':file.type,'content-disposition':`attachment; filename="download.${file.name.split('.').pop()}"; filename*=UTF-8''${encodeURIComponent(file.name)}`,'x-content-type-options':'nosniff','cache-control':'private, no-store','content-security-policy':"default-src 'none'; sandbox"}});
  }
  return json({error:'not_found'},404);
 }catch(e){return json({error:e.status?e.message:e instanceof SyntaxError?'invalid_json':'request_failed'},e.status??400);}
}
