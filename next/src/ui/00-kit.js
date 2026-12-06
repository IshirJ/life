/* Life (new shell) · kit: icons, templating, sheets, toasts, actions, router. No framework: strings in, delegation out. */
'use strict';
const VER='__VER__';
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
