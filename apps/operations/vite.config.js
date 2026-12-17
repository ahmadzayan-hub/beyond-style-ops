import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {api} from './server/api.js';
import {localEnvironment} from './server/local.mjs';
import {Readable} from 'node:stream';
import {mobileQaPage} from './scripts/mobile-qa.mjs';
export default defineConfig({plugins:[react(),{name:'beyond-local-api',configureServer(server){const env=localEnvironment(process.cwd());server.middlewares.use(async(req,res,next)=>{if(req.url.startsWith('/__qa/mobile')){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(mobileQaPage(req.url));return;}if(!req.url.startsWith('/api/'))return next();try{const origin=req.headers.origin;const base=origin&&/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin)?origin:`http://${req.headers.host}`;const request=new Request(base+req.url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:Readable.toWeb(req),duplex:'half'}:{})});const response=await api(request,env);res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));}catch{res.writeHead(500,{'content-type':'application/json'});res.end('{"error":"local_runtime_error"}');}});}}],server:{strictPort:true},build:{outDir:'dist/client',target:'es2022',sourcemap:false}});
