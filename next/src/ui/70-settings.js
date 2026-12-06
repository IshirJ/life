/* Life (new shell) · settings, sync, backup, notifications, passcode lock, boot */
'use strict';
function setTheme(t){LS.set('lifeNext.theme',t);applyTheme()}
function applyTheme(){const t=LS.get('lifeNext.theme','system'),dark=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=dark?'dark':'light';
  const m=qs('meta[name=theme-color]');if(m)m.content=dark?'#0B0F1F':'#ECEEF6'}
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme)}catch(e){}
const swRow=(title,sub,on,act,data='')=>`<li class="row"><span class="main"><span class="rt">${title}</span>${sub?`<span class="rs" style="white-space:normal">${sub}</span>`:''}</span><button class="switch" role="switch" aria-checked="${!!on}" data-act="${act}" ${data} aria-label="${title}"><i></i></button></li>`;
const navRow=(icon,title,sub,act,data='',c='')=>`<li class="row">${glyph(icon,c)}<button class="main" data-act="${act}" ${data}><span class="rt">${title}</span>${sub?`<span class="rs" style="white-space:normal">${sub}</span>`:''}</button>${ic('chev','chev')}</li>`;
PAGES.settings=()=>{const th=LS.get('lifeNext.theme','system'),s=db.settings,n=NS(),on=syncOn(),locked=!!LOCK.key;
  let h=pageTop('Settings','Life','',true);
  h+=sec('Look',`<div class="seg" role="group" aria-label="Theme">${[['system','System'],['light','Light'],['dark','Dark']].map(([k,l])=>`<button data-act="set.theme" data-t="${k}" aria-pressed="${th===k}">${l}</button>`).join('')}</div><ul class="rows tight">${swRow('24-hour clock','',s.clock24,'set.flag','data-k="clock24"')}<li class="row"><span class="main"><span class="rt">Your name</span></span><input class="inp tm" style="width:170px" data-profile="name" value="${esc(prof().name)}" aria-label="Your name"></li><li class="row"><span class="main"><span class="rt">Day view starts at</span></span><select class="inp tm" data-num="dayStart" aria-label="Day view starts at">${[5,6,7,8,9,10].map(x=>`<option value="${x}"${num(s.dayStart)===x?' selected':''}>${fmtT(pad(x)+':00')}</option>`).join('')}</select></li></ul>`);
  h+=sec('Targets',`<ul class="rows">${navRow('target','Daily targets',`${fmtN(s.kcal)} kcal · ${s.protein} g protein${s.goalWeight?' · goal '+s.goalWeight+' lb':''}`,'goals.open','','var(--d-body)')}${navRow('review','Coach',coachLine(),'coach.open','','var(--d-body)')}${navRow('habit','Habits',plural(habits().length,'habit'),'habit.manage','','var(--green)')}</ul>`);
  h+=sec('Sync and server',on?`<ul class="rows">${navRow('cloud','Sync',syncStatusText().replace('entries and notebooks','entries'),'sync.now','','var(--d-plan)')}${navRow('lock','End-to-end encryption',E2E.on?'On. This device has the passphrase.':meta.srvE2E?'Your server copy is encrypted. Enter the passphrase to sync.':'Off',E2E.on?'noop':'e2e.open','','var(--d-mind)')}${navRow('upload','Back up to server now',meta.lastCloud?'Last '+ago(meta.lastCloud):'Not yet','cloud.now')}${swRow('Sync this device','Turn off to keep this device separate',SYNC.syncOn!==false,'sync.tog')}${navRow('x','Disconnect server','Stops sync and notifications on this device','srv.off','','var(--red)')}</ul>${locked?`<p class="small" style="margin-top:8px">Sync is paused while a passcode is on (same rule as the classic app).</p>`:''}`
    :`<div class="panel"><p class="small" style="margin-bottom:12px">Connect your Life server to sync between devices, get notifications, calendars and bus times. If this is a new install, this is how your existing data arrives.</p><form data-form="srv.connect"><label class="fld"><span>Server address</span><input name="url" type="url" placeholder="https://life-sync.….workers.dev" autocomplete="off" autocapitalize="off"></label><label class="fld"><span>Key</span><input name="key" type="password" placeholder="Leave empty to pair a brand-new server" autocomplete="off"></label><button class="btn wide">Connect</button></form></div>`);
  if(on)h+=sec('Notifications',`<ul class="rows tight">${swRow('Notifications on this device',n.on?'On':'Off. iPhone needs Life opened from the Home Screen icon.',n.on,'notif.on')}${n.on?[['reminders','Reminders at their time'],['urgent','Repeat urgent and high reminders'],['classes','Before classes'],['events','Calendar events'],['digestOn','Morning digest'],['habits','Habit nudges in the evening'],['food','Evening food-log nudge'],['review','Sunday week review'],['nudges','Coaching nudges through the day']].map(([k,l])=>swRow(l,'',n[k],'notif.k',`data-k="${k}"`)).join(''):''}</ul>`);
  h+=sec('Backup',`<ul class="rows">${navRow('download','Export a backup file',meta.lastFile?'Last '+ago(meta.lastFile):'Everything in one file you keep','bk.export')}${navRow('upload','Restore from a file','Replaces what is on this device. Undo is offered right after.','bk.restore')}${navRow('clock','Daily snapshots','Kept on this device for 14 days','bk.snaps')}</ul>`);
  h+=sec('Privacy',`<ul class="rows">${navRow('lock','Passcode',locked?'On. Data is encrypted on this device.':'Off','lock.open','','var(--d-mind)')}${locked?navRow('lock','Lock now','','lock.now'):''}</ul>`);
  h+=sec('More',`<ul class="rows">${navRow('mic','Capture from Siri and the share sheet','Things sent to your server inbox are added when Life opens','inbox.info')}<li class="row">${glyph('ext')}<a class="main" href="${esc(ROOT)}"><span class="rt">Open the classic app</span><span class="rs" style="white-space:normal">Same data. Calendar and mail connections, notebook sync, voice JARVIS and food photos live there for now.</span></a>${ic('chev','chev')}</li></ul>`);
  const cnt={};for(const e of db.entries)cnt[e.type]=(cnt[e.type]||0)+1;
  h+=`<p class="foot">Life · new shell ${VER} · ${fmtN(db.entries.length)} entries${logStreak()>1?' · '+logStreak()+' day streak':''}</p>`;
  return h};
