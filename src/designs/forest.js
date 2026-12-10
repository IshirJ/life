/* design: forest
   Black cards on a pale mint page. One grammar from the reference, applied everywhere:
   - the capsule: tall black capsules holding a round disc and a name written up the side (quick add, folders, the + button,
     the week strip), and capsule bars whose fill rises from the base (the week chart);
   - the period switch: a black track with the chosen option as a mint capsule (calendar view, chart period, the tab bar);
   - the square tile for categories (sub-tabs, small stats, the + sheet groups);
   - the ledger row: title, date, signed figure (reminders and tasks).
   Motion is one idea: things rise from their base. Mint means "chosen". Coral is kept for urgent and overdue only. */
{const S=dzSel('forest')+'[data-design]';
const K='#0B0E0C',K2='#161B18',K3='#232A25',INK='#F1F6F2',MUT='#9FAEA4',MINT='#7FDDA0',MINK='#06140C',SAGE='#7E9B6A',BLUE='#A9C6D6',OCHRE='#C9A961',CORAL='#FF5E48',PAGE='#CFE6D4';
const OUT='cubic-bezier(.2,.8,.2,1)';
const A=(n,k,o)=>{try{return n&&n.animate(k,o)}catch(e){return null}};
const still=()=>{try{return noMotion()||document.documentElement.dataset.motion==='off'}catch(e){return true}};
let PER='due',obs=null,obsRaf=0;

/* ---- data for the week chart: what is due over the next 7 days, or what was eaten over the last 7 ---- */
function series(per){
  const wd=d=>new Date(d+'T12:00').toLocaleDateString('en-US',{weekday:'short'});
  if(per==='due'){const days=[...Array(7)].map((_,i)=>addDays(i)),v=days.map(()=>0);
    for(const e of db.entries){if(e.done||!(e.type==='task'||e.type==='reminder')||!e.due)continue;const n=dayDiff(e.due);if(n<0)v[0]++;else if(n<=6)v[n]++}
    const t=v.reduce((a,b)=>a+b,0);return{lab:days.map(wd),v,on:0,max:Math.max(1,...v),f:x=>String(x),note:t?`${t} open over the next 7 days`:'Nothing due in the next 7 days'}}
  const days=[...Array(7)].map((_,i)=>addDays(i-6)),food=of('food'),kc=per==='kcal',goal=num(kc?db.settings.kcal:db.settings.protein);
  const v=days.map(d=>{const f=food.filter(e=>e.date===d);return Math.round(kc?sumKcal(f):sumProt(f))});
  return{lab:days.map(wd),v,on:6,max:Math.max(1,goal,...v),f:x=>kc?(x>=1000?(x/1000).toFixed(1)+'k':String(x)):x+'g',note:`Last 7 days against a goal of ${fmtN(goal)}${kc?' kcal':'g'} a day`}}
function barsHTML(per){const s=series(per),col=[SAGE,BLUE,OCHRE];let c=0;
  return`<div class="forest-bars">${s.v.map((x,i)=>{const on=i===s.on,bg=on?MINT:col[c++%3];
    return`<div class="forest-bar${on?' on':''}${x?'':' nil'}"><span class="fv">${esc(s.f(x))}</span><span class="ft"><span class="fc"><i style="height:${(30+70*x/s.max).toFixed(1)}%;${x?`background:${bg}`:''}"></i></span><em>${esc(s.lab[i])}</em></span></div>`}).join('')}</div><p class="forest-note">${esc(s.note)}</p>`}
function grow(root,d0){if(still())return;root.querySelectorAll('.forest-bar .fc>i').forEach((b,i)=>A(b,[{transform:'translateY(100%)'},{transform:'none'}],{duration:420,delay:(d0||0)+i*35,easing:OUT,fill:'backwards'}))}

/* ---- the day's split: a ring of protein, carbs and fat around a filled disc that says how much of the goal is eaten ---- */
function donutHTML(){const td=today(),g=db.settings,food=of('food').filter(e=>e.date===td),kcal=sumKcal(food),p=sumProt(food)*4,c=food.reduce((s,e)=>s+num(e.carbs),0)*4,f=food.reduce((s,e)=>s+num(e.fat),0)*9,t=p+c+f;
  const R=78,L=2*Math.PI*R,pct=x=>t?Math.round(x/t*100):0,parts=[[p,BLUE,'Protein'],[c,OCHRE,'Carbs'],[f,SAGE,'Fat']];let at=0,seg='';
  if(t)for(const[x,col]of parts){const len=x/t*L;if(len>7)seg+=`<circle cx="100" cy="100" r="${R}" fill="none" stroke="${col}" stroke-width="20" stroke-dasharray="${(len-6).toFixed(1)} ${L.toFixed(1)}" stroke-dashoffset="${(-at-3).toFixed(1)}" transform="rotate(-90 100 100)"/>`;at+=len}
  const eaten=g.kcal?Math.round(kcal/g.kcal*100):0;
  return`<div class="forest-donut"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="${R}" fill="none" stroke="${K3}" stroke-width="20"/>${seg}<circle cx="100" cy="100" r="54" fill="${MINT}"/></svg>
    <button class="forest-dc" data-goto="health:food" aria-label="Food today"><b data-forest-count="${eaten}" data-forest-suf="%">${eaten}%</b><small>of ${esc(fmtN(g.kcal))} kcal</small></button>
    ${parts.map(([x,col,l],i)=>`<span class="forest-tag t${i}" style="background:${col}">${l} ${pct(x)}%</span>`).join('')}</div>`}

/* ---- Today ---- */
function ringHTML(p,col){const r=13,L=2*Math.PI*r;return`<svg class="forest-rg" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="${r}" fill="none" stroke="${K3}" stroke-width="4"/><circle cx="16" cy="16" r="${r}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(L*Math.max(.001,Math.min(1,p))).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 16 16)"/></svg>`}
function buildToday(el){
  const hero=el.querySelector(':scope>.hero.h-today'),bento=el.querySelector(':scope>.sgbento');if(!hero||el.querySelector('.forest-hero'))return;
  const tx=n=>n?n.textContent.trim():'',g=db.settings,td=today(),kcal=sumKcal(of('food').filter(e=>e.date===td)),left=Math.round(num(g.kcal)-kcal);
  const legs=[...hero.querySelectorAll('.ts-leg>button')].map(b=>{const bar=b.querySelector('.tb i');return{l:tx(b.querySelector('.tl')),v:tx(b.querySelector('.tv b')),g:tx(b.querySelector('.tv small')),p:(parseFloat(bar&&bar.style.width)||0)/100,go:b.dataset.goto||'health:food'}});
  const rd=(x,col)=>x?`<button class="forest-rd" data-goto="${esc(x.go)}">${ringHTML(x.p,col)}<span><small>${esc(x.l)}</small><b>${esc(x.v)} <i>${esc(x.g)}</i></b></span></button>`:'';
  /* the one thing that cannot wait: an Urgent reminder first, otherwise the oldest overdue one */
  let alert='';try{const open=db.entries.filter(e=>(e.type==='reminder'||e.type==='task')&&!e.done),urg=open.filter(e=>lvOf(e)==='Urgent'),late=open.filter(e=>e.due&&dayDiff(e.due)<0&&lvOf(e)!=='Urgent').sort((a,b)=>a.due<b.due?-1:1),top=urg[0]||late[0],n=urg.length+late.length-1;
    if(top){const od=top.due&&dayDiff(top.due)<0?-dayDiff(top.due):0;alert=`<button class="forest-alert" data-open="${esc(top.id)}"><span class="forest-ai">${ic('reminder')}</span><span class="forest-at"><b>${esc(titleOf(top))}</b><small>${urg[0]?'Urgent':'Overdue'}${od?` · ${od} day${od>1?'s':''} late`:top.due&&dayDiff(top.due)===0?' · due today':''}</small></span>${n>0?`<span class="forest-an">+${n}</span>`:''}</button>`}}catch(e){}
  const sec=document.createElement('div');sec.className='forest-top';
  sec.innerHTML=`${alert}<section class="forest-hero"><div class="forest-lb">${left>=0?'Calories left':'Calories over'}</div>
    <button class="forest-big" data-goto="health:food" aria-label="Calories today"><b data-forest-count="${Math.abs(left)}">${esc(fmtN(Math.abs(left)))}</b><small>kcal</small></button>
    <div class="forest-rds">${rd(legs[1],BLUE)}${rd(legs[2],OCHRE)}</div></section>`;
  hero.before(sec);
  const nx=hero.querySelector('.ts-next');if(nx&&nx.children.length){nx.classList.add('forest-nx');sec.querySelector('.forest-hero').appendChild(nx)}
  /* quick add: the existing add chips become the row of tall capsules */
  const chips=el.querySelector(':scope>.chips:not([role])');
  if(chips){const q=document.createElement('section');q.className='sec forest-quick';q.innerHTML='<div class="sec-h"><h2>Quick add</h2></div>';sec.after(q);q.appendChild(chips)}
  /* reminders come straight after, as the ledger */
  const anchor=el.querySelector('.forest-quick')||sec,rem=[...el.querySelectorAll(':scope>section.sec')].find(s=>s.querySelector(':scope>ul.rml'));
  if(rem)anchor.after(rem);
  const wk=document.createElement('section');wk.className='sec forest-wk';
  wk.innerHTML=`<div class="sec-h"><h2>This week</h2></div><div class="forest-card"><div class="forest-seg" role="group" aria-label="Chart">${[['due','Due'],['kcal','Calories'],['prot','Protein']].map(([k,l])=>`<button type="button" data-forest-per="${k}" aria-pressed="${k===PER}">${l}</button>`).join('')}</div><div class="forest-chart">${barsHTML(PER)}</div></div>`;
  (rem||anchor).after(wk);
  const sp=document.createElement('section');sp.className='sec forest-split';
  sp.innerHTML=`<div class="sec-h"><h2>Today's split</h2><button class="link" data-add="food">Log food</button></div><div class="forest-card">${donutHTML()}<div class="forest-tiles"></div></div>`;
  wk.after(sp);
  if(bento){const tiles=sp.querySelector('.forest-tiles');bento.querySelectorAll('.sgt.s').forEach(b=>tiles.appendChild(b));bento.classList.add('forest-off')}
  const bk=el.querySelector(':scope>.banner');if(bk)sp.after(bk);
}
/* ---- every list row: say how far away it is as a signed figure, and mark the late ones ---- */
function rows(root){root.querySelectorAll('li.row[data-sid]').forEach(li=>{if(li.dataset.forest)return;li.dataset.forest='1';
  let e=null;try{e=find(li.dataset.sid)}catch(x){}if(!e||e.done||!e.due||!(e.type==='reminder'||e.type==='task'))return;
  const n=dayDiff(e.due);if(n<0)li.classList.add('forest-late');
  if(li.classList.contains('rmd')&&!li.querySelector('.forest-dd')){const s=document.createElement('span');s.className='forest-dd';s.textContent=n<0?`−${-n}d`:n===0?'Today':`+${n}d`;const c=li.querySelector(':scope>.chk');c?c.before(s):li.appendChild(s)}})}
/* names that are written up the side of a capsule need their own element */
function names(root){root.querySelectorAll('.forest-quick .chip').forEach(b=>{if(b.querySelector('.forest-vn'))return;[...b.childNodes].forEach(n=>{if(n.nodeType===3&&n.textContent.trim()){const s=document.createElement('span');s.className='forest-vn';s.textContent=n.textContent.trim();n.replaceWith(s)}})})}
function count(root,d0){if(still())return;root.querySelectorAll('[data-forest-count]').forEach(n=>{const to=+n.dataset.forestCount||0,suf=n.dataset.forestSuf||'',t0=performance.now()+(d0||0),D=520;if(!to)return;
  const step=t=>{if(!n.isConnected)return;const p=Math.max(0,Math.min(1,(t-t0)/D)),e=1-Math.pow(1-p,3);n.textContent=Math.round(to*e).toLocaleString()+suf;if(p<1)requestAnimationFrame(step)};n.textContent='0'+suf;requestAnimationFrame(step)})}
/* Urgent first, then High, Normal, Low; the order inside a level stays as the app gave it */
function sortRem(root){const RK={Urgent:0,High:1,Normal:2,Low:3},lv=li=>{for(const k in RK)if(li.classList.contains('lv-'+k))return RK[k];return 2};
  root.querySelectorAll('ul.rml').forEach(ul=>{const li=[...ul.children].filter(n=>n.matches('li.row')),want=li.map((n,i)=>[lv(n),i,n]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]);
    if(li.length===ul.children.length&&want.some((n,i)=>n!==li[i]))want.forEach(n=>ul.appendChild(n))})}
