/* ===================== Dec 27: calls found in mail · "What do I order?" · back check on trips ===================== */

/* ---------- 1. calls in your mail, with the time zone worked out ----------
   Reads the unread mail Life already shows. Nothing is added by itself (a stranger's email can say anything):
   each call is one tap to add, and the id is fixed so two devices never make two copies. */
const MC_MON={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
/* people write EST in July and EDT in December: both mean "New York time" */
const MC_ZONE=[[/^(?:e[sd]?t|eastern.*)$/i,'America/New_York'],[/^(?:c[sd]?t|central.*)$/i,'America/Chicago'],[/^(?:m[sd]?t|mountain.*)$/i,'America/Denver'],[/^(?:p[sd]?t|pacific.*)$/i,'America/Los_Angeles'],[/^(?:ist|india.*)$/i,'Asia/Kolkata'],[/^(?:gst|gulf.*)$/i,'Asia/Dubai'],[/^(?:utc|gmt)$/i,'UTC']];
const MC_Z='e[sd]?t|c[sd]?t|m[sd]?t|p[sd]?t|ist|gst|(?:utc|gmt)(?:\\s*[+-]\\s*\\d{1,2}(?::?\\d\\d)?)?|(?:eastern|central|mountain|pacific|india|gulf)(?:\\s+(?:standard|daylight))?(?:\\s+time)?';
const MC_DATE=/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b(?:,?\s+(20\d\d))?/i;
const MC_TIME=new RegExp('\\b(\\d{1,2})(?::(\\d\\d))?\\s*([ap])?\\.?(?:m\\b\\.?)?(?:\\s*(?:-|–|—|to|until)\\s*(\\d{1,2})(?::(\\d\\d))?\\s*([ap])\\.?m\\b\\.?)?\\s*\\(?\\s*('+MC_Z+')?(?![a-z])','ig');
const MC_CAL=/^(?:(?:updated\s+)?invitation|appointment booked|reminder|life call)[^:]*:\s*(.+?)\s*@\s/i;
const MC_SKIP=/^\s*(?:(?:re|fw|fwd):\s*)*(?:accepted|declined|tentative|automatic reply|auto(?:matic)?[- ]?reply|out of office|cancell?ed)/i;
const MC_WORD=/\b(call|chat|meet(?:ing)?|interview|zoom|teams|google meet|connect|coffee)\b/i;
function mcWall(y,mo,d,h,mi,zone){
  if(typeof zone==='number')return Date.UTC(y,mo,d,h,mi)-zone*6e4;
  const off=t=>{const p={};for(const x of new Intl.DateTimeFormat('en-US',{timeZone:zone,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}).formatToParts(t))p[x.type]=+x.value;return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-t};
  const w=Date.UTC(y,mo,d,h,mi);let t=w-off(w);t=w-off(t);return t}
function mcZone(z){z=String(z||'').replace(/\s+/g,' ').trim();if(!z)return null;const g=/^(?:utc|gmt)\s*([+-])\s*(\d{1,2})(?::?(\d\d))?$/i.exec(z);
  if(g)return(g[1]==='-'?-1:1)*(+g[2]*60+(+g[3]||0));const m=MC_ZONE.find(([r])=>r.test(z));return m?m[1]:null}
function mcParse(m,now=Date.now()){
  const sub=cleanStr(m&&m.subject,300);if(!sub||MC_SKIP.test(sub))return null;
  const cal=MC_CAL.exec(sub),from=cleanStr(String(m.from||'').replace(/<.*>/,''),60);
  const text=cal?sub.slice(cal[0].length):sub+' \n '+cleanStr(m.preview,300);
  if(!cal&&(!MC_WORD.test(text)||/no-?reply|do-?not-?reply/i.test(String(m.from||''))))return null;
  const D=MC_DATE.exec(text);if(!D)return null;const mo=MC_MON[D[1].toLowerCase()],day=+D[2];if(day<1||day>31)return null;
  /* the first real clock time close after the date; "by 5 PM" is a deadline, not a call */
  const tail=text.slice(D.index+D[0].length,D.index+D[0].length+70);if(!cal&&/\b(?:by|before|due|deadline|expires?)\s*$/i.test(text.slice(0,D.index).replace(/\b(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*,?\s*$/i,'')))return null;
  let T=null;MC_TIME.lastIndex=0;for(let x;(x=MC_TIME.exec(tail));){if(x[3]||x[6]){T=x;break}if(!x[0])MC_TIME.lastIndex++}
  if(!T||+T[1]<1||+T[1]>12||+(T[2]||0)>59)return null;
  const h24=(h,ap)=>h%12+(/p/i.test(ap)?12:0);
  let sh;if(T[3])sh=h24(+T[1],T[3]);else{sh=h24(+T[1],T[6]);if(sh*60+ +(T[2]||0)>h24(+T[4],T[6])*60+ +(T[5]||0))sh-=12;if(sh<0)return null}
  const eh=T[4]&&+T[4]>=1&&+T[4]<=12?h24(+T[4],T[6]):null;
  let y=+D[3]||0;if(!y){const b=new Date(Date.parse(m.date)||now);y=b.getFullYear();if(Date.UTC(y,mo,day)<b.getTime()-2*864e5)y++}
  if(new Date(Date.UTC(y,mo,day)).getUTCDate()!==day)return null;
  const zt=String(T[7]||'').replace(/\s+/g,' ').trim(),zone=mcZone(zt);
  const title=cal?cleanStr(cal[1].replace(/(?:\.\.\.|…)$/,''),90):cleanStr(`Call · ${from||'from mail'}`,90);
  return{mail:String(m.id),title,from,sub,wall:{y,mo,day,sh,sm:+(T[2]||0),eh,em:+(T[5]||0)},zone,zt:zt.toUpperCase().slice(0,24),src:m.source}}
const MC_MY=()=>myTZ()||'UTC';
function mcTimes(c,zone){const w=c.wall,s=mcWall(w.y,w.mo,w.day,w.sh,w.sm,zone);let e=w.eh==null?s+18e5:mcWall(w.y,w.mo,w.day,w.eh,w.em,zone);if(e<=s)e+=864e5;if(e-s>8*36e5)e=s+18e5;return{s,e}}
function mcLocal(t){const d=new Date(t),p=n=>String(n).padStart(2,'0');return{date:`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`,time:`${p(d.getHours())}:${p(d.getMinutes())}`}}
const mcKey=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,60);
const mcId=m=>'mc-'+String(m).replace(/[^\w-]/g,'').slice(-40);
function mcFound(){
  if(isLocked()||!db||!Array.isArray(db.entries))return[];const skip=new Set(db.settings.callSkip||[]),out=[],seen=new Set(),now=Date.now();
  for(const m of[...(MAILC.items||[])].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')))){
    let c=null;try{c=mcParse(m,now)}catch(e){}if(!c||skip.has(c.mail)||(db.tomb&&db.tomb[mcId(c.mail)]))continue;
    const k=mcKey(c.title);if(seen.has(k))continue;seen.add(k);
    const t=mcTimes(c,c.zone==null?'America/New_York':c.zone);if(t.e<now)continue;
    if(db.entries.some(x=>x.id===mcId(c.mail)))continue;
    const L=mcLocal(t.s);if(c.zone!=null&&of('meeting').some(x=>x.date===L.date&&x.time===L.time))continue;
    const old=of('meeting').find(x=>x.mc&&mcKey(x.title)===k&&dayDiff(x.date)>=0);
    out.push({...c,...t,old:old?old.id:''})}
  return out.slice(0,4)}
const mcWhen=t=>{const L=mcLocal(t);return`${wdOf(L.date).slice(0,3)} ${fmtDate(L.date)}, ${fmtT(L.time)}`};
function mcSection(){const a=mcFound();if(!a.length)return'';
  return section('Calls <em>in your mail</em>',`<ul class="list card-s" id="mcalls">${a.map(c=>{const w=c.wall,o=fmtT(`${String(w.sh).padStart(2,'0')}:${String(w.sm).padStart(2,'0')}`);
    return`<li class="row mcrow"><span class="ico k-gmail">${ic('mail')}</span><div class="mcb"><span class="rt">${esc(c.title)}</span><span class="rs">${c.zone==null?`${esc(o)} on ${esc(fmtDate(mcLocal(Date.UTC(w.y,w.mo,w.day,12)).date))} · no time zone in the email. Which one?`:`${esc(mcWhen(c.s))} your time · ${esc(o)} ${esc(c.zt)}`}</span>
      <span class="mca">${(c.zone==null?[['America/New_York','ET'],['America/Chicago','CT'],['America/Los_Angeles','PT'],[MC_MY(),'My time']]:[['',c.old?'Move call':'Add call']]).map(([z,l])=>`<button class="mcgo" data-mcadd="${esc(c.mail)}" data-z="${esc(z)}">${esc(l)}</button>`).join('')}<button class="mcno" data-mcskip="${esc(c.mail)}">Ignore</button></span></div></li>`}).join('')}</ul>`)}
{const _ms=mailSection;mailSection=function(){return mcSection()+_ms.apply(this,arguments)};
 const _vt=viewToday;viewToday=function(){const h=_vt.apply(this,arguments);return h.includes('id="mcalls"')?h:h+mcSection()}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-mcadd],[data-mcskip]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
  const id=b.dataset.mcadd||b.dataset.mcskip,c=mcFound().find(x=>x.mail===id);
  if(b.dataset.mcskip)db.settings.callSkip=[...(db.settings.callSkip||[]),id].slice(-200);
  else if(c){const t=b.dataset.z?mcTimes(c,b.dataset.z):c,A=mcLocal(t.s),B=mcLocal(t.e),o={title:c.title,date:A.date,time:A.time,end:B.date===A.date?B.time:''};
    const old=c.old&&find(c.old);
    if(old){Object.assign(old,o);db.settings.callSkip=[...(db.settings.callSkip||[]),id].slice(-200)}
    else db.entries.push({id:mcId(id),type:'meeting',...o,with:c.from,notes:`From your mail: ${c.sub}`,mc:1,created:Date.now()});
    toast(`${old?'Moved to':'Added for'} ${mcWhen(t.s)}`)}
  save();DATA_VER++;const y=SC.scrollTop;render(false);SC.scrollTop=y;tick()},true);

