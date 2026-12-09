/* design: olive */
{
const S=dzSel('olive');
const LAY={today:[[.9,150,196,'a'],[.62,120,118,'b'],[.775,78,74,'c']],plan:[[.84,132,150,'a'],[.6,96,92,'b'],[.985,90,104,'c']],
  work:[[.92,124,158,'a'],[.69,108,122,'b'],[.5,70,62,'c']],health:[[.66,86,150,'b'],[.88,140,132,'a'],[.47,64,56,'c']],mind:[[.8,176,134,'a'],[.8,116,92,'b'],[.8,58,48,'c']]};
/* arches rise from behind the page edge (266 of 300); a cream lamp hangs in the tallest one */
const art=(k,W)=>{const L=LAY[k]||LAY.today,B=266,f=n=>n.toFixed(1);
  const ar=L.map(([x,w,h,c])=>`<path class="olive-ar ${c}" data-h="${h}" d="M${f(x*W-w/2)},300V${f(B-h+w/2)}a${w/2},${w/2} 0 0 1 ${w},0V300Z"/>`).join('');
  const t=L.reduce((a,b)=>b[2]>a[2]?b:a),lx=t[0]*W,top=B-t[2],ly=top+t[1]*.5+6;
  return`<svg aria-hidden="true">${ar}<g class="olive-lamp"><path class="cord" d="M${f(lx)},${f(top+1)}V${f(ly-13)}"/><circle class="lamp" cx="${f(lx)}" cy="${f(ly)}" r="13"/></g></svg>`};
/* where the scene sits right now, so the opening can draw the same picture in the same place */
const geo=()=>{let k='today';try{k=state.tab||'today'}catch(e){}const sc=document.querySelector('#view .sgscene'),r=sc&&sc.getBoundingClientRect(),ok=r&&r.height>120&&r.top>-6&&r.top<220;
  let tb=62;try{tb=document.getElementById('top').offsetHeight||62}catch(e){}
  return{k,top:ok?r.top:0,h:ok?r.height:(k==='today'?300:232)+tb,tb}};
const still=()=>{try{return document.documentElement.dataset.motion==='off'||matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){return false}};
DESIGNS.olive={name:'Olive',note:'Khaki room, cream controls',chrome:'#3C3D2B',sw:['#2A2B1F','#444532','#DDB56A','#ECE6D3'],
  scene(k){return dzScene(k,`<div class="olive-art">${art(k,Math.min(innerWidth,1200))}</div>`)},
  intro(el,api){const g=geo();
    if(still()){el.innerHTML=`<div class="olive-xbg"></div>`;api.reveal(0);api.A(el,[{opacity:1},{opacity:0}],{duration:300,fill:'both'});return 320}
    /* the room first: arches rise one after another, the lamp comes on, then the page is let in */
    const E='cubic-bezier(.2,.8,.2,1)';
    el.innerHTML=`<div class="olive-xbg"></div><div class="olive-xs" style="top:${g.top}px;height:${g.h}px"><div class="olive-art">${art(g.k,api.W)}</div></div><div class="olive-xp" style="top:${g.top+g.h-34}px"></div>`;
    [...el.querySelectorAll('.olive-ar')].forEach((n,i)=>api.A(n,[{transform:`translateY(${+n.dataset.h+44}px)`},{transform:'none'}],{duration:820,delay:140+i*150,easing:E,fill:'both'}));
    api.A(el.querySelector('.olive-lamp'),[{opacity:0},{opacity:1}],{duration:420,delay:860,easing:'ease-out',fill:'both'});
    api.A(el.querySelector('.lamp'),[{transform:'scale(.55)'},{transform:'none'}],{duration:520,delay:860,easing:E,fill:'both'});
    api.reveal(1240);api.A(el,[{opacity:1},{opacity:0}],{duration:460,delay:1360,easing:'ease-out',fill:'both'});return 1840;}
};
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-olive">
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300..600&display=swap');
${S}{
  --bg:#2A2B1F; --surface:#363728; --surface2:#444532; --line:rgb(242 238 224 / .09); --ink:#F2EEE0; --ink2:#DFDAC6; --muted:#BDB9A0;
  --accent:#DDB56A; --accent-ink:#23241A;
  --paper:#ECE6D3; --paper-ink:#23241A; --paper-sub:#55553F; --paper-2:#DCD5BD; --paper-line:rgb(35 36 26 / .13);
  --ptile:#2A2B1F; --ptile-ink:#F2EEE0; --ptile-sub:#BDB9A0;
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --bar:#3B3C2B; --bar-ink:#C2BEA6; --late:#F29C80; --soon:#EBC27E; --good:#ACD198;
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:#363728; --pf2:#363728; --pin:#444532; --pin2:#444532; --pedge:transparent; --pedge2:transparent;
  --sh0:#2A2B1F; --sh1:#2A2B1F; --sh2:#2A2B1F; --sh3:#2A2B1F;
  --sgf:'Outfit',-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text',system-ui,'Segoe UI',Roboto,sans-serif;
  --serif:var(--sgf); --ui:var(--sgf); --mono:var(--sgf); --dot:var(--sgf);
  color-scheme:dark;
  --dz-hi:rgb(242 238 224 / .075);
  --dz-raise:inset 0 1px 0 rgb(242 238 224 / .075),inset 0 0 0 1px rgb(242 238 224 / .035),0 1px 2px rgb(0 0 0 / .22),0 14px 24px -18px rgb(0 0 0 / 0.55);
  --dz-flat:inset 0 0 0 1px rgb(242 238 224 / .05);
  --dz-raise-s:inset 0 1px 0 rgb(242 238 224 / .085),inset 0 0 0 1px rgb(242 238 224 / .03),0 1px 2px rgb(0 0 0 / .2);
  --dz-well:inset 0 1px 2px rgb(0 0 0 / .3),inset 0 0 0 1px rgb(242 238 224 / .04);
  --dz-bar-sh:inset 0 1px 0 rgb(242 238 224 / .09),inset 0 0 0 1px rgb(242 238 224 / .04),0 1px 2px rgb(0 0 0 / .3),0 14px 30px -10px rgb(0 0 0 / .6);
  --dz-raise-p:inset 0 1px 0 rgb(255 255 255 / .55),0 1px 2px rgb(0 0 0 / .25),0 16px 28px -18px rgb(0 0 0 / .6);
  --dz-raise-k:inset 0 1px 0 rgb(255 255 255 / .3),0 1px 2px rgb(0 0 0 / .25),0 16px 28px -18px rgb(0 0 0 / .6);
  --dz-scene:#3C3D2B; --dz-scrim:rgb(14 15 9 / .62);
  --dz-top-ink:#F2EEE0; --dz-top-sub:rgb(242 238 224 / .74);
  --dz-ib:#2A2B1F; --dz-ib-ink:#F2EEE0; --dz-ib-sh:inset 0 1px 0 rgb(242 238 224 / .08),0 1px 2px rgb(0 0 0 / .2);
  --dz-av:#ECE6D3; --dz-av-ink:#23241A;
  --dz-pill:#ECE6D3; --dz-pill-ink:#23241A; --dz-pillb:#23241A; --dz-pillb-ink:#F2EEE0; --dz-pill-sh:inset 0 1px 0 rgb(255 255 255 / .55),0 1px 2px rgb(0 0 0 / .25);
  --dz-sel:#ECE6D3; --dz-sel-ink:#23241A; --dz-sel-sh:inset 0 1px 0 rgb(255 255 255 / .55),0 1px 2px rgb(0 0 0 / .28),0 8px 14px -10px rgb(0 0 0 / .55);
  --dz-ind:#ECE6D3; --dz-ind-ink:#23241A; --dz-ind-sh:inset 0 1px 0 rgb(255 255 255 / .55),0 1px 2px rgb(0 0 0 / .3);
  --dz-fab:#ECE6D3; --dz-fab-ink:#23241A; --dz-fab-sh:inset 0 1px 0 rgb(255 255 255 / .6),0 1px 2px rgb(0 0 0 / .3),0 14px 26px -10px rgb(0 0 0 / .6);
  --dz-btn-sh:inset 0 1px 0 rgb(255 255 255 / .32),0 1px 2px rgb(0 0 0 / .25);
  --dz-kc:var(--accent); --dz-kc-ink:#23241A; --dz-kc-sub:rgb(35 36 26 / .82); --dz-kc-track:rgb(35 36 26 / .16); --dz-kc-bar:#23241A;
  --dz-sel-ico:#23241A; --dz-sel-ico-ink:#ECE6D3; --dz-plate:#8E2F10; --dz-focus:#DDB56A; --dz-chip:#ECE6D3; --dz-chip-ink:#23241A;
  --dz-wh:300; --dz-th:-.035em; --dz-w2:500; --dz-t2:-.02em; --dz-wn:400; --dz-tn:-.025em; --dz-wb:500;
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

${S} .olive-art{position:absolute;left:0;right:0;bottom:0;height:300px;pointer-events:none}
${S} .olive-art svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
${S} .olive-art .a{fill:#4C4D37}${S} .olive-art .b{fill:#5A5A40}${S} .olive-art .c{fill:#6B694A}${S} .olive-art .lamp{fill:#EFE8D2;transform-box:fill-box;transform-origin:center}
${S} .olive-art .cord{stroke:rgb(239 232 210 / .5);stroke-width:1}
${S} #sgx .olive-xbg{position:absolute;inset:0;background:#3C3D2B}
${S} #sgx .olive-xs{position:absolute;left:0;right:0;overflow:hidden}
${S} #sgx .olive-xp{position:absolute;left:0;right:0;bottom:0;background:#2A2B1F;border-radius:32px 32px 0 0;box-shadow:inset 0 1px 0 rgb(242 238 224 / .075)}
/* cream is the control colour here: main actions are cream, brass marks what is live */
${S} .primary,${S} .pill.light,${S} .hero .pill.light,${S} .hero[class*=" h-"]:not(.h-today) .pill.light{background:#DDB56A!important;color:#23241A!important}
${S} .hero .ts-grid>button,${S} .hero .ts-grid>div{background:var(--paper-2)!important;color:var(--paper-ink)}
</style>`);
}
