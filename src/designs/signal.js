/* design: signal
   The original, given its premium pass. Identity kept: the dusk ridgeline, the orange sun, the paper slab, the bento on Today,
   the dark pill tab bar with its separate + button, the orange flood opening.
   What this file adds on top of skin.css:
     one palette pinned in both phone modes, a warm near-black ramp tinted toward the dusk in the scene
     a type scale of 12 / 13 / 15 / 17 / 22 / 28 / 44 at weights 500 / 600 / 700, tabular numerals wherever a number changes
     depth from surface steps, a top highlight and layered neutral shadows
     reminder levels that read at a glance: Urgent is a solid red slab, High carries amber, overdue wears a red tag, the rest stay quiet
     one motion idea: things rise from the horizon and sink a little when pressed. No overshoot anywhere. */
{
const P=dzSel('signal')+'[data-design]';
const OUT='cubic-bezier(.2,.8,.2,1)';
const sigStill=()=>{try{return noMotion()||matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){return true}};
const sigA=(n,k,o)=>{try{return n&&n.animate(k,o)}catch(e){return null}};
let sigFlood=false;
/* numbers count up to their value instead of jumping there */
function sigCount(n,delay){
  const txt=n.firstChild&&n.firstChild.nodeType===3?n.firstChild:null;if(!txt)return;
  const m=/^(\D*)([\d,]+)(.*)$/.exec(txt.nodeValue);if(!m)return;const to=+m[2].replace(/,/g,'');if(!(to>1))return;
  const comma=m[2].includes(','),fmt=v=>m[1]+(comma?Math.round(v).toLocaleString('en-US'):String(Math.round(v)))+m[3],final=txt.nodeValue,D=420;let t0=0;
  txt.nodeValue=fmt(0);
  const step=t=>{if(!n.isConnected)return;if(!t0)t0=t+(delay||0);const p=Math.max(0,Math.min(1,(t-t0)/D)),e=1-Math.pow(1-p,3);
    if(p>=1){txt.nodeValue=final;return}txt.nodeValue=fmt(to*e);requestAnimationFrame(step)};
  requestAnimationFrame(step);setTimeout(()=>{if(n.isConnected&&txt.nodeValue!==final)txt.nodeValue=final},(delay||0)+D+400)}
/* done: one ring leaves the circle, the way a signal goes out. Drawn on the body so a re-render cannot cut it short. */
function sigPing(el,tone){
  if(!el||sigStill())return;const r=el.getBoundingClientRect();if(!r.width)return;
  const d=document.createElement('i');d.className='signal-ping';d.setAttribute('aria-hidden','true');
  d.style.cssText=`left:${r.left+r.width/2}px;top:${r.top+r.height/2}px;width:${r.width}px;height:${r.width}px;margin:${-r.width/2}px 0 0 ${-r.width/2}px;border-color:${tone||'#FF5A1F'}`;
  document.body.appendChild(d);
  const a=sigA(d,[{transform:'scale(.9)',opacity:.9},{transform:'scale(1.9)',opacity:0}],{duration:420,easing:OUT,fill:'forwards'});
  if(a)a.onfinish=()=>d.remove();setTimeout(()=>d.remove(),700)}
function sigTap(e){
  if(!dzIs('signal'))return;const t=e.target.closest&&e.target.closest('[data-chk],[data-habit]');if(!t)return;
  if(t.matches('[data-chk]')){if(!t.classList.contains('on'))sigPing(t.querySelector('i')||t)}
  else sigPing(t.querySelector('.hring')||null)}
function sigLevels(){let u=0,o=0;try{for(const e of db.entries){if(e.done||(e.type!=='reminder'&&e.type!=='task'))continue;
  const late=e.due&&dayDiff(e.due)<0;if(lvOf(e)==='Urgent')u++;else if(late)o++}}catch(e){}return{u,o}}
Object.assign(DESIGNS.signal,{
  note:'Dusk ridgeline, orange sun',chrome:'#121013',sw:['#121013','#1D1A1E','#FF5A1F','#F6F3EE'],
  /* the opening: an orange disc grows to flood the screen, carries the date across it, then settles into the sun's own place.
     The ridges wait below the frame until the disc has landed on the sun and the overlay is gone, then rise in front of it, so nothing
     ever jumps: the last frame of the disc is the first frame of the page's sun. Transform and opacity only, no overshoot. */
  intro(el,api){
    const W=api.W,H=api.H,A=api.A,IO='cubic-bezier(.65,0,.35,1)',O='cubic-bezier(.22,1,.36,1)',sc=document.querySelector('#view .sgscene');
    const sun=document.querySelector('#view .sgsun'),sr=sun&&sun.getBoundingClientRect(),ok=sr&&sr.width>8;
    const fx=ok?sr.left+sr.width/2:W-72,fy=ok?sr.top+sr.height/2:H*.3,fs=ok?sr.width:96;
    const D=Math.ceil(Math.hypot(W,H)+80),cx=W/2,cy=H*.52,at=(x,y,s)=>`translate3d(${x}px,${y}px,0) scale(${s})`;
    const hd=document.querySelector('#view .sgh'),hr=hd&&hd.getBoundingClientRect(),home=hr&&hr.top>40&&hr.top<H*.5;
    el.innerHTML=`<div class="signal-cv"></div><div class="signal-ds" style="width:${D}px;height:${D}px;margin:${-D/2}px 0 0 ${-D/2}px"></div>
      <div class="signal-tx" style="left:${home?hr.left:16}px;top:${home?hr.top:118}px;width:${home?hr.width:W-32}px"><header class="sgh">${hd?hd.innerHTML:''}</header></div>`;
    const q=s=>el.querySelector(s),ds=q('.signal-ds'),cv=q('.signal-cv'),lines=[...el.querySelectorAll('.sgl>i')];
    const T0=60,GROW=540,HOLD=900,BACK=560,END=HOLD+BACK,RISE=620;
    sigFlood=true;
    A(ds,[{transform:at(cx,cy,0)},{transform:at(cx,cy,1)}],{duration:GROW,delay:T0,easing:IO,fill:'both'});
    setTimeout(()=>{if(cv.isConnected)cv.style.visibility='hidden'},T0+GROW+30);
    lines.forEach((n,i)=>{
      A(n,[{transform:'translateY(105%)'},{transform:'none'}],{duration:520,delay:T0+GROW-160+i*70,easing:O,fill:'both'});
      A(n,[{transform:'none'},{transform:'translateY(-105%)'}],{duration:300,delay:HOLD-40+i*40,easing:IO,fill:'forwards'})});
    A(ds,[{transform:at(cx,cy,1)},{transform:at(fx,fy,fs/D)}],{duration:BACK,delay:HOLD,easing:IO,fill:'forwards'});
    api.reveal(HOLD+120);
    if(sc){
      const rs=[...sc.querySelectorAll('.sgr,.sghaze,.sgwater')],tot=END+RISE,o=END/tot;
      rs.forEach((n,i)=>A(n,[{transform:'translate3d(0,240px,0)',offset:0},{transform:'translate3d(0,240px,0)',offset:o,easing:O},{transform:'none',offset:1}],{duration:tot+i*60,fill:'backwards'}));
      ['.sgglow','.sgx2'].forEach(k=>A(sc.querySelector(k),[{opacity:0,offset:0},{opacity:0,offset:o},{opacity:1,offset:1}],{duration:tot+200,fill:'backwards'}))}
    setTimeout(()=>{sigFlood=false},END+RISE+300);
    return END},
  enter(){document.addEventListener('click',sigTap,true)},
  leave(){document.removeEventListener('click',sigTap,true);document.querySelectorAll('.signal-ping').forEach(n=>n.remove())},
  pane(k,el){
    /* Today's scene says what cannot wait before anything else does */
    if(k==='today'){const hd=el.querySelector('.sghd');if(hd&&!hd.querySelector('.signal-pills')){
      const{u,o}=sigLevels(),due=hd.querySelector('.sgpill'),row=document.createElement('div');row.className='signal-pills';
      if(u)row.insertAdjacentHTML('beforeend',`<button class="sgpill signal-hot" data-goto="mind:reminder"><b>${u}</b>urgent</button>`);
      else if(o)row.insertAdjacentHTML('beforeend',`<button class="sgpill signal-late" data-goto="mind:reminder"><b>${o}</b>overdue</button>`);
      if(due)row.appendChild(due);if(row.children.length)hd.appendChild(row)}}
    /* deadline cards learn which of them is urgent or already late */
    el.querySelectorAll('.dl[data-open]').forEach(b=>{try{const e=find(b.dataset.open);if(!e)return;
      if(lvOf(e)==='Urgent')b.classList.add('signal-urg');else if(lvOf(e)==='High')b.classList.add('signal-high');
      if(+b.dataset.cdue&&+b.dataset.cdue<Date.now())b.classList.add('signal-over')}catch(x){}})},
  /* arriving on a tab: the sun comes up from behind the ridge, the headline rolls in, the page rises after it */
  arrive(v,from,delay,light){
    if(sigStill())return false;const d0=delay||0,flood=sigFlood||(typeof D8_FLOOD!=='undefined'&&D8_FLOOD),sc=flood?null:v.querySelector('.sgscene');
    if(sc){['.sgsun','.sgglow'].forEach(q=>{const n=sc.querySelector(q);if(!n)return;const sx=n.style.getPropertyValue('--sx')||'0px',sv=n.style.getPropertyValue('--sv')||'0px';
        sigA(n,[{transform:`translate3d(${sx},calc(${sv} + 44px),0)`,opacity:q==='.sgglow'?0:1},{transform:`translate3d(${sx},${sv},0)`,opacity:1}],{duration:450,delay:d0,easing:OUT,fill:'backwards'})});
      sc.querySelectorAll('.sgr').forEach((n,i)=>sigA(n,[{transform:`translate3d(0,${6+i*4}px,0)`},{transform:'none'}],{duration:380,delay:d0+i*30,easing:OUT,fill:'backwards'}));
      sigA(sc.querySelector('.sgx2'),[{opacity:0},{opacity:1}],{duration:400,delay:d0+60,easing:'ease-out',fill:'backwards'})}
    v.querySelectorAll('.sgh .sgl>i').forEach((n,i)=>sigA(n,[{transform:'translateY(105%)'},{transform:'none'}],{duration:420,delay:d0+60+i*50,easing:OUT,fill:'backwards'}));
    v.querySelectorAll('.signal-pills,.sghd>.sgpill').forEach(n=>sigA(n,[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:320,delay:d0+200,easing:OUT,fill:'backwards'}));
    const rest=[...v.children].filter(n=>!n.matches('.sgscene')&&n.getBoundingClientRect().top<innerHeight).slice(0,light?4:5);
    rest.forEach((n,i)=>sigA(n,[{opacity:0,transform:'translate3d(0,16px,0)'},{opacity:1,transform:'none'}],{duration:360,delay:d0+90+i*35,easing:OUT,fill:'backwards'}));
    v.querySelectorAll('.sgring .a').forEach(c=>{const da=c.getAttribute('stroke-dasharray');sigA(c,[{strokeDasharray:'0 200'},{strokeDasharray:da}],{duration:450,delay:d0+200,easing:OUT,fill:'backwards'})});
    v.querySelectorAll('.sgbar i').forEach(b=>sigA(b,[{transform:'scaleX(0)'},{transform:'none'}],{duration:450,delay:d0+200,easing:OUT,fill:'backwards'}));
    v.querySelectorAll('.sgwk .bar').forEach((b,i)=>sigA(b,[{transform:'scaleY(0)'},{transform:'none'}],{duration:360,delay:d0+200+i*25,easing:OUT,fill:'backwards'}));
    v.querySelectorAll('.sgbento .sgt .n').forEach(n=>{if(n.getBoundingClientRect().top<innerHeight)sigCount(n,d0+160)});
    return true}
});
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-signal">
/* ---------------------------------------------------------------- palette: one, in both phone modes */
${P}{
  --bg:#121013; --surface:#1D1A1E; --surface2:#2A262B; --line:rgb(255 246 240 / .08); --ink:#F6F3EE; --ink2:#DFDAD4; --muted:#B5AEAF;
  --accent:#FF5A1F; --accent-ink:#17110F;
  --paper:#262129; --paper-ink:#F6F3EE; --paper-sub:#BDB6B7; --paper-2:#383239; --paper-line:rgb(255 246 240 / .10);
  --sg-cap:#F4F1EA; --sg-cap-ink:#17131A; --sg-hi:#332D35;
  --ptile:#16121A; --ptile-ink:#F6F3EE; --ptile-sub:#ADA6A8;
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --bar:#1F1C20; --bar-ink:#A9A2A4; --late:#FF9C8F; --soon:#F5B555; --good:#8FD6A0;
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:#1D1A1E; --pf2:#1D1A1E; --pin:#2A262B; --pin2:#2A262B; --pedge:transparent; --pedge2:transparent;
  --sh0:#121013; --sh1:#121013; --sh2:#121013; --sh3:#121013;
  --spring:${OUT}; --out:${OUT};
  --sg-urgent:#D92C20; --sg-urgent-ink:#FFFFFF; --sg-urgent-deep:#A81B11; --sg-high:#F5B555; --sg-high-bg:rgb(245 181 85 / .14); --sg-late:#FF9C8F; --sg-late-bg:rgb(217 44 32 / .24);
  --sg-e1:inset 0 1px 0 rgb(255 250 245 / .07),inset 0 0 0 1px rgb(255 250 245 / .035),0 1px 2px rgb(0 0 0 / .4),0 14px 24px -18px rgb(0 0 0 / .75);
  --sg-e2:inset 0 1px 0 rgb(255 250 245 / .10),inset 0 0 0 1px rgb(255 250 245 / .05),0 1px 2px rgb(0 0 0 / .5),0 8px 16px -6px rgb(0 0 0 / .5),0 22px 36px -16px rgb(0 0 0 / .7);
  --sg-in:inset 0 1px 2px rgb(0 0 0 / .35),inset 0 0 0 1px rgb(255 250 245 / .04);
  --sg-paper:inset 0 1px 0 rgb(255 250 245 / .09),inset 0 0 0 1px rgb(255 250 245 / .04),0 1px 2px rgb(0 0 0 / .45),0 16px 26px -18px rgb(0 0 0 / .85);
  --sg-orange:inset 0 1px 0 rgb(255 255 255 / .30),inset 0 -1px 0 rgb(60 16 0 / .22),0 1px 2px rgb(0 0 0 / .4),0 16px 26px -18px rgb(0 0 0 / .8);
  color-scheme:dark;
}
${P},${P} body{background:var(--bg)!important}
${P} .sheet{background:var(--surface)!important}

/* ---------------------------------------------------------------- type: 12 / 13 / 15 / 17 / 22 / 28 / 44, weights 500 / 600 / 700 */
${P} body{font:500 15px/1.45 var(--sgf);letter-spacing:0}
${P} :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.sgt .n,.dl .cd-l span,.dl .cd-l small,.badge,time,input[type=time],input[type=date]){font-variant-numeric:tabular-nums}
${P} #view .sgt .n,${P} #view .sgt.big .n,${P} #view .sgt.kc .n{font-family:var(--sgf)!important;font-weight:700!important;letter-spacing:-.03em!important}
${P} h2,${P} #top h2,${P} #view h2{font:700 22px/1.2 var(--sgf);letter-spacing:-.025em}
${P} h3,${P} #sheetBody h3{font:700 28px/1.1 var(--sgf);letter-spacing:-.03em}
${P} .card h4,${P} h4{font:600 17px/1.25 var(--sgf);letter-spacing:-.015em}
${P} .cap,${P} #view .cap,${P} .sheet .cap,${P} .jw-h,${P} .goal,${P} #view th{font:500 13px/1.3 var(--sgf)!important;letter-spacing:0!important;color:var(--muted)}
${P} .rt,${P} ul.rml>li.rmd .rt{font:600 15px/1.3 var(--sgf);letter-spacing:-.005em}
${P} .rs,${P} #view .rs{font:500 13px/1.4 var(--sgf);color:var(--muted)}
${P} .sgl>i{font-weight:700;letter-spacing:-.04em}
${P} .sghd .sgl>i{font-size:clamp(40px,12.3vw,52px);line-height:1.04;text-shadow:0 1px 16px rgb(18 10 16 / .5)}
${P} .hint,${P} #view .hint,${P} .sheet .hint,${P} #view p.small,${P} #view .small{font:500 13px/1.45 var(--sgf);color:var(--muted)}
${P} .link{font:600 13px var(--sgf)}
${P} .badge{font:700 11px/18px var(--sgf)}
${P} .av{font:700 15px var(--sgf)}

