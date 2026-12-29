import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';
import { classify, empty, ingest, decide, renderSkill, addLesson, normalize } from './engine.mjs';
import {importActive,specific} from './profile.mjs';
import {reflect,notice} from './memory.mjs';
import {suggest} from './library.mjs';
import {autoFeedback,recordFeedback} from './auto.mjs';

export const base=fileURLToPath(new URL('../',import.meta.url));
export const json=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
export const packs=fs.readdirSync(path.join(base,'packs')).filter(n=>n.endsWith('.json')).sort()
  .map(n=>json(path.join(base,'packs',n)));
export const digest=value=>createHash('sha256').update(value).digest('hex');
export const read=file=>fs.existsSync(file)?fs.readFileSync(file,'utf8'):null;
export const pretty=obj=>JSON.stringify(obj,null,2)+'\n';
export const places={claude:'.claude/skills',codex:'.agents/skills',cursor:'.cursor/skills',copilot:'.copilot/skills'};
export const home=root=>path.join(root,'.skilldna');
export const config=root=>json(path.join(home(root),'config.json'));

export function guard(root,file) {
  const rel=path.relative(root,file);
  if (!rel || rel==='..' || rel.startsWith('..'+path.sep) || path.isAbsolute(rel)) throw Error('Path outside project.');
  let dir=root;
  for (const piece of rel.split(path.sep)) {
    dir=path.join(dir,piece);
    if (fs.lstatSync(dir,{throwIfNoEntry:false})?.isSymbolicLink()) throw Error('Refusing a symbolic link: '+rel);
  }
}

export function write(file,text) {
  fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
  const temp=file+'.'+randomUUID()+'.tmp';
  try {
    fs.writeFileSync(temp,text,{mode:fs.statSync(file,{throwIfNoEntry:false})?.mode ?? 0o600, flag:'wx'});
    fs.renameSync(temp,file);
  } finally {if(fs.existsSync(temp)) fs.unlinkSync(temp);}
}

// Preflight all paths before touching either host, then roll back on an I/O error.
export function commit(root,changes) {
  const prepared=changes.map(([file,before,after])=>{
    guard(root,file);
    if (read(file)!==before) throw Error('File changed outside SkillDNA. Kept your edits: '+path.relative(root,file));
    return {file,before,after};
  });
  const set=(file,content)=>content===null?fs.unlinkSync(file):write(file,content);
  const done=[];
  try {
    for (const part of prepared) {
      if(part.before===part.after) continue;
      set(part.file,part.after);
      done.push(part);
    }
  } catch(error) {
    for (const part of done.reverse()) set(part.file,part.before);
    throw error;
  }
}

export function state(root) {
  const file=path.join(home(root),'state.json');
  guard(root,file);
  const db=fs.existsSync(file)?json(file):empty();
  if(db.schema!==1 || !Array.isArray(db.items)) throw Error('Unsupported state format.');
  return db;
}

function documents(root,db,targets) {
  const files=new Map();
  for (const {id,active,draft} of db.items) {
    if(draft) files.set(path.join(home(root),'drafts',id,'SKILL.md'),renderSkill(id,draft));
    if(active) for(const target of targets) {
      if (!Object.hasOwn(places,target)) throw Error('Invalid destination.');
      files.set(path.join(root,places[target],id,'SKILL.md'),renderSkill(id,active));
    }
  }
  return files;
}

export function locked(root,run) {
  const file=path.join(home(root),'write.lock');
  guard(root,file);
  fs.mkdirSync(home(root),{recursive:true,mode:0o700});
  let fd;
  for(let i=0;i<40;i++) {
    try {fd=fs.openSync(file,'wx');break;}
    catch(e) {
      if(e.code!=='EEXIST') throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,25);
    }
  }
  if(fd===undefined) throw Error('Busy. Try again or check .skilldna/write.lock after an interrupted run.');
  try {return run();}
  finally {fs.closeSync(fd);fs.unlinkSync(file);}
}

export function update(root,action) {
  return locked(root,()=>{
    const cfg=config(root);
    const db=state(root);
    if(action.version!==undefined && db.version!==action.version) throw Error('Queue changed. Refresh to see the latest version.');
    const before=documents(root,db,cfg.targets);
    const initial=JSON.stringify(db);
    let result;
    if(cfg.global && ['observe','lesson','feedback'].includes(action.type) && specific(action.text))
      return {kind:'ignore',reason:'Project-specific instruction.'};
    if(action.type==='notice') {
      result=notice(db,action,cfg,packs,digest);
    } else if(action.type==='reflect') {
      result=reflect(db,action,cfg,packs,digest);
    } else if(action.type==='library') {
      result=suggest(db,action.name,digest);
    } else if(action.type==='import') {
      if(!cfg.global || !cfg.enabled || action.from===root) throw Error('Choose a source project and an enabled global installation.');
      result=importActive(db,state(action.from),digest);
    } else if(action.type==='feedback') {
      const signal=autoFeedback(action.text,packs);
      if(!cfg.enabled || !cfg.auto || !signal?.topic) return {kind:'ignore'};
      result=recordFeedback(db,signal,digest,action.session);
    } else if(action.type==='observe') {
      if(typeof action.text!=='string') throw Error('Expected a user instruction.');
      const signal=classify(action.text,packs);
      if(signal.kind==='ignore') return signal;
      result=ingest(db,signal,digest(signal.key),action.session?digest(String(action.session)):null);
    } else if(action.type==='lesson') {
      const note=action.text;
      if(typeof note!=='string') throw Error('Provide a lesson.');
      const signal=classify(note,packs);
      if(signal.kind==='ignore' && signal.reason.startsWith('One-off')) return signal;
      result=addLesson(db,action.id,note,digest(action.id+' '+normalize(note)));
    } else result=decide(db,action);
    if(cfg.global) for(const {draft} of db.items) {
      if(draft && !draft.global) {
        draft.global=true;
        draft.when=draft.when.replace(' in this project','').replace('this project instruction','this user preference');
      }
    }
    if(initial===JSON.stringify(db)) return result;
    const next=documents(root,db,cfg.targets);
    const changes=[];
    for(const file of new Set([...before.keys(),...next.keys()])) {
      if(before.get(file)!==next.get(file)) changes.push([file,before.get(file)??null,next.get(file)??null]);
    }
    const file=path.join(home(root),'state.json');
    db.version++;
    changes.push([file,read(file),pretty(db)]);
    commit(root,changes);
    return result;
  });
}
