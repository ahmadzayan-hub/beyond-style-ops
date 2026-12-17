import React,{createContext,useContext,useEffect,useState,useRef,useCallback} from 'react';
import {createSeed} from './lib/data.js';
import {validateData,localText,byBrand,matches} from './lib/core.js';
import {request,mutationHeaders,cacheRead,cacheWrite} from './lib/client.js';
const Context=createContext(null);
export const useApp=()=>useContext(Context);
export function Provider({children}){
 const [data,setData]=useState(()=>{try{return validateData(cacheRead()??createSeed());}catch{return createSeed();}});
 const ref=useRef(data),revision=useRef(0),queue=useRef(Promise.resolve()),busyRef=useRef(false);
 const [lang,setLanguage]=useState(()=>{try{return localStorage.getItem('beyond_language')==='en'?'en':'ar';}catch{return 'ar';}});
 const [brand,setBrand]=useState('all'),[query,setQuery]=useState(''),[view,setView]=useState('overview'),[connection,setConnection]=useState('loading'),[runtime,setRuntime]=useState(null),[busy,setBusy]=useState(false),[toast,setToast]=useState('');
 const t=(ar,en)=>lang==='ar'?ar:en,txt=value=>localText(value,lang);
 const accept=useCallback(result=>{if(!result.data)return;ref.current=result.data;revision.current=result.revision;setData(result.data);cacheWrite(result.data);},[]);
 const refresh=useCallback(async()=>{if(busyRef.current)return;try{const [result,health]=await Promise.all([request('/api/workspace'),request('/api/health')]);if(result.data){if(result.revision!==revision.current)accept(result);setConnection('connected');}else setConnection('empty');setRuntime(health);}catch{setConnection('offline');}},[accept]);
 useEffect(()=>{refresh();const timer=setInterval(refresh,20000);const online=()=>refresh();window.addEventListener('online',online);return()=>{clearInterval(timer);window.removeEventListener('online',online);};},[refresh]);
 useEffect(()=>{document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';document.title=lang==='ar'?'بيوند | لوحة التشغيل':'Beyond | Operations';try{localStorage.setItem('beyond_language',lang);}catch{}},[lang]);
 useEffect(()=>{if(toast){const id=setTimeout(()=>setToast(''),6000);return()=>clearTimeout(id);}},[toast]);
 function go(next){setQuery('');setView(next);window.scrollTo({top:0,behavior:'instant'});}
 const errorText=e=>e.status===409?t('حدث تعديل من جهاز آخر. حُفظت مدخلات النموذج، حدّث السجل وراجعها قبل المحاولة.','Another device changed this record. Your form input is preserved. Refresh and review before retrying.'):e.message==='operation_id_reused'?t('هذا الطلب مختلف عن المحاولة السابقة. راجع السجل.','This request differs from the previous attempt. Review the record.'):t('تعذر الحفظ. تحقق من الاتصال والقيم المدخلة.','Could not save. Check the connection and entered values.');
 function commit(update,{path='/api/workspace',body=null,initialize=false}={}){
  const task=async()=>{
   if(!initialize&&connection!=='connected')throw new Error('offline');
   busyRef.current=true;setBusy(true);
   try{let candidate=structuredClone(ref.current);if(update)update(candidate);if(!body)validateData(candidate);const result=await request(path,{method:path==='/api/workspace'?'PUT':'POST',headers:mutationHeaders(revision.current),body:JSON.stringify(body??{data:candidate})});accept(result);setConnection('connected');return result;}
   catch(e){if(e.status===409){busyRef.current=false;await refresh();}setToast(errorText(e));throw e;}
   finally{busyRef.current=false;setBusy(false);}
  };
  const next=queue.current.then(task,task);queue.current=next.catch(()=>{});return next;
 }
 const rows=items=>byBrand(items,brand).filter(x=>matches(x,query));
 const value={data,lang,setLanguage,brand,setBrand,query,setQuery,view,go,t,txt,connection,runtime,busy,commit,refresh,notify:setToast,rows,revision:revision.current};
 return <Context.Provider value={value}>{children}{toast&&<div className="toast" role="status"><span>{toast}</span><button aria-label={t('إغلاق التنبيه','Dismiss notification')} onClick={()=>setToast('')}>×</button></div>}</Context.Provider>;
}
