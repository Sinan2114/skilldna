import {normalize,ingest,addLesson,eligibleFeedback,renderSkill} from './engine.mjs';
import {specific} from './profile.mjs';
import {skipLearning} from './auto.mjs';

// Diagnose a change without deciding which side to keep.
export function reviewInfo(item,now=Date.now()) {
  const {active,draft}=item;
  const before=active?.rule??'', after=draft?.rule??'';
  let conflict=false;
  if(before && after && !after.startsWith(before+'\n')) {
    const terms=s=>normalize(s.split('\n')[0]).replace(/\bthree js\b/g,'threejs').replace(/\bbabylon js\b/g,'babylonjs').split(' ');
    const a=terms(before),b=terms(after);
    for(const group of [['threejs','canvas','babylonjs','godot','unity','phaser'],
      ['npm','pnpm','yarn','bun'],['jest','vitest','mocha'],['short','detailed'],['kısa','ayrıntılı']]) {
      const first=group.filter(word=>a.includes(word));
      const second=group.filter(word=>b.includes(word));
      if(first.length && second.length && (first.length!==second.length || first.some(x=>!second.includes(x)))) conflict=true;
    }
    const neg=words=>words.some(w=>['not','never','avoid','asla','kullanma','yapma'].includes(w));
    if(neg(a)!==neg(b) && a.some(w=>w.length>3 && b.includes(w))) conflict=true;
  }
  return {conflict,reviewDue:!!active && (!active.approvedAt || now-active.approvedAt>=90*86400000)};
}

// The assistant maps differently worded corrections to a short portable label.
// Keep one session fingerprint and the label, never the first correction text.
export function notice(db,{label,session,scope,rule},cfg,packs,digest) {
  if(!cfg.enabled || !cfg.auto || !/^[a-z]{2,16}(?:-[a-z]{2,16}){1,4}$/.test(label??'') ||
     !/^[a-f0-9]{24}$/.test(session??'')) throw Error('Use an anonymous concept and the session code from the current hook.');
  for(const field of [scope,rule,label]) {
    if(typeof field!=='string'||field.trim().length<3||field.length>160||!normalize(field)||
       !eligibleFeedback(field,packs)||skipLearning(field)||(cfg.global&&specific(field)))
      throw Error('Use only portable, non-private corrections.');
  }
  const hash=digest('concept '+label);
  const scopeKey=normalize(scope);
  const known=db.items.find(x=>[x.active,x.draft].some(v=>v&&(v.digest===hash||v.baseDigest===hash)));
  if(known)return {kind:'existing',id:known.id};
  if(db.muted.includes(hash))return {kind:'ignore',reason:'Previously dismissed.'};
  const waiting=db.concepts??=[];
  const previous=waiting.find(x=>x.label===label);
  if(!previous) {
    db.concepts=[...waiting,{label,session:digest(session)}].slice(-50);
    return {kind:'watch',count:1};
  }
  if(previous.session===digest(session))return {kind:'watch',count:1};
  if(db.items.some(x=>x.scope===scopeKey)) return {kind:'ignore',reason:'Scope already in use. Review first.'};
  const result=ingest(db,{kind:'explicit',scope:scopeKey,title:scope.slice(0,48),when:scope,text:rule,
    rule,language:'Assistant',reason:'Related corrections'},hash);
  if(result.kind==='draft') {
    db.items.find(x=>x.id===result.id).draft.count=2;
    db.concepts=waiting.filter(x=>x!==previous);
  }
  return result;
}

// Only the assistant that ran the check can attest to the result. This is
// deliberately a proposal, never an automatic approval or an execution log.
export function reflect(db,{scope,exercise,expect},cfg,packs,digest) {
  if(!cfg.enabled) throw Error('Enable SkillDNA before drafting checks.');
  for(const field of [scope,exercise,expect]) {
    if(typeof field!=='string'||field.trim().length<3||field.length>160||!normalize(field)||
       !eligibleFeedback(field,packs)||skipLearning(field)||(cfg.global&&specific(field)))
      throw Error('Use short, portable descriptions without private, quoted or one-off details.');
  }
  const rule=exercise.trim()+' → '+expect.trim();
  const item=db.items.find(x=>x.id===scope || x.scope===normalize(scope));
  if(!item && scope.startsWith('dna-')) throw Error('Unknown skill ID. Check list first.');
  const hash=digest('check '+(item?.scope??item?.id??normalize(scope))+' '+normalize(rule));
  const result=item?addLesson(db,item.id,rule,hash):ingest(db,{kind:'explicit',scope:normalize(scope),
    title:scope.slice(0,48),when:scope,text:rule,rule,language:'Assistant',reason:'Regression check'},hash);
  if(['draft','revision'].includes(result.kind)) {
    const draft=db.items.find(x=>x.id===result.id).draft;
    draft.reason='Regression check';
    renderSkill(result.id,draft);
  }
  return result;
}
