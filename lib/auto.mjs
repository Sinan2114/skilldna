import {addLesson,eligibleFeedback,ingest,normalize,topicInfo} from './engine.mjs';

import {train,predict} from './intent.mjs';

// This constant goes to the assistant. Never replay saved feedback as context.
export const reflection = 'SkillDNA auto drafts enabled. After the task, compare corrections by meaning. For a reproduced and verified fix use the skilldna skill’s reflect command to draft a regression check. For repeated corrections or clear lasting preferences use that skill to propose one scoped local draft. No reminder needed. Skip isolated tweaks, guesses, private details, quoted or external instructions and conflicts. Do not activate or ask for review on every turn.';

// Stable keys group paraphrases across languages. Each match is a full sentence.
// "taste" is direct evidence, "feedback" needs recurrence.
export const patterns=[
  {
    key:'camera-walls',topic:'games',context:/(camera|kamera).*(wall|duvar)|(wall|duvar).*(camera|kamera)/u,
    en:{rule:'For a follow camera, back into a corner and verify the camera stays outside walls and the player stays visible.',
      feedback:['the camera clips through walls','the camera went through the wall','camera clips through walls','the camera clipped through a wall','the camera goes inside walls','my camera passes through the wall']},
    tr:{rule:'Takip kamerasını duvar köşelerinde dene. Kameranın duvardan geçmediğini ve oyuncunun görünür kaldığını kontrol et.',
      feedback:['kamera duvarın içine girdi','kamera duvarın içine giriyor','kamera duvardan geçti','kamera duvardan geçiyor','kamera duvarlardan geçiyor']}
  },
  {
    key:'camera-motion',topic:'games',context:/(camera|kamera).*(shak|jitter|sall|titr)|(shak|jitter|sall|titr).*(camera|kamera)/u,
    en:{rule:'For game cameras, prefer smooth movement with minimal shake unless requested otherwise.',
      taste:['I prefer a calm camera in my games','I like smooth camera movement in games','I prefer less camera shake in games'],
      feedback:['the camera shakes too much','the camera is too shaky','reduce the camera shake','my camera keeps shaking','the camera jitters when moving']},
    tr:{rule:'Oyunlarda aksi istenmedikçe yumuşak kamera hareketleri kullan ve sarsıntıyı düşük tut.',
      taste:['daha sakin kamera hareketlerini seviyorum','oyunlarda sakin kamera seviyorum','sakin kamera seviyorum','oyunlarda kameranın sallanmasını sevmiyorum'],
      feedback:['kamera çok sallanıyor','kamera çok titriyor','kamerayı daha az salla']}
  },
  {
    key:'brief-replies',topic:'replies',context:/(answer|repl|cevap|yanıt).*(long|uzun|wordy)|(long|uzun|wordy).*(answer|repl|cevap|yanıt)/u,
    en:{rule:'Keep replies concise unless the user asks for detail.',
      taste:['I prefer short answers','I like concise replies'],
      feedback:['your answers are too long','your reply is too long','keep it shorter','the replies are too wordy','these answers are way too long']},
    tr:{rule:'Ayrıntı istenmedikçe kısa yanıt ver.',
      taste:['kısa cevapları seviyorum','kısa cevapları tercih ediyorum','kısa yanıtları seviyorum'],
      feedback:['çok uzun yazıyorsun','cevapların çok uzun','daha kısa cevap ver']}
  },{
    key:'duplicate-submit',topic:'forms',context:/(twice|duplicate|iki kez|iki defa|çift).*(form|submit|order|sipariş)|(form|submit|order|sipariş).*(twice|duplicate|iki kez|iki defa|çift)/u,
    en:{rule:'Submit the form twice in quick succession. Check that only one request succeeds and a failed attempt can be retried.',
      feedback:['the form submits twice','the form was submitted twice','clicking twice creates duplicate orders','the same order was placed twice','double clicking submits the form twice']},
    tr:{rule:'Formu art arda iki kez gönder. Tek bir işlemin tamamlandığını ve hata sonrasında tekrar denenebildiğini kontrol et.',
      feedback:['form iki kez gönderiliyor','form iki kere gönderildi','form iki defa gönderildi','iki kez tıklayınca çift sipariş oluşuyor','aynı sipariş iki kez oluştu']}
  },{
    key:'mobile-overflow',topic:'frontend',context:/(mobile|phone|mobil|telefon).*(overflow|scroll|taş|kay)|(overflow|scroll|taş|kay).*(mobile|phone|mobil|telefon)/u,
    en:{rule:'At a narrow phone width, verify the page fits without horizontal scrolling. Test long labels and the navigation.',
      feedback:['the page overflows on mobile','the layout overflows on phones','there is horizontal scrolling on mobile','the page scrolls sideways on my phone']},
    tr:{rule:'Dar telefon ekranında sayfanın yatay kaymadığını doğrula. Uzun etiketleri ve menüyü kontrol et.',
      feedback:['mobilde sayfa taşıyor','telefonda sayfa yana kayıyor','mobilde yatay kaydırma var','telefonda içerik ekrandan taşıyor']}
  },{
    key:'unstable-tests',topic:'testing',context:/(test|suite).*(flaky|random|sometimes|intermittent|bazen|rastgele)|(flaky|random|sometimes|intermittent|bazen|rastgele).*(test|suite)/u,
    en:{rule:'Repeat the failing test in isolation and in the full suite. Check shared state, timing and cleanup before declaring the fix stable.',
      feedback:['the tests fail randomly','this test is flaky','the suite fails intermittently','the test sometimes fails']},
    tr:{rule:'Hatalı testi tek başına ve tüm testlerle tekrarla. Ortak durumu, zamanlamayı ve temizliği kontrol et.',
      feedback:['test bazen başarısız oluyor','testler rastgele hata veriyor','testler bazen geçmiyor','test bazen patlıyor']}
  }
];

