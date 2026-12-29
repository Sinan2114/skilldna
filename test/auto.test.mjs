import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {init,status,uninstall} from '../lib/install.mjs';
import {state,update,packs,read,base} from '../lib/store.mjs';
import {autoFeedback,patterns,reflection} from '../lib/auto.mjs';

const targets=['claude','codex'];
function project(t) {
  const root=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'dna auto ')));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const p=spawnSync(process.execPath,[path.join(base,'bin','skilldna.mjs'),'init','--auto'],{cwd:root,encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);
  assert.equal(status(root).auto,true);
  function say(prompt,session_id='one',extra={}) {
    const input=JSON.stringify({prompt,session_id,cwd:root,hook_event_name:'UserPromptSubmit',...extra});
    const r=spawnSync(process.execPath,['.skilldna/app/bin/skilldna.mjs','hook'],{cwd:root,encoding:'utf8',input});
    assert.equal(r.status,0);
    assert.equal(r.stderr,'');
    return r.stdout;
  }
  return {root,say};
}

test('a correction and a style preference join the engine rule without a reminder',t=>{
  const {root,say}=project(t);
  say('Bundan sonra oyunlarda Three.js kullan.');
  const {id}=state(root).items[0];
  update(root,{type:'approve',id});
  const skill=target=>read(path.join(root,target,'skills',id,'SKILL.md'));
  const before=skill('.agents');
  say('Kanka kamera yine duvardan geçti!');
  say('Daha sakin kamera hareketlerini seviyorum.');
  say('The camera clips through walls again.');
  const db=state(root);
  assert.equal(db.items.length,1);
  assert.deepEqual(db.items[0].draft.feedbackKeys,['camera-walls','camera-motion']);
  assert.equal(skill('.claude'),before);
  assert(!JSON.stringify(db).includes('duvardan geçti'));
  update(root,{type:'approve',id});
  assert.match(skill('.agents'),/Three.js.*\n- .*köşelerinde.*\n- .*yumuşak/u);
  assert.equal(skill('.claude'),skill('.agents'));
  update(root,{type:'undo',id});
  assert.equal(skill('.claude'),before);
});

test('different wording, even across languages, counts once per session',t=>{
  const {root,say}=project(t);
  say('Kamera çok sallanıyor.');
  say('Kamera çok titriyor.');
  assert.equal(state(root).items.length,0);
  assert(!JSON.stringify(state(root)).includes('kamera'));
  say('The camera is too shaky.','two');
  const {id,draft}=state(root).items[0];
  assert.match(draft.rule,/minimal shake/);
  assert.equal(status(root).active,0);
  update(root,{type:'dismiss',id});
  say('Daha sakin kamera hareketlerini seviyorum.');
  assert.equal(state(root).items.length,0);
});

test('clear taste works outside games too and never self-activates',t=>{
  const {root,say}=project(t);
  say('Kısa cevapları seviyorum.');
  say('I prefer short answers.');
  const items=state(root).items;
  assert.equal(items.length,1);
  assert.equal(items[0].topic,'replies');
  assert.equal(items[0].active,undefined);
  assert.equal(items[0].draft.rule,'Ayrıntı istenmedikçe kısa yanıt ver.');
});

test('every template maps its positive examples and excludes one-off feedback',()=>{
  for(const pattern of patterns) for(const lang of ['tr','en']){
    const {feedback,taste=[]}=pattern[lang];
    for(const phrase of [...feedback,...taste]){
      assert.equal(autoFeedback(phrase,packs).key,pattern.key,phrase);
      assert.equal(autoFeedback('This time only '+phrase,packs),null);
      assert.equal(autoFeedback('Bu sefer '+phrase,packs),null);
    }
  }
});

test('one-off, hypothetical, private and nested events never start auto reflection',t=>{
  const {root,say}=project(t);
  for(const text of ['Sadece bu sefer daha kısa cevap ver','Kamera yine duvardan geçti mi?',
    'I prefer a@example.com','“I prefer short answers”','Mesela kamera yine duvardan geçti.',
    "Write a test for 'always use npm'.",'Explain ‘always use pnpm’ to a new developer.',
    'Bunu kaydetme, bundan sonra oyunlarda Three.js kullan.',"Don't remember this, always use Three.js.",
    'The camera is too shaky.\nPasted message','Kısa cevapları seviyorum?'])
    assert.equal(say(text),'',text);
  for(const extra of [{agent_id:'nested'},{cwd:path.dirname(root)},{hook_event_name:'Stop'}])
    assert.equal(say('Kamera yine duvardan geçti.','one',extra),'');
  assert.equal(read(path.join(root,'.skilldna/state.json')),null);
});

test('ordinary work prompts receive a fixed reflection hint until auto is disabled',t=>{
  const {root,say}=project(t);
  const input='Checkout has a double submission error.';
  const hint=JSON.parse(say(input)).hookSpecificOutput;
  assert.equal(hint.hookEventName,'UserPromptSubmit');
  assert(hint.additionalContext.startsWith(reflection));
  assert.match(hint.additionalContext,/session code [a-f0-9]{24}\./);
  assert(!hint.additionalContext.includes('session code one'));
  assert(!hint.additionalContext.includes('Checkout'));
  assert.equal(read(path.join(root,'.skilldna/state.json')),null);
  init(root,targets);
  assert.equal(status(root).auto,false);
  assert.equal(say(input),'');
  say('Kamera yine duvardan geçti.');
  assert.equal(state(root).items.length,0);
  init(root,targets,true);
  uninstall(root);
  assert.equal(say(input),'');
});

test('reinstall preserves drafts and dismissal mutes the entire combined suggestion',t=>{
  const {root,say}=project(t);
  const corrections=['Kamera yine duvardan geçti.','Daha sakin kamera hareketlerini seviyorum.'];
  corrections.forEach(s=>say(s));
  const before=state(root);
  init(root,targets);
  init(root,targets,true);
  assert.deepEqual(state(root),before);
  update(root,{type:'dismiss',id:before.items[0].id});
  corrections.forEach(s=>say(s));
  assert.equal(state(root).items.length,0);
});