/* ---------- 2. "What do I order?": menu photo → the dishes that fit what's left today ---------- */
const AIM={on:false,img:null,text:'',items:null,busy:false,err:'',read:0};
const MENU_PREF='No vegetables. Crispy, not only soft.';
const menuPref=()=>db.settings.menuPref==null?MENU_PREF:String(db.settings.menuPref);
/* same goals and same totals as the Recomp page: MacroFactor's day total wins over the Life food log */
function menuLeft(){const x=jDay(today());return{kcal:Math.max(0,Math.round(jKcal()-num(x.eaten))),protein:Math.max(0,Math.round(num(JRN().protein)-num(x.prot)))}}
function menuClean(a){return(Array.isArray(a)?a:[]).filter(x=>x&&typeof x==='object').slice(0,6).map(x=>({name:cleanStr(x.name)||'Dish',price:cleanStr(x.price,20),kcal:clampN(x.kcal,0,5000),protein:clampN(x.protein,0,500),fat:clampN(x.fat,0,500),carbs:clampN(x.carbs,0,800),why:cleanStr(x.why,100),ask:cleanStr(x.ask,120),fits:x.fits!==false}))}
/* small print has to stay readable, so a menu is sent larger than a plate of food */
function shrinkMenu(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{const s=Math.min(1,1500/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.66))};im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('Couldn’t read that photo'))};im.src=u})}
{const _fb=flBody;flBody=function(){if(FL.tab!=='ai'||!syncOn())return _fb.apply(this,arguments);
  const sw=`<div class="aim-sw" role="tablist"><button role="tab" aria-selected="${!AIM.on}" data-aim="0">Log what I ate</button><button role="tab" aria-selected="${AIM.on}" data-aim="1">What do I order?</button></div>`;
  if(!AIM.on)return sw+_fb.apply(this,arguments);const L=menuLeft();
  return sw+`<div class="aif"><p class="small" style="margin:0">Left today: <b class="num">${fmtN(L.kcal)}</b> kcal · <b class="num">${fmtN(L.protein)}</b> g protein</p>
    ${AIM.img&&/^data:image\//.test(AIM.img)?`<img class="aif-prev" src="${esc(AIM.img)}" alt="The menu">`:''}
    <div class="aif-pick"><label>${ic('camera')}Photo of menu<input type="file" accept="image/*" capture="environment" id="aimCam" hidden></label><label>${ic('image')}Screenshot<input type="file" accept="image/*" id="aimLib" hidden></label></div>
    <label class="fld" for="aimTxt" style="margin:0"><span>Or type the place or dishes</span><textarea id="aimTxt" rows="2" placeholder="e.g. chicken tikka, seekh kebab, club sandwich">${esc(AIM.text)}</textarea></label>
    <label class="fld" for="aimPref" style="margin:0"><span>Your taste</span><input id="aimPref" value="${esc(menuPref())}" maxlength="300" autocomplete="off"></label>
    <button class="primary" id="aimGo" ${AIM.busy?'disabled':''}>${AIM.busy?'Reading the menu…':`${ic('sparkles')}Pick for me`}</button>
    ${AIM.err?`<div class="notice">${esc(AIM.err)}</div>`:''}
    ${AIM.items&&AIM.items.length?`<div>${AIM.items.map((x,i)=>`<div class="aim-row"><span class="aim-n num">${i+1}</span><div><b>${esc(x.name)}${x.price?` <small>${esc(x.price)}</small>`:''}</b><small>${esc(fmtN(x.kcal))} kcal · ${esc(String(x.protein))} g protein${x.fits?'':` · ${esc(fmtN(x.kcal-L.kcal))} over`}</small>${x.why?`<small>${esc(x.why)}</small>`:''}${x.ask?`<small class="aim-ask">Ask for: ${esc(x.ask)}</small>`:''}</div><button class="mcgo" data-aimadd="${i}">Eat this</button></div>`).join('')}</div><p class="small">Calories and protein are estimates and can be off by 20–30%.</p>`:''}</div>`}}
