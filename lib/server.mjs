import {reviewInfo} from './memory.mjs';
import {library} from './library.mjs';
import http from 'node:http';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {base,config,state,read,update,packs} from './store.mjs';

export function page() {
  const take=name=>read(path.join(base,name));
  const engine=take('lib/engine.mjs').replace(/^export /gm,'');
  const data=JSON.stringify({packs}).replaceAll('<','\\u003c');
  return take('studio/page.html').replace('/*STYLE*/',()=>take('studio/style.css'))
    .replace('/*SCRIPT*/',()=>engine+'\nconst bootstrap='+data+';\n'+take('studio/studio.js'));
}

export async function serve(root) {
  const nonce=randomBytes(24).toString('hex');
  let origin;
  const server=http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    const send=(code,body,type='application/json')=>{
      res.writeHead(code,{'Content-Type':type+'; charset=utf-8'});
      res.end(type==='application/json'?JSON.stringify(body):body);
    };
    try {
      if('http://'+req.headers.host!==origin) return send(403,{error:'Loopback only'});
      if(req.url==='/'+nonce+'/' && req.method==='GET') return send(200,page(),'text/html');
      if(req.url!=='/'+nonce+'/api') return send(404,{error:'Missing route.'});
      if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')
        return send(403,{error:'Use the local review tab.'});
      let raw='';
      req.setEncoding('utf8');
      for await(const chunk of req) {
        raw+=chunk;
        if(raw.length>16000) return send(413,{error:'Request too large.'});
      }
      const action=JSON.parse(raw);
      if(!['state','approve','dismiss','undo','observe','library','confirm'].includes(action.type)) throw Error('Unsupported action');
      if(action.type!=='state' && !Number.isInteger(action.version)) throw Error('Refresh first.');
      const result=action.type==='state'?null:update(root,action);
      const {version,items,signals,concepts}=state(root);
      const cfg=config(root);
      send(200,{version,items:items.map(item=>({...item,review:reviewInfo(item)})),library:library().map(({id,title,when})=>({id,title,when})),watching:Object.keys(signals).length+(concepts?.length??0),targets:cfg.targets,global:!!cfg.global,result});
    } catch(error) {send(400,{error:error.message});}
  });
  await new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.listen(0,'127.0.0.1',resolve);
  });
  origin='http://127.0.0.1:'+server.address().port;
  return {server,url:origin+'/'+nonce+'/'};
}
