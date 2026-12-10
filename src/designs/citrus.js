/* design: citrus
   A calm food-tracker grammar applied to the whole app. Warm paper, white cards, one orange.
   Today opens on a segmented arc (calories against the goal) with the figure inside it, a wide soft add bar, a row of round
   category icons, then entries as rows: round thumbnail, name and time, figure on the right. Other tabs: round category icons,
   a white feature card with three sub-figures, the same rows. Navigation is a dark bar flush with the bottom edge, icons only,
   with the add button as a raised orange square in its centre. One motion idea: things are dealt out block by block. */
{
const CT_N=11,CT_OUT='cubic-bezier(.2,.7,.2,1)';
const ctOn=()=>dzIs('citrus');
const ctA=(n,k,o)=>{try{return n&&n.animate(k,o)}catch(e){return null}};
const ctTx=n=>n?n.textContent.replace(/\s+/g,' ').trim():'';
const ctSvg=d=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const CT_BELL='<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>';
const CT_BOLT='<path d="M13.2 2.5 5 13.6h5.6L9.8 21.5 19 10.2h-5.9z"/>';
const CT_BOT='<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V4.5M9.5 13v1.5M14.5 13v1.5"/>';

/* the arc: n wedge blocks over `span` degrees, a grey base and an orange layer on top of each */
function ctArc(n){const span=200,cx=160,cy=160,r1=98,r2=144,sw=12,g=7,st=span/n*Math.PI/180;let base='',top='';
  for(let i=0;i<n;i++){const a=(-span/2+span*(i+.5)/n)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const pt=(x,r)=>`${(cx+x*c+r*s).toFixed(1)},${(cy+x*s-r*c).toFixed(1)}`,hw=r=>r*Math.tan(st/2)-g/2-sw/2;
    const p=`${pt(-hw(r1),r1)} ${pt(-hw(r2),r2)} ${pt(hw(r2),r2)} ${pt(hw(r1),r1)}`;
    base+=`<polygon class="citrus-b" points="${p}"/>`;top+=`<polygon class="citrus-o" points="${p}"/>`}
  return`<svg viewBox="0 0 320 196" aria-hidden="true">${base}${top}</svg>`}
function ctGauge(){const d=new Date();
  return`<button class="citrus-g" data-goto="health:food" aria-label="Calories today">${ctArc(CT_N)}<span class="citrus-gi"><span class="citrus-gk">${ctSvg(CT_BOLT)}</span><span class="citrus-gd">${d.getDate()} ${esc(d.toLocaleDateString('en-US',{month:'short'}))}</span><span class="citrus-gn"><b>0</b><i>kcal</i></span><span class="citrus-gg"></span></span></button>`}
function ctFill(g,f){if(!g)return;g.dataset.f=f;[...g.querySelectorAll('.citrus-o')].forEach((b,i)=>b.classList.toggle('on',i<f))}

/* a number that counts up to what it already says (same format, same width) */
function ctCount(el,ms,delay){if(!el||noMotion())return;const end=el.textContent,m=/^(-?[\d,]*\.?\d+)$/.exec(end.trim());if(!m)return;
  const v=parseFloat(m[1].replace(/,/g,'')),dec=(m[1].split('.')[1]||'').length,comma=m[1].includes(',');if(!isFinite(v)||v===0)return;
  const fmt=x=>{let s=x.toFixed(dec);if(comma)s=s.replace(/\B(?=(\d{3})+(?!\d))/g,',');return s};
  const t0=performance.now()+(delay||0);el.textContent=fmt(0);
  const step=t=>{if(!el.isConnected)return;const p=Math.max(0,Math.min(1,(t-t0)/ms)),e=1-Math.pow(1-p,3);el.textContent=p>=1?end:fmt(v*e);if(p<1)requestAnimationFrame(step)};
  requestAnimationFrame(step)}
function ctDeal(g,d0){if(!g||noMotion())return;
  [...g.querySelectorAll('.citrus-b')].forEach((b,i)=>ctA(b,[{opacity:0,transform:'scale(.7)'},{opacity:1,transform:'none'}],{duration:240,delay:d0+i*26,easing:CT_OUT,fill:'backwards'}));
  [...g.querySelectorAll('.citrus-o.on')].forEach((b,i)=>ctA(b,[{opacity:0},{opacity:1}],{duration:200,delay:d0+220+i*45,easing:'ease-out',fill:'backwards'}));
  ctCount(g.querySelector('.citrus-gn b'),520,d0+200)}

/* ---- Today, recomposed: gauge, three figures, add bar, round categories, what is due, the week ---- */
function ctToday(el){
  const hero=el.querySelector(':scope>.hero.h-today'),bento=el.querySelector(':scope>.sgbento'),g=el.querySelector('.citrus-g'),cap=el.querySelector(':scope>.sgcap');
  if(!bento||!cap)return;
  if(hero&&g){const leg=hero.querySelector('.ts-leg>button');if(leg){const bar=leg.querySelector('.tb i'),p=Math.max(0,parseFloat(bar&&bar.style.width)||0),v=ctTx(leg.querySelector('.tv b')),goal=ctTx(leg.querySelector('.tv small')).replace(/^\/\s*/,'');
      g.querySelector('.citrus-gn b').textContent=v||'0';g.querySelector('.citrus-gg').textContent=goal?`Goal ${goal} kcal`:'';
      ctFill(g,Math.min(CT_N,p>0?Math.max(1,Math.round(p/100*CT_N)):0));g.setAttribute('aria-label',`Calories today, ${v} of ${goal}`)}}
  const strip=n=>{n.classList.remove('sgt','s','pr','kc','big','wk');return n};
  let at=cap;const put=n=>{at.after(n);at=n};
  /* three small figures under the gauge */
  const trio=document.createElement('div');trio.className='citrus-trio';
  const pr=bento.querySelector('.sgt.pr'),act=[...bento.querySelectorAll('.sgt.s[data-goto="health:activity"]')];
  [pr,...act].filter(Boolean).forEach(n=>{strip(n).classList.add('citrus-st');trio.appendChild(n)});
  if(trio.children.length)put(trio);
  /* the wide add bar */
  const acts=bento.querySelector('.sgacts');if(acts){acts.classList.remove('sgacts','hero-actions');acts.classList.add('citrus-add');put(acts)}
  /* round categories: the quick-add row, plus the assistant */
  const cats=el.querySelector(':scope>.chips');
  if(cats){cats.classList.add('citrus-cats');if(!cats.querySelector('[data-jarvis]'))cats.insertAdjacentHTML('beforeend',`<button class="chip" data-jarvis aria-label="JARVIS"><span class="ico">${ctSvg(CT_BOT)}</span>Jarvis</button>`);put(cats)}
  /* next up, as a row */
  const nx=bento.querySelector('.sgt.nx'),pill=hero&&hero.querySelector('.ts-pill');
  if(nx&&pill){const b=document.createElement('button');b.className='citrus-nx';[...pill.attributes].forEach(a=>{if(a.name.startsWith('data-'))b.setAttribute(a.name,a.value)});
    const t=nx.querySelector('b'),sv=nx.querySelector('svg'),name=ctTx(t),when=ctTx(nx).replace(name,'').trim();
    b.innerHTML=`<span class="citrus-th">${sv?sv.outerHTML:''}</span><span class="citrus-tx"><b>${esc(name)}</b><small>Next up</small></span><span class="citrus-fg">${esc(when)}</span>`;put(b)}
  /* what is due */
  const rs=[...el.querySelectorAll(':scope>section.sec')].find(s=>s.querySelector('ul.rml'));if(rs){rs.classList.add('citrus-due');put(rs)}
  /* the week: one row card with three sub-figures beneath */
  const big=bento.querySelector('.sgt.big');
  if(big){const wk=document.createElement('div');wk.className='citrus-wk';strip(big).classList.add('citrus-wkb');
    const isWk=!!big.querySelector('.sgwk');big.insertAdjacentHTML('afterbegin',`<span class="citrus-th">${ic(isWk?'task':'health')}</span>`);wk.appendChild(big);
    const sub=document.createElement('div');sub.className='citrus-sub';
    [...bento.querySelectorAll('.sgt.s,.sgt.kc')].forEach(n=>{strip(n).classList.add('citrus-sf');sub.appendChild(n)});
    if(sub.children.length)wk.appendChild(sub);put(wk)}
  const bk=el.querySelector(':scope>.banner.bkb');if(bk)put(bk);
  bento.classList.add('citrus-off')}

DESIGNS.citrus={
  name:'Citrus',note:'Arc gauge, rows, a dark bar',chrome:'#F6F2EC',
  sw:['#F6F2EC','#FFFFFF','#F58B4C','#1E1A16'],
  scene(k){return dzScene(k,k==='today'?ctGauge():'')},
  enter(){try{const nav=document.querySelector('nav.tabs');
    if(nav&&!document.getElementById('citrusSearch'))nav.insertAdjacentHTML('beforeend',`<button type="button" id="citrusSearch" class="citrus-nb" aria-label="Search everything">${ic('search')}</button>`);
    setTimeout(()=>{try{moveInd(true)}catch(e){}},40)}catch(e){console.error(e)}},
  leave(){try{const b=document.getElementById('citrusSearch');if(b)b.remove();
    const wipe=()=>{try{document.querySelectorAll('[class*="citrus-"]').forEach(n=>{[...n.classList].forEach(c=>{if(c.indexOf('citrus-')===0)n.classList.remove(c)});if(!n.getAttribute('class'))n.removeAttribute('class')});document.querySelectorAll('[id^="citrus"]').forEach(n=>n.remove())}catch(e){}};
    wipe();setTimeout(wipe,0);setTimeout(wipe,120);setTimeout(()=>{try{moveInd(true)}catch(e){}},40)}catch(e){}},
  pane(k,el){try{if(k==='today')ctToday(el)}catch(e){console.error(e)}},
  sheet(el){try{el.classList.add('citrus-sh');
    /* the assistant is one tap from the + sheet on every tab */
    const q=el.querySelector('.ad-q');if(q&&!el.querySelector('.citrus-jv'))q.insertAdjacentHTML('afterend',`<button type="button" class="citrus-jv" data-jarvis><span class="citrus-th">${ctSvg(CT_BOT)}</span><span class="citrus-tx"><b>Ask Jarvis</b><small>Say it or type it</small></span>${ic('chev','i chev r')}</button>`)}catch(e){console.error(e)}},
  /* arriving on a tab: the page is dealt out row by row, the arc block by block */
  arrive(v,from,delay,light){const d0=delay||0;
    const kids=[...v.children].filter(n=>!n.matches('.sgscene:not([data-k="today"]),.sgcap,.citrus-off,.sgoff')&&n.offsetParent!==null&&n.getBoundingClientRect().top<innerHeight).slice(0,8);
    kids.forEach((n,i)=>{if(light&&n.matches('.sgscene'))return;ctA(n,[{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:300,delay:d0+i*38,easing:CT_OUT,fill:'backwards'})});
    if(!light)ctDeal(v.querySelector('.citrus-g'),d0+40);
    ctCount(v.querySelector('.hero .big.num'),480,d0+120);
    return true},
  /* the opening: the arc is dealt out on the bare page exactly where Today keeps it, fills to today's figure, and the page
     comes up around it */
  intro(el,api){const A=api.A,W=api.W,H=api.H,real=document.querySelector('#view .citrus-g'),rr=real&&real.getBoundingClientRect();
    const ok=rr&&rr.width>100&&rr.top>0&&rr.bottom<H,w=ok?rr.width:Math.min(320,W-48),x=ok?rr.left:(W-w)/2,y=ok?rr.top:H*.34,f=real?+real.dataset.f||0:4;
    el.innerHTML=`<div class="citrus-ix"></div><div class="citrus-ig" style="left:${x}px;top:${y}px;width:${w}px">${ctArc(CT_N)}<b class="citrus-iw">Life</b></div>`;el.style.background='transparent';
    const bg=el.firstChild,ig=el.lastChild,bs=[...ig.querySelectorAll('.citrus-b')],os=[...ig.querySelectorAll('.citrus-o')].slice(0,Math.max(1,f)),wm=ig.querySelector('.citrus-iw');
    bs.forEach((b,i)=>A(b,[{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'none'}],{duration:260,delay:80+i*38,easing:CT_OUT,fill:'both'}));
    A(wm,[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:320,delay:260,easing:CT_OUT,fill:'both'});
    os.forEach((b,i)=>A(b,[{opacity:0},{opacity:1}],{duration:200,delay:620+i*60,easing:'ease-out',fill:'both'}));
    const T=640+os.length*60+220;
    A(wm,[{opacity:1},{opacity:0}],{duration:160,delay:T-200,easing:'ease-in',fill:'forwards'});
    api.reveal(T);
    A(bg,[{opacity:1},{opacity:0}],{duration:320,delay:T,easing:'ease-out',fill:'forwards'});
    A(ig,[{opacity:1},{opacity:ok?1:0}],{duration:240,delay:T,fill:'forwards'});
    if(ok&&real){const n=real.querySelector('.citrus-gn b');setTimeout(()=>ctCount(n,480,0),T)}
    return T+340}
};

/* the top bar: one square button each side, the page name between them */
{const _h=header;header=function(){const h=_h.apply(this,arguments);if(!ctOn())return h;
  let due=0,hot=0;try{for(const e of db.entries){if((e.type==='task'||e.type==='reminder')&&!e.done&&e.due){const n=dayDiff(e.due);if(n<=0)due++;if(e.type==='reminder'&&(n<0||n===0&&lvOf(e)==='Urgent'))hot++}}}catch(x){}
  const d=new Date(),t=state.tab==='today'?'Today':TABS[state.tab].title;
  return h+`<div class="citrus-tt"><b>${esc(t)}</b><small>${esc(d.toLocaleDateString('en-US',{weekday:'short'}))} ${d.getDate()} ${esc(d.toLocaleDateString('en-US',{month:'short'}))}</small></div><button class="ib citrus-bell${hot?' hot':''}" data-goto="mind:reminder" aria-label="Reminders${due?`, ${due} due`:''}">${ctSvg(CT_BELL)}${due?`<span class="badge">${due}</span>`:''}</button>`}}
/* every sheet arrives the same way: up from the bottom edge */
{const _o=openSheet;openSheet=function(){try{if(ctOn()&&document.getElementById('wrap').hidden&&!FORCE_MODE)FORCE_MODE='m-bottom'}catch(e){}return _o.apply(this,arguments)}}
document.addEventListener('click',e=>{if(!ctOn()||!e.target.closest)return;
  if(e.target.closest('#citrusSearch')){e.preventDefault();try{lastTrigger=null}catch(x){}openSearch();return}
  const c=e.target.closest('.chk');if(c&&!noMotion()){const i=c.querySelector('i');ctA(i,[{transform:'scale(.72)'},{transform:'none'}],{duration:220,easing:CT_OUT})}
  const s=e.target.closest('.seg2 button,.lvpick button,.cal-f button');if(s&&!noMotion())ctA(s,[{transform:'scale(.94)'},{transform:'none'}],{duration:200,easing:CT_OUT})});
/* the assistant opened from inside a sheet: the sheet steps aside first */
window.addEventListener('click',e=>{if(!ctOn()||!e.target.closest)return;if(e.target.closest('.sheet [data-jarvis]')){try{closeSheet()}catch(x){}}},true);

const S=dzSel('citrus')+'[data-design]',SP=S+'[data-lay="port"]';
const CARD='0 0 0 1px rgb(60 40 20 / .05),0 1px 1px rgb(60 40 20 / .04),0 10px 22px -14px rgb(60 40 20 / .22)';
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-citrus">
@import url("https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600&display=swap");
${S}{
  --bg:#F6F2EC; --surface:#FFFFFF; --surface2:#F1ECE4; --line:rgb(60 40 20 / .10); --ink:#1E1A16; --ink2:#4A433B; --muted:#6E665C;
  --accent:#B4470F; --accent-ink:#FFFFFF;
  --paper:#FFFFFF; --paper-ink:#1E1A16; --paper-sub:#6E665C; --paper-2:#F1ECE4; --paper-line:rgb(60 40 20 / .10);
  --ptile:#F6F2EC; --ptile-ink:#1E1A16; --ptile-sub:#6E665C;
  --sage:#FFFFFF; --sage-ink:#1E1A16; --sage-soft:#F1ECE4;
  --bar:#1E1A16; --bar-ink:#A59C90; --late:#C7301A; --soon:#8A5600; --good:#1F6F40;
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:#FFFFFF; --pf2:#FFFFFF; --pin:#F1ECE4; --pin2:#F1ECE4; --pedge:transparent; --pedge2:transparent;
  --sh0:#F6F2EC; --sh1:#F6F2EC; --sh2:#F6F2EC; --sh3:#F6F2EC;
  --sgf:'Outfit',ui-rounded,'SF Pro Rounded',-apple-system,BlinkMacSystemFont,system-ui,'Segoe UI',Roboto,sans-serif;
  --serif:var(--sgf); --ui:var(--sgf); --mono:var(--sgf); --dot:var(--sgf);
  --ct-o:#F58B4C; --ct-oi:#2B1506; --ct-p:#FCE8D9; --ct-soft:#ECE6DD; --ct-red:#C7301A; --ct-redbg:#FDE9E3; --ct-amb:#8A5600; --ct-ambbg:#FBEACB;
  --ct-card:${CARD}; --ct-out:${CT_OUT};
  color-scheme:light;
}
${S},${S} body{background:#F6F2EC!important}
${S} body::before{display:none!important}
${S} body{letter-spacing:0;font-variant-numeric:tabular-nums}
${S} #sgx.dzx{background:transparent}

/* ================= type: 12 / 14 / 16 / 18 / 28 / 40, weights 400 500 600 ================= */
${S} h2,${S} #view h2,${S} #top h2{font:600 18px/24px var(--sgf)!important;letter-spacing:-.005em;color:#1E1A16}
${S} h2 em,${S} h3 em{font-style:normal;color:inherit;font-weight:inherit}
${S} h3,${S} #sheetBody h3{font:600 17px/24px var(--sgf);letter-spacing:0}
${S} :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.dl .cd-l span,.dl .cd-l small){font-weight:600!important;letter-spacing:-.01em!important;font-variant-numeric:tabular-nums}
${S} .rt,${S} ul.rml>li.rmd .rt{font:500 16px/20px var(--sgf);color:#1E1A16}
${S} #view .cap,${S} .sheet .cap,${S} #view th,${S} .jw-h,${S} .goal{font:500 13px/16px var(--sgf)!important;color:#6E665C}
${S} #view small,${S} .sheet small{opacity:1}

/* ================= top bar ================= */
${S} #top{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:12px;margin:0 -16px;padding:8px 16px;border-radius:0;background:#F6F2EC!important;box-shadow:none}
${S}.sg-over #top{box-shadow:inset 0 -1px 0 rgb(60 40 20 / .08)}
${S}.sg-over body::after{background:#F6F2EC}
${S} #top>.av,${S} #top>.hello{display:none!important}
${SP} #top>.jvb,${SP} #top>#searchBtn{display:none!important}
${S} #top>#setBtn{grid-column:1;grid-row:1}
${S} #top>#setBtn .badge{display:none}
${S} #top>.citrus-tt{grid-column:2;grid-row:1;display:grid;justify-items:center;min-width:0}
${S} .citrus-tt b{font:600 17px/22px var(--sgf);color:#1E1A16}
${S} .citrus-tt small{font:400 13px/16px var(--sgf);color:#6E665C}
${S} #top>.citrus-bell{grid-column:3;grid-row:1}
${S} .ib,${S}:not(.sg-over) #top .ib{width:44px;height:44px;border:0;border-radius:16px;background:#FFFFFF;color:#1E1A16;box-shadow:var(--ct-card)!important;transition:transform .12s var(--ct-out)}
${S} .ib svg{width:20px;height:20px}
${S} .ib:active{transform:scale(.94)}
${S} .badge,${S}:not(.sg-over) #top .badge{top:-4px;right:-4px;min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:#1E1A16;color:#FFFFFF;font:600 11px/20px var(--sgf);box-shadow:0 0 0 2px #F6F2EC;display:block;text-align:center}
${S} #top .citrus-bell.hot .badge{background:#C7301A!important}
${S} .citrus-bell.hot{color:#C7301A}
${S}:not([data-lay="port"]) #top{grid-template-columns:44px minmax(0,1fr) 44px 44px 44px}
${S}:not([data-lay="port"]) #top>.jvb{grid-column:3;grid-row:1}${S}:not([data-lay="port"]) #top>#searchBtn{grid-column:4;grid-row:1}${S}:not([data-lay="port"]) #top>.citrus-bell{grid-column:5}

/* ================= the gauge ================= */
${S} .sgscene.dz{height:auto!important;margin:0!important;background:none!important;overflow:visible;contain:none;border-radius:0!important}
${S} .sgscene.dz:not([data-k="today"]){height:110px!important;margin:0 0 -110px!important;visibility:hidden;pointer-events:none}
${S} .sgscene.dz .sghd,${S} .sgcap{display:none!important}
${S} .citrus-g{display:block;position:relative;width:min(320px,100%);margin:8px auto 0;aspect-ratio:320/196;border-radius:28px;transition:transform .16s var(--ct-out)}
${S} .citrus-g:active{transform:scale(.98)}
${S} .citrus-g svg,${S} .citrus-ig svg{display:block;width:100%;height:100%;overflow:visible}
${S} .citrus-b{fill:#E6DDD0;stroke:#E6DDD0;stroke-width:12;stroke-linejoin:round;transform-box:fill-box;transform-origin:center}
${S} .citrus-o{fill:#F58B4C;stroke:#F58B4C;stroke-width:12;stroke-linejoin:round;opacity:0}
${S} .citrus-o.on{opacity:1}
${S} .citrus-gi{position:absolute;left:0;right:0;top:40%;display:grid;justify-items:center}
${S} .citrus-gk{width:20px;height:20px;color:#F58B4C}
${S} .citrus-gk svg{width:20px;height:20px;display:block;fill:currentColor;stroke:none}
${S} .citrus-gd{margin-top:4px;font:400 13px/16px var(--sgf);color:#6E665C}
${S} .citrus-gn{display:flex;align-items:baseline;gap:6px;color:#1E1A16}
${S} .citrus-gn b{font:600 40px/44px var(--sgf);letter-spacing:-.02em;font-variant-numeric:tabular-nums}
${S} .citrus-gn i{font:500 18px/24px var(--sgf);font-style:normal}
${S} .citrus-gg{font:500 14px/20px var(--sgf);color:#B4470F}

/* three figures */
${S} .citrus-trio{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:16px}
${S} .citrus-st{position:relative;display:grid;align-content:start;gap:2px;min-height:76px;padding:12px;border-radius:16px;background:#FFFFFF;color:#1E1A16;text-align:left;box-shadow:var(--ct-card);transition:transform .12s var(--ct-out)}
${S} .citrus-st:active,${S} .citrus-sf:active,${S} .citrus-wkb:active,${S} .citrus-nx:active,${S} .citrus-jv:active{transform:scale(.97)}
${S} .citrus-st .l{order:-1;font:500 13px/16px var(--sgf);color:#6E665C;white-space:nowrap}
${S} .citrus-st .n{font:600 20px/28px var(--sgf);letter-spacing:-.01em;white-space:nowrap}
${S} .citrus-st .n small{margin-left:4px;font:400 13px/16px var(--sgf);color:#6E665C}
${S} .citrus-st .ic{position:absolute;right:12px;top:12px;width:16px;height:16px;color:#A0968A}
${S} .citrus-st .ic svg{width:16px;height:16px;display:block}
/* every meter in this design is a row of blocks */
${S} .sgbar,${S} .dl-bar{display:block;height:6px;border-radius:0;background:#E6DDD0;overflow:hidden;
  -webkit-mask:repeating-linear-gradient(90deg,#000 0 calc(12.5% - 3px),transparent calc(12.5% - 3px) 12.5%);mask:repeating-linear-gradient(90deg,#000 0 calc(12.5% - 3px),transparent calc(12.5% - 3px) 12.5%)}
${S} .sgbar i{display:block;height:100%;border-radius:0;background:#F58B4C;transform-origin:left}
${S} .dl-bar i{background:#1E1A16!important;border-radius:0}
${S} .citrus-st .sgbar{margin-top:6px}

/* the wide soft add bar */
${S} .citrus-add{display:block;margin:12px 0 0}
${S} .citrus-add>:not(#fab2){display:none!important}
${S} .citrus-add #fab2{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:52px;border-radius:16px;background:#ECE6DD!important;color:#1E1A16!important;font:500 15px/20px var(--sgf);box-shadow:none!important;transition:transform .12s var(--ct-out),background-color .12s}
${S} .citrus-add #fab2 svg{width:18px;height:18px}
${S} .citrus-add #fab2:active{transform:scale(.98);background:#E2DACE!important}

/* round categories */
${S} #view .pane>.chips{display:flex!important;gap:0;margin:16px -16px 0;padding:4px 16px 8px 9px!important;scroll-padding-left:9px;overflow-x:auto;-webkit-mask:none;mask:none;scroll-snap-type:x proximity}
${S} #view .pane>.chips .chip{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:8px;width:70px;height:auto;min-height:84px;padding:0;border:0;border-radius:16px;background:none!important;box-shadow:none!important;font:500 12px/16px var(--sgf);color:#4A433B!important;white-space:nowrap;scroll-snap-align:start;transition:none}
${S} #view .pane>.chips .chip .ico{width:56px;height:56px;border-radius:50%;background:#FFFFFF;color:#1E1A16;box-shadow:var(--ct-card);display:grid;place-items:center;transition:transform .14s var(--ct-out)}
${S} #view .pane>.chips .chip .ico::before,${S} #view .pane>.chips .chip .ico::after{display:none}
${S} #view .pane>.chips .chip .ico svg{width:22px;height:22px}
${S} #view .pane>.chips .chip:active{transform:none}
${S} #view .pane>.chips .chip:active .ico{transform:scale(.92)}
${S} #view .pane>.chips .chip.on{color:#1E1A16!important;font-weight:600}
${S} #view .pane>.chips .chip.on .ico{background:#F58B4C;color:#2B1506;box-shadow:inset 0 1px 0 rgb(255 255 255 / .28),0 1px 1px rgb(60 40 20 / .08),0 10px 18px -12px rgb(60 40 20 / .4)}

/* rows built for Today */
${S} .citrus-off{display:none!important}
${S} .citrus-nx,${S} .citrus-jv{display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;gap:12px;width:100%;min-height:68px;margin-top:16px;padding:12px 16px 12px 12px;border-radius:22px;background:#FFFFFF;color:#1E1A16;text-align:left;box-shadow:var(--ct-card);transition:transform .12s var(--ct-out)}
${S} .citrus-th{width:44px;height:44px;border-radius:50%;background:#FCE8D9;color:#8E3A0C;display:grid;place-items:center;flex:none}
${S} .citrus-th svg{width:20px;height:20px}
${S} .citrus-tx{display:grid;min-width:0}
${S} .citrus-tx b{font:500 16px/20px var(--sgf);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .citrus-tx small{font:400 13px/16px var(--sgf);color:#6E665C}
${S} .citrus-fg{font:600 18px/24px var(--sgf);letter-spacing:-.01em;white-space:nowrap}
${S} .citrus-wk{margin-top:24px;padding:4px;border-radius:22px;background:#FFFFFF;box-shadow:var(--ct-card)}
${S} .citrus-wkb{display:block;width:100%;padding:8px 12px 12px 8px;border-radius:16px;text-align:left;color:#1E1A16;transition:transform .12s var(--ct-out)}
${S} .citrus-wkb{display:grid;grid-template-columns:44px minmax(0,1fr);column-gap:12px;align-items:center}
${S} .citrus-wkb .sgin{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto auto;column-gap:12px;align-items:center;min-width:0}
${S} .citrus-wkb .l{grid-area:1/1;font:500 16px/20px var(--sgf);color:#1E1A16}
${S} .citrus-wkb .v{grid-area:2/1;font:400 13px/16px var(--sgf);color:#6E665C;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:none;margin:0}
${S} .citrus-wkb .n{grid-area:1/2/3/3;font:600 28px/32px var(--sgf);letter-spacing:-.02em;text-align:right}
${S} .citrus-wkb .sgring{grid-area:3/1/4/3;width:44px;height:44px;margin-top:8px}
${S} .citrus-wkb .sgring circle{fill:none;stroke:#E6DDD0;stroke-width:6}
${S} .citrus-wkb .sgring .a{stroke:#F58B4C;stroke-linecap:round}
${S} .citrus-wkb .sgwk{grid-area:3/1/4/3;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;height:auto;margin-top:12px;width:100%}
${S} .citrus-wkb .sgwk .d{position:relative;display:block;height:44px;border-radius:8px;background:#F1ECE4;overflow:hidden}
${S} .citrus-wkb .sgwk .bar{position:absolute;left:0;right:0;bottom:0;max-height:100%;min-height:0;border-radius:0;background:#F6C7A6;transform:scaleY(1.45);transform-origin:bottom}
${S} .citrus-wkb .sgwk .d.on .bar{background:#F58B4C}
${S} .citrus-wkb .sgwk .lb{position:absolute;left:0;right:0;top:4px;text-align:center;font:500 12px/16px var(--sgf);color:#4A433B}
${S} .citrus-wkb .sgwk .d.on .lb{color:#1E1A16;font-weight:600}
${S} .citrus-sub{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin-top:4px}
${S} .citrus-sf{position:relative;display:grid;align-content:center;gap:2px;min-height:56px;padding:8px 12px;border-radius:16px;background:#F6F2EC;color:#1E1A16;text-align:left;transition:transform .12s var(--ct-out)}
${S} .citrus-sf .l{order:-1;font:400 12px/16px var(--sgf);color:#6E665C;white-space:nowrap}
${S} .citrus-sf .n{font:600 16px/20px var(--sgf);white-space:nowrap}
${S} .citrus-sf .ic,${S} .citrus-sf .sgbar{display:none}
${S} .citrus-due{margin-top:24px}

/* ================= sections, cards ================= */
${S} #view .sec{margin-top:28px}
${S} #view .sec-h{min-height:44px;margin-bottom:8px;padding:0}
${S} #view :is(.card-s,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat){background:#FFFFFF;border:0!important;border-radius:22px!important;box-shadow:var(--ct-card)!important}
${S} #view .card-s :is(.card-s,.habit,.tile,.stat,.ts-tile,.hstat,.tchip,.empty,.tcard){box-shadow:none!important;background:#F6F2EC;border-radius:16px!important}
${S} .link{min-height:44px;padding:0 12px;border-radius:16px;background:transparent!important;box-shadow:none!important;border:0;color:#B4470F;font:500 14px/20px var(--sgf);transition:background-color .12s}
${S} .link:active{background:#ECE6DD!important}
${S} .jbar>em{background:rgb(180 71 15 / .16);box-shadow:inset 0 0 0 1.5px rgb(180 71 15 / .6)}
${S} .link svg{width:16px;height:16px}
${S} .mot{margin-top:16px;padding:12px 16px 12px 12px;gap:12px;min-height:68px}
${S} .mot .mi{width:44px;height:44px;border-radius:50%;background:#FCE8D9;color:#8E3A0C}
${S} .mot b{font:500 16px/20px var(--sgf)}${S} .mot small{font:400 13px/16px var(--sgf);color:#6E665C}
${S} .banner{margin-top:16px;padding:12px 12px 12px 16px;font:400 14px/20px var(--sgf);color:#4A433B}
${S} .banner button{min-height:44px;border-radius:16px;background:#ECE6DD;color:#1E1A16;font:500 14px/20px var(--sgf)}
${S} #sampleBar{margin:0 0 8px}
${S} .sprig{color:#6E665C}
${S} .glet{color:#B4470F!important}
${S} .ico{background:#F1ECE4;color:#1E1A16}
${S} .tip{background:#1E1A16;color:#FFFFFF}
${S} #view .habit .hring{background:radial-gradient(closest-side,#fff 80%,transparent 81% 100%),conic-gradient(#F58B4C var(--p),#E6DDD0 0)}

/* ================= rows: one white card each, round thumbnail, figure on the right ================= */
${S} #view ul.list,${S} #view ul.list.card-s,${S} #view ul.list.rml{display:grid;gap:8px;padding:0!important;background:none!important;box-shadow:none!important;border-radius:0!important}
${S} #view ul.list>li.row{min-height:68px;gap:12px;padding:12px 8px 12px 12px;border:0!important;border-radius:22px;background:#FFFFFF!important;box-shadow:var(--ct-card)!important}
${S} #view ul.list>li.row::after{display:none}
${S} #view ul.list>li.row>.ico,${S} #view ul.list>li.row>.rm-b{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;flex:none;background:#F1ECE4!important;color:#1E1A16!important;box-shadow:none!important;animation:none!important}
${S} #view ul.list>li.row>.ico::before,${S} #view ul.list>li.row>.ico::after{display:none}
${S} #view ul.list>li.row>.ico svg,${S} #view ul.list>li.row>.rm-b svg{width:20px;height:20px}
${S} #view ul.list>li.row .rowbtn{padding-block:4px;gap:2px;min-height:44px;justify-content:center}
${S} #view ul.list>li.row .meta,${S} #view ul.list>li.row .rm-m,${S} #view ul.list>li.row .rm-m>span{font:400 13px/16px var(--sgf);color:#6E665C}
${S} #view ul.list>li.row>.meta{font:600 15px/20px var(--sgf);color:#1E1A16;padding-right:8px;white-space:nowrap}
${S} #view ul.list>li.row>.meta.soon{color:#8A5600}
${S} #view ul.list>li.row>.meta.late{color:#C7301A}
${S} #view ul.list>li.row .rm-m{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
${S} .chk{width:44px;height:44px;margin:0}
${S} .chk i{width:28px;height:28px;border-radius:8px;border:1.5px solid rgb(30 26 22 / .32);background:#FFFFFF;transition:none}
${S} .chk svg{stroke:#2B1506;stroke-width:2.6}
${S} .chk.on i{background:#F58B4C;border-color:#F58B4C}
${S} .chk:active i{background:#FCE8D9;border-color:#F58B4C}
${S} #view ul.list>li.row.done{box-shadow:0 0 0 1px rgb(60 40 20 / .06)!important;background:#FAF7F2!important}
${S} #view ul.list>li.row.done .rt{color:#6E665C;opacity:1}
/* ---- urgency. Low and Normal are quiet, High is marked, Urgent and overdue are the loudest thing on the screen ---- */
${S} .lv-Urgent{--imp:#C7301A}${S} .lv-High{--imp:#8A5600}${S} .lv-Low{--imp:#6E665C}${S} .lv-Normal{--imp:#6E665C}
${S} #view ul.list>li.row.lv-Low .rt{color:#4A433B;font-weight:400;opacity:1}
${S} #view ul.list>li.row.lv-Low>.rm-b{color:#6E665C!important;background:#F6F2EC!important}
${S} #view ul.list>li.row.lv-High>.rm-b{background:#FBEACB!important;color:#8A5600!important}
${S} #view ul.list>li.row.lv-High .rt{font-weight:600}
${S} #view ul.list>li.row .lvt{display:inline-flex;align-items:center;gap:4px;margin:0;padding:0;background:none;font:600 13px/16px var(--sgf)!important;color:var(--imp)!important;letter-spacing:0}
${S} #view ul.list>li.row.lv-High .lvt{height:20px;padding:0 8px;border-radius:8px;background:#FBEACB!important;color:#6F4500!important}
${S} #view ul.list>li.row.lv-Urgent,${S} #view ul.list>li.row:has(.late){background:#FDE9E3!important;box-shadow:inset 0 0 0 1.5px rgb(199 48 26 / .5),0 10px 22px -14px rgb(140 30 10 / .35)!important}
${S} #view ul.list>li.row.lv-Urgent>.rm-b,${S} #view ul.list>li.row:has(.late)>.rm-b{background:#C7301A!important;color:#FFFFFF!important}
${S} #view ul.list>li.row.lv-Urgent .rt,${S} #view ul.list>li.row:has(.late) .rt{color:#7E1B0C;font-weight:600}
${S} #view ul.list>li.row.lv-Urgent .lvt,${S} #view ul.list>li.row .rm-m>.late,${S} #view ul.list>li.row>.meta.late{display:inline-flex;align-items:center;height:20px;padding:0 8px;border-radius:8px;background:#C7301A!important;color:#FFFFFF!important;font:600 12px/20px var(--sgf)!important}
${S} #view ul.list>li.row.lv-Urgent .rm-m>span:not(.late),${S} #view ul.list>li.row:has(.late) .rm-m>span:not(.late){color:#7E1B0C}
${S} #view ul.list>li.row.lv-Urgent .chk i,${S} #view ul.list>li.row:has(.late) .chk i{border-color:rgb(199 48 26 / .6)}
${S} #view ul.list>li.row.lv-Urgent .lvb i,${S} #view ul.list>li.row.lv-High .lvb i{background:currentColor}
${S} #view ul.list>li.row>.meta.late{margin-right:8px}

/* ================= the feature card on the other tabs ================= */
${S} .hero,${S} .hero[class*=" h-"],${S} .journ-hero{margin-top:8px;padding:20px;border-radius:22px!important;background:#FFFFFF!important;color:#1E1A16!important;box-shadow:var(--ct-card)!important;--late:#C7301A;overflow:hidden}
${S} .hero::before,${S} .hero::after,${S} .hero>svg,${S} .hero .a3d,${S} .hero .hph,${S} .hero .hero-art{display:none!important}
${S} .hero .cap{color:#6E665C!important}
${S} .hero .cap em{font-style:normal;color:inherit}
${S} .hero .big{margin:4px 0 0;font:600 40px/44px var(--sgf)!important;letter-spacing:-.02em!important;color:#1E1A16}
${S} .hero .lead{margin-top:4px;font:400 15px/20px var(--sgf);font-style:normal;color:#4A433B}
${S} .hero .lead b{font-weight:600;color:#1E1A16}
${S} .hero .hero-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:16px -8px 0}
${S} .hero .hero-stats>div{padding:8px 12px;border-radius:16px;background:#F6F2EC;min-width:0}
${S} .hero .hero-stats .cap{font:400 12px/16px var(--sgf)!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .hero .hero-stats b{margin-top:2px;font:600 16px/20px var(--sgf)!important;color:#1E1A16;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .hero .hero-actions{display:flex;gap:8px;margin:12px -8px -8px}
${S} .hero .pill{flex:1;min-width:0;height:48px;padding:0 12px;border-radius:16px;font:500 15px/20px var(--sgf);gap:8px;box-shadow:none!important;transition:transform .12s var(--ct-out)}
${S} .hero .pill:active{transform:scale(.97)}
${S} .hero .pill.light,${S} .hero[class*=" h-"]:not(.h-today) .pill.light{background:#1E1A16!important;color:#FFFFFF!important}
${S} .hero .pill.light *{color:#FFFFFF!important}
${S} .hero .pill.glassy{background:#ECE6DD!important;color:#1E1A16!important}
${S} .hero .pill svg{width:18px;height:18px;flex:none}

/* ================= controls ================= */
${S} .chip{height:44px;padding:0 16px 0 8px;border:0;border-radius:16px;background:#ECE6DD!important;color:#1E1A16;box-shadow:none!important;font:500 14px/20px var(--sgf);transition:transform .12s var(--ct-out)}
${S} .chip:active{transform:scale(.96)}
${S} .chip:not(:has(.ico)){padding:0 16px}
${S} .chip .ico{width:28px;height:28px;border-radius:50%;background:#FFFFFF;color:#1E1A16}
${S} .chip.on,${S} .chip[aria-pressed="true"],${S} .jg-chips .chip[aria-pressed="true"]{background:#1E1A16!important;color:#FFFFFF!important}
${S} .chip.on .ico{background:#3A332C;color:#FFFFFF}
${S} #view .card-s .chip:not(.on):not([aria-pressed="true"]),${S} .sheet .chip:not(.on):not([aria-pressed="true"]){background:#F1ECE4!important}
${S} .seg2{gap:4px;padding:4px;border-radius:16px;background:#ECE6DD;box-shadow:none}
${S} #view .card-s .seg2,${S} .sheet .seg2{background:#F1ECE4}
${S} .seg2 button{height:44px;border-radius:12px;font:500 14px/20px var(--sgf);color:#4A433B;transition:none}
${S} .seg2 button[aria-pressed="true"]{background:#1E1A16;color:#FFFFFF;box-shadow:none}
${S} .primary{height:56px;border-radius:16px;background:#1E1A16;color:#FFFFFF;font:600 16px/20px var(--sgf);box-shadow:none;transition:transform .12s var(--ct-out)}
${S} .secondary{min-height:48px;border-radius:16px;background:#ECE6DD;color:#1E1A16;font:500 15px/20px var(--sgf);box-shadow:none;border:0;transition:transform .12s var(--ct-out)}
${S} #view .card-s .secondary{background:#F1ECE4;box-shadow:none}
${S} .primary:active,${S} .secondary:active,${S} .danger:active{transform:scale(.97)}
${S} :is(.primary,.secondary,.pill,.link):disabled,${S} .jg-row .primary:disabled{background:#ECE6DD!important;color:#6E665C!important;box-shadow:none!important}
${S} input,${S} textarea,${S} select{background:#F1ECE4;color:#1E1A16;border:0;border-radius:16px;box-shadow:none;font-family:var(--sgf)}
${S} select{background-color:#F1ECE4!important;box-shadow:none!important}
${S} #view .card-s :is(input,textarea,select){background:#F1ECE4;background-color:#F1ECE4!important}
${S} input:focus,${S} textarea:focus,${S} select:focus{box-shadow:inset 0 0 0 2px #1E1A16;outline:0}
${S} input::placeholder,${S} textarea::placeholder{color:#6E665C;opacity:1}
${S} .fld>span,${S} .fld legend{font:500 13px/16px var(--sgf);letter-spacing:0;text-transform:none;color:#6E665C;padding-left:4px}
${S} .sel-btn{border-radius:16px;background:#F1ECE4;box-shadow:none;border:0}
${S} .cal-f button{min-height:44px;border-radius:16px;background:#FFFFFF;box-shadow:var(--ct-card);font:500 14px/20px var(--sgf)}
${S} .cal-f button[aria-pressed="false"]{background:#ECE6DD;box-shadow:none;color:#5E564D}
${S} .wk-nav{width:44px;height:44px;border-radius:16px;background:#F1ECE4}
${S} .hicog button[aria-pressed="true"]{background:#F58B4C;color:#2B1506}
${S} .ilq{position:relative;height:36px;border-radius:12px;background:#F1ECE4;color:#1E1A16;font-weight:600;box-shadow:none}
${S} .ilq::after{content:"";position:absolute;inset:-5px -2px}
${S} .cw-more{min-height:44px}
${S} .cw-b{background:rgb(60 40 20 / .08)!important}
${S} .dl{padding:16px}
${S} .dl .dl-t{font:500 15px/20px var(--sgf)}${S} .dl .dl-s{font:400 13px/16px var(--sgf);color:#6E665C}

/* ================= sheets ================= */
${S} .wrap .scrim{background:rgb(30 20 10 / .38);-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
${S} .sheet{background:#FFFFFF;border-radius:28px 28px 0 0;padding:8px 16px calc(24px + env(safe-area-inset-bottom,0px));box-shadow:0 -1px 0 rgb(255 255 255 / .8),0 -16px 40px -20px rgb(40 26 12 / .4);--surface2:#F6F2EC;
  transition:transform .34s var(--ct-out),opacity .2s ease}
${S} .sheet.m-bottom{transform:translateY(64px);opacity:0}
${S} .wrap.open .sheet.m-bottom{transform:none;opacity:1}
${S} .wrap.closing .sheet{transition:transform .22s cubic-bezier(.4,0,1,1),opacity .18s ease}
${S} #sheetBody>*{transition:opacity .24s ease,transform .3s var(--ct-out)}
${S} .wrap:not(.open) #sheetBody>*{opacity:0;transform:translateY(12px)}
${S} .grab{width:36px;height:4px;margin:0 auto 4px;border-radius:999px;background:rgb(60 40 20 / .18)}
${S} .sh-h{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:8px;min-height:52px;margin-bottom:12px}
${S} .sh-h .lhs{grid-column:2;text-align:center;min-width:0}
${S} .sh-h .x{grid-column:3;grid-row:1}
${S} .sh-h>:not(.lhs):not(.x){grid-column:1;grid-row:1}
${S} .x{width:44px;height:44px;border-radius:16px;background:#F1ECE4;color:#1E1A16;box-shadow:none;transition:transform .12s var(--ct-out)}
${S} .x:active{transform:scale(.94)}
${S} .sheet .set-grp{margin:20px 4px 8px;font:500 13px/16px var(--sgf);color:#6E665C}
${S} .sheet .navrow,${S} .sheet .set-grp+.navrow,${S} .sheet .navrow:has(+.set-grp),${S} .sheet .navrow:last-child{min-height:64px;margin:0 0 4px;padding:8px 12px 8px 8px;border-radius:16px!important;background:#F6F2EC;box-shadow:none!important;transition:transform .12s var(--ct-out)}
${S} .sheet .navrow:active{background:#ECE6DD;transform:scale(.98)}
${S} .sheet .navrow .ico{width:44px;height:44px;border-radius:50%;background:#FFFFFF;color:#1E1A16}
${S} .sheet .navrow .ico svg{width:20px;height:20px}
${S} .sheet .navrow .t{font:500 16px/20px var(--sgf)}
${S} .sheet .navrow .t small{font:400 13px/16px var(--sgf);color:#6E665C}
${S} .dzr,${S} .dzo{border-radius:16px;background:#F6F2EC;box-shadow:none}
${S} .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 2px #1E1A16}
${S} .dzc{color:#B4470F}
${S} .dzn b,${S} .dzo b{font:500 16px/20px var(--sgf)}${S} .dzn small,${S} .dzo small{font:400 13px/16px var(--sgf)}
${S} #tryNext{background:#1E1A16!important;color:#FFFFFF!important;font-weight:600!important;border-radius:16px!important}
${S} .sheet .ghost,${S} .sheet [data-introplay]{height:48px;border-radius:16px;background:#ECE6DD;color:#1E1A16;box-shadow:none;font:500 15px/20px var(--sgf)}
${S} .sheet .sh-actions{gap:8px}
/* the + sheet: round icons first, the soft bar, then blocks by area */
${S} .ad-cap,${S} .ad-h{margin:16px 4px 8px;font:500 13px/16px var(--sgf);color:#6E665C;letter-spacing:0;text-transform:none}
${S} .ad-h i{display:none}
${S} .ad-top{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px 0}
${S} .ad-big{display:flex;flex-direction:column;align-items:center;gap:8px;min-height:88px;padding:4px 0;border-radius:16px;background:none;box-shadow:none;font:500 13px/16px var(--sgf);color:#1E1A16}
${S} .ad-big .ad-i{width:56px;height:56px;border-radius:50%;background:#F6F2EC;color:#1E1A16;box-shadow:none;display:grid;place-items:center;transition:transform .14s var(--ct-out)}
${S} .ad-big .ad-i svg{width:22px;height:22px}
${S} .ad-big:active{box-shadow:none;transform:none}
${S} .ad-big:active .ad-i{transform:scale(.92);background:#FCE8D9}
${S} .ad-big:first-child .ad-i{background:#F58B4C;color:#2B1506}
${S} .ad-q{margin-top:8px}
${S} .qbar{min-height:56px;padding:0 6px 0 16px;border-radius:16px;background:#ECE6DD;box-shadow:none}
${S} .qbar input{background:transparent;box-shadow:none!important;border-radius:0}
${S} .qbar button{min-width:44px;min-height:44px;border-radius:12px;background:#1E1A16;color:#FFFFFF}
${S} .qbi{color:#B4470F}
${S} .ad-row{gap:8px}
${S} .ad-pill{min-height:48px;padding:0 16px 0 8px;gap:8px;border-radius:16px;background:#F6F2EC;box-shadow:none;font:500 14px/20px var(--sgf);color:#1E1A16;transition:transform .12s var(--ct-out)}
${S} .ad-pill .ad-i{width:32px;height:32px;border-radius:50%;background:#FFFFFF;color:#1E1A16;box-shadow:none}
${S} .ad-pill:active{transform:scale(.96);background:#ECE6DD;box-shadow:none}
${S} .citrus-jv{margin-top:8px;background:#F6F2EC;box-shadow:none;border-radius:16px;min-height:64px;padding:8px 12px 8px 8px}
${S} .citrus-jv .citrus-th{background:#FFFFFF;color:#1E1A16}
${S} .citrus-jv svg.chev{width:18px;height:18px;color:#6E665C}
/* the importance picker: four blocks, the chosen one filled */
${S} .lvpick{gap:4px;padding:4px;border-radius:16px;background:#F1ECE4}
${S} .lvpick button{min-height:56px;border-radius:12px;background:transparent;box-shadow:none;border:0;color:#4A433B;font:500 13px/16px var(--sgf)}
${S} .lvpick .sw-Low{--lc:#6E665C}${S} .lvpick .sw-High{--lc:#8A5600}${S} .lvpick .sw-Urgent{--lc:#C7301A}
${S} .lvpick button[aria-pressed="true"]{background:#1E1A16;color:#FFFFFF;--lc:#FFFFFF}
${S} .lvpick .sw-High[aria-pressed="true"]{background:#FBEACB;color:#6F4500;--lc:#8A5600;box-shadow:inset 0 0 0 1.5px #C98A1A}
${S} .lvpick .sw-Urgent[aria-pressed="true"]{background:#C7301A;color:#FFFFFF;--lc:#FFFFFF}
/* caffeine */
${S} .caf-gh{margin:16px 4px 8px;font:500 13px/16px var(--sgf);color:#6E665C}
${S} .caf-l{display:grid;gap:4px;background:none;box-shadow:none;border-radius:0}
${S} .caf-l button{min-height:64px;padding:8px 16px 8px 8px;border:0;border-radius:16px;background:#F6F2EC;box-shadow:none;transition:transform .12s var(--ct-out)}
${S} .caf-l button:active{transform:scale(.98)}
${S} .caf-l button[aria-pressed="true"]{background:#FCE8D9;box-shadow:inset 0 0 0 2px #F58B4C}
${S} .caf-di{width:44px;height:44px;border-radius:50%;background:#FFFFFF;color:#1E1A16}
${S} .caf-l button[aria-pressed="true"] .caf-di{background:#F58B4C;color:#2B1506}
${S} .caf-ln b{font:500 16px/20px var(--sgf)}${S} .caf-ln small{font:400 13px/16px var(--sgf);color:#6E665C}
${S} .caf-l b.num{font:600 18px/24px var(--sgf)!important}
${S} .caf-l b.num small{font:400 13px/16px var(--sgf);color:#6E665C}
${S} .caf-rc svg{color:#B4470F}
${S} .caf-er input{background:#F1ECE4}
${S} .cg-l,${S} .cg-l.hot{stroke:#E8742F}
${S} .cg-dot{fill:#E8742F;stroke:#fff}
${S} .cg-wired{fill:#E8742F}
${S} .cg-m.rdy path{stroke:#1F6F40}${S} .cg-m.rdy text{fill:#1F6F40}
${S} .cg-m.bed path{stroke:#4B4640}${S} .cg-m.bed text{fill:#4B4640}${S} .cg-z circle{fill:#1E1A16}${S} .cg-z svg path{fill:#FFFFFF}
${S} .cg-as{color:#4B4640}

/* ================= calendar: days are blocks ================= */
${S} .wk.card-s{background:#FFFFFF;box-shadow:var(--ct-card)!important}
${S} .wk .blk{background:#FCE8D9!important;border-left-color:#F58B4C;color:#1E1A16!important;border-radius:8px}
${S} .wk .wcol.on{background:rgb(245 139 76 / .08)!important}
${S} .mgrid{gap:2px}
${S} .mgrid .mc{aspect-ratio:auto;min-height:48px;border-radius:12px;background:#FFFFFF;box-shadow:0 0 0 1px rgb(60 40 20 / .05)}
${S} .mgrid .mc.out{opacity:1;background:transparent;box-shadow:none}
${S} .mgrid .mc.out b{opacity:1;color:#857C71}
${S} .mgrid .mc.out .dots{opacity:.5}
${S} .mgrid .mc .dots i{background:#A0968A}
${S} .mgrid .mc .dots i.due{background:#E8742F}
${S} .mc.today:not(.on),${S} .wd.today:not(.on){background:#F58B4C;box-shadow:none}
${S} .mc.today:not(.on) b,${S} .wd.today:not(.on) b,${S} .wd.today:not(.on) span{color:#2B1506}
${S} .mc.today:not(.on) .dots i,${S} .mc.today:not(.on) .dots i.due{background:#2B1506}
${S} .mc.on,${S} .wd.on{background:#1E1A16;color:#FFFFFF;box-shadow:none}
${S} .mc.on .dots i:not(.due){background:#A59C90}
${S} .mc.on b,${S} .wd.on b{color:#FFFFFF}
${S} .wd.on span{color:#C9C0B5}
${S} .wk-head .wd{border-radius:12px}
${S} .wd i.has{background:#F58B4C;color:#2B1506}
${S} .tray.card-s .tchip{background:#F6F2EC}

/* ================= toast ================= */
${S} .toast{bottom:calc(96px + env(safe-area-inset-bottom,0px));border-radius:16px;background:#1E1A16;color:#FFFFFF;font:500 14px/20px var(--sgf);box-shadow:0 2px 4px rgb(40 26 12 / .16),0 16px 28px -12px rgb(40 26 12 / .5)}
${S} .toast.act button{background:rgb(255 255 255 / .16);border-radius:12px;color:#FFFFFF}

/* ================= the bar: flush with the bottom edge, icons only, the add square raised in the middle ================= */
${SP} .dock{padding:0!important;background:none!important}
${SP} .dock::before{display:none!important}
${SP} .dock-in{display:block;position:relative;max-width:none;margin:0}
${SP} .tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) 76px repeat(3,minmax(0,1fr));padding:10px 8px calc(10px + env(safe-area-inset-bottom,0px));border-radius:28px 28px 0 0;background:#1E1A16!important;
  box-shadow:inset 0 1px 0 rgb(255 255 255 / .08),0 -1px 2px rgb(40 26 12 / .10),0 -14px 28px -16px rgb(40 26 12 / .45)!important}
${SP} #tabs button:nth-child(1){grid-column:1}${SP} #tabs button:nth-child(2){grid-column:2}${SP} #tabs button:nth-child(3){grid-column:3}
${SP} #tabs button:nth-child(4){grid-column:5}${SP} #tabs button:nth-child(5){grid-column:6}
${SP} .tabs>.citrus-nb{grid-column:7;grid-row:1}
${SP} .tabs button{position:relative;z-index:1;grid-row:1;height:52px;border-radius:16px;display:grid;place-items:center;color:#A59C90!important;transform:none!important;transition:color .18s}
${SP} .tabs button>span{display:none}
${SP} .tabs button svg{width:24px;height:24px}
${SP} .tabs button svg.i{width:24px;height:24px}
${SP} .tabs button.on,${SP} .tabs button.under{color:#FFFFFF!important}
${SP} .tabs.lensing button.on:not(.under){color:#A59C90!important}
${SP} .tabs button:active svg{transform:scale(.88)}
${SP} .tabs button svg{transition:transform .12s var(--ct-out)}
${SP} .tabs .ind,${SP} .tabs .ind.lens{top:10px;left:0;height:52px;border-radius:16px;background:transparent!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;overflow:visible}
${SP} .tabs .ind::before{display:none!important}
${SP} .tabs .ind::after{content:"";display:block!important;position:absolute;left:50%;right:auto;top:auto;bottom:2px;width:16px;height:4px;margin-left:-8px;border-radius:999px;background:#F58B4C}
${SP} .tabs .ind.lens{background:rgb(255 255 255 / .10)!important}
${SP} .tabs .ind.lens::after{opacity:0}
${SP} .tabs .ind .lmag{display:none!important}
${SP} .fab{position:absolute;left:50%;top:0;width:56px;height:56px;margin-left:-28px;border-radius:16px;background:#F58B4C!important;color:#2B1506;transform:translateY(-6px);
  box-shadow:inset 0 1px 0 rgb(255 255 255 / .35),0 0 0 4px #1E1A16,0 2px 4px rgb(0 0 0 / .3),0 12px 20px -8px rgb(0 0 0 / .5);transition:transform .14s var(--ct-out)}
${SP} .fab svg{color:#2B1506;stroke:#2B1506;width:26px;height:26px;stroke-width:2.4;transition:transform .14s var(--ct-out)}
${SP} .fab:active{transform:translateY(-4px) scale(.94)}
${S}:not([data-lay="port"]) .citrus-nb{display:none}
${S}:not([data-lay="port"]) .tabs{background:#1E1A16!important}
${S}:not([data-lay="port"]) .tabs .ind{background:#3A332C}
${S}:not([data-lay="port"]) .tabs button{color:#A59C90}${S}:not([data-lay="port"]) .tabs button.on{color:#FFFFFF!important}
${S}:not([data-lay="port"]) .fab{background:#F58B4C!important;color:#2B1506;border-radius:16px}

/* ================= the opening ================= */
${S} .citrus-ix{position:absolute;inset:0;background:#F6F2EC;will-change:opacity}
${S} .citrus-ig{position:absolute;aspect-ratio:320/196;will-change:opacity}
${S} .citrus-ig .citrus-b,${S} .citrus-ig .citrus-o{opacity:0}
${S} .citrus-iw{position:absolute;left:0;right:0;top:52%;text-align:center;font:600 40px/44px var(--sgf);letter-spacing:-.02em;color:#1E1A16;opacity:0}

/* fixes after looking */
${S} #view ul.list>li.row,${S} #view ul.rml>li.rmd{border-radius:22px!important}
${S} .sh-h .lhs{display:block;text-align:center}
${S} .sh-h .lhs h3{text-align:center;margin:0}
${S} #sampleBar{display:flex;align-items:center;gap:8px;padding:4px 4px 4px 16px;border-radius:16px;background:#ECE6DD;box-shadow:none;font:400 13px/16px var(--sgf);color:#4A433B}
${S} #sampleBar span{flex:1;min-width:0}
${S} #sampleBar button{flex:none;min-height:44px;padding:0 12px;border-radius:12px;background:#FFFFFF;color:#1E1A16;font:500 13px/16px var(--sgf)}
${S} .tag,${S} .jax span,${S} .jax{text-transform:none!important;letter-spacing:0!important}
${S} .tag{border-radius:8px;background:#F1ECE4;color:#4A433B;font:500 12px/16px var(--sgf)}
${S} .jbar{background:#E6DDD0!important;border-radius:8px}
${S} .jbar i{background:#F58B4C!important;background-image:none!important;border-radius:8px}
${S} .folder.card-s.on{background:#1E1A16!important;color:#FFFFFF}
${S} .folder.card-s.on .cap{color:#C9C0B5!important}

${S} #sheetBody h3{text-align:center}
${S} .citrus-wkb .v small{margin-right:4px;font:inherit;color:inherit}
${S} .citrus-wkb>.citrus-th{align-self:start}
/* motion off */
${S}[data-motion="off"] *{transition-duration:0s!important}
@media (prefers-reduced-motion:reduce){${S} *{transition-duration:0s!important}}
</style>`);
}
