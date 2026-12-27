import {test} from 'node:test';
import assert from 'node:assert/strict';
import {classify,correctionHint} from '../lib/engine.mjs';
import {init} from '../lib/install.mjs';
import {update,state,packs,read} from '../lib/store.mjs';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const msg='Bundan sonra oyunlarda Three.js kullan.';
const note='Takip kamerasını köşelerde ve duvarların yanında dene.';
function project(t) {
  const r=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'skilldna lesson ')));
  t.after(()=>fs.rmSync(r,{recursive:true,force:true}));
  init(r,['codex','claude']);
  return r;
}
test('game defaults stay scoped, including natural Turkish and mixed case',()=>{
  for(const text of [msg,'Always use Three.js in games.','Her oyun yaparken artık threejs kullanmasını istiyorum.', 'Oyunlarımda Three.js tercih ediyorum.']){
    const s=classify(text,packs);
    assert.equal(s.topic,'games',text);
    assert.equal(s.kind,'explicit',text);
  }
  assert.equal(classify('Bu sefer oyunlarda hep Canvas kullan.',packs).kind,'ignore');
  assert.notEqual(classify('Always use Three.js on the homepage.',packs).topic,'games');
});
test('feedback triggers a static host hint without recording a complaint',t=>{
  const r=project(t);
  const prompt='Kamera yine duvarın içine girdi, bundan ders çıkar.';
  const p=spawnSync(process.execPath,['.skilldna/app/bin/skilldna.mjs','hook'],{encoding:'utf8',cwd:r,input:JSON.stringify({prompt,hook_event_name:'UserPromptSubmit',session_id:'abc'})});
  assert.equal(p.status,0);
  assert.equal(JSON.parse(p.stdout).hookSpecificOutput.hookEventName,'UserPromptSubmit');
  assert(!p.stdout.includes('duvarın'));
  assert.equal(state(r).items.length,0);
  for(const txt of ['Kamera yine bozuk mu?', 'Bu sefer kamera yine değişti.', 'I prefer private@sample.org', 'This time only I prefer blue.'])
    assert.equal(correctionHint(txt,packs),false);
});
test('adding a lesson preserves the approved engine until review and survives rollback',t=>{
  const r=project(t);
  const {id}=update(r,{type:'observe',text:msg});
  const file=path.join(r,'.claude/skills',id,'SKILL.md');
  update(r,{type:'approve',id});
  const original=read(file);
  const add=()=>update(r,{type:'lesson',id,text:note});
  assert.equal(add().kind,'revision');
  assert.equal(add().kind,'existing');
  assert.equal(read(file),original);
  assert.equal(update(r,{type:'observe',text:msg}).kind,'existing');
  update(r,{type:'approve',id});
  assert(read(file).includes(note)&&read(file).includes('Three.js'));
  assert.equal(read(file),read(path.join(r,'.agents/skills',id,'SKILL.md')));
  update(r,{type:'undo',id});
  assert.equal(read(file),original);
});
test('one-off notes and private tokens cannot enter the lesson draft',t=>{
  const r=project(t);
  const {id}=update(r,{type:'observe',text:msg});
  assert.equal(update(r,{type:'lesson',id,text:'Bu sefer sadece Canvas kullan.'}).kind,'ignore');
  assert.throws(()=>update(r,{type:'lesson',id,text:'Use a@b.example for all reports.'}));
  assert.equal(state(r).items[0].draft.rule,'Oyunlarda Three.js kullan.');
});
test('the installed CLI can append a lesson to a pending draft',t=>{
  const r=project(t);
  const {id}=update(r,{type:'observe',text:msg});
  const p=spawnSync(process.execPath,['.skilldna/app/bin/skilldna.mjs','lesson',id,note],{encoding:'utf8',cwd:r});
  assert.equal(p.status,0,p.stderr);
  assert.equal(JSON.parse(p.stdout).kind,'draft');
  assert.equal(state(r).items[0].draft.rule,'Oyunlarda Three.js kullan.\n- '+note);
  assert.equal(state(r).items[0].active,undefined);
});
