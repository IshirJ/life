/* design: olive
   A khaki room with cream controls. One backdrop runs the full height of the phone and everything sits straight on it:
   a large light headline with a round button beside it, a row of outlined filter pills (the chosen one solid cream),
   round "scene" buttons with their labels beneath, two-up picture cards, and cards with a switch, a level and a cream
   ruler. The dock is one dark track: the chosen tab is a cream pill that slides along it, and + is the round knob at
   its end. Motion is one idea: things travel along a track, left to right. */
{
const S=dzSel('olive'),E='cubic-bezier(.2,.8,.2,1)',ORDER=['today','plan','work','health','mind'];
const still=()=>{try{return noMotion()}catch(e){try{return document.documentElement.dataset.motion==='off'||matchMedia('(prefers-reduced-motion:reduce)').matches}catch(_){return false}}};
const A=(n,k,o)=>{try{return n&&n.animate(k,o)}catch(e){return null}};
const mk=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const tx=(n,s)=>{const x=n&&(s?n.querySelector(s):n);return x?x.textContent.replace(/\s+/g,' ').trim():''};
const icon=k=>{try{return typeof P!=='undefined'&&P[k]?ic(k):''}catch(e){return''}};
const I_CHECK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19 7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const I_PLUS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const CHEV='<span class="olive-chv" aria-hidden="true"><i></i><i></i><i></i></span>';

/* ---------- Today: which area each block belongs to (the filter pills) ---------- */
let F='all',LAST=null;
const AREAS=[['all','All'],['due','Due'],['habits','Habits'],['body','Body'],['campus','Campus']];
const areaOf=sec=>{const c=sec.children[1],h=tx(sec,'h2').toLowerCase();if(!c)return'';
  if(c.matches('.rml,.dls')||/remind|deadline|due/.test(h))return'due';
  if(c.matches('.habits,.heat')||c.querySelector('.hsugg')||/habit|streak/.test(h))return'habits';
  if(c.matches('.cw')||/campus/.test(h))return'campus';
  return'body'};
function applyF(p,move){
  p.querySelectorAll('[data-olive-f]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.oliveF===F)));
  const shown=[];p.querySelectorAll('[data-olive-a]').forEach(n=>{const on=F==='all'||n.dataset.oliveA===F;n.classList.toggle('olive-off',!on);if(on)shown.push(n)});
  p.querySelectorAll('.olive-grid,.olive-stats').forEach(g=>g.classList.toggle('olive-off',!g.querySelector(':scope>:not(.olive-off)')));
  if(move&&!still())shown.filter(n=>{const r=n.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0}).slice(0,8).forEach((n,i)=>A(n,[{opacity:0,transform:'translateX(24px)'},{opacity:1,transform:'none'}],{duration:280,delay:i*30,easing:E,fill:'backwards'}))}

/* the one item that cannot wait: an Urgent reminder or task that is due, or anything overdue */
function pressing(){try{let best=null;for(const e of db.entries){if((e.type!=='reminder'&&e.type!=='task')||e.done||!e.due)continue;const n=dayDiff(e.due),l=lvOf(e);
    const s=l==='Urgent'&&n<=0?0:n<0?1:l==='Urgent'&&n<=1?2:9;if(s>2)continue;if(!best||s<best.s||(s===best.s&&n<best.n))best={e,s,n,l}}return best}catch(e){return null}}
/* only one row on a screen is filled hot: the pressing item, and only where the top bar is not already showing it */
let OBS=null,RAF=0;
function markSolid(){try{if(!dzIs('olive'))return;const v=document.getElementById('view');if(!v)return;const hot=v.querySelector('.olive-bar')?null:pressing();
  v.querySelectorAll('li.row[data-sid]').forEach(li=>li.classList.toggle('olive-solid',!!hot&&li.dataset.sid===String(hot.e.id)&&!li.classList.contains('olive-dup')))}catch(e){}}
const dial=p=>{const R=44,cx=60,cy=58,pt=(a,r)=>[(cx+r*Math.cos(a)).toFixed(1),(cy+r*Math.sin(a)).toFixed(1)],a0=Math.PI,a1=Math.PI*(1+p/100);
  let t='';for(let i=0;i<=20;i++){const a=Math.PI*(1+i/20),[x1,y1]=pt(a,R-(i%5?5:9)),[x2,y2]=pt(a,R-1);t+=`<path class="${i/20*100<=p?'on':''}" d="M${x1},${y1}L${x2},${y2}"/>`}
  const [kx,ky]=pt(a1,R+7),[sx,sy]=pt(a0,R+7),[ex,ey]=pt(2*Math.PI,R+7);
  return`<svg class="olive-dial" viewBox="0 0 120 68" aria-hidden="true"><path class="tr" d="M${sx},${sy}A${R+7},${R+7} 0 0 1 ${ex},${ey}"/><path class="fl" pathLength="100" stroke-dasharray="${p} 100" d="M${sx},${sy}A${R+7},${R+7} 0 0 1 ${ex},${ey}"/>${t}<circle class="kn" cx="${kx}" cy="${ky}" r="5.5"/></svg>`};
const rule=p=>`<span class="olive-rule" style="--p:${Math.max(0,Math.min(100,p)).toFixed(0)}%"><i></i><b></b><u></u></span>`;

function paneToday(p){
  const q=s=>p.querySelector(s),scene=q(':scope>.sgscene');if(!scene)return;
  /* headline with a round button beside it: how much is due */
  const hd=scene.querySelector('.sghd'),pill=hd&&hd.querySelector('.sgpill');
  if(pill){const n=tx(pill,'b');pill.className='olive-rb olive-cnt';pill.setAttribute('aria-label',n+' due today');pill.innerHTML=`<b class="olive-n">${esc(n)}</b><small>due</small>`}
  /* the bar: the one thing that cannot wait, with its round button to finish it */
  let anchor=scene.nextElementSibling&&scene.nextElementSibling.matches('.sgcap')?scene.nextElementSibling:scene;
  const hot=pressing();
  if(hot){const e=hot.e,why=hot.n<0?`${-hot.n}d overdue`:hot.n===0?'Due today':'Due tomorrow',lab=hot.l==='Urgent'?'Urgent':'Overdue';
    const bar=mk(`<div class="olive-bar olive-hot" data-olive-sid="${esc(e.id)}"><button class="olive-bt" data-open="${esc(e.id)}"><small><b>${lab}</b>${lab==='Overdue'?esc(why.replace(' overdue','')):esc(why)}</small><span>${esc(titleOf(e))}</span></button>${CHEV}<button class="olive-knob" data-olive-done="${esc(e.id)}" aria-label="Mark done">${I_CHECK}</button></div>`);
    anchor.after(bar);anchor=bar;
    const dup=p.querySelector(`ul.rml li[data-sid="${CSS.escape(e.id)}"]`);if(dup)dup.classList.add('olive-dup')}
  /* filter pills: areas of life */
  const secs=[...p.querySelectorAll(':scope>section.sec')];secs.forEach(s=>{const a=areaOf(s);if(a)s.dataset.oliveA=a});
  const have=new Set(secs.map(s=>s.dataset.oliveA));if(!have.has(F))F='all';
  const fl=mk(`<div class="olive-fl" role="group" aria-label="Show">${AREAS.filter(([k])=>k==='all'||have.has(k)).map(([k,l])=>`<button class="olive-fp" data-olive-f="${k}" aria-pressed="${k===F}">${l}</button>`).join('')}</div>`);
  anchor.after(fl);anchor=fl;
  /* scenes: quick actions as round buttons with the label beneath */
  const chips=q(':scope>.chips');
  if(chips){const box=mk(`<section class="olive-scn"><h2>Quick add</h2></section>`);chips.className='olive-scr';
    [...chips.children].forEach((b,i)=>{const ico=b.querySelector('.ico'),svg=ico&&ico.querySelector('svg'),l=tx(b);b.className='olive-sb'+(i?'':' on');b.innerHTML=`<span class="olive-sd">${svg?svg.outerHTML:I_PLUS}</span><span class="olive-sl">${esc(l)}</span>`});
    box.appendChild(chips);anchor.after(box);anchor=box}
  /* the summary, as picture cards, ruler cards and one strip of readings */
  const bento=q(':scope>.sgbento');
  if(bento){const big=bento.querySelector('.sgt.big'),kc=bento.querySelector('.sgt.kc'),pr=bento.querySelector('.sgt.pr'),sm=[...bento.querySelectorAll('.sgt.s')],nx=bento.querySelector('.sgt.nx');
    const grid=mk('<div class="olive-grid"></div>'),pct=n=>{const b=n&&n.querySelector('.sgbar i');return Math.max(0,Math.min(100,parseFloat(b&&b.style.width)||0))};
    if(big){const g=big.querySelector('.sgwk,.sgring'),l=tx(big,'.l'),n=tx(big,'.n'),vv=big.querySelector('.v'),sm0=vv&&vv.querySelector('small');if(sm0)sm0.remove();const v=tx(vv);
      big.className='olive-card olive-cream';big.dataset.oliveA=/week|due/i.test(l)?'due':'body';
      big.innerHTML=`<span class="olive-pic"></span><span class="olive-ct"><b class="olive-n">${esc(n)}</b><span>${esc(l)}</span></span><span class="olive-ft"><i></i><span>${esc(v||'Nothing next')}</span></span>`;
      if(g)big.firstChild.appendChild(g);grid.appendChild(big)}
    if(kc){const l=tx(kc,'.l'),n=tx(kc,'.n'),pc=pct(kc);kc.className='olive-card';kc.dataset.oliveA='body';
      kc.innerHTML=`<span class="olive-pic">${dial(pc)}</span><span class="olive-ct"><b class="olive-n">${esc(n)}</b><span>${esc(l)}</span></span><span class="olive-ft"><i class="on"></i><span>${pc.toFixed(0)}% of today eaten</span></span>`;grid.appendChild(kc)}
    anchor.after(grid);anchor=grid;
    if(pr){const l=tx(pr,'.l'),g=tx(pr,'.n small'),nn=pr.querySelector('.n');nn&&nn.querySelector('small')&&nn.querySelector('small').remove();const n=tx(nn),pc=pct(pr);
      pr.className='olive-lv';pr.dataset.oliveA='body';
      pr.innerHTML=`<span class="olive-sd">${icon('food')||I_PLUS}</span><span class="olive-lt"><b>${esc(l)}</b><small>${esc(n)} ${esc(g)}</small></span><span class="olive-pc"><b class="olive-n">${pc.toFixed(0)}</b>%</span>${rule(pc)}`;
      anchor.after(pr);anchor=pr}
    if(sm.length){const st=mk('<div class="olive-stats"></div>');sm.forEach(b=>{const goto=b.dataset.goto||'';b.className='olive-st';b.dataset.oliveA=/^work:task/.test(goto)?'due':'body';const n=b.querySelector('.n');if(n)n.classList.add('olive-n');st.appendChild(b)});anchor.after(st);anchor=st}
    if(nx){nx.className='olive-next';nx.dataset.oliveA='due';nx.insertAdjacentHTML('afterbegin','<small>Next</small>');anchor.after(nx);anchor=nx}
    bento.classList.add('olive-gone')}
  const mot=q(':scope>.mot');if(mot){mot.dataset.oliveA='body';anchor.after(mot);anchor=mot}
  const bk=q(':scope>.banner');if(bk){anchor.after(bk)}
  habits(p);applyF(p,false)}

/* habits: a card with a switch for once-a-day things, a level and a ruler for counted ones */
function habits(root){root.querySelectorAll('.habit[data-habit]').forEach(b=>{if(b.querySelector('.olive-hx'))return;
  const m=(b.getAttribute('aria-label')||'').match(/(\d+) of (\d+)/),n=m?+m[1]:0,t=m?+m[2]:1,done=n>=t;b.classList.toggle('olive-done',done);
  b.insertAdjacentHTML('beforeend',t>1?`<span class="olive-hx">${rule(n/t*100)}</span>`:`<span class="olive-hx"><span class="olive-tg${done?' on':''}"><i></i></span></span>`)})}

/* the other tabs: a round quick-add beside the headline */
const QA={plan:['class','Add a class'],work:['task','Add a task'],health:['food','Log food'],mind:['reminder','Add a reminder']};
function paneOther(k,p){const hd=p.querySelector(':scope>.sgscene .sghd');if(hd&&QA[k]&&!hd.querySelector('.olive-rb'))hd.insertAdjacentHTML('beforeend',`<button class="olive-rb" data-add="${QA[k][0]}" aria-label="${QA[k][1]}">${I_PLUS}</button>`);
  habits(p)}

/* ---------- sheets ---------- */
const AD_SUB={class:'School',weight:'Health',reminder:'Notes',task:'Work',workout:'Health',food:'Health',meeting:'Work',project:'Work',job:'Work',expense:'Money',note:'Notes',idea:'Notes',scrap:'Notes',trip:'Money',injury:'Health'};
function sheetHook(el){const body=el.querySelector('#sheetBody');if(!body)return;
  const add=body.querySelector('.ad-top');el.classList.toggle('olive-add',!!add);el.classList.toggle('olive-caf',!!body.querySelector('#cafB'));
  if(add){const h=body.querySelector('.sh-h h3');if(h&&!h.dataset.olive){h.dataset.olive='1';h.textContent='Add to your day'}
    add.querySelectorAll('.ad-big').forEach(b=>{if(b.querySelector('.olive-as'))return;const k=b.dataset.add||b.dataset.addx||'';b.insertAdjacentHTML('beforeend',`<small class="olive-as"><i></i>${AD_SUB[k]||'More'}</small>`)})}}

/* ---------- motion: along the track ---------- */
function count(n,delay){const t=n.textContent,m=t.match(/^\s*([\d,]+)(\D*)$/);if(!m)return;const to=+m[1].replace(/,/g,'');if(!(to>1)||to>99999)return;
  const t0=performance.now()+delay,f=now=>{if(!n.isConnected)return;const x=Math.max(0,Math.min(1,(now-t0)/460)),e=1-Math.pow(1-x,3);n.textContent=Math.round(to*e).toLocaleString('en-US')+m[2];if(x<1)requestAnimationFrame(f);else n.textContent=t};
  n.textContent='0'+m[2];requestAnimationFrame(f)}
function arrive(v,from,delay,light){const d0=delay||0;let k='today';try{k=state.tab}catch(e){}
  const dir=LAST&&LAST!==k&&ORDER.indexOf(k)<ORDER.indexOf(LAST)?-1:1;LAST=k;
  v.querySelectorAll('.sgh .sgl>i').forEach((n,i)=>A(n,[{opacity:0,transform:`translateX(${dir*44}px)`},{opacity:1,transform:'none'}],{duration:380,delay:d0+i*50,easing:E,fill:'backwards'}));
  A(v.querySelector('.sghd .olive-rb'),[{opacity:0,transform:'scale(.8)'},{opacity:1,transform:'none'}],{duration:300,delay:d0+140,easing:E,fill:'backwards'});
  const rest=[...v.children].filter(n=>!n.matches('.sgscene,.sgcap,.olive-gone')&&n.offsetHeight&&n.getBoundingClientRect().top<innerHeight).slice(0,light?5:7);
  rest.forEach((n,i)=>A(n,[{opacity:0,transform:`translateX(${dir*32}px)`},{opacity:1,transform:'none'}],{duration:340,delay:d0+80+i*40,easing:E,fill:'backwards'}));
  v.querySelectorAll('.olive-rule i').forEach(b=>{if(b.getBoundingClientRect().top<innerHeight)A(b,[{transform:'scaleX(0)'},{transform:'none'}],{duration:420,delay:d0+260,easing:E,fill:'backwards'})});
  v.querySelectorAll('.olive-rule b').forEach(b=>A(b,[{opacity:0},{opacity:1}],{duration:160,delay:d0+600,fill:'backwards'}));
  v.querySelectorAll('.olive-knob').forEach(b=>A(b,[{transform:'translateX(-56px)',opacity:0},{transform:'none',opacity:1}],{duration:420,delay:d0+220,easing:E,fill:'backwards'}));
  v.querySelectorAll('.olive-n').forEach(n=>{if(n.getBoundingClientRect().top<innerHeight)count(n,d0+200)});
  return true}

/* the dock: the chosen tab is a cream pill; it and its neighbours slide to their new places */
let POS=null;
{const _mi=moveInd;moveInd=function(instant){
  if(!dzIs('olive'))return _mi.apply(this,arguments);
  _mi.call(this,true);
  try{const bs=[...document.querySelectorAll('#tabs button')],ind=document.getElementById('ind'),on=bs.find(b=>b.classList.contains('on'));if(!on||!ind)return;
    const now=bs.map(b=>b.offsetLeft),ix=on.offsetLeft,w=on.offsetWidth;
    if(POS&&!instant&&!still()&&POS.ix!==ix&&POS.w===w&&POS.x.length===now.length){
      bs.forEach((b,i)=>{const d=POS.x[i]-now[i];if(d)A(b,[{transform:`translateX(${d}px)`},{transform:'none'}],{duration:320,easing:E})});
      A(ind,[{transform:`translateX(${POS.ix}px)`},{transform:`translateX(${ix}px)`}],{duration:320,easing:E});
      A(on.querySelector('span'),[{opacity:0},{opacity:0,offset:.4},{opacity:1}],{duration:320,easing:'linear'})}
    POS={x:now,ix,w}}catch(e){}}}
/* every sheet rises from the bottom edge in this design */
{const _os=openSheet;openSheet=function(){try{if(dzIs('olive')&&!FORCE_MODE)FORCE_MODE='m-bottom'}catch(e){}return _os.apply(this,arguments)}}

/* delegated: filter pills, the bar's round button */
function onClick(ev){if(!dzIs('olive'))return;const t=ev.target.closest&&ev.target.closest('[data-olive-f],[data-olive-done]');if(!t)return;
  ev.preventDefault();ev.stopPropagation();
  if(t.dataset.oliveF){F=t.dataset.oliveF;const p=t.closest('.pane');if(p)applyF(p,true);return}
  const id=t.dataset.oliveDone,bar=t.closest('.olive-bar'),go=()=>{try{setDone(id,true,null);toastAct('Done','Undo',()=>setDone(id,false,null))}catch(e){console.error(e)}};
  if(bar&&bar.dataset.busy)return;if(bar)bar.dataset.busy='1';
  if(!bar||still()){go();return}
  A(bar,[{transform:'none',opacity:1},{transform:'translateX(48px)',opacity:0}],{duration:260,delay:120,easing:'cubic-bezier(.4,0,.8,.4)',fill:'forwards'});setTimeout(go,360)}

/* the opening's backdrop: a still life of arches and one lamp, full height */
const art=(W,H)=>{const B=H,f=n=>n.toFixed(1),L=[[.80,W*.56,H*.60,'a'],[.44,W*.42,H*.40,'b'],[.66,W*.30,H*.27,'c']];
  const ar=L.map(([x,w,h,c],i)=>`<path class="olive-ar ${c}" data-h="${f(h)}" d="M${f(x*W-w/2)},${B}V${f(B-h+w/2)}a${f(w/2)},${f(w/2)} 0 0 1 ${f(w)},0V${B}Z"/>`).join('');
  const lx=W*.80,ly=H*.30;
  return`<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${ar}<g class="olive-lamp"><path class="cord" d="M${f(lx)},0V${f(ly-17)}"/><circle class="lamp" cx="${f(lx)}" cy="${f(ly)}" r="17"/></g></svg>`};

DESIGNS.olive={name:'Olive',note:'Khaki room, cream knobs, one sliding track',chrome:'#504E39',sw:['#403F2D','#353526','#E8B56B','#EFE9D6'],
  scene(k){return dzScene(k,'')},
  enter(){document.addEventListener('click',onClick,true);POS=null;LAST=null;
    try{const v=document.getElementById('view');if(v){OBS=new MutationObserver(()=>{cancelAnimationFrame(RAF);RAF=requestAnimationFrame(markSolid)});OBS.observe(v,{childList:true,subtree:true})}}catch(e){}},
  leave(){document.removeEventListener('click',onClick,true);POS=null;try{if(OBS)OBS.disconnect();OBS=null;cancelAnimationFrame(RAF);document.querySelectorAll('.olive-solid').forEach(n=>n.classList.remove('olive-solid'))}catch(e){}
    try{document.querySelectorAll('#tabs button,#ind').forEach(b=>b.getAnimations&&b.getAnimations().forEach(a=>a.cancel()))}catch(e){}
    try{const s=document.querySelector('.sheet');if(s)s.classList.remove('olive-add','olive-caf')}catch(e){}},
  pane(k,p){if(k==='today')paneToday(p);else paneOther(k,p);markSolid()},
  sheet(el){sheetHook(el);markSolid()},
  arrive,
  intro(el,api){const W=api.W,H=api.H,d=new Date();let due=0,urg=0;
    try{for(const e of db.entries){if((e.type!=='task'&&e.type!=='reminder')||e.done||!e.due)continue;const n=dayDiff(e.due);if(n<=0){due++;if(n<0||lvOf(e)==='Urgent')urg++}}}catch(e){}
    const sub=due?`${due} due today${urg?`, ${urg} cannot wait`:''}`:'Nothing due today';
    el.innerHTML=`<div class="olive-x"><div class="olive-xa">${art(W,H)}</div>
      <div class="olive-xh"><span><i>${esc(d.toLocaleDateString('en-US',{weekday:'long'}))},</i></span><span><i>${d.getDate()} ${esc(d.toLocaleDateString('en-US',{month:'long'}))}</i></span><p>${esc(sub)}</p></div>
      <div class="olive-xb"><span class="olive-xl">Start the day</span>${CHEV}<b class="olive-xk">${I_CHECK}</b></div></div>`;
    const x=el.firstChild,q=s=>x.querySelector(s);
    if(still()){api.reveal(0);A(x,[{opacity:1},{opacity:0}],{duration:300,delay:200,fill:'both'});return 520}
    const bar=q('.olive-xb'),kn=q('.olive-xk'),run=Math.max(120,W-48-12-56);
    [...x.querySelectorAll('.olive-ar')].forEach((n,i)=>A(n,[{transform:`translateY(${+n.dataset.h+20}px)`},{transform:'none'}],{duration:560,delay:40+i*90,easing:E,fill:'both'}));
    A(q('.olive-lamp'),[{opacity:0,transform:'translateY(-40px)'},{opacity:1,transform:'none'}],{duration:440,delay:360,easing:E,fill:'both'});
    [...x.querySelectorAll('.olive-xh i')].forEach((n,i)=>A(n,[{opacity:0,transform:'translateX(-36px)'},{opacity:1,transform:'none'}],{duration:420,delay:220+i*70,easing:E,fill:'both'}));
    A(q('.olive-xh p'),[{opacity:0},{opacity:1}],{duration:300,delay:480,fill:'both'});
    A(bar,[{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:320,delay:520,easing:E,fill:'both'});
    /* the round button travels its track; the words give way as it passes */
    A(kn,[{transform:`translateX(${-run}px)`},{transform:'none'}],{duration:620,delay:860,easing:'cubic-bezier(.5,0,.2,1)',fill:'both'});
    A(kn.firstChild,[{opacity:0},{opacity:1}],{duration:160,delay:1420,fill:'both'});
    A(q('.olive-xl'),[{opacity:1,transform:'none'},{opacity:0,transform:'translateX(48px)'}],{duration:200,delay:840,easing:'ease-in',fill:'both'});
    [...x.querySelectorAll('.olive-chv i')].forEach((n,i)=>A(n,[{opacity:.2},{opacity:1},{opacity:.2}],{duration:420,delay:900+i*110,fill:'both'}));
    /* then the whole room slides away to the left and today comes in from the right */
    LAST=null;api.reveal(1560);
    A(x,[{transform:'none',opacity:1},{transform:'translateX(-28%)',opacity:0}],{duration:380,delay:1580,easing:'cubic-bezier(.5,0,.8,.5)',fill:'both'});
    return 1980}
};

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-olive">
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300..500&display=swap');
${S}{
  --bg:#2B2B1E; --surface:#353526; --surface2:#45442F; --line:rgb(239 233 214 / .10); --ink:#F3EEDD; --ink2:#E4DEC8; --muted:#CBC6AE;
  --accent:#E8B56B; --accent-ink:#24251A;
  --ol-top:#504E39; --ol-mid:#403F2D; --ol-pan:#353526; --ol-pan2:#45442F; --ol-well:#25251A; --ol-knob:#646148;
  --ol-cream:#EFE9D6; --ol-cream2:#DCD5BC; --ol-ci:#24251A; --ol-cs:#55543F;
  --ol-hot:#F26A45; --ol-hot-ink:#20170F; --ol-hot-tx:#F7947A;
  --paper:var(--ol-pan); --paper-ink:var(--ink); --paper-sub:var(--muted); --paper-2:var(--ol-pan2); --paper-line:var(--line);
  --ptile:var(--ol-well); --ptile-ink:var(--ink); --ptile-sub:var(--muted);
  --sage:var(--ol-pan); --sage-ink:var(--ink); --sage-soft:var(--ol-pan2);
  --bar:var(--ol-well); --bar-ink:#D5D0B9; --late:var(--ol-hot-tx); --soon:var(--accent); --good:#C3D69A;
  --hi:rgb(239 233 214 / .07); --shadow:none; --card-shadow:none;
  --pf1:var(--ol-pan); --pf2:var(--ol-pan); --pin:var(--ol-pan2); --pin2:var(--ol-pan2); --pedge:transparent; --pedge2:transparent;
  --sh0:transparent; --sh1:transparent; --sh2:transparent; --sh3:transparent;
  --sgf:'Outfit',-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text',system-ui,'Segoe UI',Roboto,sans-serif;
  --serif:var(--sgf); --ui:var(--sgf); --mono:var(--sgf); --dot:var(--sgf);
  --ol-e:cubic-bezier(.2,.8,.2,1);
  --ol-card:inset 0 1px 0 rgb(239 233 214 / .07),inset 0 0 0 1px rgb(239 233 214 / .04),0 1px 2px rgb(0 0 0 / .18),0 16px 28px -20px rgb(0 0 0 / .5);
  --ol-cream-sh:inset 0 1px 0 rgb(255 255 255 / .6),0 1px 2px rgb(0 0 0 / .25),0 10px 18px -12px rgb(0 0 0 / .55);
  --ol-well-sh:inset 0 1px 2px rgb(0 0 0 / .35),inset 0 0 0 1px rgb(239 233 214 / .05);
  --ol-ring:inset 0 0 0 1px rgb(239 233 214 / .42);
  color-scheme:dark;
}
/* ---------- the backdrop: one room, full height, behind everything ---------- */
${S}{background:var(--bg)!important}
${S} body{background:linear-gradient(180deg,var(--ol-top) 0,var(--ol-top) calc(env(safe-area-inset-top,0px) + 76px),var(--ol-mid) 46%,var(--bg) 100%) var(--bg)!important;font-weight:400;letter-spacing:0;color:var(--ink)}
${S} body::before{background:transparent!important}
${S} #scroller,${S} #app,${S} #view,${S} .pane{background:transparent!important}
${S} #view .sec,${S} #view .sec[data-shade],${S} #view .sec[data-tone]{background:none!important;box-shadow:none!important;border:0!important;padding-left:0!important;padding-right:0!important}
${S} .sgcap,${S} .olive-gone,${S} .olive-off,${S} .sprig{display:none!important}
${S} .pane>*{margin-left:0;margin-right:0}

/* ---------- type: light for the large, regular for reading, medium for names ---------- */
${S} body,${S} button,${S} input,${S} textarea,${S} select{font-variant-numeric:tabular-nums}
${S} h2,${S} #view .sec-h h2,${S} .olive-scn h2{font:400 20px/1.2 var(--sgf)!important;letter-spacing:-.01em!important;color:var(--ink)!important;margin:0}
${S} h2 em,${S} h3 em{font-style:normal;color:inherit;font-weight:inherit}
${S} h3,${S} .sheet .sh-h h3{font:300 28px/1.1 var(--sgf)!important;letter-spacing:-.02em!important;color:var(--ink)}
${S} h4,${S} .card h4{font-weight:500;letter-spacing:-.005em}
${S} :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.dl .cd-l span,.dl .cd-l small,.rvgrid b){font-weight:400!important;letter-spacing:-.02em!important;font-family:var(--sgf)!important}
${S} :is(.rt,.dl-t,.habit b,.mot b,.navrow .t,.dzn b,.dzo b,.caf-ln b,.caf-dn b,.tt,.bt,.cw-row b,.folder b){font-weight:500!important;letter-spacing:0!important}
${S} #view :is(.cap,small,p.small,.small,.hint,.rm-m span,.meta,.dl-s),${S} .sheet :is(.cap,small,p.small,.hint){font-weight:400!important;letter-spacing:0!important}
${S} #view .sec-h{min-height:44px;margin:0 0 8px;padding:0 4px}
${S} #view .sec-h .cap{font:400 14px var(--sgf)!important;color:var(--muted)}
${S} #view .pane>.sec{margin-top:28px}

/* ---------- greeting row ---------- */
${S} #top,${S} .top,${S}.sg-over .top,${S} .top.float{background:var(--ol-top)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;box-shadow:none!important;padding-bottom:10px}
${S}.sg-over #top{box-shadow:0 1px 0 var(--line)!important}
${S} #top .av,${S} .av{width:46px;height:46px;background:var(--ol-cream)!important;color:var(--ol-ci)!important;font:500 15px var(--sgf);box-shadow:var(--ol-cream-sh);margin:0 12px 0 0}
${S} #top .hello h1,${S} #top .hello h1 em{font:500 16px/1.2 var(--sgf)!important;letter-spacing:0!important;color:var(--ink)!important;opacity:1!important;transform:none!important}
${S} #top .hello h1 .hl1{font:400 13px/1.3 var(--sgf)!important;color:var(--ink2)!important}
${S} #top .hello .cap{font:400 13px/1.3 var(--sgf)!important;color:var(--ink2)!important;opacity:1!important}
${S} #top .ib{width:44px;height:44px;border-radius:50%;border:0;background:transparent!important;color:var(--ink)!important;box-shadow:var(--ol-ring)!important;transition:transform .12s var(--ol-e),background-color .12s}
${S} #top .ib:active{transform:scale(.94);background:var(--ol-knob)!important}
${S} #top #setBtn{background:var(--ol-cream)!important;color:var(--ol-ci)!important;box-shadow:var(--ol-cream-sh)!important}
${S} #top #setBtn:active{background:var(--ol-cream2)!important}
${S} #top .badge{top:-3px;right:-3px;min-width:20px;height:20px;border-radius:999px;background:var(--ol-well);color:var(--ink);font:500 12px/20px var(--sgf);box-shadow:0 0 0 2px var(--ol-top)}

/* ---------- the headline, with a round button beside it ---------- */
${S} .sgscene.dz{position:relative;height:auto!important;margin:8px 0 0!important;padding:0 4px;background:none!important;overflow:visible;contain:none;border-radius:0}
${S} .sghd{position:static!important;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:16px;opacity:1!important;animation:none!important;transform:none!important}
${S} .sgh{min-width:0}
${S} .sgl{overflow:visible;padding:0;margin:0}
${S} .sgl>i,${S} .sghd .sgl>i{font:300 44px/1.08 var(--sgf)!important;letter-spacing:-.025em!important;color:var(--ink)!important;text-shadow:none!important;white-space:nowrap}
${S} .sghd .sgl.sg2>i{color:var(--ink)!important}
${S} .sgscene:not([data-k="today"]) .sghd{min-height:96px}
${S} .olive-rb{width:60px;height:60px;border-radius:50%;flex:none;display:grid;place-items:center;align-content:center;margin:0;padding:0;background:var(--ol-knob);color:var(--ink);box-shadow:inset 0 1px 0 rgb(239 233 214 / .12),0 1px 2px rgb(0 0 0 / .2);transition:transform .12s var(--ol-e),background-color .12s}
${S} .olive-rb:active{transform:scale(.94);background:var(--ol-pan2)}
${S} .olive-rb svg{width:22px;height:22px}
${S} .olive-cnt b{font:400 22px/1 var(--sgf);letter-spacing:-.02em;background:none;color:inherit;min-width:0;height:auto;padding:0;display:block}
${S} .olive-cnt small{font:400 12px/1.2 var(--sgf);color:var(--ink2);margin-top:1px}

/* ---------- the bar: one label, three chevrons, one round cream button ---------- */
${S} .olive-bar{display:flex;align-items:center;gap:8px;min-height:68px;margin:20px 0 0;padding:6px 6px 6px 22px;border-radius:999px;background:var(--ol-well);box-shadow:var(--ol-well-sh)}
${S} .olive-bar.olive-hot{background:var(--ol-hot);color:var(--ol-hot-ink);box-shadow:inset 0 1px 0 rgb(255 255 255 / .28),0 1px 2px rgb(0 0 0 / .25),0 16px 28px -18px rgb(0 0 0 / .6)}
${S} .olive-bt{flex:1;min-width:0;min-height:56px;display:grid;align-content:center;gap:2px;text-align:left;color:inherit;transition:opacity .12s}
${S} .olive-bt:active{opacity:.7}
${S} .olive-bt small{display:flex;align-items:center;gap:8px;font:400 13px/1.2 var(--sgf);color:inherit}
${S} .olive-bt small b{font:500 12px/20px var(--sgf);padding:0 8px;border-radius:999px;background:var(--ol-hot-ink);color:#FBE3D9}
${S} .olive-bt>span{font:500 17px/1.25 var(--sgf);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .olive-chv{display:inline-flex;gap:3px;flex:none;margin:0 6px 0 2px}
${S} .olive-chv i{width:8px;height:8px;border-top:1.5px solid currentColor;border-right:1.5px solid currentColor;transform:rotate(45deg);opacity:.3}
${S} .olive-chv i:nth-child(2){opacity:.55}${S} .olive-chv i:nth-child(3){opacity:.85}
${S} .olive-knob,${S} .olive-xk{width:56px;height:56px;flex:none;border-radius:50%;display:grid;place-items:center;background:var(--ol-cream);color:var(--ol-ci);box-shadow:var(--ol-cream-sh);transition:transform .12s var(--ol-e),background-color .12s}
${S} .olive-knob:active{transform:scale(.92);background:var(--ol-cream2)}
${S} .olive-knob svg,${S} .olive-xk svg{width:22px;height:22px}

/* ---------- filter pills ---------- */
${S} .olive-fl,${S} #view .pane>.chips,${S} .chips[role="tablist"]{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:20px -16px 0!important;padding:0 16px!important;-webkit-mask:none!important;mask:none!important}
${S} .olive-fl::-webkit-scrollbar{display:none}
${S} .olive-fp,${S} .chip,${S} .seg2 button,${S} .jg-chips .chip,${S} .jm-chips button{flex:none;height:44px;min-height:44px;padding:0 20px;border-radius:999px;border:0!important;background:transparent!important;color:var(--ink)!important;font:400 15px/1 var(--sgf)!important;letter-spacing:0;box-shadow:var(--ol-ring)!important;white-space:nowrap;transition:transform .12s var(--ol-e),background-color .16s,color .16s}
${S} :is(.olive-fp,.chip,.seg2 button):active{transform:scale(.96);background:var(--ol-knob)!important}
${S} .olive-fp[aria-pressed="true"],${S} .chip.on,${S} .chip[aria-pressed="true"],${S} .jg-chips .chip[aria-pressed="true"],${S} .seg2 button[aria-pressed="true"],${S} .jm-chips button[aria-pressed="true"]{background:var(--ol-cream)!important;color:var(--ol-ci)!important;font-weight:500!important;box-shadow:var(--ol-cream-sh)!important}
${S} #view .pane>.chips .chip .ico,${S} .chips[role="tablist"] .chip .ico{display:none}
${S} .chip svg{width:16px;height:16px}
${S} .chip small{color:inherit;opacity:.8}
${S} .seg2{display:flex;gap:8px;padding:0!important;background:none!important;box-shadow:none!important;border-radius:0}
${S} .seg2 button{flex:1;padding:0 8px}

/* ---------- scenes: round buttons, label beneath, the chosen one cream ---------- */
${S} .olive-scn{margin:24px 0 0;padding:16px 0 16px;border-radius:28px;background:var(--ol-pan);box-shadow:var(--ol-card)}
${S} .olive-scn h2{padding:0 20px;margin:0 0 12px}
${S} .olive-scr{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;margin:0!important;padding:0 12px!important}
${S} .olive-scr::-webkit-scrollbar{display:none}
${S} .olive-sb{flex:none;width:76px;display:grid;justify-items:center;gap:8px;padding:0;background:none;color:var(--ink)}
${S} .olive-sd{width:60px;height:60px;border-radius:50%;display:grid;place-items:center;background:var(--ol-knob);color:var(--ink);box-shadow:inset 0 1px 0 rgb(239 233 214 / .12),0 1px 2px rgb(0 0 0 / .2);transition:transform .12s var(--ol-e),background-color .12s}
${S} .olive-sd svg{width:22px;height:22px;stroke-width:1.6}
${S} .olive-sb.on .olive-sd{background:var(--ol-cream);color:var(--ol-ci);box-shadow:var(--ol-cream-sh)}
${S} .olive-sb:active .olive-sd{transform:scale(.92)}
${S} .olive-sl{font:400 13px/1.2 var(--sgf);color:var(--ink2);white-space:nowrap}

/* ---------- picture cards, two up ---------- */
${S} .olive-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:12px 0 0}
${S} .olive-card{display:grid;grid-template-rows:auto auto auto;gap:0;min-width:0;padding:8px 8px 14px;border-radius:28px;background:var(--ol-pan2);color:var(--ink);text-align:left;box-shadow:var(--ol-card);transition:transform .12s var(--ol-e)}
${S} .olive-card:active,${S} .olive-lv:active,${S} #view .dl:active,${S} #view .tile:active,${S} #view .habit:active,${S} .mot:active{transform:scale(.975)}
${S} .olive-card.olive-cream{background:var(--ol-pan2);color:var(--ink);box-shadow:var(--ol-card)}
${S} .olive-pic{height:92px;border-radius:22px;background:var(--ol-well);display:grid;place-items:center;overflow:hidden;position:relative}
${S} .olive-cream .olive-pic{background:var(--ol-well);box-shadow:var(--ol-well-sh)}
${S} .olive-ct{display:grid;gap:2px;padding:12px 8px 0}
${S} .olive-ct b{font:300 34px/1 var(--sgf);letter-spacing:-.03em}
${S} .olive-ct span{font:500 14px/1.3 var(--sgf)}
${S} .olive-ft{display:flex;align-items:center;gap:8px;padding:8px 8px 0;min-width:0}
${S} .olive-ft i{width:8px;height:8px;border-radius:50%;flex:none;background:var(--ol-cs)}
${S} .olive-ft i.on{background:var(--accent)}
${S} .olive-ft span{font:400 12.5px/1.3 var(--sgf);color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
${S} .olive-cream .olive-ft span{color:var(--muted)}
${S} .olive-pic .sgwk{display:flex!important;align-items:flex-end;gap:6px;height:60px;width:calc(100% - 28px);margin:0}
${S} .olive-pic .sgwk .d{flex:1;display:grid;justify-items:center;align-content:end;gap:4px;height:100%}
${S} .olive-pic .sgwk .bar{display:block;width:100%;max-width:12px;border-radius:999px;background:var(--ol-cream)!important;opacity:.28}
${S} .olive-pic .sgwk .d.on .bar{background:var(--ol-cream)!important;opacity:1}
${S} .olive-pic .sgwk .lb{font:400 11px/1 var(--sgf);color:var(--muted)}
${S} .olive-pic .sgring{width:64px;height:64px;position:static!important}
${S} .olive-pic .sgring circle{fill:none;stroke:rgb(239 233 214 / .14);stroke-width:6}
${S} .olive-pic .sgring .a{stroke:var(--ol-cream);stroke-linecap:round}
${S} .olive-dial{width:120px;height:68px;margin-top:6px}
${S} .olive-dial path{fill:none;stroke:rgb(239 233 214 / .3);stroke-width:1.5;stroke-linecap:round}
${S} .olive-dial path.on{stroke:var(--ol-cream)}
${S} .olive-dial .tr{stroke:rgb(239 233 214 / .14);stroke-width:4}
${S} .olive-dial .fl{stroke:var(--accent);stroke-width:4}
${S} .olive-dial .kn{fill:var(--ol-cream);stroke:var(--ol-well);stroke-width:2}

/* ---------- a level and a cream ruler ---------- */
${S} .olive-lv{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:12px 12px;width:100%;margin:12px 0 0;padding:16px;border-radius:28px;background:var(--ol-pan);color:var(--ink);text-align:left;box-shadow:var(--ol-card);transition:transform .12s var(--ol-e)}
${S} .olive-lv .olive-sd{width:48px;height:48px;background:var(--ol-cream);color:var(--ol-ci);box-shadow:var(--ol-cream-sh)}
${S} .olive-lt{display:grid;gap:2px;min-width:0}
${S} .olive-lt b{font:500 16px/1.25 var(--sgf)}
${S} .olive-lt small{font:400 13px/1.3 var(--sgf);color:var(--muted)}
${S} .olive-pc{font:400 13px/1 var(--sgf);color:var(--muted);white-space:nowrap}
${S} .olive-pc b{font:300 28px/1 var(--sgf);letter-spacing:-.02em;color:var(--ink);margin-right:2px}
${S} .olive-rule{grid-column:1/-1;position:relative;display:block;height:36px;border-radius:999px;background:var(--ol-cream);box-shadow:inset 0 1px 0 rgb(255 255 255 / .6),0 1px 2px rgb(0 0 0 / .2);overflow:hidden}
${S} .olive-rule u{position:absolute;inset:0 16px 0 max(36px,var(--p));margin-left:12px;background:
  repeating-linear-gradient(90deg,rgb(36 37 26 / .55) 0 1.5px,transparent 1.5px 20px) 0 50%/100% 16px no-repeat,
  repeating-linear-gradient(90deg,rgb(36 37 26 / .38) 0 1.5px,transparent 1.5px 20px) 10px 50%/100% 8px no-repeat}
${S} .olive-rule i{position:absolute;left:4px;top:4px;bottom:4px;width:max(28px,calc(var(--p) - 4px));border-radius:999px;background:var(--accent);transform-origin:0 50%}
${S} .olive-rule b{position:absolute;top:8px;left:max(8px,calc(var(--p) - 24px));width:20px;height:20px;border-radius:50%;background:var(--ol-cream);box-shadow:inset 0 0 0 5px #9B9478,0 1px 2px rgb(0 0 0 / .3)}
${S} .olive-tg,${S} .chk i,${S} #view .row .chk i{position:relative;display:block!important;width:48px!important;height:28px!important;border-radius:999px;border:0!important;background:var(--ol-well)!important;box-shadow:var(--ol-well-sh);transition:background-color .18s var(--ol-e);transform:none!important}
${S} .olive-tg i,${S} .chk i::before{content:"";position:absolute;left:4px;top:4px;width:20px;height:20px;border-radius:50%;background:var(--ol-cream);box-shadow:0 1px 2px rgb(0 0 0 / .35);transition:transform .2s var(--ol-e)}
${S} .olive-tg.on,${S} .chk.on i{background:var(--accent)!important}
${S} .olive-tg.on i,${S} .chk.on i::before{transform:translateX(20px)}
${S} .chk{width:56px;height:44px;margin:0;flex:none;display:grid;place-items:center}
${S} .chk svg{display:none}
${S} .chk:active i::before{transform:translateX(6px)}
${S} .chk.on:active i::before{transform:translateX(14px)}

/* ---------- a strip of readings ---------- */
${S} .olive-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin:12px 0 0;padding:8px 0;border-radius:28px;background:var(--ol-pan);box-shadow:var(--ol-card)}
${S} .olive-st{display:grid;justify-items:center;align-content:center;gap:4px;min-height:84px;padding:4px;color:var(--ink);background:none;box-shadow:none;border-radius:16px;transition:background-color .12s}
${S} .olive-st+.olive-st{box-shadow:-1px 0 0 var(--line)}
${S} .olive-st:active{background:var(--ol-pan2)}
${S} .olive-st .ic{color:var(--muted);display:grid}
${S} .olive-st .ic svg{width:18px;height:18px}
${S} .olive-st .n{font:400 20px/1.1 var(--sgf);letter-spacing:-.02em}
${S} .olive-st .l{font:400 12px/1.2 var(--sgf);color:var(--muted)}
${S} .olive-next,${S} #view .mot{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;margin:12px 0 0!important;padding:8px 20px;border-radius:999px;background:var(--ol-pan)!important;color:var(--ink);box-shadow:var(--ol-card)!important;border:0;text-align:left;font:400 14px/1.3 var(--sgf);transition:transform .12s var(--ol-e)}
${S} .olive-next small{font:400 13px var(--sgf);color:var(--muted)}
${S} .olive-next svg{display:none}
${S} .olive-next b{font:500 15px var(--sgf);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
${S} #view .mot{padding-left:8px}
${S} #view .mot .mi{width:44px;height:44px;border-radius:50%;background:var(--ol-knob);color:var(--ink);display:grid;place-items:center;flex:none}
${S} #view .mot b{font:500 15px/1.3 var(--sgf);display:block}
${S} #view .mot small{font:400 13px/1.3 var(--sgf);color:var(--muted)}

/* ---------- cards and lists ---------- */
${S} #view :is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.banner,.empty,.wcard,.heat),${S} .banner{background:var(--ol-pan)!important;border:0!important;border-radius:28px!important;box-shadow:var(--ol-card)!important;color:var(--ink)}
${S} #view .card-s :is(.card-s,.habit,.tile,.stat,.ts-tile,.hstat,.tchip,.empty,.tcard,.dl),${S} #view .sec[data-shade] .card-s :is(.card-s,.habit,.stat,.ts-tile,.hstat,.tchip){background:var(--ol-pan2)!important;border-radius:16px!important;box-shadow:inset 0 0 0 1px rgb(239 233 214 / .05)!important}
${S} #view ul.list.rml{background:none!important;box-shadow:none!important;border-radius:0!important;padding:0;display:grid;gap:8px}
${S} #view .list{padding:4px 0}
${S} #view .row{min-height:68px;padding:8px 8px 8px 20px;gap:12px;border:0!important;position:relative;transition:background-color .12s}
${S} #view .list:not(.rml) .row+.row::before{content:"";position:absolute;left:20px;right:20px;top:0;height:1px;background:var(--line)}
${S} #view .row .chk{order:9}
${S} #view .row .meta{order:8;font:400 13px/1 var(--sgf);color:var(--muted);white-space:nowrap}
${S} #view .row .meta.soon{color:var(--accent)}
${S} #view .row .rt{font:500 16px/1.3 var(--sgf);color:var(--ink)}
${S} #view .row.done .rt{color:var(--muted);opacity:1;text-decoration-thickness:1px}
${S} #view .row .rowbtn{gap:4px;min-height:44px;justify-content:center}
${S} #view .row .rowbtn:active{opacity:.7}
${S} #view .rm-m{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
${S} #view .rm-m span{font:400 13px/1.2 var(--sgf)!important;color:var(--muted)}
${S} #view .rm-m .tdy{color:var(--ink2)}
${S} #view ul.rml>li.row{border-radius:999px!important;background:var(--ol-pan)!important;box-shadow:var(--ol-card)!important;padding:8px 8px 8px 12px;min-height:72px}
${S} #view li.row.rmd .rm-b{width:48px;height:48px;border-radius:50%;flex:none;display:grid;place-items:center;background:var(--ol-knob)!important;color:var(--ink)!important;box-shadow:inset 0 1px 0 rgb(239 233 214 / .12)!important;animation:none!important}
${S} #view .list:not(.rml)>li.row.rmd{padding-left:12px}
${S} .lvb{height:14px}
${S} .lvt{font:500 12px/20px var(--sgf)!important;letter-spacing:0!important;gap:6px}
/* quiet, elevated, unmistakable: Low sinks, High gets the amber, Urgent and overdue get the one hot colour */
${S} #view li.row.rmd.lv-Low,${S} #view li.row.rmd.lv-Normal,${S} #view li.row.rmd.lv-High,${S} #view li.row.rmd.lv-Urgent,${S} #view li.row.lvr:not(.rmd){background-image:none!important}
${S} #view li.row.rmd.lv-Low .rt{opacity:1;color:var(--ink2);font-weight:400!important}
${S} #view li.row.rmd.lv-Low .rm-b{background:transparent!important;box-shadow:var(--ol-ring)!important;color:var(--muted)!important}
${S} #view li.row.rmd.lv-High .rm-b{background:var(--accent)!important;color:var(--accent-ink)!important}
${S} #view li.row.rmd.lv-High .rm-m b.lvt{color:var(--accent)!important;background:none;padding:0}
${S} #view li.row.rmd.lv-Low .rm-m b.lvt{color:var(--muted)!important}
${S} #view ul.rml>li.row.lv-High{box-shadow:inset 0 0 0 1.5px rgb(232 181 107 / .55),0 16px 28px -20px rgb(0 0 0 / .5)!important}
${S} #view li.row.olive-solid:not(.done){background:var(--ol-hot)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .28),0 1px 2px rgb(0 0 0 / .25),0 16px 28px -18px rgb(0 0 0 / .6)!important;border-radius:999px!important}
${S} #view .list:not(.rml)>li.row.olive-solid:not(.done){margin:4px 6px;padding-left:6px;padding-right:2px}
${S} #view .list:not(.rml)>li.row.olive-solid:not(.done)::before,${S} #view .list:not(.rml)>li.row.olive-solid:not(.done)+.row::before{display:none}
${S} #view li.row.olive-solid:not(.done) :is(.rt,.rm-m span,.meta){color:var(--ol-hot-ink)!important}
${S} #view li.row.olive-solid:not(.done) .rm-b{background:var(--ol-cream)!important;color:var(--ol-ci)!important;box-shadow:var(--ol-cream-sh)!important}
${S} #view li.row.olive-solid:not(.done) :is(.rm-m b.lvt,.lvt,.rm-m .late,.meta.late){background:var(--ol-hot-ink)!important;color:#FBE3D9!important;padding:0 8px;border-radius:999px}
${S} #view li.row.olive-solid:not(.done) .chk i{background:var(--ol-hot-ink)!important;box-shadow:none}
/* an Urgent item that is not the one pressing thing keeps the hot colour as a ring and a hot dot only */
${S} #view li.row:is(.olive-dup,.lv-Urgent:not(.olive-solid)):not(.done){background:var(--ol-pan)!important;box-shadow:inset 0 0 0 1.5px var(--ol-hot),0 16px 28px -20px rgb(0 0 0 / .5)!important;border-radius:999px!important}
${S} #view li.row:is(.olive-dup,.lv-Urgent:not(.olive-solid)):not(.done) .rm-b{background:var(--ol-hot)!important;color:var(--ol-hot-ink)!important}
${S} #view li.row:is(.olive-dup,.lv-Urgent:not(.olive-solid)):not(.done) .rm-m b.lvt{background:var(--ol-hot)!important;color:var(--ol-hot-ink)!important;padding:0 8px;border-radius:999px}
${S} #view li.row:is(.olive-dup,.lv-Urgent:not(.olive-solid)):not(.done) .rt{color:var(--ink)!important}
${S} #view li.row:not(.lv-Urgent):not(.olive-solid):not(.done) .rm-m .late,${S} #view li.row:not(.lv-Urgent):not(.olive-solid):not(.done) .meta.late{background:var(--ol-hot);color:var(--ol-hot-ink)!important;font-weight:500!important;padding:0 8px;line-height:20px!important;border-radius:999px}
${S} #view ul.rml>li.row:not(.lv-Urgent):not(.olive-solid):not(.done):has(.rm-m .late){box-shadow:inset 0 0 0 1.5px var(--ol-hot),0 16px 28px -20px rgb(0 0 0 / .5)!important}
${S} #view li.row.lvr:not(.rmd).lv-High{box-shadow:none!important}
${S} #view li.row.lvr:not(.rmd).lv-High .lvt{color:var(--accent)}
${S} #view li.row.lvr:not(.rmd).lv-Low{box-shadow:none!important}
${S} #view li.row.lvr:not(.rmd).lv-Low .lvt{color:var(--muted)}

/* deadlines: picture cards with the time left as the picture */
${S} #view .dls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
${S} #view .dl{display:grid;grid-template-rows:auto auto auto;align-content:start;gap:0;padding:8px 8px 14px!important;background:var(--ol-pan2)!important;text-align:left;min-height:0;height:auto;transition:transform .12s var(--ol-e)}
${S} #view .dl .cd-l{display:flex;align-items:baseline;justify-content:center;gap:4px;height:72px;padding-top:22px;border-radius:22px;background:var(--ol-well);color:var(--ink);margin:0}
${S} #view .dl .cd-l span{font:300 30px/1 var(--sgf)!important;letter-spacing:-.03em!important;color:var(--ink)}
${S} #view .dl .cd-l small{font:400 14px/1 var(--sgf)!important;color:var(--muted)}
${S} #view .dl .dl-t{font:500 14px/1.3 var(--sgf)!important;padding:12px 8px 0;margin:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:var(--ink)}
${S} #view .dl .dl-s{font:400 12.5px/1.3 var(--sgf)!important;color:var(--muted);padding:6px 8px 0 24px;margin:0;position:relative}
${S} #view .dl .dl-s::before{content:"";position:absolute;left:8px;top:10px;width:8px;height:8px;border-radius:50%;background:var(--u,var(--accent))}
${S} #view .dl .dl-bar{display:none}

/* habits: a switch, or a level and a ruler */
${S} #view .habits{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:1fr;gap:12px}
${S} #view .habit{display:grid!important;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto auto;align-items:center;justify-items:start;gap:0 10px;padding:14px!important;min-height:0;height:auto;text-align:left;align-content:space-between;transition:transform .12s var(--ol-e)}
${S} #view .habit .hring{grid-area:1/1/3/2;width:38px;height:38px;border-radius:50%;background:var(--ol-knob)!important;display:grid;place-items:center;color:var(--ink)}
${S} #view .habit.olive-done .hring{background:var(--ol-cream)!important;color:var(--ol-ci)}
${S} #view .habit .hring>span{background:none!important;display:grid;place-items:center;width:auto;height:auto;color:inherit}
${S} #view .habit .hring svg{width:18px;height:18px}
${S} #view .habit>b{grid-area:1/2;min-width:0;width:100%;font:500 16px/1.25 var(--sgf)!important;align-self:end;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
${S} #view .habit>small{grid-area:2/2;font:400 12px/1.3 var(--sgf)!important;color:var(--muted);align-self:start;min-width:0;width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} #view .habit .olive-hx{grid-area:3/1/4/3;justify-self:stretch;display:flex;justify-content:flex-end;margin-top:14px}
${S} #view .habit .olive-rule{flex:1;height:28px}
${S} #view .habit .olive-rule b{top:4px;left:max(4px,calc(var(--p) - 24px))}
${S} #view .habit.hmore{align-content:center;background:transparent!important;box-shadow:var(--ol-ring)!important}
${S} #view .habit.hmore .hring{background:transparent!important;box-shadow:var(--ol-ring)}

/* tiles and the per-tab summary card */
${S} #view .tiles{gap:8px}
${S} #view .tile{padding:16px 12px!important;gap:12px;transition:transform .12s var(--ol-e)}
${S} #view .tile b{font-size:22px!important}
${S} #view .tile b small{display:inline!important;margin-left:3px;font-size:12.5px!important;color:var(--muted)}
${S} #view .tile .ring{color:var(--accent)}
${S} .hero,${S} .hero[class*=" h-"],${S} .journ-hero{background:var(--ol-pan)!important;color:var(--ink)!important;border-radius:28px!important;box-shadow:var(--ol-card)!important;padding:20px!important;margin-top:20px!important}
${S} .hero .a3d,${S} .hero .hart{display:none!important}
${S} .hero .cap{font:400 14px/1.3 var(--sgf)!important;color:var(--muted)!important}
${S} .hero .big,${S} .hero[class*=" h-"] .big{font:300 64px/1 var(--sgf)!important;letter-spacing:-.035em!important;margin:8px 0 4px!important;color:var(--ink)!important}
${S} .hero .lead,${S} .hero:has(>.a3d) .lead,${S} .hero.hasph .lead{font:400 15px/1.4 var(--sgf)!important;color:var(--muted)!important;max-width:none!important}
${S} .hero .lead b{font-weight:500;color:var(--ink)}
${S} .hero-stats{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:0!important;border:0!important;margin-top:16px!important;padding:12px 0!important;border-radius:22px;background:var(--ol-well);box-shadow:var(--ol-well-sh)}
${S} .hero-stats>div{padding:0 16px;min-width:0}
${S} .hero-stats>div+div{box-shadow:-1px 0 0 var(--line)}
${S} .hero-stats b,${S} .hero .hero-stats b{font:400 22px/1.2 var(--sgf)!important;color:var(--ink)!important}
${S} .hero-actions{display:flex!important;gap:8px;margin-top:12px!important}
${S} .hero .pill,${S} .pill{flex:1;height:56px!important;border-radius:999px;font:500 15px var(--sgf)!important;letter-spacing:0!important;transition:transform .12s var(--ol-e),background-color .12s!important;min-width:0;padding:0 16px}
${S} .pill:active{transform:scale(.97)!important}
${S} .hero .pill.glassy,${S} .pill.glassy{background:transparent!important;color:var(--ink)!important;box-shadow:var(--ol-ring)!important}
/* the main action of a card is the bar again: label, chevrons, round cream button */
${S} .hero .pill.light,${S} .hero[class*=" h-"]:not(.h-today) .pill.light,${S} .pill.light{background:var(--ol-well)!important;color:var(--ink)!important;box-shadow:var(--ol-well-sh)!important;justify-content:flex-start;padding:0 6px 0 20px;gap:8px}
${S} .pill.light svg{order:3;box-sizing:border-box;width:44px!important;height:44px!important;padding:12px;border-radius:50%;background:var(--ol-cream);color:var(--ol-ci);stroke:var(--ol-ci);flex:none;margin-left:auto}
${S} .hero-actions .pill.light:only-child::after{content:"";order:2;width:8px;height:8px;border-top:1.5px solid var(--muted);border-right:1.5px solid var(--muted);transform:rotate(45deg);margin-left:auto;flex:none}
${S} .hero-actions .pill.light:only-child svg{margin-left:8px}
${S} .hero .pill.light *,${S} .hero .pill.light{color:var(--ink)!important}
${S} .hero .pill.light svg{color:var(--ol-ci)!important}
${S} .link{background:transparent!important;border:0!important;box-shadow:none!important;color:var(--ink2)!important;font:400 14px var(--sgf)!important;min-height:44px;height:44px;padding:0 4px;gap:6px;transition:opacity .12s}
${S} .link:active{opacity:.6}
${S} #view .card-s .link,${S} #view .card-s .seg2{background:transparent!important}
${S} #view p.small,${S} #view .small,${S} #view .hint{font:400 13.5px/1.45 var(--sgf)!important;color:var(--muted)!important}
${S} .banner{border-radius:28px!important;padding:12px 12px 12px 16px;margin:12px 0 0!important;font:400 13.5px/1.4 var(--sgf)}
${S} .banner button:not(.bkx){background:transparent!important;color:var(--ink)!important;box-shadow:var(--ol-ring)!important;border-radius:999px;font:500 14px var(--sgf)!important;min-height:44px}
${S} .banner .bkx{background:transparent!important;box-shadow:none!important;color:var(--muted)!important}
${S} #sampleBar{margin:0 0 4px!important}

/* ---------- calendar ---------- */
${S} .tray-l{margin:0 -16px;padding:0 16px 4px;scroll-padding:0 16px}
${S} .cal-f{display:flex;gap:8px;margin:12px 0}
${S} .cal-f button{height:44px;padding:0 14px;border-radius:999px;background:transparent!important;color:var(--muted)!important;font:400 14px var(--sgf)!important;box-shadow:inset 0 0 0 1px rgb(239 233 214 / .2)!important;border:0;gap:8px;transition:transform .12s var(--ol-e),background-color .16s}
${S} .cal-f button[aria-pressed="true"]{background:var(--ol-knob)!important;color:var(--ink)!important;box-shadow:inset 0 1px 0 rgb(239 233 214 / .12)!important}
${S} .cal-f button:active{transform:scale(.96)}
${S} .cal-f i{width:8px;height:8px;border-radius:50%;background:var(--muted)!important}
${S} .cal-f i.k-class{background:var(--ol-cream)!important}${S} .cal-f i.k-meeting{background:#A9B58A!important}${S} .cal-f i.due{background:var(--accent)!important}
${S} #view .wk{padding:12px!important}
${S} .wk-top b{font:500 16px var(--sgf)}
${S} .wk-nav{width:44px;height:44px;border-radius:50%;background:transparent!important;box-shadow:var(--ol-ring)!important;color:var(--ink);border:0;display:grid;place-items:center;transition:transform .12s var(--ol-e),background-color .12s}
${S} .wk-nav:active{transform:scale(.94);background:var(--ol-knob)!important}
${S} .wk-hours span{font:400 11.5px var(--sgf);color:var(--muted)}
${S} .wk .blk{background:var(--ol-knob)!important;border:0!important;border-left:0!important;border-radius:12px!important;color:var(--ink)!important;box-shadow:inset 0 1px 0 rgb(239 233 214 / .12)}
${S} .wk .blk.k-class{background:var(--ol-cream)!important;color:var(--ol-ci)!important}
${S} .wk .blk.k-class *{color:var(--ol-ci)!important}
${S} .wk .blk.k-meeting{background:#7C8562!important}
${S} .wk .blk small{color:inherit!important;opacity:.85}
${S} .wk .nowline{background:var(--ol-hot)!important}
${S} .wk .nowline::before{background:var(--ol-hot)!important}
${S} .wk-head .wd{border-radius:16px;color:var(--ink)}
${S} .wk-head:has(>.wd:nth-child(7)){grid-template-columns:28px repeat(7,minmax(0,1fr))!important}
${S} .wk-cols:has(>:nth-child(7)){grid-template-columns:repeat(7,minmax(0,1fr))!important}
${S} .wk-head .wd{min-width:0}
${S} .wk-head .wd.on,${S} .day.on{background:var(--ol-cream)!important;color:var(--ol-ci)!important;box-shadow:var(--ol-cream-sh)!important}
${S} .wk-head .wd.on b,${S} .wd.on.today b,${S} .wd.on span,${S} .day.on .cap,${S} .day.on *{color:var(--ol-ci)!important}
${S} .wk-head .wd.today:not(.on) b{color:var(--accent)!important}
${S} .mgrid{gap:4px 0}
${S} .mgrid .mh{font:400 12px var(--sgf);color:var(--muted)}
${S} .mgrid .mc{min-height:48px;border-radius:50%!important;aspect-ratio:1;justify-self:center;width:min(100%,46px);background:transparent!important;color:var(--ink);transition:background-color .12s}
${S} .mgrid .mc b{font:400 15px var(--sgf)!important}
${S} .mgrid .mc.out{opacity:.45}
${S} .mgrid .mc.today:not(.on){box-shadow:var(--ol-ring)!important}
${S} .mgrid .mc.on{background:var(--ol-cream)!important;color:var(--ol-ci)!important;box-shadow:var(--ol-cream-sh)!important}
${S} .mgrid .mc.on b{color:var(--ol-ci)!important}
${S} .mgrid .mc:active{background:var(--ol-knob)!important}
${S} .mgrid .mc .dots i{background:var(--muted)!important;width:4px;height:4px}
${S} .mgrid .mc .dots i.k-class{background:var(--ol-cream)!important}${S} .mgrid .mc .dots i.k-meeting{background:#A9B58A!important}${S} .mgrid .mc .dots i.due{background:var(--accent)!important}
${S} .mgrid .mc.on .dots i{background:var(--ol-cs)!important}
${S} #view .tray{padding:16px!important}
${S} .tray-h b{font:500 16px var(--sgf)}
${S} #view .tchip{border-radius:16px!important;background:var(--ol-pan2)!important}

/* ---------- the dock: one dark track, the chosen tab a cream pill, + the knob at its end ---------- */
${S} .dock::before{display:none!important}
${S}[data-lay="port"] .dock-in{gap:4px;padding:6px;border-radius:999px;background:var(--ol-well);box-shadow:inset 0 1px 0 rgb(239 233 214 / .08),inset 0 0 0 1px rgb(239 233 214 / .05),0 1px 2px rgb(0 0 0 / .3),0 18px 32px -12px rgb(0 0 0 / .65);pointer-events:auto}
${S}[data-lay="port"] .tabs{display:flex!important;gap:2px;padding:0!important;background:none!important;box-shadow:none!important;border-radius:0;height:56px;min-width:0}
${S}[data-lay="port"] .tabs .ind,${S}[data-lay="port"] .tabs .ind.lens{top:0;height:56px;border-radius:999px;background:var(--ol-cream)!important;box-shadow:var(--ol-cream-sh)!important;transition:none}
${S}[data-lay="port"] .tabs button{flex:none;width:46px;height:56px;flex-direction:row;gap:6px;color:var(--bar-ink)!important;font:500 14px/1 var(--sgf)!important;letter-spacing:0!important;transform:none;transition:color .16s!important;border-radius:999px}
${S}[data-lay="port"] .tabs button span{display:none}
${S}[data-lay="port"] .tabs button svg.i{width:21px;height:21px;stroke-width:1.6}
${S}[data-lay="port"] .tabs button.on{flex:1;color:var(--ol-ci)!important}
${S}[data-lay="port"] .tabs button.on span{display:block}
${S}[data-lay="port"] .tabs button:not(.on):active{color:var(--ink)!important}
${S}[data-lay="port"] .tabs button:not(.on):active svg{transform:scale(.9)}
${S} .tabs button.under{transform:none!important;color:var(--ink)!important}
${S} .tabs.lensing button.on{color:var(--bar-ink)!important}
${S} .tabs .ind.lens::before,${S} .tabs .ind.lens::after{display:none!important}
${S} .tabs .ind.lens .lmag,${S} .tabs .ind.lens .lmag *{color:var(--ol-ci)!important}
${S} .fab{width:56px!important;height:56px!important;background:var(--ol-cream)!important;color:var(--ol-ci)!important;box-shadow:var(--ol-cream-sh)!important;transition:transform .12s var(--ol-e),background-color .12s!important}
${S} .fab svg,${S} .fab svg.i{stroke:var(--ol-ci);width:24px;height:24px;stroke-width:1.8}
${S} .fab:active{transform:scale(.92)!important;background:var(--ol-cream2)!important}
${S}:not([data-lay="port"]) .tabs{background:var(--ol-well)!important;box-shadow:var(--ol-well-sh)!important}
${S}:not([data-lay="port"]) .tabs .ind{background:var(--ol-cream)!important;box-shadow:var(--ol-cream-sh)!important}
${S}:not([data-lay="port"]) .tabs button{color:var(--bar-ink)!important;font-weight:500}
${S}:not([data-lay="port"]) .tabs button.on{color:var(--ol-ci)!important}

/* ---------- sheets: rise from the bottom edge, large light title, the bar to finish ---------- */
${S} .wrap .scrim{background:rgb(18 18 11 / .66)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
${S} .sheet{background:linear-gradient(180deg,#4B4A35 0,#3B3A2A 220px) #3B3A2A!important;box-shadow:inset 0 1px 0 rgb(239 233 214 / .1),0 -1px 2px rgb(0 0 0 / .2)!important;padding:12px 16px 24px!important;border-radius:28px 28px 0 0!important;color:var(--ink);-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
${S} .sheet.m-bottom{transition:transform .38s var(--ol-e),opacity .2s ease!important}
${S} .sheet.m-bottom,${S} .sheet.m-bottom.tall{left:0!important;right:0!important;bottom:0!important;max-width:none!important;border-radius:28px 28px 0 0!important;padding-bottom:calc(24px + env(safe-area-inset-bottom,0px))!important}
${S} .wrap.closing .sheet{transition:transform .26s cubic-bezier(.4,0,.8,.4),opacity .22s ease!important}
${S} #sheetBody>*{transition:opacity .26s ease,transform .34s var(--ol-e)!important}
${S} .wrap:not(.open) #sheetBody>*{opacity:0;transform:translateX(24px)!important}
${S} .grab{width:44px;height:4px;margin:0 auto 16px;background:rgb(239 233 214 / .35)!important}
${S} .sheet .sh-h{margin:0 0 20px;align-items:center;min-height:48px}
${S} .sheet .x,${S} .x{width:44px;height:44px;border-radius:50%;background:transparent!important;color:var(--ink)!important;box-shadow:var(--ol-ring)!important;border:0;transition:transform .12s var(--ol-e),background-color .12s}
${S} .sheet .x:active{transform:scale(.94);background:var(--ol-knob)!important}
${S} .fld{gap:8px;margin:0 0 16px}
${S} .fld>span,${S} .fld legend,${S} .ad-cap,${S} .ad-h,${S} .caf-gh,${S} .sheet .set-grp{font:400 13.5px/1.2 var(--sgf)!important;letter-spacing:0!important;text-transform:none!important;color:var(--muted)!important}
${S} input,${S} textarea,${S} select,${S} .sel-btn,${S} .caf-at input,${S} .caf-er input{background:var(--ol-well)!important;color:var(--ink)!important;border:0!important;border-radius:12px!important;box-shadow:var(--ol-well-sh)!important;font:400 16px var(--sgf)!important}
${S} input::placeholder,${S} textarea::placeholder{color:#A9A58E}
${S} input:focus,${S} textarea:focus,${S} .sel-btn:focus-visible{box-shadow:inset 0 0 0 1.5px var(--ol-cream)!important;outline:0}
${S} :focus-visible{outline:2px solid var(--ol-cream);outline-offset:2px}
${S} input[type="checkbox"],${S} input[type="radio"],${S} input[type="range"]{box-shadow:none!important;background:none!important;accent-color:var(--accent)}
${S} .sh-actions{gap:8px;margin-top:20px}
${S} .primary{height:60px!important;border-radius:999px;background:var(--ol-cream)!important;color:var(--ol-ci)!important;font:500 16px var(--sgf)!important;letter-spacing:0;box-shadow:var(--ol-cream-sh)!important;transition:transform .12s var(--ol-e),background-color .12s!important}
${S} .primary:active{transform:scale(.97)!important;background:var(--ol-cream2)!important}
${S} .primary svg{stroke:currentColor}
/* a lone main action is the bar: label, chevrons, the round cream button with its arrow */
${S} .sheet .sh-actions>.primary:only-child,${S} .sheet form .sh-actions>.primary:last-child:first-child{justify-content:flex-start;gap:8px;padding:0 6px 0 24px;background:var(--ol-well)!important;color:var(--ink)!important;box-shadow:var(--ol-well-sh)!important}
${S} .sheet .sh-actions>.primary:only-child::before{content:"";order:2;margin-left:auto;width:8px;height:8px;border-top:1.5px solid var(--muted);border-right:1.5px solid var(--muted);transform:rotate(45deg);box-shadow:5px -5px 0 -1.5px transparent}
${S} .sheet .sh-actions>.primary:only-child::after{content:"\\2192\\FE0E";order:3;margin-left:8px;width:48px;height:48px;flex:none;border-radius:50%;display:grid;place-items:center;background:var(--ol-cream);color:var(--ol-ci);font:400 20px/1 -apple-system,system-ui,sans-serif;box-shadow:var(--ol-cream-sh);transition:transform .16s var(--ol-e)}
${S} .sheet .sh-actions>.primary:only-child:active{background:var(--ol-well)!important;transform:none!important}
${S} .sheet .sh-actions>.primary:only-child:active::after{transform:translateX(-6px) scale(.94)}
${S} .secondary,${S} .sheet .ghost,${S} .sheet [data-introplay],${S} .danger{height:60px;border-radius:999px;background:transparent!important;color:var(--ink)!important;font:500 15px var(--sgf)!important;box-shadow:var(--ol-ring)!important;transition:transform .12s var(--ol-e),background-color .12s!important}
${S} .secondary:active,${S} .sheet .ghost:active{transform:scale(.97)!important;background:var(--ol-knob)!important}
${S} .danger{color:var(--ol-hot-tx)!important;box-shadow:inset 0 0 0 1px rgb(242 106 69 / .6)!important}
${S} #view .card-s .secondary{height:52px}
/* importance: four round buttons, label beneath; each level in its own weight of colour */
${S} .lvpick{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:12px 4px;border-radius:22px;background:var(--ol-well)!important;box-shadow:var(--ol-well-sh)}
${S} .lvpick button{display:grid!important;justify-items:center;gap:8px;height:auto!important;min-height:84px;padding:0;background:none!important;box-shadow:none!important;border:0!important;color:var(--ink2)!important;font:400 13px/1.2 var(--sgf)!important;border-radius:16px}
${S} .lvpick button>:first-child{box-sizing:border-box;width:56px;height:56px;border-radius:50%;background:var(--ol-knob);color:var(--ink);display:flex;align-items:flex-end;justify-content:center;padding:0 0 21px;box-shadow:inset 0 1px 0 rgb(239 233 214 / .12);transition:transform .12s var(--ol-e),background-color .16s}
${S} .lvpick button>svg:first-child{padding:18px}
${S} .lvpick button:active>:first-child{transform:scale(.92)}
${S} .lvpick button[aria-pressed="true"]{color:var(--ink)!important;font-weight:500!important}
${S} .lvpick button[aria-pressed="true"]>:first-child{background:var(--ol-cream);color:var(--ol-ci);box-shadow:var(--ol-cream-sh)}
${S} .lvpick button.sw-High[aria-pressed="true"]>:first-child{background:var(--accent)}
${S} .lvpick button.sw-Urgent[aria-pressed="true"]>:first-child{background:var(--ol-hot);color:var(--ol-hot-ink)}
/* the + sheet: most used as picture cards that scroll sideways, the rest as pills by area */
${S} .sheet .ad-top{display:flex!important;gap:12px;overflow-x:auto;scrollbar-width:none;margin:8px -16px 0;padding:0 16px 4px}
${S} .sheet .ad-top::-webkit-scrollbar{display:none}
${S} .sheet .ad-big{flex:none;width:136px;height:auto!important;display:grid!important;grid-template-rows:auto auto auto;justify-items:start;gap:0;padding:8px 8px 14px!important;border-radius:28px!important;background:var(--ol-pan2)!important;box-shadow:var(--ol-card)!important;color:var(--ink);text-align:left;transition:transform .12s var(--ol-e)}
${S} .sheet .ad-big:first-child{background:var(--ol-cream)!important;color:var(--ol-ci);box-shadow:var(--ol-cream-sh)!important}
${S} .sheet .ad-big:active{transform:scale(.96)}
${S} .sheet .ad-big .ad-i{justify-self:stretch;width:100%!important;height:76px!important;border-radius:22px!important;background:var(--ol-well)!important;color:var(--ink)!important;box-shadow:none!important;display:grid;place-items:center}
${S} .sheet .ad-big:first-child .ad-i{background:var(--ol-cream2)!important;color:var(--ol-ci)!important}
${S} .sheet .ad-big .ad-i svg{width:28px;height:28px;stroke-width:1.4}
${S} .sheet .ad-big .ad-l{font:500 15px/1.3 var(--sgf)!important;padding:12px 8px 0;color:inherit}
${S} .olive-as{display:flex;align-items:center;gap:8px;font:400 12.5px/1.3 var(--sgf)!important;color:var(--muted)!important;padding:4px 8px 0}
${S} .olive-as i{width:8px;height:8px;border-radius:50%;background:var(--accent)}
${S} .sheet .ad-big:first-child .olive-as{color:var(--ol-cs)!important}
${S} .sheet .ad-big:first-child .olive-as i{background:var(--ol-ci)}
${S} .sheet .ad-q{margin-top:20px}
${S} .qbar,${S} .jw-in{height:60px;border-radius:999px!important;background:var(--ol-well)!important;box-shadow:var(--ol-well-sh)!important;padding:0 6px 0 20px!important;border:0!important}
${S} .qbar input{background:none!important;box-shadow:none!important;border-radius:0!important}
${S} .qbar .qbi{color:var(--muted)}
${S} .qbar button,${S} .jw-in button{width:48px!important;height:48px!important;border-radius:50%!important;background:var(--ol-cream)!important;color:var(--ol-ci)!important;box-shadow:var(--ol-cream-sh);transition:transform .12s var(--ol-e)}
${S} .qbar button:active{transform:scale(.92)}
${S} .sheet .ad-g{margin-top:20px}
${S} .sheet .ad-h{margin:0 4px 12px}
${S} .sheet .ad-h i{display:none}
${S} .sheet .ad-row{gap:8px}
${S} .sheet .ad-pill{height:44px!important;padding:0 16px 0 12px!important;gap:8px;border-radius:999px;background:transparent!important;color:var(--ink)!important;font:400 15px var(--sgf)!important;box-shadow:var(--ol-ring)!important;transition:transform .12s var(--ol-e),background-color .12s}
${S} .sheet .ad-pill:active{transform:scale(.96);background:var(--ol-knob)!important}
${S} .sheet .ad-pill .ad-i{width:20px!important;height:20px!important;background:none!important;color:var(--ink2)!important}
/* settings and the design picker */
${S} .sheet .navrow{background:var(--ol-pan)!important;min-height:64px;padding:8px 16px 8px 8px!important}
${S} .sheet .navrow .ico{width:48px!important;height:48px!important;border-radius:50%!important;background:var(--ol-knob)!important;color:var(--ink)!important}
${S} .sheet .navrow .t{font:500 16px var(--sgf)!important}
${S} .sheet .navrow .t small{font:400 13px var(--sgf)!important;color:var(--muted)}
${S} .sheet .navrow:active{background:var(--ol-pan2)!important}
${S} .sheet .set-grp+.navrow{border-radius:28px 28px 0 0!important}
${S} .sheet .navrow:has(+.set-grp),${S} .sheet .navrow:last-child{border-radius:0 0 28px 28px!important}
${S} .sheet .set-grp+.navrow:has(+.set-grp),${S} .sheet .set-grp+.navrow:last-child{border-radius:28px!important}
${S} .dzr,${S} .dzo{background:var(--ol-pan)!important;border-radius:22px!important;box-shadow:var(--ol-card)}
${S} .dzo{border-radius:999px!important;min-height:64px;padding:8px 20px}
${S} .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 1.5px var(--ol-cream)!important}
${S} .dzn b,${S} .dzo b{font-weight:500!important}
${S} .dzc{color:var(--ink)!important;font-weight:500}
/* caffeine */
${S} .caf-l button{border:0!important;box-shadow:none!important;border-radius:999px!important;min-height:60px;padding:6px 20px 6px 6px!important;background:transparent!important;transition:background-color .12s}
${S} .caf-l button:active{background:var(--ol-pan)!important}
${S} .caf-l button[aria-pressed="true"]{background:var(--ol-cream)!important;color:var(--ol-ci)!important;box-shadow:var(--ol-cream-sh)}
${S} .caf-l button[aria-pressed="true"] *{color:var(--ol-ci)!important}
${S} .caf-di{width:48px!important;height:48px!important;border-radius:50%!important;background:var(--ol-knob)!important;color:var(--ink)!important}
${S} .caf-l button[aria-pressed="true"] .caf-di{background:var(--ol-ci)!important;color:var(--ol-cream)!important}
${S} .caf-l button[aria-pressed="true"] .caf-di *{color:var(--ol-cream)!important}
${S} .caf-ln small{color:var(--muted)}
${S} .caf-dd{border-radius:999px!important;background:var(--ol-well)!important;box-shadow:var(--ol-well-sh)!important;min-height:60px;padding:6px 16px 6px 6px!important;border:0!important}
${S} #view .caf-go{height:60px!important;padding:0 24px;flex:none}
${S} .cg-m.bed path{stroke:var(--muted)}${S} .cg-m.bed text{fill:var(--muted)}${S} .cg-z circle{fill:var(--ol-pan2)}${S} .cg-as{color:var(--muted)}
${S} .cg-m.rdy path{stroke:var(--good)}${S} .cg-m.rdy text{fill:var(--good)}
${S} .cg-l,${S} .cg-l.hot{stroke:var(--accent)}${S} .cg-dot{fill:var(--accent)}${S} .cg-wired{fill:var(--accent)}
${S} .toast{background:var(--ol-cream)!important;color:var(--ol-ci)!important;font:500 14.5px var(--sgf)!important;border:0!important;border-radius:999px!important;box-shadow:0 1px 2px rgb(0 0 0 / .3),0 14px 28px -10px rgb(0 0 0 / .6)!important}
${S} .toast button{color:var(--ol-ci)!important;font-weight:500!important;box-shadow:inset 0 0 0 1px rgb(36 37 26 / .35);border-radius:999px;background:none!important}
${S} .tip{background:var(--ol-cream)!important;color:var(--ol-ci)!important}
${S} .menu{background:#3B3A2A!important;box-shadow:inset 0 0 0 1px rgb(239 233 214 / .08),0 18px 32px -12px rgb(0 0 0 / .6)!important;border-radius:22px!important}
${S} #view .folder.on,${S} #view .folder.card-s.on{background:var(--ol-cream)!important;color:var(--ol-ci)!important;box-shadow:var(--ol-cream-sh)!important}
${S} #view .folder.on b,${S} #view .folder.on .cap,${S} #view .folder.on span{color:var(--ol-ci)!important}
${S} #view .folder .ico{border-radius:50%!important;background:var(--ol-knob)!important;color:var(--ink)!important}
${S} #view .folder.on .ico{background:var(--ol-ci)!important;color:var(--ol-cream)!important}
${S} #view .folder.new{border-radius:28px!important;background:transparent!important;box-shadow:var(--ol-ring)!important;border:0!important;color:var(--ink2)}
${S} .cw-b{background:var(--line)}
${S} .fdw-d.on{color:var(--accent-ink)!important}
${S} #tryNext{color:var(--accent-ink)!important;font-weight:500!important}

${S}[data-ltab]:not([data-ltab="today"]) #top .hello h1{display:none!important}
${S}[data-ltab]:not([data-ltab="today"]) #top .hello .cap{font:500 16px/1.2 var(--sgf)!important;color:var(--ink)!important}
${S} .hero .hero-actions .pill.light:not(:only-child):not(#o){background:var(--ol-cream)!important;color:var(--ol-ci)!important;box-shadow:var(--ol-cream-sh)!important;justify-content:center;padding:0 12px}
${S} .hero .hero-actions .pill.light:not(:only-child):not(#o) *,${S} .hero .hero-actions .pill.light:not(:only-child):not(#o) svg{color:var(--ol-ci)!important;stroke:var(--ol-ci)}
${S} .hero .hero-actions .pill.light:not(:only-child):not(#o) svg{order:0;width:16px!important;height:16px!important;padding:0;background:none;margin:0;border-radius:0}
${S} .hero-actions .pill{padding:0 10px;font-size:14px!important;gap:6px}
${S} #view .dl .cd-l{display:grid!important;grid-auto-flow:column;place-content:center;align-items:baseline;padding:0!important;height:72px!important;min-height:72px;width:100%;position:static!important;line-height:1!important}

${S} #view .olive-bt small{color:inherit!important;font-weight:400!important}
${S} #view .olive-cnt small{color:var(--ink)!important}
${S} #view .cw-more{min-height:44px;color:var(--ink2)}
${S} #view .ilq{min-height:44px;min-width:56px;border-radius:999px;background:var(--ol-cream)!important;color:var(--ol-ci)!important;font:500 13px var(--sgf)!important}
${S} .sheet .secondary{flex:1 0 auto;padding:0 20px}
${S} .hero .fdp{border-radius:22px!important;background:var(--ol-pan2)!important;color:var(--ink)!important}
${S} .hero .fdp.on,${S} .hero .fdp[aria-pressed="true"]{background:var(--ol-cream)!important;color:var(--ol-ci)!important;box-shadow:var(--ol-cream-sh)!important}
${S} .hero .fdp.on *,${S} .hero .fdp[aria-pressed="true"] *{color:var(--ol-ci)!important}
${S} .hero .fdp .fill{background:var(--accent)!important;opacity:.5}
${S} .hero .fd-nav button{width:44px;height:44px;background:transparent!important;box-shadow:var(--ol-ring)!important;color:var(--ink)!important}
${S} .hero .fd-add{min-width:44px;min-height:44px}

/* ---------- the opening ---------- */
${S} #sgx .olive-x{position:absolute;inset:0;background:linear-gradient(180deg,#5E5C44 0,#46452F 46%,#2B2B1E 100%);overflow:hidden;color:#F3EEDD}
${S} #sgx .olive-xa,${S} #sgx .olive-xa svg{position:absolute;inset:0;width:100%;height:100%}
${S} #sgx .olive-ar.a{fill:#55533C}${S} #sgx .olive-ar.b{fill:#625F45}${S} #sgx .olive-ar.c{fill:#726E51}
${S} #sgx .lamp{fill:#EFE9D6}${S} #sgx .cord{stroke:rgb(239 233 214 / .5);stroke-width:1;fill:none}
${S} #sgx .olive-xa::after{content:"";position:absolute;left:0;right:0;bottom:0;height:62%;background:linear-gradient(180deg,rgb(43 43 30 / 0),rgb(43 43 30 / .92) 62%)}
${S} #sgx .olive-xh{position:absolute;left:24px;right:24px;bottom:calc(env(safe-area-inset-bottom,0px) + 132px)}
${S} #sgx .olive-xh span{display:block}
${S} #sgx .olive-xh i{display:block;font:300 52px/1.08 var(--sgf);letter-spacing:-.03em;white-space:nowrap}
${S} #sgx .olive-xh p{margin:16px 0 0;font:400 15px/1.4 var(--sgf);color:#E4DEC8}
${S} #sgx .olive-xb{position:absolute;left:24px;right:24px;bottom:calc(env(safe-area-inset-bottom,0px) + 36px);height:68px;border-radius:999px;background:#3E3D2B;box-shadow:inset 0 1px 0 rgb(239 233 214 / .1),inset 0 0 0 1px rgb(239 233 214 / .05),0 16px 28px -14px rgb(0 0 0 / .6);display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:6px}
${S} #sgx .olive-xl{position:absolute;left:84px;font:400 16px var(--sgf)}

${S}[data-motion="off"] *,${S}[data-motion="off"] *::before,${S}[data-motion="off"] *::after{transition-duration:.01ms!important}
@media (prefers-reduced-motion:reduce){${S} *,${S} *::before,${S} *::after{transition-duration:.01ms!important}}
</style>`);
}
