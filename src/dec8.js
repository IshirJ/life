/* v244 (Dec 8): caffeine at any time, habits that fill in from Fitbit, a calmer live scene,
   the due-this-week tile rebuilt, deeper + sheet and calendar. Numerals: Doto (SIL OFL 1.1), digits only. */
const D8_FONT='d09GMgABAAAAAAPkAA4AAAAAIDwAAAOMAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGhYGYD9TVEFUQABsEQgKtiy7IgE2AiQDKgsoAAQgBYN+ByAMBxuUIQCeBXaTMzVaBqHVZeXj5b0MMh7+f7///Vz7XLWEmTeziiduo+HpQSVBZHSSehLr4u17/fdom2gm0a8Cm7fVkSeakRc9RC13+9dbZFnggXQtCO494sAjCDTk8j+z0P/vXtNUsszxgNU5oxD8AgErzev7N23epFCypYFEPGe1a6liC7ZI+z5lLLikvrYNiSUf8MBon5iZXjn4JxOoAZIQOkIu7csuyJOG0sWl+7+AEZ/NjVSqpGqlnFJWSkUEAMyZU4tHxliW3RgUyC5ERkD8my7GIISShJ6ECdKOrbfcxcmjfHBDyGkJpKiCEGhnF0BChp5MoCdnH0dFSZKMMdF0ywYwxgTTzRwY/MHgMwIllJCUFVQ0dJS0teTl1NVkikKIAU3QBZPwgUZG4xQH5AAVTW0dDXlNdU15ZVVNRTQ11dr3D5QNneXM2Soung07e7ZCph60iFdsWgXDNPRoOlxrxdxJKgqnpjsJux46RuAI+P1ec73QjJdCM/XIPAseePL2Hd5rvHHhUcRNa6XFl054Fwi0xcORyD2Mo1xPpoFnorHqHVOblEwGpmgETUHwd8/LT34WLDLgvf8o+5+k7FC2vx1cse+59O5BrkWNOXjcAe59qfvMvbrxKXzeeb9q3jV//swdv7Hwgkssf4nFzkfl7CvknQVgUr6We8PPXVvUlI9zifAe+9zdxj56F7B/tBl/Uk05iBnjQ0L3rPOPyNPsF75rOVr3IXqFq9jesLmx0QLibfkxdgX7rvt5K0Bg3dx97P1Jr568Bni5I7z2o08R4zfIuzBsOfrI0/bqhjv8uJsXRWTB2GWYl+lc+WAKe7O6qr6LyE+f9HMDj3x6pPDkvP8aQRfDJ6ivBgLBpzXz+opW/Ffy7Dd8vVI+8G3cneX//+gtu4CCBIL/qxvSPqG8xNpvmgYp/nWSiIk+bTc3LTvQjcPiKwh0XdWQTOTKuEZfhTGuqaThmcos8H40J6fyhkVBFYyKMZm2SqzqCDqxpa9CLQ68RlUjjrhCjVVHYLgBmGeOeRaYWR87xi4cATZAAwS26SCJqEbuXms04FCnB6Zo3DVo9C5mm+0oIfW4UWnnIGTsnaAJE6KjFc+KtZ9tNJk3WEfrFdVvfSGYkdfaOZplThss/1Xd5Gy5nu6au439ypZvE5AFhTC2144boZFVs4he74/wa2uOoAo7v3fgA4Or5iGk+Vb8ruc2AAAA';
const D8='html:root[data-skin="signal"]';

