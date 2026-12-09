/* design: orchid
   A dark room with light coming in at the edge: near-black plum surfaces separated by hairlines, a thin geometric face,
   an orchid accent with amber for progress. The backdrop is an orchid-to-amber wash over the week drawn as seven rings. */
{
const P=dzSel('orchid')+'[data-design]';
/* the week as rings: days behind us are closed, today fills with the day, the rest wait */
function orchidWeek(){
  const d=new Date(),wd=(d.getDay()+6)%7,C=2*Math.PI*15,f=Math.max(.04,Math.min(1,(d.getHours()*60+d.getMinutes())/1440));let s='';
  for(let i=0;i<7;i++){const x=new Date(d);x.setDate(d.getDate()-wd+i);const st=i<wd?'past':i===wd?'now':'next';
    s+=`<span class="orchid-d ${st}"><small>${'MTWTFSS'[i]}</small><span class="orchid-r"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" class="t"/>${st==='now'?`<circle cx="18" cy="18" r="15" class="a" stroke-dasharray="${(C*f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 18 18)"/>`:''}</svg><b>${x.getDate()}</b></span></span>`}
  return`<div class="orchid-week" aria-hidden="true">${s}</div>`}
const orchidSky=`<div class="orchid-sky" aria-hidden="true"><i class="orchid-w1"></i><i class="orchid-w2"></i><i class="orchid-w3"></i></div>`;
DESIGNS.orchid={
  name:'Orchid',note:'Near-black plum, orchid and amber light, thin type',chrome:'#0F0C11',
  sw:['#0F0C11','#2A2130','#E79BDD','#F6EFF4'],
  scene(k){return dzScene(k,orchidSky+orchidWeek())},
  /* the opening: the room is dark, a band of orchid light crosses it with amber behind, the day is set in thin type, then the light settles into the top of the page */
  intro(el,api){
    const still=(typeof noMotion==='function'&&noMotion())||matchMedia('(prefers-reduced-motion:reduce)').matches,OUT='cubic-bezier(.2,.8,.2,1)',IO='cubic-bezier(.55,0,.2,1)';
    const d=new Date(),W=api.W,H=api.H,S=Math.max(W,H)*1.25;
    el.innerHTML=`<div class="orchid-cv"></div><i class="orchid-x1"></i><i class="orchid-x2"></i><div class="orchid-tx"><span><i>${esc(d.toLocaleDateString('en-US',{weekday:'long'}))}</i></span><span><i>${d.getDate()} ${esc(d.toLocaleDateString('en-US',{month:'long'}))}</i></span></div><div class="orchid-ln"></div>`;
    const [cv,x1,x2,tx,ln]=el.children;
    if(still){api.reveal(0);api.A(el,[{opacity:1},{opacity:0}],{duration:280,delay:120,fill:'forwards'});return 420}
    [x1,x2].forEach(n=>{n.style.width=n.style.height=S+'px';n.style.left=(W-S)/2+'px';n.style.top=(H-S)/2+'px'});
    /* the words stand where the page keeps its headline, so the handover is light changing, not text moving */
    const hd=document.querySelector('#view .sghd'),hr=hd&&hd.getBoundingClientRect(),on=hr&&hr.width&&hr.top>20&&hr.top<H*.5;
    tx.style.left=(on?hr.left:18)+'px';tx.style.top=(on?hr.top:H*.3)+'px';
    ln.style.left=(on?hr.left:18)+'px';ln.style.top=((on?hr.top:H*.3)-18)+'px';
    const T=1380;
    api.A(x1,[{transform:`translate(${W*.9}px,${-H*.55}px) scale(.8)`,opacity:0},{transform:`translate(${W*.1}px,${-H*.12}px) scale(1)`,opacity:.9,offset:.55},{transform:`translate(${W*.42}px,${-H*.52}px) scale(.82)`,opacity:.85}],{duration:T+420,easing:IO,fill:'both'});
    api.A(x2,[{transform:`translate(${-W*.9}px,${H*.6}px) scale(.7)`,opacity:0},{transform:`translate(${W*.25}px,${H*.3}px) scale(.9)`,opacity:.7,offset:.6},{transform:`translate(${W*.62}px,${-H*.22}px) scale(.6)`,opacity:.5}],{duration:T+420,delay:80,easing:IO,fill:'both'});
    api.A(ln,[{transform:'scaleX(0)',opacity:0},{transform:'scaleX(1)',opacity:1}],{duration:700,delay:260,easing:OUT,fill:'both'});
    [...tx.querySelectorAll('i')].forEach((n,i)=>api.A(n,[{transform:'translateY(105%)'},{transform:'none'}],{duration:720,delay:340+i*90,easing:OUT,fill:'both'}));
    api.A(cv,[{opacity:1},{opacity:0}],{duration:460,delay:T,easing:'ease-out',fill:'forwards'});
    [x1,x2,ln].forEach(n=>api.A(n,[{opacity:1},{opacity:0}],{duration:380,delay:T+120,easing:'ease-out',fill:'forwards',composite:'accumulate'}));
    /* the words leave upward as the page's own headline rolls in from below */
    [...tx.querySelectorAll('i')].forEach((n,i)=>api.A(n,[{transform:'none'},{transform:'translateY(-110%)'}],{duration:420,delay:T+20+i*60,easing:'cubic-bezier(.5,0,.75,.4)',fill:'forwards'}));
    api.A(el,[{opacity:1},{opacity:0}],{duration:300,delay:T+260,fill:'forwards'});
    api.reveal(T+40);
    return T+580}
};
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-orchid">
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@200..600&display=swap');
${P}{
  --bg:#0F0C11; --surface:#1A151D; --surface2:#28202C; --line:rgb(255 238 250 / .085); --ink:#F6EFF4; --ink2:#DFD4DC; --muted:#B9ADB8;
  --accent:#E79BDD; --accent-ink:#1E0F1D;
  --paper:#211A25; --paper-ink:#F6EFF4; --paper-sub:#BDB1BC; --paper-2:#322838; --paper-line:rgb(255 238 250 / .1);
  --ptile:#120E14; --ptile-ink:#F6EFF4; --ptile-sub:#AEA2AD;
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --bar:#1D1621; --bar-ink:#AEA2AD; --late:#FFA090; --soon:#F6B880; --good:#93D8A6;
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:#1A151D; --pf2:#1A151D; --pin:#28202C; --pin2:#28202C; --pedge:transparent; --pedge2:transparent;
  --sh0:#0F0C11; --sh1:#0F0C11; --sh2:#0F0C11; --sh3:#0F0C11;
  --sgf:'Outfit',-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text','Inter',system-ui,'Segoe UI',Roboto,sans-serif;
  --serif:var(--sgf); --ui:var(--sgf); --mono:var(--sgf); --dot:var(--sgf);
  --orchid-amber:#F6B880; --orchid-pale:#F3E3EE; --orchid-deep:#9C2F88;
  --orchid-edge:inset 0 1px 0 rgb(255 238 250 / .075),inset 0 0 0 1px rgb(255 238 250 / .045);
  --orchid-ib:#1D1621; --orchid-ib-ink:#F6EFF4; --orchid-ib-sh:inset 0 1px 0 rgb(255 238 250 / .1),inset 0 0 0 1px rgb(255 238 250 / .06); --orchid-av:#F3E3EE; --orchid-av-ink:#1E0F1D;
  --orchid-hd:#FBF5F9; --orchid-hd2:#E6D6E1; --orchid-hd3:#E6D6E1; --orchid-on-sub:#5E4C5B; --orchid-solid:#F3E3EE; --orchid-solid-ink:#1E0F1D;
  --orchid-pill:#1D1621; --orchid-pill-ink:#F6EFF4; --orchid-pillb:#F6B880; --orchid-pillb-ink:#1E0F1D;
  --orchid-bar-sh:inset 0 1px 0 rgb(255 238 250 / .09),inset 0 0 0 1px rgb(255 238 250 / .05),0 16px 30px -12px rgb(0 0 0 / .7);
  --orchid-ind:#F3E3EE; --orchid-ind-ink:#1E0F1D;
  --orchid-fab-sh:inset 0 1px 0 rgb(255 255 255 / .4),0 1px 2px rgb(0 0 0 / .4),0 16px 26px -12px rgb(0 0 0 / .75);
  --orchid-kc:#E79BDD; --orchid-kc-ink:#1E0F1D; --orchid-kc-sub:rgb(30 15 29 / .84); --orchid-kc-track:rgb(30 15 29 / .16);
  --orchid-sheet:#17121A; --orchid-sheet-sh:inset 0 1px 0 rgb(255 238 250 / .1); --orchid-scrim:rgb(6 4 8 / .68); --orchid-grab:rgb(255 238 250 / .24);
  --orchid-toast:#F3E3EE; --orchid-toast-ink:#1E0F1D; --orchid-toast-sh:0 14px 26px -12px rgb(0 0 0 / .7); --orchid-toast-btn:rgb(30 15 29 / .12);
  --orchid-urgent:#FF7A68; --orchid-urgent-text:#FFA090; --orchid-urgent-on:#1E0F1D; --orchid-high:#F6B880; --orchid-high-text:#F6B880; --orchid-low:#9FA6C8; --orchid-low-text:#B4BAD8;
  --orchid-caf:#F6B880; --orchid-caf-text:#F6B880;
  --orchid-shade:rgb(8 6 9 / .6);
  color-scheme:dark;
}
/* ---- shared plumbing: every colour the Signal sheet hard-codes is re-pointed at this design's own values ---- */
${P},${P} body{background:var(--bg)!important}
${P} #boot0{background:var(--bg)!important;color:var(--bg)!important}
${P} .sgscene.dz{background:var(--orchid-scene,var(--bg))}
${P} #top .ib,${P}:not(.sg-over) #top .ib{background:var(--orchid-ib)!important;color:var(--orchid-ib-ink)!important;box-shadow:var(--orchid-ib-sh)!important}
${P} #top .av,${P}:not(.sg-over) #top .av{background:var(--orchid-av);color:var(--orchid-av-ink);box-shadow:var(--orchid-ib-sh)}
${P}:not(.sg-over) #top .hello h1,${P}:not(.sg-over) #top .hello h1 em{color:var(--orchid-hd)!important}
${P}:not(.sg-over) #top .hello .cap,${P}:not(.sg-over) #top .hello h1 .hl1{color:var(--orchid-hd3,var(--orchid-hd2))!important}
${P}.sg-over #top .hello h1,${P}.sg-over #top .hello h1 em{color:var(--orchid-page-ink,var(--ink))!important}
${P}.sg-over #top .hello .cap,${P}.sg-over #top .hello h1 .hl1{color:var(--orchid-page-sub,var(--muted))!important}
${P} .sghd .sgl>i{color:var(--orchid-hd);text-shadow:none}
${P} .sghd .sgl.sg2>i{color:var(--orchid-hd2)}
${P} .sgpill{background:var(--orchid-pill);color:var(--orchid-pill-ink);height:44px;-webkit-backdrop-filter:none;backdrop-filter:none}
${P} .sgpill b{background:var(--orchid-pillb);color:var(--orchid-pillb-ink)}
${P} .badge{background:var(--accent);color:var(--accent-ink);box-shadow:0 0 0 2px var(--bg)!important}
${P} .tabs{background:var(--bar);box-shadow:var(--orchid-bar-sh)!important}
${P} .tabs .ind,${P} .tabs .ind.lens{background:var(--orchid-ind);box-shadow:var(--orchid-ind-sh,none)}
${P} .tabs button{color:var(--bar-ink)}
${P} .tabs button.on,${P} .tabs button.under{color:var(--orchid-ind-ink)!important}
${P} .tabs.lensing button.on{color:var(--bar-ink)!important}
${P} .tabs .ind.lens .lmag,${P} .tabs .ind.lens .lmag *{color:var(--orchid-ind-ink)!important}
${P} .fab{background:var(--accent)!important;color:var(--accent-ink)!important;box-shadow:var(--orchid-fab-sh)!important}
${P} .sgt.kc{background:var(--orchid-kc);color:var(--orchid-kc-ink)}
${P} .sgt.kc .l{color:var(--orchid-kc-sub)}
${P} .sgt.kc .sgbar{background:var(--orchid-kc-track)}
${P} .sgt.kc .sgbar i{background:var(--orchid-kc-ink)}
${P} .hero .pill.light,${P} .hero .pill.light *{color:var(--accent-ink)!important}
${P} .fdw-d.on{color:var(--accent-ink)!important}
${P} #view :is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat,ul.list.rml),${P} .sgt:not(.big):not(.kc),${P} .chip:not(.on),${P} .link{box-shadow:var(--orchid-edge)!important}
${P} .sheet{background:var(--orchid-sheet)!important;box-shadow:var(--orchid-sheet-sh,none)}
${P} .wrap .scrim{background:var(--orchid-scrim)}
${P} .grab,${P} .sgcap i{background:var(--orchid-grab)}
${P} .toast{background:var(--orchid-toast)!important;color:var(--orchid-toast-ink)!important;box-shadow:var(--orchid-toast-sh,none)!important;border:0!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
${P} .toast.act button{background:var(--orchid-toast-btn);color:inherit}
${P} .dzr{background:var(--orchid-row,var(--surface2));color:var(--orchid-row-ink,var(--ink));box-shadow:var(--orchid-edge)}
${P} .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--orchid-sel,var(--accent))}
${P} .dzc{color:var(--orchid-acc-text,var(--accent))}
${P} .dzo{background:var(--orchid-row,var(--surface2));color:var(--orchid-row-ink,var(--ink));box-shadow:var(--orchid-edge)}
${P} :focus-visible{outline-color:var(--orchid-sel,var(--accent))}
/* reminder levels and the caffeine curve, in this palette */
${P} ul.rml>li.rmd.lv-Urgent{background:linear-gradient(90deg,color-mix(in srgb,var(--orchid-urgent) 16%,transparent),transparent 70%)!important;box-shadow:inset 4px 0 0 var(--orchid-urgent)!important}
${P} ul.rml>li.rmd.lv-Urgent .rt{color:var(--orchid-urgent-text)}
${P} ul.rml>li.rmd.lv-Urgent .rm-m b.lvt{background:var(--orchid-urgent);color:var(--orchid-urgent-on)!important}
${P} ul.rml>li.rmd.lv-High{box-shadow:inset 3px 0 0 var(--orchid-high)!important}
${P} ul.rml>li.rmd.lv-Low{box-shadow:inset 3px 0 0 var(--orchid-low)!important}
${P} .lv-Urgent{--imp:var(--orchid-urgent-text)}${P} .lv-High{--imp:var(--orchid-high-text)}${P} .lv-Low{--imp:var(--orchid-low-text)}
${P} li.row.lvr:not(.rmd).lv-Urgent{box-shadow:inset 5px 0 0 var(--orchid-urgent)!important;background:linear-gradient(90deg,color-mix(in srgb,var(--orchid-urgent) 14%,transparent),transparent 55%)!important}
${P} li.row.lvr:not(.rmd).lv-High{box-shadow:inset 4px 0 0 var(--orchid-high)!important}
${P} li.row.lvr:not(.rmd).lv-Low{box-shadow:inset 3px 0 0 var(--orchid-low)!important}
${P} .lvpick .sw-Low{--lc:var(--orchid-low-text)}${P} .lvpick .sw-High{--lc:var(--orchid-high-text)}${P} .lvpick .sw-Urgent{--lc:var(--orchid-urgent-text)}
${P} .lvpick .sw-Urgent[aria-pressed="true"]{background:var(--orchid-urgent);color:var(--orchid-urgent-on)}
${P} .cg-l{stroke:var(--orchid-caf)}${P} .cg-l.hot{stroke:var(--orchid-urgent)}${P} .cg-wired{fill:var(--orchid-urgent)}
${P} .cg-dot{fill:var(--orchid-caf);stroke:var(--surface)}
${P} .cg-m.rdy path{stroke:var(--good)}${P} .cg-m.rdy text{fill:var(--good)}
${P} .cg-m.bed path{stroke:var(--orchid-low-text)}${P} .cg-m.bed text{fill:var(--orchid-low-text)}
${P} .cg-z circle{fill:var(--orchid-low-text)}${P} .cg-z svg path{fill:var(--surface)}
${P} .cg-as{color:var(--orchid-low-text)}
${P} .caf-di{background:color-mix(in srgb,var(--orchid-caf) 18%,transparent);color:var(--orchid-caf-text)}
${P} .caf-rc svg{color:var(--orchid-caf-text)}
${P} .caf-l button[aria-pressed="true"]{background:color-mix(in srgb,var(--orchid-caf) 16%,transparent)}
${P} .wd i.has{color:var(--accent-ink)}
${P} .wd.on span{color:var(--orchid-on-sub)}
${P} .ilq{background:var(--orchid-urgent);color:var(--orchid-urgent-on);box-shadow:none}
${P} .jw-in button{background:var(--orchid-solid);color:var(--orchid-solid-ink);box-shadow:none}
${P} #tryNext{color:var(--accent-ink)!important}
${P} body::before{background:linear-gradient(to bottom,var(--orchid-shade),transparent)!important}
${P} .nbrail{background:var(--bar);color:var(--bar-ink);box-shadow:var(--orchid-bar-sh)}
/* ---- type: thin and open. Size carries the hierarchy, weight stays between 300 and 500 ---- */
${P} body{font-weight:400;letter-spacing:.002em}
${P} .sgl>i,${P} .sghd .sgl>i{font-size:clamp(40px,12.6vw,52px);font-weight:300;letter-spacing:-.03em;line-height:1.04}
${P} h2,${P} :is(#top,#view) h2{font-weight:400;font-size:22px;letter-spacing:-.015em}
${P} h3{font-weight:400;font-size:26px;letter-spacing:-.02em}
${P} .card h4,${P} h4{font-weight:500;letter-spacing:-.005em}
${P} .rt,${P} ul.rml>li.rmd .rt,${P} .dl-t,${P} .sheet .navrow .t,${P} .dzn b,${P} .dzo b,${P} .habit b,${P} .mot b{font-weight:500;letter-spacing:0}
${P} .primary,${P} .secondary,${P} .pill,${P} .sgbento .sgacts .pill,${P} .chip,${P} .link,${P} .seg2 button,${P} .sgadd .tilt,${P} .ad-big,${P} .ad-pill,${P} .cal-f button,${P} .sgpill{font-weight:500;letter-spacing:.005em}
${P} .av,${P} .badge,${P} .sgpill b{font-weight:500}
${P}[data-ltab="today"] #top .hello h1 em{font-weight:500}${P}[data-ltab="today"] #top .hello h1 .hl1{font-weight:400}
${P}[data-ltab]:not([data-ltab="today"]) #top .hello h1{font-weight:500!important}
${P} :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.sgt .n,.dl .cd-l span,.dl .cd-l small){font-weight:300!important;letter-spacing:-.02em!important}
${P} #view .sgt.big .n,${P} #view .sgt.kc .n{font-family:var(--sgf)!important;font-weight:300!important;letter-spacing:-.03em!important}
${P} #view .sgt.big .n{font-size:52px!important}
${P} #view .sgt.big:not(.wk) .n{font-size:58px!important}
${P} .sgt.kc .n{font-size:36px}
${P} .sgt .n{font-size:28px}${P} .sgt.s .n{font-size:25px}
${P} .hero .big,${P} .hero[class*=" h-"] .big{font-weight:200!important;font-size:68px}
${P} .wnum{font-weight:200!important}
${P} .tabs button{font-weight:500}
${P} .ad-cap,${P} .ad-h,${P} .caf-gh,${P} .sgah{font-weight:500}
${P} b,${P} strong{font-weight:500}
/* ---- the backdrop ---- */
${P} .orchid-sky{position:absolute;inset:0;overflow:hidden;background:linear-gradient(180deg,#120D14,#0F0C11)}
${P} .orchid-sky i{position:absolute;border-radius:50%}
${P} .orchid-sky::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgb(15 12 17 / 0) 38%,rgb(15 12 17 / .5) 78%,rgb(15 12 17 / .62))}
${P} .orchid-w1{width:560px;height:560px;right:-250px;top:-290px;background:radial-gradient(closest-side,rgb(214 96 196 / .95),rgb(190 78 174 / .6) 38%,rgb(150 56 140 / .22) 68%,rgb(150 56 140 / 0))}
${P} .orchid-w2{width:440px;height:440px;right:-230px;top:60px;background:radial-gradient(closest-side,rgb(246 176 112 / .44),rgb(240 150 96 / .24) 42%,rgb(240 150 96 / .07) 72%,rgb(240 150 96 / 0))}
${P} .orchid-w3{width:520px;height:520px;left:-300px;top:40px;background:radial-gradient(closest-side,rgb(120 52 124 / .34),rgb(120 52 124 / .12) 55%,rgb(120 52 124 / 0))}
${P} .sgscene[data-k="plan"] .orchid-w1{right:auto;left:-260px;top:-300px}
${P} .sgscene[data-k="plan"] .orchid-w2{right:-260px;top:-150px}
${P} .sgscene[data-k="plan"] .orchid-w3{left:auto;right:-320px;top:80px}
${P} .sgscene[data-k="work"] .orchid-w1{right:-300px;top:-200px}
${P} .sgscene[data-k="work"] .orchid-w2{right:auto;left:-280px;top:20px}
${P} .sgscene[data-k="health"] .orchid-w1{right:-120px;top:-380px}
${P} .sgscene[data-k="health"] .orchid-w2{right:-260px;top:-20px}
${P} .sgscene[data-k="mind"] .orchid-w1{right:auto;left:-120px;top:-400px}
${P} .sgscene[data-k="mind"] .orchid-w2{right:-240px;top:40px;opacity:.7}
${P} .orchid-week{position:absolute;left:18px;right:18px;bottom:52px;display:grid;grid-template-columns:repeat(7,1fr);justify-items:center}
${P} .orchid-d{display:grid;justify-items:center;gap:7px}
${P} .orchid-d small{font:400 12px/1 var(--sgf);color:#FBF5F9}
${P} .orchid-r{position:relative;width:38px;height:38px;display:grid;place-items:center}
${P} .orchid-r svg{position:absolute;inset:0;width:100%;height:100%}
${P} .orchid-r circle{fill:none;stroke-width:1.5}
${P} .orchid-r .t{stroke:rgb(255 240 250 / .26)}
${P} .orchid-d.past .t{stroke:rgb(255 240 250 / .7)}
${P} .orchid-d.now .t{stroke:rgb(255 240 250 / .3)}
${P} .orchid-r .a{stroke:#F6B880;stroke-width:2.5;stroke-linecap:round}
${P} .orchid-r b{position:relative;font:400 13px/1 var(--sgf);color:#FBF5F9;font-variant-numeric:tabular-nums}
${P} .orchid-d.now b{color:#FFFFFF;font-weight:500}
${P} .sgscene[data-k="today"] .orchid-week{bottom:54px}
${P}:not([data-lay="port"]) .orchid-week,${P}:not([data-lay="port"]) .sgscene[data-k="today"] .orchid-week{left:auto;right:28px;width:min(420px,48%);bottom:26px}
@supports (animation-timeline:scroll()){
  ${P} .orchid-sky{animation:sgp34 linear both;animation-timeline:--sg;animation-range:0 460px}
  ${P} .orchid-week{animation:sgp10 linear both;animation-timeline:--sg;animation-range:0 460px}
}
${P}[data-motion="off"] :is(.orchid-sky,.orchid-week){animation:none}
@media (prefers-reduced-motion:reduce){${P} :is(.orchid-sky,.orchid-week){animation:none}}
${P} .sgcap{box-shadow:inset 0 1px 0 rgb(255 238 250 / .1)}
/* ---- surfaces: three steps of plum, a hairline of light on the top edge of each ---- */
${P} .hero,${P} .hero[class*=" h-"],${P} .journ-hero{box-shadow:inset 0 1px 0 rgb(255 238 250 / .1),inset 0 0 0 1px rgb(255 238 250 / .05)}
${P} .sgt.big{background:#F3E3EE;--paper-ink:#1E0F1D;--paper-sub:#5E4C5B;--paper-2:#E2CEDD;--paper-line:rgb(30 15 29 / .14);--late:#9E2A12;color:#1E0F1D}
${P} .sgt.big .sgring .a,${P} .sgt.big .sgwk .d.on .bar{stroke:#9C2F88;background:#9C2F88}
${P} .sgt.big .sgring .a{background:none}
${P} .sgbar{background:rgb(255 238 250 / .1)}
${P} .sgbar i{background:#F6B880}
${P} .sgbento .sgacts .pill.light{background:#F3E3EE!important;color:#1E0F1D!important}
${P} .sgbento .sgacts .pill.glassy{box-shadow:var(--orchid-edge)!important}
${P} .chip.on,${P} .chip[aria-pressed="true"],${P} .seg2 button[aria-pressed="true"],${P} .folder.on,${P} .day.on{background:#F3E3EE!important;color:#1E0F1D!important}
${P} .seg2{box-shadow:inset 0 0 0 1px rgb(255 238 250 / .05)}
${P} input,${P} textarea,${P} select{box-shadow:inset 0 0 0 1px rgb(255 238 250 / .07)!important}
${P} input::placeholder,${P} textarea::placeholder{color:#A99CA8;opacity:1}
${P} input:focus,${P} textarea:focus{box-shadow:inset 0 0 0 1.5px #E79BDD!important}
${P} .primary{box-shadow:inset 0 1px 0 rgb(255 255 255 / .35),0 12px 22px -14px rgb(0 0 0 / .8)}
${P} .secondary,${P} .sheet .ghost,${P} .sheet [data-introplay],${P} .x{box-shadow:var(--orchid-edge)}
${P} .chk i{border-width:1.5px;border-color:rgb(255 238 250 / .42)}
${P} .chk.on i{background:#E79BDD;border-color:#E79BDD;color:#1E0F1D}
${P} .dl-bar i{background:#F6B880!important}
${P} #view .habit .hring{background:radial-gradient(closest-side,var(--surface) 84%,transparent 85% 100%),conic-gradient(#F6B880 var(--p),var(--surface2) 0)}
${P} .mot .mi,${P} .qbi{color:#F6B880}
${P} .cal-f button:last-child i{background:#F6B880!important}
${P} .tip{background:#F3E3EE;color:#1E0F1D}
/* ---- sheets ---- */
${P} .sheet .navrow .ico,${P} .sgadd .tilt .ico{background:#120E14}
${P} .ad-big{box-shadow:inset 0 1px 0 rgb(255 238 250 / .12),inset 0 0 0 1px rgb(255 238 250 / .05),0 1px 2px rgb(0 0 0 / .3),0 12px 22px -14px rgb(0 0 0 / .8)}
${P} .ad-pill .ad-i{background:#120E14;color:color-mix(in srgb,var(--ac) 70%,#fff)}
/* ---- calendar ---- */
${P} .wk.card-s{background:var(--surface)!important}
${P} .wk .blk{color:#F6EFF4!important}
${P} .mgrid .mc.on,${P} .wk-head .wd.on{background:#F3E3EE;color:#1E0F1D}
${P} .mgrid .mc.on b,${P} .wk-head .wd.on b{color:#1E0F1D!important}
/* ---- the opening ---- */
${P} #sgx .orchid-cv{position:absolute;inset:0;background:#0F0C11}
${P} #sgx .orchid-x1,${P} #sgx .orchid-x2{position:absolute;border-radius:50%;will-change:transform,opacity}
${P} #sgx .orchid-x1{background:radial-gradient(closest-side,rgb(214 96 196 / .95),rgb(190 78 174 / .55) 38%,rgb(150 56 140 / .2) 68%,rgb(150 56 140 / 0))}
${P} #sgx .orchid-x2{background:radial-gradient(closest-side,rgb(246 176 112 / .8),rgb(240 150 96 / .4) 42%,rgb(240 150 96 / .1) 72%,rgb(240 150 96 / 0))}
${P} #sgx .orchid-tx{position:absolute;color:#FBF5F9}
${P} #sgx .orchid-tx span{display:block;overflow:hidden;padding-bottom:.1em;margin-bottom:-.1em}
${P} #sgx .orchid-tx i{display:block;font:300 clamp(40px,12.6vw,52px)/1.04 var(--sgf);letter-spacing:-.03em;will-change:transform}
${P} #sgx .orchid-tx span+span i{color:#E6D6E1}
${P} #sgx .orchid-ln{position:absolute;width:56px;height:1.5px;background:#F6B880;transform-origin:left;will-change:transform,opacity}
</style>`);
}
