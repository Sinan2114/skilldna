import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {base,json,read,state,write} from '../lib/store.mjs';

function setup(t) {
  const tmp=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'dna profile ')));
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
  // On Windows the system temp directory can be inside a real user profile.
  // Keep hook discovery inside the fixture even if SkillDNA is already installed.
  const home=path.join(tmp,'user home');
  fs.mkdirSync(home);
  const [a,b]=['project A','project B'].map(name=>{
    const dir=path.join(home,name);
    fs.mkdirSync(dir);return dir;
  });
  const env={...process.env,USERPROFILE:home,HOME:home};
  delete env.CODEX_HOME;
  delete env.CLAUDE_CONFIG_DIR;
  const script=path.join(base,'bin/skilldna.mjs');
  const call=(cwd,args,input,bin=script)=>{
    const p=spawnSync(process.execPath,[bin,...args],{cwd,env,encoding:'utf8',input});
    assert.equal(p.status,0,p.stderr);
    assert.equal(p.stderr,'');
    return p.stdout?JSON.parse(p.stdout):null;
  };
  const cli=(...args)=>call(a,[...args,'--global','--json']);
  const event=(dir,prompt,session_id='s1')=>call(dir,['hook'],JSON.stringify({
    hook_event_name:'UserPromptSubmit',cwd:dir,prompt,session_id
  }),path.join(home,'.skilldna/app/bin/skilldna.mjs'));
  return {home,a,b,cli,event,call};
}
test('install once, approve in A and recall only the matching user skill in B',t=>{
  const {home,a,b,cli,event}=setup(t);
  const paths=['.claude/settings.json','.codex/hooks.json'].map(p=>path.join(home,p));
  const prior={hooks:{SessionStart:[{hooks:[{type:'command',command:'other'}]}]}};
  for(const file of paths) write(file,JSON.stringify(prior));
  write(path.join(home,'.gitignore'),'keep me');
  cli('init'); cli('init');
  assert(cli('doctor').targets.every(x=>x.installed));
  for(const file of paths) assert.equal(json(file).hooks.UserPromptSubmit.length,1);
  assert.equal(read(path.join(home,'.gitignore')),'keep me');
  event(a,'Bundan sonra oyunlarda Three.js kullan.');
  const [{id}]=cli('list');
  assert(!JSON.stringify(event(b,'Yeni bir oyun yap.')).includes(id));
  cli('approve',id);
  const response=event(b,'Yeni bir oyun yap.').hookSpecificOutput.additionalContext;
  assert(response.includes(id));
  assert(!response.includes('Three.js'));
  assert(!JSON.stringify(event(b,'Write a README.')).includes(id));
  assert.equal(event(b,'Sadece bu sefer oyunlarda Canvas kullan.'),null);
  for(const dir of ['.agents','.claude']) {
    const file=read(path.join(home,dir,'skills',id,'SKILL.md'));
    assert.match(file,/Three.js/);
    assert(!file.includes('in this project'));
  }
  for(const dir of [a,b]) assert.deepEqual(fs.readdirSync(dir),[]);
  cli('undo',id);
  assert(!JSON.stringify(event(b,'Yeni bir oyun yap.')).includes(id));
  cli('uninstall');
  for(const file of paths) assert.deepEqual(json(file),prior);
  assert.equal(event(a,'I prefer short answers.'),null);
});
test('similar corrections can accumulate across projects but scoped details stay out',t=>{
  const {home,a,b,cli,event}=setup(t);
  cli('init','codex');
  event(a,'Bu projede hep Three.js kullan.');
  event(a,'Always use local fixtures for this repo.');
  assert.equal(state(home).items.length,0);
  event(a,'Kamera çok titriyor.');
  event(b,'The camera is too shaky.','s2');
  const db=state(home);
  assert.equal(db.items.length,1);
  assert.match(db.items[0].draft.rule,/minimal shake/);
  assert(!JSON.stringify(db).includes('project A'));
  assert.equal(read(path.join(home,'.claude/settings.json')),null);
});
test('legacy project owns capture and only active versions import as drafts',t=>{
  const {home,a,b,cli,call,event}=setup(t);
  cli('init');
  const local=(...args)=>call(a,[...args,'--json']);
  local('init');
  const {id}=local('learn','Always use Three.js in games.');
  local('approve',id);
  local('lesson',id,'Never include this pending check.');
  local('learn','Always use short responses in replies.');
  assert.equal(event(a,'I prefer short answers.'),null);
  assert.equal(cli('list').length,0);
  const before=state(a);
  assert.equal(cli('import',a)[0].kind,'draft');
  assert.equal(cli('import',a)[0].kind,'existing');
  const result=state(home);
  assert.equal(result.items.length,1);
  assert.equal(result.items[0].active,undefined);
  assert.match(result.items[0].draft.rule,/Three.js/);
  assert(!JSON.stringify(result).includes('pending check'));
  assert.deepEqual(state(a),before);
  assert(!JSON.stringify(event(b,'Make a game.')).includes(result.items[0].id));
});

