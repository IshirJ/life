/* design: aurora
   A habit board. Deep navy screens; the things you have to do are blocks laid on a board of dark squares and you check them
   off. Teal means chosen or done, yellow means soon, coral means now. One motion: blocks are dealt onto the board. */
{const ID='aurora',S=dzSel(ID)+'[data-design]',NAVY='#0D1440',OUT='cubic-bezier(.2,.8,.2,1)';
const live=()=>{try{return dzIs(ID)}catch(e){return false}};
const still=()=>{try{return noMotion()}catch(e){return true}};
const A=(n,k,o)=>{try{return n&&n.animate(k,o)}catch(e){return null}};
const tx=n=>n?n.textContent.trim():'';
const at=el=>{try{return sgAttrs(el)}catch(e){return''}};
let HOME=null,LAST={id:'',t:0};

/* ---------- Today: week strip, the day's circle with two facts, then the board ---------- */
function auroraStats(){const td=today(),ds=new Date().toDateString();let open=0,done=0;
  for(const e of db.entries){if(e.type!=='task'&&e.type!=='reminder')continue;
    if(!e.done){if(e.due&&dayDiff(e.due)<=0)open++}
    else if(e.doneAt&&new Date(e.doneAt).toDateString()===ds)done++}
  try{for(const h of habits()){if(hCount(h,td)>=h.target)done++;else open++}}catch(e){}
  return{open,done,total:open+done}}
function auroraWeek(){const days=[...Array(7)].map((_,i)=>addDays(i)),per=days.map(()=>0);
  for(const e of db.entries){if(e.done)continue;const d=(e.type==='task'||e.type==='reminder')?e.due:(e.type==='meeting'?e.date:null);if(!d)continue;
    const dd=dayDiff(d);if(dd<0){if(e.type!=='meeting')per[0]++;continue}if(dd>6)continue;per[dd]++}
  return`<div class="aurora-wk" role="group" aria-label="The next seven days">${days.map((d,i)=>{const x=new Date(d+'T12:00');
    return`<button class="aurora-wd${i?'':' on'}" data-goto="plan" data-aurora-day="${d}" aria-label="${esc(x.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}))}, ${per[i]} due"><span>${esc(x.toLocaleDateString('en-US',{weekday:'short'}).slice(0,2))}</span><b>${x.getDate()}</b><i class="${per[i]?'':'z'}">${per[i]||''}</i></button>`}).join('')}</div>`}
function auroraHome(p){
  const bento=p.querySelector(':scope>.sgbento');if(!bento||p.querySelector(':scope>.aurora-home'))return;
  const q=s=>bento.querySelector(s),kc=q('.sgt.kc'),pr=q('.sgt.pr'),nx=q('.sgt.nx'),acts=q('.sgacts'),big=q('.sgt.big'),st=auroraStats();
  const pct=st.total?Math.round(st.done/st.total*100):null;
  const fact=(el,c)=>{if(!el)return'';const bar=el.querySelector('.sgbar i'),w=Math.max(0,Math.min(100,parseFloat(bar&&bar.style.width)||0)),n=el.querySelector('.n'),sm=n&&n.querySelector('small');
    const v=n?[...n.childNodes].filter(x=>x.nodeType===3).map(x=>x.textContent).join('').trim():'';
    return`<button class="aurora-fact ${c}" ${at(el)}><span class="l">${esc(tx(el.querySelector('.l')))}</span><span class="n"><b data-aurora-n>${esc(v)}</b>${sm?`<small>${esc(tx(sm))}</small>`:''}</span><span class="aurora-bar"><i style="transform:scaleX(${(w/100).toFixed(3)})"></i></span></button>`};
  const home=document.createElement('div');home.className='aurora-home';
  home.innerHTML=auroraWeek()+`<div class="aurora-hero"><button class="aurora-orb" data-goto="mind:reminder" aria-label="${pct==null?'Nothing due today':`${pct} percent of today done, ${st.done} of ${st.total}`}"><span class="aurora-on"><b ${pct==null?'':'data-aurora-n'}>${pct==null?'–':pct}</b>${pct==null?'':'<small>%</small>'}</span><span class="aurora-ol">${pct==null?'Nothing due':`${st.done} of ${st.total} done`}</span></button><div class="aurora-facts">${fact(kc,'kc')}${fact(pr,'pr')}</div></div>`;
  /* when the watch has synced the big tile is readiness, not the week: keep it as its own fact */
  if(big&&!big.classList.contains('wk'))home.querySelector('.aurora-facts').insertAdjacentHTML('beforeend',`<button class="aurora-fact rd" ${at(big)}><span class="l">${esc(tx(big.querySelector('.l')))}</span><span class="n"><b data-aurora-n>${esc(tx(big.querySelector('.n')))}</b></span></button>`);
  const sq=document.createElement('div');sq.className='aurora-sqs';
  sq.innerHTML=[...bento.querySelectorAll('.sgt.s')].map(b=>{const ico=b.querySelector('svg');return`<button class="aurora-sq" ${at(b)}>${ico?ico.outerHTML:''}<b data-aurora-n>${esc(tx(b.querySelector('.n')))}</b><span>${esc(tx(b.querySelector('.l')))}</span></button>`}).join('');
  let nxb=null;if(nx){const src=p.querySelector('.ts-pill[data-open]'),ico=nx.querySelector('svg'),t=nx.querySelector('b'),when=[...nx.childNodes].filter(x=>x.nodeType===3).map(x=>x.textContent).join(' ').trim();
    nxb=document.createElement(src?'button':'div');nxb.className='aurora-nx';if(src)nxb.dataset.open=src.dataset.open;
    nxb.innerHTML=`<span class="aurora-ni">${ico?ico.outerHTML:''}</span><span class="aurora-nt"><small>Next</small><b>${esc(tx(t))}</b></span><span class="aurora-nw">${esc(when)}</span>`}
  bento.before(home);bento.classList.add('aurora-off');
  /* the order of the page: what is due sits right under the circle, the squares and shortcuts follow */
  const due=[...p.querySelectorAll(':scope>section.sec')].find(s=>s.querySelector('ul.rml')),hab=[...p.querySelectorAll(':scope>section.sec')].find(s=>s.querySelector('.habits,.hsugg'));
  let cur=home;const put=n=>{if(n){cur.after(n);cur=n}};
  if(due){due.classList.add('aurora-board');put(due)}
  put(sq);put(nxb);if(acts){acts.classList.add('aurora-acts');put(acts)}
  if(hab){hab.classList.add('aurora-habits');put(hab)}
  const bk=p.querySelector(':scope>.banner');if(bk)put(bk);
  HOME=home}
/* a hero steps down to navy when something on the same screen is urgent or late, so only one block shouts */
function auroraCalm(p){const hot=p.querySelector('li.row.lv-Urgent:not(.done),li.row:not(.done) .late');
  p.querySelectorAll(':scope>.hero:not(.sgoff)').forEach(h=>h.classList.toggle('aurora-calm',!!hot))}
function auroraCount(root){if(still())return;root.querySelectorAll('[data-aurora-n]').forEach(n=>{const s=n.textContent,m=/^(\$?)(-?[\d,]*\.?\d+)(.*)$/.exec(s.trim());if(!m)return;
    const to=parseFloat(m[2].replace(/,/g,'')),dec=(m[2].split('.')[1]||'').length;if(!isFinite(to)||to===0)return;const t0=performance.now(),D=520;
    const step=t=>{if(!n.isConnected)return;const k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3);
      n.textContent=k<1?m[1]+(to*e).toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec})+m[3]:s;if(k<1)requestAnimationFrame(step)};
    requestAnimationFrame(step)})}