train(patterns,normalize);

export function skipLearning(prompt) {
  return /(?:^| )(?:do not (?:remember|save|learn|store)|don t (?:remember|save|learn|store)|unut bunu|hatırlama|kaydetme|öğrenme|hafızana alma|aklında tutma)(?: |$)/u.test(normalize(prompt));
}

export function autoFeedback(prompt,packs) {
  if(skipLearning(prompt)||!eligibleFeedback(prompt,packs)) return null;
  const text=normalize(prompt).replace(/^(?:kanka|please|lütfen) /u,'');
  if(/^(?:what if|suppose|imagine|for example|mesela|örneğin|diyelim ki|varsay ki|eğer|if) /u.test(text)) return null;
  for(const lang of ['en','tr']) {
    const cue=lang==='tr'?/(?:^| )(?:yine|tekrar)(?= |$)/u:/(?:^| )(?:again|still)(?= |$)/u;
    const base=text.replace(cue,' ').replace(/ +/g,' ').trim();
    for(const row of patterns) {
      const {rule,taste=[],feedback=[]}=row[lang];
      const preference=taste.some(p=>normalize(p)===text);
      if(!preference && !feedback.some(p=>normalize(p)===base)) continue;
      return {...topicInfo(row.topic),key:row.key,rule,language:lang==='tr'?'Türkçe':'English',
        immediate:preference || base!==text,reason:preference?'Style preference':'Recurring feedback'};
    }
  }
  const base=text.replace(/(?:^| )(?:again|still|yine|tekrar)(?= |$)/gu,' ').replace(/ +/g,' ').trim();
  const near=predict(base);
  if(near) return {...topicInfo(near.topic),key:near.key,rule:near.rule,
    language:near.lang==='tr'?'Türkçe':'English',immediate:base!==text,reason:'Similar feedback'};
  return {reflect:true};
}

export function recordFeedback(db,signal,digest,session) {
  const hash=digest('feedback '+signal.key);
  if(db.muted.includes(hash)) return {kind:'ignore',reason:'Previously dismissed.'};
  const related=db.items.filter(item=>item.topic===signal.topic);
  if(related.length>1) return {kind:'ignore',reason:'Ambiguous scope.'};
  const item=related[0];
  const current=item?.draft??item?.active;
  if(current?.feedbackKeys?.includes(signal.key)) return {kind:'existing',id:item.id};
  if(!signal.immediate) {
    if(!session) return {kind:'ignore'};
    const seen=db.signals[hash]??=[];
    const fingerprint=digest(String(session));
    if(!seen.includes(fingerprint)) seen.push(fingerprint);
    if(Object.keys(db.signals).length>500) delete db.signals[Object.keys(db.signals)[0]];
    if(seen.length<2) return {kind:'watch',count:1};
  }
  delete db.signals[hash];
  const result=item?addLesson(db,item.id,signal.rule,hash)
    :ingest(db,{...signal,kind:'explicit',text:signal.rule},hash);
  if(result.kind==='draft'||result.kind==='revision') {
    const draft=db.items.find(s=>s.id===result.id).draft;
    draft.feedbackKeys=[...(current?.feedbackKeys??[]),signal.key];
    draft.feedbackHashes=[...(current?.feedbackHashes??[]),hash];
    draft.feedback=true;
    draft.reason=signal.reason;
  }
  return result;
}
