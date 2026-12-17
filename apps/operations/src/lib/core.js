import {channels,orderStates,taskStates,paymentStates,shippingStates,evidenceStates,draftStates,bi} from './data.js';
export const uid = (prefix) => `${prefix}-${globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2)}`;
export const localText = (v,lang='ar') => typeof v==='object'&&v!==null ? (v[lang] || v.en || v.ar || '') : String(v??'');
export const isOpen = o => !o.closed&&!['delivered','cancelled'].includes(o.status);
export const isOverdue = (x,now=new Date()) => !!x.due&&Number.isFinite(Date.parse(x.due))&&Date.parse(x.due)<now.getTime();
export const amountDue = o => Number.isFinite(o.total)&&Number.isFinite(o.paid)?Math.max(0,o.total-o.paid):null;
export const byBrand = (rows,brand) => brand==='all'?rows:rows.filter(x=>x.brand===brand);
export const matches = (item,q) => !q || JSON.stringify(item).normalize('NFKC').toLocaleLowerCase().includes(q.normalize('NFKC').trim().toLocaleLowerCase());
export function stats(state,brand='all',now=new Date()) {
  const orders=byBrand(state.orders,brand), threads=byBrand(state.threads,brand).filter(t=>t.status!=='resolved'), tasks=byBrand(state.tasks,brand);
  const active=orders.filter(isOpen);
  const result={open:active.length, replies:threads.length, overdue:threads.filter(t=>isOverdue(t,now)).length, outstanding:orders.filter(o=>o.status!=='cancelled'&&o.recordKind!=='lead').reduce((sum,o)=>sum+(amountDue(o)??0),0), approvals:byBrand(state.drafts,brand).filter(d=>d.status==='pending').length, completed:tasks.filter(t=>t.status==='done').length, tasks:tasks.length, ready:orders.filter(o=>o.shipping==='ready').length, exceptions:orders.filter(o=>o.shipping==='exception').length};
  if(state.meta.mode==='real'){result.unknownTotals=orders.filter(o=>!Number.isFinite(o.total)).length;result.unverified=active.filter(o=>o.recordKind==='lead').length;result.overdueOrders=active.filter(o=>isOverdue(o,now)).length;}
  return result;
}
export function log(state,action,entity,detail,actor='Zaian') {
  state.audit.push({id:uid('AU'),at:new Date().toISOString(),actor,action,entity,detail});
}
export function saveDraft(state,input) {
  if(!input.text?.trim()) throw new Error('empty_draft');
  if(!channels.includes(input.channel)) throw new Error('invalid_channel');
  if(input.orderId&&!state.orders.some(o=>o.id===input.orderId&&o.brand===input.brand)) throw new Error('invalid_link');
  if(input.threadId&&!state.threads.some(t=>t.id===input.threadId&&t.brand===input.brand&&t.orderId===input.orderId)) throw new Error('invalid_link');
  let d=state.drafts.find(x=>x.id===input.id);
  const now=new Date().toISOString();
  if(d){Object.assign(d,{text:input.text.trim(),title:input.title??d.title,status:'draft',revision:d.revision+1,decision:null,updatedAt:now});}
  else {d={...input,id:uid('DR'),text:input.text.trim(),status:'draft',revision:1,decision:null,createdAt:now,updatedAt:now};state.drafts.push(d);}
  log(state,'draft_saved',d.id,bi(`حفظت المراجعة ${d.revision}. أي اعتماد سابق أُلغي.`,`Revision ${d.revision} saved. Any previous approval was cleared.`));
  return d;
}
export function transitionDraft(state,id,target,reason='') {
  const d=state.drafts.find(x=>x.id===id);
  if(!d) throw new Error('not_found');
  if(!['pending','approved','rejected'].includes(target)) throw new Error('external_action_blocked');
  if(target==='pending'&&!['draft','rejected'].includes(d.status)) throw new Error('invalid_transition');
  if(['approved','rejected'].includes(target)&&d.status!=='pending') throw new Error('invalid_transition');
  if(!d.text.trim()) throw new Error('empty_draft');
  d.status=target;d.updatedAt=new Date().toISOString();
  d.decision=target==='pending'?null:{actor:'Zaian',at:d.updatedAt,revision:d.revision,reason};
  log(state,target==='pending'?'approval_requested':target==='approved'?'approved_locally':'rejected',id,bi('تم حفظ القرار محليًا. لم يُرسل أو يُنفذ أي إجراء خارجي.','Decision saved locally. No external action was sent or executed.'));
  return d;
}
export function addOrder(state,input) {
  if(!input.customer?.ar?.trim()&&!input.customer?.en?.trim()) throw new Error('missing_customer');
  if(!Number.isFinite(input.total)||input.total<0||!Number.isFinite(input.paid)||input.paid<0||input.paid>input.total) throw new Error('invalid_amount');
  if(input.externalId&&state.orders.some(o=>o.platform===input.platform&&o.externalId.toLocaleLowerCase()===input.externalId.toLocaleLowerCase())) throw new Error('duplicate_order');
  const prefix=input.brand==='style'?'BS':'BC';
  const sequence=Math.max(prefix==='BS'?1000:200,...state.orders.filter(x=>x.id.startsWith(prefix+'-')).map(x=>Number(x.id.slice(3))).filter(Number.isFinite))+1;
  const o={...input,id:prefix+'-'+String(sequence).padStart(4,'0'),createdAt:new Date().toISOString()};
  state.orders.unshift(o);log(state,'order_created',o.id,bi('أضيف طلب إلى السجل المحلي.','Order added to the local register.'));return o;
}
export function fillTemplate(template,thread,order,lang) {return localText(template.text,lang).replaceAll('{name}',localText(thread?.name,lang)||localText(order?.customer,lang)).replaceAll('{order}',order?.id||'…');}