/* ---------------------------------------------------------------- top bar: the page, never a greeting */
${P}[data-ltab="today"] #top .hello h1>*{display:none}
${P}[data-ltab="today"] #top .hello h1::before{content:"Today";font:700 17px/1.2 var(--sgf);letter-spacing:-.015em;color:var(--ink)}
${P}[data-ltab="today"] #top .hello h1{opacity:0;transform:translateY(5px);transition:opacity .2s,transform .28s ${OUT}}
${P}.sg-over[data-ltab="today"] #top .hello h1{opacity:1;transform:none}
${P}[data-ltab]:not([data-ltab="today"]) #top .hello .cap{font-size:13px!important}
${P} #top{padding:10px 16px 10px;gap:8px}
${P} #top .ib,${P} #top .av{transition:transform .16s ${OUT},background-color .2s}
${P}.sg-over #top .ib{background:var(--surface);box-shadow:var(--sg-e1)!important}
${P}:not(.sg-over) #top .ib{background:rgb(14 10 14 / .5);box-shadow:inset 0 0 0 1px rgb(255 250 245 / .08)!important}
${P} #top .av{background:var(--surface2);color:var(--ink);box-shadow:var(--sg-e1)}
${P}.sg-over .top{background:var(--bg)!important;box-shadow:0 1px 0 var(--line)!important}
${P} .badge{box-shadow:0 0 0 2px var(--bg)}
${P}:not(.sg-over) #top .badge{box-shadow:0 0 0 2px rgb(14 10 14 / .5)}

