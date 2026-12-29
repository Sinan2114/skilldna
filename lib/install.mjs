import {renderSkill} from './engine.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {base,config,guard,commit,home,locked,pretty,read,state,places,digest} from './store.mjs';

import {library} from './library.mjs';
import os from 'node:os';
export const userRoot=()=>fs.realpathSync(os.homedir());
const settings=(target,global)=>global && target==='claude'?'.claude/settings.json':files[target];
const files={claude:'.claude/settings.local.json',codex:'.codex/hooks.json',cursor:'.cursor/hooks.json',copilot:null};
const nodeScript='bin/skilldna.mjs';

function command(root,global=false) {
  // Double quotes work for simple absolute paths on Windows and POSIX.
  const script=path.join(home(root),'app',nodeScript).replaceAll('\\','/');
  if(/["\x00-\x1f$`%!]/u.test(script+(global?process.execPath:''))) throw Error('Please use paths without shell substitutions or double quotes.');
  const node=global && process.platform!=='win32'?'"'+process.execPath+'"':'node';
  return node+' "'+script+'" hook';
}

function hookChange(root,target,previous,next,global) {
  const file=path.join(root,settings(target,global));
  guard(root,file);
  const original=read(file);
  const raw=original ?? '{}';
  const data=JSON.parse(raw.replace(/^\uFEFF/,''));
  if(!data || typeof data!=='object' || Array.isArray(data)) throw Error('Expected a JSON object in '+file);
  if(target==='cursor') {
    if(data.version!==undefined && data.version!==1) throw Error('Unsupported Cursor hooks version.');
    const hooks=data.hooks??={};
    const entries=hooks.beforeSubmitPrompt??[];
    if(!Array.isArray(entries)||typeof hooks!=='object'||Array.isArray(hooks)) throw Error('Unexpected Cursor hook configuration.');
    const keep=entries.filter(row=>![previous,next].filter(Boolean).includes(row?.command));
    if(!next && entries.length===keep.length) return [file,original,original];
    if(next) {
      data.version=1;
      keep.push({command:next});
    }
    if(keep.length) hooks.beforeSubmitPrompt=keep;
    else delete hooks.beforeSubmitPrompt;
    if(!Object.keys(hooks).length) delete data.hooks;
    return [file,original,!next && Object.keys(data).every(k=>k==='version')?null:pretty(data)];
  }
  const hooks=data.hooks??={};
  if(typeof hooks!=='object'||Array.isArray(hooks)) throw Error('Unexpected hooks in '+file);
  const entries=hooks.UserPromptSubmit??=[];
  if(!Array.isArray(entries)) throw Error('Unexpected UserPromptSubmit in '+file);
  const keep=entries.filter(row=>{
    const only=row?.hooks?.length===1 && row.hooks[0];
    return !(only && only.type==='command' && [previous,next].filter(Boolean).includes(only.command));
  });
  if(next) keep.push({hooks:[{type:'command',command:next,timeout:5}]});
  if(keep.length) hooks.UserPromptSubmit=keep;
  else delete hooks.UserPromptSubmit;
  if(Object.keys(hooks).length===0) delete data.hooks;
  if(!next && keep.length===entries.length) return [file,original,original];
  const text=previous && !next && !Object.keys(data).length ? null : pretty(data);
  return [file,original,text];
}

export function init(root,targets,auto=false,global=false) {
  if(global!==(root===userRoot())) throw Error('Use init --global for the user profile. Choose another directory for a project.');
  if(global) for(const [target,key,dir] of [['codex','CODEX_HOME','.codex'],['claude','CLAUDE_CONFIG_DIR','.claude']]) {
    if(targets.includes(target) && process.env[key] && path.relative(path.join(root,dir),path.resolve(process.env[key])))
      throw Error('Custom '+key+' detected. Global setup supports standard host directories only.');
  }
  if(!targets.length || targets.some(t=>!Object.hasOwn(files,t))) throw Error('Choose claude, codex, cursor, copilot, both or all.');
  if(!global && targets.some(t=>['cursor','copilot'].includes(t))) throw Error('Use setup for Cursor and Copilot.');
  const cmd=command(root,global);
  return locked(root,()=>{
    const cfgFile=path.join(home(root),'config.json');
    const old=read(cfgFile)===null?null:config(root);
    if(old && Boolean(old.global)!==global) throw Error('Existing installation has a different scope.');
    if(old && old.targets.some(t=>!targets.includes(t))) throw Error('Keep existing targets or use setup all to extend the installation.');
    const changes=[];
    const existing={};
    const skill=read(path.join(base,'skills','skilldna','SKILL.md'));
    if(!skill) throw Error('Run init from a complete SkillDNA distribution.');
    for(const target of targets) {
      if(target!=='copilot') {
        const suffix=target==='cursor'?' cursor':'';
        const change=hookChange(root,target,old?.command?old.command+suffix:null,cmd+suffix,global);
        existing[target]=old?.existing[target]??(change[1]!==null);
        changes.push(change);
      }
      if(old && !old.targets.includes(target)) for(const {id,active} of state(root).items) {
        if(!active) continue;
        const file=path.join(root,places[target],id,'SKILL.md');
        guard(root,file);
        const content=renderSkill(id,active);
        const prior=read(file);
        if(prior!==null && prior!==content) throw Error('Existing skill at '+file);
        changes.push([file,prior,content]);
      }
      const entry=path.join(root,places[target],'skilldna','SKILL.md');
      guard(root,entry);
      const prior=read(entry);
      if(prior!==null && prior!==skill && digest(prior)!==old?.skillHash) throw Error('A custom skilldna skill already exists at '+entry);
      changes.push([entry,prior,skill]);
    }
    // Pin a local runtime. No npx, network or dependency resolution on each prompt.
    for (const dir of ['lib','packs','studio','bin']) {
      for(const name of fs.readdirSync(path.join(base,dir))) {
        if(!/\.(mjs|json|html|css|js)$/.test(name)) continue;
        const file=path.join(home(root),'app',dir,name);
        guard(root,file);
        if(!old && read(file)!==null) throw Error('Existing runtime file: '+name);
        changes.push([file,read(file),read(path.join(base,dir,name))]);
      }
    }
    for(const {id} of library()) {
      const file=path.join(home(root),'app','skills',id,'SKILL.md');
      guard(root,file);
      if(!old && read(file)!==null) throw Error('Existing library file: '+id);
      changes.push([file,read(file),read(path.join(base,'skills',id,'SKILL.md'))]);
    }
    const localIgnore=path.join(home(root),'.gitignore');
    if(read(localIgnore)===null) changes.push([localIgnore,null,'*\n']);
    const skillCopy=path.join(home(root),'app','skills','skilldna','SKILL.md');
    guard(root,skillCopy);
    changes.push([skillCopy,read(skillCopy),skill]);
    if(!global) {
      const ignore=path.join(root,'.gitignore');
      guard(root,ignore);
      const from=read(ignore);
      const lines=['/.skilldna/',...targets.flatMap(t=>['/'+files[t],'/'+places[t]+'/dna-*/','/'+places[t]+'/skilldna/'])];
      const missing=lines.filter(line=>!(from??'').split(/\r?\n/).includes(line));
      if(missing.length) changes.push([ignore,from,(from ? from+'\n':'')+'# SkillDNA local files\n'+missing.join('\n')+'\n']);
    }
    changes.push([cfgFile,read(cfgFile),pretty({schema:1,global,targets,command:cmd,existing,enabled:true,auto,skillHash:digest(skill)})]);
    commit(root,changes);
    return cmd;
  });
}

export function uninstall(root) {
  return locked(root,()=>{
    const cfg=config(root);
    if(!cfg.enabled) return;
    const changes=cfg.targets.filter(t=>t!=='copilot').map(t=>{
      const row=hookChange(root,t,cfg.command+(t==='cursor'?' cursor':''),null,cfg.global);
      if(cfg.existing[t] && row[2]===null && row[1]!==null) row[2]='{}\n';
      return row;
    });
    const cfgFile=path.join(home(root),'config.json');
    for(const t of cfg.targets) {
      const entry=path.join(root,places[t],'skilldna','SKILL.md');
      guard(root,entry);
      const content=read(entry);
      if(content && digest(content)===cfg.skillHash) changes.push([entry,content,null]);
    }
    changes.push([cfgFile,read(cfgFile),pretty({...cfg,enabled:false})]);
    commit(root,changes);
  });
}

export function status(root) {
  const cfg=config(root);
  const db=state(root);
  return {enabled:cfg.enabled,global:!!cfg.global,auto:cfg.auto===true,targets:cfg.targets.map(t=>{
    if(t==='copilot') return {name:t,installed:!!read(path.join(root,places[t],'skilldna','SKILL.md')),mode:'skills only'};
    const file=path.join(root,settings(t,cfg.global));
    if(t==='cursor') return {name:t,installed:JSON.parse((read(file)??'{}').replace(/^\uFEFF/,'')).hooks?.beforeSubmitPrompt?.some(h=>h.command===command(root,cfg.global)+' cursor')??false};
    const installed=JSON.parse((read(file)??'{}').replace(/^\uFEFF/,'')).hooks?.UserPromptSubmit?.some(
      group=>group.hooks?.some(h=>h.command===command(root,cfg.global)))??false;
    return {name:t,installed};
  }),watching:Object.keys(db.signals).length+(db.concepts?.length??0),drafts:db.items.filter(t=>t.draft).length,
    active:db.items.filter(t=>t.active).length,version:db.version};
}
