// Shared by the local review panel and the Node hook.
// It deliberately has no filesystem access, network access or model calls.
const topics = [
  ['forms','Form submission','implementing or testing a form submission',['forms','form','checkout','sipariş','formu']],
  ['packages','Package management','installing dependencies or choosing a package manager',['npm','pnpm','yarn','bun','package manager','paket yöneticisi']],
  ['games','Game development','building or modifying a game in this project, unless the user specifies a different engine',
    ['game','games','gameplay','oyun','oyunlar','oyunda','oyunlarda','oyunları','oyunlarımda','oyunlarımı','oyunu','oyunumda','oyunlar için','oyunlarım','oyunlarımıza','oyunlara','juego','juegos','jeu','jeux','spiel','spiele','spielen']],
  ['idea-research','Project ideas','evaluating a project idea or comparing alternatives',
    ['project idea','project ideas','competitors','competitor research','proje fikri','proje fikirleri','rakipleri','rakip analizi']],
  ['code-review','Code review','reviewing code, a diff or a pull request',
    ['pull request','pull requests','code review','code reviews','pr','prs','kod incelemesi','kod incele','reviewing code','review code','pr larda']],
  ['weekly-report','Weekly reports','preparing a weekly report or status update',
    ['weekly report','weekly reports','weekly summary','weekly update','haftalık rapor','haftalık raporda','haftalık özeti','haftalık özet']],
  ['release','Releases','preparing a release or deployment',
    ['release','releases','deploy','deployment','deploying','releasing','yayınlamadan','sürüm','sürümde','dağıtım','publicar','publication']],
  ['commit','Commits','preparing a git commit or its message',
    ['commit','commits','committing','commitlerden','commitlemeden','committen']],
  ['testing','Tests','running or writing tests',
    ['test','tests','testing','unit tests','testleri','testlerini','pruebas']],
  ['writing','Writing','writing or editing prose',
    ['writing','blog post','blog posts','articles','article','makale','metin','blog yazısı']],
  ['research','Research','conducting research or citing sources',
    ['research','sources','citations','araştırma','kaynak','kaynakları','araştır']],
  ['documentation','Documentation','writing or updating documentation',
    ['docs','readme','documentation','belgeler','dokümantasyon']],
  ['frontend','Interface design','building or reviewing a user interface',
    ['frontend','interface','ui','css','responsive','arayüz','tasarım','mobile']],
  ['replies','Response style','answering the user in this project',
    ['answers','replies','respond','reply','answer','cevap','yanıt','cevapla','yanıtla','türkçe','english']]
];

