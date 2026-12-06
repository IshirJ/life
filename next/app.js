/* ---- ui/00-kit.js ---- */
/* Life (new shell) · kit: icons, templating, sheets, toasts, actions, router. No framework: strings in, delegation out. */
'use strict';
const VER='6f6f20b5';
/* one icon set, drawn for this app: 24 grid, 1.8 stroke, round joins, no fills */
const I={
  today:'<circle cx="12" cy="12" r="3.5"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
  plan:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h3M8 17h6"/>',
  body:'<path d="M3 12h3.5l2-5 3.5 10 2.5-7 1.5 2H21"/>',
  life:'<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><circle cx="17" cy="17" r="3.5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',check:'<path d="M5 12.5l4.5 4.5L19 7"/>',
  chev:'<path d="M9 5l7 7-7 7"/>',back:'<path d="M15 5l-7 7 7 7"/>',down:'<path d="M5 9l7 7 7-7"/>',up:'<path d="M5 15l7-7 7 7"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>',gear:'<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
  task:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12.2l2.5 2.5 4.5-5"/>',
  reminder:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
  meeting:'<circle cx="8.5" cy="9" r="3"/><circle cx="16.5" cy="10" r="2.4"/><path d="M3 19a5.5 5.5 0 0 1 11 0M14.5 15.2A4.4 4.4 0 0 1 21 19"/>',
  class:'<path d="M3 9l9-4.5L21 9l-9 4.5z"/><path d="M7 11.5V16c2.8 2 7.2 2 10 0v-4.5M21 9v5"/>',
  food:'<path d="M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 3v18M17 3c-2 1.5-2.5 4-2.5 7H17zM17 10v11"/>',
  workout:'<path d="M3 12h2M19 12h2M6.5 7.5v9M17.5 7.5v9M9.5 9.5v5M14.5 9.5v5M9.5 12h5"/>',
  weight:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 9.5a5.6 5.6 0 0 1 8 0M12 9l1.5 3"/>',
  expense:'<rect x="3" y="6" width="18" height="12.5" rx="3"/><path d="M3 10.5h18M7 15h3"/>',
  trip:'<path d="M3.5 14l7-1.5 4-8 2 .8-2 7.2 5 .5.5 2-5.5 1.5-3 4.5H9.5l1.5-4.5L4 16.5z"/>',
  note:'<path d="M6 3.5h9l4 4V20.500H6z"/><path d="M15 3.500v4h4M9 12h6M9 15.500h6"/>',
  idea:'<path d="M9 17.5h6M10 20.500h4M12 3.5a6 6 0 0 0-3.600 10.800c.7.500 1.100 1.300 1.100 2.200h5c0-.900.400-1.700 1.100-2.200A6 6 0 0 0 12 3.5z"/>',
  scrap:'<path d="M4 16c2.500-6 4.500 3 7-2s4.500 3 9-3"/><path d="M4 20h16"/>',
  project:'<path d="M3.5 7.500a2 2 0 0 1 2-2h4l2 2.500h7a2 2 0 0 1 2 2V17.500a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  job:'<rect x="3.5" y="7.500" width="17" height="12" rx="3"/><path d="M9 7.500V6a1.500 1.500 0 0 1 1.500-1.500h3A1.500 1.500 0 0 1 15 6v1.500M3.500 13h17"/>',
  focus:'<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4l2.500 2M9.500 2.500h5"/>',
  injury:'<path d="M5.500 18.500a4.600 4.600 0 0 1 0-6.500l6.500-6.500a4.600 4.600 0 0 1 6.500 6.500L12 18.500a4.600 4.600 0 0 1-6.500 0zM9 9l6 6"/>',
  caffeine:'<path d="M5 9h11v5.500a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10.500h1.500a2.500 2.500 0 0 1 0 5H16M8 3.500c0 1.200 1 1.300 1 2.500M12 3.500c0 1.200 1 1.300 1 2.500"/>',
  sleep:'<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>',sun:'<path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 7v2.500M5.500 10.500l1.700 1.700M18.500 10.500l-1.700 1.700"/>',
  habit:'<path d="M20 12a8 8 0 1 1-3-6.200"/><path d="M20 4.500v4h-4"/>',
  grades:'<path d="M5 19.500V10M10 19.500V5M15 19.500v-7M20 19.500V8"/>',cards:'<rect x="3.500" y="7.500" width="13" height="12.500" rx="2.500"/><path d="M7.500 4h10.500a2.500 2.500 0 0 1 2.500 2.500V17"/>',
  bus:'<rect x="4.500" y="3.500" width="15" height="14" rx="3"/><path d="M4.500 11.500h15M7.500 17.500v2.500M16.500 17.500v2.500"/><circle cx="8.300" cy="14.500" r=".6"/><circle cx="15.700" cy="14.500" r=".6"/>',
  money:'<circle cx="12" cy="12" r="8.500"/><path d="M14.800 9.300c-.500-1-1.500-1.500-2.800-1.500-1.700 0-2.800.900-2.800 2.100 0 3 5.800 1.300 5.800 4.300 0 1.200-1.200 2.100-3 2.100-1.400 0-2.500-.600-3-1.600M12 6v1.800M12 16.300V18"/>',
  book:'<path d="M4.500 5.500A2.500 2.500 0 0 1 7 3h12.500v15H7a2.500 2.500 0 0 0-2.500 2.500zM4.500 20.500A2.500 2.500 0 0 0 7 21h12.500"/>',
  review:'<path d="M4 19.500h16M6.500 16l3.500-4.500 3 2.500 4.500-7"/><circle cx="17.500" cy="7" r="1.200"/>',
  bolt:'<path d="M13 3L5.500 13.500H11l-1 7.500 7.500-10.500H12z"/>',spark:'<path d="M12 3.500l1.800 5.200 5.200 1.800-5.200 1.800L12 17.500l-1.800-5.200L5 10.500l5.200-1.800zM18.500 16.500l.7 1.800 1.800.7-1.800.7-.7 1.800-.7-1.800-1.800-.7 1.800-.7z"/>',
  lock:'<rect x="5" y="10.500" width="14" height="10" rx="3"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>',cloud:'<path d="M7 18.500a4 4 0 0 1-.500-8 5.500 5.500 0 0 1 10.600-1A4.500 4.500 0 0 1 17 18.500z"/>',
  bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15z"/><path d="M10 20.500a2.200 2.200 0 0 0 4 0"/>',
  clock:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',pin:'<path d="M12 21s6.500-5.700 6.500-11A6.500 6.500 0 0 0 5.500 10c0 5.300 6.500 11 6.500 11z"/><circle cx="12" cy="10" r="2.300"/>',
  trash:'<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13M10 11v5.500M14 11v5.500"/>',edit:'<path d="M14.500 5.500l4 4L8.500 19.500H4.500v-4z"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2.500"/><path d="M16 8V6.500A2.500 2.500 0 0 0 13.500 4h-7A2.500 2.500 0 0 0 4 6.500v7A2.500 2.500 0 0 0 6.500 16H8"/>',
  flame:'<path d="M12 21c-3.600 0-6-2.500-6-5.800 0-3.200 2.400-5 3.300-7.800 1.500 1.100 2.200 2.600 2.300 4 1-.600 1.800-1.700 1.900-3.100 2.200 1.800 4.500 4.100 4.500 6.900 0 3.300-2.400 5.800-6 5.800z"/>',
  star:'<path d="M12 3.800l2.500 5.200 5.700.800-4.100 4 1 5.700L12 16.800l-5.100 2.700 1-5.700-4.100-4 5.700-.800z"/>',
  scan:'<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M8 8.500v7M11 8.500v7M14 8.500v7M17 8.500v7"/>',
  play:'<path d="M8 5.500v13l10.500-6.500z"/>',pause:'<path d="M8.500 5.500v13M15.500 5.500v13"/>',stop:'<rect x="6.500" y="6.500" width="11" height="11" rx="2"/>',skip:'<path d="M6 5.500v13l9-6.500zM18 5.500v13"/>',
  undo:'<path d="M8 8H4V4M4.500 8A8 8 0 1 1 4 13"/>',arrowr:'<path d="M5 12h14M13 6l6 6-6 6"/>',moon:'<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>',
  drop:'<path d="M12 3.500s6 6.300 6 10.500a6 6 0 0 1-12 0c0-4.200 6-10.500 6-10.500z"/>',pill:'<rect x="3.500" y="8.500" width="17" height="7" rx="3.500" transform="rotate(-45 12 12)"/><path d="M9.500 9.500l5 5"/>',
  walk:'<circle cx="13" cy="4.500" r="1.800"/><path d="M9 21l2.500-6-2-2.500 1.500-5 3.500 1 2 3 2.500 1M11 7.500L7.500 9.500 7 13M14 15.500l1.500 5.500"/>',
  heart:'<path d="M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0 1 12 7.400 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z"/>',
  mic:'<rect x="9" y="3.500" width="6" height="10.500" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',send:'<path d="M4 12l16-7.500-5 16-3.500-6.500z"/><path d="M11.500 14L20 4.500"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
  user:'<circle cx="12" cy="8.500" r="3.800"/><path d="M4.500 20.500a7.500 7.500 0 0 1 15 0"/>',dots:'<circle cx="5.500" cy="12" r="1.200"/><circle cx="12" cy="12" r="1.200"/><circle cx="18.500" cy="12" r="1.200"/>',
  info:'<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5.500M12 7.800v.2"/>',warn:'<path d="M12 4l9 16H3z"/><path d="M12 10v4.500M12 17.300v.2"/>',
  download:'<path d="M12 4v11M7 10.500l5 5 5-5M4.500 19.500h15"/>',upload:'<path d="M12 16V5M7 9.500l5-5 5 5M4.500 19.500h15"/>',refresh:'<path d="M19.500 12a7.500 7.500 0 1 1-2.500-5.600"/><path d="M19.500 4.500v4.500H15"/>',
  timeline:'<path d="M7 4v16"/><circle cx="7" cy="7" r="2"/><circle cx="7" cy="16" r="2"/><path d="M12 7h8M12 16h6"/>',target:'<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r="1"/>',
  snooze:'<circle cx="12" cy="13" r="7.500"/><path d="M9.500 10.500h5l-5 5h5M5 4.500L3 6.500M19 4.500l2 2"/>',layers:'<path d="M12 4l9 4.500-9 4.500-9-4.500zM3.500 13l8.500 4.500 8.500-4.500M3.500 16.500L12 21l8.500-4.500"/>',
  folder:'<path d="M3.500 7.500a2 2 0 0 1 2-2h4l2 2.500h7a2 2 0 0 1 2 2V17.500a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',ext:'<path d="M14 4.500h5.500V10M19.500 4.500L11 13M17.500 13.500v4a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h4"/>',
  notebook:'<rect x="5" y="3.500" width="14.500" height="17" rx="2.500"/><path d="M8.500 3.500v17M3.500 8h3M3.500 12h3M3.500 16h3M12 8.500h4"/>',people:'<circle cx="12" cy="8.500" r="3.800"/><path d="M4.500 20.500a7.500 7.500 0 0 1 15 0"/>',
  block:'<rect x="4" y="4.500" width="16" height="15.500" rx="3"/><path d="M4 9.500h16M8.500 14h7"/>'
};
const ic=(k,cls='')=>`<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[k]||I.dots}</svg>`;
const TYPE_IC={class:'class',task:'task',meeting:'meeting',project:'project',food:'food',weight:'weight',workout:'workout',injury:'injury',idea:'idea',note:'note',reminder:'reminder',scrap:'scrap',folder:'folder',job:'job',focus:'focus',expense:'expense',trip:'trip',ext:'plan',block:'block',caf:'caffeine',habit:'habit',exam:'grades'};
const TYPE_C={class:'var(--d-plan)',meeting:'var(--d-plan)',ext:'var(--teal)',task:'var(--d-plan)',reminder:'var(--d-caf)',block:'var(--d-mind)',food:'var(--d-body)',weight:'var(--d-body)',workout:'var(--d-body)',injury:'var(--red)',caf:'var(--d-caf)',expense:'var(--d-money)',trip:'var(--teal)',job:'var(--d-money)',project:'var(--d-mind)',idea:'var(--d-mind)',note:'var(--d-mind)',scrap:'var(--d-mind)',focus:'var(--d-mind)',exam:'var(--red)',habit:'var(--green)'};
const glyph=(t,c)=>`<span class="glyph" style="--c:${c||TYPE_C[t]||'var(--ink2)'}">${ic(TYPE_IC[t]||t)}</span>`;
const qs=(s,r=document)=>r.querySelector(s),qsa=(s,r=document)=>[...r.querySelectorAll(s)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const plural=(n,w)=>`${n} ${w}${n===1?'':/(s|x|ch|sh)$/.test(w)?'es':'s'}`;
const nowMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
const hm=m=>`${pad(Math.floor(((m%1440)+1440)%1440/60))}:${pad(((m%60)+60)%60)}`;
const tsT=t=>{const d=new Date(t);return fmtT(`${pad(d.getHours())}:${pad(d.getMinutes())}`)};
const haptic=()=>{try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}};
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

/* ---------- small drawing helpers ---------- */
function ring(p,size=44,sw=5,inner='',c=''){const r=(size-sw)/2,C=2*Math.PI*r,v=clamp(p||0,0,1);
  return`<span class="ring" style="width:${size}px;height:${size}px;${c?`--c:${c}`:''}"><svg width="${size}" height="${size}"><circle class="tr" cx="${size/2}" cy="${size/2}" r="${r}" stroke-width="${sw}"/><circle class="fg" cx="${size/2}" cy="${size/2}" r="${r}" stroke-width="${sw}" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C*(1-v)).toFixed(1)}"/></svg><span class="in">${inner}</span></span>`}
function meter(p,c='',over=false){return`<div class="meter${over?' over':''}" style="${c?`--c:${c}`:''}"><i style="width:${(clamp(p||0,0,1)*100).toFixed(1)}%"></i></div>`}
function gauge(label,val,p,c,over){return`<div class="gauge"><div class="gl"><span>${label}</span><b>${val}</b></div>${meter(p,c,over)}</div>`}
/* line chart: pts=[{x,y}] already in data space; returns an svg sized by viewBox */
function lineChart(series,{w=320,h=120,pad=6,c='var(--blue)',fill=true,ymin=null,ymax=null,marks=[]}={}){
  const pts=series.filter(p=>p&&p.y!=null);if(pts.length<2)return'';
  const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),x0=Math.min(...xs),x1=Math.max(...xs);let y0=ymin??Math.min(...ys),y1=ymax??Math.max(...ys);if(y1-y0<1e-9){y1+=1;y0-=1}
  const X=x=>pad+(x-x0)/(x1-x0||1)*(w-2*pad),Y=y=>h-pad-(y-y0)/(y1-y0)*(h-2*pad);
  const d=pts.map((p,i)=>`${i?'L':'M'}${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`).join('');
  const ml=marks.map(m=>`<line x1="${pad}" x2="${w-pad}" y1="${Y(m.y).toFixed(1)}" y2="${Y(m.y).toFixed(1)}" stroke="${m.c||'var(--ink3)'}" stroke-width="1.2" stroke-dasharray="4 4"/>`).join('');
  const last=pts[pts.length-1];
  return`<svg class="spark" viewBox="0 0 ${w} ${h}" role="img" aria-label="Trend chart">${ml}${fill?`<path d="${d}L${X(last.x).toFixed(1)} ${h-pad}L${X(pts[0].x).toFixed(1)} ${h-pad}Z" fill="${c}" opacity=".12"/>`:''}<path d="${d}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${X(last.x).toFixed(1)}" cy="${Y(last.y).toFixed(1)}" r="4" fill="${c}"/></svg>`}
function bars(vals,{h=56,c='var(--blue)',hi=-1,target=null,labels=null}={}){const mx=Math.max(1,...vals.map(v=>v||0),target||0);
  return`<div class="bars" style="height:${h+(labels?18:0)}px">${vals.map((v,i)=>`<div class="bcol"><i style="height:${Math.max(v?3:1,(v||0)/mx*h).toFixed(0)}px;background:${i===hi?'var(--sun)':c};opacity:${v?1:.25}"></i>${labels?`<small>${labels[i]}</small>`:''}</div>`).join('')}${target?`<span class="btarget" style="bottom:${(target/mx*h+(labels?18:0)).toFixed(0)}px"></span>`:''}</div>`}

/* ---------- toast with undo (undo instead of confirm) ---------- */
let TOAST_T=0;
function say(msg,undo,label='Undo'){let t=qs('.toast');if(t)t.remove();clearTimeout(TOAST_T);
  t=document.createElement('div');t.className='toast';t.setAttribute('role','status');t.innerHTML=`<span>${esc(msg)}</span>${undo?`<button type="button">${esc(label)}</button>`:''}`;
  document.body.appendChild(t);requestAnimationFrame(()=>t.classList.add('on'));
  if(undo)t.querySelector('button').onclick=()=>{t.remove();try{undo()}catch(e){}};
  TOAST_T=setTimeout(()=>{t.classList.remove('on');setTimeout(()=>t.remove(),260)},undo?6000:2600)}

/* ---------- sheets: one surface, one header (title left, close right), primary action in the thumb zone ---------- */
const SHEETS=[];
function sheet({title='',body='',foot='',full=false,cls='',onClose=null,id=''}){
  const scrim=document.createElement('div');scrim.className='scrim';
  const el=document.createElement('div');el.className=`sheet${full?' full':''} ${cls}`;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',title.replace(/<[^>]+>/g,''));if(id)el.dataset.sheet=id;
  el.innerHTML=`<div class="grab" aria-hidden="true"></div><div class="sh-h"><h2>${title}</h2><button class="ib" data-act="sheet.close" aria-label="Close">${ic('x')}</button></div><div class="sh-b">${body}</div>${foot?`<div class="sh-f">${foot}</div>`:''}`;
  document.body.append(scrim,el);const rec={el,scrim,onClose,last:document.activeElement};SHEETS.push(rec);
  scrim.addEventListener('click',()=>closeTop());
  requestAnimationFrame(()=>{scrim.classList.add('on');el.classList.add('on')});
  return el}
function closeTop(){const r=SHEETS.pop();if(!r)return;r.el.classList.remove('on');r.scrim.classList.remove('on');try{r.onClose&&r.onClose()}catch(e){}
  setTimeout(()=>{r.el.remove();r.scrim.remove()},240);try{document.activeElement&&document.activeElement.blur()}catch(e){}}
function closeAll(){while(SHEETS.length)closeTop()}
const topSheet=()=>SHEETS.length?SHEETS[SHEETS.length-1].el:null;
function setSheet(body,foot){const s=topSheet();if(!s)return;const b=qs('.sh-b',s),y=b.scrollTop;b.innerHTML=body;b.scrollTop=y;if(foot!=null){const f=qs('.sh-f',s);if(f)f.innerHTML=foot}}

/* ---------- actions: every control is <button data-act="ns.name" data-…>; one listener for the whole app ---------- */
const ACT={};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;const fn=ACT[b.dataset.act];if(!fn)return;e.preventDefault();try{fn(b,e)}catch(x){console.error(x);say('Something went wrong: '+(x&&x.message||x))}});
ACT['sheet.close']=()=>closeTop();
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&SHEETS.length)closeTop()});

/* ---------- router: four tabs, each with its own page stack ---------- */
const NAV={tab:'today',stack:{today:[],plan:[],body:[],life:[]},seg:LS.get('lifeNext.seg',{plan:'day',body:'food'}),scroll:{}};
const PAGES={};                                           /* name -> (arg)=>html */
const cur=()=>{const s=NAV.stack[NAV.tab];return s.length?s[s.length-1]:{page:NAV.tab,arg:null}};
function go(tab){if(NAV.tab===tab){NAV.stack[tab]=[];}NAV.tab=tab;state.tab=tab==='body'?'health':tab;paint(true);haptic()}
function push(page,arg){NAV.scroll[NAV.tab+NAV.stack[NAV.tab].length]=qs('#view').scrollTop;NAV.stack[NAV.tab].push({page,arg});paint(true)}
function pop(){NAV.stack[NAV.tab].pop();paint(true,true)}
function open(tab,page,arg){NAV.tab=tab;NAV.stack[tab]=page?[{page,arg}]:[];closeAll();paint(true)}
let PAINT_Q=0;
function paint(enter,restore){const v=qs('#view');if(!v)return;const c=cur(),y=v.scrollTop;
  let html='';try{html=(PAGES[c.page]||PAGES.today)(c.arg)}catch(e){console.error(e);html=`<div class="empty"><b>This screen hit an error</b><p>${esc(e.message||e)}</p></div>`}
  v.innerHTML=html;v.classList.toggle('enter',!!enter);
  if(enter)v.scrollTop=restore?(NAV.scroll[NAV.tab+NAV.stack[NAV.tab].length]||0):0;else v.scrollTop=y;
  qsa('.tab').forEach(t=>t.setAttribute('aria-current',t.dataset.tab===NAV.tab?'page':'false'));
  if(PAINT_HOOKS.length)PAINT_HOOKS.forEach(f=>{try{f(c)}catch(e){}})}
const PAINT_HOOKS=[];
function refresh(){cancelAnimationFrame(PAINT_Q);PAINT_Q=requestAnimationFrame(()=>paint(false))}
ACT['nav.tab']=b=>go(b.dataset.tab);
ACT['nav.push']=b=>push(b.dataset.page,b.dataset.arg||null);
ACT['nav.back']=()=>pop();
ACT['nav.open']=b=>open(b.dataset.tab,b.dataset.page||'',b.dataset.arg||null);
ACT['seg']=b=>{NAV.seg[b.dataset.k]=b.dataset.v;LS.set('lifeNext.seg',NAV.seg);paint(false);qs('#view').scrollTop=0};
const seg=(k,opts)=>`<div class="seg" role="group">${opts.map(([v,l])=>`<button data-act="seg" data-k="${k}" data-v="${v}" aria-pressed="${(NAV.seg[k]||opts[0][0])===v}">${l}</button>`).join('')}</div>`;
const pageTop=(title,eyebrow='',right='',back=false)=>`<header class="top"><div class="tt">${back?`<button class="back" data-act="nav.back">${ic('back')}Back</button>`:''}${eyebrow?`<div class="eyebrow">${eyebrow}</div>`:''}<h1 class="title${back?' sm':''}">${title}</h1></div>${right}</header>`;
const sec=(title,body,right='')=>`<section class="sec"><div class="sec-h"><h2>${title}</h2>${right}</div>${body}</section>`;
const empty=(t,p,btn='')=>`<div class="empty"><b>${t}</b><p>${p}</p>${btn}</div>`;
/* one-time hints (recognition, not recall): shown until dismissed, remembered per device */
const HINTS=LS.get('lifeNext.hints',{});
const hint=(id,text)=>HINTS[id]?'':`<div class="hint" data-hint="${id}">${ic('info','sm')}<span>${text}</span><button class="ib x" data-act="hint.x" data-id="${id}" aria-label="Dismiss tip">${ic('x','sm')}</button></div>`;
ACT['hint.x']=b=>{HINTS[b.dataset.id]=1;LS.set('lifeNext.hints',HINTS);const h=b.closest('.hint');if(h)h.remove()};
/* commit: every change goes through the classic save() (stamps for sync, encrypts when the passcode is on) */
function commit(){save();refresh()}

/* ---- ui/10-data.js ---- */
/* Life (new shell) · view-model helpers on top of the lifted core: titles, agenda, next-up, search, entry forms */
'use strict';
function eTitle(e){if(e.type==='weight')return`${e.value} lb`;if(e.type==='scrap')return(e.notes||'').split('\n')[0].slice(0,80)||'Scrap';return e.title||(TYPES[e.type]?TYPES[e.type].label:'Item')}
function eSub(e){const j=a=>a.filter(Boolean).join(' · ');
  switch(e.type){
    case'class':return j([(e.days||[]).join(' '),e.start?`${fmtT(e.start)}${e.end?' – '+fmtT(e.end):''}`:'',e.place]);
    case'task':return j([projLabel(e),e.priority==='High'?'High priority':'',e.block?`Planned ${fmtDate(e.block.date)} ${fmtT(e.block.start)}`:'']);
    case'meeting':return j([e.repeat&&e.repeat!=='Never'?e.repeat:fmtLong(e.date),fmtT(e.time),e.with,e.place]);
    case'project':{const s=projStats(e);return j([e.status||'Active',s.tot?`${s.done}/${s.tot} done`:'',e.next?`Next: ${e.next}`:''])}
    case'food':return j([e.meal,e.grams?`${fmtN(e.grams)} g`:'',e.protein!==''&&e.protein!=null?`${Math.round(num(e.protein))}P ${Math.round(num(e.fat))}F ${Math.round(num(e.carbs))}C`:'']);
    case'weight':return fmtLong(e.date);
    case'workout':return j([fmtLong(e.date),e.ex&&e.ex.length?plural(e.ex.length,'exercise'):'',(e.notes||'').split('\n')[0]]);
    case'injury':return j([e.status,e.date?`since ${fmtDate(e.date)}`:'']);
    case'idea':return j([e.tag,(e.notes||'').split('\n')[0]]);case'note':return(e.notes||'').split('\n')[0];
    case'reminder':return j([e.due?relDue(e.due):'',fmtT(e.time),lvOf(e)!=='Normal'?lvOf(e):'']);
    case'scrap':return fmtDate(iso(new Date(e.created||Date.now())));
    case'job':return j([e.role,e.next?`Next ${fmtDate(e.next)}`:'']);
    case'focus':return j([fmtLong(e.date),e.project]);
    case'expense':return j([e.cat||'Other',e.date?fmtDate(e.date):'']);
    case'trip':return j([e.place,e.date?`${fmtDate(e.date)}${e.end?' – '+fmtDate(e.end):''}`:'']);
    case'ext':return j([e.course,e.allDay?'All day':fmtT(e.start)]);
  }return''}
function eMeta(e){
  switch(e.type){
    case'task':case'reminder':{if(!e.due||e.done)return['',''];const n=dayDiff(e.due);return[relDue(e.due),n<0?'late':n===0?'soon':'']}
    case'food':return[e.kcal?`${fmtN(e.kcal)} kcal`:'',''];case'workout':case'focus':return[e.minutes?`${fmtN(e.minutes)} min`:'',''];
    case'expense':return[money(num(e.amount)),''];case'job':return[e.stage||'Applied',''];case'class':return[fmtT(e.start),''];case'meeting':return[fmtT(e.time),''];
    case'trip':{if(!e.date)return['',''];const n=dayDiff(e.date);return[n>0?`in ${n}d`:(e.end&&dayDiff(e.end)>=0?'Now':''),n>0&&n<=14?'soon':'']}
    case'injury':return[`${num(e.pain)}/10`,num(e.pain)>=6?'late':''];
  }return['','']}
const isDoable=e=>e.type==='task'||e.type==='reminder';
function chk(e){if(e.type==='ext')return`<button class="chk${isExtDone(e)?' on':''}" data-act="e.done" data-id="x:${esc(e.xid)}" aria-label="Mark done"><i><svg viewBox="0 0 16 16"><path d="M3.5 8.500l3 3 6-7"/></svg></i></button>`;
  return`<button class="chk${e.done?' on':''}${e.type==='reminder'?' round lv-'+lvOf(e):''}" data-act="e.done" data-id="${esc(e.id)}" aria-label="${e.done?'Mark not done':'Mark done'}: ${esc(eTitle(e))}"><i><svg viewBox="0 0 16 16"><path d="M3.5 8.500l3 3 6-7"/></svg></i></button>`}
function eRow(e,o={}){const[m,mc]=o.meta||eMeta(e),sub=o.sub!=null?o.sub:eSub(e),lead=o.lead||((isDoable(e)||(e.type==='ext'&&e.allDay))?chk(e):glyph(e.type));
  const open=e.type==='ext'?`data-act="ext.open" data-id="${esc(e.xid)}"`:`data-act="e.open" data-id="${esc(e.id)}"`;
  return`<li class="row${e.done||(e.type==='ext'&&isExtDone(e))?' done':''}">${lead}<button class="main" ${open}><span class="rt">${esc(eTitle(e))}</span>${sub?`<span class="rs">${esc(sub)}</span>`:''}</button>${m?`<span class="meta ${mc}">${esc(m)}</span>`:''}</li>`}
const eList=(arr,o)=>`<ul class="rows">${arr.map(e=>eRow(e,o)).join('')}</ul>`;

/* ---------- done / delete / snooze, always undoable ---------- */
function setDoneId(id,val){
  if(id.startsWith('x:')){const x=extDone(),k=id.slice(2);if(val)x[k]=Date.now();else delete x[k];commit();return}
  const e=find(id);if(!e)return;e.done=val;e.doneAt=Date.now();commit();haptic()}
ACT['e.done']=b=>{const id=b.dataset.id,was=b.classList.contains('on');b.classList.toggle('on',!was);const li=b.closest('.row');if(li)li.classList.toggle('done',!was);
  setTimeout(()=>{setDoneId(id,!was);if(!was)say('Done',()=>setDoneId(id,false))},180)};
function delEntry(id,quiet){const i=db.entries.findIndex(e=>e.id===id);if(i<0)return;const e=db.entries[i];db.entries.splice(i,1);commit();
  if(!quiet)say(`Deleted ${TYPES[e.type]?TYPES[e.type].label.toLowerCase():'item'}`,()=>{db.entries.splice(Math.min(i,db.entries.length),0,e);commit()})}
ACT['e.del']=b=>{closeTop();delEntry(b.dataset.id)};
function snooze(id,days){const e=find(id);if(!e)return;const old=e.due;e.due=addDays(days);commit();say(`Moved to ${relDue(e.due).toLowerCase()}`,()=>{e.due=old;commit()})}
ACT['e.snooze']=b=>{closeTop();snooze(b.dataset.id,+b.dataset.d||1)};
/* carry over: every overdue open task and reminder moves to today in one tap */
function overdue(){return db.entries.filter(e=>isDoable(e)&&!e.done&&e.due&&dayDiff(e.due)<0).sort(byDue)}
ACT['carry']=()=>{const o=overdue(),old=o.map(e=>[e,e.due]);if(!o.length)return;o.forEach(e=>e.due=today());commit();say(`${plural(o.length,'item')} moved to today`,()=>{old.forEach(([e,d])=>e.due=d);commit()})};

/* ---------- the day, as one list ---------- */
const tOf=e=>e.type==='meeting'?e.time:e.start;
function daySched(d){return dayItems(d).map(e=>{const s=tOf(e)||'',sm=toMin(s);let en=e.type==='meeting'?toMin(e.end):toMin(e.end);if(sm!=null&&(en==null||en<=sm))en=sm+(e.type==='meeting'?60:50);
  return{e,s,sm,em:en,allDay:!!e.allDay||sm==null}})}
