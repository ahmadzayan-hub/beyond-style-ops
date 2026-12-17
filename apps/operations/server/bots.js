import {bi} from '../src/lib/data.js';
import {isOpen,isOverdue,saveDraft} from '../src/lib/core.js';
export const BOT_IDS=['followup','quality','payments'];
export function planBot(data,bot,language='ar',now=new Date()){
 if(!BOT_IDS.includes(bot))throw new Error('unknown_bot');
 const plans=[];
 const add=(order,code,ar,en,reasonAr,reasonEn,channel='workshop')=>plans.push({id:bot+'-'+order.id+'-'+code,orderId:order.id,brand:order.brand,channel,type:'message',title:bi(`متابعة الطلب ${order.externalId}`,`Follow-up · ${order.externalId}`),recipient:bi(channel==='courier'?'فريق التوصيل':channel==='workshop'?'الفريق الداخلي':'صاحب المنصة',channel==='courier'?'Delivery team':channel==='workshop'?'Internal team':'Workspace owner'),text:language==='ar'?ar:en,language,reason:bi(reasonAr,reasonEn),sourceRef:(code==='delivery'?order.deliverySource:code==='preview'?order.workshopSource:null)??order.sourceRef??null,code});
 for(const o of data.orders.filter(isOpen)){
  if(bot==='followup'){
   if(o.platform==='noon'&&isOverdue(o,now))add(o,'shipby',`يرجى التحقق من حالة طلب نون ${o.externalId}. تجاوز موعد الشحن المسجل، ولا توجد لدينا إفادة شحن مؤكدة. نحتاج تحديثًا موثقًا قبل اتخاذ إجراء.`,`Please verify Noon order ${o.externalId}. Its recorded ship-by date has passed and there is no confirmed dispatch update. Provide a documented status before any action.`, 'موعد الشحن في الماستر مضى والطلب ما زال مفتوحًا.','The master ship-by date is past and the order remains open.','email');
   if(o.flags?.includes('preview_approval_missing'))add(o,'preview',`يرجى تجهيز معاينة الطلب ${o.externalId} ومراجعة المواصفات. يبدأ التصنيع بعد توثيق موافقة العميل على المعاينة فقط.`,`Please prepare the preview for order ${o.externalId} and check the specifications. Start production only after the customer's preview approval is documented.`, 'موافقة المعاينة غير مسجلة. هذا طلب تجهيز مسودة متابعة، وليس أمر تصنيع.','Preview approval is not recorded. This drafts a follow-up, not a production instruction.');
   if(o.flags?.includes('delivery_card_blocked'))add(o,'delivery',`يرجى مراجعة بطاقة توصيل الطلب ${o.externalId} وتحديد البيانات الناقصة. لا يتم الحجز أو التحصيل قبل اعتماد التفاصيل والمبلغ.`,`Please review the delivery card for order ${o.externalId} and identify missing details. No booking or collection before the details and amount are approved.`, 'بطاقة التوصيل في المصدر محجوبة أو تنتظر تأكيدًا.','The source delivery card is blocked or awaiting confirmation.','courier');
  }
  if(bot==='quality'&&(o.flags?.includes('unexplained_total_difference')||o.flags?.includes('workshop_cost_unknown')||o.total===null)){
   const issues=[];if(o.flags?.includes('unexplained_total_difference'))issues.push(language==='ar'?'الإجمالي لا يطابق سعر القطعة ورسوم التوصيل المسجلة':'the total does not match the recorded item and delivery amounts');if(o.flags?.includes('workshop_cost_unknown'))issues.push(language==='ar'?'تكلفة الورشة غير مسجلة':'workshop cost is not recorded');if(o.total===null)issues.push(language==='ar'?'إجمالي الطلب غير مسجل':'order total is not recorded');
   add(o,'missing',`مراجعة بيانات الطلب ${o.externalId}: ${issues.join('؛ ')}. يرجى الرجوع إلى المصدر وتوثيق القيمة الصحيحة قبل أي التزام.`,`Review order ${o.externalId}: ${issues.join('; ')}. Verify and record the correct values at source before any commitment.`, 'القيمة الناقصة تظل غير معلومة؛ لم نفترض صفرًا أو سعرًا جديدًا.','Missing values remain unknown; no zero or new price is assumed.','email');
  }
  if(bot==='payments'&&(o.payment==='partial'||o.flags?.includes('payment_reference_not_seen')||o.flags?.includes('unexplained_total_difference'))){
   add(o,'reconcile',`يرجى مطابقة دفعة الطلب ${o.externalId} مع مرجع الدفع الفعلي وتأكيد المتبقي، إن وجد. لا يتم تغيير السعر أو تسجيل دفعة جديدة أو طلب تحصيل قبل المراجعة.`,`Please reconcile order ${o.externalId} against the actual payment reference and confirm any remaining balance. Do not change the price, record a new payment or request collection before review.`, 'المطابقة أو مرجع الدفع يحتاج تحققًا.','Reconciliation or the payment reference needs verification.','email');
  }
 }
 return plans.slice(0,80);
}
export function applyBotPlan(data,plan){
 const created=[];
 for(const p of plan){const exists=data.drafts.find(d=>d.botKey===p.id&&d.text===p.text);if(exists)continue;const draft=saveDraft(data,{brand:p.brand,orderId:p.orderId,threadId:'',recipient:p.recipient,channel:p.channel,type:p.type,title:p.title,text:p.text,language:p.language,botKey:p.id,botReason:p.reason,sourceRef:p.sourceRef});created.push(draft.id);}
 return created;
}