document.addEventListener('change',async e=>{const id=e.target.id;if(id==='aimPref'){db.settings.menuPref=cleanStr(e.target.value,300);save();return}
  if(id!=='aimCam'&&id!=='aimLib')return;const f=e.target.files&&e.target.files[0];if(!f)return;try{AIM.img=await shrinkMenu(f);AIM.items=null;AIM.err='';flRefresh(false)}catch(x){toast(x.message)}});
document.addEventListener('input',e=>{if(e.target.id==='aimTxt')AIM.text=e.target.value});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-aim],#aimGo,[data-aimadd]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
  if(b.dataset.aim!==undefined){AIM.on=b.dataset.aim==='1';flRefresh(false);return}
  if(b.dataset.aimadd!==undefined){const x=AIM.items&&AIM.items[+b.dataset.aimadd];if(!x)return;FL.cart.push({name:x.name,grams:'',per100:null,servings:1,k:x.kcal,p:x.protein,f:x.fat,c:x.carbs});flRefresh();tick();toast('Added. Tap Log to save it.');return}
  if(AIM.busy)return;if(!AIM.img&&!AIM.text.trim()){toast('Take a photo of the menu or type some dishes');return}
  const pf=$('#aimPref');if(pf&&pf.value!==menuPref()){db.settings.menuPref=cleanStr(pf.value,300);save()}
  AIM.busy=true;AIM.err='';AIM.items=null;flRefresh(false);let to;
  try{const L=menuLeft(),r=await Promise.race([api('/ai/menu',{method:'POST',body:JSON.stringify({image:AIM.img||undefined,text:AIM.text,pref:menuPref(),kcal:L.kcal,protein:L.protein})}),new Promise((_,rej)=>{to=setTimeout(()=>rej(new Error('No answer after a minute. Try again, or type a few dishes.')),60000)})]);
    AIM.items=menuClean(r&&r.items);if(!AIM.items.length)AIM.err=cleanStr(r&&r.note,200)||(r&&r.read?'Nothing on that menu suits your taste. Change it above and try again.':'Couldn’t read a menu there. Go closer, or type a few dishes.')}
  catch(x){AIM.err=x.offline||navigator.onLine===false?'This needs a connection.':/^5\d\d$|1102|exceeded/.test(x.message)?'Your server hit a limit on that photo. Take it closer, or type a few dishes.':x.message}
  clearTimeout(to);AIM.busy=false;flRefresh(false)},true);

