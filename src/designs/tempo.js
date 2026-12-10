/* design: tempo
   A desk instrument. A charcoal page; the day is one large raised dial with a dotted ring and dot-matrix numerals; the main
   actions are three round controls under it (the centre one solid orange); what is coming up and the habits are rails of small cards,
   each with an on/off pill; the tab bar is a dark floating pill whose active tab is a white capsule with its label.
   Motion is one idea, the sweep: dots light clockwise, numbers count, parts settle a few pixels into place. */
{
const P=dzSel('tempo')+'[data-design]';
const tempoMono=`'Geist Mono',ui-monospace,'SF Mono',SFMono-Regular,Menlo,Consolas,monospace`;
const tempoOUT='cubic-bezier(.2,.8,.2,1)';
const tempoStill=()=>{try{return(typeof noMotion==='function'&&noMotion())||document.documentElement.dataset.motion==='off'||matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){return false}};
const tempoA=(n,k,o)=>{try{if(!n||tempoStill())return null;n.getAnimations().forEach(a=>{if(a.id==='tempo')a.cancel()});const a=n.animate(k,o);a.id='tempo';return a}catch(e){return null}};
const tempoCup='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8.5 3.5c-.6.9.6 1.6 0 2.5M12 3.5c-.6.9.6 1.6 0 2.5"/></svg>';
const tempoBell='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';
const tempoIc=(k)=>{try{return ic(k)}catch(e){return''}};

/* ---------- the ring: n dots, f = how far round "now" is, marks = extra positions worth a ring ---------- */
function tempoDots(n,f,major,mark){
  const now=Math.max(0,Math.min(n-1,Math.floor(f*n)));let s='';
  const at=(i,r)=>{const a=i/n*Math.PI*2-Math.PI/2;return[(100+r*Math.cos(a)).toFixed(2),(100+r*Math.sin(a)).toFixed(2)]};
  for(let i=0;i<n;i++){if(i===now)continue;const[x,y]=at(i,88),big=major&&i%major===0;
    s+=`<circle cx="${x}" cy="${y}" r="${i<now?(big?2.3:1.45):(big?1.9:1.2)}" class="${i<now?'p':'f'}"/>`}
  if(mark!=null&&mark>=0&&mark<n&&mark!==now){const[x,y]=at(mark,88);s+=`<circle cx="${x}" cy="${y}" r="3.6" class="m"/>`}
  const[x,y]=at(now,88);
  return s+`<circle cx="${x}" cy="${y}" r="4.6" class="n"/>`}
/* the time scale each tab's dial keeps: the day, the month, the week, the year */
function tempoScale(k){const d=new Date(),y=d.getFullYear();
  if(k==='plan'){const n=new Date(y,d.getMonth()+1,0).getDate();return{n,f:(d.getDate()-.5)/n,major:7,sub:`Day ${d.getDate()} of ${n}`}}
  if(k==='work'){const wd=(d.getDay()+6)%7;return{n:28,f:(wd+(d.getHours()*60+d.getMinutes())/1440)/7,major:4,sub:d.toLocaleDateString('en-US',{weekday:'long'})}}
  if(k==='health'||k==='mind'){const doy=Math.round((Date.UTC(y,d.getMonth(),d.getDate())-Date.UTC(y,0,0))/864e5),len=(y%4===0&&y%100!==0)||y%400===0?366:365;
    if(k==='health'){const wk=Math.min(52,Math.ceil(doy/7));return{n:52,f:(wk-.5)/52,major:13,sub:`Week ${wk} of 52`}}
    return{n:60,f:(doy-.5)/len,major:5,sub:`Day ${doy} of ${len}`}}
  return{n:72,f:(d.getHours()*60+d.getMinutes())/1440,major:6,sub:''}}
const tempoHM=m=>{m=Math.max(0,Math.round(m));return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')};
function tempoClock(){const d=new Date();let h=d.getHours();try{if(!db.settings.clock24)h=h%12||12}catch(e){h=h%12||12}return h+':'+String(d.getMinutes()).padStart(2,'0')}
/* "4:00 PM" or "16:00" -> minutes after midnight */
function tempoMin(s){const m=/(\d{1,2}):(\d{2})\s*([AP]M)?/i.exec(s||'');if(!m)return null;let h=+m[1];if(m[3]){h=h%12+(/p/i.test(m[3])?12:0)}return h*60+ +m[2]}
/* what the day dial reads: a countdown to the next thing on the calendar, or the time when nothing is left */
function tempoDay(nx){const d=new Date(),now=d.getHours()*60+d.getMinutes();
  if(nx&&nx.at!=null&&nx.at>=now)return{cap:'Until '+nx.title,v:tempoHM(nx.at-now),sub:'Starts '+nx.when,mark:Math.floor(nx.at/1440*72)};
  return{cap:d.getHours()<12?'Morning':d.getHours()<18?'Afternoon':'Evening',v:tempoClock(),sub:nx?nx.title+' '+nx.when:'Nothing else scheduled',mark:null}}
const tempoNum=v=>esc(v).replace(':','<i class="tempo-col"></i>');
function tempoDayDial(nx,cls){const s=tempoScale('today'),r=tempoDay(nx);
  return`<div class="tempo-dial tempo-big ${cls||''}"${nx?` data-at="${nx.at==null?'':nx.at}" data-title="${esc(nx.title)}" data-when="${esc(nx.when)}"`:''}><svg viewBox="0 0 200 200" aria-hidden="true">${tempoDots(s.n,s.f,s.major,r.mark)}</svg><div class="tempo-well"><small class="tempo-cap">${esc(r.cap)}</small><b class="tempo-n" data-live="1" data-v="${esc(r.v)}">${tempoNum(r.v)}</b>${nx&&nx.id?`<button class="tempo-sub tempo-nx" data-open="${esc(nx.id)}">${tempoBell}<span>${esc(r.sub)}</span></button>`:`<small class="tempo-sub"><span>${esc(r.sub)}</span></small>`}</div></div>`}
function tempoTick(){try{if(!dzIs('tempo')||document.hidden)return;
  document.querySelectorAll('#view .tempo-dial.tempo-big').forEach(dl=>{const nx=dl.dataset.title?{at:dl.dataset.at===''?null:+dl.dataset.at,title:dl.dataset.title,when:dl.dataset.when}:null,r=tempoDay(nx),s=tempoScale('today');
    const n=dl.querySelector('.tempo-n'),c=dl.querySelector('.tempo-cap'),sb=dl.querySelector('.tempo-sub span');
    if(n&&n.dataset.v!==r.v){n.dataset.v=r.v;n.innerHTML=tempoNum(r.v)}if(c&&c.textContent!==r.cap)c.textContent=r.cap;if(sb&&sb.textContent!==r.sub)sb.textContent=r.sub;
    const key=Math.floor(s.f*s.n)+'|'+r.mark;if(dl.dataset.key!==key){dl.dataset.key=key;dl.querySelector('svg').innerHTML=tempoDots(s.n,s.f,s.major,r.mark)}})}catch(e){}}
let tempoTimer=0;

/* ---------- numbers count up to their value instead of appearing ---------- */
function tempoCount(el,delay){if(!el||tempoStill()||el.querySelector('.tempo-pt,.tempo-col'))return;const node=[...el.childNodes].find(c=>c.nodeType===3&&c.textContent.trim());if(!node)return;
  const txt=node.textContent,m=/^(\s*[$−-]?)(\d[\d,]*)(\.\d+)?(\s*)$/.exec(txt);if(!m)return;const to=parseFloat((m[2]+(m[3]||'')).replace(/,/g,''));if(!(to>0)||to>1e6)return;
  const dec=m[3]?m[3].length-1:0,comma=m[2].includes(','),fmt=v=>{let s=v.toFixed(dec);if(comma){const p=s.split('.');p[0]=p[0].replace(/\B(?=(\d{3})+$)/g,',');s=p.join('.')}return m[1]+s+m[4]};
  const t0=performance.now()+(delay||0),D=420;node.textContent=fmt(0);
  const step=t=>{if(!node.isConnected)return;const p=Math.max(0,Math.min(1,(t-t0)/D)),e=1-Math.pow(1-p,3);node.textContent=p>=1?txt:fmt(to*e);if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step)}

/* the dot face draws '.' and ':' as crosses; set them as plain square points instead, and drop thousands commas it has no glyph for */
function tempoDotify(el){if(!el)return;[...el.childNodes].forEach(n=>{if(n.nodeType!==3||!/[.:,]/.test(n.textContent)||!/\d/.test(n.textContent))return;
  const f=document.createDocumentFragment();n.textContent.replace(/,(?=\d{3})/g,'').split(/([.:])/).forEach(t=>{if(t==='.'||t===':'){const i=document.createElement('i');i.className=t==='.'?'tempo-pt':'tempo-col';i.dataset.c=t;f.appendChild(i)}else if(t)f.appendChild(document.createTextNode(t))});n.replaceWith(f)})}
/* ---------- Today, recomposed ---------- */
function tempoUrgent(){let L=[];try{L=db.entries.filter(e=>(e.type==='reminder'||e.type==='task')&&!e.done&&((typeof lvOf==='function'&&lvOf(e)==='Urgent')||(e.due&&dayDiff(e.due)<0)))}catch(e){}
  const u=e=>lvOf(e)==='Urgent'?0:1;return L.sort((a,b)=>u(a)-u(b)||String(a.due||'9').localeCompare(String(b.due||'9')))}
function tempoAlert(){const L=tempoUrgent();if(!L.length)return'';const e=L[0],n=e.due?dayDiff(e.due):null,urg=lvOf(e)==='Urgent';
  const late=n!=null&&n<0?(-n===1?'1 day late':-n+' days late'):n===0?'due today':'';
  const meta=urg?('Urgent'+(late?' · '+late:'')):('Overdue · '+late);
  return`<button class="tempo-alert" ${L.length>1?'data-goto="mind:reminder"':`data-open="${esc(e.id)}"`}><span class="tempo-ab">${tempoBell}</span><span class="tempo-at"><b>${esc(titleOf(e))}</b><small>${esc(meta)}</small></span>${L.length>1?`<span class="tempo-am">+${L.length-1}</span>`:''}${tempoIc('chev')}</button>`}
/* a reminder row becomes a small card: the tick is its on/off pill, the due time is set in dots */
function tempoCard(li){const sid=li.dataset.sid||'',chk=li.querySelector(':scope>.chk'),btn=li.querySelector(':scope>.rowbtn');if(!btn)return null;
  const lv=(/lv-(Urgent|High|Low)/.exec(li.className)||[])[1]||'',sub=(btn.querySelector('.rm-m>span:not(.lvt)')||btn.querySelector('.rm-m')||{textContent:''}).textContent.trim(),late=!!btn.querySelector('.late');
  let e=null;try{e=find(sid)}catch(x){}
  const tm=/(\d{1,2}:\d{2})\s*([AP]M)?/i.exec(sub);let num='',unit='';
  if(tm){num=tm[1];unit=tm[2]||''}
  else if(e&&e.due){const d=new Date(e.due+'T12:00');if(!isNaN(d)){num=String(d.getDate()).padStart(2,'0');unit=d.toLocaleDateString('en-US',{month:'short'})}}
  const c=document.createElement('div');c.className=`tempo-cd row${lv?' lv-'+lv:''}${late?' tempo-late':''}${li.classList.contains('done')?' done':''}`;c.dataset.sid=sid;
  c.innerHTML=`<div class="tempo-ct"></div>${lv==='Urgent'||lv==='High'||late?`<span class="tempo-lv">${lv==='Urgent'?'Urgent':late?'Late':'High'}</span>`:''}`;
  if(chk){chk.classList.add('tempo-tg');c.firstChild.appendChild(chk)}
  btn.classList.add('tempo-cb');const m=btn.querySelector('.rm-m');
  const n=document.createElement('b');n.className='tempo-cn';n.innerHTML=num?`${tempoNum(num)}${unit?`<small>${esc(unit)}</small>`:''}`:'<small>No date</small>';
  if(m){m.querySelectorAll('.lvt').forEach(x=>x.remove());btn.insertBefore(n,m);if(!m.textContent.trim())m.textContent=e&&e.type==='task'?'Task':'Reminder'}else btn.appendChild(n);
  c.appendChild(btn);return{c,rank:lv==='Urgent'?0:late?1:lv==='High'?2:3}}
function tempoHabit(h){let n=h.querySelector('.tempo-hn');const sm=h.querySelector('small');if(!sm)return;if(!n){n=document.createElement('i');n.className='tempo-hn';h.insertBefore(n,sm)}
  const t=sm.textContent.trim(),m=/^(\d+)\s*\/\s*(\d+)/.exec(t),v=m?m[1]+'/'+m[2]:(/^done/i.test(t)||h.classList.contains('on'))?'1/1':'0/1';if(n.textContent!==v)n.textContent=v;if(m&&sm.textContent.trim()===v)sm.textContent='Tap to add'}
function tempoToday(el){
  const q=s=>el.querySelector(s),scene=q(':scope>.sgscene'),cap=q(':scope>.sgcap'),hero=q(':scope>.hero.h-today'),bento=q(':scope>.sgbento');
  const sec=s=>{const n=q(s);return n?n.closest('section.sec'):null};
  /* the next thing on the calendar, read from the summary the app already built */
  let nx=null;try{const p=hero&&hero.querySelector('.ts-pill');if(p&&!/^\s*nothing/i.test(p.textContent)){const b=p.querySelector('b'),t=b?b.textContent.trim():'',w=p.textContent.replace(t,'').trim();nx={id:p.dataset.open||'',title:t.length>22?t.slice(0,21).trim()+'…':t,when:w,at:tempoMin(w)}}}catch(e){}
  const top=document.createElement('div');top.className='tempo-top';
  top.innerHTML=`${tempoAlert()}${tempoDayDial(nx)}<div class="tempo-ctl"><button class="tempo-k" data-add="task">${tempoIc('task')}<span>Task</span></button><button class="tempo-k tempo-kp" data-add="food">${tempoIc('food')}<span>Log food</span></button><button class="tempo-k" data-cafdd="">${tempoCup}<span>Caffeine</span></button></div>`;
  (cap||scene).after(top);
  /* coming up: reminders and deadlines in one rail */
  const rs=sec('ul.rml'),ds=sec('.dls'),cards=[];
  if(rs)rs.querySelectorAll('ul.rml>li.row').forEach(li=>{const c=tempoCard(li);if(c)cards.push(c)});
  const dls=ds?[...ds.querySelectorAll('.dls>.dl')]:[];
  let after=top;
  if(cards.length||dls.length){const s=document.createElement('section');s.className='sec tempo-up';
    const all=rs&&rs.querySelector('.sec-h .link');
    s.innerHTML=`<div class="sec-h"><h2>Coming up</h2><small class="tempo-ct2">${cards.length+dls.length} open</small><span class="tempo-sp"></span><button class="tempo-plus" data-add="reminder" aria-label="New reminder">${tempoIc('plus')}</button></div><div class="tempo-rail"></div>`;
    const rail=s.lastChild;if(all){all.classList.add('tempo-all');s.firstChild.insertBefore(all,s.firstChild.lastChild)}
    cards.sort((a,b)=>a.rank-b.rank);
    cards.filter(c=>c.rank<3).forEach(c=>rail.appendChild(c.c));
    dls.forEach(d=>{const sm=d.querySelector('.dl-s'),t=sm?sm.textContent.split('·'):[],p=document.createElement('span');p.className='tempo-pl';p.textContent=(t[1]||t[0]||'Due').trim();if(sm&&t[1])sm.textContent=t[0].trim();d.prepend(p);d.classList.add('tempo-cd');rail.appendChild(d)});
    cards.filter(c=>c.rank>=3).forEach(c=>rail.appendChild(c.c));
    after.after(s);after=s;if(rs)rs.classList.add('tempo-gone');if(ds)ds.classList.add('tempo-gone')}
  /* habits: a rail of cards with an on/off pill */
  const hs=sec('.habits')||sec('.hsugg');
  if(hs){hs.classList.add('tempo-hab');hs.querySelectorAll('.habit[data-habit]').forEach(tempoHabit);
    /* a habit updates in place when tapped: keep its dot reading in step */
    try{const hb=hs.querySelector('.habits');if(hb)new MutationObserver(()=>hb.querySelectorAll('.habit[data-habit]').forEach(tempoHabit)).observe(hb,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class']})}catch(e){}after.after(hs);after=hs}
  /* the numbers: one panel of cells */
  if(bento){const s=document.createElement('section');s.className='sec tempo-num';s.innerHTML='<div class="sec-h"><h2>Numbers</h2><small class="tempo-ct2">today</small></div>';s.appendChild(bento);
    bento.querySelectorAll('.sgt .n').forEach(tempoDotify);const acts=bento.querySelector('.sgacts');if(acts)acts.classList.add('tempo-gone');
    after.after(s);after=s}
  const bk=q(':scope>.banner');if(bk)after.after(bk)}

/* ---------- the other tabs: the hero becomes a small dial with its readings beside it ---------- */
function tempoHero(k,el){
  const sub=el.querySelector(':scope>.sgscene .sg2>i');
  if(sub){let t='';if(k==='plan')t=new Date().toLocaleDateString('en-US',{month:'long'});else{const on=el.querySelector(':scope>.chips .chip.on');if(on)t=on.textContent.trim()}const l1=el.querySelector(':scope>.sgscene .sgl:not(.sg2)>i');sub.textContent=t;if(!t||(l1&&l1.textContent.trim()===t))sub.parentNode.hidden=true}
  const chips=el.querySelector(':scope>.chips');if(chips)chips.classList.add('tempo-seg');
  el.querySelectorAll(':scope>.hero:not(.sgoff)').forEach(h=>{
    const cap=h.querySelector(':scope>.cap'),big=h.querySelector(':scope>.big'),lead=h.querySelector(':scope>.lead'),st=h.querySelector(':scope>.hero-stats'),ac=h.querySelector(':scope>.hero-actions');
    if(ac){ac.classList.add('tempo-ctl');[...ac.children].forEach(b=>{if(b.matches('button,a,label')){b.classList.add('tempo-k');if(b.matches('.light'))b.classList.add('tempo-kp');
      [...b.childNodes].forEach(n=>{if(n.nodeType===3&&n.textContent.trim()){const s=document.createElement('span');s.textContent=n.textContent.trim();n.replaceWith(s)}})}});
      if(!ac.querySelector('.tempo-kp')&&ac.firstElementChild)ac.firstElementChild.classList.add('tempo-kp');ac.dataset.n=ac.children.length;const kp=ac.querySelector('.tempo-kp');if(ac.children.length===3&&kp===ac.firstElementChild)ac.children[1].after(kp)}
    if(!big||big.querySelector('button,input,svg'))return;
    const s=tempoScale(k),len=big.textContent.trim().length;
    const hd=document.createElement('div');hd.className='tempo-hd';
    hd.innerHTML=`<div class="tempo-dial tempo-mid"><svg viewBox="0 0 200 200" aria-hidden="true">${tempoDots(s.n,s.f,s.major)}</svg><div class="tempo-well"></div></div><div class="tempo-hs"></div>`;
    const well=hd.firstChild.lastChild,hs=hd.lastChild;
    if(cap)well.appendChild(cap);big.classList.add('tempo-n');tempoDotify(big);big.dataset.len=len<=2?'s':len<=4?'m':len<=6?'l':'x';well.appendChild(big);
    well.insertAdjacentHTML('beforeend',`<small class="tempo-sub"><span>${esc(s.sub)}</span></small>`);
    if(lead&&cap&&lead.textContent.trim().split(/\s+/).length<=2){cap.textContent=cap.textContent.trim()+' '+lead.textContent.trim();lead.remove()}
    else if(lead)hs.appendChild(lead);if(st)hs.appendChild(st);
    h.prepend(hd);h.classList.add('tempo-hx')})}

/* ---------- the tab bar: the white capsule slides, the icons make room ---------- */
const tempoPos=new WeakMap();
function tempoInd(instant){const on=document.querySelector('#tabs button.on'),ind=document.getElementById('ind');if(!on||!ind)return;
  delete ind.dataset.y;ind.style.height='';
  const x=on.offsetLeft,w=on.offsetWidth,from=ind.dataset.x===undefined?x:Number(ind.dataset.x);
  ind.style.width=w+'px';ind.dataset.x=x;ind.getAnimations?.().forEach(a=>a.cancel());ind.style.transform=`translateX(${x}px)`;
  const still=instant||tempoStill();
  document.querySelectorAll('#tabs button').forEach(b=>{const l=b.offsetLeft,was=tempoPos.get(b);tempoPos.set(b,l);b.getAnimations?.().forEach(a=>a.cancel());
    if(!still&&was!=null&&was!==l)tempoA(b,[{transform:`translateX(${was-l}px)`},{transform:'none'}],{duration:320,easing:tempoOUT})});
  if(still||from===x)return;
  tempoA(ind,[{transform:`translateX(${from}px)`},{transform:`translateX(${x}px)`}],{duration:320,easing:tempoOUT});
  tempoA(on.querySelector('span'),[{opacity:0,transform:'translateX(-6px)'},{opacity:1,transform:'none'}],{duration:220,delay:110,easing:tempoOUT,fill:'backwards'})}
{const _mi=moveInd;moveInd=function(instant){let own=false;try{own=dzIs('tempo')&&document.documentElement.dataset.lay==='port'}catch(e){}if(!own)return _mi.apply(this,arguments);return tempoInd(instant)}}

/* ---------- sheets ---------- */
const TEMPO_SUB={Add:'Pick what to log',Settings:'This phone only',Caffeine:'What is in your system',Design:'Thirteen ways to look'};
function tempoSheet(el){try{
  const body=el.querySelector('#sheetBody'),h=body&&body.querySelector('.sh-h');if(!h)return;
  const x=h.querySelector('.x');if(x&&!x.dataset.tempo){x.dataset.tempo='1';if(!h.querySelector('[data-back]'))x.innerHTML=tempoIc('chev')}
  const h3=h.querySelector('h3'),lhs=h.querySelector('.lhs');
  if(h3&&lhs&&!lhs.querySelector('.tempo-sh2')){const t=h3.textContent.trim(),s=TEMPO_SUB[t]||(/^(new|add|edit|log)\b/i.test(t)?'':'');if(s)lhs.insertAdjacentHTML('beforeend',`<small class="tempo-sh2">${esc(s)}</small>`)}
  if(!el.dataset.tempoIn||Date.now()-(+el.dataset.tempoIn)>700){el.dataset.tempoIn=Date.now();
    tempoA(el,[{opacity:0,transform:'translateY(36px)'},{opacity:1,transform:'none'}],{duration:340,easing:tempoOUT});
    [...body.children].slice(0,9).forEach((c,i)=>tempoA(c,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:260,delay:90+i*28,easing:tempoOUT,fill:'backwards'}))}
}catch(e){console.error(e)}}

DESIGNS.tempo={
  name:'Tempo',note:'A dial for the day, round controls, card rails',chrome:'#1C1B19',
  sw:['#1C1B19','#2B2A27','#FF5A1F','#F1EEE8'],
  scene(k){let l1,l2='';const d=new Date();
    if(k==='today'){l1=d.toLocaleDateString('en-US',{weekday:'long'});l2=d.getDate()+' '+d.toLocaleDateString('en-US',{month:'long'})}else{l1=TABS[k].title;l2=' '}
    return`<div class="sgscene dz tempo-sc" data-k="${k}"><div class="sghd"><header class="sgh"><span class="sgl"><i>${esc(l1)}</i></span><span class="sgl sg2"><i>${esc(l2)}</i></span></header></div></div><div class="sgcap"><i></i></div>`},
  enter(){clearInterval(tempoTimer);tempoTimer=setInterval(tempoTick,15000);setTimeout(()=>{try{moveInd(true)}catch(e){}},0)},
  leave(){clearInterval(tempoTimer);tempoTimer=0;try{document.querySelectorAll('#tabs button').forEach(b=>{b.getAnimations?.().forEach(a=>a.cancel());tempoPos.delete(b)});const ind=document.getElementById('ind');if(ind){ind.getAnimations?.().forEach(a=>a.cancel());delete ind.dataset.x}
    const sh=document.querySelector('.sheet');if(sh)delete sh.dataset.tempoIn;setTimeout(()=>{try{moveInd(true)}catch(e){}},0)}catch(e){}},
  pane(k,el){if(k==='today')tempoToday(el);else tempoHero(k,el)},
  sheet(el){tempoSheet(el)},
  /* arriving on a tab: the headline and the parts settle upward in order, the ring lights clockwise, the numbers count */
  arrive(v,from,delay,light){const d0=delay||0;
    v.querySelectorAll(':scope>.sgscene .sgl>i').forEach((n,i)=>tempoA(n,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:280,delay:d0+i*40,easing:tempoOUT,fill:'backwards'}));
    const opening=!!document.getElementById('sgx'),kids=[];v.querySelectorAll(':scope>*:not(.sgscene):not(.sgcap)').forEach(n=>{if(n.matches('.tempo-top'))kids.push(...n.children);else kids.push(n)});
    kids.filter(n=>n.offsetParent&&!((light||opening)&&n.matches('.tempo-dial'))&&n.getBoundingClientRect().top<innerHeight).slice(0,7).forEach((n,i)=>tempoA(n,[{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:300,delay:d0+70+i*36,easing:tempoOUT,fill:'backwards'}));
    v.querySelectorAll('.tempo-dial').forEach(dl=>{if(opening&&dl.matches('.tempo-big'))return;if(dl.getBoundingClientRect().top>innerHeight)return;const cs=[...dl.querySelectorAll('circle')],n=cs.length;
      cs.forEach((c,i)=>tempoA(c,[{opacity:0},{opacity:1}],{duration:140,delay:d0+120+(c.matches('.n,.m')?360:i/n*340),fill:'backwards'}));
      dl.querySelectorAll('.tempo-n').forEach(b=>tempoCount(b,d0+120))});
    if(!light)v.querySelectorAll('.tempo-num .sgt .n').forEach(b=>{if(b.getBoundingClientRect().top<innerHeight)tempoCount(b,d0+200)});
    v.querySelectorAll('.sgbar i').forEach(b=>tempoA(b,[{transform:'scaleX(0)'},{transform:'none'}],{duration:420,delay:d0+260,easing:tempoOUT,fill:'backwards'}));
    return true},
  /* the opening: the dial alone on the page; its dots light clockwise up to now, the marker runs round to its place,
     the reading counts up, then the dial moves to where it lives and the rest of the page settles in under it */
  intro(el,api){
    const real=document.querySelector('#view .tempo-dial.tempo-big'),rr=real&&real.getBoundingClientRect();
    let nx=null;if(real&&real.dataset.title)nx={at:real.dataset.at===''?null:+real.dataset.at,title:real.dataset.title,when:real.dataset.when};
    el.innerHTML=`<div class="tempo-cv"></div><div class="tempo-ix">${tempoDayDial(nx)}</div>`;
    const cv=el.firstChild,box=el.lastChild,dial=box.firstChild;
    if(tempoStill()){api.reveal(0);api.A(el,[{opacity:1},{opacity:0}],{duration:240,delay:160,fill:'forwards'});return 420}
    const D=rr&&rr.width?rr.width:Math.min(300,api.W-80),cx=api.W/2,cy=api.H/2-24;
    box.style.cssText=`left:${cx-D/2}px;top:${cy-D/2}px;width:${D}px;height:${D}px`;
    const dots=[...dial.querySelectorAll('circle:not(.n):not(.m)')],mark=dial.querySelector('circle.n'),ev=dial.querySelector('circle.m'),well=dial.querySelector('.tempo-well'),s=tempoScale('today');
    api.A(dial,[{opacity:0,transform:'scale(.96)'},{opacity:1,transform:'none'}],{duration:320,easing:tempoOUT,fill:'backwards'});
    const SW=760;
    dots.forEach((c,i)=>api.A(c,[{opacity:0},{opacity:1}],{duration:120,delay:220+i/dots.length*SW,fill:'backwards'}));
    if(ev)api.A(ev,[{opacity:0},{opacity:1}],{duration:200,delay:220+SW,fill:'backwards'});
    [...well.children].forEach((n,i)=>api.A(n,[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:280,delay:300+i*70,easing:tempoOUT,fill:'backwards'}));
    const turn=Math.floor(s.f*s.n)/s.n*360;mark.style.transformOrigin='100px 100px';
    api.A(mark,[{transform:`rotate(${-turn}deg)`,opacity:0},{transform:`rotate(${-turn}deg)`,opacity:1,offset:.1},{transform:'rotate(0deg)',opacity:1}],{duration:SW*Math.max(.35,s.f)+120,delay:220,easing:'cubic-bezier(.65,0,.35,1)',fill:'backwards'});
    const T=1320;let to='translateY(-12px)',landed=false;
    if(rr&&rr.width&&rr.top>0&&rr.bottom<api.H+40){to=`translate(${rr.left+rr.width/2-cx}px,${rr.top+rr.height/2-cy}px)`;landed=true}
    api.A(box,[{transform:'none'},{transform:to}],{duration:420,delay:T,easing:'cubic-bezier(.65,0,.35,1)',fill:'forwards'});
    api.A(cv,[{opacity:1},{opacity:0}],{duration:360,delay:T+140,easing:tempoOUT,fill:'forwards'});
    api.A(box,[{opacity:1},{opacity:0}],{duration:landed?120:260,delay:T+(landed?430:120),fill:'forwards'});
    api.reveal(T+120);
    return T+560}
};

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-tempo">
@import url('https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&display=swap');
@font-face{font-family:"TempoDot";src:url(data:font/woff2;base64,${typeof D8_FONT==='string'?D8_FONT:''}) format("woff2");font-weight:100 900;font-display:swap}
${P}{
  --bg:#1C1B19; --surface:#2B2A27; --surface2:#353330; --line:rgb(255 255 255 / 0.08); --ink:#F1EEE8; --ink2:#D8D4CC; --muted:#ABA79E;
  --accent:#FF5A1F; --accent-ink:#F1EEE8;
  --paper:#2B2A27; --paper-ink:#F1EEE8; --paper-sub:#ABA79E; --paper-2:#353330; --paper-line:rgb(255 255 255 / 0.09);
  --ptile:#F1EEE8; --ptile-ink:#1A1917; --ptile-sub:#ABA79E;
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --bar:#F1EEE8; --bar-ink:#ABA79E; --late:#FF7468; --soon:#F2B04A; --good:#4CC47F;
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:#2B2A27; --pf2:#2B2A27; --pin:#353330; --pin2:#353330; --pedge:transparent; --pedge2:transparent;
  --sh0:#1C1B19; --sh1:#1C1B19; --sh2:#1C1B19; --sh3:#1C1B19;
  --sgf:'Geist',-apple-system,BlinkMacSystemFont,'SF Pro Text','SF Pro Display','Inter',system-ui,'Segoe UI',Roboto,sans-serif;
  --serif:var(--sgf); --ui:var(--sgf); --mono:var(--sgf); --dot:var(--sgf);
  --tempo-mono:${tempoMono};
  --tempo-dot:"TempoDot",${tempoMono};
  --tempo-well-bg:#171614;
  --tempo-raise:inset 0 1px 0 rgb(255 255 255 / .08),0 0 0 1px rgb(0 0 0 / 0.08),0 1px 2px rgb(0 0 0 / 0.13),0 12px 24px -14px rgb(0 0 0 / 0.62);
  --tempo-disc:inset 0 1px 0 rgb(255 255 255 / .08),0 0 0 1px rgb(0 0 0 / 0.10),0 1px 2px rgb(0 0 0 / 0.21),0 8px 16px -8px rgb(0 0 0 / 0.68);
  --tempo-well:inset 0 1px 2px rgb(0 0 0 / 0.31),inset 0 0 0 1px rgb(255 255 255 / 0.04),0 1px 0 rgb(255 255 255 / .05);
  --tempo-urgent:#D7261E; --tempo-urgent-text:#FF7468; --tempo-high:#E8930C; --tempo-high-text:#F2B04A; --tempo-low:#8793A8; --tempo-low-text:#A5B5D1;
  --tempo-caf:#D9863F; --tempo-caf-text:#E5A064;
  
  color-scheme:dark;
}
/* ---------- plumbing: every colour the base skin hard-codes points at this palette ---------- */
${P},${P} body{background:var(--bg)!important;color:var(--ink)}
${P} #boot0{background:var(--bg)!important;color:var(--bg)!important}
${P} body{font-family:var(--sgf);font-weight:400;letter-spacing:-.005em}
${P} body::before{background:linear-gradient(to bottom,rgb(28 27 25 / .94),transparent)!important}
${P} :focus-visible{outline:2px solid #F1EEE8;outline-offset:2px}
${P} .badge{background:var(--tempo-urgent);color:#fff;box-shadow:0 0 0 2px var(--surface)!important;font:600 11px var(--sgf)}
${P} #view .pane>:not(.tempo-top){--accent:#F1EEE8;--accent-ink:#1A1917}
${P} .fdw-d.on{color:var(--accent-ink)!important}
${P} .wrap .scrim{background:rgb(0 0 0 / .62)}
${P} .grab{background:rgb(255 255 255 / 0.15)}
${P} .toast{background:#F1EEE8!important;color:#1A1917!important;box-shadow:0 12px 24px -10px rgb(0 0 0 / 0.70)!important;border:0!important;border-radius:var(--r-pill)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;font:500 14px var(--sgf)}
${P} .toast.act button{background:#2B2A27;color:#F1EEE8;border-radius:var(--r-pill);font-weight:600}
${P} .lv-Urgent{--imp:var(--tempo-urgent-text)}${P} .lv-High{--imp:var(--tempo-high-text)}${P} .lv-Low{--imp:var(--tempo-low-text)}
${P} .lvpick .sw-Low{--lc:var(--tempo-low-text)}${P} .lvpick .sw-High{--lc:var(--tempo-high-text)}${P} .lvpick .sw-Urgent{--lc:var(--tempo-urgent-text)}
${P} .cg-l{stroke:var(--tempo-caf)}${P} .cg-l.hot{stroke:var(--tempo-urgent)}${P} .cg-wired{fill:var(--tempo-urgent)}
${P} .cg-dot{fill:var(--tempo-caf);stroke:var(--surface)}
${P} .cg-m.rdy path{stroke:var(--good)}${P} .cg-m.rdy text{fill:var(--good)}
${P} .cg-m.bed path{stroke:var(--tempo-low-text)}${P} .cg-m.bed text{fill:var(--tempo-low-text)}
${P} .cg-z circle{fill:var(--tempo-low-text)}${P} .cg-z svg path{fill:var(--surface)}
${P} .cg-as{color:var(--tempo-low-text)}
${P} .caf-di{background:var(--tempo-well-bg);box-shadow:var(--tempo-well);color:#F1EEE8}
${P} .caf-rc svg{color:var(--tempo-caf-text)}
${P} .caf-l button[aria-pressed="true"]{background:#F1EEE8;color:#2B2A27}
${P} .caf-l button[aria-pressed="true"] *{color:inherit}
${P} .caf-l button[aria-pressed="true"] .caf-di{background:#2B2A27;color:#F1EEE8;box-shadow:none}
${P} .wd i.has{color:var(--accent-ink)}
${P} .wd.on span{color:#ABA79E}
${P} .ilq{background:var(--tempo-urgent);color:#fff;box-shadow:none}
${P} .jw-in button{background:#F1EEE8;color:#1A1917;box-shadow:none}
${P} #tryNext{background:#F1EEE8!important;color:#1A1917!important;border-radius:var(--r-pill)!important;font-weight:600!important}
${P} .nbrail{background:var(--bar);color:var(--bar-ink)}
${P} .mot .mi,${P} .qbi{color:#F1EEE8}
${P} .tip{background:#F1EEE8;color:#1A1917}
${P} em{font-style:normal;color:inherit}
/* ---------- type: one grotesk at 400, 500 and 600; mono for small labels; dots for numbers ---------- */
${P} h2,${P} :is(#top,#view) h2{font:600 20px/1.2 var(--sgf);letter-spacing:-.02em;color:#F1EEE8}
${P} h2 em{font:inherit;color:inherit}
${P} h3{font:600 22px/1.15 var(--sgf);letter-spacing:-.025em}
${P} h4,${P} .card h4{font-weight:600}
${P} .rt,${P} .dl-t{font-weight:500}
${P} .cap,${P} .small,${P} .hint{letter-spacing:0}
${P} :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b){font-weight:600!important;letter-spacing:-.02em!important;font-variant-numeric:tabular-nums}
/* ---------- the page head: two lines, the second one grey ---------- */
${P} .sgscene.dz{height:auto;background:transparent;contain:none;overflow:visible;padding:calc(var(--tb,62px) + 4px) 20px 0}
${P} .sgscene.dz .sghd{position:relative;left:auto;right:auto;top:auto;opacity:1!important;transform:none!important;animation:none!important}
${P} .sghd .sgl{overflow:visible;padding:0;margin:0}
${P} .sghd .sgl>i{font:600 34px/1.1 var(--sgf);letter-spacing:-.035em;color:#F1EEE8;text-shadow:none}
${P} .sghd .sgl.sg2>i{color:#8F8B82;min-height:37px}
${P} .sgcap{display:none}
${P} .pane>.sgscene+.sgcap+*{margin-top:20px}
/* ---------- top bar: small round raised buttons ---------- */
${P} .top,${P}.sg-over .top{background:transparent!important;box-shadow:none}
${P}.sg-over .top{background:var(--bg)!important;box-shadow:0 1px 0 rgb(0 0 0 / 0.18)}
${P} #top .ib,${P}:not(.sg-over) #top .ib{width:44px;height:44px;border-radius:50%;background:#2B2A27!important;color:#F1EEE8!important;box-shadow:var(--tempo-disc)!important;transition:transform .12s ${tempoOUT}}
${P} #top .ib:active{transform:scale(.92)}
${P} #top .av,${P}:not(.sg-over) #top .av{background:#F1EEE8;color:#1A1917;box-shadow:var(--tempo-disc)}
${P} #top .hello h1,${P} #top .hello h1 em,${P}:not(.sg-over) #top .hello h1,${P}:not(.sg-over) #top .hello h1 em{color:#F1EEE8!important;font-weight:600!important;letter-spacing:-.02em}
${P} #top .hello .cap,${P}:not(.sg-over) #top .hello .cap,${P} #top .hello h1 .hl1{color:var(--muted)!important;font-family:var(--tempo-mono);font-size:12px}
${P}:not(.sg-over) #top .hello{opacity:0}
${P} #top .hello{transition:opacity .18s}
/* ---------- the dial ---------- */
${P} .tempo-dial{position:relative;flex:none;border-radius:50%;background:linear-gradient(155deg,#363431 10%,#262523 90%);
  box-shadow:inset 0 1px 0 rgb(255 255 255 / .08),0 0 0 1px rgb(0 0 0 / 0.08),-8px -10px 22px rgb(255 255 255 / .05),0 2px 3px rgb(0 0 0 / 0.13),12px 22px 36px -10px rgb(0 0 0 / 0.62)}
${P} .tempo-dial>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
${P} .tempo-dial circle.p{fill:#F1EEE8}${P} .tempo-dial circle.f{fill:#67635C}${P} .tempo-dial circle.n{fill:#FF5A1F}
${P} .tempo-dial circle.m{fill:none;stroke:#F1EEE8;stroke-width:1.6}
${P} .tempo-well{position:absolute;inset:16%;border-radius:50%;background:#1F1E1C;box-shadow:inset 2px 3px 8px rgb(0 0 0 / 0.26),inset -2px -3px 6px rgb(255 255 255 / .05);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#F1EEE8;text-align:center;padding:0 10px}
${P} .tempo-n,${P} #view .tempo-n{font-family:var(--tempo-dot)!important;font-weight:500!important;letter-spacing:.02em!important;font-variant-numeric:tabular-nums;line-height:1;color:#F1EEE8;margin:0;display:flex;align-items:center;justify-content:center}
${P} .tempo-pt{display:inline-block;width:.12em;height:.12em;margin:0 .1em;background:currentColor;align-self:flex-end;vertical-align:baseline}
${P} .tempo-col{display:block;width:.12em;height:.46em;margin:0 .12em;background:linear-gradient(currentColor,currentColor) top/100% .12em no-repeat,linear-gradient(currentColor,currentColor) bottom/100% .12em no-repeat}
${P} .tempo-cap,${P} .tempo-well .cap{font:500 12px/1.2 var(--tempo-mono);letter-spacing:0;color:#ABA79E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;text-transform:none}
${P} .tempo-sub{font:500 12px/1.2 var(--tempo-mono);color:#ABA79E;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;max-width:100%;background:none;padding:0;border:0}
${P} .tempo-sub span{overflow:hidden;text-overflow:ellipsis}
${P} .tempo-sub svg{width:13px;height:13px;flex:none}
${P} .tempo-nx{min-height:44px;margin:-8px 0 -22px;padding:0 10px;border-radius:var(--r-pill);color:#ABA79E}
${P} .tempo-nx:active{color:#F1EEE8}
${P} .tempo-big{width:max(228px,min(288px,calc(100vw - 102px),calc(100dvh - 412px)));aspect-ratio:1;margin:0 auto}
${P} .tempo-big .tempo-n{font-size:clamp(46px,14vw,60px);margin:12px 0 14px}
${P} .tempo-top{display:flex;flex-direction:column;align-items:stretch}
/* ---------- the alarm: the one loud thing on the page ---------- */
${P} .tempo-alert{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;align-items:center;gap:12px;min-height:64px;margin:0 0 20px;padding:10px 14px 10px 10px;border-radius:var(--r-lg);background:var(--tempo-urgent);color:#fff;text-align:left;
  box-shadow:inset 0 1px 0 rgb(255 255 255 / .22),0 1px 2px rgb(0 0 0 / 0.42),0 14px 24px -14px rgb(90 12 8 / .6);transition:transform .12s ${tempoOUT}}
${P} .tempo-alert:active{transform:scale(.98)}
${P} .tempo-ab{width:44px;height:44px;border-radius:50%;background:#fff;color:var(--tempo-urgent-text);display:grid;place-items:center;box-shadow:0 1px 2px rgb(60 8 4 / .3)}
${P} .tempo-ab svg{width:20px;height:20px}
${P} .tempo-at{display:grid;gap:2px;min-width:0}
${P} .tempo-at b{font:600 16px/1.25 var(--sgf);letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${P} .tempo-alert .tempo-at small{font:500 12px/1.3 var(--tempo-mono);color:#fff!important}
${P} .tempo-am{font:500 12px var(--tempo-mono);padding:4px 8px;border-radius:var(--r-pill);background:rgb(0 0 0 / .22);color:#fff}
${P} .tempo-alert>svg.i{width:18px;height:18px;transform:rotate(-90deg);opacity:.9}
/* ---------- round controls ---------- */
${P} .tempo-ctl,${P} .hero .hero-actions.tempo-ctl{display:flex;justify-content:center;align-items:flex-start;gap:28px;margin:24px 0 0;padding:0;border:0;flex-wrap:nowrap}
${P} .tempo-k,${P} .hero .pill.tempo-k{display:grid;justify-items:center;align-content:start;gap:8px;width:72px;min-width:72px;height:auto;min-height:44px;padding:0;margin:8px 0 0;border-radius:0;background:none!important;box-shadow:none!important;color:#ABA79E!important;font:500 12px/1.2 var(--tempo-mono)!important;letter-spacing:0;white-space:nowrap;overflow:visible;flex:none;-webkit-tap-highlight-color:transparent}
${P} .tempo-k>svg{box-sizing:content-box;width:22px;height:22px;padding:19px;border-radius:50%;background:#2B2A27;color:#F1EEE8!important;box-shadow:var(--tempo-disc);stroke-width:1.9;transition:transform .12s ${tempoOUT};margin:0}
${P} .tempo-k>span{color:#ABA79E}
${P} .tempo-k.tempo-kp,${P} .hero .pill.tempo-k.tempo-kp{margin-top:0;width:80px;min-width:80px}
${P} .tempo-k.tempo-kp>svg{width:26px;height:26px;padding:25px;background:#FF5A1F;color:#F1EEE8!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .38),inset 0 -1px 0 rgb(255 255 255 / 0.12),0 1px 2px rgb(0 0 0 / 0.47),0 14px 22px -10px rgb(70 30 14 / .55)}
${P} .tempo-k:active>svg{transform:scale(.93);box-shadow:inset 0 1px 3px rgb(0 0 0 / 0.47),0 0 0 1px rgb(0 0 0 / 0.10)}
${P} .tempo-k.tempo-kp:active>svg{box-shadow:inset 0 2px 4px rgb(80 24 4 / .4)}
${P} .tempo-gone{display:none!important}
/* ---------- section heads ---------- */
${P} .pane>section.sec,${P} #dayPane>section.sec{margin-top:32px}
${P} .sec-h{min-height:44px;margin:0 0 8px;gap:8px;align-items:center}
${P} .sec-h .tempo-ct2{font:500 12px var(--tempo-mono);color:#ABA79E;margin-top:5px}
${P} .sec-h .tempo-sp{flex:1}
${P} .sec-h .link,${P} #view .card-s .link,${P} .link{min-height:44px;padding:0 4px;background:none!important;box-shadow:none!important;color:#F1EEE8;font:500 14px var(--sgf);border-radius:var(--r-pill);text-decoration:none}
${P} .sec-h .link{padding:0 16px;height:44px;min-height:44px;margin:0;background:#2B2A27!important;box-shadow:var(--tempo-disc)!important;position:relative}
${P} .sec-h .link svg{width:15px;height:15px}
${P} .tempo-plus{width:44px;height:44px;border-radius:50%;background:#2B2A27;color:#F1EEE8;box-shadow:var(--tempo-disc);display:grid;place-items:center;flex:none;transition:transform .12s ${tempoOUT}}
${P} .tempo-plus svg{width:18px;height:18px}
${P} .tempo-plus:active,${P} .sec-h .link:active{transform:scale(.93)}
${P} :is(.tempo-up,.tempo-num) .sec-h h2::after{display:none!important}
/* ---------- rails of small cards ---------- */
${P} .tempo-rail{display:flex;gap:12px;margin:0 -16px;padding:4px 16px 22px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x proximity;scroll-padding:0 16px;-webkit-overflow-scrolling:touch;scrollbar-width:none;grid-template-columns:none}
${P} .tempo-rail::-webkit-scrollbar{display:none}
${P} .tempo-up,${P} .tempo-hab{margin-bottom:-22px}
${P} .tempo-cd,${P} #view .dl.tempo-cd{position:relative;flex:none;width:156px;height:176px;padding:10px 14px 14px;border-radius:var(--r-lg);background:#2B2A27!important;color:#F1EEE8;box-shadow:var(--tempo-raise)!important;scroll-snap-align:start;display:flex;flex-direction:column;align-items:flex-start;text-align:left;overflow:hidden;border:0;transition:transform .14s ${tempoOUT}}
${P} .tempo-cd:active{transform:scale(.975)}
${P} .tempo-ct{height:44px;display:flex;align-items:center;flex:none}
${P} .tempo-cd .chk.tempo-tg{width:auto;height:44px;min-width:44px;padding:0;margin:0;display:flex;align-items:center;background:none;box-shadow:none;border:0}
${P} .tempo-cd .chk.tempo-tg i{display:none}
${P} .tempo-cd .chk.tempo-tg::before,${P} .tempo-pl,${P} .tempo-hab .habit::before{content:"To do";display:inline-flex;align-items:center;height:28px;padding:0 12px;border-radius:var(--r-pill);background:#3B3935;color:#D8D4CC;font:500 12px/1 var(--sgf);box-shadow:inset 0 1px 1px rgb(0 0 0 / 0.21);white-space:nowrap}
${P} .tempo-cd .chk.tempo-tg.on::before,${P} .tempo-hab .habit.on::before{content:"Done";background:#F1EEE8;color:#1A1917;box-shadow:none}
${P} .tempo-pl{margin:8px 0;flex:none;background:#F1EEE8;color:#1A1917;box-shadow:none}
${P} .tempo-cb{display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-end;gap:0;flex:1;width:100%;min-width:0;min-height:0;padding:0;margin:0;background:none;text-align:left;color:inherit}
${P} .tempo-cd .rt,${P} .tempo-cd .dl-t{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font:500 13px/1.3 var(--sgf);color:#ABA79E;letter-spacing:0;white-space:normal;margin:0;text-decoration:none;flex:none;max-height:34px}
${P} .tempo-cn,${P} #view .dl.tempo-cd .cd-l{display:flex;align-items:baseline;gap:6px;font:500 30px/1 var(--tempo-dot)!important;letter-spacing:.02em!important;color:#F1EEE8;margin:8px 0 8px;font-variant-numeric:tabular-nums;white-space:nowrap}
${P} #view .dl.tempo-cd .cd-l span{font:inherit!important;letter-spacing:inherit!important}
${P} .tempo-cn small,${P} #view .dl.tempo-cd .cd-l small{font:500 12px var(--tempo-mono)!important;letter-spacing:0!important;color:#ABA79E}
${P} .tempo-cd .rm-m,${P} .tempo-cd .dl-s{display:block;font:500 12px/1.2 var(--tempo-mono)!important;color:#ABA79E;letter-spacing:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;margin:0}
${P} .tempo-cd .rm-m span{font:inherit;color:inherit}
${P} .tempo-cd .dl-t{margin-top:auto;order:1}${P} #view .dl.tempo-cd .cd-l{order:2}${P} .tempo-cd .dl-s{order:3}
${P} .tempo-cd .dl-bar{display:none}
${P} .tempo-lv{position:absolute;right:14px;top:18px;height:28px;display:inline-flex;align-items:center;font:600 12px var(--sgf);color:var(--tempo-high-text)}
${P} .tempo-lv::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--tempo-high);margin-right:6px}
${P} .tempo-cd.tempo-late .tempo-lv{color:var(--tempo-urgent-text)}
${P} .tempo-cd.tempo-late .tempo-lv::before{background:var(--tempo-urgent)}
${P} .tempo-cd.tempo-late{box-shadow:inset 0 0 0 2px var(--tempo-urgent),var(--tempo-raise)!important}
${P} .tempo-cd.tempo-late .tempo-cn,${P} .tempo-cd.tempo-late .rm-m{color:var(--tempo-urgent-text)}
${P} .tempo-cd.lv-Urgent{background:var(--tempo-urgent)!important;color:#fff;box-shadow:inset 0 1px 0 rgb(255 255 255 / .22),0 1px 2px rgb(0 0 0 / 0.42),0 14px 22px -14px rgb(90 12 8 / .6)!important}
${P} .tempo-cd.lv-Urgent :is(.rt,.tempo-cn,.tempo-cn small,.rm-m,.rm-m *,.tempo-lv){color:#fff!important}
${P} .tempo-cd.lv-Urgent .tempo-lv::before{background:#fff}
${P} .tempo-cd.lv-Urgent .chk.tempo-tg::before{background:#fff;color:var(--tempo-urgent-text);box-shadow:none}
${P} .tempo-cd.lv-Low .rt{color:#A39F96}
${P} .tempo-cd.done{opacity:.55}
/* habits */
${P} .tempo-hab .habits{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:148px;gap:12px;margin:0;padding:4px 0 22px;overflow:visible}
${P} .tempo-hab .habit,${P} #view .tempo-hab .habit{position:relative;width:auto;min-width:0;height:148px;min-height:0;padding:14px;border-radius:var(--r-lg);background:#2B2A27!important;box-shadow:var(--tempo-raise)!important;display:grid;grid-template-columns:minmax(0,1fr) 36px;grid-template-rows:36px minmax(0,1fr) 18px 34px 14px;column-gap:8px;align-items:center;justify-items:start;text-align:left;overflow:hidden;transition:transform .14s ${tempoOUT}}
${P} .tempo-hab .habit:active{transform:scale(.975)}
${P} .tempo-hab .habit::before{content:"Off";grid-column:1;grid-row:1;justify-self:start}
${P} .tempo-hab .habit.on::before{content:"On"}
${P} .tempo-hab .habit .hring{position:static;grid-column:2;grid-row:1;justify-self:end;width:36px;height:36px;border-radius:50%;background:var(--tempo-well-bg)!important;box-shadow:var(--tempo-well);display:grid;place-items:center;color:#ABA79E}
${P} .tempo-hab .habit .hring>span{background:none;width:auto;height:auto;display:grid;place-items:center}
${P} .tempo-hab .habit .hring svg{width:18px;height:18px;display:block}
${P} .tempo-hab .habit>b{grid-column:1/-1;grid-row:3;align-self:end;font:500 13px/18px var(--sgf);color:#ABA79E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;min-width:0}
${P} #view .tempo-hab .habit .tempo-hn{grid-column:1/-1;grid-row:4;align-self:center;font:500 28px/34px var(--tempo-dot)!important;font-style:normal!important;font-family:var(--tempo-dot)!important;letter-spacing:.02em;color:#F1EEE8;margin:0;white-space:nowrap;max-width:100%;overflow:hidden}
${P} #view .tempo-hab .habit:not(.on) .tempo-hn{color:#8F8B82}
${P} .tempo-hab .habit>small{grid-column:1/-1;grid-row:5;align-self:end;font:500 12px/14px var(--tempo-mono);color:#ABA79E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;min-width:0}
${P} #view .tempo-hab .habit.hmore{opacity:1}${P} .tempo-hab .habit.hmore>b{color:#F1EEE8}${P} #view .tempo-hab .habit.hmore>small{color:#ABA79E!important;opacity:1}
${P} #view .tempo-hab .habits>.habit.hmore:nth-child(odd){grid-column:1/-1;height:76px;grid-template-columns:auto minmax(0,1fr) 36px;grid-template-rows:1fr 1fr;column-gap:12px;row-gap:0}
${P} #view .tempo-hab .habits>.habit.hmore:nth-child(odd)::before{grid-column:1;grid-row:1/3}
${P} #view .tempo-hab .habits>.habit.hmore:nth-child(odd)>b{grid-column:2;grid-row:1;align-self:end}
${P} #view .tempo-hab .habits>.habit.hmore:nth-child(odd)>small{grid-column:2;grid-row:2;align-self:start}
${P} #view .tempo-hab .habits>.habit.hmore:nth-child(odd) .hring{grid-column:3;grid-row:1/3}
${P} .tempo-hab .habit.hmore::before{content:"New";background:#F1EEE8;color:#1A1917;box-shadow:none}
${P} .tempo-hab .rvcard{padding:16px}
${P} .hsugg{display:flex;flex-wrap:wrap;gap:8px}
/* ---------- the numbers: one panel, cells divided by hairlines ---------- */
${P} .tempo-num .sgbento{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:auto;gap:1px;background:rgb(255 255 255 / 0.09);border-radius:var(--r-xl);overflow:hidden;box-shadow:var(--tempo-raise);margin:0}
${P} .tempo-num .sgt,${P} #view .tempo-num .sgt{border-radius:0!important;grid-column:auto!important;grid-row:auto!important;background:#2B2A27!important;color:#F1EEE8;box-shadow:none!important;padding:14px 14px 14px;min-height:92px;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;gap:8px;grid-column:auto;grid-row:auto;transition:none}
${P} .tempo-num .sgt:active{background:#353330!important;transform:none}
${P} .tempo-num .sgt .ic{display:none}
${P} .tempo-num .sgt .l,${P} #view .tempo-num .sgt .l,${P} #view .tempo-num .sgt.big .l{order:-1;font:500 12px/1.2 var(--tempo-mono)!important;letter-spacing:0!important;color:#ABA79E!important;white-space:nowrap}
${P} .tempo-num .sgt .n,${P} #view .tempo-num .sgt .n{font:500 26px/1 var(--tempo-dot)!important;letter-spacing:.01em!important;color:#F1EEE8;font-variant-numeric:tabular-nums}
${P} #view .tempo-num .sgt .n small{font:500 12px var(--tempo-mono)!important;letter-spacing:0!important;color:#ABA79E;margin-left:4px}
${P} #view .tempo-num .sgt.big{grid-column:1/-1!important;display:block!important;padding:16px!important;min-height:0!important;height:auto!important;--paper-ink:#F1EEE8;--paper-sub:#ABA79E}
${P} #view .tempo-num .sgt.big .sgin{position:static!important;inset:auto!important;display:grid!important;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto auto;column-gap:16px;row-gap:8px;width:100%;height:auto;padding:0!important;margin:0}
${P} #view .tempo-num .sgt.big .l{grid-area:1/1!important;margin:0}
${P} #view .tempo-num .sgt.big .n{grid-area:2/1!important;font-size:34px!important;margin:0}
${P} #view .tempo-num .sgt.big .v{grid-area:3/1!important;font:500 13px/1.3 var(--sgf);color:#ABA79E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;margin:0}
${P} #view .tempo-num .sgt.big :is(.sgwk,.sgring){grid-area:1/2/4/3!important;align-self:end;justify-self:end;width:auto!important;margin:0!important;gap:8px;position:static!important}
${P} #view .tempo-num .sgwk .d{width:14px;flex:none}
${P} .tempo-num .sgwk .bar{background:#4D4A45!important;border-radius:var(--r-pill);width:6px}
${P} .tempo-num .sgwk .d.on .bar{background:#F1EEE8!important}
${P} .tempo-num .sgwk .lb{font:500 11px var(--tempo-mono)!important;color:#ABA79E!important}
${P} .tempo-num .sgwk .d.on .lb{color:#F1EEE8!important}
${P} .tempo-num .sgring circle{stroke:#47443F}${P} .tempo-num .sgring circle.a{stroke:#F1EEE8}
${P} .tempo-num .sgt.nx{display:none}
${P} .sgbar{width:100%;height:6px;border-radius:var(--r-pill);background:#171614;box-shadow:inset 0 1px 1px rgb(0 0 0 / 0.26);overflow:hidden}
${P} .sgbar i{background:#F1EEE8!important;border-radius:var(--r-pill);transform-origin:0 50%}
/* ---------- surfaces: raised white cards, inset wells ---------- */
${P} #view :is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat,ul.list.rml,.folder){background:#2B2A27!important;box-shadow:var(--tempo-raise)!important;border:0!important}
${P} #view :is(.card-s,.list,.wcard,.heat,.banner,.empty){border-radius:var(--r-lg)}
${P} #view .card-s :is(.card-s,.habit,.tile,.stat,.ts-tile,.hstat,.tchip,.empty,.tcard),${P} #view .sec[data-shade] .card-s :is(.card-s,.habit,.stat,.ts-tile,.hstat,.tchip){background:#353330!important;box-shadow:none!important}
${P} .mot{border-radius:var(--r-lg);min-height:64px;padding:10px 16px 10px 10px}
${P} .mot .mi{width:44px;height:44px;border-radius:50%;background:var(--tempo-well-bg);box-shadow:var(--tempo-well)}
${P} .mot b{font:600 15px var(--sgf)}${P} .mot small{font:500 12px var(--tempo-mono);color:#ABA79E}
${P} .banner{padding:14px 16px}${P} .pane>.banner{margin:20px 0 0!important}
${P} .banner button:not(.bkx){background:#F1EEE8!important;color:#1A1917!important;border-radius:var(--r-pill);font:600 14px var(--sgf);box-shadow:none!important}
${P} .banner .bkx{background:none!important;box-shadow:none!important;color:#ABA79E}
${P} .ico{background:var(--tempo-well-bg);color:#F1EEE8;border-radius:50%;box-shadow:var(--tempo-well)}
${P} .meta,${P} .delta,${P} .tag{background:#3B3935;color:#D8D4CC;font-family:var(--tempo-mono);font-size:12px;font-weight:500;letter-spacing:0}
${P} .meta.late{background:var(--tempo-urgent);color:#fff}
${P} .meta.soon{background:#F1EEE8;color:#1A1917}
${P} .dl-bar{background:#171614}
${P} .tiles .tile .ring circle:first-child{stroke:#171614}
${P} .tiles .tile .ring .arc{stroke:#F1EEE8}
${P} .tile .ring span,${P} .tile .ring span svg,${P} .banner>svg{color:#F1EEE8!important;stroke:currentColor}
${P} .tile .cap,${P} .stat .cap,${P} .hstat .cap{font-family:var(--tempo-mono);font-size:12px;color:#ABA79E;letter-spacing:0;text-transform:none}
/* list rows */
${P} #view ul.list{padding:4px 16px}
${P} #view ul.list>li.row{min-height:60px;border:0;box-shadow:inset 0 -1px 0 rgb(255 255 255 / 0.07);background:transparent}
${P} #view ul.list>li.row:last-child{box-shadow:none}
${P} .chk{transition:transform .12s ${tempoOUT}}
${P} .chk:active{transform:scale(.9)}
${P} .chk i{width:28px;height:28px;border-radius:50%;border:0;background:var(--tempo-well-bg);box-shadow:var(--tempo-well);color:transparent}
${P} .chk.on i{background:#F1EEE8;box-shadow:none;color:#2B2A27}
${P} li.row.done .rt{color:#A39F96}
/* reminders: four levels. Urgent is a solid block, overdue is ringed in red, High carries an amber mark, the rest stay quiet */
${P} #view ul.list.rml{display:grid;gap:8px;padding:0;background:none!important;box-shadow:none!important}
${P} #view ul.rml>li.row.rmd{min-height:64px;padding:8px 8px 8px 10px;border-radius:var(--r-lg)!important;background:#2B2A27!important;box-shadow:var(--tempo-raise)!important;gap:12px}
${P} ul.rml>li.rmd::after{display:none!important}
${P} ul.rml>li.rmd .rm-b{width:44px;height:44px;border-radius:50%;background:var(--tempo-well-bg)!important;box-shadow:var(--tempo-well)!important;color:#F1EEE8!important;animation:none!important;flex:none}
${P} ul.rml>li.rmd .rt{font:500 15px/1.3 var(--sgf);color:#F1EEE8}
${P} ul.rml>li.rmd .rm-m{font:500 12px/1.3 var(--tempo-mono);color:#ABA79E;gap:8px}
${P} ul.rml>li.rmd .rm-m .tdy{color:#F1EEE8}
${P} ul.rml>li.rmd .rm-m .late{color:var(--tempo-urgent-text);font-weight:500}
${P} ul.rml>li.rmd .rm-m b.lvt{font:600 12px var(--sgf);padding:0;background:none;color:var(--imp)!important}
${P} #view ul.rml>li.rmd:has(.late):not(.lv-Urgent){box-shadow:inset 0 0 0 2px var(--tempo-urgent),var(--tempo-raise)!important}
${P} ul.rml>li.rmd:has(.late):not(.lv-Urgent) .rm-b{background:var(--tempo-urgent)!important;color:#fff!important;box-shadow:none!important}
${P} ul.rml>li.rmd.lv-High .rm-b{background:#3D2C12!important;color:var(--tempo-high-text)!important;box-shadow:inset 0 0 0 2px var(--tempo-high)!important}
${P} ul.rml>li.rmd.lv-High .rt{font-weight:600}
${P} ul.rml>li.rmd.lv-Low .rt{color:#ABA79E;opacity:1}
${P} ul.rml>li.rmd.lv-Low .rm-b{color:var(--tempo-low-text)!important}
${P} #view ul.rml>li.rmd.lv-Urgent{background:var(--tempo-urgent)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .22),0 1px 2px rgb(0 0 0 / 0.42),0 14px 22px -14px rgb(90 12 8 / .6)!important;min-height:72px}
${P} ul.rml>li.rmd.lv-Urgent .rm-b{background:#fff!important;color:var(--tempo-urgent-text)!important;box-shadow:0 1px 2px rgb(60 8 4 / .3)!important}
${P} ul.rml>li.rmd.lv-Urgent .rt{color:#fff;font-weight:600;font-size:16px}
${P} ul.rml>li.rmd.lv-Urgent .rm-m,${P} ul.rml>li.rmd.lv-Urgent .rm-m *{color:#fff!important}
${P} ul.rml>li.rmd.lv-Urgent .rm-m b.lvt{background:none!important;padding:0;color:#fff!important}
${P} ul.rml>li.rmd.lv-Urgent .chk i{background:rgb(0 0 0 / .2);box-shadow:inset 0 0 0 2px #fff}
${P} ul.rml>li.rmd.lv-Urgent .lvb i{background:currentColor}
${P} li.row.lvr:not(.rmd).lv-Urgent{box-shadow:inset 0 -1px 0 rgb(255 255 255 / 0.07)!important;background:none!important}
${P} li.row.lvr:not(.rmd) .lvt{font:600 12px var(--sgf);color:var(--imp)}
${P} li.row.lvr:not(.rmd).lv-Urgent .lvt{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 10px;border-radius:var(--r-pill);background:var(--tempo-urgent);color:#fff}
${P} li.row.lvr:not(.rmd).lv-Urgent .lvt .lvb i{background:#fff}
${P} li.row.lvr:not(.rmd).lv-Urgent .rt{font-weight:600}
${P} li.row.lvr:not(.rmd).lv-High,${P} li.row.lvr:not(.rmd).lv-Low{box-shadow:inset 0 -1px 0 rgb(255 255 255 / 0.07)!important}
/* ---------- controls ---------- */
${P} .primary{background:#FF5A1F!important;color:#F1EEE8!important;border-radius:var(--r-pill)!important;min-height:52px;font:600 15px var(--sgf)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .38),inset 0 -1px 0 rgb(255 255 255 / 0.12),0 1px 2px rgb(0 0 0 / 0.42),0 12px 20px -12px rgb(70 30 14 / .55);transition:transform .12s ${tempoOUT}}
${P} .secondary,${P} .sheet .ghost,${P} .sheet [data-introplay]{background:#2B2A27!important;color:#F1EEE8!important;border-radius:var(--r-pill)!important;min-height:52px;font:500 15px var(--sgf)!important;box-shadow:var(--tempo-disc)!important;border:0!important;transition:transform .12s ${tempoOUT}}
${P} .primary:active,${P} .secondary:active{transform:scale(.97)}
${P} :is(.primary,.secondary):disabled{box-shadow:none!important;opacity:.5}
${P} .x{width:44px;height:44px;border-radius:50%;background:#2B2A27!important;color:#F1EEE8;box-shadow:var(--tempo-disc)!important;display:grid;place-items:center;transition:transform .12s ${tempoOUT}}
${P} .x:active{transform:scale(.92)}
${P} .x svg{width:18px;height:18px}
${P} .seg2{background:var(--tempo-well-bg)!important;box-shadow:var(--tempo-well);border-radius:var(--r-pill);padding:4px;gap:0;border:0;min-height:52px}
${P} .seg2 button{min-height:44px;border-radius:var(--r-pill);background:none;color:#C2BEB5;font:500 14px var(--sgf);transition:transform .12s ${tempoOUT}}
${P} .seg2 button[aria-pressed="true"]{background:#2B2A27!important;color:#F1EEE8!important;box-shadow:var(--tempo-disc);font-weight:600}
${P} .seg2 button:active{transform:scale(.96)}
${P} .chips.tempo-seg{display:flex;gap:6px;margin:24px -16px 0;padding:4px 16px 12px;overflow-x:auto;scrollbar-width:none}
${P} .chips.tempo-seg::-webkit-scrollbar{display:none}
${P} .chips.tempo-seg .chip{flex:none;height:44px;padding:0 16px;border-radius:var(--r-pill);background:var(--tempo-well-bg)!important;color:#C2BEB5!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / 0.10),inset 0 -1px 0 rgb(255 255 255 / .05)!important;font:500 14px var(--sgf);border-radius:var(--r-pill)}
${P} .chips.tempo-seg .chip .ico{display:none}
${P} .chips.tempo-seg .chip.on{position:relative;color:#F1EEE8!important;font-weight:600;background:#34322F!important;box-shadow:var(--tempo-disc)!important;z-index:1}
${P} .chips.tempo-seg .chip.on::before{display:none}
${P} .chip:not(.tempo-seg .chip){background:#2B2A27!important;color:#F1EEE8!important;box-shadow:var(--tempo-disc)!important;border-radius:var(--r-pill);font:500 14px var(--sgf);padding:0 16px;transition:transform .12s ${tempoOUT}}
${P} .chip:not(.tempo-seg .chip):active{transform:scale(.96)}
${P} .chip:not(.tempo-seg .chip).on,${P} .chip:not(.tempo-seg .chip)[aria-pressed="true"]{background:#F1EEE8!important;color:#1A1917!important;box-shadow:none!important}
${P} .chip svg{width:16px;height:16px}
${P} .chip small{font:500 12px var(--tempo-mono);color:#ABA79E}
${P} input,${P} textarea,${P} select,${P} .jg-min{background-color:var(--tempo-well-bg)!important;box-shadow:var(--tempo-well)!important;color:#F1EEE8;border:0!important;border-radius:var(--r-md);font-family:var(--sgf)}
${P} input::placeholder,${P} textarea::placeholder{color:#948F86;opacity:1}
${P} input:focus,${P} textarea:focus,${P} select:focus{box-shadow:inset 0 0 0 2px #F1EEE8!important;outline:0}
${P} .qbar{background:var(--tempo-well-bg)!important;box-shadow:var(--tempo-well);border-radius:var(--r-pill);border:0}
${P} .qbar input{background:transparent!important;box-shadow:none!important}
${P} .qbar button[type="submit"]{width:44px;height:44px;border-radius:50%;background:#F1EEE8;color:#1A1917}
/* ---------- the hero on the other tabs ---------- */
${P} .hero,${P} .hero[class*=" h-"],${P} .journ-hero{background:#2B2A27!important;color:#F1EEE8;border-radius:var(--r-xl);box-shadow:var(--tempo-raise);padding:20px}
${P} .pane>.hero{margin-top:8px}
${P} .hero .hart::after,${P} .hero .hart::before,${P} .hero .a3d{display:none!important}
${P} .hero.tempo-hx{background:none!important;box-shadow:none;padding:0;overflow:visible}
${P} .hero.tempo-hx>*{max-width:none!important}
${P} .tempo-hd{display:grid;grid-template-columns:auto minmax(0,1fr);gap:20px;align-items:center;padding:8px 4px 0}
${P} .tempo-mid{width:164px;height:164px}
${P} .tempo-mid .tempo-well{inset:13%;gap:6px}
${P} .hero .tempo-n.big,${P} .hero[class*=" h-"] .tempo-n.big{font:500 40px/1 var(--tempo-dot)!important;margin:0;max-width:100%;white-space:nowrap}
${P} .hero .tempo-n.big[data-len="m"]{font-size:32px!important}${P} .hero .tempo-n.big[data-len="l"]{font-size:24px!important}${P} .hero .tempo-n.big[data-len="x"]{font-size:17px!important;font-family:var(--sgf)!important;font-weight:600!important;letter-spacing:-.01em!important}
${P} .tempo-mid .tempo-sub{font-size:11px}
${P} .tempo-hs{display:grid;gap:12px;min-width:0}
${P} .hero .tempo-hs .lead{max-width:none;font:400 14px/1.4 var(--sgf);color:#ABA79E;margin:0}
${P} .hero .tempo-hs .lead b{font-weight:600;color:#F1EEE8}
${P} .hero .tempo-hs .hero-stats{display:grid;grid-template-columns:1fr;gap:0;margin:0;padding:0;border:0}
${P} .hero .tempo-hs .hero-stats>div{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:8px 0;border:0;box-shadow:inset 0 1px 0 rgb(255 255 255 / 0.09);min-width:0}
${P} .hero .tempo-hs .hero-stats .cap{font:500 12px var(--tempo-mono);color:#ABA79E;white-space:nowrap}
${P} .hero .tempo-hs .hero-stats b,${P} .hero .hero-stats b{font:600 15px/1.2 var(--sgf)!important;letter-spacing:-.01em!important;color:#F1EEE8!important;white-space:nowrap;font-variant-numeric:tabular-nums}
${P} .hero.tempo-hx .tempo-ctl{margin-top:16px}
${P} .hero:not(.tempo-hx) .hero-actions.tempo-ctl{margin-top:20px}
${P} .hero .cap{font-family:var(--tempo-mono);font-size:12px;letter-spacing:0;text-transform:none;color:#ABA79E}
${P} .hero .pill:not(.tempo-k).glassy{background:#353330!important;color:#F1EEE8!important}
/* ---------- calendar ---------- */
${P} .cal-ctl{margin:0 0 12px}
${P} .cal-f{gap:8px}
${P} .cal-f button{min-height:44px;border-radius:var(--r-pill);background:#2B2A27;color:#F1EEE8;box-shadow:var(--tempo-disc);font:500 13px var(--sgf);padding:0 14px;transition:transform .12s ${tempoOUT}}
${P} .cal-f button[aria-pressed="false"]{background:var(--tempo-well-bg);box-shadow:var(--tempo-well);color:#ABA79E}
${P} .cal-f button i{background:#ABA79E!important}${P} .cal-f button i.due{background:var(--tempo-urgent)!important}
${P} .cal-f button:active{transform:scale(.96)}
${P} .wk.card-s{background:#2B2A27!important;box-shadow:var(--tempo-raise)!important;border-radius:var(--r-lg)!important;padding:12px 8px}
${P} .wk-top{margin-bottom:12px}
${P} .wk-top b{font:600 16px var(--sgf);letter-spacing:-.01em}
${P} .wk-nav{width:44px;height:44px;border-radius:50%;background:#2B2A27;box-shadow:var(--tempo-disc);color:#F1EEE8;transition:transform .12s ${tempoOUT}}
${P} .wk-nav:active{transform:scale(.92)}
${P} .mgrid{gap:4px 0;justify-items:center}
${P} .mgrid .mh{font:500 12px var(--tempo-mono);color:#ABA79E;letter-spacing:0;text-transform:none}
${P} .mgrid .mc{width:44px!important;height:48px!important;min-height:48px;padding:0;border-radius:var(--r-pill);background:none!important;box-shadow:none!important;display:grid;grid-template-rows:34px 8px;align-content:center;justify-items:center;transition:transform .12s ${tempoOUT}}
${P} .mgrid .mc b{font:500 17px/34px var(--tempo-dot)!important;letter-spacing:0!important;color:#F1EEE8;width:40px!important;height:32px!important;line-height:32px!important;border-radius:var(--r-pill)!important;text-align:center;display:block}
${P} .mgrid .mc.out b{color:#8F8B82}
${P} .mgrid .mc .dots{height:6px;gap:3px}
${P} .mgrid .mc .dots i{width:4px;height:4px;border-radius:50%;background:#7E7A71}
${P} .mgrid .mc .dots i.due{background:var(--tempo-urgent)}
${P} .mgrid .mc.today b{color:#FF5A1F;box-shadow:inset 0 0 0 1.5px #FF5A1F}
${P} .mgrid .mc.on b,${P} .mgrid .mc[aria-pressed="true"] b{background:#F1EEE8;color:#1A1917;box-shadow:0 6px 10px -6px rgb(0 0 0 / 0.70)}
${P} .mgrid .mc:active{transform:scale(.9)}
${P} .wk-head{gap:0;margin-bottom:8px;grid-template-columns:28px repeat(7,minmax(0,1fr))!important}
${P} .wk-head .wd{border-radius:var(--r-md);padding:6px 0 5px;background:none;color:#F1EEE8}
${P} .wk-head .wd span{font:500 11px var(--tempo-mono);color:#ABA79E;letter-spacing:0;text-transform:none}
${P} .wk-head .wd b.num{font:600 16px var(--sgf);color:#F1EEE8}
${P} .wk-head .wd.today:not(.on) b.num{color:#FF5A1F;box-shadow:inset 0 0 0 1.5px #FF5A1F;border-radius:50%;min-width:28px;height:28px;line-height:28px;text-align:center;padding:0 4px;box-sizing:border-box}
${P} .wk-head .wd.on{background:#F1EEE8;color:#1A1917;box-shadow:0 6px 10px -6px rgb(0 0 0 / 0.70)}
${P} .wk-head .wd.on span{color:#6B675E}${P} .wk-head .wd.on b.num{color:#1A1917}
${P} .wk-head .wd i{background:none;color:#ABA79E}
${P} .wk-head .wd i.has,${P} .wd i.has{background:#3B3935!important;color:#F1EEE8!important}${P} .wk-head .wd.on i.has{background:#1A1917!important;color:#F1EEE8!important}
${P} .wk-body{gap:0}
${P} .day-scroll .wk-body{margin:8px 0}
${P} .wk-hours span{right:8px;font:500 11px/1 var(--tempo-mono);color:#8F8B82}
${P} .wk-cols{gap:0;border-radius:0;background:repeating-linear-gradient(to bottom,rgb(255 255 255 / .07) 0 1px,transparent 1px var(--ph))}
${P} .wk-cols:has(>.wcol[data-wday]){grid-template-columns:repeat(7,minmax(0,1fr))!important}
${P} .wcol{border-radius:0;background:none}
${P} .wcol+.wcol{box-shadow:inset 1px 0 0 rgb(255 255 255 / .05)}
${P} .wcol.on{background:rgb(255 255 255 / .035)}
${P} .wk .blk{left:2px;right:2px;background:#3B3935!important;color:#F1EEE8!important;border-radius:var(--r-sm);border:0!important;padding:4px 5px 4px 9px;box-shadow:var(--tempo-raise)!important;font:600 11px/1.2 var(--sgf);letter-spacing:0}
${P} .wk .blk:not(.wide){font-size:9.5px;line-height:1.2;padding:4px 2px 4px 7px}
${P} .wk .blk::before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--c1,#F1EEE8)}
${P} .wk .blk *{color:inherit!important}
${P} .wk .blk .bt{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden;text-overflow:ellipsis;overflow-wrap:anywhere}
${P} .wk .blk.wide .bt.one{display:block;white-space:nowrap;-webkit-line-clamp:unset}
${P} .wk .wcol .blk:not(.wide) .bt,${P} .wk .wcol .blk:not(.wide) .bt.one{display:-webkit-box;white-space:normal;-webkit-line-clamp:2;line-clamp:2;text-overflow:ellipsis;-webkit-mask:none;mask:none;overflow-wrap:normal;word-break:normal;font-size:9.5px;letter-spacing:-.01em}
${P} .wk .blk small{font:500 11px/1.25 var(--tempo-mono);color:#ABA79E!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
${P} .wk .blk:not(.wide) small{display:none}
${P} .nowline{background:#FF5A1F!important;height:2px}${P} .nowline::before,${P} .nowline::after{background:#FF5A1F!important}
${P} .tray.card-s{border-radius:var(--r-lg)}
${P} .tchip{border-radius:var(--r-md)}
/* ---------- tab bar: black floating pill, the active tab is a white capsule with its label ---------- */
${P}[data-lay="port"] .dock-in{justify-content:center;gap:10px}
${P}[data-lay="port"] nav.tabs{flex:none;width:auto;display:flex;align-items:center;height:60px;padding:6px;border-radius:var(--r-pill);background:#F1EEE8;box-shadow:inset 0 1px 0 rgb(255 255 255 / .1),0 1px 2px rgb(0 0 0 / 0.52),0 18px 30px -14px rgb(0 0 0 / 0.70)!important}
${P}[data-lay="port"] .tabs #tabs{display:flex!important}
${P}[data-lay="port"] .tabs button{flex:none;width:44px;height:48px;padding:0;flex-direction:row;gap:8px;color:#ABA79E;font:600 14px var(--sgf);letter-spacing:-.01em;transition:color .2s;transform:none}
${P}[data-lay="port"] .tabs button svg{width:20px;height:20px;flex:none}
${P}[data-lay="port"] .tabs button span{display:none}
${P}[data-lay="port"] .tabs button.on{width:106px;color:#F1EEE8!important}
${P}[data-lay="port"] .tabs button.on span{display:block}
${P}[data-lay="port"] .tabs button.under{color:#F1EEE8!important}
${P}[data-lay="port"] .tabs button:active svg{transform:scale(.88)}
${P} .tabs button svg{transition:transform .12s ${tempoOUT}}
${P}[data-lay="port"] .tabs .ind,${P}[data-lay="port"] .tabs .ind.lens{top:6px;height:48px;border-radius:var(--r-pill);background:#2B2A27;box-shadow:inset 0 -1px 0 rgb(255 255 255 / 0.14)}
${P} .tabs.lensing button.on{color:#ABA79E!important}
${P} .tabs .ind.lens .lmag,${P} .tabs .ind.lens .lmag *{color:#F1EEE8!important}
${P} .fab{width:56px;height:56px;border-radius:50%;background:#2B2A27!important;color:#F1EEE8!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .08),0 0 0 1px rgb(0 0 0 / 0.13),0 1px 2px rgb(0 0 0 / 0.26),0 16px 26px -12px rgb(0 0 0 / 0.70)!important;transition:transform .12s ${tempoOUT}}
${P} .fab:active{transform:scale(.92)}
${P} .fab svg{width:24px;height:24px}
/* ---------- sheets: a raised panel that comes up from the bar ---------- */
${P} .sheet{background:#242321!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .08),0 0 0 1px rgb(0 0 0 / 0.10),0 -16px 44px -14px rgb(0 0 0 / 0.70);--surface2:#2B2A27;border-radius:var(--r-xl)!important;padding:12px 16px 20px}
${P} .sheet .grab{width:36px;height:4px;margin-bottom:8px}
${P} .sh-h{align-items:flex-start;margin-bottom:16px;min-height:52px}
${P} .sh-h .lhs{display:grid;gap:0;padding-top:4px}
${P} .sh-h h3{font:600 26px/1.1 var(--sgf);letter-spacing:-.03em;color:#F1EEE8}
${P} .tempo-sh2{font:600 26px/1.1 var(--sgf);letter-spacing:-.03em;color:#8F8B82}
${P} #sheetBody>*{transition:none!important;opacity:1!important;transform:none}
${P} .sheet .navrow{min-height:60px;background:#2B2A27;border-radius:0;box-shadow:inset 0 -1px 0 rgb(255 255 255 / 0.07);padding:8px 12px 8px 8px}
${P} .sheet .set-grp+.navrow{border-radius:var(--r-lg) var(--r-lg) 0 0}
${P} .sheet .navrow:has(+.set-grp),${P} .sheet .navrow:last-of-type{border-radius:0 0 var(--r-lg) var(--r-lg);box-shadow:none}
${P} .sheet .set-grp+.navrow:has(+.set-grp),${P} .sheet .set-grp+.navrow:last-of-type{border-radius:var(--r-lg)}
${P} .sheet .navrow .ico{width:44px;height:44px;background:var(--tempo-well-bg);box-shadow:var(--tempo-well);color:#F1EEE8}
${P} .sheet .navrow .t{font:500 15px var(--sgf)}
${P} .sheet .navrow .t small{font:400 13px var(--sgf);color:#ABA79E}
${P} .sheet .set-grp,${P} .ad-cap,${P} .ad-h,${P} .caf-gh,${P} .sgah{font:500 12px var(--tempo-mono);letter-spacing:0;text-transform:none;color:#ABA79E;margin:16px 4px 8px}
${P} .ad-h i{display:none}
${P} .dzo,${P} .dzr{background:#2B2A27;color:#F1EEE8;box-shadow:var(--tempo-disc);border-radius:var(--r-lg)}
${P} .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 2px #F1EEE8}
${P} .dzc{color:#F1EEE8;font-family:var(--tempo-mono);font-size:12px}
${P} .dzn small,${P} .dzo small{font-family:var(--sgf);font-weight:400}
/* the + sheet: the most used types are round controls, the rest are capsules */
${P} .ad-top{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:16px 8px;padding:4px 0 8px;width:100%;justify-items:center}
${P} .ad-big{width:100%!important;max-width:none!important;justify-self:stretch!important;margin:0!important;display:grid;justify-items:center;gap:8px;min-height:0;height:auto;padding:0;background:none!important;box-shadow:none!important;border:0;border-radius:0;color:#ABA79E}
${P} .ad-big .ad-i{width:64px;height:64px;border-radius:50%;background:#2B2A27!important;color:#F1EEE8!important;box-shadow:var(--tempo-disc)!important;display:grid;place-items:center;transition:transform .12s ${tempoOUT}}
${P} .ad-big .ad-i svg{width:24px;height:24px}
${P} .ad-big .ad-l{font:500 12px var(--tempo-mono);color:#ABA79E}
${P} .ad-big:active .ad-i,${P} .ad-pill:active{transform:scale(.94)}
${P} .ad-big:active{box-shadow:none!important}
${P} .ad-pill{min-height:44px;border-radius:var(--r-pill);background:#2B2A27!important;box-shadow:var(--tempo-disc)!important;color:#F1EEE8;font:500 14px var(--sgf);border:0;transition:transform .12s ${tempoOUT}}
${P} .ad-pill .ad-i{background:none!important;box-shadow:none!important;color:#F1EEE8!important}
${P} .ad-g{margin-top:4px}
/* caffeine sheet, forms */
${P} .caf-l,${P} .caf-er,${P} .caf-dd,${P} .caf-rc button{background:#2B2A27!important;box-shadow:var(--tempo-disc);border:0;border-radius:var(--r-lg)}
${P} .caf-l{box-shadow:none;background:none!important}
${P} .caf-l button{background:#2B2A27;box-shadow:var(--tempo-disc);border-radius:var(--r-md)}
${P} .caf-dd{border-radius:var(--r-pill)!important}
${P} .caf-go{min-width:72px}
${P} .caf-l{display:grid;gap:8px}${P} .caf-di{border-radius:50%!important}${P} .dzo .chev{transform:rotate(-90deg)}
${P} .caf-at input,${P} .caf-er input{border-radius:var(--r-pill)}
${P} .lvpick{gap:8px}
${P} .lvpick button{min-height:52px;border-radius:var(--r-md);background:#2B2A27;box-shadow:var(--tempo-disc);color:var(--lc,#F1EEE8);font:500 13px var(--sgf);transition:transform .12s ${tempoOUT}}
${P} .lvpick button:active{transform:scale(.95)}
${P} .lvpick button[aria-pressed="true"]{background:#F1EEE8;color:#1A1917;box-shadow:none}
${P} .lvpick .sw-High[aria-pressed="true"]{background:var(--tempo-high);color:#F1EEE8}
${P} .lvpick .sw-Urgent[aria-pressed="true"]{background:var(--tempo-urgent);color:#fff}
${P} .sheet label,${P} .sheet .field>span,${P} .sheet .cap{font-family:var(--sgf);letter-spacing:0;text-transform:none}
${P} .sheet .card-s,${P} .sheet .list{background:#2B2A27!important;box-shadow:var(--tempo-disc);border-radius:var(--r-lg)}
${P} .hicog button[aria-pressed="true"]{color:#F1EEE8}
${P} .swa button,${P} .swl button{font-family:var(--sgf)}
${P} .swl .sw-Urgent{background:var(--tempo-urgent)}${P} .swl .sw-High{background:#B87408}${P} .swl .sw-Low{background:#5F6C82}${P} .swl .sw-Normal{background:#3A3A37}
${P} .ilq,${P} .cw-more,${P} .fut,${P} #view input,${P} .caf-rc .secondary,${P} .sheet .secondary{min-height:44px;min-width:44px}
${P} .cw-more{display:flex;align-items:center;justify-content:center;font:500 14px var(--sgf);color:#F1EEE8}
${P} .hero .fd-nav button,${P} .fd-add{width:44px!important;height:44px!important;min-width:44px;border-radius:50%!important;background:#2B2A27!important;box-shadow:var(--tempo-disc)!important;color:#F1EEE8!important}
${P} .hero .fdp{min-width:44px;border-radius:var(--r-lg)!important;background:#353330!important;box-shadow:none!important;color:#F1EEE8!important}
${P} .hero .fdp[aria-pressed="true"],${P} .hero .fdp.on{background:#F1EEE8!important;color:#1A1917!important}
${P} .hero .fdp[aria-pressed="true"] *,${P} .hero .fdp.on *{color:#1A1917!important}
${P} .hero .fdp .fill{background:#F1EEE8;opacity:.12}
/* short phones: the head, alarm and dial give up a few pixels so the three round controls clear the tab bar */
@media (max-height:720px){
${P} .sgscene.dz{padding-top:calc(var(--tb,62px) + 2px)}
${P} .sghd .sgl>i{font-size:30px;line-height:1.08}
${P} .sghd .sgl.sg2>i{min-height:32px}
${P} .pane>.sgscene+.sgcap+*{margin-top:12px}
${P} .tempo-alert{min-height:56px;margin-bottom:12px;padding:6px 12px 6px 6px;gap:10px;border-radius:var(--r-lg)}
${P} .tempo-alert .tempo-ab{width:44px;height:44px}
${P} .tempo-big{width:max(212px,min(288px,calc(100vw - 102px),calc(100dvh - 424px)))}
${P} .tempo-big .tempo-n{font-size:clamp(40px,12vw,52px);margin:8px 0 10px}
${P} .tempo-top>.tempo-ctl{margin-top:16px}
}
/* ---------- the opening ---------- */
${P} #sgx .tempo-cv{position:absolute;inset:0;background:#1C1B19}
${P} #sgx .tempo-ix{position:absolute;will-change:transform,opacity}
${P} #sgx .tempo-dial{width:100%;height:100%;margin:0}
${P} .tempo-k>span,${P} .tempo-k.tempo-kp>span{color:#ABA79E!important}
/* ---------- dark pass: the places that must not simply invert ---------- */
${P}{--bar:#0E0D0C;--ptile:#34322F;--ptile-ink:#F1EEE8;--ptile-sub:#ABA79E}
${P} .primary,${P} .tempo-k.tempo-kp>svg,${P} .lvpick .sw-High[aria-pressed="true"]{color:#1A1917!important}
${P} .toast,${P} .tip{background:#3B3935!important;color:#F1EEE8!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .08),0 14px 28px -10px rgb(0 0 0 / .7)!important}
${P} .toast.act button{background:#F1EEE8;color:#1A1917}
${P}[data-lay="port"] nav.tabs{background:#0E0D0C;box-shadow:inset 0 1px 0 rgb(255 255 255 / .09),0 0 0 1px rgb(255 255 255 / .05),0 18px 30px -12px rgb(0 0 0 / .8)!important}
${P}[data-lay="port"] .tabs .ind,${P}[data-lay="port"] .tabs .ind.lens{background:#F4F1EA;box-shadow:inset 0 -1px 0 rgb(0 0 0 / .14)}
${P}[data-lay="port"] .tabs button.on,${P}[data-lay="port"] .tabs button.under,${P} .tabs .ind.lens .lmag,${P} .tabs .ind.lens .lmag *{color:#151515!important}
${P} .tempo-ab,${P} ul.rml>li.rmd.lv-Urgent .rm-b,${P} .tempo-cd.lv-Urgent .chk.tempo-tg::before{color:#B3140E!important}
${P} .tempo-cd.lv-Urgent .chk.tempo-tg::before{background:#fff}
${P} .wk .blk{background:#403D39!important;color:#F1EEE8!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .08),0 6px 12px -8px rgb(0 0 0 / .7)}
${P} .tempo-dial{box-shadow:inset 0 1px 0 rgb(255 255 255 / .1),0 0 0 1px rgb(0 0 0 / .35),-6px -8px 20px rgb(255 255 255 / .03),0 2px 3px rgb(0 0 0 / .4),12px 22px 36px -8px rgb(0 0 0 / .7)}
/* ---------- no motion ---------- */
${P}[data-motion="off"] *{transition:none!important}
@media (prefers-reduced-motion:reduce){${P} *{transition:none!important}}
</style>`);
}
