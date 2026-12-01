/* ===================== Nov 30: liquid glass, the + sheet, urgency colours, caffeine + sleep, own icons =====================
   1. Liquid glass (WebGL): the dock, the + button and the top bar get a real glass edge drawn on the graphics card:
      the rim bends light like a lens, splits it into a thin rainbow fringe, and a highlight follows your finger / scroll.
      The middle stays clear so the normal blur behind it shows. Settings → Appearance → Liquid glass turns it off.
   2. The + sheet: what you add most (and most recently) comes first, right where the thumb rests; the rest is grouped
      and colour-coded by area.
   3. Reminders: four levels with one colour scale (cool = can wait, warm = act). Urgent is the loudest thing on screen.
   4. Caffeine: a searchable drink list (coffee shops, energy drinks, tea, soda), your own half-life, and a graph that
      marks when caffeine drops below the sleep line, a suggested bedtime and when you'll likely fall asleep.
   5. Own icons everywhere emojis or check/exclamation glyphs used to be. */

/* ---------------------------------------------------------------- icons */
Object.assign(P,{
  cup:'<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8.5 3.5c-.6.9.6 1.6 0 2.5M12 3.5c-.6.9.6 1.6 0 2.5"/>',
  espresso:'<path d="M6 11h9v2.5a4.5 4.5 0 0 1-9 0z"/><path d="M15 12h1.3a1.8 1.8 0 0 1 0 3.6h-1.7"/><path d="M4 20.5h13"/><path d="M9 5.5c-.5.8.5 1.4 0 2.2M12 5.5c-.5.8.5 1.4 0 2.2"/>',
  iced:'<path d="M6.5 8h11l-1.4 12.2a1 1 0 0 1-1 .8H8.9a1 1 0 0 1-1-.8z"/><path d="M5.5 8h13"/><path d="M13.5 8l2-5.5h2"/><rect x="9" y="11" width="2.6" height="2.6" rx=".6"/><rect x="12.2" y="13.8" width="2.6" height="2.6" rx=".6"/>',
  can:'<path d="M7.5 5.5h9v14a1.5 1.5 0 0 1-1.5 1.5h-6a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M8.5 3h7l1 2.5h-9z"/><path d="M12.6 9l-2.2 3.6h3.2l-2.2 3.6"/>',
  bottle:'<path d="M10 2.5h4v3.2l1.8 2.6c.3.5.5 1.1.5 1.7v9.5a1.5 1.5 0 0 1-1.5 1.5H9.2a1.5 1.5 0 0 1-1.5-1.5V10c0-.6.2-1.2.5-1.7L10 5.7z"/><path d="M7.7 12.5h8.6M7.7 16.5h8.6"/>',
  tea:'<path d="M5 8.5h11V14a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M10.5 8.5V4"/><rect x="9" y="11.2" width="3" height="3.2" rx=".5"/>',
  matcha:'<path d="M3.5 12h17a8.5 7 0 0 1-17 0z"/><path d="M9 21h6"/><path d="M12 12V4M10 11.5l1-6M14 11.5l-1-6"/>',
  capsule:'<path d="M8.4 19.4a3.9 3.9 0 0 1-5.5-5.5l6.6-6.6a3.9 3.9 0 0 1 5.5 5.5z"/><path d="M6.2 10.6l5.5 5.5"/><path d="M17.5 4.5l2 2M20 3l1 1"/>',
  shot:'<path d="M9.5 3h5v2.5l1.5 2V20a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V7.5l1.5-2z"/><path d="M12.5 10l-1.8 3h2.6l-1.8 3"/>',
  choc:'<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M5 9.2h14M5 14.8h14M12 3.5v17"/>',
  scoop:'<path d="M3.5 13.5a5.5 5.5 0 0 0 11 0z"/><path d="M14.5 13.5l6-6"/><path d="M6 10.6c1.2-2 4.3-2 5.5 0"/>',
  hdot:'<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/>',
  ok2:'<circle cx="12" cy="12" r="7.5" stroke="#5FBF8A"/><circle cx="12" cy="12" r="3" fill="#5FBF8A" stroke="none"/>',
  warn2:'<path d="M12 3.8l8.2 8.2-8.2 8.2L3.8 12z" stroke="#E8A33D"/><path d="M8.6 12h6.8" stroke="#E8A33D"/>',
  moon:'<path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"/>',
  drop2:'<path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5z"/>',
  chev:'<path d="M7 10l5 5 5-5"/>',
  grid2:'<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2"/>'
});
Object.assign(EMO,{'⚠️':'warn2','⚠':'warn2','✅':'ok2','🔴':'hdot','🗓️':'cal','🗓':'cal','☕':'cup','🧊':'iced','🍵':'matcha','⚡':'can','🫖':'tea','💡':'idea','🔗':'link','📥':'scrap','🔔':'reminder','☑️':'task','☑':'task','⚖️':'weight','⚖':'weight','🍽️':'food','🖼':'image'});
/* the regex was built from the old map: rebuild it so the new keys convert too */
try{EMO_RE.compile(Object.keys(EMO).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g')}catch(e){}

/* ---------------------------------------------------------------- 3. reminder levels */
const LV=['Low','Normal','High','Urgent'];
const LV_C={Urgent:'#FF4D3D',High:'#F2A33A',Normal:'',Low:'#8C9BB4'};
const LV_U={Low:1,Normal:0,High:2,Urgent:3},U_LV=['Normal','Low','High','Urgent'];
function lvOf(e){if(!e)return'Normal';if(LV_U[e.importance]!=null)return e.importance;return U_LV[+e.urg||0]||'Normal'}
function lvSet(e,l){e.importance=l;const u=LV_U[l];if(u)e.urg=u;else delete e.urg;e.updated=Date.now()}
const lvBars=l=>{const n=l==='Urgent'?3:l==='High'?2:l==='Low'?1:0;return`<span class="lvb lv${n}" aria-hidden="true"><i></i><i></i><i></i></span>`};
/* old data: a swipe-set urg with no importance, or the other way round, is brought into line once */
function lvSync(){let ch=false;for(const e of db.entries){if(e.type!=='reminder'&&e.type!=='task')continue;
  if(e.type==='reminder'&&LV_U[e.importance]!=null){const u=LV_U[e.importance];if((+e.urg||0)!==u){if(u)e.urg=u;else delete e.urg;ch=true}}
  else if(e.type==='reminder'&&+e.urg&&!e.importance){e.importance=U_LV[+e.urg];ch=true}}
  if(ch)save()}
setTimeout(()=>{try{lvSync()}catch(e){}},1200);
{const _row30=row;row=function(e){
  if(!e||(e.type!=='reminder'&&!(e.type==='task'&&+e.urg)))return _row30.apply(this,arguments);
  const h=_row30.apply(this,arguments),l=lvOf(e),chk=(h.match(/<button class="chk[\s\S]*?<\/button>/)||[''])[0],sub=subOf(e)||'',n=e.due?dayDiff(e.due):null;
  if(e.type==='task')return h.replace(/<li([^>]*?) class="row([^"]*)"/,`<li$1 class="row$2 lvr lv-${l}"`).replace(/(<span class="rt">[\s\S]*?<\/span>)/,`$1${e.done?'':`<span class="lvt">${lvBars(l)}${l}</span>`}`);
  return`<li data-sid="${esc(e.id)}" class="row rmd lvr lv-${l}${e.done?' done':''}"><span class="rm-b" aria-hidden="true">${l==='Normal'?ic('reminder'):lvBars(l)}</span><button class="rowbtn" data-open="${esc(e.id)}"><span class="rt">${esc(titleOf(e))}</span><span class="rm-m">${l!=='Normal'&&!e.done?`<b class="lvt">${l}</b>`:''}${sub?`<span class="${!e.done&&n!=null&&n<0?'late':!e.done&&n===0?'tdy':''}">${esc(sub)}</span>`:''}</span></button>${chk}</li>`}}
/* swipe right on a reminder or task: the four levels, in their colours */
swEnsureL=function(r){let s=r.querySelector(':scope>.swl');if(s)return s;const e=find(r.dataset.sid||'');if(!e||!(e.type==='reminder'||e.type==='task')||e.done)return null;
  const cur=lvOf(e);s=document.createElement('div');s.className='swl';
  s.innerHTML=LV.map(l=>`<button type="button" class="sw-${l}${cur===l?' on':''}" data-lvl="${l}" aria-label="${l}">${l==='Normal'?ic('reminder'):lvBars(l)}<span>${l}</span></button>`).join('');
  r.appendChild(s);r.style.setProperty('--swl','272px');r.dataset.swlw=272;return s};
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-lvl]');if(!b)return;ev.stopImmediatePropagation();ev.preventDefault();
  if(b.closest('.lvpick')){const w=b.closest('.lvpick');w.querySelector('input').value=b.dataset.lvl;w.querySelectorAll('[data-lvl]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));w.dataset.v=b.dataset.lvl;return}
  const r=b.closest('li.row'),x=r&&find(r.dataset.sid);if(!x)return;const l=b.dataset.lvl;lvSet(x,l);try{swClose(r)}catch(e){}save();
  toast(l==='Urgent'?'Urgent: you’ll be reminded through the day until it’s done':l==='High'?'High: reminded every 3 hours until done':`Set to ${l}`);setTimeout(()=>render(false),380)},true);
/* the form: Importance is four coloured buttons instead of a drop-down */
{const _of30=openForm;openForm=function(type){const r=_of30.apply(this,arguments);
  try{if(type==='reminder'){const inp=document.querySelector('#sheetBody input[name="importance"]');const sel=inp&&inp.closest('.sel');if(sel){const v=LV_U[inp.value]!=null?inp.value:'Normal';
    const w=document.createElement('div');w.className='lvpick';w.dataset.v=v;w.innerHTML=`<input type="hidden" name="importance" value="${esc(v)}">${['Low','Normal','High','Urgent'].map(l=>`<button type="button" data-lvl="${l}" class="sw-${l}" aria-pressed="${l===v}">${l==='Normal'?ic('reminder'):lvBars(l)}<span>${l}</span></button>`).join('')}`;
    sel.replaceWith(w)}}}catch(e){console.error(e)}
  return r}}
/* saving a reminder keeps the nagging level (urg) in step with the importance picked in the form */
{const _sv30=save;save=function(){try{for(const e of db.entries){if(e.type==='reminder'&&LV_U[e.importance]!=null){const u=LV_U[e.importance];if((+e.urg||0)!==u){if(u)e.urg=u;else delete e.urg}}}}catch(x){}return _sv30.apply(this,arguments)}}

/* ---------------------------------------------------------------- 2. the + sheet */
const AREAS=[
  ['Health','#5FBF8A',['food','caffeine','workout','weight','injury']],
  ['Work','#5B8DEF',['task','meeting','project','job']],
  ['School','#9A7BEA',['class','grades','cards']],
  ['Money & travel','#E8A33D',['expense','trip']],
  ['Notes','#E07A93',['reminder','note','idea','scrap']]];
const AREA_OF={};AREAS.forEach(([n,c,ks])=>ks.forEach(k=>AREA_OF[k]=[n,c]));
const ADD_X={caffeine:['Caffeine','cup'],grades:['Grade','grades'],cards:['Flashcard','cards']};
const addLabel=k=>ADD_X[k]?ADD_X[k][0]:TYPES[k]?TYPES[k].label.replace('Job application','Job'):k;
const addIcon=k=>ADD_X[k]?ADD_X[k][1]:k;
const addOk=k=>ADD_X[k]?(k!=='grades'||typeof openClassGrades==='function')&&(k!=='cards'||typeof openCardForm==='function'):!!TYPES[k];
const useLog=()=>{try{return JSON.parse(localStorage.getItem('lifeAddUse')||'{}')}catch(e){return{}}};
function useNote(k){try{const u=useLog();(u[k]=u[k]||[]).push(Date.now());u[k]=u[k].slice(-40);localStorage.setItem('lifeAddUse',JSON.stringify(u))}catch(e){}}
/* frecency: every add counts, recent ones count more (half-life 10 days) */
function addRank(){const now=Date.now(),H=10*864e5,s={};const bump=(k,t)=>{if(!t||!AREA_OF[k])return;const a=now-t;if(a<0||a>90*864e5)return;s[k]=(s[k]||0)+Math.pow(.5,a/H)};
  for(const e of db.entries)bump(e.type,e.created);
  try{for(const c of (db.caf||[]))bump('caffeine',c.at)}catch(e){}
  const u=useLog();for(const k in u)for(const t of u[k])bump(k,t);
  return s}
function addTile(k,big){const[,c]=AREA_OF[k]||['','#888'];
  return`<button class="${big?'ad-big':'ad-pill'}" ${ADD_X[k]?`data-addx="${k}"`:`data-add="${k}"`} style="--ac:${c}"><span class="ad-i">${ic(addIcon(k))}</span><span class="ad-l">${esc(addLabel(k))}</span></button>`}
{const _oa30=openAdd;openAdd=function(){
  const t=TABS[state.tab],k=t.subs?state.sub[state.tab]:null;
  if(k&&(TYPES[k]||k==='workout'||k==='grades'||k==='cards'||k==='expense'))return _oa30.apply(this,arguments);
  const sc=addRank(),all=AREAS.flatMap(a=>a[2]).filter(addOk);
  let top=all.filter(x=>sc[x]>0).sort((a,b)=>sc[b]-sc[a]).slice(0,6);
  for(const x of (t.add||[]).concat(['food','task','reminder','caffeine','weight','note']))if(top.length<6&&!top.includes(x)&&addOk(x))top.push(x);
  openSheet(`${sheetHead('Add')}
    <div class="ad-cap">Most used</div><div class="ad-top">${top.map(x=>addTile(x,true)).join('')}</div>
    <div class="ad-q"></div>
    ${AREAS.map(([n,c,ks])=>{const r=ks.filter(addOk);return r.length?`<div class="ad-g" style="--ac:${c}"><div class="ad-h"><i></i>${esc(n)}</div><div class="ad-row">${r.map(x=>addTile(x,false)).join('')}</div></div>`:''}).join('')}`);
  const sh=document.querySelector('.sheet');if(sh)sh.classList.add('ad-sheet');
  try{const q=document.querySelector('#sheetBody .ad-q');if(q&&typeof quickBar==='function')q.innerHTML=quickBar('qcAdd')}catch(e){}
}}
{const _os30=openSheet;openSheet=function(){const s=document.querySelector('.sheet');if(s)s.classList.remove('ad-sheet');return _os30.apply(this,arguments)}}
document.addEventListener('click',e=>{const a=e.target.closest('#sheetBody [data-add],#sheetBody [data-addx]');if(!a)return;const k=a.dataset.add||a.dataset.addx;useNote(k);
  if(!a.dataset.addx)return;e.preventDefault();e.stopImmediatePropagation();
  if(k==='caffeine')return openCaf();if(k==='grades')return openClassGrades(null);if(k==='cards')return openCardForm()},true);

/* ---------------------------------------------------------------- 4. caffeine */
/* mg per serving. Chains: Starbucks / Dunkin' published figures; cans: the number printed on the can (US). */
const DRINKS=[
  ['Coffee shop','Brewed coffee','8 oz',95,'cup'],['Coffee shop','Starbucks Pike Place','grande',310,'cup'],['Coffee shop','Starbucks Cold Brew','grande',205,'iced'],
  ['Coffee shop','Starbucks Nitro Cold Brew','grande',280,'iced'],['Coffee shop','Starbucks Iced Coffee','grande',185,'iced'],['Coffee shop','Starbucks Caffè Americano','grande',225,'cup'],
  ['Coffee shop','Starbucks Latte / Cappuccino','grande',150,'cup'],['Coffee shop','Starbucks Flat White','grande',195,'cup'],['Coffee shop','Starbucks Iced Shaken Espresso','grande',255,'iced'],
  ['Coffee shop','Starbucks Coffee Frappuccino','grande',95,'iced'],['Coffee shop','Starbucks Chai Latte','grande',95,'tea'],
  ['Coffee shop','Dunkin’ Original Blend','medium',210,'cup'],['Coffee shop','Dunkin’ Iced Coffee','medium',297,'iced'],['Coffee shop','Dunkin’ Cold Brew','medium',260,'iced'],
  ['Coffee shop','Dunkin’ Latte','medium',166,'cup'],['Coffee shop','Dunkin’ Americano','medium',245,'cup'],['Coffee shop','Dunkin’ Frozen Coffee','medium',295,'iced'],['Coffee shop','Dunkin’ Energy Cold Brew','medium',378,'iced'],
  ['Coffee','Espresso','single shot',64,'espresso'],['Coffee','Espresso','double shot',128,'espresso'],['Coffee','Cold brew (home)','12 oz',200,'iced'],['Coffee','Instant coffee','8 oz',62,'cup'],['Coffee','Decaf coffee','8 oz',2,'cup'],
  ['Energy drink','Monster Energy','16 oz can',160,'can'],['Energy drink','Monster Ultra (zero sugar)','16 oz can',150,'can'],['Energy drink','Java Monster','15 oz can',200,'can'],
  ['Energy drink','Celsius','12 oz can',200,'can'],['Energy drink','Celsius Essentials','16 oz can',270,'can'],['Energy drink','Celsius Heat','16 oz can',300,'can'],
  ['Energy drink','Red Bull','8.4 oz can',80,'can'],['Energy drink','Red Bull','12 oz can',114,'can'],['Energy drink','Red Bull','16 oz can',151,'can'],
  ['Energy drink','Alani Nu','12 oz can',200,'can'],['Energy drink','Ghost Energy','16 oz can',200,'can'],['Energy drink','C4 Energy','16 oz can',200,'can'],['Energy drink','Prime Energy','12 oz can',200,'can'],
  ['Energy drink','Bang','16 oz can',300,'can'],['Energy drink','Reign','16 oz can',300,'can'],['Energy drink','Rockstar','16 oz can',160,'can'],['Energy drink','NOS','16 oz can',160,'can'],
  ['Energy drink','Full Throttle','16 oz can',160,'can'],['Energy drink','Gatorade Fast Twitch','12 oz',200,'bottle'],['Energy drink','Starbucks Baya Energy','12 oz can',170,'can'],
  ['Energy drink','G Fuel (can)','16 oz can',140,'can'],['Energy drink','Guru','8.4 oz can',140,'can'],['Energy drink','Zevia Energy','12 oz can',120,'can'],['Energy drink','Mountain Dew Kickstart','16 oz can',92,'can'],
  ['Energy drink','5-hour Energy','shot',200,'shot'],['Energy drink','5-hour Energy Extra Strength','shot',230,'shot'],
  ['Tea','Black tea','8 oz',47,'tea'],['Tea','Green tea','8 oz',28,'tea'],['Tea','Matcha','1 tsp powder',70,'matcha'],['Tea','Yerba mate','8 oz',80,'tea'],
  ['Soda','Coca-Cola','12 oz can',34,'bottle'],['Soda','Diet Coke','12 oz can',46,'bottle'],['Soda','Coke Zero','12 oz can',34,'bottle'],['Soda','Pepsi','12 oz can',38,'bottle'],
  ['Soda','Mountain Dew','12 oz can',54,'bottle'],['Soda','Dr Pepper','12 oz can',41,'bottle'],
  ['Other','Caffeine pill','1 tablet',200,'capsule'],['Other','Pre-workout (C4 Original)','1 scoop',150,'scoop'],['Other','Dark chocolate','1 oz',23,'choc']];
const CAF_G=['Coffee shop','Coffee','Energy drink','Tea','Soda','Other'];
const CS2={q:'',pick:null,mult:1,ago:0};
const cafHL=()=>({fast:4,typ:5,slow:6.5}[db.settings.cafHL]||5)*36e5;
const CAF_LINE=50,LAT=15*6e4,NEED=8*36e5;
const cafAt2=(t,ds)=>{const HLx=cafHL();return ds.reduce((s,d)=>{const dt=t-d.at;if(dt<0)return s;return s+d.mg*(dt<ABS?dt/ABS:Math.pow(.5,(dt-ABS)/HLx))},0)};
const drinkIcon=n=>{const d=DRINKS.find(x=>x[1]===n||`${x[1]} · ${x[2]}`===n);if(d)return d[4];return/cold|iced|nitro|frapp/i.test(n)?'iced':/espresso/i.test(n)?'espresso':/tea|chai|mate/i.test(n)?'tea':/matcha/i.test(n)?'matcha':/coke|pepsi|dew|soda|pepper/i.test(n)?'bottle':/monster|celsius|bull|bang|ghost|energy|reign|alani|prime|rockstar|c4/i.test(n)?'can':/pill|tablet/i.test(n)?'capsule':'cup'};
/* when you should sleep: 8 h before your usual wake-up (or your set bedtime), but never before the caffeine clears */
function sleepPlan(ds,now){
  const R=typeof rhythmData==='function'?rhythmData():null,d0=new Date();d0.setHours(0,0,0,0);
  let wake=R&&R.uw!=null?R.uw:null,ideal;
  if(wake!=null){let w=d0.getTime()+wake*6e4;if(w<now+4*36e5)w+=864e5;ideal=w-NEED-LAT}else ideal=bedTs();
  if(ideal<now-2*36e5)ideal+=864e5;
  let ready=null;const step=5*6e4;if(cafAt2(now,ds)<CAF_LINE)ready=now;else for(let t=now;t<now+30*36e5;t+=step)if(cafAt2(t,ds)<CAF_LINE){ready=t;break}
  const bed=Math.max(ideal,ready||ideal),asleep=bed+LAT,cost=Math.max(0,(ready||0)-ideal);
  return{ideal,ready,bed,asleep,cost,wake:wake!=null?ideal+NEED+LAT:null,atBed:cafAt2(ideal,ds)}}
const tmS=t=>new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
function cafGraph(ds,now,S){
  const d6=new Date();d6.setHours(6,0,0,0);const t0=Math.min(d6.getTime(),ds.length?ds[0].at:now,now-3*36e5),t1=Math.max(S.asleep+90*6e4,now+3*36e5),N=120;
  const pts=[];let mx=120;for(let i=0;i<=N;i++){const t=t0+(t1-t0)*i/N,v=cafAt2(t,ds);mx=Math.max(mx,v);pts.push([t,v])}
  const W=320,H=132,top=22,bot=20,X=t=>(t-t0)/(t1-t0)*W,Y=v=>H-bot-v/mx*(H-bot-top);
  const f=n=>n.toFixed(1),line=pts.map(([t,v],i)=>`${i?'L':'M'}${f(X(t))} ${f(Y(v))}`).join(''),area=`${line}L${W} ${H-bot}L0 ${H-bot}Z`;
  const past=pts.filter(([t])=>t<=now),pl=past.map(([t,v],i)=>`${i?'L':'M'}${f(X(t))} ${f(Y(v))}`).join('');
  const mark=(t,cls,lab,y)=>`<g class="cg-m ${cls}"><path d="M${f(X(t))} ${top-4}V${H-bot}"/><text x="${f(Math.min(W-2,Math.max(2,X(t))))}" y="${y}" text-anchor="${X(t)<40?'start':X(t)>W-40?'end':'middle'}">${lab}</text></g>`;
  const cv=cafAt2(now,ds);
  return`<div class="cg"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Caffeine in your body, with bedtime and sleep time">
    <defs><linearGradient id="cgf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E0A06A" stop-opacity=".42"/><stop offset="1" stop-color="#E0A06A" stop-opacity="0"/></linearGradient>
      <clipPath id="cgc"><rect x="0" y="0" width="${W}" height="${f(Y(CAF_LINE))}"/></clipPath></defs>
    ${S.ready&&S.ready>now?`<rect class="cg-wired" x="${f(X(now))}" y="${top-4}" width="${f(X(S.ready)-X(now))}" height="${f(H-bot-top+4)}"/>`:''}
    <path d="${area}" fill="url(#cgf)"/>
    <path d="${line}" class="cg-l fut"/><path d="${pl}" class="cg-l"/>
    <path d="${line}" class="cg-l hot" clip-path="url(#cgc)"/>
    <path d="M0 ${f(Y(CAF_LINE))}H${W}" class="cg-th"/><text x="2" y="${f(Y(CAF_LINE)-4)}" text-anchor="start" class="cg-tl">${CAF_LINE} mg sleep line</text>
    ${mark(now,'now','now',top-8)}
    ${S.ready&&S.ready>now+10*6e4&&Math.abs(X(S.ready)-X(S.bed))>70?mark(S.ready,'rdy',`clear ${tmS(S.ready)}`,top-8):S.ready&&S.ready>now+10*6e4?mark(S.ready,'rdy','',top-8):''}
    ${mark(S.bed,'bed',`bed ${tmS(S.bed)}`,top-8)}
    <g class="cg-z"><circle cx="${f(X(S.asleep))}" cy="${f(H-bot)}" r="9"/><svg x="${f(X(S.asleep)-6)}" y="${f(H-bot-6)}" width="12" height="12" viewBox="0 0 24 24">${P.moon}</svg></g>
    <circle cx="${f(X(now))}" cy="${f(Y(cv))}" r="4" class="cg-dot"/></svg>
    <div class="cg-ax"><span>${esc(tmS(t0))}</span><span class="cg-as">${ic('moon')}asleep ≈ ${esc(tmS(S.asleep))}</span><span>${esc(tmS(t1))}</span></div></div>`}
caffeineCard=function(){
  const ds=cafDoses(),now=Date.now(),cur=cafAt2(now,ds),S=sleepPlan(ds,now);
  const d0=new Date();d0.setHours(0,0,0,0);const tot=ds.filter(x=>x.at>=d0.getTime()).reduce((s,x)=>s+x.mg,0);
  const rec=[];for(const c of cafLog().slice().reverse()){if(rec.length>=3)break;if(c&&c.name&&!rec.some(r=>r.name===c.name))rec.push(c)}
  const dd=CS2.pick||(rec[0]?{n:rec[0].name,mg:rec[0].mg}:{n:'Brewed coffee · 8 oz',mg:95});
  const pick=`<div class="caf-pk"><button class="caf-dd" data-cafdd aria-haspopup="dialog"><span class="caf-di">${ic(drinkIcon(dd.n))}</span><span class="caf-dn"><b>${esc(dd.n)}</b><small>${Math.round(dd.mg)} mg</small></span>${ic('chev')}</button><button class="primary caf-go" data-caflog="${esc(dd.n)}|${Math.round(dd.mg)}">Log</button></div>
    ${rec.length?`<div class="caf-rc">${rec.map(c=>`<button data-caflog="${esc(c.name)}|${Math.round(c.mg)}">${ic(drinkIcon(c.name))}<span>${esc(c.name.split(' · ')[0])}</span><small>${Math.round(c.mg)}</small></button>`).join('')}</div>`:''}`;
  if(!ds.length)return section('Caffeine',`<div class="card-s caf2"><p class="small" style="margin:0 0 12px">Nothing in your system. Suggested bed tonight ${esc(tmS(S.bed))}, asleep around ${esc(tmS(S.asleep))}.</p>${pick}</div>`);
  const msg=S.cost>10*6e4?`Caffeine pushes sleep back <b>${Math.round(S.cost/6e4)} min</b>: it drops under ${CAF_LINE} mg at <b>${esc(tmS(S.ready))}</b>. Skip more today.`:
    `In bed by <b>${esc(tmS(S.bed))}</b> and you’ll likely be asleep around <b>${esc(tmS(S.asleep))}</b>${S.wake?`, ${Math.round(NEED/36e5)} h before your usual ${esc(tmS(S.wake))} wake-up`:''}.`;
  let cut='';if(S.cost<=10*6e4){const left=CAF_LINE-S.atBed;if(left>0){const c=S.ideal-ABS-cafHL()*Math.log2(95/left);cut=c>now?` Last 8 oz coffee by <b>${esc(tmS(c))}</b>.`:' Another coffee now would still be in you at bedtime.'}}
  return section('Caffeine',`<div class="card-s caf2"><div class="caf-st"><div><b class="num">${Math.round(cur)}</b><span>mg in you</span></div><div><b class="num">${Math.round(tot)}</b><span>mg today${tot>400?' · over 400':''}</span></div><div><b class="num">${esc(tmS(S.asleep).replace(/\s?[AP]M/i,''))}<small>${esc((tmS(S.asleep).match(/[AP]M/i)||[''])[0])}</small></b><span>likely asleep</span></div></div>
    ${cafGraph(ds,now,S)}<p class="small caf-msg">${msg}${cut}</p>${pick}</div>`,
    cafLog().some(x=>x.at>Date.now()-6*36e5)?`<button class="link" data-cafundo>Undo last</button>`:'')};
function cafSheetBody(){
  const q=CS2.q.trim().toLowerCase(),hit=DRINKS.filter(d=>!q||(d[1]+' '+d[2]+' '+d[0]).toLowerCase().includes(q));
  const p=CS2.pick;
  return`${p?`<div class="caf-sel card-s"><div class="caf-sh"><span class="caf-di">${ic(drinkIcon(p.n))}</span><div><b>${esc(p.n)}</b><small>${Math.round(p.mg*CS2.mult)} mg</small></div></div>
    <div class="caf-o"><span class="cap">Amount</span><div class="seg2">${[[.5,'Half'],[1,'One'],[1.5,'1½'],[2,'Two']].map(([v,l])=>`<button data-cafm="${v}" aria-pressed="${CS2.mult===v}">${l}</button>`).join('')}</div></div>
    <div class="caf-o"><span class="cap">When</span><div class="seg2">${[[0,'Now'],[30,'30 min ago'],[60,'1 h ago'],[120,'2 h ago']].map(([v,l])=>`<button data-cafa="${v}" aria-pressed="${CS2.ago===v}">${l}</button>`).join('')}</div></div>
    <button class="primary caf-save" data-cafsave>Log ${Math.round(p.mg*CS2.mult)} mg</button></div>`:''}
    <label class="fld caf-s" for="cafQ"><span>Find a drink</span><input id="cafQ" type="search" autocomplete="off" placeholder="Monster, cold brew, Celsius, matcha" value="${esc(CS2.q)}"></label>
    ${CAF_G.map(g=>{const r=hit.filter(d=>d[0]===g);return r.length?`<div class="caf-gh">${g}</div><div class="caf-l">${r.map(d=>`<button data-cafpick="${esc(d[1]+' · '+d[2])}|${d[3]}" aria-pressed="${!!(p&&p.n===d[1]+' · '+d[2])}"><span class="caf-di">${ic(d[4])}</span><span class="caf-ln"><b>${esc(d[1])}</b><small>${esc(d[2])}</small></span><b class="num">${d[3]}<small> mg</small></b></button>`).join('')}</div>`:''}).join('')||'<p class="hint">No match. Enter the amount below.</p>'}
    <div class="caf-gh">Something else</div><div class="caf-cu"><label class="fld" for="cafN"><span>Drink</span><input id="cafN" placeholder="${esc(CS2.q||'e.g. Iced latte')}"></label><label class="fld" for="cafMg"><span>Caffeine (mg)</span><input id="cafMg" type="number" inputmode="numeric" placeholder="120"></label><button class="secondary" data-cafcustom>Use</button></div>
    <div class="caf-gh">How fast you clear caffeine</div><div class="seg2">${[['fast','Fast · 4 h'],['typ','Typical · 5 h'],['slow','Slow · 6.5 h']].map(([v,l])=>`<button data-cafhl="${v}" aria-pressed="${(db.settings.cafHL||'typ')===v}">${l}</button>`).join('')}</div>
    <p class="small" style="margin:8px 2px 0;color:var(--muted)">Half-life varies by person (roughly 3–7 h). Slow if coffee keeps you up for hours; fast if it wears off quickly. The sleep line is ${CAF_LINE} mg, and “asleep” adds ${LAT/6e4} minutes to fall asleep.</p>`}
function openCaf(){CS2.mult=1;CS2.ago=0;NAV_DIR=1;FORCE_MODE='m-bottom tall';openSheet(`${sheetHead('Caf<em>feine</em>')}<div id="cafB">${cafSheetBody()}</div>`)}
function cafRefresh(keepFocus){const b=$('#cafB');if(!b)return;const f=document.activeElement&&document.activeElement.id==='cafQ',pos=f?document.activeElement.selectionStart:0;b.innerHTML=cafSheetBody();try{deEmoji(b)}catch(e){}if(f||keepFocus){const q=$('#cafQ');q.focus({preventScroll:true});try{q.setSelectionRange(pos,pos)}catch(e){}}}
function cafAdd(name,mg,ago){cafLog().push({id:uid(),at:Date.now()-(ago||0)*6e4,mg:Math.round(mg),name});save();tick();
  const S=sleepPlan(cafDoses(),Date.now());toast(`${name.split(' · ')[0]} · ${Math.round(mg)} mg. ${S.cost>10*6e4?`Clears by ${tmS(S.ready)}`:`Asleep ≈ ${tmS(S.asleep)}`}`);render(false)}
let cafT=0;
document.addEventListener('input',e=>{if(e.target.id!=='cafQ')return;CS2.q=e.target.value;clearTimeout(cafT);cafT=setTimeout(()=>cafRefresh(true),120)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-cafdd],[data-caflog],[data-cafpick],[data-cafm],[data-cafa],[data-cafsave],[data-cafcustom],[data-cafhl]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
  const d=b.dataset;
  if(d.cafdd!=null)return openCaf();
  if(d.caflog){const[n,mg]=d.caflog.split('|');cafAdd(n,+mg,0);return}
  if(d.cafpick){const[n,mg]=d.cafpick.split('|');CS2.pick={n,mg:+mg};CS2.mult=1;CS2.ago=0;cafRefresh();try{$('.sheet').scrollTo({top:0,behavior:'smooth'})}catch(x){}return}
  if(d.cafm){CS2.mult=+d.cafm;cafRefresh();return}
  if(d.cafa){CS2.ago=+d.cafa;cafRefresh();return}
  if(d.cafsave!=null&&CS2.pick){useNote('caffeine');cafAdd(CS2.pick.n,CS2.pick.mg*CS2.mult,CS2.ago);closeSheet();return}
  if(d.cafcustom!=null){const n=($('#cafN').value||CS2.q||'Caffeine').trim(),mg=num($('#cafMg').value);if(!mg){toast('Enter the caffeine in mg');return}CS2.pick={n,mg};CS2.mult=1;cafRefresh();try{$('.sheet').scrollTo({top:0,behavior:'smooth'})}catch(x){}return}
  if(d.cafhl){db.settings.cafHL=d.cafhl;save();cafRefresh();render(false);return}},true);

/* habits: icon picker */
document.addEventListener('click',e=>{const b=e.target.closest('[data-hico]');if(!b)return;e.preventDefault();const w=b.closest('.hicop');w.querySelector('#hIco').value='i:'+b.dataset.hico;w.querySelectorAll('[data-hico]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))},true);

/* ---------------------------------------------------------------- 1. liquid glass */
const LG={ctxs:[],light:{x:innerWidth*.25,y:innerHeight*.35},tgt:{x:innerWidth*.25,y:innerHeight*.35},until:0,raf:0,t0:performance.now(),bg:[.1,.1,.1],acc:[.94,.43,.27],dark:1,scroll:0};
const lgOn=()=>db.settings.lglass!==false&&!!window.WebGLRenderingContext;
const LG_FS=`precision highp float;
uniform vec2 uRes;uniform float uRad;uniform vec2 uLight;uniform float uT;uniform float uS;uniform vec3 uBg;uniform vec3 uAcc;uniform float uDark;uniform float uDpr;uniform vec2 uOff;uniform vec2 uVp;
float sdRB(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 env(vec2 sp){vec2 u=sp/uVp;float s=uS*.0012;
  vec3 c=uBg*(uDark>.5?1.6:.97)+vec3(uDark>.5?.05:0.);
  vec2 a=vec2(.25+.12*sin(uT*.21+s*3.),.3-mod(s,1.4)+.2);vec2 b=vec2(.8+.1*cos(uT*.17),.75-mod(s*.7,1.5)+.3);vec2 g=vec2(.55,.1+mod(s*1.3,1.6));
  c+=uAcc*.65*exp(-7.*dot(u-a,u-a));c+=vec3(.35,.62,1.)*.38*exp(-9.*dot(u-b,u-b));c+=vec3(.55,1.,.7)*.28*exp(-10.*dot(u-g,u-g));
  c+=(uDark>.5?.07:-.05)*(.5+.5*sin(u.x*18.+u.y*7.-s*25.));
  return c;}
void main(){vec2 fc=vec2(gl_FragCoord.x,uRes.y*uDpr-gl_FragCoord.y)/uDpr;vec2 h=uRes*.5;vec2 p=fc-h;
  float d=sdRB(p,h,uRad);if(d>1.){gl_FragColor=vec4(0.);return;}
  float bw=min(18.,min(uRes.x,uRes.y)*.4);float e=clamp(-d/bw,0.,1.);float hh=sqrt(max(0.,1.-(1.-e)*(1.-e)));
  vec2 ep=vec2(.75,0.);vec2 n=vec2(sdRB(p+ep.xy,h,uRad)-sdRB(p-ep.xy,h,uRad),sdRB(p+ep.yx,h,uRad)-sdRB(p-ep.yx,h,uRad));n=n/(length(n)+1e-5);
  float bend=1.-hh;vec2 sp=fc+uOff;float k=bw*2.2*bend;
  vec3 col=vec3(env(sp-n*k).r,env(sp-n*k*1.22).g,env(sp-n*k*1.45).b);
  vec2 L2=uLight-sp;vec3 N=normalize(vec3(n*bend*1.8,max(hh,.15)));vec3 Ld=normalize(vec3(L2,180.));
  float spec=pow(max(dot(reflect(-Ld,N),vec3(0.,0.,1.)),0.),22.);
  float near=exp(-length(L2)/(uVp.x*.9));
  float line=smoothstep(1.8,0.,abs(d+1.1));
  vec3 rb=.55+.45*cos(atan(n.y,n.x)*1.+uT*.25+vec3(0.,2.1,4.2));
  float rim=pow(1.-e,1.4);
  float a=rim*.62+line*.45;
  vec3 o=col*rim*.95+rb*line*.5*(.5+near)+vec3(1.)*spec*(.75*rim+.2)*(.45+near);
  float sh=.05*hh*(.5+.5*sin((sp.x-sp.y)*.018+uT*.6+uS*.01));o+=vec3(sh);
  a=clamp(max(a+spec*.55*(.45+near),sh),0.,.92);
  float aa=clamp(.5-d,0.,1.);gl_FragColor=vec4(o*aa,a*aa);}`;
const LG_VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
function lgColor(v){const pr=document.createElement('i');pr.style.cssText=`position:absolute;color:${v};display:none`;document.body.appendChild(pr);const c=getComputedStyle(pr).color;pr.remove();const m=c.match(/[\d.]+/g)||[0,0,0];return[+m[0]/255,+m[1]/255,+m[2]/255]}
function lgTheme(){try{LG.bg=lgColor('var(--bg)');LG.acc=lgColor('var(--accent)');LG.dark=(LG.bg[0]+LG.bg[1]+LG.bg[2])/3<.5?1:0}catch(e){}}
function lgMake(host,rad){
  const cv=document.createElement('canvas');cv.className='lgc';cv.setAttribute('aria-hidden','true');
  const gl=cv.getContext('webgl',{premultipliedAlpha:true,alpha:true,antialias:false,preserveDrawingBuffer:false});if(!gl)return null;
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x};
  const pg=gl.createProgram();gl.attachShader(pg,sh(gl.VERTEX_SHADER,LG_VS));gl.attachShader(pg,sh(gl.FRAGMENT_SHADER,LG_FS));gl.linkProgram(pg);if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw new Error('link');
  gl.useProgram(pg);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(pg,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const U={};['uRes','uRad','uLight','uT','uS','uBg','uAcc','uDark','uDpr','uOff','uVp'].forEach(k=>U[k]=gl.getUniformLocation(pg,k));
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  host.prepend(cv);host.classList.add('lg-host');
  return{host,cv,gl,U,rad,w:0,h:0}}
function lgHosts(){return[['.dock .tabs',r=>r.height/2],['#fab',r=>r.width/2],['#top .top-in, #top>.bar, #top',r=>Math.min(r.height/2,parseFloat(getComputedStyle(document.querySelector('#top .top-in, #top>.bar, #top')).borderTopLeftRadius)||28)]]}
function lgEnsure(){
  if(!lgOn()){LG.ctxs.forEach(c=>{try{c.cv.remove();c.host.classList.remove('lg-host')}catch(e){}});LG.ctxs=[];document.documentElement.classList.remove('lg');return}
  document.documentElement.classList.add('lg');
  LG.ctxs=LG.ctxs.filter(c=>c.host.isConnected&&c.cv.isConnected);
  for(const[sel,radF]of lgHosts()){const host=document.querySelector(sel);if(!host||LG.ctxs.some(c=>c.host===host))continue;
    const r=host.getBoundingClientRect();if(r.width<20||r.height<20)continue;
    try{const c=lgMake(host,radF);if(c)LG.ctxs.push(c)}catch(e){console.warn('glass',e);db.settings.lglass=false;return}}
  lgKick(900)}
function lgDraw(){
  const now=performance.now(),t=(now-LG.t0)/1000,dpr=Math.min(2,devicePixelRatio||1);
  LG.light.x+=(LG.tgt.x-LG.light.x)*.14;LG.light.y+=(LG.tgt.y-LG.light.y)*.14;
  for(const c of LG.ctxs){const r=c.host.getBoundingClientRect();if(!r.width)continue;
    const W=Math.round(r.width*dpr),H=Math.round(r.height*dpr);if(c.cv.width!==W||c.cv.height!==H){c.cv.width=W;c.cv.height=H}
    const gl=c.gl,U=c.U;gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.uRes,r.width,r.height);gl.uniform1f(U.uRad,Math.min(c.rad(r),r.height/2,r.width/2));gl.uniform2f(U.uLight,LG.light.x,LG.light.y);
    gl.uniform1f(U.uT,noMotion()?0:t);gl.uniform1f(U.uS,LG.scroll);gl.uniform3fv(U.uBg,LG.bg);gl.uniform3fv(U.uAcc,LG.acc);gl.uniform1f(U.uDark,LG.dark);
    gl.uniform1f(U.uDpr,dpr);gl.uniform2f(U.uOff,r.left,r.top);gl.uniform2f(U.uVp,innerWidth,innerHeight);gl.drawArrays(gl.TRIANGLES,0,3)}}
function lgLoop(){LG.raf=0;if(!LG.ctxs.length||document.hidden)return;lgDraw();if(performance.now()<LG.until&&!noMotion())LG.raf=requestAnimationFrame(lgLoop)}
function lgKick(ms){LG.until=Math.max(LG.until,performance.now()+(ms||1200));if(!LG.raf)LG.raf=requestAnimationFrame(lgLoop)}
addEventListener('pointerdown',e=>{LG.tgt={x:e.clientX,y:e.clientY};lgKick(1600)},{passive:true,capture:true});
addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='mouse'){LG.tgt={x:e.clientX,y:e.clientY};lgKick(900)}},{passive:true,capture:true});
try{SC.addEventListener('scroll',()=>{LG.scroll=SC.scrollTop;LG.tgt={x:innerWidth*(.2+.6*((SC.scrollTop/700)%1)),y:innerHeight*.55};lgKick(700)},{passive:true})}catch(e){}
addEventListener('resize',()=>{lgEnsure();lgKick(400)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)lgKick(800)});
/* a slow light sweep now and then, so the glass is alive without running all the time */
setInterval(()=>{if(document.hidden||noMotion()||!LG.ctxs.length)return;LG.tgt={x:innerWidth*(Math.random()<.5?-.1:1.1),y:innerHeight*(.3+Math.random()*.5)};lgKick(2200)},9000);
{const _r30=render;render=function(){const r=_r30.apply(this,arguments);try{lgEnsure()}catch(e){}return r}}
{const _al30=applyLook;applyLook=function(){const r=_al30.apply(this,arguments);setTimeout(()=>{lgTheme();lgEnsure();lgKick(600)},60);return r}}
afterSplash(()=>setTimeout(()=>{lgTheme();lgEnsure()},300));
/* Settings → Appearance: Liquid glass on/off */
{const _lp30=lookPanel;lookPanel=function(){let h=_lp30.apply(this,arguments);const on=db.settings.lglass!==false;
  const seg=`<div class="lookset"><span class="cap">Liquid glass</span><div class="seg2"><button data-look="lglass" data-val="1" aria-pressed="${on}">On</button><button data-look="lglass" data-val="0" aria-pressed="${!on}">Off</button></div><p class="hint" style="margin:8px 0 0">Real glass edges drawn on the graphics card: they bend light like a lens and follow your finger. Off uses plain blur.</p></div>`;
  return h.replace('<p class="hint">Changes apply instantly behind this panel.</p>','<p class="hint">Changes apply instantly behind this panel.</p>'+seg)}}
{const _sl30=setLook;setLook=function(key,val){if(key==='lglass'){db.settings.lglass=val==='1';save();lgEnsure();document.querySelectorAll('[data-look="lglass"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.val===val)));return}return _sl30.apply(this,arguments)}}

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="nov30">
/* liquid glass */
.lg-host{isolation:isolate}
#fab.lg-host{position:relative}
.lgc{position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;pointer-events:none;z-index:0}
#fab.lg-host>svg{position:relative;z-index:1}
.tabs.lg-host>.lgc{z-index:0}
html.lg .tabs{box-shadow:0 14px 34px rgb(0 0 0 / .28)!important}
html.lg .fab{box-shadow:0 12px 28px color-mix(in srgb,var(--accent) 45%,transparent)!important}
/* the + sheet */
.sheet.ad-sheet{max-height:min(70dvh,640px)!important}
.ad-cap{font:800 12px var(--ui);color:var(--muted);margin:2px 2px 8px}
.ad-top{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.ad-big{display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;gap:12px;min-height:86px;padding:12px;border-radius:18px;text-align:left;
  background:color-mix(in srgb,var(--ac) 16%,var(--surface2));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ac) 30%,transparent);font:750 14.5px var(--ui);color:var(--ink);transition:transform .2s cubic-bezier(.34,1.56,.64,1)}
.ad-big:active,.ad-pill:active{transform:scale(.95)}
.ad-big .ad-i{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:var(--ac);color:#fff}
.ad-big .ad-i svg{width:20px;height:20px}
.ad-q{margin:12px 0 4px}
.ad-q .qbar{margin:0}
.ad-g{margin:14px 0 0}
.ad-h{display:flex;align-items:center;gap:8px;font:800 13px var(--ui);color:var(--ink);margin:0 2px 8px}
.ad-h i{width:8px;height:8px;border-radius:50%;background:var(--ac)}
.ad-row{display:flex;flex-wrap:wrap;gap:6px}
.ad-pill{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 14px 0 6px;border-radius:999px;background:var(--surface2);font:700 13.5px var(--ui);color:var(--ink);transition:transform .2s cubic-bezier(.34,1.56,.64,1)}
.ad-pill .ad-i{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;color:var(--ac);background:color-mix(in srgb,var(--ac) 20%,transparent)}
.ad-pill .ad-i svg{width:16px;height:16px}
/* reminder levels: one scale, cool to warm */
.lv-Urgent{--imp:#FF4D3D}.lv-High{--imp:#F2A33A}.lv-Normal{--imp:var(--muted)}.lv-Low{--imp:#8C9BB4}
.lvb{display:inline-flex;align-items:flex-end;gap:2px;height:14px}
.lvb i{width:3.5px;border-radius:2px;background:currentColor;opacity:.25}
.lvb i:nth-child(1){height:6px}.lvb i:nth-child(2){height:10px}.lvb i:nth-child(3){height:14px}
.lvb.lv1 i:nth-child(-n+1),.lvb.lv2 i:nth-child(-n+2),.lvb.lv3 i{opacity:1}
li.row.rmd.lvr{--imp:var(--muted)}
li.row.rmd.lv-Urgent{--imp:#FF4D3D;background:linear-gradient(90deg,rgb(255 77 61 / .22),rgb(255 77 61 / .07) 60%,transparent)!important;box-shadow:inset 0 0 0 1.5px rgb(255 77 61 / .55)!important}
li.row.rmd.lv-Urgent .rt{color:#FF8577}
li.row.rmd.lv-Urgent .rm-b{background:#FF4D3D!important;color:#fff!important;box-shadow:0 0 0 4px rgb(255 77 61 / .18)!important;animation:lvP 2.2s ease-in-out infinite}
@keyframes lvP{50%{box-shadow:0 0 0 7px rgb(255 77 61 / .06)}}
li.row.rmd.lv-High{--imp:#F2A33A;background:linear-gradient(90deg,rgb(242 163 58 / .14),transparent 60%)!important}
li.row.rmd.lv-High .rm-b{color:#F2A33A!important;box-shadow:inset 0 0 0 1.5px rgb(242 163 58 / .7)!important;background:rgb(242 163 58 / .12)!important}
li.row.rmd.lv-Low .rt{opacity:.78}
li.row.rmd.lv-Low .rm-b{color:#8C9BB4!important}
li.row.rmd.lv-Normal .rm-b{color:var(--ink)!important}
li.row.rmd .rm-b svg.i{width:19px;height:19px}
li.row.rmd .rm-m b.lvt{font:800 11px var(--ui);letter-spacing:.02em;text-transform:none;color:var(--imp)!important}
li.row.rmd.lv-Urgent .rm-m b.lvt{color:#fff!important;background:#FF4D3D;padding:2px 8px;border-radius:999px}
li.row.rmd::after{display:none}
li.row.lvr:not(.rmd).lv-Urgent{box-shadow:inset 5px 0 0 #FF4D3D!important;background:linear-gradient(90deg,rgb(255 77 61 / .18),transparent 55%)!important}
li.row.lvr:not(.rmd).lv-High{box-shadow:inset 4px 0 0 #F2A33A!important}
li.row.lvr:not(.rmd).lv-Low{box-shadow:inset 3px 0 0 #8C9BB4!important}
.lvt{display:inline-flex;align-items:center;gap:6px;font:800 11px var(--ui);color:var(--imp)}
li.row.lvr:not(.rmd) .lvt{margin-top:4px}
.swl{width:var(--swl,0px)}
.swl button{gap:4px}
.swl .sw-Low{background:#5F6C82}.swl .sw-Normal{background:#4A4740}.swl .sw-High{background:#C98320}.swl .sw-Urgent{background:#E5352B}
.swl button .lvb{height:16px}.swl button .lvb i{background:#fff}.swl button svg.i{width:18px;height:18px}
.lvpick{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.lvpick button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;height:62px;border-radius:14px;background:var(--surface2);font:750 12.5px var(--ui);color:var(--muted);transition:background .2s,color .2s}
.lvpick .sw-Low{--lc:#8C9BB4}.lvpick .sw-Normal{--lc:var(--ink)}.lvpick .sw-High{--lc:#F2A33A}.lvpick .sw-Urgent{--lc:#FF4D3D}
.lvpick button{color:var(--lc)}
.lvpick button[aria-pressed="true"]{background:color-mix(in srgb,var(--lc) 22%,var(--surface2));box-shadow:inset 0 0 0 2px var(--lc)}
.lvpick .sw-Urgent[aria-pressed="true"]{background:#FF4D3D;color:#fff;box-shadow:none}
.lvpick svg.i{width:18px;height:18px}
/* caffeine */
.caf2{padding:14px}
.caf-st{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 8px}
.caf-st b{display:block;font-size:22px;line-height:1.1}.caf-st b small{font-size:12px;margin-left:2px;color:var(--muted)}
.caf-st span{font-size:12px;color:var(--muted);font-weight:600}
.cg{margin:4px 0 0}
.cg svg{display:block;width:100%;height:auto;overflow:visible}
.cg-l{fill:none;stroke:#E0A06A;stroke-width:2.2;stroke-linejoin:round}.cg-l.fut{stroke-dasharray:4 4;opacity:.75}
.cg-l.hot{stroke:#FF6A4D;stroke-width:2.6}
.cg-th{stroke:currentColor;stroke-opacity:.35;stroke-dasharray:2 4}
.cg-tl{font:700 9px var(--ui);fill:var(--muted)}
.cg-wired{fill:#FF6A4D;fill-opacity:.07}
.cg-m path{stroke-width:1.2}.cg-m text{font:800 9.5px var(--ui)}
.cg-m.now path{stroke:var(--ink);stroke-opacity:.5}.cg-m.now text{fill:var(--muted)}
.cg-m.rdy path{stroke:#86CFA0;stroke-dasharray:3 3}.cg-m.rdy text{fill:#86CFA0}
.cg-m.bed path{stroke:#A99BFF;stroke-dasharray:3 3}.cg-m.bed text{fill:#A99BFF}
.cg-z circle{fill:#A99BFF}.cg-z svg path{fill:#fff;stroke:none}
.cg-dot{fill:#E0A06A;stroke:var(--surface,#222);stroke-width:2}
.cg-ax{display:flex;justify-content:space-between;align-items:center;font:600 11px var(--ui);color:var(--muted);margin-top:2px}
.cg-as{display:inline-flex;align-items:center;gap:4px;color:#A99BFF;font-weight:800}.cg-as svg{width:12px;height:12px}
.caf-msg{margin:10px 0 12px}
.caf-pk{display:flex;gap:8px}
.caf-dd{flex:1;min-width:0;display:flex;align-items:center;gap:10px;height:52px;padding:0 12px 0 6px;border-radius:16px;background:var(--surface2);text-align:left}
.caf-dd>svg.i{width:18px;height:18px;flex:none;color:var(--muted)}
.caf-dn{flex:1;min-width:0;display:flex;flex-direction:column}.caf-dn b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.caf-dn small{font-size:12px;color:var(--muted);font-weight:600}
.caf-di{width:40px;height:40px;flex:none;border-radius:12px;display:grid;place-items:center;background:rgb(224 160 106 / .18);color:#E0A06A}.caf-di svg{width:22px;height:22px}
.caf-go{flex:none!important;width:auto!important;min-width:0!important;height:52px;padding:0 22px;border-radius:16px}
.caf-rc{display:flex;gap:6px;margin-top:8px;overflow-x:auto;scrollbar-width:none}
.caf-rc button{flex:none;display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 12px 0 8px;border-radius:999px;background:var(--surface2);font:700 12.5px var(--ui);color:var(--ink)}
.caf-rc svg{width:16px;height:16px;color:#E0A06A}.caf-rc small{color:var(--muted);font-weight:700}
.caf-sel{padding:14px;margin:0 0 14px}
.caf-sh{display:flex;align-items:center;gap:12px;margin-bottom:12px}.caf-sh b{display:block;font-size:16px}.caf-sh small{color:var(--muted);font-weight:700}
.caf-o{margin:0 0 10px}.caf-o .cap{display:block;margin:0 0 6px}
.caf-save{width:100%;margin-top:4px}
.caf-gh{font:800 13px var(--ui);margin:16px 2px 8px}
.caf-l{display:flex;flex-direction:column;border-radius:18px;overflow:hidden;background:var(--surface2)}
.caf-l button{display:flex;align-items:center;gap:12px;padding:8px 14px 8px 8px;text-align:left;border-bottom:1px solid var(--line)}
.caf-l button:last-child{border-bottom:0}
.caf-l button[aria-pressed="true"]{background:rgb(224 160 106 / .14)}
.caf-ln{flex:1;min-width:0;display:flex;flex-direction:column}.caf-ln b{font-size:14.5px}.caf-ln small{font-size:12px;color:var(--muted);font-weight:600}
.caf-l .num{font-size:15px}.caf-l .num small{font-size:11px;color:var(--muted)}
.caf-cu{display:grid;grid-template-columns:minmax(0,1fr) 110px auto;gap:8px;align-items:end}
.caf-cu .secondary{height:48px}
/* habit icons */
.hicop{grid-column:1/-1}
.hicog{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:4px;margin-top:6px}
.hicog button{aspect-ratio:1;border-radius:10px;display:grid;place-items:center;background:var(--surface2);color:var(--muted)}
.hicog button[aria-pressed="true"]{background:var(--accent);color:#fff}
.hicog svg{width:17px;height:17px}
.hring>span svg.i,.hico svg.i{width:18px;height:18px}
.hsugg .chip svg.i{width:15px;height:15px;vertical-align:-3px}
</style>`);
