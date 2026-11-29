/* ===================== Nov 28: Coach + Nutrients (the MacroFactor / Built With Science style layer, free) =====================
   1. Expenditure: estimated every day from what you ate and how your trend weight moved, then smoothed.
        implied_t = (mean intake over the last 14 fully logged days) − (trend_t − trend_(t−14)) × 3,500 ÷ 14
        E_t       = E_(t−1) + k × (implied_t − E_(t−1)),   k = 0.12 × (logged days in window ÷ 14)
      A day counts as fully logged when its calories are at least 50% of your median logged day (and ≥ 800 kcal),
      so a half-logged day can't make it look like you burn less.
   2. Weekly check-in: target = E − goal rate (% of trend weight per week) × weight × 3,500 ÷ 7, then split into macros
      by the program you pick (balanced, low fat, low carb, keto) with protein set per lb of trend weight.
      The check-in works the same whether or not you hit last week's targets.
   3. Calorie schedule: the weekly total stays the same, but chosen days get more (e.g. weekends).
   4. Nutrients: 38 nutrients from the food database, per day or 7-day average, against adult daily values. */

const CO_DEF={on:false,goal:'lose',rate:-0.5,program:'balanced',protG:1,day:0,sched:'even',high:[0,5,6],hiPct:15,start:0,hist:[]};
const CO=()=>{const g=db.settings;g.coach={...CO_DEF,...(g.coach||{})};return g.coach};
const RATES={lose:[[-0.25,'Slow · 0.25%/wk'],[-0.5,'Moderate · 0.5%/wk'],[-0.75,'Fast · 0.75%/wk'],[-1,'Aggressive · 1%/wk']],maintain:[[0,'Hold weight']],gain:[[0.1,'Lean · 0.1%/wk'],[0.25,'Moderate · 0.25%/wk'],[0.5,'Fast · 0.5%/wk']]};
const PROGS=[['balanced','Balanced'],['lowfat','Low fat'],['lowcarb','Low carb'],['keto','Keto']];
const PROTS=[[0.7,'0.7 g/lb'],[0.8,'0.8 g/lb'],[1,'1.0 g/lb'],[1.2,'1.2 g/lb']];
const CWD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

const coIntake=d=>{if(typeof jDay==='function')return num(jDay(d).eaten);return sumKcal(of('food').filter(e=>e.date===d))};
const dIso=d=>{const x=new Date(d+'T00:00');return x};
const dAdd=(s,n)=>{const x=dIso(s);x.setDate(x.getDate()+n);return iso(x)};

