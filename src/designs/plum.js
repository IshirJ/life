/* design: plum */
{
const S=dzSel('plum');
const RR=[44,92,146,206,272],ANG={plan:132,work:58,health:104,mind:36};
/* a dial: hairline rings, ticks on the second, and one orange dot that marks how far through the day it is */
const dial=(k,W)=>{const cx=W*.74,cy=k==='today'?128:104;let a=ANG[k]||90;
  if(k==='today'){const d=new Date();a=160-140*((d.getHours()*60+d.getMinutes())/1440)}
  return{cx,cy,a}};
const art=(k,W)=>{const {cx,cy,a}=dial(k,W),f=n=>n.toFixed(1),R=RR[1];
  const tk=[...Array(48)].map((_,i)=>{const t=i/48*Math.PI*2,l=i%4?3:7;return`M${f(cx+Math.cos(t)*(R-l))},${f(cy+Math.sin(t)*(R-l))}L${f(cx+Math.cos(t)*R)},${f(cy+Math.sin(t)*R)}`}).join('');
  return`<svg aria-hidden="true">${RR.map((r,i)=>`<circle class="r${i===1?' m':''}" cx="${f(cx)}" cy="${f(cy)}" r="${r}"/>`).join('')}<path class="tk" d="${tk}"/><g class="orb" style="transform-origin:${f(cx)}px ${f(cy)}px"><circle class="dot" cx="${f(cx+R)}" cy="${f(cy)}" r="6.5" transform="rotate(${f(a)} ${f(cx)} ${f(cy)})"/></g></svg>`};
/* where the scene sits right now, so the opening can draw the same picture in the same place */
const geo=()=>{let k='today';try{k=state.tab||'today'}catch(e){}const sc=document.querySelector('#view .sgscene'),r=sc&&sc.getBoundingClientRect(),ok=r&&r.height>120&&r.top>-6&&r.top<220;
  let tb=62;try{tb=document.getElementById('top').offsetHeight||62}catch(e){}
  return{k,top:ok?r.top:0,h:ok?r.height:(k==='today'?300:232)+tb,tb}};
const still=()=>{try{return document.documentElement.dataset.motion==='off'||matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){return false}};
DESIGNS.plum={name:'Plum',note:'Aubergine tiles, one orange dot',chrome:'#221A27',sw:['#2A2130','#483C50','#F08A4B','#F3EDF1'],
  scene(k){return dzScene(k,`<div class="plum-art">${art(k,Math.min(innerWidth,1200))}</div>`)},
  intro(el,api){const g=geo();
    if(still()){el.innerHTML=`<div class="plum-xbg"></div>`;api.reveal(0);api.A(el,[{opacity:1},{opacity:0}],{duration:300,fill:'both'});return 320}
    /* the dial draws itself from the centre out, and the dot swings round to the time of day */
    const E='cubic-bezier(.2,.8,.2,1)';
    el.innerHTML=`<div class="plum-xbg"></div><div class="plum-xs" style="top:${g.top}px;height:${g.h}px"><div class="plum-art" style="top:${g.tb}px">${art(g.k,api.W)}</div></div><div class="plum-xp" style="top:${g.top+g.h-34}px"></div>`;
    [...el.querySelectorAll('circle.r')].forEach((n,i)=>api.A(n,[{opacity:0,transform:'scale(.72)'},{opacity:1,transform:'none'}],{duration:760,delay:120+i*110,easing:E,fill:'both'}));
    api.A(el.querySelector('.tk'),[{opacity:0},{opacity:1}],{duration:500,delay:520,easing:'ease-out',fill:'both'});
    api.A(el.querySelector('.orb'),[{opacity:0,transform:'rotate(-150deg)'},{opacity:1,offset:.25,transform:'rotate(-118deg)'},{opacity:1,transform:'none'}],{duration:1100,delay:420,easing:'cubic-bezier(.3,.7,.2,1)',fill:'both'});
    api.reveal(1420);api.A(el,[{opacity:1},{opacity:0}],{duration:460,delay:1540,easing:'ease-out',fill:'both'});return 2020;}
};
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-plum">
@import url('https://fonts.googleapis.com/css2?family=Jost:wght@200..600&display=swap');
${S}{
  --bg:#2A2130; --surface:#3A2F41; --surface2:#483C50; --line:rgb(246 238 244 / .09); --ink:#F3EDF1; --ink2:#E0D7DE; --muted:#C4B8C3;
  --accent:#F08A4B; --accent-ink:#231A28;
  --paper:#55475D; --paper-ink:#F8F2F6; --paper-sub:#DAD0D9; --paper-2:#65566D; --paper-line:rgb(255 255 255 / .13);
  --ptile:#3A2F41; --ptile-ink:#F3EDF1; --ptile-sub:#C4B8C3;
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --bar:#3A2F41; --bar-ink:#C4B8C3; --late:#FFA07E; --soon:#F5C084; --good:#A6D6AE;
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:#3A2F41; --pf2:#3A2F41; --pin:#483C50; --pin2:#483C50; --pedge:transparent; --pedge2:transparent;
  --sh0:#2A2130; --sh1:#2A2130; --sh2:#2A2130; --sh3:#2A2130;
  --sgf:'Jost',-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text',system-ui,'Segoe UI',Roboto,sans-serif;
  --serif:var(--sgf); --ui:var(--sgf); --mono:var(--sgf); --dot:var(--sgf);
  color-scheme:dark;
  --dz-hi:rgb(255 244 252 / .09);
  --dz-raise:inset 0 1px 0 rgb(255 244 252 / .1),inset 0 0 0 1px rgb(255 244 252 / .035),0 1px 1px rgb(12 8 14 / .3),0 6px 10px -4px rgb(12 8 14 / .35),0 22px 30px -16px rgb(12 8 14 / .6);
  --dz-flat:inset 0 1px 0 rgb(255 244 252 / .07),inset 0 0 0 1px rgb(255 244 252 / .035);
  --dz-raise-s:inset 0 1px 0 rgb(255 244 252 / .1),inset 0 0 0 1px rgb(255 244 252 / .03),0 1px 1px rgb(12 8 14 / .3),0 5px 9px -5px rgb(12 8 14 / .5);
  --dz-well:inset 0 1px 3px rgb(12 8 14 / .42),inset 0 0 0 1px rgb(255 244 252 / .03);
  --dz-bar-sh:inset 0 1px 0 rgb(255 244 252 / .11),inset 0 0 0 1px rgb(255 244 252 / .04),0 1px 2px rgb(12 8 14 / .35),0 16px 30px -10px rgb(12 8 14 / .7);
  --dz-raise-p:inset 0 1px 0 rgb(255 244 252 / .16),inset 0 0 0 1px rgb(255 244 252 / .04),0 1px 1px rgb(12 8 14 / .3),0 6px 10px -4px rgb(12 8 14 / .35),0 22px 30px -16px rgb(12 8 14 / .6);
  --dz-raise-k:var(--dz-raise);
  --dz-scene:#221A27; --dz-scrim:rgb(14 9 17 / .64);
  --dz-top-ink:#F3EDF1; --dz-top-sub:rgb(243 237 241 / .72);
  --dz-ib:#3A2F41; --dz-ib-ink:#F3EDF1; --dz-ib-sh:var(--dz-raise-s);
  --dz-av:#55475D; --dz-av-ink:#F8F2F6;
  --dz-pill:#3A2F41; --dz-pill-ink:#F3EDF1; --dz-pillb:#F08A4B; --dz-pillb-ink:#231A28; --dz-pill-sh:var(--dz-raise-s);
  --dz-sel:#65566D; --dz-sel-ink:#FBF6F9; --dz-sel-sh:inset 0 1px 0 rgb(255 244 252 / .2),0 1px 1px rgb(12 8 14 / .3),0 6px 10px -6px rgb(12 8 14 / .55);
  --dz-ind:#65566D; --dz-ind-ink:#FBF6F9; --dz-ind-sh:inset 0 1px 0 rgb(255 244 252 / .2),0 1px 2px rgb(12 8 14 / .35);
  --dz-fab:#F08A4B; --dz-fab-ink:#231A28; --dz-fab-sh:inset 0 1px 0 rgb(255 255 255 / .3),0 1px 2px rgb(12 8 14 / .35),0 16px 28px -10px rgb(12 8 14 / .7);
  --dz-btn-sh:inset 0 1px 0 rgb(255 255 255 / .28),0 1px 2px rgb(12 8 14 / .3),0 8px 14px -8px rgb(12 8 14 / .5);
  --dz-kc:#3A2F41; --dz-kc-ink:#F3EDF1; --dz-kc-sub:#C4B8C3; --dz-kc-track:#2A2130; --dz-kc-bar:#F08A4B;
  --dz-sel-ico:#2A2130; --dz-sel-ico-ink:#F3EDF1; --dz-plate:#FFA07E; --dz-focus:#F08A4B; --dz-chip:#65566D; --dz-chip-ink:#FBF6F9;
  --dz-wh:200; --dz-th:-.02em; --dz-w2:400; --dz-t2:-.01em; --dz-wn:300; --dz-tn:-.01em; --dz-wb:500;
}
/* ---- surfaces that Signal pins per phone theme ---- */
${S} .sheet{background:var(--surface);box-shadow:inset 0 1px 0 var(--dz-hi)}
${S} .wrap .scrim{background:var(--dz-scrim)}
${S} .sgscene.dz{background:var(--dz-scene)}
${S} .sgcap{background:var(--bg);box-shadow:inset 0 1px 0 var(--dz-hi)}
${S} .sgcap i,${S} .grab{background:color-mix(in srgb,var(--ink) 22%,transparent)}
/* ---- depth: a surface step, a top highlight, a hairline and a soft neutral shadow ---- */
${S} #view :is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat,ul.list.rml),${S} .sgt:not(.big):not(.kc),${S} .link,${S} .banner{box-shadow:var(--dz-raise)!important}
${S} #view .card-s :is(.card-s,.habit,.tile,.stat,.ts-tile,.hstat,.tchip,.empty,.tcard,.link,.dl),${S} #view .sec[data-shade] .card-s :is(.card-s,.habit,.stat,.ts-tile,.hstat,.tchip){box-shadow:var(--dz-flat)!important}
${S} .chip:not(.on),${S} .sgbento .sgacts .pill.glassy,${S} .sgt.nx{box-shadow:var(--dz-raise-s)!important}
${S} .hero,${S} .hero[class*=" h-"],${S} .journ-hero,${S} .sgt.big{box-shadow:var(--dz-raise-p)!important}
${S} .sgt.kc{background:var(--dz-kc);color:var(--dz-kc-ink);box-shadow:var(--dz-raise-k)!important}
${S} .sgt.kc .l{color:var(--dz-kc-sub)}
${S} .sgt.kc .sgbar{background:var(--dz-kc-track)}
${S} .sgt.kc .sgbar i{background:var(--dz-kc-bar)}
${S} .hero,${S} .hero[class*=" h-"],${S} .sgt.big{--late:var(--dz-plate)}
${S} .hero .pill.light,${S} .hero .pill.light *{color:var(--accent-ink)!important}
${S} .fdw-d.on{color:var(--accent-ink)!important}
${S} .sgwk .bar{background:var(--paper-2)}
${S} .sgwk .d.on .bar{background:var(--accent)}
/* ---- selected things ---- */
${S} .chip.on,${S} .chip[aria-pressed="true"],${S} .jg-chips .chip[aria-pressed="true"],${S} .seg2 button[aria-pressed="true"],${S} .day.on,${S} .sgbento .sgacts .pill.light{background:var(--dz-sel)!important;color:var(--dz-sel-ink)!important;box-shadow:var(--dz-sel-sh)!important}
${S} #view .folder.on,${S} #view .folder.card-s.on{background:var(--dz-sel)!important;color:var(--dz-sel-ink)!important;box-shadow:var(--dz-sel-sh)!important}
${S} #view .folder.on b,${S} #view .folder.on .cap,${S} #view .folder.on span{color:var(--dz-sel-ink)!important}
${S} #view .folder.on .ico,${S} .chip.on .ico{background:var(--dz-sel-ico)!important;color:var(--dz-sel-ico-ink)!important}
${S} .day.on .cap{color:var(--dz-sel-ink)!important}
${S} .chk.on i{background:var(--dz-sel);border-color:var(--dz-sel);color:var(--dz-sel-ink)}
${S} .qbar button,${S} .jw-in button{background:var(--dz-sel);color:var(--dz-sel-ink)}
${S} .tip{background:var(--dz-sel);color:var(--dz-sel-ink)}
${S} .seg2{box-shadow:var(--dz-well)}
/* ---- type ---- */
${S} body{font-weight:400;letter-spacing:0}
${S} .sgl>i,${S} .sghd .sgl>i{font-weight:var(--dz-wh)!important;letter-spacing:var(--dz-th);color:var(--dz-top-ink);text-shadow:none}
${S} .sghd .sgl.sg2>i{color:var(--dz-top-sub)}
${S} h2,${S} h3,${S} .card h4,${S} h4{font-weight:var(--dz-w2);letter-spacing:var(--dz-t2)}
${S} :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.sgt .n,.dl .cd-l span,.dl .cd-l small){font-weight:var(--dz-wn)!important;letter-spacing:var(--dz-tn)!important}
${S} #view .sgt.big .n,${S} #view .sgt.kc .n{font-family:var(--sgf)!important;font-weight:var(--dz-wn)!important;letter-spacing:var(--dz-tn)!important}
${S} .hero .big,${S} .hero[class*=" h-"] .big{letter-spacing:var(--dz-tn)!important}
${S} .rt,${S} .dl-t,${S} ul.rml>li.rmd .rt,${S} .habit b,${S} .mot b,${S} .sheet .navrow .t,${S} .dzn b,${S} .dzo b,${S} .caf-ln b,${S} .caf-dn b{font-weight:500}
${S} .primary,${S} .secondary,${S} .pill,${S} .hero .pill,${S} .sgbento .sgacts .pill,${S} .link,${S} .chip,${S} .seg2 button,${S} .sgadd .tilt,${S} .ad-big,${S} .ad-pill,${S} .sheet .ghost,${S} .sheet [data-introplay],${S} .cal-f button,${S} .jw-in button{font-weight:var(--dz-wb)}
${S} .ad-cap,${S} .ad-h,${S} .caf-gh,${S} .sheet .set-grp,${S} .fld>span,${S} .fld legend{font-weight:500}
${S} .sgt .l,${S} #view .sgt.big .l{font-weight:400!important}
${S} #view .sgt.big .v{font-weight:500!important}
${S} .tabs button{font-weight:500}
/* ---- the bar over the scene ---- */
${S}:not(.sg-over) #top .ib{background:var(--dz-ib)!important;color:var(--dz-ib-ink);box-shadow:var(--dz-ib-sh)!important}
${S}:not(.sg-over) #top .av{background:var(--dz-av);color:var(--dz-av-ink)}
${S} .av{background:var(--dz-av);color:var(--dz-av-ink);font-weight:600}
${S}.sg-over #top .ib{box-shadow:var(--dz-raise-s)!important}
${S}:not(.sg-over) #top .hello h1,${S}:not(.sg-over) #top .hello h1 em{color:var(--dz-top-ink)!important}
${S}:not(.sg-over) #top .hello .cap,${S}:not(.sg-over) #top .hello h1 .hl1{color:var(--dz-top-sub)!important}
${S} .badge{font-weight:600;color:var(--accent-ink)}
${S} .sgpill{background:var(--dz-pill);color:var(--dz-pill-ink);font-weight:500;min-height:44px;box-shadow:var(--dz-pill-sh)}
${S} .sgpill b{background:var(--dz-pillb);color:var(--dz-pillb-ink);font-weight:600}
/* ---- dock ---- */
${S} .tabs{background:var(--bar);box-shadow:var(--dz-bar-sh)!important}
${S} .tabs .ind,${S} .tabs .ind.lens{background:var(--dz-ind);box-shadow:var(--dz-ind-sh)}
${S} .tabs button{color:var(--bar-ink)}
${S} .tabs button.on,${S} .tabs button.under{color:var(--dz-ind-ink)!important}
${S} .tabs.lensing button.on{color:var(--bar-ink)!important}
${S} .tabs .ind.lens .lmag,${S} .tabs .ind.lens .lmag *{color:var(--dz-ind-ink)!important}
${S} .fab{background:var(--dz-fab)!important;color:var(--dz-fab-ink)!important;box-shadow:var(--dz-fab-sh)}
${S} .fab svg{stroke:var(--dz-fab-ink)}
/* ---- buttons and fields ---- */
${S} .primary{box-shadow:var(--dz-btn-sh)}
${S} .secondary,${S} .sheet .ghost,${S} .sheet [data-introplay],${S} .x{box-shadow:var(--dz-raise-s)}
${S} input,${S} textarea,${S} select,${S} .caf-at input,${S} .caf-er input{box-shadow:var(--dz-well)!important}
${S} input:focus,${S} textarea:focus{box-shadow:inset 0 0 0 2px var(--dz-focus)!important}
${S} :focus-visible{outline-color:var(--dz-focus)}
${S} .qbar{box-shadow:var(--dz-well)}
${S} .qbar input{box-shadow:none!important}
${S} .sheet .navrow .ico,${S} .sgadd .tilt .ico{background:var(--bg)}
${S} .dzr,${S} .dzo{box-shadow:var(--dz-raise-s)}
${S} .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--dz-focus)}

