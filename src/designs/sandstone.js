/* design: sandstone */
{
const S=dzSel('sandstone');
const TONE=['#CCBEA7','#C1B29A','#B6A68D','#AA9A81'],ROW={today:[.3,.47,.64,.81],plan:[.36,.55,.74],work:[.42,.5,.8],health:[.34,.62,.7],mind:[.48,.58,.68]},SEED={today:5,plan:19,work:43,health:71,mind:97};
/* cut stone, laid in courses that step up to the right; one block in each wall is the black of the panels */
const wall=(k,W)=>{let s=SEED[k]||5;const r=()=>(s=(s*16807)%2147483647)/2147483647,out=[];
  (ROW[k]||ROW.today).forEach((fx,i)=>{let x=fx*W+(r()*14-7),j=0;const y=222-i*46;while(x<W+8){const w=58+Math.round(r()*56);out.push({x,y,w,row:i,c:TONE[Math.floor(r()*4)],k:i===1&&j===1});x+=w+6;j++}});return out};
const art=(k,W)=>`<svg aria-hidden="true">${wall(k,W).map(b=>`<rect class="sandstone-bl" data-row="${b.row}" x="${b.x.toFixed(1)}" y="${b.y}" width="${b.w}" height="40" rx="11" fill="${b.k?'#16130F':b.c}"/>`).join('')}</svg>`;
/* where the scene sits right now, so the opening can draw the same picture in the same place */
const geo=()=>{let k='today';try{k=state.tab||'today'}catch(e){}const sc=document.querySelector('#view .sgscene'),r=sc&&sc.getBoundingClientRect(),ok=r&&r.height>120&&r.top>-6&&r.top<220;
  let tb=62;try{tb=document.getElementById('top').offsetHeight||62}catch(e){}
  return{k,top:ok?r.top:0,h:ok?r.height:(k==='today'?300:232)+tb,tb}};
const still=()=>{try{return document.documentElement.dataset.motion==='off'||matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){return false}};
DESIGNS.sandstone={name:'Sandstone',note:'Beige stone on black panels',chrome:'#0F0E0C',sw:['#0F0E0C','#D9CCB8','#F2622A','#F0E8DC'],
  scene(k){return dzScene(k,`<i class="sandstone-top"></i><div class="sandstone-art">${art(k,Math.min(innerWidth,1200))}</div>`)},
  intro(el,api){const g=geo();
    if(still()){el.innerHTML=`<div class="sandstone-xbg"></div>`;api.reveal(0);api.A(el,[{opacity:1},{opacity:0}],{duration:300,fill:'both'});return 320}
    /* a wall is laid block by block, bottom course first, then the black panel slides up under it */
    const E='cubic-bezier(.2,.8,.2,1)';
    el.innerHTML=`<div class="sandstone-xbg"></div><i class="sandstone-top" style="height:${g.top+20}px;border-radius:0"></i><div class="sandstone-xs" style="top:${g.top}px;height:${g.h}px"><i class="sandstone-top" style="height:${g.tb+4}px"></i><div class="sandstone-art">${art(g.k,api.W)}</div></div><div class="sandstone-xp" style="top:${g.top+g.h-34}px"></div>`;
    [...el.querySelectorAll('.sandstone-bl')].forEach((n,i)=>api.A(n,[{opacity:0,transform:'translateY(-26px)'},{opacity:1,transform:'none'}],{duration:440,delay:120+i*52,easing:E,fill:'both'}));
    api.A(el.querySelector('.sandstone-xp'),[{transform:`translateY(${api.H}px)`},{transform:'none'}],{duration:640,delay:900,easing:'cubic-bezier(.3,.75,.2,1)',fill:'both'});
    api.reveal(1380);api.A(el,[{opacity:1},{opacity:0}],{duration:420,delay:1500,easing:'ease-out',fill:'both'});return 1940;}
};
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-sandstone">
@import url('https://fonts.googleapis.com/css2?family=Nunito:wght@300..700&display=swap');
${S}{
  --bg:#0F0E0C; --surface:#1C1A17; --surface2:#292622; --line:rgb(240 232 220 / .085); --ink:#F0E8DC; --ink2:#DDD3C4; --muted:#B3A999;
  --accent:#F2622A; --accent-ink:#14110E;
  --paper:#D9CCB8; --paper-ink:#16130F; --paper-sub:#4F473B; --paper-2:#C8BAA4; --paper-line:rgb(22 19 15 / .15);
  --ptile:#16130F; --ptile-ink:#F0E8DC; --ptile-sub:#B3A999;
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --bar:#1F1D1A; --bar-ink:#B3A999; --late:#FF9C78; --soon:#F2BE7C; --good:#A3D3A4;
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:#1C1A17; --pf2:#1C1A17; --pin:#292622; --pin2:#292622; --pedge:transparent; --pedge2:transparent;
  --sh0:#0F0E0C; --sh1:#0F0E0C; --sh2:#0F0E0C; --sh3:#0F0E0C;
  --sgf:'Nunito',ui-rounded,'SF Pro Rounded',-apple-system,BlinkMacSystemFont,system-ui,'Segoe UI',Roboto,sans-serif;
  --serif:var(--sgf); --ui:var(--sgf); --mono:var(--sgf); --dot:var(--sgf);
  color-scheme:dark;
  --dz-hi:rgb(240 232 220 / .075);
  --dz-raise:inset 0 1px 0 rgb(240 232 220 / .075),inset 0 0 0 1px rgb(240 232 220 / .035),0 1px 2px rgb(0 0 0 / .22),0 14px 24px -18px rgb(0 0 0 / 0.8);
  --dz-flat:inset 0 0 0 1px rgb(240 232 220 / .05);
  --dz-raise-s:inset 0 1px 0 rgb(240 232 220 / .085),inset 0 0 0 1px rgb(240 232 220 / .03),0 1px 2px rgb(0 0 0 / .2);
  --dz-well:inset 0 1px 2px rgb(0 0 0 / .3),inset 0 0 0 1px rgb(240 232 220 / .04);
  --dz-bar-sh:inset 0 1px 0 rgb(240 232 220 / .09),inset 0 0 0 1px rgb(240 232 220 / .04),0 1px 2px rgb(0 0 0 / .3),0 14px 30px -10px rgb(0 0 0 / .6);
  --dz-raise-p:inset 0 1px 0 rgb(255 255 255 / .45),0 1px 2px rgb(0 0 0 / .4),0 16px 28px -18px rgb(0 0 0 / .8);
  --dz-raise-k:inset 0 1px 0 rgb(255 255 255 / .26),0 1px 2px rgb(0 0 0 / .4),0 16px 28px -18px rgb(0 0 0 / .8);
  --dz-scene:#D9CCB8; --dz-scrim:rgb(0 0 0 / .66);
  --dz-top-ink:#16130F; --dz-top-sub:rgb(22 19 15 / .72);
  --dz-ib:#1C1A17; --dz-ib-ink:#F0E8DC; --dz-ib-sh:inset 0 1px 0 rgb(240 232 220 / .085),inset 0 0 0 1px rgb(240 232 220 / .03);
  --dz-av:#D9CCB8; --dz-av-ink:#16130F;
  --dz-pill:#16130F; --dz-pill-ink:#F0E8DC; --dz-pillb:#F2622A; --dz-pillb-ink:#14110E; --dz-pill-sh:0 1px 2px rgb(60 45 25 / .3),0 10px 16px -10px rgb(60 45 25 / .5);
  --dz-sel:#D9CCB8; --dz-sel-ink:#16130F; --dz-sel-sh:inset 0 1px 0 rgb(255 255 255 / .45),0 1px 2px rgb(0 0 0 / .4);
  --dz-ind:#D9CCB8; --dz-ind-ink:#16130F; --dz-ind-sh:inset 0 1px 0 rgb(255 255 255 / .45),0 1px 2px rgb(0 0 0 / .4);
  --dz-fab:#F0E8DC; --dz-fab-ink:#16130F; --dz-fab-sh:inset 0 1px 0 rgb(255 255 255 / .7),0 1px 2px rgb(0 0 0 / .4),0 14px 26px -10px rgb(0 0 0 / .8);
  --dz-btn-sh:inset 0 1px 0 rgb(255 255 255 / .26),0 1px 2px rgb(0 0 0 / .4);
  --dz-kc:var(--accent); --dz-kc-ink:#14110E; --dz-kc-sub:rgb(20 17 14 / .84); --dz-kc-track:rgb(20 17 14 / .18); --dz-kc-bar:#14110E;
  --dz-sel-ico:#16130F; --dz-sel-ico-ink:#D9CCB8; --dz-plate:#8A2A0C; --dz-focus:#F0E8DC; --dz-chip:#D9CCB8; --dz-chip-ink:#16130F;
  --dz-wh:300; --dz-th:-.035em; --dz-w2:600; --dz-t2:-.02em; --dz-wn:400; --dz-tn:-.025em; --dz-wb:600;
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

${S} .sandstone-art{position:absolute;left:0;right:0;bottom:0;height:300px;pointer-events:none}
${S} .sandstone-art svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
${S} .sandstone-top{position:absolute;left:0;right:0;top:0;height:calc(var(--tb,62px) + 4px);background:#0F0E0C;border-radius:0 0 28px 28px}
${S} .sghd{top:calc(var(--tb,62px) + 18px)}
${S} #sgx .sandstone-xbg{position:absolute;inset:0;background:#D9CCB8}
${S} #sgx .sandstone-xs{position:absolute;left:0;right:0;overflow:hidden}
${S} #sgx .sandstone-xp{position:absolute;left:0;right:0;bottom:0;background:#0F0E0C;border-radius:32px 32px 0 0}
/* the bar always sits on the black band, so it keeps its panel colours */
${S}:not(.sg-over) #top .hello h1,${S}:not(.sg-over) #top .hello h1 em{color:#F0E8DC!important}
${S}:not(.sg-over) #top .hello .cap,${S}:not(.sg-over) #top .hello h1 .hl1{color:#B3A999!important}
${S} .rt,${S} .dl-t,${S} ul.rml>li.rmd .rt,${S} .habit b,${S} .mot b,${S} .sheet .navrow .t,${S} .dzn b,${S} .dzo b,${S} .caf-ln b,${S} .caf-dn b{font-weight:600}
${S} body{font-weight:500}
${S} .sgt .l,${S} #view .sgt.big .l{font-weight:500!important}
${S} #view .sgt.big .v{font-weight:600!important}
${S} .tabs button{font-weight:600}
${S} .cap,${S} #view .cap,${S} .sheet .cap,${S} .rs,${S} .hint,${S} small{font-weight:500}
</style>`);
}