/* daily trend weight for every calendar day (straight line between weigh-in days, held flat after the last) */
function coTrendDaily(){
  const tr=trendSeries(weights());if(!tr.length)return{map:new Map(),first:null};
  const map=new Map();
  for(let i=0;i<tr.length;i++){const a=tr[i],b=tr[i+1];map.set(a.date,a.t);
    if(b){const n=Math.round((dIso(b.date)-dIso(a.date))/864e5);for(let k=1;k<n;k++)map.set(dAdd(a.date,k),a.t+(b.t-a.t)*k/n)}}
  const last=tr[tr.length-1];for(let d=dAdd(last.date,1);d<=today();d=dAdd(d,1))map.set(d,last.t);
  return{map,first:tr[0].date,raw:tr};
}
let CO_MEMO=null;
function coModel(){
  const key=db.entries.length+'|'+today()+'|'+JSON.stringify(CO())+'|'+((typeof HC!=='undefined'&&HC.days)?HC.days.length:0);
  if(CO_MEMO&&CO_MEMO.key===key)return CO_MEMO.m;
  const T=coTrendDaily(),c=CO(),end=dAdd(today(),-1);
  const start0=T.first?(dAdd(end,-150)>T.first?dAdd(end,-150):T.first):dAdd(end,-30);
  const days=[];for(let d=start0;d<=end;d=dAdd(d,1))days.push({d,k:coIntake(d),w:T.map.get(d)});
  const ks=days.map(x=>x.k).filter(k=>k>=800).sort((a,b)=>a-b),med=ks.length?ks[Math.floor(ks.length/2)]:0;
  days.forEach(x=>x.full=x.k>=Math.max(800,med*.5));
  let E=num(c.start)||0;
  if(!E){const f=days.filter(x=>x.full).slice(0,14);E=f.length>=5?f.reduce((s,x)=>s+x.k,0)/f.length:num(db.settings.kcal)||2200}
  const series=[];
  for(let i=0;i<days.length;i++){const x=days[i];
    if(i>=13&&x.w!=null&&days[i-13].w!=null){
      const win=days.slice(i-13,i+1),full=win.filter(z=>z.full);
      if(full.length>=4){const avg=full.reduce((s,z)=>s+z.k,0)/full.length,dw=x.w-days[i-13].w;
        let imp=avg-dw*3500/14;imp=Math.max(1000,Math.min(6000,imp));
        E=E+0.12*(full.length/14)*(imp-E)}}
    series.push({d:x.d,E,k:x.k,full:x.full,w:x.w});
  }
  const last14=days.slice(-14),full14=last14.filter(x=>x.full).length,weigh14=(T.raw||[]).filter(p=>p.date>=dAdd(end,-13)).length;
  const W=T.map.get(today())??(T.raw&&T.raw.length?T.raw[T.raw.length-1].t:null);
  const wk=series.length>7?E-series[series.length-8].E:0;
  const m={E,series,W,full14,weigh14,wk,ready:full14>=7&&weigh14>=3&&series.length>=14,rateWk:typeof trendRate==='function'&&T.raw?trendRate(T.raw):null};
  CO_MEMO={key,m};return m;
}
/* weekly targets from expenditure + goal + program; per-day kcal from the schedule */
function coWeekly(m){
  const c=CO(),W=m.W||180,E=m.E;
  let k=E+num(c.rate)/100*W*3500/7;k=Math.max(1200,Math.min(6000,k));
  const p=Math.min(320,Math.round(num(c.protG)*W));
  return{k:Math.round(k/10)*10,p};
}
function coSplit(k,p,prog){
  const rest=Math.max(0,k-p*4);let f,cb;
  if(prog==='lowfat'){f=k*.2/9;cb=(rest-f*9)/4}
  else if(prog==='lowcarb'){cb=Math.max(50,k*.15/4);f=(rest-cb*4)/9}
  else if(prog==='keto'){cb=30;f=(rest-cb*4)/9}
  else{f=k*.3/9;cb=(rest-f*9)/4}
  return{k:Math.round(k),p,f:Math.max(20,Math.round(f)),c:Math.max(0,Math.round(cb))};
}
function coMult(dow){const c=CO();if(c.sched!=='high')return 1;const hi=(c.high||[]).length;if(!hi||hi>=7)return 1;const up=1+num(c.hiPct)/100,lo=(7-hi*up)/(7-hi);return c.high.includes(dow)?up:lo}
function coDayTargets(d){const c=CO();const h=c.hist[c.hist.length-1];if(!c.on||!h)return null;const k=h.k*coMult(dIso(d).getDay());return coSplit(k,h.p,c.program)}