/* ---- the + sheet: icon chips take the palette, not a rainbow ---- */
${S} .ad-big .ad-i{background:var(--dz-chip);color:var(--dz-chip-ink);box-shadow:inset 0 1px 0 rgb(255 255 255 / .22),0 5px 9px -6px rgb(0 0 0 / .6)}
${S} .ad-pill .ad-i{color:var(--ink2);background:var(--bg)}
${S} .ad-h i{background:var(--muted)}
/* ---- calendar and data marks: one palette ---- */
${S} .mgrid .mc .dots i{background:var(--muted)}
${S} .mgrid .mc .dots i.due{background:var(--accent)}
${S} .wk .blk{background:color-mix(in srgb,var(--c1,var(--muted)) 14%,var(--surface2))!important;border-left-color:color-mix(in srgb,var(--c1,var(--muted)) 45%,var(--muted))}
${S} .cg-m.bed path{stroke:var(--muted)}${S} .cg-m.bed text{fill:var(--muted)}${S} .cg-z circle{fill:var(--surface2)}${S} .cg-as{color:var(--muted)}
${S} .cg-m.rdy path{stroke:var(--good)}${S} .cg-m.rdy text{fill:var(--good)}
${S} .cg-l,${S} .cg-l.hot{stroke:var(--accent)}${S} .cg-dot{fill:var(--accent)}${S} .cg-wired{fill:var(--accent)}
${S} .caf-di{background:var(--bg);color:var(--ink2)}${S} .caf-rc svg{color:var(--muted)}
${S} .caf-l button[aria-pressed="true"]{background:var(--line)}
${S} .hicog button[aria-pressed="true"]{background:var(--accent);color:var(--accent-ink)}
${S} .toast{background:var(--dz-sel)!important;color:var(--dz-sel-ink)!important;font-weight:500;box-shadow:0 1px 2px rgb(0 0 0 / .3),0 12px 28px -10px rgb(0 0 0 / .6)!important;border:0!important}
${S} :is(.chip,.pill,.link,.ib,.av,.primary,.secondary,.tile,.habit,.dl,.folder,.day,.sgt,.tilt,li.rmd){transition-timing-function:cubic-bezier(.2,.8,.2,1)}
${S} .mgrid .mc.on,${S} .wk-head .wd.on{background:var(--dz-sel)!important;color:var(--dz-sel-ink)!important;box-shadow:var(--dz-sel-sh)!important}
${S} .mgrid .mc.on b,${S} .wk-head .wd.on b,${S} .wd.on.today b,${S} .wd.on span{color:var(--dz-sel-ink)!important}
${S} .hero:has(>.a3d) .lead,${S} .hero.hasph .lead{max-width:52%!important}
${S} #tryNext{color:var(--accent-ink)!important;font-weight:var(--dz-wb)!important}
${S} .wd i.has{color:var(--accent-ink)}
${S} .dzc{color:var(--ink)}
${S} .cw-b{background:var(--line)}

