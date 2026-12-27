import { test } from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {init,uninstall,status} from '../lib/install.mjs';
import {state,read,update,json,write,base,guard,config} from '../lib/store.mjs';
import {serve,page} from '../lib/server.mjs';

const at=(r,f)=>path.join(r,f);
function workspace(t) {
  const r=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'skilldna fixture ')));
  t.after(()=>fs.rmSync(r,{recursive:true,force:true}));
  return r;
}
const both=['claude','codex'];
const text='From now on, check the source before writing a weekly report.';
const observe=(root,msg=text)=>update(root,{type:'observe',text:msg,session:'demo'});
const hook=(r,message,extra={})=>spawnSync(process.execPath,[at(r,'.skilldna/app/bin/skilldna.mjs'),'hook'],{
  cwd:r,encoding:'utf8',input:JSON.stringify({hook_event_name:'UserPromptSubmit',prompt:message,session_id:'test',cwd:r,...extra})
});

test('init is repeatable, respects unrelated settings, and disconnects',t=>{
  const r=workspace(t);
  const settings=at(r,'.claude/settings.local.json');
  const previous={model:'default',hooks:{UserPromptSubmit:[{hooks:[{type:'command',command:'existing'}]}]}};
  write(settings,JSON.stringify(previous));
  init(r,both);init(r,both);
  assert.equal(json(settings).hooks.UserPromptSubmit.length,2);
  assert(status(r).targets.every(x=>x.installed));
  assert.equal(config(r).targets.length,2);
  assert.match(read(at(r,'.agents/skills/skilldna/SKILL.md')),/name: skilldna/);
  uninstall(r);uninstall(r);
  assert.deepEqual(json(settings),previous);
  assert(!fs.existsSync(at(r,'.codex/hooks.json')));
  assert.equal(status(r).enabled,false);
  assert.equal(hook(r,text).status,0);
  assert.equal(state(r).items.length,0);
  init(r,both);
  assert(status(r).targets.every(x=>x.installed));
});
test('invalid configuration leaves both host settings untouched',t=>{
  const r=workspace(t);
  write(at(r,'.codex/hooks.json'),'{bad');
  assert.throws(()=>init(r,both));
  assert.equal(read(at(r,'.claude/settings.local.json')),null);
  assert.equal(read(at(r,'.codex/hooks.json')),'{bad');
});
test('ordinary decisions and skipped prompts do not emit assistant instructions',t=>{
  const r=workspace(t);init(r,both);
  for(const msg of ['Just this once, write a report.','Always use email a@example.com']){
    const p=hook(r,msg);
    assert.equal(p.status,0);assert.equal(p.stdout,'');assert.equal(p.stderr,'');
  }
  hook(r,text,{hook_event_name:'Stop'});hook(r,text,{cwd:path.dirname(r)});
  assert.equal(read(at(r,'.skilldna/state.json')),null);
  const good=hook(r,text);
  assert.equal(good.status,0);assert.equal(good.stdout,'');assert.equal(good.stderr,'');
  assert.equal(state(r).items.length,1);
});
test('review controls both agent paths, no activation without approval',t=>{
  const r=workspace(t);init(r,both);
  const {id}=observe(r);
  const draft=at(r,'.skilldna/drafts/'+id+'/SKILL.md');
  const a=at(r,'.claude/skills/'+id+'/SKILL.md'), b=at(r,'.agents/skills/'+id+'/SKILL.md');
  assert.ok(read(draft));assert.equal(read(a),null);assert.equal(read(b),null);
  update(r,{type:'approve',id,rule:'Review the sources.'});
  assert.equal(read(a),read(b));assert.match(read(a),/Review the sources/);assert.equal(read(draft),null);
  const old=read(a);
  assert.equal(observe(r,'Always include open questions in a weekly report.').kind,'revision');
  assert.equal(read(a),old);
  update(r,{type:'approve',id});
  assert.notEqual(read(b),old);
  update(r,{type:'undo',id});
  assert.equal(read(b),old);
  update(r,{type:'undo',id});
  assert.equal(read(a),null);assert.equal(read(b),null);
});
test('manual edits and stale requests do not destroy data',t=>{
  const r=workspace(t);init(r,both);
  const {id}=observe(r);
  assert.throws(()=>update(r,{type:'approve',id,version:0}),/Queue changed/);
  update(r,{type:'approve',id});
  const a=at(r,'.claude/skills/'+id+'/SKILL.md'), b=at(r,'.agents/skills/'+id+'/SKILL.md');
  const original=read(a);
  write(b,'manual edits');
  assert.throws(()=>update(r,{type:'undo',id}),/outside SkillDNA/);
  assert.equal(read(a),original);assert.equal(read(b),'manual edits');
  assert.throws(()=>guard(r,path.dirname(r)));
});
test('local review panel embeds its assets and has no demo mode',()=>{
  const content=page();
  assert(!content.includes('Reset demo'));
  assert.ok(content.includes('const bootstrap='));
  assert(!content.includes('/*SCRIPT*/'));
  assert.doesNotThrow(()=>new Function(content.split('<script>')[1].split('</script>')[0]));
});
test('review server accepts only local JSON posts on its private route',async t=>{
  const r=workspace(t);init(r,['codex']);const {id}=observe(r);
  const {server,url}=await serve(r);
  t.after(()=>server.close());
  const origin=new URL(url).origin;
  const post=(data,from=origin)=>fetch(url+'api',{method:'POST',headers:{'content-type':'application/json',origin:from},body:JSON.stringify(data)});
  assert.equal((await fetch(url)).status,200);
  assert.equal((await post({type:'state'},'https://example.org')).status,403);
  const db=await (await post({type:'state'})).json();
  assert.equal(db.items.length,1);
  const result=await post({type:'approve',version:db.version,id});
  assert.equal(result.status,200);
  assert.ok(read(at(r,'.agents/skills/'+id+'/SKILL.md')));
  assert.equal(read(at(r,'.claude/skills/'+id+'/SKILL.md')),null);
});
test('CLI bootstraps a project in a path with spaces',t=>{
  const r=workspace(t);
  const cli=(...args)=>spawnSync(process.execPath,[at(base,'bin/skilldna.mjs'),...args],{cwd:r,encoding:'utf8'});
  assert.equal(cli('init','codex').status,0);
  const result=JSON.parse(cli('learn',text).stdout);
  assert.equal(result.kind,'draft');
  assert.match(cli('show',result.id).stdout,/name: dna-/);
  assert.equal(cli('approve',result.id).status,0);
  assert.match(cli('list').stdout,/active/);
  assert.equal(cli('uninstall').status,0);
});