/* ---------------------------------------------------------------- caffeine: any time, and editable afterwards */
const d8hm=t=>{const d=new Date(t);return pad(d.getHours())+':'+pad(d.getMinutes())};
function d8AgoFrom(hm){const m=/^(\d\d):(\d\d)$/.exec(hm||'');if(!m)return 0;const n=new Date(),t=new Date(n);t.setHours(+m[1],+m[2],0,0);let ago=(n-t)/6e4;if(ago<0)ago+=1440;return ago}
{const _b=cafSheetBody;cafSheetBody=function(){
  if(CS2.at&&CS2.ago!==CS2._agoAt)CS2.at='';
  let h=_b.apply(this,arguments);
  const when=`<div class="caf-o"><span class="cap">When</span><div class="seg2">${[[0,'Now'],[60,'1 h ago'],[120,'2 h ago']].map(([v,l])=>`<button data-cafa="${v}" aria-pressed="${!CS2.at&&CS2.ago===v}">${l}</button>`).join('')}</div>
    <label class="caf-at" for="cafAt"><span>Or the time you had it</span><input type="time" id="cafAt" value="${esc(CS2.at||'')}"></label>
    ${CS2.at?`<p class="small caf-atn">Counts from ${esc(fmtT(CS2.at))}${(()=>{const n=new Date();return CS2.at>pad(n.getHours())+':'+pad(n.getMinutes())})()?' yesterday':''}, ${Math.floor(CS2.ago/60)} h ${Math.floor(CS2.ago%60)} min ago.</p>`:''}</div>`;
  h=h.replace(/<div class="caf-o"><span class="cap">When<\/span>[\s\S]*?<\/div><\/div>/,when);
  const L=cafLog().filter(x=>x.at>Date.now()-24*36e5).sort((a,b)=>b.at-a.at);
  if(L.length)h+=`<div class="caf-gh">Logged in the last 24 hours</div><div class="caf-ed">${L.map(x=>`<div class="caf-er"><span class="caf-ln"><b>${esc(String(x.name).split(' · ')[0])}</b><small>${Math.round(x.mg)} mg</small></span><input type="time" data-cafet="${esc(x.id)}" value="${d8hm(x.at)}" aria-label="Time for ${esc(x.name)}"><button class="link" data-cafdel="${esc(x.id)}">Remove</button></div>`).join('')}</div><p class="small" style="margin:6px 2px 0;color:var(--muted)">Change a time here if you logged a drink late. The curve and bedtime update straight away.</p>`;
  return h}}
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.matches)return;
  if(t.id==='cafAt'){CS2.at=t.value||'';CS2.ago=CS2.at?d8AgoFrom(CS2.at):0;CS2._agoAt=CS2.ago;cafRefresh();return}
  if(t.matches('[data-cafet]')){const x=cafLog().find(y=>y.id===t.dataset.cafet),m=/^(\d\d):(\d\d)$/.exec(t.value||'');if(!x||!m)return;
    const d=new Date(x.at);d.setHours(+m[1],+m[2],0,0);let at=d.getTime();if(at>Date.now())at-=864e5;x.at=at;save();tick();render(false);cafRefresh();toast(`Moved to ${fmtT(t.value)}`)}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cafdel]');if(!b)return;e.preventDefault();
  const L=cafLog(),i=L.findIndex(y=>y.id===b.dataset.cafdel);if(i<0)return;const x=L.splice(i,1)[0];save();render(false);cafRefresh();
  toastAct(`Removed ${x.name}`.slice(0,60),'Undo',()=>{cafLog().push(x);save();render(false);cafRefresh()})});
{const _a=cafAdd;cafAdd=function(name,mg,ago){const r=_a.apply(this,arguments);
  if(!ago)try{toastAct(`${String(name).split(' · ')[0]} logged for ${fmtT(d8hm(Date.now()))}`,'Earlier?',()=>openCaf())}catch(e){}
  return r}}
{const _o=openCaf;openCaf=function(){CS2.at='';CS2._agoAt=0;return _o.apply(this,arguments)}}

/* ---------------------------------------------------------------- habits that fill themselves in from Fitbit */
function hAutoRule(h){const n=String(h.name||'').toLowerCase();let m;
  if(/sleep/.test(n)){m=n.match(/(\d+(?:\.\d+)?)\s*h/);return{k:'sleep',need:(m?+m[1]:7)*60,src:'Fitbit sleep'}}
  if(/step/.test(n)){m=n.match(/(\d+(?:\.\d+)?)\s*(k)?/);return{k:'steps',need:m?Math.round(+m[1]*(m[2]||+m[1]<100?1000:1)):10000,src:'Fitbit steps'}}
  if(/^up by|^wake/.test(n)){m=n.match(/(\d{1,2})(?::(\d\d))?/);return m?{k:'wake',need:+m[1]*60+(+m[2]||0),src:'Fitbit wake time'}:null}
  if(/\b(gym|workout|lift|train)/.test(n))return{k:'gym',src:'your workouts'};
  return null}
