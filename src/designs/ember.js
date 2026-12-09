/* design: ember
   Pure black, charcoal cards, one hot orange. Compact semi-condensed headlines and numerals.
   The backdrop is a street plan with a route across it; on Today the route is the day and the marker is now. */
{
const EM_ROUTES={
  today:[[28,238],[118,238],[158,198],[246,198],[286,158],[354,158]],
  plan:[[28,186],[96,186],[96,128],[204,128],[244,168],[356,168]],
  work:[[30,116],[110,116],[160,166],[250,166],[290,126],[358,126]],
  health:[[28,176],[90,176],[130,136],[196,136],[236,176],[300,176],[330,146],[360,146]],
  mind:[[32,130],[132,130],[172,170],[262,170],[262,112],[356,112]]};
const emLen=p=>{let L=0;for(let i=1;i<p.length;i++)L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return L};
/* the part of a polyline up to fraction t, and the point it ends on */
function emCut(p,t){const L=emLen(p)*Math.max(0,Math.min(1,t));let acc=0;const out=[p[0]];
  for(let i=1;i<p.length;i++){const d=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);
    if(acc+d>=L){const f=d?(L-acc)/d:0;out.push([p[i-1][0]+(p[i][0]-p[i-1][0])*f,p[i-1][1]+(p[i][1]-p[i-1][1])*f]);return out}
    out.push(p[i]);acc+=d}
  return out}
const emPts=p=>p.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ');
function emStreets(seed,H){const r=sgRnd(seed);let s='';
  for(let i=0;i<5;i++){const y=(28+i*(H-40)/4.4+r()*14).toFixed(0);s+=`<path d="M-10 ${y}H400"/>`}
  for(let i=0;i<6;i++){const x=(22+i*68+r()*22).toFixed(0);s+=`<path d="M${x} -10V${H+10}"/>`}
  for(let i=0;i<3;i++){const x=(r()*300-40).toFixed(0),w=(H+40).toFixed(0);s+=`<path d="M${x} ${H+20}l${w} -${w}"/>`}
  for(let i=0;i<2;i++){const x=(80+r()*260).toFixed(0),w=(H+40).toFixed(0);s+=`<path d="M${x} -20l${w} ${w}"/>`}
  return s}
function emScene(k){const H=k==='today'?300:232,p=EM_ROUTES[k]||EM_ROUTES.plan;
  let t=1;if(k==='today'){const d=new Date(),h=d.getHours()+d.getMinutes()/60;t=Math.max(.06,Math.min(.97,(h-6)/17))}
  else if(k==='plan'){t=(((new Date().getDay()+6)%7)+.5)/7}
  const done=emCut(p,t),at=done[done.length-1],a=p[0],z=p[p.length-1];
  return`<svg class="ember-map" viewBox="0 0 390 ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <g class="ember-st">${emStreets(k.length*29+k.charCodeAt(0),H)}</g>
    <g class="ember-rt"><polyline class="b" points="${emPts(p)}"/><polyline class="a" points="${emPts(done)}"/>
      <circle class="n0" cx="${a[0]}" cy="${a[1]}" r="5"/><circle class="n1" cx="${z[0]}" cy="${z[1]}" r="5"/>
      ${t<1?`<circle class="r" cx="${at[0].toFixed(1)}" cy="${at[1].toFixed(1)}" r="12"/><circle class="m" cx="${at[0].toFixed(1)}" cy="${at[1].toFixed(1)}" r="6"/>`:`<circle class="m" cx="${z[0]}" cy="${z[1]}" r="6"/>`}</g></svg>`}