test('setup extends a profile without losing settings, drafts or active skills',t=>{
  const {home,a,call,cli}=setup(t);
  const settings=path.join(home,'.cursor/hooks.json');
  const original={version:1,hooks:{beforeSubmitPrompt:[{command:'preserve'}]}};
  write(settings,JSON.stringify(original));
  cli('setup','codex');
  const {id}=cli('learn','Always use Three.js for games.');
  cli('approve',id);
  cli('setup','all');
  cli('setup');
  assert.equal(cli('doctor').targets.length,4);
  assert(cli('doctor').targets.every(t=>t.installed));
  assert.equal(json(settings).hooks.beforeSubmitPrompt.length,2);
  assert(json(settings).hooks.beforeSubmitPrompt[1].command.endsWith(' hook cursor'));
  const script=path.join(home,'.skilldna/app/bin/skilldna.mjs');
  const cursor=(prompt,workspace_roots=[a])=>call(a,['hook','cursor'],JSON.stringify({
    hook_event_name:'beforeSubmitPrompt',conversation_id:'test',prompt,workspace_roots
  }),script);
  assert.deepEqual(cursor('The contact form submits twice again.'),{continue:true});
  const db=state(home);
  assert.equal(db.items.length,2);
  assert.match(db.items[0].draft.rule,/Submit the form/);
  assert.deepEqual(cursor('Always use npm for dependencies.',[a,home]),{continue:true});
  assert.deepEqual(state(home),db);
  const {id:lib}=call(a,['library','narrow-layouts','--json'],undefined,script);
  cli('approve',lib);
  for(const dir of ['.agents','.claude','.cursor','.copilot']) {
    assert.match(read(path.join(home,dir,'skills',id,'SKILL.md')),/Three.js/);
    assert.match(read(path.join(home,dir,'skills',lib,'SKILL.md')),/320/);
  }
  cli('uninstall');
  assert.deepEqual(json(settings),original);
  assert.deepEqual(cursor('Always use npm for dependencies.'),{continue:true});
});
test('two assistant-matched corrections can become a local draft across projects',t=>{
  const {cli,home,a,b,event}=setup(t);
  cli('setup');
  const code=(dir,prompt,session)=>event(dir,prompt,session).hookSpecificOutput.additionalContext.match(/session code ([0-9a-f]{24})/)[1];
  const one=code(a,'The source belongs beside the claim.','first-chat');
  const two=code(b,'Kaynağı ilgili cümlenin yanına koy.','second-chat');
  const notice=(session,rule)=>cli('notice','inline-citations','citing sources in reports',rule,'--session',session);
  assert.equal(notice(one,'Place citations by the claim.').kind,'watch');
  assert.equal(notice(one,'Put the source beside the claim.').kind,'watch');
  assert.deepEqual(cli('concepts'),['inline-citations']);
  assert(!JSON.stringify(state(home)).includes('claim'));
  assert(!JSON.stringify(state(home)).includes('first-chat'));
  assert.equal(notice(two,'Keep links next to each supported claim.').kind,'draft');
  assert.deepEqual(cli('concepts'),[]);
  const item=state(home).items[0];
  assert.equal(item.draft.count,2);
  assert.equal(item.active,undefined);
  cli('dismiss',item.id);
  assert.equal(notice(two,'Keep sources adjacent.').kind,'ignore');
  assert.throws(()=>notice('none','Keep sources adjacent.'));
  assert.throws(()=>notice(one,'Only in this project keep sources adjacent.'));
});