ACT['set.theme']=b=>{setTheme(b.dataset.t);paint(false)};
ACT['set.flag']=b=>{db.settings[b.dataset.k]=!db.settings[b.dataset.k];commit()};
document.addEventListener('change',e=>{const d=e.target.dataset||{};if(d.profile){db.settings.profile={...(db.settings.profile||{}),[d.profile]:e.target.value.trim()};commit()}else if(d.num){db.settings[d.num]=num(e.target.value);commit()}});
/* --- server --- */
ACT['form:srv.connect']=async f=>{let url=(f.url.value||'').trim().replace(/\/+$/,'');const key=(f.key.value||'').trim();if(!/^https:\/\/[^/]+/.test(url)){say('Enter the https:// address of your server');return}
  try{let k=key;if(!k){const r=await fetch(url+'/pair',{method:'POST'});if(r.status===409){say('This server is already paired. Enter its key.');return}if(!r.ok)throw new Error(r.status);k=(await r.json()).key}
    SYNC.url=url;SYNC.key=k;saveSync();const st=await refreshStatus();if(st&&st.error){SYNC.key='';saveSync();say('Key rejected: '+st.error);return}
    say('Server connected');cloudBackup(false);await syncNow(true);liveConnect();loadExt(true);refresh()}catch(e){say('Could not reach the server: '+e.message)}};
ACT['srv.off']=()=>{const old={...SYNC};for(const k of Object.keys(SYNC))delete SYNC[k];saveSync();liveClose();refresh();say('Server disconnected on this device',()=>{Object.assign(SYNC,old);saveSync();liveConnect();refresh()})};
ACT['sync.now']=async()=>{if(!syncAllowed()){say(syncStatusText().replace(/<[^>]+>/g,''));return}say('Syncing…');await syncNow(true);refresh();say(SYNCST.err?'Sync failed: '+SYNCST.err:'Synced')};
ACT['sync.tog']=()=>{SYNC.syncOn=SYNC.syncOn===false;saveSync();if(SYNC.syncOn!==false)syncNow(true);refresh()};
ACT['cloud.now']=async()=>{await cloudBackup(true);refresh()};
ACT['e2e.open']=()=>{sheet({title:'Sync passphrase',body:`<p class="small" style="margin-bottom:12px">Your server copy is end-to-end encrypted. Enter the same passphrase you chose on your other device. It never leaves this phone; it is checked against your server data before it is kept.</p><form data-form="e2e"><label class="fld"><span>Passphrase</span><input name="p" type="password" autocomplete="off" autocapitalize="off"></label><button class="btn wide">Check and turn on</button></form><p class="small" style="margin-top:12px">Setting up or resetting encryption is done in the classic app.</p>`})};
ACT['form:e2e']=async f=>{const p=f.p.value;if(!p)return;say('Checking…');try{const raw=await e2eDerive(p,SYNC.url);await e2eUse(raw);const r=await api('/sync');
    if(!(r.doc&&r.doc.e2e)){E2E.key=null;E2E.on=false;say('The server copy is not encrypted yet. Turn encryption on from the classic app.');return}
    try{await e2eOpen(r.doc)}catch(x){E2E.key=null;E2E.on=false;say('That passphrase does not open your data');return}
    await e2eSetKey(raw);closeTop();await syncNow(true);refresh();say('Passphrase accepted. Synced.')}catch(e){E2E.key=null;E2E.on=false;say('Could not check: '+e.message)}};