function coCheckIn(manual){
  const c=CO(),m=coModel();
  if(!m.ready&&!manual)return null;
  const t=coWeekly(m),prev=c.hist[c.hist.length-1];
  const e={d:today(),E:Math.round(m.E),W:m.W?+m.W.toFixed(1):null,k:t.k,p:t.p,rate:c.rate,prog:c.program,full:m.full14,weigh:m.weigh14};
  if(prev&&prev.d===today())c.hist[c.hist.length-1]=e;else c.hist.push(e);c.hist=c.hist.slice(-52);
  const s=coDayTargets(today());if(s){Object.assign(db.settings,{kcal:s.k,protein:s.p,fat:s.f,carbs:s.c})}
  save();CO_MEMO=null;
  return{e,prev};
}
/* the check-in runs on its weekday (or once 7+ days have passed) */
function coAuto(){
  const c=CO();if(!c.on)return;const last=c.hist[c.hist.length-1];
  const due=!last||(dayDiff(last.d)<=-7)||(new Date().getDay()===num(c.day)&&last.d!==today()&&dayDiff(last.d)<=-4);
  if(due){const r=coCheckIn(false);if(r){toast(`Weekly check-in: ${fmtN(r.e.k)} kcal/day avg · ${r.e.p} g protein (you burn ~${fmtN(r.e.E)})`);render(false)}}
  else{const s=coDayTargets(today());if(s&&(db.settings.kcal!==s.k||db.settings.fat!==s.f||db.settings.carbs!==s.c||db.settings.protein!==s.p)){Object.assign(db.settings,{kcal:s.k,protein:s.p,fat:s.f,carbs:s.c});save()}}
}
{const _ac=typeof adaptCheck==='function'?adaptCheck:null;if(_ac)adaptCheck=function(){if(CO().on){coAuto();return}return _ac.apply(this,arguments)}}
setTimeout(()=>{try{coAuto()}catch(e){}},2500);
/* the old energy card and anything else asking for the model now get this estimate */
{const _em=energyModel;energyModel=function(days){const m=coModel();if(!m.ready)return _em.apply(this,arguments);const t=coWeekly(m);
  return{ok:true,avgIn:m.series.slice(-14).filter(x=>x.full).reduce((s,x,_,a)=>s+x.k/a.length,0),dTrend:m.series.length>14&&m.series[m.series.length-1].w!=null&&m.series[m.series.length-15].w!=null?m.series[m.series.length-1].w-m.series[m.series.length-15].w:0,span:14,tdee:m.E,target:t.k,rate:num(CO().rate)/100*(m.W||0),logged:m.full14}}}

/* ---------- nutrients ---------- */
const MIC_U={fiber:['Fiber','g',38,'carb'],sugar:['Sugars','g',0,'carb'],addsug:['Added sugar','g',-36,'carb'],satfat:['Saturated fat','g',-22,'fat'],transfat:['Trans fat','g',0,'fat'],monofat:['Monounsat. fat','g',0,'fat'],polyfat:['Polyunsat. fat','g',0,'fat'],omega3:['Omega-3','g',1.6,'fat'],omega6:['Omega-6','g',17,'fat'],chol:['Cholesterol','mg',-300,'fat'],
  sodium:['Sodium','mg',-2300,'min'],potassium:['Potassium','mg',3400,'min'],calcium:['Calcium','mg',1000,'min'],iron:['Iron','mg',8,'min'],magnesium:['Magnesium','mg',400,'min'],phosphorus:['Phosphorus','mg',700,'min'],zinc:['Zinc','mg',11,'min'],copper:['Copper','mg',0.9,'min'],manganese:['Manganese','mg',2.3,'min'],selenium:['Selenium','µg',55,'min'],iodine:['Iodine','µg',150,'min'],
  vita:['Vitamin A','µg',900,'vit'],vitc:['Vitamin C','mg',90,'vit'],vitd:['Vitamin D','µg',15,'vit'],vite:['Vitamin E','mg',15,'vit'],vitk:['Vitamin K','µg',120,'vit'],b1:['B1 Thiamin','mg',1.2,'vit'],b2:['B2 Riboflavin','mg',1.3,'vit'],b3:['B3 Niacin','mg',16,'vit'],b5:['B5 Pantothenic','mg',5,'vit'],b6:['B6','mg',1.3,'vit'],b7:['B7 Biotin','µg',30,'vit'],folate:['Folate','µg',400,'vit'],b12:['B12','µg',2.4,'vit'],choline:['Choline','mg',550,'vit'],
  caffeine:['Caffeine','mg',-400,'oth'],alcohol:['Alcohol','g',0,'oth'],water:['Water in food','g',0,'oth']};
