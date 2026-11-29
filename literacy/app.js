/* ============================================================
   أحمد عصام - Interactive prototype
   RAG engine (BM25 + Arabic/Egyptian normalization) + gamification
   No server, no API keys. Data stays in localStorage.
   ============================================================ */
(() => {
'use strict';

/* ---------------- constants ---------------- */
const STORE_KEY = 'ahmed_issam_app_v1';
const LEVELS = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200];
const LEVEL_NAMES = ['مبتدئ','مستكشف','دارس','ممارس','باني','صانع','محترف','خبير','معلم','أسطورة'];

const WORLDS = [
  { id:'basics',    emoji:'🌱', name:'عالم البدايات',    desc:'الذكاء الاصطناعي من الصفر: يعني إيه، وإزاي بيفكر.', unlock:0 },
  { id:'prompting', emoji:'✍️', name:'عالم الأوامر',     desc:'هندسة الأوامر: تتكلم مع الآلة فتسمعك صح.', unlock:80 },
  { id:'tools',     emoji:'🧰', name:'عالم الأدوات',     desc:'ChatGPT وClaude وGemini وCopilot: مين يعمل إيه.', unlock:180 },
  { id:'agents',    emoji:'🤖', name:'عالم الوكلاء',     desc:'وكلاء ومهارات وربط المنصات ببعضها.', unlock:320 },
  { id:'building',  emoji:'🏗️', name:'عالم البناء',      desc:'لاندنج بيدج وموقع كامل من غير كود.', unlock:500 },
  { id:'safety',    emoji:'🛡️', name:'عالم الأمان والفلوس', desc:'خصوصيتك، التحقق من المعلومة، والربح.', unlock:700 }
];

const BADGES = [
  { id:'first_question', ico:'🎯', name:'أول سؤال' },
  { id:'curious',        ico:'🔍', name:'فضولي' },
  { id:'quiz_master',    ico:'🧠', name:'عقل شغال' },
  { id:'prompt_pro',     ico:'✍️', name:'مهندس الأوامر' },
  { id:'world_done',     ico:'🏁', name:'عالم كامل' },
  { id:'streak3',        ico:'🔥', name:'3 أيام ورا بعض' },
  { id:'source_lover',   ico:'📚', name:'عاشق المصادر' },
  { id:'builder',        ico:'🏗️', name:'باني' },
  { id:'level5',         ico:'⭐', name:'ممارس' }
];

const TOOLS = [
  { key:'chatgpt', logo:'G', name:'ChatGPT', tag:'الأشهر', desc:'مشاريع، مصادر، صور، صوت، ووكلاء. أقوى منظومة عامة.', q:'اشرحلي ChatGPT بيشتغل إزاي وإيه اللي يميزه' },
  { key:'claude',  logo:'C', name:'Claude',  tag:'الكتابة', desc:'قوي في النصوص الطويلة والتحليل والأكواد المنظمة.', q:'الفرق بين Claude وChatGPT إيه؟' },
  { key:'gemini',  logo:'✦', name:'Gemini',  tag:'جوجل', desc:'متكامل مع بحث جوجل وWorkspace ويوتيوب.', q:'Gemini بيختلف عن ChatGPT في إيه؟' },
  { key:'copilot', logo:'⊞', name:'Copilot', tag:'مايكروسوفت', desc:'داخل Word وExcel وOutlook وفريق العمل.', q:'Copilot مفيد في الشغل إزاي؟' },
  { key:'lovable', logo:'L', name:'Lovable', tag:'بدون كود', desc:'توصف الموقع بالكلام، يبنيه لك ويعدّله.', q:'إزاي أبني لاندنج بيدج على Lovable؟' },
  { key:'bolt',    logo:'⚡', name:'Bolt',    tag:'بدون كود', desc:'بناء تطبيقات ويب سريعة من وصف نصي.', q:'Bolt ينفع لمشروع صغير؟' },
  { key:'replit',  logo:'R', name:'Replit',  tag:'كود + نشر', desc:'بيئة كود كاملة في المتصفح مع نشر بضغطة.', q:'إزاي أنشر موقع من Replit؟' },
  { key:'agents',  logo:'◎', name:'وكلاء الذكاء', tag:'متقدم', desc:'تخلي الذكاء الاصطناعي ينفّذ مهام ويربط أدوات.', q:'يعني إيه وكيل ذكاء اصطناعي؟' }
];

/* ---------------- state ---------------- */
const defaultState = () => ({
  name:'', goal:'', xp:0, streak:1, lastActive:'', lessons:{}, quizzes:{}, badges:[],
  msgCount:0, sourceViews:0, questDate:'', questCount:0, labs:0, messages:[], createdAt:Date.now()
});
let S = load();

function load(){
  try{
    const raw = localStorage.getItem(STORE_KEY);
    if(!raw) return defaultState();
    const s = Object.assign(defaultState(), JSON.parse(raw));
    // streak rollover
    const today = dayKey(new Date());
    if(s.lastActive && s.lastActive !== today){
      const y = dayKey(new Date(Date.now()-86400000));
      s.streak = (s.lastActive === y) ? (s.streak||0)+1 : 1;
      s.lastActive = today;
    }
    if(!s.lastActive) s.lastActive = today;
    // quest rollover
    if(s.questDate !== today){ s.questDate = today; s.questCount = 0; }
    return s;
  }catch(e){ return defaultState(); }
}
function save(){ try{ localStorage.setItem(STORE_KEY, JSON.stringify(S)); }catch(e){} }
function dayKey(d){ return d.toISOString().slice(0,10); }

/* ---------------- utils ---------------- */
const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));
const esc = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nowTime = () => new Date().toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'});
const num = (s='') => `<bdi dir="ltr">${esc(s)}</bdi>`;