function onClick(ev){if(!dzIs('forest'))return;const b=ev.target.closest&&ev.target.closest('[data-forest-per]');if(!b)return;
  PER=b.dataset.forestPer;const seg=b.parentNode,card=seg.parentNode,ch=card.querySelector('.forest-chart');seg.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
  if(ch){ch.innerHTML=barsHTML(PER);grow(ch,0)}if(!still())A(b,[{transform:'scale(.94)'},{transform:'none'}],{duration:220,easing:OUT})}

DESIGNS.forest={name:'Forest',note:'Black cards on pale mint, capsules that rise',chrome:PAGE,sw:[PAGE,K,MINT,OCHRE],
  scene(k){return dzScene(k,'')},
  enter(){const f=document.getElementById('fab');if(f&&!f.querySelector('.forest-fl'))f.insertAdjacentHTML('beforeend','<span class="forest-fl" aria-hidden="true">Add</span>');
    document.addEventListener('click',onClick);
    const v=document.getElementById('view');if(v&&!obs){obs=new MutationObserver(()=>{if(obsRaf)return;obsRaf=requestAnimationFrame(()=>{obsRaf=0;if(dzIs('forest')){try{rows(v);names(v);sortRem(v)}catch(e){}}})});obs.observe(v,{childList:true,subtree:true})}},
  leave(){document.querySelectorAll('.forest-fl').forEach(n=>n.remove());document.removeEventListener('click',onClick);if(obs){obs.disconnect();obs=null}if(obsRaf){cancelAnimationFrame(obsRaf);obsRaf=0}},
  pane(k,el){if(k==='today')buildToday(el);rows(el);names(el);sortRem(el)},
  sheet(el){const fresh=!document.getElementById('wrap').classList.contains('open'),body=el.querySelector('#sheetBody');if(still()||!body)return;
    /* the sheet rises as one card, then its rows rise from their base in order */
    if(fresh)A(el,[{transform:'translateY(48px)',opacity:0},{transform:'none',opacity:1}],{duration:320,easing:OUT});
    const kids=body.children.length===1&&body.firstElementChild.tagName==='FORM'?[...body.firstElementChild.children]:[...body.children];
    kids.slice(0,9).forEach((n,i)=>A(n,[{transform:'translateY(14px)',opacity:0},{transform:'none',opacity:1}],{duration:280,delay:(fresh?90:0)+i*28,easing:OUT,fill:'backwards'}))},
  arrive(el,from,delay,light){const d0=delay||0,H=innerHeight;
    const kids=[...el.children].filter(n=>{const r=n.getBoundingClientRect();return r.height>0&&r.top<H}).slice(0,8);
    kids.forEach((n,i)=>A(n,[{opacity:0,transform:'translateY(20px)'},{opacity:1,transform:'none'}],{duration:340,delay:d0+i*40,easing:OUT,fill:'backwards'}));
    grow(el,d0+180);count(el,d0+120);return true},
  intro(el,api){const cols=[SAGE,BLUE,MINT,OCHRE,SAGE],hs=[52,78,100,66,40];
    el.innerHTML=`<div class="forest-x"><div class="forest-xb">${hs.map((h,i)=>`<i><u><b style="height:${h}%;background:${cols[i]}"></b></u></i>`).join('')}</div></div>`;
    const tr=[...el.querySelectorAll('.forest-xb>i')],fl=[...el.querySelectorAll('.forest-xb b')],T=1180;
    tr.forEach((n,i)=>api.A(n,[{opacity:0,transform:'translateY(28px)'},{opacity:1,transform:'none'}],{duration:340,delay:60+i*60,easing:OUT,fill:'both'}));
    fl.forEach((n,i)=>api.A(n,[{transform:'translateY(100%)'},{transform:'none'}],{duration:440,delay:320+i*70,easing:OUT,fill:'both'}));
    setTimeout(()=>{if(!el.isConnected)return;
      tr.forEach((n,i)=>api.A(n,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(36px)'}],{duration:260,delay:i*30,easing:'cubic-bezier(.5,0,.8,.4)',fill:'forwards'}));
      api.A(el,[{opacity:1},{opacity:0}],{duration:300,delay:140,easing:'linear',fill:'forwards'});api.reveal(120)},T);
    return T+460}
};

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-forest">
@import url('https://fonts.googleapis.com/css2?family=Lexend:wght@400;500;600&display=swap');
${S}{
  --bg:#060908; --surface:${K}; --surface2:${K2}; --line:rgb(255 255 255 / .08); --ink:${INK}; --ink2:#D6E1D9; --muted:${MUT};
  --accent:${MINT}; --accent-ink:${MINK};
  --paper:${K}; --paper-ink:${INK}; --paper-sub:${MUT}; --paper-2:${K2}; --paper-line:rgb(255 255 255 / .08);
  --ptile:${K}; --ptile-ink:${INK}; --ptile-sub:${MUT};
  --bar:${K}; --bar-ink:${MUT}; --late:${CORAL}; --soon:${OCHRE}; --good:${MINT};
  --sgf:'Lexend',ui-rounded,'SF Pro Rounded',-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue',system-ui,'Segoe UI',Roboto,sans-serif;
  --r-xl:28px; --r-l:28px; --r-m:16px; --r-s:12px; --r-xs:8px;
  --f-page:${PAGE}; --f-pink:#0C1410; --f-psub:#3A4D42;
  --f-edge:inset 0 1px 0 rgb(255 255 255 / .06),0 1px 2px rgb(12 20 16 / .16),0 14px 24px -18px rgb(12 20 16 / .55);
  --f-coral:${CORAL}; --f-ochre:${OCHRE}; --f-blue:${BLUE}; --f-sage:${SAGE};
  color-scheme:dark;
  --serif:var(--sgf); --ui:var(--sgf); --mono:var(--sgf); --dot:var(--sgf);
  --sage:${K}; --sage-ink:${INK}; --sage-soft:${K2};
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:var(--surface); --pf2:var(--surface); --pin:var(--surface2); --pin2:var(--surface2); --pedge:transparent; --pedge2:transparent;
  --sh0:var(--f-page); --sh1:var(--f-page); --sh2:var(--f-page); --sh3:var(--f-page);
  --spring:${OUT}; --out:${OUT};
  --glass-blur:0; --glass-tint:100;
}
/* ---------- page ---------- */
${S},${S} body{background:var(--f-page)!important}
${S} body{color:var(--f-pink);font-family:var(--sgf);font-weight:400;font-variant-numeric:tabular-nums}
${S} #boot0{background:var(--f-page)!important;color:var(--f-page)!important}
${S} #splashBg,${S} #ix3.ix5{background:var(--f-page)!important}
${S} body::before{background:transparent!important}
${S} #sgx.dzx{background:var(--f-page)}
${S}.sg-over .top{background:var(--f-page)!important;-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:0 -40px 0 40px var(--f-page),0 1px 0 rgb(12 20 16 / .1)}
${S}.sg-over body::after{background:var(--f-page)}
/* text straight on the mint page reads in dark ink; everything inside a card goes back to light */
${S} :is(.sec-h,.sghd,#top .hello,.tli>.tm,.pane>p,.pane>.small,.pane>.cap,.pane>.hint,.sec>p,.sec>.small,.sec>.cap,.sec>.hint,.sec>h3,.sec>h4,.pane>h3,.pane>h4,.sprig){--ink:var(--f-pink);--ink2:#1E2A23;--muted:var(--f-psub);--line:rgb(12 20 16 / .14);--late:#A12A14;--soon:#6B4A00;--good:#1D6541;color:var(--f-pink)}
${S} .sec-h :is(.link,.chip,.seg2,.ib,button){--ink:${INK};--ink2:#D6E1D9;--muted:${MUT};--line:rgb(255 255 255 / .08)}
${S} #view .sec-h>small,${S} #view .sec-h>span,${S} #view .sec-h>.cap,${S} .sec-h h2 small,${S} #view .sec>p.small,${S} #view .sec>.hint,${S} #view .pane>.hint{color:var(--f-psub)!important}
${S} #view :is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat,.chip,.link,.seg2,.folder,.day,.tilt,.qbar,.hero),${S} .sheet,${S} .tabs,${S} .toast{color:var(--ink)}
${S} .sprig{opacity:.7}

/* ---------- type: one family, 400/500/600, six sizes (12 14 16 20 28 44) ---------- */
${S} h2,${S} :is(#top,#view) h2{font:500 20px/1.2 var(--sgf);letter-spacing:-.01em}
${S} h2 em,${S} h3 em,${S} h1 em{font-style:normal;font-weight:inherit;color:inherit}
${S} h3,${S} #sheetBody h3{font:500 20px/1.2 var(--sgf);letter-spacing:-.01em}
${S} :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.sgt .n,.dl .cd-l span,.dl .cd-l small){font-weight:500!important;letter-spacing:-.01em!important;font-variant-numeric:tabular-nums}
${S} :is(.av,.badge,.sgpill b,.caf-gh,.lvt,.cg-as,.toast.act button),${S} .hero .fd-head b,${S} .hero .fdv b{font-weight:600!important}
${S} .hero .lead,${S} i,${S} em{font-style:normal}
${S} #view .cap,${S} .sheet .cap{font:400 13px/1.3 var(--sgf)!important}

/* ---------- page head: the title, no picture ---------- */
${S} .sgscene.dz{height:auto!important;background:transparent;margin:calc(-1 * var(--tb,62px)) -16px 0;padding:calc(var(--tb,62px) + 12px) 16px 16px;contain:none;overflow:visible}
${S} .sgcap{display:none}
${S} .sghd{position:static;display:flex;align-items:flex-end;justify-content:space-between;gap:12px;opacity:1!important;animation:none!important;transform:none!important}
${S} .sgl{overflow:visible;padding:0;margin:0}
${S} .sghd .sgl>i{font:500 28px/1.15 var(--sgf);letter-spacing:-.02em;color:var(--f-pink);text-shadow:none}
${S} .sghd .sgl.sg2>i{font:400 16px/1.4 var(--sgf);letter-spacing:0;color:var(--f-psub)}
${S} .sgpill{position:static;flex:none;height:44px;margin:0;padding:0 16px 0 6px;gap:8px;border-radius:999px;background:${K};color:${INK};font:500 14px var(--sgf);box-shadow:var(--f-edge)}
${S} .sgpill b{min-width:32px;height:32px;padding:0 8px;border-radius:999px;display:grid;place-items:center;background:${MINT};color:${MINK};font:600 14px var(--sgf)}
/* top bar */
${S} #top .ib,${S}:not(.sg-over) #top .ib,${S}.sg-over #top .ib{width:44px;height:44px;background:${K};color:${INK};box-shadow:var(--f-edge)!important;-webkit-backdrop-filter:none;backdrop-filter:none}
${S} #top .av,${S}:not(.sg-over) #top .av,${S} .av{background:${SAGE};color:${MINK};font-weight:600}
${S} #top .hello h1,${S} #top .hello h1 em{color:var(--f-pink)!important;font:500 16px/1.25 var(--sgf);letter-spacing:0}
${S} #top .hello .cap,${S} #top .hello h1 .hl1{color:var(--f-psub)!important;font:400 13px/1.3 var(--sgf)!important}
${S} .badge{background:${CORAL};color:#1A0503;box-shadow:0 0 0 3px var(--f-page)}

/* ---------- cards ---------- */
${S} #view :is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat,ul.list.rml),${S} .forest-card,${S} .forest-hero{background:${K};border:0!important;box-shadow:var(--f-edge)!important;border-radius:28px!important}
${S} #view .card-s :is(.card-s,.habit,.tile,.stat,.ts-tile,.hstat,.tchip,.row,.empty,.tcard){box-shadow:none!important}
${S} .forest-card{padding:20px;color:${INK}}
${S} .pane>.sec,${S} .pane>section.sec,${S} .pane>.forest-top{margin-top:28px}
${S} .pane>.sgscene+.sgcap+*,${S} .pane>.forest-top{margin-top:0}
${S} .sec-h{margin-bottom:12px;min-height:44px;padding:0 4px}
${S} .link{height:44px;min-height:44px;padding:0 16px;border-radius:999px;background:${K};color:${INK};font:500 13px var(--sgf);box-shadow:none!important;position:relative}
${S} .forest-off{display:none!important}
${S} #view .pane{padding-bottom:calc(48px + env(safe-area-inset-bottom,0px))}

/* ---------- Today: the balance card ---------- */
${S} .forest-hero{padding:24px 20px 20px;color:${INK}}
${S} .forest-lb{font:400 14px/1.3 var(--sgf);color:${MUT}}
${S} .forest-big{display:flex;align-items:baseline;gap:8px;margin:4px 0 20px;min-height:52px;color:${INK};text-align:left}
${S} .forest-big b{font:500 44px/1.1 var(--sgf);letter-spacing:-.02em;font-variant-numeric:tabular-nums}
${S} .forest-big small{font:400 16px var(--sgf);color:${MUT}}
${S} .forest-rds{display:grid;grid-template-columns:1fr 1fr;gap:8px}
${S} .forest-rd{display:flex;align-items:center;gap:10px;min-height:44px;text-align:left;color:${INK};min-width:0}
${S} .forest-rg{width:32px;height:32px;flex:none}
${S} .forest-rd span{display:grid;min-width:0}
${S} .forest-rd small{font:400 12px/1.3 var(--sgf);color:${MUT}}
${S} .forest-rd b{font:500 14px/1.3 var(--sgf);white-space:nowrap}
${S} .forest-rd b i{font-weight:400;color:${MUT}}
${S} .forest-nx{display:flex;flex-wrap:wrap;gap:8px;margin:20px 0 0;padding:16px 0 0;box-shadow:inset 0 1px 0 rgb(255 255 255 / .08)}
${S} .forest-nx .ts-pill{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px 0 12px;border-radius:999px;background:${K2};color:${MUT};font:400 14px var(--sgf);max-width:100%;min-width:0}
${S} .forest-nx .ts-pill b{font-weight:500;color:${INK};overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${S} .forest-nx .ts-pill svg{width:18px;height:18px;flex:none;color:${MINT}}
/* the one loud thing on Today */
${S} .forest-alert{display:flex;align-items:center;gap:12px;width:100%;min-height:64px;margin:0 0 12px;padding:10px 16px 10px 10px;border-radius:999px;background:${CORAL};color:#1A0503;text-align:left;box-shadow:0 1px 2px rgb(12 20 16 / .2),0 14px 24px -16px rgb(120 30 14 / .7)}
${S} .forest-ai{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:#1A0503;color:${CORAL}}
${S} .forest-ai svg{width:20px;height:20px}
${S} .forest-at{display:grid;min-width:0;flex:1}
${S} .forest-at b{font:600 16px/1.25 var(--sgf);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .forest-at small{font:500 13px/1.3 var(--sgf);color:#2B0803!important}
${S} .forest-an{flex:none;min-width:36px;height:28px;padding:0 8px;border-radius:999px;display:grid;place-items:center;background:#1A0503;color:#FFB4A6;font:600 13px var(--sgf)}

/* ---------- the quick row: tall capsules, a disc on top, the name up the side ---------- */
${S} .forest-quick .chips{display:flex;gap:8px;margin:0 -16px -20px;padding:0 16px 28px;overflow-x:auto;scroll-snap-type:x proximity}
${S} .forest-quick .chip{flex:0 0 56px;width:56px;height:140px;padding:6px 0 16px;gap:12px;flex-direction:column;justify-content:flex-start;align-items:center;border-radius:999px;background:${K};box-shadow:var(--f-edge)!important;scroll-snap-align:start}
${S} .forest-quick .chip .ico{width:44px;height:44px;border-radius:50%;background:${SAGE};color:${MINK};flex:none}
${S} .forest-quick .chip .ico::before{display:none}
${S} .forest-quick .chip .ico svg{width:20px;height:20px}
${S} .forest-quick .chip:nth-child(4n+2) .ico{background:${BLUE}}
${S} .forest-quick .chip:nth-child(4n+3) .ico{background:${MINT}}
${S} .forest-quick .chip:nth-child(4n+4) .ico{background:${OCHRE}}
${S} .forest-vn{flex:1;writing-mode:vertical-rl;transform:rotate(180deg);text-align:left;font:500 14px/1 var(--sgf);color:${INK};white-space:nowrap}

/* ---------- the period switch ---------- */
${S} .forest-seg,${S} .seg2{display:flex;gap:0;padding:4px;border-radius:999px;background:${K2};box-shadow:none}
${S} .sec>.cal-ctl .seg2,${S} .pane>.seg2,${S} .sec>.seg2{background:${K};box-shadow:var(--f-edge)}
${S} .forest-seg button,${S} .seg2 button{flex:1;height:44px;min-height:44px;border-radius:999px;font:500 14px var(--sgf);color:${MUT};position:relative}
${S} .forest-seg button[aria-pressed="true"],${S} .seg2 button[aria-pressed="true"]{background:${MINT};color:${MINK}}
/* capsule bars */
${S} .forest-bars{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;margin-top:20px}
${S} .forest-bar{display:grid;justify-items:center;gap:8px;min-width:0}
${S} .forest-bar .fv{font:500 13px/1 var(--sgf);color:${MUT};font-variant-numeric:tabular-nums}
${S} .forest-bar.on .fv{color:${INK}}
${S} .forest-bar .ft{position:relative;width:100%;max-width:36px;height:156px;padding:3px;border-radius:999px;background:${K2}}
${S} .forest-bar .fc{position:relative;display:block;height:100%;border-radius:999px;overflow:hidden}
${S} .forest-bar .fc>i{position:absolute;left:0;right:0;bottom:0;border-radius:999px;background:${K3}}
${S} .forest-bar em{position:absolute;left:0;right:0;bottom:14px;margin:auto;width:max-content;writing-mode:vertical-rl;transform:rotate(180deg);font:500 12px/1 var(--sgf);color:${MINK}}
${S} .forest-bar.nil em{color:${MUT}}
${S} .forest-note{margin:16px 0 0;font:400 13px/1.4 var(--sgf);color:${MUT}}
/* donut */
${S} .forest-donut{position:relative;width:216px;height:216px;margin:4px auto 20px}
${S} .forest-donut svg{width:100%;height:100%;display:block}
${S} .forest-dc{position:absolute;left:50%;top:50%;width:108px;height:108px;margin:-54px 0 0 -54px;border-radius:50%;display:grid;align-content:center;justify-items:center;gap:2px;color:${MINK}}
${S} .forest-dc b{font:500 28px/1 var(--sgf);letter-spacing:-.02em}
${S} .forest-dc small{font:500 12px/1.2 var(--sgf);color:#0E3A22}
${S} .forest-tag{position:absolute;height:24px;padding:0 10px;border-radius:999px;display:grid;place-items:center;font:500 12px/1 var(--sgf);color:${MINK};white-space:nowrap;box-shadow:0 0 0 3px ${K}}
${S} .forest-tag.t0{left:-44px;top:36px}${S} .forest-tag.t1{right:-40px;top:84px}${S} .forest-tag.t2{left:-28px;bottom:28px}
/* square tiles */
${S} .forest-tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
${S} .forest-tiles .sgt.s{display:grid;grid-template-rows:auto 1fr auto;justify-items:start;align-content:start;gap:2px;min-height:84px;padding:10px;border-radius:16px;background:${K2};box-shadow:none!important;color:${INK};text-align:left;min-width:0}
${S} .forest-tiles .sgt.s .ic{position:static;width:auto;height:auto;margin:0 0 6px;background:none;color:${MUT}}
${S} .forest-tiles .sgt.s .ic svg{width:18px;height:18px;display:block}
${S} .forest-tiles .sgt.s .n{font:500 16px/1.2 var(--sgf)!important;letter-spacing:-.01em!important;white-space:nowrap;align-self:end}
${S} .forest-tiles .sgt.s .l{font:400 12px/1.2 var(--sgf);color:${MUT};white-space:nowrap}

/* ---------- sub-tabs: a row of square tiles ---------- */
${S} .chips[role="tablist"]{display:flex;gap:8px;margin:0 -16px 0;padding:0 16px 28px;overflow-x:auto}
${S} .chips[role="tablist"] .chip{flex:0 0 auto;display:grid;justify-items:start;align-content:space-between;min-width:84px;height:80px;padding:10px 12px;border-radius:22px;background:${K};color:${INK};font:500 13px/1.2 var(--sgf);box-shadow:var(--f-edge)!important}
${S} .chips[role="tablist"] .chip .ico{width:32px;height:32px;border-radius:50%;background:${K2};color:${INK}}
${S} .chips[role="tablist"] .chip .ico::before{display:none}
${S} .chips[role="tablist"] .chip.on{background:${MINT}!important;color:${MINK}!important}
${S} .chips[role="tablist"] .chip.on .ico{background:rgb(6 20 12 / .14);color:${MINK}}
/* other chips: small black capsules, mint when chosen */
${S} .chip{height:44px;border-radius:999px;background:${K};color:${INK};font:500 14px var(--sgf);box-shadow:none!important;border:0}
${S} #view .card-s .chip:not(.on):not([aria-pressed="true"]),${S} .sheet .chip:not(.on):not([aria-pressed="true"]){background:${K2}}
${S} .chip .ico{background:${K3};color:${INK};border-radius:50%}
${S} .chip.on,${S} .chip[aria-pressed="true"],${S} .jg-chips .chip[aria-pressed="true"]{background:${MINT}!important;color:${MINK}!important}
${S} .chip.on .ico{background:rgb(6 20 12 / .14);color:${MINK}}
${S} .cal-f{display:flex;gap:8px;margin:12px 0}
${S} .cal-f button{height:44px;padding:0 14px;border-radius:999px;background:${K};color:${MUT};font:500 13px var(--sgf);box-shadow:none}
${S} .cal-f button[aria-pressed="true"]{color:${INK}}
${S} .cal-f button[aria-pressed="false"] i{opacity:.35}

/* ---------- section heroes: the same balance card ---------- */
${S} .hero,${S} .hero[class*=" h-"],${S} .journ-hero{background:${K}!important;color:${INK};border-radius:28px;padding:24px 20px 20px;box-shadow:var(--f-edge)!important}
${S} .hero::before,${S} .hero .a3d,${S} .hero .hph,${S} .hero>svg{display:none!important}
${S} .hero .cap{font:400 14px/1.3 var(--sgf)!important;color:${MUT}!important}
${S} .hero .cap em{color:${INK}}
${S} .hero .big{font:500 44px/1.1 var(--sgf)!important;letter-spacing:-.02em!important;margin:4px 0 4px;color:${INK}}
${S} .hero .lead{font:400 14px/1.4 var(--sgf);color:${MUT}}
${S} .hero .lead b{font-weight:500;color:${INK}}
${S} .hero .hero-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:20px}
${S} .hero .hero-stats>div{padding:10px 12px;border-radius:16px;background:${K2};min-width:0}
${S} .hero .hero-stats .cap{font:400 12px/1.3 var(--sgf)!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .hero .hero-stats b{font:500 16px/1.3 var(--sgf)!important;margin-top:2px;color:${INK}}
${S} .hero .hero-actions{display:flex;gap:8px;margin-top:16px}
${S} .hero .pill{flex:1;height:48px;border-radius:999px;font:500 14px var(--sgf);box-shadow:none!important;border:0}
${S} .hero .pill.light,${S} .hero .pill.light *{background:${MINT}!important;color:${MINK}!important}
${S} .hero .pill.glassy{background:${K2}!important;color:${INK}!important;-webkit-backdrop-filter:none;backdrop-filter:none}

/* ---------- ledger rows: title, date, signed figure ---------- */
${S} #view ul.list{padding:4px!important;overflow:hidden}
${S} #view li.row,${S} #view ul.rml>li.row.rmd{min-height:64px;padding:8px 8px 8px 12px;gap:12px;border-radius:22px!important;border:0!important;box-shadow:none!important;background:transparent!important}
${S} #view li.row+li.row::before{content:"";position:absolute;left:16px;right:16px;top:0;height:1px;background:rgb(255 255 255 / .08);transform:scaleY(.5);transform-origin:0 0}
${S} #view li.row{position:relative}
${S} #view li.row .rt{font:500 15px/1.3 var(--sgf)!important;color:${INK};letter-spacing:0}
${S} #view li.row .rs,${S} #view li.row .rm-m,${S} #view li.row .rm-m span,${S} #view li.row .rm-m b{font:400 13px/1.3 var(--sgf)!important;color:${MUT}}
${S} #view li.row .meta,${S} .forest-dd{flex:none;font:500 14px/1 var(--sgf);color:${MUT};font-variant-numeric:tabular-nums;white-space:nowrap;text-align:right}
${S} #view li.row .meta.soon{color:${INK}}
${S} #view li.row .lvt{font:500 12px var(--sgf)!important}
${S} .rm-b,${S} #view ul.rml>li.rmd .rm-b{display:grid!important;place-items:center;flex:none;width:40px;height:40px;border-radius:50%!important;background:${K2}!important;color:${MUT}!important;box-shadow:none!important;animation:none!important}
${S} #view ul.rml>li.rmd .chk{order:0}
${S} .chk i{width:26px;height:26px;border:1.5px solid rgb(241 246 242 / .34)!important;background:transparent}
${S} .chk.on i{background:${MINT}!important;border-color:${MINT}!important;color:${MINK}}
${S} .chk.on svg{stroke:${MINK}}
${S} #view li.row.done{opacity:.55}
${S} #view li.row.done .rt{color:${MUT};text-decoration-thickness:1px}
/* Low is quiet */
${S} #view li.row.lv-Low .rt{opacity:1;color:${MUT}}
/* High: elevated, an ochre disc and an ochre word */
${S} #view li.row.lvr.lv-High:not(.done){background:${K2}!important}
${S} #view li.row.lvr.lv-High:not(.done) .rm-b{background:${OCHRE}!important;color:#1A1203!important}
${S} #view li.row.lvr.lv-High:not(.done) b.lvt,${S} #view li.row.lvr.lv-High:not(.done) .lvt{color:${OCHRE}!important;font-weight:600!important;background:none;padding:0}
${S} #view li.row.lvr.lv-High:not(.done) .chk i{border-color:${OCHRE}!important}
/* overdue: the date and the figure turn coral */
${S} #view li.row.forest-late:not(.done) .rm-m span,${S} #view li.row.forest-late:not(.done) .meta,${S} #view li.row.forest-late:not(.done) .forest-dd,${S} #view li.row .rm-m span.late,${S} #view li.row .meta.late{color:${CORAL}!important;font-weight:500!important}
${S} #view li.row.forest-late:not(.done):not(.lv-Urgent):not(.lv-High) .rm-b{background:transparent!important;color:${CORAL}!important;box-shadow:inset 0 0 0 1.5px ${CORAL}!important}
/* Urgent: the whole row is a coral block; nothing else on the screen is filled like this */
${S} #view li.row.lvr.lv-Urgent:not(.done){background:${CORAL}!important;box-shadow:none!important}
${S} #view li.row.lvr.lv-Urgent:not(.done) .rt{color:#1A0503!important;font-weight:600!important}
${S} #view li.row.lvr.lv-Urgent:not(.done) .rm-b{background:#1A0503!important;color:${CORAL}!important}
${S} #view li.row.lvr.lv-Urgent:not(.done) .rm-m span,${S} #view li.row.lvr.lv-Urgent:not(.done) .rs{color:#3D0B05!important;font-weight:500!important}
${S} #view li.row.lvr.lv-Urgent:not(.done) b.lvt,${S} #view li.row.lvr.lv-Urgent:not(.done) .lvt{background:#1A0503!important;color:#FFB4A6!important;padding:2px 8px;border-radius:999px;font-weight:600!important}
${S} #view li.row.lvr.lv-Urgent:not(.done) .forest-dd,${S} #view li.row.lvr.lv-Urgent:not(.done) .meta{color:#1A0503!important;font-weight:600!important}
${S} #view li.row.lvr.lv-Urgent:not(.done) .chk i{border-color:#1A0503!important}
${S} #view li.row.lvr.lv-Urgent:not(.done)::before,${S} #view li.row.lvr.lv-Urgent:not(.done)+li.row::before,${S} #view li.row.lvr.lv-High:not(.done)::before,${S} #view li.row.lvr.lv-High:not(.done)+li.row::before{display:none}
${S} .lvb i{background:currentColor}

/* ---------- other cards ---------- */
${S} #view .tiles{gap:8px}
${S} #view .tile{border-radius:22px!important;padding:14px 12px}
${S} #view .tile b{font:500 20px/1.2 var(--sgf)!important}
${S} #view .dl{border-radius:22px!important}
${S} .dl-bar{height:4px;border-radius:999px;background:${K3}}
${S} .dl-bar i{background:${MINT}!important;border-radius:999px}
${S} .mot{min-height:64px;border-radius:999px!important;margin-top:28px}
${S} .mot .mi,${S} .qbi{color:${MINT}}
${S} .banner{border-radius:22px!important;margin-top:28px!important;color:${INK}}
${S} .banner button:not(.bkx){background:${K2};color:${INK};border-radius:999px;min-height:44px}
${S} .jbar>i{background:${MINT}}
${S} .a3d svg.f{filter:none}
${S} #tryNext,${S} #tryNext *{color:${MINK}!important}
${S} .ilq{background:${K2}!important;color:${INK}!important}
/* folders: tall capsules again, the name up the side */
${S} .folders{gap:8px;margin:20px -16px -8px;padding:0 16px 24px;align-items:stretch}
${S} #view .folder,${S} #view .folder.card-s{flex:0 0 56px;width:56px;height:156px;padding:6px 0 14px;gap:10px;align-items:center;justify-content:flex-start;border-radius:999px!important;background:${K}}
${S} #view .folder .ico{width:44px;height:44px;border-radius:50%;background:${K2};color:${INK};flex:none}
${S} #view .folder .ico::before{display:none}
${S} #view .folder b{flex:1;min-height:0;writing-mode:vertical-rl;transform:rotate(180deg);font:500 14px/1 var(--sgf);text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${S} #view .folder .cap{display:none}
${S} #view .folder.on,${S} #view .folder.card-s.on{background:${MINT}!important;color:${MINK}!important}
${S} #view .folder.on b{color:${MINK}!important}
${S} #view .folder.on .ico{background:rgb(6 20 12 / .14)!important;color:${MINK}!important}
${S} #view .folder.new{border:0;background:transparent;box-shadow:inset 0 0 0 1.5px rgb(12 20 16 / .3)!important;color:var(--f-pink)}
${S} #view .folder.new svg{width:44px;height:44px;padding:12px;border-radius:50%;background:${K};color:${INK};flex:none}
${S} #view .folder.new b{color:var(--f-pink)}

/* ---------- calendar ---------- */
${S} .wk.card-s{background:${K}!important;padding:16px 12px 12px}
${S} .wk-top b{font:500 16px var(--sgf)}
${S} .wk-nav{width:44px;height:44px;border-radius:50%;background:${K2};color:${INK}}
${S} .wk-head:has(>.wd:nth-child(7)){grid-template-columns:28px repeat(7,minmax(0,1fr))!important}
${S} .wk-cols:has(>:nth-child(7)){grid-template-columns:repeat(7,minmax(0,1fr))!important}
${S} .wk-head{gap:4px;align-items:stretch;margin-bottom:8px}
${S} .wk-head .wd{min-width:0;width:auto}
${S} .wk-head .wd{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:6px;min-height:92px;padding:4px 0 10px;border-radius:999px;background:${K2};color:${INK};box-shadow:none}
${S} .wk-head .wd b{order:-1;width:100%;max-width:36px;aspect-ratio:1;border-radius:50%;display:grid;place-items:center;background:${K3};font:500 14px var(--sgf)!important;color:${INK}}
${S} .wk-head .wd span{font:400 12px/1 var(--sgf);color:${MUT};opacity:1}
${S} .wk-head .wd i.has{min-width:18px;height:18px;padding:0 4px;border-radius:999px;background:transparent;color:${MUT};font:500 11px/18px var(--sgf);box-shadow:inset 0 0 0 1px rgb(255 255 255 / .16)}
${S} .wk-head .wd.today b{box-shadow:inset 0 0 0 1.5px ${MINT}}
${S} .wk-head .wd.on{background:${MINT};color:${MINK}}
${S} .wk-head .wd.on b{background:rgb(6 20 12 / .14);color:${MINK};box-shadow:none}
${S} .wk-head .wd.on span{color:#0E3A22}
${S} .wk-head .wd.on i.has{color:${MINK};box-shadow:inset 0 0 0 1px rgb(6 20 12 / .4)}
${S} .mgrid{gap:2px}
${S} .mgrid .mh{font:400 12px var(--sgf);color:${MUT}}
${S} .mgrid .mc{min-height:48px;border-radius:999px;background:transparent;box-shadow:none}
${S} .mgrid .mc b{font:400 14px var(--sgf)!important;color:${INK}}
${S} .mgrid .mc.out b{color:rgb(159 174 164 / .55)}
${S} .mgrid .mc.today{box-shadow:inset 0 0 0 1.5px ${MINT}}
${S} .mgrid .mc.on{background:${MINT};box-shadow:none}
${S} .mgrid .mc.on b{color:${MINK};font-weight:600!important}
${S} .mgrid .mc.on .dots i{background:${MINK}!important}
${S} .k-class{--c1:${BLUE}}${S} .k-meeting{--c1:${OCHRE}}${S} .k-block{--c1:${SAGE}}
${S} .cal-f button i.k-class,${S} .dots i.k-class{background:${BLUE}!important}${S} .cal-f button i.k-meeting,${S} .dots i.k-meeting{background:${OCHRE}!important}
${S} .dots i.due{background:${INK}}
${S} .wk .blk{border-radius:12px;color:${MINK}}
${S} .wk .blk.k-class{background:${BLUE}}${S} .wk .blk.k-meeting{background:${OCHRE}}${S} .wk .blk.k-block{background:${SAGE}}
${S} .wk .blk .bt,${S} #view .wk .blk small{color:${MINK};font-weight:500}
${S} .wk-hours span{font:400 11px var(--sgf);color:${MUT}}
${S} .nowline,${S} .nowline::before{background:${MINT}}
${S} .tray.card-s{border-radius:22px!important}
${S} .tchip{background:${K2}!important;border-radius:16px!important}

/* ---------- navigation: a period switch for the five tabs, and a tall + capsule beside it ---------- */
${S} .dock-in{align-items:flex-end;gap:8px}
${S} .tabs{display:flex;gap:2px;height:64px;padding:6px;border-radius:999px;background:${K};box-shadow:inset 0 1px 0 rgb(255 255 255 / .07),0 2px 4px rgb(12 20 16 / .2),0 16px 28px -14px rgb(12 20 16 / .6)!important;-webkit-backdrop-filter:none;backdrop-filter:none}
${S} .tabs .ind{display:none!important}
${S} .tabs button{flex:0 0 46px;width:46px;height:52px;flex-direction:row;gap:8px;border-radius:999px;color:${MUT};transform:none!important;transition:color .15s}
${S} .tabs button svg.i{width:22px;height:22px;flex:none}
${S} .tabs button span{display:none;font:500 14px/1 var(--sgf);letter-spacing:0;white-space:nowrap}
${S} .tabs button.on{flex:1 1 auto;color:${MINK}!important}
${S} .tabs button.on span{display:block}
${S} .tabs button.on::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:999px;background:${MINT}}
${S} .tabs button.under{color:${MINT}!important}
${S} .fab{width:56px;height:104px;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:10px;padding:6px 0 14px;border-radius:999px;background:${K}!important;color:${INK};box-shadow:inset 0 1px 0 rgb(255 255 255 / .07),0 2px 4px rgb(12 20 16 / .2),0 16px 28px -14px rgb(12 20 16 / .6)}
${S} .fab svg.i,${S} .fab svg{width:44px;height:44px;padding:11px;border-radius:50%;background:${MINT};color:${MINK};stroke:currentColor;stroke-width:2.2;flex:none}
${S} .forest-fl{flex:1;writing-mode:vertical-rl;transform:rotate(180deg);text-align:left;font:500 14px/1 var(--sgf);color:${INK}}
${S} .fab:active{transform:scale(.96)}

/* ---------- sheets: a black card that rises, close on the left, title in the middle ---------- */
${S} .wrap .scrim{background:rgb(12 20 16 / .55);-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
${S} .sheet{background:${K}!important;color:${INK};box-shadow:inset 0 1px 0 rgb(255 255 255 / .08),0 -12px 40px rgb(6 12 9 / .35);padding:12px 16px 24px}
${S} .sheet.m-bottom{border-radius:28px 28px 0 0}
${S} .grab{width:36px;height:4px;background:rgb(255 255 255 / .22)}
${S} .sheet .sh-h{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:8px;margin-bottom:16px}
${S} .sheet .sh-h .lhs{grid-column:2;grid-row:1;justify-self:center;text-align:center;min-width:0}
${S} .sheet .sh-h .x{grid-column:1;grid-row:1;width:44px;height:44px;border-radius:50%;background:${K2};color:${INK}}
${S} .sheet .sh-h>:not(.lhs):not(.x){grid-column:3;grid-row:1;justify-self:end}
${S} .sheet h3{font:500 18px/1.2 var(--sgf)}
${S} .sheet .fld>span,${S} .sheet label>span:first-child{font:400 13px/1.3 var(--sgf);color:${MUT}}
${S} .sheet :is(input[type=text],input[type=number],input[type=date],input[type=time],input[type=search],input[type=email],input[type=url],input:not([type]),textarea,.sel-btn,select){background:${K2};border:0;border-radius:16px;color:${INK};font:400 16px var(--sgf);box-shadow:none}
${S} .sheet :is(input,textarea,.sel-btn):focus{box-shadow:inset 0 0 0 1.5px ${MINT};outline:0}
${S} .sheet .primary,${S} #view .primary{height:52px;border-radius:999px;background:${MINT};color:${MINK};font:600 16px var(--sgf);box-shadow:none;border:0}
${S} .sheet .secondary,${S} #view .secondary,${S} .sheet .ghost,${S} .sheet [data-introplay]{height:52px;border-radius:999px;background:${K2};color:${INK};font:500 15px var(--sgf);box-shadow:none;border:0}
${S} .lvpick{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
${S} .lvpick button{display:grid;justify-items:start;align-content:space-between;height:72px;padding:10px 12px;border-radius:16px;background:${K2};color:${MUT};font:500 13px var(--sgf);box-shadow:none}
${S} .lvpick button[aria-pressed="true"]{background:${INK};color:${MINK};box-shadow:none}
${S} .lvpick .sw-High[aria-pressed="true"]{background:${OCHRE};color:#1A1203}
${S} .lvpick .sw-Urgent[aria-pressed="true"]{background:${CORAL};color:#1A0503}
${S} .lvpick .sw-Low[aria-pressed="true"]{background:${BLUE};color:${MINK}}
/* the + sheet */
${S} .ad-cap,${S} .ad-h{font:400 13px/1.3 var(--sgf);color:${MUT};margin:0 0 8px;padding:0 4px}
${S} .ad-h i{display:none}
${S} .ad-top{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin-bottom:16px}
${S} .ad-big{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:10px;height:136px;min-width:0;padding:5px 0 14px;border-radius:999px;background:${K2};box-shadow:none}
${S} .ad-big .ad-i{width:calc(100% - 10px);max-width:44px;height:auto;aspect-ratio:1;border-radius:50%;background:${SAGE};color:${MINK};box-shadow:none;flex:none}
${S} .ad-big:nth-child(4n+2) .ad-i{background:${BLUE}}
${S} .ad-big:nth-child(4n+3) .ad-i{background:${MINT}}
${S} .ad-big:nth-child(4n+4) .ad-i{background:${OCHRE}}
${S} .ad-big .ad-l{flex:1;writing-mode:vertical-rl;transform:rotate(180deg);text-align:left;font:500 14px/1 var(--sgf);color:${INK};white-space:nowrap}
${S} .ad-big:active,${S} .ad-pill:active{box-shadow:none}
${S} .ad-g{margin-top:16px}
${S} .ad-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
${S} .ad-pill{display:grid;justify-items:start;align-content:space-between;height:76px;min-width:0;padding:10px;border-radius:16px;background:${K2};box-shadow:none;color:${INK}}
${S} .ad-pill .ad-i{width:28px;height:28px;border-radius:50%;background:${K3};color:${INK};box-shadow:none}
${S} .ad-pill .ad-i svg{width:16px;height:16px}
${S} .ad-pill .ad-l{font:500 13px/1.2 var(--sgf);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
${S} .qbar{background:${K2};border-radius:999px;box-shadow:none}
${S} .qbar button,${S} .jw-in button{min-width:44px;min-height:44px;background:${MINT};color:${MINK};border-radius:50%}
${S} .toast{background:${K}!important;color:${INK}!important;border:0;border-radius:999px;font:500 14px var(--sgf);-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:0 1px 2px rgb(0 0 0 / .3),0 14px 30px -10px rgb(0 0 0 / .55)}
${S} .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 1.5px ${MINT}}
${S} .dzc{color:${MINT}}
/* caffeine */
${S} .cg-l{stroke:${OCHRE}}${S} .cg-l.hot{stroke:${CORAL}}${S} .cg-wired{fill:${CORAL}}
${S} .cg-dot{fill:${OCHRE}}
${S} .cg-m.rdy path{stroke:${MINT}}${S} .cg-m.rdy text{fill:${MINT}}
${S} .cg-m.bed path{stroke:${BLUE}}${S} .cg-m.bed text{fill:${BLUE}}
${S} .cg-z circle{fill:${BLUE}}${S} .cg-z svg path{fill:${K}}
${S} .cg-as{color:${BLUE}}
${S} .caf-di{background:${K3};color:${OCHRE};border-radius:50%}
${S} .caf-rc svg{color:${OCHRE}}
${S} .caf-l button[aria-pressed="true"]{background:${K3}}
${S} .wd i.has{background:${MINT};color:${MINK}}
${S} .hicog button[aria-pressed="true"]{color:${MINK}}

/* ---------- touch: everything tappable sinks a little; a tick fills from its centre ---------- */
${S} :is(button,.chip,.link,.tile,.dl,.mot,.folder,.rowbtn,.sgt,.forest-rd,.forest-alert,.navrow,.dzr){transition:transform .12s ${OUT},opacity .12s linear;-webkit-tap-highlight-color:transparent}
${S} :is(.chip,.link,.tile,.dl,.mot,.folder,.forest-rd,.forest-alert,.forest-big,.sgt,.ad-big,.ad-pill,.primary,.secondary,.pill,.wd,.mc,.ib,.forest-seg button,.seg2 button,.lvpick button):active{transform:scale(.96);opacity:.86}
${S} .rowbtn:active{opacity:.6;transform:none}
${S} .tabs button:active svg{transform:scale(.9)}
@media (prefers-reduced-motion:no-preference){
  html:not([data-motion="off"])${S.replace(/^html/,'')} .chk.on i{animation:forest-tick .22s ${OUT}}
  html:not([data-motion="off"])${S.replace(/^html/,'')} .tabs button.on::before{animation:forest-tab .26s ${OUT}}
  html:not([data-motion="off"])${S.replace(/^html/,'')} .tabs button.on span{animation:forest-lab .26s ${OUT}}
  html:not([data-motion="off"])${S.replace(/^html/,'')} :is(.seg2,.forest-seg) button[aria-pressed="true"]{animation:forest-lab .2s ${OUT}}
}
@keyframes forest-tick{from{transform:scale(.5);opacity:.4}to{transform:none;opacity:1}}
@keyframes forest-tab{from{transform:scaleX(.55);opacity:0}to{transform:none;opacity:1}}
@keyframes forest-lab{from{transform:translateY(6px);opacity:0}to{transform:none;opacity:1}}

/* ---------- opening: five capsules stand up, fill from the base, and sink as the page rises ---------- */
${S} .forest-x{position:absolute;inset:0;display:grid;place-items:center}
${S} .forest-xb{display:flex;align-items:flex-end;gap:10px;height:200px}
${S} .forest-xb>i{display:block;width:44px;height:200px;padding:4px;border-radius:999px;background:${K};opacity:0}
${S} .forest-xb>i:nth-child(1),${S} .forest-xb>i:nth-child(5){height:150px}
${S} .forest-xb>i:nth-child(2),${S} .forest-xb>i:nth-child(4){height:176px}
${S} .forest-xb u{position:relative;display:block;height:100%;border-radius:999px;overflow:hidden;text-decoration:none}
${S} .forest-xb b{position:absolute;left:0;right:0;bottom:0;border-radius:999px}
</style>`);
}
