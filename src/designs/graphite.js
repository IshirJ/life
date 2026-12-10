/* design: graphite
   A piece of hardware. Matte warm greys, inset wells and raised caps, one red-orange.
   Today is a rotary: a three-way switch chooses what the dial reads (the day, calories, protein), a ring of lamps
   lights up to the value and the pointer turns to it. Sections are square keys, lists are grouped rows with
   toggles, the bar is the device's chin with six keys, sheets are drawers with one orange bar at the bottom.
   Motion: things turn, travel a millimetre and light up. Nothing slides in from the sides, nothing bounces. */
{
const GR_NOISE="url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 -.2'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='.09'/%3E%3C/svg%3E\")";
const GR_N=90,GR_OUT='cubic-bezier(.2,.8,.2,1)';
let GR_INTRO=false;
let GR_MODE='day';                                   /* what the dial reads; kept in memory only */
const grNoMo=()=>{try{return noMotion()}catch(e){return false}};
const grIc=(n,c)=>{try{return P[n]?ic(n,c):''}catch(e){return''}};
const grA=(n,k,o)=>{try{return n&&n.animate(k,o)}catch(e){return null}};

/* ---------- the rotary: perforated bezel, a channel of lamps, a cap with a pointer ---------- */
function grDialSvg(id){
  let holes='',base='',lit='';
  [[122,0],[117.4,.5],[112.8,0],[108.2,.5],[103.6,0]].forEach(([r,off])=>{const n=Math.round(2*Math.PI*r/4.7),st=2*Math.PI*r/n;
    holes+=`<circle r="${r}" stroke-dasharray="0 ${st.toFixed(3)}" stroke-dashoffset="${(-off*st).toFixed(3)}"/>`});
  for(let i=0;i<=GR_N;i++){const a=(-135+270*i/GR_N).toFixed(1);base+=`<path d="M0 -94V-87" transform="rotate(${a})"/>`;lit+=`<path d="M0 -94V-87" transform="rotate(${a})" style="--i:${i}"/>`}
  return`<defs>
    <linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4C4945"/><stop offset="1" stop-color="#33312E"/></linearGradient>
    <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F2E2B"/><stop offset="1" stop-color="#3B3936"/></linearGradient>
    <linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A2927"/><stop offset="1" stop-color="#201F1D"/></linearGradient>
    <radialGradient id="${id}s" cx=".5" cy=".5" r=".5"><stop offset=".74" stop-color="#000" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
    <circle r="128" fill="url(#${id}c)"/><circle r="127.5" class="graphite-rim"/>
    <g class="graphite-holes">${holes}</g>
    <circle r="90.5" class="graphite-ch"/>
    <g class="graphite-t0">${base}</g><g class="graphite-t1">${lit}</g>
    <circle r="92" cy="7" fill="url(#${id}s)"/>
    <circle r="78" fill="url(#${id}a)"/><circle r="77.5" class="graphite-rim"/>
    <circle r="62" fill="url(#${id}b)"/><circle r="62" class="graphite-rim2"/>
    <g class="graphite-pt"><path d="M0 -74V-66"/></g>`}
/* light the lamps up to p (0..1) and turn the pointer there */
function grDialSet(root,p,sweep){if(!root)return;const n=Math.round(Math.max(0,Math.min(1,p))*GR_N),t=[...root.querySelectorAll('.graphite-t1 path')],pt=root.querySelector('.graphite-pt'),ang=(-135+270*n/GR_N);
  const go=()=>{t.forEach((x,i)=>x.classList.toggle('on',i<=n&&p>0));if(pt)pt.style.transform=`rotate(${ang}deg)`};
  if(sweep&&!grNoMo()){t.forEach(x=>x.classList.remove('on'));if(pt){pt.style.transition='none';pt.style.transform='rotate(-135deg)';void root.getBoundingClientRect();pt.style.transition=''}requestAnimationFrame(()=>requestAnimationFrame(go))}else go()}
/* numbers count to their value instead of jumping */
function grCount(el,txt,ms){if(!el)return;txt=String(txt);const m=txt.match(/^([^\d\-−]*)([\-−]?[\d,]*\.?\d+)(.*)$/);
  if(grNoMo()||!m){el.textContent=txt;return}
  const to=parseFloat(m[2].replace(/,/g,'').replace('−','-')),dec=(m[2].split('.')[1]||'').length,comma=m[2].includes(','),t0=performance.now(),D=ms||420,tok=el._grc=(el._grc||0)+1;
  if(!isFinite(to)||Math.abs(to)<2){el.textContent=txt;return}
  const f=v=>{let s=v.toFixed(dec);if(comma)s=s.replace(/\B(?=(\d{3})+(?!\d))/g,',');return m[1]+s.replace('-','−')+m[3]};
  const step=now=>{if(el._grc!==tok)return;const k=Math.min(1,(now-t0)/D),e=1-Math.pow(1-k,3);el.textContent=k<1?f(to*e):txt;if(k<1)requestAnimationFrame(step)};
  el.textContent=f(0);requestAnimationFrame(step)}

/* ---------- Today: read the stock tiles once, lay them out as a control surface ---------- */
function grModes(el){
  const q=(r,s)=>r&&r.querySelector(s),tx=n=>n?n.textContent.replace(/\s+/g,' ').trim():'',bento=q(el,':scope>.sgbento'),hero0=q(el,':scope>.hero.h-today');
  const legs=hero0?[...hero0.querySelectorAll('.ts-leg>button')]:[],leg=i=>{const b=legs[i];if(!b)return null;const bar=b.querySelector('.tb i');return{v:tx(b.querySelector('.tv b')),g:tx(b.querySelector('.tv small')),p:Math.max(0,Math.min(100,parseFloat(bar&&bar.style.width)||0))/100}};
  const kc=q(bento,'.sgt.kc'),pr=q(bento,'.sgt.pr'),cal=leg(0),pro=leg(1);
  let open=0,done=0,late=0;
  try{for(const e of db.entries){if((e.type!=='task'&&e.type!=='reminder')||!e.due)continue;const dd=dayDiff(e.due);if(e.done){if(dd===0)done++}else if(dd<=0){open++;if(dd<0)late++}}}catch(e){}
  const tot=open+done,M={};
  M.day={n:String(open),l:open===1?'left today':'left today',s:tot?`${done} of ${tot} done${late?` · ${late} late`:''}`:'Nothing due',p:tot?done/tot:0,go:'mind:reminder',ic:'check2',name:'Day'};
  if(kc&&cal)M.fuel={n:tx(q(kc,'.n')),l:/left/i.test(tx(q(kc,'.l')))?'kcal left':tx(q(kc,'.l')).toLowerCase(),s:`${cal.v} of ${cal.g.replace(/^\/\s*/,'')} eaten`,p:cal.p,go:kc.dataset.goto||'health:food',ic:'flame',name:'Calories'};
  if(pr&&pro)M.prot={n:pro.v,l:'protein',s:`of ${pro.g.replace(/^\/\s*/,'')} today`,p:pro.p,go:pr.dataset.goto||'health:food',ic:'dumbbell',name:'Protein'};
  return M}
/* a readout too long for its column drops the stats window underneath instead of running under it */
function grFit(root){try{root.querySelectorAll('.hero:not(.graphite-hero)').forEach(h=>{const b=h.querySelector(':scope>.big'),st=h.querySelector(':scope>.hero-stats');if(!b||!st)return;
  h.classList.remove('gr-long');if(!b.clientWidth)return;const t=b.textContent.trim();if(t.length>7||b.scrollWidth>b.clientWidth+1)h.classList.add('gr-long')})}catch(e){}}
function grMode(hero,m,sweep){const M=hero._gr||{};if(!M[m])m='day';GR_MODE=m;const d=M[m];if(!d)return;
  hero.querySelectorAll('[data-grmode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.grmode===m)));
  const rd=hero.querySelector('.graphite-rd');rd.dataset.goto=d.go;rd.setAttribute('aria-label',`${d.n} ${d.l}. ${d.s}`);
  grCount(hero.querySelector('.graphite-rn'),d.n);hero.querySelector('.graphite-rl').textContent=d.l;hero.querySelector('.graphite-rs').textContent=d.s;
  grDialSet(hero.querySelector('.graphite-dial'),d.p,sweep)}
function grToday(el){
  const bento=el.querySelector(':scope>.sgbento');if(!bento||el.querySelector('.graphite-hero'))return;
  const tx=n=>n?n.textContent.replace(/\s+/g,' ').trim():'',M=grModes(el),keys=Object.keys(M);
  const hero=document.createElement('section');hero.className='graphite-hero';hero._gr=M;
  hero.innerHTML=`<div class="graphite-sw" role="group" aria-label="The dial reads">${keys.map(k=>`<button type="button" data-grmode="${k}" aria-pressed="false">${grIc(M[k].ic)}<span>${M[k].name}</span></button>`).join('')}</div>
    <div class="graphite-dw"><svg class="graphite-dial" viewBox="-130 -130 260 260" aria-hidden="true">${grDialSvg('grD')}</svg>
      <button type="button" class="graphite-rd" data-goto="mind:reminder"><b class="graphite-rn num"></b><span class="graphite-rl"></span></button>
      <span class="graphite-rs"></span></div>
    <div class="graphite-keys"></div>`;
  /* the strip of keys: the small tiles, with the week in place of "due today" (the dial already reads that) */
  const strip=hero.lastElementChild,big=bento.querySelector('.sgt.big'),smalls=[...bento.querySelectorAll('.sgt.s')];
  smalls.forEach(b=>{if(/due today/i.test(tx(b.querySelector('.l')))&&big){b.classList.add('graphite-off');
      const w=document.createElement('button');w.className='sgt s';[...big.attributes].forEach(a=>{if(a.name.startsWith('data-'))w.setAttribute(a.name,a.value)});
      const lab=tx(big.querySelector('.l'));w.innerHTML=`<span class="ic">${grIc(/week/i.test(lab)?'cal':'gauge')}</span><span class="n">${esc(tx(big.querySelector('.n')))}</span><span class="l">${esc(/week/i.test(lab)?'This week':lab)}</span>`;strip.appendChild(w)}
    else strip.appendChild(b)});
  /* what is next, as a transport row: title, where the day is, three keys */
  const now=document.createElement('section');now.className='graphite-now';
  const nx=bento.querySelector('.sgt.nx'),tp=el.querySelector(':scope>.hero.h-today .ts-pill[data-open]'),acts=bento.querySelector('.sgacts');
  const d=new Date(),mins=d.getHours()*60+d.getMinutes(),dp=Math.max(0,Math.min(1,(mins-360)/1080));
  const head=document.createElement(tp?'button':'div');head.className='graphite-nx';if(tp)head.dataset.open=tp.dataset.open;
  let ttl='Nothing else scheduled',when='';if(nx){const b=nx.querySelector('b');if(b){ttl=tx(b);when=tx(nx).replace(ttl,'').trim()}else ttl=tx(nx)}
  head.innerHTML=`<span class="graphite-ni">${grIc('cal')}</span><span class="graphite-nt"><small>Next</small><b>${esc(ttl)}</b></span>${when?`<span class="graphite-nw num">${esc(when)}</span>`:''}`;
  now.appendChild(head);
  now.insertAdjacentHTML('beforeend',`<div class="graphite-pl" aria-hidden="true"><i style="transform:scaleX(${dp.toFixed(3)})"></i><b style="left:${(dp*100).toFixed(1)}%"></b></div><div class="graphite-ax" aria-hidden="true"><span>6 AM</span><span>${esc(d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}))}</span><span>12 AM</span></div>`);
  if(acts)now.appendChild(acts);
  bento.classList.add('graphite-off');bento.before(hero);hero.after(now);
  const bk=el.querySelector(':scope>.banner');if(bk)now.after(bk);
  grMode(hero,M[GR_MODE]?GR_MODE:'day',false)}
function grPlan(el){const I={day:'sun',week:'list',month:'grid'};
  el.querySelectorAll('.cal-ctl .seg2 [data-calview]').forEach(b=>{if(!b.querySelector('svg'))b.insertAdjacentHTML('afterbegin',grIc(I[b.dataset.calview]||'cal'))})}

DESIGNS.graphite={
  name:'Graphite',note:'A dial, keys and switches',chrome:'#2B2A28',
  sw:['#2B2A28','#3B3936','#FF5A2A','#F0EDE8'],
  scene(k){return dzScene(k,'')},
  /* the faces come in through a link added after boot, so a slow network can never hold the app or these rules back */
  enter(){GR_MODE='day';try{if(!document.getElementById('dz-graphite-f')){const l=document.createElement('link');l.id='dz-graphite-f';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@500;600&display=swap';document.head.appendChild(l)}}catch(e){}},
  leave(){try{const l=document.getElementById('dz-graphite-f');if(l)l.remove();document.querySelectorAll('.graphite-hero,.graphite-now').forEach(n=>n.remove())}catch(e){}},
  pane(k,el){if(k==='today')grToday(el);if(k==='plan')grPlan(el);requestAnimationFrame(()=>grFit(el))},
  /* every sheet is a drawer that comes up from the chin */
  sheet(el){const w=document.getElementById('wrap'),first=!(w&&w.classList.contains('open'));
    if(el.classList.contains('morph')){el.classList.remove('morph');el._from=null;el.style.transform='';el.style.opacity='';try{el.getAnimations().forEach(a=>a.cancel())}catch(e){}}
    if(first&&!grNoMo())grA(el,[{transform:'translateY(100%)'},{transform:'none'}],{duration:340,easing:GR_OUT});
    const gs=el.querySelectorAll('#sheetBody>.ad-g');
    if(gs.length){const p=document.createElement('div');p.className='graphite-adp';gs[0].before(p);gs.forEach(g=>p.appendChild(g))}},
  /* arriving on a tab: the panels come on one after another, the lamps run up the dial, the pointer turns */
  arrive(v,from,delay,light){const d0=delay||0;try{v.getAnimations({subtree:true}).forEach(x=>x.cancel())}catch(e){}
    [...v.children].filter(n=>n.offsetParent!==null&&n.getBoundingClientRect().top<innerHeight).slice(0,8)
      .forEach((n,i)=>grA(n,[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:220,delay:d0+i*38,easing:GR_OUT,fill:'backwards'}));
    grFit(v);const hero=v.querySelector('.graphite-hero');
    const sw0=!GR_INTRO;GR_INTRO=false;
    if(hero)setTimeout(()=>{if(hero.isConnected)grMode(hero,GR_MODE,sw0)},d0+90);
    v.querySelectorAll('.hero:not(.sgoff) .big.num').forEach(b=>{const t=b.textContent.trim();if(/^[\d,.\-−]+$/.test(t))setTimeout(()=>grCount(b,t,380),d0+60)});
    return true},
  /* the opening: the unit powers on. The lamps run round the ring, the pointer follows them to the stop, the name
     and the date come on in the window, then the plate clears. */
  intro(el,api){const W=api.W,A=api.A,sz=Math.min(280,W-96),d=new Date();
    /* the opening dial sits exactly where Today's dial is, so the plate clears onto the same object */
    let pos=`width:${sz}px;height:${sz}px;margin:${-sz/2-28}px 0 0 ${-sz/2}px`;
    try{const r=document.querySelector('#view .graphite-dw').getBoundingClientRect();if(r.width>120&&r.top>0&&r.bottom<api.H+40)pos=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`}catch(e){}
    el.innerHTML=`<i class="graphite-gn"></i><div class="graphite-iw" style="${pos}"><svg class="graphite-dial" viewBox="-130 -130 260 260">${grDialSvg('grI')}</svg><span class="graphite-ir"><b>Life</b><small>${esc(d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}))}</small></span></div>`;
    const wrap=el.querySelector('.graphite-iw'),t=[...el.querySelectorAll('.graphite-t1 path')],pt=el.querySelector('.graphite-pt'),r=el.querySelector('.graphite-ir');
    A(wrap,[{opacity:0},{opacity:1}],{duration:260,easing:'ease-out',fill:'both'});
    /* power-on: the lamps run up with the pointer, then it settles back to what Today reads. One curve drives pointer and lamps,
       and the dial it leaves behind is exactly the one on the page, so the plate clears onto the same object. */
    let pv=0;try{const hh=document.querySelector('#view .graphite-hero');pv=Math.max(0,Math.min(1,(hh._gr[GR_MODE]||hh._gr.day).p))}catch(e){}
    const nv=Math.round(pv*GR_N),SW=GR_N*6+60,BK=380,T1=260,T2=T1+SW+60,IOc='cubic-bezier(.65,0,.35,1)';
    const bz=(a1,b1,a2,b2)=>u=>{const c=(p,q,k)=>3*p*k*(1-k)*(1-k)+3*q*k*k*(1-k)+k*k*k;return[c(a1,a2,u),c(b1,b2,u)]};
    const cur=bz(.65,0,.35,1),pts=[];for(let k=0;k<=400;k++)pts.push(cur(k/400));
    const when=(f,D)=>{for(let k=0;k<pts.length;k++)if(pts[k][1]>=f)return pts[k][0]*D;return D};
    t.forEach((x,i)=>{A(x,[{opacity:0},{opacity:1}],{duration:120,delay:T1+when(i/GR_N,SW),easing:'ease-out',fill:'both'});
      if(!(i<=nv&&pv>0)){const thr=nv>=GR_N?1:(1-i/GR_N)/(1-nv/GR_N);if(thr<=1)A(x,[{opacity:1},{opacity:0}],{duration:100,delay:T2+when(Math.min(1,thr),BK),easing:'ease-in',fill:'forwards'})}});
    A(pt,[{transform:'rotate(-135deg)'},{transform:'rotate(135deg)'}],{duration:SW,delay:T1,easing:IOc,fill:'both'});
    A(pt,[{transform:'rotate(135deg)'},{transform:`rotate(${-135+270*nv/GR_N}deg)`}],{duration:BK,delay:T2,easing:IOc,fill:'forwards'});
    GR_INTRO=true;
    A(r,[{opacity:0},{opacity:1}],{duration:240,delay:620,easing:'ease-out',fill:'both'});
    const T=T2+BK+120;api.reveal(T-40);
    A(el,[{opacity:1},{opacity:0}],{duration:320,delay:T,easing:'ease-out',fill:'forwards'});
    return T+320}
};
/* the three-way switch above the dial */
document.addEventListener('click',e=>{if(!dzIs('graphite'))return;const b=e.target.closest&&e.target.closest('[data-grmode]');if(!b)return;e.preventDefault();
  const hero=b.closest('.graphite-hero');if(hero&&b.getAttribute('aria-pressed')!=='true'){grMode(hero,b.dataset.grmode,true);try{tick()}catch(x){}}});

const S=dzSel('graphite')+'[data-design]',SP=S+'[data-lay="port"]';
const KEY='inset 0 1px 0 rgb(255 255 255 / .11),inset 0 -1px 0 rgb(0 0 0 / .28),0 1px 1px rgb(0 0 0 / .4),0 5px 9px -5px rgb(0 0 0 / .55)';
const KEYD='inset 0 2px 3px rgb(0 0 0 / .5),inset 0 0 0 1px rgb(0 0 0 / .25),0 1px 0 rgb(255 255 255 / .05)';
const UP='inset 0 1px 0 rgb(255 255 255 / .07),0 1px 0 rgb(0 0 0 / .45),0 12px 20px -14px rgb(0 0 0 / .6)';
const WELL='inset 0 1px 2px rgb(0 0 0 / .55),inset 0 0 0 1px rgb(0 0 0 / .22),0 1px 0 rgb(255 255 255 / .06)';
const KEYO='inset 0 1px 0 rgb(255 255 255 / .28),inset 0 -1px 0 rgb(80 20 0 / .35),0 1px 1px rgb(0 0 0 / .45),0 5px 9px -5px rgb(0 0 0 / .6)';
const PAPER='inset 0 1px 0 rgb(255 255 255 / .6),inset 0 -1px 0 rgb(0 0 0 / .18),0 1px 1px rgb(0 0 0 / .4),0 5px 9px -5px rgb(0 0 0 / .55)';
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-graphite">
${S}{
  --bg:#2B2A28; --surface:#353431; --surface2:#413F3B; --line:rgb(255 255 255 / .08); --ink:#F0EDE8; --ink2:#DCD8D1; --muted:#B8B3AB;
  --accent:#FF5A2A; --accent-ink:#1A0B05;
  --paper:#353431; --paper-ink:#F0EDE8; --paper-sub:#B8B3AB; --paper-2:#413F3B; --paper-line:rgb(255 255 255 / .08);
  --ptile:#1E1D1B; --ptile-ink:#F0EDE8; --ptile-sub:#B8B3AB;
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --bar:#232220; --bar-ink:#B8B3AB; --late:#FF8256; --soon:#F2B05A; --good:#DAD6CE;
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:#353431; --pf2:#353431; --pin:#413F3B; --pin2:#413F3B; --pedge:transparent; --pedge2:transparent;
  --sh0:#2B2A28; --sh1:#2B2A28; --sh2:#2B2A28; --sh3:#2B2A28;
  --sgf:"Geist",-apple-system,BlinkMacSystemFont,"SF Pro Text","Inter",system-ui,"Segoe UI",Roboto,sans-serif;
  --gr-mono:"Geist Mono",ui-monospace,"SF Mono",SFMono-Regular,Menlo,Consolas,monospace;
  --gr-well:#1E1D1B; --gr-cap:#413F3B; --gr-pap:#DAD6CE; --gr-pink:#1C1B19; --gr-or:#FF5A2A; --gr-ort:#FF8256; --gr-am:#F2B05A;
  --gr-n:${GR_NOISE}; --gr-key:${KEY}; --gr-keyd:${KEYD}; --gr-up:${UP}; --gr-wl:${WELL}; --gr-pp:${PAPER}; --gr-po:${KEYO};
  --gr-e:${GR_OUT};
  color-scheme:dark;
}
${S},${S} body{background:#2B2A28 var(--gr-n)!important}
${S} body::before{display:none!important}
${S} #sgx.dzx{background:#232220}

/* ---------- type: one sans, one mono for readouts; 12 13 15 17 22 30 ---------- */
${S} body{font-size:15px;line-height:20px;letter-spacing:0;font-weight:400}
${S} body :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.sgt .n,.dl .cd-l span,.dl .cd-l small,.graphite-rn,input[type="time"],input[type="date"],input[type="number"]){font-family:var(--gr-mono)!important;font-weight:500!important;letter-spacing:-.02em!important;font-variant-numeric:tabular-nums}
${S} h2,${S} #view h2,${S} #top h2{font:600 17px/24px var(--sgf);letter-spacing:-.01em}
${S} h3,${S} #sheetBody h3{font:600 22px/28px var(--sgf);letter-spacing:-.015em}
${S} .card h4,${S} h4{font:600 15px/20px var(--sgf);letter-spacing:0}
${S} .rt{font:500 15px/20px var(--sgf);letter-spacing:0}
${S} #view .cap,${S} .sheet .cap,${S} .cap{font:500 12px/16px var(--sgf)!important;color:#B8B3AB}
${S} #view p.small,${S} #view .small,${S} .hint{font-size:13px;line-height:18px;color:#B8B3AB}

/* ---------- every key travels a millimetre; nothing scales or springs ---------- */
${S} :is(.chip,.pill,.link,.ib,.av,.primary,.secondary,.tile,.habit,.dl,.folder,.day,.sgt,.mot,.x,.fab,.wk-nav,.navrow,.dzr,.dzo,.ad-big,.ad-pill,.mc,.wd,.tchip,.caf-dd,.graphite-nx,.graphite-rd,.graphite-sw button,.seg2 button,.cal-f button,.lvpick button,.sel-btn,.card.card-s,.cw-row,.ghost,.danger){transition:transform .09s ease-out,opacity .12s ease-out!important}
${S} :is(.chip,.pill,.link,.ib,.av,.primary,.secondary,.tile,.habit,.dl,.folder,.day,.sgt,.mot,.x,.fab,.wk-nav,.dzr,.dzo,.ad-big,.ad-pill,.tchip,.caf-dd,.graphite-nx,.sel-btn,.card.card-s,.ghost,.danger):active{transform:translateY(1.5px)!important}
${S} :is(.chip,.pill,.link,.ib,.secondary,.x,.wk-nav,.ad-big,.ad-pill,.sgt,.tchip,.ghost):active{box-shadow:var(--gr-keyd)!important}

/* ---------- top: a round knob for you, square keys for the rest ---------- */
${S} #top{background:transparent}
${S} .top{margin:0 -16px;padding:8px 16px;gap:8px}
${S}.sg-over .top{background:#2B2A28 var(--gr-n)!important;box-shadow:inset 0 -1px 0 rgb(0 0 0 / .4),0 1px 0 rgb(255 255 255 / .04)}
${S}.sg-over body::after{background:#2B2A28}
${S} .ib,${S}:not(.sg-over) #top .ib{width:44px;height:44px;border-radius:12px;background:linear-gradient(180deg,#45423E,#393734);color:#F0EDE8;box-shadow:var(--gr-key)!important}
${S} .ib svg.i{width:20px;height:20px}
${S} .av,${S}:not(.sg-over) #top .av{width:44px;height:44px;border-radius:50%;background:radial-gradient(circle at 50% 30%,#4E4B47,#35332F 72%);color:#F0EDE8;font:600 14px var(--sgf);box-shadow:inset 0 1px 0 rgb(255 255 255 / .14),inset 0 0 0 1px rgb(0 0 0 / .3),0 0 0 3px #1E1D1B,0 0 0 4px rgb(255 255 255 / .05)}
${S} #top .hello h1,${S}:not(.sg-over) #top .hello h1,${S}:not(.sg-over) #top .hello h1 em{font:600 15px/20px var(--sgf)!important;color:#F0EDE8!important;letter-spacing:0}
${S} #top .hello .cap,${S}:not(.sg-over) #top .hello .cap{color:#B8B3AB!important}
${S}[data-ltab="today"] #top .hello h1 .hl1,${S}[data-ltab="today"] #top .hello h1 br{display:none}
${S}[data-ltab="today"] #top .hello h1 em{font:600 15px/20px var(--sgf)!important}
${S} .badge,${S}:not(.sg-over) #top .badge{top:-5px;right:-5px;min-width:18px;height:18px;border-radius:999px;background:#FF6C3B;color:#1A0B05;font:600 11px/18px var(--gr-mono);box-shadow:0 0 0 2px #2B2A28}
${S} #sampleBar{margin:0 0 8px}

/* ---------- the scene is only a nameplate here; the dial is real and lives in the page ---------- */
${S} .sgscene.dz,${S}[data-lay="port"] .sgscene.dz:not([data-k="today"]){height:auto;margin:0;padding:4px 2px 16px;background:none;overflow:visible;contain:none;border-radius:0}
${S} .sghd{position:static;display:flex;align-items:flex-end;justify-content:space-between;gap:12px;animation:none!important;opacity:1!important}
${S} .sghd .sgl{overflow:visible;padding:0;margin:0}
${S} .sghd .sgl>i{font:600 30px/34px var(--sgf);letter-spacing:-.02em;color:#F0EDE8;text-shadow:none}
${S} .sghd .sgl.sg2>i{color:#B8B3AB}
${S} .sgcap,${S} .sgscene.dz:not([data-k="today"]){display:none!important}
${S} .pane>.sgcap+.sec,${S} .pane>.sgcap+.chips+.sec{margin-top:4px}
${S}[data-ltab]:not([data-ltab="today"]) #top .hello h1{opacity:1!important;transform:none!important;font:600 17px/24px var(--sgf)!important}
${S}[data-ltab]:not([data-ltab="today"]) #top .hello .cap{display:none}
${S} .sgpill{flex:none;margin:0 0 2px;height:44px;padding:0 14px 0 8px;gap:8px;border-radius:12px;background:linear-gradient(180deg,#45423E,#393734);color:#F0EDE8;font:500 13px var(--sgf);box-shadow:var(--gr-key)}
${S} .sgpill b{min-width:28px;height:28px;padding:0 6px;border-radius:8px;background:#1E1D1B;color:#F0EDE8;font:600 14px/28px var(--gr-mono);box-shadow:var(--gr-wl)}
${S} .graphite-gn{position:absolute;inset:0;background-image:var(--gr-n);pointer-events:none}
${S} .graphite-off,${S} #view .graphite-off{display:none!important}

/* ---------- Today's control surface ---------- */
${S} .graphite-hero{position:relative;z-index:1;padding:12px 12px 12px;border-radius:28px;background:#353431 var(--gr-n);box-shadow:var(--gr-up)}
${S} .graphite-sw{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;padding:4px;border-radius:16px;background:#1E1D1B;box-shadow:var(--gr-wl)}
${S} .graphite-sw button{display:flex;align-items:center;justify-content:center;gap:8px;height:44px;border-radius:12px;color:#B8B3AB;font:500 14px var(--sgf)}
${S} .graphite-sw button svg{width:18px;height:18px;flex:none}
${S} .graphite-sw button[aria-pressed="true"]{background:linear-gradient(180deg,#4C4945,#3B3936);color:#F0EDE8;box-shadow:var(--gr-key)}
${S} .graphite-dw{position:relative;width:min(272px,100%);aspect-ratio:1;margin:16px auto 4px}
${S} .graphite-dial{position:absolute;inset:0;width:100%;height:100%;display:block;overflow:visible}
${S} .graphite-rim{fill:none;stroke:#fff;stroke-opacity:.09;stroke-width:1}
${S} .graphite-rim2{fill:none;stroke:#000;stroke-opacity:.28;stroke-width:1}
${S} .graphite-holes circle{fill:none;stroke:#121110;stroke-width:2.1;stroke-linecap:round}
${S} .graphite-ch{fill:none;stroke:#191817;stroke-width:13}
${S} .graphite-t0 path{stroke:#3A3835;stroke-width:2.4;stroke-linecap:round}
${S} .graphite-t1 path{stroke:#FF5A2A;stroke-width:2.4;stroke-linecap:round;opacity:0;transition:opacity .1s linear;transition-delay:calc(var(--i) * 4ms)}
${S} .graphite-t1 path.on{opacity:1}
${S} .graphite-pt{transform:rotate(-135deg);transition:transform .46s var(--gr-e)}
${S} .graphite-pt path{stroke:#FF5A2A;stroke-width:3;stroke-linecap:round}
${S} .graphite-rd{position:absolute;left:50%;top:50%;width:46%;aspect-ratio:1;margin:0;translate:-50% -50%;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:#F0EDE8;transition:opacity .12s ease-out}
${S} .graphite-rd:active{opacity:.7}
${S} .graphite-rn{font-size:36px!important;line-height:36px;color:#F0EDE8;white-space:nowrap}
${S} .graphite-rl{font:500 12px/16px var(--sgf);color:#B8B3AB}
${S} .graphite-rs{position:absolute;left:50%;bottom:5%;translate:-50% 0;white-space:nowrap;padding:4px 10px;border-radius:8px;background:#1E1D1B;color:#DCD8D1;font:500 12px/16px var(--sgf);box-shadow:var(--gr-wl);pointer-events:none}
${S} .graphite-keys{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:12px}
${S} #view .graphite-keys .sgt.s{height:76px;padding:10px 10px 9px;border-radius:12px!important;background:linear-gradient(180deg,#45423E,#3A3835)!important;box-shadow:var(--gr-key)!important;justify-content:flex-end;gap:2px}
${S} .graphite-keys .sgt.s .ic{left:10px;right:auto;top:10px;width:16px;height:16px;color:#B8B3AB}
${S} .graphite-keys .sgt.s .ic svg{width:16px;height:16px}
${S} .graphite-keys .sgt.s .n{font-size:17px!important;line-height:20px;color:#F0EDE8}
${S} .graphite-keys .sgt.s .l{font:500 12px/16px var(--sgf);color:#B8B3AB}

/* what is next: a transport row */
${S} .graphite-now{position:relative;z-index:1;margin-top:12px;padding:12px;border-radius:22px;background:#353431 var(--gr-n);box-shadow:var(--gr-up)}
${S} .graphite-nx{display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;gap:12px;width:100%;min-height:44px;text-align:left;color:#F0EDE8}
${S} .graphite-ni{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:#1E1D1B;color:#DCD8D1;box-shadow:var(--gr-wl)}
${S} .graphite-ni svg{width:20px;height:20px}
${S} .graphite-nt{display:grid;min-width:0}
${S} .graphite-nt small{font:500 12px/16px var(--sgf);color:#B8B3AB}
${S} .graphite-nt b{font:600 15px/20px var(--sgf);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .graphite-nw{font-size:13px!important;color:#DCD8D1;white-space:nowrap}
${S} .graphite-pl{position:relative;height:4px;margin:14px 6px 0;border-radius:999px;background:#1E1D1B;box-shadow:0 1px 0 rgb(255 255 255 / .06)}
${S} .graphite-pl i{position:absolute;inset:0;border-radius:999px;background:#DAD6CE;transform-origin:0 50%}
${S} .graphite-pl b{position:absolute;top:50%;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:#F0EDE8;box-shadow:0 1px 2px rgb(0 0 0 / .6)}
${S} .graphite-ax{display:flex;justify-content:space-between;margin:8px 6px 0;font:500 12px/16px var(--gr-mono);color:#B8B3AB}
${S} .graphite-ax span:nth-child(2){color:#F0EDE8}
${S} .graphite-now .sgacts{display:grid;grid-template-columns:minmax(0,1fr) 56px minmax(0,1fr);align-items:center;gap:12px;margin:12px 0 0}
${S} .graphite-now .sgacts .pill{height:48px;min-width:0;padding:0 8px;border-radius:12px;font:500 14px var(--sgf);gap:8px}
${S} .graphite-now .sgacts .pill.light,${S} .graphite-now .sgacts .pill.glassy{background:linear-gradient(180deg,#45423E,#3A3835)!important;color:#F0EDE8!important;box-shadow:var(--gr-key)!important}
${S} .graphite-now .sgacts .pill.light *{color:#F0EDE8!important}
${S} .graphite-now .sgacts #fab2{order:0;width:56px;height:56px;padding:0;border-radius:50%;font-size:0;gap:0;background:linear-gradient(180deg,#4A4743,#3A3835)!important;color:#F0EDE8!important;box-shadow:var(--gr-key)!important}
${S} .graphite-now .sgacts #fab2 svg{width:22px;height:22px;stroke-width:2.2}
${S} .graphite-now .sgacts .pill:first-child{order:-1}
${S} .graphite-now .sgacts .pill svg{width:17px;height:17px}

/* ---------- plates, wells, caps ---------- */
${S} #view :is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat,ul.list.rml),${S} .banner{background:#353431 var(--gr-n)!important;border-radius:22px!important;box-shadow:var(--gr-up)!important}
${S} #view .card-s :is(.card-s,.habit,.tile,.stat,.ts-tile,.hstat,.tchip,.row,.empty,.tcard),${S} #view .sec[data-shade] .card-s :is(.card-s,.habit,.stat,.ts-tile,.hstat,.tchip){background:#413F3B!important;border-radius:12px!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .07),0 1px 1px rgb(0 0 0 / .3)!important}
${S} #view .list .row{background:transparent!important;box-shadow:none!important;border-radius:0!important}
${S} .sec{margin-top:28px}
${S} .sec-h{min-height:44px;margin-bottom:8px;padding:0}
${S} .link{height:36px;padding:0 12px;border-radius:8px;background:linear-gradient(180deg,#45423E,#3A3835);color:#F0EDE8;font:500 13px var(--sgf);box-shadow:var(--gr-key)!important}
${S} #view .card-s .link{background:linear-gradient(180deg,#4E4B47,#42403C)}
${S} .banner{padding:12px 12px 12px 16px;gap:12px;font-size:13px;line-height:18px;color:#DCD8D1}
${S} .pane>.banner{margin:12px 0 0}
${S} .banner>svg{color:#B8B3AB}
${S} .banner button{height:44px;border-radius:12px;background:linear-gradient(180deg,#4E4B47,#42403C);color:#F0EDE8;font:500 13px var(--sgf);box-shadow:var(--gr-key)}
${S} .pane>.mot{margin-top:12px;padding:12px;gap:12px}
${S} .mot .mi{width:44px;height:44px;border-radius:12px;background:#1E1D1B;color:#DCD8D1;box-shadow:var(--gr-wl)}
${S} .mot b{font:600 15px/20px var(--sgf)}
${S} .mot small{font:400 13px/18px var(--sgf);color:#B8B3AB}
${S} .ico{border-radius:8px;background:#1E1D1B;color:#DCD8D1;box-shadow:var(--gr-wl)}
${S} .empty{color:#B8B3AB}
${S} .tip{border-radius:8px;background:#413F3B;color:#F0EDE8;font:500 13px var(--sgf)}

/* rows: one panel, hairlines, a lamp on the left and a switch on the right */
${S} .row{min-height:64px;padding:10px 12px 10px 16px;gap:12px}
${S} .row+.row{border-top:0;box-shadow:inset 0 1px 0 rgb(255 255 255 / .06),inset 0 2px 0 -1px rgb(0 0 0 / .3)!important}
${S} #view ul.list{padding:0;overflow:hidden}
${S} ul.list.rml{background:#353431 var(--gr-n)!important}
${S} #view ul.rml>li.row.rmd,${S} #view li.row.rmd{display:flex;align-items:center;min-height:64px;padding:10px 12px 10px 16px;gap:12px;border-radius:0!important;background:transparent!important}
${S} #view ul.rml>li.row.rmd+li.row.rmd{box-shadow:inset 0 1px 0 rgb(255 255 255 / .06)!important}
${S} #view li.row .chk{order:9;flex:none;width:52px;height:44px;margin:0 -2px 0 0}
${S} #view li.row .chk i{position:relative;width:46px;height:28px;border:0!important;border-radius:999px;background:#1E1D1B!important;box-shadow:var(--gr-wl);transform:none!important;scale:1!important;transition:none}
${S} #view li.row .chk i svg{display:none}
${S} #view li.row .chk i::after{content:"";position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:linear-gradient(180deg,#5A5752,#474440);box-shadow:inset 0 1px 0 rgb(255 255 255 / .16),0 1px 2px rgb(0 0 0 / .5);transition:transform .16s var(--gr-e)}
${S} #view li.row .chk.on i{background:#8E8A83!important}
${S} #view li.row .chk.on i::after{transform:translateX(18px);background:linear-gradient(180deg,#F2EFEA,#D3CFC7)}
${S} #view li.row .chk:active i::after{transform:translateX(4px)}
${S} #view li.row .chk.on:active i::after{transform:translateX(14px)}
${S} #view li.row.done .rt{color:#B8B3AB;opacity:1;text-decoration-color:#8E8A83}
${S} #view li.rmd .rm-b,${S} #view ul.rml>li.rmd .rm-b{display:block!important;flex:none;order:-1;width:8px!important;height:8px!important;border-radius:50%!important;background:#1E1D1B!important;box-shadow:inset 0 1px 1px rgb(0 0 0 / .6),0 1px 0 rgb(255 255 255 / .07)!important;animation:none!important;overflow:hidden}
${S} #view li.rmd .rm-b>*{display:none}
${S} #view ul li.row.rmd.lv-Normal .rm-b{background:#8E8A83!important;box-shadow:none!important}
${S} #view ul li.row.rmd.lv-High .rm-b{background:#F2B05A!important;box-shadow:0 0 0 3px rgb(242 176 90 / .16)!important}
${S} #view ul li.row.rmd.lv-Urgent .rm-b{background:#1A0B05!important;box-shadow:none!important}
${S} #view li.rmd .rowbtn{flex:1;min-width:0;text-align:left;padding-block:0;gap:2px}
${S} #view li.rmd .rt{display:block;font:500 15px/20px var(--sgf);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#F0EDE8}
${S} #view li.rmd .rm-m{display:flex;align-items:center;gap:8px;margin-top:0;font:400 13px/18px var(--sgf)}
${S} #view li.rmd .rm-m span{color:#B8B3AB;font:400 13px/18px var(--sgf)}
${S} #view li.rmd .rm-m b.lvt{padding:0;background:none;border-radius:0;font:600 12px/18px var(--sgf)!important;color:#B8B3AB!important}
${S} #view li.rmd.lv-High .rm-m b.lvt{color:#F2B05A!important}
${S} #view li.rmd.lv-High .rt{font-weight:600}
${S} #view li.rmd.lv-Low .rt{color:#B8B3AB;opacity:1}
/* Urgent: the whole row is the orange bar. Nothing else on the screen is filled with it. */
${S} #view li.row.rmd.lv-Urgent:not(.done),${S} #view ul.rml>li.row.rmd.lv-Urgent:not(.done){min-height:72px;background:linear-gradient(180deg,#FF6A3D,#F04E20)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .3),inset 0 -1px 0 rgb(0 0 0 / .22)!important}
${S} #view li.rmd.lv-Urgent:not(.done) .rt{color:#1A0B05;font-weight:600;font-size:16px}
${S} #view li.rmd.lv-Urgent:not(.done) .rm-m span,${S} #view li.rmd.lv-Urgent:not(.done) .rm-m span.late{color:#1A0B05!important;font-weight:500}
${S} #view li.rmd.lv-Urgent:not(.done) .rm-m b.lvt{padding:0 8px;border-radius:8px;background:#1A0B05!important;color:#FF9A76!important}
${S} #view li.rmd.lv-Urgent:not(.done) .chk i{background:#1A0B05!important;box-shadow:inset 0 1px 2px rgb(0 0 0 / .6)}
${S} #view li.rmd.lv-Urgent:not(.done)+li.row{box-shadow:none!important}
/* overdue: an orange frame, a lit lamp and the lateness spelled out in orange */
${S} #view ul.list>li.row.row:not(.lv-Urgent):not(.done):has(.late){box-shadow:inset 0 0 0 1.5px #FF5A2A!important;background:rgb(255 90 42 / .07)!important}
${S} #view ul.list>li.row:not(.lv-Urgent):not(.done):has(.late):first-child{border-radius:22px 22px 0 0!important}
${S} #view ul.list>li.row:not(.lv-Urgent):not(.done):has(.late):last-child{border-radius:0 0 22px 22px!important}
${S} #view ul.list>li.row:not(.lv-Urgent):not(.done):has(.late):only-child{border-radius:22px!important}
${S} #view ul li.row.rmd:not(.lv-Urgent):not(.done):has(.late) .rm-b{background:#FF5A2A!important;box-shadow:0 0 0 3px rgb(255 90 42 / .2)!important}
${S} #view li.rmd .rm-m span.late,${S} .late,${S} .meta.late{color:#FF8256!important;font-weight:600!important}
${S} #view li.row:not(.lv-Urgent):not(.done):has(.late) .rt{font-weight:600}
${S} .meta,${S} .delta,${S} .tag{padding:4px 8px;border-radius:8px;background:#1E1D1B;color:#DCD8D1;font:500 12px/16px var(--sgf);box-shadow:var(--gr-wl)}
${S} .meta.soon{color:#F2B05A}
${S} li.row.lvr:not(.rmd).lv-Urgent{box-shadow:inset 4px 0 0 #FF5A2A!important;background:rgb(255 90 42 / .1)!important}
${S} li.row.lvr:not(.rmd).lv-High{box-shadow:inset 4px 0 0 #F2B05A!important}
${S} li.row.lvr:not(.rmd).lv-Low{box-shadow:inset 4px 0 0 #6B6862!important}
/* swiping a row uncovers flat keys; delete is the only one that speaks in orange */
${S} .swa button,${S} .swl button{background:#413F3B;color:#F0EDE8;font:500 11px/14px var(--sgf);box-shadow:inset 1px 0 0 rgb(0 0 0 / .35),inset 0 1px 0 rgb(255 255 255 / .06)}
${S} .swa .s-del{background:#1E1D1B;color:#FF8256}
${S} .swl button.on{background:#262523;box-shadow:inset 0 -3px 0 #DAD6CE}
${S} .swl .sw-High{color:#F2B05A}${S} .swl .sw-Urgent{background:linear-gradient(180deg,#FF6A3D,#F04E20);color:#1A0B05}
${S} .lv-Low{--imp:#B8B3AB}${S} .lv-High{--imp:#F2B05A}${S} .lv-Urgent{--imp:#FF8256}

/* deadlines: a strip of counters you push sideways */
${S} .dls{display:flex;gap:8px;overflow-x:auto;margin:0 -16px;padding:0 16px 12px;scrollbar-width:none;scroll-snap-type:x proximity}
${S} .dls::-webkit-scrollbar{display:none}
${S} #view .dl,${S} #view .dls .dl{flex:none;width:152px;padding:12px;border-radius:16px!important;scroll-snap-align:start;text-align:left}
${S} .dl .cd-l{display:flex;align-items:baseline;gap:4px;padding:6px 8px;border-radius:8px;background:#1E1D1B;box-shadow:var(--gr-wl)}
${S} .dl .cd-l span{font-size:20px!important;line-height:24px;color:#F0EDE8}
${S} .dl .cd-l small{font-size:13px!important;color:#B8B3AB}
${S} .dl-t{margin-top:10px;font:500 14px/20px var(--sgf)}
${S} .dl-s{font:400 12px/16px var(--sgf);color:#B8B3AB}
${S} .dl-bar{height:4px;margin-top:10px;border-radius:999px;background:#1E1D1B}
${S} .dl-bar i{background:#DAD6CE!important}

/* habits and tiles */
${S} .habits{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
${S} #view .habit{padding:12px 8px;border-radius:16px!important;gap:8px}
${S} #view .habit b{font:500 13px/18px var(--sgf)}
${S} #view .habit small{font:500 12px/16px var(--gr-mono);color:#B8B3AB}
${S} .habits{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:1fr;gap:8px;align-items:stretch}
${S} #view .habit{min-width:0;min-height:124px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:6px;text-align:center;padding:14px 8px}
${S} .wk-head:has(>.wd:nth-child(7)){grid-template-columns:28px repeat(7,minmax(0,1fr))!important}
${S} .wk-cols:has(>:nth-child(7)){grid-template-columns:repeat(7,minmax(0,1fr))!important}
${S} .wk-head .wd{min-width:0}
${S} li.row{align-items:center}
${S} li.row .rowbtn{align-self:center;display:flex;align-items:center;flex:1;min-width:0;padding-top:0;padding-bottom:0}
${S} li.row .rowbtn .rt{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${S} .wk-cols{border-radius:0 0 var(--r-md) var(--r-md)}
${S} #view .habit :is(b,small){display:block;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} #view .habit .hring{width:48px;height:48px;background:radial-gradient(closest-side,#2B2A28 0 74%,transparent 76%),conic-gradient(#DAD6CE var(--p),#1E1D1B 0);box-shadow:0 1px 0 rgb(255 255 255 / .06)}
${S} #view .habit .hring>span{background:linear-gradient(180deg,#4C4945,#3A3835);width:34px;height:34px;box-shadow:inset 0 1px 0 rgb(255 255 255 / .12)}
${S} #view .habit.on .hring{background:radial-gradient(closest-side,#2B2A28 0 74%,transparent 76%),conic-gradient(#DAD6CE 100%,#1E1D1B 0)}
${S} .tiles{gap:8px}
${S} #view .tile{padding:12px;border-radius:16px!important;gap:12px}
${S} #view .tile b{font-size:17px!important;line-height:20px}
${S} #view .tile b small{font:500 12px/16px var(--sgf)!important;color:#B8B3AB}
${S} .ring circle:first-child,${S} .ring .tk{stroke:#1E1D1B!important}
${S} .ring .arc,${S} .ring circle:nth-of-type(2){stroke:#DAD6CE!important}
${S} .ring>span{color:#DCD8D1}
${S} #view .card-s{padding:16px}
${S} .rvgrid b,${S} .jstreak b,${S} .caf-st b{color:#F0EDE8}
${S} .glet{color:#FF8256!important}
${S} .jax span,${S} .jax{text-transform:none!important;letter-spacing:0!important;font:500 12px/16px var(--gr-mono);color:#B8B3AB}
${S} .jbar>em{background:#8E8A83!important;border-color:#DAD6CE!important}
${S} .rvcard .sh-actions button{font-size:14px;white-space:nowrap;padding:0 8px;min-width:0}

/* ---------- controls ---------- */
${S} .seg2,${S} #view .card-s .seg2,${S} .sheet .seg2{padding:4px;gap:4px;border-radius:16px;background:#1E1D1B;box-shadow:var(--gr-wl)}
${S} .seg2 button{height:44px;border-radius:12px;color:#B8B3AB;font:500 14px var(--sgf);display:flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap}
${S} .seg2 button svg{width:17px;height:17px;flex:none}
${S} .seg2 button[aria-pressed="true"]{background:linear-gradient(180deg,#4C4945,#3B3936);color:#F0EDE8;box-shadow:var(--gr-key)}
${S} .heat-top .seg2 button{height:36px;font-size:13px}
${S} .heat-top .seg2{position:relative}
${S} .heat-top .seg2 button::after{content:"";position:absolute;top:-4px;bottom:-4px;width:44px}
${S} .heat-top .seg2 button{position:relative}
${S} .heat-top .seg2 button::after{left:50%;margin-left:-22px}
${S} .primary{height:52px;border-radius:12px;background:linear-gradient(180deg,#FF6C3B,#EE4D1D);color:#1A0B05;font:600 15px var(--sgf);box-shadow:var(--gr-po)}
${S} .secondary{height:52px;border-radius:12px;background:linear-gradient(180deg,#4E4B47,#42403C);color:#F0EDE8;font:500 15px var(--sgf);box-shadow:var(--gr-key)}
${S} .sheet .secondary,${S} .sheet .ghost,${S} .sheet [data-introplay]{height:52px;border-radius:12px;background:linear-gradient(180deg,#4E4B47,#42403C);color:#F0EDE8;font:500 15px var(--sgf);box-shadow:var(--gr-key)}
${S} .danger{border-radius:12px}
${S} :is(.primary,.secondary,.pill,.link):disabled,${S} .jg-row .primary:disabled{background:#33312E!important;color:#B8B3AB!important;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .05)!important}
${S} .pill,${S} .hero .pill{height:52px;border-radius:12px;font:600 15px var(--sgf)}
${S} input,${S} textarea,${S} select{border-radius:12px!important;background:#1E1D1B;color:#F0EDE8;font:400 16px var(--sgf);box-shadow:var(--gr-wl)}
${S} select{background-color:#1E1D1B!important;box-shadow:var(--gr-wl)!important}
${S} input:focus,${S} textarea:focus{box-shadow:inset 0 1px 2px rgb(0 0 0 / .55),inset 0 0 0 2px #DAD6CE}
${S} input::placeholder,${S} textarea::placeholder{color:#99948C;opacity:1}
${S} .sel-btn{min-height:52px;border-radius:12px;background:#1E1D1B;color:#F0EDE8;font:400 16px var(--sgf);border:0;box-shadow:var(--gr-wl)}
${S} .fld>span,${S} .fld legend{font:500 13px/18px var(--sgf);color:#B8B3AB}
${S} .chk i{border-color:#8E8A83}
${S} .chk.on i{background:#DAD6CE;border-color:#DAD6CE;color:#1C1B19}
${S} .chk.on svg{stroke:#1C1B19}

/* section keys: a strip of square keys, the one you are on is held down with its lamp lit */
${S} .chip{height:44px;border-radius:12px;padding:0 14px 0 6px;background:linear-gradient(180deg,#45423E,#3A3835);color:#F0EDE8;font:500 14px var(--sgf);box-shadow:var(--gr-key)!important}
${S} .chip:not(:has(.ico)){padding:0 14px}
${S} #view .card-s .chip:not(.on):not([aria-pressed="true"]),${S} .sheet .chip:not(.on):not([aria-pressed="true"]){background:linear-gradient(180deg,#4E4B47,#42403C)}
${S} .chip .ico{width:32px;height:32px}
${S} .chip.on,${S} .chip[aria-pressed="true"],${S} .jg-chips .chip[aria-pressed="true"]{background:#262523!important;color:#F0EDE8!important;box-shadow:var(--gr-keyd)!important}
${S} .chip.on .ico{background:#1E1D1B;color:#F0EDE8}
${SP} #view .pane>.chips[role="tablist"]{gap:8px;margin:8px -16px 12px;padding:2px 16px 10px;-webkit-mask:linear-gradient(90deg,transparent 0,#000 16px,#000 calc(100% - 24px),transparent 100%);mask:linear-gradient(90deg,transparent 0,#000 16px,#000 calc(100% - 24px),transparent 100%)}
${S} #view .pane>.chips[role="tablist"] .chip{position:relative;flex:none;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px;width:76px;height:68px;padding:0 4px 9px;border-radius:12px;font:500 12px/16px var(--sgf);color:#B8B3AB}
${S} #view .pane>.chips[role="tablist"] .chip .ico{width:24px;height:24px;background:none;box-shadow:none;color:inherit}
${S} #view .pane>.chips[role="tablist"] .chip .ico svg{width:20px;height:20px}
${S} #view .pane>.chips[role="tablist"] .chip::before{content:"";position:absolute;left:50%;top:8px;width:14px;height:3px;margin-left:-7px;border-radius:999px;background:#1E1D1B;box-shadow:0 1px 0 rgb(255 255 255 / .07)}
${S} #view .pane>.chips[role="tablist"] .chip.on{color:#F0EDE8!important;transform:translateY(1px)}
${S} #view .pane>.chips[role="tablist"] .chip.on::before{background:#FF5A2A;box-shadow:none}

/* the instrument at the top of a section: one readout, three windows, one bar */
${S} .hero,${S} .hero[class*=" h-"],${S} .journ-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,148px);column-gap:16px;align-items:start;padding:16px;border-radius:28px;background:#353431 var(--gr-n)!important;color:#F0EDE8;box-shadow:var(--gr-up)!important;--muted:#B8B3AB;--ink:#F0EDE8;--ink2:#DCD8D1;--line:rgb(255 255 255 / .08);--surface2:#413F3B;--late:#FF8256}
${S} .pane>.hero{margin-top:0}
${S} .hero>*{grid-column:1/-1}
${S} .hero .a3d,${S} .hero .hart{display:none!important}
${S} .hero>.cap{grid-column:1/-1;color:#B8B3AB!important}
${S} .hero>.cap em{color:#DCD8D1!important}
${S} .hero .big,${S} .hero[class*=" h-"] .big{grid-column:1;margin:12px 0 4px;font-size:40px!important;line-height:44px;letter-spacing:-.03em!important;color:#F0EDE8;white-space:nowrap}
${S} .hero .lead,${S} .lead{grid-column:1/-1;margin-top:8px;max-width:none;font:400 13px/18px var(--sgf);color:#B8B3AB}
${S} .hero .lead b{font-weight:600;color:#F0EDE8}
${S} .hero b,${S} .hero .big{color:#F0EDE8}
${S} .hero .cap,${S} .hero .cap em,${S} .hero small,${S} .hero .fd-l,${S} .hero .fd-g,${S} .hero .fd-when,${S} .hero .bu{color:#B8B3AB!important}
${S} .hero>.hero-stats{grid-column:2;grid-row:2;align-self:start;display:grid;grid-template-columns:1fr;gap:0;margin:8px 0 0;padding:2px 10px;border:0;border-radius:12px;background:#1E1D1B;box-shadow:var(--gr-wl)}
${S} .hero>.hero-stats>div{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:30px;padding:0}
${S} .hero>.hero-stats>div+div{box-shadow:inset 0 1px 0 rgb(255 255 255 / .06)}
${S} .hero>.hero-stats .cap{white-space:nowrap}
${S} .hero-stats b,${S} .hero .hero-stats b{font-size:14px!important;line-height:20px;color:#F0EDE8!important;white-space:nowrap}
${S} .hero.gr-long .big{grid-column:1/-1}
${S} .hero.gr-long>.hero-stats{grid-column:1/-1;grid-row:auto;margin-top:12px}
${S} .hero>.hero-actions{margin-top:16px;gap:8px}
${S} .hero .pill.light,${S} .hero[class*=" h-"]:not(.h-today) .pill.light{background:linear-gradient(180deg,#FF6C3B,#EE4D1D)!important;color:#1A0B05!important;box-shadow:var(--gr-po)!important}
${S} .hero .pill.light,${S} .hero .pill.light *{color:#1A0B05!important}
${S} .hero .pill.glassy{background:linear-gradient(180deg,#4E4B47,#42403C)!important;color:#F0EDE8!important;box-shadow:var(--gr-key)!important}
${S} .hero .fd-nav button{border-radius:12px;background:linear-gradient(180deg,#4E4B47,#42403C);color:#F0EDE8;box-shadow:var(--gr-key)}
${S} .hero .fd-head b,${S} .hero .fdv b{color:#F0EDE8!important;font-weight:600}
${S} .hero .fdp{border-radius:12px;background:#1E1D1B;color:#F0EDE8;box-shadow:var(--gr-wl)}
${S} .hero .fdp .fill{background:#DAD6CE;opacity:.16}
${S} .hero .fdp[aria-pressed="true"]{background:linear-gradient(180deg,#4C4945,#3B3936);color:#F0EDE8;box-shadow:var(--gr-key)}
${S} .hero .fdp[aria-pressed="true"] span{color:inherit}
${S} .fdw-d.on{color:#1C1B19!important}
${S} .fd-week{gap:2px}
${S} .hero .fd-nav button,${S} .hero [data-fdwk]{width:44px;height:44px}
${S} .mbar{background:#1E1D1B!important;box-shadow:0 1px 0 rgb(255 255 255 / .06)}
${S} .mbar i{background:#DAD6CE!important}
${S} .fd-search{border-radius:12px!important;background:#1E1D1B!important;color:#B8B3AB;box-shadow:var(--gr-wl)!important}
${S} .fd-search .sc,${S} .fd-search .sc.ai{border-radius:8px;background:linear-gradient(180deg,#4E4B47,#42403C);color:#F0EDE8;box-shadow:var(--gr-key)}
${S} :is(.fd-add,.pjx-edit,.fav,.addc){min-width:44px;min-height:44px}
${S} .chipx{min-height:44px;border-radius:12px}
/* palette: the only orange on a screen is urgency; positives and chart lines read as warm paper */
${S} .wcard svg.chart .line,${S} svg.chart polyline.line{stroke:#DAD6CE}
${S} svg.chart circle{stroke:#DAD6CE}
${S} .fl-tabs button[aria-selected="true"]::after{background:#DAD6CE;height:2px;border-radius:2px}
${S} .fl-top{align-items:center;gap:8px}
${S} .fl-top .chipx,${S} .fl-top .ring2{height:44px;min-height:44px;padding:0 14px;display:inline-flex;align-items:center;border-radius:12px}
${S} .fl-top .ring2{border:0;background:#1E1D1B;box-shadow:var(--gr-wl)}
${S} .fl-top select,${S} .fl-top .sel-btn{min-height:44px;height:44px}
${S} .searchbox{height:52px;padding:0 14px;border:0;border-radius:12px;background:#1E1D1B;box-shadow:var(--gr-wl)}
${S} .searchbox input{height:48px;background:transparent!important;box-shadow:none!important;border-radius:0!important}
${S} .logbtn{height:52px;border-radius:12px}
${S} .jbar>em{background:rgb(218 214 206 / .22);box-shadow:inset 0 0 0 1.5px rgb(218 214 206 / .7)}
${S} .fl-top{flex-wrap:nowrap;min-width:0}
${S} .fl-top .chipx{font-size:13px;padding:0 12px;gap:6px;white-space:nowrap}
${S} .fl-top .ring2{padding:0 10px}
${S} .fl-top>.grow{display:none}
${S} .fl-top>#flCopy{margin-left:auto;flex:none}
${S} #view input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),${S} .sheet input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="hidden"]){min-height:44px}
${S} .segs i{background:#1E1D1B}${S} .segs i.on{background:#DAD6CE}
${S} .jbar>i{background:#1E1D1B!important;box-shadow:var(--gr-wl)}
${S} .cw-b{background:#1E1D1B!important}${S} .cw-b>i,${S} .fd-pill>i{background:#DAD6CE!important}
${S} .cw-more{min-height:44px}
${S} .rc-row>i{background:#1E1D1B}${S} .rc-row>i>i{background:#DAD6CE!important}

/* folders and cards */
${S} #view .folder{border-radius:16px!important;padding:12px}
${S} #view .folder b{font:500 14px/20px var(--sgf)}
${S} #view .folder.on,${S} #view .folder.card-s.on{background:#262523!important;color:#F0EDE8!important;box-shadow:var(--gr-keyd),inset 0 -3px 0 #FF5A2A!important}
${S} #view .folder.on b,${S} #view .folder.on span{color:#F0EDE8!important}
${S} #view .folder.on .cap{color:#B8B3AB!important}
${S} #view .folder.on .ico{background:#1E1D1B!important;color:#F0EDE8!important}
${S} .folder.new{border-radius:16px;border-color:#5A5752;color:#DCD8D1}
${S} #view .card.card-s{border-radius:16px!important;padding:12px}
${S} #view .card.card-s p{font-size:13px;line-height:18px;color:#B8B3AB}

/* ---------- calendar ---------- */
${S} .cal-f{gap:8px}
${S} .cal-f button{height:44px;padding:0 12px;gap:8px;border-radius:12px;border:0;background:#262523;color:#B8B3AB;font:500 13px var(--sgf);box-shadow:var(--gr-keyd)}
${S} .cal-f button[aria-pressed="true"]{background:linear-gradient(180deg,#45423E,#3A3835);color:#F0EDE8;box-shadow:var(--gr-key)}
${S} .cal-f button i{width:8px;height:8px;border-radius:50%!important;background:#1E1D1B!important;opacity:1;box-shadow:0 1px 0 rgb(255 255 255 / .07)}
${S} .cal-f button[aria-pressed="true"] i{background:#DAD6CE!important;box-shadow:none}
${S} .cal-f button[aria-pressed="true"] i.due{background:#FF5A2A!important}
${S} .wk.card-s{padding:12px;background:#353431 var(--gr-n)!important;box-shadow:var(--gr-up)!important}
${S} .wk-top b{font:600 15px/20px var(--sgf)}
${S} .wk-nav{width:44px;height:44px;border-radius:12px;background:linear-gradient(180deg,#4E4B47,#42403C);color:#F0EDE8;box-shadow:var(--gr-key)}
${S} .wk-hours span{font:500 11px/12px var(--gr-mono);color:#B8B3AB}
${S} .wk .blk{background:#4A4743!important;border-left:3px solid #B8B3AB;border-radius:8px;color:#F0EDE8!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .08),0 1px 1px rgb(0 0 0 / .3)!important;font-weight:500}
${S} .wk .blk.k-meeting{border-left-color:#F0EDE8;background:#55524D!important}
${S} .wk .blk small{color:#DCD8D1}
${S} .wk .wcol.on{background:rgb(0 0 0 / .16)!important}
${S} .nowline{background:#FF5A2A}
${S} .mgrid{gap:2px}
${S} .mgrid .mh,${S} .wk-head .wd span{font:500 12px/16px var(--sgf);color:#B8B3AB}
${S} .mgrid .mc{aspect-ratio:auto;min-height:46px;padding-top:6px;gap:4px;border-radius:8px;background:#2E2D2A;box-shadow:inset 0 1px 0 rgb(255 255 255 / .05)}
${S} .mgrid .mc b.num,${S} .wk-head .wd b.num{font-size:14px!important;line-height:20px;color:#F0EDE8}
${S} .mgrid .mc.out{opacity:1;background:transparent;box-shadow:none}
${S} .mgrid .mc.out b{opacity:1;color:#A6A199}
${S} .mgrid .mc.out .dots{opacity:.5}
${S} .mgrid .mc .dots i{width:4px;height:4px;background:#8E8A83}
${S} .mgrid .mc .dots i.due{background:#FF5A2A}
${S} .mgrid .mc.today,${S} .wk-head .wd.today{box-shadow:inset 0 0 0 1.5px #8E8A83}
${S} .mc.on,${S} .wd.on,${S} .mgrid .mc.on{background:linear-gradient(180deg,#FF6C3B,#EE4D1D);color:#1A0B05;box-shadow:var(--gr-po)}
${S} .mc.on b,${S} .wd.on b,${S} .wd.on span{color:#1A0B05!important}
${S} .mgrid .mc.on b.num,${S} .wk-head .wd.on b.num,${S} .mc.on.today b,${S} .wd.on.today b{color:#1C1B19}
${S} .mc.on .dots i:not(.due){background:#55524D}
${S} .mc.on .dots i.due{background:#D8421A}
${S} .wk-head .wd{border-radius:8px;min-height:44px}
${S} .wk-head .wd.on span{color:#4A4743}
${S} .wd i.has{background:#1E1D1B;color:#F0EDE8;border-radius:999px;font-family:var(--gr-mono)}
${S} .wd.on i.has{background:#1C1B19;color:#F0EDE8}
${S} .tray-h b{font:600 14px/20px var(--sgf)}
${S} #view .tchip{border-radius:8px!important;font:500 13px/18px var(--sgf)}
${S} .tchip small{font:400 12px/16px var(--sgf);color:#B8B3AB}

/* heat maps are perforations: a lit hole is a day you showed up */
${S} .hm button,${S} .jhm button{border-radius:50%}
${S} .hm button[data-v="0"]{background:#1E1D1B;box-shadow:inset 0 1px 1px rgb(0 0 0 / .5)}
${S} #view :is(.hm,.jhm) button.l1,${S} #view .legend .l1{background:#55524D!important}
${S} #view :is(.hm,.jhm) button.l2,${S} #view .legend .l2{background:#8E8A83!important}
${S} #view :is(.hm,.jhm) button.l3,${S} #view .legend .l3{background:#B8B3AB!important}
${S} #view :is(.hm,.jhm) button.l4,${S} #view .legend .l4{background:#F0EDE8!important}
${S} #view .legend i:not([class]){background:#1E1D1B!important}
${S} .hm button.now,${S} .jhm button.now,${S} .jhm button[aria-current]{outline:1.5px solid #DAD6CE;outline-offset:2px;box-shadow:none}

/* ---------- the chin: six keys in a row; the one you are on is held down with its lamp lit ---------- */
${SP} .dock{padding:8px 12px max(8px,env(safe-area-inset-bottom,0px));background:#232220 var(--gr-n);box-shadow:inset 0 1px 0 rgb(255 255 255 / .08),0 -1px 0 rgb(0 0 0 / .55),0 -14px 24px -14px rgb(0 0 0 / .6)}
${S} .dock::before{display:none}
${SP} .dock-in{gap:6px;align-items:stretch}
${SP} .tabs{grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;padding:0;border-radius:0;background:none;box-shadow:none!important}
${S} .tabs{background:#232220;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .06)!important}
${S} .tabs .ind,${S} .tabs .ind.lens{display:none!important}
${S} .tabs button{position:relative;height:54px;border-radius:12px;gap:3px;padding-top:9px;background:linear-gradient(180deg,#45423E,#383633);color:#B8B3AB;font:500 11px/14px var(--sgf);letter-spacing:0;box-shadow:var(--gr-key);transition:transform .12s ease-out!important}
${S} .tabs button svg.i{width:20px;height:20px}
${S} .tabs button::before{content:"";position:absolute;left:50%;top:6px;width:14px;height:3px;margin-left:-7px;border-radius:999px;background:#1E1D1B;box-shadow:0 1px 0 rgb(255 255 255 / .08)}
${S} .tabs button.on,${S} .tabs.lensing button.on{color:#F0EDE8!important;background:#2A2927;box-shadow:var(--gr-keyd);transform:translateY(1px)}
${S} .tabs button.on::before{background:#FF5A2A;box-shadow:none}
${S} .tabs button.under{color:#F0EDE8!important;transform:translateY(1px)}
${S} .tabs button:active{transform:translateY(1.5px)}
${S} .fab,${SP} .fab{width:54px;height:54px;border-radius:12px;background:linear-gradient(180deg,#E4E0D8,#C9C5BD)!important;background-image:linear-gradient(180deg,#E4E0D8,#C9C5BD)!important;color:#1C1B19;box-shadow:var(--gr-pp)}
${S} .fab svg,${S} .fab svg.i{width:24px;height:24px;color:#1C1B19;stroke:#1C1B19;stroke-width:2.2}
${S} .fab:active{transform:translateY(1.5px)!important}
${S} .nbrail{background:linear-gradient(180deg,#45423E,#383633);color:#B8B3AB;border-radius:12px;box-shadow:var(--gr-key)}
${S} .toast{border-radius:12px;background:linear-gradient(180deg,#4A4743,#3A3835);color:#F0EDE8;font:500 14px/20px var(--sgf);box-shadow:var(--gr-key),0 16px 26px -12px rgb(0 0 0 / .8)}
${S} .toast button{color:#FF8256}
${S} .toast.act button{color:#1C1B19;font-weight:600}

/* ---------- drawers ---------- */
${S} .wrap .scrim{background:rgb(14 13 12 / .64);-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
${S} .sheet,${S} .sheet.m-top,${S} .sheet.m-zoom,${S} .sheet.m-bottom{top:auto;left:0;right:0;bottom:0;translate:none;max-width:560px;margin:0 auto;max-height:calc(100% - env(safe-area-inset-top,0px) - 14px);border-radius:22px 22px 0 0;padding:12px 16px calc(20px + env(safe-area-inset-bottom,0px));background:#2F2E2B var(--gr-n);box-shadow:inset 0 1px 0 rgb(255 255 255 / .1),0 -1px 0 rgb(0 0 0 / .5),0 -18px 36px -18px rgb(0 0 0 / .7);transform-origin:50% 100%!important;transform:translateY(105%);opacity:1;transition:transform .34s var(--gr-e)}
${S} .sheet.m-bottom.tall{top:calc(10px + env(safe-area-inset-top,0px));max-height:none}
${S} .sheet.ad-sheet{max-height:min(86dvh,720px)!important}
${S} .wrap.open .sheet.sheet{transform:none}
${S} .wrap.closing .sheet.sheet{transition:transform .26s cubic-bezier(.4,0,.8,.4)}
${S} .grab{width:56px;height:6px;margin:0 auto 10px;border-radius:0;background:radial-gradient(circle,#121110 0 2px,transparent 2.6px) 0 0/8px 6px repeat-x}
${S} .sh-h{min-height:44px;margin-bottom:16px}
${S} .x{width:44px;height:44px;border-radius:12px;background:linear-gradient(180deg,#4E4B47,#42403C);color:#F0EDE8;box-shadow:var(--gr-key)}
${S} .back,${S} [data-back]{color:#F0EDE8;min-height:44px}
/* the action bar: full width, the one orange thing in a drawer, parked at the bottom */
${S} .sheet .primary{height:56px;border-radius:12px;background:linear-gradient(180deg,#FF6A3D,#F04E20);color:#1A0B05;font:600 16px var(--sgf);box-shadow:inset 0 1px 0 rgb(255 255 255 / .34),inset 0 -1px 0 rgb(0 0 0 / .22),0 1px 1px rgb(0 0 0 / .4),0 8px 14px -8px rgb(0 0 0 / .6)}
${S} .sheet .primary:active{transform:translateY(1.5px)!important;box-shadow:inset 0 2px 3px rgb(0 0 0 / .3)!important}
${S} .sheet .sh-actions{gap:8px;margin-top:16px}
${S} .sheet #entryForm>.sh-actions{position:sticky;bottom:calc(-20px - env(safe-area-inset-bottom,0px));z-index:3;margin:16px -16px calc(-20px - env(safe-area-inset-bottom,0px));padding:12px 16px calc(16px + env(safe-area-inset-bottom,0px));background:#2F2E2B var(--gr-n);box-shadow:0 -1px 0 rgb(0 0 0 / .4),inset 0 1px 0 rgb(255 255 255 / .06)}
${S} .sheet #entryForm>.sh-actions .primary{flex:1}
${S} .sheet .fld{gap:6px;margin-bottom:12px}
/* importance: a four-way switch, each position with its own lamp */
${S} .lvpick{gap:4px;padding:4px;border-radius:16px;background:#1E1D1B;box-shadow:var(--gr-wl)}
${S} .lvpick button{height:56px;gap:6px;border-radius:12px;background:none;color:#B8B3AB;font:500 12px/16px var(--sgf);box-shadow:none}
${S} .lvpick .sw-Low{--lc:#B8B3AB}${S} .lvpick .sw-Normal{--lc:#F0EDE8}${S} .lvpick .sw-High{--lc:#F2B05A}${S} .lvpick .sw-Urgent{--lc:#FF8256}
${S} .lvpick button .lvb,${S} .lvpick button svg{color:var(--lc)}
${S} .lvpick button[aria-pressed="true"]{background:linear-gradient(180deg,#4C4945,#3B3936);color:#F0EDE8;box-shadow:var(--gr-key)}
${S} .lvpick .sw-Urgent[aria-pressed="true"]{background:linear-gradient(180deg,#FF6A3D,#F04E20);color:#1A0B05;box-shadow:inset 0 1px 0 rgb(255 255 255 / .3),0 1px 2px rgb(0 0 0 / .4)}
${S} .lvpick .sw-Urgent[aria-pressed="true"] .lvb{color:#1A0B05}
/* the + drawer: a keypad, a slot to type into, then every type on one panel */
${S} .ad-cap,${S} .ad-h{font:500 13px/18px var(--sgf);color:#B8B3AB}
${S} .ad-cap{margin:0 4px 8px}
${S} .ad-top{gap:8px}
${S} .ad-big{min-height:84px;padding:10px;gap:8px;border-radius:12px;background:linear-gradient(180deg,#4A4743,#3B3936);color:#F0EDE8;font:500 14px/20px var(--sgf);box-shadow:var(--gr-key)}
${S} .ad-big .ad-i{width:36px;height:36px;border-radius:8px;background:#1E1D1B;color:#F0EDE8;box-shadow:var(--gr-wl)}
${S} .ad-q{margin:12px 0 0}
${S} .qbar{border-radius:12px;background:#1E1D1B;box-shadow:var(--gr-wl)}
${S} .qbar input{box-shadow:none;background:transparent;border-radius:12px!important}
${S} .qbar button{min-width:44px;min-height:44px;border-radius:8px;background:linear-gradient(180deg,#FF6C3B,#EE4D1D);color:#1A0B05;box-shadow:var(--gr-po)}
${S} .qbi{color:#B8B3AB}
${S} .graphite-adp{margin-top:16px;border-radius:16px;background:#383633;box-shadow:inset 0 1px 0 rgb(255 255 255 / .07),0 1px 0 rgb(0 0 0 / .4)}
${S} .graphite-adp .ad-g{display:grid;grid-template-columns:76px minmax(0,1fr);align-items:start;gap:8px;margin:0;padding:10px 10px 10px 14px}
${S} .graphite-adp .ad-g+.ad-g{box-shadow:inset 0 1px 0 rgb(255 255 255 / .06)}
${S} .graphite-adp .ad-h{margin:0;min-height:44px;gap:0;align-items:center}
${S} .ad-h i{display:none}
${S} .ad-row{gap:6px}
${S} .ad-pill{height:44px;padding:0 12px 0 8px;gap:6px;border-radius:8px;background:linear-gradient(180deg,#504D49,#444240);color:#F0EDE8;font:500 13px var(--sgf);box-shadow:var(--gr-key)}
${S} .ad-pill .ad-i{width:24px;height:24px;border-radius:0;background:none;color:#DCD8D1;box-shadow:none}
/* settings and the design picker: grouped rows on one panel */
${S} .sheet .set-grp{margin:20px 4px 8px;font:500 13px/18px var(--sgf);color:#B8B3AB}
${S} .sheet .navrow{min-height:60px;padding:8px 12px;background:#383633;box-shadow:none}
${S} .sheet .navrow+.navrow{box-shadow:inset 0 1px 0 rgb(255 255 255 / .06)}
${S} .sheet .set-grp+.navrow{border-radius:16px 16px 0 0}
${S} .sheet .navrow:has(+.set-grp),${S} .sheet .navrow:last-child{border-radius:0 0 16px 16px}
${S} .sheet .set-grp+.navrow:has(+.set-grp),${S} .sheet .set-grp+.navrow:last-child{border-radius:16px}
${S} .sheet .navrow .ico{width:36px;height:36px;border-radius:8px;background:#1E1D1B;color:#F0EDE8}
${S} .sheet .navrow .t{font:500 15px/20px var(--sgf)}
${S} .sheet .navrow .t small{font:400 13px/18px var(--sgf);color:#B8B3AB}
${S} .sheet .navrow:active{background:#2F2E2B}
${S} .dzr,${S} .dzo{border-radius:16px;background:#383633;box-shadow:inset 0 1px 0 rgb(255 255 255 / .07),0 1px 0 rgb(0 0 0 / .4)}
${S} .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 2px #DAD6CE}
${S} .dzs{border-radius:8px}
${S} .dzn b,${S} .dzo b{font:600 15px/20px var(--sgf)}
${S} .dzn small,${S} .dzo small{font:400 13px/18px var(--sgf);color:#B8B3AB}
${S} .dzc{color:#F0EDE8;font:500 13px var(--sgf)}
${S} #tryNext{border-radius:12px!important;background:linear-gradient(180deg,#4E4B47,#42403C)!important;color:#F0EDE8!important;font-weight:500!important;box-shadow:var(--gr-key)}
/* caffeine */
${S} .caf-di{border-radius:8px;background:#1E1D1B;color:#DCD8D1;box-shadow:var(--gr-wl)}
${S} .caf-l{border-radius:16px;background:#383633;overflow:hidden}
${S} .caf-l button{min-height:56px}
${S} .caf-l button+button{box-shadow:inset 0 1px 0 rgb(255 255 255 / .06)}
${S} .caf-l button[aria-pressed="true"]{background:#262523;box-shadow:inset 3px 0 0 #DAD6CE}
${S} .caf-er,${S} .caf-dd{border-radius:12px;background:#383633}
${S} #view .caf-dd{background:#1E1D1B;box-shadow:var(--gr-wl)}
${S} .caf-sel.card-s{border-radius:16px;background:#383633}
${S} .caf-rc button{border-radius:8px}
${S} .caf-rc svg{color:#DCD8D1}
${S} .caf-er input,${S} .caf-at input{background:#1E1D1B;border-radius:8px!important}
${S} .caf-gh{font:500 13px/18px var(--sgf);color:#B8B3AB}
${S} .cg-l,${S} .cg-l.hot{stroke:#FF5A2A}
${S} .cg-dot{fill:#FF5A2A;stroke:#353431}
${S} .cg-wired{fill:#FF5A2A}
${S} .cg-m.bed path{stroke:#DAD6CE}${S} .cg-m.bed text{fill:#DAD6CE}${S} .cg-z circle{fill:#DAD6CE}${S} .cg-z svg path{fill:#1C1B19}
${S} .cg-as{color:#DAD6CE}
${S} .hicog button[aria-pressed="true"]{color:#1C1B19}
${S} .ilq{position:relative;height:36px;border-radius:8px;background:linear-gradient(180deg,#4E4B47,#42403C);color:#F0EDE8;font-weight:500;box-shadow:var(--gr-key)}
${S} .ilq::after{content:"";position:absolute;inset:-5px -2px}

/* ---------- the opening ---------- */
${S} .graphite-iw{position:absolute;left:50%;top:50%}
${S} .graphite-iw .graphite-t1 path{opacity:1;transition:none}
${S} .graphite-iw .graphite-pt{transition:none}
${S} .graphite-ir{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}
${S} .graphite-ir b{font:600 28px/32px var(--sgf);letter-spacing:-.02em;color:#F0EDE8}
${S} .graphite-ir small{font:500 12px/16px var(--gr-mono);color:#B8B3AB}

/* ---------- motion off ---------- */
${S}[data-motion="off"] .graphite-t1 path,${S}[data-motion="off"] .graphite-pt{transition:none!important}
${S}[data-motion="off"] body *,${S}[data-motion="off"] body *::after{transition-duration:.01s!important;transition-delay:0s!important}
@media (prefers-reduced-motion:reduce){${S} body *,${S} body *::after{transition-duration:.01s!important;transition-delay:0s!important}}
@media (prefers-reduced-motion:reduce){${S} .graphite-t1 path,${S} .graphite-pt,${S} #view li.row .chk i::after{transition:none!important}}
</style>`);
}
