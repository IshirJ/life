/* ===================== Nov 28: the bigger food database ===================== */
/* foods.txt (75k everyday, restaurant and popular branded foods) loads first, as before. When the logger opens, the other
   ~208k branded products stream in from fdb/b*.txt into the same list, so one search covers ~283k foods.
   Per-food detail (38 nutrients and every household portion) and the barcode index are small files fetched on demand. */
const FDB={meta:null,loading:false,done:false,det:new Map(),pend:new Map(),byName:new Map(),bcPend:new Map()};
const MIC=['fiber','sugar','addsug','satfat','transfat','monofat','polyfat','omega3','omega6','chol','sodium','potassium','calcium','iron','magnesium','phosphorus','zinc','copper','manganese','selenium','iodine','vita','vitc','vitd','vite','vitk','b1','b2','b3','b5','b6','b7','folate','b12','choline','caffeine','alcohol','water'];
const fdbKey=s=>(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'');
/* the search keeps two normalised copies of each name; making them in the background keeps the first search instant */
const fdbCmp=s=>s.toLowerCase().replace(/['’`.\-&]/g,'').replace(/[^a-z0-9]+/g,' ').trim();   /* same as the search's own normaliser */
function fdbPrep(arr,from){let i=from||0;(function step(){const end=Math.min(arr.length,i+6000);for(;i<end;i++){const x=arr[i];if(!x.lcc){x.lcc=' '+fdbCmp(x.lc)+' ';x.lcj=x.lcc.replace(/ /g,'')}}if(i<arr.length)setTimeout(step,16)})()}
function fdbParse(l){const[n,k,p,c,f,s,a,v,id]=l.split('\t');const sv=(v||'').split('|');return{n,k:+k,p:+p,c:+c,f:+f,s,sg:+sv[0]||0,sl:sv[1]||'',lc:(n+' '+(a||'')).toLowerCase(),id}}
loadFoods=function(){
  if(FOODS)return Promise.resolve(FOODS);
  if(foodsLoading)return foodsLoading;
  foodsLoading=fetch('foods.txt').then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>{
    FOODS=[];for(const l of t.split('\n')){if(!l)continue;const x=fdbParse(l);FOODS.push(x);if(x.id)FDB.byName.set(fdbKey(x.n),x.id)}
    setTimeout(()=>fdbPrep(FOODS,0),200);return FOODS}).catch(()=>{foodsLoading=null;return[]});
  return foodsLoading;
};
async function loadBranded(){
  if(FDB.loading||FDB.done)return;FDB.loading=true;
  try{await loadFoods();if(!FOODS||!FOODS.length)throw 0;
    const m=await (await fetch('fdb/meta.json')).json();FDB.meta=m;
    for(let i=0;i<m.bfiles;i++){
      const r=await fetch(`fdb/b${i}.txt`);if(!r.ok)throw 0;const t=await r.text();const from=FOODS.length;
      for(const l of t.split('\n')){if(!l)continue;const x=fdbParse(l);FOODS.push(x);if(x.id)FDB.byName.set(fdbKey(x.n),x.id)}
      fdbPrep(FOODS,from);
      if($('#flBody')&&FL.tab==='search'&&FL.q.trim())flRefresh(false);
      await new Promise(r=>setTimeout(r,60));
    }
    FDB.done=true;
  }catch(e){}
  FDB.loading=false;
}
{const _of=openFoodLog;openFoodLog=function(){const r=_of.apply(this,arguments);loadFoods().then(()=>setTimeout(loadBranded,300));return r}}
const fdbId=it=>it&&(it.fid||FDB.byName.get(fdbKey(it.name)))||null;
const mic100=s=>s?s.split(',').map(v=>v===''?null:+v):null;
function foodDetail(id){
  if(!id)return Promise.resolve(null);if(FDB.det.has(id))return Promise.resolve(FDB.det.get(id));
  const sh=Math.floor(parseInt(id,36)/((FDB.meta&&FDB.meta.shard)||2000));
  if(!FDB.pend.has(sh))FDB.pend.set(sh,fetch(`fdb/d/${sh}.txt`).then(r=>r.ok?r.text():'').then(t=>{
    for(const l of t.split('\n')){if(!l)continue;const[i,m,p]=l.split('\t');FDB.det.set(i,{mic:m||'',por:p?p.split(';').map(x=>{const j=x.indexOf('|');return[+x.slice(0,j),x.slice(j+1)]}).filter(x=>x[0]>0):[]})}
  }).catch(()=>{FDB.pend.delete(sh)}));
  return FDB.pend.get(sh).then(()=>{if(!FDB.det.has(id))FDB.det.set(id,null);return FDB.det.get(id)});
}

/* serving panel: every household portion the source lists (1 cup, 1 slice, 1 medium…), plus fiber, sugar and sodium */
function micLine(mic,g){const m=mic100(mic);if(!m)return'';const v=i=>m[i]==null?null:m[i]*g/100;const a=[];
  const fb=v(0),sg=v(1),na=v(10);if(fb!=null)a.push(`Fiber ${fb.toFixed(1)} g`);if(sg!=null)a.push(`Sugar ${sg.toFixed(1)} g`);if(na!=null)a.push(`Sodium ${Math.round(na)} mg`);return a.join(' · ')}
{const _sp=servPanel;servPanel=function(it,key){let h=_sp.apply(this,arguments);if(!it||!it.per100)return h;
  const id=fdbId(it);if(!id)return h;
  const d=FDB.det.get(id);
  if(d===undefined){foodDetail(id).then(x=>{if(!x||FL.open!==key)return;const li=document.querySelector(`#flBody li[data-fkey="${key}"]`),sp=li&&li.querySelector('.serv');if(!sp)return;
      const g=num(sp.querySelector('[data-sg]').value),nw=document.createElement('div');nw.innerHTML=servPanel(it,key);const ns=nw.firstElementChild;ns.querySelector('[data-sg]').value=g;
      const live=ns.querySelector('[data-live]'),v=per(it,g);if(live)live.textContent=`${Math.round(v.k)} kcal · ${v.p.toFixed(1)}P ${v.f.toFixed(1)}F ${v.c.toFixed(1)}C`;
      const ml=ns.querySelector('[data-mlive]');if(ml)ml.textContent=micLine(x.mic,g);sp.replaceWith(ns)});return h}
  if(!d)return h;
  const g=it.grams||100;
  const por=d.por.length?`<div class="units por" aria-label="Portions">${d.por.map(([pg,l])=>`<button type="button" data-grams="${pg}" aria-pressed="${pg===g}">${esc(l)} <small>${fmtN(pg)} g</small></button>`).join('')}</div>`:'';
  h=h.replace('<div class="line"><label class="cap" for="sg-',por+'<div class="line"><label class="cap" for="sg-');
  if(d.mic)h=h.replace(/(<div class="macro" data-live>[^<]*<\/div>)/,`$1<div class="small mlive" data-mlive>${micLine(d.mic,g)}</div>`);
  return h}}
document.addEventListener('input',e=>{const t=e.target;if(!t.matches||!t.matches('#flBody [data-sg]'))return;const li=t.closest('li'),it=li&&FITEMS[li.dataset.fkey],ml=li&&li.querySelector('[data-mlive]');
  if(!it||!ml)return;const d=FDB.det.get(fdbId(it));if(d&&d.mic)ml.textContent=micLine(d.mic,num(t.value))});

/* every logged food keeps its nutrients per 100 g (e.mic) so daily and weekly nutrient totals can be shown */
{const _ac=addToCart;addToCart=function(it,qty){const n0=FL.cart.length;const r=_ac.apply(this,arguments);const c=FL.cart[n0];
  if(c&&it.per100){const id=fdbId(it);if(id){c.fid=id;const d=FDB.det.get(id);if(d&&d.mic)c.mic=d.mic;else foodDetail(id).then(x=>{if(x&&x.mic)c.mic=x.mic})}}
  if(c&&it.mic&&!c.mic)c.mic=it.mic;
  return r}}
{const _cl=commitLog;commitLog=function(){const cart=FL.cart.slice(),n0=db.entries.length;const r=_cl.apply(this,arguments);
  const made=db.entries.slice(n0).filter(e=>e.type==='food');let ch=false;
  made.forEach((e,i)=>{const c=cart[i];if(!c)return;if(c.fid){e.fid=c.fid;ch=true}if(c.mic){e.mic=c.mic;ch=true}
    else if(c.fid)foodDetail(c.fid).then(x=>{if(x&&x.mic){e.mic=x.mic;save()}})});
  if(ch)save();return r}}

/* barcodes: the offline index (~307k products) answers first; Open Food Facts online is the fallback */
function bcVariants(c){const v=new Set([c]);if(c.length===12)v.add('0'+c);if(c.length===13&&c[0]==='0')v.add(c.slice(1));if(c.length===8)v.add(c);return[...v]}
async function bcLocal(code){
  for(const c of bcVariants(code)){const p=c.slice(0,3);
    if(!FDB.bcPend.has(p))FDB.bcPend.set(p,fetch(`fdb/bc/${p}.txt`).then(r=>r.ok?r.text():'').catch(()=>''));
    const t=await FDB.bcPend.get(p);if(!t)continue;
    const i=t.indexOf(c+'\t');if(i<0||(i>0&&t[i-1]!=='\n'))continue;
    const l=t.slice(i+c.length+1,t.indexOf('\n',i)<0?undefined:t.indexOf('\n',i));const x=fdbParse(l);
    if(x.id)FDB.byName.set(fdbKey(x.n),x.id);
    return{name:x.n,per100:{k:x.k,p:x.p,f:x.f,c:x.c},grams:x.sg||100,servingG:x.sg||null,servingLabel:x.sl||'',src:SRCL[x.s]||x.s,fid:x.id,code:c}}
  return null;
}
{const _lb=lookupBarcode;lookupBarcode=async function(code){
  const c=String(code).replace(/\D/g,'');if(c.length<6)return _lb(code);
  let it=null;try{it=await bcLocal(c)}catch(e){}
  if(!it)return _lb(code);
  FITEMS.bc=it;FL.open='bc';FL.lastScan=`<div class="cap" style="margin:16px 0 6px">Found</div><ul class="fres">${foodRow(it,'bc')}</ul>`;FL.scanned=it;scanFound(it);
  const o=$('#scanOut');if(o)o.innerHTML=FL.lastScan;
  if(it.fid)foodDetail(it.fid);
}}