function toast(msg, accent){
  const t = $('#toast');
  t.innerHTML = accent ? msg.replace(accent, `<span class="accent">${esc(accent)}</span>`) : esc(msg);
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(()=>t.classList.remove('show'), 2600);
}

/* ---------------- Arabic / Egyptian normalization ---------------- */
const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const EGYPT_MAP = [
  ['عايزة','اريد'],['عايزين','اريد'],['عايز','اريد'],['عاوزة','اريد'],['عاوزين','اريد'],['عاوز','اريد'],
  ['إزاي','كيف'],['ازاي','كيف'],['إيه','ما'],['ايه','ما'],
  ['ليه','لماذا'],['ليش','لماذا'],['بتاعة','الخاص'],['بتاعه','الخاص'],['بتاع','الخاص'],
  ['دلوقتي','الان'],['دلوقت','الان'],['كده','هكذا'],
  ['عشان','لان'],['علشان','لان'],['حاجات','اشياء'],['حاجة','شيء'],
  ['قوللي','اخبرني'],['قولي','اخبرني'],['فهمني','اشرح'],['وريني','ارني'],['علمني','درسني'],
  ['بتعمل','تفعل'],['بيشتغل','يعمل'],['بتشتغل','تعمل'],['بيتعمل','يتم'],
  ['أحسن','افضل'],['احسن','افضل'],['جامد','قوي'],['كتير','كثير'],['شوية','قليل'],
  ['برضه','ايضا'],['كمان','ايضا'],['لسه','لم'],['خلاص','انتهي'],
  ['مفيش','لايوجد'],['فيش','لايوجد']
];

// Egyptian spelling variants that are not simple stopwords
const VARIANT_MAP = [
  ['بيهلس','بيهلوس'],['هلس','هلوس'],['هلوسة','هلوس'],['هلوسه','هلوس'],
  ['توكن','توكنز'],['توكينز','توكنز'],['برومت','برومبت'],['لاندينج','لاندنج'],
  ['وكلاء','وكيل'],['وكلاءه','وكيل'],['مشروع','مشاريع'],['مصادر','مصدر'],['بياناتي','بيانات'],['احمي','حمايه'],['أحمي','حمايه'],['خصوصيتي','خصوصيه']
];

const TECH_SYNONYMS = {
  'توكنز':'tokens', 'توكن':'tokens', 'tokens':'توكنز',
  'هلوس':'hallucination', 'hallucination':'هلوس',
  'برومبت':'prompt', 'prompt':'برومبت',
  'لاندنج':'landing page', 'landing':'لاندنج',
  'وكيل':'agent', 'agent':'وكيل',
  'استرجاع':'rag', 'rag':'استرجاع',
  'تضمين':'embeddings', 'embeddings':'تضمين',
  'ذكاء اصطناعي':'ai', 'ai':'ذكاء اصطناعي',
  'تعلم الاله':'machine learning', 'ml':'تعلم الاله',
  'شبكه عصبيه':'neural network', 'نموذج لغوي':'llm',
  'ربط':'mcp integration', 'mcp':'ربط',
  'خصوصيه':'privacy', 'امان':'security', 'بيانات':'data privacy', 'حمايه':'privacy security'
};

// Used to distinguish "I don't know" from "this isn't even my domain".
const DOMAIN_TERMS = [
  'ذكاء','اصطناعي','ai','نموذج','نماذج','llm','شات','بوت','برومبت','prompt','chatgpt','claude','gemini',
  'copilot','وكيل','وكلاء','agent','rag','استرجاع','embedding','توكن','tokens','هلوس','تعلم','اله','بيانات',
  'خصوصي','امان','موقع','لاندنج','landing','lovable','bolt','replit','تسويق','محتوى','سعر','تسعير','عميل',
  'عملاء','mcp','اتمته','ربط','صوره','صور','صوت','كود','برمجه','مشروع','فريلانس','شغل','وظيفه','كتابه',
  'تحليل','بحث','مصدر','مصادر','انترنت','رقمي','تطبيق','تطبيقات'
];
const STOP = new Set(('في من علي على عن الى إلى مع هذا هذه ذلك التي الذي اللي هو هي ان أن إن ما لا لم لن قد كان كانت يكون تكون كل بعض اي أي او أو ثم لكن حتي حتى جدا كده برضه كمان ممكن هل ازاي إزاي ايه إيه يعني ليه ليش عايز عاوز مش عشان علشان بس حاجة شغل فلوس').split(/\s+/));

