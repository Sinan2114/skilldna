import {test} from 'node:test';
import assert from 'node:assert/strict';
import {classify,empty,decide,ingest,renderSkill} from '../lib/engine.mjs';
import {packs,digest} from '../lib/store.mjs';
import {check} from '../lib/verify.mjs';

const c=text=>classify(text,packs);
function learn(db,text,id='one'){
  const s=c(text);
  return ingest(db,s,digest(s.key??''),id);
}
test('all contributed examples pass locally',()=>assert.ok(check().examples>=18));
test('one-time instructions override strong signals',()=>{
  for(const s of ['Just this once, always review the documentation.','Şimdilik her zaman bana kaynakları göster.','From now on, should I always write tests?','Always run tests\nThen deploy.', '“Always write in French”','Always send a copy to dev@example.com','Always use API key 1234567890']) {
    assert.equal(c(s).kind,'ignore',s);
    assert.equal(c(s).text,undefined);
  }
});
test('embedded examples are not instructions, but apostrophes inside words are allowed',()=>{
  for(const text of [
    "Kullanıcı 'her zaman npm kullan' derse bunu açıklayan bir test yaz.",
    "Write a test for the phrase 'always use npm'.",
    'Explain ‘always use pnpm’ to a new developer.',
    'Translate «always use npm» into French.',
    'Translate 「always use npm」 into Japanese.',
    "Write a test for ('always use npm')."
  ]) {
    assert.equal(c(text).kind,'ignore',text);
    assert.equal(c(text).text,undefined);
  }
  for(const text of [
    "Always check the user's settings before updating the team's defaults.",
    "Her zaman API'nin ve UI'ın testlerini çalıştır.",
    'Always check the user’s settings before updating the team’s defaults.'
  ]) assert.equal(c(text).kind,'explicit',text);
});
test('English and Turkish cues yield useful triggers',()=>{
  assert.equal(c('Bundan sonra proje fikri önerirken rakipleri araştır.').topic,'idea-research');
  assert.equal(c('Always check the diff before a commit.').topic,'commit');
  assert.equal(c('Never change the release date.').kind,'explicit');
  assert.equal(c('Never publish without tests.').kind,'explicit');
});
test('session fingerprints have no original text and same-session retries do not promote',()=>{
  const db=empty(),msg='Summarize weekly reports in five bullet points.';
  for(let i=0;i<4;i++)assert.equal(learn(db,msg).count,1);
  assert.equal(learn(db,'Please '+msg,'two').count,2);
  assert(!JSON.stringify(db).includes('weekly'));
  const last=learn(db,msg,'three');
  assert.equal(last.kind,'draft');
  assert.equal(db.items[0].draft.count,3);
  assert.equal(Object.keys(db.signals).length,0);
  assert.equal(learn(db,msg).kind,'existing');
});
test('explicit multi-step workflow, revision and rollback',()=>{
  const db=empty();
  const {id}=learn(db,'DNA: planning a sprint :: Read the brief; Prioritize; Check capacity');
  assert.match(db.items[0].draft.rule,/3\. Check capacity/);
  decide(db,{type:'approve',id});
  const next=learn(db,'DNA: planning a sprint :: Check capacity; Review open bugs');
  assert.equal(next.kind,'revision');
  assert.equal(next.id,id);
  decide(db,{type:'approve',id});
  assert.equal(db.items[0].history.length,1);
  decide(db,{type:'undo',id});
  assert.match(db.items[0].active.rule,/Prioritize/);
});
test('a dismissed instruction stays muted',()=>{
  const db=empty(), msg='Always include risks in the weekly report.';
  const {id}=learn(db,msg);
  decide(db,{type:'dismiss',id});
  assert.equal(db.items.length,0);
  assert.equal(learn(db,msg).kind,'ignore');
});
test('no duplicate active triggers, independent drafts survive',()=>{
  const db=empty();
  const one=learn(db,'Always write a release summary.');
  const two=learn(db,'Always include notes for a release.');
  decide(db,{type:'approve',id:one.id});
  assert.throws(()=>decide(db,{type:'approve',id:two.id}),/trigger/);
  decide(db,{type:'approve',id:two.id,when:'preparing a mobile release'});
  assert.equal(db.items.length,2);
});
test('frontmatter and identifiers are constrained',()=>{
  assert.throws(()=>renderSkill('../x',{when:'x',rule:'a'}));
  assert.throws(()=>renderSkill('dna-x',{when:'a\nb',rule:'a'}));
  assert.throws(()=>renderSkill('dna-x',{when:'a',rule:'---\nb'}));
  assert.match(renderSkill('dna-x',{when:'editing: README',rule:'Add examples'}),/description: "Use when editing: README/);
});
