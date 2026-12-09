/* design: tempo
   A light warm-grey desk of soft raised discs and wells. Numbers are set in dots, the way a timer shows them,
   labels in a quiet mono, and orange marks the one live thing on screen. The backdrop is a dial that tells time
   at a different scale on each tab (day, month, week, year). */
{
const P=dzSel('tempo')+'[data-design]';
const tempoMono=`'Geist Mono',ui-monospace,'SF Mono',SFMono-Regular,Menlo,Consolas,monospace`;
/* what the dial shows on each tab: n dots, how many are behind us, a caption, the number, a line under it */
function tempoRead(k){
  const d=new Date(),y=d.getFullYear();
  if(k==='plan'){const n=new Date(y,d.getMonth()+1,0).getDate();return{n,f:(d.getDate()-.5)/n,cap:d.toLocaleDateString('en-US',{month:'long'}),v:String(d.getDate()),sub:'of '+n}}
  if(k==='work'){let open=0;try{open=db.entries.filter(e=>e.type==='task'&&!e.done).length}catch(e){}
    const wd=(d.getDay()+6)%7;return{n:28,f:(wd+(d.getHours()*60+d.getMinutes())/1440)/7,cap:'Open',v:String(open),sub:open===1?'task':'tasks'}}
  if(k==='health'||k==='mind'){const doy=Math.round((Date.UTC(y,d.getMonth(),d.getDate())-Date.UTC(y,0,0))/864e5),len=(y%4===0&&y%100!==0)||y%400===0?366:365;
    if(k==='health'){const wk=Math.min(52,Math.ceil(doy/7));return{n:52,f:(wk-.5)/52,cap:'Week',v:String(wk),sub:'of 52'}}
    return{n:73,f:(doy-.5)/len,cap:'Day',v:String(doy),sub:'of '+len}}
  const m=d.getHours()*60+d.getMinutes(),h=d.getHours()%12||12;
  return{n:60,f:m/1440,cap:d.getHours()<12?'Morning':d.getHours()<18?'Afternoon':'Evening',v:h+':'+String(d.getMinutes()).padStart(2,'0'),sub:Math.round(m/14.4)+'% of the day',clk:1}}
/* the colon is drawn as two dots so it reads as a clock, whatever the dot font does with ':' */
const tempoNum=v=>esc(v).replace(':','<i class="tempo-col"></i>');
function tempoDots(n,f){
  const now=Math.max(0,Math.min(n-1,Math.floor(f*n)));let s='';
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2-Math.PI/2,x=(100+90*Math.cos(a)).toFixed(2),yy=(100+90*Math.sin(a)).toFixed(2),big=n>12&&i%(n===60?5:n===52?13:n===28?4:n===73?0:7)===0&&n!==73;
    if(i===now)continue;
    s+=`<circle cx="${x}" cy="${yy}" r="${i<now?(big?2.5:1.7):(big?2.1:1.4)}" class="${i<now?'p':'f'}"/>`}
  const a=now/n*Math.PI*2-Math.PI/2;
  return s+`<circle cx="${(100+90*Math.cos(a)).toFixed(2)}" cy="${(100+90*Math.sin(a)).toFixed(2)}" r="5" class="n"/>`}
function tempoDial(k,cls){const r=tempoRead(k);
  return`<div class="tempo-dial ${cls||''}" data-k="${k}" aria-hidden="true"><svg viewBox="0 0 200 200">${tempoDots(r.n,r.f)}</svg><div class="tempo-well"><small class="tempo-cap">${esc(r.cap)}</small><b class="tempo-n${r.clk?' tempo-clk':''}">${tempoNum(r.v)}</b><small class="tempo-sub${r.clk?' tempo-pct':''}">${esc(r.sub)}</small></div></div>`}
