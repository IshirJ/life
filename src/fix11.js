/* ===================== Dec 12: offline first ===================== */
/* Everything you do works with no connection: it is saved on this phone straight away. Whatever needs the internet
   (sync, calendars, mail, health, notifications, the widget, AI food estimates) catches up by itself the moment a
   connection comes back. */

/* 1. "this phone has changes the server hasn't seen" survives closing the app, so offline edits always go up later */
{let d=false;try{d=localStorage.getItem('ishiros.dirty')==='1'}catch(e){}
  Object.defineProperty(SYNCST,'dirty',{configurable:true,get(){return d},set(v){d=!!v;try{if(d)localStorage.setItem('ishiros.dirty','1');else localStorage.removeItem('ishiros.dirty')}catch(e){}}});
  /* a phone that already had unsynced edits marks every changed item as newer than the server's copy */
  if(d)SYNCST.gen++}

/* 2. the "changed at" stamps that sync uses are written to storage with the edit, not only on the next save */
{const _as=afterSave;afterSave=function(){const g=SYNCST.gen;const r=_as.apply(this,arguments);
  try{if(SYNCST.gen!==g&&!isLocked()&&!(typeof LOCK!=='undefined'&&LOCK.key)&&!FROZEN)lsWrite(KEY,JSON.stringify(db))}catch(e){}return r}}

/* 3. a request that can't reach the internet says so plainly instead of "Load failed" */
const isNetErr=e=>!!e&&(e.offline||e.name==='TypeError'||/load failed|failed to fetch|networkerror|network connection|internet connection/i.test(String(e.message||e)));
const OFF={on:!navigator.onLine,since:0};
{const _api=api;api=async function(){try{const r=await _api.apply(this,arguments);if(OFF.on)netBack();return r}
  catch(e){if(isNetErr(e)){netGone();const x=new Error('You’re offline. This will update when you’re connected again.');x.offline=true;throw x}if(OFF.on)netBack();throw e}}}

/* 4. a small, quiet marker while offline */
function offPill(){let p=document.getElementById('offPill');
  if(!OFF.on){if(p){p.classList.remove('on');setTimeout(()=>{if(!OFF.on&&p.isConnected)p.remove()},320)}return}
  if(!p){p=document.createElement('div');p.id='offPill';p.setAttribute('role','status');document.body.appendChild(p);requestAnimationFrame(()=>p.classList.add('on'))}
  const n=SYNCST.dirty?' · changes will sync':'';p.textContent='Offline'+n}
function netGone(){if(OFF.on)return;OFF.on=true;OFF.since=Date.now();offPill()}
let CATCH_T=0;
function netBack(){if(!OFF.on&&OFF.since)return;const was=OFF.on;OFF.on=false;offPill();if(was)catchUp()}
addEventListener('offline',netGone);
addEventListener('online',()=>{OFF.on=false;offPill();catchUp()});
/* iPhone Home Screen apps don't always get the online event: check quietly while the app is open and offline */
setInterval(()=>{if(OFF.on&&!document.hidden&&navigator.onLine!==false){fetch('manifest.webmanifest?ping='+Date.now(),{cache:'no-store'}).then(r=>{if(r.ok&&r.headers.get('content-type'))netBack()}).catch(()=>{})}offPill()},15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&OFF.on&&navigator.onLine)setTimeout(()=>{fetch('manifest.webmanifest?ping='+Date.now(),{cache:'no-store'}).then(r=>{if(r.ok)netBack()}).catch(()=>{})},300)});

/* 5. back online: everything that waited goes out, everything stale comes in */
function catchUp(){clearTimeout(CATCH_T);CATCH_T=setTimeout(async()=>{if(OFF.on||!syncOn())return;
  try{widgetAt=0;REELS_AT=0}catch(e){}
  const run=(f,ms)=>setTimeout(()=>{try{const p=f();if(p&&p.catch)p.catch(()=>{})}catch(e){}},ms);
  run(()=>syncNow(),0);run(()=>{try{liveConnect()}catch(e){}},200);
  run(()=>loadExt(true),600);run(()=>loadHealth(true),900);run(()=>loadMail(true),1200);
  run(()=>pushSchedule(true),1600);run(()=>pushWidget(true),2000);
  run(()=>typeof pullInbox==='function'&&pullInbox(),2400);run(()=>typeof importReels==='function'&&importReels(true),2800);
  run(()=>{if(meta.cloudDay!==today())return cloudBackup()},3600);
  run(aiQueueRun,1000)},700)}