const hAutoMarks=()=>{try{return JSON.parse(localStorage.getItem('lifeHAuto')||'{}')}catch(e){return{}}};
function hAuto(){
  try{if(typeof isLocked==='function'&&isLocked())return false}catch(e){return false}
  const hs=habits().map(h=>[h,hAutoRule(h)]).filter(x=>x[1]),W=wakeLog();let ch=false;const M=hAutoMarks();let mch=false;
  for(let i=0;i<14;i++){const d=addDays(-i),h=(typeof hday==='function'&&hday(d))||null;
    if(h&&/^\d\d:\d\d$/.test(h.wake||'')&&!W[d]){W[d]=h.wake;ch=true}
    for(const[hb,r]of hs){let ok=false;
      if(r.k==='sleep')ok=!!h&&num(h.sleepMin)>=r.need;
      else if(r.k==='steps')ok=!!h&&num(h.steps)>=r.need;
      else if(r.k==='wake'){const w=h&&hmM(h.wake);ok=w!=null&&w<=r.need}
      else if(r.k==='gym')ok=of('workout').some(e=>e.date===d);
      if(ok&&hCount(hb,d)<hb.target){(hlog()[d]=hlog()[d]||{})[hb.id]=hb.target;ch=true;(M[d]=M[d]||{})[hb.id]=1;mch=true}}}
  if(mch){const keep={};for(let i=0;i<21;i++){const d=addDays(-i);if(M[d])keep[d]=M[d]}try{localStorage.setItem('lifeHAuto',JSON.stringify(keep))}catch(e){}}
  if(ch)save();return ch}
{const _h=habitSection;habitSection=function(){try{hAuto()}catch(e){console.error(e)}
  let s=_h.apply(this,arguments);const M=hAutoMarks()[today()]||{};
  for(const h of habits()){const r=hAutoRule(h);if(!r)continue;const id=String(h.id).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    s=s.replace(new RegExp(`(data-habit="${id}"[\\s\\S]*?<small>)(Tap when done|Done)`),(m,a,b)=>a+(b==='Done'?(M[h.id]?`Done · from ${r.src}`:'Done'):`Fills in from ${r.src}`))}
  return s}}
{const _i=importHealth;importHealth=function(){const r=_i.apply(this,arguments);try{if(hAuto()&&state.tab==='today')render(false)}catch(e){}return r}}

/* ---------------------------------------------------------------- the scene: clouds, moon, stars, and a sun that keeps time */
function d8SkyBg(g){return`linear-gradient(180deg,#15111b 0%,#231422 ${(30-14*g).toFixed(0)}%,#4a1f2d ${(56-22*g).toFixed(0)}%,#8f3a2c ${(78-20*g).toFixed(0)}%,#d36a34 ${(94-14*g).toFixed(0)}%,#f0a258 ${(108-10*g).toFixed(0)}%)`}
function d8Extras(k){const s=sgSky(),r=sgRnd(k.length*37+5);
  const tile=(seed,f1,f2,cut)=>`url(data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='640' height='170'><filter id='c' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='${f1} ${f2}' numOctaves='4' seed='${seed}' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 .72  0 0 0 0 .56  0 0 0 ${cut[0]} ${cut[1]}'/></filter><rect width='640' height='170' filter='url(#c)'/></svg>`).replace(/'/g,'%27').replace(/\(/g,'%28').replace(/\)/g,'%29')})`;
  const cl=`<i class="sgc c0" style="background-image:${tile(7,'.0062','.021',[3.1,-1.55])}"></i><i class="sgc c1" style="background-image:${tile(23,'.0094','.03',[3.4,-1.82])}"></i>`;
  const st=!s.day?`<svg class="sgst2" viewBox="0 0 ${SG_W} ${SG_H}" preserveAspectRatio="xMidYMid slice">${[0,1].map(g=>`<g class="g${g}">${[...Array(9)].map(()=>`<circle cx="${(r()*SG_W).toFixed(1)}" cy="${(r()*70+4).toFixed(1)}" r="${(r()*.7+.3).toFixed(2)}"/>`).join('')}</g>`).join('')}</svg>`:'';
  const moon=!s.day&&k==='today'?`<svg class="sgmoon" viewBox="0 0 24 24"><path d="M20.2 14.6A8.6 8.6 0 0 1 9.4 3.8a8.6 8.6 0 1 0 10.8 10.8z"/></svg>`:'';
  return`<div class="sgx2">${st}${moon}${cl}</div>`}
