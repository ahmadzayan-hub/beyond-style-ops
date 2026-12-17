import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdirSync,readdirSync,writeFileSync,existsSync,createReadStream,unlinkSync} from 'node:fs';
import {join} from 'node:path';
import {Readable} from 'node:stream';
export function localEnvironment(root){
 mkdirSync(join(root,'.runtime/files'),{recursive:true});
 const sqlite=new DatabaseSync(join(root,'.runtime/workspace.sqlite'));
 sqlite.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS local_migrations(name TEXT PRIMARY KEY)');
 for(const name of readdirSync(join(root,'drizzle')).filter(n=>n.endsWith('.sql')).sort())if(!sqlite.prepare('SELECT name FROM local_migrations WHERE name=?').get(name)){sqlite.exec('BEGIN');try{sqlite.exec(readFileSync(join(root,'drizzle',name),'utf8'));sqlite.prepare('INSERT INTO local_migrations VALUES(?)').run(name);sqlite.exec('COMMIT');}catch(e){sqlite.exec('ROLLBACK');throw e;}}
 const statement=(sql,args=[])=>({bind:(...values)=>statement(sql,values),first:async()=>sqlite.prepare(sql).get(...args)??null,all:async()=>({results:sqlite.prepare(sql).all(...args)}),run:async()=>({meta:sqlite.prepare(sql).run(...args)}),_sql:sql,_args:args});
 const DB={prepare:statement,batch:async list=>{sqlite.exec('BEGIN');try{const results=list.map(s=>({meta:sqlite.prepare(s._sql).run(...s._args)}));sqlite.exec('COMMIT');return results;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
 const location=id=>{if(!/^[\w-]+$/.test(id))throw new Error('invalid_file_id');return join(root,'.runtime/files',id);};
 return {DB,LOCAL:true,close:()=>sqlite.close(),BUCKET:{put:async(id,b)=>writeFileSync(location(id),b),get:async id=>existsSync(location(id))?{body:Readable.toWeb(createReadStream(location(id)))}:null,delete:async id=>{if(existsSync(location(id)))unlinkSync(location(id));}}};
}
