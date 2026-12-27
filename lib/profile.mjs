import fs from 'node:fs';
import path from 'node:path';
import {normalize,excluded,ingest,renderSkill,topicFor} from './engine.mjs';

// Leave legacy installations in charge of their own drafts. Never execute
// project code or load project data into the user profile from a prompt.
export function projectOwnsHook(cwd,root) {
  if(!cwd || !path.isAbsolute(cwd)) return true;
  for(let dir=path.resolve(cwd);path.relative(root,dir)!=='';dir=path.dirname(dir)) {
    const file=path.join(dir,'.skilldna','config.json');
    if(fs.existsSync(file)) {
      try {
        const info=fs.lstatSync(file);
        if(!info.isFile() || info.size>32768) return true;
        const cfg=JSON.parse(fs.readFileSync(file,'utf8'));
        if(cfg.enabled) return true;
      } catch {return true;}
    }
    if(path.dirname(dir)===dir) break;
  }
  return false;
}

export function specific(text) {
  return /(?:^| )(?:this (?:project|repo|repository|client|workspace)|bu (?:proje|projeye|projede|projenin|repoda|repo|müşteri)|sadece burada|only here|este proyecto|ce projet|diesem projekt)(?: |$)/u.test(normalize(text));
}

export function recall(db,text) {
  const topic=topicFor(text);
  if(!topic) return '';
  const ids=db.items.filter(s=>s.active && s.topic===topic && /^dna-[a-z0-9-]{1,58}$/.test(s.id)).slice(0,3).map(s=>s.id);
  return ids.length?'SkillDNA user preferences: consult the approved user skills '+ids.join(', ')+' if their triggers apply. Current instructions and project requirements take priority.':'';
}

export function importActive(db,source,digest) {
  const results=[];
  for(const {active,topic} of source.items) {
    if(!active) continue;
    const {when,rule}=active;
    if(typeof when!=='string'||typeof rule!=='string'||!when.trim()||!rule.trim()||
       rule.length>3000||when.length>340||excluded(when)||specific(rule)||
       rule.split('\n').some(line=>line.trim()&&excluded(line.trim()))) {
      results.push({kind:'ignore',reason:'Review project-specific or private text locally.'});
      continue;
    }
    const scope=when.replace(' in this project','');
    const known=typeof topic==='string' && /^[a-z-]{1,32}$/.test(topic)?topic:null;
    const same=db.items.find(s=>(known && s.topic===known)||[s.active,s.draft].some(v=>v&&normalize(v.when)===normalize(scope)));
    if(same) {
      results.push({kind:'existing',id:same.id,reason:'Review matching scope manually.'});
      continue;
    }
    renderSkill('dna-import',{when:scope,rule});
    const key=normalize(scope)+' :: '+normalize(rule);
    results.push(ingest(db,{kind:'explicit',topic:known,scope:normalize(scope),title:scope.slice(0,48),
      when:scope,text:rule,rule,language:'Imported',reason:'Imported for review'},digest(key)));
  }
  return results;
}
