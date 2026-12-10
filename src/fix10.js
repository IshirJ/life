/* v265 (Dec 10): example entries never mix with real data. As soon as the store holds anything real (after a restore, a sync pull or
   the first real entry), the examples go, so "Example lab" and friends never sit in a real calendar. */
function dropSamplesIfReal(){try{if(!LOADED||isLocked()||!db||!Array.isArray(db.entries))return false;const E=db.entries;
  if(E.some(e=>e.sample)&&E.some(e=>!e.sample&&!/^jw-/.test(String(e.id)))){db.entries=E.filter(e=>!e.sample);const b=document.getElementById('sampleBar');if(b)b.hidden=true;return true}}catch(e){}return false}
{const _s=save;save=function(){dropSamplesIfReal();return _s.apply(this,arguments)}}
{const _r=render;render=function(){if(dropSamplesIfReal())_s2();return _r.apply(this,arguments)};function _s2(){try{save()}catch(e){}}}
/* the banner's own button: works wherever a design has moved it */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#clearSamples');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
  db.entries=db.entries.filter(x=>!x.sample);const s=document.getElementById('sampleBar');if(s)s.hidden=true;try{save()}catch(e){}render(true);toast('Examples removed')},true);