const MIC_G=[['carb','Carbs'],['fat','Fats'],['min','Minerals'],['vit','Vitamins'],['oth','Other']];
const MIC_KEY=['fiber','sodium','potassium','calcium','iron','magnesium','vitd','b12'];
function micDay(ds){
  const tot=Object.fromEntries(MIC.map(k=>[k,0])),by=Object.fromEntries(MIC.map(k=>[k,[]]));let n=0,w=0;
  for(const d of ds)for(const e of of('food').filter(x=>x.date===d)){n++;if(!e.mic||!num(e.grams))continue;w++;const v=e.mic.split(','),g=num(e.grams)/100;
    MIC.forEach((k,i)=>{if(v[i]===''||v[i]==null)return;const a=+v[i]*g;tot[k]+=a;if(a>0)by[k].push([e.title,a])})}
  const nd=ds.length;for(const k of MIC){tot[k]/=nd}
  return{tot,by,n,w};
}
const fmtMic=(v,u)=>!v?'0':v>=100?fmtN(Math.round(v)):v>=10?v.toFixed(0):v>=1?v.toFixed(1):v.toFixed(2);
function micBar(k,v){const[l,u,goal]=MIC_U[k],lim=goal<0,G=Math.abs(goal),pct=G?Math.min(100,v/G*100):0,over=lim&&v>G;
  return`<button class="mc-r" data-mic="${k}"><span class="mc-l">${esc(l)}</span><span class="mc-v num">${fmtMic(v)}<small> ${u}${G?` / ${lim?'≤':''}${fmtMic(G)}`:''}</small></span>${G?`<i class="mc-b${lim?' lim':''}${over?' over':''}"><i style="width:${pct.toFixed(0)}%"></i></i>`:'<i class="mc-b none"></i>'}</button>`}
function micCard(d){
  const M=micDay([d]);if(!M.n)return'';
  const cov=M.w===M.n?'':`<p class="small mc-cov">${M.w} of ${M.n} foods have nutrient data. Foods logged before Nov 28, quick adds and AI estimates don't.</p>`;
  return section('Nutri<em>ents</em>',`<div class="card-s mc">${MIC_KEY.map(k=>micBar(k,M.tot[k])).join('')}${cov}<button class="link mc-all" data-micall="${esc(d)}">All 38 nutrients</button></div>`);
}
const MS={span:1,d:null};
function openNutrients(d){MS.d=d||MS.d||today();
  const ds=MS.span===1?[MS.d]:[...Array(MS.span)].map((_,i)=>dAdd(MS.d,-i));
  const M=micDay(ds);
  NAV_DIR=1;FORCE_MODE='m-bottom tall';
  openSheet(`${sheetHead('Nutri<em>ents</em>')}<div class="seg2 mc-seg" role="group" aria-label="Range"><button data-micspan="1" aria-pressed="${MS.span===1}">${MS.d===today()?'Today':esc(fmtDate(MS.d))}</button><button data-micspan="7" aria-pressed="${MS.span===7}">7-day avg</button></div>
    ${MIC_G.map(([g,l])=>`<h4 class="mc-h">${l}</h4><div class="card-s mc">${MIC.filter(k=>MIC_U[k][3]===g).map(k=>micBar(k,M.tot[k])).join('')}</div>`).join('')}
    <p class="small mc-cov">Daily values are adult reference intakes (US FDA / NIH). "≤" marks a limit, not a target. Data: USDA FoodData Central and <a href="https://www.opennutrition.app" target="_blank" rel="noopener">OpenNutrition</a> (ODbL). ${M.w} of ${M.n} logged foods carry nutrient data.</p>`);
}
function openMicFoods(k){const ds=MS.span===1?[MS.d||today()]:[...Array(MS.span)].map((_,i)=>dAdd(MS.d||today(),-i));const M=micDay(ds),[l,u]=MIC_U[k];
  const agg={};for(const[n,a]of M.by[k])agg[n]=(agg[n]||0)+a;const top=Object.entries(agg).sort((a,b)=>b[1]-a[1]).slice(0,12),tot=top.reduce((s,x)=>s+x[1],0)||1;
  NAV_DIR=1;openSheet(`${sheetHead('','mic')}<h3 class="mc-t">${esc(l)} <em>sources</em></h3><div class="card-s mc">${top.length?top.map(([n,a])=>`<div class="mc-r"><span class="mc-l">${esc(n)}</span><span class="mc-v num">${fmtMic(a/ds.length)}<small> ${u}</small></span><i class="mc-b"><i style="width:${(a/tot*100).toFixed(0)}%"></i></i></div>`).join(''):'<p class="small" style="margin:0">None of the foods logged in this range had any.</p>'}</div>`)}

