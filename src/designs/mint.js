/* design: mint
   A pale sage page carrying flat black cards, with lime, lilac and orange used as solid blocks and every small control cut
   at the corners instead of rounded. The backdrop is a chain of those cut blocks; nothing is shaded, depth comes from black on sage. */
{
const P=dzSel('mint')+'[data-design]';
const mintHex=(cx,cy,r)=>{const w=r*.92,h=r;return[[cx,cy-h],[cx+w,cy-h*.5],[cx+w,cy+h*.5],[cx,cy+h],[cx-w,cy+h*.5],[cx-w,cy-h*.5]].map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ')};
/* four blocks linked in a chain; each tab leads with a different colour */
function mintBlocks(k,cls){
  const o={today:0,plan:1,work:2,health:3,mind:1}[k]||0,C=['#A6E660','#B8B1F9','#F4A06B','#1E5A3C'],c=i=>C[(i+o)%4];
  return`<svg class="mint-blk ${cls||''}" viewBox="0 0 200 220" aria-hidden="true">
    <g class="mint-ln"><path d="M150 0 L150 34 L196 60"/><path d="M22 214 L22 176 L4 166"/></g>
    <g class="mint-b b1"><polygon points="${mintHex(70,52,44)}" fill="${c(0)}" stroke="${c(0)}"/></g>
    <g class="mint-b b2"><polygon points="${mintHex(146,96,40)}" fill="${c(1)}" stroke="${c(1)}"/></g>
    <g class="mint-b b3"><polygon points="${mintHex(72,138,42)}" fill="${c(2)}" stroke="${c(2)}"/></g>
    <g class="mint-b b4"><polygon points="${mintHex(142,176,32)}" fill="${c(3)}" stroke="${c(3)}"/></g>
    <g class="mint-dot"><polygon points="${mintHex(182,28,9)}" fill="#0E1310"/><polygon points="${mintHex(18,104,6)}" fill="#E0703A"/></g>
  </svg>`}
DESIGNS.mint={
  name:'Mint',note:'Sage page, black cards, lime, lilac and orange blocks',chrome:'#C6DCB4',
  sw:['#C6DCB4','#0E1310','#A6E660','#B8B1F9'],
  scene(k){return dzScene(k,mintBlocks(k))},
  /* the opening: the four blocks drop into a chain one after another, hold, then the chain slides to its corner of the page */
  intro(el,api){
    const still=(typeof noMotion==='function'&&noMotion())||matchMedia('(prefers-reduced-motion:reduce)').matches,OUT='cubic-bezier(.2,.8,.2,1)';
    const k=(typeof state!=='undefined'&&state.tab)||'today',d=new Date();
    el.innerHTML=`<div class="mint-cv"></div><div class="mint-ix">${mintBlocks(k)}</div><div class="mint-tx"><span><i>${esc(d.toLocaleDateString('en-US',{weekday:'long'}))}</i></span></div>`;
    const [cv,box,tx]=el.children;
    if(still){api.reveal(0);api.A(el,[{opacity:1},{opacity:0}],{duration:280,delay:120,fill:'forwards'});return 420}
    const Wd=Math.min(250,api.W-110),Hd=Wd*1.1,L=(api.W-Wd)/2,Tp=(api.H-Hd)/2-36;
    box.style.cssText=`left:${L}px;top:${Tp}px;width:${Wd}px;height:${Hd}px`;
    tx.style.cssText=`left:0;right:0;top:${Tp+Hd+22}px`;
    const bs=[...box.querySelectorAll('.mint-b')],extra=[...box.querySelectorAll('.mint-ln,.mint-dot')];
    bs.forEach((b,i)=>api.A(b,[{transform:'translateY(-46px)',opacity:0},{transform:'none',opacity:1}],{duration:420,delay:120+i*130,easing:OUT,fill:'backwards'}));
    extra.forEach((n,i)=>api.A(n,[{opacity:0},{opacity:1}],{duration:300,delay:700+i*80,fill:'backwards'}));
    api.A(tx.querySelector('i'),[{transform:'translateY(105%)'},{transform:'none'}],{duration:520,delay:520,easing:OUT,fill:'backwards'});
    const T=1320,real=document.querySelector('#view .mint-blk'),rr=real&&real.getBoundingClientRect();let to='translateY(-30px) scale(.92)';
    if(rr&&rr.width&&rr.top>0&&rr.bottom<api.H){const s=rr.width/Wd;to=`translate(${rr.left+rr.width/2-(L+Wd/2)}px,${rr.top+rr.height/2-(Tp+Hd/2)}px) scale(${s})`}
    api.A(tx,[{opacity:1},{opacity:0}],{duration:200,delay:T-60,fill:'forwards'});
    api.A(box,[{transform:'none'},{transform:to}],{duration:600,delay:T,easing:'cubic-bezier(.5,0,.15,1)',fill:'forwards'});
    api.A(cv,[{opacity:1},{opacity:0}],{duration:400,delay:T+140,easing:'ease-out',fill:'forwards'});
    api.A(box,[{opacity:1},{opacity:0}],{duration:140,delay:T+600,fill:'forwards'});
    api.reveal(T+80);
    return T+760}
};
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-mint">
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400..700&display=swap');
${P}{
  --bg:#C6DCB4; --surface:#0E1310; --surface2:#1C241E; --line:rgb(240 250 235 / .1); --ink:#F2F6EC; --ink2:#DCE3D5; --muted:#AEBAA8;
  --accent:#A6E660; --accent-ink:#0E1310;
  --paper:#0E1310; --paper-ink:#F2F6EC; --paper-sub:#AEBAA8; --paper-2:#1C241E; --paper-line:rgb(240 250 235 / .12);
  --ptile:#1C241E; --ptile-ink:#F2F6EC; --ptile-sub:#AEBAA8;
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --bar:#0E1310; --bar-ink:#A3B09D; --late:#FF9D8C; --soon:#F4C06B; --good:#A6E660;
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:#0E1310; --pf2:#0E1310; --pin:#1C241E; --pin2:#1C241E; --pedge:transparent; --pedge2:transparent;
  --sh0:#C6DCB4; --sh1:#C6DCB4; --sh2:#C6DCB4; --sh3:#C6DCB4;
  --sgf:'Space Grotesk',-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text','Inter',system-ui,'Segoe UI',Roboto,sans-serif;
  --serif:var(--sgf); --ui:var(--sgf); --mono:var(--sgf); --dot:var(--sgf);
  --mint-lime:#A6E660; --mint-lilac:#B8B1F9; --mint-orange:#F4A06B; --mint-black:#0E1310;
  --mint-pi:#0E1A11; --mint-ps:#35453A;
  --mint-c8:polygon(8px 0,calc(100% - 8px) 0,100% 8px,100% calc(100% - 8px),calc(100% - 8px) 100%,8px 100%,0 calc(100% - 8px),0 8px);
  --mint-c12:polygon(12px 0,calc(100% - 12px) 0,100% 12px,100% calc(100% - 12px),calc(100% - 12px) 100%,12px 100%,0 calc(100% - 12px),0 12px);
  --mint-c5:polygon(5px 0,calc(100% - 5px) 0,100% 5px,100% calc(100% - 5px),calc(100% - 5px) 100%,5px 100%,0 calc(100% - 5px),0 5px);
  --mint-c16:polygon(16px 0,calc(100% - 16px) 0,100% 16px,100% calc(100% - 16px),calc(100% - 16px) 100%,16px 100%,0 calc(100% - 16px),0 16px);
  --mint-edge:none;
  --mint-ib:#0E1310; --mint-ib-ink:#F2F6EC; --mint-ib-sh:none; --mint-av:#A6E660; --mint-av-ink:#0E1310;
  --mint-hd:#0E1A11; --mint-hd2:#3D523F; --mint-hd3:#35453A; --mint-on-sub:#2A3A22; --mint-solid:#A6E660; --mint-solid-ink:#0E1310;
  --mint-page-ink:#0E1A11; --mint-page-sub:#35453A;
  --mint-pill:#0E1310; --mint-pill-ink:#F2F6EC; --mint-pillb:#A6E660; --mint-pillb-ink:#0E1310;
  --mint-bar-sh:none; --mint-ind:#A6E660; --mint-ind-ink:#0E1310; --mint-fab-sh:none;
  --mint-kc:#B8B1F9; --mint-kc-ink:#0E1310; --mint-kc-sub:rgb(14 19 16 / .84); --mint-kc-track:rgb(14 19 16 / .16);
  --mint-sheet:#0E1310; --mint-scrim:rgb(22 36 24 / .55); --mint-grab:rgb(240 250 235 / .28);
  --mint-toast:#0E1310; --mint-toast-ink:#F2F6EC; --mint-toast-btn:rgb(240 250 235 / .14);
  --mint-row:#1C241E; --mint-sel:#A6E660;
  --mint-urgent:#FF7A66; --mint-urgent-text:#FF9D8C; --mint-urgent-on:#0E1310; --mint-high:#F4A06B; --mint-high-text:#F4B487; --mint-low:#B8B1F9; --mint-low-text:#C5BFFA;
  --mint-caf:#F4A06B; --mint-caf-text:#F4B487;
  --mint-shade:rgb(198 220 180 / .92);
  color-scheme:dark;
}
/* ---- shared plumbing: every colour the Signal sheet hard-codes is re-pointed at this design's own values ---- */
${P},${P} body{background:var(--bg)!important}
${P} #boot0{background:var(--bg)!important;color:var(--bg)!important}
${P} .sgscene.dz{background:var(--mint-scene,var(--bg))}
${P} #top .ib,${P}:not(.sg-over) #top .ib{background:var(--mint-ib)!important;color:var(--mint-ib-ink)!important;box-shadow:var(--mint-ib-sh)!important}
${P} #top .av,${P}:not(.sg-over) #top .av{background:var(--mint-av);color:var(--mint-av-ink);box-shadow:var(--mint-ib-sh)}
${P}:not(.sg-over) #top .hello h1,${P}:not(.sg-over) #top .hello h1 em{color:var(--mint-hd)!important}
${P}:not(.sg-over) #top .hello .cap,${P}:not(.sg-over) #top .hello h1 .hl1{color:var(--mint-hd3,var(--mint-hd2))!important}
${P}.sg-over #top .hello h1,${P}.sg-over #top .hello h1 em{color:var(--mint-page-ink,var(--ink))!important}
${P}.sg-over #top .hello .cap,${P}.sg-over #top .hello h1 .hl1{color:var(--mint-page-sub,var(--muted))!important}
${P} .sghd .sgl>i{color:var(--mint-hd);text-shadow:none}
${P} .sghd .sgl.sg2>i{color:var(--mint-hd2)}
${P} .sgpill{background:var(--mint-pill);color:var(--mint-pill-ink);height:44px;-webkit-backdrop-filter:none;backdrop-filter:none}
${P} .sgpill b{background:var(--mint-pillb);color:var(--mint-pillb-ink)}
${P} .badge{background:var(--accent);color:var(--accent-ink);box-shadow:0 0 0 2px var(--bg)!important}
${P} .tabs{background:var(--bar);box-shadow:var(--mint-bar-sh)!important}
${P} .tabs .ind,${P} .tabs .ind.lens{background:var(--mint-ind);box-shadow:var(--mint-ind-sh,none)}
${P} .tabs button{color:var(--bar-ink)}
${P} .tabs button.on,${P} .tabs button.under{color:var(--mint-ind-ink)!important}
${P} .tabs.lensing button.on{color:var(--bar-ink)!important}
${P} .tabs .ind.lens .lmag,${P} .tabs .ind.lens .lmag *{color:var(--mint-ind-ink)!important}
${P} .fab{background:var(--accent)!important;color:var(--accent-ink)!important;box-shadow:var(--mint-fab-sh)!important}
${P} .sgt.kc{background:var(--mint-kc);color:var(--mint-kc-ink)}
${P} .sgt.kc .l{color:var(--mint-kc-sub)}
${P} .sgt.kc .sgbar{background:var(--mint-kc-track)}
${P} .sgt.kc .sgbar i{background:var(--mint-kc-ink)}
${P} .hero .pill.light,${P} .hero .pill.light *{color:var(--accent-ink)!important}
${P} .fdw-d.on{color:var(--accent-ink)!important}
${P} #view :is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat,ul.list.rml),${P} .sgt:not(.big):not(.kc),${P} .chip:not(.on),${P} .link{box-shadow:var(--mint-edge)!important}
${P} .sheet{background:var(--mint-sheet)!important;box-shadow:var(--mint-sheet-sh,none)}
${P} .wrap .scrim{background:var(--mint-scrim)}
${P} .grab,${P} .sgcap i{background:var(--mint-grab)}
${P} .toast{background:var(--mint-toast)!important;color:var(--mint-toast-ink)!important;box-shadow:var(--mint-toast-sh,none)!important;border:0!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
${P} .toast.act button{background:var(--mint-toast-btn);color:inherit}
${P} .dzr{background:var(--mint-row,var(--surface2));color:var(--mint-row-ink,var(--ink));box-shadow:var(--mint-edge)}
${P} .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--mint-sel,var(--accent))}
${P} .dzc{color:var(--mint-acc-text,var(--accent))}
${P} .dzo{background:var(--mint-row,var(--surface2));color:var(--mint-row-ink,var(--ink));box-shadow:var(--mint-edge)}
${P} :focus-visible{outline-color:var(--mint-sel,var(--accent))}
/* reminder levels and the caffeine curve, in this palette */
${P} ul.rml>li.rmd.lv-Urgent{background:linear-gradient(90deg,color-mix(in srgb,var(--mint-urgent) 16%,transparent),transparent 70%)!important;box-shadow:inset 4px 0 0 var(--mint-urgent)!important}
${P} ul.rml>li.rmd.lv-Urgent .rt{color:var(--mint-urgent-text)}
${P} ul.rml>li.rmd.lv-Urgent .rm-m b.lvt{background:var(--mint-urgent);color:var(--mint-urgent-on)!important}
${P} ul.rml>li.rmd.lv-High{box-shadow:inset 3px 0 0 var(--mint-high)!important}
${P} ul.rml>li.rmd.lv-Low{box-shadow:inset 3px 0 0 var(--mint-low)!important}
${P} .lv-Urgent{--imp:var(--mint-urgent-text)}${P} .lv-High{--imp:var(--mint-high-text)}${P} .lv-Low{--imp:var(--mint-low-text)}
${P} li.row.lvr:not(.rmd).lv-Urgent{box-shadow:inset 5px 0 0 var(--mint-urgent)!important;background:linear-gradient(90deg,color-mix(in srgb,var(--mint-urgent) 14%,transparent),transparent 55%)!important}
${P} li.row.lvr:not(.rmd).lv-High{box-shadow:inset 4px 0 0 var(--mint-high)!important}
${P} li.row.lvr:not(.rmd).lv-Low{box-shadow:inset 3px 0 0 var(--mint-low)!important}
${P} .lvpick .sw-Low{--lc:var(--mint-low-text)}${P} .lvpick .sw-High{--lc:var(--mint-high-text)}${P} .lvpick .sw-Urgent{--lc:var(--mint-urgent-text)}
${P} .lvpick .sw-Urgent[aria-pressed="true"]{background:var(--mint-urgent);color:var(--mint-urgent-on)}
${P} .cg-l{stroke:var(--mint-caf)}${P} .cg-l.hot{stroke:var(--mint-urgent)}${P} .cg-wired{fill:var(--mint-urgent)}
${P} .cg-dot{fill:var(--mint-caf);stroke:var(--surface)}
${P} .cg-m.rdy path{stroke:var(--good)}${P} .cg-m.rdy text{fill:var(--good)}
${P} .cg-m.bed path{stroke:var(--mint-low-text)}${P} .cg-m.bed text{fill:var(--mint-low-text)}
${P} .cg-z circle{fill:var(--mint-low-text)}${P} .cg-z svg path{fill:var(--surface)}
${P} .cg-as{color:var(--mint-low-text)}
${P} .caf-di{background:color-mix(in srgb,var(--mint-caf) 18%,transparent);color:var(--mint-caf-text)}
${P} .caf-rc svg{color:var(--mint-caf-text)}
${P} .caf-l button[aria-pressed="true"]{background:color-mix(in srgb,var(--mint-caf) 16%,transparent)}
${P} .wd i.has{color:var(--accent-ink)}
${P} .wd.on span{color:var(--mint-on-sub)}
${P} .ilq{background:var(--mint-urgent);color:var(--mint-urgent-on);box-shadow:none}
${P} .jw-in button{background:var(--mint-solid);color:var(--mint-solid-ink);box-shadow:none}
${P} #tryNext{color:var(--accent-ink)!important}
${P} body::before{background:linear-gradient(to bottom,var(--mint-shade),transparent)!important}
${P} .nbrail{background:var(--bar);color:var(--bar-ink);box-shadow:var(--mint-bar-sh)}
/* ---- two inks: light on the black cards (the default), dark for anything that sits straight on the sage page ---- */
${P} #view :is(.sec-h,.pane>p,.pane>.small,.pane>.hint,.pane>.cap,.pane>h2,.pane>h3,.sec>p,.sec>.small,.sec>.hint,.sec>.cap,.sec>h3,.sec>h4,.tli>.tm){--ink:var(--mint-pi);--ink2:var(--mint-pi);--muted:var(--mint-ps);--line:rgb(14 26 17 / .16);color:var(--mint-pi)}
${P} #view .sec-h :is(.link,.chip,.seg2,.ib){--ink:#F2F6EC;--ink2:#DCE3D5;--muted:#AEBAA8;--line:rgb(240 250 235 / .1)}
${P} #view .sec-h :is(h2,h2 *,.cap,small,span:not(.link span),svg.i:not(.link svg)){color:var(--mint-pi)}
${P} #view .sec-h :is(.link,.link *){color:#F2F6EC}
${P}.sg-over .top{background:var(--bg)!important}
/* ---- type: a squared grotesque, medium weights ---- */
${P} body{font-weight:450;letter-spacing:-.005em}
${P} .sgl>i,${P} .sghd .sgl>i{font-size:clamp(38px,11.6vw,48px);font-weight:600;letter-spacing:-.045em;line-height:1.02}
${P} h2,${P} :is(#top,#view) h2{font-weight:600;font-size:21px;letter-spacing:-.03em}
${P} h3{font-weight:600;letter-spacing:-.035em}
${P} .card h4,${P} h4{font-weight:600}
${P} .rt,${P} ul.rml>li.rmd .rt,${P} .dl-t{font-weight:550}
${P} .primary{font-weight:650}${P} .secondary{font-weight:600}
${P}[data-ltab="today"] #top .hello h1 em{font-weight:650}
${P}[data-ltab]:not([data-ltab="today"]) #top .hello h1{font-weight:650!important}
${P} :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.sgt .n,.dl .cd-l span,.dl .cd-l small){font-weight:600!important;letter-spacing:-.04em!important}
${P} #view .sgt.big .n,${P} #view .sgt.kc .n{font-family:var(--sgf)!important;font-weight:600!important;letter-spacing:-.05em!important}
${P} #view .sgt.big .n{font-size:50px!important}
${P} #view .sgt.big:not(.wk) .n{font-size:56px!important}
/* ---- the backdrop ---- */
${P} .mint-blk{position:absolute;right:14px;top:calc(var(--tb,62px) + 6px);width:160px;height:176px;overflow:visible}
${P} .sgscene[data-k="today"] .mint-blk{top:calc(var(--tb,62px) + 84px);width:164px;height:180px;right:12px}
${P}:not([data-lay="port"]) .sgscene[data-k="today"] .mint-blk{top:calc(var(--tb,62px) + 6px);width:150px;height:165px}
${P}:not([data-lay="port"]) .mint-blk{width:150px;height:165px}
${P} .mint-b polygon{stroke-width:7;stroke-linejoin:round}
${P} .mint-ln path{fill:none;stroke:rgb(14 26 17 / .34);stroke-width:1}
${P} .sgcap{background:transparent}${P} .sgcap i{display:none}
${P} .sgscene.dz{contain:layout}
/* ---- shape: cut corners on everything you press, squared cards ---- */
${P} .chip,${P} .link,${P} .sgpill,${P} .cal-f button,${P} .ad-pill,${P} .caf-rc button,${P} .sgt.nx,${P} .seg2 button,${P} .ts-pill,${P} .tip{border-radius:0!important;clip-path:var(--mint-c8)}
${P} .primary,${P} .secondary,${P} .pill,${P} .sgbento .sgacts .pill,${P} .sheet .ghost,${P} .sheet [data-introplay],${P} .seg2,${P} .qbar,${P} .sgadd .tilt,${P} .banner button,${P} .jw-in button,${P} .toast{border-radius:0!important;clip-path:var(--mint-c12)}
${P} .meta,${P} .delta,${P} .tag,${P} .imp-tag,${P} .sgpill b,${P} ul.rml>li.rmd.lv-Urgent .rm-m b.lvt{border-radius:0!important;clip-path:var(--mint-c5)}
${P} .fab{border-radius:0!important;clip-path:var(--mint-c16)}
${P} .ib,${P} .av,${P} .x,${P} .fd-nav button{border-radius:12px!important}
${P} .ico,${P} .chip .ico,${P} .mot .mi,${P} .caf-di,${P} .ad-big .ad-i,${P} .ad-pill .ad-i{border-radius:0!important;clip-path:var(--mint-c8)}
${P} .ad-pill .ad-i,${P} .chip .ico{clip-path:var(--mint-c5)}
${P} .chk i{border-radius:8px}
${P} .tabs{border-radius:22px}
${P} .tabs .ind,${P} .tabs .ind.lens{border-radius:16px}
${P} #view :is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat,.sgt,ul.list.rml){border-radius:22px!important}
${P} #view .card-s :is(.card-s,.habit,.tile,.stat,.ts-tile,.hstat,.tchip,.row,.empty,.tcard),${P} #view .sec[data-shade] .card-s :is(.card-s,.habit,.stat,.ts-tile,.hstat,.tchip){border-radius:12px!important}
${P} .hero,${P} .hero[class*=" h-"],${P} .journ-hero{border-radius:22px}
${P} .m-bottom{border-radius:28px 28px 0 0}
${P} input,${P} textarea,${P} select{border-radius:12px!important}
${P} .badge{border-radius:6px}
/* ---- blocks of colour ---- */
${P} .sgt.big{background:#A6E660;--paper-ink:#0E1310;--paper-sub:rgb(14 19 16 / .82);--paper-2:rgb(14 19 16 / .16);--paper-line:rgb(14 19 16 / .16);--late:#7A1E08;color:#0E1310}
${P} .sgt.big .sgring .a{stroke:#0E1310}
${P} .sgt.big .sgwk .d.on .bar{background:#0E1310}
${P} .sgt.pr{background:#F4A06B;color:#0E1310;--muted:rgb(14 19 16 / .84)}
${P} .sgt.pr .l,${P} .sgt.pr .n small{color:rgb(14 19 16 / .84)}
${P} .sgt.pr .sgbar{background:rgb(14 19 16 / .16)}${P} .sgt.pr .sgbar i{background:#0E1310}
${P} .sgbar i{background:#A6E660}
${P} .sgbento .sgacts .pill.light{background:#A6E660!important;color:#0E1310!important}
${P} .sgbento .sgacts .pill.glassy{background:#0E1310!important;color:#F2F6EC!important}
${P} .chip.on,${P} .chip[aria-pressed="true"],${P} .jg-chips .chip[aria-pressed="true"],${P} .seg2 button[aria-pressed="true"],${P} .day.on,${P} .qbar button,${P} .tip{background:#A6E660!important;color:#0E1310!important}
${P} #view .folder.on,${P} #view .folder.card-s.on{background:#A6E660!important;color:#0E1310!important}
${P} #view .folder.on b,${P} #view .folder.on .cap,${P} #view .folder.on span{color:#0E1310!important}
${P} #view .folder.on .ico{background:#0E1310!important;color:#A6E660!important}
${P} .chip.on .ico{background:#0E1310;color:#A6E660}
${P} .chk i{border-color:rgb(240 250 235 / .45)}
${P} .chk.on i{background:#A6E660;border-color:#A6E660;color:#0E1310}
${P} .dl-bar i{background:#F4A06B!important}
${P} #view .habit .hring{background:radial-gradient(closest-side,var(--surface) 80%,transparent 81% 100%),conic-gradient(#A6E660 var(--p),var(--surface2) 0)}
${P} .mot .mi,${P} .qbi{color:#A6E660}
${P} .cal-f button:last-child i{background:#F4A06B!important}
${P} input::placeholder,${P} textarea::placeholder{color:#A3B09D;opacity:1}
${P} input:focus,${P} textarea:focus{box-shadow:inset 0 0 0 2px #A6E660!important}
${P} .hm button.now{box-shadow:0 0 0 2px var(--surface),0 0 0 3.5px #A6E660}
/* ---- sheets ---- */
${P} .sheet .navrow .ico,${P} .sgadd .tilt .ico{background:#0E1310}
${P} .sheet .set-grp+.navrow{border-radius:16px 16px 0 0}
${P} .sheet .navrow:has(+.set-grp),${P} .sheet .navrow:last-child{border-radius:0 0 16px 16px}
${P} .sheet .set-grp+.navrow:has(+.set-grp),${P} .sheet .set-grp+.navrow:last-child{border-radius:16px}
${P} .ad-big{background:#1C241E;box-shadow:none;border-radius:16px}
${P} .ad-big .ad-i{background:var(--ac);box-shadow:none}
${P} .ad-pill{background:#1C241E;box-shadow:none}
${P} .ad-pill .ad-i{background:#0E1310;box-shadow:none;color:color-mix(in srgb,var(--ac) 70%,#fff)}
${P} .ad-big:active,${P} .ad-pill:active{box-shadow:none}
${P} .dzr,${P} .dzo{border-radius:16px}
/* ---- calendar ---- */
${P} .wk.card-s{background:var(--surface)!important;box-shadow:none!important}
${P} .wk .blk{color:#F2F6EC!important;border-radius:0!important}
${P} .mgrid .mc,${P} .wk-head .wd{border-radius:8px}
${P} .mgrid .mc.on,${P} .wk-head .wd.on{background:#A6E660;color:#0E1310}
${P} .mgrid .mc.on b,${P} .wk-head .wd.on b{color:#0E1310!important}
${P} .mgrid .mc.today,${P} .wk-head .wd.today{box-shadow:none}
${P} .wd i.has{background:#F4A06B}
${P} .mgrid .mc .dots i.due{background:#F4A06B}
/* ---- the opening ---- */
${P} #sgx .mint-cv{position:absolute;inset:0;background:#C6DCB4}
${P} #sgx .mint-ix{position:absolute;will-change:transform,opacity}
${P} #sgx .mint-blk{position:absolute;inset:0;width:100%;height:100%;top:0;right:0}
${P} #sgx .mint-b,${P} #sgx .mint-ln,${P} #sgx .mint-dot{will-change:transform,opacity}
${P} #sgx .mint-tx{position:absolute;text-align:center;color:#0E1A11;will-change:opacity}
${P} #sgx .mint-tx span{display:inline-block;overflow:hidden;padding-bottom:.1em}
${P} #sgx .mint-tx i{display:block;font:600 30px/1.05 var(--sgf);letter-spacing:-.04em}
</style>`);
}
