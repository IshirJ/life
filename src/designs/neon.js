/* design: neon */
{const S=dzSel('neon')+'[data-design]';
DESIGNS.neon={name:'Neon',note:'Black and white panels, one green',chrome:'#000000',sw:['#000000','#FFFFFF','#2FEA6C','#1C1C1C'],
  scene(k){const r=sgRnd({today:5,plan:17,work:29,health:41,mind:53}[k]||5);let h='';
    if(k==='health'){const N=40,pts=[];for(let i=0;i<=N;i++){const x=i/N;pts.push([x*390,96-52*x-22*Math.sin(x*7.2+.6)*(.35+x*.65)-9*Math.sin(x*17)])}
      const d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' '),m=pts[29];
      h=`<svg class="neon-ln" viewBox="0 0 390 150" preserveAspectRatio="none"><defs><linearGradient id="neonA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2FEA6C" stop-opacity=".5"/><stop offset="1" stop-color="#2FEA6C" stop-opacity="0"/></linearGradient></defs><path class="a" fill="url(#neonA)" d="${d} L390 150 L0 150Z"/><path d="${d}"/></svg><i class="neon-dot" style="left:${(m[0]/390*100).toFixed(1)}%;bottom:${(34+150-m[1]).toFixed(0)}px"></i>`}
    else if(k==='mind'){const c=125,ring=[34,64,94,120].map(q=>`<circle class="r" cx="${c}" cy="${c}" r="${q}"/>`).join('');
      const poly=[...Array(7)].map((_,i)=>{const a=i/7*6.283-1.2,q=48+r()*40;return (c+Math.cos(a)*q).toFixed(1)+','+(c+Math.sin(a)*q).toFixed(1)}).join(' ');
      const dots=[...Array(22)].map((_,i)=>{const a=r()*6.283,q=14+r()*104,in1=q<70;return `<circle cx="${(c+Math.cos(a)*q).toFixed(1)}" cy="${(c+Math.sin(a)*q).toFixed(1)}" r="${in1?2.6:2}" fill="${in1?(i%3?'#2FEA6C':'#FFFFFF'):'#5E635F'}"/>`}).join('');
      h=`<svg class="neon-rd" viewBox="0 0 250 250">${ring}<polygon points="${poly}"/>${dots}</svg>`}
    else if(k==='plan'){const t=(new Date().getDay()+6)%7;
      h=`<div class="neon-bars">${[...Array(7)].map((_,i)=>`<i class="${i===t?'w':i<t?'d':''}" style="height:${(i===t?100:34+r()*52).toFixed(0)}%"></i>`).join('')}</div><div class="neon-lb">${['M','T','W','T','F','S','S'].map((l,i)=>`<span class="${i===t?'on':''}">${l}</span>`).join('')}</div>`}
    else if(k==='work'){h=`<div class="neon-bars">${[...Array(8)].map((_,i)=>`<i class="${i===7?'w':i<2?'d':''}" style="height:${(24+i*10.5+r()*5).toFixed(0)}%"></i>`).join('')}</div>`}
    else{const hs=[46,70,38,84,58,100,66];h=`<div class="neon-bars">${hs.map((v,i)=>`<i class="${i===5?'w':i===2?'d':''}" style="height:${v}%"></i>`).join('')}</div>`}
    return dzScene(k,`<div class="neon-bd neon-${k}" aria-hidden="true">${h}</div>`)},
  intro(el,api){const W=api.W,H=api.H,A=api.A,N=7,w=Math.ceil(W/N)+1,OUT='cubic-bezier(.2,.8,.2,1)',IO='cubic-bezier(.7,0,.2,1)',hs=[.34,.58,.46,.78,.62,.9,.7],d=new Date(),CAP=w;
    el.innerHTML=`<div class="neon-xc">${hs.map((_,i)=>`<i style="left:${i*(w-1)}px;width:${w}px;height:${H+CAP+2}px;transform:translateY(${H}px)"></i>`).join('')}</div><div class="neon-xt"><b>${esc(d.toLocaleDateString('en-US',{weekday:'long'}))}</b><span>${d.getDate()} ${esc(d.toLocaleDateString('en-US',{month:'long'}))}</span></div>`;
    const cols=[...el.querySelectorAll('.neon-xc i')],tx=el.querySelector('.neon-xt'),T=1520,at=y=>`translateY(${Math.round(y)}px)`;
    cols.forEach((c,i)=>{const y1=H*(1-hs[i]);A(c,[{transform:at(H)},{transform:at(y1)}],{duration:520,delay:60+i*55,easing:OUT,fill:'both'});
      A(c,[{transform:at(y1)},{transform:at(-CAP)}],{duration:400,delay:800+i*18,easing:IO,fill:'forwards'})});
    A(tx,[{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:340,delay:1080,easing:OUT,fill:'both'});
    setTimeout(()=>{if(!el.isConnected)return;el.style.background='transparent';
      A(tx,[{opacity:1},{opacity:0}],{duration:180,fill:'forwards'});
      cols.forEach((c,i)=>A(c,[{transform:at(-CAP)},{transform:at(-(H+CAP+4))}],{duration:460,delay:i*40,easing:IO,fill:'forwards'}));
      api.reveal(140)},T);
    return T+460+N*40+40}
};
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-neon">
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap');
${S}{
  --bg:#000000; --surface:#111111; --surface2:#1C1C1C; --line:rgb(255 255 255 / .10); --ink:#FFFFFF; --ink2:#E6E8E6; --muted:#A3A8A4;
  --accent:#2FEA6C; --accent-ink:#00140A;
  --paper:#FFFFFF; --paper-ink:#050505; --paper-sub:#4C524E; --paper-2:#ECEEEC; --paper-line:rgb(0 0 0 / .10);
  --ptile:#0A0A0A; --ptile-ink:#FFFFFF; --ptile-sub:#A3A8A4;
  --bar:#0E0E0E; --bar-ink:#9CA19D; --late:#FF8A6B; --soon:#FFC46B; --good:#2FEA6C;
  --sgf:'Outfit',-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text','Helvetica Neue',system-ui,'Segoe UI',Roboto,sans-serif;
  --r-xl:32px; --r-l:28px; --r-m:16px; --r-s:12px; --r-xs:8px;
  --dz-page:#000000; --dz-cover:#000000; --dz-cap-edge:inset 0 1px 0 rgb(255 255 255 / .16); --dz-grab:rgb(255 255 255 / .26);
  --dz-hw:300; --dz-hls:-.04em; --dz-hd:#FFFFFF; --dz-hd2:#A3A8A4; --dz-h2w:400; --dz-h2ls:-.025em; --dz-nw:300; --dz-nls:-.035em;
  --dz-ib:#0B0B0B; --dz-ib-ink:#FFFFFF; --dz-ib-edge:inset 0 0 0 1px rgb(255 255 255 / .18);
  --dz-av:#FFFFFF; --dz-av-ink:#000000; --dz-pill:#111111; --dz-pill-ink:#FFFFFF;
  --dz-edge:inset 0 1px 0 rgb(255 255 255 / .10),inset 0 0 0 1px rgb(255 255 255 / .07);
  --dz-sheet:#101010; --dz-sheet-sh:inset 0 1px 0 rgb(255 255 255 / .14),0 -24px 60px rgb(0 0 0 / .7); --dz-sheet-grab:rgb(255 255 255 / .24);
  --dz-big:#FFFFFF; --dz-big-sh:none;
  --dz-kc:var(--accent); --dz-kc-sub:rgb(0 20 10 / .8); --dz-kc-track:rgb(0 0 0 / .16);
  --dz-bar-sh:inset 0 1px 0 rgb(255 255 255 / .12),inset 0 0 0 1px rgb(255 255 255 / .08),0 14px 32px rgb(0 0 0 / .7);
  --dz-ind:#FFFFFF; --dz-ind-ink:#000000; --dz-ind-sh:none;
  --dz-fab:var(--accent); --dz-fab-ink:#00140A; --dz-fab-sh:inset 0 1px 0 rgb(255 255 255 / .4),0 12px 28px rgb(0 0 0 / .6);
  --dz-key:linear-gradient(180deg,#202020,#161616); --dz-key-sh:inset 0 1px 0 rgb(255 255 255 / .13),inset 0 0 0 1px rgb(255 255 255 / .06),0 1px 2px rgb(0 0 0 / .5),0 12px 20px -14px rgb(0 0 0 / .9);
  --dz-toast:#FFFFFF; --dz-toast-ink:#000000;
  --dz-c1:#2FEA6C; --dz-c2:#FFFFFF; --dz-k1:#2FEA6C; --dz-k2:#FFFFFF; --dz-k3:#8A8F8B;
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

/* ---------- neon: black and white panels, one green, thin geometric type ---------- */
${S} body{font-weight:400}
${S} .sghd .sgl>i{font-size:clamp(40px,12.8vw,54px)}
${S} .rt,${S} ul.rml>li.rmd .rt,${S} .dl-t,${S} .habit b,${S} .sheet .navrow .t,${S} .dzn b,${S} .dzo b{font-weight:500}
${S} .sgt .l,${S} .sgt.big .l{font-weight:400}
${S} #view .sgt.big .n{font-size:56px!important}
${S} #view .sgt.big.wk .n{font-size:48px!important}
${S} .sgt.kc .n{font-size:34px}
${S} .hero .big,${S} .hero[class*=" h-"] .big{font-weight:300!important}
/* controls are drawn in outline until they are chosen */
${S} .chip:not(.on):not([aria-pressed="true"]),${S} #view .card-s .chip:not(.on):not([aria-pressed="true"]),${S} .sheet .chip:not(.on):not([aria-pressed="true"]){background:transparent;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .2)!important}
${S} .chip .ico{background:var(--surface2)}
${S} .chip.on .ico{background:#000;color:#fff}
${S} .link{background:transparent;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .2)!important}
${S} .secondary,${S} .sheet .ghost,${S} .sheet [data-introplay]{background:transparent;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .24)}
${S} .sgbento .sgacts .pill.glassy{background:transparent!important;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .22)!important}
${S} .cal-f button{background:transparent;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .16)}
${S} .seg2{background:var(--surface);box-shadow:inset 0 0 0 1px rgb(255 255 255 / .08)}
/* the arrow in a circle: on the two lit tiles, and around every chevron */
${S} .sgt.big.wk::after,${S} .sgt.kc::after{content:"";position:absolute;right:12px;top:12px;width:30px;height:30px;border-radius:50%;background:#000 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fff' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M8 16 16 8M9.5 8H16v6.5'/%3E%3C/svg%3E") center/16px no-repeat;pointer-events:none}
${S} .sgt.kc::after{background-color:rgb(0 20 10 / .92)}
${S} .sheet .navrow svg.chev,${S} .dzo svg.chev{width:30px;height:30px;padding:7px;border-radius:50%;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .16);color:var(--ink)}
${S} .wk-nav{border-radius:50%;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .16);background:transparent}
/* week bars and progress */
${S} .sgwk .bar{border-radius:999px;background:var(--paper-2)}
${S} .sgwk .d.on .bar{background:var(--accent)}
${S} .sgt .sgbar{height:4px}
${S} .sgt:not(.kc) .sgbar i{background:var(--accent)}
${S} .dl-bar i{background:var(--accent)!important}
${S} .chk.on i{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
/* the + sheet: white discs for the three keys, green glyphs on the rest */
${S} .ad-big .ad-i{border-radius:50%;background:#FFFFFF;color:#000000;box-shadow:none}
${S} .ad-pill .ad-i{background:#000000;color:var(--accent);box-shadow:inset 0 0 0 1px rgb(255 255 255 / .12)}
${S} .qbi,${S} .mot .mi{color:var(--accent)}
${S} .qbar{box-shadow:inset 0 0 0 1px rgb(255 255 255 / .10)}
${S} .qbar button{background:#FFFFFF;color:#000000}
${S} .jw-in button,${S} .jw-in button.secondary{background:#FFFFFF;color:#000000;box-shadow:none}
/* calendar */
${S} .mgrid .mc.on,${S} .wk-head .wd.on{background:#FFFFFF;color:#000000}
${S} .mgrid .mc.today:not(.on) b{color:var(--accent)}
${S} .wk .blk{border-radius:var(--r-xs)}
${S} .nowline,${S} .nowline::before{background:var(--accent)}

/* ---------- backdrop: a chart per tab ---------- */
${S} .neon-bd{position:absolute;inset:0;pointer-events:none}
${S} .neon-bars{position:absolute;left:18px;right:18px;bottom:52px;height:118px;display:flex;align-items:flex-end;gap:8px}
${S} .neon-today .neon-bars{left:44%;height:132px;gap:7px}
${S} .neon-bars i{flex:1 1 0;min-width:0;border-radius:999px;background:linear-gradient(180deg,#2FEA6C 0%,#2FEA6C 30%,rgb(47 234 108 / .14) 100%)}
${S} .neon-bars i.w{background:linear-gradient(180deg,#FFFFFF 0%,#FFFFFF 30%,rgb(255 255 255 / .12) 100%)}
${S} .neon-bars i.d{background:#141414;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .08)}
${S} .neon-plan .neon-bars{bottom:70px;height:96px}
${S} .neon-lb{position:absolute;left:18px;right:18px;bottom:46px;display:flex;gap:8px}
${S} .neon-lb span{flex:1 1 0;text-align:center;font:400 12px/1 var(--sgf);color:#8F9490}
${S} .neon-lb span.on{color:#FFFFFF}
${S} .neon-ln{position:absolute;left:0;right:0;bottom:34px;width:100%;height:150px}
${S} .neon-ln path{fill:none;stroke:#FFFFFF;stroke-width:1.4;vector-effect:non-scaling-stroke}
${S} .neon-ln path.a{stroke:none;fill:url(#neonA)}
${S} .neon-dot{position:absolute;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:#2FEA6C;box-shadow:0 0 0 4px #000,0 0 0 5px rgb(255 255 255 / .5)}
${S} .neon-rd{position:absolute;right:-34px;bottom:8px;width:250px;height:250px}
${S} .neon-rd circle.r{fill:none;stroke:rgb(255 255 255 / .13);stroke-width:1}
${S} .neon-rd polygon{fill:rgb(47 234 108 / .16);stroke:#2FEA6C;stroke-width:1.2;stroke-linejoin:round}

/* ---------- opening: the chart fills the screen, then lifts off column by column ---------- */
${S} .neon-xc i{position:absolute;top:0;background:#2FEA6C;border-radius:999px 999px 0 0;will-change:transform}
${S} .neon-xt{position:absolute;left:24px;right:24px;top:38%;color:#00140A;opacity:0}
${S} .neon-xt b{display:block;font:300 54px/1 var(--sgf);letter-spacing:-.04em}
${S} .neon-xt span{display:block;margin-top:8px;font:400 20px/1.2 var(--sgf);letter-spacing:-.01em;color:rgb(0 20 10 / .8)}
</style>`);}
