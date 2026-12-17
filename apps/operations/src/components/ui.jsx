import React,{useEffect,useRef} from 'react';
import {useApp} from '../store.jsx';
import {paths} from '../lib/icons.js';
import {labels,channelNames} from '../lib/labels.js';
const extra={folder:'M3 7V4h6l3 3h9v13H3z',spark:'m12 3 2.6 6.4L21 12l-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6z',more:'M5 12h.01 M12 12h.01 M19 12h.01',back:'m15 5-7 7 7 7'};
export function Icon({name,size=22,...props}){return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}><path d={paths[name]??extra[name]??paths.box}/></svg>;}
export function Badge({value,children}){const{txt}=useApp();return <span className={`badge ${value}`}>{children??txt(labels[value]??value)}</span>;}
export function Channel({value}){const{txt}=useApp();return <span className={`channel ${value}`}><Icon name={{courier:'truck',workshop:'tool',email:'mail'}[value]??value} size={16}/>{txt(channelNames[value]??value)}</span>;}
export function Money({value}){const{lang,t}=useApp();return <span className="money"><bdi>{new Intl.NumberFormat(lang==='ar'?'ar-AE':'en-AE',{maximumFractionDigits:2}).format(value)}</bdi> <small>{t('د.إ','AED')}</small></span>;}
export function DateTime({value,time=true}){const{lang}=useApp();return <bdi>{new Intl.DateTimeFormat(lang==='ar'?'ar-AE':'en-GB',{timeZone:'Asia/Dubai',day:'numeric',month:'short',...(time?{hour:'2-digit',minute:'2-digit'}:{})}).format(new Date(value))}</bdi>;}
export function Due({value}){const{t}=useApp();const late=Date.parse(value)<Date.now();return <span className={`due ${late?'late':''}`}><Icon name="clock" size={15}/>{late&&t('متأخر · ','Overdue · ')}<DateTime value={value}/></span>;}
export function Evidence({value}){const{txt,t}=useApp();return <div className="evidence"><Badge value={value.status}/><span>{txt(value.source)}</span><span>{t('بتاريخ','As of')} <DateTime value={value.asOf} time={false}/></span></div>;}
export function Button({children,icon,kind='',className='',...props}){return <button className={`button ${kind} ${className}`} {...props}>{icon&&<Icon name={icon} size={19}/>}<span>{children}</span></button>;}
export function Empty({children}){const{t}=useApp();return <div className="empty"><Icon name="check" size={30}/><strong>{children??t('لا توجد نتائج مطابقة','No matching records')}</strong><span>{t('جرّب تغيير البحث أو التصفية.','Try changing your search or filters.')}</span></div>;}
export function Section({title,description,action,children,className=''}){return <section className={`panel ${className}`}><div className="section-heading"><div><h2>{title}</h2>{description&&<p>{description}</p>}</div>{action}</div>{children}</section>;}
export function PageHeading({title,description,action}){return <div className="page-heading"><div><h1>{title}</h1>{description&&<p>{description}</p>}</div>{action}</div>;}
export function Field({label,children,full=false,hint}){return <label className={`field ${full?'full':''}`}><span>{label}</span>{children}{hint&&<small>{hint}</small>}</label>;}
export function Select({values,all=false,allLabel, ...props}){const{t,txt}=useApp();return <select {...props}>{all&&<option value="all">{allLabel??t('الكل','All')}</option>}{values.map(v=><option key={typeof v==='string'?v:v.value} value={typeof v==='string'?v:v.value}>{txt(typeof v==='string'?(labels[v]??channelNames[v]??v):v.label)}</option>)}</select>;}
export function Modal({title,onClose,children}){
 const{t}=useApp();const ref=useRef(null);
 useEffect(()=>{const dialog=ref.current;dialog.showModal();const onCancel=e=>{e.preventDefault();onClose();};dialog.addEventListener('cancel',onCancel);const previous=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{dialog.removeEventListener('cancel',onCancel);document.body.style.overflow=previous;};},[]);
 return <dialog ref={ref} className="sheet" aria-labelledby="sheet-title" onClick={e=>{if(e.target===e.currentTarget)onClose();}}><div className="sheet-header"><div className="sheet-handle"/><h2 id="sheet-title">{title}</h2><button className="icon-button" onClick={onClose} aria-label={t('إغلاق','Close')}><Icon name="close"/></button></div><div className="sheet-content">{children}</div></dialog>;
}
