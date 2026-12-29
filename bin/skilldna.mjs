#!/usr/bin/env node
import {library} from '../lib/library.mjs';
import {reviewInfo} from '../lib/memory.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { randomUUID } from 'node:crypto';
import {base,digest,config,home,state,update,pretty,packs} from '../lib/store.mjs';
import {classify, renderSkill, correctionHint} from '../lib/engine.mjs';
import {projectOwnsHook,specific,recall} from '../lib/profile.mjs';
import {init,status,uninstall,userRoot} from '../lib/install.mjs';
import {check} from '../lib/verify.mjs';
import {serve} from '../lib/server.mjs';
import {autoFeedback,reflection,skipLearning} from '../lib/auto.mjs';


const usage=`SkillDNA 0.5.0   ·   Local project skills from your instructions

  skilldna setup [all|cursor|copilot|claude|codex]   Install or upgrade for all projects
  skilldna library [name]              Browse or queue a bundled skill for review
  skilldna reflect SCOPE ACTION EXPECTED   Draft a verified regression check
  skilldna concepts                    List anonymous topics awaiting a second session
  skilldna notice LABEL SCOPE RULE --session CODE    Group a correction with the current assistant
  skilldna confirm ID                  Mark a reviewed active skill as current
  skilldna init --global               Alias for setup (Claude Code + Codex)
  skilldna import PATH --global        Queue approved project skills for user review
  skilldna init [claude|codex|both] [--auto]    Install project hooks (default: both)
  --auto                              Draft lessons from ordinary feedback too
  skilldna studio                      Review your global skills and library
  skilldna review                      Open a local review server
  skilldna doctor                      Inspect configured hooks and skill counts
  skilldna learn "From now on, ..."    Capture a candidate manually
  skilldna probe "Just this once..."   Explain a decision without saving
  skilldna lesson ID "Check ..."       Append a lesson to a draft for review
  skilldna list                        List drafts and active skills
  skilldna show ID                     Print a proposed or active SKILL.md
  skilldna approve ID                  Activate a draft for installed hosts
  skilldna dismiss ID                  Discard and mute a draft
  skilldna undo ID                     Restore the previous version or retire
  skilldna uninstall                   Disconnect hooks, keep your work
  skilldna check                       Verify bundled language examples

Options: --global (user profile), --dir PATH, --session NAME (learn), --json, --help, --version.
The hook is local. It reads submitted prompt text. Review before enabling.
Global mode writes to your home directory. Project mode also updates .gitignore.`;

const local=path.basename(path.dirname(base.slice(0,-1)))==='.skilldna';
const project=path.resolve(base,'../..');
async function hook() {
  if(!local) return;
  const cfg=config(project);
  if(!cfg.enabled) return;
  let raw='';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) {
    if (raw.length>1000000) continue;
    raw+=chunk;
  }
  if(raw.length>1000000) return;
  const event=JSON.parse(raw);
  if(typeof event.prompt!=='string'||event.agent_id) return;
  const cursor=event.hook_event_name==='beforeSubmitPrompt';
  if(cursor) {
    if(!cfg.targets.includes('cursor') || !Array.isArray(event.workspace_roots) || event.workspace_roots.length!==1) return;
    event.cwd=event.workspace_roots[0];
    event.session_id=event.conversation_id;
  } else if(event.hook_event_name!=='UserPromptSubmit') return;
  if(cfg.global) {
    if(project!==userRoot() || projectOwnsHook(event.cwd,project) || specific(event.prompt)) return;
  } else if(event.cwd) {
    const relative=path.relative(project,path.resolve(event.cwd));
    if(relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative)) return;
  }
  if(skipLearning(event.prompt)) return;
  const auto=cfg.auto===true;
  const feedback=auto && autoFeedback(event.prompt,packs);
  if(auto && !feedback) return;
  const signal=classify(event.prompt,packs);
  const outcome=(feedback?.topic || signal.kind!=='ignore')
    ? update(project,{type:feedback?.topic?'feedback':'observe',text:event.prompt,session:event.session_id})
    : null;
  // This constant is a hint to the current assistant. The detector cannot
  // infer the user's intended fix from a complaint on its own.
  if(cursor) return;
  const hints=[];
  if(cfg.global) hints.push(recall(state(project),event.prompt));
  if(feedback?.reflect && signal.kind!=='explicit' && (!outcome || outcome.kind==='watch')) {
    hints.push(reflection);
    if(typeof event.session_id==='string' && event.session_id)
      hints.push('For a portable correction outside built-in topics use skilldna notice with session code '+digest('session '+event.session_id).slice(0,24)+'.');
    if(cfg.global) hints.push('Use the user-level SkillDNA runtime in your home directory. Only draft portable preferences. Omit names, paths, code, project details and private data.');
  } else if(!auto && signal.kind!=='explicit' && correctionHint(event.prompt,packs)) {
    const additionalContext='SkillDNA: A possible recurring correction or preference was detected. Address the user task first. If the user clearly wants the lesson remembered, use the skilldna skill to propose one scoped draft based on the visible conversation. Otherwise, only suggest a concise check when useful. Do not infer a lasting rule from an isolated problem. Never auto-approve.';
    hints.push(additionalContext);
  }
  const additionalContext=hints.filter(Boolean).join(' ');
  if(additionalContext) console.log(JSON.stringify({hookSpecificOutput:{hookEventName:'UserPromptSubmit',additionalContext}}));
}