/* ---------- coach card + sheet ---------- */
function spark(vals,w=300,h=64,col='#F06D44'){const v=vals.filter(x=>x!=null);if(v.length<2)return'';const lo=Math.min(...v),hi=Math.max(...v),r=hi-lo||1;
  const pts=vals.map((x,i)=>x==null?null:[i/(vals.length-1)*w,h-4-(x-lo)/r*(h-8)]).filter(Boolean);
  return`<svg class="co-sp" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="${col}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" points="${pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}"/></svg>`}
function coachCard(){
  const c=CO(),m=coModel();
  if(!c.on)return section('Co<em>ach</em>',`<div class="card-s co"><p class="small" style="margin:0 0 10px">Adaptive targets like MacroFactor: Life works out what you actually burn from your food log and trend weight, then resets your calories and macros every week.</p><button class="primary" data-coach="open">Set up coach</button></div>`);
  const last=c.hist[c.hist.length-1],td=coDayTargets(today()),nx=(()=>{let d=today();for(let i=1;i<=7;i++){d=dAdd(today(),i);if(dIso(d).getDay()===num(c.day))break}return d})();
  const ex=m.series.slice(-60).map(x=>x.E);
  return section('Co<em>ach</em>',`<button class="card-s co co-b" data-coach="open">
    <div class="rvgrid"><div><b class="num">${m.ready?fmtN(Math.round(m.E)):'—'}</b><span>expenditure${m.ready&&Math.abs(m.wk)>=10?` · ${m.wk>0?'+':'−'}${fmtN(Math.abs(Math.round(m.wk)))} this wk`:''}</span></div>
      <div><b class="num">${m.W?m.W.toFixed(1):'—'}</b><span>trend lb${m.rateWk!=null?` · ${m.rateWk>0?'+':'−'}${Math.abs(m.rateWk).toFixed(2)}/wk`:''}</span></div>
      <div><b class="num">${td?fmtN(td.k):'—'}</b><span>${td?`today · ${td.p}P ${td.f}F ${td.c}C`:'target'}</span></div></div>
    ${m.ready?spark(ex):`<p class="small" style="margin:0">Needs 7 fully logged days and 3 weigh-ins in the last 2 weeks (now ${m.full14} and ${m.weigh14}). Until then it starts from ${fmtN(Math.round(m.E))} kcal.</p>`}
    <p class="small co-nx">Next check-in ${esc(CWD[num(c.day)])} ${esc(fmtDate(nx))}${last?` · last ${esc(fmtDate(last.d))}`:''}</p></button>`);
}
function coChart(series,key,col,fmt,h=120){
  const v=series.map(x=>x[key]);const xs=v.filter(x=>x!=null&&x>0);if(xs.length<2)return'<p class="small">Not enough data yet.</p>';
  const lo=Math.min(...xs),hi=Math.max(...xs),pad=(hi-lo)*.15||10,a=lo-pad,b=hi+pad,W=320,H=h;
  const pts=v.map((x,i)=>x==null||x<=0?null:[i/(v.length-1)*W,H-(x-a)/(b-a)*H]);
  const line=pts.filter(Boolean).map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' ');
  return`<div class="co-ch"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="${col}" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-linejoin="round" points="${line}"/></svg><span class="co-y t">${fmt(b-pad)}</span><span class="co-y b">${fmt(a+pad)}</span><div class="co-x"><span>${esc(fmtDate(series[0].d))}</span><span>${esc(fmtDate(series[series.length-1].d))}</span></div></div>`}