function d8Tile(p){p.querySelectorAll('.sgt.big .v').forEach(v=>{if(v.dataset.d8)return;v.dataset.d8='1';
  if(v.closest('.wk')&&v.textContent.trim()&&!/^nothing/i.test(v.textContent))v.innerHTML=`<small>Next</small>${esc(v.textContent.trim())}`})}
{const _bp8=buildPane;buildPane=function(k){const p=_bp8.apply(this,arguments);
  try{if(skinOn()){const sc=p.querySelector(':scope>.sgscene'),sky=sc&&sc.querySelector('.sgsky');if(sky&&!sc.querySelector('.sgx2'))(sc.querySelector('.sgstars')||sky).insertAdjacentHTML('afterend',d8Extras(k));d8Tile(p)}}catch(e){console.error(e)}
  return p}}
/* once a minute the sun, its glow and the sky move to where the clock says they are */
setInterval(()=>{try{if(!skinOn()||document.hidden)return;const sc=document.querySelector('#view .sgscene[data-k="today"]');if(!sc)return;
  const W=Math.min(innerWidth,sgPort()?innerWidth:1200),sun=sgSun('today',W),n=sc.querySelector('.sgsun'),g=sc.querySelector('.sgglow'),sky=sc.querySelector('.sgsky');
  if(n){n.style.setProperty('--sx',(sun.x-sun.d/2).toFixed(0)+'px');n.style.setProperty('--sv',(sun.y-sun.d/2).toFixed(0)+'px')}
  if(g){g.style.setProperty('--sx',(sun.x-sun.d*1.6).toFixed(0)+'px');g.style.setProperty('--sv',(sun.y-sun.d*1.6).toFixed(0)+'px')}
  if(sky)sky.style.background=d8SkyBg(sgSky().g)}catch(e){}},60000);

/* arriving on a tab: the sun comes up from behind the ridges, the land settles, the page follows. Transform and opacity only. */
let D8_INTRO=false;
sgArrive=function(v,from,delay,light){if(noMotion())return;const A=(n,k,o)=>{try{return n&&n.animate(k,o)}catch(e){return null}},OUT='cubic-bezier(.22,.8,.24,1)',d0=delay||0,big=D8_INTRO;
  const sc=D8_FLOOD?null:v.querySelector('.sgscene');
  if(sc){const rise=big?150:64,dur=big?1500:820;
    ['.sgsun','.sgglow'].forEach(q=>{const n=sc.querySelector(q);if(!n)return;const sx=n.style.getPropertyValue('--sx')||'0px',sv=n.style.getPropertyValue('--sv')||'0px';
      A(n,[{transform:`translate3d(${sx},calc(${sv} + ${rise}px),0)`,opacity:q==='.sgglow'?0:1},{transform:`translate3d(${sx},${sv},0)`,opacity:1}],{duration:dur,delay:d0,easing:OUT,fill:'backwards'})});
    sc.querySelectorAll('.sgr').forEach((n,i)=>A(n,[{transform:`translate3d(0,${(big?18:8)+i*(big?10:5)}px,0)`},{transform:'none'}],{duration:big?1100:640,delay:d0+i*45,easing:OUT,fill:'backwards'}));
    A(sc.querySelector('.sgx2'),[{opacity:0},{opacity:1}],{duration:big?1200:600,delay:d0+120,easing:'ease-out',fill:'backwards'})}
  sgRoll(v,d0+(big?260:70));
  const rest=[...v.children].filter(n=>!n.matches('.sgscene')&&n.getBoundingClientRect().top<innerHeight).slice(0,light?3:4);
  rest.forEach((n,i)=>A(n,[{opacity:0,transform:'translate3d(0,18px,0)'},{opacity:1,transform:'none'}],{duration:440,delay:d0+(big?420:90)+i*40,easing:OUT,fill:'backwards'}));
  v.querySelectorAll('.sgring .a').forEach(c=>{const da=c.getAttribute('stroke-dasharray');A(c,[{strokeDasharray:'0 200'},{strokeDasharray:da}],{duration:900,delay:d0+320,easing:OUT,fill:'backwards'})});
  v.querySelectorAll('.sgbar i').forEach(b=>A(b,[{transform:'scaleX(0)'},{transform:'none'}],{duration:700,delay:d0+360,easing:OUT,fill:'backwards'}))};