/* a failed widget push no longer waits ten minutes before trying again */
{const _pw=pushWidget;pushWidget=async function(force){const r=await _pw.apply(this,arguments);if(OFF.on)widgetAt=0;return r}}

/* 6. AI food estimates while offline: the food is logged now with what you typed or the photo, and the
   calories and macros fill in when you're back online */
const AIQ_MAX=12;
function aiQueued(){return db.entries.filter(e=>e.type==='food'&&e.aiq)}
addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#aifGo');if(!b)return;
  if(navigator.onLine!==false&&!OFF.on)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(!AIF.img&&!AIF.text.trim()){toast('Take a photo or describe what you ate');return}
  if(!syncOn()){toast('AI estimates need your Life server and a connection');return}
  if(aiQueued().length>=AIQ_MAX){toast('Already 12 foods waiting for a connection. Log this one by hand.');return}
  const txt=cleanStr(AIF.text,300),title=txt||'Photo of a meal';
  db.entries.push({id:uid(),type:'food',title:title+' · estimating',meal:(FL&&FL.meal)||mealNow(),date:today(),created:Date.now(),kcal:0,protein:0,fat:0,carbs:0,aiq:{text:txt,img:AIF.img||null}});
  AIF.img=null;AIF.text='';AIF.items=null;AIF.err='';save();DATA_VER++;
  try{closeSheet()}catch(x){}render(false);tick();toast('Logged. Calories fill in when you’re back online.')},true);
let AIQ_BUSY=false;
async function aiQueueRun(){if(AIQ_BUSY||OFF.on||!syncOn()||isLocked())return;const q=aiQueued();if(!q.length)return;AIQ_BUSY=true;let done=0;
  try{for(const e of q){if(OFF.on)break;
    try{const r=await api('/ai/food',{method:'POST',body:JSON.stringify({image:e.aiq.img||undefined,text:e.aiq.text||''})});
      const it=aiFoodClean(r&&r.items);const live=find(e.id);if(!live||!live.aiq)continue;
      if(!it.length){live.title=(live.aiq.text||'Meal')+' · add calories';delete live.aiq;done++;continue}
      const s=k=>+it.reduce((t,x)=>t+num(x[k]),0).toFixed(1);
      live.kcal=Math.round(s('kcal'));live.protein=s('protein');live.fat=s('fat');live.carbs=s('carbs');
      live.title=cleanStr(it.map(x=>x.name).join(', '),80)||live.aiq.text||'Meal';live.ai=1;delete live.aiq;done++}
    catch(x){if(x.offline)break}}}
  finally{AIQ_BUSY=false}
  if(done){save();DATA_VER++;render(false);tick();toast(done===1?'Calories added for the food you logged offline':`Calories added for ${done} foods you logged offline`)}}
afterSplash(()=>setTimeout(()=>{if(navigator.onLine!==false)aiQueueRun()},4000));

/* 7. the whole food database is kept on the phone after the first time you're online, so search works offline */
afterSplash(()=>setTimeout(()=>{try{if(OFF.on||navigator.onLine===false||localStorage.getItem('ishiros.fdbwarm')==='2')return;
  navigator.serviceWorker&&navigator.serviceWorker.ready.then(r=>{const w=r.active;if(w)w.postMessage({t:'warm-fdb'})})}catch(e){}},30000));
navigator.serviceWorker&&navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.t==='fdb-warm-done')try{localStorage.setItem('ishiros.fdbwarm','2')}catch(x){}});

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="offcss">
#offPill{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 100px);z-index:9000;translate:-50% 8px;opacity:0;pointer-events:none;
  padding:6px 12px;border-radius:999px;font:500 12px/16px var(--sgf,system-ui);letter-spacing:.01em;color:var(--ink,#EDEAE4);
  background:color-mix(in srgb,var(--card,#1E1D1B) 92%,transparent);box-shadow:0 0 0 1px color-mix(in srgb,var(--ink,#fff) 10%,transparent),0 6px 18px rgba(0,0,0,.35);
  transition:opacity .25s ease-out,translate .25s ease-out}
#offPill.on{opacity:1;translate:-50% 0}
@media (prefers-reduced-motion:reduce){#offPill{transition:none}}
</style>`);
offPill();
