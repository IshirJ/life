/* design: aurora */
{const S=dzSel('aurora')+'[data-design]';
DESIGNS.aurora={name:'Aurora',note:'Deep navy, teal, yellow and coral blocks',chrome:'#0E1433',sw:['#0E1433','#45D9C8','#FFD54A','#FF7D6E'],
  scene(k){let h='';const bk=(c,st)=>`<i class="aurora-bk ${c}" style="${st}"></i>`;
    if(k==='plan'){const t=(new Date().getDay()+6)%7;h=`<div class="aurora-rg">${[...Array(7)].map((_,i)=>`<i class="${i===t?'t':i<t?'p':''}"></i>`).join('')}</div>`}
    else if(k==='work')h=bk('b','right:24px;bottom:106px;width:176px;height:54px;transform:rotate(-5deg)')+bk('a','right:58px;bottom:46px;width:196px;height:54px;transform:rotate(3deg)');
    else if(k==='health')h=`<i class="aurora-dc"></i>`;
    else if(k==='mind')h=bk('a s','right:36px;bottom:112px;width:58px;height:58px;transform:rotate(-8deg)')+bk('b s','right:112px;bottom:58px;width:58px;height:58px;transform:rotate(5deg)')+bk('c s','right:22px;bottom:44px;width:58px;height:58px;transform:rotate(-3deg)');
    else h=bk('a','right:44px;bottom:112px;width:172px;height:58px;transform:rotate(-6deg)')+bk('b','right:20px;bottom:44px;width:150px;height:58px;transform:rotate(4deg)');
    return dzScene(k,`<div class="aurora-bd aurora-${k}" aria-hidden="true"><div class="aurora-gr"></div>${h}</div>`)},
  intro(el,api){const W=api.W,H=api.H,A=api.A,OUT='cubic-bezier(.2,.8,.2,1)',cols=4,rows=4,g=10,s=Math.floor((W-48-(cols-1)*g)/cols),x0=Math.round((W-(cols*s+(cols-1)*g))/2),y0=Math.round(H/2-(rows*s+(rows-1)*g)/2);
    let q='';for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)q+=`<i class="aurora-xq" style="left:${x0+c*(s+g)}px;top:${y0+r*(s+g)}px;width:${s}px;height:${s}px"></i>`;
    const card=(cl,c,r)=>`<i class="aurora-xb ${cl}" style="left:${x0+c*(s+g)}px;top:${y0+r*(s+g)+Math.round(s*.12)}px;width:${2*s+g}px;height:${Math.round(s*.76)}px"></i>`;
    el.innerHTML=`<div class="aurora-xs">${q}${card('a',0,1)}${card('b',2,2)}</div>`;
    const st=el.querySelector('.aurora-xs'),T=1320;
    [...el.querySelectorAll('.aurora-xq')].forEach((n,i)=>A(n,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:360,delay:40+(i%cols+Math.floor(i/cols))*45,easing:OUT,fill:'both'}));
    A(el.querySelector('.aurora-xb.a'),[{opacity:0,transform:'translateY(36px) rotate(-11deg)'},{opacity:1,transform:'rotate(-5deg)'}],{duration:520,delay:480,easing:OUT,fill:'both'});
    A(el.querySelector('.aurora-xb.b'),[{opacity:0,transform:'translateY(36px) rotate(10deg)'},{opacity:1,transform:'rotate(4deg)'}],{duration:520,delay:640,easing:OUT,fill:'both'});
    setTimeout(()=>{if(!el.isConnected)return;el.style.background='transparent';
      A(st,[{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.16)'}],{duration:520,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
      api.reveal(80)},T);
    return T+560}
};
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-aurora">
@import url('https://fonts.googleapis.com/css2?family=Red+Hat+Display:wght@500;600;700&family=Red+Hat+Text:wght@400;500;600;700&display=swap');
${S}{
  --bg:#0E1433; --surface:#182052; --surface2:#232C68; --line:rgb(170 185 255 / .13); --ink:#F4F5FF; --ink2:#DADDF5; --muted:#B1B8E0;
  --accent:#FFD54A; --accent-ink:#0D1440;
  --paper:#45D9C8; --paper-ink:#0D1440; --paper-sub:#1A2A5C; --paper-2:rgb(13 20 64 / .13); --paper-line:rgb(13 20 64 / .18);
  --ptile:#0E1433; --ptile-ink:#F4F5FF; --ptile-sub:#B1B8E0;
  --bar:#1A2358; --bar-ink:#ABB3DE; --late:#FF9483; --soon:#FFD54A; --good:#45D9C8;
  --sgf:'Red Hat Text',-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text','Helvetica Neue',system-ui,'Segoe UI',Roboto,sans-serif; --dz-disp:'Red Hat Display',-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text','Helvetica Neue',system-ui,'Segoe UI',Roboto,sans-serif;
  --r-xl:24px; --r-l:20px; --r-m:14px; --r-s:12px; --r-xs:8px;
  --dz-page:#0E1433; --dz-cover:#0E1433; --dz-cap-edge:inset 0 1px 0 rgb(170 185 255 / .12); --dz-grab:rgb(200 210 255 / .3);
  --dz-teal:#45D9C8; --dz-yellow:#FFD54A; --dz-coral:#FF7D6E;
  --dz-b1:linear-gradient(135deg,#3FD8C7 0%,#F1E25E 100%); --dz-b2:linear-gradient(135deg,#FFD54A 0%,#FF7D6E 100%);
  --dz-hw:700; --dz-hls:-.035em; --dz-hd:#F4F5FF; --dz-hd2:#B1B8E0; --dz-h2w:700; --dz-h2ls:-.025em; --dz-nw:700; --dz-nls:-.03em;
  --dz-ib:#182052; --dz-ib-ink:#F4F5FF; --dz-ib-edge:inset 0 1px 0 rgb(200 210 255 / .14);
  --dz-av:#45D9C8; --dz-av-ink:#0D1440; --dz-pill:#182052; --dz-pill-ink:#F4F5FF;
  --dz-edge:inset 0 1px 0 rgb(200 210 255 / .10),0 1px 2px rgb(4 8 30 / .4),0 16px 26px -20px rgb(4 8 30 / .9);
  --dz-sheet:#141B47; --dz-sheet-sh:inset 0 1px 0 rgb(200 210 255 / .14),0 -24px 60px rgb(4 8 30 / .6); --dz-sheet-grab:rgb(200 210 255 / .3);
  --dz-big:var(--dz-b1); --dz-big-sh:inset 0 1px 0 rgb(255 255 255 / .35),0 1px 2px rgb(4 8 30 / .4),0 16px 26px -20px rgb(4 8 30 / .9);
  --dz-kc:var(--dz-b2); --dz-kc-sub:rgb(13 20 64 / .82); --dz-kc-track:rgb(13 20 64 / .18);
  --dz-bar-sh:inset 0 1px 0 rgb(200 210 255 / .16),0 2px 4px rgb(4 8 30 / .4),0 14px 30px rgb(4 8 30 / .6);
  --dz-ind:#45D9C8; --dz-ind-ink:#0D1440; --dz-ind-sh:inset 0 1px 0 rgb(255 255 255 / .35);
  --dz-fab:#FFD54A; --dz-fab-ink:#0D1440; --dz-fab-sh:inset 0 1px 0 rgb(255 255 255 / .55),0 2px 4px rgb(4 8 30 / .4),0 12px 26px rgb(4 8 30 / .6);
  --dz-key:linear-gradient(180deg,#2B3579,#232C68); --dz-key-sh:inset 0 1px 0 rgb(200 210 255 / .16),inset 0 0 0 1px rgb(200 210 255 / .06),0 1px 2px rgb(4 8 30 / .5),0 12px 20px -14px rgb(4 8 30 / .9);
  --dz-toast:#F4F5FF; --dz-toast-ink:#0D1440;
  --dz-c1:#FFD54A; --dz-c2:#FF9483; --dz-k1:#45D9C8; --dz-k2:#FF9483; --dz-k3:#FFD54A;
  color-scheme:dark;
  --serif:var(--sgf); --ui:var(--sgf); --mono:var(--sgf); --dot:var(--sgf);
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:var(--surface); --pf2:var(--surface); --pin:var(--surface2); --pin2:var(--surface2); --pedge:transparent; --pedge2:transparent;
  --sh0:var(--dz-page); --sh1:var(--dz-page); --sh2:var(--dz-page); --sh3:var(--dz-page);
  --spring:cubic-bezier(.2,.8,.2,1); --out:cubic-bezier(.2,.8,.2,1);
  --glass-blur:0; --glass-tint:100;
}
/* ---------- page, cover, first paint ---------- */
${S},${S} body{background:var(--dz-page)!important}
${S} #boot0{background:var(--dz-page)!important;color:var(--dz-page)!important}
${S} #splashBg,${S} #ix3.ix5{background:var(--dz-page)!important}
${S} body::before{background:transparent!important}
${S} #sgx.dzx{background:var(--dz-cover)}
${S} .sgscene.dz{background:var(--dz-page)}
${S} .sgcap{background:var(--dz-page);box-shadow:var(--dz-cap-edge)}
${S} .sgcap i{background:var(--dz-grab)}
${S}.sg-over .top{background:var(--dz-page)!important}
${S}.sg-over body::after{background:var(--dz-page)}

/* ---------- type ---------- */
${S} .sgl>i{font-weight:var(--dz-hw);letter-spacing:var(--dz-hls)}
${S} .sghd .sgl>i{color:var(--dz-hd);text-shadow:none;line-height:1.04}
${S} .sghd .sgl.sg2>i{color:var(--dz-hd2)}
${S} h2,${S} :is(#top,#view) h2{font-weight:var(--dz-h2w);letter-spacing:var(--dz-h2ls)}
${S} h3,${S} #sheetBody h3{font-weight:var(--dz-h2w);letter-spacing:var(--dz-h2ls)}
${S} :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.sgt .n,.dl .cd-l span,.dl .cd-l small){font-weight:var(--dz-nw)!important;letter-spacing:var(--dz-nls)!important}
${S} #view .sgt.big .n,${S} #view .sgt.kc .n{font-family:var(--sgf)!important;font-weight:var(--dz-nw)!important;letter-spacing:var(--dz-nls)!important}
${S} :is(.av,.badge,.sgpill b,.caf-gh,.lvt,.cg-as,.toast.act button),${S} li.row.rmd .rm-m b.lvt,${S} .hero .fd-head b,${S} .hero .fdv b{font-weight:600!important}
${S} .cg-m text,${S} .cg-tl{font-weight:600}

/* ---------- top bar ---------- */
${S}:not(.sg-over) #top .ib{background:var(--dz-ib);color:var(--dz-ib-ink);box-shadow:var(--dz-ib-edge)!important}
${S}:not(.sg-over) #top .av{background:var(--dz-av);color:var(--dz-av-ink)}
${S} .av{background:var(--dz-av);color:var(--dz-av-ink)}
${S}:not(.sg-over) #top .hello h1,${S}:not(.sg-over) #top .hello h1 em{color:var(--dz-hd)!important}
${S}:not(.sg-over) #top .hello .cap,${S}:not(.sg-over) #top .hello h1 .hl1{color:var(--dz-hd2)!important}
${S}.sg-over #top .hello h1,${S}.sg-over #top .hello h1 em{color:var(--dz-hd)!important}
${S}.sg-over #top .hello .cap,${S}.sg-over #top .hello h1 .hl1{color:var(--dz-hd2)!important}
${S} .badge{background:var(--accent);color:var(--accent-ink);box-shadow:0 0 0 3px var(--dz-page)}
${S} .sgpill{background:var(--dz-pill);color:var(--dz-pill-ink);box-shadow:var(--dz-edge)}
${S} .sgpill b{background:var(--accent);color:var(--accent-ink)}

/* ---------- depth: surface step, hairline, top highlight, soft layered shadow ---------- */
${S} #view :is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat,ul.list.rml),${S} .sgt:not(.big):not(.kc),${S} .chip:not(.on),${S} .link,${S} .ib{box-shadow:var(--dz-edge)!important}
${S} #view .card-s :is(.card-s,.habit,.tile,.stat,.ts-tile,.hstat,.tchip,.row,.empty,.tcard){box-shadow:none!important}
${S} .sheet{background:var(--dz-sheet)!important;box-shadow:var(--dz-sheet-sh)}
${S} .grab{background:var(--dz-sheet-grab)}
${S} .wk.card-s{background:var(--surface)!important;box-shadow:var(--dz-edge)!important}
${S} .mgrid .mc.today,${S} .wk-head .wd.today{box-shadow:none}

/* ---------- Today's tiles ---------- */
${S} .sgt.big{background:var(--dz-big);box-shadow:var(--dz-big-sh)}
${S} .sgt.kc{background:var(--dz-kc);color:var(--accent-ink);box-shadow:var(--dz-big-sh)}
${S} .sgt.kc .l{color:var(--dz-kc-sub)}
${S} .sgt.kc .sgbar{background:var(--dz-kc-track)}
${S} .sgt.kc .sgbar i{background:var(--accent-ink)}
${S} .hero,${S} .hero[class*=" h-"],${S} .journ-hero{box-shadow:var(--dz-big-sh)}
${S} .hero .pill.light,${S} .hero .pill.light *{color:var(--accent-ink)!important}
${S} .fdw-d.on{color:var(--accent-ink)!important}
${S} .sgbento .sgacts .pill.glassy{box-shadow:var(--dz-edge)!important}

/* ---------- tab bar and + ---------- */
${S} .tabs{background:var(--bar);box-shadow:var(--dz-bar-sh)!important}
${S} .tabs .ind,${S} .tabs .ind.lens{background:var(--dz-ind);box-shadow:var(--dz-ind-sh)}
${S} .tabs button{color:var(--bar-ink)}
${S} .tabs button.on,${S} .tabs button.under{color:var(--dz-ind-ink)!important}
${S} .tabs.lensing button.on{color:var(--bar-ink)!important}
${S} .tabs .ind.lens .lmag,${S} .tabs .ind.lens .lmag *{color:var(--dz-ind-ink)!important}
${S} .fab{background:var(--dz-fab)!important;color:var(--dz-fab-ink);box-shadow:var(--dz-fab-sh)}
${S} .fab svg{stroke:currentColor}
${S} .fab:active{transform:scale(.94)}

/* ---------- sheets, the + sheet, forms ---------- */
${S} .ad-big{background:var(--dz-key);box-shadow:var(--dz-key-sh)}
${S} .ad-pill{background:var(--dz-key);box-shadow:var(--dz-key-sh)}
${S} .ad-big:active,${S} .ad-pill:active{box-shadow:var(--dz-edge)}
${S} .ad-h i{background:var(--muted)}
${S} input:focus,${S} textarea:focus{box-shadow:inset 0 0 0 2px var(--accent)}
${S} .toast{background:var(--dz-toast)!important;color:var(--dz-toast-ink)!important;border:0;border-radius:999px;font:600 14px var(--sgf);-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:0 1px 2px rgb(0 0 0 / .3),0 14px 30px -10px rgb(0 0 0 / .55)}
${S} .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--accent)}

/* ---------- caffeine and calendar colours, from this palette ---------- */
${S} .cg-l{stroke:var(--dz-c1)}${S} .cg-l.hot{stroke:var(--late)}${S} .cg-wired{fill:var(--late)}
${S} .cg-dot{fill:var(--dz-c1)}
${S} .cg-m.rdy path{stroke:var(--good)}${S} .cg-m.rdy text{fill:var(--good)}
${S} .cg-m.bed path{stroke:var(--dz-c2)}${S} .cg-m.bed text{fill:var(--dz-c2)}
${S} .cg-z circle{fill:var(--dz-c2)}${S} .cg-z svg path{fill:var(--surface)}
${S} .cg-as{color:var(--dz-c2)}
${S} .caf-di{background:color-mix(in srgb,var(--dz-c1) 18%,transparent);color:var(--dz-c1)}
${S} .caf-rc svg{color:var(--dz-c1)}
${S} .caf-l button[aria-pressed="true"]{background:color-mix(in srgb,var(--dz-c1) 14%,transparent)}
${S} .k-class{--c1:var(--dz-k1)}${S} .k-meeting{--c1:var(--dz-k2)}${S} .k-block{--c1:var(--dz-k3)}
${S} .cal-f button i.k-class{background:var(--dz-k1)!important}${S} .cal-f button i.k-meeting{background:var(--dz-k2)!important}
${S} .wd i.has{background:var(--accent);color:var(--accent-ink)}
${S} .hicog button[aria-pressed="true"]{color:var(--accent-ink)}
${S} .lvpick .sw-Urgent[aria-pressed="true"]{color:#fff}
${S} .jbar>i{background:var(--accent)}
${S} .a3d svg.f{filter:none}
${S} .wk .blk small{color:var(--ink2)}
${S} .wk-head .wd.on span{color:inherit;opacity:.72}
${S} #tryNext,${S} #tryNext *{color:var(--accent-ink)!important}

${S} .ilq{background:var(--surface2)!important;color:var(--ink)!important}
${S} #view .wk .blk small{color:var(--ink)}
${S} .lvpick .sw-Urgent{--lc:var(--late)}
${S} .lvpick .sw-Urgent[aria-pressed="true"]{background:var(--late);color:#1A0503}
${S} ul.rml>li.rmd.lv-Urgent .rm-m b.lvt,${S} li.row.rmd.lv-Urgent .rm-m b.lvt{color:#1A0503!important}

/* ---------- aurora: deep navy, a few blocks of teal, yellow and coral ---------- */
${S} body :is(.sgl>i,h2,h2 *,h3,h3 *,.sgt .n,.hero .big,.wnum,.stat .v,.dl .cd-l span,.wk-top b,.ts-c b,.sgt .l),${S} #view .sgt.big .n,${S} #view .sgt.kc .n{font-family:var(--dz-disp)!important}
${S} .sghd .sgl>i{font-size:clamp(38px,12vw,50px)}
/* the colour blocks: the big tile, the accent tile and each tab's slab. Everything on them is navy. */
${S} .hero,${S} .hero[class*=" h-"],${S} .journ-hero{background:var(--dz-b1)!important}
${S} .hero .pill.light,${S} .hero[class*=" h-"]:not(.h-today) .pill.light{background:#0D1440!important;color:#F4F5FF!important}
${S} .hero .pill.light *{color:#F4F5FF!important}
${S} .hero .pill.glassy{background:rgb(13 20 64 / .13)!important}
${S} .sgwk .bar{border-radius:var(--r-xs);background:rgb(13 20 64 / .16)}
${S} .sgwk .d.on .bar{background:#0D1440}
${S} .sgring circle{stroke:rgb(13 20 64 / .18)}
${S} .sgring .a{stroke:#0D1440}
${S} .sgt .sgbar{height:6px}
${S} .sgt.pr .sgbar i{background:var(--dz-teal)}
${S} .sgt:not(.kc):not(.pr) .sgbar i{background:var(--dz-yellow)}
${S} .dl-bar i{background:var(--dz-teal)!important}
${S} .dls .dl:nth-child(2n) .dl-bar i{background:var(--dz-coral)!important}
/* controls: the chosen one is teal, the action is yellow */
${S} .chip.on,${S} .chip[aria-pressed="true"],${S} .jg-chips .chip[aria-pressed="true"]{background:var(--dz-teal)!important;color:#0D1440!important}
${S} .chip.on .ico{background:rgb(13 20 64 / .16);color:#0D1440}
${S} .seg2 button[aria-pressed="true"]{background:var(--dz-teal);color:#0D1440}
${S} .sgbento .sgacts .pill.light{background:var(--accent)!important;color:var(--accent-ink)!important}
${S} .folder.on,${S} #view .folder.on,${S} #view .folder.card-s.on{background:var(--dz-b2)!important;color:#0D1440!important}
${S} #view .folder.on b,${S} #view .folder.on .cap,${S} #view .folder.on span{color:#0D1440!important}
${S} #view .folder.on .ico{background:rgb(13 20 64 / .16)!important;color:#0D1440!important}
${S} .chk i{border-radius:var(--r-xs)}
${S} .chk.on i{background:var(--dz-teal);border-color:var(--dz-teal);color:#0D1440}
${S} .qbi,${S} .mot .mi{color:var(--accent)}
${S} .qbar button{background:var(--accent);color:var(--accent-ink)}
${S} .jw-in button{background:var(--accent);color:var(--accent-ink)}
/* the + sheet: three flat fills in turn */
${S} .ad-big .ad-i{background:var(--dz-teal);color:#0D1440;box-shadow:inset 0 1px 0 rgb(255 255 255 / .35)}
${S} .ad-big:nth-child(3n+2) .ad-i{background:var(--dz-yellow)}
${S} .ad-big:nth-child(3n+3) .ad-i{background:var(--dz-coral)}
${S} .ad-pill .ad-i{background:var(--bg);color:var(--dz-teal);box-shadow:inset 0 1px 2px rgb(4 8 30 / .6)}
/* calendar: every day is a ring */
${S} .mgrid{gap:2px}
${S} .mgrid .mc{padding:3px 0 0;gap:3px;background:transparent!important;box-shadow:none!important;aspect-ratio:1/1.1}
${S} .mgrid .mc b.num{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:14px;box-shadow:inset 0 0 0 1.5px rgb(170 185 255 / .2);color:var(--ink)}
${S} .mgrid .mc:has(.dots i) b.num{box-shadow:inset 0 0 0 2px var(--dz-teal)}
${S} .mgrid .mc:has(.dots i.due) b.num{box-shadow:inset 0 0 0 2px var(--dz-coral)}
${S} .mgrid .mc.today b.num{background:var(--accent);color:var(--accent-ink);box-shadow:none}
${S} .mgrid .mc.on b.num{background:var(--ink);color:var(--bg);box-shadow:none}
${S} .mgrid .mc.on.today b.num{background:var(--accent);color:var(--accent-ink);box-shadow:0 0 0 2px var(--surface),0 0 0 4px var(--accent)}
${S} .mgrid .mc .dots i{width:4px;height:4px}
${S} .wk-head .wd{background:transparent!important;box-shadow:none!important;color:var(--ink)}
${S} .wk-head .wd b.num{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:14px;box-shadow:inset 0 0 0 1.5px rgb(170 185 255 / .2);color:var(--ink)}
${S} .wk-head .wd.today b.num,${S} .wk-head .wd.on.today b.num{background:var(--accent);color:var(--accent-ink);box-shadow:none}
${S} .wk-head .wd.on:not(.today) b.num{background:var(--ink);color:var(--bg);box-shadow:none}
${S} .wk-head .wd.on span{color:var(--ink);opacity:1}
${S} .wk-head .wd i.has{background:var(--dz-coral);color:#0D1440}
${S} .wk-nav{border-radius:50%;background:var(--surface2)}
${S} .nowline,${S} .nowline::before{background:var(--dz-coral)}

/* ---------- backdrop: a board of squares with a few colour blocks on it ---------- */
${S} .aurora-bd{position:absolute;inset:0;pointer-events:none;overflow:hidden}
${S} .aurora-gr{position:absolute;left:-40px;right:-40px;top:-30px;bottom:-30px;transform:rotate(-7deg);background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='68' height='68'%3E%3Crect x='4' y='4' width='60' height='60' rx='14' fill='%23131A44'/%3E%3C/svg%3E") 0 0/68px 68px}
${S} .aurora-bk{position:absolute;display:block;border-radius:var(--r-m);box-shadow:inset 0 1px 0 rgb(255 255 255 / .35),0 14px 22px -14px rgb(4 8 30 / .8)}
${S} .aurora-bk.a{background:var(--dz-b1)}
${S} .aurora-bk.b{background:var(--dz-b2)}
${S} .aurora-bk.c{background:var(--dz-coral)}
${S} .aurora-bk::after{content:"";position:absolute;right:14px;top:50%;width:20px;height:20px;margin-top:-10px;border-radius:6px;background:rgb(255 255 255 / .34)}
${S} .aurora-bk.s::after{display:none}
${S} .aurora-rg{position:absolute;left:20px;right:20px;bottom:58px;display:flex;justify-content:space-between}
${S} .aurora-rg i{display:block;width:36px;height:36px;border-radius:50%;box-shadow:inset 0 0 0 2px rgb(170 185 255 / .28)}
${S} .aurora-rg i.p{box-shadow:inset 0 0 0 2px #45D9C8}
${S} .aurora-rg i.t{background:#FFD54A;box-shadow:0 0 0 3px #0E1433,0 0 0 5px #FFD54A}
${S} .aurora-dc{position:absolute;right:26px;bottom:52px;width:132px;height:132px;border-radius:50%;background:var(--dz-b1);box-shadow:inset 0 1px 0 rgb(255 255 255 / .35),0 0 0 10px #0E1433,0 0 0 12px rgb(170 185 255 / .2)}
${S} .aurora-dc::after{content:"";position:absolute;right:-12px;top:10px;width:26px;height:26px;border-radius:50%;background:#FF7D6E;box-shadow:0 0 0 4px #0E1433}

/* ---------- opening: the board is laid out, two blocks land on it, then you pass through ---------- */
${S} .aurora-xs{position:absolute;inset:0;background:#0E1433;will-change:transform,opacity}
${S} .aurora-xq{position:absolute;border-radius:var(--r-l);background:#182052;opacity:0}
${S} .aurora-xb{position:absolute;border-radius:var(--r-l);opacity:0;box-shadow:inset 0 1px 0 rgb(255 255 255 / .35),0 18px 28px -16px rgb(4 8 30 / .9)}
${S} .aurora-xb.a{background:linear-gradient(135deg,#3FD8C7 0%,#F1E25E 100%)}
${S} .aurora-xb.b{background:linear-gradient(135deg,#FFD54A 0%,#FF7D6E 100%)}
${S} .aurora-xb::after{content:"";position:absolute;right:16px;top:50%;width:24px;height:24px;margin-top:-12px;border-radius:8px;background:rgb(255 255 255 / .36)}
</style>`);}
