/* design: forest */
{const S=dzSel('forest')+'[data-design]';
DESIGNS.forest={name:'Forest',note:'Black cards on pale mint, capsule bars',chrome:'#CFE6D4',sw:['#CFE6D4','#0E1210','#74D69A','#D2B062'],
  scene(k){const C=['#7F9E6C','#A9C6D6','#74D69A','#D2B062'],r=sgRnd({today:7,plan:19,work:31,health:43,mind:59}[k]||7);let h='';
    const cap=(th,f,c)=>`<i style="height:${th}%"><b style="height:${f}%;background:${c}"></b></i>`;
    if(k==='plan'){const t=(new Date().getDay()+6)%7;h=`<div class="forest-caps">${[...Array(7)].map((_,i)=>cap(i===t?100:72+((i*37)%24),i===t?78:28+r()*44,i===t?C[2]:C[[0,1,3][i%3]])).join('')}</div>`}
    else if(k==='work'){h=`<div class="forest-rows">${[[82,C[1]],[58,C[2]],[70,C[3]],[36,C[0]]].map(([w,c])=>`<i><b style="width:${w}%;background:${c}"></b></i>`).join('')}</div>`}
    else if(k==='health'){const R=54,L=2*Math.PI*R,seg=(a,b,c)=>`<circle cx="75" cy="75" r="${R}" fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round" stroke-dasharray="${(L*(b-a)).toFixed(1)} ${L.toFixed(1)}" transform="rotate(${(a*360-90).toFixed(0)} 75 75)"/>`;
      h=`<svg class="forest-dn" viewBox="0 0 150 150"><circle cx="75" cy="75" r="75" fill="#0E1210"/><circle cx="75" cy="75" r="${R}" fill="none" stroke="#1C2420" stroke-width="13"/>${seg(.04,.36,C[3])}${seg(.44,.66,C[1])}${seg(.74,.94,C[0])}<circle cx="75" cy="75" r="33" fill="${C[2]}"/></svg>`}
    else if(k==='mind'){h=`<div class="forest-tags">${[[[64,C[1]],[44,'#0E1210'],[82,C[0]]],[[52,C[3]],[96,'#0E1210'],[40,C[2]]],[[88,C[2]],[56,C[1]]]].map(row=>`<span>${row.map(([w,c])=>`<i style="width:${w}px;background:${c}"></i>`).join('')}</span>`).join('')}</div>`}
    else h=`<div class="forest-caps">${[[78,52,C[0]],[92,66,C[1]],[100,84,C[2]],[86,48,C[3]],[70,38,C[0]]].map(a=>cap(a[0],a[1],a[2])).join('')}</div>`;
    return dzScene(k,`<div class="forest-bd forest-${k}" aria-hidden="true">${h}</div>`)},
  intro(el,api){const W=api.W,H=api.H,A=api.A,h1=Math.ceil(H/2),OUT='cubic-bezier(.2,.8,.2,1)',IO='cubic-bezier(.7,0,.2,1)',R=66,L=2*Math.PI*R;
    const pic=`<div class="forest-xp" style="width:${W}px;height:${H}px"><i class="forest-xd"></i><svg class="forest-xr" viewBox="0 0 160 160"><circle cx="80" cy="80" r="${R}" fill="none" stroke="#1C2420" stroke-width="12"/><circle cx="80" cy="80" r="${R}" fill="none" stroke="#D2B062" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(L*.3).toFixed(0)} ${L.toFixed(0)}" transform="rotate(-70 80 80)"/><circle cx="80" cy="80" r="${R}" fill="none" stroke="#A9C6D6" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(L*.2).toFixed(0)} ${L.toFixed(0)}" transform="rotate(70 80 80)"/></svg><i class="forest-xg"></i><i class="forest-xt t1"></i><i class="forest-xt t2"></i><i class="forest-xt t3"></i></div>`;
    el.innerHTML=`<div class="forest-xh a" style="height:${h1}px">${pic}</div><div class="forest-xh b" style="top:${h1}px;height:${H-h1}px"><div style="position:absolute;left:0;top:${-h1}px">${pic}</div></div>`;
    const all=s=>[...el.querySelectorAll(s)],T=1280;
    all('.forest-xd').forEach(n=>A(n,[{opacity:0,transform:'scale(.72)'},{opacity:1,transform:'none'}],{duration:460,delay:60,easing:OUT,fill:'both'}));
    all('.forest-xr').forEach(n=>A(n,[{opacity:0,transform:'rotate(-90deg)'},{opacity:1,transform:'none'}],{duration:620,delay:260,easing:OUT,fill:'both'}));
    all('.forest-xg').forEach(n=>A(n,[{transform:'scale(0)'},{transform:'scale(1)'}],{duration:460,delay:380,easing:OUT,fill:'both'}));
    [['.t1','26px,22px'],['.t2','-24px,4px'],['.t3','22px,-18px']].forEach(([s,f],i)=>all('.forest-xt'+s).forEach(n=>A(n,[{opacity:0,transform:`translate(${f})`},{opacity:1,transform:'none'}],{duration:420,delay:600+i*90,easing:OUT,fill:'both'})));
    setTimeout(()=>{if(!el.isConnected)return;el.style.background='transparent';
      A(el.querySelector('.forest-xh.a'),[{transform:'none'},{transform:'translateY(-101%)'}],{duration:620,easing:IO,fill:'forwards'});
      A(el.querySelector('.forest-xh.b'),[{transform:'none'},{transform:'translateY(101%)'}],{duration:620,easing:IO,fill:'forwards'});
      api.reveal(120)},T);
    return T+660}
};
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-forest">
@import url('https://fonts.googleapis.com/css2?family=Nunito:wght@500;600;700&family=Quicksand:wght@500;600;700&display=swap');
${S}{
  /* cards, bars and sheets are black; these are the colours for what sits on them. The mint page has its own set below. */
  --bg:#060908; --surface:#0E1210; --surface2:#1C2420; --line:rgb(255 255 255 / .09); --ink:#EEF5EF; --ink2:#D6E1D9; --muted:#A8B7AD;
  --accent:#74D69A; --accent-ink:#06140C;
  --paper:#F5FAF6; --paper-ink:#0C1410; --paper-sub:#44574C; --paper-2:#DDEBE0; --paper-line:rgb(12 20 16 / .10);
  --ptile:#0E1210; --ptile-ink:#EEF5EF; --ptile-sub:#A8B7AD;
  --bar:#0E1210; --bar-ink:#A0B1A6; --late:#FF9A7E; --soon:#F0C36B; --good:#74D69A;
  --sgf:'Nunito',ui-rounded,'SF Pro Rounded',-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text','Helvetica Neue',system-ui,'Segoe UI',Roboto,sans-serif; --dz-disp:'Quicksand',ui-rounded,'SF Pro Rounded',-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text','Helvetica Neue',system-ui,'Segoe UI',Roboto,sans-serif;
  --r-xl:32px; --r-l:28px; --r-m:18px; --r-s:14px; --r-xs:10px;
  --dz-page:#CFE6D4; --dz-cover:#CFE6D4; --dz-cap-edge:none; --dz-grab:rgb(12 20 16 / .22);
  --dz-pink:#0C1410; --dz-pink2:#1E2A23; --dz-pmuted:#3C4F44;
  --dz-sage:#7F9E6C; --dz-blue:#A9C6D6; --dz-ochre:#D2B062;
  --dz-hw:700; --dz-hls:-.035em; --dz-hd:#0C1410; --dz-hd2:#3C4F44; --dz-h2w:700; --dz-h2ls:-.025em; --dz-nw:700; --dz-nls:-.03em;
  --dz-ib:#0E1210; --dz-ib-ink:#EEF5EF; --dz-ib-edge:inset 0 1px 0 rgb(255 255 255 / .08),0 1px 2px rgb(12 20 16 / .2),0 10px 18px -10px rgb(12 20 16 / .45);
  --dz-av:#7F9E6C; --dz-av-ink:#0C1410; --dz-pill:#0E1210; --dz-pill-ink:#EEF5EF;
  --dz-edge:inset 0 1px 0 rgb(255 255 255 / .07),0 1px 2px rgb(12 20 16 / .18),0 16px 28px -20px rgb(12 20 16 / .6);
  --dz-sheet:#0E1210; --dz-sheet-sh:inset 0 1px 0 rgb(255 255 255 / .09),0 -18px 50px rgb(6 12 9 / .4); --dz-sheet-grab:rgb(255 255 255 / .24);
  --dz-big:#F5FAF6; --dz-big-sh:inset 0 1px 0 #FFFFFF,0 1px 2px rgb(12 20 16 / .10),0 16px 28px -20px rgb(12 20 16 / .45);
  --dz-kc:var(--accent); --dz-kc-sub:rgb(6 20 12 / .8); --dz-kc-track:rgb(6 20 12 / .16);
  --dz-bar-sh:inset 0 1px 0 rgb(255 255 255 / .09),0 2px 4px rgb(12 20 16 / .2),0 18px 30px -14px rgb(12 20 16 / .55);
  --dz-ind:#74D69A; --dz-ind-ink:#06140C; --dz-ind-sh:none;
  --dz-fab:#74D69A; --dz-fab-ink:#06140C; --dz-fab-sh:inset 0 0 0 5px #0E1210,0 2px 4px rgb(12 20 16 / .2),0 18px 30px -14px rgb(12 20 16 / .55);
  --dz-key:linear-gradient(180deg,#262F2B,#1C2420); --dz-key-sh:inset 0 1px 0 rgb(255 255 255 / .11),inset 0 0 0 1px rgb(255 255 255 / .05),0 1px 2px rgb(0 0 0 / .4),0 12px 20px -14px rgb(0 0 0 / .8);
  --dz-toast:#0E1210; --dz-toast-ink:#EEF5EF;
  --dz-c1:#D2B062; --dz-c2:#A9C6D6; --dz-k1:#A9C6D6; --dz-k2:#D2B062; --dz-k3:#7F9E6C;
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

/* ---------- forest: black cards on a pale mint page ---------- */
/* text that sits straight on the page reads in dark ink */
${S} :is(.sec-h,.sghd,#top .hello,.tli>.tm,.pane>p,.pane>.small,.pane>.cap,.pane>.hint,.sec>p,.sec>.small,.sec>.cap,.sec>.hint,.sec>h3,.sec>h4,.pane>h3,.pane>h4){--ink:var(--dz-pink);--ink2:var(--dz-pink2);--muted:var(--dz-pmuted);--line:rgb(12 20 16 / .14);--late:#9C2F17;--soon:#7A4F00;--good:#1D6541;color:var(--dz-pink)}
${S} .sec-h :is(.link,.chip,.seg2,.ib,button){--ink:#EEF5EF;--ink2:#D6E1D9;--muted:#A8B7AD;--line:rgb(255 255 255 / .09)}
${S} .sec-h>small,${S} .sec-h>span,${S} .sec-h h2 small{color:var(--dz-pmuted)}
${S} body{color:var(--dz-pink);font-weight:600}
${S} #view :is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat,.sgt:not(.big):not(.kc),.chip,.link,.seg2,.folder,.day,.tilt,.qbar),${S} .sheet,${S} .tabs,${S} .toast{color:var(--ink)}
/* type: rounded display face for headlines and numbers */
${S} body :is(.sgl>i,h2,h2 *,h3,h3 *,.sgt .n,.hero .big,.wnum,.stat .v,.dl .cd-l span,.wk-top b,.ts-c b),${S} #view .sgt.big .n,${S} #view .sgt.kc .n,${S} .forest-xn{font-family:var(--dz-disp)!important}
${S} .sghd .sgl>i{font-size:clamp(38px,12vw,50px)}
/* the top bar on mint */
${S}.sg-over #top .ib,${S} #top .ib{background:var(--dz-ib);color:var(--dz-ib-ink)}
${S} .banner{color:var(--ink)}
/* chips, pills, segmented: black capsules; the chosen one is green */
${S} .chip.on,${S} .chip[aria-pressed="true"],${S} .jg-chips .chip[aria-pressed="true"]{background:var(--accent)!important;color:var(--accent-ink)!important}
${S} .chip.on .ico{background:rgb(6 20 12 / .16);color:var(--accent-ink)}
${S} .seg2{background:var(--surface);box-shadow:var(--dz-edge)}
${S} #view .card-s .seg2,${S} .sheet .seg2{background:var(--surface2);box-shadow:none}
${S} .seg2 button[aria-pressed="true"]{background:var(--accent);color:var(--accent-ink)}
${S} .cal-f button{background:var(--surface);color:var(--ink);box-shadow:var(--dz-edge)}
${S} .sgbento .sgacts .pill.light{background:var(--surface)!important;color:var(--ink)!important;box-shadow:var(--dz-edge)}
${S} .sgbento .sgacts .pill.light svg{color:var(--accent)}
${S} .folder.on,${S} #view .folder.on,${S} #view .folder.card-s.on{background:var(--accent)!important;color:var(--accent-ink)!important}
${S} #view .folder.on b,${S} #view .folder.on .cap,${S} #view .folder.on span{color:var(--accent-ink)!important}
${S} #view .folder.on .ico{background:rgb(6 20 12 / .16)!important;color:var(--accent-ink)!important}
${S} .chk.on i{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
/* capsule bars in sage, dusty blue, green and ochre */
${S} .sgwk .bar{border-radius:999px;background:var(--paper-2);width:72%}
${S} .sgwk .d:nth-child(4n+1) .bar{background:var(--dz-sage)}
${S} .sgwk .d:nth-child(4n+2) .bar{background:var(--dz-blue)}
${S} .sgwk .d:nth-child(4n+3) .bar{background:var(--dz-ochre)}
${S} .sgwk .d:nth-child(4n+4) .bar{background:#9DB4A4}
${S} .sgwk .d.on .bar{background:#0E1210}
${S} .sgt .sgbar{height:8px}
${S} .sgt.pr .sgbar i{background:var(--dz-ochre)}
${S} .sgt:not(.kc):not(.pr) .sgbar i{background:var(--dz-blue)}
${S} .dl-bar{height:6px}
${S} .dl-bar i{background:var(--dz-ochre)!important}
${S} .dls .dl:nth-child(3n+2) .dl-bar i{background:var(--dz-blue)!important}
${S} .dls .dl:nth-child(3n+3) .dl-bar i{background:var(--dz-sage)!important}
${S} .sgring .a{stroke:#0E1210}
/* the + sheet: one capsule colour per key */
${S} .ad-big .ad-i{border-radius:50%;background:var(--dz-sage);color:#0C1410;box-shadow:inset 0 1px 0 rgb(255 255 255 / .3)}
${S} .ad-big:nth-child(4n+2) .ad-i{background:var(--dz-blue)}
${S} .ad-big:nth-child(4n+3) .ad-i{background:var(--accent)}
${S} .ad-big:nth-child(4n+4) .ad-i{background:var(--dz-ochre)}
${S} .ad-pill .ad-i{background:var(--bg);color:var(--accent);box-shadow:inset 0 1px 2px rgb(0 0 0 / .5)}
${S} .qbi,${S} .mot .mi{color:var(--accent)}
${S} .qbar button{background:var(--accent);color:var(--accent-ink)}
${S} .jw-in button{background:var(--accent);color:var(--accent-ink)}
/* calendar */
${S} .mgrid .mc.on,${S} .wk-head .wd.on{background:var(--accent);color:var(--accent-ink)}
${S} .mgrid .mc.on b,${S} .wk-head .wd.on b,${S} .mgrid .mc.on.today b,${S} .wk-head .wd.on.today b{color:var(--accent-ink)}
${S} .mgrid .mc.on .dots i{background:var(--accent-ink)}
${S} .wk-head .wd.on i.has{background:var(--accent-ink);color:var(--accent)}
${S} .wk .blk{border-radius:var(--r-xs)}
${S} .nowline,${S} .nowline::before{background:var(--dz-ochre)}
${S} .wk-nav{border-radius:50%;background:var(--surface2)}

/* ---------- backdrop: capsules on mint ---------- */
${S} .forest-bd{position:absolute;inset:0;pointer-events:none}
${S} .forest-caps{position:absolute;right:20px;bottom:50px;height:128px;display:flex;align-items:flex-end;gap:9px}
${S} .forest-caps i{position:relative;display:block;width:34px;border-radius:999px;background:#0E1210;box-shadow:0 1px 2px rgb(12 20 16 / .2),0 14px 22px -14px rgb(12 20 16 / .5)}
${S} .forest-caps i b{position:absolute;left:4px;right:4px;bottom:4px;border-radius:999px}
${S} .forest-caps i b::after{content:"";position:absolute;left:50%;top:9px;width:8px;height:2px;margin-left:-4px;border-radius:2px;background:rgb(12 20 16 / .55)}
${S} .forest-plan .forest-caps{left:20px;right:20px;height:104px;gap:0;justify-content:space-between}
${S} .forest-plan .forest-caps i{width:30px}
${S} .forest-rows{position:absolute;left:20px;right:20px;bottom:50px;display:grid;gap:8px}
${S} .forest-rows i{position:relative;display:block;height:22px;border-radius:999px;background:#0E1210}
${S} .forest-rows i b{position:absolute;left:3px;top:3px;bottom:3px;border-radius:999px}
${S} .forest-dn{position:absolute;right:22px;bottom:42px;width:150px;height:150px}
${S} .forest-tags{position:absolute;right:20px;bottom:52px;display:grid;gap:8px;justify-items:end}
${S} .forest-tags span{display:flex;gap:8px}
${S} .forest-tags i{display:block;height:26px;border-radius:999px}

/* ---------- opening: a dial assembles, then the screen parts along its middle ---------- */
${S} .forest-xh{position:absolute;left:0;right:0;top:0;overflow:hidden;background:#CFE6D4;will-change:transform}
${S} .forest-xp{position:absolute;left:0;top:0}
${S} .forest-xp>*{position:absolute;left:50%;top:50%}
${S} .forest-xd{width:196px;height:196px;margin:-98px 0 0 -98px;border-radius:50%;background:#0E1210;opacity:0}
${S} .forest-xr{width:160px;height:160px;margin:-80px 0 0 -80px;opacity:0}
${S} .forest-xg{width:108px;height:108px;margin:-54px 0 0 -54px;border-radius:50%;background:#74D69A;transform:scale(0)}
${S} .forest-xt{height:28px;border-radius:999px;opacity:0}
${S} .forest-xt.t1{width:64px;margin:-128px 0 0 -148px;background:#7F9E6C}
${S} .forest-xt.t2{width:52px;margin:-20px 0 0 112px;background:#A9C6D6}
${S} .forest-xt.t3{width:72px;margin:96px 0 0 -136px;background:#D2B062}
</style>`);}