${S} .plum-art{position:absolute;left:0;right:0;top:var(--tb,62px);height:300px;pointer-events:none}
${S} .plum-art svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
${S} .plum-art circle.r{fill:none;stroke:rgb(255 244 252 / .085);stroke-width:1;transform-box:fill-box;transform-origin:center}
${S} .plum-art circle.r.m{stroke:rgb(255 244 252 / .17)}
${S} .plum-art .tk{stroke:rgb(255 244 252 / .2);stroke-width:1}
${S} .plum-art .dot{fill:#F08A4B;stroke:#221A27;stroke-width:3}
${S} .plum-art .orb{transform-box:view-box}
${S} #sgx .plum-xbg{position:absolute;inset:0;background:#221A27}
${S} #sgx .plum-xs{position:absolute;left:0;right:0;overflow:hidden}
${S} #sgx .plum-xp{position:absolute;left:0;right:0;bottom:0;background:#2A2130;border-radius:32px 32px 0 0;box-shadow:inset 0 1px 0 rgb(255 244 252 / .09)}
/* the live tile is a dark widget with one orange dot, the way a badge sits on an app icon */
${S} .sgt.kc::after{content:"";position:absolute;right:14px;top:14px;width:9px;height:9px;border-radius:50%;background:#F08A4B}
${S} .sgt.kc .n{color:#F3EDF1}
${S} .sgring circle{stroke-width:5}
${S} .sgl>i,${S} .sghd .sgl>i{line-height:1.06}
${S} .hero .big,${S} .hero[class*=" h-"] .big,${S} .wnum{font-weight:200!important}
${S} .badge{box-shadow:0 0 0 3px var(--dz-scene)}
${S}.sg-over .badge{box-shadow:0 0 0 3px var(--bg)}
${S} .hero .ts-grid>button,${S} .hero .ts-grid>div{background:var(--paper-2)!important}
</style>`);
}
