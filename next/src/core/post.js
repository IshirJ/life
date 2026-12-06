/* ---- post.js: glue written for the new shell ---- */
/* notebooks keep their own module (handwriting, PDF); it is loaded from the classic app on demand */
let NOTES_P=null;
function loadNotes(){if(window.NOTES)return Promise.resolve(window.NOTES);if(NOTES_P)return NOTES_P;
  const add=src=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=ROOT+src;s.onload=res;s.onerror=()=>rej(new Error('Could not load '+src));document.head.appendChild(s)});
  NOTES_P=add('pf.js').then(()=>add('notes.js')).then(()=>window.NOTES).catch(e=>{NOTES_P=null;throw e});return NOTES_P}
async function syncNotes(){}                             /* notebook pages sync from the classic app; entries, settings and logs sync here */
function onUnlock(){}
/* bus times: same endpoint as the classic app, without its redraw code */
let busLast=0,busP=null;
async function busFetch(){const cfg=busCfg();let changed=false;
  await Promise.all(cfg.map(async c=>{try{const r=await api(`/bus?route=${encodeURIComponent(c.route)}&stop=${encodeURIComponent(c.stop)}`);const old=JSON.stringify(BUS[c.route]&&BUS[c.route].deps);BUS[c.route]=r;if(JSON.stringify(r.deps)!==old)changed=true}catch(e){}}));
  return changed}
function busTick(force){if(!syncOn())return Promise.resolve(false);if(busP)return busP;if(!force&&Date.now()-busLast<55000)return Promise.resolve(false);busLast=Date.now();busP=busFetch().finally(()=>{busP=null});return busP}
/* restoring a backup file: the classic app's rules (only known entry types, settings cleaned, everything re-stamped for sync) */
async function restoreDoc(text){let d=JSON.parse(text);
  if(d&&d.e2e){await E2E_READY;d=await e2eOpen(d)}
  if(d&&d.enc)throw new Error('That backup is passcode-locked. Restore it in the classic app, where the passcode screen can open it.');
  if(!d||!Array.isArray(d.entries))throw new Error('That file is not a Life backup');
  const keep={};for(const k of Object.keys(d))if(!['entries','settings','notes'].includes(k))keep[k]=d[k];
  d.entries=cleanEntries(d.entries.filter(e=>e&&TYPES[e.type]&&e.id));
  db={...keep,entries:d.entries,settings:cleanSettings({...db.settings,...(d.settings||{})})};restampAll();save();return db.entries.length}
/* a second app (the classic one, another tab) changed the stored document: take it, never write a stale copy over it */
addEventListener('storage',e=>{if(e.key!==KEY||!e.newValue||LOCK.key||LOCKED_BLOB)return;try{const d=JSON.parse(e.newValue);if(d&&Array.isArray(d.entries)){db=d;db.entries=cleanEntries(db.entries);db.settings=cleanSettings(db.settings);syncBase();render()}}catch(x){}});