/* --- notifications --- */
ACT['notif.on']=async()=>{const n=NS();if(n.on){SYNC.notif={...n,on:false};saveSync();try{await pushSchedule(true)}catch(e){}}else{await enablePush()}refresh()};
ACT['notif.k']=b=>{const n=NS();SYNC.notif={...n,[b.dataset.k]:!n[b.dataset.k]};saveSync();pushSchedule(true);refresh()};
/* --- backup --- */
ACT['bk.export']=async()=>{flushNow();await new Promise(r=>setTimeout(r,LOCK.key?300:0));let txt=backupText();
  if(!LOCK.key){try{const N=await loadNotes(),n=await N.exportAll();if(n.books.length){const o=JSON.parse(txt);o.notes=n;txt=JSON.stringify(o)}}catch(e){}}
  const name=`life-backup-${today()}.json`,f=new File([txt],name,{type:'application/json'}),ok=()=>{meta.lastFile=Date.now();saveMeta();refresh();say('Backup saved')};
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:'Life backup'});ok();return}catch(e){if(e&&e.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);ok()};
ACT['bk.restore']=()=>{const inp=document.createElement('input');inp.type='file';inp.accept='.json,application/json';inp.onchange=async()=>{if(!inp.files[0])return;const text=await inp.files[0].text(),prev=JSON.stringify(db);
  try{const n=await restoreDoc(text);applyTheme();refresh();say(`Restored ${fmtN(n)} entries`,()=>{db=JSON.parse(prev);db.entries=cleanEntries(db.entries);db.settings=cleanSettings(db.settings);restampAll();save();refresh()})}catch(e){say(e.message||'That file could not be read')}};inp.click()};
ACT['bk.snaps']=async()=>{let L=[];try{L=await SNAP.list()}catch(e){}sheet({title:'Daily snapshots',body:L.length?`<p class="small" style="margin-bottom:12px">A copy of your data is kept on this device once a day. Restoring one replaces the current data; you can undo right after.</p><ul class="rows tight">${L.map(x=>`<li class="row"><span class="main"><span class="rt">${esc(fmtLong(x.day))}</span><span class="rs">${fmtN(x.n)} entries${x.enc?' · encrypted':''}</span></span>${x.enc?'':`<button class="btn sm sec" data-act="bk.snap" data-d="${x.day}">Restore</button>`}</li>`).join('')}</ul>`:empty('No snapshots yet','The first one is taken a few seconds after you change something today.')})};
ACT['bk.snap']=async b=>{const x=await SNAP.get(b.dataset.d);if(!x||x.enc)return;const prev=JSON.stringify(db);try{const n=await restoreDoc(x.raw);closeTop();refresh();say(`Restored ${fmtN(n)} entries from ${fmtDate(x.day)}`,()=>{db=JSON.parse(prev);db.entries=cleanEntries(db.entries);db.settings=cleanSettings(db.settings);restampAll();save();refresh()})}catch(e){say(e.message)}};
ACT['inbox.info']=()=>{sheet({title:'Capture without opening Life',body:`<p class="small">Your existing Siri shortcut, Action button and share-sheet shortcut keep working: they post to your server inbox, and Life adds each item the next time it opens, using the same plain-sentence rules as the plus button.</p><ul class="rows tight" style="margin-top:12px"><li class="row"><span class="main"><span class="rs">Inbox address</span><span class="rt" style="font-size:14px;word-break:break-all">${syncOn()?esc(SYNC.url.replace(/\/+$/,'')+'/inbox'):'Connect your server first'}</span></span></li></ul><p class="small" style="margin-top:12px">Nothing to re-copy or edit. To build the shortcut from scratch, the step-by-step guide is in the classic app under Quick capture.</p>`,foot:`<button class="btn" data-act="inbox.pull">Check the inbox now</button>`})};
ACT['inbox.pull']=async()=>{await pullInbox();closeTop();refresh()};

