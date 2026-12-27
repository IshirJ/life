/* ===================== Dec 16: one-time clean-up (Dec 27: meeting details removed from the code) ===================== */
/* Calls are now found in your mail on the phone itself (fix13.js). Nothing about a real person, call or grade belongs in this
   file or any other: this repo is public. */
function clearOldClasses(){try{if(!LOADED||isLocked()||FROZEN||!db||!Array.isArray(db.entries))return;
  /* the semester is over: classes added before Dec 18 2026 are removed once; classes you add later stay */
  if(meta.classesCleared1218)return;
  const cut=Date.parse('2026-12-18T07:00:00Z'),before=db.entries.length;
  db.entries=db.entries.filter(x=>!(x.type==='class'&&(x.created||0)<cut));meta.classesCleared1218=1;saveMeta();
  if(before!==db.entries.length){save();DATA_VER++;render(false)}}catch(e){console.error(e)}}
afterSplash(()=>setTimeout(clearOldClasses,1500));