/* the opening: the orange disc floods the screen, then pulls back and becomes the sun. The ridges wait below the
   frame until it has landed and only then rise in front of it, so the disc never has to jump behind anything. */
let D8_FLOOD=false;
const sgRunFlood=sgRun;
sgRun=function(preview){
  if(document.getElementById('ix3')||document.getElementById('sgx'))return;
  const sc=document.querySelector('#view .sgscene'),T3=1780,T4=2480,RISE=760,A=(n,k,o)=>{try{return n&&n.animate(k,o)}catch(e){return null}};
  D8_FLOOD=true;const r=sgRunFlood.apply(this,arguments);
  if(sc&&document.getElementById('sgx')){const tot=T4+RISE,o=T4/tot;
    [...sc.querySelectorAll('.sgr,.sghaze,.sgwater')].forEach((n,i)=>A(n,[{transform:'translate3d(0,240px,0)',offset:0},{transform:'translate3d(0,240px,0)',offset:o,easing:'cubic-bezier(.22,.8,.24,1)'},{transform:'none',offset:1}],{duration:tot+i*70,fill:'backwards'}));
    A(sc.querySelector('.sgglow'),[{opacity:0,offset:0},{opacity:0,offset:o},{opacity:1,offset:1}],{duration:tot+200,fill:'backwards'});
    A(sc.querySelector('.sgx2'),[{opacity:0,offset:0},{opacity:0,offset:o},{opacity:1,offset:1}],{duration:tot+400,fill:'backwards'})}
  setTimeout(()=>{D8_FLOOD=false},T4+400);
  return r};
/* ---------------------------------------------------------------- styles */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dec8">
@font-face{font-family:"Doto8";src:url(data:font/woff2;base64,${D8_FONT}) format("woff2");font-weight:900;font-display:swap}