function dueOnDay(d){return db.entries.filter(e=>isDoable(e)&&e.due===d).sort((a,b)=>(a.done?1:0)-(b.done?1:0)||(b.urg||0)-(a.urg||0)||String(a.time||'99').localeCompare(String(b.time||'99')))}
/* everything that happened or is planned on a day, for the Dayline and the timeline page */
function dayLog(d){const out=[],add=(m,type,title,sub,id)=>{if(m!=null)out.push({m,type,title,sub:sub||'',id:id||''})},tm=t=>{const x=new Date(t);return iso(x)===d?x.getHours()*60+x.getMinutes():null};
  for(const s of daySched(d))if(!s.allDay)add(s.sm,s.e.type,s.e.title,[fmtT(s.s)+(s.em?' – '+fmtT(hm(s.em)):''),s.e.place].filter(Boolean).join(' · '),s.e.id);
  for(const e of db.entries){
    if(e.type==='food'&&e.date===d)add(e.time?toMin(e.time):tm(e.created),'food',e.title,`${fmtN(num(e.kcal))} kcal · ${Math.round(num(e.protein))} g protein`,e.id);
    else if(e.type==='workout'&&e.date===d)add(tm(e.created)??18*60,'workout',e.title||'Workout',e.minutes?`${e.minutes} min`:'',e.id);
    else if(e.type==='focus'&&e.date===d)add(e.start?tm(e.start):null,'focus',e.title||'Focus',`${fmtN(e.minutes)} min`,e.id);
    else if(e.type==='weight'&&e.date===d)add(tm(e.created)??8*60,'weight',`${e.value} lb`,'Weigh-in',e.id);
    else if(e.type==='expense'&&e.date===d)add(tm(e.created)??12*60,'expense',e.title,money(num(e.amount)),e.id);
    else if(isDoable(e)&&e.done&&e.doneAt&&tm(e.doneAt)!=null)add(tm(e.doneAt),'task','Done: '+eTitle(e),'',e.id);
    else if(e.type==='reminder'&&!e.done&&e.due===d&&e.time)add(toMin(e.time),'reminder',e.title,'Reminder',e.id)}
  for(const c of cafLog()){const m=tm(c.at);if(m!=null)add(m,'caf',c.name||'Caffeine',`${Math.round(num(c.mg))} mg`)}
  return out.sort((a,b)=>a.m-b.m)}
function dayTotals(d){const f=of('food').filter(e=>e.date===d);return{k:sumKcal(f),p:sumProt(f),f:f.reduce((s,e)=>s+num(e.fat),0),c:f.reduce((s,e)=>s+num(e.carbs),0),n:f.length}}
function targets(d){const s=db.settings,t=(typeof coDayTargets==='function'&&coDayTargets(d||today()))||null;return t||{k:num(s.kcal)||2200,p:num(s.protein)||150,f:num(s.fat)||70,c:num(s.carbs)||250}}
function cafNow(t){const ds=cafDoses();return{mg:cafAt2(t||Date.now(),ds),ds}}
function logStreak(){const days=new Set();for(const e of db.entries){if(e.sample||e.type==='folder')continue;const d=dayOf(e);if(d)days.add(d)}for(const d of Object.keys(db.hlog||{}))if(Object.values(db.hlog[d]||{}).some(v=>v>0))days.add(d);
  let n=0;for(let i=0;i<730;i++){if(days.has(addDays(-i)))n++;else if(i===0)continue;else break}return n}

/* ---------- Next up: the one thing that matters now, with its action (reduces the choice to a single tap) ---------- */
function nextUpList(){const out=[],now=Date.now(),nm=nowMin(),td=today(),S=db.settings,h=new Date().getHours();
  const f=FOCUS();if(f)out.push({w:100,eyebrow:'Focus running',title:f.label||'Focus',text:f.phase==='focus'?'Stay on it. The timer keeps going when Life is closed.':'On a break.',acts:[['Open timer','focus.run']],tone:''});
  const sched=daySched(td).filter(s=>!s.allDay);
  const live=sched.find(s=>s.sm<=nm&&s.em>nm),soon=sched.find(s=>s.sm>nm&&s.sm-nm<=90);
  if(live)out.push({w:80,eyebrow:'Happening now',title:live.e.title,text:`Until ${fmtT(hm(live.em))}${live.e.place?' · '+live.e.place:''}`,acts:[['Open day','nav.open:plan']],tone:''});
  if(soon)out.push({w:90-(soon.sm-nm)/9,eyebrow:`In ${soon.sm-nm} min`,title:soon.e.title,text:`${fmtT(soon.s)}${soon.e.place?' · '+soon.e.place:''}`,acts:[['Open day','nav.open:plan']],tone:''});
  const urgent=db.entries.filter(e=>isDoable(e)&&!e.done&&e.due&&dayDiff(e.due)<=0&&(+e.urg>=2||e.priority==='High')&&(!e.time||e.due<td||toMin(e.time)<=nm+30)).sort((a,b)=>(+b.urg||0)-(+a.urg||0)||byDue(a,b))[0];
  if(urgent)out.push({w:85+(+urgent.urg||0),eyebrow:(lvOf(urgent)==='Normal'?'High priority':lvOf(urgent))+(dayDiff(urgent.due)<0?' · overdue':' · due today'),title:urgent.title,text:eSub(urgent),acts:[['Done','nu.done:'+urgent.id],['Tomorrow','nu.snooze:'+urgent.id]],tone:'sun'});
  const od=overdue();if(od.length)out.push({w:60+Math.min(15,od.length),eyebrow:'Overdue',title:`${plural(od.length,'thing')} slipped past`,text:od.slice(0,2).map(eTitle).join(' · '),acts:[['Carry to today','carry'],['Review','nav.seg:plan:todo']],tone:''});
  const dueT=dueOnDay(td).filter(e=>!e.done);if(dueT.length&&!urgent)out.push({w:55,eyebrow:'Due today',title:dueT.length===1?dueT[0].title:`${dueT.length} things due today`,text:dueT.length===1?eSub(dueT[0]):dueT.slice(0,2).map(eTitle).join(' · '),acts:dueT.length===1?[['Done','nu.done:'+dueT[0].id]]:[['See list','nav.seg:plan:todo']],tone:''});
  const tt=dayTotals(td),tg=targets(td);
  if(h>=17&&tg.p-tt.p>=25)out.push({w:50+(h-17)*3,eyebrow:'Protein',title:`${Math.round(tg.p-tt.p)} g protein to go`,text:`${Math.round(tt.p)} of ${tg.p} g so far today.`,acts:[['Log food','food.log']],tone:''});
  if(h>=11&&h<16&&!tt.n)out.push({w:38,eyebrow:'Food',title:'Nothing logged yet today',text:'Log lunch while it is fresh.',acts:[['Log food','food.log']],tone:''});
  try{const c=cafNow(),sp=sleepPlan(c.ds,now);if(c.ds.some(x=>now-x.at<18*36e5)&&sp.cost>30*6e4)out.push({w:52,eyebrow:'Caffeine',title:`Sleep is pushed back ${fmtDurS(sp.cost/6e4)}`,text:`${Math.round(c.mg)} mg in your system. Clear enough to sleep around ${tsT(sp.bed)}.`,acts:[['See curve','nav.seg:body:rhythm']],tone:''})}catch(e){}
  if(h<11&&!of('weight').some(e=>e.date===td)&&of('weight').length)out.push({w:40,eyebrow:'Morning',title:'Weigh in',text:'A daily weigh-in keeps the trend honest.',acts:[['Log weight','add:weight']],tone:''});
  if(h>=20){const left=habits().filter(x=>hCount(x,td)<x.target);if(left.length)out.push({w:45,eyebrow:'Before bed',title:`${plural(left.length,'habit')} left today`,text:left.slice(0,3).map(x=>x.name).join(' · '),acts:[['Open habits','nav.scroll:habits']],tone:''})}
  const dc=dueCards().length;if(dc)out.push({w:30,eyebrow:'Flashcards',title:`${plural(dc,'card')} due`,text:'A few minutes now beats cramming later.',acts:[['Study','cards.study']],tone:''});
  const later=sched.find(s=>s.sm>nm+90);if(later)out.push({w:28,eyebrow:'Later today',title:later.e.title,text:`${fmtT(later.s)}${later.e.place?' · '+later.e.place:''}`,acts:[['Open day','nav.open:plan']],tone:'calm'});
  if(!out.length){const tm=daySched(addDays(1)).find(s=>!s.allDay);out.push(tm?{w:1,eyebrow:'Tomorrow',title:tm.e.title,text:`First thing: ${fmtT(tm.s)}${tm.e.place?' · '+tm.e.place:''}`,acts:[['Plan tomorrow','nav.open:plan']],tone:'calm'}:{w:1,eyebrow:'All clear',title:'Nothing needs you right now',text:'Capture anything with the plus button. It understands plain sentences.',acts:[['Capture','cap.open']],tone:'calm'})}
  return out.sort((a,b)=>b.w-a.w)}
/* hero buttons carry "action:arg" so the hero can call anything */
ACT['nu']=b=>{const[a,...r]=b.dataset.go.split(':'),arg=r.join(':');
  if(a==='nu.done'){setDoneId(arg,true);say('Done',()=>setDoneId(arg,false))}else if(a==='nu.snooze')snooze(arg,1)
  else if(a==='nav.open')open(arg||'plan')
  else if(a==='nav.seg'){const[t,v]=arg.split(':');NAV.seg[t]=v;open(t)}
  else if(a==='nav.scroll'){const el=qs('#'+arg);if(el)el.scrollIntoView({behavior:'smooth',block:'start'})}
  else if(a==='add')openForm(arg)
  else if(ACT[a])ACT[a](b)};

/* ---------- search across everything ---------- */
function searchAll(q){const w=q.toLowerCase().split(/\s+/).filter(Boolean);if(!w.length)return[];const out=[];
  const hit=s=>{const l=String(s||'').toLowerCase();return w.every(x=>l.includes(x))};
  for(const e of db.entries){if(e.type==='folder')continue;const hay=[e.title,e.notes,e.place,e.with,e.role,e.tag,e.project&&projLabel(e),e.cat,e.next].filter(Boolean).join(' ');if(hit(hay))out.push({k:'e',e,s:(String(e.title||'').toLowerCase().startsWith(w[0])?0:1)+(e.done?2:0)+(isDoable(e)?0:.5)})}
  for(const hb of habits())if(hit(hb.name))out.push({k:'habit',title:hb.name,sub:'Habit',s:1});
  for(const c of CARDS())if(hit((c.front||'')+' '+(c.back||'')+' '+(c.deck||'')))out.push({k:'card',title:c.front||'Card',sub:'Flashcard · '+(c.deck||'General'),s:2});
  for(const[cid,g]of Object.entries(db.grades||{})){const c=find(cid);for(const i of g.items||[])if(hit(i.name+' '+(c?c.title:'')))out.push({k:'grade',cid,title:i.name,sub:(c?c.title:'Class')+(i.date?' · '+fmtDate(i.date):''),s:2})}
  return out.sort((a,b)=>a.s-b.s).slice(0,40)}

/* ---------- entry forms: built from the classic field lists, so both apps write the same fields ---------- */
const FORM_EXTRA={reminder:[['notes','Notes','area']],meeting:[['place','Where','text']],class:[],expense:[],workout:[]};
function fieldHtml(type,[k,label,kind],v){const id=`f_${k}`,val=v==null?'':v;
  if(kind==='look')return'';
  if(kind==='area')return`<label class="fld"><span>${esc(label)}</span><textarea name="${k}" id="${id}" rows="3">${esc(val)}</textarea></label>`;
  if(kind==='days')return`<div class="fld"><span>${esc(label)}</span><div class="days" data-days="${k}">${DAYS.map(d=>`<button type="button" data-act="form.day" aria-pressed="${(val||[]).includes(d)}">${d[0]}<span class="vh">${d}</span></button>`).join('')}</div></div>`;
  if(kind.startsWith('select:')){const opts=kind.slice(7).split(',');return`<label class="fld"><span>${esc(label)}</span><select name="${k}" id="${id}">${opts.map(o=>`<option${String(val||opts[0])===o?' selected':''}>${esc(o)}</option>`).join('')}</select></label>`}
  if(kind==='folder'){const fs=of('folder');return`<label class="fld"><span>${esc(label)}</span><select name="${k}"><option value="">None</option>${fs.map(f=>`<option value="${esc(f.id)}"${val===f.id?' selected':''}>${esc(f.title)}</option>`).join('')}</select></label>`}
  if(kind==='project'){const ps=of('project'),known=ps.some(p=>p.id===val);return`<label class="fld"><span>${esc(label)}</span><select name="${k}"><option value="">None</option>${ps.map(p=>`<option value="${esc(p.id)}"${val===p.id?' selected':''}>${esc(p.title)}</option>`).join('')}${val&&!known?`<option value="${esc(val)}" selected>${esc(projLabel({project:val})||val)}</option>`:''}</select></label>`}
  const t=kind==='number'?'number':kind;
  return`<label class="fld"><span>${esc(label)}</span><input name="${k}" id="${id}" type="${t}" value="${esc(val)}"${kind==='number'?' inputmode="decimal" step="any"':''}${kind==='text'?' autocomplete="off" autocapitalize="sentences"':''}></label>`}
function formFields(type){let f=TYPES[type].f.slice();if(type==='task')f=f.map(x=>x[0]==='project'?['project','Project','project']:x);return f.concat(FORM_EXTRA[type]||[])}
function defVals(type,pre){const d={...pre};const td=NAV.planDay||today();
  if(type==='task'&&d.due===undefined)d.due='';if(type==='reminder'){if(!d.due)d.due=today();if(!d.importance)d.importance='Normal'}
  if(['food','weight','workout','expense','focus','injury'].includes(type)&&!d.date)d.date=today();
  if(type==='meeting'&&!d.date)d.date=td;if(type==='food'&&!d.meal)d.meal=mealNow();if(type==='job'&&!d.stage)d.stage='Saved';return d}
function openForm(type,id,pre,raw){const e=id?find(id):null;if(id&&!e)return;type=e?e.type:type;if(!TYPES[type])return;
  if(!e&&!raw){if(type==='food')return ACT['food.log']();if(type==='workout')return ACT['wk.start']()}
  const v=e||defVals(type,pre||{}),fields=formFields(type);
  const pair=new Set(['due|time','date|time','start|end','time|end','date|end','kcal|protein','fat|carbs','grams|kcal','amount|cat','minutes|date','minutes|rating','pain|status','value|date','repeat|until','stage|date']);
  let h='',i=0;while(i<fields.length){const a=fields[i],b=fields[i+1];if(b&&pair.has(a[0]+'|'+b[0])&&a[2]!=='area'&&b[2]!=='area'){h+=`<div class="grid2">${fieldHtml(type,a,v[a[0]])}${fieldHtml(type,b,v[b[0]])}</div>`;i+=2}else{h+=fieldHtml(type,a,v[a[0]]);i++}}
  let extra='';
  if(e&&isDoable(e)&&!e.done)extra+=`<div class="sec-h" style="margin-top:8px"><h2>Move it</h2></div><div class="chipwrap"><button type="button" class="chip" data-act="e.snooze" data-id="${esc(e.id)}" data-d="1">${ic('snooze','sm')}Tomorrow</button><button type="button" class="chip" data-act="e.snooze" data-id="${esc(e.id)}" data-d="7">Next week</button><button type="button" class="chip" data-act="focus.on" data-id="${esc(e.id)}">${ic('focus','sm')}Focus on this</button></div>`;
  if(e&&e.type==='class')extra+=`<div style="margin-top:8px"><button type="button" class="btn soft wide" data-act="grades.open" data-id="${esc(e.id)}">${ic('grades')}Grades for this class</button></div>`;
  if(e&&e.type==='workout')extra+=`<div style="margin-top:8px"><button type="button" class="btn soft wide" data-act="wk.edit" data-id="${esc(e.id)}">${ic('workout')}Edit sets and exercises</button></div>`;
  if(e&&e.type==='job'&&e.link&&/^https:\/\//i.test(e.link))extra+=`<p class="small" style="margin-top:8px"><a href="${esc(e.link)}" target="_blank" rel="noopener noreferrer">Open the posting</a></p>`;
  const s=sheet({title:(e?'Edit ':'New ')+TYPES[type].label.toLowerCase(),id:'form',body:`<form id="eform" data-type="${type}" data-id="${e?esc(e.id):''}" autocomplete="off">${h}${extra}</form>`,
    foot:`${e?`<button class="btn danger" style="flex:0 0 auto" data-act="e.del" data-id="${esc(e.id)}" aria-label="Delete">${ic('trash')}</button>`:''}<button class="btn" data-act="form.save">${e?'Save':'Add '+TYPES[type].label.toLowerCase()}</button>`});
  if(!e){const first=qs('input[type=text],input[type=number],textarea',s);if(first)setTimeout(()=>first.focus(),260)}}
ACT['form.day']=b=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');
ACT['form.save']=()=>{const f=qs('#eform');if(!f)return;const type=f.dataset.type,id=f.dataset.id,e=id?find(id):{id:uid(),type,created:Date.now()};
  const fd=new FormData(f);for(const[k,,kind]of formFields(type)){if(kind==='look')continue;
    if(kind==='days'){e[k]=qsa(`[data-days="${k}"] button`,f).map((b,i)=>b.getAttribute('aria-pressed')==='true'?DAYS[i]:null).filter(Boolean);continue}
    let v=fd.get(k);if(v==null)continue;v=String(v).trim();e[k]=kind==='number'?(v===''?'':num(v)):v}
  const need=type==='scrap'?'notes':type==='weight'?'value':'title';if(e[need]===''||e[need]==null){const el=f.querySelector(`[name="${need}"]`);if(el){el.focus();el.style.borderColor='var(--red)'}say(type==='weight'?'Enter a weight':'Give it a name first');return}
  if(type==='reminder')lvSet(e,e.importance||'Normal');
  if(!id)db.entries.push(e);closeTop();commit();haptic();
  if(!id)say(`${TYPES[type].label} added`,()=>delEntry(e.id,true))};
ACT['e.open']=b=>{const e=find(b.dataset.id);if(!e)return;
  if(e.type==='project')return push('project',e.id);if(e.type==='trip')return push('trip',e.id);if(e.type==='injury')return push('injury',e.id);if(e.type==='job')return push('job',e.id);
  if(e.type==='note'||e.type==='idea'||e.type==='scrap')return openForm(e.type,e.id);
  openForm(e.type,e.id)};
ACT['add']=b=>{closeAll();openForm(b.dataset.type,null,b.dataset.pre?JSON.parse(b.dataset.pre):null,!!b.dataset.quick)};
ACT['ext.open']=b=>{const x=(CALC.ev||[]).find(v=>v.id===b.dataset.id);if(!x)return;const ct=cleanExtTitle(x.title);
  sheet({title:esc(ct.title),body:`<ul class="rows tight"><li class="row"><span class="main"><span class="rs">When</span><span class="rt">${esc(x.allDay?fmtLong((x.start||'').slice(0,10))+' · all day':fmtLong((x.start||'').slice(0,10))+' · '+fmtT((x.start||'').slice(11,16)))}</span></span></li>${ct.course?`<li class="row"><span class="main"><span class="rs">Course</span><span class="rt">${esc(ct.course)}</span></span></li>`:''}${x.location?`<li class="row"><span class="main"><span class="rs">Where</span><span class="rt">${esc(x.location)}</span></span></li>`:''}</ul><p class="small" style="margin-top:12px">From a connected calendar. Edit it in its own calendar app.</p>`})};

/* ---- ui/20-today.js ---- */
/* Life (new shell) · Today: next up, the Dayline, what is due, habits, intake. Everything else is one tap away, not stacked here. */
'use strict';
function syncPip(){if(!syncOn())return'';const bad=SYNCST.err||STORAGE_BAD;return`<i class="pip${bad?' warn':SYNCST.busy?' busy':''}" title="${bad?'Sync problem':'Synced'}"></i>`}
const topTools=()=>`<button class="ib solid" data-act="cap.search" aria-label="Search">${ic('search')}</button><button class="ib solid" data-act="nav.open" data-tab="life" data-page="settings" aria-label="Settings${SYNCST.err?' (sync problem)':''}">${ic('gear')}${syncPip()}</button>`;
function heroCard(n){return`<section class="hero ${n.tone||''}" aria-label="Next up"><span class="mark" aria-hidden="true"></span><div class="eyebrow">${esc(n.eyebrow)}</div><h2>${esc(n.title)}</h2>${n.text?`<p>${esc(n.text)}</p>`:''}
  <div class="acts">${n.acts.map(([l,go],i)=>`<button class="btn sm${i?' ghost':''}" data-act="nu" data-go="${esc(go)}">${esc(l)}</button>`).join('')}</div></section>`}

/* the Dayline: one strip for the whole day. Top lane = what is scheduled, bottom lane = what you logged, the curve = caffeine. */
function dayline(d){const W=340,H=96,sched=daySched(d).filter(s=>!s.allDay),log=dayLog(d).filter(x=>['food','caf','workout','focus','weight'].includes(x.type));
  const all=[...sched.map(s=>s.sm),...log.map(l=>l.m)];let a=Math.min(6*60,...all.map(m=>Math.floor(m/60)*60)),b=24*60;a=Math.max(0,a);
  const X=m=>8+(clamp(m,a,b)-a)/(b-a)*(W-16),isT=d===today(),nm=nowMin();
  let g='';
  for(let m=Math.ceil(a/180)*180;m<=b;m+=180){const x=X(m);g+=`<line x1="${x}" x2="${x}" y1="14" y2="74" stroke="var(--line2)" stroke-width="1"/><text x="${x}" y="90" text-anchor="${m>=b?'end':m<=a?'start':'middle'}" class="dl-t">${m===720?'12p':m===1440?'12a':(m/60)%12+(m<720?'a':'p')}</text>`}
  g+=`<rect x="8" y="22" width="${W-16}" height="20" rx="6" fill="var(--sunk)"/>`;
  if(isT)g+=`<rect x="8" y="22" width="${Math.max(0,X(nm)-8)}" height="20" rx="6" fill="var(--line2)"/>`;
  for(const s of sched){const x=X(s.sm),w=Math.max(5,X(s.em)-x);g+=`<rect x="${x.toFixed(1)}" y="22" width="${w.toFixed(1)}" height="20" rx="5" fill="${TYPE_C[s.e.type]||'var(--blue)'}" opacity="${isT&&s.em<nm?.45:1}"/>`}
  try{const ds=cafDoses(),base=new Date(d+'T00:00').getTime();if(ds.some(x=>x.at>base-12*36e5&&x.at<base+864e5)){let p='',mx=0;const pts=[];for(let m=a;m<=b;m+=20){const v=cafAt2(base+m*6e4,ds);pts.push([m,v]);mx=Math.max(mx,v)}
      if(mx>10){mx=Math.max(mx,200);p=pts.map(([m,v],i)=>`${i?'L':'M'}${X(m).toFixed(1)} ${(74-v/mx*24).toFixed(1)}`).join('');g+=`<path d="${p}L${X(b)} 74L${X(a)} 74Z" fill="var(--d-caf)" opacity=".16"/><path d="${p}" fill="none" stroke="var(--d-caf)" stroke-width="1.6"/>`}}}catch(e){}
  g+=`<line x1="8" x2="${W-8}" y1="74" y2="74" stroke="var(--line)" stroke-width="1"/>`;
  for(const l of log){const x=X(l.m);g+=`<circle cx="${x.toFixed(1)}" cy="58" r="5" fill="${TYPE_C[l.type]}" stroke="var(--surface)" stroke-width="2"/>`}
  if(isT){const x=X(nm);g+=`<line x1="${x}" x2="${x}" y1="10" y2="78" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/><circle cx="${x}" cy="9" r="5" fill="var(--sun)" stroke="var(--ink)" stroke-width="2"/>`}
  const nS=sched.length,nL=log.length;
  return`<button class="panel dl" data-act="timeline.open" data-d="${d}" aria-label="Day timeline: ${nS} scheduled, ${nL} logged. Open timeline."><svg viewBox="0 0 ${W} ${H}" class="spark" aria-hidden="true">${g}</svg>
    <span class="dl-k"><span><i style="background:var(--d-plan)"></i>Scheduled ${nS}</span><span><i style="background:var(--d-body)"></i>Logged ${nL}</span><span><i style="background:var(--d-caf)"></i>Caffeine</span><span class="go">Timeline ${ic('chev','sm')}</span></span></button>`}
function schedRows(d,max){const all=daySched(d),nm=nowMin(),isT=d===today();const timed=all.filter(s=>!s.allDay);
  const rows=timed.map(s=>`<li class="row${isT&&s.em<nm?' past':''}"><span class="when num">${esc(fmtTime(s.s))}<small>${esc(ampm(s.s)||'')}</small></span><span class="bar" style="--c:${TYPE_C[s.e.type]||'var(--blue)'}"></span><button class="main" ${s.e.type==='ext'?`data-act="ext.open" data-id="${esc(s.e.xid)}"`:`data-act="e.open" data-id="${esc(s.e.id)}"`}><span class="rt">${esc(s.e.title||'(busy)')}</span><span class="rs">${esc([s.em?'until '+fmtT(hm(s.em)):'',s.e.place||s.e.with||''].filter(Boolean).join(' · '))}</span></button>${isT&&s.sm<=nm&&s.em>nm?'<span class="tag blue">Now</span>':''}</li>`);
  return{n:timed.length,html:rows.slice(0,max||99).join('')}}
function habitStrip(){const hs=habits(),td=today();if(!hs.length)return empty('No habits yet','Track water, creatine, reading. One tap a day builds the streak.',`<button class="btn sm soft" data-act="habit.manage">Choose habits</button>`);
  return`<div class="habits">${hs.map(h=>{const c=hCount(h,td),done=c>=h.target,st=hStreak(h);
    return`<button class="habit${done?' done':''}" data-act="habit.tap" data-id="${esc(h.id)}" aria-label="${esc(h.name)}: ${c} of ${h.target}${st?`, ${st} day streak`:''}">${ring(c/h.target,54,6,done?ic('check'):`${c}<small>/${h.target}</small>`,done?'var(--green)':'var(--blue)')}<b>${esc(h.name)}</b><small>${st>1?`${st} day streak`:st===1?'1 day':'Start today'}</small></button>`}).join('')}</div>`}
ACT['habit.tap']=b=>{const h=habits().find(x=>x.id===b.dataset.id);if(!h)return;const L=hlog(),td=today(),c=hCount(h,td);L[td]=L[td]||{};
  if(c>=h.target){L[td][h.id]=0;commit();say(`${h.name} reset for today`,()=>{L[td][h.id]=c;commit()})}else{L[td][h.id]=c+1;commit();haptic();if(c+1>=h.target){const st=hStreak(h);say(st>1?`${h.name} done. ${st} days in a row.`:`${h.name} done for today`)}}};
ACT['habit.manage']=()=>{const have=new Set(habits().map(h=>h.name.toLowerCase()));
  const body=()=>`<ul class="rows tight">${habits().map(h=>`<li class="row"><span class="main"><span class="rt">${esc(h.name)}</span><span class="rs">${h.target} a day · ${hStreak(h)} day streak</span></span><span class="step"><button data-act="habit.t" data-id="${esc(h.id)}" data-d="-1" aria-label="Lower daily target">${ic('minus','sm')}</button><b>${h.target}</b><button data-act="habit.t" data-id="${esc(h.id)}" data-d="1" aria-label="Raise daily target">${ic('plus','sm')}</button></span><button class="ib" data-act="habit.del" data-id="${esc(h.id)}" aria-label="Remove ${esc(h.name)}">${ic('trash','sm')}</button></li>`).join('')||'<li class="row"><span class="main"><span class="rs">Nothing tracked yet. Pick from the suggestions below.</span></span></li>'}</ul>
    <div class="sec-h" style="margin-top:16px"><h2>Suggestions</h2></div><div class="chipwrap">${HABIT_SUGG.filter(s=>!habits().some(h=>h.name.toLowerCase()===s[1].toLowerCase())).map(s=>`<button class="chip" data-act="habit.add" data-n="${esc(s[1])}" data-t="${s[2]}" data-i="${esc(s[0])}">${ic('plus','sm')}${esc(s[1])}</button>`).join('')}</div>
    <div class="sec-h" style="margin-top:16px"><h2>Your own</h2></div><div class="btnrow"><input class="inp" id="hbNew" placeholder="Name, e.g. Read 20 pages" style="flex:3" aria-label="New habit name"><button class="btn" style="flex:1" data-act="habit.addown">Add</button></div>`;
  ACT['habit.manage'].body=body;if(topSheet()&&topSheet().dataset.sheet==='habits')setSheet(body());else sheet({title:'Habits',id:'habits',body:body()})};
const hbRe=()=>{ACT['habit.manage']();commit()};
ACT['habit.add']=b=>{habits().push({id:uid(),name:b.dataset.n,icon:b.dataset.i||'',target:+b.dataset.t||1});hbRe()};
ACT['habit.addown']=()=>{const i=qs('#hbNew'),n=(i.value||'').trim();if(!n){i.focus();return}habits().push({id:uid(),name:n.slice(0,40),icon:'',target:1});hbRe()};
ACT['habit.t']=b=>{const h=habits().find(x=>x.id===b.dataset.id);if(h){h.target=clamp(h.target+(+b.dataset.d),1,20);hbRe()}};
ACT['habit.del']=b=>{const a=habits(),i=a.findIndex(x=>x.id===b.dataset.id);if(i<0)return;const h=a[i];a.splice(i,1);hbRe();say(`Stopped tracking ${h.name}`,()=>{habits().splice(i,0,h);hbRe()})};

function intakePanel(){const td=today(),t=dayTotals(td),g=targets(td),h=hday(td)||{},c=cafNow();
  const left=Math.round(g.k-t.k);
  return`<div class="panel intake"><button class="in-main" data-act="nu" data-go="nav.seg:body:food" aria-label="Open food log"><div class="stat big"><b class="num">${fmtN(Math.abs(left))}<small>kcal ${left<0?'over':'left'}</small></b><span>${fmtN(t.k)} eaten of ${fmtN(g.k)}</span></div>${ring(t.k/g.k,64,8,'',left<0?'var(--red)':'var(--d-body)')}</button>
    <div class="grid3">${gauge('Protein',`${Math.round(t.p)}<small>/${g.p}g</small>`,t.p/g.p,'var(--d-plan)')}${gauge('Carbs',`${Math.round(t.c)}<small>/${g.c}g</small>`,t.c/g.c,'var(--d-money)')}${gauge('Fat',`${Math.round(t.f)}<small>/${g.f}g</small>`,t.f/g.f,'var(--d-mind)')}</div>
    <div class="in-foot"><button class="btn sm" data-act="food.log">${ic('plus','sm')}Log food</button><button class="btn sm sec" data-act="caf.open">${ic('caffeine','sm')}${c.mg>=1?Math.round(c.mg)+' mg':'Caffeine'}</button>${num(h.steps)?`<span class="mini"><b class="num">${fmtN(h.steps)}</b>steps</span>`:''}${num(h.sleepMin)?`<span class="mini"><b class="num">${(num(h.sleepMin)/60).toFixed(1)}h</b>sleep</span>`:''}</div></div>`}
function busPanel(){if(!syncOn())return'';const cfg=busCfg();busTick(false).then(ch=>{if(ch)refresh()});
  return sec('Bus',`<ul class="rows tight">${cfg.map(c=>{const b=BUS[c.route]||{},n=Date.now(),ds=(b.deps||[]).map(x=>Date.parse(x)).filter(t=>t>n-30000),nx=ds[0];
    return`<li class="row"><span class="tag blue">${esc(c.route)}</span><span class="main"><span class="rt">${esc(b.stopName||c.name||('Stop '+c.stop))}</span><span class="rs">${ds.length>1?'Then '+ds.slice(1,4).map(tsT).join(' · '):b.at?'No more buses listed today':'Checking live times'}</span></span><span class="meta${nx&&nx-n<6e5?' soon':''}">${nx?esc(etaTxt(nx)):'—'}</span></li>`}).join('')}</ul>`,`<button class="link" data-act="nav.open" data-tab="life" data-page="bus">Stops</button>`)}
function comingUp(){const dl=deadlines(),now=Date.now(),trips=of('trip').filter(t=>t.date&&dayDiff(t.date)>=0&&dayDiff(t.date)<=30).sort((a,b)=>a.date.localeCompare(b.date)),fu=followUps(7);
  if(!dl.length&&!trips.length&&!fu.length)return'';
  return sec('Coming up',`<ul class="rows">${dl.map(x=>{const ms=x.due-now,p=clamp((now-x.start)/(x.due-x.start),0,1),[a,b]=leftParts(ms);
    return`<li class="row">${ring(p,44,5,`<span style="font-size:12px">${a}</span>`,ms<864e5?'var(--red)':ms<3*864e5?'var(--sun)':'var(--blue)')}<button class="main" ${x.open?`data-act="e.open" data-id="${esc(x.open)}"`:'data-act="nav.open" data-tab="life" data-page="grades"'}><span class="rt">${esc(x.title)}</span><span class="rs">${esc(x.sub)} · ${esc(new Date(x.due).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}))}</span></button><span class="meta${ms<864e5?' late':''}">${esc(leftTxt(ms))}</span></li>`}).join('')}
    ${trips.map(t=>eRow(t)).join('')}${fu.map(({p,j})=>`<li class="row">${glyph('people','var(--d-money)')}<button class="main" data-act="e.open" data-id="${esc(j.id)}"><span class="rt">Follow up with ${esc(p.name||'contact')}</span><span class="rs">${esc(j.title||'')}</span></button><span class="meta">${esc(relDue(p.follow))}</span></li>`).join('')}</ul>`)}
