/* Designs: complete looks layered on the Signal structure. Each design is one file in src/designs/ that registers itself in
   DESIGNS and injects CSS scoped to html:root[data-skin="signal"][data-design="<id>"]. The choice is kept on this phone only. */
const DESIGNS={signal:{name:'Signal',note:'Dusk ridgeline, orange sun',sw:['#161616','#232323','#FF5A1F','#F5F3EE']}};
function DZ(){let id='signal';try{id=localStorage.getItem('lifeDesign')||'signal'}catch(e){}return DESIGNS[id]?id:'signal'}
function dzSel(id){return`html:root[data-skin="signal"][data-design="${id}"]`}
function dzApply(){const id=DZ(),R=document.documentElement;R.dataset.design=id;
  /* a design may rearrange the app's chrome: leave() must undo everything enter() did */
  try{const want=skinOn()?id:null;if(DZ_LIVE!==want){if(DZ_LIVE&&DESIGNS[DZ_LIVE]&&DESIGNS[DZ_LIVE].leave)DESIGNS[DZ_LIVE].leave();DZ_LIVE=want;if(want&&DESIGNS[want].enter)DESIGNS[want].enter()}}catch(e){console.error(e)}
  try{const m=document.querySelector('meta[name="theme-color"]'),c=DESIGNS[id].chrome;if(m&&c&&skinOn())m.content=c}catch(e){}}
function dzIs(id){return skinOn()&&DZ()===id}
let DZ_LIVE=null;
function dzSet(id){if(!DESIGNS[id])return;try{localStorage.setItem('lifeDesign',id)}catch(e){}
  try{if(!skinOn())setLook('skin','signal')}catch(e){}
  dzApply();for(const k in VIEWS)delete VIEWS[k];try{render(false)}catch(e){console.error(e)}}
/* the headline block every scene carries: the date on Today, the tab title elsewhere */
function dzHead(k){
  if(k==='today'){const d=new Date();let due=0;try{due=db.entries.filter(e=>(e.type==='task'||e.type==='reminder')&&!e.done&&e.due&&dayDiff(e.due)<=0).length}catch(e){}
    return`<header class="sgh"><span class="sgl"><i>${esc(d.toLocaleDateString('en-US',{weekday:'long'}))}</i></span><span class="sgl sg2"><i>${d.getDate()} ${esc(d.toLocaleDateString('en-US',{month:'long'}))}</i></span></header>`
      +(due?`<button class="sgpill" data-goto="mind:reminder"><b>${due}</b>due today</button>`:'')}
  return`<header class="sgh"><span class="sgl"><i>${esc(TABS[k].title)}</i></span></header>`}
/* wrap a design's own backdrop in the frame the rest of the skin expects */
function dzScene(k,inner){return`<div class="sgscene dz" data-k="${k}">${inner||''}<div class="sghd">${dzHead(k)}</div></div><div class="sgcap"><i></i></div>`}
{const _s=sgScene;sgScene=function(k){const d=DESIGNS[DZ()];if(d&&d.scene){try{const h=d.scene(k);if(h)return h}catch(e){console.error(e)}}return _s.apply(this,arguments)}}
/* a design's opening: the engine owns the bookkeeping, the design owns the picture.
   intro(el, api) draws into the full-screen overlay `el` and returns how long it runs, in ms.
   api: {W,H,A(node,keyframes,opts),reveal(delay) = bring the page in underneath,preview} */
