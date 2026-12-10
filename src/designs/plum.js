/* design: plum
   A widget board. Every block is a raised aubergine tile with a light edge and a dark edge and a caption centred beneath it.
   Orange is kept for three things only: times, notification dots and progress. */
{
const S=dzSel('plum');
const E='cubic-bezier(.2,.8,.2,1)';
const still=()=>{try{if(document.documentElement.dataset.motion==='off'||matchMedia('(prefers-reduced-motion:reduce)').matches)return true}catch(e){}try{return !!noMotion()}catch(e){return false}};
const A=(n,k,o)=>{try{return n&&n.animate(k,o)}catch(e){return null}};
const mk=(cls,html)=>{const d=document.createElement('div');d.className=cls;if(html)d.innerHTML=html;return d};
const cap=t=>{const c=document.createElement('span');c.className='plum-cap';c.textContent=t;return c};
const I=n=>{try{return ic(n)}catch(e){return''}};
const p2=n=>String(n).padStart(2,'0');
const clockTxt=()=>{const d=new Date();return`${p2(d.getHours())}.${p2(d.getMinutes())}`};
const tOf=t=>{try{return t?fmtT(t):''}catch(e){return t||''}};
const CAL=`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/></svg>`;

/* the date widget: a huge thin day number on the left, what the day holds on the right, times in orange */
const dateWidget=()=>{const d=new Date();let rows=[],more=0;
  try{const td=today(),nowM=d.getHours()*60+d.getMinutes(),mins=t=>{const m=/^(\d+):(\d+)/.exec(t||'');return m?+m[1]*60+ +m[2]:-1};
    const late=db.entries.filter(e=>(e.type==='task'||e.type==='reminder')&&!e.done&&e.due&&dayDiff(e.due)<0).sort((a,b)=>a.due<b.due?-1:1);
    const sched=dayItems(td).filter(e=>!e.allDay).map(e=>{const cl=e.type!=='meeting',s=cl?e.start:e.time,en=cl?e.end:'';return{e,s,en,m:mins(s),me:mins(en)}}).filter(x=>Math.max(x.m,x.me)>=nowM-5);
    const due=db.entries.filter(e=>(e.type==='task'||e.type==='reminder')&&!e.done&&e.due&&dayDiff(e.due)===0).map(e=>({e,s:e.time||'',m:mins(e.time)})).sort((a,b)=>(a.m<0?2e3:a.m)-(b.m<0?2e3:b.m));
    const all=[];
    const dayW=e=>{const n=dayDiff(e.due);return(n===0?'Today':n===1?'Tomorrow':new Date(e.due+'T12:00').toLocaleDateString('en-US',{weekday:'short',day:'numeric',month:'short'}))+(e.time?` ${tOf(e.time)}`:'')};
    let urg=[];try{urg=db.entries.filter(e=>(e.type==='task'||e.type==='reminder')&&!e.done&&lvOf(e)==='Urgent'&&!(e.due&&dayDiff(e.due)<0)).sort((a,b)=>(a.due||'9')<(b.due||'9')?-1:1)}catch(e){}
    late.slice(0,1).forEach(e=>{const n=-dayDiff(e.due);all.push({id:e.id,t:titleOf(e),w:`${n} day${n===1?'':'s'} late`,k:'late'})});
    urg.slice(0,late.length?1:2).forEach(e=>all.push({id:e.id,t:titleOf(e),w:'Urgent'+(e.due?` · ${dayW(e)}`:''),k:'late'}));
    const seen=new Set(all.map(x=>x.id));
    sched.forEach(x=>all.push({id:x.e.id,t:x.e.title||titleOf(x.e),w:tOf(x.s)+(x.en?` – ${tOf(x.en)}`:''),m:x.m,k:''}));
    due.filter(x=>!seen.has(x.e.id)).forEach(x=>all.push({id:x.e.id,t:titleOf(x.e),w:x.s?`Due ${tOf(x.s)}`:'Due today',m:x.m<0?2e3:x.m,k:''}));
    const head=all.filter(x=>x.k==='late'),rest=all.filter(x=>x.k!=='late').sort((a,b)=>a.m-b.m);
    const list=[...head,...rest];rows=list.slice(0,3);more=Math.max(0,list.length-3)+Math.max(0,late.length-1)+Math.max(0,urg.length-(late.length?1:2))}catch(e){rows=[]}
  const ev=rows.length?rows.map(r=>`<button class="plum-ev${r.k?' '+r.k:''}" data-open="${esc(r.id)}"><b>${esc(r.t)}</b><time>${esc(r.w)}</time></button>`).join(''):`<p class="plum-none">Nothing on the calendar</p>`;
  return`<div class="plum-cell"><div class="plum-w plum-date"><button class="plum-dl" data-tab="plan" aria-label="Open the calendar"><span class="plum-k">${esc(d.toLocaleDateString('en-US',{month:'long'}))}</span><span class="plum-day">${p2(d.getDate())}</span><span class="plum-k">${esc(d.toLocaleDateString('en-US',{weekday:'long'}))}</span></button>
    <div class="plum-dr"><span class="plum-k">${more?`Events · ${more} more`:'Events'}</span>${ev}</div><span class="plum-corner" aria-hidden="true">${CAL}</span></div><span class="plum-cap">Calendar</span></div>`};
const titleBar=k=>{const d=new Date();let t=k;try{t=TABS[k].title}catch(e){}
  return`<div class="plum-title"><span class="plum-tt">${esc(t)}</span><span class="plum-td">${esc(d.toLocaleDateString('en-US',{weekday:'short',day:'numeric',month:'short'}))}</span></div>`};

const GOTO={'health:food':'Food','work:task':'Tasks','health:journey':'Journey','health:activity':'Activity','work:expense':'Money','health:workout':'Training','mind:reminder':'Reminders'};
const capFor=(n,fb)=>GOTO[n&&n.dataset&&n.dataset.goto]||fb;
const cell=(n,c,extra)=>{const w=mk('plum-cell'+(extra?' '+extra:''));n.classList.add('plum-w');w.append(n,cap(c));return w};

/* Today: move the stock tiles into the board */
const board=el=>{const bn=el.querySelector('.sgbento');if(!bn||bn.dataset.plum)return;bn.dataset.plum='1';bn.classList.add('plum-board');
  const q=s=>bn.querySelector(s),smalls=[...bn.querySelectorAll(':scope>.sgt.s')],mot=el.querySelector(':scope>.mot'),kc=q(':scope>.sgt.kc'),pr=q(':scope>.sgt.pr'),big=q(':scope>.sgt.big'),nx=q(':scope>.sgt.nx'),acts=q(':scope>.sgacts');
  const out=[];
  /* 2 x 2 icon tiles beside the text widget */
  let side=mot||nx||null;const usedNx=side===nx&&!!nx;
  if(smalls.length){const quad=mk('plum-quad');
    smalls.forEach(b=>{const it=mk('plum-it'),l=b.querySelector('.l'),lt=l?l.textContent.trim():'',n=parseFloat(((b.querySelector('.n')||{}).textContent||'').replace(/[^0-9.]/g,''));
      if(/due/i.test(lt)&&n>0)b.insertAdjacentHTML('beforeend','<i class="plum-dot" aria-hidden="true"></i>');
      it.append(b,cap(lt));quad.append(it)});
    const row=mk('plum-row plum-a');row.append(quad);
    if(side){side.classList.add('plum-quote');row.append(cell(side,side===mot?capFor(mot,'Progress'):'Up next'))}else row.classList.add('solo');
    out.push(row)}
  else if(side){side.classList.add('plum-quote');out.push(cell(side,'Progress'))}
  /* the media widget: thumbnail, two lines, a thin orange line */
  if(kc){const p=parseInt((kc.querySelector('.sgbar i')||{style:{}}).style.width)||0;
    kc.insertAdjacentHTML('afterbegin',`<span class="plum-th" aria-hidden="true">${I('food')}</span>`);
    kc.insertAdjacentHTML('beforeend',`<span class="plum-pct" aria-hidden="true">${p}%</span>`);kc.classList.add('plum-media');
    out.push(cell(kc,capFor(kc,'Food')))}
  if(big||pr){const row=mk('plum-row plum-h');
    if(big)row.append(cell(big,/week/i.test((big.querySelector('.l')||{}).textContent||'')?'This week':capFor(big,'Today')));
    if(pr){const p=parseInt((pr.querySelector('.sgbar i')||{style:{}}).style.width)||0;pr.insertAdjacentHTML('beforeend',`<span class="plum-pct" aria-hidden="true">${p}%</span>`);row.append(cell(pr,'Protein'))}
    if(row.children.length<2)row.classList.add('solo');out.push(row)}
  if(nx&&!usedNx){[...nx.childNodes].forEach(c=>{if(c.nodeType===3&&c.textContent.trim()){const t=document.createElement('time');t.textContent=c.textContent.trim();c.replaceWith(t)}});out.push(cell(nx,'Up next'))}
  else if(nx){[...nx.childNodes].forEach(c=>{if(c.nodeType===3&&c.textContent.trim()){const t=document.createElement('time');t.textContent=c.textContent.trim();c.replaceWith(t)}})}
  if(acts){const w=mk('plum-cell plum-keys');w.append(acts,cap('Quick add'));out.push(w)}
  bn.append(...out)};

const fills=(v,d0)=>{if(still())return;
  v.querySelectorAll('.sgbar i,.dl-bar,.tb i').forEach(b=>{if(b.getBoundingClientRect().top<innerHeight)A(b,[{transform:'scaleX(0)'},{transform:'none'}],{duration:450,delay:d0+160,easing:E,fill:'backwards'})});
  /* numbers count up to their value instead of appearing */
  v.querySelectorAll('.plum-board .sgt.kc .n,.plum-board .sgt.big .n,.hero .big').forEach(n=>{const tx=n.firstChild;if(!tx||tx.nodeType!==3||n.childNodes.length>1&&!n.querySelector('small'))return;
    const raw=tx.textContent,m=/^(\D*)([\d,]+)(\.\d+)?(.*)$/.exec(raw);if(!m)return;const to=parseFloat((m[2]+(m[3]||'')).replace(/,/g,'')),dec=m[3]?m[3].length-1:0;if(!(to>0))return;
    const t0=performance.now()+d0+80,dur=420,fmt=x=>m[1]+(dec?x.toFixed(dec):Math.round(x).toLocaleString('en-US'))+m[4];
    const step=now=>{if(!n.isConnected||n.firstChild!==tx)return;const k=Math.max(0,Math.min(1,(now-t0)/dur)),e=1-Math.pow(1-k,3);tx.textContent=k>=1?raw:fmt(to*e);if(k<1)requestAnimationFrame(step)};
    requestAnimationFrame(step)})};

/* what the opening draws: the wells of the board, in the places the real widgets occupy */
const slots=()=>{const out=[],H=innerHeight;
  const take=(n,kind)=>{const r=n.getBoundingClientRect();if(r.width<24||r.height<24||r.bottom<0||r.top>H-8)return;out.push({x:r.left,y:r.top,w:r.width,h:Math.min(r.height,H-r.top+40),r:parseFloat(getComputedStyle(n).borderRadius)||16,kind,n})};
  try{document.querySelectorAll('#top .av,#top .ib').forEach(n=>take(n,'key'));
    const v=document.querySelector('#view .pane');
    if(v)v.querySelectorAll('.plum-date,.plum-it>.sgt,.plum-board .plum-w,.plum-keys .pill,:scope>.chips .ico,:scope>.hero,:scope>.sec>ul.list,:scope>.sec>.card-s,:scope>.sec .rml>li,:scope>.sec .dl,:scope>.folders>*,:scope>.banner').forEach(n=>take(n,'w'));
    document.querySelectorAll('.dock .fab').forEach(n=>take(n,'key'))}catch(e){}
  return out};

let clockT=0,_mi=null;
const clock=()=>{const top=document.getElementById('top');if(!top||top.querySelector('.plum-clock'))return;
  const c=document.createElement('button');c.type='button';c.className='plum-clock';c.dataset.tab='today';c.setAttribute('aria-label','Today');c.textContent=clockTxt();top.insertBefore(c,top.firstChild)};
DESIGNS.plum={name:'Plum',note:'A board of raised widgets, orange for time',chrome:'#241C2A',sw:['#241C2A','#453A4E','#F5975C','#F4EEF2'],
  scene(k){return`<div class="sgscene dz plum-sc" data-k="${k}">${k==='today'?dateWidget():titleBar(k)}</div><div class="sgcap"><i></i></div>`},
  enter(){try{clock();clearInterval(clockT);clockT=setInterval(()=>{const c=document.querySelector('#top .plum-clock');if(c){const t=clockTxt();if(c.textContent!==t)c.textContent=t}},15000)}catch(e){}},
  leave(){try{clearInterval(clockT);clockT=0;document.querySelectorAll('.plum-clock').forEach(n=>n.remove());document.querySelectorAll('.plum-sheet').forEach(n=>n.classList.remove('plum-sheet'))}catch(e){}},
  pane(k,el){el.classList.add('plum-pane');el.dataset.plumK=k;
    if(k==='today'){board(el);const bn=el.querySelector('.sgbento');if(bn)el.querySelectorAll(':scope>.banner').forEach(b=>{if(b.compareDocumentPosition(bn)&4)bn.after(b)})}
    /* reminder rows that are late carry a flag the stylesheet can find without :has() */
    el.querySelectorAll('li.row').forEach(li=>{if(li.querySelector('.late'))li.classList.add('plum-late')})},
  sheet(el){el.classList.add('plum-sheet');el.querySelectorAll('li.row').forEach(li=>{if(li.querySelector('.late'))li.classList.add('plum-late')})},
  arrive(v,from,delay,light){if(still())return true;const d0=delay||0,H=innerHeight;
    const items=[...v.querySelectorAll('.plum-sc>*,.plum-board .plum-it,.plum-board .plum-cell>.plum-w,.plum-board .plum-keys .pill,:scope>*:not(.sgscene):not(.sgbento):not(.sgcap)')].filter(n=>{const r=n.getBoundingClientRect();return r.height>0&&r.top<H&&r.bottom>0}).slice(0,16);
    items.forEach((n,i)=>A(n,[{opacity:0,transform:'scale(.95)'},{opacity:1,transform:'none'}],{duration:300,delay:d0+i*30,easing:E,fill:'backwards'}));
    [...v.querySelectorAll('.plum-cap')].filter(n=>n.getBoundingClientRect().top<H).forEach((n,i)=>A(n,[{opacity:0},{opacity:1}],{duration:240,delay:d0+160+i*30,easing:'ease-out',fill:'backwards'}));
    v.querySelectorAll('.plum-dot').forEach(n=>A(n,[{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'none'}],{duration:220,delay:d0+380,easing:E,fill:'backwards'}));
    fills(v,d0+120);return true},
  intro(el,api){
    if(still()){el.innerHTML=`<div class="plum-xbg"></div>`;A(el,[{opacity:1},{opacity:0}],{duration:280,fill:'both'});return 300}
    let sl=slots();const W=api.W,H=api.H;
    if(sl.length<3){/* nothing measured yet: a plain board in the usual places */
      const x=16,w=W-32,h2=(w-16)/2;sl=[{x,y:78,w,h:164,r:16,kind:'w'},{x,y:282,w:h2,h:176,r:16,kind:'w'},{x:x+h2+16,y:282,w:h2,h:176,r:16,kind:'w'},{x,y:498,w,h:92,r:16,kind:'w'},{x,y:630,w:h2,h:150,r:16,kind:'w'},{x:x+h2+16,y:630,w:h2,h:150,r:16,kind:'w'}]}
    sl.sort((a,b)=>(a.y-b.y)||(a.x-b.x));
    const day=document.querySelector('#view .plum-day'),dr=day&&day.getBoundingClientRect(),dot=document.querySelector('#view .plum-dot'),dotr=dot&&dot.getBoundingClientRect();
    el.innerHTML=`<div class="plum-xbg"></div>`+sl.map(s=>`<i class="plum-xw" style="left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px;border-radius:${s.r}px"></i><i class="plum-xt${s.kind==='key'?' k':''}" style="left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px;border-radius:${s.r}px"></i>`).join('')
      +(dr&&dr.width?`<span class="plum-xd" style="left:${dr.left}px;top:${dr.top}px;width:${dr.width}px;height:${dr.height}px;font-size:${getComputedStyle(day).fontSize};line-height:${dr.height}px">${esc(day.textContent)}</span>`:'')
      +(dotr&&dotr.width?`<i class="plum-xo" style="left:${dotr.left}px;top:${dotr.top}px;width:${dotr.width}px;height:${dotr.height}px"></i>`:'');
    const wells=[...el.querySelectorAll('.plum-xw')],tiles=[...el.querySelectorAll('.plum-xt')],n=tiles.length,gap=Math.min(46,520/Math.max(1,n));
    wells.forEach((w,i)=>A(w,[{opacity:0},{opacity:1}],{duration:220,delay:60+i*gap*.5,easing:'ease-out',fill:'both'}));
    const t1=340;tiles.forEach((t,i)=>A(t,[{opacity:0,transform:'scale(.9)'},{opacity:1,transform:'none'}],{duration:340,delay:t1+i*gap,easing:E,fill:'both'}));
    const t2=t1+n*gap+200;
    A(el.querySelector('.plum-xd'),[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:360,delay:t1+180,easing:E,fill:'both'});
    A(el.querySelector('.plum-xo'),[{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'none'}],{duration:240,delay:t2,easing:E,fill:'both'});
    const t3=t2+320;A(el,[{opacity:1},{opacity:0}],{duration:300,delay:t3,easing:'ease-out',fill:'both'});
    try{const v=document.querySelector('#view .pane');if(v)fills(v,t3-60)}catch(e){}
    return Math.round(t3+320)}
};
/* the top row is rebuilt on every render: put the clock back each time */
try{const _r=render;render=function(){const r=_r.apply(this,arguments);if(dzIs('plum')){try{clock()}catch(e){}}return r}}catch(e){}
/* the tab well slides between glyphs on one ease-out curve, no overshoot */
try{_mi=moveInd;moveInd=function(instant){if(!dzIs('plum'))return _mi.apply(this,arguments);
  const ind=document.getElementById('ind'),from=ind&&ind.dataset.x!==undefined?Number(ind.dataset.x):null;
  const r=_mi.call(this,true);
  try{const to=ind&&ind.dataset.x!==undefined?Number(ind.dataset.x):null;if(!instant&&!still()&&from!==null&&to!==null&&from!==to)ind.animate([{transform:`translateX(${from}px)`},{transform:`translateX(${to}px)`}],{duration:260,easing:E})}catch(e){}
  return r}}catch(e){}

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-plum">
@import url('https://fonts.googleapis.com/css2?family=Jost:wght@200..600&display=swap');
${S}{
  --bg:#241C2A; --surface:#382E40; --surface2:#453A4E; --line:rgb(246 238 244 / .08); --ink:#F4EEF2; --ink2:#DDD3DB; --muted:#BDB0BC;
  --accent:#F5975C; --accent-ink:#22182A;
  --paper:#382E40; --paper-ink:#F4EEF2; --paper-sub:#BDB0BC; --paper-2:#453A4E; --paper-line:rgb(246 238 244 / .08);
  --ptile:#2C2333; --ptile-ink:#F4EEF2; --ptile-sub:#BDB0BC;
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --bar:#1D1622; --bar-ink:#BDB0BC; --late:#F5975C; --soon:#F5975C; --good:#B5D8BC;
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:#382E40; --pf2:#382E40; --pin:#453A4E; --pin2:#453A4E; --pedge:transparent; --pedge2:transparent;
  --sh0:#241C2A; --sh1:#241C2A; --sh2:#241C2A; --sh3:#241C2A;
  --sgf:'Jost',-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text',system-ui,'Segoe UI',Roboto,sans-serif;
  --serif:var(--sgf); --ui:var(--sgf); --mono:var(--sgf); --dot:var(--sgf);
  --r-xl:12px; --r-l:12px; --r-m:12px; --r-s:8px; --r-xs:8px;
  color-scheme:dark;
  --pl-lite:rgb(255 244 252 / .09); --pl-dark:rgb(10 6 12 / .32);
  --pl-raise:inset 1px 1px 0 var(--pl-lite),inset -1px -1px 0 var(--pl-dark),5px 7px 16px -5px rgb(10 6 12 / .6),-2px -2px 8px rgb(255 244 252 / .02);
  --pl-raise-s:inset 1px 1px 0 var(--pl-lite),inset -1px -1px 0 var(--pl-dark),3px 4px 9px -3px rgb(10 6 12 / .55);
  --pl-well:inset 2px 2px 5px rgb(10 6 12 / .5),inset -1px -1px 0 rgb(255 244 252 / .06);
  --pl-flat:inset 0 0 0 1px rgb(255 244 252 / .05);
  --pl-scrim:rgb(12 8 15 / .66);
}
${S} body{background:var(--bg);font-weight:400;letter-spacing:0}
${S} :is(.num,.big,.n,.plum-day,.plum-clock,time,.meta,.cd-l,.badge,.plum-pct){font-variant-numeric:tabular-nums}

/* ================= the frame: top row, title, no scene ================= */
${S} .sgscene.dz.plum-sc{position:relative;height:auto!important;margin:0!important;overflow:visible;contain:none;background:none;border-radius:0}
${S} .sgcap{display:none!important}
${S} .pane>.plum-sc+.sgcap+*{margin-top:0}
${S} #top,${S}.sg-over #top{background:var(--bg)!important;box-shadow:none;padding:8px 16px 8px;gap:8px;-webkit-backdrop-filter:none;backdrop-filter:none}
${S}.sg-over #top{box-shadow:0 1px 0 var(--line)}
${S} #top::before,${S} #top::after{display:none!important}
${S} #top .hello{display:none!important}
${S} #top .plum-clock{margin-right:auto;min-height:44px;padding:0 2px;font:300 24px/44px var(--sgf);color:var(--ink);background:none;letter-spacing:.01em}
${S} #top .ib,${S} #top .av{width:44px;height:44px;border-radius:12px;background:var(--surface)!important;color:var(--ink2);box-shadow:var(--pl-raise-s)!important;font:500 14px var(--sgf)}
${S} #top .av{order:9;color:var(--ink)}
${S} #top .av .avr{display:none}
${S} #top .ib svg{width:20px;height:20px}
${S} #top .ib:active,${S} #top .av:active{box-shadow:var(--pl-well)!important}
${S} .badge{min-width:18px;height:18px;padding:0 5px;top:-5px;right:-5px;border-radius:999px;background:var(--accent);color:var(--accent-ink);font:600 11px/18px var(--sgf);box-shadow:0 0 0 3px var(--bg)}
${S} .plum-title{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:16px 2px 16px}
${S} .sgscene.dz.plum-sc[data-k="today"]{margin-top:8px!important}
${S} .plum-tt{font:200 44px/1 var(--sgf);color:var(--ink);letter-spacing:-.01em}
${S} .plum-td{font:400 13px/1 var(--sgf);color:var(--muted)}

/* ================= widgets and captions ================= */
${S} .plum-cap{display:block;text-align:center;font:400 12px/16px var(--sgf);color:var(--muted);margin-top:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .plum-cell{display:flex;flex-direction:column;min-width:0}
${S} .plum-cell>.plum-w{flex:1 0 auto;margin:0!important;width:100%}
${S} .plum-k{font:400 12px/16px var(--sgf);color:var(--muted)}
${S} .plum-w,${S} #view :is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat,ul.list.rml>li),${S} .banner,${S} .hero,${S} .hero[class*=" h-"],${S} .journ-hero{background:var(--surface)!important;color:var(--ink);border:0!important;border-radius:16px!important;box-shadow:var(--pl-raise)!important}
${S} #view .card-s :is(.card-s,.habit,.tile,.stat,.ts-tile,.hstat,.tchip,.empty,.tcard,.dl),${S} #view .hero :is(.card-s,.tile,.stat){background:var(--ptile)!important;border-radius:12px!important;box-shadow:var(--pl-well)!important}
${S} #view ul.list.rml{display:grid!important;background:none!important;box-shadow:none!important;border-radius:0!important;gap:12px!important;padding:0!important;overflow:visible!important}

/* the date widget */
${S} .plum-date{position:relative;display:grid;grid-template-columns:124px minmax(0,1fr);min-height:164px;padding:0}
${S} .plum-dl{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:16px 0;background:none;color:var(--ink);border-radius:16px 0 0 16px;position:relative}
${S} .plum-dl::after{content:"";position:absolute;right:0;top:20px;bottom:20px;width:1px;background:var(--line)}
${S} .plum-day{font:200 76px/80px var(--sgf);color:var(--ink);letter-spacing:-.02em}
${S} .plum-dr{display:flex;flex-direction:column;justify-content:center;gap:2px;padding:14px 16px 12px 18px;min-width:0}
${S} .plum-dr>.plum-k{margin-bottom:2px}
${S} .plum-ev{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;min-height:44px;padding:2px 0;background:none;text-align:left;color:var(--ink);min-width:0;width:100%;border-radius:8px}
${S} .plum-ev b{color:var(--ink);display:block;max-width:100%;font:400 15px/20px var(--sgf);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .plum-ev time{font:400 12px/16px var(--sgf);color:var(--accent)}
${S} .plum-ev.late time{display:inline-flex;align-items:center;height:20px;padding:0 8px;margin-top:2px;border-radius:999px;background:var(--accent);color:var(--accent-ink);font:600 12px/20px var(--sgf)}
${S} .plum-ev.late b{font-weight:500}
${S} .plum-none{margin:6px 0 0;font:400 15px/20px var(--sgf);color:var(--ink2)}
${S} .plum-corner{position:absolute;right:12px;top:12px;width:20px;height:20px;color:var(--muted);pointer-events:none}
${S} .plum-corner svg{width:20px;height:20px;display:block;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
${S} .plum-dr>.plum-k{padding-right:28px}

/* the board */
${S} .sgbento.plum-board{display:flex;flex-direction:column;gap:16px;margin-top:20px}
${S} .plum-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px}
${S} .plum-row.solo{grid-template-columns:minmax(0,1fr)}
${S} .plum-quad{display:grid;grid-template-columns:1fr 1fr;gap:12px 15px}
${S} .plum-row.solo .plum-quad{grid-template-columns:repeat(4,1fr)}
${S} .plum-it{display:flex;flex-direction:column;min-width:0}
${S} #view .plum-board .sgt{height:auto;min-height:0;grid-column:auto;grid-row:auto;border-radius:12px 12px!important;overflow:visible;transition:transform .12s ${E}}
${S} .plum-board .sgt:active{transform:scale(.97);box-shadow:var(--pl-well)!important}
${S} #view .plum-board .sgt.s{position:relative;aspect-ratio:1;min-height:72px;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border-radius:10px 10px!important;background:var(--surface2)!important;box-shadow:var(--pl-raise-s)!important}
${S} .plum-board .sgt.s .ic{position:static;width:22px;height:22px;color:var(--ink2)}
${S} .plum-board .sgt.s .ic svg{width:22px;height:22px;stroke-width:1.6}
${S} .plum-board .sgt.s .n{font:400 15px/16px var(--sgf)!important;color:var(--ink);letter-spacing:0!important}
${S} .plum-board .sgt.s .l{position:absolute;left:0;top:0;width:100%;height:16px;opacity:0;pointer-events:none;overflow:hidden;white-space:nowrap}
${S} .plum-dot{position:absolute;right:-5px;top:-5px;width:14px;height:14px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 3px var(--bg)}
/* the text widget */
${S} .plum-board .plum-quote{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:8px;padding:18px 16px;min-height:0;height:auto;text-align:left;border-radius:16px!important}
${S} .plum-board .mot.plum-quote .mi{width:auto;height:auto;background:none!important;box-shadow:none!important;color:var(--muted);border-radius:0;margin-bottom:2px}
${S} .plum-board .mot.plum-quote .mi svg{width:20px;height:20px}
${S} .plum-board .mot.plum-quote>span:last-child{display:flex;flex-direction:column;gap:8px;min-width:0}
${S} .plum-board .mot.plum-quote b{font:300 21px/26px var(--sgf);color:var(--ink);letter-spacing:0}
${S} .plum-board .mot.plum-quote small{font:400 13px/18px var(--sgf);color:var(--muted)}
${S} .plum-board .sgt.nx.plum-quote{flex-direction:column;font:300 21px/26px var(--sgf);margin:0}
${S} .plum-board .sgt.nx.plum-quote b{font-weight:300}
/* the media widget */
${S} .plum-board .sgt.kc.plum-media{display:grid;grid-template-columns:56px minmax(0,1fr) auto;grid-template-rows:auto auto 12px;column-gap:14px;align-items:center;padding:16px;background:var(--surface)!important;color:var(--ink)}
${S} .plum-media .plum-th{grid-area:1/1/4/2;width:56px;height:56px;border-radius:12px;display:grid;place-items:center;background:var(--ptile);box-shadow:var(--pl-well);color:var(--ink2)}
${S} .plum-media .plum-th svg{width:24px;height:24px;stroke-width:1.6}
${S} #view .plum-board .sgt.kc .n{grid-area:1/2;font:400 20px/24px var(--sgf)!important;color:var(--ink)!important;letter-spacing:0!important}
${S} .plum-board .sgt.kc .n::after{content:" kcal";font-size:13px;color:var(--muted)}
${S} .plum-board .sgt.kc .l{grid-area:2/2;font:400 13px/18px var(--sgf)!important;color:var(--muted)!important}
${S} .plum-board .sgt.kc::after{display:none}
${S} .plum-pct{font:400 12px/16px var(--sgf);color:var(--accent)}
${S} .plum-media .plum-pct{grid-area:2/3;align-self:end}
${S} .plum-board .sgbar,${S} .sgbar{height:3px;border-radius:999px;background:var(--ptile)!important;overflow:hidden}
${S} .plum-board .sgbar i,${S} .sgbar i{background:var(--accent)!important;border-radius:999px;transform-origin:left}
${S} .plum-media .sgbar{grid-area:3/2/4/4;align-self:end}
/* two half tiles */
${S} #view .plum-board .sgt.big{display:flex!important;padding:16px!important;height:auto!important;min-height:0;background:var(--surface)!important;color:var(--ink);overflow:visible}
${S} #view .plum-board .sgt.big .sgin{display:flex!important;flex-direction:column;align-items:stretch;min-height:100%;width:100%;height:auto!important;position:static!important;inset:auto!important}
${S} #view .plum-board .sgt.big .l{color:var(--muted)!important;font:400 12px/16px var(--sgf)!important}
${S} #view .plum-board .sgt.big .n{font:200 48px/52px var(--sgf)!important;letter-spacing:-.01em!important;color:var(--ink);margin:2px 0 0!important}
${S} #view .plum-board .sgt.big .sgwk{display:flex!important;align-items:flex-end;gap:6px;height:40px!important;width:100%;margin:10px 0 4px!important}
${S} #view .plum-board .sgt.big .v{font:400 13px/18px var(--sgf)!important;color:var(--ink2);margin-top:8px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;position:static!important}
${S} #view .plum-board .sgt.big .v small{color:var(--muted);font:inherit;margin-right:4px;position:static!important}
${S} .plum-board .sgwk .d{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:stretch;gap:4px;height:100%;min-width:0}
${S} .plum-board .sgwk .bar{display:block;background:var(--surface2);border-radius:2px;max-height:24px}
${S} .plum-board .sgwk .d.on .bar{background:var(--ink)}
${S} .plum-board .sgwk .lb{color:var(--muted);font:400 11px/12px var(--sgf);text-align:center}
${S} .plum-board .sgt.pr{display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;gap:0;padding:16px;position:relative}
${S} .plum-board .sgt.pr .l{font:400 12px/16px var(--sgf)!important;color:var(--muted)}
${S} #view .plum-board .sgt.pr .n{font:200 48px/52px var(--sgf)!important;letter-spacing:-.01em!important;margin-top:2px}
${S} .plum-board .sgt.pr .n small{display:block;margin:0;font:400 13px/18px var(--sgf);color:var(--ink2)}
${S} .plum-board .sgt.pr .sgbar{margin-top:auto}
${S} .plum-board .sgt.pr .plum-pct{position:absolute;right:16px;bottom:24px}
${S} .plum-board .sgt.nx:not(.plum-quote){height:auto;min-height:56px;margin:0;padding:0 16px;gap:12px;border-radius:16px!important;font:400 15px var(--sgf)}
${S} .plum-board .sgt.nx b{font-weight:400;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${S} .plum-board .sgt.nx time{color:var(--accent);font:400 13px var(--sgf);margin-left:auto;white-space:nowrap}
${S} .plum-board .sgt.nx.plum-quote time{margin-left:0}
/* quick keys */
${S} .sgbento .plum-keys .sgacts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:0}
${S} .sgbento .sgacts .pill,${S} .sgbento .sgacts .pill.light,${S} .sgbento .sgacts .pill.glassy{height:52px;border-radius:12px!important;background:var(--surface2)!important;color:var(--ink)!important;font:500 14px var(--sgf);box-shadow:var(--pl-raise-s)!important;gap:8px}
${S} .sgbento .sgacts .pill svg{color:var(--ink2);stroke:currentColor}
${S} .sgbento .sgacts .pill:active{box-shadow:var(--pl-well)!important}

/* ================= sections: the caption sits under its widget ================= */
${S} #view .sec{display:flex;flex-direction:column;margin-top:24px}
${S} #view .sec>.sec-h{order:99;position:relative;justify-content:center;min-height:44px;margin:0;padding:0 72px}
${S} #view .sec>.sec-h h2,${S} #view .sec>.sec-h h2 em{font:400 12px/16px var(--sgf)!important;color:var(--muted)!important;letter-spacing:0!important;font-style:normal;text-align:center}
${S} #view .sec>.sec-h>.cap{font:400 12px/16px var(--sgf)!important;color:var(--muted);margin-left:6px}
${S} #view .sec>.sec-h>.cap::before{content:"· "}
${S} #view .sec>.sec-h>.link,${S} #view .sec>.sec-h>button{position:absolute;right:0;top:0;height:44px;min-width:44px;padding:0 4px;background:none!important;box-shadow:none!important;color:var(--ink2);font:500 13px var(--sgf)}
${S} #view .pane>.sec:first-of-type{margin-top:16px}
${S} #view .pane>.banner{margin-top:16px}
${S} #view .pane>.sgbento+.sec,${S} #view .pane>.sgbento~.sec:first-of-type{margin-top:20px}

/* ================= rows ================= */
${S} #view ul.list.card-s,${S} .sheet ul.list{padding:4px 14px}
${S} li.row{min-height:60px;border:0!important;background:none}
${S} #view ul.list:not(.rml)>li.row,${S} .sheet ul.list>li.row{border-radius:0!important}
${S} ul.list>li.row+li.row{box-shadow:inset 0 1px 0 var(--line)}
${S} .rt{font:400 15.5px/20px var(--sgf);color:var(--ink)}
${S} .rs,${S} .rm-m,${S} .meta{font:400 12.5px/16px var(--sgf);color:var(--muted)}
${S} .meta{background:none!important;padding:0;border-radius:0}
${S} .meta.soon,${S} .rm-m .tdy,${S} .meta.late,${S} .tdy{color:var(--accent)!important;background:none!important}
${S} li.row .ico,${S} .sheet .navrow .ico,${S} .caf-di{width:40px;height:40px;border-radius:12px!important;background:var(--ptile)!important;color:var(--ink2)!important;box-shadow:var(--pl-well)}
${S} .chk i{width:24px;height:24px;border-radius:8px!important;border:0!important;background:var(--ptile);box-shadow:var(--pl-well);color:transparent}
${S} .chk.on i,${S} li.done .chk i{background:var(--surface2);box-shadow:var(--pl-raise-s);color:var(--ink)}
${S} .chk.on i svg{animation:plum-tick .2s ${E} both}
${S} li.row.done .rt{color:var(--muted)}
@keyframes plum-tick{from{opacity:0;transform:scale(.5)}to{opacity:1;transform:none}}
/* reminders: each one its own tile; level decides how loud */
${S} #view ul.list.rml>li.row.rmd{min-height:64px;padding:8px 10px 8px 12px;background:var(--surface)!important;box-shadow:var(--pl-raise-s)!important;border-radius:12px!important;position:relative;overflow:visible}
${S} li.row.rmd .rm-b{animation:none!important;box-shadow:none!important;background:none!important;color:var(--ink2)!important}
${S} li.row.rmd .rm-m{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}
${S} li.row.rmd .rm-m b.lvt{font:500 12px/16px var(--sgf);color:var(--muted)!important;background:none!important;padding:0!important}
${S} li.row.lv-Low .rt{color:var(--ink2);opacity:1}
${S} li.row.lvr:not(.rmd){box-shadow:none!important;background:none!important}
${S} ul.list>li.row.lvr:not(.rmd)+li.row,${S} ul.list>li.row+li.row.lvr:not(.rmd){box-shadow:inset 0 1px 0 var(--line)!important}
${S} .lvb i{background:var(--muted)}
/* High: an orange ring on the corner and orange words */
${S} ul.rml>li.rmd .rt{font-weight:400!important}
${S} #view ul.list.rml>li.row.rmd.lv-High{box-shadow:inset 0 0 0 1.5px rgb(245 151 92 / .5),var(--pl-raise-s)!important}
${S} #view ul.list.rml>li.row.rmd.lv-High::after{content:"";display:block!important;position:absolute;right:-5px;top:-5px;width:14px;height:14px;border-radius:50%;background:var(--bg);box-shadow:inset 0 0 0 3px var(--accent),0 0 0 3px var(--bg)}
${S} li.row.lv-High .lvb i{background:var(--accent)}
${S} #view li.row.lv-High .rt,${S} .sheet li.row.lv-High .rt{font-weight:500!important}
${S} li.row.rmd.lv-High .rm-m b.lvt,${S} li.row.lv-High .lvt{color:var(--accent)!important}
/* Urgent and late: a lighter tile, a solid orange dot on its corner and a solid orange label. Nothing else is filled with orange. */
${S} #view ul.list.rml>li.row.rmd.lv-Urgent,${S} #view ul.list.rml>li.row.rmd.plum-late{background:#4E4258!important;box-shadow:inset 1px 1px 0 rgb(255 244 252 / .14),inset -1px -1px 0 var(--pl-dark),inset 4px 0 0 var(--accent),6px 9px 18px -5px rgb(10 6 12 / .7)!important}
${S} #view ul.list.rml>li.row.rmd.lv-Urgent::after,${S} #view ul.list.rml>li.row.rmd.plum-late::after{content:"";display:block!important;position:absolute;right:-5px;top:-5px;width:14px;height:14px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 3px var(--bg)}
${S} li.row.lv-Urgent .lvb i{background:var(--accent-ink)}
${S} #view ul.rml>li.lv-Urgent .rm-m,${S} #view ul.rml>li.plum-late .rm-m{color:var(--ink2)}
${S} #view li.row.lv-Urgent .rt,${S} #view li.row.plum-late .rt,${S} .sheet li.row.lv-Urgent .rt,${S} .sheet li.row.plum-late .rt{font-weight:500!important;color:var(--ink)!important}
${S} #view li.row.rmd.lv-Urgent .rm-m b.lvt,${S} #view li.row.lv-Urgent .lvt,${S} #view li.row.row .late,${S} #view .meta.late,${S} .sheet li.row.lv-Urgent .lvt,${S} .sheet li.row.row .late{display:inline-flex;align-items:center;gap:4px;height:20px;padding:0 8px!important;border-radius:999px;background:var(--accent)!important;color:var(--accent-ink)!important;font:600 12px/20px var(--sgf)!important}
${S} li.row.lv-Urgent:not(.rmd),${S} li.row.plum-late:not(.rmd){background:none!important}
/* two weights for reading (400) and marking (500): nothing stock-bold is left */
${S} .tray-h b,${S} .wk-top b,${S} .tchip .tt,${S} .tchip small,${S} .sheet .sel-btn,${S} .sheet .sel-btn *,${S} .sheet input,${S} .sheet select,${S} #view .tdy,${S} li.row .rm-m span,${S} .lvpick button,${S} .wk .blk,${S} .wk .blk *{font-weight:400!important}
${S} .tray-h b{font-weight:500!important;font-size:15px}
${S} .wk-top b,${S} .lvpick button[aria-pressed="true"]{font-weight:500!important}
${S} .tray-l{margin:0 -16px;padding:0 16px 4px}
${S} .lvpick button{display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:6px}
${S} .lvpick button>:first-child{box-sizing:border-box;flex:none;height:28px;display:grid;place-items:center}
${S} .lvpick button>svg:first-child{width:28px;height:28px;padding:2px}
/* ================= controls ================= */
${S} :where(button,a.btn,label.pill,[role="button"],[data-open],[data-add],.chip,.tile,.navrow,.trow){transition:transform .12s ${E}}
${S} :where(button,a.btn,label.pill,[role="button"],[data-open],[data-add],.chip,.tile,.navrow,.trow):active{transform:scale(.975);filter:none}
${S} .primary,${S} .hero .pill.light,${S} .hero[class*=" h-"]:not(.h-today) .pill.light,${S} .qbar button,${S} .jw-in button,${S} #tryNext{background:var(--ink)!important;color:var(--accent-ink)!important;border-radius:12px!important;font:500 15px var(--sgf)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .6),inset 0 -1px 0 rgb(10 6 12 / .18),3px 5px 12px -4px rgb(10 6 12 / .6)!important;border:0}
${S} .primary:active,${S} .hero .pill.light:active{box-shadow:inset 2px 2px 5px rgb(10 6 12 / .35)!important}
${S} .primary svg,${S} .hero .pill.light svg,${S} .hero .pill.light *{color:var(--accent-ink)!important;stroke:currentColor}
${S} .secondary,${S} .pill,${S} .hero .pill.glassy,${S} .sheet .ghost,${S} .sheet [data-introplay],${S} .x,${S} .cal-f button,${S} #view .sec>.card-s>.link,${S} .dzo,${S} .dzr{background:var(--surface2)!important;color:var(--ink)!important;border-radius:12px!important;font-weight:500;box-shadow:var(--pl-raise-s)!important;border:0}
${S} .secondary:active,${S} .pill:active,${S} .x:active,${S} .cal-f button:active,${S} .dzo:active,${S} .dzr:active{box-shadow:var(--pl-well)!important}
${S} .x{width:44px;height:44px}
${S} .link{background:none!important;box-shadow:none!important;color:var(--ink2);font-weight:500;border-radius:8px}
/* small keys */
${S} .chip{height:44px;padding:0 14px;border-radius:12px!important;background:var(--surface2)!important;color:var(--ink)!important;font:500 14px var(--sgf);box-shadow:var(--pl-raise-s)!important;gap:8px}
${S} .chip.on,${S} .chip[aria-pressed="true"],${S} .jg-chips .chip[aria-pressed="true"]{background:var(--ptile)!important;color:var(--ink)!important;box-shadow:var(--pl-well)!important}
${S} .chip .ico{background:none!important;color:var(--ink2)!important;box-shadow:none!important;width:20px;height:20px}
/* the sub-tabs of a page are icon tiles with a caption, the pressed one is the page you are on */
${S} .pane>.chips{display:flex;gap:10px;margin:0 -16px 16px;padding:4px 16px 4px;overflow-x:auto;scrollbar-width:none}
${S} .pane>.chips::-webkit-scrollbar{display:none}
${S} .pane>.chips .chip{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:8px;width:64px;height:auto;min-height:76px;padding:0;background:none!important;box-shadow:none!important;font:400 12px/16px var(--sgf)!important;color:var(--muted)!important;border-radius:12px!important;overflow:visible}
${S} .pane>.chips .chip .ico{width:52px;height:52px;border-radius:12px!important;background:var(--surface2)!important;box-shadow:var(--pl-raise-s)!important;color:var(--ink2)!important;display:grid;place-items:center;flex:none}
${S} .pane>.chips .chip .ico svg{width:22px;height:22px;stroke-width:1.6}
${S} .pane>.chips .chip.on{color:var(--ink)!important;font-weight:500!important}
${S} .pane>.chips .chip.on .ico{background:var(--ptile)!important;box-shadow:var(--pl-well)!important;color:var(--ink)!important}
${S} .pane>.chips .chip:active{transform:none}
${S} .pane>.chips .chip:active .ico{box-shadow:var(--pl-well)!important}
/* segmented: a well with one raised key in it */
${S} .seg2{background:var(--ptile)!important;border-radius:12px!important;padding:4px;box-shadow:var(--pl-well)!important;gap:4px;border:0}
${S} .seg2 button{border-radius:8px!important;background:none!important;color:var(--muted)!important;font:500 14px var(--sgf);box-shadow:none!important;min-height:44px}
${S} .seg2 button[aria-pressed="true"],${S} .seg2 button.on{background:var(--surface2)!important;color:var(--ink)!important;box-shadow:var(--pl-raise-s)!important}
${S} .seg2 .seg-ind,${S} .seg2>i{display:none}
/* fields are wells */
${S} input,${S} textarea,${S} select,${S} .sel-btn,${S} .caf-at input,${S} .caf-er input{background:var(--ptile)!important;color:var(--ink)!important;border:0!important;border-radius:12px!important;box-shadow:var(--pl-well)!important;font-family:var(--sgf)}
${S} input::placeholder,${S} textarea::placeholder{color:var(--muted);opacity:.8}
${S} input:focus,${S} textarea:focus,${S} .sel-btn:focus-visible{box-shadow:var(--pl-well),0 0 0 2px rgb(244 238 242 / .5)!important;outline:0}
${S} :focus-visible{outline-color:var(--ink)}
${S} .fld>span,${S} .fld legend{font:400 12px/16px var(--sgf)!important;color:var(--muted);margin:0 0 6px 2px}
${S} .qbar{background:var(--ptile)!important;border-radius:12px!important;box-shadow:var(--pl-well)!important;border:0}
${S} .qbar input{box-shadow:none!important;background:none!important}
${S} .qbar button{width:44px;height:44px;min-width:44px;border-radius:8px!important}
${S} .qbar .qbi{color:var(--muted)}
/* switches */
${S} .sw,${S} .switch,${S} .tog{border-radius:999px}
${S} .toast{background:var(--surface2)!important;color:var(--ink)!important;font-weight:500;border-radius:12px!important;box-shadow:var(--pl-raise)!important;border:0!important}

/* ================= page heroes: a wide widget, thin number on the left ================= */
${S} #view .hero:not(.h-today){display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-areas:"cap cap" "big lead" "stats stats" "acts acts";column-gap:18px;align-items:center;padding:16px!important;overflow:visible;isolation:auto}
${S} #view .hero .a3d,${S} #view .hero .hart,${S} #view .hero .hph{display:none!important}
${S} #view .hero>.cap{grid-area:cap;font:400 12px/16px var(--sgf)!important;color:var(--muted)}
${S} #view .hero>.big,${S} #view .hero[class*=" h-"]>.big{grid-area:big;font:200 64px/68px var(--sgf)!important;letter-spacing:-.02em!important;margin:4px 0 0!important;color:var(--ink);}
${S} #view .hero>.lead{grid-area:lead;max-width:none!important;font:400 14px/20px var(--sgf);color:var(--ink2)}
${S} #view .hero>.lead b{font-weight:500;color:var(--ink)}
${S} #view .hero>.hero-stats{grid-area:stats;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;border:0;margin-top:14px;padding:0}
${S} #view .hero>.hero-stats>*{background:var(--ptile);box-shadow:var(--pl-well);border-radius:12px;padding:10px 12px;min-width:0;border:0}
${S} #view .hero .hero-stats b{font:400 20px/24px var(--sgf)!important;color:var(--ink)!important;letter-spacing:0!important}
${S} #view .hero .hero-stats span,${S} #view .hero .hero-stats small{font:400 12px/16px var(--sgf);color:var(--muted)}
${S} #view .hero>.hero-actions{grid-area:acts;margin-top:14px;gap:12px}
${S} #view .hero .pill{height:48px}
${S} #view .hero .pill.glassy{box-shadow:var(--pl-raise-s)!important}

/* ================= cards, tiles, numbers ================= */
${S} h2,${S} h3,${S} h4,${S} .card h4{font-weight:400;letter-spacing:0}
${S} :is(.num,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.dl .cd-l span){font-weight:300!important;letter-spacing:0!important}
${S} #view .cap,${S} .sheet .cap{font:400 12px/16px var(--sgf)!important;color:var(--muted)}
${S} #view .tile{padding:14px 12px}
${S} #view .ring>span,${S} #view .ring>span svg{color:var(--ink2)!important}
${S} #view .tile b small{font:400 12px/16px var(--sgf);color:var(--muted);margin-left:3px}
${S} #view .dl{padding:14px 16px}
${S} .dl-t{font:400 15px/20px var(--sgf)}
${S} .dl-s{font:400 12.5px/16px var(--sgf);color:var(--muted)}
${S} .dl .cd-l{color:var(--accent)}
${S} .dl-bar{height:3px;border-radius:999px;background:var(--accent)!important;transform-origin:left}
${S} .mot{border-radius:16px!important}
${S} .folder .ico,${S} #view .folder.card-s .ico{background:var(--ptile)!important;box-shadow:var(--pl-well);color:var(--ink2)!important;border-radius:12px!important}
${S} #view .folder.on,${S} #view .folder.card-s.on{background:var(--ptile)!important;box-shadow:var(--pl-well)!important;color:var(--ink)!important}
${S} #view .folder.on .ico{background:var(--surface2)!important;box-shadow:var(--pl-raise-s)}
${S} #view .folder.new{border-radius:16px!important;border:1px dashed rgb(246 238 244 / .2)!important;background:none!important;box-shadow:none!important;color:var(--ink2)}
${S} .tip{background:var(--surface2);color:var(--ink)}
${S} .banner{padding:14px 16px}
${S} .banner button:not(.bkx){border-radius:12px!important;background:var(--surface2)!important;box-shadow:var(--pl-raise-s)!important;color:var(--ink)!important;font-weight:500}
${S} .banner .bkx{border-radius:12px!important;background:var(--ptile)!important;box-shadow:var(--pl-well)!important}
${S} .banner svg{color:var(--muted)}

/* ================= calendar ================= */
${S} .cal-f{gap:8px}
${S} .cal-f button{height:44px;padding:0 12px;font:500 13px var(--sgf)}
${S} .cal-f button[aria-pressed="false"],${S} .cal-f button.off{background:var(--ptile)!important;box-shadow:var(--pl-well)!important;color:var(--muted)!important}
${S} .cal-f i{background:var(--muted)!important;border-radius:50%}
${S} .cal-f i.due{background:var(--accent)!important}
${S} .mgrid .mc{border-radius:8px!important;background:none!important;box-shadow:none!important;color:var(--ink2)}
${S} .mgrid .mc b{font-weight:400}
${S} .mgrid .mc{min-width:44px;min-height:44px}
${S} .wk-nav{border-radius:8px!important;background:var(--surface2)!important;box-shadow:var(--pl-raise-s)!important;color:var(--ink)}
${S} .wk-nav:active{box-shadow:var(--pl-well)!important}
${S} .mgrid .mc.today{box-shadow:var(--pl-well)!important;background:var(--ptile)!important}
${S} .mgrid .mc.on,${S} .wk-head .wd.on,${S} .day.on{background:var(--surface2)!important;color:var(--ink)!important;box-shadow:var(--pl-raise-s)!important;border-radius:8px!important}
${S} .mgrid .mc.on b,${S} .wk-head .wd.on b,${S} .wd.on.today b,${S} .wd.on span,${S} .day.on .cap{color:var(--ink)!important}
${S} .mgrid .mc .dots i{background:var(--muted)}
${S} .mgrid .mc .dots i.due{background:var(--accent)}
${S} .wk .blk{background:var(--surface2)!important;border:0!important;border-radius:8px!important;box-shadow:inset 3px 0 0 var(--accent),var(--pl-raise-s);color:var(--ink)}
${S} li.row.urg2,${S} li.row.urg3{background:var(--surface2)!important;box-shadow:inset 0 0 0 1.5px rgb(245 151 92 / .55)!important}
${S} li.row.urg2 .t,${S} li.row.urg3 .t,${S} li.row.urg3 b:first-child{color:var(--ink)!important}
${S} .wk .blk small,${S} .wk .blk time{color:var(--accent)}
${S} .wk .now,${S} .nowline{background:var(--accent)!important}
${S} .tchip{border-radius:12px!important}
${S} .wd i.has{background:var(--accent);color:var(--accent-ink)}

/* ================= the bar: five glyphs, a well under the one you are on, the + as a tile ================= */
${S}[data-lay="port"] .dock{background:var(--bar)!important;padding:8px 16px max(8px,env(safe-area-inset-bottom,0px));box-shadow:0 -1px 0 rgb(255 244 252 / .05)}
${S} .dock::before{display:none!important}
${S}[data-lay="port"] .dock-in{gap:12px}
${S} .tabs{background:none!important;box-shadow:none!important;padding:0;border-radius:0;-webkit-backdrop-filter:none;backdrop-filter:none}
${S}[data-lay="port"] .tabs .ind,${S} .tabs .ind,${S} .tabs .ind.lens{top:0;height:52px;border-radius:12px;background:var(--bg)!important;box-shadow:var(--pl-well)!important;transition:none}
${S} .tabs button{height:52px;border-radius:12px;color:var(--bar-ink)!important;gap:3px;font:500 11px/12px var(--sgf);letter-spacing:0;transition:color .16s ease-out,transform .12s ${E}}
${S} .tabs button svg.i{width:22px;height:22px;stroke-width:1.6}
${S} .tabs button span{display:none}
${S} .tabs button.on span{display:block}
${S} .tabs button.on,${S} .tabs button.under{color:var(--ink)!important;transform:none}
${S} .tabs.lensing button.on{color:var(--bar-ink)!important}
${S} .tabs .ind.lens .lmag,${S} .tabs .ind.lens .lmag *{color:var(--ink)!important;filter:none}
${S} .tabs .ind.lens::before,${S} .tabs .ind.lens::after{display:none}
${S} .fab{width:52px;height:52px;border-radius:16px!important;background:var(--surface2)!important;color:var(--ink)!important;box-shadow:var(--pl-raise-s)!important}
${S} .fab svg{stroke:var(--ink);width:22px;height:22px}
${S} .fab:active{box-shadow:var(--pl-well)!important}
${S} .fab::before,${S} .fab::after{display:none!important}

/* ================= sheets: a widget set down over the board ================= */
${S} .wrap .scrim{background:var(--pl-scrim)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
${S} .sheet{background:var(--surface)!important;box-shadow:inset 1px 1px 0 var(--pl-lite),inset -1px -1px 0 var(--pl-dark),0 24px 48px -12px rgb(6 3 8 / .8)!important;padding:10px 16px 20px}
${S} .sheet.m-bottom{left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));border-radius:22px!important;max-height:calc(100% - env(safe-area-inset-top,0px) - 28px);padding-bottom:20px!important;opacity:0;transform:translateY(18px) scale(.965);transform-origin:50% 100%!important;transition:transform .28s ${E},opacity .2s ease-out}
${S} .sheet.m-bottom.tall{top:calc(12px + env(safe-area-inset-top,0px))}
${S} .wrap.open .sheet.m-bottom{transform:none;opacity:1}
${S} .wrap.closing .sheet.m-bottom{transform:translateY(12px) scale(.975);opacity:0;transition:transform .18s ease-in,opacity .16s ease-in}
${S} .grab{width:32px;height:4px;background:rgb(246 238 244 / .18);margin:0 auto 6px}
${S} .sheet .sh-h{min-height:48px;margin-bottom:10px}
${S} .sheet .sh-h h3,${S} .sheet .sh-h h3 em{font:300 26px/32px var(--sgf)!important;color:var(--ink);font-style:normal;letter-spacing:0}
${S} .sheet .sh-actions{gap:12px}
${S} .sheet .primary{min-height:52px}
/* the + sheet: icon tiles with captions */
${S} .sheet .ad-cap{font:400 12px/16px var(--sgf);color:var(--muted);text-align:center;margin:0 0 10px}
${S} .sheet .ad-top{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 12px;margin-bottom:18px}
${S} .sheet .ad-big{display:flex;flex-direction:column;align-items:center;gap:8px;min-height:0;height:auto;padding:0;background:none!important;box-shadow:none!important;border-radius:16px}
${S} .sheet .ad-big .ad-i{width:100%;height:64px;border-radius:16px;display:grid;place-items:center;background:var(--surface2)!important;color:var(--ink)!important;box-shadow:var(--pl-raise-s)!important}
${S} .sheet .ad-big .ad-i svg{width:24px;height:24px;stroke-width:1.6}
${S} .sheet .ad-big .ad-l{font:400 12px/16px var(--sgf);color:var(--ink2)}
${S} .sheet .ad-big:active{transform:none}
${S} .sheet .ad-big:active .ad-i,${S} .sheet .ad-pill:active .ad-i{box-shadow:var(--pl-well)!important}
${S} .sheet .ad-q{margin-bottom:18px}
${S} .sheet .ad-g{display:flex;flex-direction:column;margin:0 0 14px;padding:12px 8px 8px;border-radius:16px;background:var(--ptile);box-shadow:var(--pl-well)}
${S} .sheet .ad-g .ad-h{order:9;justify-content:center;font:400 12px/16px var(--sgf);color:var(--muted);margin:8px 0 0;padding:0}
${S} .sheet .ad-g .ad-h i{display:none}
${S} .sheet .ad-row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px 4px;flex-wrap:initial;overflow:visible;padding:0;margin:0}
${S} .sheet .ad-pill{display:flex;flex-direction:column;align-items:center;gap:6px;height:auto;min-height:66px;padding:0;background:none!important;box-shadow:none!important;border-radius:12px;min-width:0}
${S} .sheet .ad-pill .ad-i{width:46px;height:46px;border-radius:12px;display:grid;place-items:center;background:var(--surface2)!important;color:var(--ink2)!important;box-shadow:var(--pl-raise-s)!important}
${S} .sheet .ad-pill .ad-i svg{width:20px;height:20px;stroke-width:1.6}
${S} .sheet .ad-pill .ad-l{font:400 11.5px/14px var(--sgf);color:var(--ink2);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${S} .sheet .ad-pill:active{transform:none}
/* settings: one well of rows per group */
${S} .sheet .set-grp{margin:18px 2px 8px;font:400 12px/16px var(--sgf);color:var(--muted)}
${S} .sheet .navrow{background:var(--surface2)!important;min-height:60px;padding:8px 12px;box-shadow:none}
${S} .sheet .navrow+.navrow{box-shadow:inset 0 1px 0 var(--line)}
${S} .sheet .set-grp+.navrow{border-radius:12px 12px 0 0!important}
${S} .sheet .navrow:has(+.set-grp),${S} .sheet .navrow:last-child{border-radius:0 0 12px 12px!important}
${S} .sheet .set-grp+.navrow:has(+.set-grp),${S} .sheet .set-grp+.navrow:last-child{border-radius:12px!important}
${S} .sheet .navrow .t{font:400 15.5px/20px var(--sgf)}
${S} .sheet .navrow .t small{font:400 12.5px/16px var(--sgf);color:var(--muted)}
${S} .sheet .navrow:active{transform:none;background:var(--ptile)!important}
${S} .dzo,${S} .dzr{min-height:60px}
${S} .dzo b,${S} .dzn b{font-weight:500}
${S} .dzr[aria-pressed="true"]{box-shadow:var(--pl-well)!important;background:var(--ptile)!important}
${S} .dzc{color:var(--ink)}
${S} #tryNext{min-height:48px}
/* caffeine */
${S} .caf-at,${S} .caf-at span{font-weight:400!important}
${S} .caf-gh{font:400 12px/16px var(--sgf);color:var(--muted);margin:16px 2px 8px}
${S} .caf-l{background:var(--surface2);border-radius:12px;overflow:hidden}
${S} .caf-l button{background:none!important;border-radius:0!important;min-height:56px}
${S} .caf-l button+button{box-shadow:inset 0 1px 0 var(--line)}
${S} .caf-l button[aria-pressed="true"]{background:var(--ptile)!important;box-shadow:var(--pl-well)}
${S} .caf-ln b{font-weight:400}
${S} .caf-ln small,${S} .caf-ln span{font-weight:400!important;color:var(--muted)}
${S} .caf-l b.num{color:var(--ink2)}
${S} .cg-m.bed path{stroke:var(--muted)}${S} .cg-m.bed text{fill:var(--muted)}${S} .cg-z circle{fill:var(--surface2)}${S} .cg-as{color:var(--muted)}
${S} .cg-m.rdy path{stroke:var(--good)}${S} .cg-m.rdy text{fill:var(--good)}
${S} .cg-l,${S} .cg-l.hot{stroke:var(--accent)}${S} .cg-dot{fill:var(--accent)}${S} .cg-wired{fill:var(--accent)}
${S} .caf-rc svg{color:var(--muted)}
${S} .hicog button[aria-pressed="true"]{background:var(--surface2);color:var(--ink)}
${S} .lvpick button{border-radius:12px!important;background:var(--surface2)!important;box-shadow:var(--pl-raise-s)!important;color:var(--ink2)!important}
${S} .lvpick button[aria-pressed="true"]{background:var(--ptile)!important;box-shadow:var(--pl-well)!important;color:var(--ink)!important}
${S} .lvpick .sw-High[aria-pressed="true"]{color:var(--accent)!important}
${S} .lvpick .sw-Urgent[aria-pressed="true"]{background:var(--accent)!important;color:var(--accent-ink)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .3)!important}
${S} .lvpick .lvb i{background:currentColor}

/* ================= the opening ================= */
${S} #sgx .plum-xbg{position:absolute;inset:0;background:#241C2A}
${S} #sgx .plum-xw,${S} #sgx .plum-xt{position:absolute;display:block}
${S} #sgx .plum-xw{background:#1F1824;box-shadow:inset 2px 2px 5px rgb(10 6 12 / .5),inset -1px -1px 0 rgb(255 244 252 / .06)}
${S} #sgx .plum-xt{background:#382E40;box-shadow:inset 1px 1px 0 rgb(255 244 252 / .09),inset -1px -1px 0 rgb(10 6 12 / .32),5px 7px 16px -5px rgb(10 6 12 / .6)}
${S} #sgx .plum-xt.k{background:#453A4E}
${S} #sgx .plum-xd{position:absolute;text-align:center;font-family:var(--sgf);font-weight:200;color:#F4EEF2;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
${S} #sgx .plum-xo{position:absolute;border-radius:50%;background:#F5975C;box-shadow:0 0 0 3px #241C2A}
@media (prefers-reduced-motion:reduce){${S} *{animation-duration:.01ms!important}}
html[data-motion="off"]:root[data-skin="signal"][data-design="plum"] .chk.on i svg{animation:none}
html[data-motion="off"]:root[data-skin="signal"][data-design="plum"] .sheet.m-bottom{transition:none}
</style>`);
}