function closeDay(){const h=new Date().getHours();if(h<20&&h>=4)return'';const td=today(),t=dayTotals(td),g=targets(td),done=db.entries.filter(e=>isDoable(e)&&e.done&&e.doneAt&&iso(new Date(e.doneAt))===td).length,open=dueOnDay(td).filter(e=>!e.done),hs=habits(),hd=hs.filter(x=>hCount(x,td)>=x.target).length,fm=of('focus').filter(e=>e.date===td).reduce((s,e)=>s+num(e.minutes),0);
  return sec('Close the day',`<div class="panel"><div class="tiles t3 flat"><div class="stat"><b class="num">${done}</b><span>done</span></div><div class="stat"><b class="num">${Math.round(t.p)}<small>g</small></b><span>protein of ${g.p}</span></div><div class="stat"><b class="num">${hs.length?hd+'/'+hs.length:fmtDurS(fm)}</b><span>${hs.length?'habits':'focus'}</span></div></div>
    ${open.length?`<p class="small" style="margin:12px 0">${plural(open.length,'item')} still open. Move them so tomorrow starts honest.</p><div class="btnrow"><button class="btn sm" data-act="day.roll">Move ${open.length} to tomorrow</button><button class="btn sm sec" data-act="nav.open" data-tab="life" data-page="review">Week review</button></div>`:`<p class="small" style="margin:12px 0 0">Nothing left open. ${logStreak()>1?logStreak()+' days logged in a row.':''}</p>`}</div>`)}
ACT['day.roll']=()=>{const o=dueOnDay(today()).filter(e=>!e.done),tm=addDays(1);o.forEach(e=>e.due=tm);commit();say(`${plural(o.length,'item')} moved to tomorrow`,()=>{o.forEach(e=>e.due=today());commit()})};

PAGES.today=()=>{const td=today(),nu=nextUpList(),sr=schedRows(td),due=[...overdue(),...dueOnDay(td),...extOn(td).filter(e=>e.allDay)],st=logStreak();
  const fresh=!db.entries.some(e=>!e.sample)&&!habits().length;
  let h=pageTop('Today',new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}),topTools());
  if(isLocked())return h+empty('Locked','Enter your passcode to see your day.');
  h+=heroCard(nu[0]);
  if(fresh)h+=`<div style="margin-top:12px">${hint('welcome','Welcome. The plus button takes plain sentences: "task email Bansal fri", "40g protein", "spent 12 coffee". Search and settings are at the top right. If you already use Life elsewhere, connect your server in Settings to bring your data in.')}</div>`;
  if(nu.length>1)h+=`<ul class="rows tight then">${nu.slice(1,3).map(n=>`<li class="row"><span class="main"><span class="rs">${esc(n.eyebrow)}</span><span class="rt">${esc(n.title)}</span></span><button class="btn sm soft" data-act="nu" data-go="${esc(n.acts[0][1])}">${esc(n.acts[0][0])}</button></li>`).join('')}</ul>`;
  h+=sec('The day',dayline(td)+(sr.n?`<ul class="rows sched" style="margin-top:8px">${sr.html}</ul>`:''),`<button class="link" data-act="add" data-type="meeting">${ic('plus','sm')}Event</button>`);
  h+=sec(`To do${due.filter(e=>!e.done&&!(e.type==='ext'&&isExtDone(e))).length?' · '+due.filter(e=>!e.done&&!(e.type==='ext'&&isExtDone(e))).length:''}`,due.length?eList(due):empty('Nothing due today','Add a task or a reminder and it shows up here on its day.',`<button class="btn sm soft" data-act="add" data-type="task">Add a task</button>`),`<button class="link" data-act="add" data-type="reminder">${ic('plus','sm')}Reminder</button>`);
  h+=`<span id="habits"></span>`+sec('Habits',habitStrip(),`<button class="link" data-act="habit.manage">Edit</button>`);
  h+=sec('Fuel',intakePanel());
  h+=busPanel()+comingUp()+closeDay();
  h+=`<p class="foot">${st>1?`${ic('flame','sm')} ${st} days logged in a row`:'Life'} · <button class="link inline" data-act="nav.open" data-tab="life" data-page="review">This week</button></p>`;
  return h};

/* ---------- timeline page: any day, everything in order (new) ---------- */
ACT['timeline.open']=b=>{NAV.tlDay=b.dataset.d||today();push('timeline')};
ACT['timeline.day']=b=>{NAV.tlDay=shiftDays(NAV.tlDay||today(),+b.dataset.d);paint(false)};
PAGES.timeline=()=>{const d=NAV.tlDay||today(),log=dayLog(d),t=dayTotals(d),all=daySched(d).filter(s=>s.allDay);
  let h=pageTop(d===today()?'Today, in order':fmtLong(d),'Timeline',`<button class="ib solid" data-act="timeline.day" data-d="-1" aria-label="Previous day">${ic('back')}</button><button class="ib solid" data-act="timeline.day" data-d="1" aria-label="Next day"${d>=addDays(30)?' disabled':''}>${ic('chev')}</button>`,true);
  h+=dayline(d).replace('data-act="timeline.open"','data-act="noop"');
  h+=`<div class="tiles t3" style="margin-top:8px"><div class="tile stat"><b class="num">${fmtN(t.k)}</b><span>kcal</span></div><div class="tile stat"><b class="num">${Math.round(t.p)}<small>g</small></b><span>protein</span></div><div class="tile stat"><b class="num">${log.filter(x=>x.title.startsWith('Done: ')).length}</b><span>done</span></div></div>`;
  if(all.length)h+=sec('All day',eList(all.map(s=>s.e)));
  h+=sec('In order',log.length?`<ol class="tl">${log.map(x=>`<li><span class="tl-t num">${esc(fmtT(hm(x.m)))}</span><span class="tl-d" style="--c:${TYPE_C[x.type]||'var(--ink3)'}"></span><${x.id&&find(x.id)?`button data-act="e.open" data-id="${esc(x.id)}"`:'span'} class="tl-b"><b>${esc(x.title)}</b>${x.sub?`<small>${esc(x.sub)}</small>`:''}</${x.id&&find(x.id)?'button':'span'}></li>`).join('')}</ol>`:empty('Nothing on this day','Scheduled events and anything you log (food, caffeine, workouts, focus, finished tasks) line up here.'));
  return h};
ACT['noop']=()=>{};

/* ---- ui/30-plan.js ---- */
/* Life (new shell) · Plan: everything with a date. Day grid, agenda, month, to-do. */
'use strict';
const planDay=()=>NAV.planDay||today();
ACT['plan.day']=b=>{NAV.planDay=b.dataset.d;if(b.dataset.seg){NAV.seg.plan=b.dataset.seg}paint(false)};
ACT['plan.week']=b=>{NAV.planDay=shiftDays(planDay(),7*(+b.dataset.d));paint(false)};
ACT['plan.month']=b=>{const d=new Date(planDay()+'T12:00');d.setDate(1);d.setMonth(d.getMonth()+(+b.dataset.d));NAV.planDay=iso(d);paint(false)};
ACT['plan.today']=()=>{NAV.planDay=today();paint(false)};
function dayLoad(d){return{s:daySched(d).length,t:db.entries.filter(e=>isDoable(e)&&!e.done&&e.due===d).length+extOn(d).filter(e=>e.allDay&&!isExtDone(e)).length}}
function weekStrip(){const d0=planDay(),days=weekDays(d0),td=today();
  return`<div class="wk"><div class="wk-d">${days.map(d=>{const L=dayLoad(d),n=L.s+L.t;
    return`<button data-act="plan.day" data-d="${d}" aria-pressed="${d===d0}" class="${d===td?'is-today':''}" aria-label="${esc(fmtLong(d))}, ${n} items"><small>${esc(wdOf(d)[0])}</small><b class="num">${+d.slice(8)}</b><span class="ld">${L.s?'<i></i>':''}${L.t?'<i class="t"></i>':''}</span></button>`}).join('')}</div></div>`}
function dayGrid(d){const sched=daySched(d),timed=sched.filter(s=>!s.allDay),PH=64;
  let h0=Math.min(num(db.settings.dayStart)||9,...timed.map(s=>Math.floor(s.sm/60))),h1=Math.max(21,...timed.map(s=>Math.ceil(s.em/60)));h0=clamp(h0,0,23);h1=clamp(h1,h0+6,24);
  /* overlapping events share the width */
  const cols=[];timed.forEach(s=>{let c=0;while(cols[c]&&cols[c]>s.sm)c++;cols[c]=s.em;s.col=c});
  timed.forEach(s=>{s.cols=1+Math.max(...timed.filter(o=>o.sm<s.em&&o.em>s.sm).map(o=>o.col))});
  let g='';for(let hh=h0;hh<h1;hh++)g+=`<div class="hr" style="top:${(hh-h0)*PH}px"><span class="num">${esc(fmtT(pad(hh)+':00').replace(':00',''))}</span></div>`;
  for(const s of timed){const top=(s.sm/60-h0)*PH,ht=Math.max(44,(s.em-s.sm)/60*PH-3),e=s.e,w=100/s.cols;
    g+=`<button class="ev" style="top:${top.toFixed(0)}px;height:${ht.toFixed(0)}px;left:calc(${(s.col*w).toFixed(2)}% + ${s.col?2:0}px);width:calc(${w.toFixed(2)}% - ${s.cols>1?3:0}px);--c:${TYPE_C[e.type]||'var(--blue)'}" ${e.type==='ext'?`data-act="ext.open" data-id="${esc(e.xid)}"`:`data-act="e.open" data-id="${esc(e.id)}"`}><b>${esc(e.title||'(busy)')}</b><small>${esc(fmtT(s.s))}${ht>46&&(e.place||e.with)?' · '+esc(e.place||e.with):''}</small></button>`}
  if(d===today()){const nm=nowMin();if(nm>=h0*60&&nm<=h1*60)g+=`<div class="nowline" style="top:${((nm/60-h0)*PH).toFixed(0)}px"><i></i></div>`}
  return`<div class="grid-day panel flush"><div class="gd" style="height:${(h1-h0)*PH}px">${g}</div></div>`}
function unplanned(d){const open=of('task').filter(e=>!e.done&&!(e.block&&e.block.date===d)).sort(byDue).slice(0,6);if(!open.length)return'';
  return sec('Give a task a time',`<div class="chips">${open.map(e=>`<button class="chip" data-act="block.pick" data-id="${esc(e.id)}">${ic('block','sm')}${esc(eTitle(e).slice(0,28))}</button>`).join('')}</div>`)}
ACT['block.pick']=b=>{const e=find(b.dataset.id);if(!e)return;const d=planDay(),sl=freeSlots(d,50),s0=sl.length?sl[0][0]:Math.max(nowMin()+30,9*60),bk=e.block&&e.block.date===d?e.block:null;
  sheet({title:'Block time',body:`<p class="small" style="margin-bottom:12px">${esc(eTitle(e))} · ${esc(fmtLong(d))}</p><div class="grid2"><label class="fld"><span>Starts</span><input type="time" id="bkS" value="${bk?bk.start:hm(Math.round(s0/15)*15)}"></label><label class="fld"><span>Length</span><select id="bkL">${[25,50,60,90,120].map(m=>`<option value="${m}"${m===50?' selected':''}>${m} min</option>`).join('')}</select></label></div>${sl.length?`<p class="small">Free around your classes and meetings: ${sl.slice(0,4).map(([a])=>esc(fmtT(hm(a)))).join(', ')}</p>`:''}`,
    foot:`${e.block?`<button class="btn sec" data-act="block.clear" data-id="${esc(e.id)}">Remove block</button>`:''}<button class="btn" data-act="block.save" data-id="${esc(e.id)}">Put it on my day</button>`})};
ACT['block.save']=b=>{const e=find(b.dataset.id),s=qs('#bkS').value||'09:00',l=+qs('#bkL').value||50;e.block={date:planDay(),start:s,end:hm(toMin(s)+l)};closeTop();commit();say('Blocked on your day')};
ACT['block.clear']=b=>{const e=find(b.dataset.id),old=e.block;delete e.block;closeTop();commit();say('Block removed',()=>{e.block=old;commit()})};

function planDayView(){const d=planDay(),all=daySched(d).filter(s=>s.allDay),due=dueOnDay(d),td=today();
  let h=weekStrip();
  h+=`<div class="daybar"><div><b>${esc(d===td?'Today':d===addDays(1)?'Tomorrow':fmtLong(d))}</b>${d!==td?`<button class="link inline" data-act="plan.today">Back to today</button>`:''}</div><span style="display:flex;gap:4px"><button class="ib solid" data-act="plan.week" data-d="-1" aria-label="Previous week">${ic('back')}</button><button class="ib solid" data-act="plan.week" data-d="1" aria-label="Next week">${ic('chev')}</button><button class="ib solid" data-act="add" data-type="meeting" aria-label="Add an event">${ic('plus')}</button></span></div>`;
  if(all.length)h+=`<ul class="rows tight" style="margin-bottom:8px">${all.map(s=>eRow(s.e)).join('')}</ul>`;
  h+=dayGrid(d);
  h+=sec('Due this day',due.length?eList(due):`<p class="small muted">Nothing due.</p>`,`<button class="link" data-act="add" data-type="task" data-pre='${JSON.stringify({due:d})}'>${ic('plus','sm')}Task</button>`);
  h+=unplanned(d);
  h+=hint('plan-day','Tap a day above to move. The dots show what is scheduled (blue) and what is due (red). Classes repeat from the days you set on them.');
  return h}
function agendaView(){let h='';const td=today();
  for(let i=0;i<14;i++){const d=addDays(i),sc=daySched(d),due=dueOnDay(d).filter(e=>!e.done);if(!sc.length&&!due.length&&i>0)continue;
    const rows=sc.filter(s=>s.allDay).map(s=>eRow(s.e)).join('')+schedRows(d).html+due.map(e=>eRow(e,{meta:[e.time?fmtT(e.time):'','']})).join('');
    h+=`<section class="ag"><div class="ag-h"><b>${esc(i===0?'Today':i===1?'Tomorrow':wdOf(d))}</b><span>${esc(fmtDate(d))}</span></div>${rows?`<ul class="rows">${rows}</ul>`:`<p class="small muted" style="padding:4px 0 8px">Open day.</p>`}</section>`}
  const od=overdue();if(od.length)h=`<section class="ag"><div class="ag-h"><b style="color:var(--red)">Overdue</b><button class="link" data-act="carry">Carry all to today</button></div>${eList(od)}</section>`+h;
  return h||empty('Nothing in the next two weeks','Add classes with their days once and they repeat here. Meetings, tasks and reminders land on their dates.',`<button class="btn sm soft" data-act="add" data-type="class">Add a class</button>`)}
function monthView(){const cur=new Date(planDay()+'T12:00'),y=cur.getFullYear(),m=cur.getMonth(),first=new Date(y,m,1),lead=(first.getDay()+6)%7,dim=new Date(y,m+1,0).getDate(),td=today();
  let cells='';for(let i=0;i<lead;i++)cells+='<span></span>';
  for(let n=1;n<=dim;n++){const d=`${y}-${pad(m+1)}-${pad(n)}`,L=dayLoad(d);cells+=`<button data-act="plan.day" data-d="${d}" data-seg="day" class="${d===td?'is-today':''}${d===planDay()?' sel':''}" aria-label="${esc(fmtLong(d))}, ${L.s} scheduled, ${L.t} due"><b class="num">${n}</b><span class="ld">${L.s?`<i></i>`:''}${L.t?'<i class="t"></i>':''}</span></button>`}
  return`<div class="mo-h"><button class="ib" data-act="plan.month" data-d="-1" aria-label="Previous month">${ic('back')}</button><b>${esc(cur.toLocaleDateString(undefined,{month:'long',year:'numeric'}))}</b><button class="ib" data-act="plan.month" data-d="1" aria-label="Next month">${ic('chev')}</button></div>
    <div class="mo panel"><div class="mo-w">${DAYS.map(d=>`<span>${d[0]}</span>`).join('')}</div><div class="mo-g">${cells}</div></div><p class="small muted" style="margin-top:8px">Blue = scheduled. Red = something due. Tap a day to open it.</p>`}
function todoView(){const f=NAV.todoF||'open',td=today();
  let items=db.entries.filter(isDoable);const ext=f==='open'||f==='all'?extDue(-7,21):[];
  if(f==='task')items=items.filter(e=>e.type==='task'&&!e.done);else if(f==='reminder')items=items.filter(e=>e.type==='reminder'&&!e.done);else if(f==='done')items=items.filter(e=>e.done).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0)).slice(0,80);else items=items.filter(e=>!e.done);
  const chips=`<div class="chips" style="margin-bottom:12px">${[['open','Open'],['task','Tasks'],['reminder','Reminders'],['done','Done']].map(([k,l])=>`<button class="chip" data-act="todo.f" data-f="${k}" aria-pressed="${f===k}">${l}</button>`).join('')}</div>`;
  const quick=`<form class="qadd" data-form="todo.quick"><input class="inp" name="q" placeholder="Add a task: email Bansal fri" aria-label="Add a task" enterkeyhint="done" autocomplete="off"><button class="btn" aria-label="Add">${ic('plus')}</button></form>`;
  if(f==='done')return chips+(items.length?eList(items):empty('Nothing finished yet','Checked-off tasks and reminders collect here.'));
  const G={Overdue:[],Today:[],Tomorrow:[],'This week':[],Later:[],'No date':[]};
  for(const e of [...items,...ext]){const n=e.due?dayDiff(e.due):null;(n==null?G['No date']:n<0?G.Overdue:n===0?G.Today:n===1?G.Tomorrow:n<7?G['This week']:G.Later).push(e)}
  let h=chips+quick;let any=false;
  for(const[k,a]of Object.entries(G)){if(!a.length)continue;any=true;a.sort((x,y)=>(+y.urg||0)-(+x.urg||0)||byDue(x,y));h+=sec(`${k} · ${a.length}`,eList(a),k==='Overdue'?`<button class="link" data-act="carry">Carry to today</button>`:'')}
  if(!any)h+=empty('All clear','Nothing open. Type a task above; add "fri" or "tomorrow" and the date is set for you.');
  return h}
ACT['todo.f']=b=>{NAV.todoF=b.dataset.f;paint(false)};
document.addEventListener('submit',e=>{const f=e.target.closest('[data-form]');if(!f)return;e.preventDefault();const fn=ACT['form:'+f.dataset.form];if(fn)fn(f)});
ACT['form:todo.quick']=f=>{const v=(f.q.value||'').trim();if(!v)return;const w=parseWhen(v),t=cap(w.rest||v);const id=addEntry({type:'task',title:t,due:w.date||'',priority:'Normal'});f.q.value='';refresh();say(`Task added${w.date?' · due '+relDue(w.date).toLowerCase():''}`,()=>delEntry(id,true))};

PAGES.plan=()=>{const s=NAV.seg.plan||'day';
  let h=pageTop('Plan',s==='todo'?`${db.entries.filter(e=>isDoable(e)&&!e.done).length} open`:fmtLong(planDay()),topTools());
  h+=seg('plan',[['day','Day'],['agenda','Agenda'],['month','Month'],['todo','To-do']]);
  return h+(s==='agenda'?agendaView():s==='month'?monthView():s==='todo'?todoView():planDayView())};

/* ---- ui/40-body.js ---- */
/* Life (new shell) · Body: food (283k-food search in a worker), caffeine and sleep rhythm. Training and weight are in 45-train.js */
'use strict';
const MEALS=['Breakfast','Lunch','Dinner','Snack'];
const bodyDay=()=>NAV.bodyDay||today();
ACT['body.day']=b=>{const d=shiftDays(bodyDay(),+b.dataset.d);if(d>today())return;NAV.bodyDay=d;paint(false)};
const dayNav=(d,act)=>`<div class="daybar"><button class="ib solid" data-act="${act}" data-d="-1" aria-label="Previous day">${ic('back')}</button><b>${esc(d===today()?'Today':d===addDays(-1)?'Yesterday':fmtLong(d))}</b><button class="ib solid" data-act="${act}" data-d="1" aria-label="Next day"${d>=today()?' disabled':''}>${ic('chev')}</button></div>`;

/* ---------- food worker ---------- */
const FW={w:null,n:0,done:false,seq:0,cb:new Map(),fail:false};
function fwStart(){if(FW.w||FW.fail)return;try{FW.w=new Worker('foodworker.js?v='+VER);FW.w.onmessage=e=>{const m=e.data;if(m.t==='ready'){FW.n=m.n;FW.done=!!m.done;const s=qs('#flCount');if(s)s.textContent=flCountTxt()}
    else if(m.t==='res'){FW.n=m.n;FW.done=m.done;const cb=FW.cb.get(m.id);FW.cb.delete(m.id);if(cb)cb(m.res)}else if(m.t==='fail'){FW.fail=true}};FW.w.onerror=()=>{FW.fail=true};FW.w.postMessage({t:'load'})}catch(e){FW.fail=true}}
function fwSearch(q){return new Promise(res=>{fwStart();if(!FW.w)return res([]);const id=++FW.seq;FW.cb.set(id,res);FW.w.postMessage({t:'search',id,q});setTimeout(()=>{if(FW.cb.has(id)){FW.cb.delete(id);res([])}},8000)})}
const flCountTxt=()=>FW.fail?'Food list could not load. Quick add still works.':FW.n?`${fmtN(FW.n)} foods${FW.done?'':' · loading more'}`:'Loading the food list';

/* ---------- food page ---------- */
function weekKcal(d){const days=[];for(let i=6;i>=0;i--)days.push(shiftDays(d,-i));return{days,vals:days.map(x=>dayTotals(x).k)}}
function foodView(){const d=bodyDay(),t=dayTotals(d),g=targets(d),left=Math.round(g.k-t.k),foods=of('food').filter(e=>e.date===d),wk=weekKcal(d);
  let h=dayNav(d,'body.day');
  h+=`<div class="panel intake"><div class="in-main"><div class="stat big"><b class="num">${fmtN(Math.abs(left))}<small>kcal ${left<0?'over':'left'}</small></b><span>${fmtN(t.k)} eaten of ${fmtN(g.k)}</span></div>${ring(t.k/g.k,72,9,`<span style="font-size:15px">${Math.round(clamp(t.k/g.k,0,9)*100)}%</span>`,left<0?'var(--red)':'var(--d-body)')}</div>
    <div class="grid3">${gauge('Protein',`${Math.round(t.p)}<small>/${g.p}g</small>`,t.p/g.p,'var(--d-plan)')}${gauge('Carbs',`${Math.round(t.c)}<small>/${g.c}g</small>`,t.c/g.c,'var(--d-money)')}${gauge('Fat',`${Math.round(t.f)}<small>/${g.f}g</small>`,t.f/g.f,'var(--d-mind)')}</div></div>`;
  h+=`<div class="btnrow" style="margin-top:8px"><button class="btn" data-act="food.log">${ic('plus')}Log food</button><button class="btn sec" style="flex:0 0 auto" data-act="food.scan" aria-label="Scan a barcode">${ic('scan')}</button><button class="btn sec" style="flex:0 0 auto" data-act="food.copy" aria-label="Copy yesterday">${ic('copy')}</button></div>`;
  for(const m of MEALS){const it=foods.filter(e=>(e.meal||'Snack')===m);if(!it.length)continue;h+=sec(`${m} · ${fmtN(sumKcal(it))} kcal`,eList(it,{lead:''}),`<button class="link" data-act="food.log" data-meal="${m}">${ic('plus','sm')}Add</button>`)}
  if(!foods.length)h+=`<div style="margin-top:16px">${empty('Nothing logged '+(d===today()?'yet today':'this day'),'Search 283,000 foods, scan a barcode, or type calories straight in. The first search takes a moment while the list loads.')}</div>`;
  h+=sec('This week',`<div class="panel">${bars(wk.vals,{h:64,c:'var(--d-body)',hi:6,target:g.k,labels:wk.days.map(x=>wdOf(x)[0])})}<p class="small" style="margin-top:8px">Dashed line is your ${fmtN(g.k)} kcal target. Average ${fmtN(wk.vals.filter(Boolean).reduce((s,v)=>s+v,0)/(wk.vals.filter(Boolean).length||1))} on logged days.</p></div>`);
  h+=sec('Coach and nutrients',`<ul class="rows"><li class="row">${glyph('target','var(--d-body)')}<button class="main" data-act="coach.open"><span class="rt">Coach</span><span class="rs">${coachLine()}</span></button>${ic('chev','chev')}</li><li class="row">${glyph('layers','var(--d-mind)')}<button class="main" data-act="mic.open"><span class="rt">Nutrients</span><span class="rs">Fiber, sodium, vitamins and minerals for this day</span></button>${ic('chev','chev')}</li><li class="row">${glyph('gear')}<button class="main" data-act="goals.open"><span class="rt">Daily targets</span><span class="rs">${fmtN(g.k)} kcal · ${g.p}P ${g.f}F ${g.c}C</span></button>${ic('chev','chev')}</li></ul>`);
  return h}
function coachLine(){try{const c=CO(),m=coModel();if(!m.ready)return`Needs 7 logged days and 3 weigh-ins in 14 days (${m.full14}/7, ${m.weigh14}/3)`;return`You burn about ${fmtN(Math.round(m.E))} kcal a day${c.on?' · targets update weekly':' · off'}`}catch(e){return'Adaptive calorie and macro targets'}}
ACT['food.copy']=()=>{const d=bodyDay(),y=shiftDays(d,-1),items=of('food').filter(e=>e.date===y&&e.src!=='mf');if(!items.length){say('Nothing logged the day before');return}
  const ids=items.map(e=>addEntry({type:'food',title:e.title,meal:e.meal,grams:e.grams,kcal:e.kcal,protein:e.protein,fat:e.fat,carbs:e.carbs,date:d,time:e.time,per100:e.per100,fid:e.fid,mic:e.mic}));
  refresh();say(`Copied ${plural(items.length,'food')} from ${y===addDays(-1)?'yesterday':fmtDate(y)}`,()=>{db.entries=db.entries.filter(e=>!ids.includes(e.id));commit()})};

/* ---------- the logger: search → pick amount → logged. No cart, one undo. ---------- */
const FLG={tab:'search',q:'',meal:null,res:[],open:-1,items:[],t:0,busy:false};
function flItems(){if(FLG.tab==='recent')return recentFoods();if(FLG.tab==='mine')return lib().filter(x=>x.fav||x.saved||x.recipe).map(x=>({...x,src:'My foods'}));return FLG.res}
function servG(it){return num(it.grams)||num(it.servingG)||100}
function flRow(it,i){const open=FLG.open===i,g=servG(it),v=per(it,g);
  let h=`<li class="frow${open?' open':''}"><button class="row fhead" data-act="fl.open" data-i="${i}" aria-expanded="${open}"><span class="main"><span class="rt">${esc(it.name)}</span><span class="rs">${esc([it.per100?`${fmtN(g)} g${it.servingLabel?' · '+it.servingLabel:''}`:'1 serving',it.src].filter(Boolean).join(' · '))}</span></span><span class="meta"><b class="num">${fmtN(v.k)}</b> kcal<br><small>${Math.round(v.p)}P</small></span></button>`;
  if(open)h+=`<div class="serv" data-i="${i}">${it.per100?`<div class="grid2"><label class="fld"><span>Amount</span><input type="number" inputmode="decimal" step="any" id="svQ" value="1" aria-label="Amount"></label><label class="fld"><span>Unit</span><select id="svU">${[[g,`serving (${fmtN(g)} g)`],[1,'g'],[28.35,'oz'],[240,'cup'],[15,'tbsp'],[5,'tsp']].map(([m,l],k)=>`<option value="${m}"${k===0?' selected':''}>${l}</option>`).join('')}</select></label></div><div class="chipwrap" id="svPor"></div>`
      :`<label class="fld"><span>Servings</span><input type="number" inputmode="decimal" step="any" id="svQ" value="1"></label>`}
    <p class="svlive num" id="svLive">${Math.round(v.k)} kcal · ${v.p.toFixed(1)}P ${v.f.toFixed(1)}F ${v.c.toFixed(1)}C</p><p class="small" id="svMic"></p>
    <div class="btnrow"><button class="btn" data-act="fl.add" data-i="${i}">Add to ${esc((FLG.meal||mealNow()).toLowerCase())}</button><button class="btn sec" style="flex:0 0 auto" data-act="fl.fav" data-i="${i}" aria-label="${isFav(it)?'Remove from My foods':'Save to My foods'}" aria-pressed="${isFav(it)}">${ic('star')}</button></div></div>`;
  return h+'</li>'}
function flBody(){FLG.items=flItems();const it=FLG.items;
  if(FLG.tab==='quick')return`<form data-form="fl.quick"><label class="fld"><span>What</span><input name="title" placeholder="e.g. Dining hall bowl" autocomplete="off"></label><div class="grid2"><label class="fld"><span>Calories</span><input name="kcal" type="number" inputmode="decimal" required></label><label class="fld"><span>Protein (g)</span><input name="protein" type="number" inputmode="decimal"></label></div><div class="grid2"><label class="fld"><span>Carbs (g)</span><input name="carbs" type="number" inputmode="decimal"></label><label class="fld"><span>Fat (g)</span><input name="fat" type="number" inputmode="decimal"></label></div><label class="row" style="padding:0;margin-bottom:12px"><span class="main"><span class="rt" style="font-weight:500">Also save to My foods</span></span><input type="checkbox" name="keep" style="width:24px;height:24px"></label><button class="btn wide">Add to ${esc((FLG.meal||mealNow()).toLowerCase())}</button></form>`;
  if(FLG.tab==='scan')return`<div class="scanbox"><video id="scanvid" playsinline muted></video></div><div id="scanOut" class="small" style="margin:10px 0">Point the camera at a barcode. It checks the offline list of 306,000 products first.</div><form data-form="fl.code" class="btnrow"><input class="inp" name="code" inputmode="numeric" placeholder="Or type the barcode" style="flex:3" aria-label="Barcode number"><button class="btn" style="flex:1">Look up</button></form>`;
  if(FLG.tab==='search'&&!FLG.q.trim())return`<p class="small muted" id="flCount">${flCountTxt()}</p>${recentFoods().length?`<div class="sec-h"><h2>Recent</h2></div><ul class="rows flist">${(FLG.items=recentFoods()).slice(0,8).map(flRow).join('')}</ul>`:empty('Search to start','Try "chicken breast", "chipotle bowl", "greek yogurt". Plurals and brand nicknames are fine.')}`;
  if(!it.length)return FLG.tab==='search'?(FLG.busy?`<p class="small muted">Searching…</p>`:empty('No match','Check the spelling, try fewer words, or use Quick add to type the numbers yourself.',`<button class="btn sm soft" data-act="fl.tab" data-t="quick">Quick add</button>`)):empty(FLG.tab==='mine'?'No saved foods yet':'Nothing logged before','Tap the star on any food to keep it here.');
  return`<ul class="rows flist">${it.map(flRow).join('')}</ul>`}
