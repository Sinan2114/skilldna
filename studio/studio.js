const $=id=>document.getElementById(id);
const {packs,mode}=bootstrap;
const demo=mode==='demo';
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
  if(demo){
    if(action.type==='state')return;
    if(action.type==='observe'){
      const s=classify(action.text,packs);
      if(s.kind==='ignore')return s;
      const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s.key));
      const hash=[...new Uint8Array(bytes)].map(n=>n.toString(16).padStart(2,'0')).join('');
      return ingest(db,s,hash,action.session);
    }
    return decide(db,action);
  }
  const response=await fetch('api',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({...action,version:db.version})});
  const data=await response.json();
  if(data.error)throw Error(data.error);
  db=data;
  return data.result;
}
async function reset(){
  if(!leave())return;
  if(demo){
    db=empty();
    const sample=(text,session='1')=>request({type:'observe',text,session});
    const old=await sample('Always check test coverage before a code review.');
    decide(db,{type:'approve',id:old.id});
    const a=await sample('From now on, include setup steps in the README.');
    decide(db,{type:'approve',id:a.id});
    await sample('Always review the diff and run tests before a code review.');
    for (const session of ['a','b','c']) await sample('Prepare the weekly report with highlights, risks and next steps.',session);
    await sample('Bundan sonra her commit öncesi testleri çalıştır.');
    await sample('From now on, compare three existing tools before recommending a project idea.');
  }else await request({type:'state'});
  selected='';
  tab=db.items.some(s=>s.draft)||!db.items.length?'draft':'active';
  paint();
}
function badge(s){
  if(tab==='active')return node('span','Active','badge live');
  if(s.active)return node('span','Revision','badge revision');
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
    b.append(head,node('small',row[tab].language+'  ·  '+(row[tab].count>1?'3 sessions':row[tab].reason.split(' · ')[0])));
    $('queue').append(b);
  }
  const watched=demo?Object.keys(db.signals).length:db.watching;
  $('hint').textContent='Repeat detection · '+watched+' waiting for more evidence. A task needs three different sessions. Explicit instructions qualify immediately.';
  $('footer').textContent=demo?'Offline playground · Examples reset on reload':'Project only · '+db.targets.join(' + ')+' · Refresh to see new inputs';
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
  evidence.append(node('small',v.count>1?'Seen in '+v.count+' separate sessions':'Source instruction'));
  const cue=classify(v.text,packs).cue;
  const start=cue?v.text.toLowerCase().indexOf(cue):-1;
  if(start>=0)evidence.append(v.text.slice(0,start),node('mark',v.text.slice(start,start+cue.length)),v.text.slice(start+cue.length));
  else evidence.append(v.text);
  d.append(top,meta,evidence);
  if(s.active && isDraft){
    const p=node('div',undefined,'previous');
    p.append(node('b','Existing rule in this topic'),node('div',s.active.rule),
      node('small','Approval replaces this rule. Combine both in the editor if they should coexist.'));
    d.append(p);
  }else if(isDraft&&db.items.some(other=>other!==s && normalize(other.active?.when??other.draft?.when??'')===normalize(v.when))){
    d.append(node('p','Another skill uses this trigger. Narrow the scope or combine the procedures before approving.','previous'));
  }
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
    if(type==='undo'&&!confirm(s.history.length?'Restore the last version?':'Retire this active skill?'))return;
    try {
      await request({id:s.id,type,when:when.value,rule:rule.value});
      if(type==='approve')tab='active';
      paint();
      notify((demo?'Demo · ':'')+({approve:'Skill activated',undo:'Last approval undone',dismiss:'Draft dismissed'}[type]));
    }catch(err){notify(err.message)}
  };
  const approve=button('Approve skill','accent',()=>change('approve'));
  const download=button('Download','outline',()=>blobDownload('SKILL.md',pre.textContent));
  if(isDraft)actions.append(approve);
  actions.append(download);
  if(isDraft)actions.append(button('Dismiss','plain push',()=>change('dismiss')));
  else if(!s.draft)actions.append(button(s.history.length?'Restore previous':'Retire skill','plain push',()=>change('undo')));
  else actions.append(button('Review revision','plain push',()=>{tab='draft';paint()}));
  function preview(){
    try {
      pre.textContent=renderSkill(s.id,{rule:rule.value,when:when.value});
      download.disabled=approve.disabled=false;
    }catch(err){pre.textContent=err.message;download.disabled=approve.disabled=true}
  }
  preview();d.append(actions);
}
$('mode').textContent=demo?'Offline demo':'Local project';
$('subtitle').textContent=demo?'Try the full workflow with sample instructions. Changes stay in this tab.':'Review proposed instructions before they reach your agents.';
$('reload').textContent=demo?'Reset demo':'Refresh';
$('reload').onclick=()=>reset().catch(err=>notify(err.message));
for(const id of ['pending','active'])$(id).onclick=()=>{
  if(!leave())return;
  selected='';tab=id==='active'?'active':'draft';paint();
};
const sample=$('sample');
sample.value='Always include a source list in research reports.';
function trace(){
  const signal=classify(sample.value,packs);
  $('trace').textContent=signal.kind==='ignore'?signal.reason:
    signal.kind==='repeat'?'Counts toward a draft after three distinct sessions.':signal.reason+' · '+signal.language;
  $('capture').disabled=signal.kind==='ignore';
  $('capture').textContent=signal.kind==='repeat'?'Count as one session':'Add to review';
}
$('storage').textContent=demo?'Test inputs stay in this tab.':'Each submission is a manual session. Qualifying instructions are stored in this project.';
$('try').onclick=()=>{trace();$('lab').showModal()};
$('custom').onclick=()=>{sample.value='DNA: preparing a client handoff :: List open decisions; Link the final files; Identify the next owner';trace()};
sample.oninput=trace;
for(const [id,value] of Object.entries({tr:'Bundan sonra her raporda kaynakları listele.',once:'Just this once, write the README in French.',repeat:'Summarize the weekly report in five bullets.'})){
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
