/* design: tempo
   A desk instrument. A light warm-grey page; the day is one large raised dial with a dotted ring and dot-matrix numerals; the main
   actions are three round controls under it (the centre one solid orange); what is coming up and the habits are rails of small cards,
   each with an on/off pill; the tab bar is a black floating pill whose active tab is a white capsule with its label.
   Motion is one idea, the sweep: dots light clockwise, numbers count, parts settle a few pixels into place. */
{
const P=dzSel('tempo')+'[data-design]';
const tempoMono=`'Geist Mono',ui-monospace,'SF Mono',SFMono-Regular,Menlo,Consolas,monospace`;
const tempoOUT='cubic-bezier(.2,.8,.2,1)';
const tempoStill=()=>{try{return(typeof noMotion==='function'&&noMotion())||document.documentElement.dataset.motion==='off'||matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){return false}};
const tempoA=(n,k,o)=>{try{return n&&!tempoStill()&&n.animate(k,o)}catch(e){return null}};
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
  const t=sm.textContent.trim(),m=/^(\d+)\s*\/\s*(\d+)/.exec(t),v=m?m[1]+'/'+m[2]:(/^done/i.test(t)||h.classList.contains('on'))?'1/1':'0/1';if(n.textContent!==v)n.textContent=v}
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
  if(sub){let t='';if(k==='plan')t=new Date().toLocaleDateString('en-US',{month:'long'});else{const on=el.querySelector(':scope>.chips .chip.on');if(on)t=on.textContent.trim()}sub.textContent=t;if(!t)sub.parentNode.hidden=true}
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
  name:'Tempo',note:'A dial for the day, round controls, card rails',chrome:'#EBEBE8',
  sw:['#EBEBE8','#FBFBFA','#FF5A1F','#151515'],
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
    api.A(mark,[{transform:`rotate(${-turn}deg)`,opacity:0},{transform:`rotate(${-turn}deg)`,opacity:1,offset:.1},{transform:'rotate(0deg)',opacity:1}],{duration:SW*Math.max(.35,s.f)+120,delay:220,easing:'cubic-bezier(.3,0,.2,1)',fill:'backwards'});
    const T=1320;let to='translateY(-12px)',landed=false;
    if(rr&&rr.width&&rr.top>0&&rr.bottom<api.H+40){to=`translate(${rr.left+rr.width/2-cx}px,${rr.top+rr.height/2-cy}px)`;landed=true}
    api.A(box,[{transform:'none'},{transform:to}],{duration:420,delay:T,easing:'cubic-bezier(.5,0,.15,1)',fill:'forwards'});
    api.A(cv,[{opacity:1},{opacity:0}],{duration:360,delay:T+140,easing:'ease-out',fill:'forwards'});
    api.A(box,[{opacity:1},{opacity:0}],{duration:landed?120:260,delay:T+(landed?430:120),fill:'forwards'});
    api.reveal(T+120);
    return T+560}
};

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-tempo">
@import url('https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&display=swap');
@font-face{font-family:"TempoDot";src:url(data:font/woff2;base64,${typeof D8_FONT==='string'?D8_FONT:''}) format("woff2");font-weight:100 900;font-display:swap}
${P}{
  --bg:#EBEBE8; --surface:#FBFBFA; --surface2:#F1F1EE; --line:rgb(20 20 24 / .08); --ink:#151515; --ink2:#2E2E2C; --muted:#5E5E5A;
  --accent:#FF5A1F; --accent-ink:#151515;
  --paper:#FBFBFA; --paper-ink:#151515; --paper-sub:#5E5E5A; --paper-2:#F1F1EE; --paper-line:rgb(20 20 24 / .09);
  --ptile:#151515; --ptile-ink:#F5F5F2; --ptile-sub:#B0B0AB;
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --bar:#151515; --bar-ink:#9C9C97; --late:#B3140E; --soon:#8A5200; --good:#1F7A43;
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:#FBFBFA; --pf2:#FBFBFA; --pin:#F1F1EE; --pin2:#F1F1EE; --pedge:transparent; --pedge2:transparent;
  --sh0:#EBEBE8; --sh1:#EBEBE8; --sh2:#EBEBE8; --sh3:#EBEBE8;
  --sgf:'Geist',-apple-system,BlinkMacSystemFont,'SF Pro Text','SF Pro Display','Inter',system-ui,'Segoe UI',Roboto,sans-serif;
  --serif:var(--sgf); --ui:var(--sgf); --mono:var(--sgf); --dot:var(--sgf);
  --tempo-mono:${tempoMono};
  --tempo-dot:"TempoDot",${tempoMono};
  --tempo-well-bg:#E3E3DF;
  --tempo-raise:inset 0 1px 0 #fff,0 0 0 1px rgb(20 20 24 / .03),0 1px 2px rgb(20 20 24 / .05),0 12px 24px -14px rgb(20 20 30 / .24);
  --tempo-disc:inset 0 1px 0 #fff,0 0 0 1px rgb(20 20 24 / .04),0 1px 2px rgb(20 20 24 / .08),0 8px 16px -8px rgb(20 20 30 / .26);
  --tempo-well:inset 0 1px 2px rgb(20 20 24 / .12),inset 0 0 0 1px rgb(20 20 24 / .03),0 1px 0 rgb(255 255 255 / .85);
  --tempo-urgent:#D7261E; --tempo-urgent-text:#B3140E; --tempo-high:#E8930C; --tempo-high-text:#7A4A00; --tempo-low:#8793A8; --tempo-low-text:#4E5A70;
  --tempo-caf:#B26A2C; --tempo-caf-text:#8A4E18;
  --r-xl:28px; --r-l:22px; --r-m:16px;
  color-scheme:light;
}
/* ---------- plumbing: every colour the base skin hard-codes points at this palette ---------- */
${P},${P} body{background:var(--bg)!important;color:var(--ink)}
${P} #boot0{background:var(--bg)!important;color:var(--bg)!important}
${P} body{font-family:var(--sgf);font-weight:400;letter-spacing:-.005em}
${P} body::before{background:linear-gradient(to bottom,rgb(235 235 232 / .94),transparent)!important}
${P} :focus-visible{outline:2px solid #151515;outline-offset:2px}
${P} .badge{background:var(--tempo-urgent);color:#fff;box-shadow:0 0 0 2px var(--surface)!important;font:600 11px var(--sgf)}
${P} #view .pane>:not(.tempo-top){--accent:#151515;--accent-ink:#F5F5F2}
${P} .fdw-d.on{color:var(--accent-ink)!important}
${P} .wrap .scrim{background:rgb(40 40 44 / .4)}
${P} .grab{background:rgb(20 20 24 / .16)}
${P} .toast{background:#151515!important;color:#F5F5F2!important;box-shadow:0 12px 24px -10px rgb(20 20 30 / .45)!important;border:0!important;border-radius:999px!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;font:500 14px var(--sgf)}
${P} .toast.act button{background:#FBFBFA;color:#151515;border-radius:999px;font-weight:600}
${P} .lv-Urgent{--imp:var(--tempo-urgent-text)}${P} .lv-High{--imp:var(--tempo-high-text)}${P} .lv-Low{--imp:var(--tempo-low-text)}
${P} .lvpick .sw-Low{--lc:var(--tempo-low-text)}${P} .lvpick .sw-High{--lc:var(--tempo-high-text)}${P} .lvpick .sw-Urgent{--lc:var(--tempo-urgent-text)}
${P} .cg-l{stroke:var(--tempo-caf)}${P} .cg-l.hot{stroke:var(--tempo-urgent)}${P} .cg-wired{fill:var(--tempo-urgent)}
${P} .cg-dot{fill:var(--tempo-caf);stroke:var(--surface)}
${P} .cg-m.rdy path{stroke:var(--good)}${P} .cg-m.rdy text{fill:var(--good)}
${P} .cg-m.bed path{stroke:var(--tempo-low-text)}${P} .cg-m.bed text{fill:var(--tempo-low-text)}
${P} .cg-z circle{fill:var(--tempo-low-text)}${P} .cg-z svg path{fill:var(--surface)}
${P} .cg-as{color:var(--tempo-low-text)}
${P} .caf-di{background:var(--tempo-well-bg);box-shadow:var(--tempo-well);color:#151515}
${P} .caf-rc svg{color:var(--tempo-caf-text)}
${P} .caf-l button[aria-pressed="true"]{background:#151515;color:#FBFBFA}
${P} .caf-l button[aria-pressed="true"] *{color:inherit}
${P} .caf-l button[aria-pressed="true"] .caf-di{background:#FBFBFA;color:#151515;box-shadow:none}
${P} .wd i.has{color:var(--accent-ink)}
${P} .wd.on span{color:#B0B0AB}
${P} .ilq{background:var(--tempo-urgent);color:#fff;box-shadow:none}
${P} .jw-in button{background:#151515;color:#F5F5F2;box-shadow:none}
${P} #tryNext{background:#151515!important;color:#F5F5F2!important;border-radius:999px!important;font-weight:600!important}
${P} .nbrail{background:var(--bar);color:var(--bar-ink)}
${P} .mot .mi,${P} .qbi{color:#151515}
${P} .tip{background:#151515;color:#F5F5F2}
${P} em{font-style:normal;color:inherit}
/* ---------- type: one grotesk at 400, 500 and 600; mono for small labels; dots for numbers ---------- */
${P} h2,${P} :is(#top,#view) h2{font:600 20px/1.2 var(--sgf);letter-spacing:-.02em;color:#151515}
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
${P} .sghd .sgl>i{font:600 34px/1.1 var(--sgf);letter-spacing:-.035em;color:#151515;text-shadow:none}
${P} .sghd .sgl.sg2>i{color:#82827D;min-height:37px}
${P} .sgcap{display:none}
${P} .pane>.sgscene+.sgcap+*{margin-top:20px}
/* ---------- top bar: small round raised buttons ---------- */
${P} .top,${P}.sg-over .top{background:transparent!important;box-shadow:none}
${P}.sg-over .top{background:var(--bg)!important;box-shadow:0 1px 0 rgb(20 20 24 / .07)}
${P} #top .ib,${P}:not(.sg-over) #top .ib{width:44px;height:44px;border-radius:50%;background:#FBFBFA!important;color:#151515!important;box-shadow:var(--tempo-disc)!important;transition:transform .12s ${tempoOUT}}
${P} #top .ib:active{transform:scale(.92)}
${P} #top .av,${P}:not(.sg-over) #top .av{background:#151515;color:#F5F5F2;box-shadow:var(--tempo-disc)}
${P} #top .hello h1,${P} #top .hello h1 em,${P}:not(.sg-over) #top .hello h1,${P}:not(.sg-over) #top .hello h1 em{color:#151515!important;font-weight:600!important;letter-spacing:-.02em}
${P} #top .hello .cap,${P}:not(.sg-over) #top .hello .cap,${P} #top .hello h1 .hl1{color:var(--muted)!important;font-family:var(--tempo-mono);font-size:12px}
${P}:not(.sg-over) #top .hello{opacity:0}
${P} #top .hello{transition:opacity .18s}
/* ---------- the dial ---------- */
${P} .tempo-dial{position:relative;flex:none;border-radius:50%;background:linear-gradient(155deg,#FFFFFF 10%,#F0F0ED 90%);
  box-shadow:inset 0 1px 0 #fff,0 0 0 1px rgb(20 20 24 / .03),-8px -10px 22px rgb(255 255 255 / .9),0 2px 3px rgb(20 20 24 / .05),12px 22px 36px -10px rgb(20 20 30 / .24)}
${P} .tempo-dial>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
${P} .tempo-dial circle.p{fill:#151515}${P} .tempo-dial circle.f{fill:#C4C4BF}${P} .tempo-dial circle.n{fill:#FF5A1F}
${P} .tempo-dial circle.m{fill:none;stroke:#151515;stroke-width:1.6}
${P} .tempo-well{position:absolute;inset:16%;border-radius:50%;background:#EFEFEC;box-shadow:inset 2px 3px 8px rgb(20 20 24 / .1),inset -2px -3px 6px rgb(255 255 255 / .95);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#151515;text-align:center;padding:0 10px}
${P} .tempo-n,${P} #view .tempo-n{font-family:var(--tempo-dot)!important;font-weight:500!important;letter-spacing:.02em!important;font-variant-numeric:tabular-nums;line-height:1;color:#151515;margin:0;display:flex;align-items:center;justify-content:center}
${P} .tempo-pt{display:inline-block;width:.12em;height:.12em;margin:0 .1em;background:currentColor;align-self:flex-end;vertical-align:baseline}
${P} .tempo-col{display:block;width:.12em;height:.46em;margin:0 .12em;background:linear-gradient(currentColor,currentColor) top/100% .12em no-repeat,linear-gradient(currentColor,currentColor) bottom/100% .12em no-repeat}
${P} .tempo-cap,${P} .tempo-well .cap{font:500 12px/1.2 var(--tempo-mono);letter-spacing:0;color:#5E5E5A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;text-transform:none}
${P} .tempo-sub{font:500 12px/1.2 var(--tempo-mono);color:#5E5E5A;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;max-width:100%;background:none;padding:0;border:0}
${P} .tempo-sub span{overflow:hidden;text-overflow:ellipsis}
${P} .tempo-sub svg{width:13px;height:13px;flex:none}
${P} .tempo-nx{min-height:44px;margin:-8px 0 -22px;padding:0 10px;border-radius:999px;color:#5E5E5A}
${P} .tempo-nx:active{color:#151515}
${P} .tempo-big{width:max(228px,min(288px,calc(100vw - 102px),calc(100dvh - 412px)));aspect-ratio:1;margin:0 auto}
${P} .tempo-big .tempo-n{font-size:clamp(46px,14vw,60px);margin:12px 0 14px}
${P} .tempo-top{display:flex;flex-direction:column;align-items:stretch}
/* ---------- the alarm: the one loud thing on the page ---------- */
${P} .tempo-alert{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;align-items:center;gap:12px;min-height:64px;margin:0 0 20px;padding:10px 14px 10px 10px;border-radius:22px;background:var(--tempo-urgent);color:#fff;text-align:left;
  box-shadow:inset 0 1px 0 rgb(255 255 255 / .22),0 1px 2px rgb(20 20 24 / .16),0 14px 24px -14px rgb(90 12 8 / .6);transition:transform .12s ${tempoOUT}}
${P} .tempo-alert:active{transform:scale(.98)}
${P} .tempo-ab{width:44px;height:44px;border-radius:50%;background:#fff;color:var(--tempo-urgent-text);display:grid;place-items:center;box-shadow:0 1px 2px rgb(60 8 4 / .3)}
${P} .tempo-ab svg{width:20px;height:20px}
${P} .tempo-at{display:grid;gap:2px;min-width:0}
${P} .tempo-at b{font:600 16px/1.25 var(--sgf);letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${P} .tempo-alert .tempo-at small{font:500 12px/1.3 var(--tempo-mono);color:#fff!important}
${P} .tempo-am{font:500 12px var(--tempo-mono);padding:4px 8px;border-radius:999px;background:rgb(0 0 0 / .22);color:#fff}
${P} .tempo-alert>svg.i{width:18px;height:18px;transform:rotate(-90deg);opacity:.9}
/* ---------- round controls ---------- */
${P} .tempo-ctl,${P} .hero .hero-actions.tempo-ctl{display:flex;justify-content:center;align-items:flex-start;gap:28px;margin:24px 0 0;padding:0;border:0;flex-wrap:nowrap}
${P} .tempo-k,${P} .hero .pill.tempo-k{display:grid;justify-items:center;align-content:start;gap:8px;width:72px;min-width:72px;height:auto;min-height:44px;padding:0;margin:8px 0 0;border-radius:0;background:none!important;box-shadow:none!important;color:#5E5E5A!important;font:500 12px/1.2 var(--tempo-mono)!important;letter-spacing:0;white-space:nowrap;overflow:visible;flex:none;-webkit-tap-highlight-color:transparent}
${P} .tempo-k>svg{box-sizing:content-box;width:22px;height:22px;padding:19px;border-radius:50%;background:#FBFBFA;color:#151515!important;box-shadow:var(--tempo-disc);stroke-width:1.9;transition:transform .12s ${tempoOUT};margin:0}
${P} .tempo-k>span{color:#5E5E5A}
${P} .tempo-k.tempo-kp,${P} .hero .pill.tempo-k.tempo-kp{margin-top:0;width:80px;min-width:80px}
${P} .tempo-k.tempo-kp>svg{width:26px;height:26px;padding:25px;background:#FF5A1F;color:#151515!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .38),inset 0 -1px 0 rgb(20 20 24 / .12),0 1px 2px rgb(20 20 24 / .18),0 14px 22px -10px rgb(70 30 14 / .55)}
${P} .tempo-k:active>svg{transform:scale(.93);box-shadow:inset 0 1px 3px rgb(20 20 24 / .18),0 0 0 1px rgb(20 20 24 / .04)}
${P} .tempo-k.tempo-kp:active>svg{box-shadow:inset 0 2px 4px rgb(80 24 4 / .4)}
${P} .tempo-gone{display:none!important}
/* ---------- section heads ---------- */
${P} .pane>section.sec,${P} #dayPane>section.sec{margin-top:32px}
${P} .sec-h{min-height:44px;margin:0 0 8px;gap:8px;align-items:center}
${P} .sec-h .tempo-ct2{font:500 12px var(--tempo-mono);color:#5E5E5A;margin-top:5px}
${P} .sec-h .tempo-sp{flex:1}
${P} .sec-h .link,${P} #view .card-s .link,${P} .link{min-height:44px;padding:0 4px;background:none!important;box-shadow:none!important;color:#151515;font:500 14px var(--sgf);border-radius:999px;text-decoration:none}
${P} .sec-h .link{padding:0 16px;height:44px;min-height:44px;margin:0;background:#FBFBFA!important;box-shadow:var(--tempo-disc)!important;position:relative}
${P} .sec-h .link svg{width:15px;height:15px}
${P} .tempo-plus{width:44px;height:44px;border-radius:50%;background:#FBFBFA;color:#151515;box-shadow:var(--tempo-disc);display:grid;place-items:center;flex:none;transition:transform .12s ${tempoOUT}}
${P} .tempo-plus svg{width:18px;height:18px}
${P} .tempo-plus:active,${P} .sec-h .link:active{transform:scale(.93)}
${P} :is(.tempo-up,.tempo-num) .sec-h h2::after{display:none!important}
/* ---------- rails of small cards ---------- */
${P} .tempo-rail,${P} .tempo-hab .habits{display:flex;gap:12px;margin:0 -16px;padding:4px 16px 22px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x proximity;scroll-padding:0 16px;-webkit-overflow-scrolling:touch;scrollbar-width:none;grid-template-columns:none}
${P} .tempo-rail::-webkit-scrollbar,${P} .tempo-hab .habits::-webkit-scrollbar{display:none}
${P} .tempo-up,${P} .tempo-hab{margin-bottom:-22px}
${P} .tempo-cd,${P} #view .dl.tempo-cd{position:relative;flex:none;width:156px;height:176px;padding:10px 14px 14px;border-radius:22px;background:#FBFBFA!important;color:#151515;box-shadow:var(--tempo-raise)!important;scroll-snap-align:start;display:flex;flex-direction:column;align-items:flex-start;text-align:left;overflow:hidden;border:0;transition:transform .14s ${tempoOUT}}
${P} .tempo-cd:active{transform:scale(.975)}
${P} .tempo-ct{height:44px;display:flex;align-items:center;flex:none}
${P} .tempo-cd .chk.tempo-tg{width:auto;height:44px;min-width:44px;padding:0;margin:0;display:flex;align-items:center;background:none;box-shadow:none;border:0}
${P} .tempo-cd .chk.tempo-tg i{display:none}
${P} .tempo-cd .chk.tempo-tg::before,${P} .tempo-pl,${P} .tempo-hab .habit::before{content:"To do";display:inline-flex;align-items:center;height:28px;padding:0 12px;border-radius:999px;background:#E6E6E2;color:#3A3A37;font:500 12px/1 var(--sgf);box-shadow:inset 0 1px 1px rgb(20 20 24 / .08);white-space:nowrap}
${P} .tempo-cd .chk.tempo-tg.on::before,${P} .tempo-hab .habit.on::before{content:"Done";background:#151515;color:#F5F5F2;box-shadow:none}
${P} .tempo-pl{margin:8px 0;flex:none;background:#151515;color:#F5F5F2;box-shadow:none}
${P} .tempo-cb{display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-end;gap:0;flex:1;width:100%;min-width:0;min-height:0;padding:0;margin:0;background:none;text-align:left;color:inherit}
${P} .tempo-cd .rt,${P} .tempo-cd .dl-t{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font:500 13px/1.3 var(--sgf);color:#5E5E5A;letter-spacing:0;white-space:normal;margin:0;text-decoration:none;flex:none;max-height:34px}
${P} .tempo-cn,${P} #view .dl.tempo-cd .cd-l{display:flex;align-items:baseline;gap:6px;font:500 30px/1 var(--tempo-dot)!important;letter-spacing:.02em!important;color:#151515;margin:8px 0 8px;font-variant-numeric:tabular-nums;white-space:nowrap}
${P} #view .dl.tempo-cd .cd-l span{font:inherit!important;letter-spacing:inherit!important}
${P} .tempo-cn small,${P} #view .dl.tempo-cd .cd-l small{font:500 12px var(--tempo-mono)!important;letter-spacing:0!important;color:#5E5E5A}
${P} .tempo-cd .rm-m,${P} .tempo-cd .dl-s{display:block;font:500 12px/1.2 var(--tempo-mono)!important;color:#5E5E5A;letter-spacing:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;margin:0}
${P} .tempo-cd .rm-m span{font:inherit;color:inherit}
${P} .tempo-cd .dl-t{margin-top:auto;order:1}${P} #view .dl.tempo-cd .cd-l{order:2}${P} .tempo-cd .dl-s{order:3}
${P} .tempo-cd .dl-bar{display:none}
${P} .tempo-lv{position:absolute;right:14px;top:18px;height:28px;display:inline-flex;align-items:center;font:600 12px var(--sgf);color:var(--tempo-high-text)}
${P} .tempo-lv::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--tempo-high);margin-right:6px}
${P} .tempo-cd.tempo-late .tempo-lv{color:var(--tempo-urgent-text)}
${P} .tempo-cd.tempo-late .tempo-lv::before{background:var(--tempo-urgent)}
${P} .tempo-cd.tempo-late{box-shadow:inset 0 0 0 2px var(--tempo-urgent),var(--tempo-raise)!important}
${P} .tempo-cd.tempo-late .tempo-cn,${P} .tempo-cd.tempo-late .rm-m{color:var(--tempo-urgent-text)}
${P} .tempo-cd.lv-Urgent{background:var(--tempo-urgent)!important;color:#fff;box-shadow:inset 0 1px 0 rgb(255 255 255 / .22),0 1px 2px rgb(20 20 24 / .16),0 14px 22px -14px rgb(90 12 8 / .6)!important}
${P} .tempo-cd.lv-Urgent :is(.rt,.tempo-cn,.tempo-cn small,.rm-m,.rm-m *,.tempo-lv){color:#fff!important}
${P} .tempo-cd.lv-Urgent .tempo-lv::before{background:#fff}
${P} .tempo-cd.lv-Urgent .chk.tempo-tg::before{background:#fff;color:var(--tempo-urgent-text);box-shadow:none}
${P} .tempo-cd.lv-Low .rt{color:#6E6E69}
${P} .tempo-cd.done{opacity:.55}
/* habits */
${P} .tempo-hab .habit,${P} #view .tempo-hab .habit{position:relative;flex:none;width:156px;height:176px;min-height:0;padding:18px 14px 14px;border-radius:22px;background:#FBFBFA!important;box-shadow:var(--tempo-raise)!important;scroll-snap-align:start;display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:0;overflow:hidden;transition:transform .14s ${tempoOUT}}
${P} .tempo-hab .habit:active{transform:scale(.975)}
${P} .tempo-hab .habit::before{content:"Off";flex:none}
${P} .tempo-hab .habit.on::before{content:"On"}
${P} .tempo-hab .habit .hring{position:absolute;right:12px;top:14px;width:36px;height:36px;background:none!important;display:grid;place-items:center;color:#5E5E5A}
${P} .tempo-hab .habit .hring>span{background:none;width:auto;height:auto}
${P} .tempo-hab .habit .hring svg{width:18px;height:18px}
${P} .tempo-hab .habit>b{margin-top:auto;font:500 13px/1.3 var(--sgf);color:#5E5E5A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
${P} #view .tempo-hab .habit .tempo-hn{font:500 30px/1 var(--tempo-dot)!important;font-style:normal!important;font-family:var(--tempo-dot)!important;letter-spacing:.02em;color:#151515;margin:8px 0}
${P} #view .tempo-hab .habit:not(.on) .tempo-hn{color:#8C8C87}
${P} .tempo-hab .habit>small{font:500 12px/1.2 var(--tempo-mono);color:#5E5E5A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
${P} #view .tempo-hab .habit.hmore{opacity:1}${P} .tempo-hab .habit.hmore>b{color:#151515}${P} #view .tempo-hab .habit.hmore>small{color:#5E5E5A!important;opacity:1}
${P} .tempo-hab .habit.hmore::before{content:"New";background:#151515;color:#F5F5F2;box-shadow:none}
${P} .tempo-hab .rvcard{padding:16px}
${P} .hsugg{display:flex;flex-wrap:wrap;gap:8px}
/* ---------- the numbers: one panel, cells divided by hairlines ---------- */
${P} .tempo-num .sgbento{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:auto;gap:1px;background:rgb(20 20 24 / .09);border-radius:28px;overflow:hidden;box-shadow:var(--tempo-raise);margin:0}
${P} .tempo-num .sgt,${P} #view .tempo-num .sgt{border-radius:0!important;grid-column:auto!important;grid-row:auto!important;background:#FBFBFA!important;color:#151515;box-shadow:none!important;padding:14px 14px 14px;min-height:92px;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;gap:8px;grid-column:auto;grid-row:auto;transition:none}
${P} .tempo-num .sgt:active{background:#F1F1EE!important;transform:none}
${P} .tempo-num .sgt .ic{display:none}
${P} .tempo-num .sgt .l,${P} #view .tempo-num .sgt .l,${P} #view .tempo-num .sgt.big .l{order:-1;font:500 12px/1.2 var(--tempo-mono)!important;letter-spacing:0!important;color:#5E5E5A!important;white-space:nowrap}
${P} .tempo-num .sgt .n,${P} #view .tempo-num .sgt .n{font:500 26px/1 var(--tempo-dot)!important;letter-spacing:.01em!important;color:#151515;font-variant-numeric:tabular-nums}
${P} #view .tempo-num .sgt .n small{font:500 12px var(--tempo-mono)!important;letter-spacing:0!important;color:#5E5E5A;margin-left:4px}
${P} #view .tempo-num .sgt.big{grid-column:1/-1!important;display:block!important;padding:16px!important;min-height:0!important;height:auto!important;--paper-ink:#151515;--paper-sub:#5E5E5A}
${P} #view .tempo-num .sgt.big .sgin{position:static!important;inset:auto!important;display:grid!important;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto auto;column-gap:16px;row-gap:8px;width:100%;height:auto;padding:0!important;margin:0}
${P} #view .tempo-num .sgt.big .l{grid-area:1/1!important;margin:0}
${P} #view .tempo-num .sgt.big .n{grid-area:2/1!important;font-size:34px!important;margin:0}
${P} #view .tempo-num .sgt.big .v{grid-area:3/1!important;font:500 13px/1.3 var(--sgf);color:#5E5E5A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;margin:0}
${P} #view .tempo-num .sgt.big :is(.sgwk,.sgring){grid-area:1/2/4/3!important;align-self:end;justify-self:end;width:auto!important;margin:0!important;gap:8px;position:static!important}
${P} #view .tempo-num .sgwk .d{width:14px;flex:none}
${P} .tempo-num .sgwk .bar{background:#C4C4BF!important;border-radius:999px;width:6px}
${P} .tempo-num .sgwk .d.on .bar{background:#151515!important}
${P} .tempo-num .sgwk .lb{font:500 11px var(--tempo-mono)!important;color:#5E5E5A!important}
${P} .tempo-num .sgwk .d.on .lb{color:#151515!important}
${P} .tempo-num .sgring circle{stroke:#DCDCD8}${P} .tempo-num .sgring circle.a{stroke:#151515}
${P} .tempo-num .sgt.nx{display:none}
${P} .sgbar{width:100%;height:6px;border-radius:999px;background:#E3E3DF;box-shadow:inset 0 1px 1px rgb(20 20 24 / .1);overflow:hidden}
${P} .sgbar i{background:#151515!important;border-radius:999px;transform-origin:0 50%}
/* ---------- surfaces: raised white cards, inset wells ---------- */
${P} #view :is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat,ul.list.rml,.folder){background:#FBFBFA!important;box-shadow:var(--tempo-raise)!important;border:0!important}
${P} #view :is(.card-s,.list,.wcard,.heat,.banner,.empty){border-radius:22px}
${P} #view .card-s :is(.card-s,.habit,.tile,.stat,.ts-tile,.hstat,.tchip,.empty,.tcard),${P} #view .sec[data-shade] .card-s :is(.card-s,.habit,.stat,.ts-tile,.hstat,.tchip){background:#F1F1EE!important;box-shadow:none!important}
${P} .mot{border-radius:22px;min-height:64px;padding:10px 16px 10px 10px}
${P} .mot .mi{width:44px;height:44px;border-radius:50%;background:var(--tempo-well-bg);box-shadow:var(--tempo-well)}
${P} .mot b{font:600 15px var(--sgf)}${P} .mot small{font:500 12px var(--tempo-mono);color:#5E5E5A}
${P} .banner{padding:14px 16px}${P} .pane>.banner{margin:20px 0 0!important}
${P} .banner button:not(.bkx){background:#151515!important;color:#F5F5F2!important;border-radius:999px;font:600 14px var(--sgf);box-shadow:none!important}
${P} .banner .bkx{background:none!important;box-shadow:none!important;color:#5E5E5A}
${P} .ico{background:var(--tempo-well-bg);color:#151515;border-radius:50%;box-shadow:var(--tempo-well)}
${P} .meta,${P} .delta,${P} .tag{background:#E8E8E4;color:#2E2E2C;font-family:var(--tempo-mono);font-size:12px;font-weight:500;letter-spacing:0}
${P} .meta.late{background:var(--tempo-urgent);color:#fff}
${P} .meta.soon{background:#151515;color:#F5F5F2}
${P} .dl-bar{background:#E3E3DF}
${P} .tiles .tile .ring circle:first-child{stroke:#E3E3DF}
${P} .tiles .tile .ring .arc{stroke:#151515}
${P} .tile .ring span,${P} .tile .ring span svg,${P} .banner>svg{color:#151515!important;stroke:currentColor}
${P} .tile .cap,${P} .stat .cap,${P} .hstat .cap{font-family:var(--tempo-mono);font-size:12px;color:#5E5E5A;letter-spacing:0;text-transform:none}
/* list rows */
${P} #view ul.list{padding:4px 16px}
${P} #view ul.list>li.row{min-height:60px;border:0;box-shadow:inset 0 -1px 0 rgb(20 20 24 / .07);background:transparent}
${P} #view ul.list>li.row:last-child{box-shadow:none}
${P} .chk{transition:transform .12s ${tempoOUT}}
${P} .chk:active{transform:scale(.9)}
${P} .chk i{width:28px;height:28px;border-radius:50%;border:0;background:var(--tempo-well-bg);box-shadow:var(--tempo-well);color:transparent}
${P} .chk.on i{background:#151515;box-shadow:none;color:#FBFBFA}
${P} li.row.done .rt{color:#6E6E69}
/* reminders: four levels. Urgent is a solid block, overdue is ringed in red, High carries an amber mark, the rest stay quiet */
${P} #view ul.list.rml{display:grid;gap:8px;padding:0;background:none!important;box-shadow:none!important}
${P} #view ul.rml>li.row.rmd{min-height:64px;padding:8px 8px 8px 10px;border-radius:22px!important;background:#FBFBFA!important;box-shadow:var(--tempo-raise)!important;gap:12px}
${P} ul.rml>li.rmd::after{display:none!important}
${P} ul.rml>li.rmd .rm-b{width:44px;height:44px;border-radius:50%;background:var(--tempo-well-bg)!important;box-shadow:var(--tempo-well)!important;color:#151515!important;animation:none!important;flex:none}
${P} ul.rml>li.rmd .rt{font:500 15px/1.3 var(--sgf);color:#151515}
${P} ul.rml>li.rmd .rm-m{font:500 12px/1.3 var(--tempo-mono);color:#5E5E5A;gap:8px}
${P} ul.rml>li.rmd .rm-m .tdy{color:#151515}
${P} ul.rml>li.rmd .rm-m .late{color:var(--tempo-urgent-text);font-weight:500}
${P} ul.rml>li.rmd .rm-m b.lvt{font:600 12px var(--sgf);padding:0;background:none;color:var(--imp)!important}
${P} #view ul.rml>li.rmd:has(.late):not(.lv-Urgent){box-shadow:inset 0 0 0 2px var(--tempo-urgent),var(--tempo-raise)!important}
${P} ul.rml>li.rmd:has(.late):not(.lv-Urgent) .rm-b{background:var(--tempo-urgent)!important;color:#fff!important;box-shadow:none!important}
${P} ul.rml>li.rmd.lv-High .rm-b{background:#FFF1D6!important;color:var(--tempo-high-text)!important;box-shadow:inset 0 0 0 2px var(--tempo-high)!important}
${P} ul.rml>li.rmd.lv-High .rt{font-weight:600}
${P} ul.rml>li.rmd.lv-Low .rt{color:#5E5E5A;opacity:1}
${P} ul.rml>li.rmd.lv-Low .rm-b{color:var(--tempo-low-text)!important}
${P} #view ul.rml>li.rmd.lv-Urgent{background:var(--tempo-urgent)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .22),0 1px 2px rgb(20 20 24 / .16),0 14px 22px -14px rgb(90 12 8 / .6)!important;min-height:72px}
${P} ul.rml>li.rmd.lv-Urgent .rm-b{background:#fff!important;color:var(--tempo-urgent-text)!important;box-shadow:0 1px 2px rgb(60 8 4 / .3)!important}
${P} ul.rml>li.rmd.lv-Urgent .rt{color:#fff;font-weight:600;font-size:16px}
${P} ul.rml>li.rmd.lv-Urgent .rm-m,${P} ul.rml>li.rmd.lv-Urgent .rm-m *{color:#fff!important}
${P} ul.rml>li.rmd.lv-Urgent .rm-m b.lvt{background:none!important;padding:0;color:#fff!important}
${P} ul.rml>li.rmd.lv-Urgent .chk i{background:rgb(0 0 0 / .2);box-shadow:inset 0 0 0 2px #fff}
${P} ul.rml>li.rmd.lv-Urgent .lvb i{background:currentColor}
${P} li.row.lvr:not(.rmd).lv-Urgent{box-shadow:inset 0 -1px 0 rgb(20 20 24 / .07)!important;background:none!important}
${P} li.row.lvr:not(.rmd) .lvt{font:600 12px var(--sgf);color:var(--imp)}
${P} li.row.lvr:not(.rmd).lv-Urgent .lvt{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 10px;border-radius:999px;background:var(--tempo-urgent);color:#fff}
${P} li.row.lvr:not(.rmd).lv-Urgent .lvt .lvb i{background:#fff}
${P} li.row.lvr:not(.rmd).lv-Urgent .rt{font-weight:600}
${P} li.row.lvr:not(.rmd).lv-High,${P} li.row.lvr:not(.rmd).lv-Low{box-shadow:inset 0 -1px 0 rgb(20 20 24 / .07)!important}
/* ---------- controls ---------- */
${P} .primary{background:#FF5A1F!important;color:#151515!important;border-radius:999px!important;min-height:52px;font:600 15px var(--sgf)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .38),inset 0 -1px 0 rgb(20 20 24 / .12),0 1px 2px rgb(20 20 24 / .16),0 12px 20px -12px rgb(70 30 14 / .55);transition:transform .12s ${tempoOUT}}
${P} .secondary,${P} .sheet .ghost,${P} .sheet [data-introplay]{background:#FBFBFA!important;color:#151515!important;border-radius:999px!important;min-height:52px;font:500 15px var(--sgf)!important;box-shadow:var(--tempo-disc)!important;border:0!important;transition:transform .12s ${tempoOUT}}
${P} .primary:active,${P} .secondary:active{transform:scale(.97)}
${P} :is(.primary,.secondary):disabled{box-shadow:none!important;opacity:.5}
${P} .x{width:44px;height:44px;border-radius:50%;background:#FBFBFA!important;color:#151515;box-shadow:var(--tempo-disc)!important;display:grid;place-items:center;transition:transform .12s ${tempoOUT}}
${P} .x:active{transform:scale(.92)}
${P} .x svg{width:18px;height:18px}
${P} .seg2{background:var(--tempo-well-bg)!important;box-shadow:var(--tempo-well);border-radius:999px;padding:4px;gap:0;border:0;min-height:52px}
${P} .seg2 button{min-height:44px;border-radius:999px;background:none;color:#4A4A46;font:500 14px var(--sgf);transition:transform .12s ${tempoOUT}}
${P} .seg2 button[aria-pressed="true"]{background:#FBFBFA!important;color:#151515!important;box-shadow:var(--tempo-disc);font-weight:600}
${P} .seg2 button:active{transform:scale(.96)}
${P} .chips.tempo-seg{display:flex;gap:0;margin:24px -16px 0;padding:4px 16px 12px;overflow-x:auto;scrollbar-width:none}
${P} .chips.tempo-seg::-webkit-scrollbar{display:none}
${P} .chips.tempo-seg .chip{flex:none;height:44px;padding:0 16px;border-radius:999px;background:var(--tempo-well-bg)!important;color:#4A4A46!important;box-shadow:inset 0 1px 0 rgb(20 20 24 / .1),inset 0 -1px 0 rgb(255 255 255 / .8)!important;font:500 14px var(--sgf);border-radius:0}
${P} .chips.tempo-seg .chip:first-child{border-radius:999px 0 0 999px;padding-left:20px}
${P} .chips.tempo-seg .chip:last-child{border-radius:0 999px 999px 0;padding-right:20px}
${P} .chips.tempo-seg .chip .ico{display:none}
${P} .chips.tempo-seg .chip.on{position:relative;color:#151515!important;font-weight:600;background:var(--tempo-well-bg)!important;z-index:1}
${P} .chips.tempo-seg .chip.on::before{content:"";position:absolute;inset:4px 0;border-radius:999px;background:#FBFBFA;box-shadow:var(--tempo-disc);z-index:-1}
${P} .chips.tempo-seg .chip:first-child.on::before{left:4px}${P} .chips.tempo-seg .chip:last-child.on::before{right:4px}
${P} .chip:not(.tempo-seg .chip){background:#FBFBFA!important;color:#151515!important;box-shadow:var(--tempo-disc)!important;border-radius:999px;font:500 14px var(--sgf);padding:0 16px;transition:transform .12s ${tempoOUT}}
${P} .chip:not(.tempo-seg .chip):active{transform:scale(.96)}
${P} .chip:not(.tempo-seg .chip).on,${P} .chip:not(.tempo-seg .chip)[aria-pressed="true"]{background:#151515!important;color:#F5F5F2!important;box-shadow:none!important}
${P} .chip svg{width:16px;height:16px}
${P} .chip small{font:500 12px var(--tempo-mono);color:#5E5E5A}
${P} input,${P} textarea,${P} select,${P} .jg-min{background-color:var(--tempo-well-bg)!important;box-shadow:var(--tempo-well)!important;color:#151515;border:0!important;border-radius:16px;font-family:var(--sgf)}
${P} input::placeholder,${P} textarea::placeholder{color:#62625E;opacity:1}
${P} input:focus,${P} textarea:focus,${P} select:focus{box-shadow:inset 0 0 0 2px #151515!important;outline:0}
${P} .qbar{background:var(--tempo-well-bg)!important;box-shadow:var(--tempo-well);border-radius:999px;border:0}
${P} .qbar input{background:transparent!important;box-shadow:none!important}
${P} .qbar button[type="submit"]{width:44px;height:44px;border-radius:50%;background:#151515;color:#F5F5F2}
/* ---------- the hero on the other tabs ---------- */
${P} .hero,${P} .hero[class*=" h-"],${P} .journ-hero{background:#FBFBFA!important;color:#151515;border-radius:28px;box-shadow:var(--tempo-raise);padding:20px}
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
${P} .hero .tempo-hs .lead{max-width:none;font:400 14px/1.4 var(--sgf);color:#5E5E5A;margin:0}
${P} .hero .tempo-hs .lead b{font-weight:600;color:#151515}
${P} .hero .tempo-hs .hero-stats{display:grid;grid-template-columns:1fr;gap:0;margin:0;padding:0;border:0}
${P} .hero .tempo-hs .hero-stats>div{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:8px 0;border:0;box-shadow:inset 0 1px 0 rgb(20 20 24 / .09);min-width:0}
${P} .hero .tempo-hs .hero-stats .cap{font:500 12px var(--tempo-mono);color:#5E5E5A;white-space:nowrap}
${P} .hero .tempo-hs .hero-stats b,${P} .hero .hero-stats b{font:600 15px/1.2 var(--sgf)!important;letter-spacing:-.01em!important;color:#151515!important;white-space:nowrap;font-variant-numeric:tabular-nums}
${P} .hero.tempo-hx .tempo-ctl{margin-top:16px}
${P} .hero:not(.tempo-hx) .hero-actions.tempo-ctl{margin-top:20px}
${P} .hero .cap{font-family:var(--tempo-mono);font-size:12px;letter-spacing:0;text-transform:none;color:#5E5E5A}
${P} .hero .pill:not(.tempo-k).glassy{background:#F1F1EE!important;color:#151515!important}
/* ---------- calendar ---------- */
${P} .cal-ctl{margin:0 0 12px}
${P} .cal-f{gap:8px}
${P} .cal-f button{min-height:44px;border-radius:999px;background:#FBFBFA;color:#151515;box-shadow:var(--tempo-disc);font:500 13px var(--sgf);padding:0 14px;transition:transform .12s ${tempoOUT}}
${P} .cal-f button[aria-pressed="false"]{background:var(--tempo-well-bg);box-shadow:var(--tempo-well);color:#5E5E5A}
${P} .cal-f button i{background:#5E5E5A!important}${P} .cal-f button i.due{background:var(--tempo-urgent)!important}
${P} .cal-f button:active{transform:scale(.96)}
${P} .wk.card-s{background:#FBFBFA!important;box-shadow:var(--tempo-raise)!important;border-radius:28px!important;padding:12px}
${P} .wk-top b{font:600 16px var(--sgf);letter-spacing:-.01em}
${P} .wk-nav{width:44px;height:44px;border-radius:50%;background:#FBFBFA;box-shadow:var(--tempo-disc);color:#151515;transition:transform .12s ${tempoOUT}}
${P} .wk-nav:active{transform:scale(.92)}
${P} .mgrid{gap:4px 0;justify-items:center}
${P} .mgrid .mh{font:500 12px var(--tempo-mono);color:#5E5E5A;letter-spacing:0;text-transform:none}
${P} .mgrid .mc{width:44px!important;height:48px!important;min-height:48px;padding:0;border-radius:999px;background:none!important;box-shadow:none!important;display:grid;grid-template-rows:34px 8px;align-content:center;justify-items:center;transition:transform .12s ${tempoOUT}}
${P} .mgrid .mc b{font:500 17px/34px var(--tempo-dot)!important;letter-spacing:0!important;color:#151515;width:34px;height:34px;border-radius:50%;text-align:center}
${P} .mgrid .mc.out b{color:#70706C}
${P} .mgrid .mc .dots{height:6px;gap:3px}
${P} .mgrid .mc .dots i{width:4px;height:4px;border-radius:50%;background:#8A8A85}
${P} .mgrid .mc .dots i.due{background:var(--tempo-urgent)}
${P} .mgrid .mc.on b,${P} .mgrid .mc[aria-pressed="true"] b{background:#FBFBFA;box-shadow:var(--tempo-disc)}
${P} .mgrid .mc.today b{background:#151515;color:#F5F5F2;box-shadow:0 6px 10px -6px rgb(20 20 30 / .5)}
${P} .mgrid .mc:active{transform:scale(.9)}
${P} .wk-head .wd.today{background:#151515;color:#F5F5F2;border-radius:16px}
${P} .wk-head .wd i.has,${P} .wd i.has{background:#151515!important;color:#F5F5F2!important}${P} .wk-head .wd.today i.has{background:#F5F5F2!important;color:#151515!important}
${P} .wk-hours span{font:500 11px var(--tempo-mono);color:#5E5E5A}
${P} .wk .blk{background:#151515!important;color:#F5F5F2!important;border-radius:12px;border:0!important;box-shadow:0 6px 12px -8px rgb(20 20 30 / .5)}
${P} .wk .blk *{color:inherit!important}
${P} .nowline{background:#FF5A1F!important}${P} .nowline::before,${P} .nowline::after{background:#FF5A1F!important}
${P} .tray.card-s{border-radius:22px}
${P} .tchip{border-radius:16px}
/* ---------- tab bar: black floating pill, the active tab is a white capsule with its label ---------- */
${P}[data-lay="port"] .dock-in{justify-content:center;gap:10px}
${P}[data-lay="port"] nav.tabs{flex:none;width:auto;display:flex;align-items:center;height:60px;padding:6px;border-radius:999px;background:#151515;box-shadow:inset 0 1px 0 rgb(255 255 255 / .1),0 1px 2px rgb(20 20 24 / .2),0 18px 30px -14px rgb(20 20 30 / .55)!important}
${P}[data-lay="port"] .tabs #tabs{display:flex!important}
${P}[data-lay="port"] .tabs button{flex:none;width:44px;height:48px;padding:0;flex-direction:row;gap:8px;color:#9C9C97;font:600 14px var(--sgf);letter-spacing:-.01em;transition:color .2s;transform:none}
${P}[data-lay="port"] .tabs button svg{width:20px;height:20px;flex:none}
${P}[data-lay="port"] .tabs button span{display:none}
${P}[data-lay="port"] .tabs button.on{width:106px;color:#151515!important}
${P}[data-lay="port"] .tabs button.on span{display:block}
${P}[data-lay="port"] .tabs button.under{color:#151515!important}
${P}[data-lay="port"] .tabs button:active svg{transform:scale(.88)}
${P} .tabs button svg{transition:transform .12s ${tempoOUT}}
${P}[data-lay="port"] .tabs .ind,${P}[data-lay="port"] .tabs .ind.lens{top:6px;height:48px;border-radius:999px;background:#FBFBFA;box-shadow:inset 0 -1px 0 rgb(20 20 24 / .14)}
${P} .tabs.lensing button.on{color:#9C9C97!important}
${P} .tabs .ind.lens .lmag,${P} .tabs .ind.lens .lmag *{color:#151515!important}
${P} .fab{width:56px;height:56px;border-radius:50%;background:#FBFBFA!important;color:#151515!important;box-shadow:inset 0 1px 0 #fff,0 0 0 1px rgb(20 20 24 / .05),0 1px 2px rgb(20 20 24 / .1),0 16px 26px -12px rgb(20 20 30 / .45)!important;transition:transform .12s ${tempoOUT}}
${P} .fab:active{transform:scale(.92)}
${P} .fab svg{width:24px;height:24px}
/* ---------- sheets: a raised panel that comes up from the bar ---------- */
${P} .sheet{background:#EDEDEA!important;box-shadow:inset 0 1px 0 #fff,0 0 0 1px rgb(20 20 24 / .04),0 -16px 44px -14px rgb(20 20 30 / .34);--surface2:#FBFBFA;border-radius:28px!important;padding:12px 16px 20px}
${P} .sheet .grab{width:36px;height:4px;margin-bottom:8px}
${P} .sh-h{align-items:flex-start;margin-bottom:16px;min-height:52px}
${P} .sh-h .lhs{display:grid;gap:0;padding-top:4px}
${P} .sh-h h3{font:600 26px/1.1 var(--sgf);letter-spacing:-.03em;color:#151515}
${P} .tempo-sh2{font:600 26px/1.1 var(--sgf);letter-spacing:-.03em;color:#82827D}
${P} #sheetBody>*{transition:none!important;opacity:1!important;transform:none}
${P} .sheet .navrow{min-height:60px;background:#FBFBFA;border-radius:0;box-shadow:inset 0 -1px 0 rgb(20 20 24 / .07);padding:8px 12px 8px 8px}
${P} .sheet .set-grp+.navrow{border-radius:22px 22px 0 0}
${P} .sheet .navrow:has(+.set-grp),${P} .sheet .navrow:last-of-type{border-radius:0 0 22px 22px;box-shadow:none}
${P} .sheet .set-grp+.navrow:has(+.set-grp),${P} .sheet .set-grp+.navrow:last-of-type{border-radius:22px}
${P} .sheet .navrow .ico{width:44px;height:44px;background:var(--tempo-well-bg);box-shadow:var(--tempo-well);color:#151515}
${P} .sheet .navrow .t{font:500 15px var(--sgf)}
${P} .sheet .navrow .t small{font:400 13px var(--sgf);color:#5E5E5A}
${P} .sheet .set-grp,${P} .ad-cap,${P} .ad-h,${P} .caf-gh,${P} .sgah{font:500 12px var(--tempo-mono);letter-spacing:0;text-transform:none;color:#5E5E5A;margin:16px 4px 8px}
${P} .ad-h i{display:none}
${P} .dzo,${P} .dzr{background:#FBFBFA;color:#151515;box-shadow:var(--tempo-disc);border-radius:22px}
${P} .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 2px #151515}
${P} .dzc{color:#151515;font-family:var(--tempo-mono);font-size:12px}
${P} .dzn small,${P} .dzo small{font-family:var(--sgf);font-weight:400}
/* the + sheet: the most used types are round controls, the rest are capsules */
${P} .ad-top{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:16px 8px;padding:4px 0 8px;width:100%;justify-items:center}
${P} .ad-big{width:100%!important;max-width:none!important;justify-self:stretch!important;margin:0!important;display:grid;justify-items:center;gap:8px;min-height:0;height:auto;padding:0;background:none!important;box-shadow:none!important;border:0;border-radius:0;color:#5E5E5A}
${P} .ad-big .ad-i{width:64px;height:64px;border-radius:50%;background:#FBFBFA!important;color:#151515!important;box-shadow:var(--tempo-disc)!important;display:grid;place-items:center;transition:transform .12s ${tempoOUT}}
${P} .ad-big .ad-i svg{width:24px;height:24px}
${P} .ad-big .ad-l{font:500 12px var(--tempo-mono);color:#5E5E5A}
${P} .ad-big:active .ad-i,${P} .ad-pill:active{transform:scale(.94)}
${P} .ad-big:active{box-shadow:none!important}
${P} .ad-pill{min-height:44px;border-radius:999px;background:#FBFBFA!important;box-shadow:var(--tempo-disc)!important;color:#151515;font:500 14px var(--sgf);border:0;transition:transform .12s ${tempoOUT}}
${P} .ad-pill .ad-i{background:none!important;box-shadow:none!important;color:#151515!important}
${P} .ad-g{margin-top:4px}
/* caffeine sheet, forms */
${P} .caf-l,${P} .caf-er,${P} .caf-dd,${P} .caf-rc button{background:#FBFBFA!important;box-shadow:var(--tempo-disc);border:0;border-radius:22px}
${P} .caf-l{box-shadow:none;background:none!important}
${P} .caf-l button{background:#FBFBFA;box-shadow:var(--tempo-disc);border-radius:16px}
${P} .caf-dd{border-radius:999px!important}
${P} .caf-go{min-width:72px}
${P} .caf-l{display:grid;gap:8px}${P} .caf-di{border-radius:50%!important}${P} .dzo .chev{transform:rotate(-90deg)}
${P} .caf-at input,${P} .caf-er input{border-radius:999px}
${P} .lvpick{gap:8px}
${P} .lvpick button{min-height:52px;border-radius:16px;background:#FBFBFA;box-shadow:var(--tempo-disc);color:var(--lc,#151515);font:500 13px var(--sgf);transition:transform .12s ${tempoOUT}}
${P} .lvpick button:active{transform:scale(.95)}
${P} .lvpick button[aria-pressed="true"]{background:#151515;color:#F5F5F2;box-shadow:none}
${P} .lvpick .sw-High[aria-pressed="true"]{background:var(--tempo-high);color:#151515}
${P} .lvpick .sw-Urgent[aria-pressed="true"]{background:var(--tempo-urgent);color:#fff}
${P} .sheet label,${P} .sheet .field>span,${P} .sheet .cap{font-family:var(--sgf);letter-spacing:0;text-transform:none}
${P} .sheet .card-s,${P} .sheet .list{background:#FBFBFA!important;box-shadow:var(--tempo-disc);border-radius:22px}
${P} .hicog button[aria-pressed="true"]{color:#151515}
${P} .swa button,${P} .swl button{font-family:var(--sgf)}
${P} .swl .sw-Urgent{background:var(--tempo-urgent)}${P} .swl .sw-High{background:#B87408}${P} .swl .sw-Low{background:#5F6C82}${P} .swl .sw-Normal{background:#3A3A37}
${P} .ilq,${P} .cw-more,${P} .fut,${P} #view input,${P} .caf-rc .secondary,${P} .sheet .secondary{min-height:44px;min-width:44px}
${P} .cw-more{display:flex;align-items:center;justify-content:center;font:500 14px var(--sgf);color:#151515}
${P} .hero .fd-nav button,${P} .fd-add{width:44px!important;height:44px!important;min-width:44px;border-radius:50%!important;background:#FBFBFA!important;box-shadow:var(--tempo-disc)!important;color:#151515!important}
${P} .hero .fdp{min-width:44px;border-radius:22px!important;background:#F1F1EE!important;box-shadow:none!important;color:#151515!important}
${P} .hero .fdp[aria-pressed="true"],${P} .hero .fdp.on{background:#151515!important;color:#F5F5F2!important}
${P} .hero .fdp[aria-pressed="true"] *,${P} .hero .fdp.on *{color:#F5F5F2!important}
${P} .hero .fdp .fill{background:#151515;opacity:.12}
/* short phones: the head, alarm and dial give up a few pixels so the three round controls clear the tab bar */
@media (max-height:720px){
${P} .sgscene.dz{padding-top:calc(var(--tb,62px) + 2px)}
${P} .sghd .sgl>i{font-size:30px;line-height:1.08}
${P} .sghd .sgl.sg2>i{min-height:32px}
${P} .pane>.sgscene+.sgcap+*{margin-top:12px}
${P} .tempo-alert{min-height:56px;margin-bottom:12px;padding:6px 12px 6px 6px;gap:10px;border-radius:20px}
${P} .tempo-alert .tempo-ab{width:44px;height:44px}
${P} .tempo-big{width:max(212px,min(288px,calc(100vw - 102px),calc(100dvh - 424px)))}
${P} .tempo-big .tempo-n{font-size:clamp(40px,12vw,52px);margin:8px 0 10px}
${P} .tempo-top>.tempo-ctl{margin-top:16px}
}
/* ---------- the opening ---------- */
${P} #sgx .tempo-cv{position:absolute;inset:0;background:#EBEBE8}
${P} #sgx .tempo-ix{position:absolute;will-change:transform,opacity}
${P} #sgx .tempo-dial{width:100%;height:100%;margin:0}
/* ---------- no motion ---------- */
${P}[data-motion="off"] *{transition:none!important}
@media (prefers-reduced-motion:reduce){${P} *{transition:none!important}}
</style>`);
}
