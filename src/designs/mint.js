/* design: mint
   "Hive". A near-black green page carrying tall charcoal cards. Every tab opens on one tall card that holds the bar icons, the
   headline, the sub-tabs and the lead figure. On Today the day's seven figures are a honeycomb you can tap. The dock is
   one black bar: the active tab is a hexagonal window cut through to the page, and the + is the one lime hexagon.
   One motion idea everywhere: a hexagon turns one sixth into place. Lime is the action colour; coral is only for urgent. */
{
const P=dzSel('mint')+'[data-design]';
const OUT='cubic-bezier(.2,.8,.2,1)';
const C={page:'#090D0A',black:'#1A211C',on:'#0E1310',s1:'#222A24',s2:'#2C362E',ink:'#F2F6EC',lime:'#A6E660',lilac:'#B8B1F9',orange:'#F4A06B',green:'#1E5A3C',coral:'#FF5B45'};
const still=()=>{try{return document.documentElement.dataset.motion==='off'||(typeof noMotion==='function'&&noMotion())||matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){return false}};
const Ai=(n,k,o)=>{try{return n&&n.animate(k,o)}catch(e){return null}};
const A=(n,k,o)=>{try{if(!n)return null;n.getAnimations().forEach(a=>{if(a.id==='mint')a.cancel()});const a=n.animate(k,o);a.id='mint';return a}catch(e){return null}};
/* one hexagon, pointy end up, corners eased by the stroke */
const hexSvg=c=>`<svg class="mint-hs" viewBox="0 0 100 115.47" preserveAspectRatio="none" aria-hidden="true"><polygon points="50,4 96,30 96,85.5 50,111.5 4,85.5 4,30" fill="${c}" stroke="${c}" stroke-width="8" stroke-linejoin="round"/></svg>`;
const ARROW='<svg class="mint-ar" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.2 8.8 8.8 3.2M4.2 3.2h4.6v4.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/* the honeycomb: seven cells, 2 / 3 / 2. Left and top in % of the cluster box; the order is centre first, then clockwise. */
const SLOT={d:[33.9,30.6],a:[16.95,0],b:[50.86,0],e:[67.8,30.6],g:[50.86,61.2],f:[16.95,61.2],c:[0,30.6]};
const TONE={d:[C.lime,'k'],a:[C.lilac,'k'],b:[C.orange,'k'],f:[C.green,'l'],c:[C.s2,'l'],e:[C.s2,'l'],g:[C.s2,'l']};
const attrsOf=el=>el?[...el.attributes].filter(a=>a.name.startsWith('data-')&&a.name!=='data-d8').map(a=>`${a.name}="${esc(a.value)}"`).join(' '):'';
const txt=n=>n?n.textContent.replace(/\s+/g,' ').trim():'';
function mintCell(slot,src,n,l,sub){
  const[x,y]=SLOT[slot],[bg,ink]=TONE[slot];
  return`<button class="mint-h mint-h-${slot} ${ink==='k'?'dk':'lt'}" style="left:${x}%;top:${y}%" ${attrsOf(src)} aria-label="${esc(l+' '+n+(sub?' '+sub:''))}">${hexSvg(bg)}<span class="mint-hc">${ARROW}<b class="mint-hn">${esc(n)}${sub?`<small>${esc(sub)}</small>`:''}</b><span class="mint-hl">${esc(l)}</span></span></button>`}
/* thin vertical lines, one per day */
function mintLines(arr,hot){const mx=Math.max(1,...arr);return`<span class="mint-bars" aria-hidden="true">${arr.map((v,i)=>`<i class="${v?'':'z'}${i===hot?' now':''}" style="height:${v?Math.max(18,Math.round(v/mx*100)):8}%"></i>`).join('')}</span>`}
function mintFortnight(){
  const due=Array(14).fill(0),log=Array(14).fill(0);let nd=0,nl=0;
  try{const t0=new Date();t0.setHours(0,0,0,0);
    for(const e of db.entries){
      if(!e.done&&(e.type==='task'||e.type==='reminder')&&e.due){const dd=dayDiff(e.due);if(dd<14){due[Math.max(0,dd)]++;nd++}}
      if(e.created&&!e.sample){const c=new Date(e.created);c.setHours(0,0,0,0);const ago=Math.round((t0-c)/864e5);if(ago>=0&&ago<14){log[13-ago]++;nl++}}}
  }catch(e){}
  const s=document.createElement('section');s.className='sec mint-fort';
  s.innerHTML=`<div class="sec-h"><h2>Two weeks</h2><span class="cap">ahead and behind</span></div><div class="mint-hg">
    <button class="mint-hgc a" data-goto="work:task">${mintLines(due,0)}<b class="num">${nd}</b><span>Due, next 14 days</span></button>
    <div class="mint-hgc b">${mintLines(log,13)}<b class="num">${nl}</b><span>Logged, last 14 days</span></div></div>`;
  return s}
/* Today: the bento tiles are read once and set again as the honeycomb; the next event and the two actions close the card */
function mintToday(p){
  const bento=p.querySelector(':scope>.sgbento');if(!bento||p.querySelector('.mint-today'))return;
  const q=s=>bento.querySelector(':scope>'+s),big=q('.sgt.big'),kc=q('.sgt.kc'),pr=q('.sgt.pr'),sm=[...bento.querySelectorAll(':scope>.sgt.s')];
  if(!big||!kc||!pr)return;
  const first=n=>{const t=n&&[...n.childNodes].find(c=>c.nodeType===3&&c.textContent.trim());return t?t.textContent.trim():txt(n)};
  const w=document.createElement('div');w.className='mint-today mint-bot';
  let h=mintCell('d',big,txt(big.querySelector('.n')),txt(big.querySelector('.l')))
    +mintCell('a',kc,txt(kc.querySelector('.n')),txt(kc.querySelector('.l')))
    +mintCell('b',pr,first(pr.querySelector('.n')),txt(pr.querySelector('.l')),txt(pr.querySelector('.n small')).replace(/\s+/g,''));
  ['c','e','f','g'].forEach((s,i)=>{const b=sm[i];if(b)h+=mintCell(s,b,txt(b.querySelector('.n')),txt(b.querySelector('.l')))});
  w.innerHTML=`<div class="mint-hive">${h}</div>`;
  const nx=q('.sgt.nx'),acts=bento.querySelector('.sgacts');
  if(nx){nx.classList.add('mint-nx');w.appendChild(nx)}
  if(acts){acts.classList.add('mint-two');w.appendChild(acts)}
  bento.before(w);bento.classList.add('mint-off');
  const sc=p.querySelector(':scope>.sgscene');if(sc)sc.classList.add('mint-top');
  /* the backup note must not split the card in two */
  const bk=p.querySelector(':scope>.banner');if(bk)w.after(bk);
  const mot=p.querySelector(':scope>.mot');
  const firstSec=p.querySelector(':scope>section.sec');
  if(firstSec){const f=mintFortnight();(firstSec.nextElementSibling?firstSec.after(f):p.appendChild(f))}
  if(mot&&firstSec)firstSec.before(mot)}
/* every other tab: the scene, the sub-tabs and the lead card read as one tall black card */
function mintHead(k,p){
  const sc=p.querySelector(':scope>.sgscene');if(!sc)return;
  let n=sc.nextElementSibling;if(n&&n.matches('.sgcap'))n=n.nextElementSibling;
  const chain=[];
  if(n&&n.matches('.chips')){chain.push(n);n=n.nextElementSibling}
  if(n&&n.matches('.hero:not(.sgoff)')){chain.push(n)}
  else if(k==='plan'&&n&&n.matches('section.sec'))chain.push(n);
  if(!chain.length)return;
  sc.classList.add('mint-top');chain.forEach((c,i)=>c.classList.add(i===chain.length-1?'mint-bot':'mint-mid'))}
/* numbers count up to their value instead of appearing */
function mintCount(root,delay){if(still())return;
  root.querySelectorAll('.mint-hn,.mint-hgc b').forEach(b=>{const t=[...b.childNodes].find(c=>c.nodeType===3);if(!t)return;const raw=t.textContent.trim(),m=/^(\$?)([\d,]+)$/.exec(raw);if(!m)return;
    const to=+m[2].replace(/,/g,'');if(!to||to>99999)return;const t0=performance.now()+(delay||0),D=420,fmt=v=>m[1]+(m[2].includes(',')?v.toLocaleString('en-US'):String(v));
    t.textContent=fmt(0);const step=now=>{if(!b.isConnected){return}const x=Math.max(0,Math.min(1,(now-t0)/D)),e=1-Math.pow(1-x,3);t.textContent=fmt(Math.round(to*e));if(x<1)requestAnimationFrame(step);else t.textContent=raw};
    requestAnimationFrame(step)})}
/* a tapped check turns one sixth as it fills */
function mintTap(ev){if(!dzIs('mint')||still())return;const t=ev.target.closest&&ev.target.closest('.chk,.mint-h,.ad-big,.fab,.lvpick button');if(!t)return;
  const n=t.matches('.chk')?t.querySelector('i'):t.matches('.mint-h,.ad-big,.lvpick button')?t.querySelector('.mint-hs')||t:t;
  A(n,[{transform:'rotate(-60deg) scale(.86)'},{transform:'none'}],{duration:260,easing:OUT})}
let mintIh=null;
DESIGNS.mint={
  name:'Mint',note:'Near-black page, charcoal cards, a honeycomb of the day',chrome:C.page,
  sw:[C.page,C.black,C.lime,C.lilac],
  scene(k){return dzScene(k,`<svg class="mint-deco" viewBox="0 0 120 90" aria-hidden="true"><path d="M118 8H92L78 30M40 88V64l22-12"/><circle cx="78" cy="30" r="2.5"/><circle cx="62" cy="52" r="2.5"/><polygon points="100,44 108,48.6 108,57.8 100,62.4 92,57.8 92,48.6"/></svg>`)},
  enter(){
    try{const ind=document.getElementById('ind');if(ind&&!ind.querySelector('.mint-ih')){mintIh=document.createElement('i');mintIh.className='mint-ih';ind.appendChild(mintIh)}}catch(e){}
    document.addEventListener('click',mintTap,true);
    try{moveInd(true)}catch(e){}},
  leave(){
    document.removeEventListener('click',mintTap,true);
    try{document.querySelectorAll('#ind .mint-ih').forEach(n=>n.remove());mintIh=null;
      const ind=document.getElementById('ind');if(ind){ind.getAnimations&&ind.getAnimations().forEach(a=>a.cancel());delete ind.dataset.x;delete ind.dataset.y;ind.style.width='';ind.style.height='';ind.style.transform=''}
      const sh=document.querySelector('.sheet');if(sh)sh.classList.remove('mint-add','mint-form');
      setTimeout(()=>{try{moveInd(true)}catch(e){}},0)}catch(e){}},
  pane(k,p){p.classList.add('mint-p','mint-p-'+k);if(k==='today')mintToday(p);else mintHead(k,p)},
  sheet(el){
    el.classList.toggle('mint-add',!!el.querySelector('.ad-top'));
    el.classList.toggle('mint-form',!!el.querySelector('form#entryForm'));
    el.querySelectorAll('.ad-big').forEach(b=>{if(!b.querySelector('.mint-hs'))b.insertAdjacentHTML('afterbegin',hexSvg('currentColor'))});
    if(still())return;
    el.querySelectorAll('.ad-big').forEach((b,i)=>A(b,[{transform:'rotate(-60deg) scale(.6)',opacity:0},{transform:'none',opacity:1}],{duration:300,delay:120+i*35,easing:OUT,fill:'backwards'}))},
  /* arriving on a tab: the head card settles, the cells turn into place from the centre out, the cards below rise in order */
  arrive(v,from,delay,light){
    const d0=delay||0,opening=!!document.getElementById('sgx'),kids=[...v.children],headSel='.sgscene,.mint-mid,.mint-bot';
    const head=kids.filter(n=>n.matches(headSel));
    head.forEach(n=>A(n,[{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:260,delay:d0,easing:OUT,fill:'backwards'}));
    v.querySelectorAll('.sgh .sgl>i').forEach((n,i)=>A(n,[{transform:'translateY(105%)'},{transform:'none'}],{duration:420,delay:d0+60+i*60,easing:OUT,fill:'backwards'}));
    ['d','a','b','e','g','f','c'].forEach((s,i)=>{const n=v.querySelector('.mint-h-'+s);if(n){if(opening)A(n,[{opacity:0},{opacity:1}],{duration:120,delay:d0+330,fill:'backwards'});else A(n,[{transform:'rotate(-60deg) scale(.55)',opacity:0},{transform:'none',opacity:1}],{duration:340,delay:d0+110+i*40,easing:OUT,fill:'backwards'})}});
    mintCount(v,d0+160);
    const rest=kids.filter(n=>!n.matches(headSel+',.sgcap,.mint-off,.sgoff')&&n.offsetParent&&n.getBoundingClientRect().top<innerHeight).slice(0,light?3:4);
    rest.forEach((n,i)=>A(n,[{opacity:0,transform:'translateY(26px)'},{opacity:1,transform:'none'}],{duration:320,delay:d0+160+i*45,easing:OUT,fill:'backwards'}));
    v.querySelectorAll('.mint-bars i').forEach((n,i)=>A(n,[{transform:'scaleY(0)'},{transform:'none'}],{duration:320,delay:d0+260+(i%14)*14,easing:OUT,fill:'backwards'}));
    v.querySelectorAll('.sgbar i,.dl-bar>i').forEach(b=>A(b,[{transform:'scaleX(0)'},{transform:'none'}],{duration:420,delay:d0+240,easing:OUT,fill:'backwards'}));
    return true},
  /* the opening: the honeycomb assembles in the middle of the sage page, centre cell first, then carries itself into the card */
  intro(el,api){
    const d=new Date(),day=esc(d.toLocaleDateString('en-US',{weekday:'long'})),date=esc(d.getDate()+' '+d.toLocaleDateString('en-US',{month:'long'}));
    const order=['d','a','b','e','g','f','c'];
    el.innerHTML=`<div class="mint-cv"></div><div class="mint-ix">${order.map(s=>`<i class="mint-ic" style="left:${SLOT[s][0]}%;top:${SLOT[s][1]}%">${hexSvg(TONE[s][0])}</i>`).join('')}</div><div class="mint-tx"><span><i>${day}</i></span><span class="s2"><i>${date}</i></span></div><i class="mint-il"></i>`;
    const[cv,box,tx,ln]=el.children;
    if(still()){api.reveal(0);Ai(el,[{opacity:1},{opacity:0}],{duration:260,delay:140,fill:'forwards'});return 420}
    const Wd=Math.min(264,api.W-96),Hd=Wd/1.045,L=(api.W-Wd)/2,Tp=(api.H-Hd)/2-44;
    box.style.cssText=`left:${L}px;top:${Tp}px;width:${Wd}px;height:${Hd}px`;
    tx.style.cssText=`left:0;right:0;top:${Tp+Hd+34}px`;ln.style.cssText=`left:50%;top:${Tp+Hd+10}px`;
    [...box.children].forEach((b,i)=>Ai(b,[{transform:'rotate(-60deg) scale(.4)',opacity:0},{transform:'none',opacity:1}],{duration:360,delay:120+i*70,easing:OUT,fill:'backwards'}));
    Ai(ln,[{transform:'scaleY(0)',opacity:1},{transform:'none',opacity:1}],{duration:260,delay:640,easing:OUT,fill:'backwards'});
    tx.querySelectorAll('i').forEach((n,i)=>Ai(n,[{transform:'translateY(105%)'},{transform:'none'}],{duration:420,delay:700+i*70,easing:OUT,fill:'backwards'}));
    const T=1420,real=document.querySelector('#view .mint-hive'),rr=real&&real.getBoundingClientRect();let to='translateY(-40px) scale(1.12)';
    if(rr&&rr.width&&rr.top>0&&rr.top<api.H*.8){const s=rr.width/Wd;to=`translate(${rr.left+rr.width/2-(L+Wd/2)}px,${rr.top+rr.height/2-(Tp+Hd/2)}px) scale(${s})`}
    Ai(tx,[{opacity:1},{opacity:0}],{duration:160,delay:T-80,fill:'forwards'});Ai(ln,[{opacity:1},{opacity:0}],{duration:160,delay:T-80,fill:'forwards'});
    Ai(box,[{transform:'none'},{transform:to}],{duration:440,delay:T,easing:'cubic-bezier(.65,0,.35,1)',fill:'forwards'});
    Ai(cv,[{opacity:1},{opacity:0}],{duration:320,delay:T+120,easing:OUT,fill:'forwards'});
    Ai(box,[{opacity:1},{opacity:0}],{duration:160,delay:T+400,fill:'forwards'});
    api.reveal(T+60);
    return T+580}
};
/* the dock's window rolls to the tab instead of sliding: one sixth of a turn per tab it passes */
{const _mi=moveInd;moveInd=function(instant){
  if(!dzIs('mint')||RAIL())return _mi.apply(this,arguments);
  const on=document.querySelector('#tabs button.on'),ind=document.getElementById('ind');if(!on||!ind)return;
  delete ind.dataset.y;ind.style.height='';
  const x=on.offsetLeft,w=on.offsetWidth,from=ind.dataset.x===undefined?x:Number(ind.dataset.x);
  ind.style.width=w+'px';ind.dataset.x=x;
  try{ind.getAnimations().forEach(a=>a.cancel())}catch(e){}
  ind.style.transform=`translateX(${x}px)`;
  if(instant||still()||from===x||!w)return;
  const E='cubic-bezier(.65,0,.35,1)',n=Math.max(-4,Math.min(4,Math.round((x-from)/w)));
  A(ind,[{transform:`translateX(${from}px)`},{transform:`translateX(${x}px)`}],{duration:340,easing:E});
  const hx=ind.querySelector('.mint-ih');if(hx){try{hx.getAnimations().forEach(a=>a.cancel())}catch(e){}A(hx,[{transform:`rotate(${-60*n}deg)`},{transform:'rotate(0deg)'}],{duration:340,easing:E})}}}
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-mint">
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600&display=swap');
${P}{
  --bg:${C.page}; --surface:${C.black}; --surface2:${C.s2}; --line:rgb(240 250 235 / .11); --ink:${C.ink}; --ink2:#D3DBCD; --muted:#A3AF9D;
  --accent:${C.lime}; --accent-ink:${C.on};
  --paper:${C.black}; --paper-ink:${C.ink}; --paper-sub:#A3AF9D; --paper-2:${C.s2}; --paper-line:rgb(240 250 235 / .11);
  --ptile:${C.s1}; --ptile-ink:${C.ink}; --ptile-sub:#A3AF9D;
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --bar:${C.black}; --bar-ink:#A3AF9D; --late:#FF8D7B; --soon:#F4B487; --good:${C.lime};
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:${C.black}; --pf2:${C.black}; --pin:${C.s2}; --pin2:${C.s2}; --pedge:transparent; --pedge2:transparent;
  --sh0:${C.page}; --sh1:${C.page}; --sh2:${C.page}; --sh3:${C.page};
  --sgf:'Outfit',-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text','Inter',system-ui,'Segoe UI',Roboto,sans-serif;
  --serif:var(--sgf); --ui:var(--sgf); --mono:var(--sgf); --dot:var(--sgf);
  --r-xl:28px; --r-l:22px;
  --mint-hex:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);
  --mint-out:${OUT};
  --mint-pi:#EAF1E4; --mint-ps:#A3AF9D;
  --mint-urgent:${C.coral}; --mint-urgent-text:#FF8D7B; --mint-high:${C.orange}; --mint-high-text:#F4B487; --mint-low:${C.lilac}; --mint-low-text:#C5BFFA;
  --mint-caf:${C.orange}; --mint-caf-text:#F4B487;
  --mint-lift:inset 0 1px 0 rgb(240 250 235 / .08),inset 0 0 0 1px rgb(240 250 235 / .05),0 1px 2px rgb(0 0 0 / .4),0 14px 28px -12px rgb(0 0 0 / .6);
  color-scheme:dark;
}
/* ---------- plumbing: every colour the base sheet hard-codes is pointed at this design ---------- */
${P},${P} body{background:var(--bg)!important}
${P} #boot0{background:var(--bg)!important;color:var(--bg)!important}
${P} body::before{display:none!important}
${P}.sg-over body::after{background:var(--bg)}
${P} body{font-weight:400;letter-spacing:0;font-variant-numeric:tabular-nums}
${P} :focus-visible{outline-color:${C.lime}}
${P} .badge{background:${C.ink};color:${C.on};box-shadow:0 0 0 2px ${C.black}!important;border-radius:var(--r-pill);font-weight:600}
${P} .dzr{background:${C.s1};color:${C.ink};box-shadow:inset 0 0 0 1px var(--line);border-radius:var(--r-md)}
${P} .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 1.5px ${C.lime}}
${P} .dzc{color:${C.lime}}
${P} .dzo{background:${C.s1};color:${C.ink};box-shadow:inset 0 0 0 1px var(--line);border-radius:var(--r-md)}
${P} .cg-l{stroke:var(--mint-caf)}${P} .cg-l.hot{stroke:var(--mint-urgent)}${P} .cg-wired{fill:var(--mint-urgent)}
${P} .cg-dot{fill:var(--mint-caf);stroke:var(--surface)}
${P} .cg-m.rdy path{stroke:var(--good)}${P} .cg-m.rdy text{fill:var(--good)}
${P} .cg-m.bed path{stroke:var(--mint-low-text)}${P} .cg-m.bed text{fill:var(--mint-low-text)}
${P} .cg-z circle{fill:var(--mint-low-text)}${P} .cg-z svg path{fill:var(--surface)}
${P} .cg-as{color:var(--mint-low-text)}
${P} .caf-di{background:${C.s2};color:var(--mint-caf-text);border-radius:0!important;clip-path:var(--mint-hex)}
${P} .caf-rc svg{color:var(--mint-caf-text)}
${P} .caf-l button[aria-pressed="true"]{background:${C.s2}}
${P} .ilq{background:var(--mint-urgent);color:${C.on};box-shadow:none}
${P} .jw-in button{background:${C.lime};color:${C.on};box-shadow:none}
${P} #tryNext{color:${C.on}!important}
${P} .nbrail{background:var(--bar);color:var(--bar-ink)}
${P} .hero .pill.light,${P} .hero .pill.light *{color:${C.on}!important}
${P} .fdw-d.on{color:${C.on}!important}
/* anything left sitting straight on the sage page takes the dark ink */
${P} #view :is(.pane>p,.pane>.small,.pane>.hint,.pane>.cap,.pane>h2,.pane>h3,.tli>.tm,.sprig){--ink:var(--mint-pi);--ink2:var(--mint-pi);--muted:var(--mint-ps);color:var(--mint-ps)}
/* ---------- type: one geometric face, 400 and 500, 600 only for the few things that must carry ---------- */
${P} h2,${P} :is(#top,#view) h2{font:500 22px/1.15 var(--sgf);letter-spacing:-.015em;color:${C.ink}}
${P} h2 em,${P} h3 em{font-style:normal;font-weight:500;color:inherit}
${P} h3{font:500 20px/1.2 var(--sgf);letter-spacing:-.01em}
${P} h4,${P} .card h4{font-weight:500}
${P} :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.dl .cd-l span,.dl .cd-l small){font-family:var(--sgf)!important;font-weight:500!important;letter-spacing:-.02em!important;font-variant-numeric:tabular-nums}
${P} .rt,${P} ul.rml>li.rmd .rt,${P} .dl-t{font-weight:500}
${P} .cap,${P} .small,${P} .hint{letter-spacing:0;text-transform:none}
/* ---------- the top bar: it sits inside the head card, and becomes its own black bar once the card has scrolled away ---------- */
${P} .top{margin:0 -8px!important;padding:8px 12px!important;border-radius:var(--r-lg)!important;gap:8px;background:transparent!important;box-shadow:none!important;transition:transform .32s var(--mint-out),opacity .2s ease,background-color .18s ease!important}
${P}.sg-over .top{background:${C.black}!important;box-shadow:var(--mint-lift)!important}
${P} #top .ib,${P}:not(.sg-over) #top .ib{background:transparent!important;color:${C.ink}!important;box-shadow:inset 0 0 0 1px rgb(240 250 235 / .16)!important;border-radius:var(--r-pill)!important;transition:transform .12s ease-out,background-color .12s}
${P} #top .ib:active{transform:scale(.92);background:${C.s2}!important}
${P} #top .av,${P}:not(.sg-over) #top .av{background:${C.lime};color:${C.on};box-shadow:none;border-radius:var(--r-pill)!important;font-weight:600}
${P} #top .hello{margin-left:4px}
${P} #top .hello h1,${P} #top .hello h1 em,${P}:not(.sg-over) #top .hello h1,${P}:not(.sg-over) #top .hello h1 em,${P}.sg-over #top .hello h1,${P}.sg-over #top .hello h1 em{color:${C.ink}!important}
${P} #top .hello .cap,${P}:not(.sg-over) #top .hello .cap,${P}.sg-over #top .hello .cap{color:#A3AF9D!important;font:400 14px var(--sgf)}
${P}[data-ltab="today"] #top .hello h1{display:none}
${P}[data-ltab="today"] #top .hello .cap{display:block;opacity:0;transition:opacity .18s;color:${C.ink}!important;font:500 16px var(--sgf)}
${P}.sg-over[data-ltab="today"] #top .hello .cap{opacity:1}
${P}[data-ltab]:not([data-ltab="today"]) #top .hello h1{font:500 17px var(--sgf)!important}
${P} #sampleBar{margin:8px -8px 0;padding:8px 8px 8px 16px;border-radius:var(--r-lg);background:${C.black};color:#D3DBCD;display:flex;align-items:center;gap:12px;font:400 14px/1.3 var(--sgf);box-shadow:none!important}
${P} #sampleBar[hidden]{display:none}
${P} #sampleBar span{flex:1;min-width:0}
${P} #sampleBar button{flex:none;min-height:44px;padding:0 14px;border-radius:var(--r-pill);background:${C.s2};color:${C.ink};font:500 14px var(--sgf);white-space:nowrap}
${P} #app{display:flex;flex-direction:column}
${P} #app>#sampleBar{order:3}
${P} #app>#view{order:2;min-width:0}
/* ---------- the head card ---------- */
${P} .sgcap{display:none}
${P} .sgscene.dz{height:auto!important;margin:calc(-1 * var(--tb,62px)) -8px 0!important;padding:calc(var(--tb,62px) + 20px) 20px 24px;border-radius:var(--r-xl);background:${C.black};overflow:hidden;contain:none;grid-column:auto;animation:none!important;transform:none!important;translate:none!important;top:auto!important}
${P} .sgscene.dz.mint-top{border-radius:var(--r-xl) var(--r-xl) 0 0;padding-bottom:16px}
${P} .sghd{position:relative!important;left:auto;right:auto;top:auto;opacity:1!important;animation:none!important;transform:none!important}
${P} .sgh{display:block}
${P} .sgl{display:block;overflow:hidden;padding-bottom:.08em}
${P} .sgl>i,${P} .sghd .sgl>i{display:block;font:500 clamp(36px,10.6vw,44px)/1.06 var(--sgf);letter-spacing:-.03em;color:${C.ink};text-shadow:none;font-style:normal}
${P} .sghd .sgl.sg2>i{color:#A3AF9D}
${P} .mint-deco{position:absolute;right:0;top:calc(var(--tb,62px) + 4px);width:120px;height:90px;pointer-events:none}
${P} .sgscene:not([data-k="today"]) .mint-deco{transform:scale(.72);transform-origin:100% 0}
${P} .mint-deco path{fill:none;stroke:rgb(240 250 235 / .22);stroke-width:1;vector-effect:non-scaling-stroke}
${P} .mint-deco circle{fill:#A3AF9D}
${P} .mint-deco polygon{fill:none;stroke:rgb(240 250 235 / .3);stroke-width:1}
${P} .sgscene[data-k="today"] .mint-deco polygon{fill:${C.lilac};stroke:none}
${P} .sgscene[data-k="plan"] .mint-deco polygon{fill:${C.orange};stroke:none}
${P} .sgscene[data-k="health"] .mint-deco polygon{fill:${C.lime};stroke:none}
/* the count of what is due reads as the card's one link, with its arrow */
${P} .sgpill{display:inline-flex;align-items:center;gap:8px;height:44px;margin:8px 0 0;padding:0;background:none!important;color:${C.lime}!important;font:500 16px var(--sgf);border-radius:0!important;box-shadow:none!important;clip-path:none;-webkit-backdrop-filter:none;backdrop-filter:none;transition:transform .12s ease-out}
${P} .sgpill b{background:none!important;color:inherit!important;padding:0;min-width:0;width:auto;height:auto;font:inherit;border-radius:0!important;clip-path:none}
${P} .sgpill::after{content:"";width:12px;height:12px;background:currentColor;clip-path:polygon(18% 0,100% 0,100% 82%,84% 82%,84% 27%,11% 100%,0 89%,73% 16%,18% 16%)}
${P} .sgpill:active{transform:translateX(3px)}
${P} .mint-mid,${P} .mint-bot{background:${C.black}!important;margin:0 -8px!important;box-shadow:none!important}
${P} .mint-bot{border-radius:0 0 var(--r-xl) var(--r-xl)!important}
${P} .mint-mid{border-radius:0!important}
${P} .mint-off{display:none!important}
/* ---------- the honeycomb ---------- */
${P} #view .pane>.mint-today{padding:6px 12px 16px;margin-top:-6px!important}
${P} .mint-hive{position:relative;width:100%;aspect-ratio:1.045;margin:4px 0 0}
${P} .mint-h{position:absolute;width:32.2%;aspect-ratio:1/1.1547;padding:0;clip-path:var(--mint-hex);display:grid;place-items:center;color:${C.on};transition:transform .14s ease-out;will-change:transform;-webkit-tap-highlight-color:transparent}
${P} .mint-h.lt{color:${C.ink}}
${P} .mint-h:active{transform:scale(.94)}
${P} .mint-hs{position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none}
${P} .mint-hc{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:2px;width:86%;text-align:center}
${P} .mint-ar{width:12px;height:12px;margin-bottom:4px;opacity:.8}
${P} .mint-hn{font:500 26px/1 var(--sgf);letter-spacing:-.02em;font-variant-numeric:tabular-nums;white-space:nowrap}
${P} .mint-hn small{font:400 12px/1 var(--sgf);letter-spacing:0;margin-left:2px;color:inherit!important;opacity:.82}
${P} .mint-hl{font:400 12px/1.2 var(--sgf);max-width:84px;opacity:.86}
${P} .mint-h.dk .mint-hl{opacity:.8}
${P} .mint-h-d .mint-hn{font-size:38px}
${P} .mint-h-d .mint-hl{font-weight:500;opacity:1}
${P} .mint-nx{display:flex!important;align-items:center;gap:12px;min-height:52px;margin:12px 8px 0!important;padding:8px 0 0!important;background:none!important;border-radius:0!important;box-shadow:inset 0 1px 0 var(--line)!important;clip-path:none;color:${C.ink};font:400 15px var(--sgf);grid-column:auto!important;position:relative}
${P} .mint-nx::before{content:"";position:absolute;left:0;top:-2px;width:5px;height:5px;border-radius:50%;background:#A3AF9D}
${P} .mint-nx svg{width:18px;height:18px;color:#A3AF9D;flex:none}
${P} .mint-nx b{font-weight:500;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${P} .mint-nx :is(span,small,time){margin-left:auto;color:#A3AF9D;white-space:nowrap}
/* the two-way pill: one side lime */
${P} .mint-two{display:grid!important;grid-template-columns:1.25fr 1fr;gap:0;height:60px;margin:8px 8px 0!important;padding:4px!important;border-radius:var(--r-pill);background:${C.s2};grid-column:auto!important}
${P} .mint-two #fab2{display:none}
${P} .mint-two .pill{height:52px!important;min-height:0;border-radius:var(--r-pill)!important;clip-path:none;font:500 15px var(--sgf);gap:8px;box-shadow:none!important;transition:transform .12s ease-out}
${P} .mint-two .pill.light{background:${C.lime}!important;color:${C.on}!important}
${P} .mint-two .pill.glassy{background:transparent!important;color:${C.ink}!important}
${P} .mint-two .pill:active{transform:scale(.96)}
/* ---------- cards: every section is one black card; its title is set inside it ---------- */
${P} #view .pane>.sec:not(.mint-bot),${P} #view #dayPane>.sec{margin:12px -8px 0;padding:20px 16px 16px;border-radius:var(--r-xl);background:${C.black}}
${P} #view .pane>.sec.mint-bot{padding:0 16px 16px;margin-top:0}
${P} #view #dayPane{margin:0}
${P} #view .sec .sec{margin-top:16px}
${P} #view .sec-h{position:relative;min-height:44px;margin:0 4px 12px;padding-bottom:12px;align-items:center}
${P} #view .sec-h::before{content:"";position:absolute;left:0;right:0;bottom:0;height:1px;background:var(--line)}
${P} #view .sec-h::after{content:"";position:absolute;left:0;bottom:-2px;width:5px;height:5px;border-radius:50%;background:#A3AF9D}
${P} #view .sec-h :is(.cap,small,span){color:#A3AF9D;font:400 14px var(--sgf)}
${P} #view .sec-h h2 svg{color:#A3AF9D}
${P} #view .sec>:is(.card-s,.list,ul.rml,.heat,.wcard,.rvcard,.wk){background:transparent!important;box-shadow:none!important;border-radius:0!important;padding-left:4px!important;padding-right:4px!important;padding-top:0!important;padding-bottom:0!important;margin-top:0}
${P} #view :is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat,ul.list.rml){box-shadow:none!important}
${P} #view .sec :is(.tile,.habit,.stat,.hstat,.gcard,.dl,.tchip,.ts-tile,.empty,.card.card-s,.cw-row,.tcard),${P} #view .sec .card-s .card-s{background:${C.s1}!important;border-radius:var(--r-md)!important;box-shadow:inset 0 0 0 1px rgb(240 250 235 / .06)!important}
${P} #view .pane>:is(.card-s,.list,.banner,.mot,.empty,.heat,.wcard){margin-left:-8px;margin-right:-8px;border-radius:var(--r-lg)!important;background:${C.black}!important}
${P} #view .pane>.grid2,${P} #view .pane>.tiles{margin-left:-8px;margin-right:-8px}
${P} #view .pane>:is(.grid2,.tiles)>.card-s,${P} #view .folder{background:${C.black}!important;border-radius:var(--r-lg)!important}
${P} #view .small,${P} #view .hint,${P} #view p.small{color:#A3AF9D}
/* links: lime text and an arrow; never a filled button */
${P} .link{background:none!important;color:${C.lime}!important;border-radius:var(--r-pill)!important;clip-path:none;padding:0 4px!important;min-height:44px;font:500 15px var(--sgf);gap:6px;transition:transform .12s ease-out}
${P} .link *{color:inherit!important}
${P} .link:active{transform:translateX(3px)}
${P} #view .sec-h .link::after{content:"";width:10px;height:10px;margin-left:2px;background:currentColor;clip-path:polygon(18% 0,100% 0,100% 82%,84% 82%,84% 27%,11% 100%,0 89%,73% 16%,18% 16%)}
/* rows */
${P} #view li.row{background:transparent!important;border-radius:0!important;padding:8px 0!important;min-height:60px;box-shadow:none!important;border:0!important}
${P} #view li.row+li.row{box-shadow:inset 0 1px 0 var(--line)!important}
${P} #view li.row::after{display:none}
${P} #view li.row .rt{font:500 16px/1.3 var(--sgf);color:${C.ink}}
${P} #view li.row .rs,${P} #view li.row small{color:#A3AF9D}
${P} .meta,${P} .delta,${P} .tag,${P} .imp-tag{border-radius:var(--r-pill)!important;clip-path:none;background:${C.s2};color:#D3DBCD;font:400 13px var(--sgf);padding:4px 10px}
${P} .meta.plain{background:none;padding:0;color:#A3AF9D}
${P} .meta.soon{background:${C.s2};color:${C.ink}}
${P} .meta.late{background:var(--mint-urgent);color:${C.on};font-weight:600}
${P} .ico{border-radius:0!important;clip-path:var(--mint-hex);background:${C.s2}!important;color:${C.ink}!important}
/* the check: a hexagon that fills lime */
${P} .chk i,${P} ul.rml>li.rmd .chk i{width:24px!important;height:27px!important;border:0!important;border-radius:0!important;background:rgb(240 250 235 / .42);clip-path:var(--mint-hex);position:relative;transition:background-color .16s;transform:none}
${P} .chk i::before{content:"";position:absolute;inset:1.5px;background:var(--mint-rowbg,${C.black});clip-path:var(--mint-hex);transition:opacity .16s}
${P} .chk svg{position:relative;stroke:${C.on};width:13px;height:13px}
${P} .chk.on i{background:${C.lime}!important}
${P} .chk.on i::before{opacity:0}
${P} .chk:active i{transform:scale(.88)}
${P} #view .sec :is(.tile,.habit,.dl,.card-s .card-s) .chk i::before{background:${C.s1}}
${P} li.row.done .rt{color:#A3AF9D!important;text-decoration-color:rgb(240 250 235 / .3)}
/* ---------- reminders: four levels. Urgent is a solid coral block and nothing else on the screen is. ---------- */
${P} .lv-Urgent{--imp:var(--mint-urgent-text)}${P} .lv-High{--imp:var(--mint-high-text)}${P} .lv-Low{--imp:var(--mint-low-text)}${P} .lv-Normal{--imp:#A3AF9D}
${P} ul.rml{position:relative;gap:0!important;display:block!important}
${P} ul.rml>li.row.rmd{display:flex!important;align-items:center;gap:12px;min-height:64px;padding:8px 0!important;background:transparent!important;animation:none}
${P} ul.rml>li.row.rmd+li.row.rmd{box-shadow:inset 0 1px 0 var(--line)!important}
${P} ul.rml>li.rmd .rm-b,${P} li.rmd .rm-b{display:grid!important;place-items:center;order:-2;flex:none;width:36px!important;height:40px!important;border-radius:0!important;clip-path:var(--mint-hex);background:${C.s2}!important;color:#A3AF9D!important;box-shadow:none!important;animation:none!important}
${P} li.rmd .rm-b svg.i{width:17px;height:17px}
${P} ul.rml>li.rmd .chk{order:3;margin:0 -8px 0 0}
${P} li.rmd .rowbtn{flex:1;min-width:0;text-align:left}
${P} li.rmd .rm-m{display:flex;align-items:center;gap:8px;margin-top:2px;font:400 13px var(--sgf);color:#A3AF9D}
${P} li.rmd .rm-m b.lvt{font:500 13px var(--sgf)!important;letter-spacing:0!important;color:var(--imp)!important;background:none!important;padding:0!important;border-radius:0!important;clip-path:none}
${P} li.rmd .rm-m .tdy{color:#D3DBCD}
${P} #view li.rmd .rm-m .late{color:${C.on}!important;background:var(--mint-urgent);padding:2px 8px;border-radius:var(--r-pill);font-weight:600}
${P} li.rmd.lv-Low .rt{color:#D3DBCD!important;opacity:1;font-weight:400}
${P} ul.rml>li.rmd.lv-Low .rm-b,${P} #view li.rmd.lv-Low .rm-b{color:var(--mint-low-text)!important}
${P} ul.rml>li.rmd.lv-High .rm-b,${P} #view li.rmd.lv-High .rm-b{background:${C.orange}!important;color:${C.on}!important}
${P} ul.rml>li.rmd.lv-High .chk i{background:${C.orange}}
${P} ul.rml>li.row.rmd.lv-Urgent,${P} #view li.row.rmd.lv-Urgent{--mint-rowbg:${C.coral};background:${C.coral}!important;border-radius:var(--r-md)!important;padding:12px 8px 12px 12px!important;margin:4px -4px;box-shadow:none!important;min-height:72px}
${P} li.rmd.lv-Urgent+li.row{box-shadow:none!important}
${P} li.rmd.lv-Urgent .rt,${P} ul.rml>li.rmd.lv-Urgent .rt{color:${C.on}!important;font-weight:600;font-size:17px}
${P} ul.rml>li.rmd.lv-Urgent .rm-b,${P} #view li.rmd.lv-Urgent .rm-b{background:${C.black}!important;color:${C.coral}!important}
${P} #view li.rmd.lv-Urgent .rm-m,${P} #view li.rmd.lv-Urgent .rm-m span{color:rgb(14 19 16 / .88)!important}
${P} li.rmd.lv-Urgent .rm-m b.lvt,${P} ul.rml>li.rmd.lv-Urgent .rm-m b.lvt{color:${C.ink}!important;background:${C.black}!important;padding:2px 8px!important;border-radius:var(--r-pill)!important;font-weight:600!important}
${P} #view li.rmd.lv-Urgent .rm-m .late{background:${C.black};color:${C.ink}!important}
${P} ul.rml>li.rmd.lv-Urgent .chk i,${P} #view li.rmd.lv-Urgent .chk i{background:${C.black}}
${P} li.rmd.lv-Urgent .chk{margin-right:0}
${P} li.row.lvr:not(.rmd){box-shadow:none!important;background:transparent!important}
${P} li.row.lvr:not(.rmd)+li.row,${P} li.row+li.row.lvr:not(.rmd){box-shadow:inset 0 1px 0 var(--line)!important}
${P} li.row.lvr:not(.rmd).lv-Urgent .lvt{color:${C.on};background:${C.coral};padding:2px 8px;border-radius:var(--r-pill);font:600 12px var(--sgf)}
${P} li.row.lvr:not(.rmd).lv-High .lvt{color:var(--mint-high-text);font:500 12px var(--sgf)}
${P} li.row.lvr:not(.rmd).lv-Low .lvt{color:var(--mint-low-text);font:400 12px var(--sgf)}
${P} .swl .sw-Low{background:#6C64C8}${P} .swl .sw-Normal{background:#39443C}${P} .swl .sw-High{background:#B5622A}${P} .swl .sw-Urgent{background:#D93A25}
/* deadlines */
${P} #view .dl{padding:16px;text-align:left}
${P} .dl-bar{background:${C.s2}!important;border-radius:var(--r-pill)}
${P} .dl-bar i{background:${C.ink}!important;border-radius:var(--r-pill);transform-origin:0 50%}
${P} .dl .cd-l span{font-size:28px;color:${C.ink}}
${P} .dl .cd-l small{color:#A3AF9D}
${P} .dl .dl-t{color:${C.ink}}${P} .dl .dl-s{color:#A3AF9D}
/* the fortnight: two bunches of thin lines */
${P} .mint-hg{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 4px}
${P} .mint-hgc{display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:16px 0 4px;text-align:left;color:${C.ink};min-height:44px;transition:transform .12s ease-out}
${P} button.mint-hgc:active{transform:scale(.97)}
${P} .mint-hgc b{font:500 34px/1 var(--sgf)!important;letter-spacing:-.02em;margin-top:12px}
${P} .mint-hgc>span:last-child{font:400 13px var(--sgf);color:#A3AF9D}
${P} .mint-bars{display:flex;align-items:flex-end;gap:5px;height:64px}
${P} .mint-bars i{display:block;width:2px;border-radius:1px;background:${C.lime};transform-origin:50% 100%;opacity:.78}
${P} .mint-hgc.b .mint-bars i{background:${C.lilac}}
${P} .mint-bars i.z{opacity:.28}
${P} .mint-bars i.now{opacity:1;width:3px}
/* small cards */
${P} #view .mot{width:calc(100% + 16px);margin-top:12px;padding:12px 16px;min-height:64px;gap:12px;color:${C.ink};transition:transform .12s ease-out}
${P} #view .mot:active{transform:scale(.98)}
${P} .mot .mi{border-radius:0!important;clip-path:var(--mint-hex);background:${C.s2}!important;color:${C.lime};width:36px;height:40px}
${P} .mot small{color:#A3AF9D}
${P} #view .banner{margin-top:12px;padding:12px 12px 12px 20px;color:#D3DBCD;gap:12px}
${P} .banner button{border-radius:var(--r-pill)!important;clip-path:none;background:${C.s2}!important;color:${C.ink}!important;font:500 14px var(--sgf);min-height:44px}
${P} .banner svg{color:#A3AF9D}
${P} #view .tile{padding:12px}
${P} #view .tile .cap,${P} #view .tile small{color:#A3AF9D}
${P} .habits{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:1fr;gap:10px;align-items:stretch}
${P} #view .habit{min-width:0;min-height:124px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:6px;text-align:center;padding:14px 8px}
${P} .wk-head:has(>.wd:nth-child(7)){grid-template-columns:28px repeat(7,minmax(0,1fr))!important}
${P} .wk-cols:has(>:nth-child(7)){grid-template-columns:repeat(7,minmax(0,1fr))!important}
${P} .wk-head .wd{min-width:0}
${P} li.row{align-items:center}
${P} li.row .rowbtn{align-self:center;display:flex;align-items:center;flex:1;min-width:0;padding-top:0;padding-bottom:0}
${P} li.row .rowbtn .rt{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${P} .wk-cols{border-radius:0 0 var(--r-md) var(--r-md)}
${P} #view .habit :is(b,small){display:block;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${P} #view .habit .hring{background:radial-gradient(closest-side,${C.s1} 80%,transparent 81% 100%),conic-gradient(${C.lime} var(--p),${C.s2} 0)}
${P} .sgbar{background:${C.s2}}${P} .sgbar i{background:${C.lime};transform-origin:0 50%}
${P} .hm button.now{box-shadow:0 0 0 2px ${C.black},0 0 0 3.5px ${C.ink}}
${P} .sprig{display:none}
/* ---------- controls ---------- */
${P} .primary{height:56px;border-radius:var(--r-pill)!important;clip-path:none;background:${C.lime}!important;color:${C.on}!important;font:600 16px var(--sgf);box-shadow:none!important;transition:transform .12s ease-out,background-color .12s}
${P} .primary:active{transform:scale(.97);background:#96D650!important}
${P} .secondary,${P} .sheet .ghost,${P} .sheet [data-introplay]{min-height:52px;border-radius:var(--r-pill)!important;clip-path:none;background:${C.s2}!important;color:${C.ink}!important;font:500 15px var(--sgf);box-shadow:none!important;transition:transform .12s ease-out}
${P} .secondary:active,${P} .sheet .ghost:active{transform:scale(.97)}
${P} .danger{border-radius:var(--r-pill)!important;background:transparent!important;color:var(--mint-urgent-text)!important;box-shadow:inset 0 0 0 1px rgb(255 91 69 / .5)!important;font:500 15px var(--sgf);min-height:52px}
${P} .pill{border-radius:var(--r-pill)!important;clip-path:none;font:500 15px var(--sgf);box-shadow:none!important;transition:transform .12s ease-out}
${P} .pill:active{transform:scale(.96)}
${P} .pill.light{background:${C.lime}!important;color:${C.on}!important}
${P} .pill.glassy{background:${C.s2}!important;color:${C.ink}!important}
${P} .chip{height:44px;border-radius:var(--r-pill)!important;clip-path:none;background:transparent!important;color:#D3DBCD;box-shadow:inset 0 0 0 1px rgb(240 250 235 / .18)!important;font:400 15px var(--sgf);padding:0 16px;gap:8px;transition:transform .12s ease-out,background-color .14s,color .14s}
${P} .chip:active{transform:scale(.95)}
${P} .chip.on,${P} .chip[aria-pressed="true"],${P} .jg-chips .chip[aria-pressed="true"]{background:${C.lime}!important;color:${C.on}!important;box-shadow:none!important;font-weight:500}
${P} .chip .ico{display:none}
${P} .chip svg.i{width:16px;height:16px}
${P} .seg2{height:52px;padding:4px;gap:0;border-radius:var(--r-pill)!important;clip-path:none;background:${C.s2}!important;box-shadow:none!important}
${P} .seg2 button{height:44px;border-radius:var(--r-pill)!important;clip-path:none;font:500 15px var(--sgf);color:#A3AF9D;transition:background-color .16s,color .16s,transform .12s ease-out}
${P} .seg2 button:active{transform:scale(.96)}
${P} .seg2 button[aria-pressed="true"]{background:${C.lime}!important;color:${C.on}!important}
${P} input,${P} textarea,${P} select,${P} .sel-btn{border-radius:var(--r-md)!important;background:${C.s1}!important;color:${C.ink};box-shadow:inset 0 0 0 1px rgb(240 250 235 / .12)!important;border:0!important;font-family:var(--sgf)}
${P} input::placeholder,${P} textarea::placeholder{color:#8F9B8A;opacity:1}
${P} input:focus,${P} textarea:focus,${P} .sel-btn:focus-visible{box-shadow:inset 0 0 0 1.5px ${C.lime}!important;outline:0}
${P} .fld>span,${P} .fld legend{font:400 14px var(--sgf);color:#A3AF9D}
${P} .x,${P} .sheet .x{width:44px;height:48px;border-radius:0!important;clip-path:var(--mint-hex);background:${C.s2}!important;color:${C.ink}!important;box-shadow:none!important;transition:transform .14s ease-out}
${P} .x:active{transform:rotate(60deg) scale(.92)}
${P} .ib{border-radius:var(--r-pill)!important}
${P} .tip{border-radius:var(--r-xs)!important;background:${C.ink}!important;color:${C.on}!important}
${P} .toast{background:${C.ink}!important;color:${C.on}!important;border:0!important;border-radius:var(--r-pill)!important;clip-path:none;box-shadow:0 1px 2px rgb(14 26 17 / .2),0 10px 24px rgb(14 26 17 / .22)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;font:500 14px var(--sgf);bottom:calc(112px + env(safe-area-inset-bottom,0px))}
${P} .toast.act button{background:${C.black};color:${C.lime};border-radius:var(--r-pill);font-weight:500}
/* ---------- the head card on the other tabs: sub-tabs, then the lead figure ---------- */
${P}[data-lay] #view .pane>.chips.mint-mid,${P}[data-lay] #view .pane>.chips.mint-bot{margin:-1px -8px 0!important;padding:4px 20px 12px;gap:8px;scroll-padding:0 20px;-webkit-mask:none;mask:none}
${P} #view .pane>.hero.mint-bot{margin-top:-1px!important}
${P}[data-lay] #view .pane>.chips.mint-bot{padding-bottom:20px}
${P} #view .hero.mint-bot{padding:8px 20px 20px!important;overflow:visible;isolation:auto}
${P} .hero .a3d,${P} .hero .hph,${P} .hero .hart{display:none!important}
${P} .hero .cap{font:400 14px var(--sgf);color:#A3AF9D}
${P} .hero .cap em{font-style:normal;color:${C.ink}}
${P} .hero .big,${P} .hero[class*=" h-"] .big{font:500 68px/1 var(--sgf)!important;letter-spacing:-.03em!important;margin:8px 0;color:${C.ink}}
${P} .hero .lead,${P} .lead{font:400 15px/1.4 var(--sgf);color:#A3AF9D;max-width:none}
${P} .hero .lead b{font-weight:500;color:${C.ink}}
${P} .hero-stats{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:0;margin-top:16px;padding-top:16px;border-top:1px solid var(--line);position:relative}
${P} .hero-stats::before{content:"";position:absolute;left:0;top:-3px;width:5px;height:5px;border-radius:50%;background:#A3AF9D}
${P} .hero-stats>div{padding:0 12px;box-shadow:inset 1px 0 0 var(--line)}
${P} .hero-stats>div:first-child{padding-left:0;box-shadow:none}
${P} .hero-stats b{font-size:24px!important;color:${C.ink}!important}
${P} .hero-stats :is(span,small){color:#A3AF9D!important;font:400 13px var(--sgf)}
${P} .hero-actions{margin-top:16px;gap:8px}
${P} .hero-actions .pill{height:52px}
${P} #view .folders{margin:12px -16px 0;padding:0 8px;gap:8px}
${P} #view .folder{padding:16px;box-shadow:none!important;color:${C.ink}}
${P} #view .folder .cap{color:#A3AF9D}
${P} #view .folder.on{background:${C.lime}!important;color:${C.on}!important}
${P} #view .folder.on :is(b,.cap,span){color:${C.on}!important}
${P} #view .folder.on .ico{background:${C.black}!important;color:${C.lime}!important}
${P} #view .folder.new{background:transparent!important;box-shadow:inset 0 0 0 1px rgb(240 250 235 / .2)!important;color:var(--mint-pi)}
/* ---------- calendar: days are cells of the same honeycomb ---------- */
${P} .cal-ctl{margin:0 4px}
${P} .cal-f{margin:12px 4px 4px;gap:8px}
${P} .cal-f button{height:44px;border-radius:var(--r-pill)!important;clip-path:none;background:transparent!important;box-shadow:inset 0 0 0 1px rgb(240 250 235 / .18)!important;color:#D3DBCD;font:400 14px var(--sgf);padding:0 14px}
${P} .cal-f button[aria-pressed="false"]{color:#8F9B8A;box-shadow:inset 0 0 0 1px rgb(240 250 235 / .08)!important}
${P} .cal-f button i{border-radius:0;clip-path:var(--mint-hex);width:10px;height:11px}
${P} :is(.cal-f,.dots,.blk) .k-class,${P} .blk.k-class{--kc:${C.lilac}}
${P} .cal-f i.k-class,${P} .dots i.k-class{background:${C.lilac}!important}
${P} .cal-f i.k-meeting,${P} .dots i.k-meeting{background:${C.orange}!important}
${P} .cal-f i.due,${P} .dots i.due{background:${C.lime}!important}
${P} #view .tray{margin:12px 0 0;padding:12px 4px 0!important;box-shadow:inset 0 1px 0 var(--line)!important}
${P} .tray-h b{font:500 15px var(--sgf);color:${C.ink}}${P} .tray-h small{color:#A3AF9D}
${P} #view .tchip{border-radius:var(--r-sm)!important;color:${C.ink}}
${P} #view .wk.card-s{margin-top:12px;padding:0 4px!important;background:transparent!important}
${P} .wk-top b{font:500 17px var(--sgf);color:${C.ink}}
${P} .wk-nav{border-radius:var(--r-pill)!important;box-shadow:inset 0 0 0 1px rgb(240 250 235 / .16);color:${C.ink};background:transparent!important}
${P} .wk-hours span{color:#8F9B8A;font:400 11px var(--sgf)}
${P} .wk .blk{border-radius:var(--r-xs)!important;border:0!important;box-shadow:none!important;background:${C.lilac}!important;color:${C.on}!important}
${P} .wk .blk.k-meeting{background:${C.orange}!important}
${P} .wk .blk.k-task,${P} .wk .blk.k-due,${P} .wk .blk.k-reminder{background:${C.lime}!important}
${P} .wk .blk :is(.bt,small){color:${C.on}!important}
${P} .wk .blk small{opacity:.8}
${P} .nowline{background:${C.coral}!important}
${P} .mgrid{gap:2px 0}
${P} .mgrid .mh{color:#8F9B8A;font:400 12px var(--sgf)}
${P} .mgrid .mc{position:relative;min-height:52px;border-radius:0!important;background:none!important;box-shadow:none!important;color:${C.ink};isolation:isolate}
${P} .mgrid .mc b{font:400 15px var(--sgf)!important;color:inherit}
${P} .mgrid .mc.out b{color:#6F7A6B}
${P} .mgrid .mc::before,${P} .wk-head .wd::before{content:"";position:absolute;left:50%;top:50%;width:42px;height:48px;margin:-24px 0 0 -21px;clip-path:var(--mint-hex);background:transparent;z-index:-1;transition:background-color .16s}
${P} .mgrid .mc.today::before,${P} .wk-head .wd.today::before{background:${C.s2}}
${P} .mgrid .mc.on::before,${P} .mgrid .mc[aria-pressed="true"]::before,${P} .wk-head .wd.on::before{background:${C.lime}}
${P} .mgrid .mc.on,${P} .mgrid .mc[aria-pressed="true"],${P} .wk-head .wd.on{background:none!important;color:${C.on}!important}
${P} .mgrid .mc.on b,${P} .mgrid .mc[aria-pressed="true"] b,${P} .wk-head .wd.on b,${P} .wk-head .wd.on span{color:${C.on}!important;font-weight:500!important}
${P} .mgrid .mc.on .dots i,${P} .mgrid .mc[aria-pressed="true"] .dots i{background:${C.black}!important}
${P} .mgrid .mc:active::before,${P} .wk-head .wd:active::before{background:${C.s2}}
${P} .wk-head .wd{position:relative;isolation:isolate;border-radius:0!important;background:none!important;box-shadow:none!important;color:${C.ink};min-height:56px}
${P} .wk-head .wd::before{width:48px;height:68px;margin:-34px 0 0 -24px;clip-path:polygon(50% 0,100% 18%,100% 82%,50% 100%,0 82%,0 18%)}
${P} .wk-head .wd span{color:#8F9B8A;font:400 11px var(--sgf)}
${P} .wk-head .wd b{font:400 15px var(--sgf)!important}
${P} .wd i.has{background:${C.s2};color:${C.ink};border-radius:var(--r-pill);font:500 10px var(--sgf)}
${P} .wd.on i.has{background:${C.black};color:${C.lime}}
/* ---------- the dock: one black bar. The active tab is a hexagonal window through to the page. ---------- */
${P}[data-lay="port"] .dock-in{gap:4px;padding:6px 8px 6px 6px;border-radius:var(--r-xl);background:${C.black};box-shadow:var(--mint-lift);align-items:center}
${P}[data-lay="port"] .tabs{flex:1;min-width:0;padding:0!important;background:transparent!important;box-shadow:none!important;border-radius:0!important}
${P}[data-lay="port"] .tabs .ind,${P}[data-lay="port"] .tabs .ind.lens{top:0;height:64px;background:transparent!important;box-shadow:none!important;border-radius:0!important}
${P}[data-lay="port"] .tabs .ind .mint-ih{position:absolute;left:50%;top:2px;width:40px;height:46px;margin-left:-20px;background:${C.page};clip-path:var(--mint-hex);will-change:transform}
${P}:not([data-lay="port"]) .tabs .ind .mint-ih{display:none}
${P}:not([data-lay="port"]) .tabs{background:${C.black}}
${P}:not([data-lay="port"]) .tabs .ind{background:${C.page}}
${P}[data-lay="port"] .tabs button{height:64px;border-radius:0!important;justify-content:flex-start;gap:0;padding:0;color:#A3AF9D;font:400 11px/14px var(--sgf);letter-spacing:.01em;transition:color .18s}
${P}[data-lay="port"] .tabs button svg.i{width:20px;height:20px;margin:15px 0 13px;transition:transform .14s ease-out}
${P}[data-lay="port"] .tabs button:active svg.i{transform:scale(.88)}
${P} .tabs button{color:#A3AF9D}
${P} .tabs button.on,${P} .tabs button.under{color:${C.ink}!important}
${P} .tabs button.on svg.i,${P} .tabs button.under svg.i{color:${C.ink}}
${P} .tabs button.on span{font-weight:500}
${P} .tabs.lensing button.on,${P} .tabs.lensing button.on svg.i{color:#A3AF9D!important}
${P} .tabs .ind.lens .lmag,${P} .tabs .ind.lens .lmag *{color:${C.ink}!important}
${P} .tabs .ind.lens{background:${C.page}!important;border-radius:var(--r-md)!important}
${P} .tabs .ind.lens .mint-ih{display:none}
${P} .fab{width:54px!important;height:62px!important;flex:none;border-radius:0!important;clip-path:var(--mint-hex);background:${C.lime}!important;color:${C.on}!important;box-shadow:none!important;transition:transform .16s ease-out}
${P} .fab:active{transform:rotate(60deg) scale(.92)}
${P} .fab svg.i{width:24px;height:24px;stroke-width:2.2}
/* ---------- sheets: a black card set down on the page; the page pales to sage behind it ---------- */
${P} .wrap .scrim{background:rgb(4 7 5 / .72)!important;transition:opacity .22s ease}
${P} .sheet{background:${C.black}!important;box-shadow:0 1px 0 rgb(240 250 235 / .06) inset,0 2px 4px rgb(14 26 17 / .2),0 24px 48px rgb(14 26 17 / .28)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;color:${C.ink}}
${P} .sheet.m-bottom{left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px) + var(--gap,0px));border-radius:var(--r-xl)!important;padding-bottom:20px;max-height:calc(100% - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 24px);transform:translateY(40px) scale(.96);opacity:0;transition:transform .3s var(--mint-out),opacity .2s ease}
${P} .sheet.m-bottom.tall{top:calc(12px + env(safe-area-inset-top,0px));padding-bottom:12px}
${P} .sheet.m-top,${P} .sheet.m-center,${P} .sheet.m-zoom{border-radius:var(--r-xl)!important}
${P} .wrap.open .sheet.m-bottom{transform:none;opacity:1}
${P} .wrap.closing .sheet.m-bottom{transition:transform .22s ease-in,opacity .18s ease}
${P} .wrap:not(.open) #sheetBody>*{transform:none}
${P} .grab{width:32px;height:3px;border-radius:2px;background:rgb(240 250 235 / .3)!important;margin:-6px auto 12px}
${P} .sh-h{position:relative;min-height:56px;margin:0 0 20px;padding-bottom:12px;align-items:center}
${P} .sh-h::before{content:"";position:absolute;left:0;right:0;bottom:0;height:1px;background:var(--line)}
${P} .sh-h::after{content:"";position:absolute;left:0;bottom:-2px;width:5px;height:5px;border-radius:50%;background:#A3AF9D}
${P} .sh-h h3,${P} #sheetBody h3{font:500 28px/1.1 var(--sgf);letter-spacing:-.02em;color:${C.ink}}
${P} .sh-h .back{color:${C.lime};font:500 15px var(--sgf);min-height:44px}
${P} .sheet .small,${P} .sheet .hint,${P} .sheet p.small{color:#A3AF9D!important}
${P} .sheet .navrow{background:transparent!important;border-radius:0!important;box-shadow:inset 0 -1px 0 var(--line)!important;min-height:60px;color:${C.ink}}
${P} .sheet .navrow .ico{background:${C.s2}!important}
${P} .sheet .set-grp{color:#A3AF9D;font:400 13px var(--sgf);letter-spacing:0;text-transform:none}
/* the + sheet: the six most used are cells; the rest are quiet outlined pills */
${P} .ad-cap{font:400 14px var(--sgf);color:#A3AF9D;letter-spacing:0;text-transform:none;margin:0 0 8px}
${P} .mint-add .ad-top{display:block!important;position:relative;width:100%;aspect-ratio:1.94;margin:0 0 12px}
${P} .mint-add .ad-big{position:absolute;width:27%;aspect-ratio:1/1.1547;height:auto!important;min-height:0;padding:0!important;background:none!important;box-shadow:none!important;border-radius:0!important;clip-path:var(--mint-hex);display:grid!important;place-items:center;place-content:center;gap:4px;transition:transform .14s ease-out;color:${C.s2}}
${P} .mint-add .ad-big:active{transform:scale(.94)}
${P} .mint-add .ad-big:nth-child(1){left:0;top:0;color:${C.lime}}
${P} .mint-add .ad-big:nth-child(2){left:28.5%;top:0;color:${C.lilac}}
${P} .mint-add .ad-big:nth-child(3){left:57%;top:0;color:${C.orange}}
${P} .mint-add .ad-big:nth-child(4){left:14.25%;top:46.5%}
${P} .mint-add .ad-big:nth-child(5){left:42.75%;top:46.5%;color:${C.green}}
${P} .mint-add .ad-big:nth-child(6){left:71.25%;top:46.5%}
${P} .mint-add .ad-big .ad-i{position:relative;z-index:1;width:24px;height:24px;background:none!important;box-shadow:none!important;border-radius:0!important;clip-path:none;color:${C.on}}
${P} .mint-add .ad-big .ad-l{position:relative;z-index:1;font:500 13px/1.1 var(--sgf);color:${C.on}}
${P} .mint-add .ad-big:nth-child(n+4) :is(.ad-i,.ad-l){color:${C.ink}}
${P} .ad-big .ad-i svg{width:22px;height:22px}
${P} .qbar{height:56px;border-radius:var(--r-pill)!important;clip-path:none;background:${C.s1}!important;box-shadow:inset 0 0 0 1px rgb(240 250 235 / .12)!important;padding:0 4px 0 16px}
${P} .qbar input{background:none!important;box-shadow:none!important;border-radius:0!important}
${P} .qbar button{width:48px;height:48px;border-radius:50%!important;background:${C.lime}!important;color:${C.on}!important}
${P} .qbi{color:#A3AF9D}
${P} .ad-g{margin-top:20px}
${P} .ad-h{font:400 14px var(--sgf);color:#A3AF9D;margin:0 0 8px;gap:8px}
${P} .ad-h i{width:5px;height:5px;background:#A3AF9D!important}
${P} .ad-row{gap:8px}
${P} .ad-pill{height:44px;padding:0 16px 0 12px;border-radius:var(--r-pill)!important;clip-path:none;background:transparent!important;box-shadow:inset 0 0 0 1px rgb(240 250 235 / .18)!important;color:${C.ink};font:400 15px var(--sgf);gap:8px;transition:transform .12s ease-out,background-color .12s}
${P} .ad-pill:active{transform:scale(.95);background:${C.s2}!important}
${P} .ad-pill .ad-i{width:18px;height:18px;background:none!important;box-shadow:none!important;border-radius:0!important;clip-path:none;color:#A3AF9D!important}
/* importance: four cells, and the chosen one fills with its level */
${P} .lvpick{gap:4px}
${P} .lvpick button{height:auto;aspect-ratio:1/1.1547;border-radius:0!important;clip-path:var(--mint-hex);background:${C.s2}!important;box-shadow:none!important;color:var(--lc);font:500 13px var(--sgf);gap:4px;transition:transform .14s ease-out,background-color .16s}
${P} .lvpick button{display:grid;grid-template-rows:24px auto;justify-items:center;align-content:center}
${P} .lvpick button svg{width:22px;height:22px}
${P} .lvpick button:active{transform:scale(.94)}
${P} .lvpick .sw-Low{--lc:var(--mint-low-text);--lf:${C.lilac}}${P} .lvpick .sw-Normal{--lc:${C.ink};--lf:${C.ink}}${P} .lvpick .sw-High{--lc:var(--mint-high-text);--lf:${C.orange}}${P} .lvpick .sw-Urgent{--lc:var(--mint-urgent-text);--lf:${C.coral}}
${P} .lvpick button[aria-pressed="true"]{background:var(--lf)!important;color:${C.on}!important;font-weight:600;box-shadow:none!important}
${P} .ilq{min-height:44px;min-width:56px;border-radius:var(--r-pill)!important}
${P} #view .caf-pk .ilq,${P} #view .ilq{background:${C.lime}!important;color:${C.on}!important;font-weight:600}
${P} .cw-more{min-height:44px;color:${C.lime}}
${P} #view .caf-pk button{height:44px!important;min-height:44px;border-radius:var(--r-pill)!important;background:${C.s2}!important;color:${C.ink};box-shadow:none!important}
${P} .sheet :is(.chipx,.fav,.addc){min-width:44px;min-height:44px}
${P} #view .jhm .fut,${P} #view .jhm button{min-width:44px;min-height:44px}
/* caffeine sheet */
${P} .caf-gh{font:400 14px var(--sgf);color:#A3AF9D;letter-spacing:0;text-transform:none}
${P} .caf-l button{border-radius:0!important;background:transparent!important;box-shadow:inset 0 -1px 0 var(--line)!important;color:${C.ink}}
${P} .caf-l button:active{background:${C.s1}!important}
${P} .caf-rc button{border-radius:var(--r-pill)!important;clip-path:none}
/* ---------- the opening ---------- */
${P} #sgx .mint-cv{position:absolute;inset:0;background:${C.page}}
${P} #sgx .mint-ix{position:absolute;will-change:transform,opacity}
${P} #sgx .mint-ic{position:absolute;width:32.2%;aspect-ratio:1/1.1547;will-change:transform,opacity}
${P} #sgx .mint-il{position:absolute;width:1px;height:16px;background:rgb(14 26 17 / .4);transform-origin:50% 0}
${P} #sgx .mint-tx{position:absolute;text-align:center;color:#EAF1E4;will-change:opacity}
${P} #sgx .mint-tx span{display:block;overflow:hidden;padding-bottom:.1em}
${P} #sgx .mint-tx i{display:block;font:500 34px/1.08 var(--sgf);letter-spacing:-.03em;font-style:normal}
${P} #sgx .mint-tx .s2 i{color:#A3AF9D}
/* ---------- stillness ---------- */
${P} .sgscene.dz,${P} .mint-mid,${P} .mint-bot,${P} #view .pane>.sec:not(.mint-bot),${P} #view #dayPane>.sec,${P} #view .pane>:is(.card-s,.list,.banner,.mot,.empty,.heat,.wcard){box-shadow:var(--mint-lift)!important}
${P}[data-motion="off"] *,${P}[data-motion="off"] *::before,${P}[data-motion="off"] *::after{transition:none!important;animation:none!important}
@media (prefers-reduced-motion:reduce){${P} *,${P} *::before,${P} *::after{transition:none!important;animation:none!important}}
</style>`);
}
