/* design: sandstone
   Black panels standing on warm sand. Each screen opens on one panel: the headline set over a tall stone slab, two stacked
   control cards beside it, and a strip of round controls along its foot. Everything arrives by rising from its base. */
{
const S=dzSel('sandstone'),ID='sandstone';
const OUT='cubic-bezier(.2,.8,.2,1)';
const still=()=>{try{return noMotion()||document.documentElement.dataset.motion==='off'||matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){return false}};
const mk=(tag,cls,html)=>{const n=document.createElement(tag);n.className=cls;if(html!=null)n.innerHTML=html;return n};
const icon=(k)=>{try{return ic(k)}catch(e){return''}};
const A=(n,k,o)=>{try{return n&&n.animate(k,o)}catch(e){return null}};
/* numbers count up to their value instead of appearing: only plain figures, and the final text is always restored */
const count=(n,delay)=>{if(!n||n.dataset.sandstoneC)return;const t=[...n.childNodes].find(c=>c.nodeType===3&&c.textContent.trim());if(!t)return;
  const raw=t.textContent,m=raw.trim().match(/^(\$?)(\d[\d,]*)(\.\d+)?$/);if(!m)return;const end=parseFloat((m[2]+(m[3]||'')).replace(/,/g,''));if(!(end>0)||end>99999)return;
  const dec=m[3]?m[3].length-1:0,comma=m[2].includes(','),fmt=v=>m[1]+(comma?Math.round(v).toLocaleString('en-US'):v.toFixed(dec));
  n.dataset.sandstoneC='1';const t0=performance.now()+(delay||0),D=420;t.textContent=fmt(0);
  const step=now=>{const p=Math.min(1,Math.max(0,(now-t0)/D)),e=1-Math.pow(1-p,3);if(p<1&&n.isConnected){t.textContent=fmt(end*e);requestAnimationFrame(step)}else{t.textContent=raw;delete n.dataset.sandstoneC}};
  requestAnimationFrame(step);setTimeout(()=>{if(n.dataset.sandstoneC){t.textContent=raw;delete n.dataset.sandstoneC}},(delay||0)+D+400)};
/* everything arrives the same way: it rises from its base and settles, no overshoot */
const rise=(n,delay,dist,dur)=>A(n,[{opacity:0,transform:`translateY(${dist||28}px)`},{opacity:1,transform:'none'}],{duration:dur||360,delay:delay||0,easing:OUT,fill:'backwards'});
let _mi=null;
DESIGNS.sandstone={name:'Sandstone',note:'Charcoal panels on a brown-black page, a taupe slab on every screen',chrome:'#120F0C',sw:['#120F0C','#1E1A16','#F26B2A','#F4EEE4'],
  scene(k){return dzScene(k,'')},
  enter(){
    /* the tab disc slides on a rail with no overshoot */
    if(!_mi&&typeof moveInd==='function'){_mi=moveInd;moveInd=function(instant){if(!dzIs(ID))return _mi.apply(this,arguments);
      const ind=document.getElementById('ind'),from=ind&&ind.dataset.x!==undefined?Number(ind.dataset.x):null;const r=_mi.call(this,true);
      try{const to=Number(ind.dataset.x);if(!instant&&!still()&&from!=null&&from!==to&&ind.dataset.y===undefined)ind.animate([{transform:`translateX(${from}px)`},{transform:`translateX(${to}px)`}],{duration:300,easing:OUT})}catch(e){}
      return r}}
    try{moveInd(true)}catch(e){}
  },
  leave(){
    if(_mi){moveInd=_mi;_mi=null}
    try{const ind=document.getElementById('ind');ind&&ind.getAnimations().forEach(a=>a.cancel())}catch(e){}
  },
  pane(k,el){
    const q=s=>el.querySelector(s),scene=q(':scope>.sgscene');if(!scene||q(':scope>.sandstone-hp'))return;
    const hp=mk('div','sandstone-hp');hp.dataset.k=k;(q(':scope>.sgcap')||scene).after(hp);
    if(k==='today'){const bento=q(':scope>.sgbento');if(!bento)return;
      const big=bento.querySelector('.sgt.big'),kc=bento.querySelector('.sgt.kc'),pr=bento.querySelector('.sgt.pr'),nx=bento.querySelector('.sgt.nx'),acts=bento.querySelector('.sgacts');
      const small=[...bento.querySelectorAll('.sgt.s')],due=small.find(n=>n.dataset.goto==='work:task'),chart=bento.querySelector('.sgwk');
      /* the stage: two control cards stacked on the left, the slab on the right */
      const stage=mk('div','sandstone-stage'),col=mk('div','sandstone-col');
      [[kc,'food'],[pr,'workout']].forEach(([n,i])=>{if(!n)return;n.insertAdjacentHTML('afterbegin',`<span class="sandstone-ci" aria-hidden="true">${icon(i)}</span>`);col.appendChild(n)});
      stage.appendChild(col);if(big){big.classList.add('sandstone-mono');stage.appendChild(big)}hp.appendChild(stage);
      /* the strip: every quick add as a round control, the white one at the end opens the full list */
      const strip=mk('div','sandstone-strip'),rail=mk('div','sandstone-rail');rail.setAttribute('role','group');rail.setAttribute('aria-label','Quick add');
      const chips=q(':scope>.chips');if(chips)[...chips.querySelectorAll('.chip[data-add]')].forEach(c=>{c.setAttribute('aria-label','Add '+c.textContent.trim().toLowerCase());rail.appendChild(c)});
      strip.appendChild(rail);
      if(acts){const jv=acts.querySelector('[data-jarvis]'),f2=acts.querySelector('#fab2');if(jv){jv.classList.add('sandstone-rb');rail.prepend(jv)}if(f2){f2.classList.add('sandstone-wb');f2.setAttribute('aria-label','Add anything');strip.appendChild(f2)}}
      hp.appendChild(strip);
      /* this week: one row with a figure, then the bars, today's in orange with its own label */
      const wk=mk('section','sandstone-wk');
      if(due){due.classList.add('sandstone-row');wk.appendChild(due)}
      if(chart){const bars=[...chart.querySelectorAll('.d .bar')],hs=bars.map(b=>parseFloat(b.style.height)||0),mx=Math.max(1,...hs);
        bars.forEach((b,i)=>{const h=Math.round(12+92*hs[i]/mx);b.style.setProperty('--ssh',h+'px');if(b.parentNode.classList.contains('on')&&!b.querySelector('em')){b.insertAdjacentHTML('beforeend','<em>Today</em>');if(h<60)b.classList.add('sandstone-short')}});wk.appendChild(chart)}
      if(nx){nx.classList.add('sandstone-row');wk.appendChild(nx)}
      const trio=mk('div','sandstone-trio');small.filter(n=>n!==due).forEach(n=>trio.appendChild(n));
      const anchor=q(':scope>.banner')||hp;anchor.after(wk);wk.after(trio);
      bento.classList.add('sandstone-empty');
    }else if(k==='plan'){const sec=q(':scope>section.sec');if(!sec)return;
      const ctl=sec.querySelector('.cal-ctl'),f=sec.querySelector('.cal-f'),add=sec.querySelector('.sec-h .link');
      const d=new Date(),stage=mk('div','sandstone-stage'),col=mk('div','sandstone-col');
      if(f){f.classList.add('sandstone-sw');col.appendChild(f)}
      const mono=mk('div','sandstone-mono sandstone-date',`<span class="l">${esc(d.toLocaleDateString('en-US',{weekday:'long'}))}</span><span class="n">${d.getDate()}</span><span class="v">${esc(d.toLocaleDateString('en-US',{month:'long',year:'numeric'}))}</span>`);
      stage.appendChild(col);stage.appendChild(mono);hp.appendChild(stage);
      if(add){add.classList.add('sandstone-wide');col.appendChild(add)}
      if(ctl){ctl.classList.add('sandstone-strip','sandstone-seg');hp.appendChild(ctl)}
      sec.classList.add('sandstone-cal');
    }else{const hero=q(':scope>.hero:not(.sgoff)'),chips=q(':scope>.chips');
      if(hero)hp.appendChild(hero);
      if(chips&&!hero){chips.classList.add('sandstone-tabs','sandstone-vt');const d=new Date(),stage=mk('div','sandstone-stage'),
        mono=mk('div','sandstone-mono sandstone-date',`<span class="l">${esc(d.toLocaleDateString('en-US',{weekday:'long'}))}</span><span class="n">${d.getDate()}</span><span class="v">${esc(d.toLocaleDateString('en-US',{month:'long',year:'numeric'}))}</span>`);
        stage.appendChild(chips);stage.appendChild(mono);hp.appendChild(stage)}
      else if(chips){chips.classList.add('sandstone-tabs');hp.appendChild(chips)}
      if(!hero)hp.classList.add('sandstone-bare');
    }
  },
  sheet(el){if(still())return;
    /* every sheet is a panel that rises; its rows follow from the same base */
    try{const body=el.querySelector('#sheetBody');if(!body)return;const kids=[...body.children].slice(0,9);
      if(el.dataset.sandstoneOpen!=='1'){el.getAnimations().forEach(a=>{try{a.cancel()}catch(e){}});el.style.opacity='';el.style.transform='';
        const bottom=el.classList.contains('m-bottom');
        A(el,bottom?[{transform:'translateY(calc(100% + 24px))'},{transform:'none'}]:[{opacity:0,transform:'translateY(36px)'},{opacity:1,transform:'none'}],{duration:bottom?400:320,easing:OUT});
        kids.forEach((n,i)=>rise(n,120+i*32,18,320));el.dataset.sandstoneOpen='1';
        const w=document.getElementById('wrap'),mo=new MutationObserver(()=>{if(w.hidden||!w.classList.contains('open')&&w.classList.contains('closing')){delete el.dataset.sandstoneOpen;mo.disconnect()}});mo.observe(w,{attributes:true,attributeFilter:['hidden','class']})}
      else kids.forEach((n,i)=>rise(n,i*24,12,260))}catch(e){}
  },
  arrive(v,from,delay,light){const d0=delay||0,hp=v.querySelector(':scope>.sandstone-hp');
    v.querySelectorAll('.sgh .sgl>i').forEach((n,i)=>A(n,[{transform:'translateY(105%)'},{transform:'none'}],{duration:420,delay:d0+i*60,easing:OUT,fill:'backwards'}));
    rise(v.querySelector('.sgpill'),d0+160,16,320);
    if(hp){const mono=hp.querySelector('.sandstone-mono,.hero');A(mono,[{opacity:0,transform:'translateY(72px)'},{opacity:1,transform:'none'}],{duration:450,delay:d0+40,easing:OUT,fill:'backwards'});
      [...hp.querySelectorAll('.sandstone-col>*')].forEach((n,i)=>rise(n,d0+140+i*60,24,360));
      hp.querySelectorAll('.sandstone-strip,.sandstone-tabs').forEach(n=>rise(n,d0+240,20,360));
      hp.querySelectorAll('.sandstone-mono .n,.hero .big,.sgt .n').forEach(n=>count(n,d0+160))}
    [...v.children].filter(n=>n!==hp&&!n.matches('.sgscene,.sgcap')&&n.offsetHeight&&n.getBoundingClientRect().top<innerHeight).slice(0,light?3:4).forEach((n,i)=>rise(n,d0+260+i*50,32,380));
    v.querySelectorAll('.sandstone-wk .sgwk .bar').forEach((b,i)=>A(b,[{transform:'scaleY(.08)'},{transform:'none'}],{duration:400,delay:d0+380+i*30,easing:OUT,fill:'backwards'}));
    v.querySelectorAll('.sgbar i').forEach(b=>A(b,[{transform:'scaleX(0)'},{transform:'none'}],{duration:420,delay:d0+300,easing:OUT,fill:'backwards'}));
    return true},
  intro(el,api){
    if(still()){el.innerHTML=`<div class="sandstone-xbg"></div>`;api.reveal(0);api.A(el,[{opacity:1},{opacity:0}],{duration:300,fill:'both'});return 320}
    /* sand, then the panel comes down over it and the slab rises out of the floor to where the real one stands */
    const m=document.querySelector('#view .sandstone-mono,#view .sandstone-hp>.hero'),hp=document.querySelector('#view .sandstone-hp'),hd=document.querySelector('#view .sgh');
    const r=m&&m.getBoundingClientRect(),ok=r&&r.width>80&&r.top>40&&r.top<api.H*.6,R=ok?r:{left:api.W-190,top:146,width:174,height:312};
    const pr=hp&&hp.getBoundingClientRect(),pb=pr&&pr.bottom>200&&pr.bottom<api.H?pr.bottom:Math.min(api.H-120,560);
    const hr=hd&&hd.getBoundingClientRect(),lines=hd?[...hd.querySelectorAll('.sgl>i')].map(n=>n.textContent):[];
    el.innerHTML=`<div class="sandstone-xbg"></div><div class="sandstone-xp" style="height:${pb}px"></div><div class="sandstone-xm" style="left:${R.left}px;top:${R.top}px;width:${R.width}px;height:${R.height}px"></div>`
      +(hr&&hr.height?`<div class="sandstone-xh sgh" style="left:${hr.left}px;top:${hr.top}px;width:${hr.width}px">${lines.map((t,i)=>`<span class="sgl${i?' sg2':''}"><i>${esc(t)}</i></span>`).join('')}</div>`:'');
    api.A(el.querySelector('.sandstone-xp'),[{transform:'translateY(-102%)'},{transform:'none'}],{duration:520,delay:80,easing:OUT,fill:'both'});
    api.A(el.querySelector('.sandstone-xm'),[{transform:`translateY(${api.H-R.top+20}px)`},{transform:'none'}],{duration:720,delay:420,easing:'cubic-bezier(.16,.84,.24,1)',fill:'both'});
    el.querySelectorAll('.sandstone-xh .sgl>i').forEach((n,i)=>api.A(n,[{transform:'translateY(105%)'},{transform:'none'}],{duration:460,delay:760+i*80,easing:OUT,fill:'both'}));
    api.reveal(1240);api.A(el,[{opacity:1},{opacity:0}],{duration:300,delay:1380,easing:'ease-out',fill:'both'});return 1700}
};
const CSS=`
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600&display=swap');
§{
  --sand:#120F0C; --sand2:#1A1612; --sand-ink:#16130F;
  --bg:#1E1A16; --surface:#28231E; --surface2:#332D27; --ss3:#433B33; --line:rgb(242 235 223 / .09); --ink:#F2EBDF; --ink2:#DCD3C5; --muted:#A99F90;
  --white:#F4EEE4; --white-ink:#14110E;
  --accent:#F26B2A; --accent-ink:#14110E;
  --paper:#F4EEE4; --paper-ink:#14110E; --paper-sub:#4C453B; --paper-2:#E2D9CB; --paper-line:rgb(20 17 14 / .14);
  --ptile:#28231E; --ptile-ink:#F2EBDF; --ptile-sub:#A99F90;
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --bar:#28231E; --bar-ink:#A99F90; --late:#F26B2A; --soon:#DCD3C5; --good:#B9D3A8;
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:#28231E; --pf2:#28231E; --pin:#332D27; --pin2:#332D27; --pedge:transparent; --pedge2:transparent;
  --sh0:#120F0C; --sh1:#120F0C; --sh2:#120F0C; --sh3:#120F0C;
  --sgf:'Outfit',-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text',system-ui,'Segoe UI',Roboto,sans-serif;
  --serif:var(--sgf); --ui:var(--sgf); --mono:var(--sgf); --dot:var(--sgf);
  --ss-out:${OUT};
  --ss-ring:inset 0 0 0 1px rgb(242 235 223 / .08);
  --ss-card:inset 0 1px 0 rgb(242 235 223 / .07),inset 0 0 0 1px rgb(242 235 223 / .045);
  --ss-lift:inset 0 1px 0 rgb(255 255 255 / .5),0 1px 2px rgb(0 0 0 / .35),0 8px 16px -8px rgb(0 0 0 / .55);
  --ss-float:inset 0 1px 0 rgb(242 235 223 / .1),inset 0 0 0 1px rgb(242 235 223 / .06),0 1px 2px rgb(0 0 0 / .3),0 12px 24px -8px rgb(0 0 0 / .45),0 28px 48px -24px rgb(0 0 0 / .5);
  --ss-stone:radial-gradient(rgb(0 0 0 / .32) .8px,transparent 1.25px) 0 0/5px 5px,linear-gradient(180deg,#A39682 0%,#7C705F 32%,#4A4238 74%,#2E2923 100%);
  color-scheme:dark;
}
/* ---------- the ground: sand, with black panels standing on it ---------- */
§,§ body{background:var(--sand)!important}
§ body::before{background:var(--sand)}
§ #boot0,§ #splashBg{background:var(--sand)!important}
§ body{font-weight:400;letter-spacing:0}
§ body,§ body *:not(svg):not(svg *){font-variant-numeric:tabular-nums}
§ ::selection{background:var(--accent);color:var(--accent-ink)}
§ :focus-visible{outline:2px solid var(--white);outline-offset:2px}

/* ---------- type: 300 for display, 400 to read, 600 to mark ---------- */
§ .sgl>i,§ .sghd .sgl>i{font:300 clamp(40px,11.4vw,46px)/1.06 var(--sgf)!important;letter-spacing:-.02em!important;color:var(--ink);text-shadow:none}
§ .sghd .sgl.sg2>i{font-weight:600!important;color:var(--ink)}
§ h2{font:600 17px/1.25 var(--sgf)!important;letter-spacing:-.005em!important;color:var(--ink)}
§ h2 em{font-weight:600}
§ h3{font:300 30px/1.1 var(--sgf)!important;letter-spacing:-.02em!important}
§ h3 em{font-weight:600}
§ .card h4,§ h4{font:600 16px/1.25 var(--sgf);letter-spacing:0}
§ :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.sgt .n,.dl .cd-l span,.dl .cd-l small){font-weight:400!important;letter-spacing:-.02em!important}
§ .cap,§ #view .cap,§ .sheet .cap,§ .rs,§ .hint,§ small{font-weight:400;letter-spacing:0}
§ .rt,§ .dl-t,§ ul.rml>li.rmd .rt,§ .habit b,§ .mot b,§ .sheet .navrow .t,§ .dzn b,§ .dzo b,§ .caf-ln b,§ .caf-dn b{font-weight:400;letter-spacing:0}
§ .primary,§ .secondary,§ .pill,§ .link,§ .chip,§ .seg2 button,§ .ad-big,§ .ad-pill,§ .sheet .ghost,§ .cal-f button{font-weight:600;letter-spacing:0}
§ p.small,§ .small{font-size:13.5px;line-height:1.45;color:var(--muted)}

/* ---------- top bar: ringed round buttons, a white disc for you ---------- */
§ #top .ib,§:not(.sg-over) #top .ib{background:transparent!important;color:var(--ink);box-shadow:inset 0 0 0 1px rgb(242 235 223 / .2)!important}
§ #top .ib:active{background:var(--surface2)!important}
§ .av,§:not(.sg-over) #top .av{background:var(--white);color:var(--white-ink);font-weight:600;box-shadow:var(--ss-lift)}
§ #top .hello h1,§ #top .hello h1 em,§:not(.sg-over) #top .hello h1,§:not(.sg-over) #top .hello h1 em{color:var(--ink)!important;font-weight:600!important}
§ #top .hello .cap,§ #top .hello h1 .hl1,§:not(.sg-over) #top .hello .cap,§:not(.sg-over) #top .hello h1 .hl1{color:var(--muted)!important;font-weight:400!important}
§ .badge{background:var(--accent);color:var(--accent-ink);font-weight:600;box-shadow:0 0 0 3px var(--bg)!important}
§.sg-over .top{background:var(--bg)!important;border-radius:0 0 22px 22px;box-shadow:0 1px 0 rgb(242 235 223 / .06),0 12px 24px -12px rgb(0 0 0 / .5)}

/* ---------- the opening panel: headline over the slab, two cards beside it, a strip at its foot ---------- */
§ .sgscene.dz,§ .sgscene{background:transparent!important;height:calc(var(--tb,62px) + 82px)!important;z-index:2;pointer-events:none;border-radius:0!important;overflow:visible;contain:none}
§ .sgscene[data-k="today"]{height:calc(var(--tb,62px) + 182px)!important}
§ .sghd{top:calc(var(--tb,62px) + 14px);left:16px;right:16px}
§ .sgcap{display:none!important}
§ .sgpill{pointer-events:auto;margin-top:16px;height:44px;min-height:44px;padding:0 16px 0 6px;gap:10px;background:var(--surface2);color:var(--ink);font:400 14px var(--sgf);box-shadow:var(--ss-card);-webkit-backdrop-filter:none;backdrop-filter:none;transition:transform .14s var(--ss-out)}
§ .sgpill:active{transform:scale(.96)}
§ .sgpill b{min-width:32px;height:32px;background:var(--accent);color:var(--accent-ink);font:600 14px var(--sgf)}
§ #view .sandstone-hp{position:relative;z-index:1!important;margin:0 -16px;padding:0 16px 16px;display:grid;gap:12px}
§ #view .sandstone-hp::before{content:"";position:absolute;left:0;right:0;top:-420px;bottom:0;background:var(--bg);border-radius:0 0 28px 28px;z-index:-1}
§ #view .sandstone-stage{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:stretch}
§ #view .sandstone-col{display:grid;gap:12px;align-content:stretch;min-width:0}
§ #view .sandstone-mono{position:relative;margin-top:-96px;min-height:308px;height:auto!important;border-radius:28px!important;background:var(--ss-stone)!important;color:var(--ink)!important;padding:16px!important;overflow:hidden;display:flex!important;flex-direction:column;justify-content:flex-end;text-align:left;
  box-shadow:inset 0 1px 0 rgb(255 255 255 / .22),inset 0 0 0 1px rgb(255 255 255 / .06),0 24px 32px -24px rgb(0 0 0 / .9)!important;--muted:#CFC6B8;--ink:#F2EBDF;--paper-sub:#CFC6B8;--paper-ink:#F2EBDF;transition:transform .14s var(--ss-out)}
§ #view .sandstone-hp:not([data-k="today"]) .sandstone-mono{margin-top:-72px;min-height:260px}
§ button.sandstone-mono:active{transform:scale(.98)}
§ #view .sandstone-mono .sgin{position:static!important;height:auto!important;display:flex;flex-direction:column;justify-content:flex-end;height:auto;gap:2px;min-width:0}
§ #view .sandstone-mono .n{order:1;display:block;font:300 64px/1 var(--sgf)!important;letter-spacing:-.03em!important;margin:0;color:var(--ink)}
§ #view .sandstone-mono .l{order:2;display:block;font:600 15px/1.3 var(--sgf)!important;color:var(--ink)!important;margin-top:4px}
§ #view .sandstone-mono .v{order:3;display:block;font:400 13px/1.35 var(--sgf)!important;color:#CFC6B8!important;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
§ #view .sandstone-mono .v small{font:400 13px var(--sgf);color:inherit;margin-right:4px}
/* control cards */
§ #view .sandstone-col .sgt{height:auto!important;min-height:100px;border-radius:22px!important;background:var(--surface)!important;color:var(--ink)!important;padding:12px 14px 14px!important;display:grid!important;grid-template-columns:36px minmax(0,1fr);grid-template-rows:36px auto auto;column-gap:10px;row-gap:0;align-items:center;box-shadow:var(--ss-card)!important;transition:transform .14s var(--ss-out),background-color .14s}
§ #view .sandstone-col .sgt:active,§ #view .sandstone-trio .sgt:active{transform:scale(.97);background:var(--surface2)!important}
§ #view .sandstone-ci{grid-area:1/1;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:var(--surface2);color:var(--ink2);box-shadow:var(--ss-ring)}
§ #view .sandstone-ci svg{width:18px;height:18px}
§ #view .sandstone-col .sgt .l{grid-area:1/2;font:400 13px/1.2 var(--sgf)!important;color:var(--muted)!important;white-space:normal}
§ #view .sandstone-col .sgt .n{grid-area:2/1/3/3;font:400 28px/1 var(--sgf)!important;margin-top:12px;color:var(--ink)}
§ #view .sandstone-col .sgt .n small{font:400 13px var(--sgf);color:var(--muted)}
§ #view .sandstone-col .sgt .sgbar{grid-area:3/1/4/3;margin-top:10px;height:4px;border-radius:999px;background:var(--ss3)!important;overflow:hidden;width:100%}
§ #view .sandstone-col .sgt .sgbar i{background:var(--ink2)!important;border-radius:999px;transform-origin:left}
/* the strip of round controls */
§ #view .sandstone-strip{display:flex;align-items:center;gap:8px;min-height:64px;padding:8px;border-radius:999px;background:var(--surface);box-shadow:var(--ss-card);min-width:0}
§ #view .sandstone-rail{flex:1;min-width:0;display:flex;gap:8px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;border-radius:999px;scroll-snap-type:x proximity;-webkit-mask:linear-gradient(90deg,#000 calc(100% - 24px),transparent);mask:linear-gradient(90deg,#000 calc(100% - 24px),transparent);padding-right:16px}
§ #view .sandstone-rail::-webkit-scrollbar{display:none}
§ #view .sandstone-rail>*{flex:none;width:48px!important;height:48px!important;min-width:48px;padding:0!important;border-radius:50%!important;background:var(--surface2)!important;color:var(--ink)!important;box-shadow:var(--ss-ring)!important;display:grid!important;place-items:center;font-size:0!important;gap:0;scroll-snap-align:start;transition:transform .14s var(--ss-out),background-color .14s}
§ #view .sandstone-rail>*:active{transform:scale(.9);background:var(--ss3)!important}
§ #view .sandstone-rail .chip .ico{margin:0!important;width:auto!important;height:auto!important;background:none!important;color:inherit!important;box-shadow:none!important;display:grid}
§ #view .sandstone-rail svg{width:20px!important;height:20px!important}
§ #view .sandstone-strip .sandstone-wb{flex:none;width:48px!important;height:48px!important;padding:0!important;border-radius:50%!important;background:var(--white)!important;color:var(--white-ink)!important;box-shadow:var(--ss-lift)!important;display:grid!important;place-items:center;font-size:0!important;gap:0;transition:transform .14s var(--ss-out)}
§ #view .sandstone-wb svg{width:22px!important;height:22px!important;stroke-width:2.2}
§ #view .sandstone-wb:active{transform:scale(.9)}
§ #view .sandstone-empty,§ .sgbento.sandstone-empty{display:none!important}
§ #view .sandstone-stage .sgt,§ #view .sandstone-wk .sgt,§ #view .sandstone-trio .sgt{grid-column:auto!important;grid-row:auto!important;margin:0}
§ #view .sandstone-stage>.sandstone-mono{margin-top:-120px;display:flex!important}
§ #view .sandstone-hp:not([data-k="today"]) .sandstone-stage>.sandstone-mono{margin-top:-72px}
/* Today's headline runs two lines wide: the slab starts under it, not behind it */
§ #view .sandstone-hp[data-k="today"] .sandstone-stage>.sandstone-mono{margin-top:-58px}
§ .sheet .sel-btn,§ .sheet .sel-btn *{font-weight:400}
/* a page with no figure of its own: the sub-tabs stack beside the date slab */
§ #view .sandstone-tabs.sandstone-vt{flex-direction:column;align-items:stretch;gap:4px;border-radius:28px;overflow:visible;padding:8px!important}
§ #view .sandstone-tabs.sandstone-vt .chip{width:100%;justify-content:flex-start;height:52px}
§ #view .sandstone-bare .sandstone-stage{align-items:stretch}
§ .banner[hidden]{display:none!important}

/* ---------- panels ---------- */
§ #view .pane>:is(section.sec,.sandstone-wk,.banner,.mot,.folders),§ #view #dayPane>section.sec{background:var(--bg)!important;border-radius:28px!important;margin:8px -8px 0!important;padding:20px 16px 16px!important;box-shadow:none!important}
§ #view .pane>.sandstone-hp+*{margin-top:8px!important}
§ #view #dayPane{margin:0}
§ .sec-h{min-height:28px;margin-bottom:12px;align-items:center}
§ .sec-h .cap{font:400 13px var(--sgf);color:var(--muted)}
§ .link{height:44px;min-height:44px;padding:0 14px;border-radius:999px;background:transparent!important;color:var(--ink);box-shadow:inset 0 0 0 1px rgb(242 235 223 / .2)!important;font:600 13.5px var(--sgf);transition:transform .14s var(--ss-out),background-color .14s}
§ .link:active{transform:scale(.95);background:var(--surface2)!important}
§ .sec-h .link{margin:-8px 0}
/* inside a panel the panel is the container: lists lose their own box */
§ #view .sec>:is(ul.list,.list.card-s,ul.list.rml){background:transparent!important;box-shadow:none!important;border-radius:0!important;padding:0!important;margin:0 -4px}
§ #view :is(.card-s,.tile,.habit,.stat,.hstat,.gcard,.dl,.empty,.wcard,.heat,.tcard){background:var(--surface)!important;box-shadow:var(--ss-card)!important;border-radius:22px!important}
§ #view .card-s :is(.card-s,.habit,.tile,.stat,.ts-tile,.hstat,.tchip,.empty,.tcard,.link,.dl){background:var(--surface2)!important;box-shadow:var(--ss-ring)!important;border-radius:16px!important}
§ #view .sec>.card-s.rvcard,§ #view .sec>.card-s.rv-rhythm,§ #view .sec>.card-s.caf2,§ #view .sec>.card-s.cw,§ #view .sec>.card-s.jprog,§ #view .sec>.card-s.jstreak,§ #view .sec>.card-s.jgym,§ #view .sec>.card-s.jweeks,§ #view .sec>.card-s.jwaist,§ #view .sec>.wcard,§ #view .sec>.heat,§ #view .sec>.card-s.fcard{background:transparent!important;box-shadow:none!important;padding:0!important;border-radius:0!important}
§ .empty{color:var(--muted)}
§ .banner{display:flex;align-items:center;gap:12px;color:var(--ink2);font:400 13.5px/1.4 var(--sgf)}
§ .banner>svg{color:var(--accent);flex:none}
§ .banner button{background:transparent!important;color:var(--ink);box-shadow:inset 0 0 0 1px rgb(242 235 223 / .2);height:44px;font-weight:600}
§ .banner button.bkx{width:44px;padding:0}
§ #view .pane>.mot{display:flex;align-items:center;gap:12px;padding:12px 16px!important;min-height:68px;text-align:left;transition:transform .14s var(--ss-out)}
§ #view .pane>.mot:active{transform:scale(.98)}
§ .mot .mi{width:44px;height:44px;border-radius:50%;background:var(--white);color:var(--white-ink);box-shadow:var(--ss-lift);flex:none}
§ .mot b{font:600 15px/1.3 var(--sgf);color:var(--ink)}§ .mot small{font:400 13px var(--sgf);color:var(--muted)}

/* this week: a row with a figure, then bars; today's is the orange one and carries its label */
§ #view .sandstone-wk{display:grid;gap:4px;padding:12px 16px 12px!important}
§ #view .sandstone-wk .sandstone-row{height:auto!important;min-height:60px;width:100%;display:grid!important;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;column-gap:12px;padding:8px 0!important;background:transparent!important;box-shadow:none!important;border-radius:0!important;color:var(--ink);text-align:left;overflow:visible;transition:opacity .14s}
§ #view .sandstone-row:active{opacity:.6}
§ #view .sandstone-row .ic,§ .sgt.nx.sandstone-row>svg{position:static!important;grid-area:1/1;width:44px!important;height:44px!important;border-radius:50%;background:var(--white);color:var(--accent)!important;display:grid!important;place-items:center;box-shadow:var(--ss-lift)}
§ .sgt.nx.sandstone-row>svg{padding:12px;background:var(--surface2);color:var(--ink2)!important;box-shadow:var(--ss-ring);box-sizing:border-box}
§ #view .sandstone-row .ic svg{width:20px;height:20px;stroke-width:2}
§ #view .sandstone-row .l{grid-area:1/2;font:400 15px/1.3 var(--sgf)!important;color:var(--ink)!important}
§ #view .sandstone-row .n{grid-area:1/3;font:300 34px/1 var(--sgf)!important;color:var(--ink)}
§ .sgt.nx.sandstone-row{font:300 20px/1 var(--sgf);color:var(--ink);margin:0!important;border-top:1px solid var(--line)!important;padding-top:12px!important;min-height:64px}
§ .sgt.nx.sandstone-row b{grid-area:1/2;font:400 15px/1.3 var(--sgf);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
§ #view .sandstone-wk .sgwk{display:flex!important;align-items:flex-end;gap:8px;height:132px!important;width:100%;margin:4px 0 12px!important;order:0}
§ #view .sandstone-wk .sgwk .d{flex:1 1 0;min-width:0;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:stretch;gap:8px}
§ #view .sandstone-wk .sgwk .bar{display:block;width:100%;min-height:12px;border-radius:12px;background:var(--surface2)!important;box-shadow:var(--ss-ring);transform-origin:bottom;position:relative;flex:none;max-height:104px}
§ #view .sandstone-wk .sgwk .d .bar{height:var(--ssh,12px)!important}
§ #view .sandstone-wk .sgwk .d.on .bar{background:var(--accent)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .3)}
§ #view .sandstone-wk .sgwk .bar.sandstone-short em{top:auto;bottom:calc(100% + 8px);transform:translateX(-50%);color:var(--accent)}
§ #view .sandstone-wk .sgwk .bar em{position:absolute;left:50%;top:50%;font:600 11.5px/1 var(--sgf);color:var(--accent-ink);white-space:nowrap;transform:translate(-50%,-50%) rotate(-90deg)}
§ #view .sandstone-wk .sgwk .lb{font:400 12px/1 var(--sgf);color:var(--muted);text-align:center}
§ #view .sandstone-wk .sgwk .d.on .lb{color:var(--ink);font-weight:600}
§ #view .sandstone-trio{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:8px -8px 0}
§ #view .sandstone-trio .sgt{height:auto!important;min-height:112px;border-radius:22px!important;background:var(--bg)!important;box-shadow:none!important;padding:12px!important;display:grid!important;grid-template-rows:36px 1fr auto;justify-items:start;align-items:end;gap:0;transition:transform .14s var(--ss-out),background-color .14s}
§ #view .sandstone-trio .sgt .ic{position:static!important;width:36px!important;height:36px!important;border-radius:50%;background:var(--surface2);color:var(--ink2);display:grid!important;place-items:center;box-shadow:var(--ss-ring)}
§ #view .sandstone-trio .sgt .n{font:400 24px/1 var(--sgf)!important;color:var(--ink)}
§ #view .sandstone-trio .sgt .l{font:400 13px/1.2 var(--sgf)!important;color:var(--muted)!important;margin-top:4px}

/* ---------- rows, and the toggle that finishes them ---------- */
§ #view .row{min-height:64px;padding:10px 4px;gap:12px;align-items:center;border-top:0!important;box-shadow:none}
§ #view .row+.row{box-shadow:inset 0 1px 0 var(--line)!important;border-top:0!important}
§ #view .row .rt{font:400 15.5px/1.3 var(--sgf);color:var(--ink)}
§ #view .row .rs,§ #view ul.rml>li.rmd .rm-m,§ #view ul.rml>li.rmd .rm-m span{font:400 13px/1.3 var(--sgf);color:var(--muted)}
§ #view ul.rml>li.row.rmd{padding:10px 4px;min-height:64px;border-radius:0!important;background:transparent!important;box-shadow:none!important}
§ #view ul.rml>li.row.rmd+li.row.rmd,§ #view li.row.rmd+li.row,§ #view li.row+li.row.rmd{box-shadow:inset 0 1px 0 var(--line)!important}
§ #view li.row .chk{order:9;flex:none;width:52px;height:44px;margin:0;position:relative;display:grid;place-items:center}
§ #view li.row .chk::before{content:"";position:absolute;left:1px;right:1px;top:7px;bottom:7px;border-radius:999px;background:var(--surface2);box-shadow:inset 0 1px 2px rgb(0 0 0 / .4),inset 0 0 0 1px rgb(242 235 223 / .08);transition:background-color .2s var(--ss-out)}
§ #view li.row .chk i{position:relative;width:22px!important;height:22px!important;border:0!important;border-radius:50%;background:#8D8475;color:transparent;display:grid;place-items:center;translate:-10px 0;transform:none;transition:translate .22s var(--ss-out),background-color .2s,scale .14s;box-shadow:0 1px 2px rgb(0 0 0 / .4)}
§ #view li.row .chk i svg{width:12px;height:12px;stroke:currentColor;opacity:1}
§ #view li.row .chk:active i{scale:.9}
§ #view li.row .chk.on::before,§ #view li.row.done .chk::before{background:var(--white)}
§ #view li.row .chk.on i,§ #view li.row.done .chk i{translate:10px 0;background:var(--accent);color:var(--accent-ink)}
§ #view li.row.done .rt{color:var(--muted);text-decoration:line-through;text-decoration-color:rgb(169 159 144 / .6)}
§ #view .row .ico,§ #view ul.rml>li.rmd .rm-b{display:grid!important;place-items:center;flex:none;width:44px;height:44px;border-radius:50%!important;background:var(--surface2)!important;color:var(--ink2)!important;box-shadow:var(--ss-ring)!important;animation:none!important;order:-1}
§ #view .row .ico svg,§ #view ul.rml>li.rmd .rm-b svg{width:20px;height:20px}
§ #view ul.rml>li.rmd .rowbtn,§ #view .row .rowbtn{flex:1;min-width:0;text-align:left}
§ .meta,§ .delta,§ .tag{background:var(--surface2);color:var(--ink2);font:400 12.5px var(--sgf);padding:5px 10px;box-shadow:var(--ss-ring)}
§ .meta.soon{color:var(--ink);font-weight:600}
§ .meta.late{background:transparent;color:var(--accent);font-weight:600;box-shadow:inset 0 0 0 1.5px var(--accent)}
§ .meta.plain{background:transparent;box-shadow:none;color:var(--muted)}

/* ---------- urgency: Low is quiet, Normal is plain, High stands forward, Urgent is the one orange block ---------- */
§ #view li.row.lvr{--imp:var(--muted)}
§ #view li.row.lvr.lv-Low .rt{color:var(--muted);opacity:1}
§ #view li.row.lvr.lv-Low .rm-b{color:var(--muted)!important;background:transparent!important}
§ #view li.row.lvr .lvt,§ #view ul.rml>li.rmd .rm-m b.lvt{font:400 13px var(--sgf)!important;color:var(--muted)!important;background:none!important;padding:0!important}
§ #view li.row.lvr.lv-High{background:var(--surface)!important;border-radius:22px!important;box-shadow:var(--ss-card)!important;padding:10px 8px 10px 12px;margin:6px 0}
§ #view li.row.lvr.lv-High .rt{font-weight:600}
§ #view li.row.lvr.lv-High .rm-b{background:transparent!important;color:var(--accent)!important;box-shadow:inset 0 0 0 1.5px var(--accent)!important}
§ #view li.row.lvr.lv-High .lvt,§ #view ul.rml>li.rmd.lv-High .rm-m b.lvt{color:var(--accent)!important;font-weight:600!important}
§ #view li.row.lvr.lv-High+li.row,§ #view li.row.lvr.lv-Urgent+li.row,§ #view li.row.lvr.lv-High,§ #view li.row.lvr.lv-Urgent,§ #view ul.rml>li.row.rmd.lv-High,§ #view ul.rml>li.row.rmd.lv-Urgent,§ #view ul.rml>li.rmd.lv-High+li.row.rmd,§ #view ul.rml>li.rmd.lv-Urgent+li.row.rmd{box-shadow:none!important}
§ #view ul.rml>li.row.rmd.lv-High{background:var(--surface)!important;border-radius:22px!important;box-shadow:var(--ss-card)!important;padding:10px 8px 10px 12px;margin:6px 0}
§ #view li.row.lvr.lv-Urgent,§ #view ul.rml>li.row.rmd.lv-Urgent{background:var(--accent)!important;border-radius:22px!important;padding:14px 8px 14px 12px;margin:6px 0;min-height:76px;box-shadow:inset 0 1px 0 rgb(255 255 255 / .28),0 12px 20px -14px rgb(0 0 0 / .8)!important;--muted:rgb(20 17 14 / .8)}
§ #view li.row.lvr.lv-Urgent .rt{color:var(--accent-ink)!important;font:600 17px/1.25 var(--sgf)!important}
§ #view li.row.lvr.lv-Urgent .rm-m,§ #view li.row.lvr.lv-Urgent .rm-m span,§ #view li.row.lvr.lv-Urgent .rs{color:rgb(20 17 14 / .88)!important;font-weight:400}
§ #view li.row.lvr.lv-Urgent .lvt,§ #view ul.rml>li.rmd.lv-Urgent .rm-m b.lvt{background:var(--accent-ink)!important;color:var(--white)!important;font:600 12px/20px var(--sgf)!important;padding:0 8px!important;border-radius:999px;height:20px}
§ #view li.row.lvr.lv-Urgent .lvt .lvb{display:none}
§ #view li.row.lvr.lv-Urgent .rm-b{background:var(--accent-ink)!important;color:var(--accent)!important;box-shadow:none!important}
§ #view li.row.lvr.lv-Urgent .chk::before{background:rgb(20 17 14 / .22);box-shadow:inset 0 0 0 1px rgb(20 17 14 / .18)}
§ #view li.row.lvr.lv-Urgent .chk i{background:var(--accent-ink)}
§ #view li.row.lvr.lv-Urgent .meta{background:var(--accent-ink);color:var(--white);box-shadow:none}
§ #view li.row.lvr.lv-Urgent .ico{background:var(--accent-ink)!important;color:var(--accent)!important}
/* overdue, at any level: an orange rule down the row and the lateness spelled out in orange */
§ #view li.row .rm-m span.late{color:var(--accent)!important;font-weight:600!important}
§ #view li.row .rm-m span.late::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--accent);margin-right:6px}
§ #view li.row:has(.rm-m span.late):not(.lv-Urgent),§ #view ul.rml>li.row.rmd:has(.rm-m span.late):not(.lv-Urgent),§ #view li.row:has(.meta.late):not(.lv-Urgent){background:var(--surface)!important;border-radius:22px!important;box-shadow:inset 0 0 0 1.5px var(--accent)!important;padding:10px 8px 10px 12px;margin:6px 0}
§ #view li.row:has(.rm-m span.late):not(.lv-Urgent) .rt,§ #view li.row:has(.meta.late):not(.lv-Urgent) .rt{font-weight:600}
§ #view li.row.lv-Urgent .rm-m span.late{color:var(--white)!important;background:var(--accent-ink);padding:0 8px;border-radius:999px;line-height:20px;height:20px}
§ #view li.row.lv-Urgent .rm-m span.late::before{display:none}
§ #view li.row.lv-Urgent .rm-m span.tdy{color:var(--accent-ink)!important;font-weight:600!important}
§ #view li.row .rm-m span.tdy{color:var(--ink)!important}
§ #view ul.rml>li.rmd .rm-m{display:flex;align-items:center;gap:8px;margin-top:3px;flex-wrap:wrap}
§ .lvb i{background:currentColor}

/* ---------- cards inside panels ---------- */
§ .dls{gap:8px}
§ #view .dl{padding:14px 14px 16px;border-radius:22px!important;background:var(--surface)!important;transition:transform .14s var(--ss-out)}
§ #view .dl:active,§ #view .tile:active,§ #view .habit:active{transform:scale(.97)}
§ #view .habits{grid-auto-rows:1fr}
§ #view .habit{min-width:0;justify-content:flex-start}
§ #view .habit :is(b,small){display:block;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
§ .dl .cd-l span{font:300 34px/1 var(--sgf)!important;color:var(--ink)}
§ .dl .cd-l small{font:400 15px/1 var(--sgf)!important;color:var(--muted)}
§ .dl-t{font:600 14.5px/1.3 var(--sgf);color:var(--ink)}§ .dl-s{font:400 13px var(--sgf);color:var(--muted)}
§ .dl-bar{height:4px;background:var(--ss3);border-radius:999px;overflow:hidden}
§ .dl-bar i{background:var(--ink2)!important;border-radius:999px}
§ .dl:first-child .dl-bar i{background:var(--accent)!important}
§ .tiles{gap:8px}
§ #view .tile{padding:14px 12px;border-radius:22px!important}
§ #view .tile b,§ #view .tile b.num{font:400 26px/1.1 var(--sgf)!important;color:var(--ink)}
§ #view .tile b small{font:400 12px var(--sgf);color:var(--muted)}
§ .ring svg circle:nth-of-type(1){stroke:var(--ss3)!important}
§ .ring svg circle:nth-of-type(2){stroke:var(--ink2)!important}
§ .ring>span{color:var(--ink2)}
§ #view .habit .hring{background:radial-gradient(closest-side,var(--surface) 80%,transparent 81% 100%),conic-gradient(var(--accent) var(--p),var(--ss3) 0)}
§ .hm button,§ .jhm button{background:var(--surface2);border-radius:50%}
§ .hm button.l1,§ .jhm button.l1,§ .legend i.l1{background:#5C5549}
§ .hm button.l2,§ .jhm button.l2,§ .legend i.l2{background:#8D8475}
§ .hm button.l3,§ .jhm button.l3,§ .legend i.l3{background:#C3B49C}
§ .hm button.l4,§ .jhm button.l4,§ .legend i.l4{background:var(--white)}
§ .legend i{background:var(--surface2);border-radius:50%}
§ .hm button.now{box-shadow:0 0 0 2px var(--bg),0 0 0 3.5px var(--accent)}
§ .jhm button.now,§ .jhm button[aria-current]{outline:2px solid var(--accent);outline-offset:2px}
§ .wnum{font:300 56px/1 var(--sgf)!important}
§ .delta{color:var(--ink)}
§ .tip{background:var(--white);color:var(--white-ink);font-weight:600}
§ .cw-row{min-height:56px}
§ .cw-b{background:var(--ss3);border-radius:999px}§ .cw-b i{background:var(--ink2);border-radius:999px}
§ .cw-more{color:var(--ink);font-weight:600;min-height:44px}
§ .rc-row>i{background:var(--ss3)}§ .rc-row>i>i{background:var(--ink2)!important}
§ .jbar{background:var(--ss3)}

/* ---------- controls ---------- */
§ .chip{height:44px;padding:0 16px 0 6px;border-radius:999px;background:var(--surface2)!important;color:var(--ink);box-shadow:var(--ss-ring)!important;font:600 14px var(--sgf);transition:transform .14s var(--ss-out),background-color .16s,color .16s}
§ .chip:active{transform:scale(.95)}
§ .chip .ico{width:32px;height:32px;background:var(--bg)!important;color:var(--ink2)!important;box-shadow:none!important}
§ .chip.on,§ .chip[aria-pressed="true"],§ .jg-chips .chip[aria-pressed="true"]{background:var(--white)!important;color:var(--white-ink)!important;box-shadow:var(--ss-lift)!important}
§ .chip.on .ico{background:var(--white-ink)!important;color:var(--white)!important}
§ .hsugg .chip,§ .jm-chips .chip,§ .jg-chips .chip{padding:0 16px}
§ .seg2{border-radius:999px;background:var(--surface);padding:4px;gap:4px;box-shadow:inset 0 1px 2px rgb(0 0 0 / .4),inset 0 0 0 1px rgb(242 235 223 / .06)}
§ .seg2 button{height:44px;border-radius:999px;color:var(--muted);font:600 13.5px var(--sgf);transition:transform .14s var(--ss-out),color .16s,background-color .16s}
§ .seg2 button:active{transform:scale(.95)}
§ .seg2 button[aria-pressed="true"]{background:var(--white)!important;color:var(--white-ink)!important;box-shadow:var(--ss-lift)!important}
§ .primary,§ .pill.light,§ .hero .pill.light,§ .hero[class*=" h-"]:not(.h-today) .pill.light{background:var(--white)!important;color:var(--white-ink)!important;box-shadow:var(--ss-lift)!important;border-radius:999px;font:600 15px var(--sgf);transition:transform .14s var(--ss-out)}
§ .secondary,§ .pill.glassy,§ .hero .pill.glassy,§ .sheet .ghost,§ .sheet [data-introplay]{background:transparent!important;color:var(--ink)!important;box-shadow:inset 0 0 0 1px rgb(242 235 223 / .22)!important;border-radius:999px;font:600 15px var(--sgf);transition:transform .14s var(--ss-out),background-color .14s}
§ :is(.primary,.secondary,.pill,.ghost):active{transform:scale(.96)!important;transition-duration:.06s}
§ :is(.secondary,.pill.glassy,.ghost):active{background:var(--surface2)!important}
§ .danger{background:transparent!important;color:var(--accent)!important;box-shadow:inset 0 0 0 1.5px var(--accent)!important}
§ input,§ textarea,§ select{background:var(--surface)!important;color:var(--ink);border-radius:16px;box-shadow:inset 0 1px 2px rgb(0 0 0 / .4),inset 0 0 0 1px rgb(242 235 223 / .08)!important;font:400 16px var(--sgf)}
§ input:focus,§ textarea:focus,§ select:focus{box-shadow:inset 0 0 0 2px var(--white)!important}
§ ::placeholder{color:#8D8475;opacity:1}
§ .x{width:44px;height:44px;background:transparent;color:var(--ink);box-shadow:inset 0 0 0 1px rgb(242 235 223 / .22);transition:transform .14s var(--ss-out)}
§ .x:active{transform:scale(.9)}
§ .toast{background:var(--white)!important;color:var(--white-ink)!important;font-weight:600;border:0!important;box-shadow:0 1px 2px rgb(0 0 0 / .3),0 12px 28px -10px rgb(0 0 0 / .6)!important}
§ .toast button{color:var(--white-ink)!important}

/* ---------- other tabs: the slab holds the figure, its stats stack beside it, the sub-tabs are the strip ---------- */
§ #view .sandstone-hp>.hero,§ #view .sandstone-hp>.hero[class*=" h-"]{background:transparent!important;box-shadow:none!important;border-radius:0!important;padding:0!important;margin:0!important;overflow:visible;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:1fr auto auto auto;column-gap:12px;row-gap:0;color:var(--ink);isolation:auto;--muted:#A99F90;--ink:#F2EBDF;--ink2:#DCD3C5;--line:rgb(242 235 223 / .09);--surface2:#24211D;--paper-ink:#F2EBDF;--paper-sub:#A99F90;--paper-2:#24211D;--paper-line:rgb(242 235 223 / .09)}
§ #view .sandstone-hp>.hero>:is(.a3d,.hart,.pxw,.pxd){display:none!important}
§ #view .sandstone-hp>.hero::before{content:"";display:block!important;grid-area:1/2/5/3;margin-top:-72px;min-height:288px;border-radius:28px;background:var(--ss-stone);box-shadow:inset 0 1px 0 rgb(255 255 255 / .22),inset 0 0 0 1px rgb(255 255 255 / .06),0 24px 32px -24px rgb(0 0 0 / .9);position:static;inset:auto;width:auto;height:auto;opacity:1;z-index:0}
§ #view .sandstone-hp>.hero>.big{grid-area:2/2;z-index:1;margin:0!important;padding:0 16px;font:300 56px/1 var(--sgf)!important;letter-spacing:-.03em!important;color:var(--ink)!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;align-self:end}
§ #view .sandstone-hp>.hero>.cap:first-of-type,§ #view .sandstone-hp>.hero>.cap{grid-area:3/2;z-index:1;padding:4px 16px 0;font:600 15px/1.3 var(--sgf)!important;color:var(--ink)!important}
§ #view .sandstone-hp>.hero>.cap em{color:inherit;font-weight:600}
§ #view .sandstone-hp>.hero>.lead{grid-area:4/2;z-index:1;max-width:none!important;padding:2px 16px 16px;font:400 13px/1.4 var(--sgf)!important;color:#CFC6B8!important}
§ #view .sandstone-hp>.hero>.lead b{color:var(--ink)!important;font-weight:600}
§ #view .sandstone-hp>.hero>.hero-stats{grid-area:1/1/5/2;display:grid!important;grid-template-columns:1fr;gap:8px;margin:0!important;padding:0!important;border:0!important;align-content:stretch}
§ #view .sandstone-hp>.hero>.hero-stats>div{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;min-height:64px;padding:8px 14px;border-radius:22px;background:var(--surface);box-shadow:var(--ss-card);min-width:0}
§ #view .sandstone-hp>.hero>.hero-stats .cap{font:400 13px/1.25 var(--sgf)!important;color:var(--muted)!important}
§ #view .sandstone-hp>.hero>.hero-stats b,§ #view .sandstone-hp>.hero .hero-stats b.num{font:400 22px/1 var(--sgf)!important;color:var(--ink)!important;white-space:nowrap}
§ #view .sandstone-hp>.hero>.hero-actions{grid-column:1/3;grid-row:5;display:flex;gap:8px;margin:12px 0 0!important}
§ #view .sandstone-hp>.hero>.hero-actions .pill{flex:1;min-width:0;height:48px;padding:0 10px;font-size:14px}
§ #view .sandstone-tabs{display:flex!important;gap:8px;margin:0!important;padding:8px!important;border-radius:999px;background:var(--surface);box-shadow:var(--ss-card);overflow-x:auto;scrollbar-width:none;width:auto!important}
§ #view .sandstone-tabs::-webkit-scrollbar{display:none}
§ #view .sandstone-tabs .chip{flex:none;height:48px;background:transparent!important;box-shadow:none!important;color:var(--muted)!important;padding:0 14px 0 8px}
§ #view .sandstone-tabs .chip .ico{background:var(--surface2)!important;color:var(--ink2)!important;box-shadow:var(--ss-ring)!important}
§ #view .sandstone-tabs .chip.on{background:var(--white)!important;color:var(--white-ink)!important;box-shadow:var(--ss-lift)!important}
§ #view .sandstone-tabs .chip.on .ico{background:var(--white-ink)!important;color:var(--white)!important;box-shadow:none!important}
/* plan: the filters are toggles, the slab carries the date, the strip switches day, week and month */
§ #view .sandstone-date .n{font-size:88px!important}
§ #view .sandstone-sw{display:grid!important;gap:8px;margin:0!important;padding:0!important;overflow:visible}
§ #view .sandstone-sw button{position:relative;display:flex;align-items:center;justify-content:flex-start;gap:8px;width:100%;height:auto;min-height:56px;padding:0 64px 0 14px;border-radius:22px;background:var(--surface)!important;color:var(--ink)!important;box-shadow:var(--ss-card)!important;font:400 14.5px var(--sgf);text-align:left;opacity:1!important}
§ #view .sandstone-sw button>i{display:none}
§ #view .sandstone-sw button::before{content:"";position:absolute;right:12px;top:50%;width:44px;height:26px;margin-top:-13px;border-radius:999px;background:var(--surface2);box-shadow:inset 0 1px 2px rgb(0 0 0 / .4),inset 0 0 0 1px rgb(242 235 223 / .08);transition:background-color .2s var(--ss-out)}
§ #view .sandstone-sw button::after{content:"";position:absolute;right:15px;top:50%;width:20px;height:20px;margin-top:-10px;border-radius:50%;background:#8D8475;transform:translateX(-18px);transition:transform .22s var(--ss-out),background-color .2s;box-shadow:0 1px 2px rgb(0 0 0 / .4)}
§ #view .sandstone-sw button[aria-pressed="true"]::before{background:var(--white)}
§ #view .sandstone-sw button[aria-pressed="true"]::after{transform:none;background:var(--accent)}
§ #view .sandstone-sw button[aria-pressed="false"]{color:var(--muted)!important}
§ #view .sandstone-col .sandstone-wide{width:100%;height:48px;justify-content:center;margin:0}
§ #view .sandstone-seg{padding:8px!important;margin:0!important}
§ #view .sandstone-seg .seg2{flex:1;background:transparent;box-shadow:none;padding:0;display:grid;grid-auto-flow:column;grid-auto-columns:1fr}
§ #view .sandstone-seg .seg2 button{height:48px}
§ #view .sandstone-cal>.sec-h{display:none}
§ #view .sandstone-cal{padding-top:16px!important}

/* food: the day is the one orange block, played like a track: week back and forward, the days as its timeline */
§ #view .sandstone-hp>.hero.fdc{display:block!important;background:var(--accent)!important;border-radius:28px!important;padding:16px!important;color:var(--accent-ink)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .28)!important;overflow:hidden;--ink:#14110E;--muted:rgb(20 17 14 / .88);--hc:#14110E}
§ #view .sandstone-hp>.hero.fdc::before{display:none!important}
§ .hero.fdc .fd-head{min-height:44px;margin-bottom:12px}
§ .hero.fdc .fd-left,§ .hero.fdc .fdv{font:400 15px/1.3 var(--sgf)!important;color:rgb(20 17 14 / .88)!important}
§ .hero.fdc .fd-left b,§ .hero.fdc .fdv b{font:300 40px/1 var(--sgf)!important;letter-spacing:-.03em!important;color:var(--accent-ink)!important;margin-right:4px}
§ .hero.fdc .fd-when{opacity:1;color:rgb(20 17 14 / .88)!important}
§ .hero.fdc .fd-nav{gap:8px}
§ .hero.fdc .fd-nav button{width:44px;height:44px;background:var(--accent-ink)!important;color:var(--white)!important;box-shadow:none!important;transition:transform .14s var(--ss-out)}
§ .hero.fdc .fd-nav button:active{transform:scale(.9)}
§ .hero.fdc .fd-nav button svg{width:18px;height:18px}
§ .hero.fdc .fd-nav .fd-td{width:auto;padding:0 14px;font:600 13px var(--sgf)}
§ .hero.fdc .fd-sep{background:rgb(20 17 14 / .18)}
§ .hero.fdc .fdp{min-height:60px;border-radius:999px!important;background:rgb(20 17 14 / .12)!important;color:var(--accent-ink)!important;box-shadow:none!important;transition:transform .14s var(--ss-out),background-color .16s}
§ .hero.fdc .fdp:active{transform:scale(.94)}
§ .hero.fdc .fdp .fill{background:var(--accent-ink);opacity:.16}
§ .hero.fdc .fdp b,§ .hero.fdc .fdp span{color:inherit!important}
§ .hero.fdc .fdp[aria-pressed="true"]{background:var(--accent-ink)!important;color:var(--white)!important}
§ .hero.fdc .fdp[aria-pressed="true"] span{color:var(--white)!important}
§ .hero.fdc .fdp.fut{opacity:1!important;background:transparent!important;box-shadow:inset 0 0 0 1px rgb(20 17 14 / .22)!important}
§ .hero.fdc .fd-l{font:400 12.5px/1.2 var(--sgf)!important;color:rgb(20 17 14 / .88)!important}
§ .hero.fdc .fd-m b,§ .hero.fdc .fd-s b{font:600 17px/1.2 var(--sgf)!important;color:var(--accent-ink)!important}
§ .hero.fdc .fd-m b small,§ .hero.fdc .fd-g,§ .hero.fdc .fd-s small{font:400 12px var(--sgf)!important;color:rgb(20 17 14 / .88)!important;opacity:1}
§ .hero.fdc .fd-pg>div+div{border-left-color:rgb(20 17 14 / .18)}
§ .hero.fdc .fd-m .mbar{background:rgb(20 17 14 / .18)!important}
§ .hero.fdc .fd-m .mbar i,§ .hero.fdc .fd-m .mbar i.over{background:var(--accent-ink)!important;box-shadow:none!important}
§ .hero.fdc .fd-dots i{background:rgb(20 17 14 / .3)}
§ .hero.fdc .fd-dots i.on{background:var(--accent-ink)}
§ #view .sandstone-hp:has(>.hero.fdc),§ #view .sandstone-bare{padding-top:4px}
§ #view .pane>.fd-search{margin:8px -8px 0;width:calc(100% + 16px);height:64px;border-radius:999px;background:var(--bg)!important;border:0!important;box-shadow:none!important;color:var(--muted);padding:0 8px 0 20px}
§ .fd-search .sc{width:48px;height:48px;border-radius:50%;background:var(--surface2)!important;box-shadow:var(--ss-ring)}
/* importance: three quiet steps and one orange */
§ .lvpick{gap:8px}
§ .lvpick button{min-height:56px;border-radius:22px!important;background:var(--surface)!important;color:var(--muted)!important;box-shadow:var(--ss-card)!important;font:600 13.5px var(--sgf)!important;border:0!important;outline:0!important}
§ .lvpick button *{color:inherit!important}
§ .lvpick button.sw-High{color:var(--ink)!important}
§ .lvpick button.sw-Urgent{color:var(--accent)!important}
§ .lvpick button:is(.on,[aria-pressed="true"],[aria-checked="true"]){background:var(--white)!important;color:var(--white-ink)!important;box-shadow:var(--ss-lift)!important}
§ .lvpick button.sw-Urgent:is(.on,[aria-pressed="true"],[aria-checked="true"]){background:var(--accent)!important;color:var(--accent-ink)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .28)!important}

/* ---------- dock: a strip of glyphs, the active one in a white disc that slides; the white round button at the end adds ---------- */
§ .dock-in{gap:8px;align-items:center}
§ .tabs{background:var(--surface)!important;border-radius:999px;padding:8px;box-shadow:var(--ss-float)!important;grid-template-columns:repeat(5,1fr)}
§ .tabs button{height:48px;color:var(--bar-ink);transition:color .2s,transform .14s var(--ss-out)}
§ .tabs button>span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
§ .tabs button svg.i{width:22px;height:22px;stroke-width:1.8}
§ .tabs button:active{transform:scale(.9)}
§ .tabs button.on,§ .tabs button.under{color:var(--white-ink)!important;transform:none}
§ .tabs .ind,§ .tabs .ind.lens{top:8px;height:48px;background:transparent!important;box-shadow:none!important;-webkit-backdrop-filter:none;backdrop-filter:none;overflow:visible}
§ .tabs .ind::after,§ .tabs .ind.lens::after{content:"";display:block!important;position:absolute;left:50%;top:0;width:48px;height:48px;margin-left:-24px;border-radius:50%;background:var(--white);box-shadow:var(--ss-lift);inset-inline-end:auto}
§ .tabs .ind.lens::before{display:none!important}
§ .tabs.lensing button.on{color:var(--bar-ink)!important}
§ .tabs .ind.lens .lmag,§ .tabs .ind.lens .lmag *{color:var(--white-ink)!important}
§ .fab{width:64px;height:64px;background:var(--white)!important;color:var(--white-ink)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .6),0 1px 2px rgb(0 0 0 / .35),0 12px 24px -8px rgb(0 0 0 / .5),0 28px 48px -24px rgb(0 0 0 / .5)!important;transition:transform .14s var(--ss-out)}
§ .fab svg,§ .fab svg.i{stroke:var(--white-ink);width:24px;height:24px;stroke-width:2.2}
§ .fab:active{transform:scale(.92)!important}
§ .nbrail{background:var(--surface)!important;color:var(--ink)!important;box-shadow:var(--ss-float)!important}

/* ---------- sheets: a black panel that rises over sand ---------- */
§ .wrap .scrim{background:rgb(8 6 4 / .7)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
§ .sheet{background:var(--bg)!important;box-shadow:0 -1px 0 rgb(242 235 223 / .08),0 -24px 48px -24px rgb(0 0 0 / .5)!important;padding:12px 16px 20px;transition:transform .36s var(--ss-out),opacity .2s ease}
§ .sheet.m-bottom{left:0;right:0;bottom:0;max-width:none;border-radius:28px 28px 0 0!important;padding-bottom:calc(24px + env(safe-area-inset-bottom,0px));max-height:calc(100% - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 28px);transform:translateY(calc(100% + 24px))}
§ .sheet.m-bottom.tall{top:calc(12px + env(safe-area-inset-top,0px))}
§ .sheet.m-top,§ .sheet.m-zoom,§ .sheet.m-center{border-radius:28px!important;left:8px;right:8px}
§ .wrap.open .sheet{transform:none}
§ .wrap.closing .sheet{transition:transform .26s cubic-bezier(.4,0,.8,.4),opacity .2s ease}
§ .grab{width:36px;height:4px;background:var(--ss3);margin:0 auto 12px}
§ .sh-h{align-items:center;margin-bottom:16px;min-height:44px}
§ .sheet h3{color:var(--ink)}
§ .sheet .back{color:var(--ink);font-weight:600;min-height:44px}
§ .fld>span,§ .fld legend,§ .sheet .set-grp,§ .ad-cap,§ .ad-h,§ .caf-gh,§ .lookset>.cap{font:400 13px/1.3 var(--sgf)!important;color:var(--muted)!important;letter-spacing:0;text-transform:none}
§ .sheet .set-grp{margin:20px 4px 8px}
§ .sheet .navrow{min-height:60px;border-radius:22px;background:var(--surface)!important;box-shadow:var(--ss-card)!important;padding:8px 12px;transition:transform .14s var(--ss-out),background-color .14s}
§ .sheet .navrow:active{transform:scale(.98);background:var(--surface2)!important}
§ .sheet .navrow .ico{width:44px;height:44px;border-radius:50%;background:var(--surface2)!important;color:var(--ink2)!important;box-shadow:var(--ss-ring)}
§ .sheet .navrow .t{font-weight:400;font-size:15.5px}
§ .sheet .card-s{background:var(--surface)!important;box-shadow:var(--ss-card)!important;border-radius:22px}
§ .dzo,§ .dzr{background:var(--surface)!important;box-shadow:var(--ss-card)!important;border-radius:22px}
§ .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--white)!important}
§ .dzn b,§ .dzo b{font-weight:600}
§ .dzc{color:var(--ink)}
§ .sh-actions{gap:8px}
§ .sheet .primary,§ .sheet .secondary{height:52px}
/* the + sheet: control cards for what you use most, round-control pills for the rest, one white button to send a line */
§ .ad-top{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
§ .ad-big{position:relative;min-height:96px;padding:12px 14px 14px;border-radius:22px;background:var(--surface)!important;color:var(--ink)!important;box-shadow:var(--ss-card)!important;font:600 15.5px var(--sgf);display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;transition:transform .14s var(--ss-out),background-color .14s}
§ .ad-big::after{content:"";position:absolute;right:14px;top:14px;width:12px;height:12px;border-radius:50%;box-shadow:inset 0 0 0 1.5px #5C5549}
§ .ad-big:first-child{background:var(--white)!important;color:var(--white-ink)!important;box-shadow:var(--ss-lift)!important}
§ .ad-big:first-child .ad-i{background:var(--white-ink)!important;color:var(--white)!important}
§ .ad-big:first-child::after{box-shadow:none;background:var(--accent)}
§ .ad-big:active,§ .ad-pill:active{transform:scale(.96);box-shadow:var(--ss-card)!important}
§ .ad-big .ad-i{width:40px;height:40px;border-radius:50%!important;background:var(--surface2)!important;color:var(--ink)!important;box-shadow:var(--ss-ring)!important}
§ .ad-pill{height:48px;padding:0 16px 0 6px;border-radius:999px;background:var(--surface)!important;color:var(--ink)!important;box-shadow:var(--ss-card)!important;font:600 14px var(--sgf)}
§ .ad-pill .ad-i{width:36px;height:36px;background:var(--surface2)!important;color:var(--ink2)!important;box-shadow:var(--ss-ring)!important}
§ .ad-h i{background:#5C5549}
§ .ad-h{margin-top:4px}
§ .qbar{border-radius:999px;background:var(--surface)!important;box-shadow:var(--ss-card)!important;padding:8px;min-height:64px}
§ .qbar input{background:transparent!important;box-shadow:none!important}
§ .qbar button,§ .jw-in button{width:48px;height:48px;border-radius:50%;background:var(--white)!important;color:var(--white-ink)!important;box-shadow:var(--ss-lift)}
§ .qbi{color:var(--muted)}
/* importance picker: Urgent is the only orange choice */
§ .lvpick button,§ .swl button{border-radius:999px;transition:transform .14s var(--ss-out)}
/* caffeine: the picked drink is the orange block, with its amount and time as the controls */
§ .sheet .caf-sel{background:var(--accent)!important;color:var(--accent-ink);border-radius:28px!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .28)!important;padding:16px;--muted:rgb(20 17 14 / .88);--ink:#14110E}
§ .caf-sel .caf-sh b{font:600 17px/1.25 var(--sgf);color:var(--accent-ink)}
§ .caf-sel .caf-sh small{font:400 14px var(--sgf);color:rgb(20 17 14 / .88)}
§ .caf-sel .caf-di{background:var(--accent-ink)!important;color:var(--accent)!important;border-radius:50%}
§ .caf-sel .cap{color:rgb(20 17 14 / .88)!important}
§ .caf-sel .seg2{background:rgb(20 17 14 / .16);box-shadow:none}
§ .caf-sel .seg2 button{color:var(--accent-ink);font-size:13px}
§ .caf-sel .seg2 button[aria-pressed="true"]{background:var(--accent-ink)!important;color:var(--white)!important;box-shadow:none!important}
§ .caf-sel .primary{background:var(--accent-ink)!important;color:var(--white)!important;box-shadow:none!important}
§ .caf-di{background:var(--surface2);color:var(--ink2);border-radius:50%}
§ .caf-l{border-radius:22px;background:var(--surface);box-shadow:var(--ss-card);overflow:hidden}
§ .caf-l button{border-radius:0!important;min-height:60px;background:transparent!important;box-shadow:none!important;border:0!important}
§ .caf-l button+button{box-shadow:inset 0 1px 0 var(--line)!important}
§ .caf-l button[aria-pressed="true"]{background:var(--surface2)!important}
§ .caf-dd{border-radius:999px;background:var(--surface)!important;box-shadow:var(--ss-card)}
§ .cg-m.bed path{stroke:var(--muted)}§ .cg-m.bed text{fill:var(--muted)}§ .cg-z circle{fill:var(--surface2)}§ .cg-as{color:var(--muted)}
§ .cg-m.rdy path{stroke:var(--ink2)}§ .cg-m.rdy text{fill:var(--ink2)}
§ .cg-l,§ .cg-l.hot{stroke:var(--accent)}§ .cg-dot{fill:var(--accent)}§ .cg-wired{fill:var(--accent)}

/* ---------- calendar ---------- */
§ .mgrid .mc{border-radius:50%}
§ .mgrid .mc .dots i{background:var(--muted)}
§ .mgrid .mc .dots i.due{background:var(--accent)}
§ .mgrid .mc.on,§ .wk-head .wd.on,§ .day.on{background:var(--white)!important;color:var(--white-ink)!important;box-shadow:var(--ss-lift)!important}
§ .wk-head:has(>.wd:nth-child(7)){grid-template-columns:28px repeat(7,minmax(0,1fr))!important}
§ .wk-cols:has(>:nth-child(7)){grid-template-columns:repeat(7,minmax(0,1fr))!important}
§ .wk-head .wd{min-width:0}
§ .mgrid .mc.on b,§ .wk-head .wd.on b,§ .wd.on.today b,§ .wd.on span,§ .day.on .cap{color:var(--white-ink)!important}
§ .wk .blk{background:var(--surface2)!important;border-left:3px solid var(--ink2);border-radius:8px;color:var(--ink)}
§ .wd i.has{color:var(--muted)!important;background:var(--muted)!important;width:5px!important;height:5px!important;min-width:0;border-radius:50%;font-size:0!important}
§ .wd.on i.has{background:var(--accent)!important}
§ .day{background:var(--surface2);box-shadow:var(--ss-ring)}

§ .ilq{min-height:44px;min-width:64px;border-radius:999px;background:transparent!important;color:var(--ink)!important;box-shadow:inset 0 0 0 1px rgb(242 235 223 / .22)!important;font:600 13px var(--sgf)}
§ #view .sandstone-cal #calWrap>.card-s:not(.tray){background:transparent!important;box-shadow:none!important;padding:0!important;border-radius:0!important}
§ .mgrid .mc{min-height:44px;min-width:44px}
§ .mamt input,§ .jg-min input{min-height:44px}
§ .hero.fdc .fd-week{gap:3px}
§ .fd-add{min-width:44px;min-height:44px;border-radius:50%}
§ .caf-cu .secondary{min-width:64px;padding:0 12px}

§ #view .sandstone-hp>.hero>:is(.big,.cap,.lead){max-width:none!important;width:auto!important;min-width:0;justify-self:stretch}
§ #view .sandstone-hp>.hero>.big{font-size:clamp(36px,12.4vw,48px)!important}
§ #tryNext{background:transparent!important;color:var(--ink)!important;box-shadow:inset 0 0 0 1px rgb(242 235 223 / .22)!important;font-weight:600!important}
§ #view .hm button,§ #view .jhm button,§ #view .legend i{background:var(--surface2)!important}
§ #view .hm button.l1,§ #view .jhm button.l1,§ #view .legend i.l1{background:#4A443B!important}
§ #view .hm button.l2,§ #view .jhm button.l2,§ #view .legend i.l2{background:#7A7265!important}
§ #view .hm button.l3,§ #view .jhm button.l3,§ #view .legend i.l3{background:#B5A791!important}
§ #view .hm button.l4,§ #view .jhm button.l4,§ #view .legend i.l4{background:var(--white)!important}
§ #view .hm button.fut,§ #view .jhm button.fut{background:transparent!important;box-shadow:inset 0 0 0 1px var(--line)}

§ #view .cardtop *,§ .tag{text-transform:none!important;letter-spacing:0!important}

§ #view .sandstone-rail>*,§ #view .sandstone-strip .sandstone-wb{position:relative}
§ #view .sandstone-rail .chip .ico{display:contents!important}
§ #view .sandstone-rail>* svg{position:absolute!important;left:50%;top:50%;margin:-10px 0 0 -10px!important;transform:none!important}
§ #view .sandstone-strip .sandstone-wb svg{position:absolute!important;left:50%;top:50%;margin:-11px 0 0 -11px!important;transform:none!important}

/* ---------- the opening ---------- */
§ #sgx .sandstone-xbg{position:absolute;inset:0;background:var(--sand)}
§ #sgx .sandstone-xp{position:absolute;left:0;right:0;top:0;background:var(--bg);border-radius:0 0 28px 28px}
§ #sgx .sandstone-xm{position:absolute;border-radius:28px;background:var(--ss-stone);box-shadow:inset 0 1px 0 rgb(255 255 255 / .22),inset 0 0 0 1px rgb(255 255 255 / .06)}
§ #sgx .sandstone-xh{position:absolute}
§ #sgx .sandstone-xh .sgl>i{color:var(--ink)!important;transform:none}
§ #sgx .sandstone-xh .sgl.sg2>i{font-weight:600!important}

/* ---------- stillness ---------- */
§[data-motion="off"] *,§[data-motion="off"] *::before,§[data-motion="off"] *::after{transition-duration:.01s!important;animation-duration:.01s!important}
@media (prefers-reduced-motion:reduce){§ *,§ *::before,§ *::after{transition-duration:.01s!important;animation-duration:.01s!important}}

§ #sampleBar{background:var(--surface)!important;color:var(--ink2);border-radius:22px;margin:0 0 8px;position:relative;z-index:3;box-shadow:var(--ss-card)}
§ #view .sandstone-trio .sgt{justify-content:start;text-align:left}
§ #view .sandstone-rail>*,§ #view .sandstone-strip .sandstone-wb{align-items:center!important;justify-content:center!important;justify-items:center;line-height:0!important}
§ #view .pane>.mot{width:calc(100% + 16px)}
`;
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-sandstone">${CSS.replace(/§/g,S)}</style>`);
}
