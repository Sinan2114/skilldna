import {classify} from './engine.mjs';
import {packs,base,json} from './store.mjs';
import fs from 'node:fs';
import path from 'node:path';

export function check() {
  let count=0;
  function expect(text,kind,name) {
    const result=classify(text,packs);
    if(result.kind!==kind) throw Error(name+': expected '+kind+', got '+result.kind+' for '+text);
    count++;
  }
  const names=new Set();
  for(const pack of packs) {
    if (!pack.name || names.has(pack.name)) throw Error('Each pack needs its own name.');
    names.add(pack.name);
    for(const key of ['durable','temporary','actions']) {
      const arr=pack[key];
      if(!Array.isArray(arr)||!arr.length||arr.some(v=>typeof v!=='string'||!v.trim())||arr.length!==new Set(arr).size)
        throw Error(pack.name+': expected unique non-empty '+key+' phrases.');
    }
    expect(pack.positive,'explicit',pack.name);
    expect(pack.negative,'ignore',pack.name);
    if(classify(pack.positive,[pack]).kind!=='explicit') throw Error('Example relies on a different pack: '+pack.name);
  }
  const dir=path.join(base,'cases');
  if(fs.existsSync(dir)) for (const name of fs.readdirSync(dir).filter(x=>x.endsWith('.json'))) {
    const pair=json(path.join(dir,name));
    if(typeof pair.why!=='string'|| !pair.why.trim() || !pair.learn?.trim() || !pair.skip?.trim()) throw Error('Add learn, skip and why to '+name);
    expect(pair.learn,'explicit',name);
    expect(pair.skip,'ignore',name);
  }
  return {languages:names.size,examples:count};
}