/* ---------- passcode: same key derivation and stored format as the classic app ---------- */
const PIN={buf:'',mode:'',first:''};
function lockScreen(mode,msg){PIN.mode=mode;PIN.buf='';let el=qs('#lock');if(!el){el=document.createElement('div');el.id='lock';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Passcode');document.body.appendChild(el)}
  el.innerHTML=`<div class="lk"><div class="lk-ic">${ic('lock','lg')}</div><h2 id="lkT">${esc(msg||(mode==='unlock'?'Enter your passcode':'Choose a 6-digit passcode'))}</h2><div class="lk-dots" id="lkD" aria-hidden="true">${'<i></i>'.repeat(6)}</div><p class="small" id="lkM" role="status" style="min-height:20px"></p>
    <div class="lk-pad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-act="pin.k" data-n="${n}">${n}</button>`).join('')}${mode==='unlock'?'<span></span>':`<button data-act="pin.cancel" class="txt">Cancel</button>`}<button data-act="pin.k" data-n="0">0</button><button data-act="pin.del" aria-label="Delete">${ic('back')}</button></div></div>`}
const lockHide=()=>{const l=qs('#lock');if(l)l.remove()};
function pinDots(){qsa('#lkD i').forEach((d,i)=>d.classList.toggle('on',i<PIN.buf.length))}
function pinMsg(m){const el=qs('#lkM');if(el)el.textContent=m;PIN.buf='';pinDots();const p=qs('.lk-dots');if(p){p.classList.remove('shake');void p.offsetWidth;p.classList.add('shake')}}
ACT['pin.k']=b=>{if(PIN.buf.length>=6)return;PIN.buf+=b.dataset.n;pinDots();haptic();if(PIN.buf.length===6)setTimeout(pinGo,90)};
ACT['pin.del']=()=>{PIN.buf=PIN.buf.slice(0,-1);pinDots()};
ACT['pin.cancel']=()=>lockHide();
async function pinGo(){const pin=PIN.buf;
  if(PIN.mode==='unlock'){const f=failState();if(Date.now()<f.until){pinMsg(`Too many tries. Wait ${Math.ceil((f.until-Date.now())/1000)} s.`);return}
    try{const salt=unb64(LOCKED_BLOB.salt),key=await LOCK.derive(pin,salt),pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(LOCKED_BLOB.iv)},key,unb64(LOCKED_BLOB.ct));
      const d=JSON.parse(new TextDecoder().decode(pt));db=d;db.entries=cleanEntries(db.entries);LOCK.key=key;LOCK.salt=salt;LOCKED_BLOB=null;setFail({n:0,until:0});db.settings=cleanSettings(db.settings);lockHide();LAST_ACT=Date.now();afterLoad();paint(true)}
    catch(e){const n=f.n+1,wait=n>=5?Math.min(300,30*2**(n-5))*1000:0;setFail({n,until:Date.now()+wait});pinMsg(wait?`Wrong passcode. Locked for ${wait/1000} s.`:'Wrong passcode')}return}
  if(PIN.mode==='set1'){PIN.first=pin;PIN.mode='set2';PIN.buf='';pinDots();qs('#lkT').textContent='Enter it again';return}
  if(PIN.mode==='set2'){if(pin!==PIN.first){PIN.mode='set1';PIN.first='';qs('#lkT').textContent='Choose a 6-digit passcode';pinMsg('Those did not match. Try again.');return}
    LOCK.salt=crypto.getRandomValues(new Uint8Array(16));LOCK.key=await LOCK.derive(pin,LOCK.salt);await LOCK.writeNow();lockHide();onLockOn();refresh();say('Passcode on. Data on this device is encrypted.')}}
function lockNowN(){if(!LOCK.key)return;clearTimeout(LOCK.timer);LOCK.timer=null;LOCK.writeNow().then(()=>{let d=null;try{d=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  if(!d||!d.enc){say('Could not lock: the encrypted copy did not save');return}LOCKED_BLOB=d;LOCK.key=null;db={entries:[],settings:{...DEF,...db.settings}};closeAll();qs('#view').innerHTML='';onLockWipe();lockScreen('unlock')})}
ACT['lock.now']=()=>{if(!LOCK.key){say('Set a passcode first');return}lockNowN()};
ACT['lock.open']=()=>{const on=!!LOCK.key,g=db.settings;sheet({title:'Passcode',body:`<div class="${on?'hint':'note'}" style="margin-bottom:12px">${on?ic('lock','sm')+'<span>Passcode is on. Everything you log is encrypted on this phone (AES-256) with a key made from your passcode.</span>':'Passcode is off. Your data stays on this phone, but anyone holding it unlocked could open Life.'}</div>
  ${on?`<div class="sec-h"><h2>Lock automatically after</h2></div><div class="seg">${[1,5,15].map(m=>`<button data-act="lock.min" data-m="${m}" aria-pressed="${g.lockMin===m}">${m} min</button>`).join('')}</div><div class="btnrow"><button class="btn sec" data-act="lock.now">Lock now</button><button class="btn" data-act="lock.set">Change passcode</button></div><button class="btn danger wide" style="margin-top:8px" data-act="lock.off">Turn passcode off</button>`:`<button class="btn wide" data-act="lock.set">Set a 6-digit passcode</button>`}
  <p class="small" style="margin-top:12px">If you forget the passcode the data cannot be recovered, so keep a backup. After five wrong tries Life makes you wait, longer each time. Sync pauses while a passcode is on.</p>`})};
ACT['lock.min']=b=>{db.settings.lockMin=+b.dataset.m;save();qsa('[data-act="lock.min"]').forEach(x=>x.setAttribute('aria-pressed',x===b))};
ACT['lock.set']=()=>{closeAll();lockScreen('set1')};
ACT['lock.off']=()=>{if(!LOCK.key)return;clearTimeout(LOCK.timer);LOCK.timer=null;LOCK.key=null;LOCK.salt=null;if(lsWrite(KEY,JSON.stringify(db))){closeAll();refresh();say('Passcode off. Data is stored unencrypted on this device.')}else storageFail()};
let LAST_ACT=Date.now();
['pointerdown','keydown'].forEach(ev=>addEventListener(ev,()=>{LAST_ACT=Date.now()},{passive:true}));

/* ---------- boot ---------- */
function afterLoad(){try{syncBase()}catch(e){}try{lvSync()}catch(e){}try{coAuto()}catch(e){}fLoop();fPill();
  if(syncOn()){setTimeout(()=>{syncNow().then(()=>refresh());refreshStatus();loadExt(false);loadHealth(false);liveConnect();pullInbox();cloudBackup(false);leaveSync()},400)}}
function boot(){applyTheme();HOOK.render=refresh;HOOK.toast=m=>say(m);HOOK.look=applyTheme;HOOK.tick=haptic;
  load();
  qs('#app').innerHTML=`<main id="view" tabindex="-1"></main><nav class="tabbar" aria-label="Main">
    <button class="tab" data-act="nav.tab" data-tab="today">${ic('today')}<span>Today</span></button><button class="tab" data-act="nav.tab" data-tab="plan">${ic('plan')}<span>Plan</span></button>
    <button class="fab" data-act="cap.open" aria-label="Capture: add or search anything">${ic('plus')}</button>
    <button class="tab" data-act="nav.tab" data-tab="body">${ic('body')}<span>Body</span></button><button class="tab" data-act="nav.tab" data-tab="life">${ic('life')}<span>Life</span></button></nav>`;
  if(isLocked()){lockScreen('unlock');paint(true)}else{afterLoad();paint(true)}
  /* deep links, as in the classic app: #q=<text> captures, #today/#plan… jumps */
  const hash=()=>{const h=location.hash;if(!h||isLocked())return;history.replaceState(null,'',location.pathname);if(h.startsWith('#q=')){const t=decodeURIComponent(h.slice(3).replace(/\+/g,' '));setTimeout(()=>runCap(t),300)}else{const t=h.slice(1);if(['today','plan','body','life'].includes(t))open(t);else if(t==='health')open('body');else if(t==='focus')open('life','focus')}};
  hash();addEventListener('hashchange',hash);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(!isLocked()){try{flushNow()}catch(e){}syncOnHide()}return}
    if(LOCK.key&&Date.now()-LAST_ACT>(num(db.settings.lockMin)||5)*6e4){lockNowN();return}LAST_ACT=Date.now();
    if(!isLocked()){refresh();fLoop();if(syncOn()){syncNow().then(()=>refresh());loadExt(false);loadHealth(false);pullInbox();if(LIVE.state!=='open')liveConnect()}}});
  setInterval(()=>{if(!document.hidden&&!isLocked()&&!SHEETS.length&&cur().page==='today')refresh();if(LOCK.key&&!document.hidden&&Date.now()-LAST_ACT>(num(db.settings.lockMin)||5)*6e4)lockNowN()},60000);
  if('serviceWorker' in navigator&&location.protocol==='https:'||location.hostname==='localhost')try{navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(reg=>{document.addEventListener('visibilitychange',()=>{if(!document.hidden&&reg.update)reg.update().catch(()=>{})})}).catch(()=>{})}catch(e){}
}
boot();
