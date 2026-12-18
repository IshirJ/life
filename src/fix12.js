/* ===================== Dec 16: confirmed meetings from Gmail ===================== */
/* Added once per meeting, in this device's own time zone. Fixed ids, so two devices never make a copy each,
   and a meeting you delete is not added back. */
/* moved or put on hold: taken off the calendar */
const GM_DROP=['gm-o9-manes-1216','gm-att-vanbuskirk-1218'];
const GM_MEET=[
  {k:'gm-o9-manes-1217',title:'Ryan Manes · o9 Solutions',s:'2026-12-17T14:00:00Z',e:'2026-12-17T14:30:00Z',with:'Ryan Manes',
   notes:'Introduction meeting, moved from Dec 16 (Thu Dec 17, 9:00–9:30 AM ET). Booked through his Google Calendar appointment page; the join link is in the invite.'},
  {k:'gm-delta-buczkowski-1222',title:'Pete Buczkowski · Delta',s:'2026-12-22T17:30:00Z',e:'2026-12-22T18:00:00Z',with:'Pete Buczkowski',
   notes:'Call with Pete Buczkowski (Delta), Tue Dec 22, 12:30 PM ET. His Teams invite has not arrived yet; check for it before the call.'},
  {k:'gm-alix-grover-1219',title:'Text Vikas Grover · AlixPartners',s:'2026-12-19T15:00:00Z',e:'2026-12-19T15:30:00Z',with:'Vikas Grover',
   notes:'He asked you to text him around 10 AM ET on Saturday to connect: +1 (202) 704-5295.'}
];
function gmLocal(iso){const d=new Date(iso),p=n=>String(n).padStart(2,'0');return{date:`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`,time:`${p(d.getHours())}:${p(d.getMinutes())}`}}
function gmImport(){try{if(!LOADED||isLocked()||FROZEN||!db||!Array.isArray(db.entries))return;
  const done=new Set(meta.gmDone||[]);let n=0;
  for(const id of GM_DROP){done.add(id);const i=db.entries.findIndex(x=>x.id===id&&x.type==='meeting');if(i>=0){db.entries.splice(i,1);n++}}
  /* the semester is over: classes added before Dec 18 2026 are removed once; classes you add later stay */
  if(!meta.classesCleared1218){const cut=Date.parse('2026-12-18T07:00:00Z'),before=db.entries.length;
    db.entries=db.entries.filter(x=>!(x.type==='class'&&(x.created||0)<cut));n+=before-db.entries.length;meta.classesCleared1218=1}
  for(const m of GM_MEET){if(done.has(m.k))continue;done.add(m.k);
    if(db.entries.some(x=>x.id===m.k)||(db.tomb&&db.tomb[m.k]))continue;
    if(Date.parse(m.e)<Date.now())continue;
    const a=gmLocal(m.s),b=gmLocal(m.e);
    db.entries.push({id:m.k,type:'meeting',title:m.title,date:a.date,time:a.time,end:b.date===a.date?b.time:'',with:m.with,notes:m.notes,created:Date.now()});n++}
  meta.gmDone=[...done];saveMeta();
  if(n){save();DATA_VER++;render(false)}}catch(e){console.error(e)}}
afterSplash(()=>setTimeout(gmImport,1500));