async function main() {
  const {values,positionals:[cmd,arg,...rest]}=parseArgs({allowPositionals:true,options:{
    global:{type:'boolean',short:'g'},dir:{type:'string'},session:{type:'string'},json:{type:'boolean'},auto:{type:'boolean'},
    help:{type:'boolean',short:'h'},version:{type:'boolean',short:'v'}
  }});
  if(values.version) return console.log('0.5.0');
  if(!cmd||values.help) return console.log(usage);
  const out=(data,normal)=>console.log(values.json||!normal?pretty(data).trim():normal);
  if(cmd==='setup'||cmd==='studio') values.global=true;
  if(values.global && values.dir) throw Error('Choose --global or --dir.');
  const root=values.global?userRoot():fs.realpathSync(values.dir ?? (local?project:process.cwd()));
  if(cmd==='check') return out(check());
  if(cmd==='probe') return out(classify([arg,...rest].join(' '),packs));
  if(cmd==='library' && !arg) {
    const entries=library().map(({id,title,when})=>({id,title,when}));
    return out(entries,entries.map(x=>x.id+'   '+x.title).join('\n'));
  }
  if(cmd==='init'||cmd==='setup') {
    if(rest.length) throw Error('Choose a single setup option.');
    const prior=values.global && fs.existsSync(path.join(home(root),'config.json'))?config(root).targets:[];
    const selected=arg==='all'?['claude','codex','cursor','copilot']:
      !arg && prior.length?prior:!arg||arg==='both'?['claude','codex']:[arg];
    const targets=[...new Set([...prior,...selected])];
    const global=!!values.global;
    const auto=global || values.auto===true;
    const command=init(root,targets,auto,global);
    return out({targets,command,auto,global},'Installed for '+targets.join(', ')+' in '+root+
      (targets.every(t=>t==='copilot')?'\nCopilot uses skills only.':auto?'\nAuto drafts enabled. The assistant may save lessons locally for review.':'')+
      '\nRestart your assistant. Review installed hooks before trusting them. In Codex use /hooks.'+
      '\nReview drafts: node '+(global?'"$HOME/.skilldna/app/bin/skilldna.mjs"':'.skilldna/app/bin/skilldna.mjs')+' review');
  }
  if(!fs.existsSync(path.join(home(root),'config.json'))) throw Error('Not initialized. Run skilldna init in the project root.');
  if(cmd==='library') return out(update(root,{type:'library',name:arg}));
  if(cmd==='concepts') return out((state(root).concepts??[]).map(x=>x.label));
  if(cmd==='notice') {
    if(!arg || rest.length!==2) throw Error('Usage: notice label "scope" "rule" --session CODE');
    return out(update(root,{type:'notice',label:arg,scope:rest[0],rule:rest[1],session:values.session}));
  }
  if(cmd==='reflect') {
    if(!arg || rest.length!==2) throw Error('Usage: reflect "scope or ID" "action" "expected result"');
    return out(update(root,{type:'reflect',scope:arg,exercise:rest[0],expect:rest[1]}));
  }
  if(cmd==='import') {
    if(!values.global || !arg || rest.length) throw Error('Usage: import PATH --global');
    const from=fs.realpathSync(arg);
    if(!fs.existsSync(path.join(home(from),'state.json'))) throw Error('No project state found.');
    return out(update(root,{type:'import',from}));
  }
  if(cmd==='uninstall') {
    uninstall(root);
    return out({enabled:false},'Hooks disconnected. Active skills, data and ignore entries kept.');
  }
  if(cmd==='doctor') return out(status(root));
  if(cmd==='review'||cmd==='studio') {
    const {url}=await serve(root);
    console.log('Open this private review URL in your browser. Stop with Ctrl+C.\n'+url);
    return;
  }
  if(cmd==='list') {
    const items=state(root).items.map(x=>({id:x.id,title:x.title,draft:!!x.draft,active:!!x.active,...reviewInfo(x)}));
    return out(items,items.map(x=>x.id+'   '+(x.draft?(x.active?'revision':'draft'):'active')+'   '+x.title+(x.conflict?' [possible conflict]':x.reviewDue?' [review due]':'')).join('\n')||'No skills yet.');
  }
  if(cmd==='show') {
    const item=state(root).items.find(x=>x.id===arg);
    if(!item) throw Error('Unknown id. Run list.');
    return out(item,renderSkill(item.id,item.draft??item.active));
  }
  if(cmd==='lesson') {
    if(!arg || !rest.length) throw Error('Usage: lesson ID "A scoped instruction or check"');
    return out(update(root,{type:'lesson',id:arg,text:rest.join(' ')}));
  }
  if(cmd==='learn') {
    if(!arg) throw Error('Supply a quoted instruction.');
    return out(update(root,{type:'observe',text:[arg,...rest].join(' '),session:values.session??randomUUID()}));
  }
  if(['approve','dismiss','undo','confirm'].includes(cmd)) return out(update(root,{type:cmd,id:arg}));
  throw Error('Unknown command. Try --help.');
}

// A learning error must never prevent the original prompt reaching the host.
if(process.argv[2]==='hook') {
  try {await hook();}
  catch {console.error('SkillDNA skipped a prompt. Check the project with doctor.');}
  finally {if(process.argv[3]==='cursor') console.log(JSON.stringify({continue:true}));}
} else {
  try {await main();}
  catch(error) {console.error('SkillDNA: '+error.message);process.exitCode=1;}
}
