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
