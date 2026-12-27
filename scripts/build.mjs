import {writeFileSync,mkdirSync} from 'node:fs';
import {page} from '../lib/server.mjs';
const docs=new URL('../docs/',import.meta.url);
mkdirSync(docs,{recursive:true});
writeFileSync(new URL('index.html',docs),page());
