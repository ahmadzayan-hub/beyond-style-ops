import {build} from 'esbuild';
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
await build({entryPoints:['src/main.jsx'],bundle:true,write:false,loader:{'.ttf':'dataurl','.css':'text'},external:['react','react-dom/client'],logLevel:'warning'});
for(const directory of ['server','scripts'])for(const name of readdirSync(directory).filter(n=>/\.(js|mjs)$/.test(n))){const result=spawnSync(process.execPath,['--check',join(directory,name)],{encoding:'utf8'});if(result.status){process.stderr.write(result.stderr);process.exit(1);}}
console.log('React JSX and server syntax checks passed.');
