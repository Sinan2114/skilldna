import fs from 'node:fs';
import path from 'node:path';
import {base,guard,read} from './store.mjs';
import {ingest,normalize,renderSkill} from './engine.mjs';

export function library() {
  const folder=path.join(base,'skills');
  return fs.readdirSync(folder,{withFileTypes:true}).filter(e=>e.isDirectory()&&e.name!=='skilldna')
    .map(({name})=>{
      if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)||name.length>64) throw Error('Invalid library folder.');
      const file=path.join(folder,name,'SKILL.md');
      guard(base,file);
      const text=read(file)?.replaceAll('\r\n','\n');
      const match=text?.match(/^---\nname: ([^\n]+)\ndescription: ([^\n]+)\n---\n+([\s\S]+)$/);
      if(!match || match[1]!==name) throw Error('Check frontmatter for '+name);
      const [,id,when,body]=match;
      const rule=body.trim();
      renderSkill('dna-library',{when,rule});
      return {id,when,rule,title:rule.split('\n')[0].replace(/^# /,'')};
    }).sort((a,b)=>a.id.localeCompare(b.id));
}

export function suggest(db,name,digest) {
  const e=library().find(x=>x.id===name);
  if(!e) throw Error('Unknown library skill. Run library to see options.');
  return ingest(db,{kind:'explicit',scope:'library '+e.id,title:e.title,when:e.when,rule:e.rule,
    text:e.when,language:'Library',reason:'Community library'},digest('library '+e.id+' '+normalize(e.rule)));
}