/* ---------- 3. back check: with an injury still open, plans that jolt, lift or twist are flagged in the trip ---------- */
const BK_RE=/\b(quad|atv|buggy|buggies|dune|roller ?coasters?|coasters?|rides?|theme park|water ?park|slides?|bungee|sky ?div\w*|paraglid\w*|parasail\w*|jet ?ski\w*|speed ?boat|camel|horse\w*|raft\w*|zip ?lin\w*|trampolin\w*|go[- ]?kart\w*|trek\w*|hik\w*|climb\w*|surf\w*|ski(?:ing)?|snowboard\w*|motiongate|ferrari world|legoland|six flags|wonderla|imagicaa)\b/i;
const bkSafe=/\b(photo|photos|watch|view|spectat\w*|bus|taxi|cab|uber|train|metro|car ride)\b/i;
const bkOpen=()=>of('injury').filter(e=>e.status!=='Healed'&&!e.sample);
const bkRisky=t=>{t=String(t||'');return BK_RE.test(t)&&!bkSafe.test(t)};
{const _ot=openTrip;openTrip=function(id){const r=_ot.apply(this,arguments);try{const inj=bkOpen(),t=find(id);if(!inj.length||!t)return r;
  const bad=(t.itin||[]).filter(x=>bkRisky(x.text));if(!bad.length)return r;const ids=new Set(bad.map(x=>x.id));
  $$('#sheetBody [data-itdel]').forEach(b=>{if(ids.has(b.dataset.itdel.split('|')[1]))b.closest('.iti').classList.add('bkbad')});
  let g=$('#sheetBody .itd');if(g&&g.previousElementSibling&&g.previousElementSibling.classList.contains('set-grp'))g=g.previousElementSibling;if(g&&!$('#bkNote'))g.insertAdjacentHTML('beforebegin',`<div class="notice" id="bkNote"><b>Check before you book.</b> ${esc(inj[0].title||'Your injury')} is still open, and ${bad.length===1?'one plan':bad.length+' plans'} here can jolt, twist or load your body: ${esc(bad.slice(0,3).map(x=>x.text).join(', '))}. Ask your doctor first, or see what else that place has.</div>`)}catch(e){console.warn('back check',e)}return r}}

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="fx13">
.mcrow{align-items:flex-start}.mcb{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;padding:4px 0}.mcb .rt,.mcb .rs{white-space:normal;overflow:visible}
.mca{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}.mcgo,.mcno{min-height:44px;padding:0 16px;border:0;border-radius:12px;font:600 14px/1 var(--ui,inherit);white-space:nowrap}
.mcgo{background:var(--ink,#EDEAE4);color:var(--bg,#131311)}.mcno{background:none;color:var(--muted)}.aif #aimGo{flex:none;min-height:50px}
.aim-sw{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;margin-bottom:14px;border-radius:12px;background:color-mix(in srgb,var(--ink,#fff) 7%,transparent)}
.aim-sw button{min-height:44px;border:0;border-radius:8px;background:none;color:var(--muted);font:600 14px/1.2 inherit;font-family:inherit}.aim-sw button[aria-selected=true]{background:color-mix(in srgb,var(--ink,#fff) 13%,transparent);color:var(--ink)}
.aim-row{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-top:1px solid color-mix(in srgb,var(--ink,#fff) 9%,transparent)}.aim-row:first-child{border-top:0}
.aim-row>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.aim-row small{color:var(--muted);font-size:13px;line-height:1.35}.aim-row .aim-ask{color:var(--ink2,var(--ink))}.aim-n{min-width:16px;color:var(--muted);padding-top:1px}
.iti.bkbad span:nth-child(2){color:var(--late,#E8806A)}
</style>`);