DESIGNS.tempo={
  name:'Tempo',note:'Warm grey, raised discs, numbers in dots',chrome:'#E9E9E6',
  sw:['#E9E9E6','#FBFBFA','#FF5A1F','#151515'],
  scene(k){return dzScene(k,tempoDial(k))},
  /* the opening: the dial's dots count in one by one, the orange marker runs round to now, and the dial settles into its place on the page */
  intro(el,api){
    const still=(typeof noMotion==='function'&&noMotion())||matchMedia('(prefers-reduced-motion:reduce)').matches,OUT='cubic-bezier(.2,.8,.2,1)';
    const k=(typeof state!=='undefined'&&state.tab)||'today',r=tempoRead(k);
    el.innerHTML=`<div class="tempo-cv"></div><div class="tempo-ix">${tempoDial(k,'tempo-big')}</div>`;
    const cv=el.firstChild,box=el.lastChild,dial=box.firstChild;
    if(still){api.reveal(0);api.A(el,[{opacity:1},{opacity:0}],{duration:280,delay:120,fill:'forwards'});return 420}
    const D=Math.min(280,api.W-96);box.style.cssText=`left:${(api.W-D)/2}px;top:${(api.H-D)/2-20}px;width:${D}px;height:${D}px`;
    const dots=[...dial.querySelectorAll('circle:not(.n)')],mark=dial.querySelector('circle.n'),well=dial.querySelector('.tempo-well');
    api.A(dial,[{opacity:0,transform:'scale(.94)'},{opacity:1,transform:'none'}],{duration:360,easing:OUT,fill:'backwards'});
    dots.forEach((c,i)=>api.A(c,[{opacity:0},{opacity:1}],{duration:160,delay:160+i/dots.length*640,fill:'backwards'}));
    api.A(well,[{opacity:0},{opacity:1}],{duration:320,delay:420,fill:'backwards'});
    /* the marker travels from twelve o'clock to where now is */
    const turn=Math.floor(r.f*r.n)/r.n*360;mark.style.transformOrigin='100px 100px';
    api.A(mark,[{transform:`rotate(${-turn}deg)`,opacity:0},{transform:`rotate(${-turn}deg)`,opacity:1,offset:.12},{transform:'rotate(0deg)',opacity:1}],{duration:900,delay:200,easing:'cubic-bezier(.45,0,.15,1)',fill:'backwards'});
    /* hand over to the page: glide onto the real dial if it is in view, otherwise ease away */
    const T=1280,real=document.querySelector('#view .tempo-dial'),rr=real&&real.getBoundingClientRect();
    let to='scale(.9)';
    if(rr&&rr.width&&rr.top>0&&rr.bottom<api.H){const s=rr.width/D;to=`translate(${rr.left+rr.width/2-api.W/2}px,${rr.top+rr.height/2-(api.H/2-20)}px) scale(${s})`}
    api.A(box,[{transform:'none'},{transform:to}],{duration:620,delay:T,easing:'cubic-bezier(.5,0,.15,1)',fill:'forwards'});
    api.A(cv,[{opacity:1},{opacity:0}],{duration:420,delay:T+120,easing:'ease-out',fill:'forwards'});
    api.A(box,[{opacity:1},{opacity:0}],{duration:160,delay:T+600,fill:'forwards'});
    api.reveal(T+60);
    return T+780}
};
/* the clock on Today keeps time while the page is open */
setInterval(()=>{try{if(document.documentElement.dataset.design!=='tempo'||document.hidden)return;const r=tempoRead('today');
  document.querySelectorAll('.tempo-clk').forEach(n=>{if(n.dataset.v!==r.v){n.dataset.v=r.v;n.innerHTML=tempoNum(r.v)}});
  document.querySelectorAll('.tempo-pct').forEach(n=>{if(n.textContent!==r.sub)n.textContent=r.sub})}catch(e){}},20000);
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-tempo">
@import url('https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500&display=swap');
${P}{
  --bg:#E9E9E6; --surface:#FBFBFA; --surface2:#EFEFEC; --line:rgb(20 20 24 / .08); --ink:#151515; --ink2:#2E2E2C; --muted:#5C5C58;
  --accent:#FF5A1F; --accent-ink:#151515;
  --paper:#FBFBFA; --paper-ink:#151515; --paper-sub:#5C5C58; --paper-2:#EFEFEC; --paper-line:rgb(20 20 24 / .09);
  --ptile:#151515; --ptile-ink:#F5F5F2; --ptile-sub:#B0B0AB;
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --bar:#151515; --bar-ink:#A6A6A1; --late:#B5360A; --soon:#8A5200; --good:#1F7A43;
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:#FBFBFA; --pf2:#FBFBFA; --pin:#EFEFEC; --pin2:#EFEFEC; --pedge:transparent; --pedge2:transparent;
  --sh0:#E9E9E6; --sh1:#E9E9E6; --sh2:#E9E9E6; --sh3:#E9E9E6;
  --sgf:'Geist',-apple-system,BlinkMacSystemFont,'SF Pro Text','SF Pro Display','Inter',system-ui,'Segoe UI',Roboto,sans-serif;
  --serif:var(--sgf); --ui:var(--sgf); --mono:var(--sgf); --dot:var(--sgf);
  --tempo-mono:${tempoMono};
  --tempo-raise:inset 0 1px 0 #fff,0 0 0 1px rgb(20 20 24 / .035),0 1px 2px rgb(20 20 24 / .05),0 10px 22px -12px rgb(20 20 30 / .22);
  --tempo-disc:inset 0 1px 0 #fff,0 0 0 1px rgb(20 20 24 / .04),0 1px 2px rgb(20 20 24 / .07),0 8px 16px -6px rgb(20 20 30 / .2);
  --tempo-well:inset 0 1px 2px rgb(20 20 24 / .11),inset 0 0 0 1px rgb(20 20 24 / .03),0 1px 0 rgb(255 255 255 / .8);
  --tempo-edge:var(--tempo-raise);
  --tempo-ib:#FBFBFA; --tempo-ib-ink:#151515; --tempo-ib-sh:var(--tempo-disc); --tempo-av:#151515; --tempo-av-ink:#F5F5F2;
  --tempo-hd:#151515; --tempo-hd2:#777772; --tempo-hd3:#5C5C58; --tempo-on-sub:#B0B0AB; --tempo-solid:#151515; --tempo-solid-ink:#F5F5F2;
  --tempo-pill:#151515; --tempo-pill-ink:#F5F5F2; --tempo-pillb:#FF5A1F; --tempo-pillb-ink:#151515;
  --tempo-bar-sh:inset 0 1px 0 rgb(255 255 255 / .1),0 1px 2px rgb(20 20 24 / .2),0 16px 28px -12px rgb(20 20 30 / .5);
  --tempo-ind:#FBFBFA; --tempo-ind-ink:#151515; --tempo-ind-sh:inset 0 -1px 0 rgb(20 20 24 / .12);
  --tempo-fab-sh:inset 0 1px 0 rgb(255 255 255 / .35),inset 0 -1px 0 rgb(20 20 24 / .12),0 1px 2px rgb(20 20 24 / .18),0 14px 22px -10px rgb(60 30 16 / .5);
  --tempo-kc:#FF5A1F; --tempo-kc-ink:#151515; --tempo-kc-sub:rgb(21 21 21 / .86); --tempo-kc-track:rgb(21 21 21 / .16);
  --tempo-sheet:#EDEDEA; --tempo-sheet-sh:inset 0 1px 0 #fff,0 -12px 40px -12px rgb(20 20 30 / .3); --tempo-scrim:rgb(40 40 44 / .38); --tempo-grab:rgb(20 20 24 / .18);
  --tempo-toast:#151515; --tempo-toast-ink:#F5F5F2; --tempo-toast-sh:0 12px 24px -10px rgb(20 20 30 / .45); --tempo-toast-btn:rgb(255 255 255 / .14);
  --tempo-row:#FBFBFA; --tempo-sel:#151515; --tempo-acc-text:#B5360A;
  --tempo-urgent:#C2370F; --tempo-urgent-text:#A8300C; --tempo-urgent-on:#fff; --tempo-high:#D08A1E; --tempo-high-text:#7C4E00; --tempo-low:#8793A8; --tempo-low-text:#4E5A70;
  --tempo-caf:#B26A2C; --tempo-caf-text:#8A4E18;
  --tempo-shade:rgb(233 233 230 / .92);
  color-scheme:light;
}
/* ---- shared plumbing: every colour the Signal sheet hard-codes is re-pointed at this design's own values ---- */
${P},${P} body{background:var(--bg)!important}
${P} #boot0{background:var(--bg)!important;color:var(--bg)!important}
${P} .sgscene.dz{background:var(--tempo-scene,var(--bg))}
${P} #top .ib,${P}:not(.sg-over) #top .ib{background:var(--tempo-ib)!important;color:var(--tempo-ib-ink)!important;box-shadow:var(--tempo-ib-sh)!important}
${P} #top .av,${P}:not(.sg-over) #top .av{background:var(--tempo-av);color:var(--tempo-av-ink);box-shadow:var(--tempo-ib-sh)}
${P}:not(.sg-over) #top .hello h1,${P}:not(.sg-over) #top .hello h1 em{color:var(--tempo-hd)!important}
${P}:not(.sg-over) #top .hello .cap,${P}:not(.sg-over) #top .hello h1 .hl1{color:var(--tempo-hd3,var(--tempo-hd2))!important}
${P}.sg-over #top .hello h1,${P}.sg-over #top .hello h1 em{color:var(--tempo-page-ink,var(--ink))!important}
${P}.sg-over #top .hello .cap,${P}.sg-over #top .hello h1 .hl1{color:var(--tempo-page-sub,var(--muted))!important}
${P} .sghd .sgl>i{color:var(--tempo-hd);text-shadow:none}
${P} .sghd .sgl.sg2>i{color:var(--tempo-hd2)}
${P} .sgpill{background:var(--tempo-pill);color:var(--tempo-pill-ink);height:44px;-webkit-backdrop-filter:none;backdrop-filter:none}
${P} .sgpill b{background:var(--tempo-pillb);color:var(--tempo-pillb-ink)}
${P} .badge{background:var(--accent);color:var(--accent-ink);box-shadow:0 0 0 2px var(--bg)!important}
${P} .tabs{background:var(--bar);box-shadow:var(--tempo-bar-sh)!important}
${P} .tabs .ind,${P} .tabs .ind.lens{background:var(--tempo-ind);box-shadow:var(--tempo-ind-sh,none)}
${P} .tabs button{color:var(--bar-ink)}
${P} .tabs button.on,${P} .tabs button.under{color:var(--tempo-ind-ink)!important}
${P} .tabs.lensing button.on{color:var(--bar-ink)!important}
${P} .tabs .ind.lens .lmag,${P} .tabs .ind.lens .lmag *{color:var(--tempo-ind-ink)!important}
${P} .fab{background:var(--accent)!important;color:var(--accent-ink)!important;box-shadow:var(--tempo-fab-sh)!important}
${P} .sgt.kc{background:var(--tempo-kc);color:var(--tempo-kc-ink)}
${P} .sgt.kc .l{color:var(--tempo-kc-sub)}
${P} .sgt.kc .sgbar{background:var(--tempo-kc-track)}
${P} .sgt.kc .sgbar i{background:var(--tempo-kc-ink)}
${P} .hero .pill.light,${P} .hero .pill.light *{color:var(--accent-ink)!important}
${P} .fdw-d.on{color:var(--accent-ink)!important}
${P} #view :is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat,ul.list.rml),${P} .sgt:not(.big):not(.kc),${P} .chip:not(.on),${P} .link{box-shadow:var(--tempo-edge)!important}
${P} .sheet{background:var(--tempo-sheet)!important;box-shadow:var(--tempo-sheet-sh,none)}
${P} .wrap .scrim{background:var(--tempo-scrim)}
${P} .grab,${P} .sgcap i{background:var(--tempo-grab)}
${P} .toast{background:var(--tempo-toast)!important;color:var(--tempo-toast-ink)!important;box-shadow:var(--tempo-toast-sh,none)!important;border:0!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
${P} .toast.act button{background:var(--tempo-toast-btn);color:inherit}
${P} .dzr{background:var(--tempo-row,var(--surface2));color:var(--tempo-row-ink,var(--ink));box-shadow:var(--tempo-edge)}
${P} .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--tempo-sel,var(--accent))}
${P} .dzc{color:var(--tempo-acc-text,var(--accent))}
${P} .dzo{background:var(--tempo-row,var(--surface2));color:var(--tempo-row-ink,var(--ink));box-shadow:var(--tempo-edge)}
${P} :focus-visible{outline-color:var(--tempo-sel,var(--accent))}
/* reminder levels and the caffeine curve, in this palette */
${P} ul.rml>li.rmd.lv-Urgent{background:linear-gradient(90deg,color-mix(in srgb,var(--tempo-urgent) 16%,transparent),transparent 70%)!important;box-shadow:inset 4px 0 0 var(--tempo-urgent)!important}
${P} ul.rml>li.rmd.lv-Urgent .rt{color:var(--tempo-urgent-text)}
${P} ul.rml>li.rmd.lv-Urgent .rm-m b.lvt{background:var(--tempo-urgent);color:var(--tempo-urgent-on)!important}
${P} ul.rml>li.rmd.lv-High{box-shadow:inset 3px 0 0 var(--tempo-high)!important}
${P} ul.rml>li.rmd.lv-Low{box-shadow:inset 3px 0 0 var(--tempo-low)!important}
${P} .lv-Urgent{--imp:var(--tempo-urgent-text)}${P} .lv-High{--imp:var(--tempo-high-text)}${P} .lv-Low{--imp:var(--tempo-low-text)}
${P} li.row.lvr:not(.rmd).lv-Urgent{box-shadow:inset 5px 0 0 var(--tempo-urgent)!important;background:linear-gradient(90deg,color-mix(in srgb,var(--tempo-urgent) 14%,transparent),transparent 55%)!important}
${P} li.row.lvr:not(.rmd).lv-High{box-shadow:inset 4px 0 0 var(--tempo-high)!important}
${P} li.row.lvr:not(.rmd).lv-Low{box-shadow:inset 3px 0 0 var(--tempo-low)!important}
${P} .lvpick .sw-Low{--lc:var(--tempo-low-text)}${P} .lvpick .sw-High{--lc:var(--tempo-high-text)}${P} .lvpick .sw-Urgent{--lc:var(--tempo-urgent-text)}
${P} .lvpick .sw-Urgent[aria-pressed="true"]{background:var(--tempo-urgent);color:var(--tempo-urgent-on)}
${P} .cg-l{stroke:var(--tempo-caf)}${P} .cg-l.hot{stroke:var(--tempo-urgent)}${P} .cg-wired{fill:var(--tempo-urgent)}
${P} .cg-dot{fill:var(--tempo-caf);stroke:var(--surface)}
${P} .cg-m.rdy path{stroke:var(--good)}${P} .cg-m.rdy text{fill:var(--good)}
${P} .cg-m.bed path{stroke:var(--tempo-low-text)}${P} .cg-m.bed text{fill:var(--tempo-low-text)}
${P} .cg-z circle{fill:var(--tempo-low-text)}${P} .cg-z svg path{fill:var(--surface)}
${P} .cg-as{color:var(--tempo-low-text)}
${P} .caf-di{background:color-mix(in srgb,var(--tempo-caf) 18%,transparent);color:var(--tempo-caf-text)}
${P} .caf-rc svg{color:var(--tempo-caf-text)}
${P} .caf-l button[aria-pressed="true"]{background:color-mix(in srgb,var(--tempo-caf) 16%,transparent)}
${P} .wd i.has{color:var(--accent-ink)}
${P} .wd.on span{color:var(--tempo-on-sub)}
${P} .ilq{background:var(--tempo-urgent);color:var(--tempo-urgent-on);box-shadow:none}
${P} .jw-in button{background:var(--tempo-solid);color:var(--tempo-solid-ink);box-shadow:none}
${P} #tryNext{color:var(--accent-ink)!important}
${P} body::before{background:linear-gradient(to bottom,var(--tempo-shade),transparent)!important}
${P} .nbrail{background:var(--bar);color:var(--bar-ink);box-shadow:var(--tempo-bar-sh)}
/* ---- type: one sans at 500 and 600, dots for the numbers, mono for the small labels ---- */
${P} body{font-weight:450;letter-spacing:-.003em}
${P} .sgl>i,${P} .sghd .sgl>i{font-size:clamp(34px,10.4vw,42px);font-weight:600;letter-spacing:-.035em;line-height:1.06}
${P} h2,${P} :is(#top,#view) h2{font-weight:600;font-size:20px;letter-spacing:-.025em}
${P} h3{font-weight:600;letter-spacing:-.03em}
${P} .card h4,${P} h4{font-weight:600}
${P} .rt,${P} ul.rml>li.rmd .rt,${P} .dl-t{font-weight:550}
${P} .primary{font-weight:600}${P} .secondary{font-weight:550}
${P} .av{font-weight:600}${P} .badge{font-weight:600}
${P}[data-ltab="today"] #top .hello h1 em{font-weight:600}
${P}[data-ltab]:not([data-ltab="today"]) #top .hello h1{font-weight:600!important}
${P} :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.sgt .n,.dl .cd-l small){font-weight:600!important;letter-spacing:-.02em!important}
${P} #view .sgt .n,${P} #view .dl .cd-l span,${P} .tempo-n{font-family:"Doto8",var(--sgf)!important;font-weight:900!important;letter-spacing:.01em!important;font-variant-numeric:tabular-nums}
${P} #view .sgt .n small{font-family:var(--tempo-mono)!important;font-weight:500;font-size:12px;letter-spacing:0!important}
${P} #view .sgt .l,${P} #view .sgt.big .l,${P} .sgwk .lb,${P} .tempo-cap,${P} .tempo-sub,${P} #view .dl-s,${P} .sgpill b{font-family:var(--tempo-mono)!important;letter-spacing:0!important}
${P} #view .sgt .l,${P} #view .sgt.big .l{font-size:12px!important;font-weight:500!important}
/* ---- the dial ---- */
${P} .tempo-dial{position:absolute;right:20px;top:calc(var(--tb,62px) + 4px);width:146px;height:146px;border-radius:50%;
  background:linear-gradient(150deg,#FFFFFF,#F1F1EE);box-shadow:inset 0 1px 0 #fff,0 0 0 1px rgb(20 20 24 / .03),-6px -8px 18px rgb(255 255 255 / .85),8px 14px 28px -6px rgb(20 20 30 / .2)}
${P} .sgscene[data-k="today"] .tempo-dial{top:calc(var(--tb,62px) + 98px);width:162px;height:162px}
${P}:not([data-lay="port"]) .sgscene[data-k="today"] .tempo-dial{top:calc(var(--tb,62px) + 4px);width:146px;height:146px}
${P} .tempo-dial svg{position:absolute;inset:6%;width:88%;height:88%;overflow:visible}
${P} .tempo-dial circle.p{fill:#151515}${P} .tempo-dial circle.f{fill:#C2C2BD}${P} .tempo-dial circle.n{fill:#FF5A1F}
${P} .tempo-well{position:absolute;inset:17%;border-radius:50%;background:#F0F0ED;box-shadow:inset 2px 3px 7px rgb(20 20 24 / .09),inset -2px -3px 6px rgb(255 255 255 / .9);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;color:#151515}
${P} .tempo-n{font-size:30px;line-height:1;display:flex;align-items:center}
${P} .tempo-col{display:block;width:.14em;height:.5em;margin:0 .09em;background:radial-gradient(circle,currentColor 0 62%,transparent 66%) top/100% .14em no-repeat,radial-gradient(circle,currentColor 0 62%,transparent 66%) bottom/100% .14em no-repeat}
${P} .sgscene[data-k="today"] .tempo-n{font-size:31px}
${P} .tempo-cap,${P} .tempo-sub{font-size:10.5px;line-height:1.1;font-weight:500;color:#5C5C58;white-space:nowrap}
${P} .sgcap{background:transparent}${P} .sgcap i{display:none}
${P} .sgscene.dz{contain:layout}
/* ---- top bar ---- */
${P}.sg-over .top{box-shadow:0 1px 0 rgb(20 20 24 / .06)}
/* ---- surfaces: raised cards, wells for anything you type or slide in ---- */
${P} .hero,${P} .hero[class*=" h-"],${P} .journ-hero{box-shadow:var(--tempo-raise)}
${P} #view .card-s :is(.card-s,.habit,.tile,.stat,.ts-tile,.hstat,.tchip,.empty,.tcard),${P} #view .sec[data-shade] .card-s :is(.card-s,.habit,.stat,.ts-tile,.hstat,.tchip){box-shadow:none!important}
${P} .sgt.big{background:#151515;--paper-ink:#F5F5F2;--paper-sub:#B0B0AB;--paper-2:#34342F;--paper-line:rgb(255 255 255 / .14);--late:#FF9A72;color:#F5F5F2;box-shadow:inset 0 1px 0 rgb(255 255 255 / .1),0 12px 22px -12px rgb(20 20 30 / .45)}
${P} .sgt.kc{box-shadow:inset 0 1px 0 rgb(255 255 255 / .3),0 12px 22px -12px rgb(60 30 16 / .4)}
${P} .sgbar{background:#E3E3DF;box-shadow:inset 0 1px 1px rgb(20 20 24 / .1)}
${P} .sgbento .sgacts .pill.glassy{box-shadow:var(--tempo-raise)!important}
${P} .sgbento .sgacts .pill.light{box-shadow:0 10px 18px -10px rgb(20 20 30 / .5)}
${P} .ico{background:var(--surface2)}
${P} .chip .ico{box-shadow:inset 0 1px 2px rgb(20 20 24 / .08)}
${P} .chip.on,${P} .chip[aria-pressed="true"]{box-shadow:0 8px 14px -8px rgb(20 20 30 / .5)}
${P} .seg2{background:#E1E1DD;box-shadow:var(--tempo-well)}
${P} #view .card-s .seg2{background:#E6E6E2}
${P} .seg2 button{color:#4E4E4A}
${P} .seg2 button[aria-pressed="true"]{background:#FBFBFA;color:#151515;box-shadow:var(--tempo-disc)}
${P} input,${P} textarea,${P} select,${P} .jg-min{background-color:#E4E4E0!important;box-shadow:var(--tempo-well)!important;color:#151515}
${P} #view .card-s :is(input,textarea,select){background-color:#EBEBE7!important}
${P} input::placeholder,${P} textarea::placeholder{color:#62625E;opacity:1}
${P} input:focus,${P} textarea:focus{box-shadow:inset 0 0 0 2px #151515!important}
${P} .qbar{background:#E4E4E0;box-shadow:var(--tempo-well)}
${P} .qbar input{background:transparent!important;box-shadow:none!important}
${P} .primary{box-shadow:inset 0 1px 0 rgb(255 255 255 / .35),0 1px 2px rgb(20 20 24 / .14),0 12px 20px -12px rgb(60 30 16 / .55)}
${P} .secondary,${P} .sheet .ghost,${P} .sheet [data-introplay],${P} .x,${P} .banner button,${P} #view .card-s .link{background:#FBFBFA;box-shadow:var(--tempo-disc)}
${P} :is(.primary,.secondary,.pill,.link):disabled{box-shadow:none!important}
${P} .chk i{border-color:rgb(20 20 24 / .34);background:#F4F4F1;box-shadow:inset 0 1px 2px rgb(20 20 24 / .1)}
${P} .chk.on i{background:#151515;border-color:#151515;color:#FBFBFA}
${P} .meta,${P} .delta,${P} .tag{background:#E8E8E4;color:#2E2E2C}
${P} .dl-bar{background:#E3E3DF}
${P} .mot .mi,${P} .qbi{color:#C2410C}
${P} .tip{background:#151515;color:#F5F5F2}
/* ---- sheets ---- */
${P} .sheet{--surface2:#FBFBFA}
${P} .sheet .navrow{box-shadow:none}
${P} .sheet .navrow+.navrow{box-shadow:inset 0 1px 0 rgb(20 20 24 / .07)}
${P} .sheet .navrow .ico,${P} .sgadd .tilt .ico{background:#ECECE8}
${P} .sheet .chip:not(.on):not([aria-pressed="true"]){background:#FBFBFA}
${P} .ad-big{background:linear-gradient(180deg,#FFFFFF,#F4F4F1);box-shadow:inset 0 1px 0 #fff,0 0 0 1px rgb(20 20 24 / .04),0 1px 2px rgb(20 20 24 / .07),0 12px 20px -12px rgb(20 20 30 / .3)}
${P} .ad-big .ad-i{box-shadow:inset 0 1px 0 rgb(255 255 255 / .4),inset 0 -1px 0 rgb(0 0 0 / .14),0 6px 10px -6px rgb(20 20 30 / .45)}
${P} .ad-pill{background:linear-gradient(180deg,#FFFFFF,#F4F4F1);box-shadow:inset 0 1px 0 #fff,0 0 0 1px rgb(20 20 24 / .04),0 1px 2px rgb(20 20 24 / .06),0 8px 14px -10px rgb(20 20 30 / .3)}
${P} .ad-pill .ad-i{background:#ECECE8;box-shadow:inset 0 1px 2px rgb(20 20 24 / .12);color:color-mix(in srgb,var(--ac) 62%,#151515)}
${P} .ad-big:active,${P} .ad-pill:active{box-shadow:inset 0 1px 2px rgb(20 20 24 / .12),0 0 0 1px rgb(20 20 24 / .04)}
${P} .caf-l,${P} .caf-er,${P} .caf-dd,${P} .lvpick button,${P} .caf-rc button{box-shadow:0 0 0 1px rgb(20 20 24 / .05)}
${P} .caf-er input{background-color:#E4E4E0!important}
${P} .hicog button[aria-pressed="true"]{color:#151515}
/* ---- calendar ---- */
${P} .wk.card-s{background:var(--surface)!important;box-shadow:var(--tempo-raise)!important}
${P} .mgrid .mc.today,${P} .wk-head .wd.today{box-shadow:0 8px 14px -8px rgb(20 20 30 / .5)}
${P} .wk .blk{background:color-mix(in srgb,var(--c1,#8E88D8) 20%,#FBFBFA)!important;color:#151515!important}
${P} .cal-f button{box-shadow:var(--tempo-raise)}
/* ---- the opening ---- */
${P} #sgx .tempo-cv{position:absolute;inset:0;background:#E9E9E6}
${P} #sgx .tempo-ix{position:absolute;will-change:transform,opacity}
${P} #sgx .tempo-dial{position:absolute;inset:0;width:auto;height:auto;top:0;right:0}
${P} #sgx .tempo-n{font-size:54px}
${P} #sgx .tempo-cap,${P} #sgx .tempo-sub{font-size:14px}
${P} #sgx .tempo-well{gap:7px}
</style>`);
}