function flPaint(){const s=topSheet();if(!s||s.dataset.sheet!=='food')return;qs('#flBody',s).innerHTML=flBody();qsa('[data-act="fl.tab"]',s).forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===FLG.tab));if(FLG.tab==='scan')scanStart();else scanStop();if(FLG.open>=0)servWire()}
ACT['food.log']=b=>{closeAll();FLG.meal=(b&&b.dataset.meal)||mealNow();FLG.tab=(b&&b.dataset.tab)||'search';FLG.q='';FLG.res=[];FLG.open=-1;fwStart();
  const s=sheet({title:'Log food',full:true,id:'food',onClose:scanStop,body:`<div class="flhead"><div class="srch">${ic('search')}<input id="flQ" type="search" placeholder="Search foods" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="Search foods"></div>
    <div class="chips" style="margin:10px -20px 12px;padding:0 20px">${MEALS.map(m=>`<button class="chip" data-act="fl.meal" data-m="${m}" aria-pressed="${m===FLG.meal}">${m}</button>`).join('')}</div>
    <div class="seg" style="margin-bottom:12px">${[['search','Search'],['recent','Recent'],['mine','Mine'],['quick','Quick'],['scan','Scan']].map(([k,l])=>`<button data-act="fl.tab" data-t="${k}" aria-pressed="${k===FLG.tab}">${l}</button>`).join('')}</div></div><div id="flBody">${flBody()}</div>`,
    foot:`<button class="btn sec" data-act="sheet.close">Done</button>`});
  const q=qs('#flQ',s);if(FLG.tab==='search')q.focus();if(FLG.tab==='scan')scanStart();
  q.addEventListener('input',()=>{FLG.q=q.value;FLG.open=-1;if(FLG.tab!=='search'){FLG.tab='search'}clearTimeout(FLG.t);if(!FLG.q.trim()){FLG.res=[];flPaint();return}FLG.busy=true;
    FLG.t=setTimeout(async()=>{const qq=FLG.q,r=await fwSearch(qq);if(qq!==FLG.q)return;FLG.busy=false;FLG.res=r;flPaint()},110)})};