/* caffeine: time */
.caf-at{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:10px;font:600 13.5px var(--ui);color:var(--muted)}
.caf-at input,.caf-er input{height:44px;min-width:112px;padding:0 12px;border-radius:12px;background:var(--surface2);color:var(--ink);font:600 15px var(--ui);border:0;font-variant-numeric:tabular-nums}
.caf-atn{margin:8px 0 0;color:var(--muted)}
.caf-ed{display:grid;gap:6px}
.caf-er{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:10px;min-height:56px;padding:6px 6px 6px 14px;border-radius:16px;background:var(--surface2)}
.caf-er .caf-ln{display:grid;min-width:0}.caf-er .caf-ln b{font:600 14.5px var(--ui);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.caf-er .caf-ln small{color:var(--muted);font:500 12.5px var(--ui)}
.caf-er input{background:var(--bg)}
.caf-er .link{min-height:44px;padding:0 8px}

/* the + sheet: raised keys on one neutral surface; colour stays on the icon only */
.ad-cap,.ad-h{font-weight:600}
.ad-top{gap:10px}
.ad-big,.ad-pill{transition:transform .14s ease-out,box-shadow .14s ease-out}
.ad-big{min-height:98px;padding:13px;border-radius:22px;font-weight:600;
  background:linear-gradient(180deg,color-mix(in srgb,var(--ink) 9%,var(--surface2)),var(--surface2) 70%);
  box-shadow:inset 0 1px 0 color-mix(in srgb,var(--ink) 14%,transparent),inset 0 0 0 1px color-mix(in srgb,var(--ink) 6%,transparent),0 1px 2px rgb(0 0 0 / .28),0 12px 22px -14px rgb(0 0 0 / .7)}
.ad-big .ad-i{width:40px;height:40px;border-radius:13px;background:linear-gradient(180deg,color-mix(in srgb,var(--ac) 82%,#fff),var(--ac) 58%);box-shadow:inset 0 1px 0 rgb(255 255 255 / .38),inset 0 -1px 0 rgb(0 0 0 / .18),0 6px 10px -6px rgb(0 0 0 / .65)}
.ad-big:active,.ad-pill:active{transform:scale(.97);box-shadow:inset 0 1px 0 color-mix(in srgb,var(--ink) 8%,transparent),inset 0 0 0 1px color-mix(in srgb,var(--ink) 6%,transparent),0 1px 1px rgb(0 0 0 / .3)}
.ad-row{gap:8px}
.ad-pill{height:46px;padding:0 16px 0 7px;font-weight:600;
  background:linear-gradient(180deg,color-mix(in srgb,var(--ink) 7%,var(--surface2)),var(--surface2));
  box-shadow:inset 0 1px 0 color-mix(in srgb,var(--ink) 12%,transparent),inset 0 0 0 1px color-mix(in srgb,var(--ink) 5%,transparent),0 1px 2px rgb(0 0 0 / .25),0 8px 14px -10px rgb(0 0 0 / .6)}
.ad-pill .ad-i{width:32px;height:32px;background:var(--bg);color:var(--ac);box-shadow:inset 0 1px 2px rgb(0 0 0 / .45)}
.ad-g{margin-top:18px}

/* scene extras */
${D8} .sgx2{position:absolute;inset:0;pointer-events:none}
${D8} .sgc{position:absolute;left:0;top:calc(var(--tb,62px) - 6px);width:1280px;height:170px;background-size:640px 170px;background-repeat:repeat-x;opacity:.5;animation:d8drift 150s linear infinite;will-change:transform;-webkit-mask:linear-gradient(180deg,transparent,#000 22%,#000 62%,transparent);mask:linear-gradient(180deg,transparent,#000 22%,#000 62%,transparent)}
${D8} .sgc.c1{top:calc(var(--tb,62px) + 44px);opacity:.34;animation-duration:95s}
${D8} .sgst2{position:absolute;inset:0;width:100%;height:100%;fill:#F5F3EE}
${D8} .sgst2 g{animation:d8tw 5.5s ease-in-out infinite alternate}
${D8} .sgst2 g.g1{animation-duration:7.5s;animation-delay:-3s}
${D8} .sgmoon{position:absolute;right:26px;top:calc(var(--tb,62px) + 18px);width:26px;height:26px;fill:#EFE3D0;opacity:.9}
${D8} .sgsun,${D8} .sgglow{transition:transform 1.6s cubic-bezier(.22,.8,.24,1)}
@keyframes d8drift{from{transform:translate3d(0,0,0)}to{transform:translate3d(-640px,0,0)}}
@keyframes d8tw{from{opacity:.25}to{opacity:.9}}
${D8}[data-motion="off"] :is(.sgc,.sgst2 g){animation:none}
@media (prefers-reduced-motion:reduce){${D8} :is(.sgc,.sgst2 g){animation:none}}

/* the big Today tile: one fixed frame, four rows, nothing can land on anything else */
${D8} #view .sgt.big{position:relative!important;display:block!important;height:186px!important;padding:0!important;overflow:hidden}
${D8} #view .sgt.big .sgin{position:absolute!important;inset:15px 16px 14px!important;height:auto!important;display:grid!important;grid-template-columns:minmax(0,1fr)!important;grid-template-rows:auto auto minmax(0,1fr) auto!important;row-gap:0;text-align:left}
${D8} #view .sgt.big .l{grid-area:1/1!important;margin:0!important;font:500 13.5px/1.2 var(--sgf)!important}
${D8} #view .sgt.big .n{grid-area:2/1!important;margin:6px 0 0!important;align-self:start!important;font-size:42px!important;line-height:1!important}
${D8} #view .sgt.big .v{grid-area:3/1!important;margin:6px 0 0!important;align-self:start!important;min-width:0;max-width:100%;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;font:600 13.5px/1.25 var(--sgf)!important;order:0!important}
${D8} #view .sgt.big .v small{display:inline-block;margin-right:6px;font:500 12px var(--sgf);color:var(--paper-sub);opacity:.85}
${D8} #view .sgt.big .sgwk{grid-area:4/1!important;order:0!important;margin:0!important;height:54px!important;display:flex!important;align-items:flex-end;gap:5px;width:100%}
${D8} #view .sgt.big:not(.wk) .sgin{grid-template-rows:auto minmax(0,1fr) auto auto!important}
${D8} #view .sgt.big:not(.wk) .n{grid-area:3/1!important;align-self:end!important;font-size:50px!important}
${D8} #view .sgt.big:not(.wk) .v{grid-area:4/1!important}
${D8} #view .sgt.big .sgring{position:absolute!important;right:0;top:0;width:56px;height:56px}
${D8} .sgwk .bar{border-radius:5px}
/* numerals set in dots, the way a timer shows them */
${D8} #view .sgt.big .n,${D8} #view .sgt.kc .n{font-family:"Doto8",var(--sgf)!important;letter-spacing:.01em!important;font-weight:900!important}

/* calendar: flat event blocks with a colour rail, lighter numerals, a raised card */
${D8} .wk.card-s{background:linear-gradient(180deg,color-mix(in srgb,var(--ink) 4%,var(--surface)),var(--surface) 120px);box-shadow:inset 0 1px 0 color-mix(in srgb,var(--ink) 9%,transparent),0 1px 2px rgb(0 0 0 / .3),0 18px 30px -22px rgb(0 0 0 / .8)}
${D8} .wk .blk{background:color-mix(in srgb,var(--c1,#9B95E8) 24%,var(--surface2))!important;color:var(--ink)!important;box-shadow:none!important;border-left:3px solid var(--c1,#9B95E8);border-radius:6px;padding:4px 5px 4px 6px;font-weight:600}
${D8} .wk .blk .bt{-webkit-line-clamp:2;line-clamp:2;overflow-wrap:normal;word-break:normal}
${D8} .wk .wcol .blk:not(.wide) .bt{display:block;white-space:nowrap;text-overflow:clip;-webkit-mask:linear-gradient(90deg,#000 72%,transparent);mask:linear-gradient(90deg,#000 72%,transparent)}
${D8} .wk .wcol.on{background:color-mix(in srgb,var(--ink) 5%,transparent)!important}
${D8} .mgrid .mh,${D8} .wk-head .wd span{text-transform:none;letter-spacing:0;font:500 12px var(--sgf);color:var(--muted)}
${D8} .mgrid .mc b.num,${D8} .wk-head .wd b.num{font-weight:600!important;letter-spacing:-.01em!important}
${D8} .mgrid .mc .dots{height:5px;gap:3px;width:100%;justify-content:center}
${D8} .mgrid .mc .dots i{width:5px;height:5px;flex:none;background:var(--c1,var(--muted));box-shadow:none;border:0}
${D8} .mgrid .mc .dots i.due{background:var(--accent)}
${D8} .mgrid .mc.today,${D8} .wk-head .wd.today{box-shadow:0 1px 2px rgb(0 0 0 / .35),0 8px 14px -8px rgb(0 0 0 / .7)}
${D8} .mgrid .mc.out b{opacity:.45}
</style>`);
