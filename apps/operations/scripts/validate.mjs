import {readFileSync} from 'node:fs';
const worker=await import('data:text/javascript;base64,'+readFileSync('dist/server/index.js').toString('base64'));
if(typeof worker.default.fetch!=='function')throw new Error('Missing Worker fetch handler');
const response=await worker.default.fetch(new Request('https://beyond.test/'),{}),html=await response.text();
if(response.status!==200||!html.includes('id="root"')||!html.includes('/assets/'))throw new Error('Invalid React entry point');
for(const path of [...html.matchAll(/(?:src|href)="(\/assets\/[^\"]+)"/g)].map(m=>m[1])){const result=await worker.default.fetch(new Request('https://beyond.test'+path),{});if(result.status!==200)throw new Error('Missing asset '+path);}
if(!response.headers.get('content-security-policy')?.includes("connect-src 'self'"))throw new Error('CSP missing');
const logo=await worker.default.fetch(new Request('https://beyond.test/brand/beyond-style-logo.png'),{});
if(logo.status!==200||logo.headers.get('content-type')!=='image/png'||(await logo.arrayBuffer()).byteLength<100000)throw new Error('Original brand logo missing or invalid');
console.log('Production Worker and React entry assets validated.');