ACT['food.scan']=()=>ACT['food.log']({dataset:{tab:'scan'}});
ACT['fl.tab']=b=>{FLG.tab=b.dataset.t;FLG.open=-1;flPaint()};
ACT['fl.meal']=b=>{FLG.meal=b.dataset.m;qsa('[data-act="fl.meal"]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.m===FLG.meal));const a=qs('[data-act="fl.add"]');if(a)a.textContent='Add to '+FLG.meal.toLowerCase()};
ACT['fl.open']=b=>{const i=+b.dataset.i;FLG.open=FLG.open===i?-1:i;const y=qs('.sheet.on .sh-b')?qs('.sheet.on .sh-b').scrollTop:0;qs('#flBody').innerHTML=flBody();if(FLG.tab==='scan'&&FLG.scanned){}qs('.sheet.on .sh-b').scrollTop=y;servWire()};
function servGrams(it){const q=num((qs('#svQ')||{}).value)||0,u=qs('#svU');return it.per100?q*(u?num(u.value):servG(it)):q}
function servWire(){const it=FLG.items[FLG.open];if(!it)return;const live=()=>{const g=servGrams(it),v=it.per100?per(it,g):{k:it.k*g,p:it.p*g,f:it.f*g,c:it.c*g};const el=qs('#svLive');if(el)el.textContent=`${Math.round(v.k)} kcal · ${v.p.toFixed(1)}P ${v.f.toFixed(1)}F ${v.c.toFixed(1)}C${it.per100?' · '+fmtN(g)+' g':''}`;const d=it.fid&&FDB.det.get(it.fid),ml=qs('#svMic');if(ml&&d&&d.mic)ml.textContent=micLine(d.mic,g)};
  ['#svQ','#svU'].forEach(s=>{const el=qs(s);if(el){el.addEventListener('input',live);el.addEventListener('change',live)}});
  const id=it.fid||fdbId(it);if(id&&it.per100){it.fid=id;foodDetail(id).then(d=>{const box=qs('#svPor');if(!d||!box||FLG.items[FLG.open]!==it)return;box.innerHTML=d.por.slice(0,8).map(([pg,l])=>`<button type="button" class="chip" data-act="fl.por" data-g="${pg}">${esc(l)} · ${fmtN(pg)} g</button>`).join('');live()})}}
ACT['fl.por']=b=>{const u=qs('#svU'),q=qs('#svQ');if(!u||!q)return;u.value='1';q.value=b.dataset.g;q.dispatchEvent(new Event('input'))};
function logFood(it,g){const now=new Date(),v=it.per100?per(it,g):{k:it.k*g,p:it.p*g,f:it.f*g,c:it.c*g};
  const e={id:uid(),type:'food',created:Date.now(),title:it.name,meal:FLG.meal||mealNow(),grams:it.per100?+g.toFixed(1):'',kcal:Math.round(v.k),protein:+v.p.toFixed(1),fat:+v.f.toFixed(1),carbs:+v.c.toFixed(1),date:bodyDay(),time:`${pad(now.getHours())}:${pad(now.getMinutes())}`,per100:it.per100||undefined};
  if(!it.per100&&g!==1)e.servings=g;if(it.fid){e.fid=it.fid;const d=FDB.det.get(it.fid);if(d&&d.mic)e.mic=d.mic;else foodDetail(it.fid).then(x=>{if(x&&x.mic){e.mic=x.mic;save()}})}else if(it.mic)e.mic=it.mic;
  db.entries.push(e);commit();haptic();say(`${e.title.slice(0,28)} · ${fmtN(e.kcal)} kcal logged`,()=>delEntry(e.id,true));return e}
ACT['fl.add']=b=>{const it=FLG.items[+b.dataset.i];if(!it)return;const g=servGrams(it);if(!(g>0)){say('Enter an amount');return}logFood(it,g);FLG.open=-1;const q=qs('#flQ');if(q){q.value='';FLG.q='';FLG.res=[];q.focus()}flPaint()};
ACT['fl.fav']=b=>{const it=FLG.items[+b.dataset.i];if(!it)return;const on=toggleFav(it);b.setAttribute('aria-pressed',on);say(on?'Saved to My foods':'Removed from My foods')};
ACT['form:fl.quick']=f=>{const fd=new FormData(f),k=num(fd.get('kcal'));if(!k){f.kcal.focus();return}const it={name:String(fd.get('title')||'').trim()||'Quick add',k,p:num(fd.get('protein')),f:num(fd.get('fat')),c:num(fd.get('carbs'))};
  if(fd.get('keep')&&!lib().some(x=>x.name.toLowerCase()===it.name.toLowerCase()))lib().push({...it,id:uid(),fav:true,saved:true});logFood(it,1);f.reset()};
/* barcode: offline index first, Open Food Facts as the fallback (same as the classic app) */
let SCAN=null;
async function scanStart(){const out=qs('#scanOut');try{if(!window.ZXing)await new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';s.integrity='sha384-BzBxP10ZE72aitqj5UMmUsbKFliP/DZqA8Wq+BNNhlIJDGoEd1tpkMYXOg9+n6sB';s.crossOrigin='anonymous';s.onload=res;s.onerror=rej;document.head.appendChild(s)});
    if(!qs('#scanvid'))return;SCAN=new ZXing.BrowserMultiFormatReader();await SCAN.decodeFromConstraints({video:{facingMode:'environment'}},'scanvid',r=>{if(r){scanStop();haptic();codeLookup(r.getText())}})}
  catch(e){scanStop();if(out)out.textContent='The camera is not available here. Type the barcode below instead.'}}
function scanStop(){try{SCAN&&SCAN.reset()}catch(e){}SCAN=null}
async function codeLookup(code){code=String(code).replace(/\D/g,'');const out=qs('#scanOut');if(code.length<6){say('That barcode looks too short');return}if(out)out.textContent='Looking up '+code+'…';
  let it=null;try{it=await bcLocal(code)}catch(e){}
  if(!it){try{const d=await offFetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=code,product_name,brands,nutriments,serving_quantity`);it=d&&d.product&&offItem({...d.product,code})}catch(e){if(out)out.textContent='Could not reach the online lookup. Check the connection or use Quick add.';return}}
  if(!it){if(out)out.textContent=`No nutrition data for ${code}. Use Quick add and save it to My foods.`;return}
  FLG.tab='search';FLG.q='';FLG.res=[it];FLG.open=0;const q=qs('#flQ');if(q)q.value='';flPaint();qsa('[data-act="fl.tab"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t==='search'));
  const b=qs('#flBody');if(b){b.innerHTML=`<ul class="rows flist">${[it].map(flRow).join('')}</ul>`;FLG.items=[it];servWire()}}
ACT['form:fl.code']=f=>codeLookup(f.code.value);

/* ---------- targets, coach, nutrients ---------- */
ACT['goals.open']=()=>{const s=db.settings,c=CO();sheet({title:'Daily targets',body:`${c.on?`<div class="note" style="margin-bottom:12px">Coach is on, so these update at each weekly check-in. Turn Coach off to set them by hand.</div>`:''}<form id="goalsF"><div class="grid2">${[['kcal','Calories'],['protein','Protein (g)'],['carbs','Carbs (g)'],['fat','Fat (g)']].map(([k,l])=>`<label class="fld"><span>${l}</span><input name="${k}" type="number" inputmode="numeric" value="${esc(s[k])}"></label>`).join('')}</div><label class="fld"><span>Goal weight (lb)</span><input name="goalWeight" type="number" inputmode="decimal" step="any" value="${esc(s.goalWeight)}"></label></form>`,foot:`<button class="btn" data-act="goals.save">Save targets</button>`})};
ACT['goals.save']=()=>{const fd=new FormData(qs('#goalsF')),s=db.settings;for(const k of ['kcal','protein','carbs','fat'])if(num(fd.get(k))>0)s[k]=num(fd.get(k));s.goalWeight=fd.get('goalWeight')===''?'':num(fd.get('goalWeight'));closeTop();commit();say('Targets saved')};
function coachBody(){const c=CO(),m=coModel(),t=coWeekly(m),last=c.hist[c.hist.length-1],ser=m.series.slice(-60);
  const opt=(arr,v)=>arr.map(([k,l])=>`<option value="${k}"${String(v)===String(k)?' selected':''}>${esc(l)}</option>`).join('');
  return`<div class="panel"><div class="tiles t3 flat"><div class="stat"><b class="num">${fmtN(Math.round(m.E))}</b><span>kcal burned a day (est.)</span></div><div class="stat"><b class="num">${fmtN(t.k)}</b><span>target average</span></div><div class="stat"><b class="num">${t.p}<small>g</small></b><span>protein</span></div></div>
    ${ser.length>2?lineChart(ser.map((x,i)=>({x:i,y:x.E})),{h:90,c:'var(--d-body)'}):''}<p class="small" style="margin-top:8px">${m.ready?`Worked out from ${m.full14} fully logged days and ${m.weigh14} weigh-ins in the last 14. ${m.wk?`Estimate moved ${m.wk>0?'+':''}${Math.round(m.wk)} kcal this week.`:''}`:`Not enough data yet: ${m.full14}/7 fully logged days and ${m.weigh14}/3 weigh-ins in the last 14 days. Until then it uses your logged average.`}</p></div>
    <ul class="rows" style="margin-top:12px"><li class="row"><span class="main"><span class="rt">Adaptive targets</span><span class="rs">Recalculate calories and macros every week</span></span><button class="switch" role="switch" aria-checked="${!!c.on}" data-act="coach.set" data-k="on" aria-label="Adaptive targets"><i></i></button></li></ul>
    <div class="grid2" style="margin-top:12px"><label class="fld"><span>Goal</span><select data-coach="goal">${opt([['lose','Lose fat'],['maintain','Maintain'],['gain','Gain']],c.goal)}</select></label><label class="fld"><span>Pace</span><select data-coach="rate">${opt(RATES[c.goal]||RATES.lose,c.rate)}</select></label><label class="fld"><span>Diet style</span><select data-coach="program">${opt(PROGS,c.program)}</select></label><label class="fld"><span>Protein</span><select data-coach="protG">${opt(PROTS,c.protG)}</select></label></div>
    ${last?`<p class="small">Last check-in ${esc(fmtLong(last.d))}: ${fmtN(last.k)} kcal, ${last.p} g protein.</p>`:''}`}
ACT['coach.open']=()=>{sheet({title:'Coach',id:'coach',body:coachBody(),foot:`<button class="btn" data-act="coach.check">Check in now</button>`})};
ACT['coach.set']=b=>{const c=CO();c.on=!c.on;if(c.on)coCheckIn(true);commit();setSheet(coachBody())};
ACT['coach.check']=()=>{const r=coCheckIn(true);commit();setSheet(coachBody());if(r)say(`Targets: ${fmtN(r.e.k)} kcal · ${r.e.p} g protein`)};
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.coach;if(!k)return;const c=CO();c[k]=k==='rate'||k==='protG'?+e.target.value:e.target.value;if(k==='goal')c.rate=(RATES[c.goal]||RATES.lose)[k==='goal'&&c.goal==='lose'?1:0][0];if(c.on)coCheckIn(true);commit();setSheet(coachBody())});
ACT['mic.open']=()=>{const d=bodyDay(),r=micDay([d]);const rows=MIC_G.map(([g,gl])=>{const ks=MIC.filter(k=>MIC_U[k]&&MIC_U[k][3]===g);return`<div class="sec-h" style="margin-top:14px"><h2>${gl}</h2></div><div class="panel">${ks.map(k=>{const[l,u,goal]=MIC_U[k],v=r.tot[k]||0,lim=goal<0,G=Math.abs(goal);return`<div class="gauge" style="margin:8px 0"><div class="gl"><span>${esc(l)}</span><b>${fmtMic(v,u)}<small> ${u}${G?` / ${fmtN(G)}`:''}</small></b></div>${G?meter(v/G,lim?'var(--d-money)':'var(--d-body)',lim&&v>G):''}</div>`}).join('')}</div>`}).join('');
  sheet({title:'Nutrients',full:true,body:`<p class="small">${esc(fmtLong(d))}. ${r.w} of ${r.n} foods this day carry nutrient data (foods from the database do; quick adds do not).</p>${rows}`})};

/* ---------- caffeine + rhythm ---------- */
const CAFQ={q:'',ago:0};
function cafChart(){const now=Date.now(),ds=cafDoses(),a=now-6*36e5,b=now+16*36e5,pts=[];let mx=0;for(let t=a;t<=b;t+=15*6e4){const v=cafAt2(t,ds);pts.push({x:t,y:v});mx=Math.max(mx,v)}
  const W=340,H=130,X=t=>8+(t-a)/(b-a)*(W-16),top=Math.max(200,mx*1.1),Y=v=>H-22-v/top*(H-40);let sp=null;try{sp=sleepPlan(ds,now)}catch(e){}
  let g=`<line x1="8" x2="${W-8}" y1="${Y(CAF_LINE)}" y2="${Y(CAF_LINE)}" stroke="var(--green)" stroke-width="1.4" stroke-dasharray="4 4"/><text x="${W-8}" y="${Y(CAF_LINE)-5}" text-anchor="end" class="dl-t">sleep-ready below ${CAF_LINE} mg</text>`;
  const d=pts.map((p,i)=>`${i?'L':'M'}${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`).join('');g+=`<path d="${d}L${X(b)} ${H-22}L${X(a)} ${H-22}Z" fill="var(--d-caf)" opacity=".14"/><path d="${d}" fill="none" stroke="var(--d-caf)" stroke-width="2.4" stroke-linejoin="round"/>`;
  for(let t=Math.ceil(a/(3*36e5))*3*36e5;t<=b;t+=3*36e5){const h=new Date(t).getHours();g+=`<text x="${X(t)}" y="${H-6}" text-anchor="middle" class="dl-t">${h===0?'12a':h===12?'12p':h%12+(h<12?'a':'p')}</text>`}
  g+=`<line x1="${X(now)}" x2="${X(now)}" y1="8" y2="${H-22}" stroke="var(--ink)" stroke-width="2"/><circle cx="${X(now)}" cy="${Y(cafAt2(now,ds))}" r="5" fill="var(--sun)" stroke="var(--ink)" stroke-width="2"/>`;
  if(sp&&sp.bed>a&&sp.bed<b)g+=`<line x1="${X(sp.bed)}" x2="${X(sp.bed)}" y1="14" y2="${H-22}" stroke="var(--d-mind)" stroke-width="1.6" stroke-dasharray="2 4"/><text x="${X(sp.bed)}" y="11" text-anchor="middle" class="dl-t">bed</text>`;
  return{svg:`<svg viewBox="0 0 ${W} ${H}" class="spark" role="img" aria-label="Caffeine in your system over time">${g}</svg>`,sp,mg:cafAt2(now,ds),ds}}
function cafTop(){const cnt={};for(const c of cafLog()){const k=c.name+'|'+Math.round(c.mg);cnt[k]=(cnt[k]||0)+1}const mine=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k])=>{const[n,mg]=k.split('|');return[n,+mg]});
  const def=[['Brewed coffee · 8 oz',95],['Espresso · double shot',128],['Celsius · 12 oz can',200],['Monster Energy · 16 oz can',160],['Black tea · 8 oz',47],['Diet Coke · 12 oz can',46]];for(const d of def)if(mine.length<6&&!mine.some(m=>m[0]===d[0]))mine.push(d);return mine}
function cafBody(){const c=cafChart(),sp=c.sp,q=CAFQ.q.trim().toLowerCase(),td=new Date();td.setHours(0,0,0,0);const todayD=cafLog().filter(x=>x.at>=td.getTime()).sort((a,b)=>b.at-a.at),tot=todayD.reduce((s,x)=>s+num(x.mg),0);
  const list=q?DRINKS.filter(d=>(d[1]+' '+d[0]+' '+d[2]).toLowerCase().includes(q)).slice(0,14).map(d=>[`${d[1]} · ${d[2]}`,d[3]]):cafTop();
  return`<div class="panel"><div class="in-main" style="margin-bottom:8px"><div class="stat big"><b class="num">${Math.round(c.mg)}<small>mg in you now</small></b><span>${Math.round(tot)} mg today${tot>400?' · over the 400 mg guideline':''}</span></div></div>${c.svg}
    <p class="small" style="margin-top:8px">${sp?(sp.cost>10*6e4?`Caffeine pushes sleep back about ${fmtDurS(sp.cost/6e4)}. Clear enough by ${tsT(sp.ready)}; bed around ${tsT(sp.bed)}.`:`On track: bed around ${tsT(sp.bed)}, asleep about ${tsT(sp.asleep)}${sp.wake?`, up at ${tsT(sp.wake)}`:''}.`):'Log a drink to see how long it stays with you.'}</p></div>
    <div class="sec-h" style="margin-top:16px"><h2>Add a drink</h2><div class="seg" style="margin:0;width:190px">${[[0,'Now'],[60,'1h ago'],[180,'3h ago']].map(([m,l])=>`<button data-act="caf.ago" data-m="${m}" aria-pressed="${CAFQ.ago===m}">${l}</button>`).join('')}</div></div>
    <div class="srch" style="margin-bottom:8px">${ic('search')}<input id="cafQ" type="search" placeholder="Search 60 drinks or type mg" value="${esc(CAFQ.q)}" autocomplete="off" aria-label="Search drinks"></div>
    <ul class="rows tight">${(/^\d{1,4}$/.test(q)?[[`Custom · ${q} mg`,+q]]:list).map(([n,mg])=>`<li class="row"><button class="main" data-act="caf.add" data-n="${esc(n)}" data-mg="${mg}"><span class="rt">${esc(n)}</span></button><span class="meta">${mg} mg</span>${ic('plus','chev')}</li>`).join('')||'<li class="row"><span class="main"><span class="rs">No drink matches. Type a number to add that many mg.</span></span></li>'}</ul>
    ${todayD.length?`<div class="sec-h" style="margin-top:16px"><h2>Today</h2></div><ul class="rows tight">${todayD.map(x=>`<li class="row"><span class="main"><span class="rt">${esc(x.name||'Caffeine')}</span><span class="rs">${esc(tsT(x.at))} · ${Math.round(num(x.mg))} mg</span></span><button class="ib" data-act="caf.del" data-id="${esc(x.id)}" aria-label="Remove ${esc(x.name||'drink')}">${ic('trash','sm')}</button></li>`).join('')}</ul>`:''}`}
function cafRe(){const s=topSheet();if(s&&s.dataset.sheet==='caf'){const a=document.activeElement,foc=a&&a.id==='cafQ',pos=foc?a.selectionStart:0;setSheet(cafBody());if(foc){const q=qs('#cafQ');q.focus();try{q.setSelectionRange(pos,pos)}catch(e){}}}}
ACT['caf.open']=()=>{CAFQ.q='';CAFQ.ago=0;const s=sheet({title:'Caffeine',full:true,id:'caf',body:cafBody()});s.addEventListener('input',e=>{if(e.target.id==='cafQ'){CAFQ.q=e.target.value;cafRe()}})};
ACT['caf.ago']=b=>{CAFQ.ago=+b.dataset.m;cafRe()};
ACT['caf.add']=b=>{const o={id:uid(),at:Date.now()-CAFQ.ago*6e4,mg:Math.round(+b.dataset.mg),name:b.dataset.n};cafLog().push(o);CAFQ.q='';commit();cafRe();haptic();let S=null;try{S=sleepPlan(cafDoses(),Date.now())}catch(e){}
  say(`${o.name.split(' · ')[0]} · ${o.mg} mg${S?(S.cost>10*6e4?`. Clears by ${tsT(S.ready)}`:`. Asleep about ${tsT(S.asleep)}`):''}`,()=>{db.caf=cafLog().filter(x=>x.id!==o.id);commit();cafRe()})};
ACT['caf.del']=b=>{const a=cafLog(),i=a.findIndex(x=>x.id===b.dataset.id);if(i<0)return;const o=a[i];a.splice(i,1);commit();cafRe();say('Drink removed',()=>{cafLog().push(o);commit();cafRe()})};
function rhythmView(){const R=rhythmData(),W=rhythmWindows(R),c=cafChart(),nm=nowMin(),rd=readiness(),wt=wakeToday();
  let h=`<button class="panel dl" data-act="caf.open" aria-label="Caffeine: ${Math.round(c.mg)} mg now. Open caffeine."><div class="in-main" style="margin-bottom:4px"><div class="stat"><b class="num">${Math.round(c.mg)}<small>mg caffeine now</small></b><span>${c.sp?(c.sp.cost>10*6e4?`Sleep-ready at ${tsT(c.sp.ready)}`:`Bed around ${tsT(c.sp.bed)}`):'Nothing logged in the last day'}</span></div><span class="btn sm soft">${ic('plus','sm')}Drink</span></div>${c.svg}</button>`;
  h+=sec('Sleep and wake',`<ul class="rows"><li class="row">${glyph('sun','var(--d-money)')}<span class="main"><span class="rt">Woke up today</span><span class="rs">${wt?'Sets your focus windows below':'Tell it once each morning'}</span></span><input type="time" class="inp tm" data-set="wake" value="${esc(wt)}" aria-label="Wake time today"></li>
    <li class="row">${glyph('moon','var(--d-mind)')}<span class="main"><span class="rt">Usual bedtime</span><span class="rs">Used when there is no sleep data</span></span><input type="time" class="inp tm" data-set="bedtime" value="${esc(db.settings.bedtime||'23:30')}" aria-label="Usual bedtime"></li>
    <li class="row">${glyph('caffeine','var(--d-caf)')}<span class="main"><span class="rt">Caffeine sensitivity</span><span class="rs">How fast you clear it</span></span><select class="inp tm" data-set="cafHL" aria-label="Caffeine sensitivity"><option value="fast"${db.settings.cafHL==='fast'?' selected':''}>Fast</option><option value="typ"${!db.settings.cafHL||db.settings.cafHL==='typ'?' selected':''}>Typical</option><option value="slow"${db.settings.cafHL==='slow'?' selected':''}>Slow</option></select></li></ul>`);
  if(W)h+=sec('Your day by body clock',`<ul class="rows tight">${W.map(w=>{const on=nm>=w.a&&nm<w.b;return`<li class="row"><span class="when num" style="width:74px">${esc(fmtT(hm(w.a)))}<small>to ${esc(fmtT(hm(w.b)))}</small></span><span class="main"><span class="rt">${esc(w.k)}</span></span>${on?'<span class="tag blue">Now</span>':''}</li>`}).join('')}</ul><p class="small" style="margin-top:8px">${R.n>1?`Consistency ${R.score}/100 over ${R.n} nights. `:''}Estimated from when you wake: hardest thinking fits the peak window, admin fits the dip.</p>`);
  else h+=sec('Your day by body clock',empty('Log a wake time','Enter when you woke up today and Life maps your peak focus window, afternoon dip and wind-down.'));
  if(rd)h+=sec('Readiness',`<div class="panel"><div class="in-main"><div class="stat big"><b class="num">${rd.score}</b><span>${esc(rd.label)}</span></div>${ring(rd.score/100,64,8,'',rd.score>=68?'var(--green)':rd.score>=50?'var(--sun)':'var(--red)')}</div><div class="grid3" style="margin-top:12px">${rd.parts.map(([l,p,t])=>gauge(l,'',p,'var(--d-body)')+'').join('')}</div><p class="small" style="margin-top:8px">${rd.parts.map(([l,,t])=>`${l}: ${esc(t)}`).join(' · ')}</p></div>`);
  return h}
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.set;if(!k)return;const v=e.target.value;
  if(k==='wake'){if(v)wakeLog()[today()]=v;else delete wakeLog()[today()]}else if(k==='bedtime'||k==='cafHL')db.settings[k]=v;else return;commit()});

PAGES.body=()=>{const s=NAV.seg.body||'food';
  let h=pageTop('Body',s==='food'?'Fuel':s==='train'?'Training':s==='weight'?'Weight':'Caffeine and sleep',topTools());
  h+=seg('body',[['food','Food'],['train','Train'],['weight','Weight'],['rhythm','Rhythm']]);
  return h+(s==='train'?trainView():s==='weight'?weightView():s==='rhythm'?rhythmView():foodView())};

/* ---- ui/45-train.js ---- */
/* Life (new shell) · Body: training (templates, live workout, exercise history, recovery, injuries) and weight (trend, goal, cut scorecard) */
'use strict';
function recentF(){const seen=new Set(),out=[];for(const e of of('food').sort((a,b)=>(b.created||0)-(a.created||0))){const k=(e.title||'').toLowerCase();if(!k||seen.has(k)||e.src==='mf')continue;seen.add(k);
  out.push(e.per100?{name:e.title,per100:e.per100,grams:num(e.grams)||100,src:'Recent',fid:e.fid,mic:e.mic}:{name:e.title,k:num(e.kcal),p:num(e.protein),f:num(e.fat),c:num(e.carbs),src:'Recent'});if(out.length>=14)break}return out}
recentFoods=recentF;

/* ---------- training ---------- */
let WKS=LS.get('lifeNext.wk',null);                          /* a workout in progress survives a reload */
const wkKeep=()=>LS.set('lifeNext.wk',WKS);
function trainView(){const rc=recovery(),g=jGym(),J=JRN(),wo=of('workout').sort(byDateDesc).slice(0,12),T=tpls(),inj=of('injury').filter(e=>e.status!=='Healed');
  let h=`<section class="hero ${rc.tone==='go'?'':rc.tone==='rest'?'sun':'calm'}"><span class="mark" aria-hidden="true"></span><div class="eyebrow">${rc.tone==='rest'?'Recovery':'Today'}</div><h2>${esc(rc.verdict.split(' — ')[0])}</h2><p>${esc(rc.verdict.split(' — ')[1]||(rc.R?`Readiness ${rc.R.score}/100.`:'Based on what you trained in the last six days.'))}</p>
    <div class="acts"><button class="btn sm" data-act="wk.start">${ic('play','sm')}${WKS?'Resume workout':'Start workout'}</button><button class="btn sm ghost" data-act="add" data-type="workout" data-quick="1">Quick log</button></div></section>`;
  h+=`<div class="tiles t3" style="margin-top:8px"><div class="tile stat"><b class="num">${g.now}<small>/${J.gymDays}</small></b><span>this week</span></div><div class="tile stat"><b class="num">${g.streak}</b><span>weeks on target</span></div><div class="tile stat"><b class="num">${of('workout').filter(e=>e.date&&dayDiff(e.date)>-30).length}</b><span>last 30 days</span></div></div>`;
  h+=sec('Muscle recovery',`<div class="panel recov">${rc.groups.map(x=>`<div class="gauge"><div class="gl"><span>${esc(x.label)}</span><b>${x.pct>=.95?'Ready':Math.round(x.pct*100)+'%'}</b></div>${meter(x.pct,x.pct>=.95?'var(--green)':x.pct>=.7?'var(--sun)':'var(--d-caf)')}</div>`).join('')}</div>`);
  h+=sec('Templates',T.length?`<ul class="rows">${T.map(t=>`<li class="row">${glyph('workout')}<button class="main" data-act="wk.start" data-tpl="${esc(t.id)}"><span class="rt">${esc(t.name)}</span><span class="rs">${esc(t.ex.map(x=>x.name).slice(0,4).join(', '))}</span></button><button class="ib" data-act="tpl.del" data-id="${esc(t.id)}" aria-label="Delete template ${esc(t.name)}">${ic('trash','sm')}</button></li>`).join('')}</ul>`:`<p class="small muted">Finish a workout and choose "Save as template" to reuse it.</p>`);
  h+=sec('Recent',wo.length?eList(wo):empty('No workouts yet','Start one above. Each set you log builds your exercise history and personal bests.'),`<button class="link" data-act="ex.progress">Progress</button>`);
  h+=sec('Injuries',inj.length?eList(inj):`<p class="small muted">None active.</p>`,`<button class="link" data-act="add" data-type="injury">${ic('plus','sm')}Log</button>`);
  return h}
ACT['tpl.del']=b=>{const a=tpls(),i=a.findIndex(x=>x.id===b.dataset.id);if(i<0)return;const t=a[i];a.splice(i,1);commit();say('Template deleted',()=>{tpls().splice(i,0,t);commit()})};
function wkNew(tplId,entryId){const e=entryId?find(entryId):null,t=tplId?tpls().find(x=>x.id===tplId):null;
  if(e)return{id:e.id,title:e.title||'Workout',date:e.date||today(),minutes:e.minutes||'',notes:e.notes||'',ex:JSON.parse(JSON.stringify(e.ex||[])).map(x=>({name:x.name,sets:(x.sets||[]).map(s=>({r:s.r,w:s.w,done:true}))}))};
  return{id:null,title:t?t.name:'Workout',date:today(),minutes:'',notes:'',started:Date.now(),ex:(t?t.ex:[]).map(x=>{const ls=lastSets(x.name);return{name:x.name,sets:Array.from({length:Math.max(1,num(x.sets)||3)},(_,i)=>({r:x.reps||'',w:ls&&ls[Math.min(i,ls.length-1)]?ls[Math.min(i,ls.length-1)].w:(x.weight||''),done:false}))}})}}
function wkBody(){const W=WKS;return`<div class="grid2"><label class="fld"><span>Name</span><input data-wk="title" value="${esc(W.title)}"></label><label class="fld"><span>Date</span><input type="date" data-wk="date" value="${esc(W.date)}"></label></div>
  ${W.ex.map((x,xi)=>{const ls=lastSets(x.name);return`<div class="panel wkx"><div class="sec-h"><h2>${esc(x.name)}</h2><button class="ib" data-act="wk.xdel" data-x="${xi}" aria-label="Remove ${esc(x.name)}">${ic('trash','sm')}</button></div>${ls?`<p class="small" style="margin:-4px 0 8px">Last time: ${ls.map(s=>`${s.w||0}×${s.r}`).join(', ')}</p>`:''}
    ${x.sets.map((s,si)=>`<div class="setrow"><span class="num">${si+1}</span><input type="number" inputmode="decimal" step="any" placeholder="lb" value="${esc(s.w)}" data-wkset="${xi}.${si}.w" aria-label="Set ${si+1} weight"><span>×</span><input type="number" inputmode="numeric" placeholder="reps" value="${esc(s.r)}" data-wkset="${xi}.${si}.r" aria-label="Set ${si+1} reps"><button class="chk${s.done?' on':''}" data-act="wk.sdone" data-x="${xi}" data-s="${si}" aria-label="Set ${si+1} done"><i><svg viewBox="0 0 16 16"><path d="M3.5 8.500l3 3 6-7"/></svg></i></button></div>`).join('')}
    <div class="btnrow"><button class="btn sm soft" data-act="wk.sadd" data-x="${xi}">${ic('plus','sm')}Set</button>${x.sets.length>1?`<button class="btn sm sec" data-act="wk.srem" data-x="${xi}">Remove last</button>`:''}</div></div>`}).join('')}
  <button class="btn sec wide" data-act="ex.pick">${ic('plus')}Add exercise</button>
  <div class="grid2" style="margin-top:16px"><label class="fld"><span>Minutes${W.started?' (auto if blank)':''}</span><input type="number" inputmode="numeric" data-wk="minutes" value="${esc(W.minutes)}"></label><label class="fld"><span>Notes</span><input data-wk="notes" value="${esc(W.notes)}"></label></div>
  <button class="btn sec wide" data-act="wk.tpl">Save as template</button>`}
function wkRe(){wkKeep();const s=topSheet();if(s&&s.dataset.sheet==='wk')setSheet(wkBody())}
function wkOpen(){const s=sheet({title:WKS.id?'Edit workout':'Workout',full:true,id:'wk',body:wkBody(),foot:`${WKS.id?'':`<button class="btn danger" style="flex:0 0 auto" data-act="wk.discard" aria-label="Discard workout">${ic('trash')}</button>`}<button class="btn" data-act="wk.finish">${WKS.id?'Save':'Finish workout'}</button>`});
  s.addEventListener('input',e=>{const t=e.target;if(t.dataset.wk){WKS[t.dataset.wk]=t.value;wkKeep()}else if(t.dataset.wkset){const[x,si,k]=t.dataset.wkset.split('.');WKS.ex[+x].sets[+si][k]=t.value;wkKeep()}})}
ACT['wk.start']=b=>{closeAll();if(b&&b.dataset.tpl){WKS=wkNew(b.dataset.tpl)}else if(!WKS)WKS=wkNew();wkKeep();wkOpen()};
ACT['wk.edit']=b=>{closeAll();WKS=wkNew(null,b.dataset.id);wkOpen()};
ACT['wk.sdone']=b=>{const s=WKS.ex[+b.dataset.x].sets[+b.dataset.s];s.done=!s.done;b.classList.toggle('on',s.done);wkKeep();haptic()};
ACT['wk.sadd']=b=>{const x=WKS.ex[+b.dataset.x],l=x.sets[x.sets.length-1]||{r:'',w:''};x.sets.push({r:l.r,w:l.w,done:false});wkRe()};
ACT['wk.srem']=b=>{WKS.ex[+b.dataset.x].sets.pop();wkRe()};
ACT['wk.xdel']=b=>{const i=+b.dataset.x,x=WKS.ex[i];WKS.ex.splice(i,1);wkRe();say(`${x.name} removed`,()=>{WKS.ex.splice(i,0,x);wkRe()})};
ACT['wk.discard']=()=>{const old=WKS;WKS=null;wkKeep();closeTop();refresh();say('Workout discarded',()=>{WKS=old;wkKeep();refresh()})};
ACT['wk.tpl']=()=>{const ex=WKS.ex.filter(x=>x.name);if(!ex.length){say('Add an exercise first');return}const t={id:uid(),name:(WKS.title||'Workout').trim(),ex:ex.map(x=>({name:x.name,sets:x.sets.length,reps:x.sets[0]?x.sets[0].r:'',weight:x.sets[0]?x.sets[0].w:''}))};tpls().push(t);save();say('Saved as a template')};
ACT['wk.finish']=()=>{const W=WKS,ex=W.ex.filter(x=>x.name.trim());if(!ex.length&&!num(W.minutes)){say('Add an exercise or minutes first');return}
  const mins=num(W.minutes)||(W.started?Math.max(1,Math.round((Date.now()-W.started)/6e4)):'');
  const o={title:(W.title||'Workout').trim(),date:W.date||today(),minutes:mins,notes:(W.notes||'').trim(),ex:ex.map(x=>({name:x.name.trim(),sets:x.sets.filter(s=>num(s.r)>0||num(s.w)>0).map(s=>({r:num(s.r),w:num(s.w)}))}))};
  const prs=[],hist=exHistory();for(const x of o.ex){const h=hist[x.name.toLowerCase()],prev=h?Math.max(...h.pts.filter(p=>p.id!==W.id).map(p=>p.est),0):0,b=Math.max(0,...x.sets.map(s=>e1rm(s.w,s.r)));if(prev&&b>prev+.01)prs.push(x.name)}
  let id=W.id;if(id)Object.assign(find(id),o);else{id=uid();db.entries.push({id,type:'workout',created:Date.now(),...o})}
  WKS=null;wkKeep();closeTop();commit();haptic();say(prs.length?`New best: ${prs.slice(0,2).join(', ')}`:'Workout saved',W.id?null:()=>delEntry(id,true))};
/* exercise picker: your own history first, then the 870-exercise library from the classic app */
const EXQ={q:'',g:''};
function exList(){const q=EXQ.q.trim().toLowerCase(),mine=Object.values(exHistory()).map(h=>h.name);let lib=(EXDB||[]).filter(x=>(!EXQ.g||exGroupOf(x)===EXQ.g));
  let names=q?[...new Set([...mine.filter(n=>n.toLowerCase().includes(q)),...lib.filter(x=>x.name.toLowerCase().includes(q)).map(x=>x.name)])]:EXQ.g?lib.map(x=>x.name):[...new Set([...mine,...EXPOP])];
  names=names.slice(0,40);
  return`<ul class="rows tight">${q&&!names.some(n=>n.toLowerCase()===q)?`<li class="row"><button class="main" data-act="ex.add" data-n="${esc(cap1(EXQ.q.trim()))}"><span class="rt">Add "${esc(cap1(EXQ.q.trim()))}"</span><span class="rs">Your own exercise</span></button>${ic('plus','chev')}</li>`:''}${names.map(n=>{const ls=lastSets(n);return`<li class="row"><button class="main" data-act="ex.add" data-n="${esc(n)}"><span class="rt">${esc(n)}</span>${ls?`<span class="rs">Last: ${ls.map(s=>`${s.w||0}×${s.r}`).join(', ')}</span>`:''}</button>${ic('plus','chev')}</li>`}).join('')}</ul>`}
ACT['ex.pick']=()=>{EXQ.q='';EXQ.g='';loadExDB().then(()=>{const l=qs('#exL');if(l)l.innerHTML=exList()}).catch(()=>{});
  const s=sheet({title:'Add exercise',full:true,id:'ex',body:`<div class="srch">${ic('search')}<input id="exQ" type="search" placeholder="Search exercises" autocomplete="off" aria-label="Search exercises"></div><div class="chips" style="margin:10px -20px 12px;padding:0 20px">${EXGROUPS.map(([k,l])=>`<button class="chip" data-act="ex.g" data-g="${k}" aria-pressed="${k===EXQ.g}">${l}</button>`).join('')}</div><div id="exL">${exList()}</div>`});
  qs('#exQ',s).addEventListener('input',e=>{EXQ.q=e.target.value;qs('#exL').innerHTML=exList()})};
ACT['ex.g']=b=>{EXQ.g=b.dataset.g;qsa('[data-act="ex.g"]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.g===EXQ.g));qs('#exL').innerHTML=exList()};
ACT['ex.add']=b=>{const n=b.dataset.n,ls=lastSets(n);WKS.ex.push({name:n,sets:(ls||[{r:'',w:''},{r:'',w:''},{r:'',w:''}]).map(s=>({r:s.r,w:s.w,done:false}))});closeTop();wkRe()};
ACT['ex.progress']=()=>{const H=Object.values(exHistory()).sort((a,b)=>b.pts.length-a.pts.length);
  sheet({title:'Exercise progress',full:true,body:H.length?H.slice(0,30).map(h=>{const best=Math.max(...h.pts.map(p=>p.est)),last=h.pts[h.pts.length-1];return`<div class="panel" style="margin-bottom:8px"><div class="in-main"><div class="stat"><b class="num">${Math.round(best)}<small>lb est. 1-rep max</small></b><span>${esc(h.name)} · ${plural(h.pts.length,'session')}</span></div><span class="tag${last.est>=best-.01&&h.pts.length>1?' green':''}">${last.est>=best-.01&&h.pts.length>1?'Best':esc(fmtDate(last.date))}</span></div>${h.pts.length>1?lineChart(h.pts.map((p,i)=>({x:i,y:p.est})),{h:70,c:'var(--d-body)'}):''}</div>`}).join(''):empty('No history yet','Log sets with weight and reps and each exercise gets a strength trend here.')})};

/* ---------- injuries: page with a daily pain log ---------- */
PAGES.injury=id=>{const e=find(id);if(!e)return pageTop('Injury','','',true)+empty('Not found','This entry was deleted.');const L=injLogs(e.id),cur=L.length?num(L[0].pain):num(e.pain);
  let h=pageTop(esc(e.title||'Injury'),'Injury',`<button class="ib solid" data-act="e.edit" data-id="${esc(e.id)}" aria-label="Edit">${ic('edit')}</button>`,true);
  h+=`<div class="panel"><div class="in-main"><div class="stat big"><b class="num">${cur}<small>/10 pain</small></b><span>${esc(e.status||'Active')}${e.date?' · since '+esc(fmtDate(e.date)):''}</span></div>${ring(cur/10,64,8,'',cur>=6?'var(--red)':cur>=3?'var(--sun)':'var(--green)')}</div>${L.length>1?lineChart(L.slice().reverse().map((x,i)=>({x:i,y:num(x.pain)})),{h:70,c:'var(--d-caf)',ymin:0,ymax:10}):''}</div>`;
  h+=`<form class="panel" data-form="inj.log" data-id="${esc(e.id)}" style="margin-top:8px"><div class="sec-h"><h2>Log today</h2></div><label class="fld"><span>Pain 0 to 10</span><input name="pain" type="range" min="0" max="10" step="1" value="${cur}" style="padding:0"></label><label class="fld"><span>Notes, medication</span><input name="notes" placeholder="e.g. ibuprofen 400 mg, iced 15 min" autocomplete="off"></label><button class="btn wide">Save log</button></form>`;
  if(e.notes)h+=sec('Notes',`<div class="panel"><p style="white-space:pre-wrap;font-size:15px">${esc(e.notes)}</p></div>`);
  h+=sec('History',L.length?`<ul class="rows tight">${L.slice(0,40).map(x=>`<li class="row"><span class="main"><span class="rt">${num(x.pain)}/10${x.notes?' · '+esc(x.notes):''}</span><span class="rs">${esc(fmtLong(x.at.slice(0,10)))} ${esc(fmtT(x.at.slice(11,16)))}${(x.meds||[]).length?' · '+esc(x.meds.map(m=>m.name+(m.dose?' '+m.dose:'')).join(', ')):''}</span></span><button class="ib" data-act="inj.del" data-id="${esc(x.id)}" aria-label="Delete log">${ic('trash','sm')}</button></li>`).join('')}</ul>`:`<p class="small muted">No logs yet.</p>`);
  return h};
ACT['e.edit']=b=>openForm(null,b.dataset.id);
ACT['form:inj.log']=f=>{const d=new Date(),o={id:uid(),inj:f.dataset.id,at:`${today()}T${pad(d.getHours())}:${pad(d.getMinutes())}`,pain:num(f.pain.value),notes:(f.notes.value||'').trim(),meds:[]};injlog().push(o);const e=find(f.dataset.id);if(e)e.pain=o.pain;commit();say('Logged',()=>{db.injlog=injlog().filter(x=>x.id!==o.id);commit()})};
ACT['inj.del']=b=>{const a=injlog(),i=a.findIndex(x=>x.id===b.dataset.id);if(i<0)return;const o=a[i];a.splice(i,1);commit();say('Log deleted',()=>{injlog().push(o);commit()})};

/* ---------- weight ---------- */
function weightView(){const ws=weights(),tr=trendSeries(ws),last=tr[tr.length-1],rate=tr.length?trendRate(tr):null,J=JRN(),S=db.settings,goal=num(S.goalWeight)||jGoal(),start=num(J.startW)||(tr[0]?tr[0].t:0);
  if(!ws.length)return empty('No weigh-ins yet','Log your weight most mornings. Life smooths the daily noise into a trend and estimates how many calories you burn.',`<button class="btn sm" data-act="add" data-type="weight">Log weight</button>`);
  const p=start&&goal&&start!==goal?clamp((start-last.t)/(start-goal),0,1):0,toGo=last?last.t-goal:0,eta=rate&&Math.sign(rate)===-Math.sign(toGo)&&Math.abs(rate)>.05?Math.ceil(Math.abs(toGo/rate)):null;
  const cut=tr.slice(-90),t0=new Date(cut[0].date+'T00:00').getTime();
  let h=`<div class="panel"><div class="in-main"><div class="stat big"><b class="num">${last.t.toFixed(1)}<small>lb trend</small></b><span>Scale said ${num(ws[ws.length-1].value).toFixed(1)} on ${esc(fmtDate(ws[ws.length-1].date))}${rate!=null?` · ${rate>0?'+':''}${rate.toFixed(2)} lb/wk`:''}</span></div><button class="btn sm" data-act="add" data-type="weight">${ic('plus','sm')}Log</button></div>
    ${cut.length>1?lineChart(cut.map(x=>({x:(new Date(x.date+'T00:00').getTime()-t0)/864e5,y:x.t})),{h:130,c:'var(--d-body)',marks:goal?[{y:goal,c:'var(--sun)'}]:[],ymin:Math.min(goal||1e9,...cut.map(x=>x.t))-1,ymax:Math.max(...cut.map(x=>x.t))+1}):''}
    ${goal?`<div style="margin-top:12px">${gauge(`${start?start.toFixed(0)+' → ':''}${goal.toFixed(0)} lb goal`,`${Math.round(p*100)}%`,p,'var(--sun)')}<p class="small" style="margin-top:8px">${Math.abs(toGo)<.5?'You are at your goal.':`${Math.abs(toGo).toFixed(1)} lb to go${eta?` · about ${eta} week${eta===1?'':'s'} at this pace`:rate!=null?' · the trend is flat or moving away right now':''}.`}</p></div>`:`<p class="small" style="margin-top:8px">Set a goal weight in Daily targets to see progress.</p>`}</div>`;
  /* cut scorecard: last 28 days, one square per day, darker = more targets hit */
  const days=[];for(let i=27;i>=0;i--){const d=addDays(-i);days.push({d,s:jScore(jDay(d))})}
  h+=sec('Last 4 weeks',`<div class="panel"><div class="px">${days.map(x=>`<i class="s${x.s}" title="${esc(fmtDate(x.d))}"></i>`).join('')}</div><p class="small" style="margin-top:8px">Each square is a day: calories near target, protein, steps and training. Darker means more of them hit. ${days.filter(x=>x.s>=3).length} strong days.</p></div>`);
  const W=jWaist().slice().sort((a,b)=>a.date.localeCompare(b.date)),wl=W[W.length-1];
  h+=sec('Waist',`<form class="panel btnrow" data-form="waist" style="align-items:center"><div class="stat" style="flex:2"><b class="num">${wl?num(wl.in).toFixed(1):'—'}<small>in</small></b><span>${wl?esc(fmtDate(wl.date))+(W.length>1?` · ${(num(wl.in)-num(W[0].in)>0?'+':'')}${(num(wl.in)-num(W[0].in)).toFixed(1)} since ${esc(fmtDate(W[0].date))}`:''):'Not measured yet'}</span></div><input class="inp" name="v" type="number" inputmode="decimal" step="any" placeholder="in" style="flex:1" aria-label="Waist in inches"><button class="btn" style="flex:0 0 auto">Save</button></form>`);
  h+=sec('Weigh-ins',eList(ws.slice().reverse().slice(0,30),{lead:'',sub:''}));
  return h}
ACT['form:waist']=f=>{const v=num(f.v.value);if(!(v>10&&v<80)){f.v.focus();return}const L=jWaist(),ex=L.find(x=>x.date===today());if(ex)ex.in=v;else L.push({id:uid(),date:today(),in:v});commit();say(`Waist ${v.toFixed(1)} in saved`)};

/* ---- ui/50-life.js ---- */
/* Life (new shell) · Life hub and its pages: school, work, money, notes, trips, focus, review, campus */
'use strict';
const hubRow=(icon,c,title,sub,page,val='')=>`<li class="row">${glyph(icon,c)}<button class="main" data-act="nav.push" data-page="${page}"><span class="rt">${title}</span><span class="rs">${sub}</span></button>${val?`<span class="meta">${val}</span>`:''}${ic('chev','chev')}</li>`;
PAGES.life=()=>{const gp=gpaProj(),mk=monthKey(today()),ms=monthSpend(mk),dc=dueCards().length,jobs=of('job'),tr=of('trip').filter(t=>t.date&&dayDiff(t.end||t.date)>=0).sort((a,b)=>a.date.localeCompare(b.date))[0],fm=of('focus').filter(e=>e.date===today()).reduce((s,e)=>s+num(e.minutes),0),pr=of('project').filter(p=>(p.status||'Active')!=='Done');
  let h=pageTop('Life','Everything else, by area',topTools());
  h+=sec('School',`<ul class="rows">${hubRow('class','var(--d-plan)','Classes and meetings',`${plural(of('class').length,'class')} · ${plural(of('meeting').length,'meeting')}`,'classes')}${hubRow('grades','var(--d-plan)','Grades',gp.term!=null?`Term GPA from ${plural(gp.rows.length,'class')}`:'Add scores to see your GPA','grades',gp.term!=null?gp.term.toFixed(2):'')}${hubRow('cards','var(--d-mind)','Flashcards',dc?'Spaced repetition, due now':`${plural(CARDS().length,'card')}`,'cards',dc?dc+' due':'')}${hubRow('focus','var(--d-mind)','Focus timer',FOCUS()?'Running now':'Pomodoro or a single block','focus',fm?fmtDurS(fm):'')}</ul>`);
  h+=sec('Work',`<ul class="rows">${hubRow('project','var(--d-mind)','Projects',pr.length?pr.slice(0,2).map(p=>esc(p.title)).join(' · '):'Steps, linked tasks, next action','projects',pr.length||'')}${hubRow('job','var(--d-money)','Job search',jobs.length?`${jobs.filter(j=>j.stage==='Interview'||j.stage==='Assessment').length} in interviews · ${followUps(7).length} follow-ups`:'Track applications and contacts','jobs',jobs.length||'')}</ul>`);
  h+=sec('Money and travel',`<ul class="rows">${hubRow('money','var(--d-money)','Spending',new Date().toLocaleDateString(undefined,{month:'long'})+' so far','money',money(Math.round(ms.tot)))}${hubRow('trip','var(--teal)','Trips',tr?esc(tr.title)+(tr.date?' · '+esc(fmtDate(tr.date)):''):'Packing lists and itineraries','trips',tr&&dayDiff(tr.date)>0?`in ${dayDiff(tr.date)}d`:'')}</ul>`);
  h+=sec('Notes',`<ul class="rows">${hubRow('idea','var(--d-mind)','Ideas, notes and scrap',`${of('idea').length} ideas · ${of('note').length} notes · ${of('scrap').length} scraps`,'notes')}<li class="row">${glyph('notebook','var(--d-mind)')}<button class="main" data-act="notebooks.open"><span class="rt">Notebooks</span><span class="rs">Handwriting, typed pages and PDFs</span></button>${ic('chev','chev')}</li></ul>`);
  h+=sec('Look back, look around',`<ul class="rows">${hubRow('review','var(--green)','Week review','What got done, what moves to next week','review')}${hubRow('spark','var(--d-money)','Insights','Patterns across sleep, focus, food and spending','insights')}${hubRow('bus','var(--teal)','Campus','Bus stops, leave-by alerts, how busy places are','bus')}${hubRow('timeline','var(--d-plan)','Timeline','Any day, everything in order','timeline')}</ul>`);
  h+=sec('App',`<ul class="rows">${hubRow('gear','','Settings','Look, targets, sync, backup, passcode','settings')}<li class="row">${glyph('mic','var(--d-caf)')}<button class="main" data-act="jarvis.open"><span class="rt">JARVIS</span><span class="rs">Send a command to your laptop assistant</span></button>${ic('chev','chev')}</li></ul>`);
  return h};
ACT['notebooks.open']=async()=>{say('Opening notebooks…');try{const N=await loadNotes();N.open()}catch(e){say('Notebooks need one online open first')}};

/* ---------- classes & meetings ---------- */
PAGES.classes=()=>{const cl=of('class').sort((a,b)=>(a.start||'').localeCompare(b.start||'')),mt=of('meeting').sort((a,b)=>(nextOcc(b)||'')<(nextOcc(a)||'')?1:-1);
  return pageTop('Classes and meetings','School','',true)+sec('Classes',cl.length?eList(cl):empty('No classes yet','Add each class once with its days and times. It then repeats on your Plan and Today.'),`<button class="link" data-act="add" data-type="class">${ic('plus','sm')}Class</button>`)
    +sec('Meetings',mt.length?eList(mt):`<p class="small muted">None yet.</p>`,`<button class="link" data-act="add" data-type="meeting">${ic('plus','sm')}Meeting</button>`)+externalCals()};
function externalCals(){const c=SYNC.cals||[];if(!syncOn())return'';return sec('Connected calendars',c.length?`<ul class="rows tight">${c.map(x=>`<li class="row"><span class="bar" style="--c:${esc(x.color||'var(--teal)')}"></span><span class="main"><span class="rt">${esc(x.name||x.id)}</span><span class="rs">${CALC.at?'Updated '+ago(CALC.at):'Not loaded yet'}</span></span></li>`).join('')}</ul>`:`<p class="small muted">No calendars connected. Add calendar links from the classic app's Connections screen; they then show up here.</p>`,`<button class="link" data-act="cal.refresh">${ic('refresh','sm')}Refresh</button>`)}
ACT['cal.refresh']=async()=>{await loadExt(true);refresh();say(CALC.err&&CALC.err.length?'Some calendars did not load':'Calendars updated')};

/* ---------- grades ---------- */
PAGES.grades=()=>{const P2=gpaProj(),cls=gradeClasses(),ex=examsAhead(30);
  let h=pageTop('Grades','School','',true);
  h+=`<div class="panel"><div class="in-main"><div class="stat big"><b class="num">${P2.term!=null?P2.term.toFixed(2):'—'}</b><span>term GPA${P2.cum!=null?` · cumulative would be ${P2.cum.toFixed(2)}`:''}</span></div><button class="btn sm sec" data-act="gpa.set">GPA so far</button></div><p class="small" style="margin-top:8px">${P2.term!=null?`From graded work in ${plural(P2.rows.length,'class')} (${P2.cr} credits). Ungraded and future work is left out.`:'Add scores to a class to see where you stand.'}</p></div>`;
  if(ex.length)h+=sec('Exams ahead',`<ul class="rows">${ex.map(x=>`<li class="row">${ring(1-dayDiff(x.date)/30,44,5,`<span style="font-size:13px">${dayDiff(x.date)}d</span>`,dayDiff(x.date)<=3?'var(--red)':'var(--blue)')}<span class="main"><span class="rt">${esc(x.name)}</span><span class="rs">${esc(x.cls.title)} · ${esc(fmtLong(x.date))}</span></span><button class="btn sm soft" data-act="study.plan" data-c="${esc(x.cls.id)}" data-i="${esc(x.id)}">Plan</button></li>`).join('')}</ul>`);
  h+=sec('Classes',cls.length?`<ul class="rows">${cls.map(c=>{const g=G()[c.id],r=g?gradeCalc(g):null,L=r&&r.cur!=null?letterFor(g,r.cur):null;return`<li class="row">${ring(r&&r.cur!=null?r.cur/100:0,48,6,L?L[0]:'–','var(--d-plan)')}<button class="main" data-act="nav.push" data-page="gclass" data-arg="${esc(c.id)}"><span class="rt">${esc(c.title)}</span><span class="rs">${r&&r.cur!=null?r.cur.toFixed(1)+'% so far':'No scores yet'}${r&&r.need!=null?` · need ${Math.max(0,r.need).toFixed(0)}% on the final for ${esc(g.target)}`:''}</span></button>${ic('chev','chev')}</li>`}).join('')}</ul>`:empty('No classes yet','Add your classes first, then open one to enter categories and scores.',`<button class="btn sm soft" data-act="add" data-type="class">Add a class</button>`));
  return h};
ACT['grades.open']=b=>{closeAll();open('life','gclass',b.dataset.id)};
ACT['gpa.set']=()=>{const s=db.settings.gpa||{};sheet({title:'GPA so far',body:`<p class="small" style="margin-bottom:12px">Used to project your cumulative GPA after this term.</p><form id="gpaF" class="grid2"><label class="fld"><span>Cumulative GPA</span><input name="cum" type="number" step="0.01" inputmode="decimal" value="${esc(s.cum||'')}"></label><label class="fld"><span>Credits earned</span><input name="credits" type="number" inputmode="numeric" value="${esc(s.credits||'')}"></label></form>`,foot:`<button class="btn" data-act="gpa.save">Save</button>`})};
ACT['gpa.save']=()=>{const f=qs('#gpaF');db.settings.gpa={cum:num(f.cum.value),credits:num(f.credits.value)};closeTop();commit()};
PAGES.gclass=cid=>{const c=find(cid);if(!c)return pageTop('Grades','','',true)+empty('Class not found','It may have been deleted.');const g=gOf(cid),r=gradeCalc(g),SC=(Array.isArray(g.scale)&&g.scale.length)?g.scale:LETTERS,L=r.cur!=null?letterFor(g,r.cur):null,wsum=g.cats.reduce((s,x)=>s+num(x.w),0);
  const catN=i=>(g.cats.find(x=>x.id===i.cat)||{}).name||'';
  let h=pageTop(esc(c.title),'Grades','',true);
  h+=`<div class="panel"><div class="in-main"><div class="stat big"><b class="num">${r.cur!=null?r.cur.toFixed(1):'—'}<small>%${L?' · '+L[0]:''}</small></b><span>graded work only</span></div><div class="grid2" style="width:170px;gap:8px"><label class="fld" style="margin:0"><span>Credits</span><input type="number" inputmode="numeric" value="${esc(g.credits)}" data-g="credits" data-cid="${esc(cid)}"></label><label class="fld" style="margin:0"><span>Target</span><select data-g="target" data-cid="${esc(cid)}">${SC.map(l=>`<option${l[0]===g.target?' selected':''}>${l[0]}</option>`).join('')}</select></label></div></div>
    ${r.need!=null?`<p class="small" style="margin-top:8px">For ${esc(g.target)} (${r.tgt}%) you need <b>${Math.max(0,r.need).toFixed(1)}%</b> on the final${r.need>100?', which is above 100: the target is out of reach':''}.</p>`:''}</div>`;
  h+=sec(`Categories · weights add to ${wsum}`,`<div class="panel">${r.cats.map(x=>`<div class="gcat"><input value="${esc(x.name)}" data-gc="name" data-id="${esc(x.id)}" data-cid="${esc(cid)}" aria-label="Category name"><input type="number" inputmode="decimal" value="${esc(x.w)}" data-gc="w" data-id="${esc(x.id)}" data-cid="${esc(cid)}" aria-label="Weight percent"><span class="num">${x.pct!=null?x.pct.toFixed(0)+'%':'—'}</span><button class="chip" data-act="g.final" data-cid="${esc(cid)}" data-id="${esc(x.id)}" aria-pressed="${!!x.final}">Final</button><button class="ib" data-act="g.cdel" data-cid="${esc(cid)}" data-id="${esc(x.id)}" aria-label="Delete category ${esc(x.name)}">${ic('trash','sm')}</button></div>`).join('')}<button class="btn sm soft" data-act="g.cadd" data-cid="${esc(cid)}">${ic('plus','sm')}Category</button></div>`);
  h+=sec('Add a score or exam',`<form class="panel" data-form="g.add" data-cid="${esc(cid)}"><div class="grid2"><label class="fld"><span>Name</span><input name="name" placeholder="Exam 2" required autocomplete="off"></label><label class="fld"><span>Category</span><select name="cat">${g.cats.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select></label></div><div class="grid3"><label class="fld"><span>Score</span><input name="score" type="number" inputmode="decimal" step="any" placeholder="blank = upcoming"></label><label class="fld"><span>Out of</span><input name="max" type="number" inputmode="decimal" step="any" value="100"></label><label class="fld"><span>Date</span><input name="date" type="date"></label></div><div class="btnrow" style="align-items:center"><label style="display:flex;align-items:center;gap:8px;min-height:44px;flex:1"><input type="checkbox" name="exam" style="width:22px;height:22px">Exam</label><button class="btn">Add</button></div></form>`);
  const up=g.items.filter(i=>!gCounted(i)&&!i.ex&&!i.wait&&(!i.date||dayDiff(i.date)>=0)).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')),done=g.items.filter(gCounted).sort((a,b)=>(b.date||'').localeCompare(a.date||'')),wait=g.items.filter(i=>!gCounted(i)&&(i.ex||i.wait||(i.date&&dayDiff(i.date)<0)));
  const row=(i,right)=>`<li class="row"><button class="main" data-act="g.item" data-cid="${esc(cid)}" data-id="${esc(i.id)}"><span class="rt">${esc(i.name)}</span><span class="rs">${esc([catN(i),i.date?fmtDate(i.date):'',i.exam?'exam':''].filter(Boolean).join(' · '))}</span></button><span class="meta">${right}</span></li>`;
  if(up.length)h+=sec('Coming up · not counted',`<ul class="rows tight">${up.map(i=>row(i,i.date?(dayDiff(i.date)===0?'today':`in ${dayDiff(i.date)}d`):'')).join('')}</ul>`);
  if(done.length)h+=sec('Graded',`<ul class="rows tight">${done.map(i=>row(i,`${i.score}/${i.max} · ${(num(i.score)/num(i.max)*100).toFixed(0)}%`)).join('')}</ul>`);
  if(wait.length)h+=sec('Not graded yet',`<ul class="rows tight">${wait.map(i=>row(i,i.ex?'excused':'—')).join('')}</ul>`);
  return h};
document.addEventListener('change',e=>{const t=e.target,d=t.dataset||{};if(d.g&&d.cid){const g=gOf(d.cid);g[d.g]=d.g==='credits'?num(t.value):t.value;commit()}else if(d.gc&&d.cid){const c=gOf(d.cid).cats.find(x=>x.id===d.id);if(c){c[d.gc]=d.gc==='w'?num(t.value):t.value;commit()}}});
ACT['g.cadd']=b=>{gOf(b.dataset.cid).cats.push({id:uid(),name:'Category',w:0});commit()};
ACT['g.cdel']=b=>{const g=gOf(b.dataset.cid);if(g.items.some(i=>i.cat===b.dataset.id)){say('Move or delete its scores first');return}g.cats=g.cats.filter(x=>x.id!==b.dataset.id);commit()};
ACT['g.final']=b=>{gOf(b.dataset.cid).cats.forEach(x=>x.final=x.id===b.dataset.id?!x.final:false);commit()};
ACT['form:g.add']=f=>{const fd=new FormData(f),g=gOf(f.dataset.cid);g.items.push({id:uid(),name:String(fd.get('name')).trim()||'Score',cat:fd.get('cat'),score:fd.get('score')===''?'':num(fd.get('score')),max:num(fd.get('max'))||100,date:fd.get('date')||'',exam:!!fd.get('exam')});commit();say('Added')};
ACT['g.item']=b=>{const g=gOf(b.dataset.cid),i=g.items.find(x=>x.id===b.dataset.id);if(!i)return;
  sheet({title:esc(i.name),body:`<form id="giF" data-cid="${esc(b.dataset.cid)}" data-id="${esc(i.id)}"><label class="fld"><span>Name</span><input name="name" value="${esc(i.name)}"></label><div class="grid3"><label class="fld"><span>Score</span><input name="score" type="number" inputmode="decimal" step="any" value="${esc(i.score)}"></label><label class="fld"><span>Out of</span><input name="max" type="number" inputmode="decimal" step="any" value="${esc(i.max)}"></label><label class="fld"><span>Date</span><input name="date" type="date" value="${esc(i.date||'')}"></label></div><label style="display:flex;align-items:center;gap:8px;min-height:44px"><input type="checkbox" name="ex" style="width:22px;height:22px"${i.ex?' checked':''}>Excused (never counts)</label></form>`,
    foot:`<button class="btn danger" style="flex:0 0 auto" data-act="g.idel" aria-label="Delete">${ic('trash')}</button><button class="btn" data-act="g.isave">Save</button>`})};
ACT['g.isave']=()=>{const f=qs('#giF'),g=gOf(f.dataset.cid),i=g.items.find(x=>x.id===f.dataset.id);i.name=f.name.value.trim()||i.name;i.score=f.score.value===''?'':num(f.score.value);i.max=num(f.max.value)||100;i.date=f.date.value;i.ex=f.ex.checked;closeTop();commit()};
ACT['g.idel']=()=>{const f=qs('#giF'),g=gOf(f.dataset.cid),k=g.items.findIndex(x=>x.id===f.dataset.id),it=g.items[k];g.items.splice(k,1);closeTop();commit();say('Score deleted',()=>{g.items.splice(k,0,it);commit()})};
ACT['study.plan']=b=>{const c=find(b.dataset.c),g=gOf(b.dataset.c),it=g.items.find(x=>x.id===b.dataset.i);if(!it)return;const n=dayDiff(it.date),plan=[];
  for(let k=Math.max(0,n-7);k<n;k++){const d=addDays(k),sl=freeSlots(d);if(sl.length){const[s,e]=sl[0];plan.push({date:d,start:hm(s),end:hm(e),title:`Study: ${it.name}`,project:c.title,due:it.date})}}
  ACT['study.plan'].plan=plan;sheet({title:'Study plan',body:`<p class="small" style="margin-bottom:12px">${esc(it.name)} · ${esc(c.title)} · ${esc(fmtLong(it.date))}</p>${plan.length?`<ul class="rows tight">${plan.map(p=>`<li class="row"><span class="when num" style="width:64px">${esc(wdOf(p.date))}<small>${esc(fmtDate(p.date))}</small></span><span class="main"><span class="rt">${esc(fmtT(p.start))} – ${esc(fmtT(p.end))}</span><span class="rs">50 minutes, clear of your classes and meetings</span></span></li>`).join('')}</ul>`:empty('No free slots found','Your days before this exam are full. Block time by hand from Plan.')}`,foot:plan.length?`<button class="btn" data-act="study.add">Add ${plural(plan.length,'block')} to my Plan</button>`:''})};
ACT['study.add']=()=>{const plan=ACT['study.plan'].plan||[],ids=plan.map(p=>addEntry({type:'task',title:p.title,project:p.project,due:p.due,block:{date:p.date,start:p.start,end:p.end}}));closeTop();refresh();say(`${plural(ids.length,'study block')} added`,()=>{db.entries=db.entries.filter(e=>!ids.includes(e.id));commit()})};

/* ---------- flashcards ---------- */
let STUDY=null;
PAGES.cards=()=>{const C=CARDS(),decks=[...new Set(C.map(c=>c.deck||'General'))],due=dueCards();
  let h=pageTop('Flashcards','School','',true);
  h+=`<section class="hero ${due.length?'':'calm'}"><span class="mark" aria-hidden="true"></span><div class="eyebrow">Spaced repetition</div><h2>${due.length?plural(due.length,'card')+' due':'Nothing due'}</h2><p>${C.length?`${plural(C.length,'card')} in ${plural(decks.length,'deck')}. Cards come back just before you would forget them.`:'Make a card for anything you need to recall on an exam.'}</p><div class="acts">${due.length?`<button class="btn sm" data-act="cards.study">${ic('play','sm')}Study now</button>`:''}<button class="btn sm ${due.length?'ghost':''}" data-act="card.new">${ic('plus','sm')}New card</button></div></section>`;
  h+=decks.length?sec('Decks',`<ul class="rows">${decks.map(d=>{const cs=C.filter(c=>(c.deck||'General')===d),dd=cs.filter(c=>(c.due||'')<=today()).length;return`<li class="row">${glyph('cards','var(--d-mind)')}<button class="main" data-act="cards.deck" data-d="${esc(d)}"><span class="rt">${esc(d)}</span><span class="rs">${plural(cs.length,'card')}</span></button>${dd?`<button class="btn sm soft" data-act="cards.study" data-d="${esc(d)}">${dd} due</button>`:''}</li>`}).join('')}</ul>`):'';
  return h};
ACT['card.new']=b=>{const c=b&&b.dataset.id?CARDS().find(x=>x.id===b.dataset.id):null,decks=[...new Set(CARDS().map(x=>x.deck||'General'))];
  sheet({title:c?'Edit card':'New card',body:`<form id="cardF" data-id="${c?esc(c.id):''}"><label class="fld"><span>Deck</span><input name="deck" list="deckL" value="${esc(c?c.deck:(b&&b.dataset.d)||decks[0]||'General')}" autocomplete="off"><datalist id="deckL">${decks.map(d=>`<option value="${esc(d)}">`).join('')}</datalist></label><label class="fld"><span>Front (question)</span><textarea name="front" rows="2">${esc(c?c.front:'')}</textarea></label><label class="fld"><span>Back (answer)</span><textarea name="back" rows="3">${esc(c?c.back:'')}</textarea></label></form>`,
    foot:`${c?`<button class="btn danger" style="flex:0 0 auto" data-act="card.del" data-id="${esc(c.id)}" aria-label="Delete card">${ic('trash')}</button>`:''}<button class="btn" data-act="card.save">${c?'Save':'Add card'}</button>`})};
ACT['card.save']=()=>{const f=qs('#cardF'),fr=f.front.value.trim(),bk=f.back.value.trim(),deck=f.deck.value.trim()||'General';if(!fr||!bk){say('A card needs a front and a back');return}
  const c=f.dataset.id?CARDS().find(x=>x.id===f.dataset.id):null;if(c)Object.assign(c,{deck,front:fr,back:bk});else CARDS().push({id:uid(),deck,front:fr,back:bk,img:'',ef:2.5,ivl:0,reps:0,due:today(),created:Date.now()});
  commit();if(c)closeTop();else{f.front.value='';f.back.value='';f.front.focus();say('Card added. Add another or close.')}};
ACT['card.del']=b=>{const a=CARDS(),i=a.findIndex(x=>x.id===b.dataset.id);if(i<0)return;const c=a[i];a.splice(i,1);closeAll();commit();say('Card deleted',()=>{CARDS().splice(i,0,c);commit()})};
ACT['cards.deck']=b=>{const d=b.dataset.d,cs=CARDS().filter(c=>(c.deck||'General')===d);sheet({title:esc(d),full:true,body:`<ul class="rows tight">${cs.map(c=>`<li class="row"><button class="main" data-act="card.new" data-id="${esc(c.id)}"><span class="rt">${esc(c.front)}</span><span class="rs">${esc(c.back).slice(0,80)}</span></button><span class="meta">${(c.due||'')<=today()?'due':esc(fmtDate(c.due))}</span></li>`).join('')}</ul>`,foot:`<button class="btn sec" data-act="card.new" data-d="${esc(d)}">${ic('plus')}Card</button>`})};
function studyBody(){const S=STUDY;if(!S.q.length)return`<div class="empty" style="margin-top:40px"><b>Session done</b><p>${plural(S.n,'card')} reviewed. They will come back when it is time.</p><button class="btn" data-act="sheet.close">Close</button></div>`;const c=S.q[0];
  return`<p class="eyebrow" style="text-align:center">${esc(c.deck||'General')} · ${S.q.length} left</p><div class="fcard"><p>${esc(c.front)}</p>${safeImgN(c.img)?`<img src="${c.img}" alt="">`:''}${S.show?`<hr><p>${esc(c.back)}</p>`:''}</div>${S.show?`<div class="grid4">${[[1,'Again'],[3,'Hard'],[4,'Good'],[5,'Easy']].map(([q,l])=>`<button class="btn ${q===1?'danger':q===4?'':'sec'}" style="flex-direction:column;gap:2px;padding:0 4px;min-height:58px" data-act="study.rate" data-q="${q}">${l}<small style="font-weight:500;opacity:.8">${ivlLabel(c,q)}</small></button>`).join('')}</div>`:`<button class="btn wide" data-act="study.show">Show answer</button>`}`}
const safeImgN=s=>/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(String(s||''))?s:'';
ACT['cards.study']=b=>{closeAll();const d=b&&b.dataset.d;STUDY={q:dueCards(d||undefined).slice(),show:false,n:0};if(!STUDY.q.length){say('No cards due');return}sheet({title:'Study',full:true,id:'study',body:studyBody(),onClose:()=>refresh()})};
ACT['study.show']=()=>{STUDY.show=true;setSheet(studyBody())};
ACT['study.rate']=b=>{const c=STUDY.q.shift(),q=+b.dataset.q;sm2(c,q);if(q<3)STUDY.q.push(c);STUDY.n++;STUDY.show=false;save();setSheet(studyBody())};

/* ---------- projects ---------- */
PAGES.projects=()=>{const ps=of('project'),act=ps.filter(p=>(p.status||'Active')!=='Done'),done=ps.filter(p=>p.status==='Done');
  const row=p=>{const s=projStats(p);return`<li class="row">${ring(s.pct,44,5,s.tot?Math.round(s.pct*100)+'':'–','var(--d-mind)')}<button class="main" data-act="nav.push" data-page="project" data-arg="${esc(p.id)}"><span class="rt">${esc(p.title)}</span><span class="rs">${esc([p.status||'Active',p.next?'Next: '+p.next:s.open?plural(s.open,'open task'):''].filter(Boolean).join(' · '))}</span></button>${ic('chev','chev')}</li>`};
  return pageTop('Projects','Work',`<button class="ib solid" data-act="add" data-type="project" aria-label="New project">${ic('plus')}</button>`,true)+(act.length?`<ul class="rows">${act.map(row).join('')}</ul>`:empty('No active projects','A project collects steps and tasks so you always know the next action.',`<button class="btn sm soft" data-act="add" data-type="project">New project</button>`))+(done.length?sec('Done',`<ul class="rows">${done.map(row).join('')}</ul>`):'')};
PAGES.project=id=>{const p=find(id);if(!p)return pageTop('Project','','',true)+empty('Not found','This project was deleted.');const s=projStats(p);
  let h=pageTop(esc(p.title),'Project · '+esc(p.status||'Active'),`<button class="ib solid" data-act="e.edit" data-id="${esc(id)}" aria-label="Edit project">${ic('edit')}</button>`,true);
  h+=`<div class="panel">${gauge(`${s.done} of ${s.tot} done`,Math.round(s.pct*100)+'%',s.pct,'var(--d-mind)')}${p.next?`<p class="small" style="margin-top:10px"><b>Next:</b> ${esc(p.next)}</p>`:''}${p.notes?`<p class="small" style="margin-top:6px;white-space:pre-wrap">${esc(p.notes)}</p>`:''}</div>`;
  h+=sec('Steps',`${(p.steps||[]).length?`<ul class="rows tight">${p.steps.map(st=>`<li class="row${st.done?' done':''}"><button class="chk${st.done?' on':''}" data-act="step.tog" data-p="${esc(id)}" data-id="${esc(st.id)}" aria-label="${st.done?'Mark not done':'Mark done'}: ${esc(st.t)}"><i><svg viewBox="0 0 16 16"><path d="M3.5 8.500l3 3 6-7"/></svg></i></button><span class="main"><span class="rt">${esc(st.t)}</span>${st.due?`<span class="rs">${esc(relDue(st.due))}</span>`:''}</span><button class="ib" data-act="step.del" data-p="${esc(id)}" data-id="${esc(st.id)}" aria-label="Delete step">${ic('trash','sm')}</button></li>`).join('')}</ul>`:''}<form class="qadd" data-form="step.add" data-p="${esc(id)}" style="margin-top:8px"><input class="inp" name="t" placeholder="Add a step: draft outline fri" autocomplete="off" aria-label="New step"><button class="btn" aria-label="Add step">${ic('plus')}</button></form>`);
  h+=sec('Tasks and reminders',s.it.length?eList(s.it.sort((a,b)=>(a.done?1:0)-(b.done?1:0)||byDue(a,b))):`<p class="small muted">Nothing linked yet.</p>`,`<button class="link" data-act="add" data-type="task" data-pre='${JSON.stringify({project:id})}'>${ic('plus','sm')}Task</button>`);
  return h};
ACT['step.tog']=b=>{const p=find(b.dataset.p),s=(p.steps||[]).find(x=>x.id===b.dataset.id);if(s){s.done=!s.done;commit();haptic()}};
ACT['step.del']=b=>{const p=find(b.dataset.p),i=p.steps.findIndex(x=>x.id===b.dataset.id),s=p.steps[i];p.steps.splice(i,1);commit();say('Step deleted',()=>{p.steps.splice(i,0,s);commit()})};
ACT['form:step.add']=f=>{const v=f.t.value.trim();if(!v)return;const p=find(f.dataset.p),w=parseWhen(v);(p.steps=p.steps||[]).push({id:uid(),t:cap(w.rest||v),due:w.date||'',done:false});f.t.value='';commit()};

/* ---------- jobs ---------- */
PAGES.jobs=()=>{const J=of('job'),fu=followUps(7);
  let h=pageTop('Job search','Work',`<button class="ib solid" data-act="add" data-type="job" aria-label="Add application">${ic('plus')}</button>`,true);
  if(!J.length)return h+empty('No applications yet','Track each company from Saved to Offer, keep contacts and follow-up dates, and never lose an interview time.',`<button class="btn sm soft" data-act="add" data-type="job">Add an application</button>`);
  h+=`<div class="pipe">${STAGES.map(s=>{const n=J.filter(j=>(j.stage||'Applied')===s).length;return`<div class="${n?'has':''}"><b class="num">${n}</b><span>${s}</span></div>`}).join('')}</div>`;
  if(fu.length)h+=sec('Follow up',`<ul class="rows">${fu.map(({p,j})=>`<li class="row">${glyph('people','var(--d-money)')}<button class="main" data-act="nav.push" data-page="job" data-arg="${esc(j.id)}"><span class="rt">${esc(p.name)}</span><span class="rs">${esc(j.title)}${p.role?' · '+esc(p.role):''}</span></button><span class="meta${dayDiff(p.follow)<0?' late':''}">${esc(relDue(p.follow))}</span></li>`).join('')}</ul>`);
  for(const s of STAGES){const a=J.filter(j=>(j.stage||'Applied')===s).sort((x,y)=>(y.date||'').localeCompare(x.date||''));if(a.length)h+=sec(`${s} · ${a.length}`,eList(a,{meta:['','']}))}
  return h};
PAGES.job=id=>{const j=find(id);if(!j)return pageTop('Application','','',true)+empty('Not found','This entry was deleted.');const cal=jobCal(j);
  let h=pageTop(esc(j.title),esc(j.role||'Application'),`<button class="ib solid" data-act="e.edit" data-id="${esc(id)}" aria-label="Edit">${ic('edit')}</button>`,true);
  h+=`<div class="chips" style="margin-bottom:12px">${STAGES.map(s=>`<button class="chip" data-act="job.stage" data-id="${esc(id)}" data-s="${s}" aria-pressed="${(j.stage||'Applied')===s}">${s}</button>`).join('')}</div>`;
  h+=`<ul class="rows tight">${j.date?`<li class="row"><span class="main"><span class="rs">Applied</span><span class="rt">${esc(fmtLong(j.date))}</span></span></li>`:''}${j.next?`<li class="row"><span class="main"><span class="rs">Next date</span><span class="rt">${esc(fmtLong(j.next))} · ${esc(relDue(j.next))}</span></span></li>`:''}${cal?`<li class="row"><span class="main"><span class="rs">On your calendar</span><span class="rt">${esc(cal.title)} · ${esc(fmtLong(cal.date))} ${esc(fmtT(cal.time))}</span></span></li>`:''}${j.link&&/^https:\/\//i.test(j.link)?`<li class="row"><a class="main" href="${esc(j.link)}" target="_blank" rel="noopener noreferrer"><span class="rs">Posting</span><span class="rt">Open link</span></a>${ic('ext','chev')}</li>`:''}</ul>`;
  if(j.notes)h+=sec('Notes',`<div class="panel"><p style="white-space:pre-wrap;font-size:15px">${esc(j.notes)}</p></div>`);
  h+=sec('People',`${(j.people||[]).length?`<ul class="rows tight">${j.people.map(p=>`<li class="row${p.done?' done':''}"><button class="chk${p.done?' on':''}" data-act="job.pdone" data-j="${esc(id)}" data-id="${esc(p.id)}" aria-label="Followed up with ${esc(p.name)}"><i><svg viewBox="0 0 16 16"><path d="M3.5 8.500l3 3 6-7"/></svg></i></button><span class="main"><span class="rt">${esc(p.name)}</span><span class="rs">${esc([p.role,p.how,p.follow?'follow up '+relDue(p.follow).toLowerCase():''].filter(Boolean).join(' · '))}</span></span><button class="ib" data-act="job.pdel" data-j="${esc(id)}" data-id="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">${ic('trash','sm')}</button></li>`).join('')}</ul>`:''}<form class="panel" data-form="job.person" data-j="${esc(id)}" style="margin-top:8px"><div class="grid2"><label class="fld"><span>Name</span><input name="name" required autocomplete="off"></label><label class="fld"><span>Role</span><input name="role" placeholder="Recruiter, alum" autocomplete="off"></label></div><div class="grid2"><label class="fld"><span>How you met</span><input name="how" autocomplete="off"></label><label class="fld"><span>Follow up on</span><input name="follow" type="date"></label></div><button class="btn sm wide soft">Add contact</button></form>`);
  return h};
ACT['job.stage']=b=>{const j=find(b.dataset.id),old=j.stage;j.stage=b.dataset.s;commit();say(`Moved to ${j.stage}`,()=>{j.stage=old;commit()})};
ACT['job.pdone']=b=>{const p=(find(b.dataset.j).people||[]).find(x=>x.id===b.dataset.id);if(p){p.done=!p.done;commit()}};
ACT['job.pdel']=b=>{const j=find(b.dataset.j),i=j.people.findIndex(x=>x.id===b.dataset.id),p=j.people[i];j.people.splice(i,1);commit();say('Contact removed',()=>{j.people.splice(i,0,p);commit()})};
ACT['form:job.person']=f=>{const fd=new FormData(f),j=find(f.dataset.j);(j.people=j.people||[]).push({id:uid(),name:String(fd.get('name')).trim(),role:fd.get('role')||'',how:fd.get('how')||'',follow:fd.get('follow')||'',done:false,met:today()});commit()};

/* ---------- money ---------- */
const CATS=MCATS.map(c=>c[0]);
PAGES.money=()=>{const mk=monthKey(today()),{tot,by}=monthSpend(mk),B=budgets(),btot=Object.values(B).reduce((s,v)=>s+num(v),0),dom=+today().slice(8),dim=new Date(+mk.slice(0,4),+mk.slice(5,7),0).getDate(),pace=tot/dom*dim;
  const wk=of('expense').filter(e=>e.date&&dayDiff(e.date)>-7&&dayDiff(e.date)<=0).reduce((s,e)=>s+num(e.amount),0);
  let h=pageTop('Spending',new Date().toLocaleDateString(undefined,{month:'long',year:'numeric'}),`<button class="ib solid" data-act="money.csv" aria-label="Import a bank CSV">${ic('upload')}</button>`,true);
  h+=`<div class="panel"><div class="in-main"><div class="stat big"><b class="num">${money(Math.round(tot))}</b><span>${btot?`of ${money(btot)} budget · `:''}on pace for ${money(Math.round(pace))}</span></div><button class="btn sm sec" data-act="money.bud">Budgets</button></div>${btot?meter(tot/btot,tot>btot?'var(--red)':'var(--d-money)',tot>btot):''}<div class="tiles t3 flat" style="margin-top:12px"><div class="stat"><b class="num">${money(Math.round(wk))}</b><span>last 7 days</span></div><div class="stat"><b class="num">${money(Math.round(tot/dom))}</b><span>per day</span></div><div class="stat"><b class="num">${btot?money(Math.round(btot-tot)):'—'}</b><span>left</span></div></div></div>`;
  h+=sec('Quick log',`<form class="panel" data-form="money.add"><div class="btnrow"><input class="inp" name="amt" type="number" inputmode="decimal" step="0.01" placeholder="$ 0.00" style="flex:1" aria-label="Amount" required><input class="inp" name="what" placeholder="What (optional)" style="flex:2" autocomplete="off" aria-label="What"></div><input type="hidden" name="cat" value=""><div class="chipwrap" style="margin-top:10px">${CATS.map(c=>`<button class="chip" name="c" value="${c}">${c}</button>`).join('')}</div><p class="small" style="margin-top:8px">Tap a category to save. Leave "what" empty and it is named after the category.</p></form>`);
  const cs=CATS.filter(c=>by[c]||num(B[c])).sort((a,b)=>(by[b]||0)-(by[a]||0));
  if(cs.length)h+=sec('By category',`<div class="panel">${cs.map(c=>{const s=by[c]||0,b=num(B[c]);return`<div style="margin:8px 0">${gauge(c,`${money(Math.round(s))}${b?`<small> / ${money(b)}</small>`:''}`,b?s/b:s/(tot||1),b&&s>b?'var(--red)':b&&s>b*.85?'var(--sun)':'var(--d-money)',b&&s>b)}</div>`}).join('')}</div>`);
  const rec=of('expense').sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.created-a.created)).slice(0,40);
  h+=sec('Recent',rec.length?eList(rec):empty('Nothing logged yet','Use the quick log above, type "spent 12 coffee" on the plus button, or import a CSV from your bank.'));
  return h};
document.addEventListener('click',e=>{const b=e.target.closest('[data-form="money.add"] button[name=c]');if(!b)return;b.form.cat.value=b.value},true);
ACT['form:money.add']=f=>{const a=num(f.amt.value),cat=f.cat.value||autoCat(f.what.value||'');if(!a){f.amt.focus();return}const id=addEntry({type:'expense',title:cap(f.what.value.trim()||cat),amount:a,cat,date:today()});refresh();haptic();say(`${money(a)} · ${cat}`,()=>delEntry(id,true))};
ACT['money.bud']=()=>{const B=budgets();sheet({title:'Monthly budgets',body:`<p class="small" style="margin-bottom:12px">Leave blank for no limit. Bars turn amber at 85% and red over budget.</p><form id="budF" class="grid2">${CATS.map(c=>`<label class="fld"><span>${c}</span><input name="${c}" type="number" inputmode="decimal" value="${esc(B[c]||'')}" placeholder="$"></label>`).join('')}</form>`,foot:`<button class="btn" data-act="money.budsave">Save budgets</button>`})};
ACT['money.budsave']=()=>{const f=qs('#budF'),B={};CATS.forEach(c=>{if(num(f[c].value)>0)B[c]=num(f[c].value)});db.settings.budgets=B;closeTop();commit()};
ACT['money.csv']=()=>{const inp=document.createElement('input');inp.type='file';inp.accept='.csv,text/csv,text/plain';inp.onchange=()=>inp.files[0]&&inp.files[0].text().then(csvIn);inp.click()};
function csvIn(text){const lines=text.replace(/\r/g,'').split('\n').filter(l=>l.trim());if(lines.length<2){say('That file looks empty');return}
  const head=csvSplit(lines[0]).map(h=>h.toLowerCase()),col=re=>head.findIndex(h=>re.test(h)),ci={date:col(/date|posted/),desc:col(/desc|payee|merchant|name|memo|details/),amt:col(/^amount$|amount|amt/),deb:col(/debit|withdraw/),cred:col(/credit|deposit/)};
  if(ci.date<0||ci.desc<0||(ci.amt<0&&ci.deb<0)){say('Could not find Date, Description and Amount columns');return}
  const raw=lines.slice(1).map(csvSplit),amt=r=>ci.deb>=0?(num(String(r[ci.deb]).replace(/[$,]/g,''))||-(num(String(r[ci.cred]||'').replace(/[$,]/g,''))||0)):num(String(r[ci.amt]).replace(/[$,()]/g,''))*(String(r[ci.amt]).includes('(')?-1:1);
  const vals=raw.map(amt),neg=ci.deb<0&&vals.filter(v=>v<0).length>=vals.filter(v=>v>0).length,have=new Set(of('expense').map(e=>e.csv).filter(Boolean)),rows=[];let skipped=0;
  raw.forEach((r,i)=>{let v=vals[i];if(neg)v=-v;const date=csvDate(r[ci.date]||''),desc=(r[ci.desc]||'').replace(/\s{2,}/g,' ').trim();if(!date||!(v>0)||/payment|transfer|deposit|refund|interest|zelle from/i.test(desc)){skipped++;return}
    const key=`${date}|${v.toFixed(2)}|${desc.toLowerCase()}`;if(have.has(key)){skipped++;return}have.add(key);rows.push({date,amount:+v.toFixed(2),title:cap(desc.toLowerCase().replace(/\b(pos|debit|purchase|card|\d{4,})\b/g,'').replace(/\s{2,}/g,' ').trim()).slice(0,60)||'Purchase',cat:autoCat(desc),key})});
  csvIn.rows=rows;sheet({title:'Import purchases',body:`<p class="small" style="margin-bottom:12px">Found <b>${rows.length}</b> purchases totalling <b>${money(rows.reduce((s,r)=>s+r.amount,0))}</b>. Skipped ${skipped} (payments, refunds, and ones already in Life). Categories are guessed from the merchant; change any later.</p><ul class="rows tight">${rows.slice(0,30).map(r=>`<li class="row"><span class="main"><span class="rt">${esc(r.title)}</span><span class="rs">${esc(r.cat)} · ${esc(fmtDate(r.date))}</span></span><span class="meta">${money(r.amount)}</span></li>`).join('')}</ul>`,foot:`<button class="btn" data-act="money.csvgo"${rows.length?'':' disabled'}>Import ${rows.length}</button>`,full:true})}
ACT['money.csvgo']=()=>{const rows=csvIn.rows||[],ids=rows.map(r=>addEntry({type:'expense',title:r.title,amount:r.amount,cat:r.cat,date:r.date,src:'csv',csv:r.key}));closeTop();refresh();say(`Imported ${plural(ids.length,'purchase')}`,()=>{db.entries=db.entries.filter(e=>!ids.includes(e.id));commit()})};

/* ---------- notes, ideas, scrap ---------- */
PAGES.notes=()=>{const k=NAV.seg.notes||'idea',fs=of('folder'),ff=NAV.noteF||'',items=of(k).filter(e=>!ff||e.folder===ff).sort((a,b)=>(b.created||0)-(a.created||0));
  let h=pageTop('Notes','Ideas, notes and scrap',`<button class="ib solid" data-act="add" data-type="${k}" aria-label="New ${k}">${ic('plus')}</button>`,true);
  h+=seg('notes',[['idea','Ideas'],['note','Notes'],['scrap','Scrap']]);
  if(k!=='scrap')h+=`<div class="chips" style="margin-bottom:12px"><button class="chip" data-act="note.f" data-f="" aria-pressed="${!ff}">All</button>${fs.map(f=>`<button class="chip" data-act="note.f" data-f="${esc(f.id)}" aria-pressed="${ff===f.id}">${ic('folder','sm')}${esc(f.title)}</button>`).join('')}<button class="chip" data-act="add" data-type="folder">${ic('plus','sm')}Folder</button></div>`;
  h+=items.length?`<ul class="rows">${items.map(e=>`<li class="row"><button class="main" data-act="e.open" data-id="${esc(e.id)}"><span class="rt">${esc(eTitle(e))}</span><span class="rs" style="white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">${esc(k==='scrap'?fmtDate(iso(new Date(e.created||0))):(e.tag?e.tag+' · ':'')+(e.notes||'').replace(/\n/g,' ').slice(0,140))}</span></button></li>`).join('')}</ul>`:empty(k==='idea'?'No ideas yet':k==='note'?'No notes yet':'Scrap is empty',k==='scrap'?'Anything typed on the plus button that is not a task, food or expense lands here so nothing is lost.':'Capture it now, sort it later. Folders keep related ones together.');
  return h};
ACT['note.f']=b=>{NAV.noteF=b.dataset.f;paint(false)};

/* ---------- trips ---------- */
PAGES.trips=()=>{const T=of('trip').sort((a,b)=>(a.date||'').localeCompare(b.date||'')),up=T.filter(t=>!t.date||dayDiff(t.end||t.date)>=0),past=T.filter(t=>t.date&&dayDiff(t.end||t.date)<0).reverse();
  return pageTop('Trips','Travel',`<button class="ib solid" data-act="add" data-type="trip" aria-label="New trip">${ic('plus')}</button>`,true)+(up.length?eList(up):empty('No trips planned','Add a trip to get a countdown, a packing list and a day-by-day plan.',`<button class="btn sm soft" data-act="add" data-type="trip">Plan a trip</button>`))+(past.length?sec('Past',eList(past)):'')};
PAGES.trip=id=>{const e=find(id);if(!e)return pageTop('Trip','','',true)+empty('Not found','This trip was deleted.');e.itin=e.itin||[];e.pack=e.pack||[];const n=e.date?dayDiff(e.date):null,packed=e.pack.filter(p=>p.done).length,spent=e.date?of('expense').filter(x=>x.date>=e.date&&x.date<=(e.end||e.date)).reduce((s,x)=>s+num(x.amount),0):0;
  let h=pageTop(esc(e.title),esc([e.place,e.date?fmtDate(e.date)+(e.end?' – '+fmtDate(e.end):''):''].filter(Boolean).join(' · ')),`<button class="ib solid" data-act="e.edit" data-id="${esc(id)}" aria-label="Edit trip">${ic('edit')}</button>`,true);
  h+=`<div class="tiles t3"><div class="tile stat"><b class="num">${n==null?'—':n>0?n:n===0?'Go':'Now'}</b><span>${n>0?'days to go':n===0?'today':'under way or done'}</span></div><div class="tile stat"><b class="num">${packed}/${e.pack.length}</b><span>packed</span></div><div class="tile stat"><b class="num">${money(Math.round(spent))}</b><span>spent on trip</span></div></div>`;
  h+=sec('Packing',`${e.pack.length?`<ul class="rows tight">${e.pack.map(p=>`<li class="row${p.done?' done':''}"><button class="chk${p.done?' on':''}" data-act="pack.tog" data-t="${esc(id)}" data-id="${esc(p.id)}" aria-label="Packed: ${esc(p.text)}"><i><svg viewBox="0 0 16 16"><path d="M3.5 8.500l3 3 6-7"/></svg></i></button><span class="main"><span class="rt">${esc(p.text)}</span></span><button class="ib" data-act="pack.del" data-t="${esc(id)}" data-id="${esc(p.id)}" aria-label="Remove ${esc(p.text)}">${ic('trash','sm')}</button></li>`).join('')}</ul>`:''}<form class="qadd" data-form="pack.add" data-t="${esc(id)}" style="margin-top:8px"><input class="inp" name="text" placeholder="Add an item" autocomplete="off" aria-label="Packing item"><button class="btn" aria-label="Add item">${ic('plus')}</button></form>`,e.pack.length?'':`<button class="link" data-act="pack.basics" data-t="${esc(id)}">Add the essentials</button>`);
  h+=sec('Plan',`${e.itin.length?`<ul class="rows tight">${e.itin.slice().sort((a,b)=>(a.d+a.t).localeCompare(b.d+b.t)).map(x=>`<li class="row"><span class="when num" style="width:64px">${x.d?esc(fmtDate(x.d)):''}<small>${esc(fmtT(x.t))}</small></span><span class="main"><span class="rt">${esc(x.text)}</span></span><button class="ib" data-act="itin.del" data-t="${esc(id)}" data-id="${esc(x.id)}" aria-label="Remove">${ic('trash','sm')}</button></li>`).join('')}</ul>`:''}<form class="panel" data-form="itin.add" data-t="${esc(id)}" style="margin-top:8px"><div class="grid2"><label class="fld"><span>Day</span><input name="d" type="date" value="${esc(e.date||'')}"></label><label class="fld"><span>Time</span><input name="t" type="time"></label></div><div class="btnrow"><input class="inp" name="text" placeholder="Flight, check-in, dinner…" style="flex:3" required autocomplete="off" aria-label="Plan item"><button class="btn" style="flex:1">Add</button></div></form>`);
  if(e.notes)h+=sec('Notes',`<div class="panel"><p style="white-space:pre-wrap;font-size:15px">${esc(e.notes)}</p></div>`);
  return h};
ACT['pack.tog']=b=>{const p=find(b.dataset.t).pack.find(x=>x.id===b.dataset.id);p.done=!p.done;commit()};
ACT['pack.del']=b=>{const e=find(b.dataset.t);e.pack=e.pack.filter(x=>x.id!==b.dataset.id);commit()};
ACT['pack.basics']=b=>{const e=find(b.dataset.t);e.pack=e.pack||[];PACK.forEach(t=>e.pack.push({id:uid(),text:t,done:false}));commit()};
ACT['form:pack.add']=f=>{const v=f.text.value.trim();if(!v)return;const e=find(f.dataset.t);(e.pack=e.pack||[]).push({id:uid(),text:v,done:false});f.text.value='';commit()};
ACT['form:itin.add']=f=>{const e=find(f.dataset.t);(e.itin=e.itin||[]).push({id:uid(),d:f.d.value||'',t:f.t.value||'',text:f.text.value.trim()});commit()};
ACT['itin.del']=b=>{const e=find(b.dataset.t);e.itin=e.itin.filter(x=>x.id!==b.dataset.id);commit()};

/* ---------- focus timer (same db.focusNow shape as the classic app, so a session started in either shows in both) ---------- */
let FT=0;
const fClock=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return`${pad(Math.floor(s/60))}:${pad(s%60)}`};
function fStart(label,ref,min){if(FOCUS()){say('A focus session is already running');return}const p=PS(),cfg=min?{...p,mode:'single',single:min}:p;
  db.focusNow={id:uid(),started:Date.now(),label:label||'Focus',ref:ref||'',mode:cfg.mode,cfg,phase:'focus',round:1,pStart:Date.now(),paused:null,focusMs:0,done:0};save();pushSchedule(true);fLoop();fRun()}
function fAdvance(){const f=FOCUS();if(!f)return;
  if(f.phase==='focus'){f.focusMs+=phaseLen(f,'focus')*6e4;f.done++;if(f.mode==='single'){f.phase='ready';f.nextPhase='end';f.ended=Date.now();save();say('Focus block done');fPaint(true);return}
    const nx=f.done%f.cfg.rounds===0?'long':'short';if(f.cfg.autoBreak){f.phase=nx;f.pStart=Date.now();f.paused=null}else{f.phase='ready';f.nextPhase=nx}say(`Block ${f.done} done. Take ${phaseLen(f,nx)} min.`)}
  else if(f.phase==='short'||f.phase==='long'){if(f.cfg.autoFocus){f.phase='focus';f.round++;f.pStart=Date.now();f.paused=null}else{f.phase='ready';f.nextPhase='focus'}say('Break over')}
  save();pushSchedule(true);haptic();fPaint(true)}
function fLoop(){clearInterval(FT);if(!FOCUS())return;FT=setInterval(()=>{const f=FOCUS();if(!f){clearInterval(FT);fPill();return}if(f.phase!=='ready'&&f.paused==null&&focusLeft()<=0)fAdvance();fPaint()},1000)}
function fPill(){let p=qs('.focus-pill');const f=FOCUS(),show=f&&!(topSheet()&&topSheet().dataset.sheet==='focus');if(!show){if(p)p.remove();return}
  if(!p){p=document.createElement('button');p.className='focus-pill';p.dataset.act='focus.run';p.setAttribute('aria-label','Open focus timer');document.body.appendChild(p)}
  p.innerHTML=`<i></i>${f.phase==='ready'?'Ready':esc(fClock(focusLeft()))} · ${esc((f.label||'Focus').slice(0,18))}`}
function fBody(){const f=FOCUS();if(!f)return'';const len=f.phase==='ready'?1:phaseLen(f,f.phase)*6e4,left=focusLeft(),ph={focus:'Focus',short:'Short break',long:'Long break',ready:f.nextPhase==='end'?'Done':'Ready'}[f.phase],tot=f.focusMs+focusElapsedNow(f);
  return`<div class="ftimer">${ring(f.phase==='ready'?1:1-left/len,232,12,`<span><small class="eyebrow">${ph}${f.mode!=='single'?' · round '+f.round:''}</small><b class="num" id="fClock">${f.phase==='ready'?(f.nextPhase==='end'?'Done':'Ready'):fClock(left)}</b><small>${esc(f.label||'Focus')}</small></span>`,f.phase==='focus'?'var(--blue)':'var(--green)')}</div>
    <p class="small" style="text-align:center;margin:12px 0">${fmtDur(tot/6e4)} focused this session${f.paused!=null?' · paused':''}</p>
    <div class="btnrow">${f.phase==='ready'?(f.nextPhase==='end'?'':`<button class="btn" data-act="focus.next">${ic('play')}Start ${f.nextPhase==='focus'?'next block':'break'}</button>`):`<button class="btn sec" data-act="focus.pause">${f.paused!=null?ic('play')+'Resume':ic('pause')+'Pause'}</button><button class="btn sec" data-act="focus.skip">${ic('skip')}Skip</button>`}</div>
    <div class="sec-h" style="margin-top:20px"><h2>When you finish</h2></div><div class="seg" id="fRate" role="group" aria-label="How focused were you">${[1,2,3,4,5].map(n=>`<button data-act="focus.rate" data-n="${n}" aria-pressed="${fBody.rate===n}">${n}</button>`).join('')}</div><input class="inp" id="fNote" placeholder="What got done (optional)" value="${esc(fBody.note||'')}" autocomplete="off" aria-label="What got done">`}
function fPaint(full){fPill();const s=topSheet();if(!s||s.dataset.sheet!=='focus')return;if(!FOCUS()){closeTop();return}if(full){const n=qs('#fNote');if(n)fBody.note=n.value;setSheet(fBody())}else{const f=FOCUS(),c=qs('#fClock'),left=focusLeft(),len=f.phase==='ready'?1:phaseLen(f,f.phase)*6e4;if(c&&f.phase!=='ready')c.textContent=fClock(left);const fg=qs('.ftimer .fg');if(fg&&f.phase!=='ready'){const C=parseFloat(fg.getAttribute('stroke-dasharray'));fg.setAttribute('stroke-dashoffset',(C*(left/len)).toFixed(1))}}}
function fRun(){if(!FOCUS())return;closeAll();fBody.rate=0;fBody.note='';sheet({title:'Focus',full:true,id:'focus',body:fBody(),foot:`<button class="btn danger" style="flex:0 0 auto" data-act="focus.discard">Discard</button><button class="btn" data-act="focus.finish">Finish and save</button>`,onClose:()=>setTimeout(fPill,260)});fPill()}
HOOK.focusRun=fRun;
ACT['focus.run']=()=>fRun();
ACT['focus.rate']=b=>{fBody.rate=fBody.rate===+b.dataset.n?0:+b.dataset.n;qsa('#fRate button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.n===fBody.rate))};
ACT['focus.pause']=()=>{const f=FOCUS();if(!f)return;if(f.paused!=null){f.pStart=Date.now()+f.paused-phaseLen(f,f.phase)*6e4;f.paused=null}else f.paused=focusLeft();save();pushSchedule(true);fPaint(true)};
ACT['focus.skip']=()=>{const f=FOCUS();if(!f)return;if(f.phase==='focus'){f.focusMs+=focusElapsedNow(f);f.done++;if(f.mode==='single'){f.phase='ready';f.nextPhase='end';f.ended=Date.now()}else{f.phase=f.done%f.cfg.rounds===0?'long':'short';f.pStart=Date.now();f.paused=null}}else{f.phase='focus';f.round++;f.pStart=Date.now();f.paused=null}save();pushSchedule(true);fPaint(true)};
ACT['focus.next']=()=>{const f=FOCUS();if(!f)return;const nx=f.nextPhase||'focus';if(nx==='focus')f.round++;f.phase=nx;f.pStart=Date.now();f.paused=null;save();pushSchedule(true);fPaint(true)};
function fEnd(discard){const f=FOCUS();if(!f)return;if(f.phase==='focus')f.focusMs+=focusElapsedNow(f);const min=Math.round(f.focusMs/6e3)/10,note=(qs('#fNote')||{}).value||'';db.focusNow=null;clearInterval(FT);
  let id=null;if(!discard&&min>0){const r=f.ref?find(f.ref):null;id=uid();db.entries.push({id,type:'focus',title:f.label,ref:f.ref,refType:r?r.type:'',project:r?(r.type==='project'?r.title:projLabel(r)||''):'',minutes:min,blocks:f.done,rating:fBody.rate||'',notes:note,start:f.started,end:f.ended||Date.now(),mode:f.mode,date:iso(new Date(f.started)),created:Date.now()})}
  save();pushSchedule(true);closeAll();fPill();refresh();
  if(discard)say('Session discarded',()=>{db.focusNow=f;save();fLoop();fPill();refresh()});else say(min>0?`${fmtDur(min)} of focus saved`:'Nothing to save yet',id?()=>delEntry(id,true):null)}
ACT['focus.finish']=()=>fEnd(false);ACT['focus.discard']=()=>fEnd(true);
ACT['focus.on']=b=>{const e=find(b.dataset.id);closeAll();fStart(e?eTitle(e):'Focus',e?e.id:'',0)};
ACT['focus.start']=()=>{const l=(qs('#fcLabel')||{}).value||'',m=NAV.focusMode==='single'?clamp(num((qs('#fcMin')||{}).value)||25,1,240):0;fStart(l.trim()||'Focus','',m)};
ACT['focus.mode']=b=>{NAV.focusMode=b.dataset.m;paint(false)};
ACT['focus.cfg']=()=>{const p=PS();sheet({title:'Pomodoro settings',body:`<form id="pomoF" class="grid2">${[['focus','Focus (min)'],['short','Short break'],['long','Long break'],['rounds','Rounds before long break']].map(([k,l])=>`<label class="fld"><span>${l}</span><input name="${k}" type="number" inputmode="numeric" value="${esc(p[k])}"></label>`).join('')}</form><ul class="rows tight"><li class="row"><span class="main"><span class="rt">Start breaks automatically</span></span><button class="switch" role="switch" aria-checked="${!!p.autoBreak}" data-act="pomo.tog" data-k="autoBreak" aria-label="Start breaks automatically"><i></i></button></li><li class="row"><span class="main"><span class="rt">Start the next block automatically</span></span><button class="switch" role="switch" aria-checked="${!!p.autoFocus}" data-act="pomo.tog" data-k="autoFocus" aria-label="Start the next block automatically"><i></i></button></li></ul>`,foot:`<button class="btn" data-act="pomo.save">Save</button>`})};
ACT['pomo.tog']=b=>{const on=b.getAttribute('aria-checked')!=='true';b.setAttribute('aria-checked',on)};
ACT['pomo.save']=()=>{const f=qs('#pomoF'),p={...PS()};for(const k of ['focus','short','long','rounds'])p[k]=clamp(num(f[k].value)||PDEF[k],1,240);qsa('[data-act="pomo.tog"]').forEach(b=>p[b.dataset.k]=b.getAttribute('aria-checked')==='true');db.settings.pomo=p;closeTop();commit()};
PAGES.focus=()=>{const f=FOCUS(),p=PS(),mode=NAV.focusMode||p.mode||'pomo',wk=weekRange(0),log=of('focus').sort((a,b)=>(b.start||0)-(a.start||0)),td=log.filter(e=>e.date===today()).reduce((s,e)=>s+num(e.minutes),0),byDay=wk.map(d=>log.filter(e=>e.date===d).reduce((s,e)=>s+num(e.minutes),0));
  let h=pageTop('Focus','Deep work',`<button class="ib solid" data-act="focus.cfg" aria-label="Pomodoro settings">${ic('gear')}</button>`,true);
  if(f)h+=`<section class="hero"><span class="mark" aria-hidden="true"></span><div class="eyebrow">Running</div><h2>${esc(f.label||'Focus')}</h2><p>${f.phase==='ready'?'Waiting for you.':fClock(focusLeft())+' left in this '+(f.phase==='focus'?'block':'break')}</p><div class="acts"><button class="btn sm" data-act="focus.run">Open timer</button></div></section>`;
  else h+=`<div class="panel"><div class="seg" style="margin-bottom:12px"><button data-act="focus.mode" data-m="pomo" aria-pressed="${mode!=='single'}">Pomodoro ${p.focus}/${p.short}</button><button data-act="focus.mode" data-m="single" aria-pressed="${mode==='single'}">Single block</button></div><div class="btnrow"><input class="inp" id="fcLabel" placeholder="What are you working on?" style="flex:3" autocomplete="off" aria-label="What are you working on">${mode==='single'?`<input class="inp" id="fcMin" type="number" inputmode="numeric" value="${p.single}" style="flex:1" aria-label="Minutes">`:''}</div><button class="btn wide" style="margin-top:12px" data-act="focus.start">${ic('play')}Start focus</button></div>`;
  h+=sec('This week',`<div class="panel"><div class="in-main"><div class="stat"><b class="num">${fmtDurS(byDay.reduce((s,v)=>s+v,0))}</b><span>this week · ${fmtDurS(td)} today</span></div></div>${bars(byDay,{h:56,c:'var(--d-mind)',hi:wk.indexOf(today()),labels:wk.map(d=>wdOf(d)[0])})}</div>`);
  h+=sec('Sessions',log.length?eList(log.slice(0,30)):empty('No sessions yet','Start a block above, or tap "Focus on this" inside any task.'));
  return h};

/* ---------- week review ---------- */
ACT['review.wk']=b=>{NAV.rv=(NAV.rv||0)+(+b.dataset.d);if(NAV.rv>0)NAV.rv=0;paint(false)};
PAGES.review=()=>{const off=NAV.rv||0,days=weekRange(off),a=days[0],z=days[6],inW=d=>d&&d>=a&&d<=z,g=targets();
  const done=db.entries.filter(e=>isDoable(e)&&e.done&&e.doneAt&&inW(iso(new Date(e.doneAt)))),foc=of('focus').filter(e=>inW(e.date)).reduce((s,e)=>s+num(e.minutes),0),wo=of('workout').filter(e=>inW(e.date)),sp=of('expense').filter(e=>inW(e.date)).reduce((s,e)=>s+num(e.amount),0);
  const kd=days.map(d=>dayTotals(d)),logged=kd.filter(x=>x.k>0),avgK=logged.length?logged.reduce((s,x)=>s+x.k,0)/logged.length:0,avgP=logged.length?logged.reduce((s,x)=>s+x.p,0)/logged.length:0;
  const tr=trendSeries(weights()),wa=tr.filter(x=>x.date<=z).pop(),wb=tr.filter(x=>x.date<a).pop(),dW=wa&&wb?wa.t-wb.t:null;
  const hs=habits(),hp=hs.length?days.filter(d=>d<=today()).reduce((s,d)=>s+hs.filter(x=>hCount(x,d)>=x.target).length,0)/(hs.length*Math.max(1,days.filter(d=>d<=today()).length)):null;
  const open=db.entries.filter(e=>isDoable(e)&&!e.done&&e.due&&e.due<=z),nextW=db.entries.filter(e=>isDoable(e)&&!e.done&&e.due&&e.due>z&&e.due<=shiftDays(z,7)).sort(byDue);
  const score=[done.length>=5,foc>=240,wo.length>=num(JRN().gymDays||3),logged.length>=5&&Math.abs(avgK-g.k)<=g.k*.1,avgP>=g.p*.9,hp!=null&&hp>=.7].filter(Boolean).length;
  let h=pageTop(off===0?'This week':off===-1?'Last week':`Week of ${fmtDate(a)}`,`${fmtDate(a)} – ${fmtDate(z)}`,`<button class="ib solid" data-act="review.wk" data-d="-1" aria-label="Previous week">${ic('back')}</button><button class="ib solid" data-act="review.wk" data-d="1" aria-label="Next week"${off>=0?' disabled':''}>${ic('chev')}</button>`,true);
  h+=`<section class="hero ${score>=4?'sun':'calm'}"><span class="mark" aria-hidden="true"></span><div class="eyebrow">Scorecard</div><h2>${score} of 6 targets hit</h2><p>${score>=5?'A strong week. Keep the same rhythm.':score>=3?'Solid. One or two areas slipped; see below.':'A rough one. Pick a single thing to fix next week.'}</p></section>`;
  const T=(v,l,ok)=>`<div class="tile stat"><b class="num">${v}</b><span>${l}${ok==null?'':ok?' · on target':' · below'}</span></div>`;
  h+=`<div class="tiles" style="margin-top:8px">${T(done.length,'tasks and reminders done',done.length>=5)}${T(fmtDurS(foc),'focused',foc>=240)}${T(wo.length,'workouts',wo.length>=num(JRN().gymDays||3))}${T(logged.length?fmtN(avgK):'—',`avg kcal of ${fmtN(g.k)}`,logged.length>=5?Math.abs(avgK-g.k)<=g.k*.1:null)}${T(logged.length?Math.round(avgP)+'<small>g</small>':'—',`avg protein of ${g.p}`,logged.length?avgP>=g.p*.9:null)}${T(hp==null?'—':Math.round(hp*100)+'<small>%</small>','habits kept',hp==null?null:hp>=.7)}${T(dW==null?'—':(dW>0?'+':'')+dW.toFixed(1)+'<small>lb</small>','weight trend',null)}${T(money(Math.round(sp)),'spent',null)}</div>`;
  h+=sec('Calories by day',`<div class="panel">${bars(kd.map(x=>x.k),{h:60,c:'var(--d-body)',target:g.k,labels:days.map(d=>wdOf(d)[0])})}</div>`);
  if(done.length)h+=sec(`Finished · ${done.length}`,eList(done.slice(0,12)));
  if(off===0){h+=sec(`Still open · ${open.length}`,open.length?eList(open.sort(byDue).slice(0,12)):`<p class="small muted">Nothing left hanging.</p>`,open.length?`<button class="link" data-act="review.roll">Move all to Monday</button>`:'');
    h+=sec(`Next week · ${nextW.length}`,nextW.length?eList(nextW.slice(0,12)):`<p class="small muted">Nothing dated for next week yet. Add tasks with a day and they show up here.</p>`,`<button class="link" data-act="add" data-type="task" data-pre='${JSON.stringify({due:shiftDays(z,1)})}'>${ic('plus','sm')}Task</button>`)}
  return h};
ACT['review.roll']=()=>{const z=weekRange(0)[6],mon=shiftDays(z,1),o=db.entries.filter(e=>isDoable(e)&&!e.done&&e.due&&e.due<=z),old=o.map(e=>[e,e.due]);o.forEach(e=>e.due=mon);commit();say(`${plural(o.length,'item')} moved to Monday`,()=>{old.forEach(([e,d])=>e.due=d);commit()})};
PAGES.insights=()=>{const{R,logged}=insights();return pageTop('Insights','Patterns in your own data','',true)+(R.length?`<ul class="rows">${R.map(x=>`<li class="row">${glyph('spark','var(--d-money)')}<span class="main"><span class="rt ins">${x.text}</span><span class="rs" style="white-space:normal">${esc(x.sub)}</span></span></li>`).join('')}</ul><p class="small" style="margin-top:12px">These are correlations, not proof of cause. r runs from −1 to 1; beyond ±0.3 is a noticeable pattern.</p>`:empty('Not enough data yet',`Insights appear after about 10 days that have both sleep and the thing it is compared with (${logged} days with sleep so far). Keep logging focus, food and habits.`))};

/* ---------- campus: bus stops, leave-by alerts, how busy places are ---------- */
PAGES.bus=()=>{const cfg=busCfg(),lv=db.settings.leave||{};
  let h=pageTop('Campus','Bus and crowds','',true);
  h+=syncOn()?busPanel().replace(/<button class="link"[^>]*>Stops<\/button>/,''):`<div class="note">Live bus times and leave-by alerts come from your Life server. Connect it in Settings.</div>`;
  if(syncOn()){h+=sec('Your stops',`<ul class="rows tight">${cfg.map(c=>`<li class="row"><span class="tag blue">${esc(c.route)}</span><button class="main" data-act="bus.pick" data-r="${esc(c.route)}"><span class="rt">${esc(c.name||'Stop '+c.stop)}</span><span class="rs">Stop ${esc(c.stop)} · tap to change</span></button>${ic('chev','chev')}</li>`).join('')}</ul>`);
    h+=sec('Leave-for-class alerts',`<ul class="rows tight"><li class="row"><span class="main"><span class="rt">Alert me when to leave</span><span class="rs">Uses live times for ${esc(cfg[0].route)}. Only class start times are sent, never names.</span></span><button class="switch" role="switch" aria-checked="${lv.on!==false}" data-act="leave.tog" aria-label="Leave alerts"><i></i></button></li>${[['walk','Walk to the stop (min)',7],['ride','Ride (min)',12],['buffer','Buffer (min)',3]].map(([k,l,d])=>`<li class="row"><span class="main"><span class="rt">${l}</span></span><input class="inp tm" type="number" inputmode="numeric" data-leave="${k}" value="${esc(lv[k]??d)}" aria-label="${l}"></li>`).join('')}</ul>`)}
  h+=sec('How busy right now',`<ul class="rows tight">${PLACES.map(([id,name,type])=>{const c=crowdNow(id,type);return`<li class="row"><span class="main"><span class="rt">${esc(name)}</span><span class="rs">${crowdWord(c.v)}${c.mine?' · adjusted by your reports':' · typical for this hour'}</span></span><span style="width:70px">${meter(c.v/100,c.v>=80?'var(--red)':c.v>=60?'var(--sun)':'var(--green)')}</span><button class="btn sm sec" data-act="crowd.ask" data-id="${id}" data-n="${esc(name)}">Report</button></li>`}).join('')}</ul>`);
  return h};
ACT['leave.tog']=b=>{const g=db.settings.leave=db.settings.leave||{};g.on=g.on===false;commit();leaveSync(true)};
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.leave;if(!k)return;(db.settings.leave=db.settings.leave||{})[k]=clamp(num(e.target.value),0,90);commit();leaveSync(true)});
ACT['crowd.ask']=b=>{sheet({title:esc(b.dataset.n),body:`<p class="small" style="margin-bottom:12px">How busy is it right now? Your reports sharpen the estimate for this hour.</p><div class="grid2">${[[5,'Empty'],[25,'Quiet'],[50,'Moderate'],[70,'Busy'],[92,'Packed']].map(([v,l])=>`<button class="btn sec" data-act="crowd.set" data-id="${esc(b.dataset.id)}" data-v="${v}">${l}</button>`).join('')}</div>`})};
ACT['crowd.set']=b=>{crowdLog().push({id:uid(),place:b.dataset.id,at:Date.now(),v:+b.dataset.v});closeTop();commit();say('Thanks, noted')};
ACT['bus.pick']=async b=>{const route=b.dataset.r;sheet({title:`${esc(route)} stops`,full:true,id:'bus',body:`<div class="srch">${ic('search')}<input id="busQ" type="search" placeholder="Search stops" autocomplete="off" aria-label="Search stops"></div><div id="busL" style="margin-top:12px"><p class="small muted">Loading stops…</p></div>`});
  let stops=[];try{const r=await api(`/bus/stops?route=${encodeURIComponent(route)}`);stops=Array.isArray(r.stops)?r.stops:[]}catch(e){}
  const draw=()=>{const q=(qs('#busQ')||{value:''}).value.toLowerCase(),l=qs('#busL');if(!l)return;const a=stops.filter(s=>!q||String(s.name).toLowerCase().includes(q)||String(s.code).includes(q)).slice(0,60);l.innerHTML=a.length?`<ul class="rows tight">${a.map(s=>`<li class="row"><button class="main" data-act="bus.set" data-r="${esc(route)}" data-s="${esc(s.code)}" data-n="${esc(s.name)}"><span class="rt">${esc(s.name)}</span><span class="rs">Stop ${esc(s.code)}</span></button></li>`).join('')}</ul>`:`<p class="small muted">${stops.length?'No stop matches.':'Could not load stops for this route.'}</p>`};
  draw();const q=qs('#busQ');if(q)q.addEventListener('input',draw)};
ACT['bus.set']=b=>{db.settings.bus=busCfg().map(c=>c.route===b.dataset.r?{route:c.route,stop:b.dataset.s,name:b.dataset.n}:c);delete BUS[b.dataset.r];closeTop();commit();busTick(true).then(()=>refresh());leaveSync(true)};

/* ---- ui/60-capture.js ---- */
/* Life (new shell) · the command bar: one field that adds (plain sentences), finds (everything) and jumps (any screen). */
'use strict';
const CAP_TYPES=[['task','Task'],['reminder','Reminder'],['meeting','Event'],['food','Food'],['caf','Caffeine'],['weight','Weight'],['workout','Workout'],['expense','Expense'],
  ['note','Note'],['idea','Idea'],['class','Class'],['habit','Habit'],['project','Project'],['job','Job'],['trip','Trip'],['injury','Injury'],['cards','Flashcard'],['focus','Focus'],['scrap','Scrap']];
const CMDS=[['Today','today','nav:today'],['Plan · day','plan','seg:plan:day'],['Agenda','agenda','seg:plan:agenda'],['Month','month calendar','seg:plan:month'],['To-do list','todo tasks reminders','seg:plan:todo'],
  ['Food log','food eat calories','seg:body:food'],['Training','train workout gym','seg:body:train'],['Weight','weight scale','seg:body:weight'],['Caffeine and sleep','rhythm caffeine sleep wake','seg:body:rhythm'],
  ['Grades','grades gpa','page:grades'],['Flashcards','cards study','page:cards'],['Projects','projects','page:projects'],['Job search','jobs applications','page:jobs'],['Spending','money budget expenses','page:money'],
  ['Notes','notes ideas scrap','page:notes'],['Trips','trips travel packing','page:trips'],['Focus timer','focus pomodoro','page:focus'],['Week review','review week','page:review'],['Insights','insights patterns','page:insights'],
  ['Campus · bus','bus campus crowd','page:bus'],['Timeline','timeline history','page:timeline'],['Settings','settings','page:settings'],['Classes and meetings','classes meetings schedule','page:classes'],
  ['Start a workout','start workout','act:wk.start'],['Log caffeine','coffee caffeine drink','act:caf.open'],['Scan a barcode','scan barcode','act:food.scan'],['Study due cards','study','act:cards.study'],
  ['Switch to dark','dark mode night','theme:dark'],['Switch to light','light mode day','theme:light'],['Sync now','sync','act:sync.now'],['Lock now','lock','act:lock.now'],['Coach','coach tdee','act:coach.open'],['Habits','habits','act:habit.manage']];
const CAF_WORDS=[[/^cold ?brew$/i,'Cold brew',200],[/^(celsius|bang|reign|ghost|c4)$/i,null,200],[/^monster$/i,'Monster Energy',160],[/^red ?bull$/i,'Red Bull',80],[/^(espresso|americano)$/i,null,128],[/^(latte|cappuccino|flat white|mocha)$/i,null,130],[/^matcha$/i,'Matcha',70],[/^coffee$/i,'Coffee',95],[/^(tea|black tea|green tea|chai)$/i,null,47],[/^(coke|diet coke|pepsi|dr pepper)$/i,null,40],[/^pre-?workout$/i,'Pre-workout',150]];
/* plain-sentence capture: the classic parser, plus caffeine and meetings (new) */
function parseCap(raw){const s=String(raw||'').trim();if(!s)return null;let m;
  if((m=s.match(/^(?:caf|caffeine)\s+(\d{1,4})\s*(?:mg)?$/i)))return{kind:'caf',label:`Caffeine · ${m[1]} mg`,run:()=>{const o={id:uid(),at:Date.now(),mg:+m[1],name:'Caffeine'};cafLog().push(o);save();return'caf:'+o.id}};
  const cw=CAF_WORDS.find(([re])=>re.test(s));if(cw)return{kind:'caf',label:`Caffeine · ${cw[1]||cap(s)} · ${cw[2]} mg`,run:()=>{const o={id:uid(),at:Date.now(),mg:cw[2],name:cw[1]||cap(s)};cafLog().push(o);save();return'caf:'+o.id}};
  if((m=s.match(/^(?:meeting|meet|mtg|call|event)\s*:?\s+(.+)$/i))){const w=parseWhen(m[1]),t=cap(w.rest||m[1]);return{kind:'meeting',label:`Event · ${t} · ${w.date?relDue(w.date):'today'}${w.time?' '+fmtT(w.time):''}`,run:()=>addEntry({type:'meeting',title:t,date:w.date||today(),time:w.time||'',repeat:'Never'})}}
  const q=parseQuick(s);if(!q)return null;return{kind:q.kind,label:String(q.label).replace(/\s+·\s+·\s+/g,' · ').replace(/\s{2,}/g,' ').trim(),run:q.run}}
function runCap(text){const q=parseCap(text);if(!q)return false;const id=q.run();refresh();haptic();
  say('Added: '+q.label,typeof id==='string'?()=>{if(id.startsWith('caf:')){db.caf=cafLog().filter(x=>x.id!==id.slice(4));commit()}else delEntry(id,true)}:null);return true}
const CAPS={q:'',mode:'add',all:false,rows:[]};
function capRows(){const v=CAPS.q.trim(),rows=[];if(!v)return rows;const lv=v.toLowerCase(),p=parseCap(v);
  if(p&&p.kind!=='scrap'&&CAPS.mode==='add')rows.push({k:'add',icon:TYPE_IC[p.kind]||'plus',c:TYPE_C[p.kind],title:p.label,sub:'Add this'});
  CMDS.filter(([t,kw])=>(t+' '+kw).toLowerCase().split(/[\s·]+/).some(w=>w.startsWith(lv))||(lv.length>2&&(t+' '+kw).toLowerCase().includes(lv))).slice(0,4).forEach(([t,,go])=>rows.push({k:'cmd',icon:'arrowr',title:t,sub:'Go',go}));
  if(v.length>=2)for(const r of searchAll(v).slice(0,CAPS.mode==='find'?30:8)){if(r.k==='e')rows.push({k:'e',e:r.e,icon:TYPE_IC[r.e.type],c:TYPE_C[r.e.type],title:eTitle(r.e),sub:[TYPES[r.e.type]?TYPES[r.e.type].label:'',eSub(r.e)].filter(Boolean).join(' · ')});else rows.push({k:r.k,icon:r.k==='habit'?'habit':r.k==='card'?'cards':'grades',title:r.title,sub:r.sub,cid:r.cid})}
  if(p&&p.kind!=='scrap'&&CAPS.mode!=='add')rows.push({k:'add',icon:TYPE_IC[p.kind]||'plus',c:TYPE_C[p.kind],title:p.label,sub:'Add this'});
  if(p&&p.kind==='scrap')rows.push({k:'add',icon:'scrap',title:`Save "${v.slice(0,40)}" to Scrap`,sub:'Nothing matched, so it is kept for later'});
  return rows}
function capBody(){const v=CAPS.q.trim();
  if(v){CAPS.rows=capRows();return CAPS.rows.length?`<ul class="rows" id="capRes">${CAPS.rows.map((r,i)=>`<li class="row${i===0?' first':''}">${glyph(r.icon,r.c)}<button class="main" data-act="cap.pick" data-i="${i}"><span class="rt">${esc(r.title)}</span><span class="rs">${esc(r.sub||'')}</span></button>${i===0?'<span class="tag blue">Return</span>':''}</li>`).join('')}</ul>`:`<p class="small muted">No matches.</p>`}
  const types=CAPS.all?CAP_TYPES:CAP_TYPES.slice(0,8);
  return`<div class="capgrid">${types.map(([k,l])=>`<button data-act="cap.type" data-t="${k}">${glyph(k)}<span>${l}</span></button>`).join('')}</div>
    ${CAPS.all?'':`<button class="btn sec wide" style="margin-top:8px" data-act="cap.all">All ${CAP_TYPES.length} types</button>`}
    <div class="sec-h" style="margin-top:20px"><h2>Or just type it</h2></div><div class="chipwrap">${['task email Bansal fri','40g protein','spent 12 coffee','remind me to call dad at 6pm','weight 172.4','coffee','meeting advisor tue 3pm','focus 50 problem set'].map(x=>`<button class="chip" data-act="cap.try" data-x="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <p class="small" style="margin-top:12px">The same field searches everything you have saved and jumps to any screen: try "grades" or a class name.</p>`}
function capOpen(mode){closeAll();CAPS.q='';CAPS.mode=mode||'add';CAPS.all=false;
  const s=sheet({title:mode==='find'?'Search':'Capture',full:true,id:'cap',body:`<form data-form="cap" class="srch big">${ic(mode==='find'?'search':'bolt')}<input id="capQ" type="text" placeholder="${mode==='find'?'Search everything':'Type anything: task, food, expense…'}" autocomplete="off" autocapitalize="off" autocorrect="off" enterkeyhint="go" aria-label="${mode==='find'?'Search':'Capture or search'}"></form><div id="capB" style="margin-top:16px">${capBody()}</div>`});
  const q=qs('#capQ',s);q.focus();q.addEventListener('input',()=>{CAPS.q=q.value;qs('#capB').innerHTML=capBody()})}
ACT['cap.open']=()=>capOpen('add');ACT['cap.search']=()=>capOpen('find');
ACT['cap.all']=()=>{CAPS.all=true;qs('#capB').innerHTML=capBody()};
ACT['cap.try']=b=>{const q=qs('#capQ');q.value=b.dataset.x;CAPS.q=q.value;qs('#capB').innerHTML=capBody();q.focus()};
ACT['cap.type']=b=>{const t=b.dataset.t;closeAll();if(t==='caf')return ACT['caf.open']();if(t==='habit')return ACT['habit.manage']();if(t==='cards')return ACT['card.new']();if(t==='focus')return open('life','focus');if(t==='workout')return ACT['wk.start']();openForm(t)};
function capGo(r){if(!r)return;
  if(r.k==='add'){const v=CAPS.q;closeAll();runCap(v);return}
  if(r.k==='e'){closeAll();return ACT['e.open']({dataset:{id:r.e.id}})}
  if(r.k==='habit'){closeAll();open('today');return}if(r.k==='card'){closeAll();return open('life','cards')}if(r.k==='grade'){closeAll();return open('life','gclass',r.cid)}
  if(r.k==='cmd'){const[a,...x]=r.go.split(':');closeAll();if(a==='nav')open(x[0]);else if(a==='seg'){NAV.seg[x[0]]=x[1];open(x[0])}else if(a==='page')open('life',x[0]);else if(a==='theme')setTheme(x[0]);else if(a==='act'&&ACT[x.join(':')])ACT[x.join(':')]({dataset:{}})}}
ACT['cap.pick']=b=>capGo(CAPS.rows[+b.dataset.i]);
ACT['form:cap']=()=>{if(!CAPS.q.trim())return;CAPS.rows=capRows();capGo(CAPS.rows[0])};

/* ---------- JARVIS: send a typed command to the laptop assistant through your server ---------- */
ACT['jarvis.open']=()=>{sheet({title:'JARVIS',id:'jv',body:`${syncOn()?'':`<div class="note" style="margin-bottom:12px">JARVIS runs on your laptop and listens through your Life server. Connect the server in Settings first.</div>`}<p class="small" style="margin-bottom:12px">Type a command for your laptop assistant. Questions about your own day ("what is due", "what is on tomorrow") are answered right here.</p><form data-form="jv" class="btnrow"><input class="inp" name="t" placeholder="e.g. open my senior design folder" style="flex:4" autocomplete="off" aria-label="Command for JARVIS"><button class="btn" style="flex:1" aria-label="Send">${ic('send')}</button></form><div id="jvOut" style="margin-top:12px"></div><p class="small" style="margin-top:16px">Voice, the spoken briefing and the live HUD are still in the classic app.</p>`})};
function jvLocalN(t){const q=t.toLowerCase();const day=/\btomorrow\b/.test(q)?addDays(1):today(),lbl=day===today()?'Today':'Tomorrow';
  if(/\b(due|assignments?|homework|deadlines?|to-?do)\b/.test(q)){const d=[...overdue(),...db.entries.filter(e=>isDoable(e)&&!e.done&&e.due&&dayDiff(e.due)>=0&&dayDiff(e.due)<7).sort(byDue),...extDue(0,7)];return d.length?d.slice(0,10).map(e=>`${fmtLong(e.due)} · ${eTitle(e)}`):['Nothing due this week.']}
  if(/\b(calendar|schedule|class(es)?|meetings?|events?)\b/.test(q)||/^what('?s| is)? on\b/.test(q)){const it=daySched(day);return it.length?[lbl+':',...it.slice(0,12).map(s=>`${s.allDay?'All day':fmtT(s.s)} · ${s.e.title||'(busy)'}`)]:[`Nothing on your calendar ${lbl.toLowerCase()}.`]}
  return null}
ACT['form:jv']=async f=>{const t=f.t.value.trim(),out=qs('#jvOut');if(!t)return;const loc=jvLocalN(t);
  if(loc){out.innerHTML=`<ul class="rows tight">${loc.map(l=>`<li class="row"><span class="main"><span class="rt" style="font-weight:500">${esc(l)}</span></span></li>`).join('')}</ul>`;return}
  if(!syncOn()){say('Connect your server first');return}
  try{await api('/jarvis/cmd',{method:'POST',body:JSON.stringify({text:t})});f.t.value='';out.innerHTML=`<div class="hint">${ic('check','sm')}<span>Sent to your laptop: "${esc(t)}". It runs when JARVIS is listening there.</span></div>`}catch(e){say('Could not send: '+e.message)}};

/* ---- ui/70-settings.js ---- */
/* Life (new shell) · settings, sync, backup, notifications, passcode lock, boot */
'use strict';
function setTheme(t){LS.set('lifeNext.theme',t);applyTheme()}
function applyTheme(){const t=LS.get('lifeNext.theme','system'),dark=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=dark?'dark':'light';
  const m=qs('meta[name=theme-color]');if(m)m.content=dark?'#0B0F1F':'#ECEEF6'}
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme)}catch(e){}
const swRow=(title,sub,on,act,data='')=>`<li class="row"><span class="main"><span class="rt">${title}</span>${sub?`<span class="rs" style="white-space:normal">${sub}</span>`:''}</span><button class="switch" role="switch" aria-checked="${!!on}" data-act="${act}" ${data} aria-label="${title}"><i></i></button></li>`;
const navRow=(icon,title,sub,act,data='',c='')=>`<li class="row">${glyph(icon,c)}<button class="main" data-act="${act}" ${data}><span class="rt">${title}</span>${sub?`<span class="rs" style="white-space:normal">${sub}</span>`:''}</button>${ic('chev','chev')}</li>`;
PAGES.settings=()=>{const th=LS.get('lifeNext.theme','system'),s=db.settings,n=NS(),on=syncOn(),locked=!!LOCK.key;
  let h=pageTop('Settings','Life','',true);
  h+=sec('Look',`<div class="seg" role="group" aria-label="Theme">${[['system','System'],['light','Light'],['dark','Dark']].map(([k,l])=>`<button data-act="set.theme" data-t="${k}" aria-pressed="${th===k}">${l}</button>`).join('')}</div><ul class="rows tight">${swRow('24-hour clock','',s.clock24,'set.flag','data-k="clock24"')}<li class="row"><span class="main"><span class="rt">Your name</span></span><input class="inp tm" style="width:170px" data-profile="name" value="${esc(prof().name)}" aria-label="Your name"></li><li class="row"><span class="main"><span class="rt">Day view starts at</span></span><select class="inp tm" data-num="dayStart" aria-label="Day view starts at">${[5,6,7,8,9,10].map(x=>`<option value="${x}"${num(s.dayStart)===x?' selected':''}>${fmtT(pad(x)+':00')}</option>`).join('')}</select></li></ul>`);
  h+=sec('Targets',`<ul class="rows">${navRow('target','Daily targets',`${fmtN(s.kcal)} kcal · ${s.protein} g protein${s.goalWeight?' · goal '+s.goalWeight+' lb':''}`,'goals.open','','var(--d-body)')}${navRow('review','Coach',coachLine(),'coach.open','','var(--d-body)')}${navRow('habit','Habits',plural(habits().length,'habit'),'habit.manage','','var(--green)')}</ul>`);
  h+=sec('Sync and server',on?`<ul class="rows">${navRow('cloud','Sync',syncStatusText().replace('entries and notebooks','entries'),'sync.now','','var(--d-plan)')}${navRow('lock','End-to-end encryption',E2E.on?'On. This device has the passphrase.':meta.srvE2E?'Your server copy is encrypted. Enter the passphrase to sync.':'Off',E2E.on?'noop':'e2e.open','','var(--d-mind)')}${navRow('upload','Back up to server now',meta.lastCloud?'Last '+ago(meta.lastCloud):'Not yet','cloud.now')}${swRow('Sync this device','Turn off to keep this device separate',SYNC.syncOn!==false,'sync.tog')}${navRow('x','Disconnect server','Stops sync and notifications on this device','srv.off','','var(--red)')}</ul>${locked?`<p class="small" style="margin-top:8px">Sync is paused while a passcode is on (same rule as the classic app).</p>`:''}`
    :`<div class="panel"><p class="small" style="margin-bottom:12px">Connect your Life server to sync between devices, get notifications, calendars and bus times. If this is a new install, this is how your existing data arrives.</p><form data-form="srv.connect"><label class="fld"><span>Server address</span><input name="url" type="url" placeholder="https://life-sync.….workers.dev" autocomplete="off" autocapitalize="off"></label><label class="fld"><span>Key</span><input name="key" type="password" placeholder="Leave empty to pair a brand-new server" autocomplete="off"></label><button class="btn wide">Connect</button></form></div>`);
  if(on)h+=sec('Notifications',`<ul class="rows tight">${swRow('Notifications on this device',n.on?'On':'Off. iPhone needs Life opened from the Home Screen icon.',n.on,'notif.on')}${n.on?[['reminders','Reminders at their time'],['urgent','Repeat urgent and high reminders'],['classes','Before classes'],['events','Calendar events'],['digestOn','Morning digest'],['habits','Habit nudges in the evening'],['food','Evening food-log nudge'],['review','Sunday week review'],['nudges','Coaching nudges through the day']].map(([k,l])=>swRow(l,'',n[k],'notif.k',`data-k="${k}"`)).join(''):''}</ul>`);
  h+=sec('Backup',`<ul class="rows">${navRow('download','Export a backup file',meta.lastFile?'Last '+ago(meta.lastFile):'Everything in one file you keep','bk.export')}${navRow('upload','Restore from a file','Replaces what is on this device. Undo is offered right after.','bk.restore')}${navRow('clock','Daily snapshots','Kept on this device for 14 days','bk.snaps')}</ul>`);
  h+=sec('Privacy',`<ul class="rows">${navRow('lock','Passcode',locked?'On. Data is encrypted on this device.':'Off','lock.open','','var(--d-mind)')}${locked?navRow('lock','Lock now','','lock.now'):''}</ul>`);
  h+=sec('More',`<ul class="rows">${navRow('mic','Capture from Siri and the share sheet','Things sent to your server inbox are added when Life opens','inbox.info')}<li class="row">${glyph('ext')}<a class="main" href="${esc(ROOT)}"><span class="rt">Open the classic app</span><span class="rs" style="white-space:normal">Same data. Calendar and mail connections, notebook sync, voice JARVIS and food photos live there for now.</span></a>${ic('chev','chev')}</li></ul>`);
  const cnt={};for(const e of db.entries)cnt[e.type]=(cnt[e.type]||0)+1;
  h+=`<p class="foot">Life · new shell ${VER} · ${fmtN(db.entries.length)} entries${logStreak()>1?' · '+logStreak()+' day streak':''}</p>`;
  return h};
ACT['set.theme']=b=>{setTheme(b.dataset.t);paint(false)};
ACT['set.flag']=b=>{db.settings[b.dataset.k]=!db.settings[b.dataset.k];commit()};
document.addEventListener('change',e=>{const d=e.target.dataset||{};if(d.profile){db.settings.profile={...(db.settings.profile||{}),[d.profile]:e.target.value.trim()};commit()}else if(d.num){db.settings[d.num]=num(e.target.value);commit()}});
/* --- server --- */
ACT['form:srv.connect']=async f=>{let url=(f.url.value||'').trim().replace(/\/+$/,'');const key=(f.key.value||'').trim();if(!/^https:\/\/[^/]+/.test(url)){say('Enter the https:// address of your server');return}
  try{let k=key;if(!k){const r=await fetch(url+'/pair',{method:'POST'});if(r.status===409){say('This server is already paired. Enter its key.');return}if(!r.ok)throw new Error(r.status);k=(await r.json()).key}
    SYNC.url=url;SYNC.key=k;saveSync();const st=await refreshStatus();if(st&&st.error){SYNC.key='';saveSync();say('Key rejected: '+st.error);return}
    say('Server connected');cloudBackup(false);await syncNow(true);liveConnect();loadExt(true);refresh()}catch(e){say('Could not reach the server: '+e.message)}};
ACT['srv.off']=()=>{const old={...SYNC};for(const k of Object.keys(SYNC))delete SYNC[k];saveSync();liveClose();refresh();say('Server disconnected on this device',()=>{Object.assign(SYNC,old);saveSync();liveConnect();refresh()})};
ACT['sync.now']=async()=>{if(!syncAllowed()){say(syncStatusText().replace(/<[^>]+>/g,''));return}say('Syncing…');await syncNow(true);refresh();say(SYNCST.err?'Sync failed: '+SYNCST.err:'Synced')};
ACT['sync.tog']=()=>{SYNC.syncOn=SYNC.syncOn===false;saveSync();if(SYNC.syncOn!==false)syncNow(true);refresh()};
ACT['cloud.now']=async()=>{await cloudBackup(true);refresh()};
ACT['e2e.open']=()=>{sheet({title:'Sync passphrase',body:`<p class="small" style="margin-bottom:12px">Your server copy is end-to-end encrypted. Enter the same passphrase you chose on your other device. It never leaves this phone; it is checked against your server data before it is kept.</p><form data-form="e2e"><label class="fld"><span>Passphrase</span><input name="p" type="password" autocomplete="off" autocapitalize="off"></label><button class="btn wide">Check and turn on</button></form><p class="small" style="margin-top:12px">Setting up or resetting encryption is done in the classic app.</p>`})};
ACT['form:e2e']=async f=>{const p=f.p.value;if(!p)return;say('Checking…');try{const raw=await e2eDerive(p,SYNC.url);await e2eUse(raw);const r=await api('/sync');
    if(!(r.doc&&r.doc.e2e)){E2E.key=null;E2E.on=false;say('The server copy is not encrypted yet. Turn encryption on from the classic app.');return}
    try{await e2eOpen(r.doc)}catch(x){E2E.key=null;E2E.on=false;say('That passphrase does not open your data');return}
    await e2eSetKey(raw);closeTop();await syncNow(true);refresh();say('Passphrase accepted. Synced.')}catch(e){E2E.key=null;E2E.on=false;say('Could not check: '+e.message)}};
/* --- notifications --- */
ACT['notif.on']=async()=>{const n=NS();if(n.on){SYNC.notif={...n,on:false};saveSync();try{await pushSchedule(true)}catch(e){}}else{await enablePush()}refresh()};
ACT['notif.k']=b=>{const n=NS();SYNC.notif={...n,[b.dataset.k]:!n[b.dataset.k]};saveSync();pushSchedule(true);refresh()};
/* --- backup --- */
ACT['bk.export']=async()=>{flushNow();await new Promise(r=>setTimeout(r,LOCK.key?300:0));let txt=backupText();
  if(!LOCK.key){try{const N=await loadNotes(),n=await N.exportAll();if(n.books.length){const o=JSON.parse(txt);o.notes=n;txt=JSON.stringify(o)}}catch(e){}}
  const name=`life-backup-${today()}.json`,f=new File([txt],name,{type:'application/json'}),ok=()=>{meta.lastFile=Date.now();saveMeta();refresh();say('Backup saved')};
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:'Life backup'});ok();return}catch(e){if(e&&e.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);ok()};
ACT['bk.restore']=()=>{const inp=document.createElement('input');inp.type='file';inp.accept='.json,application/json';inp.onchange=async()=>{if(!inp.files[0])return;const text=await inp.files[0].text(),prev=JSON.stringify(db);
  try{const n=await restoreDoc(text);applyTheme();refresh();say(`Restored ${fmtN(n)} entries`,()=>{db=JSON.parse(prev);db.entries=cleanEntries(db.entries);db.settings=cleanSettings(db.settings);restampAll();save();refresh()})}catch(e){say(e.message||'That file could not be read')}};inp.click()};
ACT['bk.snaps']=async()=>{let L=[];try{L=await SNAP.list()}catch(e){}sheet({title:'Daily snapshots',body:L.length?`<p class="small" style="margin-bottom:12px">A copy of your data is kept on this device once a day. Restoring one replaces the current data; you can undo right after.</p><ul class="rows tight">${L.map(x=>`<li class="row"><span class="main"><span class="rt">${esc(fmtLong(x.day))}</span><span class="rs">${fmtN(x.n)} entries${x.enc?' · encrypted':''}</span></span>${x.enc?'':`<button class="btn sm sec" data-act="bk.snap" data-d="${x.day}">Restore</button>`}</li>`).join('')}</ul>`:empty('No snapshots yet','The first one is taken a few seconds after you change something today.')})};
ACT['bk.snap']=async b=>{const x=await SNAP.get(b.dataset.d);if(!x||x.enc)return;const prev=JSON.stringify(db);try{const n=await restoreDoc(x.raw);closeTop();refresh();say(`Restored ${fmtN(n)} entries from ${fmtDate(x.day)}`,()=>{db=JSON.parse(prev);db.entries=cleanEntries(db.entries);db.settings=cleanSettings(db.settings);restampAll();save();refresh()})}catch(e){say(e.message)}};
ACT['inbox.info']=()=>{sheet({title:'Capture without opening Life',body:`<p class="small">Your existing Siri shortcut, Action button and share-sheet shortcut keep working: they post to your server inbox, and Life adds each item the next time it opens, using the same plain-sentence rules as the plus button.</p><ul class="rows tight" style="margin-top:12px"><li class="row"><span class="main"><span class="rs">Inbox address</span><span class="rt" style="font-size:14px;word-break:break-all">${syncOn()?esc(SYNC.url.replace(/\/+$/,'')+'/inbox'):'Connect your server first'}</span></span></li></ul><p class="small" style="margin-top:12px">Nothing to re-copy or edit. To build the shortcut from scratch, the step-by-step guide is in the classic app under Quick capture.</p>`,foot:`<button class="btn" data-act="inbox.pull">Check the inbox now</button>`})};
ACT['inbox.pull']=async()=>{await pullInbox();closeTop();refresh()};

/* ---------- passcode: same key derivation and stored format as the classic app ---------- */
const PIN={buf:'',mode:'',first:''};
function lockScreen(mode,msg){PIN.mode=mode;PIN.buf='';let el=qs('#lock');if(!el){el=document.createElement('div');el.id='lock';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Passcode');document.body.appendChild(el)}
  el.innerHTML=`<div class="lk"><div class="lk-ic">${ic('lock','lg')}</div><h2 id="lkT">${esc(msg||(mode==='unlock'?'Enter your passcode':'Choose a 6-digit passcode'))}</h2><div class="lk-dots" id="lkD" aria-hidden="true">${'<i></i>'.repeat(6)}</div><p class="small" id="lkM" role="status" style="min-height:20px"></p>
    <div class="lk-pad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-act="pin.k" data-n="${n}">${n}</button>`).join('')}${mode==='unlock'?'<span></span>':`<button data-act="pin.cancel" class="txt">Cancel</button>`}<button data-act="pin.k" data-n="0">0</button><button data-act="pin.del" aria-label="Delete">${ic('back')}</button></div></div>`}
const lockHide=()=>{const l=qs('#lock');if(l)l.remove()};
function pinDots(){qsa('#lkD i').forEach((d,i)=>d.classList.toggle('on',i<PIN.buf.length))}
function pinMsg(m){const el=qs('#lkM');if(el)el.textContent=m;PIN.buf='';pinDots();const p=qs('.lk-dots');if(p){p.classList.remove('shake');void p.offsetWidth;p.classList.add('shake')}}
ACT['pin.k']=b=>{if(PIN.buf.length>=6)return;PIN.buf+=b.dataset.n;pinDots();haptic();if(PIN.buf.length===6)setTimeout(pinGo,90)};
ACT['pin.del']=()=>{PIN.buf=PIN.buf.slice(0,-1);pinDots()};
ACT['pin.cancel']=()=>lockHide();
async function pinGo(){const pin=PIN.buf;
  if(PIN.mode==='unlock'){const f=failState();if(Date.now()<f.until){pinMsg(`Too many tries. Wait ${Math.ceil((f.until-Date.now())/1000)} s.`);return}
    try{const salt=unb64(LOCKED_BLOB.salt),key=await LOCK.derive(pin,salt),pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(LOCKED_BLOB.iv)},key,unb64(LOCKED_BLOB.ct));
      const d=JSON.parse(new TextDecoder().decode(pt));db=d;db.entries=cleanEntries(db.entries);LOCK.key=key;LOCK.salt=salt;LOCKED_BLOB=null;setFail({n:0,until:0});db.settings=cleanSettings(db.settings);lockHide();LAST_ACT=Date.now();afterLoad();paint(true)}
    catch(e){const n=f.n+1,wait=n>=5?Math.min(300,30*2**(n-5))*1000:0;setFail({n,until:Date.now()+wait});pinMsg(wait?`Wrong passcode. Locked for ${wait/1000} s.`:'Wrong passcode')}return}
  if(PIN.mode==='set1'){PIN.first=pin;PIN.mode='set2';PIN.buf='';pinDots();qs('#lkT').textContent='Enter it again';return}
  if(PIN.mode==='set2'){if(pin!==PIN.first){PIN.mode='set1';PIN.first='';qs('#lkT').textContent='Choose a 6-digit passcode';pinMsg('Those did not match. Try again.');return}
    LOCK.salt=crypto.getRandomValues(new Uint8Array(16));LOCK.key=await LOCK.derive(pin,LOCK.salt);await LOCK.writeNow();lockHide();onLockOn();refresh();say('Passcode on. Data on this device is encrypted.')}}
function lockNowN(){if(!LOCK.key)return;clearTimeout(LOCK.timer);LOCK.timer=null;LOCK.writeNow().then(()=>{let d=null;try{d=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  if(!d||!d.enc){say('Could not lock: the encrypted copy did not save');return}LOCKED_BLOB=d;LOCK.key=null;db={entries:[],settings:{...DEF,...db.settings}};closeAll();qs('#view').innerHTML='';onLockWipe();lockScreen('unlock')})}
ACT['lock.now']=()=>{if(!LOCK.key){say('Set a passcode first');return}lockNowN()};
ACT['lock.open']=()=>{const on=!!LOCK.key,g=db.settings;sheet({title:'Passcode',body:`<div class="${on?'hint':'note'}" style="margin-bottom:12px">${on?ic('lock','sm')+'<span>Passcode is on. Everything you log is encrypted on this phone (AES-256) with a key made from your passcode.</span>':'Passcode is off. Your data stays on this phone, but anyone holding it unlocked could open Life.'}</div>
  ${on?`<div class="sec-h"><h2>Lock automatically after</h2></div><div class="seg">${[1,5,15].map(m=>`<button data-act="lock.min" data-m="${m}" aria-pressed="${g.lockMin===m}">${m} min</button>`).join('')}</div><div class="btnrow"><button class="btn sec" data-act="lock.now">Lock now</button><button class="btn" data-act="lock.set">Change passcode</button></div><button class="btn danger wide" style="margin-top:8px" data-act="lock.off">Turn passcode off</button>`:`<button class="btn wide" data-act="lock.set">Set a 6-digit passcode</button>`}
  <p class="small" style="margin-top:12px">If you forget the passcode the data cannot be recovered, so keep a backup. After five wrong tries Life makes you wait, longer each time. Sync pauses while a passcode is on.</p>`})};
ACT['lock.min']=b=>{db.settings.lockMin=+b.dataset.m;save();qsa('[data-act="lock.min"]').forEach(x=>x.setAttribute('aria-pressed',x===b))};
ACT['lock.set']=()=>{closeAll();lockScreen('set1')};
ACT['lock.off']=()=>{if(!LOCK.key)return;clearTimeout(LOCK.timer);LOCK.timer=null;LOCK.key=null;LOCK.salt=null;if(lsWrite(KEY,JSON.stringify(db))){closeAll();refresh();say('Passcode off. Data is stored unencrypted on this device.')}else storageFail()};
let LAST_ACT=Date.now();
['pointerdown','keydown'].forEach(ev=>addEventListener(ev,()=>{LAST_ACT=Date.now()},{passive:true}));

/* ---------- boot ---------- */
function afterLoad(){try{syncBase()}catch(e){}try{lvSync()}catch(e){}try{coAuto()}catch(e){}fLoop();fPill();
  if(syncOn()){setTimeout(()=>{syncNow().then(()=>refresh());refreshStatus();loadExt(false);loadHealth(false);liveConnect();pullInbox();cloudBackup(false);leaveSync()},400)}}
function boot(){applyTheme();HOOK.render=refresh;HOOK.toast=m=>say(m);HOOK.look=applyTheme;HOOK.tick=haptic;
  load();
  qs('#app').innerHTML=`<main id="view" tabindex="-1"></main><nav class="tabbar" aria-label="Main">
    <button class="tab" data-act="nav.tab" data-tab="today">${ic('today')}<span>Today</span></button><button class="tab" data-act="nav.tab" data-tab="plan">${ic('plan')}<span>Plan</span></button>
    <button class="fab" data-act="cap.open" aria-label="Capture: add or search anything">${ic('plus')}</button>
    <button class="tab" data-act="nav.tab" data-tab="body">${ic('body')}<span>Body</span></button><button class="tab" data-act="nav.tab" data-tab="life">${ic('life')}<span>Life</span></button></nav>`;
  if(isLocked()){lockScreen('unlock');paint(true)}else{afterLoad();paint(true)}
  /* deep links, as in the classic app: #q=<text> captures, #today/#plan… jumps */
  const hash=()=>{const h=location.hash;if(!h||isLocked())return;history.replaceState(null,'',location.pathname);if(h.startsWith('#q=')){const t=decodeURIComponent(h.slice(3).replace(/\+/g,' '));setTimeout(()=>runCap(t),300)}else{const t=h.slice(1);if(['today','plan','body','life'].includes(t))open(t);else if(t==='health')open('body');else if(t==='focus')open('life','focus')}};
  hash();addEventListener('hashchange',hash);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(!isLocked()){try{flushNow()}catch(e){}syncOnHide()}return}
    if(LOCK.key&&Date.now()-LAST_ACT>(num(db.settings.lockMin)||5)*6e4){lockNowN();return}LAST_ACT=Date.now();
    if(!isLocked()){refresh();fLoop();if(syncOn()){syncNow().then(()=>refresh());loadExt(false);loadHealth(false);pullInbox();if(LIVE.state!=='open')liveConnect()}}});
  setInterval(()=>{if(!document.hidden&&!isLocked()&&!SHEETS.length&&cur().page==='today')refresh();if(LOCK.key&&!document.hidden&&Date.now()-LAST_ACT>(num(db.settings.lockMin)||5)*6e4)lockNowN()},60000);
  if('serviceWorker' in navigator&&location.protocol==='https:'||location.hostname==='localhost')try{navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(reg=>{document.addEventListener('visibilitychange',()=>{if(!document.hidden&&reg.update)reg.update().catch(()=>{})})}).catch(()=>{})}catch(e){}
}
boot();