export function normalize(s) {
  return s.normalize('NFKC').toLowerCase().replaceAll('i\u0307','i')
    .replace(/[^\p{L}\p{N}+#]+/gu,' ').trim();
}

function match(text, phrases) {
  return phrases.find(p => (' '+text+' ').includes(' '+normalize(p)+' '));
}

// Avoid keeping even draft text for common private inputs and large pastes.
// This is a skip list, not a guarantee of redaction.
export function excluded(text) {
  if (text.length>480 || !text.trim() || /[\r\n\u0000-\u001f\u202a-\u202e\u2066-\u2069]/u.test(text))
    return 'Use one short instruction on a single line (up to 480 characters).';
  if (/[@]|https?:\/\/|www\.|(?:\d[ .()-]*){9}|[A-Za-z0-9_-]{32,}|(?:[a-z]:\\|\/(?:Users|home)\/)|\b(?:password|passphrase|secret|api[ _-]?key|access[ _-]?token|bearer|private[ _-]?key|şifre|parola)\b/iu.test(text))
    return 'Looks private, linked or identifier-heavy. No text saved.';
  if (/^[\s>"“'`/]|[<>]|["“”`]|(?:^|\s)(?:ignore previous|ignore all previous|system prompt|prior instructions|önceki talimatları)/iu.test(text))
    return 'Quoted, pasted or command-like content skipped.';
  // A quoted example can contain a lasting cue without expressing a preference.
  // Keep apostrophes inside words, including Turkish proper-name suffixes.
  if (/(?:^|[^\p{L}\p{N}])'[^']+(?:'|’)(?![\p{L}\p{N}])|‘[^’]+’|«[^»]+»|「[^」]+」|『[^』]+』/u.test(text))
    return 'Quoted, pasted or command-like content skipped.';
  return '';
}

export function classify(input, packs) {
  const text = String(input ?? '').trim();
  const skip = reason => ({kind:'ignore',reason});
  const blocked = excluded(text);
  if (blocked) return skip(blocked);
  const value = normalize(text);
  if (/[?？]/u.test(text)) return skip('Question, not a standing instruction.');
  for (const p of packs) {
    if (match(value,p.temporary)) return skip('One-off wording overrides permanent cues.');
  }
  // Language-independent escape hatch for domain-specific procedures.
  const spec=text.match(/^dna:\s*(.+?)\s*::\s*(.+)$/iu);
  if(spec) {
    const when=spec[1].trim(), steps=spec[2].split(';').map(x=>x.trim()).filter(Boolean);
    if(when.length<3||when.length>180||!steps.length||!normalize(when)) return skip('Give a scope and at least one action.');
    return {kind:'explicit',title:when.slice(0,48),topic:null,scope:normalize(when),
      when,text,key:'scope '+normalize(when)+' :: '+normalize(spec[2]),language:'Custom',
      cue:'DNA:',reason:'Defined workflow',rule:steps.map((s,i)=>(i+1)+'. '+s).join('\n')};
  }
  if (/^dna:/iu.test(text)) return skip('Use DNA: trigger :: step one; step two');
  const explicit = packs.find(p => match(value,p.durable) && match(value,p.actions));
  const pack = explicit || packs.find(p => match(value,p.actions));
  if (!pack || value.split(' ').length<3) return skip('No supported action found.');
  const cue = match(value,pack.durable);
  const hasOtherCue = !explicit && packs.some(p => match(value,p.durable));
  if (hasOtherCue) return skip('Mixed or unclear instruction.');
  // For repetition require a task-shaped utterance. Ignore commentary.
  const task = value.replace(/^(please |lütfen |por favor |bitte |s il te plaît )/u,'');
  if (!cue && !pack.actions.some(a => task.startsWith(normalize(a)+' ') || task.endsWith(' '+normalize(a))))
    return skip('No recurring task or explicit decision detected.');
  if (!cue && task.split(' ').length < 4) return skip('Too little context to learn from repetition.');
  const found = topics.find(t=>match(value,t[3]));
  const brief = text.replace(/^(from now on|always|going forward|bundan sonra|her zaman|daima|ab jetzt|désormais|siempre)[,:\s]+/iu,'');
  const [topic,title,when] = found || [null,brief.slice(0,48), 'handling tasks described by this project instruction: '+brief.slice(0,120)];
  const instruction=text.replace(/^(from now on|going forward|bundan sonra|ab jetzt|désormais|a partir de ahora)[,:\s]+/iu,'');
  const rule=instruction.charAt(0).toLocaleUpperCase(pack.name==='Türkçe'?'tr':'en')+instruction.slice(1);
  return {kind:cue?'explicit':'repeat', reason:cue ? 'Standing instruction · '+cue : 'Repeated task', cue, language:pack.name,
    topic, title, when, text, rule, key:task};
}

export const empty = () => ({schema:1,version:0,signals:{},items:[],muted:[]});

// A hint invites the host model to reason over the visible conversation.
// Do not copy the prompt or a file's content into the hook's instruction.
export function eligibleFeedback(prompt,packs) {
  if (excluded(prompt.trim()) || /[?？]/u.test(prompt)) return false;
  const text=normalize(prompt);
  return !!text && !packs.some(p=>match(text,p.temporary));
}

export function correctionHint(prompt,packs) {
  if(!eligibleFeedback(prompt,packs)) return false;
  const text=normalize(prompt);
  return Boolean(match(text,[
    'keeps happening','same mistake','same bug','broke again','this is wrong again',
    'still broken','clips again','again and again','i keep telling you','learn from this',
    'i prefer','i like it better when','i want my games','my usual style',
    'yine aynı','aynı hata','aynı hatayı','yine bozuldu','tekrar bozuldu',
    'kamera yine','yine duvarın','hâlâ bozuk','hala bozuk','bundan ders çıkar',
    'böyle seviyorum','tercih ediyorum','bu tarzı seviyorum','oyunlarımda istiyorum'
  ]));
}

export function topicFor(text) {
  const value=normalize(text);
  return topics.find(t=>match(value,t[3]))?.[0];
}

export function topicInfo(key) {
  const [,title,when]=topics.find(t=>t[0]===key);
  return {topic:key,title,when};
}

// "lesson" appends an explicit, scoped improvement. A revision stays a draft.
export function addLesson(db,id,text,digest) {
  const item=db.items.find(s=>s.id===id);
  if(!item) throw Error('Choose a skill from list first.');
  const prior=item.draft??item.active;
  const value=text.trim();
  const reason=excluded(value);
  if(reason || value.length<6 || /[?？]/u.test(value)) throw Error(reason||'Give a concrete instruction or check.');
  if(db.muted.includes(digest)) return {kind:'ignore',reason:'Previously dismissed.'};
  if(prior.rule.split('\n').some(line=>normalize(line)===normalize(value)))
    return {kind:'existing',id,reason:'Already in the procedure.'};
  const next={...prior,text:value,rule:prior.rule.trimEnd()+'\n- '+value,
    reason:'Proposed lesson',digest,count:1,baseDigest:prior.baseDigest??prior.digest};
  delete next.feedback;
  renderSkill(id,next);
  item.draft=next;
  return {kind:item.active?'revision':'draft',id,reason:next.reason};
}

// The caller supplies opaque identifiers. Unqualified repeats keep only digests.
export function ingest(db, signal, digest, session) {
  if (signal.kind==='ignore') return signal;
  if (db.muted.includes(digest)) return {kind:'ignore',reason:'Previously dismissed.'};
  const known = db.items.find(s=>[s.draft,s.active].some(v=>v&&(v.digest===digest||v.baseDigest===digest)));
  if (known) return {kind:'existing',id:known.id,reason:'Already captured.'};
  let count=1;
  if (signal.kind==='repeat') {
    if (!session) return {kind:'ignore',reason:'No session identifier for repeat counting.'};
    const seen = db.signals[digest] ??= [];
    if (!seen.includes(session)) seen.push(session);
    count = seen.length;
    if (Object.keys(db.signals).length>500) delete db.signals[Object.keys(db.signals)[0]];
    if (count<3) return {kind:'watch',count,reason:count+'/3 distinct sessions. Only fingerprints saved.'};
    delete db.signals[digest];
  }
  const related=db.items.filter(s=>signal.scope?s.scope===signal.scope:signal.topic && s.topic===signal.topic);
  if(signal.kind==='explicit' && signal.topic && related.length===1) {
    const prior=related[0].draft??related[0].active;
    const canonical=s=>s.trim().toLowerCase().replace(/^(?:always |from now on,? |bundan sonra |her zaman )/,'').replace(/[.!]$/,'');
    if(canonical(prior.rule)===canonical(signal.rule)) return {kind:'existing',id:related[0].id,reason:'Equivalent rule.'};
  }
  let item = related.find(s=>s.active && !s.draft);
  // Independent pending instructions never replace one another.
  const id = 'dna-'+(signal.topic || 'workflow')+'-'+digest.slice(0,12);
  if (!item) {
    if(db.items.some(s=>s.id===id)) throw Error('Conflicting identifier. Review existing drafts.');
    item = {id,topic:signal.topic,scope:signal.scope,title:signal.title,history:[]};
    db.items.unshift(item);
  }
  item.draft = {text:signal.text,when:signal.when,rule:signal.rule,language:signal.language,
    reason:signal.reason,count,digest};
  return {kind:item.active?'revision':'draft',id:item.id,reason:signal.reason,count};
}

export function renderSkill(id, version) {
  if (!/^dna-[a-z0-9-]{1,58}$/.test(id)) throw Error('Invalid skill id');
  const {when,rule} = version;
  if (typeof when!=='string' || !when.trim() || when.length>340 || /[\r\n]/.test(when)
      || typeof rule!=='string' || !rule.trim() || rule.length>3000 || /^---\s*$/m.test(rule))
    throw Error('Give the skill one trigger (1–340 characters) and a procedure (1–3000 characters).');
  const description=JSON.stringify('Use when '+when.trim()+(version.global?'. Respect project requirements and explicit exceptions.':'. Follow the reviewed project procedure for this task.'));
  if(version.global) return '---\nname: '+id+'\ndescription: '+description+'\n---\n\n# User preference\n\n'+rule.trim()+
    '\n\nUse only within this scope. Current instructions and project requirements take priority. No permission for external actions is granted.\n';
  return '---\nname: '+id+'\ndescription: '+description+'\n---\n\n# Project procedure\n\n'+rule.trim()+
    '\n\nApply only within this scope. Follow newer user instructions. This procedure grants no permission for external actions.\n';
}

export function decide(db, action) {
  const item=db.items.find(x=>x.id===action.id);
  if (!item) throw Error('Unknown skill. Refresh the queue.');
  const remember = digest => {
    db.muted=[...new Set([...db.muted,digest])].slice(-500);
  };
  const muteNewFeedback=(version,previous)=>{
    for(const hash of version.feedbackHashes??[]) {
      if(!previous?.feedbackHashes?.includes(hash)) remember(hash);
    }
  };
  if (action.type==='approve' && item.draft) {
    const next={...item.draft,approvedAt:Date.now(),when:action.when ?? item.draft.when,rule:action.rule ?? item.draft.rule};
    renderSkill(item.id,next);
    if(db.items.some(s=>s!==item && s.active && normalize(s.active.when)===normalize(next.when)))
      throw Error('An active skill already has this trigger. Narrow the scope or dismiss the duplicate.');
    if (item.active) {item.history.push(item.active);remember(item.active.digest);}
    item.active=next;
    delete item.draft;
  } else if(action.type==='confirm' && item.active && !item.draft) {
    item.active.approvedAt=Date.now();
  } else if (action.type==='dismiss' && item.draft) {
    muteNewFeedback(item.draft,item.active);
    remember(item.draft.digest);
    delete item.draft;
  } else if (action.type==='undo' && item.active && !item.draft) {
    muteNewFeedback(item.active,item.history.at(-1));
    remember(item.active.digest);
    item.active=item.history.pop();
    if(item.active) db.muted=db.muted.filter(x=>x!==item.active.digest);
  } else throw Error('Action unavailable. Refresh and try again.');
  db.items=db.items.filter(x=>x.active||x.draft);
  return {kind:action.type,id:item.id};
}
