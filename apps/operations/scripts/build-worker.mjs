import {build} from 'esbuild';
import {readFileSync,writeFileSync,readdirSync,mkdirSync,cpSync} from 'node:fs';
import {join,extname} from 'node:path';
const root=process.cwd(),assets={};
const types={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.ttf':'font/ttf','.woff':'font/woff','.json':'application/json','.webmanifest':'application/manifest+json','.txt':'text/plain; charset=utf-8'};
function visit(dir,prefix=''){for(const entry of readdirSync(dir,{withFileTypes:true})){const path=join(dir,entry.name),key=prefix+'/'+entry.name;if(entry.isDirectory())visit(path,key);else assets[key]={data:readFileSync(path).toString('base64'),type:types[extname(path)]??'application/octet-stream'};}}
visit(join(root,'dist/client'));mkdirSync(join(root,'.runtime'),{recursive:true});writeFileSync(join(root,'.runtime/assets.js'),'export const assets='+JSON.stringify(assets)+';');
await build({entryPoints:['server/worker.js'],outfile:'dist/server/index.js',bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true});
mkdirSync(join(root,'dist/.openai'),{recursive:true});cpSync(join(root,'.openai/hosting.json'),join(root,'dist/.openai/hosting.json'));cpSync(join(root,'drizzle'),join(root,'dist/drizzle'),{recursive:true});
console.log(`React + Vite production build: ${Object.keys(assets).length} embedded assets, D1 records and R2 uploads.`);
