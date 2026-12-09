/* design: citrus
   Warm off-white page, white rounded cards, soft orange, a dark bar. Rounded friendly type.
   The backdrop is a fan of segments: on Today it fills as the day goes by, on the other tabs it is the week with today lit. */
{
const CT_O='#F58B4C',CT_INK='#1F1B17';
/* n rounded segments on the top half of a circle; state(i) -> 'on' | 'was' | '' */
function ctFan(cx,cy,r,n,w,h,state){let s='';const span=184,a0=-90-span/2;
  for(let i=0;i<n;i++){const a=a0+span*(i+.5)/n,st=state(i);
    s+=`<rect class="${st}" x="${(-w/2).toFixed(1)}" y="${(-r-h/2).toFixed(1)}" width="${w}" height="${h}" rx="${(w*.36).toFixed(1)}" transform="translate(${cx} ${cy}) rotate(${(a+90).toFixed(2)})"/>`}
  return s}
function ctScene(k){const H=k==='today'?300:232,d=new Date();
  if(k==='today'){const h=d.getHours()+d.getMinutes()/60,n=11,f=Math.max(1,Math.min(n,Math.ceil((h-6)/17*n)));
    return`<svg class="citrus-fan" viewBox="0 0 390 ${H}" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${ctFan(274,246,94,n,26,46,i=>i<f-1?'was':i===f-1?'on':'')}</svg>`}
  const wd=(d.getDay()+6)%7,pos={plan:[288,178,70],work:[300,180,74],health:[280,176,68],mind:[296,180,72]}[k]||[288,178,70];
  return`<svg class="citrus-fan" viewBox="0 0 390 ${H}" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${ctFan(pos[0],pos[1],pos[2],7,30,38,i=>i<wd?'was':i===wd?'on':'')}</svg>`}

DESIGNS.citrus={
  name:'Citrus',note:'Warm paper, soft orange',chrome:'#F5F1EB',
  sw:['#F5F1EB','#FFFFFF',CT_O,CT_INK],
  scene(k){return dzScene(k,ctScene(k))},
  /* the opening: the fan deals itself out one segment at a time on the warm page, then the page lifts away like a card */
  intro(el,api){const W=api.W,H=api.H,A=api.A,OUT='cubic-bezier(.2,.8,.2,1)',n=11,r=Math.min(118,W*.3),cx=W/2,cy=H*.5+20,span=196;
    let h='<div class="citrus-ic">';
    for(let i=0;i<n;i++){const a=-span/2+span*(i+.5)/n;h+=`<i class="citrus-is${i<7?' on':''}" data-a="${a.toFixed(2)}" style="left:${cx-16}px;top:${cy-27}px"></i>`}
    h+=`<b class="citrus-iw" style="top:${cy+18}px">Life</b></div>`;el.innerHTML=h;el.style.background='transparent';
    const c=el.firstChild;
    [...c.querySelectorAll('.citrus-is')].forEach((s,i)=>{const t=`rotate(${s.dataset.a}deg) translateY(${-r}px)`;
      A(s,[{opacity:0,transform:`rotate(${s.dataset.a}deg) translateY(${-r+26}px) scale(.6)`},{opacity:1,transform:t+' scale(1)'}],{duration:420,delay:120+i*62,easing:OUT,fill:'both'})});
    A(c.querySelector('.citrus-iw'),[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:460,delay:520,easing:OUT,fill:'both'});
    const T=1380;api.reveal(T+60);
    A(c,[{transform:'none'},{transform:'translateY(-102%)'}],{duration:560,delay:T,easing:'cubic-bezier(.6,0,.2,1)',fill:'forwards'});
    return T+580}
};
const S=dzSel('citrus')+'[data-design]';
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-citrus">
@import url("https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600&display=swap");
${S}{
  --bg:#F5F1EB; --surface:#FFFFFF; --surface2:#F3EEE7; --line:rgb(60 40 20 / .10); --ink:#1F1B17; --ink2:#3A342E; --muted:#6A6259;
  --accent:#B5450E; --accent-ink:#FFFFFF;
  --paper:#231F1B; --paper-ink:#FBF7F1; --paper-sub:#C9C0B5; --paper-2:#3A342E; --paper-line:rgb(255 255 255 / .12);
  --ptile:#F5F1EB; --ptile-ink:#1F1B17; --ptile-sub:#6A6259;
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --bar:#211D19; --bar-ink:#BDB4A9; --late:#B3341A; --soon:#8A5600; --good:#1F6F40;
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:#FFFFFF; --pf2:#FFFFFF; --pin:#F3EEE7; --pin2:#F3EEE7; --pedge:transparent; --pedge2:transparent;
  --sh0:#F5F1EB; --sh1:#F5F1EB; --sh2:#F5F1EB; --sh3:#F5F1EB;
  --sgf:'Outfit',ui-rounded,'SF Pro Rounded',-apple-system,BlinkMacSystemFont,system-ui,'Segoe UI',Roboto,sans-serif;
  --serif:var(--sgf); --ui:var(--sgf); --mono:var(--sgf); --dot:var(--sgf);
  --citrus-o:#F58B4C; --citrus-oi:#2B1506; --citrus-p:#FCE5D4;
  --citrus-card:inset 0 0 0 1px rgb(70 45 20 / .06),0 1px 2px rgb(70 45 20 / .05),0 12px 24px -16px rgb(70 45 20 / .22);
  --citrus-up:inset 0 0 0 1px rgb(70 45 20 / .07),0 1px 2px rgb(70 45 20 / .08),0 10px 18px -12px rgb(70 45 20 / .28);
  color-scheme:light;
}
${S},${S} body{background:#F5F1EB!important}
${S} body::before{display:none!important}
${S} #sgx.dzx{background:#F5F1EB}

/* ---- type ---- */
${S} body{letter-spacing:0}
${S} .sghd .sgl>i{font-weight:500;font-size:clamp(38px,12vw,50px);line-height:1.04;letter-spacing:-.025em;color:#1F1B17;text-shadow:none}
${S} .sghd .sgl.sg2>i{color:#6A6259}
${S} h2,${S} #view h2,${S} #top h2{font-weight:500;font-size:22px;letter-spacing:-.015em}
${S} h3,${S} #sheetBody h3{font-weight:500;font-size:26px;letter-spacing:-.02em}
${S} :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.sgt .n,.dl .cd-l span,.dl .cd-l small){font-weight:500!important;letter-spacing:-.02em!important}
${S} #view .sgt.big .n,${S} #view .sgt.kc .n{font-family:var(--sgf)!important;font-weight:500!important;letter-spacing:-.03em!important}
${S} #view .sgt.big .n{font-size:48px!important}
${S} #view .sgt.big:not(.wk) .n{font-size:54px!important}
${S} #view .sgt.kc .n{font-size:30px;line-height:1}
${S} .rt,${S} ul.rml>li.rmd .rt{font-weight:500}
${S} .primary,${S} .secondary,${S} .pill,${S} .chip,${S} .seg2 button{font-weight:500}
${S} .av{font-weight:600}

/* ---- top bar ---- */
${S} .ib,${S}:not(.sg-over) #top .ib{background:#FFFFFF;color:#1F1B17;box-shadow:var(--citrus-up)!important}
${S} .av,${S}:not(.sg-over) #top .av{background:#231F1B;color:#FBF7F1}
${S}:not(.sg-over) #top .hello h1,${S}:not(.sg-over) #top .hello h1 em{color:#1F1B17!important}
${S}:not(.sg-over) #top .hello .cap,${S}:not(.sg-over) #top .hello h1 .hl1{color:#6A6259!important}
${S} .badge,${S}:not(.sg-over) #top .badge{background:#F58B4C;color:#2B1506;font-weight:600;box-shadow:0 0 0 3px #F5F1EB}
${S}.sg-over .top{background:#F5F1EB!important;box-shadow:inset 0 -1px 0 rgb(70 45 20 / .08)}
${S}.sg-over body::after{background:#F5F1EB}

/* ---- the scene: the fan ---- */
${S} .sgscene.dz{background:#EDE4D8}
${S} .citrus-fan{position:absolute;left:0;right:0;bottom:0;width:100%;height:300px;display:block}
${S} .sgscene.dz:not([data-k="today"]) .citrus-fan{height:232px}
${S} .citrus-fan rect{fill:#DDD0C0}
${S} .citrus-fan rect.was{fill:#F6B48C}
${S} .citrus-fan rect.on{fill:#F58B4C}
${S} .sgpill{background:#FFFFFF;color:#1F1B17;box-shadow:var(--citrus-up);font-weight:500}
${S} .sgpill b{background:#231F1B;color:#FBF7F1;font-weight:600}
${S} .sgcap{background:#F5F1EB;box-shadow:0 -10px 24px -14px rgb(70 45 20 / .25)}
${S} .sgcap i{background:rgb(60 40 20 / .2)}
@supports (animation-timeline:scroll()){
  ${S} .citrus-fan{animation:sgp22 linear both;animation-timeline:--sg;animation-range:0 460px}
}
${S}[data-motion="off"] .citrus-fan{animation:none}
@media (prefers-reduced-motion:reduce){${S} .citrus-fan{animation:none}}

/* ---- surfaces: white on warm paper, a hairline and a soft warm shadow ---- */
${S} #view :is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat,ul.list.rml),${S} .sgt:not(.big):not(.kc),${S} .chip:not(.on),${S} .link{box-shadow:var(--citrus-card)!important}
${S} #view .card-s :is(.card-s,.habit,.tile,.stat,.ts-tile,.hstat,.tchip,.row,.empty,.tcard){box-shadow:none!important}
${S} .hero,${S} .hero[class*=" h-"],${S} .journ-hero{box-shadow:0 1px 2px rgb(70 45 20 / .1),0 16px 28px -18px rgb(70 45 20 / .45)!important}
${S} .hero .pill.light,${S} .hero[class*=" h-"]:not(.h-today) .pill.light{background:#F58B4C!important;color:#2B1506!important}
${S} .hero .pill.light *{color:#2B1506!important}
${S} .hero,${S} .hero[class*=" h-"]{--late:#FFB199}

/* ---- Today's tiles ---- */
${S} .sgt.big{background:#FCE5D4;color:#1F1B17;box-shadow:inset 0 0 0 1px rgb(150 80 30 / .10),0 1px 2px rgb(70 45 20 / .05),0 12px 24px -16px rgb(120 60 20 / .3)!important;
  --muted:#6B5B4D;--ink:#1F1B17;--ink2:#1F1B17;--paper-ink:#1F1B17;--paper-sub:#6B5B4D;--paper-2:#F3CDB2;--paper-line:rgb(120 60 20 / .16)}
${S} .sgt.big .l,${S} #view .sgt.big .v small{color:#6B5B4D;opacity:1}
${S} .sgt.big .v{color:#4A3B2E}
${S} .sgwk .bar{background:#F1CBB0}
${S} .sgwk .d.on .bar{background:#F58B4C}
${S} .sgwk .lb{color:#6B5B4D}
${S} .sgwk .d.on .lb{color:#1F1B17}
${S} .sgring circle{stroke:#F1CBB0}
${S} .sgring .a{stroke:#F58B4C}
${S} .sgt.kc{background:#F58B4C;color:#2B1506;box-shadow:inset 0 1px 0 rgb(255 255 255 / .3),0 1px 2px rgb(120 60 20 / .12),0 12px 22px -14px rgb(190 90 30 / .55)}
${S} .sgt.kc .l{color:#2B1506}
${S} .sgt.kc .sgbar{background:rgb(43 21 6 / .18)}
${S} .sgt.kc .sgbar i{background:#2B1506}
${S} .sgbar{background:#EDE6DC}
${S} .sgbar i{background:#231F1B}
${S} .sgbento .sgacts .pill.light{background:#231F1B!important;color:#FBF7F1!important}
${S} .sgbento .sgacts .pill.glassy{background:#FFFFFF!important;color:#1F1B17!important;box-shadow:var(--citrus-card)!important}

/* ---- the dark bar and the + button ---- */
${S} .tabs{background:#211D19;box-shadow:inset 0 1px 0 rgb(255 255 255 / .07),0 2px 4px rgb(50 30 10 / .14),0 18px 30px -14px rgb(50 30 10 / .5)!important}
${S} .tabs .ind,${S} .tabs .ind.lens{background:#F58B4C;border-radius:16px;box-shadow:inset 0 1px 0 rgb(255 255 255 / .3)}
${S} .tabs button{color:#BDB4A9;font-weight:500}
${S} .tabs button.on,${S} .tabs button.under{color:#2B1506!important}
${S} .tabs.lensing button.on{color:#BDB4A9!important}
${S} .tabs .ind.lens .lmag,${S} .tabs .ind.lens .lmag *{color:#2B1506!important}
${S} .fab{background:#F58B4C!important;color:#2B1506;box-shadow:inset 0 1px 0 rgb(255 255 255 / .35),0 2px 4px rgb(120 60 20 / .16),0 16px 26px -12px rgb(190 90 30 / .6)}
${S} .fab svg{color:#2B1506;stroke:#2B1506}

/* ---- controls ---- */
${S} .chip.on,${S} .chip[aria-pressed="true"],${S} .jg-chips .chip[aria-pressed="true"]{background:#231F1B!important;color:#FBF7F1!important}
${S} .chip.on .ico{background:#3A342E;color:#FBF7F1}
${S} .ico{background:#F3EEE7;color:#1F1B17}
${S} .seg2{background:#E9E1D6;box-shadow:inset 0 1px 2px rgb(70 45 20 / .08)}
${S} #view .card-s .seg2,${S} .sheet .seg2{background:#EDE6DC}
${S} .seg2 button{color:#5E564D}
${S} .seg2 button[aria-pressed="true"]{background:#FFFFFF;color:#1F1B17;box-shadow:0 1px 2px rgb(70 45 20 / .12),0 4px 10px -4px rgb(70 45 20 / .2)}
${S} .primary{background:#231F1B;color:#FBF7F1;box-shadow:0 1px 2px rgb(50 30 10 / .2),0 12px 20px -12px rgb(50 30 10 / .5)}
${S} .secondary{background:#FFFFFF;color:#1F1B17;box-shadow:var(--citrus-up)}
${S} #view .card-s .secondary{background:#F3EEE7;box-shadow:none}
${S} :is(.primary,.secondary,.pill,.link):disabled,${S} .jg-row .primary:disabled{background:#E9E1D6!important;color:#6A6259!important;box-shadow:none!important}
${S} input,${S} textarea,${S} select{background:#FFFFFF;color:#1F1B17;box-shadow:inset 0 0 0 1px rgb(70 45 20 / .12)}
${S} select{background-color:#FFFFFF!important;box-shadow:inset 0 0 0 1px rgb(70 45 20 / .12)!important}
${S} #view .card-s :is(input,textarea,select){background:#F3EEE7;background-color:#F3EEE7!important}
${S} input:focus,${S} textarea:focus{box-shadow:inset 0 0 0 2px #1F1B17}
${S} input::placeholder,${S} textarea::placeholder{color:#7A7167;opacity:1}
${S} .cal-f button{min-height:44px}
${S} .wk-nav{width:44px;height:44px;background:#F3EEE7}
${S} .chk i{border-color:rgb(31 27 23 / .38)}
${S} .chk.on i{background:#F58B4C;border-color:#F58B4C;color:#2B1506}
${S} .glet{color:#B5450E!important}
${S} .mot .mi{background:#FCE5D4;color:#B5450E}
${S} .banner button{background:#F3EEE7;color:#1F1B17}
${S} .dl-bar{background:#EDE6DC}
${S} .dl-bar i{background:#F58B4C!important}
${S} #view .habit .hring{background:radial-gradient(closest-side,#fff 80%,transparent 81% 100%),conic-gradient(#F58B4C var(--p),#EDE6DC 0)}
${S} .tip{background:#231F1B;color:#FBF7F1}
${S} ul.rml>li.rmd.lv-Urgent .rt,${S} li.row.rmd.lv-Urgent .rt{color:#A32612}
${S} ul.rml>li.rmd.lv-Urgent{background:linear-gradient(90deg,rgb(214 62 40 / .13),rgb(214 62 40 / .03) 65%,transparent)!important;box-shadow:inset 4px 0 0 #D63E28!important}
${S} ul.rml>li.rmd.lv-Urgent .rm-m b.lvt{background:#C2331E}
${S} .lv-High{--imp:#8A5600}${S} .lv-Low{--imp:#56637A}
${S} ul.rml>li.rmd.lv-High{box-shadow:inset 3px 0 0 #E0962E!important}

/* ---- sheets ---- */
${S} .wrap .scrim{background:rgb(40 26 12 / .4)}
${S} .sheet{background:#F7F3EE;box-shadow:0 -1px 0 rgb(255 255 255 / .8),0 -18px 40px -20px rgb(50 30 10 / .35);--surface2:#FFFFFF}
${S} .grab{background:rgb(60 40 20 / .2)}
${S} .x{background:#FFFFFF;color:#1F1B17;box-shadow:var(--citrus-up)}
${S} .sheet .navrow,${S} .dzr,${S} .dzo{background:#FFFFFF}
${S} .sheet .navrow+.navrow{box-shadow:inset 0 1px 0 rgb(70 45 20 / .09)}
${S} .sheet .navrow .ico{background:#FCE5D4;color:#9A3C0C}
${S} .sheet .navrow .t small,${S} .sheet small,${S} #view small{opacity:1}
${S} .sheet .navrow:active{background:#F3EEE7}
${S} .dzr,${S} .dzo{box-shadow:var(--citrus-card)}
${S} .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 2px #F58B4C,0 10px 18px -12px rgb(190 90 30 / .4)}
${S} .sheet .chip:not(.on):not([aria-pressed="true"]){background:#FFFFFF;box-shadow:var(--citrus-card)!important}
${S} .sheet .ghost,${S} .sheet [data-introplay]{background:#FFFFFF;color:#1F1B17;box-shadow:var(--citrus-card)}
${S} .qbar{background:#FFFFFF;box-shadow:inset 0 0 0 1px rgb(70 45 20 / .12)}
${S} .qbar input{box-shadow:none;background:transparent}
${S} .qbar button{background:#231F1B;color:#FBF7F1}
${S} .qbi{color:#B5450E}
/* the + sheet: white keys, peach icon wells */
${S} .ad-big{background:#FFFFFF;box-shadow:inset 0 0 0 1px rgb(70 45 20 / .07),0 1px 2px rgb(70 45 20 / .08),0 12px 20px -14px rgb(70 45 20 / .35)}
${S} .ad-big .ad-i{background:#FCE5D4;color:#9A3C0C;box-shadow:inset 0 0 0 1px rgb(150 80 30 / .10)}
${S} .ad-pill{background:#FFFFFF;box-shadow:inset 0 0 0 1px rgb(70 45 20 / .07),0 1px 2px rgb(70 45 20 / .08),0 8px 14px -10px rgb(70 45 20 / .3)}
${S} .ad-pill .ad-i{background:#FCE5D4;color:#9A3C0C;box-shadow:none}
${S} .ad-h i{background:#F58B4C}
${S} .ad-big:active,${S} .ad-pill:active{box-shadow:inset 0 0 0 1px rgb(70 45 20 / .10)}
/* caffeine */
${S} .caf-di{background:#FCE5D4;color:#9A3C0C}
${S} .caf-l button[aria-pressed="true"]{background:#FCE5D4}
${S} .caf-rc svg{color:#B5450E}
${S} .caf-er input{background:#F3EEE7}
${S} .cg-l,${S} .cg-l.hot{stroke:#E8742F}
${S} .cg-dot{fill:#E8742F;stroke:#fff}
${S} .cg-wired{fill:#E8742F}
${S} .cg-m.rdy path{stroke:#1F6F40}${S} .cg-m.rdy text{fill:#1F6F40}
${S} .cg-m.bed path{stroke:#4B4640}${S} .cg-m.bed text{fill:#4B4640}${S} .cg-z circle{fill:#231F1B}${S} .cg-z svg path{fill:#FBF7F1}
${S} .cg-as{color:#4B4640}
${S} .hicog button[aria-pressed="true"]{background:#F58B4C;color:#2B1506}
${S} .lvpick .sw-Low{--lc:#56637A}${S} .lvpick .sw-High{--lc:#8A5600}${S} .lvpick .sw-Urgent{--lc:#B3341A}
${S} .lvpick .sw-Urgent[aria-pressed="true"]{background:#C2331E;color:#fff}

/* ---- calendar ---- */
${S} .wk.card-s{background:#FFFFFF;box-shadow:var(--citrus-card)!important}
${S} .wk .blk{background:#FCE5D4!important;border-left-color:#F58B4C;color:#1F1B17!important}
${S} .mgrid .mc .dots i{background:#A69B8E}
${S} .mgrid .mc .dots i.due{background:#E8742F}
${S} .mc.on,${S} .wd.on{background:#231F1B;color:#FBF7F1}
${S} .mc.on .dots i:not(.due){background:#BDB4A9}
${S} .mc.on.today b,${S} .wd.on.today b{color:#FBF7F1}
${S} .wd.on span{color:#C9C0B5}
${S} .mc.today:not(.on) b,${S} .wd.today:not(.on) b{color:#B5450E}
${S} .mgrid .mc.today,${S} .wk-head .wd.today{box-shadow:0 1px 2px rgb(50 30 10 / .2),0 8px 14px -8px rgb(50 30 10 / .45)}
${S} .wk .wcol.on{background:rgb(245 139 76 / .09)!important}
${S} .wd i.has{background:#F58B4C;color:#2B1506}

/* ---- toast ---- */
${S} .toast{background:#231F1B;color:#FBF7F1;box-shadow:0 2px 4px rgb(50 30 10 / .16),0 16px 28px -12px rgb(50 30 10 / .5)}
${S} .toast.act button{background:rgb(255 255 255 / .14)}

/* ---- the opening ---- */
${S} .citrus-ic{position:absolute;inset:0;background:#F5F1EB;will-change:transform}
${S} .citrus-is{position:absolute;width:32px;height:54px;border-radius:12px;background:#DDD0C0;opacity:0;will-change:transform,opacity}
${S} .citrus-is.on{background:#F58B4C}
${S} .citrus-iw{position:absolute;left:0;right:0;text-align:center;font:500 40px/1 var(--sgf);letter-spacing:-.03em;color:#1F1B17;opacity:0}
/* ---- sizes: nothing you tap is under 44px ---- */
${S} .mgrid{gap:2px}
${S} .mgrid .mc{aspect-ratio:auto;min-height:46px}
${S} .mgrid .mc.out{opacity:1}
${S} .mgrid .mc.out b{opacity:1;color:#7A7167}
${S} .mgrid .mc.out .dots{opacity:.55}
${S} .cw-more{min-height:44px}
${S} .seg2 button{height:44px}
${S} .qbar button{min-width:44px;min-height:44px}
${S} .ilq{position:relative;height:36px;background:#F3EEE7;color:#1F1B17;font-weight:600;box-shadow:inset 0 0 0 1px rgb(70 45 20 / .08)}
${S} .ilq::after{content:"";position:absolute;inset:-5px -2px}
${S} #tryNext{background:#231F1B!important;color:#FBF7F1!important;font-weight:600!important}
${S} .cw-b{background:rgb(60 40 20 / .08)!important}
</style>`);
}