function normalize(text=''){
  let t = String(text).toLowerCase();
  t = t.replace(DIACRITICS,'');
  t = t.replace(/[إأآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/ة/g,'ه');
  t = t.replace(/[؟،؛٪«»…\[\]\(\)\{\}!"'“”‘’:;,.\/\\|<>@#$%^&*_+=~`\-]/g,' ');
  t = t.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  t = t.replace(/[^\u0600-\u06FF0-9a-z\s]/g,' ');
  t = t.replace(/\s+/g,' ').trim();
  for(const [a, b] of EGYPT_MAP) t = t.split(a).join(b);
  for(const [a, b] of VARIANT_MAP) t = t.split(a).join(b);
  t = t.replace(/[إأآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
  return t;
}
function tokens(text){
  const out = [];
  for(let w of normalize(text).split(' ')){
    if(w.length<2 || STOP.has(w)) continue;
    if(w.startsWith('ال') && w.length>4) w = w.slice(2);
    if(w.length>1 && !STOP.has(w)) out.push(w);
  }
  return out;
}
function expandQuery(q){
  const n = normalize(q);
  const extra = [];
  for(const [k,v] of Object.entries(TECH_SYNONYMS)){
    if(n.includes(normalize(k))) extra.push(v);
  }
  return extra.length ? q + ' ' + extra.join(' ') : q;
}

/* ---------------- RAG engine (BM25) ---------------- */
const Rag = (() => {
  let docs = [], df = {}, avgdl = 0, N = 0;
  const K1 = 1.45, B = 0.72;

  function fieldText(e){
    return [
      e.title, (e.questions||[]).join(' '), e.answer||'',
      (e.key_points||[]).join(' '), (e.tags||[]).join(' '), e.analogy||'', e.example||''
    ].join(' ');
  }

  function build(corpus){
    docs = (corpus||[]).map(e => {
      const title = tokens(e.title||'');
      const qs = tokens((e.questions||[]).join(' '));
      const tags = tokens((e.tags||[]).join(' '));
      const body = tokens([e.answer,e.analogy,e.example,(e.key_points||[]).join(' ')].join(' '));
      const all = [...title,...title,...qs,...qs,...tags,...body];
      const tf = {};
      all.forEach(w => tf[w]=(tf[w]||0)+1);
      return { entry:e, title, qs, tags, body, tf, len:all.length };
    });
    N = docs.length;
    df = {};
    docs.forEach(d => { Object.keys(d.tf).forEach(w => df[w]=(df[w]||0)+1); });
    avgdl = N ? docs.reduce((a,d)=>a+d.len,0)/N : 0;
  }

  function idf(w){
    const n = df[w]||0;
    return Math.log(1 + (N - n + 0.5)/(n + 0.5));
  }

  function scoreDoc(d, qTokens, rawQuery){
    let s = 0;
    const counts = {};
    qTokens.forEach(w => counts[w]=(counts[w]||0)+1);
    for(const w of Object.keys(counts)){
      const f = d.tf[w]||0;
      if(!f) continue;
      const norm = f*(K1+1)/(f + K1*(1-B+B*d.len/(avgdl||1)));
      s += idf(w)*norm*counts[w];
      if(d.title.includes(w)) s += 2.6;
      if(d.qs.includes(w)) s += 1.8;
      if(d.tags.includes(w)) s += 1.1;
    }
    // phrase bonus
    const nq = normalize(rawQuery);
    if(nq.length>4){
      if(normalize(d.entry.title||'').includes(nq)) s += 6;
      if((d.entry.questions||[]).some(q => normalize(q).includes(nq))) s += 4;
    }
    return s;
  }

  function search(query, k=5){
    if(!N) return [];
    const q = tokens(query);
    if(!q.length) return [];
    const scored = docs.map(d => ({ entry:d.entry, score:+scoreDoc(d,q,query).toFixed(2) }))
      .filter(x => x.score>0)
      .sort((a,b)=>b.score-a.score);
    return scored.slice(0,k);
  }

  return { build, search, size:()=>N };
})();

/* ---------------- corpus access ---------------- */
function corpus(){ return Array.isArray(window.CORPUS) ? window.CORPUS : []; }
function byTrack(track){ return corpus().filter(e => e.track===track); }
function nextLesson(){
  const order = WORLDS.flatMap(w => byTrack(w.id));
  return order.find(e => !S.lessons[e.id]) || order[0] || null;
}
function trackPct(track){
  const list = byTrack(track);
  if(!list.length) return 0;
  return Math.round(list.filter(e=>S.lessons[e.id]).length / list.length * 100);
}
function worldUnlocked(w){ return S.xp >= w.unlock; }

/* ---------------- XP / badges ---------------- */
function levelOf(xp){
  let lv = 1;
  for(let i=0;i<LEVELS.length;i++) if(xp>=LEVELS[i]) lv=i+1;
  return lv;
}
function addXP(n, reason){
  S.xp += n;
  maybeBadge('level5', levelOf(S.xp)>=5);
  save();
  const t = $('#toast');
  t.innerHTML = `<bdi dir="ltr">+${n} XP</bdi>${reason? ' · '+esc(reason) : ''}`;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(()=>t.classList.remove('show'), 2600);
  renderHomeStatsOnly();
}
function hasBadge(id){ return S.badges.includes(id); }
function maybeBadge(id, cond){
  if(!cond || hasBadge(id)) return;
  S.badges.push(id); save();
  const b = BADGES.find(x=>x.id===id);
  if(b) setTimeout(()=>toast(`شارة جديدة: ${b.ico} ${b.name}`), 700);
}

/* ---------------- navigation ---------------- */
function navigate(view){
  $$('.view').forEach(v=>v.classList.remove('is-active'));
  const el = $('#view-'+view);
  if(!el) return;
  el.classList.add('is-active');
  const ph = $('#phone'); if(ph){ ph.scrollTop = 0; ph.scrollLeft = 0; }
  $('#phone').classList.toggle('chat-mode', view==='chat');
  $('#phone').classList.toggle('ob-mode', view==='onboarding');
  $('#phone').classList.toggle('quiz-mode', view==='quiz');
  $$('.tab').forEach(t=>t.classList.toggle('active', t.dataset.nav===view));
  if(view==='home') renderHome();
  if(view==='worlds') renderWorldsFull();
  if(view==='tools') renderTools();
  if(view==='profile') renderProfile();
  if(view==='chat') setTimeout(()=>{ const c=$('#chatScroll'); if(c) c.scrollTop=c.scrollHeight; }, 40);
}

/* ---------------- onboarding ---------------- */
function initOnboarding(){
  const input = $('#nameInput'), start = $('#startBtn');
  let goal = '';
  $$('#goalChips .choice-chip').forEach(chip=>{
    chip.addEventListener('click',()=>{
      $$('#goalChips .choice-chip').forEach(c=>c.setAttribute('aria-pressed','false'));
      chip.setAttribute('aria-pressed','true');
      goal = chip.dataset.goal;
      validate();
    });
  });
  input.addEventListener('input', validate);
  function validate(){ start.disabled = !(input.value.trim().length>1 && goal); }
  start.addEventListener('click',()=>{
    if(start.disabled) return;
    S.name = input.value.trim(); S.goal = goal; S.lastActive = dayKey(new Date()); save();
    toast(`أهلاً ${S.name} - رحلتك بدأت`);
    navigate('home');
  });
}

/* ---------------- home ---------------- */
function renderHome(){
  const lv = levelOf(S.xp);
  const base = LEVELS[lv-1] ?? 0;
  const next = LEVELS[lv] ?? LEVELS[LEVELS.length-1];
  const pct = Math.min(100, Math.round((S.xp-base)/(next-base)*100));
  $('#homeEyebrow').textContent = `يوم ${S.streak} في الرحلة`;
  $('#homeGreeting').textContent = S.name ? `إزيك يا ${S.name} 👋` : 'إزيك 👋';
  $('#avatarLetter').textContent = (S.name||'أ').trim().charAt(0);
  $('#levelLabel').textContent = `${LEVEL_NAMES[lv-1]} · المستوى ${lv}`;
  $('#ringNum').textContent = lv;
  $('#ringFg').style.strokeDashoffset = String(119.4 - (119.4*pct/100));
  $('#xpBarFill').style.width = pct+'%';
  $('#xpText').innerHTML = num(`${S.xp} XP`);
  $('#xpNext').innerHTML = lv>=LEVELS.length ? 'وصلت لأعلى مستوى' : `باقي ${num(next-S.xp)} XP للمستوى ${lv+1}`;

  // quest
  $('#questCount').innerHTML = num(`${Math.min(S.questCount,3)} / 3`);
  const dots = $$('#questDots i');
  dots.forEach((d,i)=>d.classList.toggle('on', i < S.questCount));
  $('#questSub').textContent = S.questCount>=3 ? 'خلصت مهمة النهارده. شكراً يا صاحبي.' : 'كل سؤال = 10 XP + معلومة تفضل معاك.';

  // continue
  const nl = nextLesson();
  if(nl){
    $('#continueTitle').textContent = nl.title;
    $('#continueSub').textContent = `العالم: ${WORLDS.find(w=>w.id===nl.track)?.name || ''}`;
  } else {
    $('#continueTitle').textContent = 'خلصت كل الوحدات 🎉';
    $('#continueSub').textContent = 'جرّب الاختبارات أو ارجع لأي درس';
  }
  $('#continueCard').onclick = ()=>{
    if(nl){ navigate('chat'); ask(nl.questions?.[0] || nl.title, nl); }
    else navigate('worlds');
  };

  // worlds
  const done = WORLDS.filter(w => trackPct(w.id)===100).length;
  $('#worldsProgress').innerHTML = `${num(`${done} / ${WORLDS.length}`)} عوالم`;
  const list = $('#worldList'); list.innerHTML='';
  WORLDS.forEach((w,i)=>{
    const pct = trackPct(w.id);
    const locked = !worldUnlocked(w);
    const el = document.createElement('button');
    el.type='button';
    el.className = `world-card ${locked?'locked':''} ${pct===100?'done':''}`;
    el.innerHTML = `
      <div class="world-emoji">${locked?'🔒':w.emoji}</div>
      <div class="world-info">
        <p class="world-name">${esc(w.name)}</p>
        <p class="world-desc">${esc(w.desc)}</p>
      </div>
      <div class="world-side">
        ${locked ? `<span class="world-lock">${w.unlock} XP</span>` : `<span class="world-pct">${pct}%</span><div class="mini-track"><span style="width:${pct}%"></span></div>`}
      </div>`;
    el.onclick = ()=>{ if(locked){ toast(`افتح العالم عند ${w.unlock} XP`); return; } openWorld(w.id); };
    list.appendChild(el);
  });
  save();
}

/* ---------------- worlds ---------------- */
function renderWorldsFull(){
  const box = $('#worldsFull');
  const totalUnits = corpus().length;
  const head = document.querySelector('#view-worlds .eyebrow');
  if(head) head.textContent = `6 عوالم · ${totalUnits} وحدة`;
  box.innerHTML = `<div class="lead-text">الرحلة مقسومة 6 عوالم. كل ما تتعلم أكتر، بتفتح عالم جديد. مفيش وقت ضايع - كل درس 3 دقايق.</div>`;
  WORLDS.forEach((w,i)=>{
    const pct = trackPct(w.id), locked = !worldUnlocked(w);
    const card = document.createElement('div');
    card.className = 'card';
    card.style.marginBottom='10px';
    card.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px">
        <div class="world-emoji">${locked?'🔒':w.emoji}</div>
        <div style="flex:1;min-width:0">
          <p class="world-name">${esc(w.name)}</p>
          <p class="world-desc" style="white-space:normal">${esc(w.desc)}</p>
        </div>
        <span class="world-pct">${locked? w.unlock+' XP' : pct+'%'}</span>
      </div>
      ${locked?'':`<div class="progress-line" style="margin-top:12px"><div class="mini-track"><span style="width:${pct}%"></span></div><span>${byTrack(w.id).filter(e=>S.lessons[e.id]).length}/${byTrack(w.id).length}</span></div>`}
    `;
    if(!locked){
      card.style.cursor='pointer';
      card.onclick = ()=>openWorld(w.id);
    }
    box.appendChild(card);
  });
  box.insertAdjacentHTML('beforeend','<div class="spacer-40"></div>');
}

function openWorld(id){
  const w = WORLDS.find(x=>x.id===id); if(!w) return;
  const list = byTrack(id);
  const pct = trackPct(id);
  $('#worldKicker').textContent = `العالم ${WORLDS.indexOf(w)+1} من 6`;
  $('#worldTitle').textContent = w.name;
  const body = $('#worldBody');
  body.innerHTML = `
    <div class="world-hero">
      <div class="world-hero-emoji">${w.emoji}</div>
      <p class="world-hero-desc">${esc(w.desc)}</p>
      <div class="progress-line"><div class="mini-track"><span style="width:${pct}%"></span></div><span>${list.filter(e=>S.lessons[e.id]).length} من ${list.length} وحدة</span></div>
    </div>
    <div class="lesson-list" id="lessonList"></div>
    <button class="quiz-cta" id="worldQuizBtn" type="button">اختبر نفسك في ${esc(w.name)} · 5 أسئلة</button>
    <div class="spacer-40"></div>`;
  const ll = $('#lessonList');
  list.forEach((e,i)=>{
    const done = !!S.lessons[e.id];
    const row = document.createElement('button');
    row.type='button';
    row.className = `lesson-row ${done?'done':''}`;
    row.innerHTML = `
      <span class="lesson-num">${done?'✓':i+1}</span>
      <p class="lesson-title">${esc(e.title)}</p>
      <span class="lesson-go">${done?'راجع':'ابدأ'} ←</span>`;
    row.onclick = ()=>{ navigate('chat'); ask(e.questions?.[0]||e.title, e); };
    ll.appendChild(row);
  });
  $('#worldQuizBtn').onclick = ()=>startQuiz(id);
  navigate('world');
}

/* ---------------- chat ---------------- */
let lastRetrieval = [];
let chatBusy = false;

function renderSuggestions(){
  const row = $('#suggestRow'); row.innerHTML='';
  const picks = [
    'يعني إيه ذكاء اصطناعي؟',
    'إزاي أكتب برومبت محترم؟',
    'الفرق بين ChatGPT وClaude؟',
    'يعني إيه وكيل ذكي؟',
    'إزاي أبني لاندنج بيدج؟',
    'أحمي بياناتي إزاي؟'
  ];
  picks.forEach(p=>{
    const b=document.createElement('button');
    b.type='button'; b.className='suggest-chip'; b.textContent=p;
    b.onclick=()=>ask(p);
    row.appendChild(b);
  });
}

function pushMsg(role, html, meta){
  const scroll = $('#chatScroll');
  const row = document.createElement('div');
  row.className = `msg-row ${role}`;
  if(role==='bot'){
    row.innerHTML = `<div class="mini-avatar">أ</div><div class="bubble-wrap"><div class="bubble bot-bubble">${html}</div><span class="msg-time">${nowTime()}</span></div>`;
  } else {
    row.innerHTML = `<div class="bubble-wrap"><div class="bubble user-bubble">${esc(html)}</div><span class="msg-time">${nowTime()}</span></div>`;
  }
  scroll.appendChild(row);
  scroll.scrollTop = scroll.scrollHeight;
  if(!meta || !meta.silent) S.messages.push({role, html, t:Date.now()});
  if(S.messages.length>40) S.messages = S.messages.slice(-40);
  save();
}

function typingOn(){
  const scroll = $('#chatScroll');
  const row = document.createElement('div');
  row.className='msg-row bot'; row.id='typingRow';
  row.innerHTML = `<div class="mini-avatar">أ</div><div class="bubble-wrap"><div class="bubble bot-bubble"><div class="typing"><i></i><i></i><i></i></div></div></div>`;
  scroll.appendChild(row); scroll.scrollTop = scroll.scrollHeight;
}
function typingOff(){ const t=$('#typingRow'); if(t) t.remove(); }

function sourceChips(sources){
  if(!sources || !sources.length) return '';
  return `<div class="src-row"><span class="src-label">المصدر:</span>${sources.slice(0,3).map(u=>{
    let label = u;
    try{ label = new URL(u).hostname.replace('www.',''); }catch(e){}
    return `<a class="src-chip" href="${esc(u)}" target="_blank" rel="noopener">${esc(label)}</a>`;
  }).join('')}</div>`;
}

function composeAnswer(entry, score){
  const openers = [
    'تعالى نقولها بالبلدي.', 'خلينا نفكّها حتة حتة.', 'السؤال ده مهم، وخلّيني أجاوبك بدقة.',
    'أهو ده بالظبط اللي محتاج تعرفه.', 'بص، الحكاية أبسط مما تتخيل.'
  ];
  const h = [...(entry.title||'')].reduce((a,c)=>a+c.charCodeAt(0),0);
  const opener = openers[h % openers.length];
  const points = (entry.key_points||[]).slice(0,4);
  const tryIt = entry.try_it || entry.tryIt;
  return `
    <p><b>${esc(opener)}</b> ${esc(entry.answer||'')}</p>
    ${points.length?`<div class="ans-h">الخلاصة في ${points.length} نقط</div><ul class="ans-list">${points.map(p=>`<li>${esc(p)}</li>`).join('')}</ul>`:''}
    ${entry.analogy?`<div class="ans-callout"><b>تشبيه بالبلدي:</b> ${esc(entry.analogy)}</div>`:''}
    ${entry.example?`<div class="ans-callout"><b>مثال من الواقع:</b> ${esc(entry.example)}</div>`:''}
    ${tryIt?`<div class="ans-try"><b>جرّب دلوقتي (5 دقايق):</b> ${esc(tryIt)}</div>`:''}
    ${sourceChips(entry.sources)}
    <div class="ans-actions">
      <button class="ans-action" data-quiz="${esc(entry.id)}" type="button">اختبرني في ده</button>
      <button class="ans-action" data-related="${esc(entry.track)}" type="button">وريني درس تاني</button>
    </div>`;
}

function composeRefusal(q, near){
  const list = near.slice(0,3).map(n=>`<li>${esc(n.entry.title)}</li>`).join('');
  return `
    <p>السؤال ده مش لاقي له إجابة موثّقة في مخزوني. وبدل ما أفتي لك كلام ممكن يكون غلط، أقولك بصراحة: <b>مش عندي المصدر.</b></p>
    <div class="ans-callout">دي قاعدة عندي: لو المعلومة مش موجودة، مبحاولش أخترعها. ده الفرق بين مساعد بيفيدك ومساعد بيضحك عليك.</div>
    ${list?`<div class="ans-h">بس ممكن يكون قصدك واحد من دول</div><ul class="ans-list">${list}</ul>`:''}
    <p class="bubble-note">جرّب تعيد صياغة السؤال، أو اسأل عن أداة/مفهوم محدد.</p>`;
}

function handleActionClicks(root){
  root.addEventListener('click', (ev)=>{
    const qz = ev.target.closest('[data-quiz]');
    if(qz){ startQuiz(null, qz.dataset.quiz); return; }
    const rel = ev.target.closest('[data-related]');
    if(rel){
      const pool = byTrack(rel.dataset.related).filter(e=>!S.lessons[e.id]);
      const pick = pool[0] || byTrack(rel.dataset.related)[0];
      if(pick) ask(pick.questions?.[0]||pick.title, pick);
    }
  });
}

function ask(text, entryHint){
  if(chatBusy) return;
  const q = (text||'').trim(); if(!q) return;
  chatBusy = true;
  navigate('chat');
  pushMsg('user', q);
  $('#chatInput').value='';
  typingOn();

  const results = entryHint ? [{entry:entryHint, score:99}] : Rag.search(q, 5);
  lastRetrieval = results;
  const nq = normalize(q);
  const domainHit = DOMAIN_TERMS.some(t => nq.includes(normalize(t)));

  setTimeout(()=>{
    typingOff();
    const best = results[0];
    if(best && best.score >= 2.4 && (entryHint || domainHit || best.score >= 9)){
      const html = composeAnswer(best.entry, best.score);
      pushMsg('bot', html);
      // mark lesson
      if(!S.lessons[best.entry.id]){
        S.lessons[best.entry.id] = true;
        addXP(15, 'درس جديد');
        if(Object.keys(S.lessons).length>=3) maybeBadge('builder', true);
        // world completion
        const w = WORLDS.find(x=>x.id===best.entry.track);
        if(w && trackPct(w.id)===100) maybeBadge('world_done', true);
      } else {
        addXP(10, 'سؤال');
      }
      questTick();
      S.msgCount++; S.sourceViews += (best.entry.sources||[]).length?1:0;
      maybeBadge('first_question', S.msgCount>=1);
      maybeBadge('curious', S.msgCount>=5);
      maybeBadge('source_lover', S.sourceViews>=10);
      save();
    } else {
      pushMsg('bot', composeRefusal(q, results));
      S.msgCount++; questTick();
      maybeBadge('first_question', S.msgCount>=1);
      save();
    }
    chatBusy=false;
    const c=$('#chatScroll'); if(c) c.scrollTop=c.scrollHeight;
    renderHomeStatsOnly();
  }, 620 + Math.random()*420);
}

function questTick(){
  const today = dayKey(new Date());
  if(S.questDate!==today){ S.questDate=today; S.questCount=0; }
  if(S.questCount<3){
    S.questCount++;
    if(S.questCount===3){ addXP(30,'مهمة اليوم'); }
  }
}

function renderHomeStatsOnly(){
  // update top-level numbers without full re-render jump
  const lv = levelOf(S.xp);
  const base = LEVELS[lv-1] ?? 0, next = LEVELS[lv] ?? LEVELS[LEVELS.length-1];
  const pct = Math.min(100, Math.round((S.xp-base)/(next-base)*100));
  if($('#levelLabel')) $('#levelLabel').textContent = `${LEVEL_NAMES[lv-1]} · المستوى ${lv}`;
  if($('#ringNum')) $('#ringNum').textContent = lv;
  if($('#ringFg')) $('#ringFg').style.strokeDashoffset = String(119.4-(119.4*pct/100));
  if($('#xpBarFill')) $('#xpBarFill').style.width = pct+'%';
  if($('#xpText')) $('#xpText').innerHTML = num(`${S.xp} XP`);
  if($('#xpNext')) $('#xpNext').innerHTML = `باقي ${num(next-S.xp)} XP للمستوى ${lv+1}`;
  if($('#questCount')) $('#questCount').innerHTML = num(`${Math.min(S.questCount,3)} / 3`);
  $$('#questDots i').forEach((d,i)=>d.classList.toggle('on', i<S.questCount));
  maybeBadge('streak3', S.streak>=3);
}

/* ---------------- transparency sheet ---------------- */
function openTransparency(){
  const body = $('#sheetBody');
  const rows = lastRetrieval.length ? lastRetrieval.map(r=>`
    <div class="chunk-card">
      <div class="chunk-top"><span class="chunk-title">${esc(r.entry.title)}</span><span class="chunk-score">${r.score===99?'مباشر':'تشابه '+r.score}</span></div>
      <div class="chunk-text">${esc((r.entry.answer||'').slice(0,180))}…</div>
    </div>`).join('') : '<p>لسه مفيش سؤال. اسألني الأول وهتشوف هنا كل مقطع اتجاب من المخزون ودرجة تشابهه.</p>';
  body.innerHTML = `
    <h3>شفافية الإجابة</h3>
    <p>كل إجابة بتتجمّع من مقاطع جاهزة في مخزون المعرفة. دي المقاطع اللي اتجابت لسؤالك الأخير، ودرجة تشابهها. لو أعلى درجة أقل من الحد، بقولك "مش عندي مصدر" بدل ما أهلس.</p>
    ${rows}
    <p class="micro-note">في نسخة الإنتاج: استرجاع هجين (BM25 + Embeddings) + Reranker + فحص Groundedness قبل الإرسال.</p>`;
  $('#sheet').classList.add('show'); $('#sheetBackdrop').classList.add('show');
}
function closeSheet(){ $('#sheet').classList.remove('show'); $('#sheetBackdrop').classList.remove('show'); }

/* ---------------- quiz ---------------- */
let Q = null;
function startQuiz(track, entryId){
  let pool;
  if(entryId){ pool = corpus().filter(e=>e.id===entryId); }
  else if(track){ pool = byTrack(track); }
  else { pool = corpus(); }
  pool = pool.filter(e=>e.quiz && e.quiz.q && Array.isArray(e.quiz.options));
  if(pool.length<1){ toast('مفيش أسئلة كفاية في القسم ده'); return; }
  const picked = shuffle([...pool]).slice(0, Math.min(5, pool.length));
  Q = { items:picked, i:0, correct:0, track };
  navigate('quiz');
  renderQuiz();
}
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }

function renderQuiz(){
  const item = Q.items[Q.i];
  if(!item) return renderQuizResult();
  $('#quizKicker').textContent = Q.track ? WORLDS.find(w=>w.id===Q.track)?.name : 'اختبار سريع';
  $('#quizProgress').textContent = `سؤال ${Q.i+1} من ${Q.items.length}`;
  const body = $('#quizBody');
  const opts = item.quiz.options.map((o,idx)=>`<button class="quiz-opt" data-idx="${idx}" type="button">${esc(o)}</button>`).join('');
  body.innerHTML = `
    <div class="quiz-card">
      <p class="quiz-q">${esc(item.quiz.q)}</p>
      <div class="quiz-opts" id="quizOpts">${opts}</div>
      <div id="quizFb"></div>
    </div>
    <div class="spacer-40"></div>`;
  $$('#quizOpts .quiz-opt').forEach(btn=>{
    btn.onclick = ()=>answerQuiz(Number(btn.dataset.idx), item);
  });
}

function answerQuiz(idx, item){
  const correct = Number(item.quiz.correct);
  const opts = $$('#quizOpts .quiz-opt');
  opts.forEach((b,i)=>{
    b.disabled = true;
    if(i===correct) b.classList.add('correct');
    if(i===idx && idx!==correct) b.classList.add('wrong');
  });
  const ok = idx===correct;
  if(ok){ Q.correct++; addXP(25,'إجابة صح'); }
  else { toast('ولا يهمك، الشرح تحت'); }
  $('#quizFb').innerHTML = `
    <div class="quiz-feedback"><b>${ok?'صح 👏':'مش صح دلوقتي'}</b> - ${esc(item.quiz.explain||'')}</div>
    <button class="btn-primary quiz-next" id="quizNext" type="button">${Q.i+1<Q.items.length?'السؤال اللي بعده':'شوف النتيجة'}</button>`;
  $('#quizNext').onclick = ()=>{ Q.i++; renderQuiz(); };
  if(ok && Q.correct>=5) maybeBadge('quiz_master', true);
}

function renderQuizResult(){
  $('#quizKicker').textContent = 'النتيجة';
  $('#quizProgress').textContent = 'خلصت الاختبار';
  const pct = Math.round(Q.correct/Q.items.length*100);
  $('#quizBody').innerHTML = `
    <div class="quiz-score">
      <div class="big">${Q.correct}/${Q.items.length}</div>
      <div class="lbl">${pct>=80?'ممتاز! فهمك ثابت':pct>=50?'كويس، محتاج مراجعة بسيطة':'راجع الوحدة تاني، أنا معاك'}</div>
      <button class="btn-primary" id="quizAgain" type="button" style="margin-top:24px">اختبار تاني</button>
      <button class="btn-secondary" id="quizHome" type="button">ارجع للرئيسية</button>
    </div>`;
  $('#quizAgain').onclick = ()=>startQuiz(Q.track||null);
  $('#quizHome').onclick = ()=>navigate('home');
  maybeBadge('quiz_master', Q.correct>=3);
  save();
}

/* ---------------- tools ---------------- */
function renderTools(){
  const list = $('#toolList'); list.innerHTML='';
  TOOLS.forEach(t=>{
    const el = document.createElement('div');
    el.className='tool-card';
    el.innerHTML = `
      <div class="tool-logo">${t.logo}</div>
      <div class="tool-body">
        <p class="tool-name">${esc(t.name)} <span class="tool-tag">${esc(t.tag)}</span></p>
        <p class="tool-desc">${esc(t.desc)}</p>
      </div>
      <button class="tool-ask" type="button">اسأل</button>`;
    el.querySelector('.tool-ask').onclick = ()=>{ navigate('chat'); ask(t.q); };
    list.appendChild(el);
  });
}

/* ---------------- prompt lab ---------------- */
function initLab(){
  $('#buildPromptBtn').addEventListener('click', ()=>{
    const goal = $('#labGoal').value.trim();
    if(!goal){ toast('اكتب الأول عايز تعمل إيه'); $('#labGoal').focus(); return; }
    const audience = $('#labAudience').value.trim();
    const context = $('#labContext').value.trim();
    const format = $('#labFormat').value.trim();
    const rules = $('#labRules').value.trim();
    const example = $('#labExample').value.trim();

    const parts = [];
    parts.push('# الدور\nأنت مساعد خبير ومحترف، بتتكلم معايا بالعامية المصرية البسيطة.');
    parts.push(`# المهمة\n${goal}`);
    if(audience) parts.push(`# الجمهور\n${audience}`);
    if(context) parts.push(`# السياق والمعلومات\n${context}`);
    if(format) parts.push(`# الشكل المطلوب\n${format}`);
    if(rules) parts.push(`# القيود\n${rules}`);
    if(example) parts.push(`# مثال للشكل المطلوب\n${example}`);
    parts.push('# طريقة التنفيذ\nاسألني عن أي معلومة ناقصة قبل ما تبدأ. لو مش متأكد من حاجة، قول إنك مش متأكد ومتخترعش.');
    parts.push('# معيار الجودة\nالنتيجة لازم تكون دقيقة، قابلة للتنفيذ، ومن غير حشو.');

    const prompt = parts.join('\n\n');
    $('#promptOut').textContent = prompt;
    $('#labResult').classList.remove('hidden');
    $('#whyList').innerHTML = [
      ['الدور','بيحدد الشخصية ومستوى اللغة، فالناتج بيبقى مناسب مش عام.'],
      ['المهمة','جملة واحدة واضحة أفضل من عشر جمل مبهمة.'],
      ['الجمهور','نفس المعلومة تتقال لطفل أو لمدير بشكل مختلف.'],
      ['السياق','أهم جزء: المعلومات اللي النموذج مش هيعرفها لوحده.'],
      ['الشكل','لو محدد شكل الناتج، مش هتضطر تعدل وراه.'],
      ['القيود','بتمنع المبالغة والهلوسة والحشو.'],
      ['مثال','أقوى من أي وصف - النموذج بيقلد الشكل.']
    ].map(([k,v])=>`<div class="why-item"><b>${k}</b><span>${v}</span></div>`).join('');
    if(S.labs===0){ addXP(20,'أول برومبت'); maybeBadge('prompt_pro', true); }
    S.labs++; save();
    const sc = document.querySelector('#view-lab .scroll-area');
    if(sc) sc.scrollTo({top: sc.scrollHeight, behavior:'smooth'});
  });

  $('#copyPromptBtn').addEventListener('click', async ()=>{
    const txt = $('#promptOut').textContent;
    try{ await navigator.clipboard.writeText(txt); toast('اتنسخ ✓'); }
    catch(e){
      const ta=document.createElement('textarea'); ta.value=txt; document.body.appendChild(ta); ta.select();
      try{ document.execCommand('copy'); toast('اتنسخ ✓'); }catch(_){ toast('اضغط مطوّل وانسخ'); }
      ta.remove();
    }
  });
}

/* ---------------- profile ---------------- */
function renderProfile(){
  const lv = levelOf(S.xp);
  $('#profileAvatar').textContent = (S.name||'أ').charAt(0);
  $('#profileName').textContent = S.name || 'صديقي';
  $('#profileLevel').textContent = `${LEVEL_NAMES[lv-1]} · المستوى ${lv}`;
  $('#statXP').textContent = S.xp;
  $('#statStreak').textContent = S.streak;
  $('#statLessons').textContent = Object.keys(S.lessons).length;
  $('#statBadges').textContent = S.badges.length;

  const bg = $('#badgeGrid'); bg.innerHTML='';
  BADGES.forEach(b=>{
    const earned = hasBadge(b.id);
    const d=document.createElement('div');
    d.className=`badge-card ${earned?'earned':''}`;
    d.innerHTML=`<span class="badge-ico">${b.ico}</span><span class="badge-name">${esc(b.name)}</span>`;
    d.title = earned?'حصلت عليها':'لسه';
    bg.appendChild(d);
  });

  const tp = $('#trackProgress'); tp.innerHTML='';
  WORLDS.forEach(w=>{
    const pct = trackPct(w.id);
    tp.insertAdjacentHTML('beforeend', `
      <div class="track-row">
        <div class="track-row-top"><span class="track-row-name">${w.emoji} ${esc(w.name)}</span><span class="track-row-val">${pct}%</span></div>
        <div class="track-bar"><span style="width:${pct}%"></span></div>
      </div>`);
  });
}

function initProfileActions(){
  $('#exportBtn').onclick = ()=>{
    const blob = new Blob([JSON.stringify(S,null,2)], {type:'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ahmed-issam-progress-${dayKey(new Date())}.json`;
    a.click(); URL.revokeObjectURL(a.href);
    toast('اتصدّر ✓');
  };
  $('#resetBtn').onclick = ()=>{
    if(confirm('هتمسح كل تقدّمك والأسئلة. متأكد؟')){
      localStorage.removeItem(STORE_KEY);
      S = defaultState();
      location.reload();
    }
  };
}

/* ---------------- boot ---------------- */
function boot(){
  Rag.build(corpus());
  // seed suggestions/questions from corpus if needed
  initOnboarding();
  initLab();
  initProfileActions();
  renderSuggestions();
  handleActionClicks($('#chatScroll'));

  $$('[data-nav]').forEach(el=>el.addEventListener('click',()=>navigate(el.dataset.nav)));
  $('#composer').addEventListener('submit', e=>{ e.preventDefault(); ask($('#chatInput').value); });
  $('#transparencyBtn').addEventListener('click', openTransparency);
  $('#sheetBackdrop').addEventListener('click', closeSheet);
  $('#toolsShortcut').addEventListener('click', ()=>{ navigate('tools'); });

  // restore chat
  if(S.messages && S.messages.length){
    S.messages.slice(-12).forEach(m=>pushMsg(m.role, m.html, {silent:true}));
  }

  if(S.name){ navigate('home'); } else { navigate('onboarding'); }

  // expose for automated verification
  window.__APP__ = { S, Rag, ask, startQuiz, navigate, corpus, WORLDS, LEVELS, addXP, save, getQuiz:()=>Q };
  console.log(`[أحمد عصام] corpus=${corpus().length} docs, worlds=${WORLDS.length}`);
}

document.addEventListener('DOMContentLoaded', boot);

})();
