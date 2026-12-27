#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { randomUUID } from 'node:crypto';
import {base,config,home,state,update,pretty,packs} from '../lib/store.mjs';
import {classify, renderSkill} from '../lib/engine.mjs';
import {init,status,uninstall} from '../lib/install.mjs';
import {check} from '../lib/verify.mjs';
import {serve,page} from '../lib/server.mjs';
import {pathToFileURL} from 'node:url';

const usage=`SkillDNA 0.1.0   ·   Local project skills from your instructions

  skilldna demo                        Write an interactive offline playground
  skilldna init [claude|codex|both]     Install project hooks (default: both)
  skilldna review                      Open a local review server
  skilldna doctor                      Inspect configured hooks and skill counts
  skilldna learn "From now on, ..."    Capture a candidate manually
  skilldna probe "Just this once..."   Explain a decision without saving
  skilldna list                        List drafts and active skills
  skilldna show ID                     Print a proposed or active SKILL.md
  skilldna approve ID                  Activate a draft for installed hosts
  skilldna dismiss ID                  Discard and mute a draft
  skilldna undo ID                     Restore the previous version or retire
  skilldna uninstall                   Disconnect hooks, keep your work
  skilldna check                       Verify bundled language examples

Options: --dir PATH, --session NAME (learn), --json, --help, --version.
The hook is local. It reads submitted prompt text. Review before enabling.
Init writes to .skilldna, host settings and .gitignore in this project.`;

const local=path.basename(path.dirname(base.slice(0,-1)))==='.skilldna';
const project=path.resolve(base,'../..');
async function hook() {
  if(!local || !config(project).enabled) return;
  let raw='';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) {
    if (raw.length>1000000) continue;
    raw+=chunk;
  }
  if(raw.length>1000000) return;
  const event=JSON.parse(raw);
  if(event.hook_event_name!=='UserPromptSubmit'|| typeof event.prompt!=='string'||event.agent_id) return;
  if(event.cwd) {
    const relative=path.relative(project,path.resolve(event.cwd));
    if(relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative)) return;
  }
  if(classify(event.prompt,packs).kind==='ignore') return;
  update(project,{type:'observe',text:event.prompt,session:event.session_id});
}

async function main() {
  const {values,positionals:[cmd,arg,...rest]}=parseArgs({allowPositionals:true,options:{
    dir:{type:'string'},session:{type:'string'},json:{type:'boolean'},
    help:{type:'boolean',short:'h'},version:{type:'boolean',short:'v'}
  }});
  if(values.version) return console.log('0.1.0');
  if(!cmd||values.help) return console.log(usage);
  const out=(data,normal)=>console.log(values.json||!normal?pretty(data).trim():normal);
  const root=fs.realpathSync(values.dir ?? (local?project:process.cwd()));
  if(cmd==='check') return out(check());
  if(cmd==='probe') return out(classify([arg,...rest].join(' '),packs));
  if(cmd==='demo') {
    const file=path.join(root,'skilldna-demo.html');
    const content=page();
    if(fs.existsSync(file) && fs.readFileSync(file,'utf8')!==content) throw Error('skilldna-demo.html already exists. Use another --dir.');
    fs.writeFileSync(file,content);
    return out({file},'Open this local file in a browser:\n'+pathToFileURL(file).href);
  }
  if(cmd==='init') {
    if(rest.length) throw Error('Choose one of claude, codex or both.');
    const targets=!arg||arg==='both'?['claude','codex']:[arg];
    const command=init(root,targets);
    return out({targets,command},'Installed in '+root+'\n'+command+
      '\nRestart your host, review the hook and trust it if you agree. In Codex use /hooks.'+
      '\nReview drafts: node .skilldna/app/bin/skilldna.mjs review');
  }
  if(!fs.existsSync(path.join(home(root),'config.json'))) throw Error('Not initialized. Run skilldna init in the project root.');
  if(cmd==='uninstall') {
    uninstall(root);
    return out({enabled:false},'Hooks disconnected. Active skills, data and ignore entries kept.');
  }
  if(cmd==='doctor') return out(status(root));
  if(cmd==='review') {
    const {url}=await serve(root);
    console.log('Open this private review URL in your browser. Stop with Ctrl+C.\n'+url);
    return;
  }
  if(cmd==='list') {
    const items=state(root).items.map(x=>({id:x.id,title:x.title,draft:!!x.draft,active:!!x.active}));
    return out(items,items.map(x=>x.id+'   '+(x.draft?(x.active?'revision':'draft'):'active')+'   '+x.title).join('\n')||'No skills yet.');
  }
  if(cmd==='show') {
    const item=state(root).items.find(x=>x.id===arg);
    if(!item) throw Error('Unknown id. Run list.');
    return out(item,renderSkill(item.id,item.draft??item.active));
  }
  if(cmd==='learn') {
    if(!arg) throw Error('Supply a quoted instruction.');
    return out(update(root,{type:'observe',text:[arg,...rest].join(' '),session:values.session??randomUUID()}));
  }
  if(['approve','dismiss','undo'].includes(cmd)) return out(update(root,{type:cmd,id:arg}));
  throw Error('Unknown command. Try --help.');
}

// A learning error must never prevent the original prompt reaching the host.
if(process.argv[2]==='hook') {
  try {await hook();}
  catch {console.error('SkillDNA skipped a prompt. Check the project with doctor.');}
} else {
  try {await main();}
  catch(error) {console.error('SkillDNA: '+error.message);process.exitCode=1;}
}