export function validateData(raw) {
  const err=code=>{throw new Error(code);};
  if(!raw||typeof raw!=='object'||raw.version!==1||!raw.meta||!['synthetic','imported','real'].includes(raw.meta.mode))err('invalid_schema');
  const arrays=['orders','threads','tasks','drafts','templates','audit'];
  for(const key of arrays){if(!Array.isArray(raw[key])||raw[key].length>10000)err('invalid_schema');}
  const date=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
  const str=(x,n=12000)=>typeof x==='string'&&x.length<=n;
  const text=x=>str(x)||x&&typeof x==='object'&&str(x.ar)&&str(x.en);
  const ids=new Set();
  for(const key of arrays) for(const row of raw[key]){if(!row||!str(row.id,120)||!/^[A-Za-z0-9_-]+$/.test(row.id)||ids.has(row.id))err('duplicate_id');ids.add(row.id);}
  const validEvidence=e=>e&&evidenceStates.includes(e.status)&&text(e.source)&&date(e.asOf);
  for(const key of ['orders','threads','tasks','drafts'])for(const row of raw[key])if(!['style','connect'].includes(row.brand))err('invalid_schema');
  const oids=new Set(raw.orders.map(x=>x.id)),tids=new Set(raw.threads.map(x=>x.id));
  const external=new Set();
  for(const o of raw.orders){
    if(!orderStates.includes(o.status)||!paymentStates.includes(o.payment)||!shippingStates.includes(o.shipping)||!['shopify','noon','manual'].includes(o.platform)||!text(o.customer)||!text(o.product)||!text(o.notes)||!str(o.material)||!str(o.owner)||!(date(o.due)||(o.due===null&&raw.meta.mode==='real'))||!(date(o.createdAt)||(o.createdAt===null&&raw.meta.mode==='real'))||!['normal','high','urgent'].includes(o.priority)||!validEvidence(o.evidence))err('invalid_order');
    const unknownAllowed=raw.meta.mode==='real'&&o.sourceRef;
    if((!Number.isFinite(o.total)&&!(unknownAllowed&&o.total===null))||(!Number.isFinite(o.paid)&&!(unknownAllowed&&o.paid===null))||(Number.isFinite(o.total)&&o.total<0)||(Number.isFinite(o.paid)&&o.paid<0)||(Number.isFinite(o.total)&&Number.isFinite(o.paid)&&o.paid>o.total))err('invalid_amount');
    if(!str(o.externalId,120))err('invalid_order');
    const key=o.platform+'|'+o.externalId.toLowerCase();if(o.externalId&&external.has(key))err('duplicate_order');if(o.externalId)external.add(key);
  }
  for(const t of raw.threads){
    if(!channels.includes(t.channel)||!['open','waiting','resolved'].includes(t.status)||!text(t.name)||!text(t.subject)||!text(t.preview)||!str(t.owner)||!date(t.due)||!['normal','high','urgent'].includes(t.priority)||!validEvidence(t.evidence)||!Array.isArray(t.messages)||t.messages.length>1000)err('invalid_thread');
    for(const m of t.messages)if(!text(m.text)||!date(m.at)||!['in','note'].includes(m.direction))err('invalid_thread');
  }
  for(const t of raw.tasks)if(!taskStates.includes(t.status)||!text(t.title)||!str(t.owner)||!(date(t.due)||(t.due===null&&raw.meta.mode==='real'))||!['normal','high','urgent'].includes(t.priority)||!validEvidence(t.evidence))err('invalid_task');
  for(const d of raw.drafts)if(!draftStates.includes(d.status)||!channels.includes(d.channel)||!['message','quote','store','publish'].includes(d.type)||!['ar','en'].includes(d.language)||!text(d.title)||!text(d.recipient)||!str(d.text)||!d.text.trim()||!Number.isInteger(d.revision)||d.revision<1||!date(d.createdAt)||!date(d.updatedAt)||(['approved','rejected'].includes(d.status)&&(!d.decision||d.decision.revision!==d.revision||!date(d.decision.at))))err('invalid_draft');
  for(const key of ['threads','tasks','drafts'])for(const row of raw[key]){
    if(row.orderId&&(!oids.has(row.orderId)||raw.orders.find(o=>o.id===row.orderId).brand!==row.brand))err('invalid_link');
    if(row.threadId&&(!tids.has(row.threadId)||raw.threads.find(t=>t.id===row.threadId).brand!==row.brand||raw.threads.find(t=>t.id===row.threadId).orderId!==row.orderId))err('invalid_link');
  }
  for(const t of raw.templates)if(!text(t.title)||!text(t.text)||!['customer','workshop','courier'].includes(t.category))err('invalid_schema');
  for(const a of raw.audit)if(!date(a.at)||!str(a.actor)||!str(a.action)||!str(a.entity)||!text(a.detail))err('invalid_schema');
  return structuredClone(raw);
}
