export const bi = (ar, en) => ({ ar, en });
export const channels = ['whatsapp', 'instagram', 'messenger', 'courier', 'workshop', 'email'];
export const orderStates = ['new', 'design', 'approval', 'production', 'ready', 'shipped', 'delivered', 'hold', 'cancelled', 'unverified'];
export const taskStates = ['todo', 'progress', 'waiting', 'done'];
export const paymentStates = ['paid', 'pending', 'partial', 'cod', 'unknown'];
export const shippingStates = ['not_ready', 'ready', 'shipped', 'delivered', 'exception', 'unknown'];
export const evidenceStates = ['confirmed', 'assumption', 'outdated'];
export const draftStates = ['draft', 'pending', 'approved', 'rejected'];

export function createSeed(now = new Date()) {
  const iso = (offset = 0) => new Date(now.getTime() + offset * 60000).toISOString();
  const evidence = (status = 'confirmed', source = bi('سجل تجريبي يدوي', 'Manual demo record')) => ({ status, source, asOf: iso(status === 'outdated' ? -43200 : -45) });
  const order = (id, externalId, brand, platform, customer, product, total, paid, status, payment, shipping, due, priority='normal', quality='confirmed') => ({ id, externalId, brand, platform, customer, product, material:brand==='style'?'plated_stainless':'packaging', total, paid, status, payment, shipping, due:iso(due), priority, owner:'Zaian', evidence:evidence(quality), notes:bi('طلب اصطناعي لشرح دورة العمل.', 'Synthetic order to demonstrate the workflow.'), createdAt:iso(-1800) });
  const orders = [
    order('BS-1048','#1048','style','shopify',bi('سارة أحمد','Sara Ahmed'),bi('قلادة اسم عربية · ذهبي','Arabic name necklace · Gold'),249,249,'approval','paid','not_ready',-35,'urgent'),
    order('BS-1047','#1047','style','shopify',bi('مريم علي','Mariam Ali'),bi('خاتم مفتوح · لونان','Open ring · Two tone'),275,0,'production','cod','not_ready',90,'high'),
    order('BC-0206','N-0206','connect','noon',bi('عمر خالد','Omar Khaled'),bi('علب هدايا · عبوة ١٠','Gift boxes · Pack of 10'),180,180,'shipped','paid','exception',-70,'urgent','assumption'),
    order('BS-1046','#1046','style','shopify',bi('نور حسن','Noor Hassan'),bi('سوار اسم مخصص','Personalised name bracelet'),199,99,'design','partial','not_ready',160,'normal','assumption'),
    order('BS-1045','N-1045','style','noon',bi('هند يوسف','Hind Youssef'),bi('سلسلة ستانلس مطلي','Plated stainless chain'),149,149,'ready','paid','ready',120,'high'),
    order('BC-0205','BC-0205','connect','manual',bi('أستوديو لين','Leen Studio'),bi('تغليف مخصص · ٥٠ علبة','Custom packaging · 50 boxes'),1250,0,'hold','pending','not_ready',1440,'normal','outdated'),
    order('BS-1044','#1044','style','shopify',bi('لينا سعيد','Lina Saeed'),bi('قلادة اسم إنجليزية','English name necklace'),249,249,'production','paid','not_ready',1440),
    order('BS-1043','N-1043','style','noon',bi('دانا سمير','Dana Samir'),bi('سوار مطلي · مقاس M','Plated bracelet · Size M'),129,129,'delivered','paid','delivered',-1440,'normal'),
    order('BC-0204','BC-0204','connect','manual',bi('دار الورد','Dar Al Ward'),bi('طلب علب هدايا','Gift packaging enquiry'),460,0,'new','pending','not_ready',2880,'normal','assumption'),
    order('BS-1042','#1042','style','shopify',bi('ريم عادل','Reem Adel'),bi('قلادة حروف','Initial necklace'),179,0,'cancelled','pending','not_ready',-2880,'normal')
  ];
  const thread = (id, brand, channel, name, orderId, subject, preview, due, priority, quality='confirmed', status='open') => ({ id, brand, channel, name, orderId, subject, preview, due:iso(due), priority, status, owner:'Zaian', evidence:evidence(quality), messages:[{id:id+'-m1',direction:'in',text:preview,at:iso(due<0?-100:-30)},{id:id+'-m0',direction:'note',text:bi('محادثة اصطناعية. لا يوجد اتصال بالحساب الأصلي.', 'Synthetic conversation. The original account is not connected.'),at:iso(-180)}] });
  const threads = [
    thread('TH-01','style','whatsapp',bi('سارة أحمد','Sara Ahmed'),'BS-1048',bi('اعتماد كتابة الاسم','Approve name spelling'),bi('ممكن أشوف شكل الاسم قبل التصنيع؟','Could I see the name design before production?'),-35,'urgent'),
    thread('TH-02','connect','courier',bi('فريق التوصيل','Delivery team'),'BC-0206',bi('عنوان يحتاج تأكيدًا','Address confirmation needed'),bi('العنوان غير مكتمل. نحتاج رقم المبنى قبل إعادة المحاولة.','The address is incomplete. We need the building number to retry delivery.'),-70,'urgent','assumption'),
    thread('TH-03','style','instagram',bi('نور حسن','Noor Hassan'),'BS-1046',bi('مقاس السوار','Bracelet sizing'),bi('هل المقاس يناسب معصم ١٦ سم؟','Will this fit a 16 cm wrist?'),25,'high','assumption'),
    thread('TH-04','style','workshop',bi('فريق الورشة','Workshop team'),'BS-1047',bi('مراجعة اتصال الحروف','Review letter connections'),bi('التجميع جاهز للمراجعة. ننتظر الاعتماد قبل مرحلة التشطيب.','Assembly is ready for review. Awaiting approval before finishing.'),90,'high'),
    thread('TH-05','style','messenger',bi('هند يوسف','Hind Youssef'),'BS-1045',bi('متابعة الشحنة','Shipment follow-up'),bi('هل تم تسليم طلبي لشركة التوصيل؟','Has my order been handed to the courier?'),120,'normal'),
    thread('TH-06','connect','email',bi('أستوديو لين','Leen Studio'),'BC-0205',bi('تحديث عرض التغليف','Packaging quote update'),bi('يرجى تأكيد مدة التنفيذ والأسعار الحالية للعرض.','Please confirm the current lead time and pricing for the quotation.'),1440,'normal','outdated'),
    thread('TH-07','connect','whatsapp',bi('دار الورد','Dar Al Ward'),'BC-0204',bi('استفسار طلب تجاري','Trade order enquiry'),bi('نحتاج مواصفات العلب والكميات المتاحة.','We need the box specifications and available quantities.'),300,'normal','assumption'),
    thread('TH-08','style','email',bi('دانا سمير','Dana Samir'),'BS-1043',bi('تأكيد الاستلام','Delivery confirmation'),bi('تم الاستلام، شكرًا لكم.','Received, thank you.'),-120,'normal','confirmed','resolved')
  ];
  const task = (id, title, brand, orderId, due, status, priority='normal') => ({id,title,brand,orderId,due:iso(due),status,priority,owner:'Zaian',evidence:evidence()});
  const tasks = [
    task('TK-01',bi('مراجعة تصميم اسم سارة','Review Sara’s name design'),'style','BS-1048',-35,'todo','urgent'),
    task('TK-02',bi('تأكيد عنوان إعادة التوصيل','Confirm the delivery retry address'),'connect','BC-0206',-70,'progress','urgent'),
    task('TK-03',bi('تأكيد مقاس السوار من الورشة','Confirm bracelet size with workshop'),'style','BS-1046',60,'waiting','high'),
    task('TK-04',bi('تجهيز استلام شركة التوصيل','Prepare courier collection'),'style','BS-1045',120,'todo','high'),
    task('TK-05',bi('تحديث عرض التغليف القديم','Refresh the old packaging quote'),'connect','BC-0205',1440,'todo'),
    task('TK-06',bi('مراجعة مطابقة الدفعة','Review payment reconciliation'),'style','BS-1044',180,'done'),
    task('TK-07',bi('توثيق تأكيد الاستلام','Record delivery confirmation'),'style','BS-1043',-60,'done')
  ];
  const templates = [
    {id:'TP-01',title:bi('استلام الطلب','Order received'),category:'customer',text:bi('أهلًا {name}، وصلنا طلبك {order}. نراجع التفاصيل وسنشاركك التحديث قريبًا.','Hi {name}, we’ve received order {order}. We’re reviewing the details and will share an update soon.')},
    {id:'TP-02',title:bi('اعتماد التصميم','Design approval'),category:'customer',text:bi('أهلًا {name}، يرجى مراجعة كتابة الاسم والتصميم للطلب {order}. يبدأ التصنيع بعد تأكيدك.','Hi {name}, please review the name spelling and design for order {order}. Production starts after your confirmation.')},
    {id:'TP-03',title:bi('تأكيد العنوان','Confirm address'),category:'customer',text:bi('أهلًا {name}، لتنسيق توصيل الطلب {order}، يرجى تأكيد رقم المبنى والعنوان ورقم التواصل.','Hi {name}, to arrange delivery for order {order}, please confirm your building number, full address and contact number.')},
    {id:'TP-04',title:bi('متابعة الورشة','Workshop follow-up'),category:'workshop',text:bi('يرجى تأكيد حالة الطلب {order} وموعد الجاهزية المتوقع. أي تغيير يحتاج اعتمادًا قبل التنفيذ.','Please confirm the status and expected ready date for order {order}. Any change requires approval before execution.')},
    {id:'TP-05',title:bi('متابعة التوصيل','Courier follow-up'),category:'courier',text:bi('يرجى تحديث حالة شحنة الطلب {order} وتأكيد موعد محاولة التسليم القادمة.','Please update shipment status for order {order} and confirm the next delivery attempt.')},
    {id:'TP-06',title:bi('تأكيد الدفع','Payment confirmation'),category:'customer',text:bi('أهلًا {name}، نراجع حالة دفعة الطلب {order}. سنؤكد الاستلام بعد المطابقة.','Hi {name}, we’re checking the payment for order {order}. We’ll confirm receipt after reconciliation.')}
  ];
  const drafts = [
    {id:'DR-01',brand:'style',threadId:'TH-01',orderId:'BS-1048',recipient:bi('سارة أحمد','Sara Ahmed'),channel:'whatsapp',type:'message',title:bi('طلب اعتماد تصميم الاسم','Request name design approval'),text:templates[1].text.ar.replace('{name}','سارة').replace('{order}','BS-1048'),language:'ar',status:'pending',revision:1,createdAt:iso(-35),updatedAt:iso(-35),decision:null},
    {id:'DR-02',brand:'connect',threadId:'TH-02',orderId:'BC-0206',recipient:bi('فريق التوصيل','Delivery team'),channel:'courier',type:'message',title:bi('متابعة إعادة التوصيل','Delivery retry follow-up'),text:'يرجى تعليق إعادة المحاولة للطلب BC-0206 حتى نؤكد العنوان الكامل مع العميل.',language:'ar',status:'pending',revision:1,createdAt:iso(-50),updatedAt:iso(-50),decision:null},
    {id:'DR-03',brand:'connect',threadId:'TH-06',orderId:'BC-0205',recipient:bi('أستوديو لين','Leen Studio'),channel:'email',type:'quote',title:bi('مسودة تحديث عرض التغليف','Packaging quote update draft'),text:'Please confirm the final specifications and quantities for BC-0205. We will share an updated quotation after review.',language:'en',status:'draft',revision:1,createdAt:iso(-20),updatedAt:iso(-20),decision:null}
  ];
  return {version:1,meta:{mode:'synthetic',createdAt:iso(),name:'Beyond Operations',timezone:'Asia/Dubai'},orders,threads,tasks,drafts,templates,audit:[
    {id:'AU-01',at:iso(-50),actor:'Zaian',action:'approval_requested',entity:'DR-02',detail:bi('أضيفت مسودة للمراجعة. لم يتم الإرسال.','Draft submitted for review. Nothing was sent.')},
    {id:'AU-02',at:iso(-35),actor:'Zaian',action:'approval_requested',entity:'DR-01',detail:bi('أضيفت مسودة للمراجعة. لم يتم الإرسال.','Draft submitted for review. Nothing was sent.')},
    {id:'AU-03',at:iso(-10),actor:'Demo',action:'demo_loaded',entity:'workspace',detail:bi('تم إنشاء سيناريو اصطناعي. كل القنوات غير متصلة.','Synthetic scenario created. All channels are disconnected.')}
  ]};
}
