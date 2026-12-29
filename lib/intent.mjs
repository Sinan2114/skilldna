// A small bilingual nearest-neighbour model. Learn the vocabulary and inverse
// document frequencies from the bundled examples once per process. No user
// prompts in the training set. A weak or ambiguous result is an abstention.
const rows = [];
const weights = new Map();
function features(sentence) {
  const words = sentence.split(' ');
  const out = new Set();
  for (const word of words) {
    if (word.length < 3 || /^(the|and|for|bir|çok|too|her|this|your|benim)$/.test(word)) continue;
    out.add('w:'+word);
    const token = '^'+word+'$';
    for(let i=0;i+3<=token.length;i++) out.add(token.slice(i,i+3));
  }
  return out;
}
function length(vector) {
  let sum=0;
  for(const f of vector) sum+=weights.get(f)??4;
  return Math.sqrt(sum)||1;
}
export function train(patterns, normalize) {
  rows.length=0;
  weights.clear();
  for(const pattern of patterns) for(const lang of ['en','tr']) {
    for(const sentence of pattern[lang].feedback) {
      const vector=features(normalize(sentence));
      rows.push({pattern,lang,vector});
      for(const f of vector) weights.set(f,(weights.get(f)??0)+1);
    }
  }
  for(const [f,n] of weights) weights.set(f,(1+Math.log((1+rows.length)/(1+n)))*(f.startsWith('w:')?2:1));
  for(const row of rows) row.length=length(row.vector);
}

export function predict(text) {
  if(text.length>120 || text.split(' ').length>14 ||
    /\b(?:never|no|not|isn t|doesn t|don t|fixed|solved|resolved|without|stop|avoid|example|quote|discuss|explain|translate|test|anymore|gone|working)\b/u.test(text) ||
    /(?:^| )(?:artık|yok|istemiyorum|düzeldi|geçmiyor|değil|örnek|çevir|anlat|olmasın|sorunsuz)(?: |$)/u.test(text) ||
    /(?:mıyor|miyor|muyor|müyor|medi|madı|değil|çözüldü|düzelttim)(?: |$)/u.test(text)) return;
  const input=features(text);
  const size=length(input);
  const best=new Map();
  for(const row of rows) {
    if(!row.pattern.context.test(text)) continue;
    let dot=0;
    for(const f of input) if(row.vector.has(f)) dot+=weights.get(f);
    const score=dot/(size*row.length);
    if(score>(best.get(row.pattern.key)?.score??0)) best.set(row.pattern.key,{...row,score});
  }
  const [a,b]=[...best.values()].sort((x,y)=>y.score-x.score);
  if(!a || a.score<0.58 || a.score-(b?.score??0)<0.12) return;
  return {key:a.pattern.key,topic:a.pattern.topic,rule:a.pattern[a.lang].rule,lang:a.lang};
}
