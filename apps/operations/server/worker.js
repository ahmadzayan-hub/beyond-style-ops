import {assets} from '../.runtime/assets.js';
import {api} from './api.js';
const csp="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'";
export default {async fetch(request,env){
 const response=await api(request,env);if(response)return response;
 const url=new URL(request.url);if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
 const asset=assets[url.pathname==='/'?'/index.html':url.pathname];if(!asset)return new Response('Not found',{status:404});
 const bytes=Uint8Array.from(atob(asset.data),x=>x.charCodeAt(0));
 return new Response(request.method==='HEAD'?null:bytes,{headers:{'content-type':asset.type,'content-security-policy':csp,'x-content-type-options':'nosniff','referrer-policy':'same-origin','permissions-policy':'camera=(), microphone=(), geolocation=()','cache-control':url.pathname.startsWith('/assets/')?'private, max-age=31536000, immutable':'private, no-cache'}});
}};