DESIGNS.ember={
  name:'Ember',note:'Black, charcoal, hot orange',chrome:'#000000',
  sw:['#000000','#1D1D1D','#FF4D12','#F4F4F2'],
  scene(k){return dzScene(k,emScene(k))},
  /* the opening: a route is drawn across a black screen, stop by stop, then the screen clears */
  intro(el,api){const W=api.W,H=api.H,A=api.A,OUT='cubic-bezier(.2,.8,.2,1)';
    const sx=W/390,oy=H*.5-200,P=EM_ROUTES.today.map(q=>[q[0]*sx,q[1]+oy]);
    let h='<div class="ember-ig"></div>',segs=[];
    for(let i=1;i<P.length;i++){const dx=P[i][0]-P[i-1][0],dy=P[i][1]-P[i-1][1],len=Math.hypot(dx,dy),ang=Math.atan2(dy,dx)*180/Math.PI;
      segs.push({len,ang});h+=`<i class="ember-is" style="left:${P[i-1][0].toFixed(1)}px;top:${(P[i-1][1]-1.5).toFixed(1)}px;width:${(len+1.5).toFixed(1)}px;transform:rotate(${ang.toFixed(2)}deg) scaleX(0)"></i>`}
    const a=P[0],z=P[P.length-1];
    h+=`<i class="ember-in a" style="left:${a[0]-7}px;top:${a[1]-7}px"></i><i class="ember-in z" style="left:${z[0]-9}px;top:${z[1]-9}px"></i><b class="ember-iw" style="left:${a[0]-7}px;top:${a[1]-74}px">Life</b>`;
    el.innerHTML=h;
    const tot=segs.reduce((s,x)=>s+x.len,0),DRAW=980,T0=260;let t=T0;
    A(el.querySelector('.ember-ig'),[{opacity:0},{opacity:1}],{duration:500,easing:'ease-out',fill:'both'});
    A(el.querySelector('.ember-in.a'),[{opacity:0,transform:'scale(.4)'},{opacity:1,transform:'none'}],{duration:260,delay:60,easing:OUT,fill:'both'});
    A(el.querySelector('.ember-iw'),[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:420,delay:140,easing:OUT,fill:'both'});
    [...el.querySelectorAll('.ember-is')].forEach((n,i)=>{const d=DRAW*segs[i].len/tot,r=`rotate(${segs[i].ang.toFixed(2)}deg)`;
      A(n,[{transform:r+' scaleX(0)'},{transform:r+' scaleX(1)'}],{duration:d,delay:t,easing:'linear',fill:'both'});t+=d});
    A(el.querySelector('.ember-in.z'),[{opacity:0,transform:'scale(.4)'},{opacity:1,transform:'none'}],{duration:260,delay:t-40,easing:OUT,fill:'both'});
    const OUT_AT=t+300;
    api.reveal(OUT_AT-80);
    A(el,[{opacity:1},{opacity:0}],{duration:380,delay:OUT_AT,easing:'ease-out',fill:'forwards'});
    return OUT_AT+380}
};
const S=dzSel('ember')+'[data-design]';
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-ember">
@import url("https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@400;500;600&display=swap");
${S}{
  --bg:#000000; --surface:#121212; --surface2:#1E1E1E; --line:rgb(255 255 255 / .09); --ink:#F4F4F2; --ink2:#DADAD7; --muted:#A6A6A3;
  --accent:#FF4D12; --accent-ink:#0A0A0A;
  --paper:#171717; --paper-ink:#F4F4F2; --paper-sub:#A9A9A6; --paper-2:#2A2A2A; --paper-line:rgb(255 255 255 / .10);
  --ptile:#000000; --ptile-ink:#F4F4F2; --ptile-sub:#A6A6A3;
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --bar:#101010; --bar-ink:#9C9C99; --late:#FF8A66; --soon:#FFB36B; --good:#8FD6A0;
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:#121212; --pf2:#121212; --pin:#1E1E1E; --pin2:#1E1E1E; --pedge:transparent; --pedge2:transparent;
  --sh0:#000; --sh1:#000; --sh2:#000; --sh3:#000;
  --ember-d:'Barlow Semi Condensed','SF Pro Display',-apple-system,BlinkMacSystemFont,'Inter',system-ui,'Segoe UI',Roboto,sans-serif;
  --ember-hl:inset 0 1px 0 rgb(255 255 255 / .07),inset 0 0 0 1px rgb(255 255 255 / .06);
  --ember-up:inset 0 1px 0 rgb(255 255 255 / .09),inset 0 0 0 1px rgb(255 255 255 / .06),0 1px 2px rgb(0 0 0 / .5),0 14px 24px -16px rgb(0 0 0 / .9);
  color-scheme:dark;
}
${S},${S} body{background:#000!important}
${S} #sgx.dzx{background:#000}
${S} body::before{display:none!important}

/* ---- type: the system face for reading, a semi-condensed face for headlines and every number ---- */
${S} .sghd .sgl>i,${S} h2,${S} #view h2,${S} #top h2,${S} h3,${S} #sheetBody h3,${S} .sheet h3 em,
${S} :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.sgt .n,.dl .cd-l span,.dl .cd-l small,.caf-st b,.wk-top b){font-family:var(--ember-d)!important}
${S} .sghd .sgl>i{font-weight:500;font-size:clamp(44px,13.8vw,58px);line-height:.98;letter-spacing:-.012em;color:#F4F4F2;text-shadow:none}
${S} .sghd .sgl.sg2>i{color:#FF4D12}
${S} h2,${S} #view h2,${S} #top h2{font-weight:500;font-size:24px;letter-spacing:0;line-height:1.15}
${S} h3,${S} #sheetBody h3{font-weight:500;font-size:28px;letter-spacing:0}
${S} :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.sgt .n,.dl .cd-l span,.dl .cd-l small,.caf-st b){font-weight:500!important;letter-spacing:0!important}
${S} #view .sgt.big .n,${S} #view .sgt.kc .n{font-family:var(--ember-d)!important;font-weight:500!important;letter-spacing:-.01em!important}
${S} #view .sgt.big .n{font-size:52px!important}
${S} #view .sgt.big:not(.wk) .n{font-size:58px!important}
${S} #view .sgt.kc .n{font-size:32px;line-height:1}
${S} .sgt .n{font-size:28px}
${S} .sgt.s .n{font-size:25px}
${S} .rt,${S} ul.rml>li.rmd .rt{font-weight:560}
${S} .wk-top b{font-weight:500;font-size:21px}

/* ---- top bar ---- */
${S}:not(.sg-over) #top .ib{background:#141414;color:#F4F4F2;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .08)!important}
${S} .ib{background:#141414;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .08)!important}
${S} .av,${S}:not(.sg-over) #top .av{background:#F4F4F2;color:#0A0A0A;font-weight:600}
${S}:not(.sg-over) #top .hello h1,${S}:not(.sg-over) #top .hello h1 em{color:#F4F4F2!important}
${S}:not(.sg-over) #top .hello .cap,${S}:not(.sg-over) #top .hello h1 .hl1{color:#A6A6A3!important}
${S} .badge{background:#FF4D12;color:#0A0A0A;font-weight:700;box-shadow:0 0 0 3px #000}
${S}:not(.sg-over) #top .badge{box-shadow:0 0 0 3px #000}
${S}.sg-over .top{background:#000!important;box-shadow:inset 0 -1px 0 rgb(255 255 255 / .07)}
${S}.sg-over body::after{background:#000}

/* ---- the scene: street plan and route ---- */
${S} .sgscene.dz{background:#000}
${S} .ember-map{position:absolute;left:0;right:0;bottom:0;width:100%;height:300px;display:block}
${S} .sgscene.dz:not([data-k="today"]) .ember-map{height:232px}
${S} .ember-st{fill:none;stroke:#fff;stroke-opacity:.075;stroke-width:1;vector-effect:non-scaling-stroke}
${S} .ember-rt polyline{fill:none;stroke-width:3;stroke-linejoin:round;stroke-linecap:round}
${S} .ember-rt .b{stroke:#333332}
${S} .ember-rt .a{stroke:#FF4D12}
${S} .ember-rt .n0{fill:#000;stroke:#FF4D12;stroke-width:2.5}
${S} .ember-rt .n1{fill:#000;stroke:#6E6E6B;stroke-width:2.5}
${S} .ember-rt .m{fill:#FF4D12;stroke:#000;stroke-width:3}
${S} .ember-rt .r{fill:none;stroke:#FF4D12;stroke-opacity:.38;stroke-width:1.5}
${S} .sgpill{background:#161616;color:#F4F4F2;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .09);font-weight:560}
${S} .sgpill b{background:#FF4D12;color:#0A0A0A;font-weight:700}
${S} .sgcap{background:#000;box-shadow:inset 0 1px 0 rgb(255 255 255 / .12)}
${S} .sgcap i{background:rgb(255 255 255 / .22)}
@supports (animation-timeline:scroll()){
  ${S} .ember-st{animation:sgp22 linear both;animation-timeline:--sg;animation-range:0 460px}
  ${S} .ember-rt{animation:sgp10 linear both;animation-timeline:--sg;animation-range:0 460px}
}
${S}[data-motion="off"] :is(.ember-st,.ember-rt){animation:none}
@media (prefers-reduced-motion:reduce){${S} :is(.ember-st,.ember-rt){animation:none}}

/* ---- surfaces: charcoal steps, a hairline, a lit top edge ---- */
${S} #view :is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat,ul.list.rml),${S} .sgt:not(.big):not(.kc),${S} .chip:not(.on),${S} .link{box-shadow:var(--ember-hl)!important}
${S} .hero,${S} .hero[class*=" h-"],${S} .journ-hero{box-shadow:var(--ember-hl)!important}
${S} .hero .pill.light,${S} .hero .pill.light *{color:#0A0A0A!important}

/* ---- Today's tiles ---- */
${S} .sgt{background:#121212}
${S} .sgt.big{background:#171717;color:#F4F4F2;box-shadow:var(--ember-up)!important}
${S} #view .sgt.big .v small{color:#A9A9A6;opacity:1}
${S} .sgwk .bar{background:#2E2E2E}
${S} .sgwk .d.on .bar{background:#FF4D12}
${S} .sgwk .lb{color:#A9A9A6}
${S} .sgwk .d.on .lb{color:#F4F4F2}
${S} .sgring circle{stroke:#2E2E2E}
${S} .sgring .a{stroke:#FF4D12}
${S} .sgt.kc{background:#FF4D12;color:#0A0A0A;box-shadow:inset 0 1px 0 rgb(255 255 255 / .28),0 1px 2px rgb(0 0 0 / .5),0 14px 24px -16px rgb(0 0 0 / .9)}
${S} .sgt.kc .l{color:rgb(10 10 10 / .86)}
${S} .sgt.kc .sgbar{background:rgb(0 0 0 / .2)}
${S} .sgt.kc .sgbar i{background:#0A0A0A}
${S} .sgbar{background:#2A2A2A}
${S} .sgbento .sgacts .pill.light{background:#F4F4F2!important;color:#0A0A0A!important}
${S} .sgbento .sgacts .pill.glassy{background:#121212!important;color:#F4F4F2!important;box-shadow:var(--ember-hl)!important}

/* ---- the bar and the + button ---- */
${S} .tabs{background:#101010;box-shadow:inset 0 1px 0 rgb(255 255 255 / .08),inset 0 0 0 1px rgb(255 255 255 / .08),0 1px 2px rgb(0 0 0 / .6),0 18px 30px -12px rgb(0 0 0 / .95)!important}
${S} .tabs .ind,${S} .tabs .ind.lens{background:#262626;box-shadow:inset 0 1px 0 rgb(255 255 255 / .10)}
${S} .tabs button{color:#9C9C99}
${S} .tabs button.on,${S} .tabs button.under{color:#FF6A36!important}
${S} .tabs.lensing button.on{color:#9C9C99!important}
${S} .tabs .ind.lens .lmag,${S} .tabs .ind.lens .lmag *{color:#FF6A36!important}
${S} .fab{background:#FF4D12!important;color:#0A0A0A;box-shadow:inset 0 1px 0 rgb(255 255 255 / .32),0 1px 2px rgb(0 0 0 / .6),0 16px 26px -12px rgb(0 0 0 / .95)}
${S} .fab svg{color:#0A0A0A;stroke:#0A0A0A}

/* ---- controls ---- */
${S} .chip.on,${S} .chip[aria-pressed="true"],${S} .jg-chips .chip[aria-pressed="true"]{background:#F4F4F2!important;color:#0A0A0A!important}
${S} .seg2{background:#101010;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .08)}
${S} #view .card-s .seg2,${S} .sheet .seg2{background:#000}
${S} .seg2 button{color:#A6A6A3}
${S} .seg2 button[aria-pressed="true"]{background:#F4F4F2;color:#0A0A0A}
${S} .primary{background:#FF4D12;color:#0A0A0A;font-weight:600;box-shadow:inset 0 1px 0 rgb(255 255 255 / .3)}
${S} .secondary{background:#1E1E1E;color:#F4F4F2;box-shadow:var(--ember-hl)}
${S} input,${S} textarea,${S} select{background:#1A1A1A;color:#F4F4F2;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .08)}
${S} select{background-color:#1A1A1A!important;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .08)!important}
${S} input:focus,${S} textarea:focus{box-shadow:inset 0 0 0 2px #FF4D12}
${S} input::placeholder,${S} textarea::placeholder{color:#8C8C89;opacity:1}
${S} .cal-f button{min-height:44px}
${S} .wk-nav{width:44px;height:44px;background:#1E1E1E;box-shadow:var(--ember-hl)}
${S} .chk.on i{background:#FF4D12;border-color:#FF4D12;color:#0A0A0A}
${S} .glet{color:#FF8A66!important}

/* ---- sheets ---- */
${S} .wrap .scrim{background:rgb(0 0 0 / .72)}
${S} .sheet{background:#0E0E0E;box-shadow:inset 0 1px 0 rgb(255 255 255 / .12),inset 0 0 0 1px rgb(255 255 255 / .05)}
${S} .grab{background:rgb(255 255 255 / .22)}
${S} .x{background:#1E1E1E;box-shadow:var(--ember-hl)}
${S} .sheet .navrow,${S} .dzr,${S} .dzo{background:#191919}
${S} .dzr,${S} .dzo{box-shadow:var(--ember-hl)}
${S} .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 2px #FF4D12}
${S} .sheet .navrow .ico{background:#000;color:#F4F4F2}
${S} .qbar{background:#1A1A1A;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .08)}
${S} .qbar input{box-shadow:none;background:transparent}
${S} .qbar button{background:#F4F4F2;color:#0A0A0A}
/* the + sheet: charcoal keys, every icon in the one orange */
${S} .ad-big{background:linear-gradient(180deg,#232323,#1A1A1A 70%);box-shadow:var(--ember-up)}
${S} .ad-big .ad-i{background:#000;color:#FF4D12;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .10)}
${S} .ad-pill{background:linear-gradient(180deg,#212121,#1A1A1A);box-shadow:inset 0 1px 0 rgb(255 255 255 / .09),inset 0 0 0 1px rgb(255 255 255 / .06),0 1px 2px rgb(0 0 0 / .5)}
${S} .ad-pill .ad-i{background:#000;color:#FF4D12;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .08)}
${S} .ad-h i{background:#FF4D12}
${S} .ad-big:active,${S} .ad-pill:active{box-shadow:inset 0 0 0 1px rgb(255 255 255 / .06)}
/* caffeine */
${S} .caf-di{background:#000;color:#FF4D12;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .08)}
${S} .caf-l,${S} .caf-er,${S} .caf-dd{background:#191919}
${S} .caf-l button[aria-pressed="true"]{background:#262626}
${S} .caf-rc svg{color:#FF4D12}
${S} .cg-l,${S} .cg-l.hot{stroke:#FF4D12}
${S} .cg-dot{fill:#FF4D12;stroke:#121212}
${S} .cg-wired{fill:#FF4D12}
${S} .cg-m.bed path{stroke:#C9C9C6}${S} .cg-m.bed text{fill:#C9C9C6}${S} .cg-z circle{fill:#C9C9C6}${S} .cg-z svg path{fill:#0A0A0A}
${S} .cg-as{color:#C9C9C6}

/* ---- calendar ---- */
${S} .wk.card-s{background:#121212;box-shadow:var(--ember-up)!important}
${S} .wk .blk{background:#242424!important;border-left-color:#8C8C89;color:#F4F4F2!important}
${S} .wk .blk.k-task,${S} .wk .blk.due,${S} .wk .blk.k-due{border-left-color:#FF4D12}
${S} .mgrid .mc .dots i{background:#8C8C89}
${S} .mgrid .mc .dots i.due{background:#FF4D12}
${S} .mc.on,${S} .wd.on{background:#F4F4F2;color:#0A0A0A}
${S} .mc.on .dots i:not(.due){background:#55554F}
${S} .mc.on.today b,${S} .wd.on.today b{color:#0A0A0A}
${S} .wd.on span{color:#55554F}
${S} .mc.today:not(.on) b,${S} .wd.today:not(.on) b{color:#FF6A36}
${S} .wk .wcol.on{background:rgb(255 255 255 / .045)!important}
${S} .wd i.has{background:#FF4D12;color:#0A0A0A}

/* ---- toast ---- */
${S} .toast,${S} .tip{background:#F4F4F2;color:#0A0A0A;box-shadow:0 1px 2px rgb(0 0 0 / .5),0 16px 28px -12px rgb(0 0 0 / .9)}

/* ---- the opening ---- */
${S} .ember-ig{position:absolute;inset:0;opacity:0;background-image:linear-gradient(rgb(255 255 255 / .06) 1px,transparent 1px),linear-gradient(90deg,rgb(255 255 255 / .06) 1px,transparent 1px);background-size:78px 78px;background-position:22px 30px}
${S} .ember-is{position:absolute;height:3px;border-radius:999px;background:#FF4D12;transform-origin:1.5px 50%;will-change:transform}
${S} .ember-in{position:absolute;width:14px;height:14px;border-radius:50%;background:#000;box-shadow:inset 0 0 0 3px #FF4D12;opacity:0}
${S} .ember-in.z{width:18px;height:18px;background:#FF4D12;box-shadow:0 0 0 3px #000}
${S} .ember-iw{position:absolute;font:500 44px/1 var(--ember-d);letter-spacing:-.01em;color:#F4F4F2;opacity:0}
/* ---- sizes: nothing you tap is under 44px ---- */
${S} .mgrid{gap:2px}
${S} .mgrid .mc{aspect-ratio:auto;min-height:46px}
${S} .mgrid .mc.out{opacity:1}
${S} .mgrid .mc.out b{opacity:1;color:#8E8E8B}
${S} .mgrid .mc.out .dots{opacity:.55}
${S} .cw-more{min-height:44px}
${S} .seg2 button{height:44px}
${S} .qbar button{min-width:44px;min-height:44px}
${S} .ilq{position:relative;height:36px;background:#1E1E1E;color:#F4F4F2;font-weight:600;box-shadow:var(--ember-hl)}
${S} .ilq::after{content:"";position:absolute;inset:-5px -2px}
${S} #tryNext{background:#FF4D12!important;color:#0A0A0A!important;font-weight:600!important}
${S} #view .tchip{box-shadow:inset 0 1px 0 rgb(255 255 255 / .06)!important}
${S} .cw-b{background:rgb(255 255 255 / .08)!important}
</style>`);
}