/* the Settings key in the bar carries the same count the top-bar gear does */
function auroraBadge(){const b=document.querySelector('.aurora-set'),src=document.querySelector('#top #setBtn');if(!b)return;
  const n=src&&src.querySelector('.badge'),o=b.querySelector('.badge');o.textContent=n?n.textContent:'';o.hidden=!n;
  b.setAttribute('aria-label',src&&src.getAttribute('aria-label')||'Settings')}
DESIGNS.aurora={name:'Aurora',note:'A habit board: colour blocks you check off',chrome:'#0C1130',sw:['#0C1130','#45D9C8','#FFD54A','#FF6A5E'],
  scene(k){return dzScene(k,'')},
  /* the bar holds three glyphs, the +, then three glyphs: Settings joins it as the sixth */
  enter(){try{const nav=document.querySelector('nav.tabs');
      if(nav&&!nav.querySelector('.aurora-set')){const b=document.createElement('button');b.className='aurora-set';b.type='button';b.dataset.goto='settings';b.setAttribute('aria-label','Settings');
        b.innerHTML=ic('gear')+'<span class="badge" hidden></span>';nav.appendChild(b)}
      auroraBadge();setTimeout(()=>{try{moveInd(true)}catch(e){}},0)}catch(e){console.error(e)}},
  leave(){try{document.querySelectorAll('.aurora-set').forEach(n=>n.remove());
      document.querySelectorAll('.aurora-calm,.aurora-off').forEach(n=>n.classList.remove('aurora-calm','aurora-off'));
      const ind=document.getElementById('ind');if(ind)ind.getAnimations().forEach(a=>a.cancel());
      setTimeout(()=>{try{moveInd(true)}catch(e){}},0)}catch(e){console.error(e)}},
  pane(k,p){
    if(k==='today')auroraHome(p);
    setTimeout(auroraBadge,0);
    auroraCalm(p);
    /* a row that was just checked settles back onto the board */
    if(LAST.id&&Date.now()-LAST.t<900&&!still()){const r=p.querySelector(`[data-sid="${CSS.escape(LAST.id)}"],[data-habit="${CSS.escape(LAST.id)}"]`);LAST.id='';
      if(r){A(r,[{transform:'scale(.97)'},{transform:'none'}],{duration:260,easing:OUT});A(r.querySelector('.chk i,.hring'),[{transform:'scale(.6)',opacity:.4},{transform:'none',opacity:1}],{duration:260,easing:OUT})}}},
  sheet(el){if(still())return;
    /* the sheet's contents are dealt in after its coloured header, like the blocks on a page */
    const body=el.querySelector('#sheetBody');if(!body)return;const host=body.querySelector(':scope>form')||body;
    [...host.children].filter(n=>!n.matches('.sh-h')&&n.offsetParent).slice(0,9).forEach((n,i)=>A(n,[{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:300,delay:90+i*32,easing:OUT,fill:'backwards'}));
    A(el.querySelector('.sh-h'),[{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:260,easing:OUT,fill:'backwards'})},
  arrive(v,from,delay,light){const d0=delay||0,H=innerHeight;
    const kids=[...v.children].flatMap(n=>n.matches('.aurora-home')?[...n.children]:n.matches('.sgscene')?[n.querySelector('.sghd')]:[n]).filter(n=>n&&n.offsetParent&&n.getBoundingClientRect().top<H).slice(0,9);
    kids.forEach((n,i)=>A(n,[{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:340,delay:d0+i*38,easing:OUT,fill:'backwards'}));
    /* the cards of the board land one after another, from the side they sit on */
    [...v.querySelectorAll('.aurora-board li.row')].slice(0,6).forEach((n,i)=>A(n,[{opacity:0,transform:`translateX(${i%2?28:-28}px)`},{opacity:1,transform:'none'}],{duration:360,delay:d0+150+i*45,easing:OUT,fill:'backwards'}));
    v.querySelectorAll('.aurora-bar i').forEach(b=>{const t=b.style.transform;A(b,[{transform:'scaleX(0)'},{transform:t}],{duration:520,delay:d0+180,easing:OUT,fill:'backwards'})});
    setTimeout(()=>auroraCount(v),d0+60);
    return true},
  intro(el,api){const W=api.W,H=api.H,cols=5,rows=6,g=8,s=Math.floor((W-32-(cols-1)*g)/cols),x0=Math.round((W-(cols*s+(cols-1)*g))/2),y0=Math.round(H/2-(rows*s+(rows-1)*g)/2);
    let q='';for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)q+=`<i class="aurora-xq" style="left:${x0+c*(s+g)}px;top:${y0+r*(s+g)}px;width:${s}px;height:${s}px"></i>`;
    const card=(cl,c,r,n)=>`<i class="aurora-xb ${cl}" style="left:${x0+c*(s+g)}px;top:${y0+r*(s+g)}px;width:${n*s+(n-1)*g}px;height:${s}px"><u></u><s></s><em></em></i>`;
    el.innerHTML=`<div class="aurora-xs">${q}${card('a',0,1,4)}${card('b',1,2,4)}${card('c',0,3,4)}</div>`;
    const st=el.querySelector('.aurora-xs'),T=1280;
    [...el.querySelectorAll('.aurora-xq')].forEach((n,i)=>A(n,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:320,delay:20+(i%cols+Math.floor(i/cols))*34,easing:OUT,fill:'both'}));
    [['a',-1],['b',1],['c',-1]].forEach(([c,dir],i)=>A(el.querySelector('.aurora-xb.'+c),[{opacity:0,transform:`translateX(${dir*44}px)`},{opacity:1,transform:'none'}],{duration:400,delay:430+i*110,easing:OUT,fill:'both'}));
    A(el.querySelector('.aurora-xb.a em'),[{opacity:0,transform:'scale(.5)'},{opacity:1,transform:'none'}],{duration:240,delay:1000,easing:OUT,fill:'both'});
    setTimeout(()=>{if(!el.isConnected)return;el.style.background='transparent';
      A(st,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-22px)'}],{duration:380,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
      api.reveal(60)},T);
    return T+420}
};

/* the indicator is a teal block that slides under the glyphs on one ease-out curve */
{const _mi=moveInd;moveInd=function(instant){if(!live())return _mi.apply(this,arguments);
  const ind=document.getElementById('ind'),from=ind&&ind.dataset.x!==undefined?Number(ind.dataset.x):null,r=_mi.call(this,true);
  try{const to=ind&&ind.dataset.x!==undefined?Number(ind.dataset.x):null;
    if(!instant&&!still()&&from!=null&&to!=null&&from!==to)ind.animate([{transform:`translateX(${from}px)`},{transform:`translateX(${to}px)`}],{duration:280,easing:OUT})}catch(e){}
  return r}}
/* a day in the strip opens the calendar on that day; a check remembers which row to settle */
document.addEventListener('click',e=>{if(!live()||!e.target.closest)return;
  const d=e.target.closest('[data-aurora-day]');if(d){try{state.wsel=d.dataset.auroraDay}catch(x){}return}
  const c=e.target.closest('[data-chk],[data-habit]');if(c){const li=c.closest('li.row');LAST={id:c.dataset.habit||(li&&li.dataset.sid)||c.dataset.chk||'',t:Date.now()};
    if(!still())A(li||c,[{transform:'none'},{transform:'scale(.97)'},{transform:'none'}],{duration:240,easing:OUT})}},true);

const BOARD=`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='73' height='92' preserveAspectRatio='none' viewBox='0 0 73 92'%3E%3Crect width='65' height='84' rx='14' fill='%23131A46'/%3E%3C/svg%3E")`;
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-aurora">
@import url('https://fonts.googleapis.com/css2?family=Red+Hat+Display:wght@500;600;700&family=Red+Hat+Text:wght@400;500;600&display=swap');
${S}{
  --bg:#0C1130; --surface:#161D4B; --surface2:#212A63; --line:rgb(170 185 255 / .12); --ink:#F4F5FF; --ink2:#DADDF5; --muted:#AEB6E2;
  --accent:#45D9C8; --accent-ink:${NAVY};
  --paper:#45D9C8; --paper-ink:${NAVY}; --paper-sub:#1B2A5E; --paper-2:rgb(13 20 64 / .12); --paper-line:rgb(13 20 64 / .2);
  --ptile:${NAVY}; --ptile-ink:#F4F5FF; --ptile-sub:#AEB6E2;
  --bar:#182056; --bar-ink:#9FA8DA; --late:#FF8A7E; --soon:#FFD54A; --good:#45D9C8;
  --sgf:'Red Hat Text',-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue',system-ui,'Segoe UI',Roboto,sans-serif; --dz-disp:'Red Hat Display',-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue',system-ui,'Segoe UI',Roboto,sans-serif;
  --r-xl:22px; --r-l:22px; --r-m:16px; --r-s:12px; --r-xs:8px;
  --dz-page:#0C1130; --dz-cover:#0C1130;
  --dz-teal:#45D9C8; --dz-yellow:#FFD54A; --dz-coral:#FF8A7E; --dz-hot:#FF6A5E; --dz-navy:${NAVY};
  --dz-b1:linear-gradient(135deg,#45D9C8 0%,#EFE25C 100%); --dz-b2:linear-gradient(135deg,#FFD54A 0%,#FF8A7E 100%);
  --dz-edge:inset 0 1px 0 rgb(200 210 255 / .09),0 1px 2px rgb(3 6 24 / .4),0 12px 20px -16px rgb(3 6 24 / .9);
  --dz-lift:inset 0 1px 0 rgb(255 255 255 / .3),0 1px 2px rgb(3 6 24 / .45),0 14px 22px -14px rgb(3 6 24 / .9);
  --dz-c1:#FFD54A; --dz-c2:#FF8A7E; --dz-k1:#45D9C8; --dz-k2:#FF8A7E; --dz-k3:#FFD54A;
  color-scheme:dark;
  --serif:var(--sgf); --ui:var(--sgf); --mono:var(--sgf); --dot:var(--sgf);
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:var(--surface); --pf2:var(--surface); --pin:var(--surface2); --pin2:var(--surface2); --pedge:transparent; --pedge2:transparent;
  --sh0:var(--dz-page); --sh1:var(--dz-page); --sh2:var(--dz-page); --sh3:var(--dz-page);
  --spring:${OUT}; --out:${OUT};
  --glass-blur:0; --glass-tint:100;
}
/* ---------- page and first paint ---------- */
${S},${S} body{background:var(--dz-page)!important}
${S} #boot0{background:var(--dz-page)!important;color:var(--dz-page)!important}
${S} #splashBg,${S} #ix3.ix5{background:var(--dz-page)!important}
${S} body::before{background:transparent!important}
${S} #sgx.dzx{background:var(--dz-cover)}
${S}.sg-over .top{background:var(--dz-page)!important;box-shadow:0 -40px 0 40px var(--dz-page),0 1px 0 var(--line)}
${S}.sg-over body::after{background:var(--dz-page)}

/* ---------- type: Display for titles and figures, Text for everything read ---------- */
${S} body :is(.sgl>i,h2,h2 *,h3,h3 *,.hero .big,.wnum,.stat .v,.dl .cd-l span,.wk-top b,.ts-c b,.aurora-on,.aurora-fact .n,.aurora-sq b,.aurora-wd b){font-family:var(--dz-disp)!important}
${S} h2,${S} :is(#top,#view) h2{font:700 20px/1.2 var(--dz-disp);letter-spacing:-.02em;color:var(--ink)}
${S} h2 em{color:inherit;font-style:normal}
${S} h3,${S} #sheetBody h3{font-weight:700;letter-spacing:-.02em}
${S} :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.dl .cd-l span,.dl .cd-l small){font-weight:700!important;letter-spacing:-.025em!important}
${S} :is(.av,.badge,.caf-gh,.lvt,.cg-as,.toast.act button),${S} .hero .fd-head b,${S} .hero .fdv b{font-weight:600!important}
${S} .cg-m text,${S} .cg-tl{font-weight:600}
${S} .ad-h,${S} .lvpick button,${S} .ad-pill,${S} .lvt,${S} li.row.rmd .rm-m b.lvt{font-weight:600}

/* ---------- the header: a title row, no picture ---------- */
${S} .sgscene.dz{height:auto!important;margin:calc(-1 * var(--tb,62px)) 0 0;padding:calc(var(--tb,62px) + 2px) 2px 16px;overflow:visible;contain:none;background:transparent;border-radius:0}
${S} .sgscene.dz .sghd{position:static;opacity:1;animation:none;display:flex;align-items:flex-end;justify-content:space-between;gap:12px}
${S} .sgcap{display:none}
${S} .sgh{min-width:0}
${S} .sghd .sgl>i{font:700 34px/1.12 var(--dz-disp);letter-spacing:-.03em;color:var(--ink);text-shadow:none}
${S} .sghd .sgl.sg2>i{font:500 17px/1.3 var(--sgf);letter-spacing:0;color:var(--muted)}
${S} .sgpill{flex:none;margin:0 0 2px;height:44px;padding:0 14px 0 8px;gap:8px;border-radius:12px;background:var(--surface);color:var(--muted);font:500 13px var(--sgf);box-shadow:var(--dz-edge)}
${S} .sgpill b{min-width:28px;height:28px;padding:0 6px;border-radius:8px;background:var(--surface2);color:var(--ink);font:700 14px var(--dz-disp)!important;font-variant-numeric:tabular-nums}

/* ---------- top bar: square keys; the greeting gives way to the page title in the header ---------- */
${S} #top .ib,${S} #top .av{border-radius:12px!important;background:var(--surface);color:var(--ink);box-shadow:var(--dz-edge)!important}
${S} #top .av{background:var(--surface2);font:600 14px var(--sgf)}
${S} .av{background:var(--surface2);color:var(--ink)}
${S} #top .hello{visibility:hidden}
${S}.sg-over #top .hello{visibility:visible}
${S} #top .hello h1,${S} #top .hello h1 em{color:var(--ink)!important}
${S} #top .hello .cap,${S} #top .hello h1 .hl1{color:var(--muted)!important}
${S} .badge{background:var(--dz-yellow);color:${NAVY};box-shadow:0 0 0 2px var(--bar);font-weight:700!important}

/* ---------- surfaces: a step, a hairline of light on top, a soft neutral shadow ---------- */
${S} #view :is(.card-s,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat){background:var(--surface);border:0;border-radius:22px!important;box-shadow:var(--dz-edge)!important}
${S} #view .card-s :is(.card-s,.habit,.tile,.stat,.ts-tile,.hstat,.tchip,.row,.empty,.tcard){box-shadow:none!important}
${S} .wk.card-s{background:var(--surface)!important}
${S} .pane>.sec{margin-top:28px}
${S} .sec-h{min-height:44px;margin-bottom:8px}
${S} .sec-h .cap{font:500 13px var(--sgf)!important;color:var(--muted)}
${S} .link{min-height:44px;padding:0 12px;border-radius:12px;background:transparent;box-shadow:none!important;color:var(--dz-teal);font:600 14px var(--sgf)}
${S} #view .card-s .link{background:var(--surface2);color:var(--ink)}
${S} #view :is(small,p.small,.small,.hint,.cap){color:var(--muted)}

/* ---------- pressing: every block sinks a little into the board, on one curve ---------- */
${S} :is(.chip,.pill,.link,.ib,.av,.primary,.secondary,.tile,.habit,.dl,.folder,.day,.mot,.navrow,.dzr,.dzo,.ad-big,.ad-pill,.cw-row,.caf-dd,.sel-btn,.lvpick button,.seg2 button,.cal-f button,.aurora-wd,.aurora-orb,.aurora-fact,.aurora-sq,.aurora-nx,li.row){transition:transform .14s ${OUT},background-color .16s,color .16s,opacity .16s}
${S} :is(.chip,.pill,.link,.ib,.av,.primary,.secondary,.tile,.habit,.dl,.folder,.day,.mot,.dzr,.dzo,.ad-big,.ad-pill,.caf-dd,.sel-btn,.lvpick button,.aurora-wd,.aurora-orb,.aurora-fact,.aurora-sq,.aurora-nx):active{transform:scale(.96);transition-duration:.08s}
${S} li.row:has(.rowbtn:active){transform:scale(.98)}
${S} .seg2 button:active,${S} .cal-f button:active,${S} .navrow:active,${S} .cw-row:active{opacity:.6;transform:none}

/* ---------- Today ---------- */
${S} .sgbento.aurora-off{display:none!important}
${S} .aurora-home{display:grid;gap:16px}
${S} .aurora-wk{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}
${S} .aurora-wd{position:relative;height:72px;border-radius:16px;background:var(--surface);color:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;box-shadow:var(--dz-edge)}
${S} .aurora-wd span{font:500 12px/1 var(--sgf);color:var(--muted)}
${S} .aurora-wd b{font:700 19px/1.15 var(--dz-disp);letter-spacing:-.02em;font-variant-numeric:tabular-nums}
${S} .aurora-wd i{font:600 11px/14px var(--sgf);font-style:normal;height:14px;color:var(--muted);font-variant-numeric:tabular-nums}
${S} .aurora-wd i.z::before{content:"";display:block;width:4px;height:4px;margin:5px auto 0;border-radius:50%;background:rgb(170 185 255 / .22)}
${S} .aurora-wd.on{background:var(--dz-teal);color:${NAVY};box-shadow:var(--dz-lift)}
${S} .aurora-wd.on span,${S} .aurora-wd.on i{color:#12305A}
${S} .aurora-wd.on i.z::before{background:rgb(13 20 64 / .3)}
${S} .aurora-hero{display:grid;grid-template-columns:148px minmax(0,1fr);gap:12px;align-items:stretch}
${S} .aurora-orb{width:148px;height:148px;border-radius:50%;background:var(--dz-b1);color:${NAVY};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;box-shadow:var(--dz-lift);text-align:center}
${S} .aurora-on{display:flex;align-items:baseline;justify-content:center;font:700 46px/1 var(--dz-disp);letter-spacing:-.04em;font-variant-numeric:tabular-nums}
${S} .aurora-on b{font:inherit}
${S} #view .aurora-on small{font:700 20px/1 var(--dz-disp);margin-left:2px;letter-spacing:0;color:#0D1440;opacity:1}
${S} .aurora-ol{font:600 13px/1.2 var(--sgf);color:#12305A}
${S} .aurora-facts{display:grid;gap:8px;grid-auto-rows:minmax(0,1fr)}
${S} .aurora-fact{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:8px;row-gap:8px;padding:12px 16px;border-radius:16px;background:var(--surface);color:var(--ink);text-align:left;box-shadow:var(--dz-edge);min-height:44px}
${S} .aurora-fact .l{font:500 13px/1.2 var(--sgf);color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .aurora-fact .n{font:700 22px/1 var(--dz-disp);letter-spacing:-.025em;font-variant-numeric:tabular-nums;white-space:nowrap}
${S} .aurora-fact .n b{font:inherit}
${S} .aurora-fact .n small{font:500 13px var(--sgf);letter-spacing:0;color:var(--muted);margin-left:4px}
${S} .aurora-bar{grid-column:1/-1;height:4px;border-radius:2px;background:rgb(170 185 255 / .14);overflow:hidden}
${S} .aurora-bar i{display:block;height:100%;border-radius:2px;background:var(--dz-teal);transform-origin:0 50%}
${S} .aurora-fact.pr .aurora-bar i{background:var(--dz-yellow)}
${S} .aurora-sqs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:24px}
${S} .aurora-sq{position:relative;aspect-ratio:1/1;border-radius:16px;background:var(--surface);color:var(--ink);display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-end;gap:2px;padding:12px;text-align:left;box-shadow:var(--dz-edge);min-width:0}
${S} .aurora-sq svg{position:absolute;left:12px;top:12px;width:18px;height:18px;color:var(--muted)}
${S} .aurora-sq b{font:700 20px/1.1 var(--dz-disp);letter-spacing:-.025em;font-variant-numeric:tabular-nums;white-space:nowrap}
${S} .aurora-sq span{font:500 12px/1.2 var(--sgf);color:var(--muted);white-space:nowrap}
${S} .aurora-nx{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:12px;width:100%;min-height:64px;margin-top:8px;padding:8px 16px 8px 12px;border-radius:16px;background:var(--surface);color:var(--ink);text-align:left;box-shadow:var(--dz-edge)}
${S} .aurora-ni{width:40px;height:40px;border-radius:12px;background:var(--surface2);display:grid;place-items:center;color:var(--dz-teal)}
${S} .aurora-ni svg{width:18px;height:18px}
${S} .aurora-nt{display:grid;min-width:0}
${S} .aurora-nt small{font:500 12px/1.3 var(--sgf);color:var(--muted)}
${S} .aurora-nt b{font:600 15px/1.3 var(--sgf);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .aurora-nw{font:600 13px var(--sgf);color:var(--ink);padding:6px 8px;border-radius:8px;background:var(--surface2);font-variant-numeric:tabular-nums;white-space:nowrap}
${S} .aurora-acts{display:grid!important;grid-template-columns:1.2fr 1fr 1fr;gap:8px;margin:8px 0 0!important}
${S} .aurora-acts .pill{height:48px;min-width:0;padding:0 8px;border-radius:12px!important;font:600 14px var(--sgf);background:var(--surface)!important;color:var(--ink)!important;box-shadow:var(--dz-edge)!important}
${S} .aurora-acts .pill.light{background:var(--surface2)!important;color:var(--ink)!important}
${S} .aurora-acts .pill.light *{color:var(--ink)!important}
${S} .aurora-acts .pill svg{color:var(--dz-teal)}
${S} .pane>.banner{margin-top:24px}
${S} .banner{border-radius:16px!important;background:var(--surface);box-shadow:var(--dz-edge)}
${S} .banner button{border-radius:12px;background:var(--surface2);color:var(--ink)}
${S} #view .tile b.num small{display:inline;margin-left:2px}
${S} .pane>.mot{margin-top:8px}

/* ---------- the board: what is due, as blocks on five columns of dark squares ---------- */
${S} .aurora-board{margin-top:24px!important}
${S} #view .aurora-board ul.list.rml{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));column-gap:8px;row-gap:8px;padding:0 0 92px!important;margin:0;background:${BOARD} 0 0/calc((100% + 8px)/5) 92px!important;border-radius:0!important;box-shadow:none!important;overflow:visible}
${S} #view .aurora-board li.row{grid-column:1/span 4;height:84px;min-height:0}
${S} #view .aurora-board li.row:nth-child(even){grid-column:2/span 4}
${S} #view .aurora-board li.row:is(.lv-Urgent,:has(.late)):not(.done){grid-column:1/-1}
${S} #view .aurora-board li.row .rm-b{display:none}
${S} #view .aurora-board li.row .rt{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;white-space:normal;overflow:hidden}
${S} #view .aurora-board li.row.lv-Urgent .rt{-webkit-line-clamp:1}

/* ---------- lists: every row is its own block, stacked with a gap ---------- */
${S} #view ul.list,${S} #view ul.list.card-s,${S} #view ul.list.rml{display:grid;gap:8px;padding:0!important;background:transparent!important;box-shadow:none!important;border-radius:0!important;overflow:visible}
${S} #view li.row,${S} .sheet li.row{position:relative;min-height:64px;padding:8px 8px 8px 16px;gap:12px;border:0!important;border-radius:16px!important;background:var(--surface)!important;box-shadow:var(--dz-edge)!important;animation:none}
${S} #view li.row::after,${S} #view li.row::before{display:none}
${S} li.row .rt{font:600 15px/1.3 var(--sgf);color:inherit;opacity:1}
${S} li.row .rs,${S} li.row .rm-m,${S} li.row .rm-m span{font:500 13px/1.3 var(--sgf);color:var(--muted)}
${S} li.row .rm-m{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:2px}
${S} li.row .ico{border-radius:12px;background:var(--surface2);color:var(--ink)}
${S} li.row .meta{border-radius:8px;background:var(--surface2);color:var(--ink);font:600 12px var(--sgf);padding:4px 8px;margin-right:8px}
${S} li.row .meta.plain{background:transparent;color:var(--muted)}
${S} li.row .meta.soon{background:var(--dz-yellow);color:${NAVY}}
${S} li.row .meta.late{background:var(--dz-hot);color:${NAVY}}
${S} li.row .rm-b{border-radius:12px!important;animation:none!important;box-shadow:none!important;background:var(--surface2)!important;color:var(--ink)!important}
${S} li.row.done{opacity:.55}
/* the check box: a rounded square on the right of every block */
${S} .chk,${S} li.row .chk,${S} #view li.row .chk{order:3!important;margin:0}
${S} .chk i{width:28px;height:28px;border-radius:8px;border:2px solid rgb(170 185 255 / .38);background:transparent;transition:background-color .16s,border-color .16s}
${S} .chk i svg{opacity:0}
${S} .chk.on i{background:var(--dz-teal);border-color:var(--dz-teal);color:${NAVY}}
${S} .chk.on i svg{opacity:1}
/* levels. Low and Normal are navy; High is a flat yellow block; late is yellow running to coral; Urgent is the one coral block */
${S} #view li.row.lvr{--imp:var(--muted)}
${S} #view li.row.lv-Low:not(.done){background:var(--dz-page)!important;box-shadow:inset 0 0 0 1px var(--line)!important}
${S} #view li.row.lv-Low .rt{color:var(--ink2);opacity:1}
${S} li.row .lvt,${S} li.row.rmd .rm-m b.lvt{display:inline-flex;align-items:center;gap:4px;height:20px;padding:0 6px;border-radius:6px;background:var(--surface2);color:var(--ink2)!important;font:600 11px/1 var(--sgf);letter-spacing:0;margin:0}
${S} li.row .lvt .lvb{height:10px}${S} li.row .lvt .lvb i{width:3px}
${S} #view li.row.lv-High:not(.done){background:var(--dz-yellow)!important;color:${NAVY};box-shadow:var(--dz-lift)!important}
${S} #view li.row:not(.done):has(.late){background:var(--dz-b2)!important;color:${NAVY};box-shadow:var(--dz-lift)!important}
${S} #view li.row.lv-Urgent:not(.done){background:var(--dz-hot)!important;color:${NAVY};box-shadow:var(--dz-lift)!important}
${S} #view li.row:is(.lv-High,.lv-Urgent,:has(.late)):not(.done) :is(.rt,.rs){color:${NAVY}}
${S} #view li.row.lv-Urgent:not(.done) .rt{font:700 17px/1.25 var(--dz-disp);letter-spacing:-.01em;color:${NAVY}}
${S} #view li.row:is(.lv-High,.lv-Urgent,:has(.late)):not(.done) .rm-m span{color:#1A2554}
${S} #view li.row:is(.lv-High,.lv-Urgent,:has(.late)):not(.done) :is(.lvt,.rm-m b.lvt){background:rgb(13 20 64 / .14);color:${NAVY}!important}
${S} #view li.row.lv-Urgent:not(.done) :is(.lvt,.rm-m b.lvt){background:${NAVY};color:#FFE7E4!important}
${S} #view li.row:not(.done) .rm-m span.late{height:20px;padding:0 6px;border-radius:6px;background:${NAVY};color:#FFE7E4;font:600 11px/20px var(--sgf)}
${S} #view li.row:is(.lv-High,.lv-Urgent,:has(.late)):not(.done) .chk i{border-color:${NAVY};background:rgb(255 255 255 / .28)}
${S} #view li.row:is(.lv-High,.lv-Urgent,:has(.late)):not(.done) :is(.ico,.rm-b){background:rgb(13 20 64 / .14)!important;color:${NAVY}!important}
${S} #view li.row:is(.lv-High,.lv-Urgent,:has(.late)):not(.done) .meta{background:${NAVY};color:#FFE7E4}
${S} #view li.row .rm-m span.tdy{color:var(--dz-yellow)}
${S} #view li.row:is(.lv-High,.lv-Urgent,:has(.late)):not(.done) .rm-m span.tdy{color:#1A2554}
${S} .ilq{background:var(--surface2)!important;color:var(--ink)!important;border-radius:8px}

/* ---------- habits: blocks you check off; a done habit turns teal ---------- */
${S} .aurora-habits .habits{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
${S} #view .aurora-habits .habit{display:grid;grid-template-columns:minmax(0,1fr) 44px;grid-template-rows:auto auto;align-items:center;column-gap:8px;row-gap:2px;height:76px;padding:12px 8px 12px 16px;border-radius:16px!important;text-align:left;background:var(--surface);color:var(--ink)}
${S} .aurora-habits .habit b{grid-area:1/1;align-self:end;font:600 15px/1.25 var(--sgf);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .aurora-habits .habit small{grid-area:2/1;align-self:start;font:500 12px/1.3 var(--sgf);color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .aurora-habits .habit .hring{grid-area:1/2/3/3;justify-self:center;width:28px;height:28px;border-radius:8px;background:linear-gradient(to top,rgb(69 217 200 / .5) var(--p),transparent 0);box-shadow:inset 0 0 0 2px rgb(170 185 255 / .38);display:grid;place-items:center}
${S} .aurora-habits .habit .hring span{background:none;width:auto;height:auto;display:grid;place-items:center;color:var(--muted)}
${S} .aurora-habits .habit .hring svg{width:14px;height:14px}
${S} #view .aurora-habits .habit.on{background:var(--dz-teal);color:${NAVY};box-shadow:var(--dz-lift)!important}
${S} .aurora-habits .habit.on small{color:#12305A}
${S} .aurora-habits .habit.on .hring{background:${NAVY};box-shadow:none}
${S} .aurora-habits .habit.on .hring span{color:var(--dz-teal)}
${S} #view .aurora-habits .habit.hmore{background:transparent;box-shadow:inset 0 0 0 1px var(--line)!important}
${S} .aurora-habits .habit.hmore .hring{box-shadow:none;background:var(--surface2)}
${S} .aurora-habits .habit.hmore .hring span{color:var(--ink)}
${S} .hsugg .chip{height:44px}

/* ---------- controls ---------- */
${S} .chip{height:44px;padding:0 14px 0 8px;gap:6px;border-radius:12px;background:var(--surface);color:var(--ink);font:600 14px var(--sgf);box-shadow:var(--dz-edge)!important}
${S} .chip .ico{width:28px;height:28px;border-radius:8px;background:transparent!important;color:var(--muted)}
${S} .chip.on,${S} .chip[aria-pressed="true"],${S} .jg-chips .chip[aria-pressed="true"]{background:var(--dz-teal)!important;color:${NAVY}!important;box-shadow:var(--dz-lift)!important}
${S} .chip.on .ico,${S} .chip[aria-pressed="true"] .ico{color:${NAVY}}
${S} #view .card-s .chip:not(.on):not([aria-pressed="true"]),${S} .sheet .chip:not(.on):not([aria-pressed="true"]){background:var(--surface2)}
${S} .pane>.chips{gap:8px;padding-top:0;padding-bottom:4px}
/* a segmented control is a row of words; the chosen one is underlined in teal */
${S} .seg2,${S} #view .card-s .seg2{display:flex;gap:0;padding:0;border-radius:0;background:transparent!important;box-shadow:inset 0 -1px 0 var(--line)!important}
${S} .seg2 button{position:relative;height:44px;border-radius:0;background:transparent!important;color:var(--muted);font:600 14px var(--sgf);box-shadow:none!important}
${S} .seg2 button::after{content:"";position:absolute;left:12px;right:12px;bottom:0;height:3px;border-radius:2px 2px 0 0;background:var(--dz-teal);transform:scaleX(0);transition:transform .2s ${OUT}}
${S} .seg2 button[aria-pressed="true"]{color:var(--ink);background:transparent!important}
${S} .seg2 button[aria-pressed="true"]::after{transform:none}
${S} .primary{height:52px;border-radius:16px;background:var(--dz-teal)!important;color:${NAVY}!important;font:600 16px var(--sgf);box-shadow:var(--dz-lift)}
${S} .primary svg{color:${NAVY}}
${S} .secondary,${S} .sheet .ghost,${S} .sheet [data-introplay]{height:52px;border-radius:16px;background:var(--surface2);color:var(--ink);font:600 15px var(--sgf);box-shadow:none}
${S} .pill{border-radius:12px!important}
${S} input,${S} textarea,${S} .sel-btn{border-radius:12px!important;background:#0A0E29!important;color:var(--ink);border:0!important;box-shadow:inset 0 0 0 1px var(--line)!important;font-family:var(--sgf)}
${S} input:focus,${S} textarea:focus{box-shadow:inset 0 0 0 2px var(--dz-teal)!important;outline:0}
${S} .fld>span{font:500 13px var(--sgf);color:var(--muted);text-transform:none;letter-spacing:0}
${S} input[type="time"],${S} input[type="date"]{font-variant-numeric:tabular-nums}
${S} .qbar{border-radius:16px;background:#0A0E29;box-shadow:inset 0 0 0 1px var(--line)}
${S} .qbar input{background:transparent!important;box-shadow:none!important}
${S} .qbi,${S} .mot .mi{color:var(--dz-teal)}
${S} .qbar button,${S} .jw-in button{min-width:44px;min-height:44px;border-radius:12px;background:var(--dz-teal);color:${NAVY}}
${S} .mot .mi{border-radius:12px;background:var(--surface2)}
${S} .toast{background:#F4F5FF!important;color:${NAVY}!important;border:0;border-radius:12px;font:600 14px var(--sgf);-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:0 1px 2px rgb(0 0 0 / .3),0 14px 30px -10px rgb(0 0 0 / .55)}
${S} .toast.act button{color:#0B5A52}

/* ---------- the detail card each tab opens on: one block, a big figure, small facts under a rule ---------- */
${S} .hero,${S} .hero[class*=" h-"],${S} .journ-hero{background:var(--dz-b1)!important;border-radius:22px;box-shadow:var(--dz-lift);padding:20px}
${S} .pane>.hero{margin-top:16px}
${S} .hero>.a3d,${S} .hero .hart::after{display:none!important}
${S} .hero .cap{font:600 15px/1.3 var(--sgf)!important;color:${NAVY}}
${S} .hero .cap em{font-style:normal;color:inherit}
${S} .hero .big,${S} .hero[class*=" h-"] .big{font:700 64px/1 var(--dz-disp)!important;letter-spacing:-.04em!important;margin:12px 0 8px;color:${NAVY}}
${S} .hero .lead,${S} .lead{font:500 15px/1.35 var(--sgf);max-width:none;color:#1B2A5E}
${S} .hero .lead b{font-weight:600;color:${NAVY}}
${S} .hero-stats{gap:24px;margin-top:16px;padding-top:12px;border-top:1px solid rgb(13 20 64 / .2)}
${S} .hero-stats b{font-size:20px!important}
${S} .hero-stats span,${S} .hero-stats small,${S} .hero-stats>*{font:500 12px/1.3 var(--sgf);color:#1B2A5E}
${S} .hero .hero-actions{gap:8px;margin-top:16px}
${S} .hero .pill{height:48px;font:600 14px var(--sgf)}
${S} .hero .pill.light,${S} .hero[class*=" h-"]:not(.h-today) .pill.light{background:${NAVY}!important;color:#F4F5FF!important}
${S} .hero .pill.light *{color:#F4F5FF!important}
${S} .hero .pill.glassy{background:rgb(13 20 64 / .13)!important;color:${NAVY}!important}
${S} .hero .pill.glassy *{color:${NAVY}!important}
${S} .fdw-d.on{color:${NAVY}!important}
${S} .hero.aurora-calm,${S} .hero.aurora-calm[class*=" h-"]{background:var(--surface)!important;box-shadow:var(--dz-edge);--muted:#AEB6E2;--ink:#F4F5FF;--ink2:#DADDF5;--line:rgb(170 185 255 / .12);--surface2:#212A63;--paper-ink:#F4F5FF;--paper-sub:#AEB6E2;--paper-2:#212A63;--paper-line:rgb(170 185 255 / .12);color:#F4F5FF}
${S} .hero.aurora-calm :is(.cap,.big,.lead b,.hero-stats b){color:#F4F5FF!important}
${S} .hero.aurora-calm :is(.lead,.hero-stats span,.hero-stats small,.hero-stats>*){color:#AEB6E2}
${S} .hero.aurora-calm .hero-stats{border-top-color:var(--line)}
${S} .hero.aurora-calm .pill.light{background:var(--dz-teal)!important;color:${NAVY}!important}
${S} .hero.aurora-calm .pill.light *{color:${NAVY}!important}
${S} .hero.aurora-calm .pill.glassy{background:#212A63!important;color:#F4F5FF!important}
${S} .hero.aurora-calm .pill.glassy *{color:#F4F5FF!important}

/* ---------- deadlines: a row of countdown blocks you swipe through ---------- */
${S} .dls{display:flex;gap:8px;margin:0 -16px;padding:0 16px 4px;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:none}
${S} .dls::-webkit-scrollbar{display:none}
${S} #view .dls .dl{flex:0 0 172px;scroll-snap-align:start;border-radius:16px!important;padding:16px;min-width:0}
${S} .dl .cd-l span{font-size:28px}
${S} .dl-t{font:600 14px/1.3 var(--sgf)}
${S} .dl-s{font:500 12px/1.3 var(--sgf);color:var(--muted)}
${S} .dl-bar{background:rgb(170 185 255 / .14)}
${S} .dl-bar i{background:var(--dz-yellow)!important}
${S} #view .tiles .tile{border-radius:16px!important}
${S} .jbar>i{background:var(--dz-teal)}
${S} .cw-b{background:rgb(170 185 255 / .14)}

/* ---------- tab bar: three glyphs, a raised round +, three glyphs; the chosen one sits on a teal block ---------- */
${S}[data-lay="port"] .dock-in{position:relative;display:block}
${S}[data-lay="port"] .tabs{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr)) 76px repeat(3,minmax(0,1fr));align-items:center;width:100%;height:64px;padding:0 8px;border-radius:22px;background:var(--bar);box-shadow:inset 0 1px 0 rgb(200 210 255 / .12),0 2px 4px rgb(3 6 24 / .4),0 16px 32px rgb(3 6 24 / .6)!important}
${S}[data-lay="port"] #tabs{display:contents}
${S}[data-lay="port"] .tabs [data-tab="today"]{grid-area:1/1}${S}[data-lay="port"] .tabs [data-tab="plan"]{grid-area:1/2}${S}[data-lay="port"] .tabs [data-tab="work"]{grid-area:1/3}
${S}[data-lay="port"] .tabs [data-tab="health"]{grid-area:1/5}${S}[data-lay="port"] .tabs [data-tab="mind"]{grid-area:1/6}${S}[data-lay="port"] .tabs .aurora-set{grid-area:1/7}
${S} #top #setBtn{display:none}
${S} .tabs button,${S} .tabs .aurora-set{position:relative;z-index:1;height:64px;width:auto;border-radius:16px;background:transparent!important;box-shadow:none!important;color:var(--bar-ink);display:grid;place-items:center;transition:color .16s,transform .14s ${OUT}}
${S} .tabs button:active{transform:scale(.9)}
${S} .tabs button svg.i,${S} .tabs .aurora-set svg{width:22px;height:22px}
${S}[data-lay="port"] .tabs button>span:not(.badge){position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
${S} .tabs .aurora-set .badge{position:absolute;left:50%;top:10px;margin-left:6px}
${S} .tabs .aurora-set .badge[hidden]{display:none}
${S} .tabs button.on,${S} .tabs button.under{color:${NAVY}!important;transform:none}
${S} .tabs.lensing button.on:not(.under){color:var(--bar-ink)!important}
${S} .tabs .ind,${S} .tabs .ind.lens{top:0;left:0;height:64px;border-radius:0;background:transparent!important;box-shadow:none!important;transition:none}
${S} .tabs .ind::after{content:"";position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:12px;background:var(--dz-teal);box-shadow:inset 0 1px 0 rgb(255 255 255 / .3)}
${S} .tabs .ind .lmag{display:none}
${S} .fab{background:var(--dz-b1)!important;color:${NAVY};box-shadow:0 0 0 6px var(--dz-page),inset 0 1px 0 rgb(255 255 255 / .4),0 10px 18px rgb(3 6 24 / .6)}
${S}[data-lay="port"] .fab{position:absolute;left:50%;top:-14px;width:60px;height:60px;margin:0 0 0 -30px;border-radius:50%;z-index:2}
${S} .fab svg{stroke:currentColor;width:26px;height:26px}
${S} .fab:active{transform:scale(.92)}

/* ---------- sheets: a coloured header block, then fields and keys on navy ---------- */
${S} .sheet{background:#111740!important;box-shadow:0 -1px 0 rgb(200 210 255 / .1),0 -24px 60px rgb(3 6 24 / .6);border-radius:22px 22px 0 0;padding-top:0}
${S} .sheet .grab{position:absolute;left:50%;top:8px;margin:0 0 0 -20px;z-index:3;background:rgb(170 185 255 / .3)}
${S} .sheet:has(.sh-h) .grab{background:rgb(13 20 64 / .32)}
${S} .sheet #sheetBody{padding-top:24px}
${S} .sheet:has(.sh-h) #sheetBody{padding-top:0}
${S} .sheet .sh-h{position:relative;margin:0 -18px 20px;padding:28px 12px 12px 18px;min-height:88px;align-items:flex-end;background:var(--dz-b1);border-radius:22px 22px 0 0;color:${NAVY}}
${S} .sheet .sh-h h3,${S} .sheet .sh-h h3 *{font:700 24px/1.15 var(--dz-disp)!important;letter-spacing:-.025em;color:${NAVY}!important;font-style:normal}
${S} .sheet .sh-h :is(.cap,small,p){color:#1B2A5E!important}
${S} .sheet .sh-h .x,${S} .sheet .sh-h .ib,${S} .sheet .sh-h button{border-radius:12px;background:${NAVY}!important;color:#F4F5FF!important;box-shadow:none!important}
${S} .wrap .scrim{background:rgb(4 6 22 / .7)}
/* the + sheet: a board of squares for what you add most, then keys by area */
${S} .ad-cap{font:500 13px var(--sgf)!important;color:var(--muted);margin:0 2px 8px}
${S} .ad-top{gap:8px}
${S} .ad-big{border-radius:16px;background:var(--surface);box-shadow:var(--dz-edge);align-items:flex-start;justify-content:space-between;padding:12px;text-align:left}
${S} .ad-big .ad-i{width:36px;height:36px;border-radius:12px;background:var(--surface2);color:var(--dz-teal);box-shadow:none}
${S} .ad-big .ad-l{font:600 15px var(--sgf);color:var(--ink)}
${S} .ad-g{margin-top:20px}
${S} .ad-h{font:500 13px var(--sgf);color:var(--muted);margin:0 2px 8px}
${S} .ad-h i{display:none}
${S} .ad-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
${S} .ad-pill{height:48px;padding:0 12px 0 8px;gap:8px;border-radius:12px;background:var(--surface);box-shadow:var(--dz-edge);font:600 14px var(--sgf);justify-content:flex-start}
${S} .ad-pill .ad-i{width:32px;height:32px;border-radius:8px;background:var(--surface2);color:var(--dz-teal);box-shadow:none}
${S} .ad-big:active,${S} .ad-pill:active{background:var(--surface2)}
/* importance: four keys; the chosen one takes its level's fill */
${S} .lvpick{gap:8px}
${S} .lvpick button{height:60px;border-radius:12px;background:var(--surface);color:var(--muted);box-shadow:var(--dz-edge)}
${S} .lvpick button[aria-pressed="true"]{box-shadow:var(--dz-lift);color:${NAVY}}
${S} .lvpick .sw-Low[aria-pressed="true"]{background:#AEB6E2}
${S} .lvpick .sw-Normal[aria-pressed="true"]{background:var(--dz-teal)}
${S} .lvpick .sw-High[aria-pressed="true"]{background:var(--dz-yellow)}
${S} .lvpick .sw-Urgent[aria-pressed="true"]{background:var(--dz-hot);color:${NAVY}}
${S} .swl .sw-Urgent{background:var(--dz-hot);color:${NAVY}}${S} .swl .sw-High{background:var(--dz-yellow);color:${NAVY}}
${S} .swl .sw-Urgent .lvb i,${S} .swl .sw-High .lvb i{background:${NAVY}}
/* settings and the design list: blocks, not one grouped table */
${S} .sheet .set-grp{margin:20px 2px 8px;font:500 13px var(--sgf);color:var(--muted)}
${S} .sheet .navrow{min-height:60px;margin:0 0 8px;padding:8px 12px;border-radius:16px!important;background:var(--surface);box-shadow:var(--dz-edge)!important}
${S} .sheet .navrow .ico{width:36px;height:36px;border-radius:12px;background:var(--surface2);color:var(--dz-teal)}
${S} .sheet .navrow:active{background:var(--surface2)}
${S} .dzo,${S} .dzr{border-radius:16px;background:var(--surface);box-shadow:var(--dz-edge)}
${S} .dzs{border-radius:12px}
${S} .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--dz-teal)}
${S} .dzc{color:var(--dz-teal)}
${S} #tryNext{border-radius:12px;background:var(--surface2)!important}${S} #tryNext,${S} #tryNext *{color:var(--ink)!important}
/* caffeine: drinks are keys, the time you had it is a chip */
${S} .caf-gh{font:500 13px var(--sgf);color:var(--muted);margin-top:20px}
${S} .caf-l{display:grid;gap:8px;background:transparent;box-shadow:none;border-radius:0}
${S} .caf-l button{border:0!important;border-radius:12px;background:var(--surface);box-shadow:var(--dz-edge);padding-left:12px;padding-right:12px}
${S} .caf-l button[aria-pressed="true"]{background:var(--dz-teal)!important;color:${NAVY};box-shadow:var(--dz-lift)}
${S} .caf-l button[aria-pressed="true"] *{color:${NAVY}!important}
${S} .caf-at input,${S} .caf-er input{width:auto;height:44px;padding:0 12px;border-radius:8px!important;background:var(--dz-yellow)!important;color:${NAVY}!important;font:700 15px var(--dz-disp);box-shadow:none!important;color-scheme:light}
${S} .caf-er{border-radius:12px;background:var(--surface)}
${S} .caf-dd{border-radius:12px;background:var(--surface2)}
${S} .caf-di{border-radius:12px;background:rgb(255 213 74 / .16);color:var(--dz-yellow)}
${S} .caf-rc svg{color:var(--dz-yellow)}
${S} .cg-l{stroke:var(--dz-c1)}${S} .cg-l.hot{stroke:var(--dz-hot)}${S} .cg-wired{fill:var(--dz-hot)}
${S} .cg-dot{fill:var(--dz-c1)}
${S} .cg-m.rdy path{stroke:var(--good)}${S} .cg-m.rdy text{fill:var(--good)}
${S} .cg-m.bed path{stroke:var(--dz-c2)}${S} .cg-m.bed text{fill:var(--dz-c2)}
${S} .cg-z circle{fill:var(--dz-c2)}${S} .cg-z svg path{fill:var(--surface)}
${S} .cg-as{color:var(--dz-c2)}
${S} .a3d svg.f{filter:none}

/* ---------- calendar: the chosen day is a teal block in the week, and every day of the month is a ring ---------- */
${S} .k-class{--c1:var(--dz-k1)}${S} .k-meeting{--c1:var(--dz-k2)}${S} .k-block{--c1:var(--dz-k3)}
${S} .cal-f{gap:8px;margin-top:12px}
${S} .cal-f button{height:44px;border-radius:12px;background:var(--surface);color:var(--muted);font:600 13px var(--sgf);box-shadow:var(--dz-edge)}
${S} .cal-f button[aria-pressed="true"]{color:var(--ink);background:var(--surface2)}
${S} .cal-f button i{border-radius:3px}
${S} .cal-f button i.k-class{background:var(--dz-k1)!important}${S} .cal-f button i.k-meeting{background:var(--dz-k2)!important}${S} .cal-f button i.due{background:var(--dz-yellow)!important}
${S} .wk-nav{border-radius:12px;background:var(--surface2)}
${S} .wk-head{gap:4px}
/* the seven days are always seven equal columns, whether or not the weekend has anything on it */
${S} .wk.card-s{padding-left:6px;padding-right:6px}
${S} .wk-head{gap:2px}
${S} .wk-head:has(>.wd:nth-child(7)){grid-template-columns:24px repeat(7,minmax(0,1fr))!important}
${S} .wk-body{grid-template-columns:24px minmax(0,1fr);gap:2px}
${S} .wk-cols:has(>:nth-child(7)){grid-template-columns:repeat(7,minmax(0,1fr))!important}
${S} .wk-head .wd{min-width:0}
${S} .wk-head .wd{border-radius:12px;background:transparent!important;box-shadow:none!important;color:var(--ink)}
${S} .wk-head .wd span{color:var(--muted);opacity:1}
${S} .wk-head .wd b.num{font-size:16px;color:inherit;background:none;box-shadow:none}
${S} .wk-head .wd.today{box-shadow:inset 0 0 0 2px var(--dz-teal)!important}
${S} .wk-head .wd.on,${S} .wk-head .wd.on.today{background:var(--dz-teal)!important;color:${NAVY};box-shadow:var(--dz-lift)!important}
${S} .wk-head .wd.on span{color:#12305A;opacity:1}
${S} .wk-head .wd i.has{background:var(--dz-yellow);color:${NAVY}}
${S} .wk-head .wd.on i.has{background:${NAVY};color:#F4F5FF}
${S} .wk .blk small{color:var(--ink2)}
${S} #view .wk .blk small{color:var(--ink)}
${S} .nowline,${S} .nowline::before{background:var(--dz-hot)}
${S} .mgrid{gap:2px}
${S} .mgrid .mc{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;width:100%;min-width:0;min-height:52px;padding:4px 0 0;gap:4px;background:transparent!important;box-shadow:none!important;aspect-ratio:auto}
${S} .mgrid .mc .dots{justify-content:center}
${S} .mgrid .mc b.num{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-size:14px;box-shadow:inset 0 0 0 2px rgb(170 185 255 / .16);color:var(--ink)}
${S} .mgrid .mc:has(.dots i) b.num{box-shadow:inset 0 0 0 2px var(--dz-teal)}
${S} .mgrid .mc:has(.dots i.due) b.num{box-shadow:inset 0 0 0 2px var(--dz-yellow)}
${S} .mgrid .mc.today b.num{background:var(--dz-teal);color:${NAVY};box-shadow:none}
${S} .mgrid .mc.on b.num{background:var(--ink);color:var(--bg);box-shadow:none}
${S} .mgrid .mc.on.today b.num{background:var(--dz-teal);color:${NAVY};box-shadow:0 0 0 2px var(--surface),0 0 0 4px var(--dz-teal)}
${S} .mgrid .mc .dots i{width:4px;height:4px}
${S} .hicog button[aria-pressed="true"]{color:${NAVY}}
${S} .folder.on,${S} #view .folder.on,${S} #view .folder.card-s.on{background:var(--dz-teal)!important;color:${NAVY}!important}
${S} #view .folder.on b,${S} #view .folder.on .cap,${S} #view .folder.on span{color:${NAVY}!important}
${S} #view .folder.on .ico{background:rgb(13 20 64 / .16)!important;color:${NAVY}!important}

/* ---------- opening: the board is laid, three blocks are dealt onto it, the first is checked, the board lifts away ---------- */
${S} .aurora-xs{position:absolute;inset:0;background:#0C1130;will-change:transform,opacity}
${S} .aurora-xq{position:absolute;border-radius:16px;background:#131A46;opacity:0}
${S} .aurora-xb{position:absolute;border-radius:16px;opacity:0;box-shadow:inset 0 1px 0 rgb(255 255 255 / .3),0 14px 22px -14px rgb(3 6 24 / .9)}
${S} .aurora-xb.a{background:linear-gradient(135deg,#45D9C8 0%,#EFE25C 100%)}
${S} .aurora-xb.b{background:linear-gradient(135deg,#FFD54A 0%,#FF8A7E 100%)}
${S} .aurora-xb.c{background:#212A63}
${S} .aurora-xb u{position:absolute;left:16px;top:50%;margin-top:-12px;width:46%;height:8px;border-radius:4px;background:rgb(13 20 64 / .7)}
${S} .aurora-xb s{position:absolute;left:16px;top:50%;margin-top:4px;width:26%;height:6px;border-radius:3px;background:rgb(13 20 64 / .35)}
${S} .aurora-xb.c u{background:rgb(244 245 255 / .7)}${S} .aurora-xb.c s{background:rgb(244 245 255 / .3)}
${S} .aurora-xb::after{content:"";position:absolute;right:16px;top:50%;width:26px;height:26px;margin-top:-13px;border-radius:8px;box-shadow:inset 0 0 0 2px ${NAVY}}
${S} .aurora-xb.c::after{box-shadow:inset 0 0 0 2px rgb(170 185 255 / .4)}
${S} .aurora-xb em{position:absolute;right:16px;top:50%;width:26px;height:26px;margin-top:-13px;border-radius:8px;background:${NAVY};opacity:0}
${S} .aurora-xb:not(.a) em{display:none}
@media (prefers-reduced-motion:reduce){${S} *{transition-duration:.01ms!important}}
${S}[data-motion="off"] *{transition-duration:.01ms!important}
</style>`);}