const CS={range:60};
function coSeg(key,opts,cur){return`<div class="co-opts" role="group">${opts.map(([v,l])=>`<button class="co-o${String(v)===String(cur)?' on':''}" data-coset="${key}" data-v="${esc(String(v))}" aria-pressed="${String(v)===String(cur)}">${esc(l)}</button>`).join('')}</div>`}
function openCoach(){
  const c=CO(),m=coModel(),s=m.series.slice(-CS.range),t=coWeekly(m),split=coSplit(t.k,t.p,c.program);
  const intake=s.map(x=>({d:x.d,v:x.full?x.k:null}));
  const days=[...Array(7)].map((_,i)=>{const k=t.k*coMult(i),x=coSplit(k,t.p,c.program);return`<div class="co-dd${i===new Date().getDay()?' on':''}"><span>${CWD[i].slice(0,2)}</span><b class="num">${fmtN(Math.round(x.k/10)*10)}</b><small>${x.c}C ${x.f}F</small></div>`}).join('');
  const hist=c.hist.slice().reverse().slice(0,10);
  NAV_DIR=1;FORCE_MODE='m-bottom tall';
  openSheet(`${sheetHead('Co<em>ach</em>')}
  ${c.on?'':`<p class="small co-intro">Pick a goal and press <b>Start coaching</b>. Every week Life compares what you ate with how your trend weight moved, works out what you really burn, and sets new targets. Missing targets doesn't break it.</p>`}
  <div class="seg2 co-rg" role="group" aria-label="Range">${[[30,'30 d'],[60,'60 d'],[120,'120 d']].map(([v,l])=>`<button data-corange="${v}" aria-pressed="${CS.range===v}">${l}</button>`).join('')}</div>
  <h4 class="mc-h">Expenditure <span class="num">${fmtN(Math.round(m.E))} kcal/day</span></h4>${coChart(s,'E','#F06D44',v=>fmtN(Math.round(v)))}
  <h4 class="mc-h">Trend weight <span class="num">${m.W?m.W.toFixed(1)+' lb':'—'}</span></h4>${coChart(s,'w','#7FB8E0',v=>v.toFixed(1))}
  <h4 class="mc-h">Calories eaten <span class="num">${fmtN(Math.round(intake.filter(x=>x.v).reduce((a,x,_,r)=>a+x.v/r.length,0)))} avg</span></h4>${coChart(intake.map(x=>({d:x.d,v:x.v})),'v','#E8B04B',v=>fmtN(Math.round(v)))}
  <p class="small co-note">Data so far: ${m.full14}/14 fully logged days, ${m.weigh14} weigh-ins in the last 2 weeks. ${m.ready?'':'The estimate firms up once you have 7 logged days and 3 weigh-ins.'}</p>
  <h4 class="mc-h">Goal</h4>${coSeg('goal',[['lose','Lose'],['maintain','Maintain'],['gain','Gain']],c.goal)}${coSeg('rate',RATES[c.goal],c.rate)}
  <h4 class="mc-h">Program</h4>${coSeg('program',PROGS,c.program)}
  <h4 class="mc-h">Protein</h4>${coSeg('protG',PROTS,c.protG)}
  <h4 class="mc-h">Calorie schedule</h4>${coSeg('sched',[['even','Same every day'],['high','Higher on chosen days']],c.sched)}
  ${c.sched==='high'?`<div class="co-opts">${CWD.map((w,i)=>`<button class="co-o${c.high.includes(i)?' on':''}" data-cohigh="${i}" aria-pressed="${c.high.includes(i)}">${w}</button>`).join('')}</div>${coSeg('hiPct',[[10,'+10%'],[15,'+15%'],[20,'+20%'],[25,'+25%']],c.hiPct)}`:''}
  <h4 class="mc-h">Check-in day</h4>${coSeg('day',CWD.map((w,i)=>[i,w]),c.day)}
  <div class="card-s co-plan"><div class="rvgrid co-pg"><div><b class="num">${fmtN(t.k)}</b><span>kcal/day avg</span></div><div><b class="num">${split.p}<small>P</small> ${split.f}<small>F</small> ${split.c}<small>C</small></b><span>grams</span></div><div><b class="num">${m.W?((num(c.rate)/100*m.W)>0?'+':'')+(num(c.rate)/100*m.W).toFixed(2):'—'}</b><span>lb/week goal</span></div></div><div class="co-days">${days}</div>
    <p class="small" style="margin:8px 0 0">Target = ${fmtN(Math.round(m.E))} ${num(c.rate)<0?'−':'+'} ${Math.abs(num(c.rate))}% × ${m.W?m.W.toFixed(1):'?'} lb × 3,500 ÷ 7. Protein = ${c.protG} g × trend weight.</p></div>
  <div class="sh-actions"><button class="primary" data-coach="${c.on?'checkin':'start'}">${c.on?'Check in now':'Start coaching'}</button>${c.on?'<button class="secondary" data-coach="stop">Stop coaching</button>':''}</div>
  ${hist.length?`<h4 class="mc-h">Check-ins</h4><div class="card-s co-hist"><div class="co-hr h"><span>Date</span><span>Burn</span><span>Trend</span><span>Target</span><span>Prot</span></div>${hist.map(h=>`<div class="co-hr"><span>${esc(fmtDate(h.d))}</span><b class="num">${fmtN(h.E)}</b><span class="num">${h.W??'—'}</span><span class="num">${fmtN(h.k)}</span><span class="num">${h.p}g</span></div>`).join('')}</div>`:''}
  <h4 class="mc-h">Starting estimate</h4><div class="co-st"><input id="coStart" type="number" inputmode="numeric" placeholder="${fmtN(Math.round(m.series[0]?m.series[0].E:2200))}" value="${num(c.start)||''}" aria-label="Starting expenditure kcal"><button class="secondary" data-coach="start0">Save</button></div>
  <p class="small co-note">Optional. Used only until your own data takes over. Leave empty to start from your first two weeks of logging.</p>`);
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-coach],[data-coset],[data-cohigh],[data-corange],[data-mic],[data-micall],[data-micspan],[data-back="mic"]');if(!t)return;
  const c=CO();
  if(t.dataset.back==='mic'){e.stopPropagation();openNutrients();return}
  if(t.dataset.micall!=null){openNutrients(t.dataset.micall||today());return}
  if(t.dataset.micspan){MS.span=+t.dataset.micspan;openNutrients();return}
  if(t.dataset.mic){if(t.closest('#sheetBody'))openMicFoods(t.dataset.mic);else openNutrients(typeof fdDay==='function'?fdDay():today());return}
  if(t.dataset.corange){CS.range=+t.dataset.corange;openCoach();return}
  if(t.dataset.coset){const k=t.dataset.coset,v=t.dataset.v;c[k]=['rate','protG','day','hiPct'].includes(k)?+v:v;
    if(k==='goal')c.rate=RATES[v][Math.min(1,RATES[v].length-1)][0];
    CO_MEMO=null;save();openCoach();return}
  if(t.dataset.cohigh){const i=+t.dataset.cohigh;c.high=c.high.includes(i)?c.high.filter(x=>x!==i):[...c.high,i].sort();save();openCoach();return}
  const a=t.dataset.coach;
  if(a==='open'){openCoach();return}
  if(a==='start'){c.on=true;const r=coCheckIn(true);save();render(false);openCoach();toast(`Coaching on: ${fmtN(r.e.k)} kcal/day · ${r.e.p} g protein`);return}
  if(a==='checkin'){const r=coCheckIn(true);render(false);openCoach();toast(r.prev?`Check-in: ${fmtN(r.prev.k)} → ${fmtN(r.e.k)} kcal/day`:`Check-in: ${fmtN(r.e.k)} kcal/day`);return}
  if(a==='stop'){c.on=false;save();render(false);openCoach();toast('Coaching off. Your current targets stay as they are.');return}
  if(a==='start0'){c.start=num($('#coStart').value)||0;CO_MEMO=null;save();openCoach();toast('Saved');return}
});
/* the food screen: each day shows its own scheduled target, plus Coach and Nutrients */
{const _fv=foodView;foodView=function(){
  const d=typeof fdDay==='function'?fdDay():today(),s=coDayTargets(d),g=db.settings,keep={kcal:g.kcal,protein:g.protein,fat:g.fat,carbs:g.carbs};
  if(s)Object.assign(g,{kcal:s.k,protein:s.p,fat:s.f,carbs:s.c});
  let h;try{h=_fv.apply(this,arguments)}finally{Object.assign(g,keep)}
  return h+micCard(d)+coachCard()}}

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="cocss">
.mc{padding:6px 14px 10px}
.mc-r{display:grid;grid-template-columns:1fr auto;gap:3px 10px;align-items:baseline;width:100%;text-align:left;padding:7px 0;border-bottom:1px solid var(--line)}
.mc-r:last-of-type{border-bottom:0}
.mc-l{font-weight:700;font-size:14px}
.mc-v{font-weight:800;font-size:14px}.mc-v small{font-weight:600;color:var(--muted);font-size:12px}
.mc-b{grid-column:1/-1;height:6px;border-radius:999px;background:var(--surface2);overflow:hidden;display:block}
.mc-b>i{display:block;height:100%;border-radius:999px;background:#86CFA0}
.mc-b.lim>i{background:#7FB8E0}.mc-b.over>i{background:#F06D44}.mc-b.none{visibility:hidden;height:0}
.mc-all{margin:6px 0 0;padding:6px 0;font-weight:800}
.mc-cov{margin:8px 0 0;color:var(--muted)}
.mc-h{display:flex;justify-content:space-between;align-items:baseline;margin:18px 2px 8px;font-size:15px;font-weight:800}
.mc-h span{font-weight:700;color:var(--muted);font-size:13px}
.mc-t{margin:4px 2px 12px}
.mc-seg{margin:4px 0 0}
.co{padding:14px;display:block;width:100%;text-align:left}
.co .rvgrid{margin:0 0 10px}
.co-sp{display:block;width:100%;height:56px}
.co-nx{margin:8px 0 0;color:var(--muted)}
.co-intro{margin:0 0 12px}
.co .primary{padding:0 22px}
.co-ch{position:relative;padding:0 0 18px;flex:none}
.co-ch svg{display:block;width:100%;height:120px;background:var(--surface2);border-radius:var(--r-m)}
.co-y{position:absolute;right:8px;font-size:11px;font-weight:700;color:var(--muted)}.co-y.t{top:6px}.co-y.b{bottom:42px}
.co-x{display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin-top:4px}
.co-opts{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}
.co-o{height:36px;padding:0 14px;border-radius:999px;background:var(--surface2);color:var(--ink2,var(--ink));font-weight:700;font-size:13.5px}
.co-o.on{background:var(--ink);color:var(--bg,#111)}
#sheetBody .mc,#sheetBody .co-plan,#sheetBody .co-hist,.sec .mc,.sec .co{aspect-ratio:auto!important;display:block!important;height:auto!important;flex:none!important}
.co-plan{padding:14px;margin:16px 0 0}
.co-pg{grid-template-columns:1fr 1fr}.co-pg>div:nth-child(2){grid-column:1/-1;order:3}.co-pg small{font-size:12px;color:var(--muted);margin:0 6px 0 1px}.co-pg b{font-size:18px!important;white-space:nowrap}
.co-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.co-dd{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 0;border-radius:12px;background:var(--surface2);font-size:11px;color:var(--muted)}
.co-dd b{font-size:12px;color:var(--ink)}.co-dd small{font-size:9px;text-align:center;line-height:1.2}.co-dd.on{outline:2px solid #F06D44}
.co-hist{padding:6px 12px}
.co-hr{display:grid;grid-template-columns:1.2fr 1fr 1fr 1fr .8fr;gap:6px;padding:7px 0;font-size:13px;border-bottom:1px solid var(--line)}
.co-hr.h{font-size:11px;color:var(--muted);font-weight:800}.co-hr:last-child{border-bottom:0}
.co-st{display:flex;gap:8px}.co-st input{flex:1;min-width:0}
.co-note{margin:8px 2px 0;color:var(--muted)}
.co-rg{margin:4px 0 0}
.mlive{color:var(--muted);margin:2px 0 6px}
.units.por{margin:0 0 8px}.units.por small{opacity:.7;font-weight:600}
</style>`);
