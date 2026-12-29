const $=id=>document.getElementById(id);
const {packs}=bootstrap;
let db=empty(), tab='draft', selected='', dirty=false, timer;
const node=(tag,text,css)=>{
  const n=document.createElement(tag);
  if(text!==undefined)n.textContent=text;
  if(css)n.className=css;
  return n;
};
function button(text,css,handler){
  const b=node('button',text,css);
  b.onclick=handler;
  return b;
}
function notify(text){
  clearTimeout(timer);
  $('toast').textContent=text;
  timer=setTimeout(()=>$('toast').textContent='',4900);
}
function blobDownload(filename,text){
  const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  const a=node('a');
  a.href=url;
  a.download=filename;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
}
function leave(){return !dirty||confirm('Discard edits to this draft?')}
async function request(action){
  const response=await fetch('api',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({...action,version:db.version})});
  const data=await response.json();
  if(data.error)throw Error(data.error);
  db=data;
  return data.result;
}
async function reset(){
  if(!leave())return;
  $('toast').textContent='';
  await request({type:'state'});
  selected='';
  tab=db.items.some(s=>s.draft)||!db.items.length?'draft':'active';
  paint();
}
function badge(s){
  if(tab==='draft' && s.review.conflict)return node('span','Check conflict','badge revision');
  if(tab==='active' && s.review.reviewDue)return node('span','Review due','badge revision');
  if(tab==='draft' && s.draft.reason==='Regression check')return node('span','Check','badge live');
  if(tab==='active')return node('span','Active','badge live');
  if(s.active)return node('span','Revision','badge revision');
  if(s.draft.feedback)return node('span','Auto','badge live');
  if(s.draft.reason==='Proposed lesson')return node('span','Lesson','badge live');
  if(s.draft.count>=3)return node('span','Repeated','badge live');
  return node('span','Explicit','badge');
}
function paint(){
  dirty=false;
  const pending=db.items.filter(x=>x.draft);
  const active=db.items.filter(x=>x.active);
  const queue=tab==='draft'?pending:active;
  $('pending').textContent='Drafts  '+pending.length;
  $('active').textContent='Active  '+active.length;
  $('pending').setAttribute('aria-pressed',tab==='draft');
  $('active').setAttribute('aria-pressed',tab==='active');
  $('queue').replaceChildren();
  const d=$('detail');
  d.replaceChildren();
  const s=queue.find(x=>x.id===selected)??queue[0];
  selected=s?.id;
  for(const row of queue){
    const b=button('','item',()=>{if(row.id!==selected&&leave()){selected=row.id;paint()}});
    b.setAttribute('aria-pressed',s===row);
    const head=node('div',undefined,'line');
    head.append(node('b',row.title),badge(row));
    b.append(head,node('small',row[tab].language+'  ·  '+(row[tab].count>1?row[tab].count+' sessions':row[tab].reason.split(' · ')[0])));
    $('queue').append(b);
  }
  const watched=db.watching;
  $('hint').textContent='Repeat detection · '+watched+' waiting for more evidence. Related corrections need two sessions. Repeated tasks need three.';
  $('mode').textContent=db.global?'All projects':'Local project';
  $('subtitle').textContent=db.global?'Approved skills are available in all projects on this computer. Remove private details before approval.':'Review proposed instructions before they reach your agents.';
  $('storage').textContent='Each submission is a manual session. Qualifying instructions are stored '+(db.global?'in your user profile.':'in this project.');
  $('footer').textContent=(db.global?'All projects':'Project only')+' · '+db.targets.join(' + ')+' · Refresh to see new inputs';
  if(!s){
    d.append(node('h2',tab==='draft'?'No drafts waiting':'No active skills'),
      node('p',tab==='draft'?'Try a standing instruction or repeat a task in three sessions.':'Approve a draft to see it here.'),
      button('Try an instruction','outline actions',()=>$('try').click()));
    return;
  }
  const v=s[tab], isDraft=tab==='draft';
  const top=node('div',undefined,'line');
  top.append(node('h2',s.title),badge(s));
  const meta=node('div',undefined,'meta');
  meta.append(node('code',s.id),'  ·  '+v.language);
  const evidence=node('blockquote');
  evidence.append(node('small',v.reason==='Regression check'?'Proposed regression check':v.feedback?'Auto draft · '+v.reason:v.reason==='Proposed lesson'?'Proposed lesson':v.count>1?'Seen in '+v.count+' separate sessions':'Source instruction'));
  const cue=classify(v.text,packs).cue;
  const start=cue?v.text.toLowerCase().indexOf(cue):-1;
  if(start>=0)evidence.append(v.text.slice(0,start),node('mark',v.text.slice(start,start+cue.length)),v.text.slice(start+cue.length));
  else evidence.append(v.text);
  d.append(top,meta,evidence);
  if(s.active && isDraft){
    const p=node('div',undefined,'previous');
    p.append(node('b',s.review.conflict?'Possible conflict with your active choice':'Existing rule in this topic'),node('div',s.active.rule),
      node('small',v.feedback||v.reason==='Proposed lesson'||v.reason==='Regression check'?'Review the combined procedure below.':'Approval replaces this rule. Combine both in the editor if they should coexist.'));
    d.append(p);
  }else if(isDraft&&db.items.some(other=>other!==s && normalize(other.active?.when??other.draft?.when??'')===normalize(v.when))){
    d.append(node('p','Another skill uses this trigger. Narrow the scope or combine the procedures before approving.','previous'));
  }
  if(!isDraft && s.review.reviewDue) d.append(node('p',v.approvedAt?'Last reviewed over 90 days ago. Keep this rule if it still applies.':'This skill predates review dates. Check that it still applies.','previous'));
  const editor=(label,text,max,rows)=>{
    const l=node('label',label);
    const input=node('textarea');
    input.rows=rows;
    input.value=text;
    input.maxLength=max;
    input.readOnly=!isDraft;
    input.oninput=()=>{dirty=true;preview()};
    l.append(input);d.append(l);
    return input;
  };
  const when=editor('Use when',v.when,340,2);
  const rule=editor('Procedure',v.rule,3000,3);
  const disclosure=node('details'), pre=node('pre');
  disclosure.append(node('summary','Preview SKILL.md'),pre);
  d.append(disclosure);
  if(s.history.length && !isDraft){
    const history=node('details');
    history.append(node('summary','Previous versions ('+s.history.length+')'));
    for(const old of s.history.slice().reverse())history.append(node('p',old.rule));
    d.append(history);
  }
  const actions=node('div',undefined,'actions');
  const change=async(type)=>{
    if(type!=='approve'&&!leave())return;
    if(type==='approve'&&s.review.conflict&&!confirm('Replace the active rule with your edited draft? You can restore the previous version.'))return;
    if(type==='undo'&&!confirm(s.history.length?'Restore the last version?':'Retire this active skill?'))return;
    try {
      await request({id:s.id,type,when:when.value,rule:rule.value});
      if(type==='approve')tab='active';
      paint();
      notify(({approve:'Skill activated',confirm:'Review date updated',undo:'Last approval undone',dismiss:'Draft dismissed'}[type]));
    }catch(err){notify(err.message)}
  };
  const approve=button(db.global?'Approve for all projects':'Approve skill','accent',()=>change('approve'));
  const download=button('Download','outline',()=>blobDownload('SKILL.md',pre.textContent));
  if(isDraft)actions.append(approve);
  if(!isDraft && !s.draft && s.review.reviewDue)actions.append(button('Still current','accent',()=>change('confirm')));
  actions.append(download);
  if(isDraft)actions.append(button('Dismiss','plain push',()=>change('dismiss')));
  else if(!s.draft)actions.append(button(s.history.length?'Restore previous':'Retire skill','plain push',()=>change('undo')));
  else actions.append(button('Review revision','plain push',()=>{tab='draft';paint()}));
  function preview(){
    try {
      pre.textContent=renderSkill(s.id,{global:db.global,rule:rule.value,when:when.value});
      download.disabled=approve.disabled=false;
    }catch(err){pre.textContent=err.message;download.disabled=approve.disabled=true}
  }
  preview();d.append(actions);
}
$('browse').onclick=()=>{
  if(!leave() || !db.library)return;
  $('entries').replaceChildren();
  $('library-note').textContent='';
  for(const entry of db.library){
    const b=button('','item outline',async()=>{
      b.disabled=true;
      try{
        const result=await request({type:'library',name:entry.id});
        if(!result.id){$('library-note').textContent=result.reason;return}
        selected=result.id;
        tab=db.items.find(s=>s.id===selected).draft?'draft':'active';
        $('library').close();
        paint();
      }catch(err){$('library-note').textContent=err.message}
      finally{b.disabled=false}
    });
    b.append(node('b',entry.title),node('small',entry.when));
    $('entries').append(b);
  }
  $('library').showModal();
};
$('reload').textContent='Refresh';
$('reload').onclick=()=>reset().catch(err=>notify(err.message));
for(const id of ['pending','active'])$(id).onclick=()=>{
  if(!leave())return;
  selected='';tab=id==='active'?'active':'draft';paint();
};
const sample=$('sample');
sample.value='Always use Three.js for new games.';
function trace(){
  const signal=classify(sample.value,packs);
  $('trace').textContent=signal.kind==='ignore'?signal.reason:
    signal.kind==='repeat'?'Counts toward a draft after three distinct sessions.':signal.reason+' · '+signal.language;
  $('capture').disabled=signal.kind==='ignore';
  $('capture').textContent=signal.kind==='repeat'?'Count as one session':'Add to review';
}
$('try').onclick=()=>{trace();$('lab').showModal()};
$('custom').onclick=()=>{sample.value='DNA: preparing a client handoff :: List open decisions; Link the final files; Identify the next owner';trace()};
sample.oninput=trace;
for(const [id,value] of Object.entries({tr:'Bundan sonra oyunlarda Three.js kullan.',once:'Just this once, write the README in French.',repeat:'Summarize the weekly report in five bullets.'})){
  $(id).onclick=()=>{sample.value=value;trace()};
}
$('capture').onclick=async()=>{
  if(!leave())return;
  try{
    const result=await request({type:'observe',text:sample.value,session:crypto.randomUUID()});
    selected=result.id;
    tab=db.items.find(s=>s.id===selected)?.draft?'draft':result.id?'active':'draft';
    paint();
    if(result.kind==='watch')$('trace').textContent=result.reason;
    else{$('lab').close();notify(result.reason)}
  }catch(err){$('trace').textContent=err.message}
};
function caseText(){
  return JSON.stringify({learn:$('learnText').value.trim(),skip:$('skipText').value.trim(),why:$('why').value.trim()},null,2)+'\n';
}
function verify(){
  const p=JSON.parse(caseText());
  const a=classify(p.learn,packs), b=classify(p.skip,packs);
  const ok=a.kind==='explicit'&&b.kind==='ignore'&&p.skip&&p.why;
  $('verdict').textContent=(ok?'Pass':'Check this pair')+' · First: '+a.kind+' · Second: '+b.kind;
  $('savePair').disabled=!ok;
  $('copyPair').disabled=!(p.learn&&p.skip&&p.why);
}
$('contribute').onclick=()=>{verify();$('pair').showModal()};
for(const id of ['learnText','skipText','why'])$(id).oninput=verify;
$('savePair').onclick=()=>blobDownload('my-case.json',caseText());
$('copyPair').onclick=async()=>{
  try{await navigator.clipboard.writeText(caseText());$('verdict').textContent='Copied. Review your examples before sharing.'}
  catch{$('verdict').textContent=caseText()}
};
reset().catch(err=>{$('detail').textContent=err.message});
