/* design: graphite
   Warm mid-to-dark greys with a matte grain, raised keys and inset wells, one red-orange.
   The backdrop is a selector dial: five detents for the five tabs, and the pointer sits on the one you are in. */
{
const GR_NOISE="url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 -.2'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='.11'/%3E%3C/svg%3E\")";
const GR_TABS=['today','plan','work','health','mind'],GR_DET=[-64,-32,0,32,64];
/* the dial, drawn around 0,0 with radius R; ang = where the pointer rests */
function grDial(R,ang,id){let t='';
  for(let i=0;i<72;i++){const a=i*5,big=i%6===0;t+=`<path d="M0 ${-(R+(big?15:11))}V${-(R+5)}" transform="rotate(${a})"${big?' class="b"':''}/>`}
  const det=GR_DET.map(a=>`<circle cx="0" cy="${-(R+24)}" r="${a===ang?3.4:2.4}" class="${a===ang?'on':''}" transform="rotate(${a})"/>`).join('');
  return`<defs><linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#45433F"/><stop offset="1" stop-color="#2A2927"/></linearGradient>
    <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2B2A28"/><stop offset="1" stop-color="#3A3835"/></linearGradient>
    <radialGradient id="${id}s" cx=".5" cy=".5" r=".5"><stop offset=".78" stop-color="#000" stop-opacity=".42"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
    <g class="graphite-tk">${t}</g><g class="graphite-dt">${det}</g>
    <circle r="${R+26}" cy="14" fill="url(#${id}s)" transform="scale(1.12)"/>
    <circle r="${R}" fill="url(#${id}a)"/><circle r="${R-.6}" class="graphite-rim"/>
    <circle r="${R-13}" fill="url(#${id}b)"/><circle r="${R-26}" fill="url(#${id}a)"/><circle r="${R-26.6}" class="graphite-rim"/>
    <g class="graphite-pt" style="--to:${ang}deg"><path d="M0 ${-(R-5)}V${-(R-23)}"/></g>`}
function grScene(k){const H=k==='today'?300:232,ang=GR_DET[Math.max(0,GR_TABS.indexOf(k))],c=k==='today'?[306,226,92]:[314,186,68];
  return`<i class="graphite-gn"></i><svg class="graphite-dial" viewBox="0 0 390 ${H}" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><g transform="translate(${c[0]} ${c[1]})">${grDial(c[2],ang,'grD'+k)}</g></svg>`}

DESIGNS.graphite={
  name:'Graphite',note:'Matte greys, red-orange',chrome:'#262523',
  sw:['#262523','#3A3835','#FF5C35','#EFECE7'],
  scene(k){return dzScene(k,grScene(k))},
  /* the opening: a dial on a dark plate turns half a rotation and settles on its mark, the mark lights, the plate fades */
  intro(el,api){const W=api.W,H=api.H,A=api.A,OUT='cubic-bezier(.16,.84,.24,1)',R=Math.min(104,W*.27);
    const B=R+44;
    el.innerHTML=`<i class="graphite-gn"></i><svg class="graphite-id" viewBox="${-B} ${-B} ${2*B} ${2*B}" style="width:${2*B}px;height:${2*B}px;margin:${-B}px 0 0 ${-B}px" aria-hidden="true"><g class="graphite-ig">${grDial(R,0,'grI')}</g></svg><b class="graphite-iw" style="top:calc(50% + ${B+14}px)">Life</b>`;
    const g=el.querySelector('.graphite-ig'),pt=el.querySelector('.graphite-pt'),on=el.querySelector('.graphite-dt .on'),tk=el.querySelector('.graphite-tk');
    pt.style.animation='none';
    A(g,[{opacity:0,transform:'scale(.94)'},{opacity:1,transform:'none'}],{duration:420,easing:OUT,fill:'both'});
    A(tk,[{transform:'rotate(-40deg)'},{transform:'none'}],{duration:1150,delay:80,easing:OUT,fill:'both'});
    A(pt,[{transform:'rotate(-170deg)'},{transform:'rotate(0deg)'}],{duration:1050,delay:180,easing:OUT,fill:'both'});
    A(pt,[{opacity:.35},{opacity:1}],{duration:260,delay:1130,easing:'ease-out',fill:'both'});
    A(on,[{opacity:.2},{opacity:1}],{duration:260,delay:1180,easing:'ease-out',fill:'both'});
    A(el.querySelector('.graphite-iw'),[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:420,delay:760,easing:OUT,fill:'both'});
    const T=1560;api.reveal(T-60);
    A(el,[{opacity:1},{opacity:0}],{duration:400,delay:T,easing:'ease-out',fill:'forwards'});
    return T+400}
};
const S=dzSel('graphite')+'[data-design]';
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-graphite">
${S}{
  --bg:#262523; --surface:#302F2C; --surface2:#3B3936; --line:rgb(255 255 255 / .09); --ink:#EFECE7; --ink2:#DAD6CF; --muted:#B9B4AC;
  --accent:#FF5C35; --accent-ink:#190B05;
  --paper:#CFCBC3; --paper-ink:#1B1A18; --paper-sub:#4A4743; --paper-2:#B9B5AD; --paper-line:rgb(0 0 0 / .14);
  --ptile:#262523; --ptile-ink:#EFECE7; --ptile-sub:#B9B4AC;
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --bar:#1C1B19; --bar-ink:#A8A39B; --late:#FF9478; --soon:#F2B36B; --good:#93D2A4;
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:#302F2C; --pf2:#302F2C; --pin:#3B3936; --pin2:#3B3936; --pedge:transparent; --pedge2:transparent;
  --sh0:#262523; --sh1:#262523; --sh2:#262523; --sh3:#262523;
  --graphite-n:${GR_NOISE};
  --graphite-up:inset 0 1px 0 rgb(255 255 255 / .09),inset 0 -1px 0 rgb(0 0 0 / .25),0 1px 2px rgb(0 0 0 / .3),0 12px 20px -14px rgb(0 0 0 / .65);
  --graphite-key:inset 0 1px 0 rgb(255 255 255 / .12),inset 0 -1px 0 rgb(0 0 0 / .3),0 1px 2px rgb(0 0 0 / .35),0 8px 14px -10px rgb(0 0 0 / .6);
  --graphite-well:inset 0 1px 3px rgb(0 0 0 / .55),inset 0 0 0 1px rgb(0 0 0 / .25),0 1px 0 rgb(255 255 255 / .06);
  color-scheme:dark;
}
${S},${S} body{background:#262523 var(--graphite-n)!important}
${S} #sgx.dzx{background:#201F1D}
${S} body::before{display:none!important}

/* ---- type ---- */
${S} .sghd .sgl>i{font-weight:600;font-size:clamp(38px,12vw,50px);line-height:1.03;letter-spacing:-.035em;color:#EFECE7;text-shadow:none}
${S} .sghd .sgl.sg2>i{color:#B9B4AC}
${S} h2,${S} #view h2,${S} #top h2{font-weight:600;font-size:20px;letter-spacing:-.02em}
${S} h3,${S} #sheetBody h3{font-weight:600;letter-spacing:-.025em}
${S} :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.sgt .n,.dl .cd-l span,.dl .cd-l small){font-weight:600!important;letter-spacing:-.02em!important}

/* ---- top bar ---- */
${S} .ib,${S}:not(.sg-over) #top .ib{background:linear-gradient(180deg,#403E3A,#33312E);color:#EFECE7;box-shadow:var(--graphite-key)!important}
${S} .av,${S}:not(.sg-over) #top .av{background:linear-gradient(180deg,#DAD6CE,#BFBBB3);color:#1B1A18;font-weight:700;box-shadow:inset 0 1px 0 rgb(255 255 255 / .5),0 1px 2px rgb(0 0 0 / .35),0 8px 14px -10px rgb(0 0 0 / .6)}
${S}:not(.sg-over) #top .hello h1,${S}:not(.sg-over) #top .hello h1 em{color:#EFECE7!important}
${S}:not(.sg-over) #top .hello .cap,${S}:not(.sg-over) #top .hello h1 .hl1{color:#B9B4AC!important}
${S} .badge,${S}:not(.sg-over) #top .badge{background:#FF5C35;color:#190B05;font-weight:700;box-shadow:0 0 0 3px #262523}
${S}.sg-over .top{background:#262523 var(--graphite-n)!important;box-shadow:inset 0 -1px 0 rgb(0 0 0 / .35),0 1px 0 rgb(255 255 255 / .04)}
${S}.sg-over body::after{background:#262523}

/* ---- the scene: the selector dial ---- */
${S} .sgscene.dz{background:#201F1D}
${S} .graphite-gn{position:absolute;inset:0;background-image:var(--graphite-n);pointer-events:none}
${S} .graphite-dial{position:absolute;left:0;right:0;bottom:0;width:100%;height:300px;display:block}
${S} .sgscene.dz:not([data-k="today"]) .graphite-dial{height:232px}
${S} .graphite-tk path{stroke:#5F5B55;stroke-width:1.5;stroke-linecap:round}
${S} .graphite-tk path.b{stroke:#8C877F;stroke-width:2}
${S} .graphite-dt circle{fill:#55514C}
${S} .graphite-dt circle.on{fill:#FF5C35}
${S} .graphite-rim{fill:none;stroke:#fff;stroke-opacity:.10;stroke-width:1}
${S} .graphite-pt path{stroke:#FF5C35;stroke-width:4;stroke-linecap:round}
${S} .graphite-pt{transform:rotate(var(--to));animation:graphite-turn .7s cubic-bezier(.16,.84,.24,1) both}
@keyframes graphite-turn{from{transform:rotate(calc(var(--to) - 34deg))}to{transform:rotate(var(--to))}}
${S}[data-motion="off"] .graphite-pt{animation:none}
@media (prefers-reduced-motion:reduce){${S} .graphite-pt{animation:none}}
${S} .sgpill{background:linear-gradient(180deg,#403E3A,#33312E);color:#EFECE7;box-shadow:var(--graphite-key)}
${S} .sgpill b{background:#FF5C35;color:#190B05;font-weight:700}
${S} .sgcap{background:#262523 var(--graphite-n);box-shadow:inset 0 1px 0 rgb(255 255 255 / .10),0 -12px 24px -12px rgb(0 0 0 / .6)}
${S} .sgcap i{background:#161514;box-shadow:0 1px 0 rgb(255 255 255 / .08)}
@supports (animation-timeline:scroll()){
  ${S} .graphite-dial{animation:sgp22 linear both;animation-timeline:--sg;animation-range:0 460px}
}
${S}[data-motion="off"] .graphite-dial{animation:none}
@media (prefers-reduced-motion:reduce){${S} .graphite-dial{animation:none}}

/* ---- surfaces: matte plates that sit proud of the page ---- */
${S} #view :is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat,ul.list.rml),${S} .sgt:not(.big):not(.kc){background:#302F2C var(--graphite-n)!important;box-shadow:var(--graphite-up)!important}
${S} #view .card-s :is(.card-s,.habit,.tile,.stat,.ts-tile,.hstat,.tchip,.row,.empty,.tcard),${S} #view .sec[data-shade] .card-s :is(.card-s,.habit,.stat,.ts-tile,.hstat,.tchip){background:#3B3936!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .07)!important}
${S} #view ul.rml>li.row.rmd{background:transparent!important}
${S} .chip:not(.on),${S} .link{background:linear-gradient(180deg,#3D3B38,#32302D);box-shadow:var(--graphite-key)!important}
${S} #view .card-s .chip:not(.on):not([aria-pressed="true"]),${S} .sheet .chip:not(.on):not([aria-pressed="true"]),${S} #view .card-s .link{background:linear-gradient(180deg,#484541,#3C3A36)}
${S} .hero,${S} .hero[class*=" h-"],${S} .journ-hero{background:#CFCBC3 var(--graphite-n)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .55),inset 0 -1px 0 rgb(0 0 0 / .18),0 1px 2px rgb(0 0 0 / .3),0 16px 26px -16px rgb(0 0 0 / .7)!important;--late:#A3300F}
${S} .hero .pill.light,${S} .hero[class*=" h-"]:not(.h-today) .pill.light{background:#FF5C35!important;color:#190B05!important}
${S} .hero .pill.light *{color:#190B05!important}

/* ---- Today's tiles: one pale readout, one lit key ---- */
${S} .sgt.big{background:#CFCBC3 var(--graphite-n);color:#1B1A18;box-shadow:inset 0 1px 0 rgb(255 255 255 / .55),inset 0 -1px 0 rgb(0 0 0 / .18),inset 0 0 0 1px rgb(0 0 0 / .06),0 1px 2px rgb(0 0 0 / .3),0 14px 22px -14px rgb(0 0 0 / .7)!important}
${S} .sgt.big .l,${S} #view .sgt.big .v small{color:#4A4743;opacity:1}
${S} .sgwk .bar{background:#B3AFA7;box-shadow:inset 0 1px 1px rgb(0 0 0 / .18)}
${S} .sgwk .d.on .bar{background:#F04A22;box-shadow:none}
${S} .sgwk .lb{color:#4A4743}
${S} .sgwk .d.on .lb{color:#1B1A18}
${S} .sgring circle{stroke:#B3AFA7}
${S} .sgring .a{stroke:#F04A22}
${S} .sgt.kc{background:linear-gradient(180deg,#FF6A45,#F04A22);color:#190B05;box-shadow:inset 0 1px 0 rgb(255 255 255 / .35),inset 0 -1px 0 rgb(0 0 0 / .2),0 1px 2px rgb(0 0 0 / .35),0 14px 22px -14px rgb(0 0 0 / .7)}
${S} .sgt.kc .l{color:#190B05}
${S} .sgt.kc .sgbar{background:rgb(25 11 5 / .24);box-shadow:inset 0 1px 1px rgb(0 0 0 / .2)}
${S} .sgt.kc .sgbar i{background:#190B05}
${S} .sgbar{background:#1C1B19;box-shadow:inset 0 1px 2px rgb(0 0 0 / .5),0 1px 0 rgb(255 255 255 / .05)}
${S} .sgbar i{background:#EFECE7}
${S} .sgbento .sgacts .pill.light{background:linear-gradient(180deg,#E3DFD8,#C8C4BC)!important;color:#1B1A18!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .6),0 1px 2px rgb(0 0 0 / .35),0 8px 14px -10px rgb(0 0 0 / .6)!important}
${S} .sgbento .sgacts .pill.glassy{background:linear-gradient(180deg,#403E3A,#33312E)!important;color:#EFECE7!important;box-shadow:var(--graphite-key)!important}

/* ---- the bar is a well, the selected tab a raised key with a lamp; the + is the one lit key ---- */
${S} .tabs{background:#1C1B19;box-shadow:inset 0 2px 4px rgb(0 0 0 / .6),inset 0 0 0 1px rgb(0 0 0 / .4),0 1px 0 rgb(255 255 255 / .07),0 16px 26px -14px rgb(0 0 0 / .8)!important}
${S} .tabs .ind,${S} .tabs .ind.lens{background:linear-gradient(180deg,#4A4743,#383633);box-shadow:inset 0 1px 0 rgb(255 255 255 / .14),inset 0 -1px 0 rgb(0 0 0 / .3),0 2px 4px rgb(0 0 0 / .5)}
${S} .tabs button{color:#A8A39B}
${S} .tabs button.on,${S} .tabs button.under{color:#EFECE7!important}
${S} .tabs.lensing button.on{color:#A8A39B!important}
${S} .tabs .ind.lens .lmag,${S} .tabs .ind.lens .lmag *{color:#EFECE7!important}
${S} .fab{background:linear-gradient(180deg,#FF6A45,#EE4A22)!important;background-image:linear-gradient(180deg,#FF6A45,#EE4A22)!important;color:#190B05;box-shadow:inset 0 1px 0 rgb(255 255 255 / .38),inset 0 -2px 0 rgb(0 0 0 / .18),0 2px 3px rgb(0 0 0 / .45),0 16px 24px -12px rgb(0 0 0 / .8)}
${S} .fab svg{color:#190B05;stroke:#190B05}

/* ---- controls ---- */
${S} .chip.on,${S} .chip[aria-pressed="true"],${S} .jg-chips .chip[aria-pressed="true"]{background:linear-gradient(180deg,#E3DFD8,#C8C4BC)!important;color:#1B1A18!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .6),0 1px 2px rgb(0 0 0 / .35)}
${S} .chip.on .ico{background:#1B1A18;color:#EFECE7}
${S} .ico{background:#22211F;color:#EFECE7;box-shadow:inset 0 1px 2px rgb(0 0 0 / .5),0 1px 0 rgb(255 255 255 / .05)}
${S} .seg2,${S} #view .card-s .seg2,${S} .sheet .seg2{background:#1C1B19;box-shadow:var(--graphite-well)}
${S} .seg2 button{color:#B9B4AC}
${S} .seg2 button[aria-pressed="true"]{background:linear-gradient(180deg,#4F4C48,#3D3B37);color:#EFECE7;box-shadow:inset 0 1px 0 rgb(255 255 255 / .14),inset 0 -1px 0 rgb(0 0 0 / .3),0 2px 4px rgb(0 0 0 / .5)}
${S} .primary{background:linear-gradient(180deg,#FF6A45,#EE4A22);color:#190B05;font-weight:650;box-shadow:inset 0 1px 0 rgb(255 255 255 / .35),inset 0 -1px 0 rgb(0 0 0 / .2),0 1px 2px rgb(0 0 0 / .4),0 12px 18px -12px rgb(0 0 0 / .7)}
${S} .secondary{background:linear-gradient(180deg,#47443F,#3A3835);color:#EFECE7;box-shadow:var(--graphite-key)}
${S} :is(.primary,.secondary,.pill,.link):disabled,${S} .jg-row .primary:disabled{background:#33312E!important;color:#A8A39B!important;box-shadow:none!important}
${S} input,${S} textarea,${S} select{background:#1F1E1C;color:#EFECE7;box-shadow:var(--graphite-well)}
${S} select{background-color:#1F1E1C!important;box-shadow:var(--graphite-well)!important}
${S} input:focus,${S} textarea:focus{box-shadow:inset 0 1px 3px rgb(0 0 0 / .55),inset 0 0 0 2px #FF5C35}
${S} input::placeholder,${S} textarea::placeholder{color:#9A958D;opacity:1}
${S} .cal-f button{min-height:44px}
${S} .wk-nav{width:44px;height:44px;background:linear-gradient(180deg,#4A4743,#3C3A36);box-shadow:var(--graphite-key)}
${S} .chk i{border-color:#8C877F;background:#1F1E1C;box-shadow:inset 0 1px 2px rgb(0 0 0 / .5)}
${S} .chk.on i{background:#FF5C35;border-color:#FF5C35;color:#190B05;box-shadow:none}
${S} .glet{color:#FF9478!important}
${S} .mot .mi{background:#22211F;color:#FF7A57;box-shadow:inset 0 1px 2px rgb(0 0 0 / .5)}
${S} .banner button{background:linear-gradient(180deg,#4A4743,#3C3A36);color:#EFECE7;box-shadow:var(--graphite-key)}
${S} .dl-bar{background:#1C1B19;box-shadow:inset 0 1px 2px rgb(0 0 0 / .5)}
${S} #view .habit .hring{background:radial-gradient(closest-side,#302F2C 80%,transparent 81% 100%),conic-gradient(#FF5C35 var(--p),#1C1B19 0)}
${S} .tip{background:#E3DFD8;color:#1B1A18}
${S} #view .folder.on,${S} #view .folder.card-s.on{background:linear-gradient(180deg,#E3DFD8,#C8C4BC)!important;color:#1B1A18!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .6),0 1px 2px rgb(0 0 0 / .35)!important}
${S} #view .folder.on b,${S} #view .folder.on .cap,${S} #view .folder.on span{color:#1B1A18!important}
${S} #view .folder.on .ico{background:#1B1A18!important;color:#EFECE7!important}
${S} .lvpick .sw-Low{--lc:#A9B6CC}${S} .lvpick .sw-Urgent{--lc:#FF8A7D}${S} .lv-Low{--imp:#A9B6CC}

/* ---- sheets ---- */
${S} .wrap .scrim{background:rgb(12 11 10 / .66)}
${S} .sheet{background:#2B2A27 var(--graphite-n);box-shadow:inset 0 1px 0 rgb(255 255 255 / .12),0 -18px 40px -18px rgb(0 0 0 / .7)}
${S} .grab{background:#161514;box-shadow:0 1px 0 rgb(255 255 255 / .08)}
${S} .x{background:linear-gradient(180deg,#4A4743,#3C3A36);box-shadow:var(--graphite-key)}
${S} .sheet .navrow,${S} .dzr,${S} .dzo{background:#383633}
${S} .sheet .navrow .ico{background:#22211F;color:#EFECE7}
${S} .sheet .navrow:active{background:#42403C}
${S} .dzr,${S} .dzo{box-shadow:var(--graphite-up)}
${S} .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 2px #FF5C35,0 12px 20px -14px rgb(0 0 0 / .65)}
${S} .dzc{color:#FF8A6A}
${S} .sheet .ghost,${S} .sheet [data-introplay]{background:linear-gradient(180deg,#47443F,#3A3835);box-shadow:var(--graphite-key)}
${S} .qbar{background:#1F1E1C;box-shadow:var(--graphite-well)}
${S} .qbar input{box-shadow:none;background:transparent}
${S} .qbar button{background:linear-gradient(180deg,#E3DFD8,#C8C4BC);color:#1B1A18}
${S} .qbi{color:#FF7A57}
/* the + sheet: raised keys with a dark window for the icon */
${S} .ad-big{background:linear-gradient(180deg,#484541,#383633 72%);box-shadow:inset 0 1px 0 rgb(255 255 255 / .13),inset 0 -1px 0 rgb(0 0 0 / .3),0 1px 2px rgb(0 0 0 / .4),0 12px 18px -12px rgb(0 0 0 / .7)}
${S} .ad-big .ad-i{background:#1F1E1C;color:#EFECE7;box-shadow:inset 0 1px 3px rgb(0 0 0 / .6),0 1px 0 rgb(255 255 255 / .07)}
${S} .ad-pill{background:linear-gradient(180deg,#454340,#383633);box-shadow:var(--graphite-key)}
${S} .ad-pill .ad-i{background:#1F1E1C;color:#EFECE7;box-shadow:inset 0 1px 2px rgb(0 0 0 / .55)}
${S} .ad-h i{background:#FF5C35}
${S} .ad-big:active,${S} .ad-pill:active{box-shadow:inset 0 1px 3px rgb(0 0 0 / .5)}
/* caffeine */
${S} .caf-di{background:#1F1E1C;color:#FF7A57;box-shadow:inset 0 1px 2px rgb(0 0 0 / .5)}
${S} .caf-l,${S} .caf-er,${S} .caf-dd{background:#383633}
${S} .caf-l button[aria-pressed="true"]{background:#46433F}
${S} .caf-rc svg{color:#FF7A57}
${S} .caf-er input{background:#1F1E1C}
${S} .cg-l,${S} .cg-l.hot{stroke:#FF5C35}
${S} .cg-dot{fill:#FF5C35;stroke:#302F2C}
${S} .cg-wired{fill:#FF5C35}
${S} .cg-m.bed path{stroke:#D5D0C8}${S} .cg-m.bed text{fill:#D5D0C8}${S} .cg-z circle{fill:#D5D0C8}${S} .cg-z svg path{fill:#1B1A18}
${S} .cg-as{color:#D5D0C8}
${S} .hicog button[aria-pressed="true"]{color:#190B05}

/* ---- calendar ---- */
${S} .wk.card-s{background:#302F2C var(--graphite-n)!important;box-shadow:var(--graphite-up)!important}
${S} .wk .blk{background:#45423E!important;border-left-color:#A8A39B;color:#EFECE7!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .08)!important}
${S} .mgrid .mc .dots i{background:#8C877F}
${S} .mgrid .mc .dots i.due{background:#FF5C35}
${S} .mc.on,${S} .wd.on{background:linear-gradient(180deg,#E3DFD8,#C8C4BC);color:#1B1A18}
${S} .mc.on .dots i:not(.due){background:#5A5650}
${S} .mc.on .dots i.due{background:#E0431D}
${S} .mc.on.today b,${S} .wd.on.today b{color:#1B1A18}
${S} .wd.on span{color:#4A4743}
${S} .mc.today:not(.on) b,${S} .wd.today:not(.on) b{color:#FF8A6A}
${S} .wk .wcol.on{background:rgb(0 0 0 / .16)!important}
${S} .wd i.has{background:#FF5C35;color:#190B05}

/* ---- toast ---- */
${S} .toast{background:linear-gradient(180deg,#E3DFD8,#C8C4BC);color:#1B1A18;box-shadow:inset 0 1px 0 rgb(255 255 255 / .6),0 2px 4px rgb(0 0 0 / .4),0 16px 26px -12px rgb(0 0 0 / .8)}

/* ---- the opening ---- */
${S} .graphite-id{position:absolute;left:50%;top:50%;display:block;overflow:visible}
${S} .graphite-id .graphite-ig,${S} .graphite-id .graphite-tk,${S} .graphite-id .graphite-pt,${S} .graphite-dial .graphite-pt{transform-origin:0 0}
${S} .graphite-iw{position:absolute;left:0;right:0;text-align:center;font:600 30px/1 var(--sgf);letter-spacing:-.03em;color:#EFECE7;opacity:0}
/* ---- sizes: nothing you tap is under 44px ---- */
${S} .mgrid{gap:2px}
${S} .mgrid .mc{aspect-ratio:auto;min-height:46px}
${S} .mgrid .mc.out{opacity:1}
${S} .mgrid .mc.out b{opacity:1;color:#A6A199}
${S} .mgrid .mc.out .dots{opacity:.55}
${S} .cw-more{min-height:44px}
${S} .seg2 button{height:44px}
${S} .qbar button{min-width:44px;min-height:44px}
${S} .ilq{position:relative;height:36px;background:linear-gradient(180deg,#4A4743,#3C3A36);color:#EFECE7;font-weight:600;box-shadow:var(--graphite-key)}
${S} .ilq::after{content:"";position:absolute;inset:-5px -2px}
${S} #tryNext{background:linear-gradient(180deg,#FF6A45,#EE4A22)!important;color:#190B05!important;font-weight:600!important}
${S} .cw-b{background:rgb(0 0 0 / .28)!important}
</style>`);
}