function dzIntro(preview,fn){
  if(document.getElementById('ix3')||document.getElementById('sgx'))return;
  const R=document.documentElement,el=document.createElement('div');el.id='sgx';el.className='dzx';el.setAttribute('aria-hidden','true');
  document.body.appendChild(el);{const b0=document.getElementById('boot0');if(b0)b0.remove()}
  R.classList.remove('ix-on','ix-run');window.__ixLive=true;
  try{splashBg.style.display='none';splash.style.display='none'}catch(e){}
  if(!preview){SC.style.opacity='1';SC.style.transition='none'}
  let fin=false;const done=()=>{if(fin||window.__ixHold)return;fin=true;
    /* never snap: the opening's last frame dissolves into the page underneath, so a few pixels of difference never read as a jump or a second start */
    let out=null,o0=1;try{o0=+getComputedStyle(el).opacity}catch(e){}
    /* the overlay's own fade may already be done or half-done: carry on from where it is, never restart it from full */
    try{el.getAnimations({subtree:true}).forEach(a=>{if(a.effect&&a.effect.target===el)a.cancel();else a.finish()})}catch(e){}try{if(!noMotion()&&o0>.04)out=el.animate([{opacity:o0},{opacity:0}],{duration:300,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'})}catch(e){}
    if(out)out.finished.then(()=>el.remove(),()=>el.remove());else el.remove();R.classList.remove('ix-run');window.__ixLive=false;
    if(window.__ixPend){window.__ixPend=false;setTimeout(()=>render(false),60)}
    const h=document.getElementById('hi');if(h){h.style.transition='';h.style.opacity='';h.style.visibility=''}
    if(!preview){SC.style.transition='';setTimeout(endSplash,200)}};
  const A=(n,k,o)=>{try{return n&&n.animate(k,o)}catch(e){return null}};
  const api={W:innerWidth,H:innerHeight,A,preview,reveal:(delay)=>{try{const p=document.querySelector('#view .pane');if(p)sgArrive(p,null,delay||0,true)}catch(e){}}};
  requestAnimationFrame(()=>requestAnimationFrame(()=>{let ms=1200;try{ms=Math.max(300,Math.min(4000,+fn(el,api)||1200))}catch(e){console.error(e);ms=0}setTimeout(done,ms)}));
  setTimeout(done,5200)}
{const _r=sgRun;sgRun=function(preview){const d=DESIGNS[DZ()];if(d&&d.intro)return dzIntro(preview,d.intro);return _r.apply(this,arguments)}}
/* the picker */
function openDesigns(){const cur=DZ();NAV_DIR=1;
  openSheet(`${sheetHead('<em>Design</em>')}<p class="small" style="margin:0 2px 12px;color:var(--muted)">Each one changes colours, type, surfaces, the backdrop and the opening. Your data and where things are stay the same.</p>
    <div class="dzl">${Object.entries(DESIGNS).map(([id,d])=>`<button class="dzr" data-dz="${id}" aria-pressed="${id===cur}"><span class="dzs" style="background:${d.sw[0]}"><i style="background:${d.sw[1]}"></i><i style="background:${d.sw[2]}"></i><i style="background:${d.sw[3]}"></i></span><span class="dzn"><b>${esc(d.name)}</b><small>${esc(d.note||'')}</small></span><span class="dzc">${id===cur?'On':''}</span></button>`).join('')}</div>
    <div class="sh-actions"><button class="secondary" data-introplay style="flex:1">Play the opening</button></div>`)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-dz],[data-dzopen]');if(!b)return;e.preventDefault();
  if(b.dataset.dzopen!=null){openDesigns();return}
  dzSet(b.dataset.dz);openDesigns();toast(`${DESIGNS[DZ()].name} is on`)});
{const _os=openSettings;openSettings=function(){const r=_os.apply(this,arguments);try{const g=document.querySelector('.sheet .set-grp');if(g&&!document.getElementById('dzOpen'))g.insertAdjacentHTML('beforebegin',`<button id="dzOpen" class="dzo" data-dzopen><span><b>Design</b><small>${esc(DESIGNS[DZ()].name)} · ${Object.keys(DESIGNS).length} to choose from</small></span>${ic('chev','i chev r')}</button>`)}catch(e){}return r}}
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dzcss">
/* the status-bar strip: content now runs up to the top edge and fades out under the clock and battery instead of stopping at a hard band */
html:root[data-skin="signal"] body::before,html:root[data-skin="signal"].sg-over body::after{height:calc(env(safe-area-inset-top,0px) + 14px)!important;
  background:linear-gradient(180deg,var(--bg) 0%,color-mix(in srgb,var(--bg) 82%,transparent) 55%,transparent 100%)!important}
/* shared shape scale: every design uses these so boxes feel the same family across looks */
html:root[data-skin="signal"]{--r-xs:8px;--r-sm:12px;--r-md:16px;--r-lg:22px;--r-xl:28px;--r-pill:999px}
/* shared floor for every design: base-layout controls that were under 44px */
html:root[data-skin="signal"] .wk-head .wd{position:relative}
html:root[data-skin="signal"] .wk-head .wd::after{content:"";position:absolute;inset:0 -9px;min-height:44px}
html:root[data-skin="signal"] .mgrid .mc{min-height:44px;min-width:44px}
html:root[data-skin="signal"] button.link{min-height:44px}
html:root[data-skin="signal"] #qaAdd{min-width:52px}
.dzl{display:grid;gap:8px}
.dzr{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:14px;min-height:68px;padding:8px 16px 8px 8px;border-radius:18px;background:var(--surface2);text-align:left;color:var(--ink)}
.dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--accent)}
.dzs{width:74px;height:52px;border-radius:12px;display:flex;align-items:flex-end;gap:5px;padding:8px;box-shadow:inset 0 0 0 1px rgb(128 128 128 / .25)}
.dzs i{flex:1;height:100%;border-radius:5px}.dzs i:nth-child(2){height:62%}.dzs i:nth-child(3){height:34%}
.dzn{display:grid;min-width:0}.dzn b{font:600 16px var(--ui)}.dzn small{font:500 13px var(--ui);color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dzc{font:600 13px var(--ui);color:var(--accent)}
.dzo{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:60px;margin:0 0 14px;padding:10px 16px;border-radius:18px;background:var(--surface2);color:var(--ink);text-align:left}
.dzo span{display:grid}.dzo b{font:600 16px var(--ui)}.dzo small{font:500 13px var(--ui);color:var(--muted)}
#sgx.dzx{position:fixed;inset:0;z-index:2147483500;overflow:hidden;pointer-events:none;contain:strict}
html:root[data-skin="signal"] .sgscene.dz{background:var(--bg)}
</style>`);

/* layout-level hooks for the active design:
   pane(k, el)   after a tab's pane is built: move, wrap or add nodes (keep the data-* attributes handlers rely on)
   sheet(el)     after any bottom sheet opens or re-renders
   arrive(el, from, delay, light)  replaces the default tab-arrival motion; return true if handled */
{const _bp=buildPane;buildPane=function(k){const p=_bp.apply(this,arguments);try{const d=skinOn()&&DESIGNS[DZ()];if(d&&d.pane)d.pane(k,p)}catch(e){console.error(e)}return p}}
{const _op=openSheet;openSheet=function(){const r=_op.apply(this,arguments);try{const d=skinOn()&&DESIGNS[DZ()],el=document.querySelector('.sheet');
  if(el){const before=new Set(el.getAnimations());if(d&&d.sheet)d.sheet(el);
    /* one entrance only: the base app layers its own zoom-in animations on the sheet; when the design adds its own, drop the rest,
       and when several base ones overlap keep only the last, so the sheet never looks like it opened twice */
    const all=el.getAnimations().filter(a=>a.playState!=='finished'),mine=all.filter(a=>!before.has(a)),keep=mine.length?mine[mine.length-1]:all[all.length-1];
    for(const a of all)if(a!==keep&&!(a.effect&&a.effect.target!==el))a.cancel()}}catch(e){console.error(e)}return r}}
{const _ar=sgArrive;sgArrive=function(v,from,delay,light){try{const d=skinOn()&&DESIGNS[DZ()];if(d&&d.arrive&&!noMotion()&&d.arrive(v,from,delay,light))return}catch(e){console.error(e)}return _ar.apply(this,arguments)}}
{const _sl=setLook;setLook=function(){const r=_sl.apply(this,arguments);try{dzApply()}catch(e){}return r}}
