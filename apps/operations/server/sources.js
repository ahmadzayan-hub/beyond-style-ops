import {normalizeMaster,sanitizeMaster} from './master.js';
import {planBot,applyBotPlan} from './bots.js';
const error=(code,status=400)=>Object.assign(new Error(code),{status});
export async function sourceRoutes(request,env,helpers){
 const{json,digest,readWorkspace,writeWorkspace,actor}=helpers,path=new URL(request.url).pathname;
 if(path==='/api/sources'&&request.method==='GET'){
  const latest=await env.DB.prepare('SELECT * FROM source_snapshots ORDER BY captured_at DESC,rowid DESC LIMIT 1').first();
  return json({latest:latest?{id:latest.id,sourceId:latest.source_id,capturedAt:latest.captured_at,modifiedAt:latest.modified_at,summary:JSON.parse(latest.summary),decisions:JSON.parse(latest.decisions)}:null,connections:{master:latest?'read_snapshot':'not_imported',facebook:'authorization_required',whatsapp:'authorization_required',instagram:'brand_account_not_connected',bots:'local_rules_ready',outbound:'draft_and_approve_only'}});
 }
 if(path==='/api/catalogue'&&request.method==='GET'){
  const latest=await env.DB.prepare('SELECT catalogue,payments FROM source_snapshots ORDER BY captured_at DESC,rowid DESC LIMIT 1').first();return json({products:latest?JSON.parse(latest.catalogue):[],payments:latest?JSON.parse(latest.payments):[]});
 }
 if(path==='/api/sources/ingest'&&request.method==='POST'){
  const raw=await request.text();if(raw.length>2*1024*1024)throw error('snapshot_too_large',413);const input=sanitizeMaster(JSON.parse(raw));
  if(!env.LOCAL&&!env.MASTER_SPREADSHEET_ID)throw error('master_source_not_configured',503);
  if(env.MASTER_SPREADSHEET_ID&&input.source?.id!==env.MASTER_SPREADSHEET_ID)throw error('master_source_mismatch',403);
  const normalized=normalizeMaster(input),fingerprint=await digest(new TextEncoder().encode(JSON.stringify({normalizerVersion:1,sourceId:input.source.id,modifiedAt:input.source.modifiedAt,tabs:input.tabs})));
  const existing=await env.DB.prepare('SELECT id FROM source_snapshots WHERE digest=?').bind(fingerprint).first();if(existing)return json({unchanged:true,snapshotId:existing.id,...await readWorkspace(env.DB)});
  const last=await env.DB.prepare('SELECT modified_at FROM source_snapshots ORDER BY captured_at DESC,rowid DESC LIMIT 1').first();
  if(last&&Date.parse(input.source.modifiedAt)<Date.parse(last.modified_at))throw error('source_older_than_current',409);
  const current=await readWorkspace(env.DB);const expected=Number(request.headers.get('if-match')??-1);if(expected!==current.revision)throw error('conflict',409);
  const data=normalized.data;
  if(current.data&&current.data.meta.mode!=='synthetic'){
   data.drafts=current.data.drafts;data.threads=current.data.threads;
   data.tasks.push(...current.data.tasks.filter(x=>!x.sourceRef));
   for(const order of current.data.orders.filter(x=>!data.orders.some(n=>n.id===x.id))){data.orders.push(order.sourceRef?{...order,sourceMissing:true,evidence:{...order.evidence,status:'outdated'}}:order);}
   data.templates.push(...current.data.templates.filter(x=>!x.sourceRef));
  }
  const id=crypto.randomUUID();data.meta.sourceSnapshotId=id;
  await writeWorkspace(env.DB,data,expected,request.headers.get('idempotency-key'),actor,{sourceUpdate:true,fingerprint,extraStatements:({db,condition,operation})=>[
   ...(current.data?[db.prepare(`INSERT INTO source_backups SELECT ?,?,? WHERE ${condition}`).bind(crypto.randomUUID(),new Date().toISOString(),JSON.stringify(current.data),operation)]:[]),
   db.prepare(`INSERT INTO source_snapshots SELECT ?,?,?,?,?,?,?,?,? WHERE ${condition}`).bind(id,input.source.id,input.source.fetchedAt,input.source.modifiedAt,fingerprint,JSON.stringify(normalized.summary),JSON.stringify(normalized.catalogue),JSON.stringify(normalized.payments),JSON.stringify(normalized.decisions),operation)
  ]});
  return json({snapshotId:id,summary:normalized.summary,...await readWorkspace(env.DB)});
 }
 if(path==='/api/bots/plan'&&request.method==='POST'){
  const body=await request.json(),current=await readWorkspace(env.DB);if(!current.data)throw error('not_initialized',409);
  const plans=planBot(current.data,body.bot,body.language==='en'?'en':'ar');
  return json({bot:body.bot,revision:current.revision,plans,engine:'deterministic_rules',executed:false});
 }
 if(path==='/api/bots/apply'&&request.method==='POST'){
  const body=await request.json(),expected=Number(request.headers.get('if-match')??-1),operation=request.headers.get('idempotency-key');
  const fingerprint=await digest(new TextEncoder().encode(JSON.stringify({path,body,expected})));
  const prior=await env.DB.prepare('SELECT * FROM operations WHERE id=?').bind(operation??'').first();
  if(prior){if(prior.digest!==fingerprint)throw error('operation_id_reused',409);const run=await env.DB.prepare('SELECT result FROM bot_runs WHERE id=?').bind(operation).first();return json({replayed:true,...(run?JSON.parse(run.result):{}),...await readWorkspace(env.DB)});}
  const current=await readWorkspace(env.DB);
  if(!current.data||expected!==current.revision||body.revision!==current.revision)throw error('conflict',409);
  if(!Array.isArray(body.selected)||body.selected.length>80||body.selected.some(x=>typeof x!=='string'))throw error('invalid_selection');
  const plan=planBot(current.data,body.bot,body.language==='en'?'en':'ar'),selected=new Set(body.selected),chosen=plan.filter(p=>selected.has(p.id));if(!chosen.length)throw error('empty_selection');
  const created=applyBotPlan(current.data,chosen);if(!created.length)return json({created:[],...current});
  await writeWorkspace(env.DB,current.data,expected,operation,actor,{fingerprint,extraStatements:({db,condition})=>[db.prepare(`INSERT INTO bot_runs SELECT ?,?,?,?,?,? WHERE ${condition}`).bind(operation,new Date().toISOString(),body.bot,expected,fingerprint,JSON.stringify({created,engine:'deterministic_rules',executed:false}),operation)]});
  return json({created,...await readWorkspace(env.DB)});
 }
 return null;
}