/* ---------------------------------------------------------------- the scene */
${P} .sgscene{background:#17121c}
${P} .sgcap{background:var(--bg);box-shadow:inset 0 1px 0 rgb(255 250 245 / .08);height:32px;margin-top:-32px}
${P} .sgcap i{top:10px;width:36px;height:4px;margin-left:-18px;background:rgb(255 250 245 / .18)}
${P} .signal-pills{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
${P} .signal-pills .sgpill{margin-top:0}
${P} .sgpill{margin-top:16px;height:40px;padding:0 16px 0 8px;gap:8px;background:rgb(14 10 14 / .58);box-shadow:inset 0 0 0 1px rgb(255 250 245 / .10);color:#F6F3EE;font:600 13px var(--sgf);transition:transform .16s ${OUT}}
${P} .sgpill:active{transform:scale(.96)}
${P} .sgpill b{min-width:24px;height:24px;padding:0 7px;font:700 12px/24px var(--sgf);background:#F6F3EE;color:#17131A;font-variant-numeric:tabular-nums}
${P} .sgpill.signal-hot{background:var(--sg-urgent);color:#fff;box-shadow:inset 0 1px 0 rgb(255 255 255 / .22),0 1px 2px rgb(0 0 0 / .4),0 10px 18px -10px rgb(0 0 0 / .7)}
${P} .sgpill.signal-hot b{background:#fff;color:var(--sg-urgent-deep)}
${P} .sgpill.signal-late b{background:var(--sg-urgent);color:#fff}

/* ---------------------------------------------------------------- rhythm: 16 at the edges, 12 between cards, 32 between sections */
${P} .sec{margin-top:32px}
${P} .sec-h{margin-bottom:12px;min-height:36px;align-items:center}
${P} .tiles,${P} .habits,${P} .dls{gap:12px}
${P} .card-s{padding:16px}
${P} .pane>.mot,${P} .pane>.hero{margin-top:12px}
${P} .pane>.banner{margin:0 0 12px}

/* ---------------------------------------------------------------- depth: raised surfaces carry a top light and a short neutral shadow */
${P} #view :is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat,ul.list.rml),${P} .sgt:not(.big):not(.kc){box-shadow:var(--sg-e1)!important}
${P} #view .card-s :is(.card-s,.habit,.tile,.stat,.ts-tile,.hstat,.tchip,.empty,.tcard){box-shadow:inset 0 1px 0 rgb(255 250 245 / .06)!important}
${P} .chip:not(.on),${P} .link{box-shadow:inset 0 1px 0 rgb(255 250 245 / .07),inset 0 0 0 1px rgb(255 250 245 / .04)!important}
${P} .hero,${P} .hero[class*=" h-"],${P} .journ-hero{box-shadow:var(--sg-paper)!important}

/* ---------------------------------------------------------------- Today's bento */
${P} .sgbento{gap:8px}
${P} .sgt{padding:14px 14px 13px;border-radius:22px 22px;transition:transform .16s ${OUT}}
${P} .sgt:active{transform:scale(.97)}
${P} .sgt .l{font:500 13px/1.2 var(--sgf);color:var(--muted);max-width:100%;overflow:hidden;text-overflow:ellipsis}
${P} .sgt .n{font:700 28px/1 var(--sgf)}
${P} .sgt .n small{font:500 13px var(--sgf);color:var(--muted);margin-left:6px}
${P} #view .sgt.big{height:184px!important;box-shadow:var(--sg-paper)!important;border-radius:22px 22px!important}
${P} #view .sgt.big .sgin{inset:14px 14px 14px!important}
${P} #view .sgt.big .l{font:500 13px/1.2 var(--sgf)!important;color:var(--paper-sub)}
${P} #view .sgt.big .n{font-size:44px!important;line-height:1!important;margin-top:8px!important;letter-spacing:-.04em!important}
${P} #view .sgt.big .v{font:600 13px/1.3 var(--sgf)!important;color:var(--paper-ink);margin-top:4px!important}
${P} #view .sgt.big .v small{font:500 13px var(--sgf);opacity:1;color:var(--paper-sub);margin-right:6px}
${P} #view .sgt.big .sgwk{height:52px!important;gap:6px}
${P} .sgwk .bar{border-radius:4px 4px;background:var(--paper-2);transform-origin:bottom}
${P} .sgwk .d.on .bar{background:var(--accent)}
${P} .sgwk .lb{font:600 12px/1 var(--sgf);color:var(--paper-sub)}
${P} .sgwk .d.on .lb{color:var(--paper-ink)}
${P} .sgt.kc{background:var(--accent);color:#17110F;box-shadow:var(--sg-orange)!important}
${P} .sgt.kc .l{color:rgb(23 17 15 / .82)}
${P} #view .sgt.kc .n{font-size:28px!important;letter-spacing:-.03em!important}
${P} .sgbar{height:6px;background:var(--surface2)}
${P} .sgt.kc .sgbar{background:rgb(23 17 15 / .18)}
${P} .sgt.kc .sgbar i{background:#17110F}
${P} .sgt.s{padding:12px 12px 12px;gap:4px}
${P} .sgt.s .n{font-size:22px}
${P} .sgt.s .l{font-size:12px}
${P} .sgt.s .ic{right:12px;top:12px;width:16px;height:16px}
${P} .sgt.s .ic svg{width:16px;height:16px}
${P} .sgt.nx{height:52px;padding:0 16px;gap:10px;font:500 15px var(--sgf);color:var(--muted)}
${P} .sgt.nx b{font-weight:600;color:var(--ink)}
${P} .sgbento .sgacts{gap:8px;margin-top:4px}
${P} .sgbento .sgacts .pill{height:52px;font:600 15px var(--sgf);gap:8px}
${P} .sgbento .sgacts .pill.light{background:var(--sg-hi)!important;color:var(--ink)!important;box-shadow:var(--sg-e1)!important}
${P} .sgbento .sgacts .pill.glassy{background:var(--surface)!important;color:var(--ink)!important;box-shadow:var(--sg-e1)!important}

/* ---------------------------------------------------------------- banner */
${P} #view .banner{display:grid;grid-template-columns:20px minmax(0,1fr) 44px;align-items:center;column-gap:12px;row-gap:12px;padding:12px 8px 12px 16px;font:500 13px/1.4 var(--sgf);color:var(--ink2)}
${P} #view .banner>svg{width:20px;height:20px;color:var(--accent)}
${P} #view .banner>span{grid-column:2}
${P} #view .banner .bkx{grid-column:3;grid-row:1;width:44px;height:44px;padding:0;background:transparent;color:var(--muted);box-shadow:none}
${P} #view .banner button:not(.bkx){grid-column:2/4;grid-row:2;justify-self:start;height:44px;padding:0 16px;margin-right:8px;font:600 13px var(--sgf);background:var(--surface2);color:var(--ink);box-shadow:inset 0 1px 0 rgb(255 250 245 / .08)}
${P}[data-lay="port"] #app{display:flex;flex-direction:column}
${P} #sampleBar:not([hidden]){order:9;margin:0 0 16px;display:flex;flex-direction:row!important;flex-wrap:nowrap;align-items:center;justify-content:space-between;gap:12px;min-height:60px;padding:8px 8px 8px 16px;border-radius:22px 22px;font:500 13px/1.35 var(--sgf);color:var(--ink2);background:var(--surface);box-shadow:var(--sg-e1)}
${P} #sampleBar button{flex:none;height:44px;padding:0 14px;font:600 13px var(--sgf);background:var(--surface2);color:var(--ink);border-radius:999px}

/* ---------------------------------------------------------------- rows, checks, lists */
${P} .row{min-height:60px;padding:8px 16px}
${P} .row+.row{border-top:0;box-shadow:inset 0 1px 0 var(--line)}
${P} .chk{transition:transform .16s ${OUT}}
${P} .chk:active{transform:scale(.9)}
${P} .chk i{width:24px;height:24px;border:2px solid rgb(246 243 238 / .36);transition:background-color .16s,border-color .16s}
${P} .chk:active i{transform:none}
${P} .chk.on i{background:var(--ink);border-color:var(--ink);color:var(--bg)}
${P} li.row.done .rt{color:var(--muted);text-decoration-color:rgb(181 174 175 / .6)}
${P} .meta,${P} .delta,${P} .tag{font:600 12px/1 var(--sgf);padding:6px 10px;background:var(--surface2);color:var(--ink2);font-variant-numeric:tabular-nums}
${P} .meta.soon{color:var(--sg-high)}
${P} .meta.late{background:var(--sg-late-bg);color:var(--sg-late)!important}
${P} .empty{padding:16px;font:500 13px/1.45 var(--sgf)}

/* reminders and levelled tasks. One rule: Urgent is the only solid colour in a list, High carries amber, late wears a red tag, the rest are quiet */
${P} li.row.rmd{display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 16px 8px 14px;border-radius:0!important;background:transparent!important;box-shadow:none!important}
${P} li.row.rmd+li.row,${P} li.row+li.row.rmd{box-shadow:inset 0 1px 0 var(--line)!important}
${P} li.row.rmd .rm-b{display:none}
${P} li.row.rmd .chk{order:-1;flex:none;margin:0}
${P} li.row.rmd .rowbtn{flex:1;min-width:0;text-align:left}
${P} li.row.rmd .rt{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--ink)}
${P} li.row.rmd .rm-m{display:flex;align-items:center;gap:6px;margin-top:4px;font:500 13px/1 var(--sgf);min-height:20px}
${P} li.row.rmd .rm-m span{color:var(--muted)!important;font:500 13px/1 var(--sgf)}
${P} li.row.rmd .rm-m span.tdy{color:var(--ink2)!important}
${P} li.row .rm-m b.lvt,${P} li.row .lvt{display:inline-flex;align-items:center;gap:5px;height:20px;padding:0 8px;border-radius:999px;font:600 12px/1 var(--sgf)!important;letter-spacing:0;background:var(--surface2);color:var(--muted)!important}
${P} li.row .rm-m span.late,${P} li.row .late{display:inline-flex;align-items:center;height:20px;padding:0 8px;border-radius:999px;background:var(--sg-late-bg);color:var(--sg-late)!important;font:600 12px/1 var(--sgf)!important}
${P} li.row.rmd:has(.late) .chk i{border-color:#F0604F}
/* Low: stepped back */
${P} li.row.lv-Low .rt{color:var(--muted);opacity:1}
${P} li.row.lv-Low .chk i{border-color:rgb(246 243 238 / .22)}
${P} li.row.lvr:not(.rmd).lv-Low,${P} li.row.lvr:not(.rmd).lv-High{box-shadow:inset 0 1px 0 var(--line)!important}
/* High: amber ring, amber tag */
${P} li.row.lv-High .chk i{border-color:var(--sg-high)}
${P} li.row.lv-High .lvt,${P} li.row.lv-High .rm-m b.lvt{background:var(--sg-high-bg);color:var(--sg-high)!important}
${P} li.row.lv-High .lvb i{background:var(--sg-high)}
/* Urgent: a solid slab inside the list */
${P} li.row.lv-Urgent:not(.done){margin:6px!important;padding:10px 12px 10px 10px;min-height:64px;border-radius:16px 16px!important;background:var(--sg-urgent)!important;
  box-shadow:inset 0 1px 0 rgb(255 255 255 / .22),inset 0 -1px 0 rgb(0 0 0 / .18),0 1px 2px rgb(0 0 0 / .4),0 10px 18px -12px rgb(0 0 0 / .8)!important;transition:transform .16s ${OUT}}
${P} li.row.lv-Urgent:not(.done)+li.row.lv-Urgent:not(.done){margin-top:0!important}
${P} li.row.lv-Urgent:not(.done)+li.row{box-shadow:none!important}
${P} li.row:has(+li.row.lv-Urgent:not(.done)){box-shadow:none}
${P} ul.card-s>li.row.lv-Urgent:not(.done){margin:6px -6px!important}
${P} li.row.lv-Urgent:not(.done) .rt{color:#fff!important;font-weight:700}
${P} li.row.lv-Urgent:not(.done) .rs{color:#fff}
${P} li.row.lv-Urgent:not(.done) .chk i{border-color:#fff}
${P} li.row.lv-Urgent:not(.done) .rm-m span{color:#fff!important;font-weight:600}
${P} li.row.lv-Urgent:not(.done) .lvt,${P} li.row.lv-Urgent:not(.done) .rm-m b.lvt{background:#fff;color:var(--sg-urgent-deep)!important;font-weight:700!important}
${P} li.row.lv-Urgent:not(.done) .lvb i{background:var(--sg-urgent-deep);opacity:1}
${P} li.row.lv-Urgent:not(.done) .rm-m span.late,${P} li.row.lv-Urgent:not(.done) .late{background:var(--sg-urgent-deep);color:#fff!important}
${P} li.row.lv-Urgent:not(.done) .meta{background:rgb(0 0 0 / .22);color:#fff!important}
${P} li.row.lv-Urgent:active{transform:scale(.985)}
${P} li.row.lv-Urgent .rm-b,${P} li.row.lv-High .rm-b{animation:none!important}
${P} ul.list.rml{background:var(--surface);border-radius:22px 22px!important}

/* deadlines */
${P} .dl,${P} .dls .dl{padding:16px;transition:transform .16s ${OUT}}
${P} .dl:active{transform:scale(.97)}
${P} .dl .cd-l span{font:700 28px/1 var(--sgf)}
${P} .dl .cd-l small{font:600 13px/1 var(--sgf);color:var(--muted)}
${P} .dl-t{font:600 15px/1.3 var(--sgf)}
${P} .dl-s{font:500 13px/1.3 var(--sgf);color:var(--muted)}
${P} .dl-bar{height:4px;background:var(--surface2)}
${P} .dl-bar i{background:var(--ink2)!important}
${P} .dl.signal-high .dl-bar i{background:var(--sg-high)!important}
${P} .dl.signal-urg{background:var(--sg-urgent)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .22),inset 0 -1px 0 rgb(0 0 0 / .18),0 1px 2px rgb(0 0 0 / .4),0 14px 24px -18px rgb(0 0 0 / .8)!important}
${P} .dl.signal-urg :is(.cd-l span,.cd-l small,.dl-t,.dl-s){color:#fff!important}
${P} .dl.signal-urg .dl-bar{background:rgb(0 0 0 / .22)}
${P} .dl.signal-urg .dl-bar i{background:#fff!important}
${P} .dl.signal-over:not(.signal-urg) .cd-l span,${P} .dl.signal-over:not(.signal-urg) .cd-l small{color:var(--sg-late)}
${P} .dl.signal-over:not(.signal-urg) .dl-bar i{background:#F0604F!important}

/* ---------------------------------------------------------------- controls */
${P} :is(.chip,.pill,.link,.ib,.av,.primary,.secondary,.tile,.habit,.folder,.day,.tilt,.navrow,.dzo,.dzr,.wk-nav,.tchip,.mot){transition:transform .16s ${OUT},background-color .2s,color .2s!important}
${P} :is(.chip,.pill,.link,.ib,.av,.primary,.secondary,.wk-nav):active{transform:scale(.95)}
${P} :is(.tile,.habit,.folder,.day,.tilt,.tchip,.mot):active{transform:scale(.97)}
${P} .chip{height:44px;font:600 15px var(--sgf);padding:0 16px 0 6px}
${P} .chip .ico{width:32px;height:32px}
${P} .chip.on,${P} .chip[aria-pressed="true"]{background:var(--sg-hi)!important;color:var(--ink)!important;box-shadow:var(--sg-e1),inset 0 0 0 1px rgb(255 90 31 / .55)!important}
${P} .chip.on .ico{background:var(--accent);color:var(--accent-ink)}
${P} .seg2{padding:4px;background:var(--surface);box-shadow:var(--sg-in)}
${P} #view .card-s .seg2,${P} .sheet .seg2{background:var(--bg)}
${P} .seg2 button{height:44px;font:600 13px var(--sgf);color:var(--muted);transition:background-color .2s,color .2s,transform .16s ${OUT}}
${P} .seg2 button:active{transform:scale(.97)}
${P} .seg2 button[aria-pressed="true"]{background:var(--sg-hi);color:var(--ink);box-shadow:inset 0 1px 0 rgb(255 250 245 / .12),inset 0 0 0 1px rgb(255 250 245 / .05),0 1px 2px rgb(0 0 0 / .45),0 6px 10px -6px rgb(0 0 0 / .6)}
${P} .primary{height:52px;font:600 17px var(--sgf);letter-spacing:-.01em;background:var(--accent);color:var(--accent-ink);box-shadow:var(--sg-orange)}
${P} .secondary{height:52px;font:600 15px var(--sgf);background:var(--surface2);box-shadow:inset 0 1px 0 rgb(255 250 245 / .08)}
${P} .hero .pill,${P} .pill{height:48px;font:600 15px var(--sgf)}
${P} .hero .pill.light{box-shadow:var(--sg-orange)!important}
${P} .link{height:36px;padding:0 14px;background:var(--surface);color:var(--ink)}
${P} [data-range],${P} .ilq,${P} .cw-more{min-height:44px}
${P} .ilq{min-width:60px}
${P} .qbar button{min-width:44px;min-height:44px}
${P} .caf-cu .secondary{min-width:64px;padding:0 16px}
${P} :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
${P} .habit b{font:600 15px/1.3 var(--sgf)}
${P} .habit small{font:500 13px/1.3 var(--sgf)}
${P} #view .habits{grid-auto-rows:1fr}
${P} #view .habit{min-width:0;justify-content:flex-start}
${P} #view .habit :is(b,small){display:block;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${P} .mot b{font:600 15px/1.3 var(--sgf)}
${P} .mot .mi{color:var(--accent)}
${P} .signal-ping{position:fixed;z-index:2147483000;border-radius:50%;border:2px solid;pointer-events:none;will-change:transform,opacity}

/* ---------------------------------------------------------------- the paper slab on the other tabs */
${P} .hero,${P} .hero[class*=" h-"],${P} .journ-hero,${P} .sgt.big{--late:#FF9C8F}
${P} .hero,${P} .hero[class*=" h-"],${P} .journ-hero{padding:20px;border-radius:var(--r-xl)}
${P} .hero .big,${P} .hero[class*=" h-"] .big{font:700 44px/1 var(--sgf);letter-spacing:-.04em!important;margin:16px 0 8px}
${P} .hero .lead,${P} .lead{font:500 15px/1.4 var(--sgf)}
${P} .hero .lead b{font-weight:600}
${P} .hero-stats{margin-top:16px;padding-top:16px}
${P} .hero-stats b{font-size:22px}
${P} .wnum{font-size:44px}
${P} .stat .v{font-size:28px}
${P} #view .tile b{font-size:22px}
${P} #view .tile b small{font:500 12px var(--sgf)}

${P} .jax,${P} .jax span{text-transform:none!important;letter-spacing:0!important;font:500 12px var(--sgf);color:var(--muted);font-variant-numeric:tabular-nums}
/* ---------------------------------------------------------------- tab bar and the + button */
${P} .tabs{background:var(--bar);box-shadow:var(--sg-e2)!important}
${P} .tabs .ind{background:var(--sg-cap);box-shadow:inset 0 1px 0 #fff,inset 0 -1px 0 rgb(23 19 26 / .10),0 1px 2px rgb(0 0 0 / .45)}
${P} .tabs button{color:var(--bar-ink);transition:color .2s,transform .16s ${OUT}}
${P} .tabs button:active{transform:scale(.94)}
${P} .tabs button span{font:600 11px/1 var(--sgf);letter-spacing:0}
${P} .tabs button.on{color:var(--sg-cap-ink)!important}
${P} .fab{box-shadow:inset 0 1px 0 rgb(255 255 255 / .32),inset 0 -1px 0 rgb(60 16 0 / .25),0 1px 2px rgb(0 0 0 / .5),0 8px 16px -6px rgb(0 0 0 / .5),0 22px 36px -16px rgb(0 0 0 / .7);color:#17110F;transition:transform .16s ${OUT}!important}
${P} .fab:active{transform:scale(.93)}
${P} .fab svg{transition:transform .24s ${OUT}}
${P} .fab:active svg{transform:rotate(45deg)}
${P} .nbrail{box-shadow:var(--sg-e2)}

/* ---------------------------------------------------------------- sheets */
${P} .wrap .scrim{background:rgb(8 6 9 / .66)}
${P} .sheet{padding:12px 16px 20px;box-shadow:inset 0 1px 0 rgb(255 250 245 / .10),inset 0 0 0 1px rgb(255 250 245 / .04),0 -1px 2px rgb(0 0 0 / .4),0 -24px 48px -16px rgb(0 0 0 / .7)!important}
${P} .wrap .sheet{transition:transform .36s ${OUT},opacity .24s ease-out}
${P} .grab{width:36px;height:4px;background:rgb(255 250 245 / .2);margin-bottom:12px}
${P} .sh-h{min-height:44px;margin-bottom:16px;align-items:center}
${P} .x{width:44px;height:44px;background:var(--surface2);box-shadow:inset 0 1px 0 rgb(255 250 245 / .08);transition:transform .16s ${OUT}}
${P} .x:active{transform:scale(.92)}
${P} .sh-actions{gap:8px;margin-top:20px}
/* the + sheet: neutral keys, colour only where it sorts */
${P} .ad-cap{font:500 13px/1.3 var(--sgf);color:var(--muted);margin:0 2px 8px}
${P} .ad-top{gap:8px}
${P} .ad-big{min-height:92px;padding:12px;border-radius:16px 16px;background:var(--surface2);font:600 15px/1.2 var(--sgf);color:var(--ink);box-shadow:inset 0 1px 0 rgb(255 250 245 / .09),0 1px 2px rgb(0 0 0 / .3),0 10px 16px -12px rgb(0 0 0 / .7)}
${P} .ad-big .ad-i{width:36px;height:36px;border-radius:50%;background:var(--bg);color:var(--ink);box-shadow:var(--sg-in)}
${P} .ad-big .ad-i svg{width:18px;height:18px}
${P} .ad-big:first-child .ad-i{background:var(--accent);color:var(--accent-ink);box-shadow:none}
${P} .ad-big:active,${P} .ad-pill:active{transform:scale(.97);box-shadow:inset 0 1px 0 rgb(255 250 245 / .06)}
${P} .ad-q{margin:16px 0 4px}
${P} .qbar{background:var(--bg);box-shadow:var(--sg-in);min-height:52px}
${P} .qbar input{font:500 15px var(--sgf);background:transparent!important;box-shadow:none!important}
${P} .qbar button{background:var(--accent);color:var(--accent-ink)}
${P} .ad-g{margin-top:20px}
${P} .ad-h{font:600 13px/1.3 var(--sgf);color:var(--muted);margin:0 2px 8px;gap:0}
${P} .ad-h i{display:none}
${P} .ad-row{gap:8px}
${P} .ad-pill{height:44px;padding:0 16px 0 6px;gap:8px;background:var(--surface2);font:600 15px var(--sgf);box-shadow:inset 0 1px 0 rgb(255 250 245 / .08)}
${P} .ad-pill .ad-i{width:32px;height:32px;background:var(--bg);color:var(--ink2);box-shadow:var(--sg-in)}
/* forms */
${P} .fld{margin-bottom:16px}
${P} .fld>span,${P} .fld legend{font:500 13px/1.3 var(--sgf);color:var(--muted);margin-bottom:8px}
${P} input,${P} textarea,${P} select,${P} .sel-btn{background:var(--bg)!important;box-shadow:var(--sg-in)!important;font:500 16px var(--sgf);color:var(--ink);border:0!important}
${P} input:not([type=checkbox]):not([type=radio]):not([type=range]),${P} .sel-btn{min-height:52px}
${P} input::placeholder,${P} textarea::placeholder{color:#8E8789;opacity:1}
${P} input:focus,${P} textarea:focus,${P} .sel-btn:focus-visible{box-shadow:inset 0 0 0 2px var(--accent)!important;outline:0}
${P} .lvpick{gap:8px}
${P} .lvpick button{height:64px;gap:6px;border-radius:16px 16px;background:var(--bg);box-shadow:var(--sg-in);font:600 13px var(--sgf);color:var(--muted);transition:transform .16s ${OUT},background-color .2s,color .2s}
${P} .lvpick button:active{transform:scale(.96)}
${P} .lvpick .sw-Low{--lc:#9AA6BA}${P} .lvpick .sw-Normal{--lc:var(--ink)}${P} .lvpick .sw-High{--lc:var(--sg-high)}${P} .lvpick .sw-Urgent{--lc:#FF7A6B}
${P} .lvpick button .lvb,${P} .lvpick button svg{color:var(--lc)}
${P} .lvpick button[aria-pressed="true"]{background:var(--surface2);color:var(--ink);box-shadow:inset 0 0 0 2px var(--lc)}
${P} .lvpick .sw-Urgent[aria-pressed="true"]{background:var(--sg-urgent);color:#fff;box-shadow:inset 0 1px 0 rgb(255 255 255 / .22),0 1px 2px rgb(0 0 0 / .4)}
${P} .lvpick .sw-Urgent[aria-pressed="true"] .lvb{color:#fff}
${P} .swl .sw-Low{background:#55617A}${P} .swl .sw-Normal{background:#3A363B}${P} .swl .sw-High{background:#A86A12}${P} .swl .sw-Urgent{background:var(--sg-urgent)}
${P} .searchbox{background:var(--bg)!important;box-shadow:var(--sg-in);border:0!important}
${P} .searchbox input{background:transparent!important;box-shadow:none!important;min-height:0!important}
${P} .searchbox:focus-within{box-shadow:inset 0 0 0 2px var(--accent)}
${P} .frow .fi{background:var(--surface2)!important;background-image:none!important;color:var(--ink2)!important;border-radius:50%;font:600 13px var(--sgf);box-shadow:inset 0 1px 0 rgb(255 250 245 / .08)}
${P} .sheet [data-introplay],${P} .sheet .ghost{background:var(--surface2);box-shadow:inset 0 1px 0 rgb(255 250 245 / .08)}
${P} .frow .primary{min-height:48px;height:48px;font:600 15px var(--sgf)}
/* settings */
${P} #tryNext{display:flex;align-items:center;justify-content:space-between!important;min-height:52px;margin:0 0 8px;padding:0 16px;border-radius:16px 16px!important;background:var(--surface2)!important;color:var(--ink)!important;font:600 15px var(--sgf)!important;box-shadow:inset 0 1px 0 rgb(255 250 245 / .08)!important;text-decoration:none;height:auto!important;width:auto!important}
${P} #tryNext::after{content:"";width:8px;height:8px;border-right:2px solid var(--muted);border-top:2px solid var(--muted);transform:rotate(45deg);margin-right:4px}
${P} .dzo{min-height:60px;margin:0 0 8px;padding:8px 16px;border-radius:16px 16px;box-shadow:inset 0 1px 0 rgb(255 250 245 / .08)}
${P} .dzo b,${P} .dzn b{font:600 15px var(--sgf)}
${P} .dzo small,${P} .dzn small{font:500 13px var(--sgf)}
${P} .dzr{border-radius:16px 16px;box-shadow:inset 0 1px 0 rgb(255 250 245 / .08)}
${P} .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--accent)}
${P} .sheet .set-grp{margin:20px 4px 8px;font:600 13px var(--sgf);color:var(--muted)}
${P} .sheet .navrow{min-height:60px;padding:8px 12px 8px 12px;gap:12px}
${P} .sheet .set-grp+.navrow{border-radius:16px 16px 0 0;box-shadow:inset 0 1px 0 rgb(255 250 245 / .08)}
${P} .sheet .navrow:has(+.set-grp),${P} .sheet .navrow:last-child{border-radius:0 0 16px 16px}
${P} .sheet .navrow .ico{width:36px;height:36px;background:var(--bg);box-shadow:var(--sg-in)}
${P} .sheet .navrow .t{font:600 15px/1.3 var(--sgf)}
${P} .sheet .navrow .t small{font:500 13px/1.3 var(--sgf)}
${P} .sheet .navrow:active{background:#343036;transform:none}
/* caffeine */
${P} .caf-gh{font:600 13px/1.3 var(--sgf);color:var(--muted);margin:20px 2px 8px}
${P} .caf-l{border-radius:16px 16px;background:var(--surface2);box-shadow:inset 0 1px 0 rgb(255 250 245 / .08)}
${P} .caf-l button{min-height:60px;padding:8px 16px 8px 12px;gap:12px;transition:background-color .16s}
${P} .caf-l button:active{background:#343036}
${P} .caf-l button[aria-pressed="true"]{background:#343036;box-shadow:inset 3px 0 0 var(--accent)}
${P} .caf-di{width:36px;height:36px;border-radius:50%;background:var(--bg);color:var(--ink2);box-shadow:var(--sg-in)}
${P} .caf-di svg{width:18px;height:18px}
${P} .caf-ln b{font:600 15px/1.3 var(--sgf)}
${P} .caf-ln small{font:500 13px/1.3 var(--sgf);color:var(--muted)}
${P} .caf-l .num{font:600 15px var(--sgf)!important;letter-spacing:0!important}
${P} .caf-l .num small{font:500 12px var(--sgf);color:var(--muted)}
${P} .caf-sel{border-radius:16px 16px;background:var(--surface2);box-shadow:inset 0 1px 0 rgb(255 250 245 / .08)}
${P} .caf-sh b{font:600 17px/1.25 var(--sgf)}
${P} .caf-sh small{font:500 13px var(--sgf)}
${P} .caf-at{font:500 13px var(--sgf)}
${P} .caf-er{border-radius:16px 16px}
${P} .caf-dd{border-radius:16px 16px}
${P} .caf-rc svg,${P} .cg-dot{color:var(--ink2)}
${P} .cg-l{stroke:var(--ink2)}
${P} .cg-l.hot{stroke:var(--accent)}
${P} .cg-wired{fill:var(--accent)}
${P} .cg-dot{fill:var(--ink)}
${P} .cg-m.rdy path{stroke:var(--good)}${P} .cg-m.rdy text{fill:var(--good)}
${P} .cg-m.bed path{stroke:var(--muted)}${P} .cg-m.bed text{fill:var(--muted)}
${P} .cg-z circle{fill:var(--muted)}
${P} .cg-as{color:var(--muted)}
${P} .caf-st b{font:700 22px/1.1 var(--sgf)}
${P} .caf-st span{font:500 13px var(--sgf)}

/* ---------------------------------------------------------------- calendar */
${P} .cal-ctl{margin-bottom:12px}
${P} .cal-f{gap:8px;margin-bottom:12px}
${P} .cal-f button{height:44px;padding:0 14px 0 12px;font:600 13px var(--sgf);background:var(--surface);box-shadow:inset 0 1px 0 rgb(255 250 245 / .07),inset 0 0 0 1px rgb(255 250 245 / .04);transition:transform .16s ${OUT},opacity .2s}
${P} .cal-f button:active{transform:scale(.96)}
${P} .cal-f button i{width:8px;height:8px}
${P} .wk.card-s{background:var(--surface);box-shadow:var(--sg-e1)!important}
${P} .wk-top b{font:600 17px/1.2 var(--sgf);letter-spacing:-.01em}
${P} .wk-nav{width:44px;height:44px;background:var(--surface2);box-shadow:inset 0 1px 0 rgb(255 250 245 / .08)}
${P} .wk-hours span,${P} .mgrid .mh,${P} .wk-head .wd span{font:500 12px var(--sgf);color:var(--muted);font-variant-numeric:tabular-nums}
${P} .wk-head:has(>.wd:nth-child(7)){grid-template-columns:28px repeat(7,minmax(0,1fr))!important}
${P} .wk-cols:has(>:nth-child(7)){grid-template-columns:repeat(7,minmax(0,1fr))!important}
${P} .wk-head .wd{min-width:0}
${P} .mgrid .mc b.num,${P} .wk-head .wd b.num{font:600 15px var(--sgf)!important;letter-spacing:0!important}
${P} .mgrid .mc.today,${P} .wk-head .wd.today{background:var(--accent)!important;color:var(--accent-ink)!important;box-shadow:var(--sg-orange)}
${P} .mgrid .mc.today b,${P} .wk-head .wd.today b,${P} .wk-head .wd.today span{color:var(--accent-ink)!important}
${P} .mgrid .mc .dots i{background:var(--muted)}
${P} .mgrid .mc.today .dots i{background:var(--accent-ink)}
${P} .mgrid .mc .dots i.due{background:var(--accent)}
${P} .mgrid .mc{transition:transform .16s ${OUT}}
${P} .mgrid .mc:active{transform:scale(.92)}
${P} .wk .blk{background:var(--surface2)!important;border-left:3px solid var(--ink2);color:var(--ink)!important;font:600 12px/1.25 var(--sgf)}
${P} .wk .blk.k-meeting{border-left-color:var(--muted)}
${P} .wk .blk.due,${P} .wk .blk.k-task,${P} .wk .blk.k-reminder{border-left-color:var(--accent)}
${P} .nowline{background:var(--accent)}
${P} .tray-h b{font:600 15px var(--sgf)}
${P} .tray-h small{font:500 13px var(--sgf);color:var(--muted)}
${P} .tchip .tt{font:600 13px/1.3 var(--sgf)}
${P} .tchip small{font:500 12px var(--sgf);color:var(--muted)}

/* ---------------------------------------------------------------- toast */
${P} .toast{background:var(--sg-hi);color:var(--ink);border-radius:var(--r-md);font:600 13px/1.35 var(--sgf);box-shadow:inset 0 1px 0 rgb(255 250 245 / .12),inset 0 0 0 1px rgb(255 250 245 / .05),0 1px 2px rgb(0 0 0 / .5),0 16px 28px -12px rgb(0 0 0 / .8)}
${P} .toast button{color:var(--ink);background:var(--paper-2);border-radius:var(--r-pill)}


/* opening overlay */
${P} #sgx.dzx .signal-cv{position:absolute;inset:0;background:var(--bg)}
${P} #sgx.dzx .signal-ds{position:absolute;left:0;top:0;border-radius:50%;background:radial-gradient(circle at 50% 42%,#FF7A3C 0%,#FF5A1F 62%);transform:scale(0);will-change:transform}
${P} #sgx.dzx .signal-tx{position:absolute;color:#17110F}
${P} #sgx.dzx .sgh{margin:0}
${P} #sgx.dzx .sgl>i{color:#17110F;will-change:transform}
${P} #sgx.dzx .sgl.sg2>i{color:rgb(23 17 15 / .6)}
${P} #sgx.dzx .sgl>i{text-shadow:none}
/* the opening carries the date, not a greeting */
${P} #sgx .gr{display:none}
/* ---------------------------------------------------------------- stillness */
${P}[data-motion="off"] *{transition-duration:.01s!important}
@media (prefers-reduced-motion:reduce){${P} *{transition-duration:.01s!important}${P} .signal-ping{display:none}}
</style>`);
}
