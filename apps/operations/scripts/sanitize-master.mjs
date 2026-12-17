// Reads JSON from stdin, removes contact/engraving columns, emits a private runtime payload.
// Redirect only to ignored .runtime/ storage. Never commit the payload.
import {sanitizeMaster,normalizeMaster} from '../server/master.js';
let raw='';for await(const chunk of process.stdin){raw+=chunk;if(raw.length>2*1024*1024)throw new Error('snapshot_too_large');}
const input=sanitizeMaster(JSON.parse(raw));normalizeMaster(input);process.stdout.write(JSON.stringify(input));
