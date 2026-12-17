import {bi} from '../src/lib/data.js';
import {isOpen,validateData} from '../src/lib/core.js';
export const MASTER_TABS=['noon Orders','Online Sales IG FB WhatsApp','Workshop Orders','Delivery Log','Products and Stock','Ziina_Payments','SOP Action Tracker','SOP Open Decisions','Templates','Shopify Orders'];
export function sanitizeMaster(input){
 const source=input?.source??{},tabs={};
 const allowed={
  'Workshop Orders':[0,1,2,5,7,8,9,10,11,12,13,14,15,16,17,20,21,24,25,26,27,28,29,30,31,32,41,42,44,45,46,47,48,49,50,51,52,53,54,55,56,57,59,60,61,62],
  'Delivery Log':[0,3,8,9,10,11,12,13,14,15,16]
 };
 for(const name of MASTER_TABS){const rows=input?.tabs?.[name];if(!Array.isArray(rows))throw new Error('missing_source_tab');tabs[name]=rows.map((row,i)=>{
  if(!Array.isArray(row))throw new Error('source_bounds');
  if(allowed[name]&&i>=(name==='Workshop Orders'?2:1))return row.map((v,c)=>allowed[name].includes(c)?v:null);
  if(name==='Ziina_Payments'&&i>0)return row.map((v,c)=>[12,15].includes(c)?null:v);
  return row;
 });}
 return {source:Object.fromEntries(['type','id','url','fetchedAt','modifiedAt','timezone'].map(k=>[k,source[k]])),tabs};
}
export const text=x=>String(x??'').trim();
export function number(x){const s=text(x).replaceAll(',','');return /^-?\d+(\.\d+)?$/.test(s)&&Number.isFinite(Number(s))?Number(s):null;}
export function dubaiDate(value){const s=text(value),m=s.match(/^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2})(?::(\d{2}))?)?$/);if(!m)return null;const iso=m[1]+'T'+(m[2]??'00:00')+':'+(m[3]??'00')+'+04:00';return Number.isFinite(Date.parse(iso))?new Date(iso).toISOString():null;}
const rows=(input,tab,start=1)=>(input.tabs[tab]??[]).slice(start).map((r,i)=>({r,row:i+start+1})).filter(({r})=>text(r[0]));
const title=(ar,en)=>bi(ar,en);
export function normalizeMaster(input){
 input=sanitizeMaster(input);
 const source=input?.source;
 if(!source||source.type!=='google_sheet'||!/^[-\w]{20,100}$/.test(source.id)||!Number.isFinite(Date.parse(source.fetchedAt))||!Number.isFinite(Date.parse(source.modifiedAt)))throw new Error('invalid_source');
 const url=new URL(source.url);if(url.origin!=='https://docs.google.com'||!url.pathname.startsWith('/spreadsheets/d/'+source.id+'/'))throw new Error('invalid_source_url');
 if(!input.tabs||MASTER_TABS.some(name=>!Array.isArray(input.tabs[name])))throw new Error('missing_source_tab');
 for(const name of MASTER_TABS){if(input.tabs[name].length>1500||input.tabs[name].some(row=>!Array.isArray(row)||row.length>70||row.some(v=>v!=null&&(typeof v!=='string'&&typeof v!=='number'||String(v).length>18000))))throw new Error('source_bounds');}
 const ref=(tab,row)=>({system:'master',sourceId:source.id,tab,row,url:source.url,modifiedAt:source.modifiedAt,fetchedAt:source.fetchedAt,readOnly:true});
 const evidence=(tab,row,status='confirmed')=>({status,source:title(`الماستر · ${tab} · صف ${row}`,`Master · ${tab} · row ${row}`),asOf:source.modifiedAt});
 const base=(id,externalId,platform,tab,row)=>({id,externalId,brand:'style',platform,customer:title(`عميل الطلب ${externalId}`,`Order ${externalId} customer`),product:title('غير مسجل','Not recorded'),material:'other',total:null,paid:null,status:'unverified',payment:'unknown',shipping:'unknown',due:null,priority:'normal',owner:'Zaian',notes:title('قراءة من المصدر. بيانات التواصل تبقى في الماستر.','Source snapshot. Contact details remain in the master.'),createdAt:null,sourceRef:ref(tab,row),evidence:evidence(tab,row),sourceStatus:'',recordKind:'order',closed:false,flags:[]});
 const orders=[],groups=new Map();
 for(const {r,row} of rows(input,'noon Orders')){
  const externalId=text(r[0]);if(!externalId.startsWith('NAEI'))continue;
  let o=groups.get(externalId);if(!o){o=base('NOON-'+externalId,externalId,'noon','noon Orders',row);o.items=[];o.sourceRows=[];groups.set(externalId,o);orders.push(o);}
  o.items.push({item:text(r[2]),sku:text(r[7]),quantity:number(r[9]),amount:number(r[10])});o.sourceRows.push(row);
  o.product=title(o.items.map(x=>x.item).join(' / '),o.items.map(x=>x.item).join(' / '));o.createdAt=dubaiDate(r[1]);o.due=dubaiDate(r[8]);o.sourceStatus=text(r[11]);
  const status=o.sourceStatus.toLowerCase();o.status=status.includes('cancel')?'cancelled':status.includes('delivered')&&!status.includes('no shipped')&&!status.includes('awaiting')?'delivered':status.startsWith('shipped')?'shipped':status.startsWith('closed')?'hold':'new';
  o.shipping=o.status==='shipped'?'shipped':o.status==='delivered'?'delivered':'unknown';o.closed=['yes','shipped'].includes(text(r[12]).toLowerCase())||['cancelled','delivered'].includes(o.status)||status.startsWith('closed');
  o.priority=!o.closed&&o.due&&Date.parse(o.due)<Date.parse(source.fetchedAt)?'urgent':'normal';
 }
 for(const o of groups.values()){
  if(o.items.every(x=>x.amount!==null))o.total=o.items.reduce((n,x)=>n+x.amount,0);
  if(o.total===null)o.flags.push('amount_not_in_source');
  if(o.shipping==='shipped')o.flags.push('delivery_proof_not_established');
 }
 for(const {r,row} of rows(input,'Online Sales IG FB WhatsApp')){
  if(!/^BSU-\d+$/.test(text(r[0])))continue;
  const o=base(text(r[0]),text(r[0]),'manual','Online Sales IG FB WhatsApp',row);o.product=title(text(r[3]),text(r[3]));o.createdAt=dubaiDate(r[1]);o.total=number(r[9]);o.closed=text(r[14]).toLowerCase()==='yes';o.sourceStatus=text(r[12]);o.sourceDeliveryStatus=text(r[13]);o.channel=text(r[2]);o.sourcePaymentStatus=text(r[11]);o.sourcePaymentMethod=text(r[10]);o.quantity=number(r[5]);o.itemValue=number(r[7]);o.deliveryFee=number(r[8]);o.workshopId=text(r[17]);
  const status=o.sourceStatus.toLowerCase(),delivery=o.sourceDeliveryStatus.toLowerCase(),payment=o.sourcePaymentStatus.toLowerCase();
  o.status=delivery==='delivered'||status==='pod received'?'delivered':status.includes('handed')?'shipped':status.startsWith('ready')?'ready':status.startsWith('confirmed')?'approval':'hold';
  o.shipping=delivery==='delivered'?'delivered':delivery.includes('handed')?'shipped':status.startsWith('ready')?'ready':'not_ready';
  o.recordKind=!o.closed&&!status.startsWith('ready')?'lead':'order';
  o.payment=payment.includes('part paid')?'partial':payment==='paid'?'paid':payment.includes('cod')?'cod':payment.includes('pending')?'pending':'unknown';
  if(o.payment==='paid'&&o.total!==null){o.paid=o.total;o.paidBasis='derived_from_source_paid_status';}
  if(o.id==='BSU-0043'&&payment.includes('150')){o.paid=150;o.flags.push('payment_reference_not_seen');}
  if(o.total===null)o.flags.push('amount_not_in_source');
  if(o.total!==null&&o.itemValue!==null&&o.deliveryFee!==null&&Math.abs(o.total-o.itemValue-o.deliveryFee)>0.01)o.flags.push('unexplained_total_difference');
  if(status.includes('verification')||o.recordKind==='lead')o.flags.push('verification_required');
  orders.push(o);
 }
 for(const {r,row} of rows(input,'Workshop Orders',2)){
  if(!/^BS-\d{4}-\d+$/.test(text(r[0])))continue;
  const linked=orders.find(o=>o.workshopId===text(r[0]));
  const o=linked??base(text(r[0]),text(r[0]),'manual','Workshop Orders',row);
  o.workshopId=text(r[0]);o.workshopSource=ref('Workshop Orders',row);o.workshopCost=number(r[13]);o.previewApproved=/^y(?:es)?\b/i.test(text(r[16]));o.workshopStatus=text(r[17]);o.customerPrice=number(r[11]);o.deliveryFee=number(r[12]);o.material=/925/i.test(text(r[7]))?'silver925':/stainless/i.test(text(r[7]))?'plated_stainless':'other';o.materialDescription=text(r[7]);
  if(!linked){o.product=title(text(r[5]),text(r[5]));o.createdAt=dubaiDate(r[2]);o.total=o.customerPrice!==null&&o.deliveryFee!==null?o.customerPrice+o.deliveryFee:null;o.totalBasis='sum_of_recorded_item_and_delivery';o.sourceStatus=o.workshopStatus;o.due=dubaiDate(r[48])??dubaiDate(r[31]);o.shipping='not_ready';const s=o.sourceStatus.toLowerCase();o.status=s.includes('delivered')?'delivered':s.includes('cancel')?'cancelled':s.includes('ready')?'ready':o.previewApproved?'production':'approval';o.closed=['delivered','cancelled'].includes(o.status);o.payment='unknown';o.sourcePaymentMethod=text(r[25]);orders.push(o);}
  if(!o.previewApproved)o.flags.push('preview_approval_missing');
  if(o.workshopCost===null)o.flags.push('workshop_cost_unknown');
  if(o.due===null)o.flags.push('confirmed_delivery_date_missing');
 }
 for(const {r,row} of rows(input,'Delivery Log')){
  const o=orders.find(o=>o.id===text(r[0])||o.workshopId===text(r[0]));if(!o)continue;
  o.deliveryCardStatus=text(r[12]);o.courier=text(r[11]);o.deliverySource=ref('Delivery Log',row);o.amountToCollect=number(r[8]);o.deliveredAt=dubaiDate(r[15]);
  if(/block|waiting|confirm/i.test(o.deliveryCardStatus))o.flags.push('delivery_card_blocked');
  if(!text(r[16]))o.flags.push('delivery_proof_not_established');
 }
 const payments=rows(input,'Ziina_Payments').filter(({r})=>['Invoice','Withdrawal','Transfer'].includes(text(r[1]))).map(({r,row})=>({date:text(r[0]),type:text(r[1]),amount:number(r[2]),received:number(r[3]),fee:number(r[4]),waivedFee:number(r[5]),vat:number(r[6]),status:text(r[7]),transactionId:text(r[9]),invoice:text(r[10]),matchedOrder:text(r[13]),matchStatus:text(r[14]),currency:text(r[16])||'AED',sourceRef:ref('Ziina_Payments',row)}));
 const catalogue=rows(input,'Products and Stock').filter(({r})=>text(r[1])).map(({r,row})=>({id:text(r[1]),family:text(r[0]),name:title(text(r[3])||text(r[2]),text(r[2])),category:text(r[4]),material:text(r[5]),recorded:number(r[6]),sold:number(r[8]),remaining:number(r[10]),cost:number(r[12]),prices:{social:number(r[13]),noon:number(r[14]),shopify:number(r[15])},shopifyStatus:text(r[17]),shopifyInventory:number(r[18]),sourceStatus:text(r[23]),flags:text(r[24]),sourceRef:ref('Products and Stock',row)}));
 const tasks=rows(input,'SOP Action Tracker',3).filter(({r})=>/^\d+$/.test(text(r[0]))).map(({r,row})=>({id:'SOP-'+text(r[0]).padStart(2,'0'),title:title(text(r[1]),text(r[1])),brand:'style',orderId:'',status:/await|needs|prepared/i.test(text(r[2]))?'waiting':/^done$/i.test(text(r[2]))?'done':'progress',sourceStatus:text(r[2]),description:text(r[4]),priority:'normal',due:null,owner:'Zaian',evidence:evidence('SOP Action Tracker',row),sourceRef:ref('SOP Action Tracker',row)}));
 const decisions=rows(input,'SOP Open Decisions',3).filter(({r})=>/^\d+$/.test(text(r[0]))).map(({r,row})=>({id:'DEC-'+text(r[0]),title:text(r[1]),optionA:text(r[2]),optionB:text(r[3]),note:text(r[4]),answer:text(r[5]),sourceRef:ref('SOP Open Decisions',row)}));
 const templates=rows(input,'Templates',3).filter(({r})=>text(r[5])&&!/text not stored|see the file/i.test(text(r[5]))&&!/customer/i.test(text(r[2]))).map(({r,row})=>({id:'MASTER-TP-'+row,title:title(text(r[0]),text(r[0])),text:bi(text(r[5]),text(r[5])),category:/workshop/i.test(text(r[2]))?'workshop':'courier',sourceRef:ref('Templates',row),sourceStatus:text(r[3]),requiresReview:true}));
 const invoices=payments.filter(x=>x.type==='Invoice'),withdrawals=payments.filter(x=>x.type==='Withdrawal'),transfers=payments.filter(x=>x.type==='Transfer');
 const summary={source:{...source,mode:'read_only_snapshot'},counts:{noonOrders:groups.size,noonLines:rows(input,'noon Orders').filter(({r})=>text(r[0]).startsWith('NAEI')).length,socialOrders:orders.filter(o=>o.sourceRef.tab==='Online Sales IG FB WhatsApp').length,workshopRows:rows(input,'Workshop Orders',2).filter(({r})=>/^BS-\d{4}-\d+$/.test(text(r[0]))).length,shopifyTestOrders:rows(input,'Shopify Orders').filter(({r})=>/test/i.test(text(r[8]))).length,catalogue:catalogue.length,open:orders.filter(isOpen).length,openOrders:orders.filter(o=>isOpen(o)&&o.recordKind!=='lead').length,unknownTotals:orders.filter(o=>o.total===null).length,unverified:orders.filter(o=>o.recordKind==='lead'&&!o.closed).length,pendingSop:tasks.filter(t=>t.status!=='done').length,openDecisions:decisions.filter(d=>!d.answer).length,invoices:invoices.length,unmatchedInvoices:invoices.filter(x=>!x.matchedOrder).length},payments:{gross:invoices.reduce((n,x)=>n+(x.amount??0),0),received:invoices.reduce((n,x)=>n+(x.received??0),0),fees:invoices.reduce((n,x)=>n+(x.fee??0),0),withdrawals:withdrawals.reduce((n,x)=>n+(x.amount??0),0),transfers:transfers.reduce((n,x)=>n+(x.amount??0),0)},warnings:[{code:'stock_overlap',text:title('مخزون BSU ومخزون نون قد يتداخلان. لا تُجمع الأرقام.','BSU and Noon stocks may overlap. Do not add their totals.')},{code:'source_timezone',text:title('إعداد منطقة الماستر America/Los_Angeles. أعمدة الطلبات المكتوب عليها Dubai فُسرت بتوقيت دبي فقط.','Master timezone is America/Los_Angeles. Only date columns explicitly labeled Dubai are interpreted as Dubai time.')},{code:'test_excluded',text:title('طلب Shopify التجريبي مستبعد من طلبات التشغيل.','Shopify test order excluded from operational orders.')},{code:'pii_excluded',text:title('أسماء العملاء وأرقامهم وعناوينهم وبيانات النقش لم تُنسخ.','Customer names, contact details, addresses and engraving data were not copied.')}],policy:{externalActions:'draft_and_approve_only',contactStorage:'master_only',liveMeta:false}};
 const data={version:1,meta:{mode:'real',createdAt:source.fetchedAt,sourceSnapshot:summary.source,sourceCounts:summary.counts,integrations:{meta:false},currency:'AED',timezone:'Asia/Dubai'},orders,threads:[],tasks,drafts:[],templates,audit:[]};
 validateData(data);
 return {data,catalogue,payments,decisions,summary};
}
