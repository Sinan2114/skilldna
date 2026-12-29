import test from 'node:test';
import assert from 'node:assert/strict';
import {init} from '../lib/install.mjs';
import {state,update,packs,read} from '../lib/store.mjs';
import {autoFeedback} from '../lib/auto.mjs';
import {reviewInfo} from '../lib/memory.mjs';
import {library} from '../lib/library.mjs';
import {serve} from '../lib/server.mjs';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

function project(t) {
  const root=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'dna review ')));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  init(root,['codex'],true);
  return root;
}

test('unseen wording, ambiguous cases, one-off and negated feedback',()=>{
  for(const [text,key] of [
    ['the contact form submits twice again','duplicate-submit'],
    ['yine telefonda sayfa sağa kayıyor','mobile-overflow'],
    ['the follow camera passes through walls','camera-walls'],
    ['my reply is too long','brief-replies'],
    ['our tests fail randomly','unstable-tests']
  ]) assert.equal(autoFeedback(text,packs)?.key,key,text);
  for(const text of ['the page does not overflow on mobile','just this once the form submits twice',
    'I fixed the form submitting twice','kamera duvardan geçmiyor','my camera has a wall mount',
    "Translate 'the form submits twice' to Turkish",'the tests fail randomly?','mobile menu with a scroll bar'])
    assert.equal(autoFeedback(text,packs)?.key,undefined,text);
});

test('a proposed replacement highlights a conflicting tool and keeps the approved choice intact',t=>{
  const r=project(t);
  const {id}=update(r,{type:'observe',text:'Always use pnpm for dependencies.'});
  update(r,{type:'approve',id});
  assert.equal(update(r,{type:'observe',text:'From now on, use pnpm for dependencies.'}).kind,'existing');
  assert.equal(update(r,{type:'observe',text:'Always use yarn for dependencies.'}).kind,'revision');
  const item=state(r).items[0];
  assert.equal(reviewInfo(item).conflict,true);
  assert.match(item.active.rule,/pnpm/);
  assert.equal(reviewInfo(item).reviewDue,false);
  assert.equal(reviewInfo(item,item.active.approvedAt+91*86400000).reviewDue,true);
  assert.equal(reviewInfo({active:{rule:'older rule'}}).reviewDue,true);
  update(r,{type:'dismiss',id});
  update(r,{type:'confirm',id});
  assert.equal(state(r).items[0].history.length,0);
});

test('verified action and expected result form one undoable scoped check',t=>{
  const r=project(t);
  const check={type:'reflect',scope:'saving offline edits',exercise:'Reconnect after editing offline',expect:'Only one copy appears'};
  const {id}=update(r,check);
  assert.equal(update(r,check).kind,'existing');
  const file=path.join(r,'.agents','skills',id,'SKILL.md');
  assert.equal(read(file),null);
  update(r,{type:'approve',id});
  const before=read(file);
  assert.match(before,/Reconnect.*→ Only one copy/);
  assert.equal(update(r,{...check,scope:id,exercise:'Disconnect once more'}).kind,'revision');
  assert.equal(read(file),before);
  update(r,{type:'approve',id});
  update(r,{type:'undo',id});
  assert.equal(read(file),before);
  for(const expect of ['abc@example.org','Just this once, make two copies','do not save this','a\nb'])
    assert.throws(()=>update(r,{...check,expect}));
});

test('library is offline, validated and cannot bypass approval or accept arbitrary paths',async t=>{
  const r=project(t);
  assert(library().length>=5);
  assert.throws(()=>update(r,{type:'library',name:'../README.md'}));
  const {server,url}=await serve(r);
  t.after(()=>server.close());
  const api=async data=>(await fetch(url+'api',{method:'POST',headers:{origin:new URL(url).origin,
    'content-type':'application/json'},body:JSON.stringify(data)})).json();
  const {version,library:entries}=await api({type:'state'});
  assert(entries.some(e=>e.id==='form-retries'));
  const db=await api({type:'library',name:'form-retries',version});
  assert.equal(db.items[0].active,undefined);
  assert.match(db.items[0].draft.rule,/disposable/);
  assert.equal(update(r,{type:'library',name:'form-retries'}).kind,'existing');
  assert.equal((await api({type:'approve',version,id:db.items[0].id})).error.includes('Queue changed'),true);
});
