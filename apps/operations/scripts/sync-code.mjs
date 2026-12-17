import {spawnSync} from 'node:child_process';
const run=args=>{const r=spawnSync('git',args,{encoding:'utf8'});if(r.status)throw new Error(r.stderr);return r.stdout.trim();};
if(run(['status','--porcelain']))throw new Error('Commit or stash your work before syncing.');
run(['pull','--ff-only']);console.log('Local source updated with fast-forward only. Workspace records are stored separately.');
