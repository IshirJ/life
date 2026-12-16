/* ===================== Dec 16: confirmed meetings from Gmail ===================== */
/* Added once per meeting, in this device's own time zone. Fixed ids, so two devices never make a copy each,
   and a meeting you delete is not added back. */
const GM_MEET=[
  {k:'gm-o9-manes-1216',title:'Ryan Manes · o9 Solutions',s:'2026-12-16T21:30:00Z',e:'2026-12-16T22:00:00Z',with:'Ryan Manes',
   notes:'Introduction meeting you booked through his Google Calendar appointment page (Dec 16, 4:30–5:00 PM ET). The join link is in the Google Calendar invite.'},
  {k:'gm-att-vanbuskirk-1218',title:'Jennifer Van Buskirk · AT&T',s:'2026-12-18T20:35:00Z',e:'2026-12-18T21:00:00Z',with:'Jennifer Van Buskirk',
   notes:'Teams call (Dec 18, 2:35–3:00 PM CT), set up by her assistant Rachel Najera.\nJoin: https://teams.microsoft.com/meet/2994249438628479?p=uGksgIi2oMIrFAkQdS'},
  {k:'gm-alix-grover-1219',title:'Text Vikas Grover · AlixPartners',s:'2026-12-19T15:00:00Z',e:'2026-12-19T15:30:00Z',with:'Vikas Grover',
   notes:'He asked you to text him around 10 AM ET on Saturday to connect: +1 (202) 704-5295.'}
];
function gmLocal(iso){const d=new Date(iso),p=n=>String(n).padStart(2,'0');return{date:`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`,time:`${p(d.getHours())}:${p(d.getMinutes())}`}}
function gmImport(){try{if(!LOADED||isLocked()||FROZEN||!db||!Array.isArray(db.entries))return;
  const done=new Set(meta.gmDone||[]);let n=0;
  for(const m of GM_MEET){if(done.has(m.k))continue;done.add(m.k);
    if(db.entries.some(x=>x.id===m.k))continue;
    if(Date.parse(m.e)<Date.now())continue;
    const a=gmLocal(m.s),b=gmLocal(m.e);
    db.entries.push({id:m.k,type:'meeting',title:m.title,date:a.date,time:a.time,end:b.date===a.date?b.time:'',with:m.with,notes:m.notes,created:Date.now()});n++}
  meta.gmDone=[...done];saveMeta();
  if(n){save();DATA_VER++;render(false)}}catch(e){console.error(e)}}
afterSplash(()=>setTimeout(gmImport,1500));
