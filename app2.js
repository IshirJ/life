
/* ===================== food database + logger ===================== */
let FOODS=null,foodsLoading=null;
function loadFoods(){
  if(FOODS)return Promise.resolve(FOODS);
  if(foodsLoading)return foodsLoading;
  foodsLoading=fetch('foods.txt').then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>{
    FOODS=t.split('\n').map(l=>{const[n,k,p,c,f,s,a,v]=l.split('\t');const sv=(v||'').split('|');return{n,k:+k,p:+p,c:+c,f:+f,s,sg:+sv[0]||0,sl:sv[1]||'',lc:(n+' '+(a||'')).toLowerCase()}});
    return FOODS}).catch(()=>{foodsLoading=null;return[]});
  return foodsLoading;
}
function searchFoods(q){
  const words=q.toLowerCase().split(/[\s,]+/).filter(Boolean);if(!words.length||!FOODS)return[];
  const out=[];
  for(const x of FOODS){
    if(!words.every(w=>x.lc.includes(w)))continue;
    const nl=x.n.toLowerCase();
    let sc=nl.startsWith(words[0])?0:x.lc.split(/[\s,()]+/).includes(words[0])?4:9;
    sc+=x.n.length/25+(x.n.split(',').length-1)*.8+(x.s==='IN'?-1.5:x.s==='ONB'?3:x.s==='ONR'?1.5:0)+(/\b(raw|cooked|boiled)\b/.test(nl)?-.5:0)+(/[A-Z]{4,}/.test(x.n)?2:0);
    out.push([sc,x]);
  }
  return out.sort((a,b)=>a[0]-b[0]).slice(0,40).map(o=>o[1]);
}
const FL={tab:'search',q:'',cart:[],open:null,meal:null,results:[],online:null,lastScan:null};
const lib=()=>(db.lib=db.lib||[]);
const mealNow=()=>{const h=new Date().getHours();return h<11?'Breakfast':h<15?'Lunch':h<21?'Dinner':'Snack'};
const per=(it,g)=>it.per100?{k:it.per100.k*g/100,p:it.per100.p*g/100,f:it.per100.f*g/100,c:it.per100.c*g/100}:{k:it.k,p:it.p,f:it.f,c:it.c};
const cartTotal=()=>FL.cart.reduce((t,i)=>({k:t.k+i.k,p:t.p+i.p,f:t.f+i.f,c:t.c+i.c}),{k:0,p:0,f:0,c:0});
function recentFoods(){
  const seen=new Set(),out=[];
  for(const e of [...of('food')].sort((a,b)=>b.created-a.created)){const k=(e.title||'').toLowerCase();if(!k||seen.has(k))continue;seen.add(k);
    out.push(e.per100?{name:e.title,per100:e.per100,grams:num(e.grams)||100,src:'Recent'}:{name:e.title,k:num(e.kcal),p:num(e.protein),f:num(e.fat),c:num(e.carbs),src:'Recent'});if(out.length>=12)break}
  return out;
}
const SRCL={IN:'India (IFCT)',US:'USDA',TL:'TempoLife',FNDDS:'USDA FNDDS',FDN:'USDA Foundation',ON:'OpenNutrition',ONR:'OpenNutrition · Restaurant',ONB:'OpenNutrition · Brand',RC:'Restaurant (published nutrition)',RCE:'Restaurant · estimate from typical recipe'};
const fromDb=x=>({name:x.n,per100:{k:x.k,p:x.p,f:x.f,c:x.c},grams:x.sg||100,servingG:x.sg||null,servingLabel:x.sl||'',src:SRCL[x.s]||x.s||'Database'});
function initials(n){return(n.replace(/[^A-Za-z ]/g,'').split(' ').filter(Boolean).slice(0,2).map(w=>w[0]).join('')||'·').toUpperCase()}
const KCOL=[['#FF9F6B','#D9552E'],['#93C97A','#4A8A3E'],['#F5CB6B','#C98A14'],['#7CB7DE','#3A72A8'],['#C9A7E8','#7D55B5'],['#62C7BE','#1F7C80']];
function foodRow(it,key){
  const col=KCOL[[...it.name].reduce((a,c)=>a+c.charCodeAt(0),0)%KCOL.length];
  const sv=it.per100&&it.servingG?per(it,it.servingG):null,svl=sv?`${it.servingLabel?esc(it.servingLabel)+' · ':''}${+(+it.servingG).toFixed(0)} g`:'';
  const m=sv?`${Math.round(sv.k)} kcal · ${sv.p.toFixed(1)}P ${sv.f.toFixed(1)}F ${sv.c.toFixed(1)}C / ${svl}`:it.per100?`${Math.round(it.per100.k)} kcal · ${it.per100.p}P ${it.per100.f}F ${it.per100.c}C / 100 g`:`${Math.round(it.k)} kcal · ${Math.round(it.p)}P ${Math.round(it.f)}F ${Math.round(it.c)}C${it.serving?` / ${esc(it.serving)}`:''}`;
  const open=FL.open===key;
  return`<li data-fkey="${key}"${it.per100&&it.servingG?' data-unit="serving"':''}><div class="frow"><span class="fi" style="--c1:${col[0]};--c2:${col[1]}">${esc(initials(it.name))}</span><div class="ft"><b>${esc(it.name)}</b><span>${m}${it.src?` · ${esc(it.src)}`:''}</span></div><button class="fav${isFav(it)?' on':''}" data-fav="${key}" aria-pressed="${isFav(it)}" aria-label="Favourite ${esc(it.name)}">${ic('star')}</button><button class="addc${open?' on':''}" data-fopen="${key}" aria-label="Add ${esc(it.name)}" aria-expanded="${open}">${ic('plus')}</button></div>${open?servPanel(it,key):''}</li>`;
}
function servPanel(it,key){
  const cr=/OpenNutrition/.test(it.src||'')?`<p class="small" style="margin:0">Data: <a href="https://www.opennutrition.app" target="_blank" rel="noopener">OpenNutrition</a>${/Brand/.test(it.src)?' · © Open Food Facts contributors':''} (ODbL)</p>`:'';
  if(!it.per100)return`<div class="serv"><div class="macro">1 serving · ${Math.round(it.k)} kcal</div><div class="line"><label class="cap" for="sq-${key}">Servings</label><input id="sq-${key}" type="number" inputmode="decimal" step="any" value="1" data-sq></div><button class="primary" style="height:46px" data-fadd="${key}">Add to log</button></div>`;
  const g=it.grams||100,v=per(it,g);
  return`<div class="serv"><div class="line"><label class="cap" for="uq-${key}">Amount</label><input id="uq-${key}" type="number" inputmode="decimal" step="any" value="${it.servingG?1:g}" data-uq style="width:76px"><div class="units">${UNITS.filter(([u])=>u!=='serving'||it.servingG).map(([u])=>`<button data-unit="${u}" aria-pressed="${it.servingG?u==='serving':u==='g'}">${u==='serving'&&it.servingLabel?esc(it.servingLabel.replace(/^1 /,'')):u}</button>`).join('')}</div></div><div class="unote small"></div><div class="chipsrow">${[50,100,150,200,250].map(n=>`<button data-grams="${n}" aria-pressed="${n===g}">${n} g</button>`).join('')}${it.servingG?`<button data-grams="${it.servingG}">1 serving</button>`:''}</div>
    <div class="line"><label class="cap" for="sg-${key}">Grams</label><input id="sg-${key}" type="number" inputmode="decimal" step="any" value="${g}" data-sg></div>
    <div class="macro" data-live>${Math.round(v.k)} kcal · ${v.p.toFixed(1)}P ${v.f.toFixed(1)}F ${v.c.toFixed(1)}C</div>
    <button class="primary" style="height:46px" data-fadd="${key}">Add to log</button>${cr}</div>`;
}
let FITEMS={};
function listFoods(items,prefix){return`<ul class="fres">${items.map((it,i)=>{const k=prefix+i;FITEMS[k]=it;return foodRow(it,k)}).join('')}</ul>`}
function flBody(){
  FITEMS={};
  if(FL.tab==='search'){
    if(!FL.q.trim()){const r=recentFoods(),fv=lib().filter(x=>x.fav||x.recipe),l=lib().filter(x=>!x.fav&&!x.recipe);
      return(fv.length?`<div class="cap" style="margin:4px 0 6px">${ic('star')} Favourites</div>${listFoods(fv,'v')}`:'')
        +(r.length?`<div class="cap" style="margin:${fv.length?16:4}px 0 6px">Latest</div>${listFoods(r,'r')}`:'')
        +(l.length?`<div class="cap" style="margin:16px 0 6px">My foods</div>${listFoods(l,'l')}`:'')
        +(!r.length&&!l.length?`<p class="hint">Search ${FOODS?FOODS.length.toLocaleString():'7,000'}+ foods, including Indian dishes like paneer, dal and roti.</p>`:'');}
    if(!FOODS)return`<p class="hint">Loading the food database…</p>`;
    const mine=lib().filter(x=>x.name.toLowerCase().includes(FL.q.toLowerCase()));
    const res=searchFoods(FL.q).map(fromDb);
    let h=(mine.length?`<div class="cap" style="margin:4px 0 6px">My foods</div>${listFoods(mine,'m')}`:'')
      +(res.length?`<div class="cap" style="margin:12px 0 6px">Built-in database</div>${listFoods(res,'s')}`:`<p class="hint">No match in the built-in database.</p>`);
    if(FL.online&&FL.online.q===FL.q){h+=FL.online.err?`<div class="notice" style="margin-top:12px">${FL.online.err}</div>`:FL.online.items?`<div class="cap" style="margin:16px 0 6px">${syncOn()?'More foods · USDA + Open Food Facts':'Packaged foods · Open Food Facts'}</div>${FL.online.items.length?listFoods(FL.online.items,'o'):'<p class="hint">No packaged foods found.</p>'}`:`<p class="hint">${syncOn()?'Searching USDA and Open Food Facts…':'Searching packaged foods…'}</p>`}
    else if(!syncOn())h+=`<button class="secondary" style="width:100%;margin-top:14px" data-online>Search packaged foods online</button>`;
    return h+`<p class="small">Food data: USDA FoodData Central (public domain) · IFCT 2017 (India) · TempoLife (CC-BY-4.0) · <a href="https://www.opennutrition.app" target="_blank" rel="noopener">OpenNutrition</a> (ODbL) · © Open Food Facts contributors (ODbL).</p>`;
  }
  if(FL.tab==='scan')return`<div class="scanbox" id="scanbox"><video id="scanvid" playsinline muted></video><div class="frame"></div></div>
    <div class="sh-actions"><button class="primary" id="scanStart">${ic('search')}Start camera</button></div>
    <label class="fld" for="bcode" style="margin-top:14px"><span>Or type the barcode</span><input id="bcode" inputmode="numeric" placeholder="e.g. 5000159484695"></label>
    <div class="sh-actions" style="margin-top:0"><button class="secondary" id="bcGo">Look up barcode</button></div>
    <div id="scanOut">${FL.lastScan?FL.lastScan:''}</div>
    <p class="small">Barcodes are looked up in Open Food Facts, a free database of about 3 million packaged foods.</p>`;
  if(FL.tab==='quick')return`<label class="fld" for="qaN"><span>Name (optional)</span><input id="qaN" placeholder="Quick add"></label>
    <label class="fld" for="qaK"><span>Energy (kcal)</span><input id="qaK" type="number" inputmode="decimal" step="any"></label>
    <div class="qa"><label class="fld" for="qaP"><span>Protein g</span><input id="qaP" type="number" inputmode="decimal" step="any"></label><label class="fld" for="qaF"><span>Fat g</span><input id="qaF" type="number" inputmode="decimal" step="any"></label><label class="fld" for="qaC"><span>Carbs g</span><input id="qaC" type="number" inputmode="decimal" step="any"></label></div>
    <p class="small" id="qaSum">Macro sum: 0 kcal</p>
    <div class="sh-actions"><button class="secondary" id="qaSave">Add + save to My foods</button><button class="primary" id="qaAdd">Add</button></div>`;
  if(FL.tab==='library'){const l=lib(),c=FL.cart.length;
    return(c?`<div class="notice" style="margin-bottom:14px">Save the <b>${c} item${c>1?'s':''}</b> you've picked as a recipe you can log in one tap.<label class="fld" for="rcN" style="margin-top:12px"><span>Recipe name</span><input id="rcN" placeholder="e.g. Chicken rice bowl"></label><label class="fld" for="rcS"><span>Makes how many servings</span><input id="rcS" type="number" inputmode="numeric" value="1"></label><button class="primary" style="width:100%" id="rcSave">Save recipe</button></div>`:'')
      +(l.filter(x=>x.recipe).length?`<div class="cap" style="margin:4px 0 6px">Favourite meals</div>${listFoods(l.filter(x=>x.recipe),'lm')}`:'')
      +(l.filter(x=>!x.recipe).length?`<div class="cap" style="margin:14px 0 6px">Favourite &amp; saved foods</div>${listFoods(l.filter(x=>!x.recipe),'lf')}`:'')
      +(l.length?'':`<p class="hint">Star any food to make it a favourite. Pick several foods, then come here to save them as a favourite meal you can log in one tap.</p>`);}
  return`<div class="notice"><b>Coming later: AI logging</b><br>Photo or “2 rotis, dal and rice” logging needs an AI model behind your server, which isn’t set up yet. Use Search, Scan, Quick add or Copy yesterday for now.</div>`;
}
function flHeader(){
  const t=cartTotal(),g=db.settings,eaten=sumKcal(of('food').filter(e=>e.date===today()));
  return`<div class="fl-top">
    <div style="width:132px">${selectHTML('flmeal',['Breakfast','Lunch','Dinner','Snack'],FL.meal,'flMeal')}</div>
    <span class="chipx ring2 num" title="Picked / left today">${fmtN(t.k)} / ${fmtN(Math.max(0,g.kcal-eaten))}</span><span class="grow"></span><button class="chipx" id="flCopy" aria-label="Copy yesterday’s food">${ic('copy')}Yesterday</button></div>
    <div class="fl-tabs" role="tablist">${[['search','Search','search'],['scan','Scan','task'],['quick','Quick add','plus'],['library','Library','folder'],['ai','AI','idea']].map(([k,l,i])=>`<button role="tab" aria-selected="${FL.tab===k}" data-ftab="${k}">${ic(i)}${l}</button>`).join('')}</div>
    <div class="cart">${FL.cart.map((c,i)=>`<span><em>${esc(c.name)} · ${Math.round(c.k)}</em><button data-cartdel="${i}" aria-label="Remove ${esc(c.name)}">${ic('close')}</button></span>`).join('')}</div>`;
}
function flBottom(){
  const n=FL.cart.length;
  const tk=cartTotal().k;
  return`<div class="fl-bottom">${FL.tab==='search'?`<label class="searchbox" for="fq">${ic('search')}<input id="fq" type="search" autocomplete="off" placeholder="Search for a food" value="${esc(FL.q)}"></label>`:`<span class="flsum">${n?`${n} picked · ${fmtN(tk)} kcal`:'Pick foods, then tap Log'}</span>`}<button class="logbtn" id="flLog" ${n?'':'disabled'}>Log${n?` ${n}`:''}</button></div>`;
}
function openFoodLog(){
  FORCE_MODE='m-bottom tall';FL.tab='search';FL.q='';FL.cart=[];FL.open=null;FL.meal=mealNow();FL.online=null;FL.lastScan=null;
  openSheet(`${sheetHead('Log <em>food</em>')}<div class="fl"><div id="flHead">${flHeader()}</div><div class="fl-body" id="flBody">${flBody()}</div><div id="flBot">${flBottom()}</div></div>`);
  loadFoods().then(()=>{if($('#flBody'))flRefresh(false)});
}
function flRefresh(all=true){
  if(!$('#flBody'))return;
  if(all){const m=$('#flHead input[name=flmeal]');if(m)FL.meal=m.value;$('#flHead').innerHTML=flHeader()}
  $('#flBody').innerHTML=flBody();
  if(all){const had=document.activeElement&&document.activeElement.id==='fq';$('#flBot').innerHTML=flBottom();if(had){const q=$('#fq');q.focus();q.setSelectionRange(q.value.length,q.value.length)}}
}
function addToCart(it,qty){
  const v=it.per100?per(it,qty):{k:it.k*qty,p:it.p*qty,f:it.f*qty,c:it.c*qty};
  FL.cart.push({name:it.name,grams:it.per100?qty:'',per100:it.per100||null,servings:it.per100?null:qty,...v});
  FL.open=null;flRefresh();tick();
  const last=$$('.cart span').pop();if(last)last.classList.add('new');const lb=$('#flLog');if(lb){lb.classList.remove('bump');void lb.offsetWidth;lb.classList.add('bump')}
}
async function offFetch(url){
  const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),9000);
  try{const r=await fetch(url,{signal:ctl.signal,headers:{Accept:'application/json'}});if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(t)}
}
const OFF_FAIL='Couldn’t reach the online food database from this preview. It works once the app is installed from GitHub. The built-in database above works everywhere.';
function offItem(p){
  const n=p.nutriments||{},k=n['energy-kcal_100g']??(n.energy_100g?n.energy_100g/4.184:null);
  if(k==null||!p.product_name)return null;
  const sq=parseFloat(p.serving_quantity);
  return{name:(p.brands?p.brands.split(',')[0].trim()+' ':'')+p.product_name,per100:{k:+(+k).toFixed(0),p:+(+n.proteins_100g||0).toFixed(1),f:+(+n.fat_100g||0).toFixed(1),c:+(+n.carbohydrates_100g||0).toFixed(1)},grams:sq>0?sq:100,servingG:sq>0?sq:null,src:'Open Food Facts',code:p.code};
}
async function onlineSearch(){
  const q=FL.q.trim();if(!q)return;
  FL.online={q};flRefresh(false);
  try{const d=await offFetch(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&json=1&page_size=20&fields=code,product_name,brands,nutriments,serving_quantity`);
    FL.online={q,items:(d.products||[]).map(offItem).filter(Boolean)}}
  catch(e){FL.online={q,err:OFF_FAIL}}
  if(FL.q.trim()===q)flRefresh(false);
}
function scanFound(it){
  const box=$('#scanbox');if(!box)return;box.querySelector('.found')?.remove();
  const cols=['#FF9F6B','#7EE2A0','#F5CB6B','#9DB4FF','#F28A92','#fff'];
  const o=document.createElement('div');o.className='found';o.setAttribute('role','status');
  o.innerHTML=`${[...Array(14)].map((_,i)=>`<i class="bz" style="--a:${i*360/14}deg;--c:${cols[i%cols.length]}"></i>`).join('')}<div class="fcheck">${ic('check')}</div><b>${esc(it.name)}</b><span class="kc num">0</span><small>kcal per 100 g · tap + below to add</small>`;
  box.appendChild(o);if(navigator.vibrate)navigator.vibrate([20,40,20]);
  const end=Math.round(it.per100.k),kc=o.querySelector('.kc'),t0=performance.now();
  (function step(t){const p=Math.min(1,(t-t0)/700),e=1-Math.pow(1-p,3);kc.textContent=Math.round(end*e);if(p<1)requestAnimationFrame(step)})(t0);
  o.addEventListener('click',()=>{o.style.transition='opacity .3s';o.style.opacity='0';setTimeout(()=>o.remove(),300)});
  setTimeout(()=>{if(o.isConnected){o.style.transition='opacity .4s';o.style.opacity='0';setTimeout(()=>o.remove(),400)}},2600);
}
async function lookupBarcode(code){
  code=String(code).replace(/\D/g,'');if(code.length<6){toast('That barcode looks too short');return}
  const out=$('#scanOut');if(out)out.innerHTML='<p class="hint">Looking up '+esc(code)+'…</p>';
  try{const d=await offFetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=code,product_name,brands,nutriments,serving_quantity`);
    const it=d&&d.product&&offItem({...d.product,code});
    if(!it){FL.lastScan=`<div class="notice" style="margin-top:14px">No nutrition data for barcode <b>${esc(code)}</b>. Use Quick add and save it to My foods.</div>`}
    else{FITEMS.bc=it;FL.open='bc';FL.lastScan=`<div class="cap" style="margin:16px 0 6px">Found</div><ul class="fres">${foodRow(it,'bc')}</ul>`;FL.scanned=it;scanFound(it)}
  }catch(e){FL.lastScan=`<div class="notice" style="margin-top:14px">${OFF_FAIL}</div>`}
  const o=$('#scanOut');if(o)o.innerHTML=FL.lastScan;
}
let scanReader=null;
function loadZXing(){
  if(window.ZXing)return Promise.resolve();
  return new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
    s.integrity='sha384-BzBxP10ZE72aitqj5UMmUsbKFliP/DZqA8Wq+BNNhlIJDGoEd1tpkMYXOg9+n6sB';s.crossOrigin='anonymous';s.onload=res;s.onerror=rej;document.head.appendChild(s)});
}
async function startScan(){
  try{await loadZXing();scanReader=new ZXing.BrowserMultiFormatReader();
    await scanReader.decodeFromConstraints({video:{facingMode:'environment'}},'scanvid',(r)=>{if(r){stopScan();if(navigator.vibrate)navigator.vibrate(30);tick();lookupBarcode(r.getText())}});
  }catch(e){stopScan();const o=$('#scanOut');if(o)o.innerHTML=`<div class="notice" style="margin-top:14px">The camera isn’t available here. Scanning works once the app is installed from GitHub (Safari asks for camera permission the first time). You can type the barcode below.</div>`}
}
function stopScan(){try{scanReader&&scanReader.reset()}catch(e){}scanReader=null}
function commitLog(){
  if(!FL.cart.length)return;
  const m=$('#flHead input[name=flmeal]');if(m)FL.meal=m.value;
  const now=new Date(),t=`${pad(now.getHours())}:${pad(now.getMinutes())}`;
  for(const c of FL.cart)db.entries.push({id:uid(),type:'food',created:Date.now(),title:c.name,meal:FL.meal,grams:c.grams,kcal:Math.round(c.k),protein:+c.p.toFixed(1),fat:+c.f.toFixed(1),carbs:+c.c.toFixed(1),date:today(),time:t,per100:c.per100||undefined});
  const tot=cartTotal(),n=FL.cart.length;FL.cart=[];stopScan();
  save();closeSheet();render(true);toast(`Logged ${n} food${n>1?'s':''} · ${fmtN(tot.k)} kcal`);
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-ftab],[data-fopen],[data-fadd],[data-grams],[data-cartdel],[data-online],#flLog,#scanStart,#bcGo,#qaAdd,#qaSave,#rcSave');
  if(!t||!t.closest('#sheetBody'))return;
  e.stopImmediatePropagation();
  const d=t.dataset;
  if(d.ftab){if(FL.tab==='scan')stopScan();FL.tab=d.ftab;FL.open=null;flRefresh();$$('#flBody>*').forEach((c,i)=>anim(c,{y:[10,0],opacity:[.001,1]},{duration:.35,delay:i*.03}));return}
  if(d.fopen){FL.open=FL.open===d.fopen?null:d.fopen;const li=t.closest('li');const it=FITEMS[d.fopen];
    $$('#flBody .serv').forEach(x=>x.remove());$$('#flBody .addc.on').forEach(x=>{x.classList.remove('on');x.setAttribute('aria-expanded','false')});
    if(FL.open){li.insertAdjacentHTML('beforeend',servPanel(it,d.fopen));t.classList.add('on');t.setAttribute('aria-expanded','true');const sp=li.querySelector('.serv');anim(sp,{y:[-8,0],opacity:[.001,1]},{duration:.35})}return}
  if(d.grams){const li=t.closest('li'),inp=li.querySelector('[data-sg]');inp.value=d.grams;inp.dispatchEvent(new Event('input',{bubbles:true}));return}
  if(d.fadd){const it=FITEMS[d.fadd],li=t.closest('li');const q=it.per100?num(li.querySelector('[data-sg]').value):num(li.querySelector('[data-sq]').value);if(q<=0){toast('Enter an amount');return}addToCart(it,q);return}
  if(d.cartdel!==undefined){FL.cart.splice(+d.cartdel,1);flRefresh();return}
  if(d.online!==undefined){onlineSearch();return}
  switch(t.id){
    case'flLog':commitLog();break;
    case'scanStart':startScan();break;
    case'bcGo':lookupBarcode($('#bcode').value);break;
    case'qaAdd':case'qaSave':{const k=num($('#qaK').value),p=num($('#qaP').value),f=num($('#qaF').value),c=num($('#qaC').value);
      const kk=k||Math.round(p*4+f*9+c*4);if(!kk){toast('Enter calories or macros');break}
      const it={name:$('#qaN').value.trim()||'Quick add',k:kk,p,f,c};
      if(t.id==='qaSave'){lib().push({...it,id:uid(),saved:true});save()}
      addToCart(it,1);break}
    case'rcSave':{const name=$('#rcN').value.trim();if(!name){toast('Name the recipe');break}const sv=Math.max(1,num($('#rcS').value)),tt=cartTotal();
      lib().push({id:uid(),name,recipe:true,k:Math.round(tt.k/sv),p:+(tt.p/sv).toFixed(1),f:+(tt.f/sv).toFixed(1),c:+(tt.c/sv).toFixed(1),serving:'1 serving',items:FL.cart.map(c=>c.name)});
      save();toast('Recipe saved');flRefresh();break}
  }
},true);
let fqTimer;
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='fq'){FL.q=t.value;clearTimeout(fqTimer);fqTimer=setTimeout(()=>flRefresh(false),120);return}
  if(t.matches&&t.matches('[data-sg]')){const li=t.closest('li'),it=FITEMS[li.dataset.fkey],v=per(it,num(t.value));li.querySelector('[data-live]').textContent=`${Math.round(v.k)} kcal · ${v.p.toFixed(1)}P ${v.f.toFixed(1)}F ${v.c.toFixed(1)}C`;
    li.querySelectorAll('[data-grams]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.grams===num(t.value))));return}
  if(['qaP','qaF','qaC'].includes(t.id)){$('#qaSum').textContent=`Macro sum: ${Math.round(num($('#qaP').value)*4+num($('#qaF').value)*9+num($('#qaC').value)*4)} kcal`}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='bcode')lookupBarcode(e.target.value)});
const _close=closeSheet;closeSheet=function(){stopScan();_close()};

/* ===================== passcode lock + encryption at rest ===================== */
/* chunked: spreading a big array into fromCharCode overflows the argument limit (~64 KB on iOS) */
const b64=buf=>{let s='';const u=buf instanceof Uint8Array?buf:new Uint8Array(buf);for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const unb64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const LOCK={key:null,salt:null,timer:null,
  async derive(pin,salt){const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:310000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])},
  async writeNow(){const key=this.key,salt=this.salt;if(!key||!salt||isLocked()||FROZEN)return;const iv=crypto.getRandomValues(new Uint8Array(12)),lm=db.settings.lockMin;
    const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(db)));
    if(this.key!==key||this.salt!==salt||FROZEN)return;   /* passcode turned off or changed while encrypting: a newer write owns the storage */
    if(lsWrite(KEY,JSON.stringify({enc:1,v:1,salt:b64(salt),iv:b64(iv),ct:b64(ct),lockMin:lm}))){if(typeof storageOk==='function')storageOk()}else storageFail()},
  /* short delay: batches a burst of saves, but leaves little for iOS to cut off when the app is killed */
  saveEnc(){clearTimeout(this.timer);this.timer=setTimeout(()=>{this.timer=null;this.writeNow()},60)}
};
function failState(){try{return JSON.parse(localStorage.getItem(KEY+'.fail'))||{n:0,until:0}}catch(e){return{n:0,until:0}}}
function setFail(s){try{localStorage.setItem(KEY+'.fail',JSON.stringify(s))}catch(e){}}
let lockMode=null,pinBuf='',pinFirst='';
function lockUI(title,msg=''){
  let el=$('#lock');if(!el){el=document.createElement('div');el.id='lock';el.className='lock';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');document.body.appendChild(el)}
  lockInert(true);
  el.innerHTML=`<span class="av" aria-hidden="true">${esc(myInitials())}</span><h3>${title}</h3><div class="dots" id="dots" aria-hidden="true">${'<i></i>'.repeat(6)}</div><div class="lockmsg" id="lockmsg" role="status">${msg}</div>
    <div class="pad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-pin="${n}">${n}</button>`).join('')}<button class="${lockMode==='unlock'?'blank':''}" data-pinx aria-label="Cancel">${lockMode==='unlock'?'':ic('close')}</button><button data-pin="0">0</button><button data-pinb aria-label="Delete">⌫</button></div>`;
}
/* while the passcode screen is up, nothing behind it can be focused, typed into or clicked */
let LOCK_MO=null;
function lockInert(on){
  for(const el of document.body.children){if(el.id==='lock'||el.tagName==='SCRIPT')continue;
    if(on){if(!el.inert){el.inert=true;el.dataset.lockInert='1'}}else if(el.dataset.lockInert){el.inert=false;delete el.dataset.lockInert}}
  if(on&&!LOCK_MO&&window.MutationObserver){LOCK_MO=new MutationObserver(()=>{if($('#lock'))lockInert(true)});LOCK_MO.observe(document.body,{childList:true})}
  if(!on&&LOCK_MO){LOCK_MO.disconnect();LOCK_MO=null}
  if(on){const a=document.activeElement;if(a&&a!==document.body&&!a.closest('#lock')&&a.blur)a.blur()}
}
function hideLock(){const l=$('#lock');if(l)l.remove();lockMode=null;lockInert(false)}
function showLock(mode){lockMode=mode;pinBuf='';pinFirst='';lockUI(mode==='unlock'?'Enter passcode':'Choose a 6-digit passcode')}
function dots(){$$('#dots i').forEach((d,i)=>d.classList.toggle('on',i<pinBuf.length))}
function shake(msg){const d=$('#dots');d.classList.remove('shake');void d.offsetWidth;d.classList.add('shake');$('#lockmsg').textContent=msg;pinBuf='';setTimeout(dots,350);if(navigator.vibrate)navigator.vibrate([30,40,30])}
async function pinDone(){
  if(lockMode==='unlock'){
    const f=failState();if(Date.now()<f.until){shake(`Too many tries. Wait ${Math.ceil((f.until-Date.now())/1000)} s.`);return}
    try{const salt=unb64(LOCKED_BLOB.salt),key=await LOCK.derive(pinBuf,salt);
      const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(LOCKED_BLOB.iv)},key,unb64(LOCKED_BLOB.ct));
      const d=JSON.parse(new TextDecoder().decode(pt));db=d;db.entries=cleanEntries(db.entries);
      LOCK.key=key;LOCK.salt=salt;LOCKED_BLOB=null;setFail({n:0,until:0});
      db.settings=cleanSettings(db.settings);hideLock();applyLook();render(true);touch();if(typeof onUnlock==='function')onUnlock();
    }catch(e){const n=f.n+1;const wait=n>=5?Math.min(300,30*2**(n-5))*1000:0;setFail({n,until:Date.now()+wait});shake(wait?`Wrong passcode. Locked for ${wait/1000} s.`:'Wrong passcode')}
    return}
  if(lockMode==='set1'){pinFirst=pinBuf;pinBuf='';lockMode='set2';lockUI('Enter it again');return}
  if(lockMode==='set2'){
    if(pinBuf!==pinFirst){lockMode='set1';pinFirst='';shake('Passcodes didn’t match. Try again.');$('#lock h3').textContent='Choose a 6-digit passcode';return}
    LOCK.salt=crypto.getRandomValues(new Uint8Array(16));LOCK.key=await LOCK.derive(pinBuf,LOCK.salt);await LOCK.writeNow();
    hideLock();if(typeof onLockOn==='function')onLockOn();toast('Passcode on · data encrypted');if(!wrap.hidden)openSecurity();
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('#lock button');if(!b)return;e.stopImmediatePropagation();
  if(b.dataset.pinx!==undefined){if(lockMode!=='unlock')hideLock();return}
  if(b.dataset.pinb!==undefined){pinBuf=pinBuf.slice(0,-1);dots();return}
  if(pinBuf.length<6){pinBuf+=b.dataset.pin;dots();if(pinBuf.length===6)setTimeout(pinDone,120)}
},true);
document.addEventListener('keydown',e=>{if(!lockMode)return;if(/^\d$/.test(e.key)&&pinBuf.length<6){pinBuf+=e.key;dots();if(pinBuf.length===6)setTimeout(pinDone,120)}else if(e.key==='Backspace'){pinBuf=pinBuf.slice(0,-1);dots()}});
function lockNow(){
  if(!LOCK.key)return;
  clearTimeout(LOCK.timer);LOCK.timer=null;LOCK.writeNow().then(()=>{let d=null;try{d=JSON.parse(localStorage.getItem(KEY))}catch(e){}
    if(!d||!d.enc){toast('Couldn’t lock: the encrypted copy didn’t save. Free some space, then try again.');return}
    LOCKED_BLOB=d;
    LOCK.key=null;db={entries:[],settings:{...DEF,...db.settings}};for(const k in VIEWS)delete VIEWS[k];closeSheet();$('#view').innerHTML='';if(typeof onLockWipe==='function')onLockWipe();showLock('unlock')});
}
let lastActive=Date.now(),hiddenAt=0;
function touch(){lastActive=Date.now()}
['pointerdown','keydown'].forEach(n=>document.addEventListener(n,touch,true));
document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();else if(LOCK.key&&hiddenAt&&Date.now()-hiddenAt>db.settings.lockMin*60000)lockNow()});
setInterval(()=>{if(LOCK.key&&!lockMode&&Date.now()-lastActive>db.settings.lockMin*60000)lockNow()},15000);
function openSecurity(){
  const on=!!LOCK.key,g=db.settings;
  openSheet(`${sheetHead('Passcode &amp; <em>privacy</em>','settings')}
    <div class="notice" style="margin-bottom:16px">${on?'<b>Passcode is on.</b> Everything you log is encrypted on this phone (AES-256) with a key made from your passcode. Without it, the stored data is unreadable.':'<b>Passcode is off.</b> Your data stays on this phone only, but anyone holding your unlocked phone could open the app.'}</div>
    ${on?`<div class="lookset"><span class="cap">Lock automatically after</span><div class="seg2">${[1,5,15].map(m=>`<button data-lockmin="${m}" aria-pressed="${g.lockMin===m}">${m} min</button>`).join('')}</div></div>
      <div class="sh-actions"><button class="secondary" id="lockNowBtn">Lock now</button><button class="primary" id="pinSet">Change passcode</button></div>
      <div class="sh-actions"><button class="danger" id="pinOff" style="flex:1">Turn passcode off</button></div>`
     :`<div class="sh-actions"><button class="primary" id="pinSet">Set a 6-digit passcode</button></div>`}
    <p class="small" style="margin-top:16px">If you forget the passcode, the data can’t be recovered, so keep a backup in Settings → Backup. After 5 wrong tries the app makes you wait, longer each time.</p>`);
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-lockmin],#lockNowBtn,#pinSet,#pinOff');if(!t||!t.closest('#sheetBody'))return;e.stopImmediatePropagation();
  if(t.dataset.lockmin){db.settings.lockMin=+t.dataset.lockmin;save();t.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===t)));return}
  if(t.id==='lockNowBtn'){lockNow();return}
  if(t.id==='pinSet'){if(!window.crypto||!crypto.subtle){toast('Encryption isn’t available here');return}showLock('set1');return}
  if(t.id==='pinOff'){arm(t,'Tap again: store data unencrypted',()=>{LOCK.key=null;LOCK.salt=null;save();toast('Passcode off');openSecurity()})}
},true);
/* header: floats as glass once you scroll, hides while scrolling down, returns when you scroll up */
let lastY=0,ticking=false,hdrFloat=false,hdrAway=false,accum=0;
SC.addEventListener('scroll',()=>{if(ticking)return;ticking=true;requestAnimationFrame(()=>{
  const y=SC.scrollTop,dy=y-lastY,top=$('#top');lastY=y;ticking=false;const bc=document.getElementById('bgcurve');if(bc)bc.style.transform=`translate3d(0,${Math.max(-innerHeight*.035,-y*.05).toFixed(1)}px,0)`;if(!top)return;
  /* hysteresis: float on past 40px, off only back under 8px, so a small scroll that stops near the edge can't flip it back and forth */
  const f=hdrFloat?y>8:y>40;if(f!==hdrFloat){hdrFloat=f;top.classList.toggle('float',f)}
  accum=(dy>0)===(accum>0)?accum+dy:dy;
  let a=hdrAway;if(y<90)a=false;else if(accum>28)a=true;else if(accum<-18)a=false;
  if(a!==hdrAway){hdrAway=a;top.classList.toggle('away',a)}})},{passive:true});
/* external links never get access to this page */
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="http"]');if(a){a.rel='noopener noreferrer';a.target='_blank'}},true);


/* ===================== end-to-end encryption for everything this app sends to your server =====================
   Your sync passphrase never leaves the device. From it (plus your server's address as salt) each device
   derives the same AES-256-GCM key with PBKDF2-SHA256 (600,000 rounds). Synced data, notebooks and server
   backups are compressed, then encrypted here; the server only ever stores {e2e,iv,ct}.
   The key itself is kept as a NON-extractable CryptoKey in IndexedDB ('life-keys' / 'k' / 'e2e'), so page
   script can use it but can never read its bytes back out. The service worker uses the same stored key to
   decrypt notification text. */
const E2E={key:null,on:false};
const e2eB64=b=>{let s='';const u=b instanceof Uint8Array?b:new Uint8Array(b);for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const e2eUnb64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
/* tiny IndexedDB key store */
const KEYDB={p:null,
  open(){return this.p||(this.p=new Promise((res,rej)=>{if(!window.indexedDB)return rej(new Error('no idb'));const r=indexedDB.open('life-keys',1);
    r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('k'))r.result.createObjectStore('k')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}).catch(e=>{this.p=null;throw e}))},
  tx(mode,fn){return this.open().then(d=>new Promise((res,rej)=>{const t=d.transaction('k',mode),r=fn(t.objectStore('k'));t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)}))},
  get(k){return this.tx('readonly',s=>s.get(k))},
  put(k,v){return this.tx('readwrite',s=>s.put(v,k))},
  del(k){return this.tx('readwrite',s=>s.delete(k))}
};
const e2eImport=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
async function e2eDerive(pass,server){
  const enc=new TextEncoder(),salt=await crypto.subtle.digest('SHA-256',enc.encode('life-e2e-v1:'+String(server||'').replace(/\/+$/,'').toLowerCase()));
  const base=await crypto.subtle.importKey('raw',enc.encode(pass.normalize('NFKC')),'PBKDF2',false,['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},base,256));
}
/* activate a key for this session only (nothing is stored) - use it to TRY a passphrase */
async function e2eUse(raw){E2E.key=await e2eImport(raw);E2E.on=true}
/* store a verified key on this device and activate it. Call only after the passphrase has been checked. */
async function e2eSetKey(raw){
  const k=await e2eImport(raw);let stored=false;
  try{await KEYDB.put('e2e',k);stored=!!(await KEYDB.get('e2e'))}catch(e){}
  if(stored){try{localStorage.removeItem('ishiros.e2e')}catch(e){}}
  else{try{localStorage.setItem('ishiros.e2e',e2eB64(raw))}catch(e){}}   /* no IndexedDB here (very old browser / private mode): keep the old way so sync still works */
  E2E.key=k;E2E.on=true;return true}
async function e2eForget(){
  E2E.key=null;E2E.on=false;try{localStorage.removeItem('ishiros.e2e')}catch(e){}
  try{await KEYDB.del('e2e')}catch(e){}
  try{if(typeof meta!=='undefined'){delete meta.srvE2E;saveMeta()}}catch(e){}}
/* load the key at start; silently move an old raw key from localStorage into IndexedDB */
async function e2eLoad(){
  try{const k=await KEYDB.get('e2e');if(k){E2E.key=k;E2E.on=true}}catch(e){}
  let s=null;try{s=localStorage.getItem('ishiros.e2e')}catch(e){}
  if(!s)return;
  /* a raw key in localStorage was written more recently than anything in IndexedDB (older app code writes it there): it wins */
  try{const raw=e2eUnb64(s);if(raw.length!==32)return;await e2eSetKey(raw)}catch(e){try{if(!E2E.key)await e2eUse(e2eUnb64(s))}catch(x){}}
}
const E2E_READY=e2eLoad().catch(()=>{});
async function e2eZip(bytes,dir){
  if(dir?typeof CompressionStream==='undefined':typeof DecompressionStream==='undefined')return null;
  const s=new Blob([bytes]).stream().pipeThrough(dir?new CompressionStream('gzip'):new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(s).arrayBuffer())}
async function e2eSeal(obj){
  if(!E2E.key)throw new Error('No sync passphrase on this device');
  let data=new TextEncoder().encode(JSON.stringify(obj)),z=0;
  /* compress when the browser can; older iOS (before 16.4) writes uncompressed data that every device can read */
  try{const c=await e2eZip(data,true);if(c){data=c;z=1}}catch(e){}
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},E2E.key,data);
  return{e2e:1,v:1,z,iv:e2eB64(iv),ct:e2eB64(ct)}}
const e2eErr=(msg,code)=>{const e=new Error(msg);e.code=code;return e};
async function e2eOpen(box){
  if(!E2E.key)throw e2eErr('Enter your sync passphrase first','nokey');
  let data;try{data=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:e2eUnb64(box.iv),},E2E.key,e2eUnb64(box.ct)))}
  catch(e){throw e2eErr('Wrong sync passphrase for this data','key')}
  if(box.z){
    if(typeof DecompressionStream==='undefined')throw e2eErr('This browser is too old to read your synced data. Update to iOS 16.4 or newer (or open Life in a newer browser).','old');
    data=await e2eZip(data,false)}
  try{return JSON.parse(new TextDecoder().decode(data))}catch(e){throw e2eErr('Synced data is damaged (it decrypted but isn’t valid)','bad')}}
/* small helpers for one-off fields (notification text): AES-GCM over JSON, no compression */
async function e2eSealSmall(obj){const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},E2E.key,new TextEncoder().encode(JSON.stringify(obj)));return{iv:e2eB64(iv),ct:e2eB64(ct)}}

/* ===================== ext: backup · sync · food+ · weight trend · workouts · weekly review ===================== */
P.ext=P.cal;P.job=P.work;P.focus=P.today;
P.mail='<rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="M4 7l8 6 8-6"/>';
P.star='<path d="M12 3.8l2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z"/>';
P.bell=P.reminder;
P.cloud='<path d="M7 18.5h10.5a4 4 0 0 0 .4-8A6 6 0 0 0 6.4 9.2 4.7 4.7 0 0 0 7 18.5z"/>';
P.link='<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>';
P.review='<path d="M4 19V9M10 19V5M16 19v-7M21 19H3"/>';
P.play='<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>';
P.pause='<path d="M8.5 5.5v13M15.5 5.5v13"/>';
P.list='<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>';
P.search2=P.search;
P.activity='<path d="M3 12h4l2.5-6 5 12 2.5-6h4"/>';
P.copy='<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>';
const APP_URL=location.origin+location.pathname;
const META_K='ishiros.meta',SYNC_K='ishiros.sync';
const readJ=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch(e){return{}}};
const meta=readJ(META_K),SYNC=readJ(SYNC_K);
function saveMeta(){try{localStorage.setItem(META_K,JSON.stringify(meta))}catch(e){}}
function saveSync(){try{localStorage.setItem(SYNC_K,JSON.stringify(SYNC))}catch(e){}}
const syncOn=()=>!!(SYNC.url&&SYNC.key);
const ago=ts=>{if(!ts)return'never';const m=Math.round((Date.now()-ts)/6e4);return m<2?'just now':m<60?`${m} min ago`:m<1440?`${Math.round(m/60)} h ago`:`${Math.round(m/1440)} d ago`};
function copyText(t){const done=()=>toast('Copied');if(navigator.clipboard)navigator.clipboard.writeText(t).then(done,()=>toast('Couldn’t copy'));else toast('Copy isn’t available here')}

/* ---------- storage safety ---------- */
let storageWarned=0,STORAGE_BAD=false;
/* a failed save leaves this screen and the stored copy different: say so until a save works again, and stop syncing meanwhile */
function storageFail(){STORAGE_BAD=true;
  if(!document.getElementById('storeBad')){const b=document.createElement('div');b.id='storeBad';b.setAttribute('role','alert');
    b.style.cssText='position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:9999;padding:10px 14px;border-radius:var(--r-s);background:#B3261E;color:#fff;font:600 13px/1.35 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35)';
    b.textContent='Not saved: storage for Life is full. Your latest changes are only on screen. Save a backup (Settings → Backup), then delete old data.';document.body.appendChild(b)}
  if(Date.now()-storageWarned>6e4){storageWarned=Date.now();toast('Couldn’t save: phone storage for Life is full. Back up, then delete old data.')}}
function storageOk(){if(!STORAGE_BAD)return;STORAGE_BAD=false;const b=document.getElementById('storeBad');if(b)b.remove()}
function flushNow(){if(LOCK.key&&LOCK.timer){clearTimeout(LOCK.timer);LOCK.timer=null;LOCK.writeNow()}}
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch(e){}

/* daily snapshots on this phone (IndexedDB), last 14 days. They hold exactly what is in storage, so they stay encrypted when a passcode is on */
const SNAP={p:null,
  open(){return this.p||(this.p=new Promise((res,rej)=>{if(!window.indexedDB)return rej(new Error('no idb'));const r=indexedDB.open('life-snaps',1);r.onupgradeneeded=()=>r.result.createObjectStore('s',{keyPath:'day'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}))},
  tx(mode,fn){return this.open().then(d=>new Promise((res,rej)=>{const t=d.transaction('s',mode),r=fn(t.objectStore('s'));t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error)}))},
  async list(){return((await this.tx('readonly',s=>s.getAll()))||[]).sort((a,b)=>b.day.localeCompare(a.day))},
  async put(){const raw=localStorage.getItem(KEY);if(!raw)return false;await this.tx('readwrite',s=>s.put({day:today(),ts:Date.now(),raw,n:db.entries.length,enc:raw.startsWith('{"enc"')}));
    const all=await this.list();for(const x of all.slice(14))await this.tx('readwrite',s=>s.delete(x.day));return true},
  get(day){return this.tx('readonly',s=>s.get(day))}
};
function dailySnap(){if(meta.snapDay===today())return;SNAP.put().then(ok=>{if(ok){meta.snapDay=today();saveMeta()}}).catch(()=>{})}

/* backup files: plain JSON, or the encrypted blob when a passcode is on */
function backupText(){return LOCK.key?(localStorage.getItem(KEY)||''):JSON.stringify(db)}
async function exportFile(){
  flushNow();await new Promise(r=>setTimeout(r,LOCK.key?300:0));
  let txt=backupText();
  /* notebooks ride along in the same file (not when a passcode is on: the file would no longer be fully encrypted) */
  if(!LOCK.key){try{const N=await loadNotes(),n=await N.exportAll();if(n.books.length){const o=JSON.parse(txt);o.notes=n;txt=JSON.stringify(o)}}catch(e){}}
  const name=`life-backup-${today()}.json`,f=new File([txt],name,{type:'application/json'});
  const ok=()=>{meta.lastFile=Date.now();delete meta.snoozeBk;saveMeta();DATA_VER++;toast('Backup saved');if(state.tab==='today')render(false)};
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:'Life backup'});ok();return}catch(e){if(e&&e.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);ok();
}
function restoreText(text,btn){
  let d;try{d=JSON.parse(text)}catch(e){toast('That file isn’t a Life backup');return}
  /* a server copy made with end-to-end encryption on: open it with this device's key first */
  if(d&&d.e2e&&!d.enc&&!Array.isArray(d.entries)){(async()=>{await E2E_READY;try{const o=await e2eOpen(d);restoreText(typeof o==='string'?o:JSON.stringify(o),btn)}catch(e){toast('Couldn’t open that copy: '+e.message)}})();return}
  if(d&&d.enc){arm(btn,'Tap again to restore (needs that backup’s passcode)',()=>{freezeStore();if(!lsWrite(KEY,text)){FROZEN=false;storageFail();return}markRestored();location.reload()});return}
  if(!d||!Array.isArray(d.entries)){toast('That file isn’t a Life backup');return}
  arm(btn,`Tap again to replace with ${d.entries.length} entries`,()=>{d.entries=cleanEntries(d.entries.filter(e=>e&&TYPES[e.type]&&e.id));db={entries:d.entries,lib:Array.isArray(d.lib)?d.lib:[],templates:Array.isArray(d.templates)?d.templates:[],settings:cleanSettings({...db.settings,...(d.settings||{})})};restampAll();save();applyLook();closeSheet();render(false);toast(`Restored ${db.entries.length} entries`);if(d.notes)loadNotes().then(N=>N.importAll(d.notes,false)).then(n=>{if(n)toast(`Restored ${n} notebook${n===1?'':'s'}`)}).catch(()=>{})});
}
function openBackup(){
  const bkDue=Date.now()-(meta.lastFile||0)>7*864e5;
  openSheet(`${sheetHead('Backup &amp; <em>restore</em>','settings')}
    <div class="pstats"><div><span class="cap">Files</span><b style="font-size:15px">${ago(meta.lastFile)}</b></div><div><span class="cap">Server</span><b style="font-size:15px">${syncOn()?ago(meta.lastCloud):'off'}</b></div><div><span class="cap">Snapshots</span><b style="font-size:15px" id="snapN">…</b></div></div>
    ${bkDue?'<div class="notice" style="margin-bottom:12px">Save a backup to Files at least once a week. Deleting Life from the Home Screen deletes everything in it.</div>':''}
    <div class="sh-actions" style="margin-top:0"><button class="primary" id="bkFile" style="flex:1">${ic('copy')}Save backup to Files</button></div>
    <div class="sh-actions" style="margin-top:8px"><label class="secondary" style="flex:1;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer">Restore from a file<input type="file" id="bkPick" accept="application/json,.json,text/plain,*/*" hidden></label></div><div id="bkPicked"></div>
    ${syncOn()?`<div class="cap" style="margin:18px 0 6px">Your server · automatic daily copy</div><div class="sh-actions" style="margin-top:0"><button class="secondary" id="bkCloud" style="flex:1">Back up now</button></div><div id="srvList"><p class="hint">Loading server copies…</p></div>`:`<p class="small">Connect your server in Settings → Connections and Life also backs up there automatically every day.</p>`}
    <div class="cap" style="margin:18px 0 6px">Daily snapshots on this phone</div><div id="snapList"><p class="hint">Loading…</p></div>
    <details style="margin-top:16px"><summary class="cap" style="cursor:pointer">Copy as text</summary>
    <label class="fld" for="exp" style="margin-top:10px"><span>Backup text · ${db.entries.length} entries</span><textarea id="exp" readonly rows="3">${esc(backupText())}</textarea></label>
    <div class="sh-actions"><button class="secondary" id="copyExp">Copy backup</button></div>
    <label class="fld" for="imp" style="margin-top:12px"><span>Paste a backup to restore</span><textarea id="imp" rows="3"></textarea></label>
    <div class="sh-actions"><button class="danger" id="doImp2" style="flex:1">Replace my data with this backup</button></div></details>`);
  if(syncOn())api('/backup/list').then(l=>{const el=$('#srvList');if(!el)return;
    el.innerHTML=(l&&l.length)?l.map(b=>`<div class="trow" style="cursor:default"><span>Server copy · ${esc(ago(b.ts))}<small>${esc(new Date(b.ts).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))} · ${Math.max(1,Math.round(b.size/1024))} KB</small></span><button class="link" data-srvslot="${esc(b.slot)}">Restore</button></div>`).join(''):'<p class="hint">No server copies yet.</p>'}).catch(e=>{const el=$('#srvList');if(el)el.innerHTML='<p class="hint">Couldn’t reach your server.</p>'});
  SNAP.list().then(l=>{const el=$('#snapList');if(!el)return;$('#snapN').textContent=l.length;
    el.innerHTML=l.length?l.map(s=>`<div class="trow" style="cursor:default"><span>${esc(fmtLong(s.day))}<small>${s.n} entries${s.enc?' · encrypted':''} · ${ago(s.ts)}</small></span><button class="link" data-snap="${esc(s.day)}">Restore</button></div>`).join(''):'<p class="hint">The first snapshot is taken today.</p>'}).catch(()=>{const el=$('#snapList');if(el)el.innerHTML='<p class="hint">Snapshots aren’t available in this browser.</p>';const n=$('#snapN');if(n)n.textContent='—'});
}
async function cloudBackup(force){
  if(!syncOn()||isLocked()||(!force&&meta.cloudDay===today()))return;
  await E2E_READY;
  if(!force&&!db.entries.some(e=>!e.sample))return; /* a fresh/empty phone must never push over your real server copies */
  try{flushNow();await api('/backup',{method:'PUT',body:E2E.key?JSON.stringify(await e2eSeal(JSON.parse(backupText()))):backupText(),raw:true});meta.cloudDay=today();meta.lastCloud=Date.now();saveMeta();if(force)toast('Backed up to your server')}catch(e){if(force)toast('Server backup failed: '+e.message)}
}

/* ---------- server (Cloudflare Worker) client ---------- */
const myTZ=()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){return''}};
async function api(path,opt={}){
  /* nothing that changes the server goes out while the passcode screen is up (the data behind it is a blank placeholder) */
  if(opt.method&&opt.method!=='GET'&&isLocked())throw new Error('Locked');
  const h={'X-Life-Key':SYNC.key,...(opt.headers||{})};const tz=myTZ();if(tz)h['X-Life-TZ']=tz;if(opt.body&&!opt.raw)h['Content-Type']='application/json';if(opt.raw)h['Content-Type']='text/plain';
  const r=await fetch(SYNC.url.replace(/\/+$/,'')+path,{method:opt.method||'GET',body:opt.body,headers:h});
  if(!r.ok){let m=r.status+'';try{const j=await r.json();m=j.error||j.message||m}catch(e){}throw new Error(m)}
  const ct=r.headers.get('content-type')||'';return ct.includes('json')?r.json():r.text();
}
const SV={status:null};
async function refreshStatus(){if(!syncOn())return null;try{SV.status=await api('/status')}catch(e){SV.status={error:e.message}}
  /* a reinstalled phone forgets its switches: turn on what the server says is connected */
  const cn=SV.status&&SV.status.connections;if(cn){let ch=false;
    if(SYNC.healthOn===undefined&&(cn.googleHealth||cn.healthUpdated)){SYNC.healthOn=true;ch=true;setTimeout(()=>loadHealth(true),300)}
    if(SYNC.mailOn===undefined&&(cn.outlookMail||cn.gmailUpdated)){SYNC.mailOn=true;ch=true;setTimeout(()=>loadMail(true),600)}
    if(SYNC.widgetOn===undefined){SYNC.widgetOn=true;ch=true;setTimeout(()=>pushWidget(true),900)}
    if(ch){saveSync();DATA_VER++;render(false)}}
  const sc=SV.status&&SV.status.calendars;if(Array.isArray(sc)&&sc.length){const have=new Set((SYNC.cals||[]).map(c=>c.id)),add=sc.filter(c=>!have.has(c.id));
    if(add.length){SYNC.cals=[...(SYNC.cals||[]),...add];saveSync();try{loadExt(true)}catch(e){}}}
  return SV.status}
const b64uBytes=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return Uint8Array.from(atob(s),c=>c.charCodeAt(0))};

/* notifications: Life works out the exact times, your server sends them */
const NDEF={on:false,reminders:true,digestOn:true,digest:'08:00',classes:true,events:false,food:false,foodTime:'20:00',review:true,backup:true,habits:true,urgent:true,nudges:true};
const NS=()=>({...NDEF,...(SYNC.notif||{})});
async function enablePush(){
  if(!syncOn()){toast('Connect your server first');return false}
  if(!('Notification' in window)||!('serviceWorker' in navigator)||!('PushManager' in window)){toast('Open Life from the Home Screen icon (iOS 16.4 or newer) to turn on notifications');return false}
  const p=await Notification.requestPermission();if(p!=='granted'){toast('Notifications are off for Life in iPhone Settings → Notifications');return false}
  try{const reg=await navigator.serviceWorker.ready;const v=await (await fetch(SYNC.url.replace(/\/+$/,'')+'/vapid')).json();
    let sub=await reg.pushManager.getSubscription();
    if(sub&&meta.vapid&&meta.vapid!==v.publicKey){await sub.unsubscribe();sub=null}
    sub=sub||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64uBytes(v.publicKey)});
    meta.vapid=v.publicKey;saveMeta();
    await api('/push/subscription',{method:'PUT',body:JSON.stringify({subscription:sub.toJSON()})});
    SYNC.notif={...NS(),on:true};saveSync();await pushSchedule(true);return true}
  catch(e){toast('Couldn’t turn on notifications: '+e.message);return false}
}
const atLocal=(d,t)=>new Date(`${d}T${t||'09:00'}:00`);
/* wall-clock time m minutes after midnight of day d (m may run past midnight into the next day); right on DST-change days too */
const atMin=(d,m)=>{const dd=m>=1440?shiftDays(d,Math.floor(m/1440)):d,r=m%1440;return atLocal(dd,`${pad(Math.floor(r/60))}:${pad(r%60)}`)};
function nextDow(dow,time){const x=new Date();for(let i=0;i<8;i++){const d=addDays(i),dt=atLocal(d,time);if(new Date(d+'T12:00').getDay()===dow&&dt>x)return dt}return null}
function buildSchedule(){
  const n=NS(),out=[],now=Date.now(),lim=now+7*864e5;
  const add=(id,dt,title,body,url)=>{if(!dt)return;const t=dt.getTime();if(t>now-6e4&&t<lim)out.push({id,at:dt.toISOString(),title,body:body||'',url:url||APP_URL,tag:id})};
  for(let i=0;i<7;i++){const d=addDays(i),wd=wdOf(d);
    if(n.reminders)of('reminder').filter(e=>!e.done&&e.due===d).forEach(e=>add('r:'+e.id,atLocal(d,e.time||'09:00'),e.title,'Reminder'));
    /* urgent reminders/tasks nag through the day (8 AM - 2 AM) until done: High every 90 min, Medium every 3 h */
    if(i<2&&n.urgent)of('reminder').concat(of('task')).filter(x=>!x.done&&+x.urg>=2&&x.due&&x.due<=d).forEach(x=>{const step=+x.urg===3?90:180;
      for(let m=8*60;m<26*60;m+=step){const t=atMin(d,m);add(`u:${x.id}:${d}:${m}`,t,(+x.urg===3?'Urgent: ':'')+x.title,+x.urg===3?'High urgency · still not done':'Still to do')}});
    /* habit check-ins (8 AM - 2 AM): water ~every 50 min, creatine & vitamins every 3 h - they stop once ticked for the day */
    if(i<2&&n.habits&&typeof habits==='function')habits().forEach(h=>{const nm=(h.name||'').toLowerCase();
      const step=/water|hydrat/.test(nm)?50:/creatine|vitamin|supplement|multivit|omega|fish oil/.test(nm)?180:0;if(!step)return;
      if(typeof hCount==='function'&&hCount(h,d)>=(h.target||1))return;
      for(let m=8*60;m<26*60;m+=step){const t=atMin(d,m);add(`h:${h.id}:${d}:${m}`,t,/water|hydrat/.test(nm)?'Drink some water':`Take your ${h.name}`,/water/.test(nm)?'Tap to log it in Life.':'Tick it off in Life when done.',APP_URL+'#today')}});
    if(n.digestOn){const due=[...of('task').filter(e=>!e.done&&e.due&&(e.due===d||(i===0&&e.due<d))),...extOn(d).filter(e=>e.allDay&&e.date===d&&!isExtDone(e))];
      if(due.length)add('dg:'+d,atLocal(d,n.digest),`${due.length} task${due.length>1?'s':''} due${i===0&&due.some(e=>e.due<d)?' or late':''}`,due.slice(0,3).map(e=>e.title).join(' · '))}
    if(n.classes){of('class').filter(e=>(e.days||[]).includes(wd)&&e.start).forEach(e=>add(`c:${e.id}:${d}`,new Date(atLocal(d,e.start)-6e5),e.title,`Starts ${fmtT(e.start)}${e.place?' · '+e.place:''}`));
      of('meeting').filter(e=>e.time&&meetingOn(e,d)).forEach(e=>add(`m:${e.id}:${d}`,new Date(atLocal(d,e.time)-6e5),e.title,`Meeting at ${fmtT(e.time)}${e.with?' · '+e.with:''}`))}
    if(n.events)extOn(d).filter(e=>!e.allDay&&e.start).forEach(e=>add(`x:${e.xid}`,new Date(atLocal(d,e.start)-6e5),e.title,`Starts ${fmtT(e.start)}${e.place?' · '+e.place:''}`));
    if(n.food&&!(i===0&&of('food').some(e=>e.date===d)))add('f:'+d,atLocal(d,n.foodTime),'Log today’s food','Nothing logged yet today.',APP_URL+'#log=food');
  }
  const f=FOCUS();if(f&&f.phase!=='ready'&&f.paused==null){const end=f.pStart+phaseLen(f,f.phase)*6e4;add('fc:'+f.id+':'+f.phase+':'+f.round,new Date(end),f.phase==='focus'?'Focus block done':'Break over',f.phase==='focus'?`Nice work on ${f.label}. Time for a break.`:`Back to ${f.label}.`)}
  of('job').filter(e=>e.next&&!['Offer','Rejected'].includes(e.stage)).forEach(e=>add(`j:${e.id}:${e.next}`,atLocal(e.next,'08:00'),`${e.stage==='Interview'?'Interview':'Job'}: ${e.title}`,`${e.role||''} · ${e.stage||''} today`.trim()));
  if(n.review)add('wr:'+today(),nextDow(0,'19:00'),'Your weekly review is ready','See what you ate, trained, finished and missed.',APP_URL+'#review');
  if(n.backup&&now-(meta.lastFile||0)>5*864e5)add('bk:'+today(),nextDow(0,'18:00'),'Back up Life','Save a backup to Files. It takes 5 seconds.',APP_URL+'#backup');
  return out.sort((a,b)=>a.at.localeCompare(b.at)).slice(0,300);
}
let schedT=null;
async function pushSchedule(force){
  if(!syncOn()||!NS().on||isLocked())return;   /* locked: the placeholder data would cancel every reminder on the server */
  await E2E_READY;
  const items=buildSchedule(),h=JSON.stringify(items)+(E2E.key?'|e2e':'');
  if(!force&&h===meta.schedHash&&meta.schedDay===today())return;
  try{
    /* with end-to-end encryption on, titles and text travel encrypted; only this app's service worker can read them */
    const out=E2E.key?await Promise.all(items.map(async it=>({id:it.id,at:it.at,tag:it.tag,url:it.url,...(it.cond?{cond:it.cond}:{}),title:'Life',body:'',enc:await e2eSealSmall({title:it.title,body:it.body})}))):items;
    await api('/schedule',{method:'PUT',body:JSON.stringify({items:out})});meta.schedHash=h;meta.schedDay=today();saveMeta()}catch(e){}
}
function queueSchedule(){clearTimeout(schedT);schedT=setTimeout(()=>pushSchedule(false),4000)}

/* ---------- caches of server data ----------
   With a passcode on, the calendar, mail and health caches are never written to storage unencrypted:
   they live in memory only, are wiped when Life locks, and are fetched again after you unlock. */
const BOOT_ENC=(()=>{try{return(localStorage.getItem(KEY)||'').startsWith('{"enc"')}catch(e){return false}})();
const passOn=()=>!!(LOCK.key||LOCKED_BLOB);
function cacheRead(k,def){if(BOOT_ENC){try{localStorage.removeItem(k)}catch(e){}return def}try{return JSON.parse(localStorage.getItem(k))||def}catch(e){return def}}
function cacheWrite(k,o){try{if(passOn()){localStorage.removeItem(k);return}localStorage.setItem(k,JSON.stringify(o))}catch(e){}}
const cleanExt=a=>(Array.isArray(a)?a:[]).filter(v=>v&&typeof v==='object').map(v=>ID_OK.test(String(v.id))?v:{...v,id:safeId(v.id)});
/* external calendars (Outlook / iCloud ICS feeds through your server) */
const CALC=(()=>{const c=cacheRead('ishiros.cache.cal',{ev:[],at:0});c.ev=cleanExt(c.ev);return c})();
function extOn(d){
  if(!syncOn())return[];
  const out=[];
  for(const v of CALC.ev||[]){
    const sd=(v.start||'').slice(0,10),ed=(v.end||v.start||'').slice(0,10);
    const ct=cleanExtTitle(v.title);
    if(v.allDay){if(d>=sd&&(d<ed||d===sd))out.push({id:'ext:'+v.id,xid:v.id,type:'ext',title:ct.title,course:ct.course,allDay:true,start:'',end:'',place:ct.course||v.location||'',cal:v.cal,date:d});continue}
    if(sd!==d)continue;
    out.push({id:'ext:'+v.id,xid:v.id,type:'ext',title:ct.title,course:ct.course,start:(v.start||'').slice(11,16),end:ed===d?(v.end||'').slice(11,16):'23:59',place:v.location||'',cal:v.cal,date:d});
  }
  return out;
}
async function loadExt(force){
  if(!syncOn()||!(SYNC.cals||[]).length)return;
  if(!force&&Date.now()-(CALC.at||0)<15*6e4)return;
  try{const r=await api(`/calendar?from=${addDays(-35)}&to=${addDays(70)}`);CALC.ev=cleanExt(r.events);CALC.err=r.errors||[];CALC.at=Date.now();
    cacheWrite('ishiros.cache.cal',CALC);
    DATA_VER++;if(state.tab==='plan'||state.tab==='today')render(false);queueSchedule()}catch(e){CALC.err=[{cal:'all',message:e.message}]}
}
function dayItems(d){
  const wd=wdOf(d);
  return[...of('class').filter(e=>(e.days||[]).includes(wd)).map(e=>[e.start||'',e]),
         ...of('meeting').filter(e=>meetingOn(e,d)).map(e=>[e.time||'',e]),
         ...extOn(d).map(e=>[e.allDay?'':e.start,e])].sort((a,b)=>a[0].localeCompare(b[0])).map(x=>x[1]);
}
function openExt(xid){
  const v=(CALC.ev||[]).find(x=>x.id===xid);if(!v)return;
  const cal=(SYNC.cals||[]).find(c=>c.id===v.cal);
  const when=v.allDay?`${fmtLong(v.start.slice(0,10))} · all day`:`${fmtLong(v.start.slice(0,10))} · ${fmtT(v.start.slice(11,16))}${v.end?'–'+fmtT(v.end.slice(11,16)):''}`;
  openSheet(`<div class="sh-h"><div class="lhs"><span class="cap">${esc(cal?cal.name:'Calendar')}</span></div><button type="button" class="x" data-close aria-label="Close">${ic('close')}</button></div>
    <div class="dhead">${tile('ext')}<div style="min-width:0"><h3>${esc(v.title||'(busy)')}</h3><div class="rs" style="white-space:normal;margin-top:4px">${esc(when)}</div></div></div>
    ${v.location?`<ul class="kv"><li><span class="cap">Where</span><b>${esc(v.location)}</b></li></ul>`:''}
    <p class="small">From your ${esc(cal?cal.name:'linked')} calendar. Edit it there; Life refreshes every 15 minutes.</p>`);
}
const _openDetail=openDetail;
openDetail=function(id){if(String(id).startsWith('ext:'))return openExt(String(id).slice(4));const e=find(id);if(e&&e.type==='workout'&&e.ex)return openWorkoutDetail(e);return _openDetail(id)};

/* email (Outlook via Microsoft Graph, Gmail via your Apps Script) */
const MAILC=cacheRead('ishiros.cache.mail',{items:[],at:0});
const httpsOnly=u=>/^https:\/\/[^\s]+$/i.test(String(u||''))?String(u):'#';
async function loadMail(force){
  if(!syncOn()||!(SYNC.mailOn))return;
  if(!force&&Date.now()-(MAILC.at||0)<10*6e4)return;
  try{const r=await api('/mail');const sig=JSON.stringify((r.items||[]).map(x=>x.id));const changed=sig!==JSON.stringify((MAILC.items||[]).map(x=>x.id));
    MAILC.items=r.items||[];MAILC.err=r.errors||[];MAILC.at=Date.now();cacheWrite('ishiros.cache.mail',MAILC);
    if(changed){DATA_VER++;if(state.tab==='today')render(false)}}catch(e){MAILC.err=[{source:'server',message:e.message}]}
}
function mailSection(){
  if(!syncOn()||!SYNC.mailOn)return'';
  const it=(MAILC.items||[]).slice(0,6);
  const rows=it.map(m=>`<li class="row mailrow"><span class="ico ${m.source==='gmail'?'k-gmail':'k-outlook'}">${ic('mail')}</span><a class="rowbtn" href="${esc(httpsOnly(m.link))}" target="_blank" rel="noopener noreferrer"><span class="rt">${esc(m.subject||'(no subject)')}</span><span class="rs">${esc((m.from||'').replace(/<.*>/,'').trim())} · ${esc(m.source==='gmail'?'Gmail':'Outlook')} · ${esc(relTime(m.date))}</span></a><button class="link" data-mailjob="${esc(m.id)}" aria-label="Add as job application">${ic('work')}</button><button class="link" data-mailtask="${esc(m.id)}" aria-label="Make a task">${ic('task')}</button></li>`).join('');
  return section('Unread <em>mail</em>',it.length?`<ul class="list card-s">${rows}</ul>`:emptyBox(MAILC.at?'Inbox zero. Nice.':'Checking your inbox…'),`<span class="cap num">${(MAILC.items||[]).length} unread</span>`);
}
const relTime=s=>{const t=new Date(s).getTime();if(!t)return'';const m=(Date.now()-t)/6e4;return m<60?`${Math.max(1,Math.round(m))}m`:m<1440?`${Math.round(m/60)}h`:fmtDate(iso(new Date(t)))};

/* health: Fitbit (Google Health API) + Apple Health (MacroFactor etc.) through your server */
const HC=cacheRead('ishiros.cache.health',{days:[],at:0});
const hday=d=>(HC.days||[]).find(x=>x.date===d)||null;
async function loadHealth(force){
  if(!syncOn()||!SYNC.healthOn)return;
  if(!force&&Date.now()-(HC.at||0)<4*6e4)return;
  if(HC.busy)return;HC.busy=true;setTimeout(()=>{HC.busy=false},20000);
  try{const r=await api('/health?days=30'+(force?'&fresh=1':''));HC.busy=false;HC.days=r.days||[];HC.err=r.errors||[];HC.sources=r.sources||{};HC.hr=r.latestHr||null;HC.at=Date.now();cacheWrite('ishiros.cache.health',HC);
    importHealth();DATA_VER++;if(['today','health'].includes(state.tab))render(false)}catch(e){HC.busy=false;HC.err=[{source:'server',message:e.message}];DATA_VER++;if(['today','health'].includes(state.tab))render(false)}
}
/* weigh-ins from Apple Health fill days you didn't weigh in by hand; MacroFactor daily totals become one food entry per day (optional) */
function importHealth(){
  if(isLocked())return;
  let ch=false;
  for(const d of HC.days||[]){
    if(SYNC.whImport!==false&&num(d.weightLb)>0&&!of('weight').some(e=>e.date===d.date&&!e.src)){
      const ex=of('weight').find(e=>e.date===d.date&&e.src==='health');const v=+num(d.weightLb).toFixed(1);
      if(!ex){db.entries.push({id:uid(),type:'weight',src:'health',value:v,date:d.date,created:Date.now()});ch=true}else if(num(ex.value)!==v){ex.value=v;ch=true}}
    if(SYNC.mfImport&&num(d.kcal)>0){
      const ex=of('food').find(e=>e.date===d.date&&e.src==='mf');const o={kcal:Math.round(num(d.kcal)),protein:+num(d.protein).toFixed(1),fat:+num(d.fat).toFixed(1),carbs:+num(d.carbs).toFixed(1)};
      if(!ex){db.entries.push({id:uid(),type:'food',src:'mf',title:'MacroFactor · day total',meal:'Snack',date:d.date,created:Date.now(),...o});ch=true}
      else if(ex.kcal!==o.kcal||ex.protein!==o.protein){Object.assign(ex,o);ch=true}}
  }
  if(ch)save();
}

/* widget summary for the Scriptable home-screen widget */
let widgetAt=0;
function nextUp(){const nowM=new Date().getHours()*60+new Date().getMinutes();
  for(const[d,lbl]of[[today(),'Today'],[addDays(1),'Tomorrow']]){const it=dayItems(d).find(e=>{const t=(e.type==='class'||e.type==='ext')?e.start:e.time;if(!t)return false;return d!==today()||toMin(t)>=nowM});
    if(it){const t=(it.type==='class'||it.type==='ext')?it.start:it.time;return{title:it.title,time:fmtT(t),day:lbl,place:it.place||''}}}return null}
function widgetSummary(){
  const td=today(),food=of('food').filter(e=>e.date===td),k=sumKcal(food),g=db.settings,h=hday(td);
  const due=of('task').filter(e=>!e.done&&e.due&&dayDiff(e.due)<=0).length+of('reminder').filter(e=>!e.done&&e.due&&dayDiff(e.due)<=0).length;
  const ws=weights(),tr=trendSeries(ws),last=tr[tr.length-1];
  const nx=nextUp(),nowM=new Date().getHours()*60+new Date().getMinutes(),evs=dayItems(td).filter(e=>{const t=(e.type==='class'||e.type==='ext')?e.start:e.time;return t&&toMin(t)>=nowM}).slice(0,4).map(e=>({title:e.title,time:(e.type==='class'||e.type==='ext')?e.start:e.time}));
  const urg=db.entries.filter(e=>(e.type==='task'||e.type==='reminder')&&!e.done&&+e.urg>=2).sort((a,b)=>(+b.urg-+a.urg)||String(a.due||'9').localeCompare(String(b.due||'9')))[0];
  return{busCfg:typeof busCfg==='function'?busCfg():undefined,urgent:urg?{title:urg.title,level:+urg.urg,due:urg.due||''}:null,name:firstName(),kcal:Math.round(k),kcalGoal:g.kcal,kcalLeft:Math.round(g.kcal-k),protein:Math.round(sumProt(food)),proteinGoal:g.protein,proteinTarget:g.protein,due,next:nx,nextEvent:nx?{title:nx.title,time:nx.day==='Today'?(evs[0]?evs[0].time:nx.time):nx.day+' '+nx.time}:null,events:evs,steps:h&&h.steps?Math.round(num(h.steps)):null,sleepMin:h&&h.sleepMin?Math.round(num(h.sleepMin)):null,weightTrend:last?+last.t.toFixed(1):null,updated:Date.now()};
}
async function pushWidget(force){
  if(!syncOn()||!SYNC.widgetOn||LOCKED_BLOB&&!LOCK.key)return;
  if(!force&&Date.now()-widgetAt<10*6e4)return;widgetAt=Date.now();
  try{await api('/widget',{method:'PUT',body:JSON.stringify({summary:widgetSummary()})})}catch(e){}
}

/* everything that should follow a change to your data */
function afterSave(){if(isLocked())return;try{stampSync()}catch(e){}queueSync();queueSchedule();if(meta.snapDay!==today())setTimeout(dailySnap,1500);if(Date.now()-widgetAt>10*6e4)setTimeout(()=>pushWidget(false),5000)}
function syncOnHide(){if(isLocked())return;pushWidget(true);pushSchedule(false)}
/* passcode hooks (called from the lock code) */
function onLockOn(){for(const k of CACHE_KEYS){try{localStorage.removeItem(k)}catch(e){}}
  let b=null;try{b=localStorage.getItem('ishiros.brief')}catch(e){}if(b!=null){(db._loc=db._loc||{})['ishiros.brief']=b;try{localStorage.removeItem('ishiros.brief')}catch(e){}save()}}
function onLockWipe(){CALC.ev=[];CALC.at=0;CALC.err=[];MAILC.items=[];MAILC.at=0;HC.days=[];HC.at=0;HC.hr=null;HC.sources={};for(const k of CACHE_KEYS){try{localStorage.removeItem(k)}catch(e){}}}
function onUnlock(){if(location.hash)setTimeout(()=>handleHash(),300);
  if(syncOn())setTimeout(()=>{refreshStatus();loadExt(true);loadMail(true);loadHealth(true);cloudBackup(false);pushSchedule(false)},300)}
let lastWake=Date.now();
function onWake(){
  if(Date.now()-lastWake>5*6e4){DATA_VER++;if(!$('#lock'))render(false)}
  lastWake=Date.now();dailySnap();adaptCheck();
  if(syncOn()&&!$('#lock')){loadExt();loadMail();loadHealth();cloudBackup(false);pushSchedule(false)}
}
addEventListener('pagehide',()=>{flushNow();syncOnHide()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){flushNow();syncOnHide()}else onWake()});
setInterval(()=>{if(!document.hidden)onWake()},10*6e4);

/* ---------- weight: trend line (exponential moving average) + real weekly rate ---------- */
function dailyWeights(ws){const m=new Map();for(const e of ws){const a=m.get(e.date)||[];a.push(num(e.value));m.set(e.date,a)}return[...m].sort((a,b)=>a[0].localeCompare(b[0])).map(([date,a])=>({date,value:a.reduce((s,v)=>s+v,0)/a.length}))}
/* trend_t = trend_(t-1) + α·(scale_t − trend_(t-1)),  α = 1 − 0.9^(days since last weigh-in)  → each day moves 10% toward the scale */
function trendSeries(ws){let t=null,prev=null;return dailyWeights(ws).map(e=>{const v=e.value,d=new Date(e.date+'T00:00').getTime();if(t===null)t=v;else{const dd=Math.max(1,Math.round((d-prev)/864e5));t=t+(1-Math.pow(.9,dd))*(v-t)}prev=d;return{date:e.date,v,t}})}
/* weekly rate = least-squares slope of the trend over the last 21 days × 7 */
function trendRate(tr){const cut=new Date(addDays(-21)+'T00:00').getTime(),p=tr.map(x=>({x:new Date(x.date+'T00:00').getTime()/864e5,y:x.t})).filter(q=>q.x*864e5>=cut);
  if(p.length<3||p[p.length-1].x-p[0].x<5)return null;const n=p.length,mx=p.reduce((s,q)=>s+q.x,0)/n,my=p.reduce((s,q)=>s+q.y,0)/n;
  const sxx=p.reduce((s,q)=>s+(q.x-mx)**2,0);return sxx?p.reduce((s,q)=>s+(q.x-mx)*(q.y-my),0)/sxx*7:null}
function weightDelta(ws){const r=trendRate(trendSeries(ws));if(r!==null)return r;const last=ws[ws.length-1],ref=[...ws].reverse().find(e=>e.date<=addDays(-7));return last&&ref?num(last.value)-num(ref.value):null}
function chart(ws,W=320,H=140){
  const tr=trendSeries(ws).slice(-45);
  if(tr.length<2)return`<p class="hint" style="margin-top:12px">Log two weigh-ins to see your trend.</p>`;
  const L=6,R=6,T=14,B=20,ts=tr.map(e=>new Date(e.date+'T00:00').getTime());
  const goal=db.settings.goalWeight===''?null:num(db.settings.goalWeight);
  const all=[...tr.map(e=>e.v),...tr.map(e=>e.t),...(goal&&Math.abs(goal-tr[tr.length-1].t)<15?[goal]:[])];
  let mn=Math.min(...all),mx=Math.max(...all);if(mx-mn<1){mn-=.5;mx+=.5}
  const t0=ts[0],t1=ts[ts.length-1],x=t=>L+(t1===t0?0:(t-t0)/(t1-t0))*(W-L-R),y=v=>T+(mx-v)/(mx-mn)*(H-T-B);
  const pts=tr.map((e,i)=>`${x(ts[i]).toFixed(1)},${y(e.t).toFixed(1)}`),ex=x(t1),ey=y(tr[tr.length-1].t);
  const grid=[0,.5,1].map(f=>{const yy=(T+f*(H-T-B)).toFixed(1);return`<line x1="${L}" x2="${W-R}" y1="${yy}" y2="${yy}" stroke="var(--line)" stroke-dasharray="2 5"/>`}).join('');
  const gl=goal&&goal>=mn&&goal<=mx?`<line x1="${L}" x2="${W-R}" y1="${y(goal).toFixed(1)}" y2="${y(goal).toFixed(1)}" stroke="var(--good)" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${W-R}" y="${(y(goal)-5).toFixed(1)}" text-anchor="end" font-size="10" font-family="Space Mono, monospace" fill="var(--good)">GOAL ${goal}</text>`:'';
  return`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Trend weight from ${tr[0].t.toFixed(1)} to ${tr[tr.length-1].t.toFixed(1)} lb, scale weights shown as dots">
    <defs><linearGradient id="wg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".24"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
    ${grid}${gl}
    <path d="M${x(t0)},${H-B} L${pts.join(' L')} L${ex},${H-B} Z" fill="url(#wg)"/>
    ${tr.map((e,i)=>`<circle cx="${x(ts[i]).toFixed(1)}" cy="${y(e.v).toFixed(1)}" r="2.6" fill="var(--muted)" opacity=".75"/>`).join('')}
    <polyline class="line" points="${pts.join(' ')}" fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${ex}" cy="${ey}" r="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="3"/>
    <text x="${L}" y="${H-4}" font-size="10" font-family="Space Mono, monospace" fill="var(--muted)">${esc(fmtDate(tr[0].date).toUpperCase())}</text>
    <text x="${W-R}" y="${H-4}" text-anchor="end" font-size="10" font-family="Space Mono, monospace" fill="var(--muted)">${esc(fmtDate(tr[tr.length-1].date).toUpperCase())}</text></svg>`;
}
function weightCard(){
  const ws=weights(),tr=trendSeries(ws),last=tr[tr.length-1],rate=trendRate(tr);
  const g=db.settings.goalWeight,eta=last&&g!==''&&rate&&Math.sign(num(g)-last.t)===Math.sign(rate)&&Math.abs(rate)>.05?Math.ceil(Math.abs(num(g)-last.t)/Math.abs(rate)):null;
  return`<section class="wcard card-s">
    <div class="wtop"><div><div class="cap">Trend weight</div><div class="wnum num">${last?last.t.toFixed(1):'—'}<small>LB</small></div>
      <div class="goal">${last?`Scale ${last.v.toFixed(1)} lb on ${esc(fmtDate(last.date))}`:'No weigh-ins yet'}${g!==''&&last?` · goal ${esc(g)}${eta?`, about ${eta} wk at this rate`:''}`:''}</div></div>${rate===null?'':deltaPill(rate)}</div>
    ${chart(ws)}
    <p class="small" style="margin:6px 0 0">Line = trend (each day moves 10% toward the scale, so water swings don’t mislead you). Dots = scale readings. Rate = trend slope over 21 days.</p>
  </section>`;
}

/* ---------- workouts: templates, sets × reps × weight, progress per exercise ---------- */
const tpls=()=>(db.templates=db.templates||[]);
const e1rm=(w,r)=>num(w)*(1+num(r)/30); /* Epley estimate of a one-rep max */
/* built once per data change, not once per row (the exercise picker asked for it ~90 times per keystroke) */
let EXH={v:-1,a:null,n:-1,m:null};
function exHistory(){
  if(EXH.m&&EXH.v===DATA_VER&&EXH.a===db.entries&&EXH.n===db.entries.length)return EXH.m;
  const m=exHistoryBuild();EXH={v:DATA_VER,a:db.entries,n:db.entries.length,m};return m}
function exHistoryBuild(){
  const m={};
  for(const e of of('workout').filter(x=>x.ex&&x.date).sort((a,b)=>a.date.localeCompare(b.date)))for(const x of e.ex){
    const sets=(x.sets||[]).filter(s=>num(s.r)>0);if(!sets.length)continue;
    const best=sets.reduce((b,s)=>e1rm(s.w,s.r)>e1rm(b.w,b.r)?s:b,sets[0]),vol=sets.reduce((t,s)=>t+num(s.r)*num(s.w),0);
    const k=x.name.trim().toLowerCase();(m[k]=m[k]||{name:x.name.trim(),pts:[]}).pts.push({date:e.date,id:e.id,best,est:e1rm(best.w,best.r),vol,sets})}
  return m;
}
const lastSets=name=>{const h=exHistory()[name.trim().toLowerCase()];return h?h.pts[h.pts.length-1].sets:null};
let WK=null;
function openWorkoutStart(){
  const t=tpls();
  openSheet(`${sheetHead('Start a <em>workout</em>')}
    <button class="navrow" data-wkstart="">${tile('workout')}<span class="t">Empty workout<small>Add exercises as you go</small></span>${ic('chev','i chev')}</button>
    ${t.length?`<div class="set-grp">Your templates</div>${t.map(x=>`<div class="tplrow"><button class="navrow" data-wkstart="${esc(x.id)}" style="flex:1">${tile('workout')}<span class="t">${esc(x.name)}<small>${esc(x.ex.map(e=>e.name).join(' · ')||'No exercises yet')}</small></span>${ic('chev','i chev')}</button><button class="ib sm" data-tpledit="${esc(x.id)}" aria-label="Edit ${esc(x.name)}">${ic('edit')}</button></div>`).join('')}`:''}
    <div class="sh-actions"><button class="secondary" data-tpledit="new" style="flex:1">${ic('plus')}New template</button><button class="secondary" data-add-simple="workout" style="flex:1">Quick log</button></div>
    <p class="small">Templates fill in your last weights for each exercise so you can beat them.</p>`);
}
function startWorkout(tplId,entryId){
  const e=entryId?find(entryId):null,t=tplId?tpls().find(x=>x.id===tplId):null;
  if(e)WK={mode:'log',id:e.id,title:e.title||'Workout',date:e.date||today(),minutes:e.minutes||'',notes:e.notes||'',ex:JSON.parse(JSON.stringify(e.ex||[]))};
  else WK={mode:'log',id:null,title:t?t.name:'Workout',date:today(),minutes:'',notes:'',started:Date.now(),
    ex:(t?t.ex:[]).map(x=>{const ls=lastSets(x.name);return{name:x.name,sets:Array.from({length:Math.max(1,num(x.sets)||3)},(_,i)=>({r:x.reps||'',w:ls&&ls[Math.min(i,ls.length-1)]?ls[Math.min(i,ls.length-1)].w:(x.weight||''),done:false}))}})};
  showWK();
}
function editTemplate(id){
  const t=id==='new'?null:tpls().find(x=>x.id===id);
  WK={mode:'tpl',id:t?t.id:null,title:t?t.name:'',ex:t?t.ex.map(x=>({name:x.name,sets:[{r:x.reps||'',w:x.weight||''}],n:x.sets||3})):[]};
  showWK();
}
function wkHTML(){
  const tpl=WK.mode==='tpl',names=Object.values(exHistory()).map(h=>h.name);
  const exs=WK.ex.map((x,i)=>{
    const h=exHistory()[x.name.trim().toLowerCase()],best=h?Math.max(...h.pts.map(p=>p.est)):0;
    const rows=tpl?`<div class="wkset tplset"><label>Sets<input type="number" inputmode="numeric" data-wkf="${i}.n" value="${esc(x.n||3)}"></label><label>Reps<input type="number" inputmode="numeric" data-wkf="${i}.0.r" value="${esc(x.sets[0].r)}"></label><label>lb<input type="number" inputmode="decimal" step="any" data-wkf="${i}.0.w" value="${esc(x.sets[0].w)}"></label></div>`
      :x.sets.map((s,j)=>`<div class="wkset${s.done?' done':''}"><span class="sn">${j+1}</span><label>Reps<input type="number" inputmode="numeric" data-wkf="${i}.${j}.r" value="${esc(s.r)}"></label><label>lb<input type="number" inputmode="decimal" step="any" data-wkf="${i}.${j}.w" value="${esc(s.w)}"></label><button class="tick" data-wkdone="${i}.${j}" aria-pressed="${!!s.done}" aria-label="Set ${j+1} done">${ic('check')}</button></div>`).join('')
        +`<div class="wkfoot"><button class="link" data-wkaddset="${i}">${ic('plus')}Set</button>${x.sets.length>1?`<button class="link" data-wkdelset="${i}">Remove last</button>`:''}${best?`<span class="cap">Best e1RM ${Math.round(best)}</span>`:''}</div>`;
    return`<div class="wkex card-s"><div class="wkh"><input class="wkname" data-wkf="${i}.name" value="${esc(x.name)}" placeholder="Exercise" list="exNames"><button class="x" data-wkrm="${i}" aria-label="Remove exercise">${ic('close')}</button></div>${rows}</div>`}).join('');
  return`${sheetHead(tpl?(WK.id?'Edit <em>template</em>':'New <em>template</em>'):(WK.id?'Edit <em>workout</em>':'<em>Workout</em>'))}
    <div class="fl"><div class="fl-body" id="wkBody">
    <label class="fld" for="wkTitle"><span>${tpl?'Template name':'Name'}</span><input id="wkTitle" value="${esc(WK.title)}" placeholder="${tpl?'e.g. Push day':'Workout'}"></label>
    ${tpl?'':`<div class="qa" style="grid-template-columns:repeat(2,minmax(0,1fr))"><label class="fld" for="wkDate"><span>Date</span><input id="wkDate" type="date" value="${esc(WK.date)}"></label><label class="fld" for="wkMin"><span>Minutes</span><input id="wkMin" type="number" inputmode="numeric" value="${esc(WK.minutes)}" placeholder="${WK.started?'auto':''}"></label></div>`}
    ${exs||'<p class="hint">Add your first exercise below.</p>'}
    <datalist id="exNames">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>
    <div class="sh-actions" style="margin-top:6px"><button class="secondary" id="wkAddEx" style="flex:1">${ic('plus')}Add exercise</button></div>
    ${tpl?'':`<label class="fld" for="wkNotes" style="margin-top:12px"><span>Notes</span><textarea id="wkNotes" rows="2">${esc(WK.notes)}</textarea></label>`}
    </div><div class="fl-bottom">${tpl?(WK.id?'<button class="danger" id="tplDel">Delete</button>':'<span style="flex:1"></span>'):`<button class="secondary" id="wkAsTpl">Save as template</button>`}<button class="primary" id="wkSave" style="flex:1">${tpl?'Save template':'Finish'}</button></div></div>`;
}
/* ===================== exercise library (free-exercise-db, public domain, 880+ exercises) ===================== */
let EXDB=null,EXP={q:'',m:'',eq:''};
const EXIMG='https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';
function loadExDB(){if(EXDB)return Promise.resolve(EXDB);return fetch('exercises.json').then(r=>r.json()).then(a=>(EXDB=a.map(r=>({name:r[0],cat:r[1],eq:r[2],pm:r[3],sm:r[4],lvl:r[5],mech:r[6],how:r[7],img:r[8]}))))}
const EXGROUPS=[['','All'],['chest','Chest'],['back','Back'],['shoulders','Shoulders'],['arms','Arms'],['legs','Legs'],['core','Core'],['cardio','Cardio'],['stretch','Stretch']];
const EXEQ=[['','Any'],['barbell','Barbell'],['dumbbell','Dumbbell'],['machine','Machine'],['cable','Cable'],['body only','Bodyweight'],['kettlebells','Kettlebell'],['bands','Bands']];
const EXPOP=['Barbell Bench Press - Medium Grip','Barbell Squat','Barbell Deadlift','Romanian Deadlift','Pullups','Wide-Grip Lat Pulldown','Seated Cable Rows','Bent Over Barbell Row','Dumbbell Bench Press','Incline Dumbbell Press','Standing Military Press','Side Lateral Raise','Leg Press','Lying Leg Curls','Leg Extensions','Barbell Hip Thrust','Barbell Curl','Hammer Curls','Triceps Pushdown - Rope Attachment','Dips - Triceps Version','Face Pull','Cable Crossover','Bulgarian Split Squat','Plank','Hanging Leg Raise','Pushups'];
function exGroupOf(x){const m=(x.pm||'').split(',');
  if(x.cat==='cardio')return'cardio';if(x.cat==='stretching')return'stretch';
  if(m.includes('chest'))return'chest';if(m.some(v=>['lats','middle back','lower back','traps'].includes(v)))return'back';if(m.includes('shoulders')||m.includes('neck'))return'shoulders';
  if(m.some(v=>['biceps','triceps','forearms'].includes(v)))return'arms';if(m.some(v=>['quadriceps','hamstrings','glutes','calves','adductors','abductors'].includes(v)))return'legs';if(m.includes('abdominals'))return'core';return''}
const cap1=s=>(s||'').replace(/\b\w/g,c=>c.toUpperCase());
function openExPicker(){
  const body=$('#sheetBody');if(!body)return;
  body.innerHTML=`<div class="sh-h"><div class="lhs"><button class="back" id="exBack">${ic('chev','i chev')}Back</button></div><button type="button" class="x" data-close aria-label="Close">${ic('close')}</button></div>
    <h3 style="margin:-6px 0 12px">Add <em>exercise</em></h3>
    <div class="exsearch">${ic('search')}<input id="exQ" type="search" placeholder="Search 880+ exercises" autocomplete="off" value="${esc(EXP.q)}"></div>
    <div class="exchips" id="exM">${EXGROUPS.map(([k,l])=>`<button class="chip" data-exm="${k}" aria-pressed="${EXP.m===k}">${l}</button>`).join('')}</div>
    <div class="exchips" id="exE">${EXEQ.map(([k,l])=>`<button class="chip sm" data-exe="${k}" aria-pressed="${EXP.eq===k}">${l}</button>`).join('')}</div>
    <div id="exList"><p class="hint">Loading exercises…</p></div>`;
  anim(body,{x:[28,0],opacity:[.001,1]},{duration:.32});
  loadExDB().then(paintExList).catch(()=>{const l=$('#exList');if(l)l.innerHTML='<p class="hint">Couldn’t load the exercise library. You can still type a name.</p>'});
}
function paintExList(){
  const l=$('#exList');if(!l||!EXDB)return;const q=EXP.q.trim().toLowerCase(),toks=q.split(/\s+/).filter(Boolean);
  const hist=exHistory(),mine=Object.values(hist).map(h=>h.name);
  let res=EXDB.filter(x=>(!EXP.m||exGroupOf(x)===EXP.m)&&(!EXP.eq||x.eq===EXP.eq)&&toks.every(t=>(x.name+' '+x.pm+' '+x.eq).toLowerCase().includes(t)));
  const score=x=>{const n=x.name.toLowerCase();return(hist[n]?-3:0)+(EXPOP.includes(x.name)?-2:0)+(q&&n.startsWith(q)?-1:0)};
  res.sort((a,b)=>score(a)-score(b)||a.name.localeCompare(b.name));
  const custom=q&&!EXDB.some(x=>x.name.toLowerCase()===q)?`<button class="trow exrow" data-expick="${esc(EXP.q.trim())}"><span class="exi">${ic('plus')}</span><span class="exm"><b>Add “${esc(EXP.q.trim())}”</b><small>Your own exercise</small></span></button>`:'';
  const myOnly=!q&&!EXP.m&&!EXP.eq&&mine.length?`<div class="cap" style="margin:14px 0 6px">Your exercises</div>${mine.slice(0,12).map(n=>{const x=EXDB.find(e=>e.name.toLowerCase()===n.toLowerCase());return exRow(n,x,true)}).join('')}<div class="cap" style="margin:16px 0 6px">Popular</div>`:(!q&&!EXP.m&&!EXP.eq?'<div class="cap" style="margin:14px 0 6px">Popular</div>':`<div class="cap" style="margin:14px 0 6px">${res.length} exercise${res.length===1?'':'s'}</div>`);
  const shown=(!q&&!EXP.m&&!EXP.eq?res.filter(x=>EXPOP.includes(x.name)&&!mine.some(n=>n.toLowerCase()===x.name.toLowerCase())):res).slice(0,80);
  l.innerHTML=custom+myOnly+shown.map(x=>exRow(x.name,x)).join('')+(res.length>80&&(q||EXP.m||EXP.eq)?`<p class="hint">Showing 80 of ${res.length}. Narrow it down with a search.</p>`:'')+'<p class="small" style="margin-top:14px">Exercise library: free-exercise-db (public domain).</p>';
}
function exRow(name,x,mine){const g=x?exGroupOf(x):'';const ls=lastSets(name);
  return`<div class="trow exrow"><button class="exadd" data-expick="${esc(name)}"><span class="exi k-${g||'other'}">${esc((EXGROUPS.find(e=>e[0]===g)||['','•'])[1].slice(0,2))}</span><span class="exm"><b>${esc(name)}</b><small>${esc([x?cap1(x.pm.split(',')[0]):'',x?cap1(x.eq):'',ls?`last ${ls.map(s=>`${s.r}×${s.w||0}`).slice(0,3).join(', ')}`:''].filter(Boolean).join(' · '))}</small></span></button>${x?`<button class="exinfo" data-exinfo="${esc(name)}" aria-label="How to do ${esc(name)}">i</button>`:''}</div>`}
function openExInfo(name){
  const x=(EXDB||[]).find(e=>e.name===name);if(!x)return;
  const body=$('#sheetBody');body.innerHTML=`<div class="sh-h"><div class="lhs"><button class="back" id="exBack2">${ic('chev','i chev')}Back</button></div><button type="button" class="x" data-close aria-label="Close">${ic('close')}</button></div>
    <h3 style="margin:-6px 0 6px">${esc(x.name)}</h3><p class="small" style="margin:0 0 12px">${esc([cap1(x.pm),x.sm?`also ${x.sm}`:'',cap1(x.eq),cap1(x.lvl)].filter(Boolean).join(' · '))}</p>
    ${x.img?`<div class="eximg"><img src="${EXIMG+esc(x.img)}" alt="${esc(x.name)}" loading="lazy" data-imgfail="box"><img src="${EXIMG+esc(x.img.replace('/0.jpg','/1.jpg'))}" alt="" loading="lazy" data-imgfail="self"></div>`:''}
    <ol class="exhow">${x.how.split('\n').map(t=>t.trim()).filter(Boolean).map(t=>`<li>${esc(t)}</li>`).join('')}</ol>
    <div class="sh-actions"><button class="primary" data-expick="${esc(x.name)}" style="flex:1">${ic('plus')}Add to workout</button></div>`;
  anim(body,{x:[28,0],opacity:[.001,1]},{duration:.32});
}
document.addEventListener('click',e=>{
  const b=e.target.closest('#exBack,#exBack2,[data-exm],[data-exe],[data-expick],[data-exinfo]');if(!b||!$('#sheetBody').contains(b))return;
  e.stopImmediatePropagation();e.preventDefault();const d=b.dataset;
  if(b.id==='exBack'){NAV_DIR=-1;wkRefresh();return}
  if(b.id==='exBack2'){openExPicker();return}
  if(d.exm!==undefined){EXP.m=d.exm;$$('#exM .chip').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));paintExList();return}
  if(d.exe!==undefined){EXP.eq=d.exe;$$('#exE .chip').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));paintExList();return}
  if(d.exinfo){openExInfo(d.exinfo);return}
  if(d.expick){const name=d.expick,ls=lastSets(name);WK.ex.push({name,sets:ls?ls.map(s=>({r:s.r,w:s.w,done:false})):[{r:'',w:'',done:false},{r:'',w:'',done:false},{r:'',w:'',done:false}],n:ls?ls.length:3});EXP.q='';wkRefresh();setTimeout(()=>{const b2=$('#wkBody');if(b2)b2.scrollTop=b2.scrollHeight},40);toast(`${name} added`);return}
},true);
document.addEventListener('input',e=>{if(e.target.id!=='exQ')return;EXP.q=e.target.value;clearTimeout(EXP.t);EXP.t=setTimeout(paintExList,120)});
function showWK(){FORCE_MODE='m-bottom tall';const open=!wrap.hidden&&wrap.classList.contains('open');if(open)NAV_DIR=1;openSheet(wkHTML())}
function wkRefresh(){const b=$('#wkBody'),st=b?b.scrollTop:0;$('#sheetBody').innerHTML=wkHTML();const nb=$('#wkBody');if(nb)nb.scrollTop=st}
function wkCommitInputs(){const t=$('#wkTitle');if(t)WK.title=t.value;const d=$('#wkDate');if(d)WK.date=d.value;const m=$('#wkMin');if(m)WK.minutes=m.value;const n=$('#wkNotes');if(n)WK.notes=n.value}
function saveWK(asTpl){
  wkCommitInputs();
  const ex=WK.ex.map(x=>({...x,name:x.name.trim()})).filter(x=>x.name);
  if(WK.mode==='tpl'||asTpl){
    const name=(WK.title||'').trim();if(!name){toast('Name the template');return}
    const t={id:WK.mode==='tpl'&&WK.id?WK.id:uid(),name,ex:ex.map(x=>({name:x.name,sets:WK.mode==='tpl'?num(x.n)||3:x.sets.length,reps:x.sets[0]?x.sets[0].r:'',weight:x.sets[0]?x.sets[0].w:''}))};
    const i=tpls().findIndex(x=>x.id===t.id);if(i>=0)tpls()[i]=t;else tpls().push(t);save();toast(asTpl?'Saved as a template':'Template saved');if(!asTpl){NAV_DIR=-1;openWorkoutStart()}return}
  if(!ex.length&&!WK.minutes){toast('Add an exercise or minutes');return}
  const mins=num(WK.minutes)||(WK.started?Math.max(1,Math.round((Date.now()-WK.started)/6e4)):'');
  const o={title:(WK.title||'Workout').trim(),date:WK.date||today(),minutes:mins,notes:(WK.notes||'').trim(),ex:ex.map(x=>({name:x.name,sets:x.sets.filter(s=>num(s.r)>0||num(s.w)>0).map(s=>({r:num(s.r),w:num(s.w)}))}))};
  const prs=[];const hist=exHistory();
  for(const x of o.ex){const h=hist[x.name.toLowerCase()],prev=h?Math.max(...h.pts.filter(p=>p.id!==WK.id).map(p=>p.est),0):0;const b=Math.max(0,...x.sets.map(s=>e1rm(s.w,s.r)));if(prev&&b>prev+.01)prs.push(x.name)}
  if(WK.id){Object.assign(find(WK.id),o)}else db.entries.push({id:uid(),type:'workout',created:Date.now(),...o});
  save();closeSheet();render(false);tick();toast(prs.length?`New best: ${prs.slice(0,2).join(', ')}`:'Workout saved');WK=null;
}
/* broken exercise pictures remove themselves (a listener instead of inline onerror="", which the security policy should not need to allow) */
document.addEventListener('error',e=>{const t=e.target;if(!t||t.tagName!=='IMG'||!t.dataset||!t.dataset.imgfail)return;if(t.dataset.imgfail==='box'&&t.parentNode)t.parentNode.remove();else t.remove()},true);
function openWorkoutDetail(e){
  const vol=e.ex.reduce((t,x)=>t+x.sets.reduce((s,y)=>s+num(y.r)*num(y.w),0),0);
  openSheet(`<div class="sh-h"><div class="lhs"><span class="cap">Workout · ${esc(fmtLong(e.date))}</span></div><button type="button" class="x" data-close aria-label="Close">${ic('close')}</button></div>
    <div class="dhead">${tile('workout')}<div style="min-width:0"><h3>${esc(e.title||'Workout')}</h3><div class="rs" style="margin-top:4px">${e.minutes?`${e.minutes} min · `:''}${e.ex.length} exercise${e.ex.length===1?'':'s'} · ${fmtN(vol)} lb volume</div></div></div>
    ${e.ex.map(x=>`<div class="wkex card-s"><button class="wkh link" data-exprog="${esc(x.name)}" style="justify-content:space-between;width:100%"><b>${esc(x.name)}</b>${ic('chev','i chev r')}</button>${x.sets.map((s,j)=>`<div class="wkline"><span class="sn">${j+1}</span><span class="num">${s.r} × ${s.w||0} lb</span><span class="cap">e1RM ${Math.round(e1rm(s.w,s.r))}</span></div>`).join('')}</div>`).join('')}
    ${e.notes?`<div class="notes">${esc(e.notes)}</div>`:''}
    <div class="sh-actions"><button class="secondary" data-wkedit="${esc(e.id)}">${ic('edit')}Edit</button><button class="primary" data-wkagain="${esc(e.id)}">Do it again</button></div>`);
}
function openExProgress(name){
  const h=exHistory()[name.trim().toLowerCase()];if(!h){toast('No sets logged for this exercise yet');return}
  const p=h.pts.slice(-30),W=320,H=140,L=8,R=8,T=14,B=20,vs=p.map(x=>x.est);let mn=Math.min(...vs),mx=Math.max(...vs);if(mx-mn<5){mn-=2.5;mx+=2.5}
  const ts=p.map(x=>new Date(x.date+'T00:00').getTime()),t0=ts[0],t1=ts[ts.length-1],X=t=>L+(t1===t0?.5:(t-t0)/(t1-t0))*(W-L-R),Y=v=>T+(mx-v)/(mx-mn)*(H-T-B);
  const pts=p.map((x,i)=>`${X(ts[i]).toFixed(1)},${Y(x.est).toFixed(1)}`).join(' ');
  const best=p.reduce((b,x)=>x.est>b.est?x:b,p[0]);
  NAV_DIR=1;openSheet(`${sheetHead(esc(h.name),'')}
    <div class="pstats"><div><span class="cap">Best e1RM</span><b class="num">${Math.round(best.est)}</b></div><div><span class="cap">Top set</span><b class="num" style="font-size:16px">${best.best.r}×${best.best.w}</b></div><div><span class="cap">Sessions</span><b class="num">${h.pts.length}</b></div></div>
    ${p.length>1?`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Estimated one-rep max over time"><polyline class="line" points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>${p.map((x,i)=>`<circle cx="${X(ts[i]).toFixed(1)}" cy="${Y(x.est).toFixed(1)}" r="3.4" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>`).join('')}<text x="${L}" y="${H-4}" font-size="10" font-family="Space Mono, monospace" fill="var(--muted)">${esc(fmtDate(p[0].date).toUpperCase())}</text><text x="${W-R}" y="${H-4}" text-anchor="end" font-size="10" font-family="Space Mono, monospace" fill="var(--muted)">${esc(fmtDate(p[p.length-1].date).toUpperCase())}</text></svg>`:'<p class="hint">Log this exercise again to see a progress line.</p>'}
    <p class="small">e1RM = weight × (1 + reps ÷ 30), the Epley estimate of your one-rep max. It lets sets with different reps be compared.</p>
    <div class="cap" style="margin:14px 0 6px">History</div>
    ${[...h.pts].reverse().slice(0,12).map(x=>`<div class="wkline"><span class="cap" style="width:64px">${esc(fmtDate(x.date))}</span><span class="num" style="flex:1">${x.sets.map(s=>`${s.r}×${s.w}`).join('  ')}</span><span class="cap">${Math.round(x.est)}</span></div>`).join('')}`);
}
function exerciseSection(){
  const h=Object.values(exHistory()).sort((a,b)=>b.pts[b.pts.length-1].date.localeCompare(a.pts[a.pts.length-1].date));
  if(!h.length)return'';
  return section('Your <em>lifts</em>',`<ul class="list card-s">${h.slice(0,12).map(x=>{const l=x.pts[x.pts.length-1],f=x.pts[0],d=l.est-f.est;
    return`<li class="row"><span class="ico k-workout">${ic('workout')}</span><button class="rowbtn" data-exprog="${esc(x.name)}"><span class="rt">${esc(x.name)}</span><span class="rs">Last ${l.best.r}×${l.best.w} lb · e1RM ${Math.round(l.est)}${x.pts.length>1?` · ${d>=0?'+':'−'}${Math.abs(Math.round(d))} since ${esc(fmtDate(f.date))}`:''}</span></button></li>`}).join('')}</ul>`);
}

/* ---------- weekly review ---------- */
let RV=0;
function weekRange(off){const d=weekDays(shiftDays(today(),off*7));return d}
function openReview(off=0){
  RV=off;const days=weekRange(off),a=days[0],z=days[6],inW=d=>d&&d>=a&&d<=z,g=db.settings,td=today();
  const past=days.filter(d=>d<=td),nd=Math.max(1,past.length);
  const food=of('food').filter(e=>inW(e.date)),fd=[...new Set(food.map(e=>e.date))];
  const kcalDay=d=>sumKcal(food.filter(e=>e.date===d)),protDay=d=>sumProt(food.filter(e=>e.date===d));
  const avgK=fd.length?fd.reduce((s,d)=>s+kcalDay(d),0)/fd.length:0,avgP=fd.length?fd.reduce((s,d)=>s+protDay(d),0)/fd.length:0;
  const onTarget=fd.filter(d=>Math.abs(kcalDay(d)-g.kcal)<=g.kcal*.1).length;
  const wo=of('workout').filter(e=>inW(e.date)),mins=wo.reduce((s,e)=>s+num(e.minutes),0);
  const vol=wo.reduce((t,e)=>t+(e.ex||[]).reduce((s,x)=>s+x.sets.reduce((q,y)=>q+num(y.r)*num(y.w),0),0),0);
  const hist=exHistory(),prs=[];for(const k in hist){const p=hist[k].pts;let best=0;for(const x of p){if(inW(x.date)&&best&&x.est>best+.01)prs.push(`${hist[k].name} ${Math.round(x.est)}`);best=Math.max(best,x.est)}}
  const done=db.entries.filter(e=>(e.type==='task'||e.type==='reminder')&&e.done&&e.doneAt&&inW(iso(new Date(e.doneAt))));
  const missed=db.entries.filter(e=>(e.type==='task'||e.type==='reminder')&&!e.done&&e.due&&inW(e.due)&&e.due<td);
  const tr=trendSeries(weights()),tIn=tr.filter(x=>inW(x.date)),tw0=tIn[0],tw1=tIn[tIn.length-1];
  const hs=(HC.days||[]).filter(x=>inW(x.date)),avg=(k)=>{const v=hs.map(x=>num(x[k])).filter(Boolean);return v.length?v.reduce((s,q)=>s+q,0)/v.length:null};
  const steps=avg('steps'),sleep=avg('sleepMin');
  const bar=(v,goal)=>`<div class="mbar"><i style="width:${Math.min(100,goal?v/goal*100:0)}%"></i></div>`;
  const label=off===0?'This week':off===-1?'Last week':`${fmtDate(a)} – ${fmtDate(z)}`;
  FORCE_MODE='m-bottom tall';
  const html=`${sheetHead('Weekly <em>review</em>')}
    <div class="wk-top" style="margin-bottom:10px"><button class="wk-nav" data-rv="-1" aria-label="Previous week">${ic('chev','i chev l')}</button><b>${label}</b><button class="wk-nav" data-rv="1" aria-label="Next week" ${off>=0?'disabled':''}>${ic('chev','i chev r')}</button></div>
    <div class="fl"><div class="fl-body">
    <div class="rvcard card-s"><div class="cap">Food</div>
      <div class="rvgrid"><div><b class="num">${fd.length}/${nd}</b><span>days logged</span></div><div><b class="num">${fmtN(avgK)}</b><span>avg kcal · goal ${fmtN(g.kcal)}</span></div><div><b class="num">${fmtN(avgP)}g</b><span>avg protein · goal ${g.protein}</span></div></div>
      ${bar(avgP,g.protein)}<p class="small">${fd.length?`${onTarget} of ${fd.length} logged days within 10% of your calorie goal.`:'Nothing logged this week.'}</p></div>
    <div class="rvcard card-s"><div class="cap">Training</div>
      <div class="rvgrid"><div><b class="num">${wo.length}</b><span>sessions</span></div><div><b class="num">${fmtN(mins)}</b><span>min · goal ${g.active}</span></div><div><b class="num">${vol>=1e4?(vol/1e3).toFixed(1)+'k':fmtN(vol)}</b><span>lb lifted</span></div></div>
      ${bar(mins,g.active)}${prs.length?`<p class="small"><b>New bests:</b> ${esc(prs.slice(0,4).join(' · '))}</p>`:''}</div>
    <div class="rvcard card-s"><div class="cap">Body</div>
      <div class="rvgrid"><div><b class="num">${tw1?tw1.t.toFixed(1):'—'}</b><span>trend lb</span></div><div><b class="num">${tw0&&tw1&&tw0!==tw1?((tw1.t-tw0.t)>0?'+':'−')+Math.abs(tw1.t-tw0.t).toFixed(1):'—'}</b><span>change this week</span></div><div><b class="num">${steps?fmtN(steps):sleep?(sleep/60).toFixed(1)+'h':'—'}</b><span>${steps?'avg steps':sleep?'avg sleep':'steps (connect Fitbit)'}</span></div></div></div>
    ${(()=>{const fw=focusWeek(off),hs=habits();const hp=hs.length?Math.round(hs.reduce((t,h)=>t+past.filter(d=>hCount(h,d)>=h.target).length,0)/(hs.length*nd)*100):null;return`<div class="rvcard card-s"><div class="cap">Focus &amp; habits</div><div class="rvgrid"><div><b class="num">${(fw.total/60).toFixed(1)}h</b><span>focused · ${fw.n} sessions</span></div><div><b class="num">${fw.by[0]?esc(fw.by[0][0]).slice(0,14):'—'}</b><span>most time</span></div><div><b class="num">${hp===null?'—':hp+'%'}</b><span>habits done</span></div></div></div>`})()}
    <div class="rvcard card-s"><div class="cap">Finished · ${done.length+Object.values(extDone()).filter(t=>inW(iso(new Date(t)))).length}</div>${done.length?`<ul class="rvlist">${done.slice(0,8).map(e=>`<li>${ic('check')}${esc(e.title)}</li>`).join('')}</ul>`:'<p class="small">Nothing ticked off yet.</p>'}</div>
    <div class="rvcard card-s"><div class="cap">Missed · ${missed.length}</div>${missed.length?`<ul class="rvlist miss">${missed.slice(0,8).map(e=>`<li><button class="link" data-open="${esc(e.id)}">${esc(e.title)} · due ${esc(fmtDate(e.due))}</button></li>`).join('')}</ul>`:'<p class="small">Nothing missed. Good week.</p>'}</div>
    </div></div>`;
  if(!wrap.hidden&&wrap.classList.contains('open')&&$('#sheetBody .rvcard')){$('#sheetBody').innerHTML=html;anim($('#sheetBody .fl'),{x:[-NAV_DIR*24,0],opacity:[.001,1]},{duration:.35});NAV_DIR=0}else openSheet(html);
}

/* ---------- food: copy yesterday, favourites, units ---------- */
const UNITS=[['serving',null],['g',1],['oz',28.35],['cup',240],['tbsp',15],['tsp',5],['piece',null]];
function unitG(u,it){const x=UNITS.find(q=>q[0]===u);if(!x)return 1;if(x[1])return x[1];return u==='serving'?(it.servingG||null):(it.pieceG||it.servingG||null)}
function isFav(it){return lib().some(x=>x.fav&&x.name.toLowerCase()===it.name.toLowerCase())}
function toggleFav(it){const i=lib().findIndex(x=>x.name.toLowerCase()===it.name.toLowerCase());
  if(i>=0&&lib()[i].fav){if(lib()[i].recipe||lib()[i].saved)lib()[i].fav=false;else lib().splice(i,1);save();return false}
  if(i>=0){lib()[i].fav=true}else{const c={...it,id:uid(),fav:true};delete c.src;lib().push(c)}save();return true}
function copyYesterday(){
  const y=addDays(-1),m=$('#flHead input[name=flmeal]'),meal=m?m.value:FL.meal;
  let items=of('food').filter(e=>e.date===y&&e.meal===meal&&e.src!=='mf');if(!items.length)items=of('food').filter(e=>e.date===y&&e.src!=='mf');
  if(!items.length){toast('Nothing logged yesterday');return}
  for(const e of items)FL.cart.push({name:e.title,grams:e.grams||'',per100:e.per100||null,servings:e.per100?null:1,k:num(e.kcal),p:num(e.protein),f:num(e.fat),c:num(e.carbs)});
  if(m)FL.meal=m.value;flRefresh();tick();toast(`Added ${items.length} from yesterday${items[0].meal===meal?' · '+meal.toLowerCase():''}`);
}

/* ---------- connections UI ---------- */
const GH='https://github.com/IshirJ/life/blob/main/';
function connRow(panel,icon,title,sub,on){return`<button class="navrow" data-panel="${panel}">${tile(icon)}<span class="t">${title}<small>${sub}</small></span>${on?'<span class="dot-on" aria-label="On"></span>':''}${ic('chev','i chev')}</button>`}
function openConn(){
  const s=SV.status&&!SV.status.error?SV.status:null,c=s?s.connections||{}:{};
  openSheet(`${sheetHead('<em>Connections</em>','settings')}
    <div class="notice" style="margin-bottom:12px">Notifications, calendars, email, Fitbit, Apple Health and the widget all go through <b>your own free server</b> (a Cloudflare Worker). Set it up once with the <a href="${GH}worker/README.md" target="_blank" rel="noopener">step-by-step guide</a>.</div>
    ${syncOn()?`<div class="trow" style="cursor:default"><span>Server connected<small>${esc(SYNC.url.replace(/^https?:\/\//,''))}${SV.status&&SV.status.error?` · <b style="color:var(--late)">${esc(SV.status.error)}</b>`:''}</small></span><button class="link" id="srvOff">Disconnect</button></div>`
      :`<label class="fld" for="srvUrl"><span>Server address</span><input id="srvUrl" type="url" inputmode="url" placeholder="https://life-sync.yourname.workers.dev" autocomplete="off"></label>
        <label class="fld" for="srvKey"><span>Key (only if this server is already paired)</span><input id="srvKey" autocomplete="off" placeholder="Leave empty the first time"></label>
        <div class="sh-actions" style="margin-top:0"><button class="primary" id="srvGo" style="flex:1">${ic('link')}Connect</button></div>`}
    ${syncOn()?`<div class="sh-actions" style="margin-top:20px"><button class="primary" id="diagGo" style="flex:1">Check everything</button></div>`:''}
    <div class="set-grp">What it powers</div>
    ${syncOn()?trow('id="syncTg"',SYNC.syncOn!==false,'Sync across devices',syncStatusText()):''}
    ${syncOn()?connRow('syncstat','cloud','Sync status','See what this device and the server each have',LIVE.state==='live'):''}
    ${connRow('notif','reminder','Notifications',NS().on?'On · reminders, classes, morning digest':'Off',NS().on)}
    ${connRow('cals','ext','Calendars',(SYNC.cals||[]).length?`${SYNC.cals.length} linked · ${(SYNC.cals||[]).map(c=>c.name).join(', ')}`:'Outlook and iPhone (iCloud) calendars',(SYNC.cals||[]).length>0)}
    ${connRow('mail','mail','Email',SYNC.mailOn?`On${c.outlookMail?' · Outlook':''}${c.gmailUpdated?' · Gmail':''}`:'Outlook and Gmail unread',!!SYNC.mailOn)}
    ${connRow('health','workout','Fitbit &amp; Apple Health',SYNC.healthOn?`On${c.googleHealth?' · Fitbit':''}${c.healthUpdated?' · Apple Health':''}`:'Steps, sleep, MacroFactor food and weight',!!SYNC.healthOn)}
    ${connRow('food','food','Food search','USDA + Open Food Facts as you type',false)}
    ${connRow('quick','bolt','Quick capture','Siri, Action button and the share sheet',false)}
    ${connRow('widget','today','Home-screen widget',SYNC.widgetOn?'On · Scriptable':'Calories left, next class, tasks due',!!SYNC.widgetOn)}
    ${syncOn()?`<div class="set-grp">This phone’s key</div><div class="trow" style="cursor:default"><span style="font-family:var(--mono);font-size:12px;word-break:break-all">${esc(SYNC.key)}</span><button class="link" data-copy="${esc(SYNC.key)}">Copy</button></div><p class="small">Treat the key like a password. Your Gmail script, Shortcut, widget and JARVIS use it.</p><button class="link" id="keyNew" style="color:var(--late)">Make a new key (if this one leaked)</button>`:''}`);
  if(syncOn()&&!SV.status)refreshStatus().then(()=>{if($('#srvOff'))openConn()});
}
function needSrv(){return syncOn()?'':`<div class="notice">Connect your server first (Settings → Connections).</div>`}
function copyRow(label,val){return`<div class="trow" style="cursor:default"><span>${label}<small style="font-family:var(--mono);word-break:break-all">${esc(val)}</small></span><button class="link" data-copy="${esc(val)}">Copy</button></div>`}
function openNotif(){
  const n=NS(),t=(k,l,s)=>trow(`data-nset="${k}"`,!!n[k],l,s);
  const times=['06:00','07:00','07:30','08:00','08:30','09:00','10:00'].map(x=>[x,fmtT(x)]),ft=['18:00','19:00','20:00','21:00','22:00'].map(x=>[x,fmtT(x)]);
  NAV_DIR=1;openSheet(`${sheetHead('<em>Notifications</em>','conn')}${needSrv()}
    ${trow('id="nOn"',!!n.on,'Allow notifications','Your iPhone asks once. Life must be opened from the Home Screen icon.')}
    <div class="set-grp">Send me</div>
    ${t('reminders','Reminders','At the time you set on each reminder')}
    ${t('urgent','Urgent reminders','High: every 90 min · Medium: every 3 h · 8 AM–2 AM until done')}
    ${t('habits','Habit check-ins','Water every ~50 min · creatine & vitamins every 3 h · 8 AM–2 AM until ticked')}
    ${t('classes','Classes and meetings','10 minutes before they start')}
    ${t('events','Linked calendar events','10 minutes before (Outlook, iCloud)')}
    ${t('digestOn','Morning digest','Tasks due today and anything late')}
    <label class="fld" for="nDig"><span>Digest time</span>${selectHTML('set_n_digest',times,n.digest,'nDig')}</label>
    ${t('nudges','Cut coach','Meals, protein, steps and gym when you’re behind · “stand up” after an hour of sitting (weekdays, not during classes) · skipped when MacroFactor/Fitbit show you’re on track')}
    ${t('food','Food nudge','Only on days you haven’t logged anything')}
    <label class="fld" for="nFood"><span>Nudge time</span>${selectHTML('set_n_foodTime',ft,n.foodTime,'nFood')}</label>
    ${t('review','Weekly review','Sundays at 7:00 PM')}
    ${t('backup','Backup reminder','Sundays at 6:00 PM, only if you haven’t backed up that week')}
    <div class="sh-actions"><button class="secondary" id="nTest" style="flex:1">Send a test</button></div>`);
}
function openCals(){
  const cs=SYNC.cals||[],cols=['#4C9AFF','#36B37E','#FF8B00','#B286FD','#F26D8F','#1FB5AD'];
  NAV_DIR=1;openSheet(`${sheetHead('<em>Calendars</em>','conn')}${needSrv()}
    ${cs.map(c=>`<div class="trow" style="cursor:default"><i class="cdot" style="background:${esc(c.color)}"></i><span>${esc(c.name)}<small>${esc(c.url.replace(/^(webcal|https?):\/\//,'').slice(0,46))}…</small></span><button class="link" data-caldel="${esc(c.id)}">Remove</button></div>`).join('')}
    ${CALC.err&&CALC.err.length?`<div class="notice" style="margin:10px 0">${CALC.err.map(e=>esc((cs.find(c=>c.id===e.cal)||{name:e.cal}).name+': '+e.message)).join('<br>')}</div>`:''}
    <div class="set-grp">Add a calendar</div>
    <label class="fld" for="calName"><span>Name</span><input id="calName" placeholder="e.g. Outlook"></label>
    <label class="fld" for="calUrl"><span>Calendar link (.ics or webcal://)</span><input id="calUrl" type="url" inputmode="url" autocomplete="off" placeholder="https://outlook.office365.com/owa/calendar/…/calendar.ics"></label>
    <label class="fld" for="calCol"><span>Colour</span>${selectHTML('calcol',cols.map((c,i)=>[c,['Blue','Green','Orange','Purple','Pink','Teal'][i]]),cols[cs.length%cols.length],'calCol')}</label>
    <div class="sh-actions" style="margin-top:0"><button class="primary" id="calAdd" style="flex:1">Add calendar</button></div>
    <details style="margin-top:14px"><summary class="cap" style="cursor:pointer">Where do I get the link?</summary><div class="about" style="margin-top:10px">
    <p><b>Outlook (work, school or Outlook.com):</b> on a computer, open outlook.com or outlook.office.com → Settings (gear) → Calendar → Shared calendars → <i>Publish a calendar</i> → choose your calendar and “Can view all details” → Publish → copy the <b>ICS</b> link. If your school blocks publishing, ask me to use the Outlook account connection instead.</p>
    <p><b>iPhone calendar (iCloud):</b> Calendar app → Calendars → tap ⓘ next to a calendar → turn on <i>Public Calendar</i> → Share Link → Copy.</p>
    <p><b>Gmail / Google Calendar:</b> calendar.google.com → Settings → your calendar → <i>Secret address in iCal format</i>.</p>
    <p>Life refreshes linked calendars every 15 minutes. They are read-only here.</p></div></details>`);
}
function openMail(){
  const s=SV.status&&SV.status.connections||{};
  NAV_DIR=1;openSheet(`${sheetHead('<em>Email</em>','conn')}${needSrv()}
    ${trow('id="mailOn"',!!SYNC.mailOn,'Show unread mail on Today','Up to 6 newest unread, tap Task to turn one into a task')}
    <div class="set-grp">Outlook</div>
    <p class="small">One-time setup: register a free app in Microsoft Entra (Azure) as described in the <a href="${GH}worker/README.md#outlook" target="_blank" rel="noopener">guide</a>, then paste its ID and secret here.</p>
    <label class="fld" for="msId"><span>Application (client) ID</span><input id="msId" autocomplete="off" placeholder="${s.outlookMail?'saved':'xxxxxxxx-xxxx-…'}"></label>
    <label class="fld" for="msSec"><span>Client secret value</span><input id="msSec" autocomplete="off" type="password"></label>
    <div class="sh-actions" style="margin-top:0"><button class="secondary" id="msSave" style="flex:1">Save</button><button class="primary" id="msGo" style="flex:1">${s.outlookMail?'Reconnect':'Connect'} Outlook</button></div>
    <div class="set-grp">Gmail</div>
    <p class="small">Gmail sends its unread list to your server from a tiny Google Apps Script that runs as you, so no Google app review is needed. Open <a href="${GH}apps-script/Gmail.gs" target="_blank" rel="noopener">Gmail.gs</a>, paste it at script.google.com, fill in these two values, then run <b>setup</b> once.</p>
    ${syncOn()?copyRow('WORKER_URL',SYNC.url.replace(/\/+$/,''))+copyRow('LIFE_KEY',SYNC.key):''}
    <p class="small">Gmail last synced: ${ago(s.gmailUpdated)}.</p>`);
}
function openHealthConn(){
  const s=SV.status&&SV.status.connections||{};
  NAV_DIR=1;openSheet(`${sheetHead('Fitbit &amp; <em>Apple Health</em>','conn')}${needSrv()}
    ${trow('id="hOn"',!!SYNC.healthOn,'Use health data','Steps and sleep on Today and in your weekly review')}
    ${trow('id="whImp"',SYNC.whImport!==false,'Import weigh-ins','Fills days you didn’t weigh in by hand')}
    ${trow('id="mfImp"',!!SYNC.mfImport,'MacroFactor calories as my food log','Adds one “day total” per day. Turn off if you log food in Life too.')}
    <div class="set-grp">Fitbit (Google Health API)</div>
    <p class="small">Fitbit’s old API was switched off on Oct 30, 2026, so Fitbit now connects through Google. Create a Google Cloud project as in the <a href="${GH}worker/README.md#fitbit" target="_blank" rel="noopener">guide</a> and paste its OAuth client here. While the Google project is in “testing”, Google makes you reconnect every 7 days.</p>
    <label class="fld" for="gId"><span>OAuth client ID</span><input id="gId" autocomplete="off" placeholder="${s.googleHealth?'saved':'…apps.googleusercontent.com'}"></label>
    <label class="fld" for="gSec"><span>Client secret</span><input id="gSec" autocomplete="off" type="password"></label>
    <div class="sh-actions" style="margin-top:0"><button class="secondary" id="gSave" style="flex:1">Save</button><button class="primary" id="gGo" style="flex:1">${s.googleHealth?'Reconnect':'Connect'} Fitbit</button></div>
    ${(HC.err||[]).some(e=>e.code==='reauth')?'<div class="notice">Fitbit needs reconnecting (Google’s 7-day test limit).</div>':''}
    <div class="set-grp">Apple Health · MacroFactor</div>
    <p class="small">MacroFactor writes your food and weight to Apple Health (MacroFactor → Settings → Apple Health → turn on writing). A Shortcut then sends Apple Health to your server every night. Build it with the steps in the <a href="${GH}worker/README.md#apple-health" target="_blank" rel="noopener">guide</a> using these values:</p>
    ${syncOn()?copyRow('URL',SYNC.url.replace(/\/+$/,'')+'/ingest/health')+copyRow('Header X-Life-Key',SYNC.key):''}
    <p class="small">Apple Health last received: ${ago(s.healthUpdated)} · Fitbit: ${s.googleHealth?'connected':'not connected'}.</p>`);
}
function openWidget(){
  NAV_DIR=1;openSheet(`${sheetHead('Home-screen <em>widget</em>','conn')}${needSrv()}
    ${trow('id="wOn"',!!SYNC.widgetOn,'Send a summary to the widget','Calories left, protein, next class, tasks due, steps. Updated when you use Life (at most every 10 min).')}
    <div class="about"><p>Home-screen web apps can’t have widgets of their own, so this uses the free <b>Scriptable</b> app:</p>
    <p>1. Install Scriptable from the App Store.<br>2. Open <a href="${GH}scriptable/LifeWidget.js" target="_blank" rel="noopener">LifeWidget.js</a>, copy everything, and paste it into a new Scriptable script named “Life”.<br>3. Replace WORKER_URL and LIFE_KEY at the top with the values below.<br>4. Long-press your Home Screen → + → Scriptable → pick a size → tap the widget → Script: Life.</p></div>
    ${syncOn()?copyRow('WORKER_URL',SYNC.url.replace(/\/+$/,''))+copyRow('LIFE_KEY',SYNC.key):''}
    <div class="sh-actions"><button class="secondary" id="wPush" style="flex:1">Update widget now</button></div>`);
}
async function connectServer(){
  let url=($('#srvUrl').value||'').trim().replace(/\/+$/,'');const key=($('#srvKey').value||'').trim();
  if(!/^https:\/\/[^/]+/.test(url)){toast('Enter the https:// address of your worker');return}
  try{let k=key;
    if(!k){const r=await fetch(url+'/pair',{method:'POST'});if(r.status===409){toast('This server is already paired. Paste its key.');return}if(!r.ok)throw new Error(r.status);k=(await r.json()).key}
    SYNC.url=url;SYNC.key=k;saveSync();const st=await refreshStatus();if(st&&st.error){SYNC.key='';saveSync();toast('Key rejected: '+st.error);return}
    toast('Server connected');openConn();cloudBackup(false);   /* not forced: a fresh phone must never push its example data over a real server copy */
  }catch(e){toast('Couldn’t reach the server: '+e.message)}
}
async function putConfig(o){try{await api('/config',{method:'PUT',body:JSON.stringify(o)});return true}catch(e){toast('Server: '+e.message);return false}}
/* the key never goes into a URL: ask the server for a one-time start link, then go there */
async function oauthGo(which){if(!syncOn()){toast('Connect your server first');return}
  try{const r=await api(`/oauth/${encodeURIComponent(which)}/begin`,{method:'POST',body:JSON.stringify({return:APP_URL})});
    const base=new URL(SYNC.url.replace(/\/+$/,'')+'/'),u=r&&r.url?new URL(r.url,base):null;
    if(!u||u.origin!==base.origin)throw new Error('the server didn’t return a sign-in link (update your worker)');
    location.href=u.href}
  catch(e){toast('Couldn’t start sign-in: '+e.message)}}

/* clicks for everything above (capture phase so the main handler doesn't also act) */
document.addEventListener('click',async e=>{
  const t=e.target.closest('[data-wkstart],[data-tpledit],[data-add-simple],[data-wkaddset],[data-wkdelset],[data-wkrm],[data-wkdone],[data-wkedit],[data-wkagain],[data-exprog],#wkAddEx,#wkSave,#wkAsTpl,#tplDel,[data-rv],[data-snap],#bkFile,#bkCloud,#bkCloudGet,#bkDo,#doImp2,[data-bk],[data-copy],[data-nset],#nOn,#nTest,[data-caldel],#calAdd,#mailOn,#msSave,#msGo,#hOn,#whImp,#mfImp,#gSave,#gGo,#wOn,#wPush,#srvGo,#srvOff,[data-mailtask],#flCopy,[data-fav],[data-unit],#reviewBtn');
  if(!t)return;
  const d=t.dataset;e.stopImmediatePropagation();if(t.tagName==='A')return;e.preventDefault();
  if(d.wkstart!==undefined){NAV_DIR=1;startWorkout(d.wkstart||null);return}
  if(d.tpledit){NAV_DIR=1;editTemplate(d.tpledit);return}
  if(d.addSimple){openForm(d.addSimple);return}
  if(d.wkaddset!==undefined){wkCommitInputs();const x=WK.ex[+d.wkaddset],l=x.sets[x.sets.length-1]||{};x.sets.push({r:l.r||'',w:l.w||'',done:false});wkRefresh();return}
  if(d.wkdelset!==undefined){wkCommitInputs();WK.ex[+d.wkdelset].sets.pop();wkRefresh();return}
  if(d.wkrm!==undefined){wkCommitInputs();WK.ex.splice(+d.wkrm,1);wkRefresh();return}
  if(d.wkdone){const[i,j]=d.wkdone.split('.').map(Number),s=WK.ex[i].sets[j];s.done=!s.done;t.setAttribute('aria-pressed',String(s.done));t.closest('.wkset').classList.toggle('done',s.done);if(s.done){tick();anim(t,{scale:[.6,1]},{spring:true,k:600,d:14})}return}
  if(d.wkedit){NAV_DIR=1;startWorkout(null,d.wkedit);return}
  if(d.wkagain){const src=find(d.wkagain);WK={mode:'log',id:null,title:src.title,date:today(),minutes:'',notes:'',started:Date.now(),ex:src.ex.map(x=>({name:x.name,sets:x.sets.map(s=>({r:s.r,w:s.w,done:false}))}))};NAV_DIR=1;showWK();return}
  if(d.exprog){openExProgress(d.exprog);return}
  switch(t.id){
    case'wkAddEx':wkCommitInputs();openExPicker();return;
    case'wkSave':saveWK(false);return;
    case'wkAsTpl':saveWK(true);return;
    case'tplDel':arm(t,'Tap again to delete',()=>{db.templates=tpls().filter(x=>x.id!==WK.id);save();NAV_DIR=-1;openWorkoutStart()});return;
    case'reviewBtn':openReview(0);return;
    case'bkFile':exportFile();return;
    case'bkCloud':cloudBackup(true);return;
    case'bkDo':restoreText(PICKED||'',t);return;
    case'bkCloudGet':try{const txt=await api('/backup');restoreText(typeof txt==='string'?txt:JSON.stringify(txt),t)}catch(err){toast('No server backup yet')}return;
    case'doImp2':restoreText($('#imp').value,t);return;
    case'nOn':if(NS().on){SYNC.notif={...NS(),on:false};saveSync();t.setAttribute('aria-pressed','false');api('/schedule',{method:'PUT',body:JSON.stringify({items:[]})}).catch(()=>{});meta.schedHash='';saveMeta();toast('Notifications off')}else if(await enablePush()){t.setAttribute('aria-pressed','true');toast('Notifications on')}return;
    case'nTest':try{const r=await api('/push/test',{method:'POST'});
      if(r.ok)toast(`Apple accepted it (${r.status}). It should arrive in a few seconds. If not, check iPhone Settings → Notifications → Life.`);
      else toast(`Not delivered: ${r.status||''} ${r.reason||r.error||''}`.trim()+'. Tap Allow notifications again to re-register, then retry.')}
      catch(err){toast(/subscription/.test(err.message)?'This phone isn’t registered yet. Tap Allow notifications first.':'Test failed: '+err.message)}return;
    case'calAdd':{const name=$('#calName').value.trim()||'Calendar',url=$('#calUrl').value.trim(),color=$('#sheetBody input[name=calcol]').value;
      if(!/^(https?|webcal):\/\//.test(url)){toast('Paste the calendar’s .ics or webcal:// link');return}
      const cals=[...(SYNC.cals||[]),{id:uid(),name,url,color}];if(await putConfig({calendars:cals,tz:Intl.DateTimeFormat().resolvedOptions().timeZone})){SYNC.cals=cals;saveSync();toast('Calendar linked');loadExt(true);openCals()}return}
    case'mailOn':SYNC.mailOn=!SYNC.mailOn;saveSync();t.setAttribute('aria-pressed',String(SYNC.mailOn));DATA_VER++;if(SYNC.mailOn)loadMail(true);return;
    case'msSave':{const id=$('#msId').value.trim(),sec=$('#msSec').value.trim();if(!id||!sec){toast('Paste both the ID and the secret');return}if(await putConfig({ms:{clientId:id,clientSecret:sec}}))toast('Saved. Now tap Connect.');return}
    case'msGo':oauthGo('ms');return;
    case'hOn':SYNC.healthOn=!SYNC.healthOn;saveSync();t.setAttribute('aria-pressed',String(SYNC.healthOn));DATA_VER++;if(SYNC.healthOn)loadHealth(true);return;
    case'whImp':SYNC.whImport=SYNC.whImport===false;saveSync();t.setAttribute('aria-pressed',String(SYNC.whImport!==false));return;
    case'mfImp':SYNC.mfImport=!SYNC.mfImport;saveSync();t.setAttribute('aria-pressed',String(SYNC.mfImport));if(SYNC.mfImport){importHealth();render(false)}else{const n=of('food').filter(x=>x.src==='mf').length;db.entries=db.entries.filter(x=>!(x.type==='food'&&x.src==='mf'));if(n)save();render(false)}return;
    case'gSave':{const id=$('#gId').value.trim(),sec=$('#gSec').value.trim();if(!id||!sec){toast('Paste both the client ID and secret');return}if(await putConfig({google:{clientId:id,clientSecret:sec}}))toast('Saved. Now tap Connect.');return}
    case'gGo':oauthGo('google');return;
    case'wOn':SYNC.widgetOn=!SYNC.widgetOn;saveSync();t.setAttribute('aria-pressed',String(SYNC.widgetOn));if(SYNC.widgetOn)pushWidget(true);return;
    case'wPush':await pushWidget(true);toast('Widget updated');return;
    case'srvGo':connectServer();return;
    case'srvOff':arm(t,'Tap again to disconnect',()=>{for(const k of Object.keys(SYNC))delete SYNC[k];saveSync();SV.status=null;delete meta.srvE2E;saveMeta();
      /* the page's security policy only allows the connected server; reload so a different one can be connected */
      flushNow();setTimeout(()=>location.reload(),LOCK.key?400:50)});return;
    case'flCopy':copyYesterday();return;
  }
  if(d.rv){NAV_DIR=+d.rv;openReview(RV+(+d.rv));return}
  if(d.snap){arm(t,'Tap again to restore this day',async()=>{const s=await SNAP.get(d.snap);if(!s){toast('Snapshot missing');return}freezeStore();if(!lsWrite(KEY,s.raw)){FROZEN=false;storageFail();return}markRestored();location.reload()});return}
  if(d.bk){if(d.bk==='save')exportFile();else{meta.snoozeBk=Date.now()+2*864e5;saveMeta();DATA_VER++;render(false)}return}
  if(d.copy){copyText(d.copy);return}
  if(d.nset){const n=NS();n[d.nset]=!n[d.nset];SYNC.notif=n;saveSync();t.setAttribute('aria-pressed',String(n[d.nset]));pushSchedule(true);return}
  if(d.caldel){const cals=(SYNC.cals||[]).filter(c=>c.id!==d.caldel);if(await putConfig({calendars:cals})){SYNC.cals=cals;saveSync();CALC.ev=(CALC.ev||[]).filter(v=>v.cal!==d.caldel);DATA_VER++;render(false);openCals()}return}
  if(d.mailtask){const m=(MAILC.items||[]).find(x=>x.id===d.mailtask);if(m){db.entries.push({id:uid(),type:'task',title:m.subject||'Email',notes:`From ${m.from||''}\n${m.link||''}`,due:today(),priority:'Normal',created:Date.now()});save();render(false);toast('Added to tasks')}return}
  if(d.fav){const it=FITEMS[d.fav];if(!it)return;const on=toggleFav(it);t.classList.toggle('on',on);t.setAttribute('aria-pressed',String(on));anim(t,{scale:[.5,1]},{spring:true,k:600,d:12});toast(on?'Added to favourites':'Removed from favourites');return}
  if(d.unit){const li=t.closest('li'),it=FITEMS[li.dataset.fkey],q=num(li.querySelector('[data-uq]').value)||1,gpu=unitG(d.unit,it);
    li.querySelectorAll('[data-unit]').forEach(b=>b.setAttribute('aria-pressed',String(b===t)));li.dataset.unit=d.unit;
    const note=li.querySelector('.unote');if(note)note.textContent=['cup','tbsp','tsp'].includes(d.unit)?'Volume uses water weight (1 cup ≈ 240 g). Oils, flour and rice differ, so weigh when it matters.':d.unit==='piece'&&!gpu?'This food has no piece size. Type the grams below.':'';
    if(gpu){const inp=li.querySelector('[data-sg]');inp.value=+(q*gpu).toFixed(1);inp.dispatchEvent(new Event('input',{bubbles:true}))}return}
},true);
document.addEventListener('input',e=>{
  const t=e.target;if(!t.matches)return;
  if(t.matches('[data-wkf]')&&WK){const p=t.dataset.wkf.split('.');const x=WK.ex[+p[0]];if(p[1]==='name')x.name=t.value;else if(p[1]==='n')x.n=t.value;else x.sets[+p[1]][p[2]]=t.value;return}
  if(t.matches('[data-uq]')){const li=t.closest('li'),it=FITEMS[li.dataset.fkey],gpu=unitG(li.dataset.unit||'g',it);if(gpu){const inp=li.querySelector('[data-sg]');inp.value=+(num(t.value)*gpu).toFixed(1);inp.dispatchEvent(new Event('input',{bubbles:true}))}}
});
/* deep links from notifications and OAuth returns */
function handleHash(){
  const h=location.hash;if(!h||isLocked())return;   /* while locked the link waits; onUnlock runs it */history.replaceState(null,'',APP_URL);
  if(h.startsWith('#connected=')){toast(`${h.includes('outlook')||h.includes('ms')?'Outlook':'Fitbit'} connected`);refreshStatus();setTimeout(()=>{lastTrigger=null;openSettings();setTimeout(openConn,60)},400);loadMail(true);loadHealth(true);return}
  if(h.startsWith('#error=')){toast('Connection failed: '+decodeURIComponent(h.slice(7)).slice(0,80));return}
  if(h==='#review'){setTimeout(()=>openReview(0),500);return}
  if(h==='#backup'){setTimeout(()=>{openSettings();setTimeout(openBackup,60)},500);return}
  if(h==='#log=food'){setTimeout(openFoodLog,500)}
}
function healthStatus(){
  const e=(HC.err||[])[0],part=e&&e.part==='sleep'?'Sleep':'Some Fitbit data';
  const msg=e?(e.code==='reauth'?'Fitbit sign-in expired':`${part} didn’t load`):'';
  /* details live in Settings → Connections → Check everything; here it stays one calm line */
  return`<div class="hstat${e?' bad':''}"><i></i><span>${e?esc(msg):`Fitbit · ${HC.at?`updated ${esc(ago(HC.at))}`:'not loaded yet'}`}</span><button class="link" id="${e&&e.code==='reauth'?'hReconnect':'hRefresh'}">${HC.busy?'Refreshing…':e&&e.code==='reauth'?'Reconnect':e?'Retry':'Refresh'}</button></div>`}
function healthTiles(){
  if(!syncOn())return'';
  if(!SYNC.healthOn)return`<div class="card-s rvcard" style="margin-top:8px"><p class="small" style="margin:0 0 10px">Health data is off on this phone.</p><button class="secondary" id="hOn2" style="width:100%">Show Fitbit &amp; Apple Health data</button></div>`;
  const h=hday(today())||{},y=hday(addDays(-1))||{},st=num(h.steps)||0,sl=num(h.sleepMin)||num(y.sleepMin)||0,hr=num(h.restingHr)||num(y.restingHr)||0;
  if(!st&&!sl&&!hr)return`<p class="small" style="margin-top:8px">No health data for today yet. Fitbit data reaches your server after the Fitbit app syncs.</p>${healthStatus()}`;
  return`<div class="tiles htiles">
    <div class="tile card-s">${ring(st/10000,'workout')}<div><b class="num">${st?fmtN(st):'—'}</b><div class="cap">Steps</div></div></div>
    <div class="tile card-s">${ring(sl/480,'today')}<div><b class="num">${sl?(sl/60).toFixed(1):'—'}<small>h</small></b><div class="cap">Sleep</div></div></div>
    <div class="tile card-s">${ring(hr?.6:0,'health')}<div><b class="num">${hr||'—'}<small>bpm</small></b><div class="cap">Resting HR</div></div></div>
  </div>${healthStatus()}`;
}

/* ---------- custom icon + colour per class / meeting / project ---------- */
Object.assign(P,{
  book:'<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
  flask:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M7.5 15h9"/>',
  code:'<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
  chart:'<path d="M4 20V10M10 20V4M16 20v-8M21 20H3"/>',
  calc:'<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8.5 7h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
  cpu:'<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4M10 10h4v4h-4z"/>',
  rocket:'<path d="M12 15l-3-3c1-4 4-8 10-9-1 6-5 9-9 10zM9 12l-4 1-2 3 4 1M12 15l-1 4 3 2 1-4M14.5 9.5h.01"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  bolt:'<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  wrench:'<path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5a4 4 0 0 1-2-2zM5 21l2-2"/>',
  pen:'<path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3"/>',
  music:'<path d="M9 18V6l11-2v12M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z"/>',
  money:'<rect x="3" y="6" width="18" height="12" rx="3"/><circle cx="12" cy="12" r="2.5"/><path d="M6.5 9.5h.01M17.5 14.5h.01"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  heartp:P.health,users:P.meeting,brief:P.work,leaf:'<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15M5 19l7-7"/>',
  coffee:'<path d="M4 8h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M7 3v2M10.5 3v2M14 3v2"/>',
  game:'<rect x="3" y="7" width="18" height="11" rx="5"/><path d="M8 10.5v4M6 12.5h4M15.5 11.5h.01M17.5 13.5h.01"/>',
  camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  plane:'<path d="M2 13l20-8-6 16-4-6-6-1z"/>'
});
const PICK_ICONS=['book','flask','code','chart','calc','cpu','rocket','globe','bolt','wrench','pen','music','money','target','users','brief','leaf','coffee','game','camera','plane','heartp','class','meeting','project','idea'];
const PICK_COLS=[['#9B95E8','#5B4FC2'],['#7CB7DE','#3A72A8'],['#62C7BE','#1F7C80'],['#93C97A','#4A8A3E'],['#F5CB6B','#C98A14'],['#FF9F6B','#D9552E'],['#F28A92','#C2364A'],['#C9A7E8','#7D55B5'],['#B9B3A6','#6E685C']];
function tileE(e,cls=''){
  if(!e||(!e.icon&&!e.color))return tile(e?e.type:'',cls);
  const c=e.color?(PICK_COLS[+e.color]||null):null,st=c?` style="--c1:${c[0]};--c2:${c[1]}"`:'';
  const inner=e.icon&&e.icon.startsWith('e:')?`<span class="emo">${esc(e.icon.slice(2))}</span>`:ic(e.icon&&P[e.icon]?e.icon:e.type);
  return`<span class="ico k-${e.type} ${cls}"${st}>${inner}</span>`;
}
function lookField(v){
  const icon=v.icon||'',col=v.color===undefined||v.color===null?'':String(v.color),type=v.type;
  const prev={type,icon,color:col};
  return`<div class="fld lookpick"><span>Icon &amp; colour</span>
    <input type="hidden" name="icon" value="${esc(icon)}"><input type="hidden" name="color" value="${esc(col)}">
    <div class="lp-top"><span id="lpPrev">${tileE(prev)}</span><input id="lpEmoji" maxlength="4" placeholder="or type an emoji" value="${icon.startsWith('e:')?esc(icon.slice(2)):''}"></div>
    <div class="lp-cols">${PICK_COLS.map((c,i)=>`<button type="button" data-lpc="${i}" aria-pressed="${col===String(i)}" style="--c1:${c[0]};--c2:${c[1]}" aria-label="Colour ${i+1}"></button>`).join('')}</div>
    <div class="lp-icons">${PICK_ICONS.map(k=>`<button type="button" data-lpi="${k}" aria-pressed="${icon===k}" aria-label="${k}">${ic(k)}</button>`).join('')}</div></div>`;
}
function lpUpdate(){const f=$('#entryForm');if(!f)return;const type=f.dataset.type,icon=f.querySelector('[name=icon]').value,color=f.querySelector('[name=color]').value;$('#lpPrev').innerHTML=tileE({type,icon,color})}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-lpc],[data-lpi]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();const f=$('#entryForm');
  if(b.dataset.lpc!==undefined){const inp=f.querySelector('[name=color]'),on=inp.value===b.dataset.lpc;inp.value=on?'':b.dataset.lpc;f.querySelectorAll('[data-lpc]').forEach(x=>x.setAttribute('aria-pressed',String(!on&&x===b)))}
  else{const inp=f.querySelector('[name=icon]'),on=inp.value===b.dataset.lpi;inp.value=on?'':b.dataset.lpi;f.querySelectorAll('[data-lpi]').forEach(x=>x.setAttribute('aria-pressed',String(!on&&x===b)));$('#lpEmoji').value=''}
  lpUpdate();anim($('#lpPrev'),{scale:[.8,1]},{spring:true,k:600,d:16});
},true);
document.addEventListener('input',e=>{if(e.target.id!=='lpEmoji')return;const f=$('#entryForm'),v=e.target.value.trim();f.querySelector('[name=icon]').value=v?'e:'+v:'';if(v)f.querySelectorAll('[data-lpi]').forEach(x=>x.setAttribute('aria-pressed','false'));lpUpdate()});

/* ---------- recurring meetings ---------- */
const REPEATS=['Never','Daily','Weekdays','Weekly','Every 2 weeks','Monthly'];
function meetingOn(e,d){
  if(!e.date)return false;if((e.skip||[]).includes(d))return false;if(d===e.date)return true;
  const r=e.repeat;if(!r||r==='Never'||d<e.date||(e.until&&d>e.until))return false;
  const diff=Math.round((new Date(d+'T00:00')-new Date(e.date+'T00:00'))/864e5),wd=new Date(d+'T12:00').getDay();
  return r==='Daily'||(r==='Weekdays'&&wd>0&&wd<6)||(r==='Weekly'&&diff%7===0)||(r==='Every 2 weeks'&&diff%14===0)||(r==='Monthly'&&d.slice(8)===e.date.slice(8));
}
function nextOcc(e,from=today()){if(!e.date)return null;if(!e.repeat||e.repeat==='Never')return e.date;for(let i=0;i<400;i++){const d=shiftDays(from,i);if(meetingOn(e,d))return d}return null}
const _subOf=subOf;
subOf=function(e){
  if(e.type==='meeting'&&e.repeat&&e.repeat!=='Never'){const n=nextOcc(e);return[e.repeat,fmtT(e.time),n?`next ${relDue(n)}`:'ended',e.with].filter(Boolean).join(' · ')}
  if(e.type==='ext')return[e.course||((SYNC.cals||[]).find(c=>c.id===e.cal)||{}).name||'Calendar',e.allDay?'':fmtT(e.start)].filter(Boolean).join(' · ');
  if(e.type==='job')return[e.role,e.next&&dayDiff(e.next)>=0?`next ${relDue(e.next)}`:e.date?`applied ${fmtDate(e.date)}`:''].filter(Boolean).join(' · ');
  if(e.type==='focus')return[e.project&&e.project!==e.title?e.project:'',fmtDate(e.date)].filter(Boolean).join(' · ');
  if(e.type==='project'){const s=e.steps||[],d=s.filter(x=>x.done).length,nx=s.find(x=>!x.done);return[s.length?`${d}/${s.length} steps`:'',nx?`Next: ${nx.t}`:e.next?`Next: ${e.next}`:''].filter(Boolean).join(' · ')}
  return _subOf(e);
};

/* ---------- projects: steps / action items ---------- */
function projProgress(e){const s=e.steps||[];return s.length?s.filter(x=>x.done).length/s.length:0}
function openProject(id){
  const e=find(id);if(!e)return;const s=e.steps||[],done=s.filter(x=>x.done).length,linked=of('task').filter(t=>t.project&&e.title&&t.project.trim().toLowerCase()===e.title.trim().toLowerCase());
  const html=`<div class="sh-h"><div class="lhs"><span class="cap">Project · ${esc(e.status||'Active')}</span></div><button type="button" class="x" data-close aria-label="Close">${ic('close')}</button></div>
    <div class="dhead">${tileE(e)}<div style="min-width:0"><h3>${esc(e.title||'Project')}</h3><div class="rs" style="margin-top:4px">${s.length?`${done} of ${s.length} steps done`:'No steps yet'}</div></div></div>
    ${s.length?`<div class="mbar pbar"><i style="width:${Math.round(projProgress(e)*100)}%"></i></div>`:''}
    <ul class="steps" id="stepList">${s.map(x=>`<li class="${x.done?'done':''}"><button class="chk${x.done?' on':''}" data-step="${e.id}:${x.id}" aria-label="${x.done?'Mark not done':'Mark done'}"><i><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7"/></svg></i></button><span class="st">${esc(x.t)}${x.due?`<small>${esc(relDue(x.due))}</small>`:''}</span><button class="link" data-steptask="${e.id}:${x.id}" aria-label="Make a task">${ic('task')}</button><button class="link" data-stepdel="${e.id}:${x.id}" aria-label="Delete step">${ic('close')}</button></li>`).join('')}</ul>
    <div class="stepadd"><input id="stepIn" placeholder="Add a step or action item" enterkeyhint="done"><input id="stepDue" type="date" aria-label="Due date (optional)"><button class="primary" id="stepAdd" data-pid="${esc(e.id)}" aria-label="Add step">${ic('plus')}</button></div>
    ${linked.length?`<div class="cap" style="margin:16px 0 6px">Linked tasks</div>${list(linked,'')}`:''}
    ${e.notes?`<div class="cap" style="margin:16px 0 8px">Notes</div><div class="notes">${esc(e.notes)}</div>`:''}
    <div class="sh-actions"><button class="primary" data-edit="${esc(e.id)}">${ic('edit')}Edit project</button></div>`;
  if(!wrap.hidden&&wrap.classList.contains('open')&&$('#stepList')){const sb=$('.sheet').scrollTop;$('#sheetBody').innerHTML=html;$('.sheet').scrollTop=sb}else openSheet(html);
}
function addStep(pid){const e=find(pid),inp=$('#stepIn'),t=(inp.value||'').trim();if(!t){inp.focus();return}(e.steps=e.steps||[]).push({id:uid(),t,done:false,due:$('#stepDue').value||''});delete e.sample;save();render(false);openProject(pid);setTimeout(()=>{const i=$('#stepIn');i&&i.focus({preventScroll:true})},30);const li=$$('#stepList li').pop();if(li)anim(li,{y:[8,0],opacity:[.001,1]},{duration:.3})}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-step],[data-stepdel],[data-steptask],#stepAdd');if(!b)return;e.stopImmediatePropagation();
  if(b.id==='stepAdd'){addStep(b.dataset.pid);return}
  const[pid,sid]=(b.dataset.step||b.dataset.stepdel||b.dataset.steptask).split(':'),p=find(pid),s=(p.steps||[]).find(x=>x.id===sid);if(!s)return;
  if(b.dataset.step){s.done=!s.done;save();if(s.done)tick();render(false);openProject(pid);return}
  if(b.dataset.stepdel){p.steps=p.steps.filter(x=>x.id!==sid);save();render(false);openProject(pid);return}
  db.entries.push({id:uid(),type:'task',title:s.t,project:p.id,due:s.due||'',priority:'Normal',created:Date.now()});save();render(false);toast('Added to tasks');
},true);
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='stepIn'){e.preventDefault();addStep($('#stepAdd').dataset.pid)}});
const _openDetail2=openDetail;
openDetail=function(id){const e=find(id);if(e&&e.type==='project')return openProject(id);return _openDetail2(id)};

/* ---------- background curve: drawn once to a canvas (no live CSS blur) ---------- */
function drawBgCurve(){
  const host=document.getElementById('bgcurve');if(!host)return;
  let cv=host.querySelector('canvas');if(!cv){cv=document.createElement('canvas');host.prepend(cv)}
  const W=host.clientWidth||innerWidth,H=host.clientHeight||innerHeight,dpr=Math.min(2,devicePixelRatio||1);
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.width=W+'px';cv.style.height=H+'px';
  const x=cv.getContext('2d');if(!x)return;x.scale(dpr,dpr);
  const cs=getComputedStyle(document.documentElement),acc=cs.getPropertyValue('--accent').trim()||'#D9552E',sage=cs.getPropertyValue('--sage-soft').trim()||'#9DB4A3';
  const X=v=>v/100*W,Y=v=>v/100*H;
  const path=(o)=>{x.beginPath();x.moveTo(X(82+o),Y(-4));x.bezierCurveTo(X(18+o),Y(14),X(104+o),Y(34),X(50+o),Y(52));x.bezierCurveTo(X(-4+o),Y(70),X(-2+o),Y(80),X(64+o),Y(104))};
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,acc);g.addColorStop(.55,sage);g.addColorStop(1,acc);
  x.lineCap='round';x.strokeStyle=g;
  x.globalAlpha=.16;x.lineWidth=70;x.shadowColor=acc;x.shadowBlur=60;path(0);x.stroke();
  x.globalAlpha=.55;x.lineWidth=4;x.shadowBlur=10;path(0);x.stroke();
  x.globalAlpha=.25;x.lineWidth=1.4;x.shadowBlur=4;path(6);x.stroke();
}
let bgT;addEventListener('resize',()=>{clearTimeout(bgT);bgT=setTimeout(drawBgCurve,200)});

/* ---------- bigger food search: your server asks USDA (incl. branded) + Open Food Facts ---------- */
const _onlineSearch=onlineSearch;
onlineSearch=async function(){
  if(!syncOn())return _onlineSearch();
  const q=FL.q.trim();if(q.length<2)return;
  if(FL.online&&FL.online.q===q&&(FL.online.items||FL.online.loading))return;
  FL.online={q,loading:true};flRefresh(false);
  try{const r=await api(`/food/search?q=${encodeURIComponent(q)}`);
    FL.online={q,items:(r.items||[]).map(x=>({name:x.name,per100:x.per100,grams:x.servingG||100,servingG:x.servingG||null,src:x.src+(x.servingText?` · ${x.servingText}`:'')})),
      err:(r.errors||[]).some(e=>e.code==='rate')&&!(r.items||[]).length?'USDA’s free demo key is busy. Add your own free key in Settings → Connections → Food search.':null}}
  catch(e){FL.online={q,err:'Couldn’t reach your server: '+e.message}}
  if(FL.q.trim()===q)flRefresh(false);
};
let onlT;
document.addEventListener('input',e=>{if(e.target.id!=='fq'||!syncOn())return;clearTimeout(onlT);onlT=setTimeout(()=>{if(FL.q.trim().length>=2)onlineSearch()},550)});
function openFoodConn(){
  NAV_DIR=1;openSheet(`${sheetHead('Food <em>search</em>','conn')}${needSrv()}
    <div class="about"><p>When your server is connected, Log food also searches <b>USDA FoodData Central</b> (around 400,000 branded and generic foods) and <b>Open Food Facts</b> (millions of packaged foods) as you type, below the built-in list.</p>
    <p>It works with USDA’s shared demo key, but that’s limited to about 30 searches an hour. A free personal key gives 1,000 an hour: sign up at <a href="https://fdc.nal.usda.gov/api-key-signup" target="_blank" rel="noopener">fdc.nal.usda.gov/api-key-signup</a> (it’s emailed instantly) and paste it here.</p></div>
    <label class="fld" for="fdcKey"><span>USDA API key</span><input id="fdcKey" autocomplete="off" placeholder="Paste your key"></label>
    <div class="sh-actions" style="margin-top:0"><button class="primary" id="fdcSave" style="flex:1">Save key</button></div>`);
}
document.addEventListener('click',async e=>{const b=e.target.closest('#fdcSave');if(!b)return;e.stopImmediatePropagation();const k=$('#fdcKey').value.trim();if(!k){toast('Paste the key first');return}if(await putConfig({fdcKey:k}))toast('Key saved. Food search now uses it.')},true);

/* ---------- tab bar: press, hold and slide — the selector turns into a glass lens that follows your finger.
   Works along the bottom bar (phone upright) and down the side rail (sideways, iPad, laptop). ---------- */
(function(){
  const nav=document.querySelector('nav.tabs'),ind=document.getElementById('ind');if(!nav||!ind)return;
  let g=null,raf=0,x=0,v=0,tx=0,w=0,suppress=false,mag=null,VERT=false;
  const btns=()=>[...document.querySelectorAll('#tabs button')];
  const pos=b=>VERT?b.offsetTop:b.offsetLeft,len=b=>VERT?b.offsetHeight:b.offsetWidth,ptr=e=>VERT?e.clientY:e.clientX;
  const bounds=()=>{const b=btns();return[pos(b[0]),pos(b[b.length-1])+len(b[b.length-1])-w]};
  const under=c=>{let best=null,bd=1e9;for(const b of btns()){const d=Math.abs(c-(pos(b)+len(b)/2));if(d<bd){bd=d;best=b}}return best};
  const tr=(p,a,b)=>VERT?`translateY(${p.toFixed(2)}px) scale(${b.toFixed(3)},${a.toFixed(3)})`:`translateX(${p.toFixed(2)}px) scale(${a.toFixed(3)},${b.toFixed(3)})`;
  function frame(){
    const a=.22,d=.62;v=(v+(tx-x)*a)*d;x+=v;                          /* damped spring toward the finger */
    const sp=Math.min(1,Math.abs(v)/14),along=(VERT?1.42:1.62)+sp*.16,across=(VERT?1.3:1.36)-sp*.1;   /* stretch along the direction of travel */
    ind.style.transform=tr(x,along,across);
    if(mag){const sx=VERT?across:along,sy=VERT?along:across;   /* the copy inside lines up with the real bar; what you see through the lens is a steady 1.2× */
      mag.style.transformOrigin=VERT?`${mag.dataset.cx}px ${(x+w/2).toFixed(1)}px`:`${(x+w/2).toFixed(1)}px ${mag.dataset.cy}px`;
      mag.style.transform=`${VERT?`translateY(${(-x).toFixed(2)}px)`:`translateX(${(-x).toFixed(2)}px)`} scale(${(1.2/sx).toFixed(3)},${(1.2/sy).toFixed(3)})`}
    const u=under(x+w/2);btns().forEach(b=>b.classList.toggle('under',b===u));
    if(g&&g.lens||Math.abs(v)>.05||Math.abs(tx-x)>.3)raf=requestAnimationFrame(frame);else raf=0;
  }
  function buildMag(){mag?.remove();mag=document.createElement('span');mag.className='lmag';mag.setAttribute('aria-hidden','true');
    const top=ind.offsetTop,left=ind.offsetLeft;mag.dataset.cy=(top+ind.offsetHeight/2).toFixed(1);mag.dataset.cx=(left+ind.offsetWidth/2).toFixed(1);
    mag.style.cssText=VERT?`width:${nav.clientWidth}px;height:${nav.clientHeight}px;left:${-left}px;top:0`:`width:${nav.clientWidth}px;height:${nav.clientHeight}px;top:${-top}px`;
    for(const b of btns()){const c=document.createElement('span');c.className='lbtn';c.innerHTML=b.innerHTML;c.style.cssText=`left:${b.offsetLeft}px;top:${b.offsetTop}px;width:${b.offsetWidth}px;height:${b.offsetHeight}px`;mag.appendChild(c)}
    ind.appendChild(mag)}
  function startLens(){if(!g||g.lens)return;g.lens=true;buildMag();try{nav.setPointerCapture(g.id)}catch(err){}nav.classList.add('lensing');ind.classList.add('lens');ind.getAnimations?.().forEach(a=>a.cancel());
    try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}if(!raf)raf=requestAnimationFrame(frame)}
  nav.addEventListener('pointerdown',e=>{
    if(noMotion()||e.button>0)return;const b=e.target.closest('#tabs button');if(!b)return;
    VERT=RAIL();w=VERT?ind.offsetHeight:ind.offsetWidth;x=Number(VERT?ind.dataset.y:ind.dataset.x);if(!isFinite(x))x=pos(b);v=0;const r=nav.getBoundingClientRect();
    g={id:e.pointerId,s:ptr(e),r,lens:false,t:setTimeout(startLens,220)};
    tx=Math.max(bounds()[0],Math.min(bounds()[1],ptr(e)-(VERT?r.top:r.left)-w/2));
  });
  nav.addEventListener('pointermove',e=>{
    if(!g||e.pointerId!==g.id)return;
    const[lo,hi]=bounds();tx=Math.max(lo-10,Math.min(hi+10,ptr(e)-(VERT?g.r.top:g.r.left)-w/2));   /* a little rubber-band past the ends */
    if(!g.lens&&Math.abs(ptr(e)-g.s)>6){clearTimeout(g.t);startLens()}
  });
  function end(e){
    if(!g||(e&&e.pointerId!==g.id))return;clearTimeout(g.t);const was=g.lens;g=null;
    if(!was)return;
    suppress=true;setTimeout(()=>suppress=false,80);
    const[lo,hi]=bounds();const fromT=ind.style.transform;
    /* the tab under your FINGER wins (the lens trails it on a spring), then the lens eases into that tab instead of snapping */
    const b=under(Math.max(lo,Math.min(hi,tx))+w/2);x=Math.max(lo,Math.min(hi,x));cancelAnimationFrame(raf);raf=0;
    btns().forEach(z=>z.classList.remove('under'));
    ind.style.transform=VERT?`translateY(${x.toFixed(2)}px)`:`translateX(${x.toFixed(2)}px)`;if(VERT)ind.dataset.y=x;else ind.dataset.x=x;
    ind.classList.remove('lens');nav.classList.remove('lensing');const m=mag;mag=null;setTimeout(()=>m?.remove(),260);
    if(b&&b.dataset.tab!==state.tab){const ks=Object.keys(TABS),dir=Math.sign(ks.indexOf(b.dataset.tab)-ks.indexOf(state.tab));state.tab=b.dataset.tab;if(b.dataset.tab!=='mind')state.folder=null;SC.scrollTop=0;render(true,false,dir);tick()}
    else moveInd(true);
    ind.getAnimations?.().forEach(a=>a.cancel());const toT=ind.style.transform;
    try{ind.animate([{transform:fromT},{transform:toT}],{duration:440,easing:'cubic-bezier(.22,1.15,.36,1)'})}catch(err){}
  }
  nav.addEventListener('pointerup',end);nav.addEventListener('pointercancel',end);
  nav.addEventListener('click',e=>{if(suppress){e.stopPropagation();e.preventDefault();suppress=false}},true);
})();

/* ===================== all-day items (Canvas assignments etc.) ===================== */
const extDone=()=>(db.extDone=db.extDone||{});
const isExtDone=e=>!!extDone()[e.xid||String(e.id).replace(/^ext:/,'')];
function cleanExtTitle(t){const m=/^(.*?)\s*\[([^\]]+)\]\s*$/.exec(t||'');return m?{title:m[1],course:m[2].replace(/_\d{4,}.*$/,'').replace(/_/g,' ')}:{title:t||'(busy)',course:''}}
function allDayStrip(days,wide){
  const cols=days.map(d=>calItems(d).filter(e=>e.allDay));
  if(!cols.some(c=>c.length))return'';
  return`<div class="adstrip${wide?' wide':''}" style="grid-template-columns:28px ${days.length===7?wkCols(days):`repeat(${days.length},minmax(0,1fr))`}"><span class="adl">all<br>day</span>${cols.map(c=>`<div>${c.slice(0,wide?6:3).map(e=>`<button class="adchip${isExtDone(e)?' done':''}" data-open="${esc(e.id)}" style="--c:${calColor(e.cal)}" aria-label="${esc(e.title)}">${esc(e.title)}</button>`).join('')}${c.length>(wide?6:3)?`<span class="admore">+${c.length-(wide?6:3)}</span>`:''}</div>`).join('')}</div>`;
}
const calColor=id=>((SYNC.cals||[]).find(c=>c.id===id)||{}).color||'#6FC3F0';
function extDue(fromDays,toDays){const out=[];for(let i=fromDays;i<=toDays;i++){const d=addDays(i);extOn(d).filter(e=>e.allDay&&e.date===d&&!isExtDone(e)&&(e.start===''||true)).forEach(e=>{if(!out.some(x=>x.xid===e.xid))out.push({...e,due:d})})}return out}

/* ===================== adaptive calorie target ===================== */
/* expenditure = average intake − (Δ trend weight × 3,500 kcal/lb) ÷ days,  target = expenditure + goal rate × 3,500 ÷ 7 */
function energyModel(days=21){
  const end=today(),start=addDays(-days),food=of('food').filter(e=>e.date&&e.date>=start&&e.date<end);
  const byDay={};food.forEach(e=>byDay[e.date]=(byDay[e.date]||0)+num(e.kcal));
  const logged=Object.keys(byDay).filter(d=>byDay[d]>=600);  /* ignore days that were clearly not fully logged */
  const tr=trendSeries(weights()).filter(x=>x.date>=start);
  if(logged.length<10||tr.length<2)return{ok:false,logged:logged.length,weighIns:tr.length,need:'10 fully logged days and 2+ weigh-ins in the last 3 weeks'};
  const span=Math.max(7,(new Date(tr[tr.length-1].date)-new Date(tr[0].date))/864e5);
  const avgIn=logged.reduce((s,d)=>s+byDay[d],0)/logged.length,dTrend=tr[tr.length-1].t-tr[0].t;
  const tdee=avgIn-dTrend*3500/span,rate=num(db.settings.goalRate||0),target=tdee+rate*3500/7;
  return{ok:true,avgIn,dTrend,span,tdee,target,rate,logged:logged.length};
}
function adaptCheck(){
  const g=db.settings;if(!g.adaptive)return;if(g.adaptAt&&Date.now()-g.adaptAt<6*864e5)return;
  const m=energyModel();if(!m.ok)return;
  let next=Math.round(Math.max(1200,Math.min(5000,m.target))/10)*10;const prev=g.kcal;next=Math.max(prev-250,Math.min(prev+250,next));
  g.adaptAt=Date.now();g.kcalHist=[...(g.kcalHist||[]).slice(-11),{d:today(),k:next,tdee:Math.round(m.tdee)}];
  if(next!==prev){g.kcal=next;save();render(false);toast(`Weekly check-in: calorie target ${prev>next?'down':'up'} to ${fmtN(next)} (you burn about ${fmtN(m.tdee)}/day)`)}else save();
}
function energyCard(){
  const m=energyModel(),g=db.settings;
  if(!m.ok)return section('Energy <em>expenditure</em>',`<div class="card-s rvcard"><p class="small" style="margin:0">Life estimates what you burn from your trend weight and food log once it has ${esc(m.need)} (you have ${m.logged} logged days, ${m.weighIns} weigh-ins).</p></div>`);
  return section('Energy <em>expenditure</em>',`<div class="card-s rvcard">
    <div class="rvgrid"><div><b class="num">${fmtN(m.tdee)}</b><span>kcal/day you burn</span></div><div><b class="num">${fmtN(m.avgIn)}</b><span>avg eaten (${m.logged} days)</span></div><div><b class="num">${m.dTrend>0?'+':'−'}${Math.abs(m.dTrend).toFixed(1)}</b><span>lb trend, ${Math.round(m.span)} days</span></div></div>
    <p class="small" style="margin:0">Burn = ${fmtN(m.avgIn)} − (${m.dTrend.toFixed(2)} lb × 3,500) ÷ ${Math.round(m.span)} days. ${g.adaptive?`Your target updates weekly toward ${m.rate>0?'+':''}${m.rate} lb/week: <b>${fmtN(Math.round(m.target/10)*10)} kcal</b>.`:'Turn on <b>Adaptive target</b> in Settings → Goals to update your calories from this every week.'}</p></div>`);
}

/* ===================== focus timer (Pomodoro) =====================
   Pomodoro technique: work in focused blocks (default 25 min), short break (5) after each,
   long break (15) after every 4th block. Everything is adjustable; a plain single timer is also there. */
const FOCUS=()=>db.focusNow||null;
const PDEF={mode:'pomo',focus:25,short:5,long:15,rounds:4,autoBreak:true,autoFocus:false,single:25};
const PS=()=>({...PDEF,...(db.settings.pomo||{})});
const fmtDur=min=>{const m=Math.round(num(min)*10)/10;if(m<1)return`${Math.max(0,Math.round(m*60))} sec`;if(m<60)return`${Math.round(m)} min`;const h=Math.floor(m/60),r=Math.round(m%60);return r?`${h} h ${r} min`:`${h} h`};
const fmtDurS=min=>{const m=num(min);if(m<=0)return'0m';if(m<1)return`${Math.max(0,Math.round(m*60))}s`;if(m<60)return`${Math.round(m)}m`;return`${(m/60).toFixed(1)}h`};
const PHASE={focus:['Focus','#F06D44'],short:['Short break','#86CFA0'],long:['Long break','#6FC3F0'],ready:['Ready','#A39C8E']};
function phaseLen(f,ph){const p=f.cfg;return ph==='focus'?(f.mode==='single'?p.single:p.focus):ph==='short'?p.short:ph==='long'?p.long:0}
function focusLeft(){const f=FOCUS();if(!f||f.phase==='ready')return 0;if(f.paused!=null)return f.paused;return Math.max(0,f.pStart+phaseLen(f,f.phase)*6e4-Date.now())}
function focusElapsedNow(f){if(!f||f.phase!=='focus')return 0;const len=phaseLen(f,'focus')*6e4;return Math.max(0,Math.min(len,len-(f.paused!=null?f.paused:Math.max(0,f.pStart+len-Date.now()))))}

function openFocusStart(ref){
  if(FOCUS())return openFocusRun();
  const r=ref?find(ref):null,opts=[...of('task').filter(e=>!e.done),...of('project').filter(e=>e.status!=='Done')].slice(0,30),p=PS();
  const step=(k,lab,min,max,st)=>`<div class="pstep"><span>${lab}</span><div class="stp"><button data-pstep="${k}|-${st}|${min}|${max}" aria-label="Less">−</button><b class="num" id="ps_${k}">${p[k]}</b><i>min</i><button data-pstep="${k}|${st}|${min}|${max}" aria-label="More">+</button></div></div>`;
  const tg=(k,lab)=>`<button class="ptog" data-ptog="${k}" aria-pressed="${!!p[k]}"><span>${lab}</span><i></i></button>`;
  const w=focusWeek(),td=of('focus').filter(e=>e.date===today()).reduce((s,e)=>s+num(e.minutes),0);
  openSheet(`${sheetHead('<em>Focus</em> · Pomodoro')}
    <div class="fcstat"><div><b class="num">${fmtDurS(td)}</b><span>today</span></div><div><b class="num">${fmtDurS(w.total)}</b><span>this week</span></div><button class="link" id="fcLog">${ic('list')}Log</button></div>
    <label class="fld" for="fcRef"><span>Working on</span>${selectHTML('fcref',[['','Something else'],...opts.map(e=>[e.id,`${e.type==='project'?'Project':'Task'}: ${e.title}`])],r?r.id:'','fcRef')}</label>
    <label class="fld" for="fcLabel"><span>Label (optional)</span><input id="fcLabel" placeholder="e.g. Problem set 4" value=""></label>
    <div class="seg2" id="fcMode" style="margin-bottom:14px"><button data-fcmode="pomo" aria-pressed="${p.mode==='pomo'}">Pomodoro</button><button data-fcmode="single" aria-pressed="${p.mode==='single'}">Single timer</button></div>
    <div id="fcPomo" ${p.mode==='pomo'?'':'hidden'}><div class="card-s pcard">${step('focus','Focus',5,120,5)}${step('short','Short break',1,30,1)}${step('long','Long break',5,60,5)}<div class="pstep"><span>Rounds before long break</span><div class="stp"><button data-pstep="rounds|-1|1|8" aria-label="Less">−</button><b class="num" id="ps_rounds">${p.rounds}</b><i></i><button data-pstep="rounds|1|1|8" aria-label="More">+</button></div></div>${tg('autoBreak','Start breaks automatically')}${tg('autoFocus','Start next focus automatically')}</div></div>
    <div id="fcSingle" ${p.mode==='single'?'':'hidden'}><div class="card-s pcard">${step('single','Length',5,240,5)}</div></div>
    <div class="sh-actions"><button class="primary" id="fcGo" style="flex:1">${ic('play')}Start</button></div>
    <p class="small">Your phone gets a notification when each block ends, even with Life closed (needs notifications on).</p>`);
}
function startFocus(){
  const ref=$('#sheetBody input[name=fcref]').value,lbl=$('#fcLabel').value.trim(),p=PS(),r=ref?find(ref):null;
  db.focusNow={id:uid(),started:Date.now(),label:lbl||(r?r.title:'Focus'),ref:ref||'',mode:p.mode,cfg:p,phase:'focus',round:1,pStart:Date.now(),paused:null,focusMs:0,done:0};
  save();pushSchedule(true);closeSheet();setTimeout(openFocusRun,200);
}
/* move to the next phase when one ends */
function advanceFocus(){
  const f=FOCUS();if(!f)return;
  if(f.phase==='focus'){f.focusMs+=phaseLen(f,'focus')*6e4;f.done++;
    if(f.mode==='single'){save();return focusReview(true)}
    const nx=f.done%f.cfg.rounds===0?'long':'short';
    if(f.cfg.autoBreak){f.phase=nx;f.pStart=Date.now();f.paused=null}else{f.phase='ready';f.nextPhase=nx}
    notifyLocal(`Block ${f.done} done`,`Take ${phaseLen(f,nx)} min.`);
  }else if(f.phase==='short'||f.phase==='long'){
    if(f.cfg.autoFocus){f.phase='focus';f.round++;f.pStart=Date.now();f.paused=null}else{f.phase='ready';f.nextPhase='focus'}
    notifyLocal('Break over','Ready for the next block?');
  }
  save();pushSchedule(true);tick();paintFocus();
}
function notifyLocal(t,b){try{if(document.hidden)return;toast(`${t} · ${b}`)}catch(e){}}

/* full-screen timer: nothing closes it by accident; ⌄ hides it into a small pill */
function openFocusRun(){
  const f=FOCUS();if(!f)return openFocusStart();
  if(!wrap.hidden)closeSheet();
  let v=$('#fcView');if(!v){v=document.createElement('div');v.id='fcView';v.setAttribute('role','dialog');v.setAttribute('aria-label','Focus timer');document.body.appendChild(v)}
  v.innerHTML=`<div class="fv-top"><button class="fv-btn" id="fcHide" aria-label="Minimize">${ic('chev','i chev d')}</button><span class="cap" id="fvMode"></span><button class="fv-btn" id="fcLog2" aria-label="Focus log">${ic('list')}</button></div>
    <div class="fv-label">${esc(f.label)}</div>
    <div class="fv-ring"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="90" class="bg"/><circle cx="100" cy="100" r="90" class="fg" id="fcArc" pathLength="1000" stroke-dasharray="1000 1000"/></svg>
      <div class="fv-mid"><span class="fv-ph" id="fvPh"></span><b class="num" id="fcT">--:--</b><span class="fv-dots" id="fvDots"></span></div></div>
    <div class="fv-acts" id="fvActs"></div>
    <div class="fv-foot" id="fvFoot"></div>`;
  v.hidden=false;requestAnimationFrame(()=>v.classList.add('on'));pill();paintFocus();
  clearInterval(fcTimer);fcTimer=setInterval(focusTick,500);
}
let fcTimer=null;
function hideFocus(){const v=$('#fcView');if(!v)return;v.classList.remove('on');setTimeout(()=>{if(!v.classList.contains('on'))v.hidden=true},320);pill()}
function focusTick(){const f=FOCUS();if(!f){clearInterval(fcTimer);pill();return}if(f.phase!=='ready'&&f.paused==null&&focusLeft()<=0){advanceFocus();return}paintFocus(true);pill()}
function paintFocus(light){
  const f=FOCUS(),v=$('#fcView');if(!f||!v||v.hidden||!$('#fcT'))return;
  const ph=f.phase==='ready'?'ready':f.phase,len=phaseLen(f,ph)*6e4,ms=focusLeft(),s=Math.ceil(ms/1000);
  v.style.setProperty('--pc',PHASE[ph][1]);
  $('#fcT').textContent=f.phase==='ready'?`${phaseLen(f,f.nextPhase)}:00`:`${Math.floor(s/60)}:${pad(s%60)}`;
  $('#fcArc').setAttribute('stroke-dasharray',`${f.phase==='ready'?1000:(1000*ms/Math.max(1,len)).toFixed(1)} 1000`);
  $('#fvPh').textContent=f.phase==='ready'?`Up next: ${PHASE[f.nextPhase][0].toLowerCase()}`:f.paused!=null?`${PHASE[ph][0]} · paused`:PHASE[ph][0];
  $('#fvMode').textContent=f.mode==='single'?'Single timer':`Pomodoro · round ${((f.round-1)%f.cfg.rounds)+1} of ${f.cfg.rounds}`;
  $('#fvDots').innerHTML=f.mode==='single'?'':[...Array(f.cfg.rounds)].map((_,i)=>`<i class="${i<f.done%f.cfg.rounds||(f.done&&f.done%f.cfg.rounds===0&&f.phase==='long')?'on':''}"></i>`).join('');
  const tot=f.focusMs+focusElapsedNow(f);
  $('#fvFoot').textContent=`${fmtDur(tot/6e4)} focused · ${f.done} block${f.done===1?'':'s'} done`;
  if(light&&$('#fvActs').dataset.k===`${f.phase}|${f.paused!=null}`)return;
  $('#fvActs').dataset.k=`${f.phase}|${f.paused!=null}`;
  $('#fvActs').innerHTML=f.phase==='ready'
    ?`<button class="fv-main" id="fcNext">${ic('play')}Start ${PHASE[f.nextPhase][0].toLowerCase()}</button><div class="fv-row"><button class="fv-sec" id="fcSkip">${f.nextPhase==='focus'?'Skip':'Skip break'}</button><button class="fv-sec" id="fcStop">Finish</button></div>`
    :`<button class="fv-main" id="fcPause">${f.paused!=null?`${ic('play')}Resume`:`${ic('pause')}Pause`}</button><div class="fv-row"><button class="fv-sec" id="fcSkip">${f.phase==='focus'?'Skip to break':'Skip break'}</button><button class="fv-sec" id="fcStop">Finish</button></div>`;
}
/* small floating timer on every screen while a session runs */
function pill(){
  const f=FOCUS(),v=$('#fcView'),show=f&&(!v||v.hidden||!v.classList.contains('on'));let p=$('#fcPill');
  if(!show){if(p)p.remove();return}
  if(!p){p=document.createElement('button');p.id='fcPill';p.setAttribute('aria-label','Open focus timer');document.body.appendChild(p);p.addEventListener('click',e=>{e.stopPropagation();openFocusRun()})}
  const ph=f.phase==='ready'?'ready':f.phase,s=Math.ceil(focusLeft()/1000);p.style.setProperty('--pc',PHASE[ph][1]);
  p.innerHTML=`<i></i><span>${f.phase==='ready'?'Ready':esc(PHASE[ph][0])}</span><b class="num">${f.phase==='ready'?'▶':`${Math.floor(s/60)}:${pad(s%60)}`}${f.paused!=null?' ⏸':''}</b>`;
}
function skipPhase(){const f=FOCUS();if(!f)return;
  if(f.phase==='focus'){const el=focusElapsedNow(f);f.focusMs+=el;f.done++;const nx=f.mode==='single'?null:(f.done%f.cfg.rounds===0?'long':'short');if(!nx){save();return focusReview(true)}f.phase=nx;f.pStart=Date.now();f.paused=null}
  else if(f.phase==='ready'){if(f.nextPhase==='focus'){f.phase='focus';f.round++;f.pStart=Date.now();f.paused=null}else{f.phase='focus';f.round++;f.pStart=Date.now();f.paused=null}}
  else{f.phase='focus';f.round++;f.pStart=Date.now();f.paused=null}
  save();pushSchedule(true);paintFocus()}
/* finish: rate how it went, then it's saved to your focus log */
function focusReview(auto){
  const f=FOCUS();if(!f)return;if(f.phase==='focus'&&!auto){f.focusMs+=focusElapsedNow(f);f.phase='ready';f.nextPhase='focus'}f.ended=f.ended||Date.now();f.paused=null;save();pushSchedule(true);
  const v=$('#fcView');if(!v||v.hidden)openFocusRun();
  const min=f.focusMs/6e4;
  $('#fcView').innerHTML=`<div class="fv-top"><span></span><span class="cap">Session done</span><span></span></div>
    <div class="fv-done"><b class="num">${esc(fmtDur(min))}</b><span>focused on ${esc(f.label)} · ${f.done} block${f.done===1?'':'s'}</span></div>
    <div class="cap" style="text-align:center;margin:18px 0 10px">How focused were you?</div>
    <div class="fv-rate" id="fvRate">${[['1','😵'],['2','😕'],['3','🙂'],['4','😀'],['5','🔥']].map(([n,e])=>`<button data-frate="${n}" aria-pressed="false" aria-label="${n} of 5"><span>${e}</span><small>${n}</small></button>`).join('')}</div>
    <label class="fld" for="fvNote" style="margin:16px 0 0"><span>What did you get done? (optional)</span><textarea id="fvNote" rows="2" placeholder="e.g. Finished Q1–Q3"></textarea></label>
    <div class="fv-acts"><button class="fv-main" id="fcSave">${ic('check')}Save to log</button><div class="fv-row"><button class="fv-sec" id="fcCancel">Discard</button></div></div>`;
}
function finishFocus(discard){
  const f=FOCUS();if(!f)return;db.focusNow=null;clearInterval(fcTimer);
  const min=Math.round(f.focusMs/6e3)/10;
  if(!discard&&min>0){const r=f.ref?find(f.ref):null,rt=$('#fvRate [aria-pressed="true"]');
    db.entries.push({id:uid(),type:'focus',title:f.label,ref:f.ref,refType:r?r.type:'',project:r?(r.type==='project'?r.title:(typeof projLabel==='function'?projLabel(r):r.project)||''):'',minutes:min,blocks:f.done,rating:rt?+rt.dataset.frate:'',notes:($('#fvNote')||{}).value||'',start:f.started,end:f.ended||Date.now(),mode:f.mode,date:iso(new Date(f.started)),created:Date.now()})}
  save();pushSchedule(true);hideFocus();pill();render(false);
  if(!discard&&min>0){tick();toast(`${fmtDur(min)} of focus saved`)}else if(!discard)toast('Nothing to save yet');
}
function openFocusLog(){
  const all=of('focus').slice().sort((a,b)=>(b.start||b.created||0)-(a.start||a.created||0)),w=focusWeek(),rated=all.filter(e=>e.rating),avg=rated.length?(rated.reduce((s,e)=>s+num(e.rating),0)/rated.length):0;
  const byDay={};all.slice(0,80).forEach(e=>{(byDay[e.date]=byDay[e.date]||[]).push(e)});
  const t=ms=>ms?new Date(ms).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'';
  NAV_DIR=1;openSheet(`${sheetHead('Focus <em>log</em>')}
    <div class="fcstat"><div><b class="num">${fmtDurS(w.total)}</b><span>this week</span></div><div><b class="num">${w.n}</b><span>sessions</span></div><div><b class="num">${avg?avg.toFixed(1):'–'}</b><span>avg focus /5</span></div></div>
    ${w.by.length?`<div class="cap" style="margin:6px 0 8px">This week by task</div><div class="card-s pcard">${w.by.slice(0,6).map(([k,m])=>`<div class="fbar"><span>${esc(k)}</span><i style="--w:${Math.round(m/w.by[0][1]*100)}%"></i><b class="num">${fmtDurS(m)}</b></div>`).join('')}</div>`:''}
    ${Object.keys(byDay).length?Object.entries(byDay).map(([d,l])=>`<div class="cap" style="margin:16px 0 8px">${esc(dayDiff(d)===0?'Today':dayDiff(d)===-1?'Yesterday':fmtLong(d))} · ${fmtDurS(l.reduce((s,e)=>s+num(e.minutes),0))}</div>${l.map(e=>`<button class="trow flog" data-open="${esc(e.id)}"><span class="fl-main"><b>${esc(e.title||'Focus')}</b><small>${esc([t(e.start),e.blocks?`${e.blocks} block${e.blocks==1?'':'s'}`:'',e.notes].filter(Boolean).join(' · '))}</small></span><span class="fl-r"><b class="num">${fmtDurS(e.minutes)}</b>${e.rating?`<small>${['','😵','😕','🙂','😀','🔥'][e.rating]||''}</small>`:''}</span></button>`).join('')}`).join(''):'<p class="hint">Finished sessions show up here with how long you focused and how it went.</p>'}`);
}
function focusWeek(off=0){const days=weekRange(off),a=days[0],z=days[6];const f=of('focus').filter(e=>e.date>=a&&e.date<=z);const by={};f.forEach(e=>{const k=e.project||e.title||'Focus';by[k]=(by[k]||0)+num(e.minutes)});return{total:f.reduce((s,e)=>s+num(e.minutes),0),by:Object.entries(by).sort((x,y)=>y[1]-x[1]),n:f.length}}
function focusSection(){
  const w=focusWeek();
  return section('Focus <em>this week</em>',`<div class="card-s rvcard"><div class="rvgrid"><div><b class="num">${fmtDurS(w.total)}</b><span>${w.n} session${w.n===1?'':'s'}</span></div>${w.by.slice(0,2).map(([k,m])=>`<div><b class="num">${fmtDurS(m)}</b><span>${esc(k)}</span></div>`).join('')}</div><div class="sh-actions" style="margin:4px 0 0"><button class="secondary" data-focus="" style="flex:1">${ic('play')}${FOCUS()?'Open timer':'Start Pomodoro'}</button><button class="secondary" id="fcLog3">${ic('list')}Log</button></div></div>`,`<button class="link" data-focus="">${ic('plus')}Focus</button>`);
}

/* ===================== habits ===================== */
const habits=()=>(db.habits=db.habits||[]);
const hlog=()=>(db.hlog=db.hlog||{});
const hCount=(h,d)=>((hlog()[d]||{})[h.id])||0;
function hStreak(h){let n=0;for(let i=0;i<400;i++){const d=addDays(-i);if(hCount(h,d)>=h.target)n++;else if(i===0)continue;else break}return n}
function habitSection(){
  const hs=habits(),td=today();
  if(!hs.length)return section('<em>Habits</em>',`<div class="card-s rvcard"><p class="small" style="margin:0 0 10px">Track small daily things in one tap. Pick as many as you like.</p>${habitChips(6)}<button class="link" id="hEdit2" style="margin-top:10px">${ic('plus')}More habits or your own</button></div>`);
  return section('<em>Habits</em>',`<div class="habits">${hs.map(h=>{const c=hCount(h,td),p=Math.min(1,c/h.target),s=hStreak(h);
    return`<button class="habit${p>=1?' on':''}" data-habit="${esc(h.id)}" aria-label="${esc(h.name)}, ${c} of ${h.target}"><span class="hring" style="--p:${(p*100).toFixed(0)}%"><span>${hIco(h)}</span></span><b>${esc(h.name)}</b><small>${h.target>1?`${c}/${h.target}`:p>=1?'Done':'Tap when done'}${s>1?` · ${s}-day streak`:''}</small></button>`}).join('')}<button class="habit hmore" id="hEdit" aria-label="Add or edit habits"><span class="hring" style="--p:0%"><span>${ic('plus')}</span></span><b>Add</b><small>More habits</small></button></div>`,`<button class="link" id="hEdit2">${ic('edit')}Edit</button>`);
}
const HABIT_SUGG=[['i:droplet','Water',8],['i:pill','Creatine',1],['i:bed','Sleep 7h+',1],['i:book2','Read',1],['i:footprints','10k steps',1],['i:dumbbell','Gym',1],['i:flower','Meditate',1],['i:activity','Stretch',1],['i:pen','Journal',1],['i:salad','Veggies',3],['i:x2','No sugar',1],['i:pill','Vitamins',1],['i:sparkle','Floss',1],['i:smartphone','No phone in bed',1],['i:sunrise','Up by 8',1],['i:idea','Study 1h',1]];
const HICONS=['droplet','pill','bed','book2','footprints','dumbbell','flower','activity','pen','salad','x2','sparkle','smartphone','sunrise','idea','coffee','music','money','star','flame'];
function hIco(h){const v=String(h&&h.icon||'');const n=v.startsWith('i:')?v.slice(2):(typeof EMO!=='undefined'&&EMO[v])||'hdot';return`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]||P.hdot||''}</svg>`}
function habitChips(max){const have=new Set(habits().map(h=>h.name.toLowerCase()));const l=HABIT_SUGG.filter(([,n])=>!have.has(n.toLowerCase())).slice(0,max||99);
  return l.length?`<div class="hsugg">${l.map(([e,n,t])=>`<button class="chip" data-hadd="${esc(e)}|${esc(n)}|${t}">${hIco({icon:e})} ${esc(n)}${t>1?` <small>${t}×</small>`:''}</button>`).join('')}</div>`:''}
function openHabits(){
  const body=`${sheetHead('<em>Habits</em>')}
    ${habits().map(h=>`<div class="trow hrow" style="cursor:default"><span class="hico">${hIco(h)}</span><span class="hmain"><b>${esc(h.name)}</b><small>${h.target}× a day · ${hStreak(h)}-day streak</small></span><button class="link" data-hdel="${esc(h.id)}">Remove</button></div>`).join('')||'<p class="hint">No habits yet.</p>'}
    ${habitChips()?`<div class="set-grp">Quick add</div>${habitChips()}`:''}
    <div class="set-grp">Your own</div>
    <div class="qa" style="grid-template-columns:minmax(0,1fr) 90px"><div class="fld hicop"><span>Icon</span><input type="hidden" id="hIco" value="i:droplet"><div class="hicog">${HICONS.map((n,i)=>`<button type="button" data-hico="${n}" aria-label="${n}" aria-pressed="${!i}"><svg class="i" viewBox="0 0 24 24">${P[n]||''}</svg></button>`).join('')}</div></div><label class="fld" for="hName"><span>Name</span><input id="hName" placeholder="e.g. Stretch"></label><label class="fld" for="hT"><span>Times/day</span><input id="hT" type="number" inputmode="numeric" value="1"></label></div>
    <div class="sh-actions" style="margin-top:0"><button class="primary" id="hSave" style="flex:1">Add habit</button></div>
    <p class="small">Tap a habit on Today to count it. Tapping a finished habit resets that day.</p>`;
  if(!wrap.hidden&&wrap.classList.contains('open')&&$('#sheetBody #hSave'))$('#sheetBody').innerHTML=body;else openSheet(body);
}

/* ===================== job applications ===================== */
const STAGES=['Saved','Applied','Assessment','Interview','Offer','Rejected'];
function viewJobs(){
  const a=of('job'),by=s=>a.filter(e=>(e.stage||'Applied')===s);
  const active=a.filter(e=>!['Offer','Rejected'].includes(e.stage||'Applied')).length,resp=a.filter(e=>['Assessment','Interview','Offer'].includes(e.stage)).length,applied=a.filter(e=>e.stage!=='Saved').length;
  let h=chipsSub('work')+heroBanner('Job search',`${active}`,`active application${active===1?'':'s'}${applied?` · <b>${Math.round(resp/applied*100)}%</b> got a response`:''}`,STAGES.slice(1,5).map(s=>[s,by(s).length]),'#9DB4FF',
    `<div class="hero-actions"><button class="pill light" data-add="job">${ic('plus')}Add application</button></div>`);
  const up=a.filter(e=>e.next&&dayDiff(e.next)>=0&&!['Offer','Rejected'].includes(e.stage)).sort((x,y)=>x.next.localeCompare(y.next));
  if(up.length)h+=section('Coming <em>up</em>',list(up,''));
  for(const s of ['Interview','Assessment','Offer','Applied','Saved'])if(by(s).length)h+=section(s,list(by(s).sort(byDateDesc),''));
  if(by('Rejected').length)h+=`<details class="sec"><summary class="sec-h"><h2>Rejected · ${by('Rejected').length}</h2></summary>${list(by('Rejected'),'')}</details>`;
  return a.length?h:h+emptyBox('Add the roles you apply to and move them through the stages.');
}
function openJob(id){
  const e=find(id);if(!e)return;const st=e.stage||'Applied',hist=e.history||[];
  const html=`<div class="sh-h"><div class="lhs"><span class="cap">Application</span></div><button type="button" class="x" data-close aria-label="Close">${ic('close')}</button></div>
    <div class="dhead">${tileE(e)}<div style="min-width:0"><h3>${esc(e.title||'Company')}</h3><div class="rs" style="margin-top:4px">${esc([e.role,e.date?`applied ${fmtDate(e.date)}`:''].filter(Boolean).join(' · '))}</div></div></div>
    <div class="stages">${STAGES.map(s=>`<button data-jstage="${e.id}|${s}" aria-pressed="${s===st}" class="${s==='Rejected'?'rej':''}">${s}</button>`).join('')}</div>
    ${e.next?`<ul class="kv"><li><span class="cap">Next date</span><b>${esc(fmtLong(e.next))} · ${esc(relDue(e.next))}</b></li></ul>`:''}
    ${e.link?`<p><a class="link" href="${esc(/^https?:/.test(e.link)?e.link:'https://'+e.link)}" target="_blank" rel="noopener">${ic('link')}Open job posting</a></p>`:''}
    ${hist.length?`<div class="cap" style="margin:14px 0 6px">History</div><ul class="rvlist">${hist.slice().reverse().map(x=>`<li>${ic('check')}${esc(x.stage)} · ${esc(fmtDate(x.date))}</li>`).join('')}</ul>`:''}
    ${e.notes?`<div class="cap" style="margin:16px 0 8px">Notes</div><div class="notes">${esc(e.notes)}</div>`:''}
    <div class="sh-actions"><button class="primary" data-edit="${esc(e.id)}">${ic('edit')}Edit</button></div>`;
  if(!wrap.hidden&&wrap.classList.contains('open')&&$('#sheetBody .stages')){$('#sheetBody').innerHTML=html}else openSheet(html);
}

/* ===================== wiring ===================== */
const _openDetail3=openDetail;
openDetail=function(id){const e=find(id);if(e&&e.type==='job')return openJob(id);if(e&&e.type==='focus')return _openDetail2(id);return _openDetail3(id)};
const _openExt=openExt;
openExt=function(xid){_openExt(xid);const v=(CALC.ev||[]).find(x=>x.id===xid);if(!v||!v.allDay)return;const act=$('#sheetBody');if(!act)return;act.insertAdjacentHTML('beforeend',`<div class="sh-actions"><button class="primary" data-xdone="${esc(xid)}" style="flex:1">${extDone()[xid]?'Mark not done':'Mark done'}</button></div>`)};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-xdone],[data-focus],#fcGo,#fcStop,#fcCancel,#fcOpen,#fcHide,#fcPause,#fcNext,#fcSkip,#fcSave,#fcLog,#fcLog2,#fcLog3,[data-fcmode],[data-pstep],[data-ptog],[data-frate],[data-habit],[data-hadd],#hEdit,#hEdit2,#hSave,[data-hdel],[data-jstage],[data-mailjob]');if(!b)return;
  e.stopImmediatePropagation();e.preventDefault();const d=b.dataset;
  if(d.xdone){const x=extDone();if(x[d.xdone])delete x[d.xdone];else{x[d.xdone]=Date.now();tick()}save();closeSheet();render(false);return}
  if(d.focus!==undefined){if(FOCUS())openFocusRun();else openFocusStart(d.focus||null);return}
  if(d.fcmode){const p=PS();p.mode=d.fcmode;db.settings.pomo=p;save();b.parentElement.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));$('#fcPomo').hidden=d.fcmode!=='pomo';$('#fcSingle').hidden=d.fcmode!=='single';return}
  if(d.pstep){const[k,st,mn,mx]=d.pstep.split('|').map((x,i)=>i?+x:x),p=PS();p[k]=Math.max(mn,Math.min(mx,p[k]+st));db.settings.pomo=p;save();const el=$('#ps_'+k);if(el)el.textContent=p[k];return}
  if(d.ptog){const p=PS();p[d.ptog]=!p[d.ptog];db.settings.pomo=p;save();b.setAttribute('aria-pressed',String(p[d.ptog]));return}
  if(d.frate){b.parentElement.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));return}
  if(d.habit){const h=habits().find(x=>x.id===d.habit),td=today(),L=hlog();L[td]=L[td]||{};const c=hCount(h,td);L[td][h.id]=c>=h.target?0:c+1;save();render(false);if(L[td][h.id]>=h.target){tick();const n=$(`[data-habit="${esc(h.id)}"]`);if(n)anim(n,{scale:[.85,1]},{spring:true,k:500,d:12})}return}
  if(d.hadd){const[icon,name,t]=d.hadd.split('|');habits().push({id:uid(),icon,name,target:+t||1});save();render(false);if($('#sheetBody #hSave'))openHabits();toast(`${icon} ${name} added`);return}
  if(d.hdel){db.habits=habits().filter(x=>x.id!==d.hdel);save();render(false);openHabits();return}
  if(d.jstage){const[id,s]=d.jstage.split('|'),j=find(id);if(j.stage!==s){j.stage=s;(j.history=j.history||[]).push({stage:s,date:today()});if(s==='Applied'&&!j.date)j.date=today();delete j.sample;save();render(false);if(s==='Offer'){tick();toast('Offer recorded')}}openJob(id);return}
  if(d.mailjob){const m=(MAILC.items||[]).find(x=>x.id===d.mailjob);if(m){const co=(m.from||'').replace(/<.*>/,'').replace(/["']/g,'').trim()||'Company';db.entries.push({id:uid(),type:'job',title:co,role:m.subject||'',stage:'Applied',date:today(),link:m.link||'',history:[{stage:'Applied',date:today()}],created:Date.now()});save();render(false);toast('Added to job applications')}return}
  switch(b.id){
    case'fcGo':startFocus();return;
    case'fcStop':focusReview(false);return;
    case'fcSave':finishFocus(false);return;
    case'fcCancel':arm(b,'Tap again to discard',()=>finishFocus(true));return;
    case'fcOpen':openFocusRun();return;
    case'fcHide':hideFocus();return;
    case'fcPause':{const f=FOCUS();if(!f)return;if(f.paused!=null){f.pStart=Date.now()-(phaseLen(f,f.phase)*6e4-f.paused);f.paused=null}else f.paused=focusLeft();save();pushSchedule(true);paintFocus();return}
    case'fcNext':case'fcSkip':skipPhase();return;
    case'fcLog':case'fcLog3':openFocusLog();return;
    case'fcLog2':hideFocus();setTimeout(openFocusLog,250);return;
    case'hEdit':case'hEdit2':openHabits();return;
    case'hSave':{const name=$('#hName').value.trim();if(!name){toast('Name the habit');return}habits().push({id:uid(),icon:$('#hIco').value.trim()||'i:hdot',name,target:Math.max(1,Math.min(20,num($('#hT').value)||1))});save();render(false);openHabits();return}
  }
},true);
/* keep the pill and phases moving even when the big timer is hidden */
setInterval(()=>{const f=FOCUS();if(!f){pill();return}if(!$('#fcView')||$('#fcView').hidden){if(f.phase!=='ready'&&f.paused==null&&focusLeft()<=0&&!f.ended)advanceFocus();pill()}},1000);
/* sessions saved by the old timer had no phase info: migrate a running one */
(function(){const f=db.focusNow;if(f&&!f.phase){db.focusNow={id:uid(),started:f.start,label:f.label,ref:f.ref||'',mode:'single',cfg:{...PS(),single:f.dur},phase:'focus',round:1,pStart:f.start,paused:null,focusMs:0,done:0}}
  setTimeout(pill,600)})();

/* ===================== diagnostics: one screen that shows what each connection returns ===================== */
async function openDiag(){
  NAV_DIR=1;openSheet(`${sheetHead('Connection <em>check</em>','conn')}<div id="diagOut"><p class="hint">Checking your server…</p></div>`);
  const out=[],row=(name,ok,detail)=>out.push(`<div class="trow" style="cursor:default;align-items:flex-start"><span>${ok?ic('ok2'):ic('warn2')} ${esc(name)}<small style="white-space:normal;word-break:break-word">${detail}</small></span></div>`);
  const t=async(fn)=>{try{return{v:await fn()}}catch(e){return{e:e.message||String(e)}}};
  const paint=()=>{const el=$('#diagOut');if(el)el.innerHTML=out.join('')+'<p class="small">Screenshot this screen and send it to Claude if something shows a warning.</p>'};
  if(!syncOn()){row('Server',false,'Not connected. Paste your server address in Connections.');return paint()}
  const st=await t(()=>api('/status'));
  if(st.e){row('Server',false,'Can’t reach it: '+esc(st.e));return paint()}
  const c=st.v.connections||{};
  row('Server',true,`${esc(SYNC.url.replace(/^https:\/\//,''))} · ${(st.v.calendars||[]).length} calendars on server · ${st.v.scheduleCount||0} notifications queued`);
  row('Notifications',!!c.pushSubscribed,c.pushSubscribed?'This phone is registered for push.':'This phone isn’t registered. Open Notifications and turn Allow notifications on.');
  const cal=await t(()=>api(`/calendar?from=${addDays(-7)}&to=${addDays(30)}`));
  row('Calendars',!cal.e&&!(cal.v.errors||[]).length,cal.e?esc(cal.e):`${(cal.v.events||[]).length} events in the next month${(cal.v.errors||[]).length?' · errors: '+esc(cal.v.errors.map(x=>x.cal+': '+x.message).join('; ')):''}`);
  paint();
  const ml=await t(()=>api('/mail'));
  const gm=c.gmailUpdated?`Gmail last sent ${ago(c.gmailUpdated)}`:'Gmail script has never sent anything (run syncGmail in Apps Script)';
  row('Email',!ml.e&&!!c.gmailUpdated,ml.e?esc(ml.e):`${(ml.v.items||[]).length} unread · ${gm} · Outlook ${c.outlookMail?'connected':'not connected'}${(ml.v.errors||[]).length?' · errors: '+esc(ml.v.errors.map(x=>x.source+': '+(x.code||'')+' '+x.message).join('; ')):''}${SYNC.mailOn?'':' · “Show unread mail on Today” is OFF in Email'}`);
  paint();
  const hl=await t(()=>api('/health?days=14'));
  const days=hl.v&&hl.v.days||[],last=days[0];
  row('Fitbit / Apple Health',!hl.e&&days.length>0,hl.e?esc(hl.e):`Fitbit ${c.googleHealth?'connected':'NOT connected'} · ${days.length} days of data${last?` · latest ${esc(last.date)}: ${['steps','sleepMin','restingHr','weightLb','kcal'].filter(k=>last[k]!=null).map(k=>k+' '+last[k]).join(', ')||'no values'}`:''}${(hl.v.errors||[]).length?' · errors: '+esc(hl.v.errors.map(x=>x.source+': '+(x.code||'')+' '+(x.message||'')+(x.part?' ('+x.part+')':'')).join('; ')):''}${SYNC.healthOn?'':' · “Use health data” is OFF'}`);
  paint();
  if(!ml.e){MAILC.items=ml.v.items||[];MAILC.at=Date.now();cacheWrite('ishiros.cache.mail',MAILC)}
  if(!hl.e){HC.days=days.length?(await t(()=>api('/health?days=30'))).v?.days||days:days;HC.at=Date.now();cacheWrite('ishiros.cache.health',HC);importHealth()}
  if(!cal.e){CALC.ev=cal.v.events?cleanExt(cal.v.events):CALC.ev;}
  DATA_VER++;render(false);
}
document.addEventListener('click',e=>{const b=e.target.closest('#diagGo');if(!b)return;e.stopImmediatePropagation();openDiag()},true);

/* ===================== startup: orbit → round up → swoosh across revealing Home → final flicker ===================== */
function runSplash(){
  /* wait (briefly) for the greeting font so nothing swaps mid-animation */
  let started=false;const go=()=>{if(started)return;started=true;runSplashNow()};
  try{document.fonts.load('500 40px Newsreader').then(go,go)}catch(e){go()}
  setTimeout(go,450);
}
function runSplashNow(){
  const root=()=>document.documentElement;
  const hiEl=document.getElementById('splashHi');
  hiEl.innerHTML=`<span class="sl1">${esc(GREET)}</span><span class="sl2"><em>${esc(firstName())}</em></span>`;
  const target=$('#hi');if(target)target.style.visibility='hidden';
  const mk=splash.querySelector('.mark');if(mk)mk.style.display='none';
  SC.style.opacity='0';splash.classList.add('go');document.documentElement.classList.remove('rings-on');
  const cv=document.createElement('canvas');cv.id='splashCv';splash.prepend(cv);
  let W=innerWidth,H=innerHeight;const dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;
  const x=cv.getContext('2d');if(!x)return legacyEnd();x.scale(dpr,dpr);x.lineCap='round';x.lineJoin='round';
  const cs=getComputedStyle(document.documentElement),ACC=cs.getPropertyValue('--accent').trim()||'#D9552E',SAGE=cs.getPropertyValue('--sage-soft').trim()||'#9DB4A3';
  const PAL=[[ACC,'#FFB07A'],[SAGE,'#F2EDE3'],['#FFB07A',ACC],['#F2EDE3',SAGE]];
  const hr=hiEl.getBoundingClientRect();let cx=W/2,cy=hr.top+hr.height/2||H/2;
  /* the Home Screen app can change size just after launch: follow it instead of stretching */
  const onRs=()=>{if(!cv.isConnected){removeEventListener('resize',onRs);return}if(innerWidth===W&&innerHeight===H)return;
    W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;x.setTransform(dpr,0,0,dpr,0,0);x.lineCap='round';x.lineJoin='round';
    const r2=hiEl.getBoundingClientRect();cx=W/2;cy=r2.top+r2.height/2||H/2};
  addEventListener('resize',onRs);
  const ex=Math.max(hr.width,170)/2+34,ey=Math.max(hr.height,80)/2+34,TAU=Math.PI*2,N=12;
  const T_IN=900,T_SWIRL=1600,T_ROUND=520,T_FLY=900,T_FLICK=800;
  /* three of the curves become the rings that stay around your avatar; the rest pour into it */
  const KEEP={0:0,5:1,10:2};
  const cur=[...Array(N)].map((_,i)=>{const k=i/(N-1);return{rx:ex+12+k*(W*.5),ry:ey+12+k*(H*.36),a:i*1.9,ang:0,span:(1.15+((i*37)%10)/14)*Math.PI,spd:(.22+((i*13)%7)/40)*(i%2?1:-1),
    wob:.035+((i*7)%5)/120,ph:i*.9,w:[2.6,1.4,2,1.1,1.7,3][i%6],pal:PAL[i%PAL.length],ring:1+(i%4)*.06,keep:KEEP[i]}});
  const flyE=u=>1-Math.pow(1-u,2.6),ease=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,cl=v=>Math.max(0,Math.min(1,v)),PTS=90;
  const tRound=T_SWIRL,tFly=T_SWIRL+T_ROUND,tEnd=tFly+T_FLY+(N-1)*22;
  let av=null,flew=false,shown=false,done=false,raf=0,vt=0,last=0;
  function frame(now){
    /* animation clock: if the phone hiccups, pause instead of jumping ahead */
    if(!last)last=now;const dt=Math.min(34,Math.max(0,now-last));vt+=dt;last=now;
    const ms=vt,t=ms/1000;x.clearRect(0,0,W,H);
    const r=ease(cl((ms-tRound)/T_ROUND));                 /* 0→1: gather into one ring around the greeting */
    if(ms>tFly-40&&!av)av=avTarget();
    cur.forEach((c,i)=>{
      const grow=1-Math.pow(1-cl((ms-i*45)/T_IN),3);if(grow<.02&&r<=0)return;
      const kp=c.keep!=null?AVR[c.keep]:null,fl=av?flyE(cl((ms-tFly-(kp?(N-1)*22:i*22))/T_FLY)):0;
      /* spin speed: speeds up while gathering, then settles to the exact speed the rings keep after the splash */
      const w0=c.spd*(1+r*4),w1=kp?TAU/kp.dur*kp.dir:w0*1.6;c.ang+=dt/1000*(w0+(w1-w0)*fl);
      const n=Math.max(2,Math.round(PTS*(r>0?1:grow)));let fade=r>0?1:Math.min(1,grow*1.6);
      let ox=cx,oy=cy,rx=c.rx+(ex*c.ring-c.rx)*r,ry=c.ry+(ey*c.ring-c.ry)*r,span=c.span+(TAU*.92-c.span)*r,lw=c.w;
      if(fl>0){ /* fly along a soft arc into the avatar, shrinking to its ring */
        const u=fl,p1x=av.x+(cx-av.x)*.25,p1y=cy*.3+av.y*.7;ox=(1-u)*(1-u)*cx+2*u*(1-u)*p1x+u*u*av.x;oy=(1-u)*(1-u)*cy+2*u*(1-u)*p1y+u*u*av.y;
        const tr=kp?kp.r:av.r*.8;rx=rx+(tr-rx)*u;ry=ry+(tr-ry)*u;span=span+((kp?kp.f:.25)*TAU-span)*u;lw=lw+((kp?kp.w:.6)-lw)*u;
        if(!kp)fade*=1-cl((u-.55)/.4)}
      if(fade<=0)return;
      const th0=c.a+c.ang;c.th0=th0;c.span1=span;
      let fx=0,fy=0,mx=0,my=0;const mid=n>>1;x.beginPath();
      for(let j=0;j<n;j++){const s=j/(PTS-1),th=th0+s*span,w=1+c.wob*(1-r)*Math.sin(2*th+t*1.1+c.ph);
        const px=ox+Math.cos(th)*rx*w,py=oy+Math.sin(th)*ry*w;
        if(!j){fx=px;fy=py;x.moveTo(px,py)}else x.lineTo(px,py);if(j===mid){mx=px;my=py}}
      const d=Math.hypot(mx-fx,my-fy)>2,g=x.createLinearGradient(fx,fy,d?mx:fx+1,d?my:fy+1);g.addColorStop(0,c.pal[0]);g.addColorStop(1,c.pal[1]);x.strokeStyle=g;
      x.globalAlpha=.16*fade*(1+fl*.8);x.lineWidth=lw*(5-fl*2.5);x.stroke();
      x.globalAlpha=.85*fade;x.lineWidth=lw;x.stroke();
    });
    x.globalAlpha=1;
    if(!flew&&ms>tFly+60){flew=true;flyGreeting()}
    if(!shown&&ms>tFly+120){shown=true;SC.style.transition='none';SC.style.opacity='';
      /* Home fades up softly under the reveal */
      try{$('#view').animate([{opacity:0,transform:'translateY(14px)',filter:'blur(6px)'},{opacity:1,transform:'none',filter:'blur(0)'}],{duration:760,easing:'cubic-bezier(.22,1,.36,1)'});
        $('#top').animate([{opacity:0},{opacity:1}],{duration:520,easing:'ease-out'});$('.dock').animate([{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'none'}],{duration:700,delay:120,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'})}catch(e){}}
    /* Home opens outward from the greeting while the rings fly to the avatar */
    if(ms>tFly+120){const p=ease(cl((ms-tFly-120)/(T_FLY*.85))),R=Math.round(p*Math.hypot(W,H)*1.05);
      const m=`radial-gradient(circle at ${Math.round(cx)}px ${Math.round(cy)}px,transparent ${R}px,#000 ${R+140}px)`;splashBg.style.webkitMaskImage=m;splashBg.style.maskImage=m;if(p>=1)splashBg.style.opacity='0'}
    if(!done&&ms>=tEnd){done=true;handOff();return}
    raf=requestAnimationFrame(frame);
  }
  /* where the avatar is, and the rings it keeps */
  function avTarget(){const a=$('#avBtn');if(!a)return{x:40,y:60,r:23};const b=a.getBoundingClientRect();return{x:b.left+b.width/2,y:b.top+b.height/2,r:b.width/2}}
  function handOff(){
    const root=document.documentElement;
    cur.forEach(c=>{if(c.keep==null)return;const g=document.querySelector(`.avr .r${c.keep}`);if(g)g.style.setProperty('--a0',((c.th0*180/Math.PI)%360).toFixed(1)+'deg')});
    root.classList.add('rings-on');
    cv.animate([{opacity:1},{opacity:0}],{duration:260,fill:'forwards'});setTimeout(()=>cv.remove(),280);
    finalFlicker();setTimeout(endSplash,T_FLICK);
  }
  function finalFlicker(){
    const bc=document.getElementById('bgcurve'),gl=document.getElementById('bgGlow');
    const k=[{opacity:1},{opacity:.35,offset:.12},{opacity:1.0,offset:.24},{opacity:.55,offset:.36},{opacity:1,offset:.5},{opacity:1}];
    try{if(bc)bc.animate([{filter:'brightness(1)'},{filter:'brightness(2.2)',offset:.25},{filter:'brightness(1.1)',offset:.4},{filter:'brightness(2.6)',offset:.6},{filter:'brightness(1)'}],{duration:T_FLICK,easing:'ease-out'})}catch(e){}
    try{if(bc)bc.animate(k,{duration:T_FLICK})}catch(e){}
    try{if(gl)gl.animate([{opacity:0},{opacity:.9,offset:.25},{opacity:.2,offset:.4},{opacity:1,offset:.6},{opacity:0}],{duration:T_FLICK,easing:'ease-out'})}catch(e){}
    glitchIn();
  }
  function flyGreeting(){
    hiEl.style.animation='none';hiEl.style.opacity='1';hiEl.style.transform='none';
    const t=$('#hi');if(!t){hiEl.animate([{opacity:1},{opacity:0}],{duration:400,fill:'forwards'});return}
    const tl1=t.querySelector('.hl1'),tl2=t.querySelector('em'),sl1=hiEl.querySelector('.sl1'),sl2=hiEl.querySelector('.sl2 em');
    const sc=parseFloat(getComputedStyle(t).fontSize)/parseFloat(getComputedStyle(hiEl).fontSize);
    [[sl1,tl1],[sl2,tl2]].forEach(([a,b])=>{if(!a||!b)return;a.style.display='inline-block';a.style.transformOrigin='0 0';const ar=a.getBoundingClientRect(),br=b.getBoundingClientRect();
      a.animate([{transform:'none'},{transform:`translate(${br.left-ar.left}px,${br.top-ar.top}px) scale(${sc})`}],{duration:820,easing:'cubic-bezier(.45,0,.15,1)',fill:'forwards'})});
    setTimeout(()=>{t.style.visibility='';hiEl.style.visibility='hidden'},830);
  }
  function legacyEnd(){splashBg.style.opacity='0';SC.style.opacity='';const t=$('#hi');if(t)t.style.visibility='';root().classList.add('rings-on');setTimeout(endSplash,300)}
  raf=requestAnimationFrame(frame);
  setTimeout(()=>{if(splash.isConnected){cancelAnimationFrame(raf);SC.style.opacity='';const t=$('#hi');if(t)t.style.visibility='';root().classList.add('rings-on');endSplash()}},7500);
}
/* the rings that live around your avatar (radius, line width, how much of the circle, seconds per turn, direction) */
const AVR=[{r:26.2,w:1.3,f:.62,dur:16,dir:1},{r:28.6,w:.9,f:.36,dur:23,dir:-1},{r:31,w:.7,f:.78,dur:31,dir:1}];
function avRings(){
  const C=['#F06D44','#9DB4A3','#FFB07A'],D=['#FFB07A','#F2EDE3','#F06D44'];
  return`<svg class="avr" viewBox="0 0 80 80" aria-hidden="true"><defs>${AVR.map((_,k)=>`<linearGradient id="avg${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C[k]}"/><stop offset="1" stop-color="${D[k]}"/></linearGradient>`).join('')}</defs>
    ${AVR.map((q,k)=>{const L=2*Math.PI*q.r;return`<g class="r${k}" style="--dur:${q.dur}s;--dir:${q.dir>0?'normal':'reverse'}"><circle cx="40" cy="40" r="${q.r}" stroke="url(#avg${k})" stroke-width="${q.w}" stroke-dasharray="${(L*q.f).toFixed(1)} ${L.toFixed(1)}"/></g>`}).join('')}</svg>`}
/* a short glow-and-glitch pass over the key pieces of Home as it appears */
function glitchIn(){
  const els=[['#hi',0],['#avBtn',90],['#scroller .big',160],['#ind',260],['#scroller .sec-h h2',340]];
  els.forEach(([sel,d])=>{const el=$(sel);if(!el)return;setTimeout(()=>{el.classList.remove('glitch');void el.offsetWidth;el.classList.add('glitch');setTimeout(()=>el.classList.remove('glitch'),900)},d)});
}

/* ===================== drag a panel down by its handle (or header) to close it ===================== */
(function(){
  const sh=document.querySelector('.sheet'),scrim=document.querySelector('.scrim');if(!sh)return;
  let d=null;
  const pt=e=>e.touches?e.touches[0]:e;
  function start(e){
    if(wrap.hidden||!wrap.classList.contains('open'))return;
    const onHandle=e.target.closest('.grab,.sh-h')&&!e.target.closest('button,input,select,textarea,a');
    const atTop=sh.scrollTop<=0&&!e.target.closest('.fl-body,.day-scroll,input,textarea,.wkset,[data-unit]');
    if(!onHandle&&!atTop)return;
    const p=pt(e);d={y0:p.clientY,x0:p.clientX,y:0,t:performance.now(),v:0,handle:!!onHandle,live:false};
  }
  function move(e){
    if(!d)return;const p=pt(e),dy=p.clientY-d.y0,dx=p.clientX-d.x0;
    if(!d.live){if(Math.abs(dx)>Math.abs(dy)||dy<=0){if(Math.abs(dx)>8||dy<-6)d=null;return}if(dy<(d.handle?4:10))return;d.live=true;sh.style.transition='none';sh.getAnimations&&sh.getAnimations().forEach(a=>a.cancel())}
    if(e.cancelable)e.preventDefault();
    const now=performance.now();d.v=(dy-d.y)/Math.max(1,now-d.t);d.t=now;d.y=dy;
    sh.style.transform=`translateY(${dy}px)`;scrim.style.opacity=String(Math.max(0,1-dy/(sh.offsetHeight||400)));
  }
  function end(){
    if(!d)return;const was=d;d=null;if(!was.live)return;
    const close=was.y>Math.min(140,(sh.offsetHeight||400)*.28)||was.v>.65;
    if(close){sh.style.transition='transform .28s cubic-bezier(.3,0,.7,.4),opacity .28s ease';sh.style.transform=`translateY(${Math.max(innerHeight,sh.offsetHeight)}px)`;sh.style.opacity='0';scrim.style.transition='opacity .28s ease';scrim.style.opacity='0';
      sh._drag=1;setTimeout(()=>{closeSheet();scrim.style.transition='';scrim.style.opacity=''},240)}
    else{sh.style.transition='transform .42s cubic-bezier(.22,1.25,.36,1)';sh.style.transform=sh.classList.contains('morph')?'none':'';scrim.style.transition='opacity .3s';scrim.style.opacity='';setTimeout(()=>{sh.style.transition='';scrim.style.transition=''},450)}
  }
  sh.addEventListener('touchstart',start,{passive:true});sh.addEventListener('touchmove',move,{passive:false});sh.addEventListener('touchend',end);sh.addEventListener('touchcancel',end);
  sh.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')start(e)});addEventListener('pointermove',e=>{if(e.pointerType==='mouse')move(e)});addEventListener('pointerup',e=>{if(e.pointerType==='mouse')end()});
})();

/* ===================== background curve reacts to scrolling: it brightens and a light travels along it ===================== */
(function(){
  const host=document.getElementById('bgcurve');if(!host)return;
  const glow=document.createElement('div');glow.id='bgGlow';host.appendChild(glow);
  const comet=document.createElement('div');comet.id='bgComet';host.appendChild(comet);
  let energy=0,last=0,lastY=0,raf=0,prog=0;
  const pt=u=>{ /* same curve as drawBgCurve, in % of the host box */
    const seg=u<.5?[[82,-4],[18,14],[104,34],[50,52]]:[[50,52],[-4,70],[-2,80],[64,104]],v=u<.5?u*2:(u-.5)*2,m=1-v;
    const b=(i)=>m*m*m*seg[0][i]+3*m*m*v*seg[1][i]+3*m*v*v*seg[2][i]+v*v*v*seg[3][i];return[b(0),b(1)]};
  function step(){
    energy*=.92;const[px,py]=pt(Math.max(0,Math.min(1,prog)));
    comet.style.transform=`translate3d(${(px/100*host.clientWidth).toFixed(1)}px,${(py/100*host.clientHeight).toFixed(1)}px,0) translate(-50%,-50%)`;
    comet.style.opacity=Math.min(.95,energy*1.2).toFixed(3);glow.style.opacity=Math.min(.9,energy).toFixed(3);
    if(energy>.01)raf=requestAnimationFrame(step);else{raf=0;comet.style.opacity=0;glow.style.opacity=0}
  }
  function onScroll(e){
    const el=e.target===document?SC:e.target;if(!el||!el.scrollHeight)return;
    const y=el.scrollTop,now=performance.now(),dt=Math.max(16,now-last),v=Math.abs(y-lastY)/dt;last=now;lastY=y;
    if(noMotion())return;
    const max=Math.max(1,el.scrollHeight-el.clientHeight);prog=y/max;energy=Math.min(1,energy+v*.35);
    if(!raf)raf=requestAnimationFrame(step);
  }
  SC.addEventListener('scroll',onScroll,{passive:true});
  document.addEventListener('scroll',e=>{if(e.target&&e.target.classList&&(e.target.classList.contains('sheet')||e.target.classList.contains('fl-body')))onScroll(e)},{passive:true,capture:true});
})();

/* restore from a picked file (and from a specific server copy) */
let PICKED=null;
document.addEventListener('change',e=>{if(e.target.id!=='bkPick')return;const f=e.target.files&&e.target.files[0];if(!f)return;
  f.text().then(txt=>{let n='?',ok=true;try{const d=JSON.parse(txt);if(d&&d.enc)n='encrypted';else if(d&&Array.isArray(d.entries))n=d.entries.length+' entries';else ok=false}catch(x){ok=false}
    const el=$('#bkPicked');if(!el)return;if(!ok){el.innerHTML='<p class="hint">That file isn’t a Life backup.</p>';return}
    PICKED=txt;el.innerHTML=`<div class="sh-actions" style="margin-top:8px"><button class="danger" id="bkDo" style="flex:1">Restore ${esc(f.name)} (${esc(n)})</button></div>`}).catch(()=>toast('Couldn’t read that file'));
  e.target.value=''});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-srvslot]');if(!b)return;e.stopPropagation();
  try{const txt=await api('/backup?slot='+encodeURIComponent(b.dataset.srvslot));restoreText(typeof txt==='string'?txt:JSON.stringify(txt),b)}catch(err){toast('Couldn’t load that copy: '+err.message)}},true);

/* health: refresh when you open the Health tab and every 5 minutes while Life is open */
document.addEventListener('click',e=>{const b=e.target.closest('#hRefresh,#hOn2,#hReconnect');if(!b)return;e.stopImmediatePropagation();e.preventDefault();
  if(b.id==='hReconnect'){openConn();return}
  if(b.id==='hOn2'){SYNC.healthOn=true;saveSync();DATA_VER++;render(false)}
  b.textContent='Refreshing…';loadHealth(true)},true);
setInterval(()=>{if(!document.hidden&&syncOn()&&SYNC.healthOn)loadHealth(false)},5*6e4);
document.addEventListener('click',e=>{const t=e.target.closest('[data-tab="health"],[data-tab="today"]');if(t&&syncOn()&&SYNC.healthOn&&Date.now()-(HC.at||0)>2*6e4)setTimeout(()=>loadHealth(true),350)});

/* Health → Activity: Fitbit / Apple Health days */
function activityView(){
  if(!syncOn())return emptyBox('Connect your server in Settings → Connections, then link Fitbit to see steps and sleep here.');
  if(!SYNC.healthOn)return healthTiles();
  const days=[...Array(14)].map((_,i)=>addDays(i-13)),H=days.map(d=>hday(d)||{});
  const st=H.map(h=>num(h.steps)||0),sl=H.map(h=>num(h.sleepMin)||0);
  const has=st.some(Boolean)||sl.some(Boolean);
  const avg=a=>{const v=a.slice(-7).filter(Boolean);return v.length?v.reduce((x,y)=>x+y,0)/v.length:0};
  const bars=(a,max,fmt,goal)=>`<div class="abars">${a.map((v,i)=>`<div class="ab${days[i]===today()?' td':''}" title="${esc(fmtDate(days[i]))}: ${esc(fmt(v))}"><i style="height:${Math.max(v?4:0,Math.min(100,v/max*100)).toFixed(1)}%"></i><span>${wdOf(days[i]).slice(0,1)}</span></div>`).join('')}${goal?`<em style="bottom:calc(${Math.min(100,goal/max*100)}% + 16px)"></em>`:''}</div>`;
  const smax=Math.max(10000,...st)*1.08,lmax=Math.max(540,...sl)*1.08;
  return section('<em>Today</em>',healthTiles())
    +(has?section('Steps · <em>14 days</em>',`<div class="card-s rvcard"><div class="rvgrid"><div><b class="num">${fmtN(avg(st))}</b><span>7-day average</span></div><div><b class="num">${st.slice(-7).filter(v=>v>=10000).length}/7</b><span>days over 10k</span></div></div>${bars(st,smax,v=>fmtN(v)+' steps',10000)}</div>`)
      +section('Sleep · <em>14 days</em>',`<div class="card-s rvcard"><div class="rvgrid"><div><b class="num">${(avg(sl)/60).toFixed(1)}h</b><span>7-day average</span></div><div><b class="num">${sl.slice(-7).filter(v=>v>=420).length}/7</b><span>nights 7h+</span></div></div>${bars(sl,lmax,v=>(v/60).toFixed(1)+' h',480)}</div>`)
      :section('History','<p class="hint">No steps or sleep in the last 14 days yet. Once the Fitbit app syncs to Google, data shows up here within a few minutes.</p>'));
}

/* ===================== notebooks (loaded only when you open them) ===================== */
let NOTES_P=null;
function loadNotes(){if(window.NOTES)return Promise.resolve(window.NOTES);if(NOTES_P)return NOTES_P;
  const add=src=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=src+'?v=245';s.onload=res;s.onerror=()=>rej(new Error('Couldn’t load '+src));document.head.appendChild(s)});
  NOTES_P=add('pf.js').then(()=>add('notes.js')).then(()=>window.NOTES).catch(e=>{NOTES_P=null;throw e});return NOTES_P}
async function openNotebooks(id){try{if(!wrap.hidden)closeSheet();const N=await loadNotes();N.open(id)}catch(e){toast('Notebooks need one online open first: '+e.message)}}
async function notebookStrip(){
  const el=$('#nbStrip');if(!el)return;let list=[];try{const N=await loadNotes();list=await N.summary()}catch(e){}
  el.innerHTML=`<div class="nbs">${list.slice(0,8).map(b=>`<button class="nbs-b" data-nbopen="${esc(b.id)}"><span class="nbs-c" style="--cv:${esc(b.color)}"></span><b>${esc(b.title)}</b><small>${b.pages} page${b.pages===1?'':'s'} · ${esc(ago(b.u))}</small></button>`).join('')}<button class="nbs-b nbs-new" data-nbopen=""><span class="nbs-c nbs-plus">${ic('plus')}</span><b>${list.length?'All notebooks':'New notebook'}</b><small>Handwrite or type</small></button></div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-nbopen],#nbRail');if(!b)return;e.stopImmediatePropagation();e.preventDefault();openNotebooks(b.dataset?b.dataset.nbopen||null:null)},true);
window.addEventListener('life-notes-changed',()=>{if(state.tab==='mind'){DATA_VER++;setTimeout(notebookStrip,50)}});

/* ===================== sync between your devices (iPhone · iPad · laptop) =====================
   Every entry carries the time it last changed (u); deletions leave a dated marker (tomb).
   Devices pull the server copy, merge entry by entry (newest change wins), then push back. */
const SYNC_SKIP=new Set(['entries','_ku','tomb','_loc']);   /* a running focus timer (focusNow) syncs too, so every device shows it. _loc = this device only */
const SH={map:null,keys:{},arr:{}};
/* a few small per-device markers live inside the encrypted data while a passcode is on, instead of in plain storage */
const LOCK_LS=new Set(['ishiros.brief']);
const lsGet=k=>{if(LOCK_LS.has(k)&&passOn()){const v=(db._loc||{})[k];return v==null?null:String(v)}try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{if(LOCK_LS.has(k)&&passOn()){if(isLocked())return;(db._loc=db._loc||{})[k]=String(v);save();return}try{localStorage.setItem(k,v)}catch(e){}};
const SYNCST={ver:+(lsGet('ishiros.syncver')||0),dirty:false,gen:0,busy:false,lastPush:0,lastAt:+(lsGet('ishiros.syncat')||0),err:'',warn:'',t:0};
const hashE=e=>{const{u,...r}=e;return JSON.stringify(r)};
/* lists of things with ids (food library, workout templates, habits, flash cards) merge item by item, like entries */
const isObjArr=v=>Array.isArray(v)&&v.every(x=>x&&typeof x==='object'&&!Array.isArray(x));
function ensureIds(a){for(const x of a)if(typeof x.id!=='string'||!ID_OK.test(x.id))x.id=x.id!=null&&x.id!==''?safeId(x.id):safeId(JSON.stringify(x));return a}
const arrKeys=d=>Object.keys(d).filter(k=>!SYNC_SKIP.has(k)&&k!=='settings'&&isObjArr(d[k])&&d[k].length);
const TOMB_DAYS=730;   /* deletions are remembered for two years, so a device that was offline for months can't bring them back */
function syncBase(){SH.map=new Map(db.entries.map(e=>[e.id,hashE(e)]));SH.keys={};SH.arr={};
  for(const k of Object.keys(db))if(!SYNC_SKIP.has(k)){if(isObjArr(db[k])){ensureIds(db[k]);SH.arr[k]=new Map(db[k].map(x=>[x.id,hashE(x)]))}SH.keys[k]=JSON.stringify(db[k])}}
function stampSync(){if(!SH.map){syncBase();return}const now=Date.now(),seen=new Set();let ch=false;
  for(const e of db.entries){seen.add(e.id);const h=hashE(e);if(SH.map.get(e.id)!==h){if(!e.sample){e.u=now;ch=true}SH.map.set(e.id,h)}}
  for(const id of [...SH.map.keys()])if(!seen.has(id)){(db.tomb=db.tomb||{})[id]=now;SH.map.delete(id);ch=true}
  for(const k of Object.keys(db)){if(SYNC_SKIP.has(k)||!isObjArr(db[k]))continue;ensureIds(db[k]);
    const mp=SH.arr[k]||(SH.arr[k]=new Map()),s2=new Set();
    for(const x of db[k]){s2.add(x.id);const h=hashE(x);if(mp.get(x.id)!==h){x.u=now;mp.set(x.id,h);ch=true}}
    for(const id of [...mp.keys()])if(!s2.has(id)){(db.tomb=db.tomb||{})['a:'+k+':'+id]=now;mp.delete(id);ch=true}}
  db._ku=db._ku||{};for(const k of Object.keys(db))if(!SYNC_SKIP.has(k)){const j=JSON.stringify(db[k]);if(SH.keys[k]!==j){SH.keys[k]=j;db._ku[k]=now;ch=true}}
  if(ch){SYNCST.dirty=true;SYNCST.gen++}}
/* after restoring a backup or snapshot, everything in it counts as just changed, so the next sync keeps it instead of letting the server's newer state undo the restore */
function restampAll(){const now=Date.now(),tomb=db.tomb||{};
  for(const e of db.entries){if(!e.sample)e.u=now;delete tomb[e.id]}
  for(const k of Object.keys(db)){if(SYNC_SKIP.has(k)||!isObjArr(db[k]))continue;ensureIds(db[k]);for(const x of db[k]){x.u=now;delete tomb['a:'+k+':'+x.id]}}
  db.tomb=tomb;db._ku={};for(const k of Object.keys(db))if(!SYNC_SKIP.has(k))db._ku[k]=now;
  syncBase();SYNCST.dirty=true;SYNCST.gen++}
function markRestored(){lsSet('ishiros.restamp','1')}
const tsE=e=>e.u||e.created||0;
function mergeDocs(L,R){
  const tomb={...(R.tomb||{})};for(const[k,v]of Object.entries(L.tomb||{}))tomb[k]=Math.max(tomb[k]||0,v);
  const cut=Date.now()-TOMB_DAYS*864e5;for(const k in tomb)if(tomb[k]<cut)delete tomb[k];
  const m=new Map();for(const e of cleanEntries(R.entries))if(!e.sample)m.set(e.id,e);
  for(const e of L.entries){const r=m.get(e.id);if(!r||tsE(e)>=tsE(r))m.set(e.id,e)}
  let entries=[...m.values()].filter(e=>!(tomb[e.id]&&tomb[e.id]>=tsE(e)));
  if(entries.some(e=>!e.sample))entries=entries.filter(e=>!e.sample);   /* real data replaces the example entries */
  const out={...L,entries,tomb},lk=L._ku||{},rk=R._ku||{};out._ku={...lk};
  const both=new Set([...arrKeys(L),...arrKeys(R)].filter(k=>(L[k]==null||isObjArr(L[k]))&&(R[k]==null||isObjArr(R[k]))));
  for(const k of both){
    const la=ensureIds((L[k]||[]).slice()),ra=ensureIds((R[k]||[]).map(x=>({...x}))),mm=new Map(),order=[];
    for(const x of ra)mm.set(x.id,x);
    for(const x of la){order.push(x.id);const r=mm.get(x.id);if(!r||(x.u||0)>=(r.u||0))mm.set(x.id,x)}
    const seen=new Set(order);for(const x of ra)if(!seen.has(x.id)){order.push(x.id);seen.add(x.id)}
    out[k]=order.map(id=>mm.get(id)).filter(x=>!(tomb['a:'+k+':'+x.id]&&tomb['a:'+k+':'+x.id]>=(x.u||0)));
    out._ku[k]=Math.max(lk[k]||0,rk[k]||0)}
  for(const k of Object.keys(R))if(!SYNC_SKIP.has(k)&&!both.has(k)){if((rk[k]||0)>(lk[k]||0)){out[k]=R[k];out._ku[k]=rk[k]}}
  out.settings=cleanSettings(out.settings);
  return out}
/* order-independent fingerprint, so two devices with the same data never think they differ */
function canon(d){if(!d)return'';const o={};for(const k of Object.keys(d).sort()){if(k==='_loc')continue;let v=d[k];
  if(k==='entries')v=[...v].filter(e=>!e.sample).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);else if(k==='tomb'||k==='_ku')v=Object.fromEntries(Object.entries(v||{}).sort());
  else if(k!=='settings'&&isObjArr(v)&&v.every(x=>typeof x.id==='string'))v=[...v].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);o[k]=v}return JSON.stringify(o)}
const docForPush=d=>{const o={};for(const k of Object.keys(d))if(k!=='_loc')o[k]=d[k];o.entries=d.entries.filter(e=>!e.sample);return o};
const syncAllowed=()=>syncOn()&&SYNC.syncOn!==false&&!(LOCK&&LOCK.key)&&!LOCKED_BLOB&&!STORAGE_BAD;
function syncStatusText(){if(LOCK&&LOCK.key)return'Off while a passcode is on (data on the server would not be encrypted)';if(SYNC.syncOn===false)return'Off · this device keeps its own copy';
  if(STORAGE_BAD)return'Paused: this device’s storage is full';
  const nb=NBS.err?` · ${esc(NBS.err)}`:'';
  return SYNCST.err?`Last try failed: ${esc(SYNCST.err)}${nb}`:SYNCST.lastAt?`Your entries and notebooks · synced ${esc(ago(SYNCST.lastAt))}${SYNCST.warn&&Date.now()-(SYNCST.warnAt||0)<864e5?' · '+esc(SYNCST.warn):''}${nb}`:'Your entries and notebooks stay the same on every device'}
const partErr=(part,msg,code)=>{const e=new Error(`${part}: ${msg}`);e.code=code;return e};
/* an older version of the app may have just written a raw key; move it into IndexedDB */
async function e2eFresh(){await E2E_READY;let s=null;try{s=localStorage.getItem('ishiros.e2e')}catch(e){}if(s)await e2eLoad()}
async function syncNow(force){
  if(!syncAllowed())return;if(SYNCST.busy){SYNCST.again=true;return}SYNCST.busy=true;SYNCST.again=false;
  try{
    await e2eFresh();
    if(lsGet('ishiros.restamp')){restampAll();try{localStorage.removeItem('ishiros.restamp')}catch(e){}force=true}
    stampSync();
    for(let attempt=0;attempt<4;attempt++){
      /* cheap check first: if the server is still on the version we have, only send our own changes */
      let r=await api('/sync'+(!force&&attempt===0&&SYNCST.ver?`?have=${SYNCST.ver}`:''));
      const wasEnc=!!(r.doc&&r.doc.e2e);let refused=false;
      if(wasEnc){if(!meta.srvE2E){meta.srvE2E=1;saveMeta()}
        if(!E2E.key)throw partErr('Entries','your synced data is encrypted. Enter your sync passphrase in Settings → Connections → End-to-end encryption.','nokey');
        try{r.doc=await e2eOpen(r.doc);SYNCST.keyBad=false}catch(e){if(e.code==='key')SYNCST.keyBad=true;throw partErr('Entries',e.code==='key'?'wrong sync passphrase. This device’s passphrase doesn’t open your main synced data (entries, settings). Nothing was uploaded.':e.message,e.code)}}
      else if(r.doc&&E2E.key&&meta.srvE2E){
        /* encryption is on, yet the server sent plain data: never merge it (it could be forged); replace it with this device's encrypted copy */
        r.doc=undefined;refused=true;SYNCST.warnAt=Date.now();SYNCST.warn='the server had an unencrypted copy; it was ignored and replaced with this device’s encrypted data'}
      if(r.same){if(!SYNCST.dirty)break;r={ver:r.ver,doc:undefined,same:true}}
      let changed=false;
      if(r.doc&&(r.ver!==SYNCST.ver||force)){const merged=mergeDocs(db,r.doc);if(canon(merged)!==canon(db)){db=merged;changed=true}}
      if(changed){syncBase();
        if(typeof LOCK!=='undefined'&&LOCK.key)LOCK.saveEnc();
        else if(lsWrite(KEY,JSON.stringify(db)))storageOk();
        else{storageFail();DATA_VER++;render(false);throw partErr('Entries','couldn’t store the synced data on this device (storage is full). Sync is paused.','storage')}
        DATA_VER++;applyLook();render(false);SYNCST.pulledAt=Date.now()}
      const pushDoc=docForPush(db),g0=SYNCST.gen,need=r.same?SYNCST.dirty:(refused||r.doc==null||canon(pushDoc)!==canon(r.doc)||(!!E2E.key&&!wasEnc));
      if(!need){SYNCST.ver=r.ver;if(SYNCST.gen===g0)SYNCST.dirty=false;break}
      try{const p=await api('/sync',{method:'PUT',headers:{'X-Life-Device':DEVICE},body:JSON.stringify({base:r.ver,doc:E2E.key?await e2eSeal(pushDoc):pushDoc})});
        SYNCST.ver=p.ver;if(SYNCST.gen===g0)SYNCST.dirty=false;   /* an edit made while this was uploading stays marked for the next push */
        SYNCST.lastPush=Date.now();break}
      catch(e){if(!/conflict|409/.test(e.message))throw e;force=true}   /* another device saved first: pull everything and merge */
    }
    SYNCST.err='';SYNCST.lastAt=Date.now();lsSet('ishiros.syncver',SYNCST.ver);lsSet('ishiros.syncat',SYNCST.lastAt);
  }catch(e){SYNCST.err=e.message||'error'}finally{SYNCST.busy=false}
  if(SYNCST.again)setTimeout(()=>syncNow(),300);
  syncNotes().catch(e=>{NBS.err='Notebooks: '+(e&&e.message||'error')});
}
/* changes go up about a second after you make them */
function queueSync(){if(!syncAllowed())return;clearTimeout(SYNCST.t);SYNCST.t=setTimeout(()=>syncNow(),Math.max(1200,3000-(Date.now()-SYNCST.lastPush)))}
/* ---------- live link: the server tells this device the moment another one saves ---------- */
const DEVICE=(()=>{let d=lsGet('ishiros.dev');if(!d){d=Math.random().toString(36).slice(2,10);lsSet('ishiros.dev',d)}return d})();
const LIVE={ws:null,tries:0,t:0,ping:0,state:'off',devices:0};
function liveConnect(){
  if(!syncAllowed()||document.hidden||LIVE.ws||!('WebSocket' in window))return;
  let ws;try{ws=new WebSocket(SYNC.url.replace(/\/+$/,'').replace(/^http/,'ws')+'/sync/ws?d='+DEVICE,['life',SYNC.key])}catch(e){return}
  LIVE.ws=ws;LIVE.state='connecting';
  ws.onopen=()=>{LIVE.tries=0;LIVE.state='live';clearInterval(LIVE.ping);LIVE.ping=setInterval(()=>{try{ws.send('ping')}catch(e){}},25000)};
  ws.onmessage=ev=>{if(ev.data==='pong')return;let m;try{m=JSON.parse(ev.data)}catch(e){return}try{dispatchEvent(new CustomEvent('life-live',{detail:m}))}catch(x){}
    if(m.devices)LIVE.devices=m.devices;
    if((m.t==='ver'||m.t==='hello')&&m.ver!==SYNCST.ver&&m.from!==DEVICE)syncNow();
    if(m.t==='notes'){clearTimeout(NBS.t);NBS.t=setTimeout(()=>syncNotes().catch(()=>{}),800)}};
  ws.onclose=()=>{clearInterval(LIVE.ping);LIVE.ws=null;LIVE.state='off';if(document.hidden||!syncAllowed())return;LIVE.tries++;clearTimeout(LIVE.t);LIVE.t=setTimeout(liveConnect,Math.min(30000,1000*2**Math.min(LIVE.tries,5)))};
  ws.onerror=()=>{try{ws.close()}catch(e){}};
}
function liveClose(){clearTimeout(LIVE.t);if(LIVE.ws){try{LIVE.ws.close()}catch(e){}LIVE.ws=null}LIVE.state='off'}
afterSplash(()=>setTimeout(liveConnect,1500));
document.addEventListener('visibilitychange',()=>{if(document.hidden)liveClose();else setTimeout(liveConnect,400)});
addEventListener('online',()=>{setTimeout(()=>{liveConnect();syncNow()},500)});
/* notebooks: one server record per book and page */
let NBS={busy:false,t:0,err:'',bad:0,skip:new Map()};
/* Each notebook item is handled on its own: one that can't be opened (for example sealed earlier with a mistyped
   passphrase) is skipped and this device's own copy is uploaded again to repair it. Only the main sync data
   decides whether the passphrase is wrong. */
async function syncNotes(all){
  if(!syncAllowed()||NBS.busy)return;await E2E_READY;let N;try{N=await loadNotes()}catch(e){return}NBS.busy=true;
  try{
    const idx=await api('/sync/notes'),books=await N.IDB.all('books'),pages=await N.IDB.all('pages');
    const lb=new Map(books.map(b=>[b.id,b])),lp=new Map(pages.map(p=>[p.id,p])),open=N.openBookId();let pulled=0;
    const tombs=JSON.parse(lsGet('ishiros.nbtomb')||'{}');
    const heal=new Map(),bad=[];let srvEnc=!!meta.srvE2E,locked=0,netFail=0;
    /* pull what's newer on the server */
    for(const[kind,map,store]of[['books',lb,'books'],['pages',lp,'pages']]){
      for(const[id,m]of Object.entries(idx[kind]||{})){if(!ID_OK.test(id)||!m||typeof m!=='object')continue;const loc=map.get(id);
        if(m.d){if(loc&&(loc.u||0)<=m.u){await N.IDB.rawDel(store,id);map.delete(id);pulled++}continue}
        if(tombs[store+':'+id]&&tombs[store+':'+id]>=m.u)continue;
        if(open&&(kind==='books'?id===open:(loc&&loc.book===open)))continue;   /* never change the notebook you're writing in */
        if(loc&&(m.u||0)<=(loc.u||0))continue;
        if(!loc&&NBS.skip.get(store+':'+id)===m.u&&!all){bad.push(`${kind==='books'?'notebook':'page'} ${id}`);continue}   /* already known unreadable: don't download it again */
        let d;try{d=await api(`/sync/notes/item?kind=${kind==='books'?'book':'page'}&id=${encodeURIComponent(id)}`)}catch(e){netFail++;continue}
        if(!d||typeof d!=='object')continue;
        if(d.e2e){srvEnc=true;if(!E2E.key){locked++;continue}
          try{d=await e2eOpen(d)}catch(e){bad.push(e.code==='old'?e.message:`${kind==='books'?'notebook':'page'} ${id}`);if(loc)heal.set(store+':'+id,m.u||0);else NBS.skip.set(store+':'+id,m.u);continue}}
        else if(E2E.key&&srvEnc){bad.push(`${kind==='books'?'notebook':'page'} ${id} (not encrypted)`);if(loc)heal.set(store+':'+id,m.u||0);continue}
        if(!d||typeof d!=='object'||d.id!==id||(kind==='pages'&&d.book!=null&&!ID_OK.test(String(d.book)))){bad.push(`${kind==='books'?'notebook':'page'} ${id} (damaged)`);if(loc)heal.set(store+':'+id,m.u||0);continue}
        await N.IDB.put(store,d);map.set(id,d);pulled++}}
    if(srvEnc&&!meta.srvE2E){meta.srvE2E=1;saveMeta()}
    /* this device's passphrase didn't open the main data: upload nothing, or notebooks would be sealed with a key no other device has */
    if(E2E.key&&SYNCST.keyBad){NBS.err='notebooks not uploaded until the passphrase opens your main synced data';if(pulled)N.refresh();return}
    /* the server is encrypted but this device has no passphrase: upload nothing (it would go up unencrypted) */
    if(srvEnc&&!E2E.key){NBS.err=`notebooks not synced${locked?` (${locked} waiting)`:''}: your server copy is encrypted. Enter your sync passphrase in Settings → Connections → End-to-end encryption.`;if(pulled)N.refresh();return}
    /* repair: this device's copy of an item that couldn't be opened goes up again, marked newer so every device takes it */
    for(const[k,su]of heal){const[store,id]=k.split(':');const map=store==='books'?lb:lp,loc=map.get(id);if(!loc)continue;
      loc.u=Math.max(loc.u||0,su)+1;await N.IDB.put(store,loc)}
    /* push what's newer here (in batches that stay well under the size limit) */
    const items=[];
    for(const b of lb.values()){const m=idx.books&&idx.books[b.id];if(all||heal.has('books:'+b.id)||!m||(b.u||0)>(m.u||0))items.push({kind:'book',id:b.id,u:b.u||Date.now(),data:b})}
    for(const p of lp.values()){const m=idx.pages&&idx.pages[p.id];if(all||heal.has('pages:'+p.id)||!m||(p.u||0)>(m.u||0))items.push({kind:'page',id:p.id,u:p.u||Date.now(),data:p})}
    const sentT={};
    for(const[k,u]of Object.entries(tombs)){const[store,id]=k.split(':');const m=idx[store]&&idx[store][id];sentT[k]=u;if(!m||!m.d)items.push({kind:store==='books'?'book':'page',id,u,deleted:true})}
    let batch=[],size=0;const send=async()=>{if(!batch.length)return;await api('/sync/notes',{method:'PUT',body:JSON.stringify({items:batch})});batch=[];size=0};
    for(const it of items){if(E2E.key&&it.data)it.data=await e2eSeal(it.data);const n=JSON.stringify(it).length;if(size+n>4e6)await send();batch.push(it);size+=n}await send();
    /* forget only the deletions that were just sent; ones made during the upload go next time */
    if(Object.keys(sentT).length){const now=JSON.parse(lsGet('ishiros.nbtomb')||'{}');for(const[k,u]of Object.entries(sentT))if(now[k]===u)delete now[k];lsSet('ishiros.nbtomb',JSON.stringify(now))}
    NBS.bad=bad.length;
    NBS.err=bad.length?`${bad.length} notebook item${bad.length===1?'':'s'} on the server couldn’t be opened with this passphrase${heal.size?` (${heal.size} repaired from this device)`:''}; your copies here are untouched`:netFail?`${netFail} notebook item${netFail===1?'':'s'} didn’t download; will retry`:'';
    if(pulled){N.refresh();if(state.tab==='mind'){DATA_VER++;notebookStrip()}}
  }finally{NBS.busy=false}
}
window.addEventListener('life-notes-changed',()=>{clearTimeout(NBS.t);NBS.t=setTimeout(()=>syncNotes().catch(()=>{}),2500)});
document.addEventListener('click',e=>{const b=e.target.closest('#syncTg');if(!b)return;e.stopImmediatePropagation();e.preventDefault();SYNC.syncOn=SYNC.syncOn===false;saveSync();b.setAttribute('aria-pressed',String(SYNC.syncOn!==false));if(SYNC.syncOn)syncNow(true)},true);
/* pull on open, when you come back to Life, and every minute while it's open */
afterSplash(()=>setTimeout(()=>syncNow(true),900));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(()=>syncNow(),500);else if(SYNCST.dirty)syncNow()});
/* safety net: check every 20 s if the live link is down, every 2 min if it's up */
setInterval(()=>{if(!document.hidden&&(LIVE.state!=='live'||Date.now()-(SYNCST.lastAt||0)>12e4))syncNow()},20000);


/* ===================== more: quick capture · grades · money · insights · time-blocking · flashcards · trips · follow-ups ===================== */
Object.assign(P,{
  expense:'<rect x="3.5" y="6" width="17" height="12" rx="3"/><path d="M3.5 10h17M7 14.5h3"/>',
  trip:'<path d="M3 13l8-2 4-7 2 1-2 7 5 1v2l-6 .5-3 4.5H9l1.5-4.5L4 15z"/>',
  grades:'<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11.5V16c3 2 7 2 10 0v-4.5M21 9v5"/>',
  cards:'<rect x="3.5" y="7" width="13" height="13" rx="2.5"/><path d="M8 4h10.5A2.5 2.5 0 0 1 21 6.5V17"/>',
  block:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 14h6"/>',
  spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/>',
  bolt:'<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',person:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>'
});
/* only our own base64 pictures are ever put into an <img> (synced data can't inject markup) */
const safeImg=s=>/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(String(s||''))?s:'';
const MCATS=[['Food','🍔'],['Groceries','🛒'],['Transport','🚗'],['Shopping','🛍️'],['Bills','🧾'],['Fun','🎉'],['Health','💊'],['Travel','✈️'],['School','🎓'],['Other','•']];
TYPES.expense={label:'Expense',f:[['title','What','text'],['amount','Amount ($)','number'],['cat','Category','select:'+MCATS.map(c=>c[0]).join(',')],['date','Date','date'],['notes','Notes','area']]};
TYPES.trip={label:'Trip',f:[['title','Trip','text'],['place','Where','text'],['date','Leaves','date'],['end','Returns','date'],['notes','Notes','area']]};
ADDABLE.push('expense','trip');
TABS.work.subs.push(['grades','Grades'],['expense','Money']);
TABS.mind.subs.push(['cards','Cards'],['trip','Trips']);
TODAY_SECS.splice(1,0,['quick','Quick add bar','Type “40g protein”, “task email Bansal fri”, “spent 12 coffee”'],['insights','Insights','What lines up with your good days'],['coming','Coming up','Exams, trips and follow-ups']);
const money=n=>(n<0?'−':'')+'$'+Math.abs(num(n)).toLocaleString(undefined,{minimumFractionDigits:Math.abs(n)%1?2:0,maximumFractionDigits:2});
const catEmoji=c=>(MCATS.find(x=>x[0]===c)||MCATS[MCATS.length-1])[1];
const monthKey=d=>d.slice(0,7);
const _subOfM=subOf;subOf=function(e){
  if(e.type==='expense')return[catEmoji(e.cat||'Other')+' '+(e.cat||'Other'),e.date&&dayDiff(e.date)?fmtDate(e.date):''].filter(Boolean).join(' · ');
  if(e.type==='trip')return[e.place,e.date?`${fmtDate(e.date)}${e.end?' – '+fmtDate(e.end):''}`:''].filter(Boolean).join(' · ');
  if(e.type==='task'&&e.block)return[_subOfM(e),`Planned ${fmtDate(e.block.date)} ${fmtT(e.block.start)}`].filter(Boolean).join(' · ');
  return _subOfM(e)};
const _metaOfM=metaOf;metaOf=function(e){
  if(e.type==='expense')return[money(num(e.amount)),''];
  if(e.type==='trip'){if(!e.date)return['',''];const n=dayDiff(e.date);return[n>0?`in ${n} day${n===1?'':'s'}`:(e.end&&dayDiff(e.end)>=0?'Now':''),n>0&&n<=14?'soon':'plain']}
  return _metaOfM(e)};

/* ======================================================================
   1) QUICK CAPTURE — one line of text becomes the right entry
   ====================================================================== */
const WD=['sun','mon','tue','wed','thu','fri','sat'];
function parseWhen(s){ /* pulls a date / time out of the text: today, tomorrow, fri, next week, in 3 days, 10/25, oct 25, at 5pm */
  let date='',time='',rest=s;
  const take=re=>{const m=rest.match(re);if(m){rest=(rest.slice(0,m.index)+rest.slice(m.index+m[0].length)).replace(/\s{2,}/g,' ').trim()}return m};
  let m;
  if((m=take(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i))){let h=+m[1]%12;if(/pm/i.test(m[3]))h+=12;time=`${pad(h)}:${m[2]||'00'}`}
  else if((m=take(/\bat\s+(\d{1,2}):(\d{2})\b/i)))time=`${pad(+m[1])}:${m[2]}`;
  if(take(/\b(?:by\s+|on\s+|due\s+)?today\b/i))date=today();
  else if(take(/\b(?:by\s+|on\s+|due\s+)?(?:tomorrow|tmrw|tmr)\b/i))date=addDays(1);
  else if(take(/\bnext week\b/i))date=addDays(7);
  else if((m=take(/\bin\s+(\d+)\s+days?\b/i)))date=addDays(+m[1]);
  else if((m=take(/\b(?:by\s+|on\s+|due\s+)?(sun|mon|tue|wed|thu|fri|sat)[a-z]*\b/i))){const t=WD.indexOf(m[1].toLowerCase()),c=new Date().getDay();date=addDays(((t-c+7)%7)||7)}
  else if((m=take(/\b(?:by\s+|on\s+|due\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/))){const y=m[3]?(m[3].length===2?'20'+m[3]:m[3]):String(new Date().getFullYear());date=`${y}-${pad(+m[1])}-${pad(+m[2])}`;if(!m[3]&&date<today())date=`${+y+1}-${pad(+m[1])}-${pad(+m[2])}`}
  else if((m=take(/\b(?:by\s+|on\s+|due\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})\b/i))){const mo=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(m[1].toLowerCase())+1,y=new Date().getFullYear();date=`${y}-${pad(mo)}-${pad(+m[2])}`;if(date<today())date=`${y+1}-${pad(mo)}-${pad(+m[2])}`}
  return{date,time,rest:rest.replace(/^[\s:,-]+|[\s:,-]+$/g,'')}}
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
function parseQuick(raw){
  const s=String(raw||'').trim().replace(/\s+/g,' ');if(!s)return null;const low=s.toLowerCase();let m;
  const mk=(label,fn,kind)=>({label,run:fn,kind});
  /* money: "spent 12 coffee", "$12.50 chipotle", "12 on lunch" */
  if((m=s.match(/^(?:spent|spend|paid|bought)\s+\$?(\d+(?:\.\d{1,2})?)\s*(?:on|for|at)?\s*(.*)$/i))||(m=s.match(/^\$(\d+(?:\.\d{1,2})?)\s*(?:on|for|at)?\s*(.*)$/))||(m=s.match(/^(\d+(?:\.\d{1,2})?)\s+(?:on|for)\s+(.+)$/i))){
    const amt=+m[1],what=cap(m[2]||'Purchase'),cat=autoCat(what);return mk(`${money(amt)} · ${catEmoji(cat)} ${cat} · ${what}`,()=>addEntry({type:'expense',title:what,amount:amt,cat,date:today()}),'expense')}
  /* protein / calories: "40g protein", "protein 40", "chipotle 850 kcal 45p", "shake 300 cal 50g protein" */
  const pM=low.match(/(\d+(?:\.\d+)?)\s*g?\s*(?:of\s+)?protein\b|\bprotein\s+(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*p\b/),kM=low.match(/(\d+(?:\.\d+)?)\s*(?:kcal|cal|calories)\b/);
  if(pM||kM){const p=pM?+(pM[1]||pM[2]||pM[3]):0,k=kM?+kM[1]:Math.round(p*4);
    const name=cap(s.replace(/(\d+(?:\.\d+)?)\s*g?\s*(?:of\s+)?protein\b|\bprotein\s+\d+(?:\.\d+)?|(\d+(?:\.\d+)?)\s*p\b|(\d+(?:\.\d+)?)\s*(?:kcal|cal|calories)\b|^(?:log|ate|had)\s+/gi,'').replace(/\s{2,}/g,' ').trim())||(kM?'Quick add':'Protein');
    return mk(`Food · ${name} · ${fmtN(k)} kcal${p?` · ${p} g protein`:''}${!kM&&p?' (4 kcal/g)':''}`,()=>addEntry({type:'food',title:name,kcal:k,protein:p,fat:0,carbs:0,meal:mealNow(),date:today()}),'food')}
  /* weight: "weight 172.4", "172.4 lb", "weighed 171" */
  if((m=low.match(/^(?:weight|weigh(?:ed)?|wt)\s*(\d{2,3}(?:\.\d)?)\s*(?:lb|lbs)?$/))||(m=low.match(/^(\d{2,3}(?:\.\d)?)\s*(?:lb|lbs)$/)))return mk(`Weigh-in · ${m[1]} lb`,()=>addEntry({type:'weight',value:+m[1],date:today()}),'weight');
  /* focus: "focus 50 problem set", "pomodoro", "study 25" */
  if((m=low.match(/^(?:focus|pomodoro|study|deep work)\b\s*(\d+)?\s*(?:m|min|mins|minutes)?\s*(.*)$/))){const min=m[1]?+m[1]:null,label=cap(s.split(/\s+/).slice(m[1]?2:1).join(' ').replace(/^(m|min|mins|minutes)\s*/i,''))||'Focus';
    return mk(`⏱ Start ${min?min+' min ':''}focus${label!=='Focus'?' · '+label:''}`,()=>{if(FOCUS()){toast('A focus session is already running');return null}const p=PS();const cfg=min?{...p,mode:'single',single:min}:p;db.focusNow={id:uid(),started:Date.now(),label,ref:'',mode:cfg.mode,cfg,phase:'focus',round:1,pStart:Date.now(),paused:null,focusMs:0,done:0};save();pushSchedule(true);setTimeout(openFocusRun,250);return null},'focus')}
  /* workout: "workout 45 push day", "ran 30 min" */
  if((m=low.match(/^(?:workout|gym|lift|ran|run|walked|walk|swim|bike|played)\b\s*(\d+)?\s*(?:m|min|mins|minutes)?\s*(.*)$/))&&!/^(?:run|walk)\s+(?:to|the)\b/.test(low)){const min=m[1]?+m[1]:'';const title=cap(m[2]||s.split(' ')[0]);
    return mk(`Workout${min?' · '+min+' min':''} · ${title}`,()=>addEntry({type:'workout',title,minutes:min,date:today()}),'workout')}
  /* habits: "water", "creatine" — ticks a habit you track */
  const hb=habits().find(h=>low===h.name.toLowerCase()||low===('+'+h.name.toLowerCase())||low.replace(/^(?:had|took|did)\s+/,'')===h.name.toLowerCase());
  if(hb)return mk(`Habit · ${hb.name} +1`,()=>{const L=hlog(),td=today();L[td]=L[td]||{};L[td][hb.id]=Math.min(hb.target,(L[td][hb.id]||0)+1);save();return null},'habit');
  /* reminder: "remind me to call mom at 6pm" */
  if((m=s.match(/^remind(?:\s+me)?(?:\s+to)?\s+(.+)$/i))){const w=parseWhen(m[1]);return mk(`Reminder · ${cap(w.rest)} · ${w.date?relDue(w.date):'today'}${w.time?' '+fmtT(w.time):''}`,()=>addEntry({type:'reminder',title:cap(w.rest),due:w.date||today(),time:w.time||'09:00'}),'reminder')}
  /* task: "task email Bansal fri", "todo ...", "add task: ..." */
  if((m=s.match(/^(?:add\s+)?(?:task|todo|to-do|to do)\s*:?\s+(.+)$/i))){const w=parseWhen(m[1]),pri=/!$|\burgent\b/i.test(w.rest)?'High':'Normal';const title=cap(w.rest.replace(/!$|\burgent\b/i,'').trim());
    return mk(`Task · ${title}${w.date?' · due '+relDue(w.date):''}`,()=>addEntry({type:'task',title,due:w.date,priority:pri}),'task')}
  /* ideas / notes / journal */
  if((m=s.match(/^(?:idea|ideas)\s*:?\s+(.+)$/i)))return mk(`Idea · ${m[1]}`,()=>addEntry({type:'idea',title:cap(m[1]).slice(0,120),notes:m[1].length>120?m[1]:''}),'idea');
  if((m=s.match(/^(?:note|journal)\s*:?\s+(.+)$/i)))return mk(`Note · ${m[1].slice(0,60)}`,()=>addEntry({type:'note',title:cap(m[1]).split(/[.!?]/)[0].slice(0,80),notes:m[1]}),'note');
  if(/^https?:\/\//i.test(s))return mk(`Link · saved to Ideas`,()=>addEntry({type:'idea',title:s.replace(/^https?:\/\/(www\.)?/,'').slice(0,90),notes:s,tag:'Link'}),'idea');
  return mk(`Scrap · ${s.slice(0,60)}`,()=>addEntry({type:'scrap',notes:s}),'scrap');
}
function addEntry(o){const e={id:uid(),created:Date.now(),...o};db.entries.push(e);save();return e.id}
function runQuick(text,quiet){const q=parseQuick(text);if(!q)return null;const id=q.run();DATA_VER++;render(false);if(!quiet){tick();toast(`Added: ${q.label}`)}return q}
function quickBar(id='qc'){return`<form class="qbar" data-qform="${esc(id)}" autocomplete="off"><span class="qbi">${ic('bolt')}</span><input id="${esc(id)}" enterkeyhint="done" placeholder="40g protein · task email Bansal fri · spent 12 coffee" aria-label="Quick add"><button type="submit" aria-label="Add">${ic('plus')}</button><div class="qprev" id="${id}Prev"></div></form>`}
document.addEventListener('input',e=>{const f=e.target.closest&&e.target.closest('[data-qform]');if(!f||e.target.tagName!=='INPUT')return;const pv=f.querySelector('.qprev'),q=parseQuick(e.target.value);pv.textContent=q?q.label:'';f.classList.toggle('has',!!q)});
document.addEventListener('submit',e=>{const f=e.target.closest&&e.target.closest('[data-qform]');if(!f)return;e.preventDefault();const inp=f.querySelector('input');if(!inp.value.trim())return;runQuick(inp.value);inp.value='';f.querySelector('.qprev').textContent='';f.classList.remove('has');if(!wrap.hidden&&f.closest('#sheetBody'))closeSheet()},true);
/* the + sheet and search get the bar too */
const _openAddM=openAdd;openAdd=function(){
  const k=TABS[state.tab].subs?state.sub[state.tab]:null;
  if(k==='grades')return openClassGrades(null);if(k==='cards')return openCardForm();if(k==='expense')return openMoneyAdd();
  _openAddM();const b=$('#sheetBody');
  /* only the "Add anything" sheet gets the bar. On a sub-tab + opens that type's form directly, and a form inside a form is dropped by the browser:
     its icon, field and + landed loose in the entry form, stacked, and that + submitted the entry form instead of the quick add. */
  if(b&&!b.querySelector('form')&&!$('#sheetBody [data-qform]'))b.querySelector('.sh-h')?.insertAdjacentHTML('afterend',quickBar('qcAdd'))};
const _openSearchM=openSearch;openSearch=function(){_openSearchM();const q=$('#q');if(!q)return;const hint=document.createElement('div');hint.id='qLog';$('#results').before(hint);
  q.addEventListener('input',()=>{const p=parseQuick(q.value);hint.innerHTML=p&&p.kind!=='scrap'&&q.value.trim().length>2?`<button class="qlog" id="qLogBtn">${ic('bolt')}<span>Add it<small>${esc(p.label)}</small></span><b>↵</b></button>`:''});
  q.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&$('#qLogBtn')){ev.preventDefault();runQuick(q.value);closeSheet()}})};
document.addEventListener('click',e=>{if(e.target.closest('#qLogBtn')){e.preventDefault();e.stopImmediatePropagation();const q=$('#q');if(q){runQuick(q.value);closeSheet()}}},true);
/* deep links: …/life/#q=40g%20protein */
const _handleHashM=handleHash;handleHash=function(){const h=location.hash;if(typeof isLocked==='function'&&isLocked())return;   /* handled after unlock */
  if(h.startsWith('#q=')){history.replaceState(null,'',APP_URL);const t=decodeURIComponent(h.slice(3).replace(/\+/g,' '));setTimeout(()=>runQuick(t),600);return}return _handleHashM()};
/* things you sent from Siri / the Action button / the share sheet while Life was closed */
let INBOX_BUSY=false;
async function pullInbox(){if(!syncOn()||INBOX_BUSY||(typeof LOCKED_BLOB!=='undefined'&&LOCKED_BLOB))return;INBOX_BUSY=true;
  try{const list=await api('/inbox');if(!Array.isArray(list)||!list.length)return;const done=[];const labels=[];
    for(const it of list){if(SYNCST.seenInbox&&SYNCST.seenInbox.has(it.id))continue;const q=parseQuick(it.text);if(q){q.run();labels.push(q.label)}done.push(it.id);(SYNCST.seenInbox=SYNCST.seenInbox||new Set()).add(it.id)}
    if(done.length){await api('/inbox',{method:'DELETE',body:JSON.stringify({ids:done})});DATA_VER++;render(false);tick();toast(labels.length===1?`From Shortcuts: ${labels[0]}`:`${labels.length} things added from Shortcuts`)}
  }catch(e){}finally{INBOX_BUSY=false}}
afterSplash(()=>setTimeout(pullInbox,1500));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(pullInbox,700)});
setInterval(()=>{if(!document.hidden)pullInbox()},45000);
function openQuickSetup(){
  const url=(SYNC.url||'https://life-sync.YOURNAME.workers.dev').replace(/\/+$/,'')+'/inbox';
  NAV_DIR=1;openSheet(`${sheetHead('Quick <em>capture</em>','conn')}${needSrv()}
    <p class="small" style="margin-top:0">Log without opening Life: say <b>“Hey Siri, Life”</b>, press the <b>Action button</b>, or share a link from any app. It lands in Life the next time you open it.</p>
    <div class="set-grp">Make the Shortcut (once, 2 minutes)</div>
    <ol class="steps">
      <li>Open <b>Shortcuts</b> → <b>+</b>. Add <b>Ask for Input</b> (Text). Prompt: <i>What should Life log?</i></li>
      <li>Add <b>Get Contents of URL</b>. Paste the address below. Tap <b>›</b>: Method <b>POST</b>; add a Header <code>X-Life-Key</code> with your key; Request Body <b>JSON</b> with key <code>text</code> = <i>Provided Input</i>.</li>
      <li>Rename the shortcut <b>Life</b>. Now “Hey Siri, Life” works.</li>
      <li><b>Action button:</b> Settings → Action Button → Shortcut → Life. <b>Back Tap:</b> Settings → Accessibility → Touch → Back Tap.</li>
      <li><b>Share sheet:</b> duplicate it, swap Ask for Input for <b>Receive Text, URLs and Images from Share Sheet</b>, add <b>Extract Text from Image</b> for screenshots, and put <code>idea </code> in front so shares land in Ideas.</li>
    </ol>
    ${copyRow('Address',url)}${syncOn()?copyRow('Header X-Life-Key',SYNC.key):''}
    <div class="set-grp">Things you can say</div>
    <div class="qex">${['40g protein','chipotle bowl 850 kcal 45p','weight 172.4','task email Bansal fri','remind me to call dad at 6pm','spent 12.50 coffee','focus 50 problem set','water','workout 45 push day','idea reel saver app'].map(x=>`<button class="chip" data-qtry="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <p class="small">Tap an example to try it here. Anything that doesn’t match lands in Scrap so nothing is lost.</p>`);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-qtry]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();const q=parseQuick(b.dataset.qtry);toast(`Would add: ${q.label}`)},true);

/* ======================================================================
   2) GRADES & DEADLINES
   ====================================================================== */
const LETTERS=[['A',93,4.0],['A-',90,3.7],['B+',87,3.3],['B',83,3.0],['B-',80,2.7],['C+',77,2.3],['C',73,2.0],['C-',70,1.7],['D+',67,1.3],['D',63,1.0],['D-',60,.7],['F',0,0]];
const letterOf=p=>(LETTERS.find(l=>p>=l[1])||LETTERS[LETTERS.length-1]);
const G=()=>(db.grades=db.grades||{});
/* a class can carry its own syllabus scale ([letter, min %, GPA points] high to low); otherwise the standard 93/90/87… scale */
const letterFor=(g,p)=>{const L=(g&&Array.isArray(g.scale)&&g.scale.length)?g.scale:LETTERS;return L.find(l=>p>=l[1])||L[L.length-1]};
/* counted = has a real score (blank, "-" and excused never count; an explicit 0 does) */
const gCounted=i=>!i.ex&&i.score!==''&&i.score!=null&&i.score!=='-'&&num(i.max)>0;
function gOf(cid){const g=G();if(!g[cid])g[cid]={credits:3,target:'A',cats:[{id:uid(),name:'Homework',w:30},{id:uid(),name:'Exams',w:40},{id:uid(),name:'Final',w:30,final:true}],items:[]};return g[cid]}
/* weighted grade: each category's % (points earned ÷ points possible) times its weight, over the weight that has grades so far */
function gradeCalc(g){
  const cats=g.cats.map(c=>{let it=g.items.filter(i=>i.cat===c.id&&gCounted(i));const dropN=num(c.drop)||0;if(dropN&&it.length>dropN)it=it.slice().sort((a,b)=>num(a.score)/num(a.max)-num(b.score)/num(b.max)).slice(dropN);const e=it.reduce((s,i)=>s+num(i.score),0),mx=it.reduce((s,i)=>s+num(i.max),0);return{...c,n:it.length,pct:mx?e/mx*100:null}});
  const graded=cats.filter(c=>c.pct!=null),W=graded.reduce((s,c)=>s+num(c.w),0),cur=W?graded.reduce((s,c)=>s+num(c.w)*c.pct,0)/W:null;
  const fin=cats.find(c=>c.final),others=cats.filter(c=>!c.final&&c.pct!=null),Wo=others.reduce((s,c)=>s+num(c.w),0),curO=Wo?others.reduce((s,c)=>s+num(c.w)*c.pct,0)/Wo:null;
  const SC=(Array.isArray(g.scale)&&g.scale.length)?g.scale:LETTERS,tgt=(SC.find(l=>l[0]===g.target)||SC[0])[1],wf=fin?num(fin.w)/100:0;
  const need=fin&&curO!=null&&wf>0&&fin.pct==null?(tgt-(1-wf)*curO)/wf:null;   /* target = (1−w_f)·current + w_f·x  →  x = (target − (1−w_f)·current) ÷ w_f */
  return{cats,cur,curO,need,tgt,wf,fin}}
function gradeClasses(){return of('class').filter(c=>!c.noGrades&&!c.sample&&!/meeting/i.test(c.title||''))}
function gpaProj(){
  const cls=gradeClasses(),rows=cls.map(c=>{const g=G()[c.id];if(!g)return null;const r=gradeCalc(g);if(r.cur==null)return null;const L=letterFor(g,r.cur);return{c,g,r,L,cr:num(g.credits)||0}}).filter(Boolean);
  const cr=rows.reduce((s,x)=>s+x.cr,0),pts=rows.reduce((s,x)=>s+x.L[2]*x.cr,0),term=cr?pts/cr:null,st=db.settings.gpa||{},cum0=num(st.cum),cr0=num(st.credits);
  const cum=term!=null&&cr0?(cum0*cr0+pts)/(cr0+cr):null;return{rows,term,cum,cr,cum0,cr0}}
function examsAhead(days=30){const out=[];for(const c of gradeClasses()){const g=G()[c.id];if(!g)continue;for(const i of g.items)if(i.exam&&i.date&&!gCounted(i)&&dayDiff(i.date)>=0&&dayDiff(i.date)<=days)out.push({...i,cls:c})}return out.sort((a,b)=>a.date.localeCompare(b.date))}
function gradesView(){
  const P2=gpaProj(),cls=gradeClasses(),ex=examsAhead(30);
  let h=chipsSub('work')+heroBanner('Grades',P2.term!=null?P2.term.toFixed(2):'—',P2.term!=null?`current GPA · from your grades so far in ${P2.rows.length} class${P2.rows.length===1?'':'es'}`:'add scores to see your current GPA',[['Classes',cls.length],['Credits',P2.cr||0],['Exams · 30d',ex.length]],'#B9C6FF','');
  if(ex.length)h+=section('Exams <em>coming up</em>',`<div class="card-s rvcard">${ex.map(x=>`<div class="exrow2"><span class="cdn"><b class="num">${dayDiff(x.date)}</b><small>day${dayDiff(x.date)===1?'':'s'}</small></span><span class="exm2"><b>${esc(x.name)}</b><small>${esc(x.cls.title)} · ${esc(fmtLong(x.date))}</small></span><button class="link" data-studyplan="${x.cls.id}|${x.id}">${ic('block')}Plan study</button></div>`).join('')}</div>`);
  h+=section('Your <em>classes</em>',cls.length?`<div class="gcards">${cls.map(c=>{const g=G()[c.id],r=g?gradeCalc(g):null,L=r&&r.cur!=null?letterFor(g,r.cur):null,nx=g?gNext(g):null;
    return`<button class="gcard card-s" data-gcls="${esc(c.id)}"><span class="gtop"><b>${esc(c.title)}</b>${L?`<span class="glet">${L[0]}</span>`:''}</span><span class="gpct num">${r&&r.cur!=null?r.cur.toFixed(1)+'%':'No scores yet'}</span>
      <i class="gbar"><i style="width:${r&&r.cur!=null?Math.min(100,r.cur):0}%"></i></i>
      <small>${r&&r.cur!=null?'Graded work only · tap for the breakdown':'Tap to add categories and scores'}</small>${nx?`<small class="gnext">Next: <b>${esc(nx.name)}</b> · ${esc(relDue(nx.date))}${nx.max?` · ${esc(nx.max)} pts`:''} · not counted yet</small>`:''}</button>`}).join('')}</div>`:emptyBox('Add your classes in the Week tab first, then track grades here.'));
  return h}
/* scores in three groups: coming up (not counted), graded, and turned in but not graded yet */
function gNext(g){return g.items.filter(i=>!gCounted(i)&&!i.ex&&!i.wait&&i.date&&dayDiff(i.date)>=0).sort((a,b)=>a.date.localeCompare(b.date))[0]||null}
function gItemsHtml(g){
  const catN=i=>(g.cats.find(x=>x.id===i.cat)||{}).name||'';
  const rowH=(i,right,cls)=>`<div class="gitem${cls?' '+cls:''}" data-gitem="${esc(i.id)}"><span><b>${esc(i.name)}</b><small>${esc(catN(i))}${i.date?' · '+esc(fmtDate(i.date)):''}${i.exam?' · exam':''}${i.note?' · '+esc(i.note):''}</small></span><span class="gsc num">${right}</span><button class="x" data-gidel="${esc(i.id)}" aria-label="Delete">${ic('close')}</button></div>`;
  const up=g.items.filter(i=>!gCounted(i)&&!i.ex&&!i.wait&&(!i.date||dayDiff(i.date)>=0)).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'));
  const done=g.items.filter(gCounted).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const wait=g.items.filter(i=>!gCounted(i)&&(i.ex||i.wait||(i.date&&dayDiff(i.date)<0))).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const grp=(t,arr,f)=>arr.length?`<div class="gi-h">${t}<span>${arr.length}</span></div>${arr.map(f).join('')}`:'';
  return grp('Coming up · not counted',up,i=>rowH(i,i.date?(dayDiff(i.date)===0?'due today':`in ${dayDiff(i.date)}d`)+(num(i.max)?` · /${i.max}`:''):(num(i.max)?`/${i.max}`:'—'),'up'))
    +grp('Graded',done,i=>rowH(i,`${i.score}/${i.max} · ${(num(i.score)/num(i.max)*100).toFixed(0)}%`,num(i.score)===0?'zero':''))
    +grp('Not graded yet · not counted',wait,i=>rowH(i,i.ex?'excused':'—','wait'))
    ||'<p class="hint">No scores yet.</p>'}
function openClassGrades(cid){
  const cls=gradeClasses();if(!cid){if(!cls.length){toast('Add a class first (Week tab)');return}cid=cls[0].id}
  const c=find(cid),g=gOf(cid),r=gradeCalc(g);
  const catSel=v=>`<select data-gf="cat">${g.cats.map(x=>`<option value="${esc(x.id)}"${x.id===v?' selected':''}>${esc(x.name)}</option>`).join('')}</select>`;
  openSheet(`${sheetHead(`${esc(c.title)} <em>grades</em>`)}
    ${cls.length>1?`<div class="chips gcls">${cls.map(x=>`<button class="chip${x.id===cid?' on':''}" data-gcls="${esc(x.id)}">${esc(x.title)}</button>`).join('')}</div>`:''}
    <div class="gsum"><div><b class="num">${r.cur!=null?r.cur.toFixed(1)+'%':'—'}</b><span>now${r.cur!=null?' · '+letterFor(g,r.cur)[0]:''}</span></div><label><span>Credits</span><input data-gset="credits" type="number" inputmode="numeric" value="${esc(g.credits)}"></label></div>
    <p class="small" style="margin:6px 0 0">Only graded work counts. Blank, “–” and excused scores, and anything not due yet, are left out.</p>
    <div class="set-grp">Categories <small>weights should add to 100 · now ${g.cats.reduce((s,x)=>s+num(x.w),0)}</small></div>
    <div class="gcats">${r.cats.map(x=>`<div class="gcat" data-gcat="${esc(x.id)}"><input data-gc="name" value="${esc(x.name)}" aria-label="Category name"><span class="gw"><input data-gc="w" type="number" inputmode="decimal" value="${esc(x.w)}" aria-label="Weight"><i>%</i></span><span class="gp num">${x.pct!=null?x.pct.toFixed(0)+'%':'—'}</span><button class="x" data-gcdel="${esc(x.id)}" aria-label="Remove category">${ic('close')}</button></div>`).join('')}
      <button class="link" id="gcAdd">${ic('plus')}Category</button></div>
    <div class="set-grp">Scores &amp; exams</div>
    <div class="gitems">${gItemsHtml(g)}</div>
    <form class="gadd" id="gAdd"><input name="name" placeholder="e.g. Exam 2" required><select name="cat">${g.cats.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select>
      <input name="score" type="number" inputmode="decimal" step="any" placeholder="Score"><input name="max" type="number" inputmode="decimal" step="any" placeholder="Out of" value="100"><input name="date" type="date"><label class="gex"><input type="checkbox" name="exam">Exam</label><button class="primary" type="submit">Add</button></form>
    <p class="small">Leave the score blank for an upcoming exam: you’ll get a countdown and study-block suggestions.</p>`);
  $('#sheetBody').dataset.gcid=cid;
}
function gRefresh(){const cid=$('#sheetBody')?.dataset.gcid;if(!cid)return;save();const st=$('.sheet').scrollTop;openClassGrades(cid);$('.sheet').scrollTop=st;DATA_VER++}
document.addEventListener('change',e=>{const b=$('#sheetBody');if(!b||!b.dataset.gcid||!b.contains(e.target))return;const g=gOf(b.dataset.gcid);
  if(e.target.dataset.gset){const k=e.target.dataset.gset;g[k]=k==='credits'?num(e.target.value):e.target.value;gRefresh();return}
  const row=e.target.closest('[data-gcat]');if(row&&e.target.dataset.gc){const c=g.cats.find(x=>x.id===row.dataset.gcat);c[e.target.dataset.gc]=e.target.dataset.gc==='w'?num(e.target.value):e.target.value;gRefresh()}});
document.addEventListener('submit',e=>{if(e.target.id!=='gAdd')return;e.preventDefault();const f=new FormData(e.target),g=gOf($('#sheetBody').dataset.gcid);
  g.items.push({id:uid(),name:String(f.get('name')).trim()||'Score',cat:f.get('cat'),score:f.get('score')===''?'':num(f.get('score')),max:num(f.get('max'))||100,date:f.get('date')||'',exam:!!f.get('exam')});gRefresh();tick()});
document.addEventListener('click',e=>{const t=e.target.closest('[data-gcls],#gcAdd,[data-gcdel],[data-gidel],[data-gfinal],#gpaSet,[data-studyplan],#spAdd');if(!t)return;e.preventDefault();e.stopImmediatePropagation();
  const d=t.dataset,b=$('#sheetBody'),cid=b&&b.dataset.gcid,g=cid?gOf(cid):null;
  if(d.gcls){openClassGrades(d.gcls);return}
  if(t.id==='gcAdd'){g.cats.push({id:uid(),name:'Category',w:0});gRefresh();return}
  if(d.gcdel){if(g.items.some(i=>i.cat===d.gcdel)){toast('Move or delete its scores first');return}g.cats=g.cats.filter(x=>x.id!==d.gcdel);gRefresh();return}
  if(d.gidel){g.items=g.items.filter(x=>x.id!==d.gidel);gRefresh();return}
  if(d.gfinal){g.cats.forEach(x=>x.final=x.id===d.gfinal?!x.final:false);gRefresh();return}
  if(t.id==='gpaSet'){const s=db.settings.gpa||{};openSheet(`${sheetHead('GPA <em>so far</em>')}<p class="small">Used to project your cumulative GPA after this term.</p><div class="qa" style="grid-template-columns:1fr 1fr"><label class="fld"><span>Cumulative GPA</span><input id="gpaC" type="number" step="0.01" inputmode="decimal" value="${esc(s.cum||'')}" placeholder="3.50"></label><label class="fld"><span>Credits earned</span><input id="gpaN" type="number" inputmode="numeric" value="${esc(s.credits||'')}" placeholder="90"></label></div><div class="sh-actions"><button class="primary" id="gpaSave" style="flex:1">Save</button></div>`);return}
  if(d.studyplan){const[c,i]=d.studyplan.split('|');openStudyPlan(c,i);return}
  if(t.id==='spAdd'){const plan=window.__plan||[];plan.forEach(p=>db.entries.push({id:uid(),type:'task',title:p.title,project:p.project,due:p.due,block:{date:p.date,start:p.start,end:p.end},created:Date.now()}));save();closeSheet();render(false);tick();toast(`${plan.length} study blocks added to your Week`);return}
},true);
document.addEventListener('click',e=>{if(!e.target.closest('#gpaSave'))return;e.preventDefault();e.stopImmediatePropagation();db.settings.gpa={cum:num($('#gpaC').value),credits:num($('#gpaN').value)};save();closeSheet();render(false)},true);
document.addEventListener('click',e=>{const b=e.target.closest('.gcard[data-gcls]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();openClassGrades(b.dataset.gcls)},true);
/* study blocks: free 50-minute slots before the exam, around classes and meetings, one a day, evenings first */
function freeSlots(d,len=50){const busy=dayItems(d).filter(e=>!e.allDay).map(e=>{const cl=e.type==='class'||e.type==='ext'||e.type==='block';const s=toMin(cl?e.start:e.time);let en=cl?toMin(e.end):null;if(s==null)return null;if(en==null||en<=s)en=s+60;return[s-10,en+10]}).filter(Boolean);
  const pref=[19*60,20*60,17*60,15*60,13*60,10*60,21*60],out=[];const now=new Date(),nowM=d===today()?now.getHours()*60+now.getMinutes()+30:0;
  for(const s of pref){const e=s+len;if(s<nowM)continue;if(!busy.some(([a,b])=>s<b&&e>a))out.push([s,e])}return out}
function openStudyPlan(cid,iid){const c=find(cid),g=gOf(cid),it=g.items.find(x=>x.id===iid);if(!it)return;const n=dayDiff(it.date),plan=[];
  for(let k=Math.max(0,n-7);k<n;k++){const d=addDays(k),sl=freeSlots(d);if(sl.length){const[s,e]=sl[0];plan.push({date:d,start:`${pad(Math.floor(s/60))}:${pad(s%60)}`,end:`${pad(Math.floor(e/60))}:${pad(e%60)}`,title:`Study: ${it.name}`,project:c.title,due:it.date})}}
  window.__plan=plan;
  openSheet(`${sheetHead('Study <em>plan</em>')}<p class="small" style="margin-top:0">${esc(it.name)} · ${esc(c.title)} · ${esc(fmtLong(it.date))} (${n} day${n===1?'':'s'})</p>
    ${plan.length?`<div class="card-s rvcard">${plan.map(p=>`<div class="exrow2"><span class="cdn"><b class="num">${esc(wdOf(p.date).slice(0,3))}</b><small>${esc(fmtDate(p.date))}</small></span><span class="exm2"><b>${fmtT(p.start)} – ${fmtT(p.end)}</b><small>50 min, between your classes and meetings</small></span></div>`).join('')}</div>
    <div class="sh-actions"><button class="primary" id="spAdd" style="flex:1">${ic('block')}Add ${plan.length} blocks to my Week</button></div><p class="small">They show up on your schedule as tasks; drag them to move.</p>`:'<p class="hint">No free slots found before the exam. Drag tasks onto the Week view to plan by hand.</p>'}`)}

/* ======================================================================
   3) MONEY
   ====================================================================== */
const AUTO=[[/uber|lyft|shell|exxon|bp |chevron|sunoco|parking|transit|amtrak|bus|gas/i,'Transport'],[/kroger|walmart|food lion|aldi|trader joe|whole foods|target|costco|grocery|safeway|publix|wegmans|lidl/i,'Groceries'],
  [/chipotle|starbucks|mcdonald|chick-fil|subway|panera|pizza|taco|wendy|burger|cafe|coffee|restaurant|doordash|grubhub|uber eats|dining|turner place|bowl|sushi|lunch|dinner|breakfast/i,'Food'],
  [/amazon|best buy|apple\.com|nike|h&m|zara|ebay|etsy|shop/i,'Shopping'],[/netflix|spotify|hulu|verizon|at&t|t-mobile|rent|electric|utility|internet|insurance|icloud|subscription|apple music|youtube/i,'Bills'],
  [/delta|united|american air|airbnb|hotel|marriott|hilton|expedia|booking\.com|flight|airline/i,'Travel'],[/cvs|walgreens|pharmacy|doctor|clinic|dental|gym|planet fitness/i,'Health'],[/bookstore|tuition|chegg|pearson|course|textbook|vt |virginia tech/i,'School'],[/movie|cinema|steam|playstation|xbox|concert|ticket|bar |club/i,'Fun']];
function autoCat(t){for(const[re,c]of AUTO)if(re.test(' '+t+' '))return c;return'Other'}
const budgets=()=>(db.settings.budgets=db.settings.budgets||{});
function monthSpend(mk){const by={};let tot=0;of('expense').filter(e=>e.date&&monthKey(e.date)===mk).forEach(e=>{const a=num(e.amount);tot+=a;by[e.cat||'Other']=(by[e.cat||'Other']||0)+a});return{tot,by}}
function moneyView(){
  const mk=monthKey(today()),{tot,by}=monthSpend(mk),B=budgets(),btot=Object.values(B).reduce((s,v)=>s+num(v),0),dom=+today().slice(8),dim=new Date(+mk.slice(0,4),+mk.slice(5,7),0).getDate();
  const wk=of('expense').filter(e=>e.date&&dayDiff(e.date)>-7&&dayDiff(e.date)<=0).reduce((s,e)=>s+num(e.amount),0),pace=tot/dom*dim;
  let h=chipsSub('work')+heroBanner(new Date().toLocaleDateString(undefined,{month:'long'})+' spending',money(tot),btot?`of <b>${money(btot)}</b> budget · on pace for ${money(Math.round(pace))}`:`on pace for ${money(Math.round(pace))} this month`,[['This week',money(Math.round(wk))],['Per day',money(Math.round(tot/dom))],['Left',btot?money(Math.round(btot-tot)):'—']],'#9DE0B8',
    `<div class="hero-actions"><button class="pill light" id="mAdd">${ic('plus')}Log</button><button class="pill glassy" id="mBud">${ic('gear')}Budgets</button><button class="pill glassy" id="mCsv">${ic('copy')}Import</button></div>`);
  h+=section('Quick <em>log</em>',`<div class="card-s rvcard mquick"><div class="mamt"><span>$</span><input id="mAmt" type="number" inputmode="decimal" step="0.01" placeholder="0.00" aria-label="Amount" enterkeyhint="next"><input id="mWhat" placeholder="What (optional)" aria-label="What" enterkeyhint="done"><button class="mdone" id="mDone" type="button">Done</button></div><div class="mcats">${MCATS.map(([c,e])=>`<button class="mcat" data-mcat="${c}"><span>${e}</span>${c}</button>`).join('')}</div>${MLAST&&Date.now()-MLAST.t<15000?`<div class="mok" id="mOk"><span>${ic('check')}</span><b>Logged ${money(MLAST.a)} · ${esc(MLAST.cat)}</b><button type="button" id="mUndo">Undo</button></div>`:`<p class="small" style="margin:10px 0 0">Type the amount, then tap a category to log it.</p>`}</div>`);
  const cats=MCATS.map(c=>c[0]).filter(c=>by[c]||num(B[c]));
  if(cats.length)h+=section('By <em>category</em>',`<div class="card-s rvcard">${cats.sort((a,b)=>(by[b]||0)-(by[a]||0)).map(c=>{const s=by[c]||0,b=num(B[c]),p=b?s/b:0;return`<div class="cbar"><div class="ct"><span>${catEmoji(c)} ${c}</span><b class="num">${money(Math.round(s))}${b?`<small> / ${money(b)}</small>`:''}</b></div><div class="tr"><i style="width:${Math.min(100,b?p*100:(tot?s/tot*100:0)).toFixed(1)}%;background:${b&&p>1?'var(--late)':b&&p>.85?'var(--soon)':'var(--good)'}"></i></div></div>`}).join('')}</div>`);
  const recent=of('expense').sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.created-a.created)).slice(0,40);
  h+=section('Recent',list(recent,'Nothing logged yet. Type “spent 12 coffee” in the quick bar, or import your bank’s CSV.'));
  return h}
function openMoneyAdd(){state.sub.work='expense';if(state.tab!=='work'){state.tab='work'}render(false);setTimeout(()=>{const a=$('#mAmt');if(a){a.scrollIntoView({block:'center',behavior:'smooth'});a.focus()}},350)}
let MLAST=null;
document.addEventListener('click',e=>{const t=e.target.closest('[data-mcat],#mAdd,#mBud,#mCsv,#mBudSave,#csvGo,#mDone,#mUndo');if(!t)return;e.preventDefault();e.stopImmediatePropagation();
  if(t.id==='mDone'){try{document.activeElement.blur()}catch(x){}return}
  if(t.id==='mUndo'){if(MLAST&&MLAST.id){db.entries=db.entries.filter(x=>x.id!==MLAST.id);save()}MLAST=null;const y=SC.scrollTop;render(false);SC.scrollTop=y;toast('Removed');return}
  if(t.dataset.mcat){const a=num($('#mAmt').value);if(!a){const i=$('#mAmt');i.focus();i.closest('.mamt').animate([{transform:'translateX(0)'},{transform:'translateX(-6px)'},{transform:'translateX(6px)'},{transform:'translateX(0)'}],{duration:260});return}const w=$('#mWhat').value.trim()||t.dataset.mcat;
    try{document.activeElement&&document.activeElement.blur()}catch(x){}
    const n0=db.entries.length;addEntry({type:'expense',title:cap(w),amount:a,cat:t.dataset.mcat,date:today()});const ne=db.entries[db.entries.length-1];MLAST={a,cat:t.dataset.mcat,id:n0<db.entries.length?ne.id:null,t:Date.now()};tick();
    const y=SC.scrollTop;render(false);SC.scrollTop=y;const ok=$('#mOk');if(ok)ok.animate([{transform:'scale(.92)',opacity:0},{transform:'none',opacity:1}],{duration:360,easing:'cubic-bezier(.3,1.4,.5,1)'});return}
  if(t.id==='mAdd'){openMoneyAdd();return}
  if(t.id==='mBud'){const B=budgets();openSheet(`${sheetHead('Monthly <em>budgets</em>')}<p class="small" style="margin-top:0">Leave blank for no limit. Bars turn amber at 85% and red over budget.</p><div class="mbuds">${MCATS.map(([c,em])=>`<label class="fld"><span>${em} ${c}</span><input data-bud="${c}" type="number" inputmode="decimal" value="${esc(B[c]||'')}" placeholder="—"></label>`).join('')}</div><div class="sh-actions"><button class="primary" id="mBudSave" style="flex:1">Save</button></div>`);return}
  if(t.id==='mBudSave'){const B={};$$('[data-bud]').forEach(i=>{if(num(i.value)>0)B[i.dataset.bud]=num(i.value)});db.settings.budgets=B;save();closeSheet();render(false);return}
  if(t.id==='mCsv'){const inp=document.createElement('input');inp.type='file';inp.accept='.csv,text/csv,text/plain';inp.onchange=()=>inp.files[0]&&inp.files[0].text().then(csvPreview);inp.click();return}
  if(t.id==='csvGo'){const rows=window.__csv||[];rows.forEach(r=>db.entries.push({id:uid(),type:'expense',title:r.title,amount:r.amount,cat:r.cat,date:r.date,src:'csv',csv:r.key,created:Date.now()}));save();closeSheet();render(false);tick();toast(`Imported ${rows.length} purchases`);return}
},true);
document.addEventListener('keydown',e=>{if(e.target.id==='mAmt'&&e.key==='Enter'){e.preventDefault();$('#mWhat')?.focus()}});
function csvSplit(line){const out=[];let cur='',q=false;for(let i=0;i<line.length;i++){const ch=line[i];if(q){if(ch==='"'&&line[i+1]==='"'){cur+='"';i++}else if(ch==='"')q=false;else cur+=ch}else if(ch==='"')q=true;else if(ch===','){out.push(cur);cur=''}else cur+=ch}out.push(cur);return out.map(s=>s.trim())}
function csvDate(s){s=s.trim();let m;if((m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)))return`${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;if((m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/)))return`${m[3].length===2?'20'+m[3]:m[3]}-${pad(+m[1])}-${pad(+m[2])}`;return''}
function csvPreview(text){
  const lines=text.replace(/\r/g,'').split('\n').filter(l=>l.trim());if(lines.length<2){toast('That file looks empty');return}
  const head=csvSplit(lines[0]).map(h=>h.toLowerCase()),col=re=>head.findIndex(h=>re.test(h));
  const ci={date:col(/date|posted/),desc:col(/desc|payee|merchant|name|memo|details/),amt:col(/^amount$|amount|amt/),deb:col(/debit|withdraw/),cred:col(/credit|deposit/)};
  if(ci.date<0||ci.desc<0||(ci.amt<0&&ci.deb<0)){toast('Couldn’t find Date, Description and Amount columns');return}
  const raw=lines.slice(1).map(csvSplit),amt=r=>ci.deb>=0?(num(String(r[ci.deb]).replace(/[$,]/g,''))||-(num(String(r[ci.cred]||'').replace(/[$,]/g,''))||0)):num(String(r[ci.amt]).replace(/[$,()]/g,''))*(String(r[ci.amt]).includes('(')?-1:1);
  const vals=raw.map(amt),negSpend=ci.deb<0&&vals.filter(v=>v<0).length>=vals.filter(v=>v>0).length;   /* most banks list purchases as negative numbers */
  const have=new Set(of('expense').map(e=>e.csv).filter(Boolean));let skipped=0;const rows=[];
  raw.forEach((r,i)=>{let v=vals[i];if(negSpend)v=-v;const date=csvDate(r[ci.date]||''),desc=(r[ci.desc]||'').replace(/\s{2,}/g,' ').trim();if(!date||!(v>0)||/payment|transfer|deposit|refund|interest|zelle from/i.test(desc)){skipped++;return}
    const key=`${date}|${v.toFixed(2)}|${desc.toLowerCase()}`;if(have.has(key)){skipped++;return}have.add(key);rows.push({date,amount:+v.toFixed(2),title:cap(desc.toLowerCase().replace(/\b(pos|debit|purchase|card|\d{4,})\b/g,'').replace(/\s{2,}/g,' ').trim()).slice(0,60)||'Purchase',cat:autoCat(desc),key})});
  window.__csv=rows;const by={};rows.forEach(r=>by[r.cat]=(by[r.cat]||0)+r.amount);
  openSheet(`${sheetHead('Import <em>purchases</em>')}<p class="small" style="margin-top:0">Found <b>${rows.length}</b> purchases totalling <b>${money(rows.reduce((s,r)=>s+r.amount,0))}</b>. Skipped ${skipped} (payments, refunds, duplicates already in Life).</p>
    <div class="card-s rvcard">${Object.entries(by).sort((a,b)=>b[1]-a[1]).map(([c,v])=>`<div class="cbar"><div class="ct"><span>${catEmoji(c)} ${c}</span><b class="num">${money(Math.round(v))}</b></div><div class="tr"><i style="width:${Math.min(100,v/Math.max(...Object.values(by))*100).toFixed(1)}%;background:var(--good)"></i></div></div>`).join('')}</div>
    <p class="small">Categories are guessed from the merchant name; tap any purchase later to change it.</p><div class="sh-actions"><button class="primary" id="csvGo" style="flex:1"${rows.length?'':' disabled'}>Import ${rows.length}</button></div>`)}

/* ======================================================================
   4) INSIGHTS — honest, simple correlations across your own days
   ====================================================================== */
function pearson(xs,ys){const n=xs.length;if(n<3)return 0;const mx=xs.reduce((a,b)=>a+b,0)/n,my=ys.reduce((a,b)=>a+b,0)/n;let sxy=0,sx=0,sy=0;for(let i=0;i<n;i++){const a=xs[i]-mx,b=ys[i]-my;sxy+=a*b;sx+=a*a;sy+=b*b}return sx&&sy?sxy/Math.sqrt(sx*sy):0}
function daySeries(days=56){
  const foodBy={},focBy={},woBy={},spBy={};
  of('food').forEach(e=>{if(e.date){const f=foodBy[e.date]=foodBy[e.date]||{k:0,p:0};f.k+=num(e.kcal);f.p+=num(e.protein)}});
  of('focus').forEach(e=>{if(e.date)focBy[e.date]=(focBy[e.date]||0)+num(e.minutes)});
  of('workout').forEach(e=>{if(e.date)woBy[e.date]=(woBy[e.date]||0)+(num(e.minutes)||45)});
  of('expense').forEach(e=>{if(e.date)spBy[e.date]=(spBy[e.date]||0)+num(e.amount)});
  const hs=habits(),L=hlog(),out=[];
  for(let i=days-1;i>=0;i--){const d=addDays(-i),h=hday(d)||{},hc=hs.length?hs.reduce((s,x)=>s+Math.min(1,((L[d]||{})[x.id]||0)/x.target),0)/hs.length:null;
    out.push({d,sleep:num(h.sleepMin)?num(h.sleepMin)/60:null,steps:num(h.steps)||null,focus:focBy[d]!=null?focBy[d]:(i<days?null:null),focusAny:focBy[d]||0,wo:woBy[d]||0,prot:foodBy[d]?foodBy[d].p:null,kcal:foodBy[d]?foodBy[d].k:null,habit:hc,spend:spBy[d]||0,done:of('task').filter(e=>e.doneAt&&iso(new Date(e.doneAt))===d).length})}
  return out}
function insights(){
  const S2=daySeries(56),R=[],fmt={sleep:v=>v.toFixed(1)+' h',focusAny:v=>Math.round(v)+' min',steps:v=>fmtN(v),kcal:v=>fmtN(v)+' kcal',habit:v=>Math.round(v*100)+'%',done:v=>v.toFixed(1),spend:v=>money(Math.round(v))};
  const pairs=[['sleep','focusAny',0,'sleep','focus time','after more sleep'],['sleep','habit',0,'sleep','habits done','after more sleep'],['sleep','kcal',0,'sleep','calories eaten','after less sleep',true],['sleep','done',0,'sleep','tasks finished','after more sleep'],
    ['steps','sleep',1,'steps','sleep that night','on more active days'],['wo','sleep',1,'workouts','sleep that night','on workout days'],['sleep','spend',0,'sleep','spending','after less sleep',true]];
  for(const[x,y,lag,xn,yn,phrase,inv]of pairs){const xs=[],ys=[];for(let i=0;i+lag<S2.length;i++){const a=S2[i][x],b=S2[i+lag][y];if(a==null||b==null||(x==='wo'&&false))continue;if(y==='kcal'&&!b)continue;xs.push(a);ys.push(b)}
    if(xs.length<10)continue;const r=pearson(xs,ys);if(Math.abs(r)<.3)continue;
    const med=[...xs].sort((a,b)=>a-b)[xs.length>>1],hi=ys.filter((_,i)=>xs[i]>med),lo=ys.filter((_,i)=>xs[i]<=med);if(hi.length<3||lo.length<3)continue;
    const mh=hi.reduce((a,b)=>a+b,0)/hi.length,ml=lo.reduce((a,b)=>a+b,0)/lo.length,diff=mh-ml,f=fmt[y]||(v=>v.toFixed(1));
    R.push({r,n:xs.length,text:inv?`${cap(yn)} is <b>${f(Math.abs(diff))} ${diff<0?'higher':'lower'}</b> ${phrase}`:`${cap(yn)} is <b>${f(Math.abs(diff))} ${diff>0?'higher':'lower'}</b> ${phrase}`,sub:`Days above vs below your median ${xn} · r = ${r.toFixed(2)} · ${xs.length} days`})}
  /* best focus hour */
  const byH={};of('focus').filter(e=>e.start).forEach(e=>{const h=new Date(e.start).getHours();const b=byH[h]=byH[h]||{n:0,m:0,r:0,rn:0};b.n++;b.m+=num(e.minutes);if(e.rating){b.r+=num(e.rating);b.rn++}});
  const hrs=Object.entries(byH).filter(([,b])=>b.n>=3).map(([h,b])=>({h:+h,n:b.n,score:b.rn?b.r/b.rn:b.m/b.n/10,avg:b.m/b.n,rating:b.rn?b.r/b.rn:null})).sort((a,b)=>b.score-a.score);
  if(hrs.length>=2){const t=hrs[0],lbl=h=>fmtT(`${pad(h)}:00`);R.push({r:.99,n:t.n,text:`Your best focus hour is <b>${lbl(t.h)}–${lbl((t.h+1)%24)}</b>`,sub:`${t.n} sessions${t.rating?` · ${t.rating.toFixed(1)}/5 focus`:''} · ${Math.round(t.avg)} min average`})}
  R.sort((a,b)=>Math.abs(b.r)-Math.abs(a.r));
  const logged=S2.filter(d=>d.sleep!=null).length;return{R,logged}}
function insightSection(){const{R,logged}=insights();
  const body=R.length?`<div class="card-s rvcard ins">${R.slice(0,3).map(x=>`<div class="insr"><span class="insi">${ic('spark')}</span><span><b>${x.text}</b><small>${x.sub}</small></span></div>`).join('')}<p class="small" style="margin:6px 0 0">These are correlations in your own data, not proof of cause.${R.length>3?` <button class="link" id="insMore">${R.length-3} more</button>`:''}</p></div>`
    :`<div class="card-s rvcard"><p class="small" style="margin:0">Insights appear once there are about 10 days with both sleep and the thing it’s compared to (${logged} days with sleep so far). Keep Fitbit synced and log focus, food and habits.</p></div>`;
  return section('Insights',body)}
document.addEventListener('click',e=>{if(!e.target.closest('#insMore'))return;e.preventDefault();e.stopImmediatePropagation();const{R}=insights();
  openSheet(`${sheetHead('<em>Insights</em>')}<div class="card-s rvcard ins">${R.map(x=>`<div class="insr"><span class="insi">${ic('spark')}</span><span><b>${x.text}</b><small>${x.sub}</small></span></div>`).join('')}</div><p class="small">r runs from −1 to 1; above 0.3 or below −0.3 is a noticeable pattern. “Higher/lower” compares your days above vs below the median.</p>`)},true);

/* ======================================================================
   5) TIME-BLOCKING — drag tasks onto the day
   ====================================================================== */
const _dayItemsM=dayItems;dayItems=function(d){const base=_dayItemsM(d);const bl=of('task').filter(e=>e.block&&e.block.date===d&&!e.done).map(e=>({...e,type:'block',start:e.block.start,end:e.block.end,place:e.project||''}));
  return bl.length?[...base,...bl].sort((a,b)=>((a.start||a.time||'')).localeCompare(b.start||b.time||'')):base};
const _calCardM=calCard;calCard=function(){const h=_calCardM();if(calView()!=='day')return h;const d=anchor(),open=of('task').filter(e=>!e.done&&!(e.block&&e.block.date===d)).sort(byDue).slice(0,14);
  if(!open.length)return h;
  return`<div class="tray card-s"><div class="tray-h"><b>Plan this day</b><small>Hold a task and drag it onto a time</small></div><div class="tray-l">${open.map(e=>`<button class="tchip" data-tdrag="${esc(e.id)}"><span class="tt">${esc(e.title)}</span>${e.due?`<small>${esc(relDue(e.due))}</small>`:''}</button>`).join('')}</div></div>`+h};
(function(){ /* drag from the tray (or move an existing block) onto the day grid, snapping to 15 minutes */
  let dr=null;
  const slotAt=(x,y)=>{const sc=$('.day-scroll'),body=sc&&sc.querySelector('.wk-body');if(!sc||!body)return null;const r=body.getBoundingClientRect(),sr=sc.getBoundingClientRect();if(x<sr.left||x>sr.right||y<sr.top-20||y>sr.bottom+20)return null;
    const h0=+sc.dataset.h0,ph=+sc.dataset.ph,m=Math.round(((y-r.top)/ph*60+h0*60)/15)*15;return{m:Math.max(0,Math.min(23*60+45,m)),y:r.top+(m-h0*60)/60*ph,r}};
  function start(e,id,label){const t=find(id);if(!t)return;const g=document.createElement('div');g.className='tghost';g.textContent=label||t.title;document.body.appendChild(g);
    const line=document.createElement('div');line.className='tline';document.body.appendChild(line);dr={id,g,line,dur:t.block?toMin(t.block.end)-toMin(t.block.start):(num(t.est)||50)};move(e);try{navigator.vibrate&&navigator.vibrate(8)}catch(x){}}
  function move(e){if(!dr)return;dr.g.style.transform=`translate(${e.clientX-20}px,${e.clientY-28}px)`;const s=slotAt(e.clientX,e.clientY);if(s){dr.line.style.cssText=`display:block;left:${s.r.left}px;width:${s.r.width}px;top:${s.y}px`;dr.line.dataset.t=fmtT(`${pad(Math.floor(s.m/60))}:${pad(s.m%60)}`);dr.m=s.m}else{dr.line.style.display='none';dr.m=null}
    const sc=$('.day-scroll');if(sc){const r=sc.getBoundingClientRect();if(e.clientY<r.top+30)sc.scrollTop-=8;else if(e.clientY>r.bottom-30)sc.scrollTop+=8}}
  function end(){if(!dr)return;const{id,m,dur}=dr;dr.g.remove();dr.line.remove();dr=null;if(m==null)return;const t=find(id),d=anchor(),e2=m+dur;
    t.block={date:d,start:`${pad(Math.floor(m/60))}:${pad(m%60)}`,end:`${pad(Math.floor(Math.min(e2,1439)/60))}:${pad(Math.min(e2,1439)%60)}`};save();render(false);tick();toast(`${t.title} · ${fmtT(t.block.start)}`)}
  let hold=null;
  document.addEventListener('pointerdown',e=>{const c=e.target.closest('[data-tdrag],.blk.k-block');if(!c)return;const id=c.dataset.tdrag||c.dataset.open;const go=()=>{hold=null;start(e,id)};
    if(e.pointerType==='mouse'&&c.dataset.tdrag){e.preventDefault();go();return}hold={t:setTimeout(go,280),x:e.clientX,y:e.clientY}},true);
  document.addEventListener('pointermove',e=>{if(hold&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>8){clearTimeout(hold.t);hold=null}if(dr){e.preventDefault();move(e)}},{passive:false});
  document.addEventListener('pointerup',e=>{if(hold){clearTimeout(hold.t);hold=null}if(dr){e.preventDefault();e.stopPropagation();const was=dr;end();window.__tdragEnd=Date.now()}},true);
  document.addEventListener('click',e=>{if(window.__tdragEnd&&Date.now()-window.__tdragEnd<300){e.stopPropagation();e.preventDefault()}},true);
  document.addEventListener('touchmove',e=>{if(dr)e.preventDefault()},{passive:false});
})();
/* a blocked task's detail gets an "Unschedule" button */
const _openDetailB=openDetail;openDetail=function(id){_openDetailB(id);const e=find(id);if(!e||e.type!=='task'||!e.block)return;const a=$('#sheetBody .sh-actions');if(a)a.insertAdjacentHTML('beforebegin',`<p class="small">Planned ${esc(fmtLong(e.block.date))}, ${fmtT(e.block.start)}–${fmtT(e.block.end)} <button class="link" data-unblock="${esc(e.id)}">Unschedule</button></p>`)};
document.addEventListener('click',e=>{const b=e.target.closest('[data-unblock]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();const t=find(b.dataset.unblock);delete t.block;save();closeSheet();render(false)},true);

/* ======================================================================
   6) FLASHCARDS — spaced repetition (SM-2)
   ====================================================================== */
const CARDS=()=>(db.cards=db.cards||[]);
const dueCards=deck=>CARDS().filter(c=>(!deck||c.deck===deck)&&(c.due||'')<=today());
/* SM-2: q = 1 (again) 3 (hard) 4 (good) 5 (easy). ease ← ease + 0.1 − (5−q)(0.08 + 0.02(5−q)), floor 1.3; interval 1 → 3 → interval × ease */
function sm2(c,q){c.ef=c.ef||2.5;if(q<3){c.reps=0;c.ivl=0}else{c.reps=(c.reps||0)+1;c.ivl=c.reps===1?1:c.reps===2?3:Math.round((c.ivl||1)*c.ef*(q===3?.85:q===5?1.3:1))}
  c.ef=Math.max(1.3,c.ef+.1-(5-q)*(.08+(5-q)*.02));c.due=addDays(c.ivl);c.last=Date.now();return c}
const ivlLabel=(c,q)=>{const x=sm2({...c},q);return x.ivl===0?'today':x.ivl===1?'1 day':x.ivl<30?x.ivl+' days':Math.round(x.ivl/30)+' mo'};
function cardsView(){
  const cs=CARDS(),decks=[...new Set(cs.map(c=>c.deck||'General'))],due=dueCards();
  let h=chipsSub('mind')+heroBanner('Flashcards',`${due.length}`,`card${due.length===1?'':'s'} due today · ${cs.length} total`,decks.slice(0,3).map(d=>[d,dueCards(d).length+' due']),'#FFD27A',
    `<div class="hero-actions"><button class="pill light" data-study=""${due.length?'':' disabled'}>${ic('cards')}Study ${due.length||''}</button><button class="pill glassy" id="cardNew">${ic('plus')}New card</button></div>`);
  if(decks.length)h+=section('Decks',`<div class="decks">${decks.map(d=>{const n=cs.filter(c=>(c.deck||'General')===d).length,du=dueCards(d).length;return`<button class="deck card-s" data-study="${esc(d)}"><b>${esc(d)}</b><small>${n} card${n===1?'':'s'} · ${du} due</small></button>`}).join('')}</div>`);
  h+=section('All cards',cs.length?`<ul class="list card-s">${cs.slice().reverse().slice(0,60).map(c=>`<li class="row"><span class="ico k-cards">${ic('cards')}</span><button class="rowbtn" data-cardedit="${esc(c.id)}"><span class="rt">${c.img?'(picture) ':''}${esc(c.front||'(picture)')}</span><span class="rs">${esc(c.deck||'General')} · next ${c.due<=today()?'today':esc(fmtDate(c.due))}</span></button></li>`).join('')}</ul>`:emptyBox('Make cards here, or lasso something in a notebook and tap “Flashcard”.'));
  return h}
function openCardForm(pre={}){const c=pre.id?CARDS().find(x=>x.id===pre.id):null,v=c||pre,decks=[...new Set(CARDS().map(x=>x.deck||'General'))];
  openSheet(`${sheetHead(c?'Edit <em>card</em>':'New <em>card</em>')}
    <label class="fld"><span>Deck</span><input id="cdDeck" list="cdDecks" value="${esc(v.deck||decks[0]||'')}" placeholder="e.g. ISE 4404"><datalist id="cdDecks">${decks.map(d=>`<option value="${esc(d)}">`).join('')}</datalist></label>
    ${v.img?`<div class="cdimg"><img src="${safeImg(v.img)}" alt="Front"></div>`:''}
    <label class="fld"><span>Front${v.img?' (optional text)':''}</span><textarea id="cdF" rows="2" placeholder="Question">${esc(v.front||'')}</textarea></label>
    <label class="fld"><span>Back</span><textarea id="cdB" rows="3" placeholder="Answer">${esc(v.back||'')}</textarea></label>
    <div class="sh-actions">${c?`<button class="danger" id="cdDel">Delete</button>`:''}<button class="primary" id="cdSave" style="flex:1">Save card</button></div>`);
  $('#sheetBody').dataset.card=c?c.id:'';$('#sheetBody')._img=v.img||null;setTimeout(()=>$('#cdF')?.focus(),400)}
document.addEventListener('click',e=>{const t=e.target.closest('#cardNew,#cdSave,#cdDel,[data-cardedit],[data-study],[data-crate],#crShow,#crClose');if(!t)return;e.preventDefault();e.stopImmediatePropagation();
  if(t.id==='cardNew'){openCardForm();return}
  if(t.dataset.cardedit){openCardForm({id:t.dataset.cardedit});return}
  if(t.id==='cdSave'){const b=$('#sheetBody'),id=b.dataset.card,f=$('#cdF').value.trim(),bk=$('#cdB').value.trim(),deck=$('#cdDeck').value.trim()||'General';if(!f&&!b._img){toast('Add a question');return}
    if(id){Object.assign(CARDS().find(x=>x.id===id),{front:f,back:bk,deck})}else CARDS().push({id:uid(),deck,front:f,back:bk,img:b._img||'',ef:2.5,ivl:0,reps:0,due:today(),created:Date.now()});save();closeSheet();render(false);tick();return}
  if(t.id==='cdDel'){arm(t,'Tap again to delete',()=>{db.cards=CARDS().filter(x=>x.id!==$('#sheetBody').dataset.card);save();closeSheet();render(false)});return}
  if(t.dataset.study!==undefined){study(t.dataset.study||null);return}
  if(t.id==='crShow'){$('#crView').classList.add('flip');return}
  if(t.dataset.crate){const q=+t.dataset.crate,c=CARDS().find(x=>x.id===STUDY.q[0]);sm2(c,q);STUDY.q.shift();if(q<3)STUDY.q.push(c.id);STUDY.done++;save();nextCard();return}
  if(t.id==='crClose'){endStudy();return}
},true);
let STUDY=null;
function study(deck){const q=dueCards(deck).map(c=>c.id);if(!q.length){toast('Nothing due. Nice.');return}STUDY={q,done:0,deck};let v=$('#crWrap');if(!v){v=document.createElement('div');v.id='crWrap';document.body.appendChild(v)}v.hidden=false;requestAnimationFrame(()=>v.classList.add('on'));nextCard()}
function nextCard(){const v=$('#crWrap');if(!STUDY.q.length){v.innerHTML=`<div class="cr-top"><span></span><button class="fv-btn" id="crClose" aria-label="Close">${ic('close')}</button></div><div class="cr-done"><b class="num">${STUDY.done}</b><span>reviews done. See you ${(()=>{const n=CARDS().map(c=>c.due).filter(d=>d>today()).sort()[0];return n?fmtLong(n).toLowerCase():'soon'})()}.</span></div><button class="fv-main" id="crClose">Done</button>`;tick();return}
  const c=CARDS().find(x=>x.id===STUDY.q[0]);
  v.innerHTML=`<div class="cr-top"><span class="cap">${esc(c.deck||'General')} · ${STUDY.q.length} left</span><button class="fv-btn" id="crClose" aria-label="Close">${ic('close')}</button></div>
    <div class="cr-card" id="crView"><div class="cr-f">${c.img?`<img src="${safeImg(c.img)}" alt="">`:''}${c.front?`<p>${esc(c.front)}</p>`:''}</div><div class="cr-b"><p>${esc(c.back||'(no answer written)')}</p></div></div>
    <div class="cr-acts"><button class="fv-main cr-show" id="crShow">Show answer</button>
      <div class="cr-rate">${[[1,'Again','late'],[3,'Hard','soon'],[4,'Good','good'],[5,'Easy','accent']].map(([q,l,k])=>`<button data-crate="${q}" class="k-${k}"><b>${l}</b><small>${ivlLabel(c,q)}</small></button>`).join('')}</div></div>`}
function endStudy(){const v=$('#crWrap');if(!v)return;v.classList.remove('on');setTimeout(()=>{v.hidden=true;v.innerHTML=''},300);STUDY=null;render(false)}
window.addEventListener('life-make-card',e=>{const d=e.detail||{};if(window.NOTES)NOTES.close();setTimeout(()=>openCardForm({img:d.img,deck:d.deck,front:d.text||''}),360)});

/* ======================================================================
   7) TRIPS
   ====================================================================== */
const PACK=['Passport / ID','Phone charger','Headphones','Toothbrush & toothpaste','Medication','Clothes for each day','Sleepwear','Sunglasses','Sunscreen','Swimsuit','Laptop + charger','Travel adapter','Wallet & cards','Water bottle'];
function tripsView(){const ts=of('trip').sort((a,b)=>(a.date||'').localeCompare(b.date||'')),up=ts.filter(t=>!t.end||dayDiff(t.end)>=0),past=ts.filter(t=>t.end&&dayDiff(t.end)<0).reverse(),nx=up[0];
  return chipsSub('mind')+heroBanner('Trips',nx&&nx.date?(dayDiff(nx.date)>0?`${dayDiff(nx.date)}`:'Now'):'—',nx?`${dayDiff(nx.date)>0?'days until ':''}<b>${esc(nx.title)}</b>`:'no trips planned',[['Upcoming',up.length],['Past',past.length]],'#7FD3FF',`<div class="hero-actions"><button class="pill light" data-add="trip">${ic('plus')}Plan a trip</button></div>`)
    +section('Upcoming',list(up,'Plan your next trip: itinerary, packing list and a countdown.'))+(past.length?section('Past',list(past,'')):'')}
function openTrip(id){const e=find(id);if(!e)return;e.itin=e.itin||[];e.pack=e.pack||[];
  const days=[];if(e.date){const n=e.end?Math.max(0,Math.min(30,dayDiff(e.end)-dayDiff(e.date))):0;for(let i=0;i<=n;i++){const d=new Date(e.date+'T12:00');d.setDate(d.getDate()+i);days.push(iso(d))}}
  const spent=e.date?of('expense').filter(x=>x.date>=e.date&&x.date<=(e.end||e.date)).reduce((s,x)=>s+num(x.amount),0):0,n=e.date?dayDiff(e.date):null,packed=e.pack.filter(p=>p.done).length;
  const html=`<div class="sh-h"><div class="lhs"><span class="cap">Trip</span></div><button type="button" class="x" data-close aria-label="Close">${ic('close')}</button></div>
    <div class="trip-hd"><h3>${esc(e.title)}</h3><p>${esc([e.place,e.date?`${fmtLong(e.date)}${e.end?' – '+fmtLong(e.end):''}`:''].filter(Boolean).join(' · '))}</p>
      ${n!=null?`<div class="trip-cd"><b class="num">${n>0?n:n===0?'Today':'Now'}</b><span>${n>0?`day${n===1?'':'s'} to go`:n===0?'you leave':'enjoy it'}</span></div>`:''}</div>
    <div class="gsum"><div><b class="num">${packed}/${e.pack.length}</b><span>packed</span></div><div><b class="num">${money(Math.round(spent))}</b><span>spent during trip</span></div><div><b class="num">${e.itin.length}</b><span>plans</span></div></div>
    <div class="set-grp">Itinerary</div>
    ${(days.length?days:['']).map(d=>{const it=e.itin.filter(x=>(x.d||'')===d).sort((a,b)=>(a.t||'').localeCompare(b.t||''));return`<div class="itd"><b>${d?esc(wdOf(d)+' '+fmtDate(d)):'Plans'}</b>${it.map(x=>`<div class="iti"><span class="num">${x.t?fmtT(x.t):''}</span><span>${esc(x.text)}</span><button class="x" data-itdel="${e.id}|${x.id}" aria-label="Remove">${ic('close')}</button></div>`).join('')}</div>`}).join('')}
    <form class="gadd" data-itadd="${esc(e.id)}"><select name="d">${(days.length?days:['']).map(d=>`<option value="${d}">${d?esc(wdOf(d).slice(0,3)+' '+fmtDate(d)):'Any day'}</option>`).join('')}</select><input name="t" type="time"><input name="text" placeholder="e.g. Old San Juan walking tour" required><button class="primary" type="submit">Add</button></form>
    <div class="set-grp">Packing <small>${packed} of ${e.pack.length}</small></div>
    <div class="pack">${e.pack.map(p=>`<button class="pk${p.done?' on':''}" data-pk="${e.id}|${p.id}"><i>${p.done?ic('check'):''}</i>${esc(p.text)}</button>`).join('')}</div>
    <form class="gadd" data-pkadd="${esc(e.id)}"><input name="text" placeholder="Add an item" required><button class="primary" type="submit">Add</button>${e.pack.length?'':`<button class="secondary" type="button" data-pkdef="${esc(e.id)}">Use the usual list</button>`}</form>
    <div class="sh-actions"><button class="primary" data-edit="${esc(e.id)}">${ic('edit')}Edit trip</button></div>`;
  if(!wrap.hidden&&wrap.classList.contains('open')&&$('#sheetBody .trip-hd')){const st=$('.sheet').scrollTop;$('#sheetBody').innerHTML=html;$('.sheet').scrollTop=st}else openSheet(html)}
document.addEventListener('submit',e=>{const f=e.target;if(f.dataset.itadd){e.preventDefault();const t=find(f.dataset.itadd),fd=new FormData(f);t.itin=t.itin||[];t.itin.push({id:uid(),d:fd.get('d')||'',t:fd.get('t')||'',text:String(fd.get('text')).trim()});save();openTrip(t.id)}
  if(f.dataset.pkadd){e.preventDefault();const t=find(f.dataset.pkadd),fd=new FormData(f);t.pack=t.pack||[];t.pack.push({id:uid(),text:String(fd.get('text')).trim(),done:false});save();openTrip(t.id)}},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-itdel],[data-pk],[data-pkdef]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
  if(b.dataset.itdel){const[id,x]=b.dataset.itdel.split('|'),t=find(id);t.itin=t.itin.filter(i=>i.id!==x);save();openTrip(id);return}
  if(b.dataset.pk){const[id,x]=b.dataset.pk.split('|'),t=find(id),p=t.pack.find(i=>i.id===x);p.done=!p.done;save();openTrip(id);if(p.done&&t.pack.every(i=>i.done)){tick();toast('All packed')}return}
  if(b.dataset.pkdef){const t=find(b.dataset.pkdef);t.pack=PACK.map(x=>({id:uid(),text:x,done:false}));save();openTrip(t.id)}},true);

/* ======================================================================
   8) PEOPLE & FOLLOW-UPS on job applications
   ====================================================================== */
const _openJobM=openJob;openJob=function(id){_openJobM(id);const e=find(id);if(!e)return;e.people=e.people||[];const b=$('#sheetBody .sh-actions');if(!b)return;
  b.insertAdjacentHTML('beforebegin',`<div class="set-grp">People <small>${e.people.length?'':'recruiters, referrals, interviewers'}</small></div>
    <div class="ppl">${e.people.map(p=>{const due=p.follow&&!p.done?dayDiff(p.follow):null;return`<div class="pp"><span class="ico k-job">${ic('person')}</span><span class="ppm"><b>${esc(p.name)}</b><small>${esc([p.role,p.how,p.follow?(p.done?'followed up':`follow up ${relDue(p.follow)}`):''].filter(Boolean).join(' · '))}</small></span>
      ${p.follow&&!p.done?`<button class="link${due!=null&&due<=0?' late':''}" data-ppdone="${e.id}|${p.id}">${ic('check')}Done</button>`:''}<button class="x" data-ppdel="${e.id}|${p.id}" aria-label="Remove">${ic('close')}</button></div>`}).join('')}</div>
    <form class="gadd" data-ppadd="${esc(e.id)}"><input name="name" placeholder="Name" required><input name="role" placeholder="Role (e.g. Recruiter)"><input name="how" placeholder="How you met"><label class="fld2"><span>Follow up</span><input name="follow" type="date" value="${addDays(5)}"></label><button class="primary" type="submit">Add</button></form>`)};
document.addEventListener('submit',e=>{const f=e.target;if(!f.dataset.ppadd)return;e.preventDefault();const j=find(f.dataset.ppadd),fd=new FormData(f);j.people=j.people||[];j.people.push({id:uid(),name:String(fd.get('name')).trim(),role:fd.get('role')||'',how:fd.get('how')||'',follow:fd.get('follow')||'',done:false,met:today()});save();pushSchedule(true);openJob(j.id);tick()},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-ppdone],[data-ppdel]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();const[id,x]=(b.dataset.ppdone||b.dataset.ppdel).split('|'),j=find(id);
  if(b.dataset.ppdone){const p=j.people.find(i=>i.id===x);p.done=true;p.followedAt=today();tick()}else j.people=j.people.filter(i=>i.id!==x);save();pushSchedule(true);openJob(id)},true);
function followUps(days=7){const out=[];of('job').forEach(j=>(j.people||[]).forEach(p=>{if(p.follow&&!p.done&&dayDiff(p.follow)<=days)out.push({p,j})}));return out.sort((a,b)=>a.p.follow.localeCompare(b.p.follow))}
const _viewJobsM=viewJobs;viewJobs=function(){const h=_viewJobsM(),fu=followUps(14);if(!fu.length)return h;
  const sec=section('Follow <em>up</em>',`<div class="card-s rvcard">${fu.map(({p,j})=>`<div class="exrow2"><span class="cdn"><b class="num">${Math.abs(dayDiff(p.follow))}</b><small>${dayDiff(p.follow)<0?'late':'days'}</small></span><span class="exm2"><b>${esc(p.name)}</b><small>${esc([p.role,j.title].filter(Boolean).join(' · '))}</small></span><button class="link" data-open="${esc(j.id)}">Open</button></div>`).join('')}</div>`);
  const i=h.indexOf('<section class="sec">');return i<0?h+sec:h.slice(0,i)+sec+h.slice(i)};

/* ======================================================================
   wiring into tabs, Today, detail sheets and notifications
   ====================================================================== */
const _viewWorkM=viewWork;viewWork=function(){const k=state.sub.work;if(k==='grades')return gradesView();if(k==='expense')return moneyView();return _viewWorkM()};
const _viewMindM=viewMind;viewMind=function(){const k=state.sub.mind;if(k==='cards')return cardsView();if(k==='trip')return tripsView();return _viewMindM()};
const _openDetailT=openDetail;openDetail=function(id){const e=find(id);if(e&&e.type==='trip')return openTrip(id);return _openDetailT(id)};
function comingUp(){const items=[];
  examsAhead(14).forEach(x=>items.push({d:x.date,html:`<span class="cdn"><b class="num">${dayDiff(x.date)}</b><small>days</small></span><span class="exm2"><b>${esc(x.name)}</b><small>${esc(x.cls.title)} exam</small></span><button class="link" data-studyplan="${x.cls.id}|${x.id}">${ic('block')}Plan</button>`}));
  of('trip').filter(t=>t.date&&dayDiff(t.date)>=0&&dayDiff(t.date)<=45).forEach(t=>items.push({d:t.date,html:`<span class="cdn"><b class="num">${dayDiff(t.date)}</b><small>days</small></span><span class="exm2"><b>${esc(t.title)}</b><small>${(t.pack||[]).length?`${(t.pack||[]).filter(p=>p.done).length}/${t.pack.length} packed`:'trip'}</small></span><button class="link" data-open="${esc(t.id)}">Open</button>`}));
  followUps(3).forEach(({p,j})=>items.push({d:p.follow,html:`<span class="cdn"><b class="num">${Math.abs(dayDiff(p.follow))}</b><small>${dayDiff(p.follow)<0?'late':'days'}</small></span><span class="exm2"><b>Follow up: ${esc(p.name)}</b><small>${esc(j.title)}</small></span><button class="link" data-open="${esc(j.id)}">Open</button>`}));
  const due=dueCards().length;if(due)items.push({d:today(),html:`<span class="cdn"><b class="num">${due}</b><small>cards</small></span><span class="exm2"><b>Flashcards due</b><small>about ${Math.max(1,Math.round(due*.3))} min</small></span><button class="link" data-study="">Study</button>`});
  if(!items.length)return'';return section('Coming <em>up</em>',`<div class="card-s rvcard">${items.sort((a,b)=>a.d.localeCompare(b.d)).map(x=>`<div class="exrow2">${x.html}</div>`).join('')}</div>`)}
const _viewTodayM=viewToday;viewToday=function(){const H=new Set(db.settings.todayHide||[]),on=k=>!H.has(k);let h=_viewTodayM();
  const hero=h.indexOf('<section class="hero'),afterHero=hero<0?0:h.indexOf('</section>',hero)+10;
  const inject=(on('quick')?quickBar('qcToday'):'')+(on('coming')?comingUp():'');h=h.slice(0,afterHero)+inject+h.slice(afterHero);
  if(on('insights')){const i=h.indexOf('<section class="sec"><div class="sec-h"><h2>Due');const ins=insightSection();h=i<0?h+ins:h.slice(0,i)+ins+h.slice(i)}
  return h};
const _buildScheduleM=buildSchedule;buildSchedule=function(){const out=_buildScheduleM(),now=Date.now(),lim=now+7*864e5;
  const add=(id,dt,title,body)=>{const t=dt.getTime();if(t>now-6e4&&t<lim)out.push({id,at:dt.toISOString(),title,body,url:APP_URL,tag:id})};
  followUps(7).forEach(({p,j})=>add(`pp:${p.id}`,atLocal(p.follow,'09:00'),`Follow up with ${p.name}`,`${j.title}${p.role?' · '+p.role:''}`));
  examsAhead(7).forEach(x=>{add(`ex:${x.id}:1`,atLocal(addDays(Math.max(0,dayDiff(x.date)-1)),'19:00'),`${x.name} is ${dayDiff(x.date)<=1?'tomorrow':'coming up'}`,x.cls.title)});
  for(let i=0;i<7;i++){const d=addDays(i);of('task').filter(e=>e.block&&e.block.date===d&&!e.done).forEach(e=>add(`bl:${e.id}:${d}`,new Date(atLocal(d,e.block.start)-5*6e4),e.title,`Starts at ${fmtT(e.block.start)}`))}
  if(dueCards().length)add('fc:'+today(),atLocal(today(),'20:30'),`${dueCards().length} flashcards due`,'A few minutes keeps them stuck.');
  return out.sort((a,b)=>a.at.localeCompare(b.at)).slice(0,300)};
document.addEventListener('click',e=>{const b=e.target.closest('[data-panel="quick"]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();openQuickSetup()},true);
document.addEventListener('click',e=>{if(!e.target.closest('[data-showall]'))return;e.preventDefault();e.stopImmediatePropagation();LIST_ALL=true;DATA_VER++;render(false);setTimeout(()=>{LIST_ALL=false},50)},true);

/* ===================== sync status: what this device has vs the server ===================== */
async function openSyncStatus(){
  NAV_DIR=1;openSheet(`${sheetHead('Sync <em>status</em>','conn')}<div id="ssOut"><p class="hint">Checking…</p></div>`);
  const local=db.entries.filter(e=>!e.sample).length,tombs=Object.keys(db.tomb||{}).length;let srv=null,err='';
  try{srv=await api('/sync/status')}catch(e){err=e.message}
  const row=(ok,l,v)=>`<div class="trow" style="cursor:default"><span>${ok===null?'':ok?ic('ok2')+' ':ic('warn2')+' '}${l}<small>${v}</small></span></div>`;
  const el=$('#ssOut');if(!el)return;
  el.innerHTML=row(syncAllowed(),'This device',!syncAllowed()?(LOCK&&LOCK.key?'Sync is off because a passcode is on':SYNC.syncOn===false?'Sync is switched off':'Not connected to a server'):`ID ${esc(DEVICE)} · version ${SYNCST.ver||'—'} · ${local} entries${tombs?` · ${tombs} deleted`:''}`)
    +row(LIVE.state==='live',`Live link`,LIVE.state==='live'?`Connected · ${LIVE.devices||1} device${(LIVE.devices||1)===1?'':'s'} online · changes arrive instantly`:LIVE.state==='connecting'?'Connecting…':'Not connected (checks every 20 s instead)')
    +(srv?row(srv.ver===SYNCST.ver,'Server',`version ${srv.ver} · ${srv.entries} entries${srv.tombs?` · ${srv.tombs} deleted`:''} · saved ${esc(ago(srv.ts))}`):row(false,'Server',esc(err||'unreachable')))
    +row(!SYNCST.err,'Last sync',SYNCST.err?`Failed: ${esc(SYNCST.err)}`:SYNCST.lastAt?`${esc(ago(SYNCST.lastAt))}${SYNCST.pulledAt?` · last brought in changes ${esc(ago(SYNCST.pulledAt))}`:''}`:'Not yet')
    +`<div class="sh-actions"><button class="primary" id="ssNow" style="flex:1">Sync now</button><button class="secondary" id="ssFull">Merge everything</button></div>
    <p class="small">Both devices should show the same server version within a few seconds of a change. “Merge everything” re-reads the whole server copy and combines it with this device. Anything deleted on one device stays deleted.</p>`}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-panel="syncstat"],#ssNow,#ssFull');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
  if(b.id==='ssNow'||b.id==='ssFull'){b.textContent='Syncing…';await syncNow(b.id==='ssFull');liveConnect();toast(SYNCST.err?'Sync failed: '+SYNCST.err:'Synced');openSyncStatus();return}
  openSyncStatus()},true);


/* ===================== ui2: food tracker, swipe actions, themed health, botanical touches, draggable focus pill ===================== */
Object.assign(P,{
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  undo:'<path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
  leaf:'<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15M5 19l7-7"/>',
  heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
  scan:'<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 8v8M11 8v8M14 8v8M17 8v8"/>',
  restore:'<path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/>'
});

/* ---------- styles ---------- */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="ui2css">
/* header: more air between the date and the greeting; the greeting is tappable */
.hello .cap{display:block;margin-bottom:7px;transition:opacity .25s}
.hello h1{margin-top:2px}
#hi{cursor:pointer;-webkit-user-select:none;user-select:none;position:relative}
#hi .gl{display:inline-block;will-change:transform}
#hi.shine .hl1,#hi.shine em{background:linear-gradient(100deg,currentColor 40%,#FFF3E2 50%,currentColor 60%) 100% 0/300% 100% repeat;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:hishine 1.15s cubic-bezier(.4,0,.2,1) both}
#hi.shine .hl1{background-image:linear-gradient(100deg,currentColor 40%,var(--accent) 50%,currentColor 60%)}
#hi.shine em{animation-delay:.12s}
@keyframes hishine{from{background-position:100% 0}to{background-position:0% 0}}
#avBtn.spin .avr{animation:avspin 1.2s cubic-bezier(.5,0,.2,1)}
@keyframes avspin{to{transform:rotate(1turn)}}
#avBtn.spin{animation:avpulse 1.2s ease-out}
@keyframes avpulse{30%{box-shadow:0 0 0 6px color-mix(in srgb,var(--accent) 25%,transparent),0 4px 12px rgb(0 0 0 / .15)}100%{box-shadow:0 0 0 14px transparent,0 4px 12px rgb(0 0 0 / .15)}}
.leafp{position:fixed;width:14px;height:14px;pointer-events:none;z-index:40;color:var(--sage-soft)}
.leafp svg{width:100%;height:100%;fill:currentColor;stroke:none}

/* themed heroes: one family, each with its own colour, numbers and illustration */
.hero[class*=" h-"]{--hc:#F3D9A8}
.hero .hero-art.ta{opacity:1;right:-4px;top:-4px;width:186px;height:146px;color:var(--hc)}
.hero.h-today{--hc:#FFB27A}
.hero.h-food{background:linear-gradient(158deg,#7B4024 0%,#4C2716 58%,#381D12 100%);--hc:#FFB98A}
.hero.h-activity{background:linear-gradient(158deg,#205459 0%,#163A3D 58%,#10292B 100%);--hc:#86DCD4}
.hero.h-weight{background:linear-gradient(158deg,#57465F 0%,#3B3043 58%,#2B2331 100%);--hc:#E6C9F2}
.hero.h-workout{background:linear-gradient(158deg,#3E6C44 0%,#28462C 58%,#1C3220 100%);--hc:#C8EE9C}
.hero.h-injury{background:linear-gradient(158deg,#7C3B45 0%,#50252C 58%,#3A1A20 100%);--hc:#FFC3CA}
.hero.h-work{background:linear-gradient(158deg,#6E5C2B 0%,#483B1B 58%,#33290F 100%);--hc:#FFD68C}
.hero.h-mind{background:linear-gradient(158deg,#4B4068 0%,#312946 58%,#231D33 100%);--hc:#D8C8FF}
.hero.h-food .big{font:800 58px/1 var(--ui);letter-spacing:-.035em}
.hero.h-activity .big{font:700 54px/1 var(--mono);letter-spacing:-.05em}
.hero.h-weight .big{font:italic 500 66px/1 var(--serif);letter-spacing:-.02em}
.hero.h-injury .big{font:800 62px/1 var(--ui);letter-spacing:-.03em}
.hero.h-work .big{font:500 62px/1 var(--serif);letter-spacing:-.02em}
.hero.h-mind .big{font:700 58px/1 var(--ui);letter-spacing:-.03em}
.hero[class*=" h-"]:not(.h-today) .pill.light{background:var(--hc);color:#211A14}
.hero[class*=" h-"]:not(.h-today) .segs i.on,.hero[class*=" h-"]:not(.h-today) .mbar i{background:var(--hc)}
.hero[class*=" h-"]:not(.h-today) .hero-stats b{color:var(--hc)}
.hero .hk{display:inline-flex;align-items:center;gap:6px}
.hero .hk svg{width:13px;height:13px;stroke:var(--hc);fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}

/* botanical footer at the end of each page */
.sprig{display:flex;flex-direction:column;align-items:center;gap:6px;margin:34px 0 8px;color:var(--muted);opacity:.85}
.sprig svg{width:120px;height:44px;color:var(--sage-soft)}
.sprig span{font:italic 500 14px var(--serif)}

/* ---------- food ---------- */
.hero .mbar,.fd-m .mbar{display:block!important;min-height:0!important;height:5px!important;padding:0;grid-template-columns:none}
.fd-nav .l{transform:rotate(90deg)}.fd-nav .r{transform:rotate(-90deg)}
.hero.h-workout .hero-art.ta{width:150px;height:118px}
.fdc{padding:18px 16px 14px}
.fdc .fd-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;min-height:32px}
.fd-left{display:grid;min-width:0;flex:1}.fdv{grid-area:1/1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:opacity .3s,transform .35s cubic-bezier(.22,1,.36,1)}
.fd-when{opacity:.7}
.fdc .vw{opacity:0;transform:translateY(8px);pointer-events:none}
.fdc[data-pg="1"] .vd{opacity:0;transform:translateY(-8px)}.fdc[data-pg="1"] .vw{opacity:1;transform:none}
.fdp .wkv{display:none;background:none!important;padding:0!important;border-radius:0!important;box-shadow:none!important}.fdp .dn,.fdp .wkv{transition:opacity .3s}
.fdc[data-pg="1"] .fdp .dn{display:none}.fdc[data-pg="1"] .fdp .wkv{display:block;font:700 13px/1 var(--mono)}.fdp .wkv.z{opacity:.4}
.fdc[data-pg="1"] .fdp.on{background:none;border-color:rgb(255 255 255 / .22)}
.fdp.fut{border-style:dashed;opacity:.8}
.fd-sep{height:1px;background:rgb(255 255 255 / .13);margin:0 0 12px}
.fd-week+.fd-sep{margin:14px 0 0}
.fd-pg>div{min-width:0}
.fd-pg>div+div{border-left:1px solid rgb(255 255 255 / .13);padding-left:10px}
.fd-l{font:600 11px/1.2 var(--ui);color:rgb(243 240 230 / .72);margin-bottom:5px;white-space:nowrap}
.fd-s{text-align:center}.fd-s b{display:block;font:700 17px/1.1 var(--mono);white-space:nowrap}.fd-s small{display:block;font:500 11px var(--ui);opacity:.65;margin-top:3px;white-space:nowrap}
details.fd-wk .fdw{overflow:hidden}
.fdc .fd-left{font:italic 500 19px/1.2 var(--serif)}
.fdc .fd-left b{font:800 24px var(--ui);font-style:normal;letter-spacing:-.02em;color:var(--hc)}
.fd-nav{display:flex;gap:4px;align-items:center}
.fd-nav button{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:rgb(255 255 255 / .1);color:inherit}
.fd-nav button svg{width:15px;height:15px}
.fd-nav .fd-td{width:auto;padding:0 10px;border-radius:var(--r-m);font:700 12px var(--ui)}
.fd-week{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;touch-action:pan-y}
.fdp{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;height:62px;border-radius:999px;border:1.5px solid rgb(255 255 255 / .22);overflow:hidden;color:inherit;transition:transform .25s,border-color .25s,background .25s}
.fdp>*{position:relative}
.fdp .fill{position:absolute;left:0;right:0;bottom:0;height:var(--f,0%);background:linear-gradient(to top,color-mix(in srgb,var(--hc) 55%,transparent),color-mix(in srgb,var(--hc) 18%,transparent));transition:height .5s cubic-bezier(.22,1,.36,1)}
.fdp.over .fill{background:linear-gradient(to top,rgb(240 109 68 / .75),rgb(240 109 68 / .25))}
.fdp b{font:600 16px/1 var(--ui)}
.fdp span{font:500 11px/1 var(--ui);opacity:.75}
.fdp.on{background:rgb(255 255 255 / .16);border-color:rgb(255 255 255 / .75)}
.fdp.td span{opacity:1;font-weight:800;color:var(--hc,#fff)}
.fdp.td:not(.on){border-color:color-mix(in srgb,var(--hc,#fff) 70%,transparent)}
.fdp:active{transform:scale(.94)}
.fd-pager{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;margin:12px -16px 0;-webkit-overflow-scrolling:touch}
.fd-pager::-webkit-scrollbar{display:none}
.fd-pg{flex:0 0 100%;scroll-snap-align:start;padding:0 16px;box-sizing:border-box;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.fd-m b{display:block;font:700 14px var(--mono);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fd-m b small{font:400 11px var(--mono);opacity:.75}
.fd-g{display:block;font:500 11px var(--ui);opacity:.6;margin-top:2px;white-space:nowrap}
.fd-m .cap{color:rgb(243 240 230 / .7);font-size:10px}
.fd-m .mbar{height:4px;border-radius:2px;background:rgb(255 255 255 / .16);margin-top:6px;overflow:hidden}
.fd-m .mbar i{display:block;height:100%;border-radius:2px;background:var(--hc);transition:width .5s}
.fd-m .mbar i.over,.hero .fd-m .mbar i.over{background:#FF7A5C!important;box-shadow:0 0 8px rgb(255 122 92 / .6)}
.fd-dots{display:flex;justify-content:center;gap:6px;margin-top:12px}
.fd-dots i{width:6px;height:6px;border-radius:50%;background:rgb(255 255 255 / .3);transition:background .25s,transform .25s}
.fd-dots i.on{background:#fff;transform:scale(1.15)}
.fd-search{display:flex;align-items:center;gap:10px;width:100%;margin-top:12px;height:52px;border-radius:var(--r-xl);padding:0 8px 0 18px;background:var(--surface);border:1px solid var(--line);box-shadow:var(--card-shadow);color:var(--muted);font:500 16px var(--ui);text-align:left}
.fd-search svg{width:19px;height:19px;flex:none}
.fd-search span{flex:1}
.fd-search .sc.ai{color:var(--accent)}
.fd-search .sc+.sc{margin-left:-4px}
.fd-search .sc{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:var(--surface2);color:var(--ink)}
details.fd-wk{margin-top:12px;border-radius:var(--r-l);overflow:hidden}
details.fd-wk summary{list-style:none;display:flex;align-items:center;gap:10px;padding:14px 16px;cursor:pointer}
details.fd-wk summary::-webkit-details-marker{display:none}
details.fd-wk summary b{font:500 17px var(--serif)}
details.fd-wk summary .grow{flex:1}
details.fd-wk summary .chev{width:16px;height:16px;transition:transform .3s}
details.fd-wk[open] summary .chev{transform:rotate(180deg)}
.fdw{padding:0 14px 16px}
.fdw-grid{display:grid;grid-template-columns:20px repeat(7,1fr) 62px;gap:6px 6px;align-items:end}
.fdw-c{height:40px;border-radius:var(--r-xs);background:var(--surface2);position:relative;overflow:hidden;margin:0 2px}
.fdw-c i{position:absolute;left:0;right:0;bottom:0;background:var(--k,var(--accent));opacity:.85;transition:height .5s cubic-bezier(.22,1,.36,1)}
.fdw-c.zero::after{content:"";position:absolute;top:6px;left:50%;width:8px;height:2px;margin-left:-4px;border-radius:1px;background:var(--muted);opacity:.6}
.fdw-col{display:contents}
.fdw-tot{font:700 15px var(--mono);line-height:1.1;padding-left:4px}
.fdw-tot small{display:block;font:500 11px var(--ui);color:var(--muted);white-space:nowrap}
.fdw-rl{font:800 12px var(--ui);align-self:center;text-align:center}
.fdw-d{text-align:center;font:500 12px var(--ui);color:var(--muted);padding-top:4px}
.fdw-d.on{color:var(--ink);font-weight:800}
.fdw-sel{position:relative}
.fdw-wrap{position:relative}
.fdw-hl{position:absolute;top:-6px;bottom:-4px;border:1.5px solid var(--ink2);border-radius:var(--r-s);pointer-events:none;transition:left .35s cubic-bezier(.22,1,.36,1)}
.fdw-hit{position:absolute;top:-6px;bottom:-4px;background:none}
.fdw-seg{display:flex;justify-content:center;margin-top:16px}.fdw-seg .seg2{width:min(260px,100%)}
.fd-tl{position:relative;padding-left:4px}
.fd-tl::before{content:"";position:absolute;left:21px;top:16px;bottom:18px;width:1.5px;background:var(--line)}
.fd-meal{position:relative;margin-bottom:12px}
.fd-node{display:flex;align-items:center;gap:8px;margin-bottom:8px;position:relative}
.fd-pill{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 12px;border-radius:var(--r-m);background:var(--surface2);font:700 13px var(--ui);color:var(--ink)}
.fd-pill i{width:7px;height:7px;border-radius:50%;background:var(--k,var(--accent))}
.fd-node .cap{margin-left:auto}
.fd-node .fd-add{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--surface2);color:var(--ink)}
.fd-node .fd-add svg{width:15px;height:15px}
.fd-meal.none .fd-pill{background:transparent;border:1px solid var(--line);color:var(--muted);font-weight:600}
.fd-meal .list{margin-left:34px}
.fd-sum{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:4px;padding:14px 16px}
.fd-sum div b{display:block;font:700 16px var(--mono)}

/* ---------- swipe actions on any list row ---------- */
li.row{position:relative;touch-action:pan-y;overflow:hidden}
li.row>:not(.swa){transform:translateX(var(--sx,0px));transition:transform .38s cubic-bezier(.22,1,.36,1)}
li.row.swiping>:not(.swa){transition:none}
.swa{position:absolute;top:0;bottom:0;right:0;display:flex;align-items:stretch;width:var(--sw,0px);transform:translateX(calc(var(--sw,0px) + var(--sx,0px)));transition:transform .38s cubic-bezier(.22,1,.36,1)}
li.row.swiping .swa{transition:none}
.swa button{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font:700 11px var(--ui);color:#fff;min-width:0}
.swa button svg{width:20px;height:20px}
.swa .s-edit{background:#5F7F6C}
.swa .s-del{background:#C9473A}
.swa .s-undo{background:#C98A3A}
.swa .s-open{background:#4F6F8F}
li.row.gone{transition:height .3s ease,opacity .25s ease,padding .3s ease;opacity:0;padding-top:0!important;padding-bottom:0!important;min-height:0!important}

/* done items stay, with a line drawn through them */
.row .rt{background-image:linear-gradient(currentColor,currentColor);background-repeat:no-repeat;background-position:0 58%;background-size:0 1.6px;transition:background-size .5s cubic-bezier(.65,0,.35,1),color .3s,opacity .3s}
.row.done .rt{text-decoration:none!important;background-size:100% 1.6px;opacity:.6}
.row.done .meta{opacity:.5}
.row.done .rt{display:inline}
.row .rowbtn .rt{max-width:100%}

/* toast with an action button */
.toast.act{pointer-events:auto;display:flex;align-items:center;gap:14px;padding:8px 8px 8px 18px}
.toast.act button{background:rgb(0 0 0 / .14);color:inherit;font:800 14px var(--ui);padding:8px 14px;border-radius:var(--r-m)}

/* tab bar highlight: no jump to the first tab while it flickers */
#ind.glitch{animation-name:glitchInd}
@keyframes glitchInd{0%{opacity:1;filter:none}12%{opacity:.4;filter:brightness(1.6)}18%{opacity:1}30%{opacity:.6;filter:hue-rotate(20deg) brightness(1.3)}40%{opacity:1;filter:none}100%{opacity:1;filter:none}}

/* focus pill: drag it anywhere, it settles into the nearest corner or edge */
#fcPill.dr{left:0!important;top:0!important;right:auto!important;bottom:auto!important;touch-action:none;transition:transform .5s cubic-bezier(.2,1.25,.35,1),box-shadow .25s}
#fcPill.dr.drag{transition:box-shadow .25s;box-shadow:0 18px 40px rgb(0 0 0 / .45)}
</style>`);

/* ---------- toast with Undo ---------- */
function toastAct(msg,label,fn){
  $$('.toast').forEach(t=>t.remove());
  const t=document.createElement('div');t.className='toast act';t.setAttribute('role','status');
  t.innerHTML=`<span>${esc(msg)}</span><button type="button">${esc(label)}</button>`;document.body.appendChild(t);
  let gone=false;const kill=()=>{if(gone)return;gone=true;t.style.transition='opacity .3s';t.style.opacity='0';setTimeout(()=>t.remove(),300)};
  t.querySelector('button').addEventListener('click',e=>{e.stopPropagation();kill();try{fn()}catch(x){}});
  setTimeout(kill,5200);
}

/* ---------- botanical illustrations (inline SVG, use the hero's colour) ---------- */
const ARTS={
  'h-today':`<circle cx="148" cy="46" r="24" fill="currentColor" opacity=".9"/><circle cx="148" cy="46" r="36" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="2 7" stroke-linecap="round" stroke-width="3"/><circle cx="148" cy="46" r="52" fill="none" stroke="#fff" stroke-opacity=".12"/>
    <path d="M70 156C92 120 120 96 176 82" fill="none" stroke="#DDEBD9" stroke-opacity=".55" stroke-width="2"/>
    ${[[92,124,-40],[108,110,-30],[126,99,-25],[146,91,-15],[164,85,-10]].map(([x,y,r],i)=>`<ellipse cx="${x}" cy="${y-9}" rx="5" ry="11" transform="rotate(${r} ${x} ${y})" fill="#BFD9B8" fill-opacity="${.5+i*.06}"/><ellipse cx="${x+9}" cy="${y+6}" rx="5" ry="10" transform="rotate(${r+75} ${x} ${y})" fill="#9CC49A" fill-opacity="${.45+i*.05}"/>`).join('')}`,
  'h-food':`<circle cx="146" cy="50" r="30" fill="currentColor" opacity=".85"/><circle cx="146" cy="50" r="23" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>${[0,45,90,135].map(a=>`<path d="M146 50 L${(146+23*Math.cos(a*Math.PI/180)).toFixed(1)} ${(50+23*Math.sin(a*Math.PI/180)).toFixed(1)}M146 50 L${(146-23*Math.cos(a*Math.PI/180)).toFixed(1)} ${(50-23*Math.sin(a*Math.PI/180)).toFixed(1)}" stroke="#fff" stroke-opacity=".45" stroke-width="1.5"/>`).join('')}
    <path d="M96 150C100 118 108 92 122 70" fill="none" stroke="#F1D7A6" stroke-opacity=".7" stroke-width="2"/>${[[100,128],[103,114],[107,100],[112,88],[118,77]].map(([x,y],i)=>`<ellipse cx="${x-6}" cy="${y}" rx="3.5" ry="7.5" transform="rotate(-35 ${x-6} ${y})" fill="#F1D7A6" fill-opacity=".7"/><ellipse cx="${x+5}" cy="${y-3}" rx="3.5" ry="7.5" transform="rotate(30 ${x+5} ${y-3})" fill="#F1D7A6" fill-opacity=".6"/>`).join('')}
    <path d="M168 104c10-14 24-16 30-14-2 12-14 22-30 14z" fill="#A7C79A" fill-opacity=".65"/>`,
  'h-activity':`${[0,1,2,3,4].map(i=>`<path d="M${70+i*6} ${130-i*4}C${90+i*4} ${60+i*10} ${150-i*3} ${20+i*12} ${200} ${40+i*9}" fill="none" stroke="currentColor" stroke-opacity="${.18+i*.1}" stroke-width="1.6"/>`).join('')}
    <path d="M86 150C110 120 120 104 146 96S186 70 196 52" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.4" stroke-dasharray="1 8" stroke-linecap="round"/><circle cx="146" cy="96" r="6" fill="currentColor"/><circle cx="146" cy="96" r="13" fill="none" stroke="currentColor" stroke-opacity=".4"/>`,
  'h-weight':`<path d="M70 140H200" stroke="#fff" stroke-opacity=".25" stroke-width="2"/><ellipse cx="146" cy="128" rx="34" ry="12" fill="currentColor" opacity=".55"/><ellipse cx="144" cy="106" rx="26" ry="10" fill="currentColor" opacity=".7"/><ellipse cx="147" cy="88" rx="18" ry="8" fill="currentColor" opacity=".85"/><ellipse cx="145" cy="74" rx="11" ry="6" fill="#fff" opacity=".8"/>
    <path d="M145 68V46" stroke="#B9D7AE" stroke-width="2"/><path d="M145 54c-12-2-16-12-15-18 10 0 16 8 15 18zM145 50c10-4 18-2 22 4-8 6-18 4-22-4z" fill="#B9D7AE" fill-opacity=".85"/>`,
  'h-workout':`<circle cx="150" cy="40" r="16" fill="currentColor" opacity=".9"/><path d="M60 150L110 80l26 34 24-44 46 80z" fill="#fff" fill-opacity=".12" stroke="#fff" stroke-opacity=".35" stroke-width="1.5" stroke-linejoin="round"/><path d="M110 80l10 13 8-6 8 15M160 70l10 18 8-4" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.5"/>
    ${[[84,150,22],[98,152,16],[186,152,20]].map(([x,y,h])=>`<path d="M${x} ${y-h}l-7 ${h*.55}h4l-6 ${h*.45}h18l-6-${h*.45}h4z" fill="currentColor" opacity=".75"/>`).join('')}`,
  'h-injury':`<path d="M64 96h34l10-24 14 46 12-34 8 12h58" fill="none" stroke="currentColor" stroke-opacity=".85" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><g transform="rotate(-30 156 56)"><rect x="126" y="44" width="60" height="24" rx="12" fill="#fff" fill-opacity=".22" stroke="#fff" stroke-opacity=".5"/><rect x="146" y="44" width="20" height="24" fill="#fff" fill-opacity=".25"/>${[0,1,2,3].map(i=>`<circle cx="${151+(i%2)*10}" cy="${51+Math.floor(i/2)*10}" r="1.6" fill="#fff" fill-opacity=".6"/>`).join('')}</g><path d="M176 132c4-16 16-22 24-22-2 12-10 22-24 22zM176 132c-6-12-2-22 4-26 6 8 4 20-4 26z" fill="#B9D7AE" fill-opacity=".8"/>`,
  'h-work':`<rect x="104" y="116" width="44" height="18" rx="4" fill="currentColor" opacity=".45"/><rect x="118" y="98" width="44" height="18" rx="4" fill="currentColor" opacity=".65"/><rect x="132" y="80" width="44" height="18" rx="4" fill="currentColor" opacity=".85"/><path d="M160 80V52" stroke="#B9D7AE" stroke-width="2.2"/><path d="M160 62c-14-2-19-14-18-22 12 0 19 10 18 22zM160 58c12-6 22-4 27 4-10 7-22 5-27-4z" fill="#B9D7AE" fill-opacity=".9"/><circle cx="96" cy="44" r="3" fill="#fff" fill-opacity=".5"/><circle cx="190" cy="30" r="2" fill="#fff" fill-opacity=".5"/>`,
  'h-mind':`<path d="M146 30a26 26 0 0 0-15 47c3 3 5 7 5 11v6h20v-6c0-4 2-8 5-11a26 26 0 0 0-15-47z" fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-width="2"/><path d="M138 102h16M140 109h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M146 58c4-6 4-12 0-16" stroke="#fff" stroke-opacity=".7" stroke-width="1.6" fill="none"/>
    <path d="M118 140c10-24 4-44-10-60" fill="none" stroke="#B9D7AE" stroke-opacity=".75" stroke-width="1.8"/>${[[112,126,-20],[116,108,30],[110,92,-30]].map(([x,y,r])=>`<ellipse cx="${x}" cy="${y}" rx="4.5" ry="9" transform="rotate(${r} ${x} ${y})" fill="#B9D7AE" fill-opacity=".8"/>`).join('')}`
};
function themedArt(t){const a=ARTS[t];return a?`<svg class="hero-art ta" viewBox="0 0 200 156" aria-hidden="true">${a}</svg>`:''}
let HERO_T='';
function curTheme(){if(HERO_T)return HERO_T;const t=state.tab;return t==='health'?'h-'+state.sub.health:t==='work'?'h-work':t==='mind'?'h-mind':'h-today'}
function themeHero(h,t){t=t||curTheme();return h.replace('<section class="hero">',`<section class="hero ${t}" data-ph="${t}">`).replace(/<svg class="hero-art"[\s\S]*?<\/svg>/,themedArt(t))}
const _heroBanner=heroBanner;heroBanner=function(){return themeHero(_heroBanner.apply(null,arguments))};
const _heroCard=heroCard;heroCard=function(d){return themeHero(_heroCard(d),'h-today')};

const SPRIG=`<svg viewBox="0 0 120 44" aria-hidden="true"><path d="M8 38c30-6 62-8 104-2" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="1.4"/><path d="M60 37V12" stroke="currentColor" stroke-width="1.6"/><path d="M60 22c-10-1-14-9-13-15 9 0 14 7 13 15zM60 18c8-5 15-4 19 2-7 5-15 4-19-2zM60 30c-7-2-10-7-9-12 6 1 10 6 9 12z" fill="currentColor" fill-opacity=".75"/><circle cx="30" cy="34" r="1.6" fill="currentColor" fill-opacity=".5"/><circle cx="92" cy="33" r="1.6" fill="currentColor" fill-opacity=".5"/></svg>`;
const SPRIG_LINES={today:'Grow a little every day.',plan:'One block at a time.',work:'Small steps, steady roots.',health:'Fuel, move, rest, repeat.',mind:'Plant the idea. Tend it later.'};
const sprig=k=>`<div class="sprig" aria-hidden="true">${SPRIG}<span>${SPRIG_LINES[k]||''}</span></div>`;
const _vPlan=viewPlan;viewPlan=function(){return _vPlan()+sprig('plan')};
const _vWork=viewWork;viewWork=function(){return _vWork()+sprig('work')};
const _vMind=viewMind;viewMind=function(){return _vMind()+sprig('mind')};

/* ---------- Today: due this week keeps what you ticked, crossed out ---------- */
function dueWeek(){
  const open=[...db.entries.filter(e=>(e.type==='task'||e.type==='reminder')&&!e.done&&e.due&&dayDiff(e.due)<=7),...extDue(0,7)].sort(byDue);
  const since=Date.now()-7*864e5;
  const done=db.entries.filter(e=>(e.type==='task'||e.type==='reminder')&&e.done&&e.due&&dayDiff(e.due)<=7&&dayDiff(e.due)>=-7&&(e.doneAt||0)>since).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
  const xd=[];if(typeof extOn==='function')for(let i=-1;i<=7;i++){const d=addDays(i);extOn(d).filter(e=>e.allDay&&e.date===d&&isExtDone(e)).forEach(e=>{if(!xd.some(x=>x.xid===e.xid))xd.push({...e,due:d})})}
  return[...open,...done,...xd];
}
/* true while the passcode screen is up (data not decrypted yet): nothing may save or import then */
function uiLocked(){try{if(typeof isLocked==='function')return!!isLocked();return!!(typeof LOCKED_BLOB!=='undefined'&&LOCKED_BLOB&&!(typeof LOCK!=='undefined'&&LOCK.key))}catch(e){return false}}
/* more.js (built before this file) wraps viewToday to add the quick-capture bar, "Coming up" and Insights.
   This file replaces Today's body, so re-apply that injection here, but only if more.js really ran first
   (if the build order ever changes, more.js wraps this version itself and adds them once). */
const _vtPrev2=viewToday,_vtMoreFirst=/_viewTodayM/.test(String(_vtPrev2));
function todayMoreInject(h){
  const H=new Set(db.settings.todayHide||[]),on=k=>!H.has(k);
  const hero=h.indexOf('<section class="hero'),afterHero=hero<0?0:h.indexOf('</section>',hero)+10;
  const inject=(on('quick')&&typeof quickBar==='function'?quickBar('qcToday'):'')+(on('coming')&&typeof comingUp==='function'?comingUp():'');
  h=h.slice(0,afterHero)+inject+h.slice(afterHero);
  if(on('insights')&&typeof insightSection==='function'){const i=h.indexOf('<section class="sec"><div class="sec-h"><h2>Due');const ins=insightSection();h=i<0?h+ins:h.slice(0,i)+ins+h.slice(i)}
  return h}
const _vtBody2=function(){
  const td=today(),due=dueWeek(),food=of('food').filter(e=>e.date===td),inj=of('injury').filter(e=>e.status!=='Healed');
  const H=new Set(db.settings.todayHide||[]),on=k=>!H.has(k);
  const bk=typeof meta!=='undefined'&&Date.now()-(meta.lastFile||0)>7*864e5&&!(meta.snoozeBk>Date.now());
  const openN=due.filter(e=>!(e.done||(e.type==='ext'&&isExtDone(e)))).length;
  return(bk?`<div class="banner bkb">${ic('cloud')}<span style="flex:1;min-width:0">${meta.lastFile?`Last backup ${ago(meta.lastFile)}.`:'No backup yet.'} Deleting Life from the Home Screen deletes your data.</span><button data-bk="save">Save to Files</button><button data-bk="later" class="bkx" aria-label="Remind me in 2 days">${ic('close')}</button></div>`:'')
    +heroCard(td)
    +(on('chips')?chipsAdd(['food','task','workout','weight','reminder','note','idea','scrap']):'')
    +(on('habits')?habitSection():'')
    +(on('progress')?section('Your <em>progress</em>',tiles()+healthTiles(),`<button class="link" id="reviewBtn">${ic('review')}Week</button>`):'')
    +(on('mail')?mailSection():'')
    +(on('due')?section('Due <em>this week</em>',list(due,'Nothing due in the next 7 days.'),`<span class="cap">${openN} open</span>`):'')
    +(on('sched')?section('Today’s <em>schedule</em>',timeline(dayItems(td).filter(e=>!e.allDay)),`<button class="link" data-goto="plan">Week</button>`):'')
    +(on('eaten')?section('Eaten <em>today</em>',list(food,'Nothing logged yet.'),`<span class="cap num">${fmtN(sumKcal(food))} kcal</span>`):'')
    +(on('streak')?heatmap('log','Logging <em>streak</em>',s=>logCounts()[s]||0,'entries'):'')
    +(on('weight')?section('Weight',weightCard()):'')
    +(on('inj')&&inj.length?section('Injuries',list(inj,'')):'')
    +sprig('today');
};
viewToday=function(){const h=_vtBody2();if(!_vtMoreFirst)return h;try{return todayMoreInject(h)}catch(e){return h}};
/* rows know who they are, so swipe actions can find them; finished calendar items render crossed out */
const _row=row;row=function(e){let h=_row(e);if(e.type==='ext'&&isExtDone(e)&&!/<li class="row done/.test(h))h=h.replace('<li class="row','<li class="row done');
  const sid=e.type==='ext'?'x:'+(e.xid||''):e.id;const u=(e.type==='reminder'||e.type==='task')&&!e.done&&+e.urg?` urg${+e.urg}`:'';return h.replace('<li class="row',`<li data-sid="${esc(sid)}" class="row${u}`)};

/* ticking a row: it stays where it is and a line draws through it; Undo in the toast or by swiping */
function setDone(sid,val,rowEl){
  if(sid.startsWith('x:')){const x=extDone(),k=sid.slice(2);if(val)x[k]=Date.now();else delete x[k];save()}
  else{const e=find(sid);if(!e)return;e.done=val;e.doneAt=Date.now();save()}
  if(rowEl){rowEl.classList.toggle('done',val);const c=rowEl.querySelector('.chk');if(c){c.classList.toggle('on',val);if(val)anim(c.querySelector('i'),{scale:[.5,1]},{spring:true,k:600,d:14})}}
  if(val)tick();
  clearTimeout(setDone.t);setDone.t=setTimeout(()=>render(false),rowEl?650:0);
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-chk],[data-xdone]');if(!b||b.closest('.sheet')&&!b.closest('.row'))return;
  if(!b.closest('.row'))return;
  ev.stopImmediatePropagation();ev.preventDefault();
  const r=b.closest('.row'),sid=b.dataset.chk||('x:'+b.dataset.xdone),was=r.classList.contains('done');
  setDone(sid,!was,r);
  toastAct(!was?'Done':'Back on your list','Undo',()=>setDone(sid,was,null));
},true);

/* ---------- swipe a row left: Edit · Delete (or Undo for finished ones) ---------- */
let SW=null,SWO=null,SWBLOCK=0;
function swActions(r){
  const sid=r.dataset.sid||'';const ext=sid.startsWith('x:'),done=r.classList.contains('done');
  const e=ext?null:find(sid);const a=[];
  if(done)a.push(['undo','s-undo',ext?'restore':'undo','Bring back']);
  if(ext)a.push(['open','s-open','arrow','Open']);
  else if(e){a.push(['edit','s-edit','edit','Edit']);a.push(['del','s-del','trash','Delete'])}
  return a;
}
function swEnsure(r){let s=r.querySelector(':scope>.swa');if(s)return s;const a=swActions(r);if(!a.length)return null;
  s=document.createElement('div');s.className='swa';s.innerHTML=a.map(([k,c,i,l])=>`<button type="button" class="${c}" data-swact="${k}" aria-label="${l}">${ic(i)}<span>${l}</span></button>`).join('');
  r.appendChild(s);const w=a.length*74;r.style.setProperty('--sw',w+'px');r.dataset.sww=w;return s}
function swEnsureL(r){let s=r.querySelector(':scope>.swl');if(s)return s;const e=find(r.dataset.sid||'');if(!e||!(e.type==='reminder'||e.type==='task')||e.done)return null;
  const cur=+e.urg||0;s=document.createElement('div');s.className='swl';
  s.innerHTML=[[0,'None'],[1,'Low'],[2,'Medium'],[3,'High']].map(([n,l])=>`<button type="button" class="u${n}${cur===n?' on':''}" data-urg="${n}" aria-label="Urgency ${l}"><b>${n?'!'.repeat(n):'–'}</b><span>${l}</span></button>`).join('');
  r.appendChild(s);r.style.setProperty('--swl','256px');r.dataset.swlw=256;return s}
function swSet(r,x){r.style.setProperty('--sx',x+'px')}
function swClose(r){if(!r)return;swSet(r,0);if(SWO&&SWO===r)SWO=null;setTimeout(()=>{if(r!==SWO&&!r.classList.contains('swiping')){const s=r.querySelector(':scope>.swa');if(getComputedStyle(r).getPropertyValue('--sx').trim()==='0px'){if(s)s.remove();const l=r.querySelector(':scope>.swl');if(l)l.remove();delete r.dataset.side}}},420)}
document.addEventListener('pointerdown',e=>{
  const r=e.target.closest('li.row[data-sid]');
  if(SWO&&r!==SWO&&!e.target.closest('.swa,.swl'))swClose(SWO);
  if(!r||e.target.closest('.swa,.swl')||(e.pointerType==='mouse'&&e.button!==0))return;
  SW={r,x0:e.clientX,y0:e.clientY,base:r===SWO?(r.dataset.side==='l'?(+r.dataset.swlw||0):-(+r.dataset.sww||0)):0,dir:0,t:performance.now(),lx:e.clientX,v:0};
},{passive:true});
document.addEventListener('pointermove',e=>{
  if(!SW)return;const dx=e.clientX-SW.x0,dy=e.clientY-SW.y0;
  if(!SW.dir){if(Math.abs(dx)>9&&Math.abs(dx)>Math.abs(dy)*1.25){const R=SW.base+dx>0;if(R?!swEnsureL(SW.r):!swEnsure(SW.r)){SW=null;return}SW.dir=1;SW.r.classList.add('swiping');try{SW.r.setPointerCapture(e.pointerId)}catch(x){}}
    else if(Math.abs(dy)>9){SW=null;return}else return}
  const w=+SW.r.dataset.sww||0,wl=SW.r.querySelector(':scope>.swl')?(+SW.r.dataset.swlw||0):0;let x=SW.base+dx;if(x>0){if(!wl)x=x*.2;else if(x>wl)x=wl+(x-wl)*.3}if(x<-w)x=-w+(x+w)*.3;if(x<0&&!SW.r.querySelector(':scope>.swa')&&!swEnsure(SW.r))x=x*.2;
  const now=performance.now();SW.v=(e.clientX-SW.lx)/Math.max(1,now-SW.t);SW.t=now;SW.lx=e.clientX;swSet(SW.r,Math.round(x));SW.x=x;
},{passive:true});
function swEnd(){if(!SW)return;const s=SW;SW=null;if(!s.dir)return;s.r.classList.remove('swiping');SWBLOCK=Date.now();
  const w=+s.r.dataset.sww||0,wl=+s.r.dataset.swlw||0,open=(s.x<-w*.4&&s.v<.4)||s.v<-.5,openL=wl&&s.r.querySelector(':scope>.swl')&&((s.x>wl*.4&&s.v>-.4)||s.v>.5);
  if(openL){swSet(s.r,wl);SWO=s.r;s.r.dataset.side='l'}else if(open&&w){swSet(s.r,-w);SWO=s.r;s.r.dataset.side='r'}else swClose(s.r)}
document.addEventListener('pointerup',swEnd,{passive:true});document.addEventListener('pointercancel',swEnd,{passive:true});
document.addEventListener('click',e=>{if(Date.now()-SWBLOCK<350&&e.target.closest('li.row')&&!e.target.closest('.swa')){e.stopImmediatePropagation();e.preventDefault()}},true);
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-swact]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();
  const r=b.closest('li.row'),sid=r.dataset.sid,k=b.dataset.swact;
  if(k==='undo'){swClose(r);setDone(sid,false,r);toastAct('Back on your list','Undo',()=>setDone(sid,true,null));return}
  if(k==='open'){swClose(r);openDetail(sid.startsWith('x:')?(r.querySelector('[data-open]')||{}).dataset?.open:sid);return}
  if(k==='edit'){swClose(r);const x=find(sid);if(x)openForm(x.type,x.id);return}
  if(k==='del'){
    const i=db.entries.findIndex(x=>x.id===sid);if(i<0)return;const[x]=db.entries.splice(i,1);
    r.style.height=r.offsetHeight+'px';void r.offsetWidth;r.classList.add('gone');r.style.height='0px';
    save();if(navigator.vibrate)try{navigator.vibrate(8)}catch(y){}
    setTimeout(()=>render(false),300);
    toastAct(`Deleted ${titleOf(x)}`.slice(0,60),'Undo',()=>{if(db.tomb)delete db.tomb[x.id];db.entries.splice(Math.min(i,db.entries.length),0,x);save();render(false)});
  }
},true);

/* ---------- Health: each section keeps the app's look but has its own colour, numbers and picture ---------- */
const _viewHealth=viewHealth;
viewHealth=function(){const k=state.sub.health;HERO_T='h-'+k;try{return(k==='food'?chipsSub('health')+foodView():_viewHealth())+sprig('health')}finally{HERO_T=''}};

/* Activity: steps, sleep and resting heart rate up top, then 14-day bars for each */
const _activityView=activityView;
activityView=function(){
  if(!syncOn()||!SYNC.healthOn)return _activityView();
  const days=[...Array(14)].map((_,i)=>addDays(i-13)),H=days.map(d=>hday(d)||{});
  const h=hday(today())||{},y=hday(addDays(-1))||{},st=num(h.steps)||0,sl=num(h.sleepMin)||num(y.sleepMin)||0,hr=num(h.restingHr)||num(y.restingHr)||0;
  const rh=H.map(x=>num(x.restingHr)||0),rv=rh.filter(Boolean),r7=rh.slice(-7).filter(Boolean);
  const hero=heroBanner(`<span class="hk">${ic('workout')}Activity · today</span>`,st?fmtN(st):'—',st>=10000?'steps — <b>10k reached</b>':`steps, <b>${fmtN(Math.max(0,10000-st))}</b> to go`,[['Sleep',sl?`${(sl/60).toFixed(1)}h`:'—'],['Resting HR',hr?`${hr} bpm`:'—'],['RHR 7-day',r7.length?`${Math.round(r7.reduce((a,b)=>a+b,0)/r7.length)}`:'—']],'');
  let rest=_activityView();const tilesSec=section('<em>Today</em>',healthTiles());rest=rest.replace(tilesSec,'');
  const lo=rv.length?Math.min(...rv)-4:40,hi=rv.length?Math.max(...rv)+4:80;
  const rbars=`<div class="abars">${rh.map((v,i)=>`<div class="ab${days[i]===today()?' td':''}" title="${esc(fmtDate(days[i]))}: ${v?v+' bpm':'no data'}"><i style="height:${v?Math.max(8,(v-lo)/(hi-lo)*100).toFixed(1):0}%;background:#E58C9A"></i><span>${wdOf(days[i]).slice(0,1)}</span></div>`).join('')}</div>`;
  const rsec=section(`Resting heart rate · <em>14 days</em>`,rv.length?`<div class="card-s rvcard"><div class="rvgrid"><div><b class="num">${r7.length?Math.round(r7.reduce((a,b)=>a+b,0)/r7.length):'—'}<small> bpm</small></b><span>7-day average</span></div><div><b class="num">${Math.min(...rv)}–${Math.max(...rv)}</b><span>14-day range</span></div></div>${rbars}<p class="small" style="margin:10px 0 0">Lower usually means better recovery. A jump of 5+ bpm over your normal can mean stress, poor sleep or getting sick.</p></div>`:`<p class="hint">No resting heart rate yet. It shows up after your Fitbit syncs a night of sleep to Google.</p>`);
  return hero+healthStatus()+rest+rsec;
};
healthStatus=function(){
  const e=(HC.err||[]).find(x=>x.part!=='restingHr')||(HC.err||[])[0],part=e&&e.part==='sleep'?'Sleep':e&&e.part==='restingHr'?'Resting heart rate':'Some Fitbit data';
  const msg=e?(e.code==='reauth'?'Fitbit sign-in expired':`${part} didn’t load`):'';
  return`<div class="hstat${e?' bad':''}"><i></i><span>${e?esc(msg):`Fitbit · ${HC.at?`updated ${esc(ago(HC.at))}`:'not loaded yet'}`}</span><button class="link" id="${e&&e.code==='reauth'?'hReconnect':'hRefresh'}">${HC.busy?'Refreshing…':e&&e.code==='reauth'?'Reconnect':e?'Retry':'Refresh'}</button></div>`};

/* ---------- Food: week at a glance, day totals, weekly grid on demand, meals on a timeline ---------- */
const FD={day:null,wk:false,mode:'c',page:0};
const fdDay=()=>FD.day||today();
function dayTot(d){const a=of('food').filter(e=>e.date===d);return{a,k:sumKcal(a),p:sumProt(a),f:a.reduce((s,e)=>s+num(e.fat),0),c:a.reduce((s,e)=>s+num(e.carbs),0)}}
const MEALS=[['Breakfast','#F2B66D'],['Lunch','#8FCB8B'],['Dinner','#E5876A'],['Snack','#B9A6E8']];
function mealOf(e){if(e.meal&&MEALS.some(m=>m[0]===e.meal))return e.meal;const h=e.time?+e.time.split(':')[0]:12;return h<11?'Breakfast':h<15?'Lunch':h<21?'Dinner':'Snack'}
function foodView(){
  const g=db.settings,d=fdDay(),days=weekDays(d),T=dayTot(d),left=g.kcal-T.k;
  const wt=days.map(dayTot),logged=wt.filter(x=>x.a.length),sum=k=>wt.reduce((s,x)=>s+x[k],0),avg=k=>logged.length?sum(k)/logged.length:0;
  const thisWk=days.includes(today());
  const kfmt=v=>v>=1000?(v/1000).toFixed(1).replace(/\.0$/,'')+'k':v?String(Math.round(v)):'0';
  const pills=days.map((x,i)=>{const t=wt[i],f=Math.min(100,t.k/g.kcal*100);return`<button class="fdp${x===d?' on':''}${x===today()?' td':''}${t.k>g.kcal?' over':''}${x>today()?' fut':''}" data-fdday="${esc(x)}" aria-pressed="${x===d}" aria-label="${esc(fmtLong(x))}: ${fmtN(t.k)} kcal" style="--f:${f.toFixed(1)}%"><i class="fill"></i><b class="num dn">${+x.slice(8)}</b><b class="num wkv${t.k?'':' z'}">${kfmt(t.k)}</b><span>${wdOf(x).slice(0,2)}</span></button>`}).join('');
  const mac=(lab,v,goal,unit='g')=>`<div class="fd-m"><div class="fd-l">${lab}</div><b>${fmtN(v)}${unit&&v?`<small>${unit}</small>`:''}</b><small class="fd-g">of ${fmtN(goal)}${unit}</small><div class="mbar"><i class="${v>goal?'over':''}" style="width:${Math.min(100,goal?v/goal*100:0).toFixed(1)}%"></i></div></div>`;
  const stat=(lab,v,sub)=>`<div class="fd-s"><div class="fd-l">${lab}</div><b>${v}</b><small>${sub}</small></div>`;
  const label=d===today()?'Today':d===addDays(-1)?'Yesterday':d===addDays(1)?'Tomorrow':`${wdOf(d)} ${fmtDate(d)}`;
  const wkLabel=thisWk?'this week':`week of ${fmtDate(days[0])}`;
  const card=`<section class="hero h-food fdc" id="fdCard" data-pg="${FD.page}">
    <div class="fd-head"><div class="fd-left"><span class="fdv vd">${left>=0?`<b>${fmtN(left)}</b> kcal left`:`<b>${fmtN(-left)}</b> kcal over`}<span class="fd-when"> · ${esc(label.toLowerCase()==='today'?'today':label)}</span></span><span class="fdv vw"><b>${fmtN(sum('k'))}</b> kcal<span class="fd-when"> · ${esc(wkLabel)}</span></span></div>
      <div class="fd-nav">${thisWk?'':`<button class="fd-td" data-fdgo="today">Today</button>`}<button data-fdwk="-7" aria-label="Previous week">${ic('chev','i chev l')}</button><button data-fdwk="7" aria-label="Next week">${ic('chev','i chev r')}</button></div></div>
    <div class="fd-sep"></div>
    <div class="fd-week" id="fdWeek">${pills}</div>
    <div class="fd-sep"></div>
    <div class="fd-pager" id="fdPager"><div class="fd-pg">${mac('Kcal',T.k,g.kcal,'')}${mac('Protein',T.p,g.protein)}${mac('Fat',T.f,g.fat)}${mac('Carbs',T.c,g.carbs)}</div>
      <div class="fd-pg">${stat('Total',fmtN(sum('k')),'kcal')}${stat('Per day',fmtN(avg('k')),'kcal avg')}${stat('Protein',fmtN(avg('p'))+'g','per day')}${stat('Logged',`${logged.length}/7`,'days')}</div></div>
    <div class="fd-dots" id="fdDots"><i class="${FD.page?'':'on'}"></i><i class="${FD.page?'on':''}"></i></div>
  </section>`;
  const search=`<button class="fd-search" data-fdlog=""><svg class="i" viewBox="0 0 24 24">${P.search}</svg><span>Search for a food</span><i class="sc ai" data-fdai="1" aria-label="Log with AI photo">${ic('sparkles')}</i><i class="sc" data-fdscan="1" aria-label="Scan barcode">${ic('scan')}</i></button>`;
  /* weekly grid: folded away until you want it */
  const rows=[['kcal','🔥','k',g.kcal,'#F06D44'],['P','P','p',g.protein,'#E8B04B'],['F','F','f',g.fat,'#8FCB8B'],['C','C','c',g.carbs,'#7FB8E0']];
  const di=days.indexOf(d);
  const grid=`<div class="fdw-wrap"><div class="fdw-grid">${rows.map(([n,lab,k,goal,col])=>`<div class="fdw-rl" style="color:${col}">${lab}</div>`+days.map((x,i)=>{const v=wt[i][k],val=FD.mode==='c'?v:Math.max(0,goal-v),h=Math.min(100,goal?val/goal*100:0);return`<div class="fdw-c${val?'':' zero'}" style="--k:${col}"><i style="height:${h.toFixed(1)}%"></i></div>`}).join('')+`<div class="fdw-tot">${fmtN(FD.mode==='c'?T[k]:Math.max(0,goal-T[k]))}<small>of ${fmtN(goal)}</small></div>`).join('')}
    <div></div>${days.map((x,i)=>`<div class="fdw-d${i===di?' on':''}">${wdOf(x).slice(0,1)}</div>`).join('')}<div></div></div></div>
    <div class="fdw-seg"><div class="seg2" role="group" aria-label="Show"><button data-fdmode="c" aria-pressed="${FD.mode==='c'}">Consumed</button><button data-fdmode="r" aria-pressed="${FD.mode==='r'}">Remaining</button></div></div>`;
  const wk=`<details class="fd-wk card-s" id="fdWk"${FD.wk?' open':''}><summary>${ic('chart')}<b>Weekly <em>nutrition</em></b><span class="grow"></span><span class="cap num">${fmtN(avg('k'))} avg</span>${ic('chev','i chev')}</summary><div class="fdw">${grid}</div></details>`;
  /* the day: meals on a timeline, each one swipeable */
  const by={};T.a.forEach(e=>{(by[mealOf(e)]=by[mealOf(e)]||[]).push(e)});
  const tl=`<div class="fd-tl">${MEALS.map(([m,col])=>{const a=(by[m]||[]).sort((x,y)=>(x.time||'').localeCompare(y.time||'')||x.created-y.created);const k=sumKcal(a),p=sumProt(a);
    return`<div class="fd-meal${a.length?'':' none'}"><div class="fd-node"><span class="fd-pill" style="--k:${col}"><i></i>${m}</span>${a.length?`<span class="cap num">${fmtN(k)} kcal · ${fmtN(p)}P</span>`:'<span class="grow" style="flex:1"></span>'}<button class="fd-add" data-fdlog="${m}" aria-label="Add to ${m}">${ic('plus')}</button></div>${a.length?`<ul class="list card-s">${a.map(row).join('')}</ul>`:''}</div>`}).join('')}</div>`;
  const dayHead=`${d===today()?'<em>Today</em>':esc(label)}`;
  return card+search+wk+section(dayHead,T.a.length?tl+`<p class="hint" style="margin:6px 0 0;text-align:center">Swipe a food left to edit or delete it.</p>`:tl,`<span class="cap num">${fmtN(T.k)} kcal</span>`);
}
function fdRefresh(dir){
  const y=SC.scrollTop;render(false);SC.scrollTop=y;
  const pg=$('#fdPager');if(pg&&FD.page)pg.scrollLeft=pg.clientWidth;
  if(dir){const w=$('#fdWeek');if(w)anim(w,{x:[dir*40,0],opacity:[.001,1]},{duration:.35})}
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-fdday],[data-fdwk],[data-fdgo],[data-fdmode],[data-fdlog]');if(!b)return;
  e.stopImmediatePropagation();e.preventDefault();const d=b.dataset;
  if(d.fdday){FD.day=d.fdday===today()?null:d.fdday;fdRefresh(0);return}
  if(d.fdwk){FD.day=shiftDays(fdDay(),+d.fdwk);if(FD.day===today())FD.day=null;fdRefresh(Math.sign(+d.fdwk));return}
  if(d.fdgo){FD.day=null;fdRefresh(1);return}
  if(d.fdmode){FD.mode=d.fdmode;fdRefresh(0);return}
  if(d.fdlog!==undefined){openFoodLog(fdDay(),d.fdlog||null);if(e.target.closest('[data-fdai]'))setTimeout(()=>{const t=$('[data-ftab="ai"]');if(t)t.click()},60);if(e.target.closest('[data-fdscan]'))setTimeout(()=>{const t=$('[data-ftab="scan"]');if(t)t.click();setTimeout(()=>{const g=$('#scanStart');if(g)g.click()},120)},60)}
},true);
document.addEventListener('click',e=>{const sm=e.target.closest('#fdWk>summary');if(!sm)return;e.preventDefault();e.stopImmediatePropagation();
  const d=sm.parentElement,body=d.querySelector('.fdw');if(d._anim)return;
  if(!d.open){d.open=true;FD.wk=true;if(noMotion())return;const h=body.scrollHeight;d._anim=body.animate([{height:'0px',opacity:0,transform:'translateY(-6px)'},{height:h+'px',opacity:1,transform:'none'}],{duration:380,easing:'cubic-bezier(.22,1,.36,1)'});d._anim.onfinish=()=>d._anim=null}
  else{FD.wk=false;if(noMotion()){d.open=false;return}const h=body.scrollHeight;d._anim=body.animate([{height:h+'px',opacity:1},{height:'0px',opacity:0}],{duration:280,easing:'cubic-bezier(.4,0,.2,1)'});d._anim.onfinish=()=>{d.open=false;d._anim=null}}
},true);
document.addEventListener('scroll',e=>{const p=e.target;if(!p||p.id!=='fdPager')return;const i=Math.round(p.scrollLeft/Math.max(1,p.clientWidth));if(i!==FD.page){FD.page=i;$$('#fdDots i').forEach((x,j)=>x.classList.toggle('on',j===i));const c=$('#fdCard');if(c)c.dataset.pg=i}},true);
/* swipe the week strip sideways to move a week */
(function(){let s=null;
  document.addEventListener('pointerdown',e=>{const w=e.target.closest('#fdWeek');s=w?{x:e.clientX,y:e.clientY}:null},{passive:true});
  document.addEventListener('pointerup',e=>{if(!s)return;const dx=e.clientX-s.x,dy=e.clientY-s.y;s=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5){SWBLOCK=Date.now();const n=dx<0?7:-7;FD.day=shiftDays(fdDay(),n);if(FD.day===today())FD.day=null;fdRefresh(dx<0?1:-1)}},{passive:true});
  document.addEventListener('click',e=>{if(Date.now()-SWBLOCK<300&&e.target.closest('#fdWeek')){e.stopImmediatePropagation();e.preventDefault()}},true);
})();
/* logging from a past day or a specific meal puts the food there */
const _openFoodLog=openFoodLog;
openFoodLog=function(date,meal){
  if(typeof date!=='string')date=state.tab==='health'&&state.sub.health==='food'?FD.day:null;
  _openFoodLog();FL.date=date&&date!==today()?date:null;
  if(typeof meal==='string'&&meal){const m=$('#flHead input[name=flmeal]');if(m)m.value=meal;FL.meal=meal;flRefresh()}
};
const _commitLog=commitLog;
commitLog=function(){const d=FL.date;if(!d)return _commitLog();const n0=db.entries.length;_commitLog();db.entries.slice(n0).forEach(e=>{if(e.type==='food')e.date=d});FL.date=null;save();render(false)};

/* ---------- greeting: tap it and a soft light sweeps across it while the avatar rings spin once ---------- */
document.addEventListener('click',e=>{
  const h=e.target.closest('#hi');if(!h||state.tab!=='today'||SPLASHING)return;e.stopImmediatePropagation();
  if(h.classList.contains('shine')||noMotion())return;
  h.classList.add('shine');const av=$('#avBtn');if(av)av.classList.add('spin');
  setTimeout(()=>{h.classList.remove('shine');if(av)av.classList.remove('spin')},1250);
},true);

/* ---------- focus pill: drag anywhere, it snaps to the nearest of a few resting spots (like picture-in-picture) ---------- */
const PILLK='ishiros.pillspot';
function pillSpots(p){const W=innerWidth,H=innerHeight,w=p.offsetWidth,h=p.offsetHeight,m=14;
  const cs=getComputedStyle(document.documentElement),sat=parseFloat(cs.getPropertyValue('--sat'))||0;
  const dock=$('.dock'),rail=RAIL(),db_=dock&&!rail?dock.getBoundingClientRect().height+18:16;
  const tb=$('#top'),top=Math.max(m+sat,58,tb?Math.min(140,tb.getBoundingClientRect().bottom+10):0),bot=H-h-Math.max(db_,m)-(rail?0:6),lx=rail&&dock?dock.getBoundingClientRect().right+m:m,rx=W-w-m,mx=(W-w)/2,my=(H-h)/2;
  return{tl:[lx,top],tc:[mx,top],tr:[rx,top],ml:[lx,my],mr:[rx,my],bl:[lx,bot],bc:[mx,bot],br:[rx,bot]}}
function pillPlace(p,key,instant){const s=pillSpots(p),k=s[key]?key:'bc',[x,y]=s[k];if(instant){p.style.transition='none';p.style.transform=`translate(${x}px,${y}px)`;void p.offsetWidth;p.style.transition=''}else p.style.transform=`translate(${x}px,${y}px)`;p.dataset.spot=k}
function pillDrag(p){
  p._drag=1;p.classList.add('dr');let spot=lsGet(PILLK)||'bc';requestAnimationFrame(()=>pillPlace(p,spot,true));
  let s=null;
  p.addEventListener('pointerdown',e=>{const m=/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(p.style.transform)||[0,0,0];s={x0:e.clientX,y0:e.clientY,px:+m[1],py:+m[2],moved:false,t:performance.now(),lx:e.clientX,ly:e.clientY,vx:0,vy:0};try{p.setPointerCapture(e.pointerId)}catch(x){}});
  p.addEventListener('pointermove',e=>{if(!s)return;const dx=e.clientX-s.x0,dy=e.clientY-s.y0;if(!s.moved&&Math.hypot(dx,dy)<7)return;if(!s.moved){s.moved=true;p.classList.add('drag')}
    const now=performance.now(),dt=Math.max(1,now-s.t);s.vx=s.vx*.4+.6*(e.clientX-s.lx)/dt;s.vy=s.vy*.4+.6*(e.clientY-s.ly)/dt;s.t=now;s.lx=e.clientX;s.ly=e.clientY;
    p.style.transform=`translate(${s.px+dx}px,${s.py+dy}px) scale(1.06)`});
  const end=e=>{if(!s)return;const st=s;s=null;if(!st.moved)return;p.classList.remove('drag');p._moved=Date.now();
    /* where it would coast to, then the closest resting spot */
    const x=st.px+(e.clientX-st.x0)+st.vx*180,y=st.py+(e.clientY-st.y0)+st.vy*180,sp=pillSpots(p);
    let best='bc',bd=1e9;for(const[k,[sx,sy]]of Object.entries(sp)){const d=Math.hypot(sx-x,sy-y);if(d<bd){bd=d;best=k}}
    lsSet(PILLK,best);pillPlace(p,best,false)};
  p.addEventListener('pointerup',end);p.addEventListener('pointercancel',end);
  p.addEventListener('click',e=>{if(Date.now()-(p._moved||0)<400){e.stopImmediatePropagation();e.preventDefault()}},true);
}
const _pill=pill;pill=function(){_pill();const p=$('#fcPill');if(p&&!p._drag)pillDrag(p)};
addEventListener('resize',()=>{const p=$('#fcPill');if(p&&p._drag)setTimeout(()=>pillPlace(p,p.dataset.spot||'bc',true),250)});
/* a timer started on another device shows up here too, and ends here when it ends there */
setInterval(()=>{const f=FOCUS(),v=$('#fcView');
  if(f){if(!v||v.hidden||!v.classList.contains('on'))focusTick()}
  else{if(v&&!v.hidden&&v.classList.contains('on')&&!v.querySelector('#fvRate'))hideFocus();const p=$('#fcPill');if(p)p.remove()}},1000);

/* urgency: swipe a reminder or task to the RIGHT and pick None / Low / Medium / High */
document.addEventListener('click',e=>{const b=e.target.closest('[data-urg]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();
  const r=b.closest('li.row'),x=find(r.dataset.sid),n=+b.dataset.urg;if(!x)return;x.urg=n||undefined;if(!n)delete x.urg;x.updated=Date.now();swClose(r);save();
  toast(n===3?'High urgency: you’ll be reminded through the day until it’s done':n?`Urgency set to ${['','Low','Medium'][n]}`:'Urgency cleared');setTimeout(()=>render(false),380)},true);
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="urgcss">
.swl{position:absolute;top:0;bottom:0;left:0;display:flex;align-items:stretch;width:var(--swl,0px);transform:translateX(calc(-1 * var(--swl,0px) + var(--sx,0px)));transition:transform .38s cubic-bezier(.22,1,.36,1)}
li.row.swiping .swl{transition:none}
.swl button{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:700 11px var(--ui);color:#fff;min-width:0}
.swl button b{font:800 17px/1 var(--ui)}
.swl .u0{background:#5C574D}.swl .u1{background:#B98A3A}.swl .u2{background:#D9652E}.swl .u3{background:#E5352B}
.swl button.on{box-shadow:inset 0 -4px 0 rgb(255 255 255 / .85)}
li.row.urg1{box-shadow:inset 3px 0 0 #E0A34A}
li.row.urg2{box-shadow:inset 4px 0 0 #F0753A;background:linear-gradient(90deg,rgb(240 117 58 / .10),transparent 40%)}
li.row.urg3{box-shadow:inset 5px 0 0 #FF3B30,0 0 0 1px rgb(255 59 48 / .45);background:linear-gradient(90deg,rgb(255 59 48 / .24),rgb(255 59 48 / .06) 55%,transparent)}
li.row.urg3 .t,li.row.urg3 b:first-child{color:#FF8A80}
li.row>.swl{transform:translateX(calc(-1 * var(--swl,0px) + var(--sx,0px)))!important}
</style>`);


/* ===================== ui3: every section its own look, living plants, scroll sparks, focus on the lock screen, layout fixes ===================== */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="ui3css">
/* heroes for Work and Ideas sections */
.hero.h-task{background:linear-gradient(158deg,#7A6224 0%,#4E3E17 58%,#3A2E10 100%);--hc:#FFD68C}
.hero.h-meeting{background:linear-gradient(158deg,#2F4B68 0%,#203448 58%,#18263A 100%);--hc:#A9CFF5}
.hero.h-project{background:linear-gradient(158deg,#56632C 0%,#3A431E 58%,#2B3216 100%);--hc:#DDE8A0}
.hero.h-job{background:linear-gradient(158deg,#62304E 0%,#432135 58%,#311827 100%);--hc:#F2B8D6}
.hero.h-grades{background:linear-gradient(158deg,#363C76 0%,#262A55 58%,#1C1F40 100%);--hc:#C4CBFF}
.hero.h-expense{background:linear-gradient(158deg,#2B5F4C 0%,#1D4234 58%,#153126 100%);--hc:#A6E3C2}
.hero.h-idea{background:linear-gradient(158deg,#4B4068 0%,#312946 58%,#231D33 100%);--hc:#D8C8FF}
.hero.h-note{background:linear-gradient(158deg,#6A5A44 0%,#4A3E2F 58%,#372E22 100%);--hc:#EFD9B2}
.hero.h-reminder{background:linear-gradient(158deg,#7E5B1C 0%,#563D12 58%,#40300E 100%);--hc:#FFD27A}
.hero.h-scrap{background:linear-gradient(158deg,#46534C 0%,#323C37 58%,#252D29 100%);--hc:#CFE0D5}
.hero.h-cards{background:linear-gradient(158deg,#2C4A7A 0%,#1F3459 58%,#172642 100%);--hc:#AFCBFF}
.hero.h-trip{background:linear-gradient(158deg,#7A4E2E 0%,#55361F 58%,#3F2716 100%);--hc:#FFCB9C}
.hero.h-cards .big{font:800 60px/1 var(--ui)}.hero.h-trip .big{font:italic 500 64px/1 var(--serif)}
.hero.h-task .big{font:800 62px/1 var(--ui);letter-spacing:-.03em}
.hero.h-meeting .big{font:italic 500 64px/1 var(--serif)}
.hero.h-job .big{font:700 56px/1 var(--mono);letter-spacing:-.05em}
.hero.h-grades .big{font:500 62px/1 var(--serif)}
.hero.h-expense .big{font:500 62px/1 var(--serif);letter-spacing:-.02em}
.hero.h-note .big{font:italic 500 64px/1 var(--serif)}
.hero.h-reminder .big{font:800 62px/1 var(--ui)}
.hero.h-scrap .big{font:700 56px/1 var(--mono)}
.hero[class*=" h-"] .lead{max-width:calc(100% - 96px)}
.hero .big small.bu{font:600 22px var(--ui);font-style:normal;margin-left:6px;opacity:.8;letter-spacing:0}

/* hero buttons: one fills the row, three share it evenly */
.hero-actions:has(>:only-child){grid-template-columns:1fr}
.hero-actions:has(>:nth-child(3)){grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.hero-actions:has(>:nth-child(3)) .pill{font-size:13px;padding:0 6px;gap:5px;white-space:nowrap;min-width:0}
.hero-actions:has(>:nth-child(3)) .pill svg{width:15px;height:15px;flex:none}

/* greeting: always on its own line, shrinks to fit */
#hi .hl1,#hi em,.hello h1{white-space:nowrap}
.hello h1{overflow:visible}

/* swipe actions sit inside the card's rounded shape */
.list{overflow:hidden}
.swa{padding:6px 6px 6px 0;gap:6px;box-sizing:border-box}
.swa button{border-radius:var(--r-m)}

/* form labels in normal text, not the small caps typewriter style */
.fld>span,.fld legend{font:600 13px/1.25 var(--ui);letter-spacing:0;text-transform:none;color:var(--ink2)}
.mbuds .fld>span{display:flex;align-items:center;gap:6px}
.wsub,.wcard .cap+.small{font-family:var(--ui)}

/* money */
.cbar{padding:10px 2px}.cbar+.cbar{border-top:1px solid var(--line)}
.cbar .ct{display:flex;justify-content:space-between;align-items:baseline;gap:12px;font:700 14px var(--ui)}
.cbar .ct span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cbar .ct b{font:700 14px var(--mono);white-space:nowrap;padding-right:2px}.cbar .ct small{color:var(--muted);font-weight:500}
.cbar .tr{height:8px;border-radius:5px;background:var(--surface2);margin-top:8px;overflow:hidden}.cbar .tr i{display:block;height:100%;border-radius:inherit;transition:width .5s}
.mamt{position:relative}
.mdone{display:none;height:42px;padding:0 14px;border-radius:var(--r-s);background:var(--accent);color:var(--accent-ink);font:800 14px var(--ui);flex:none}
.mamt:focus-within .mdone{display:block}
.mok{display:flex;align-items:center;gap:10px;margin-top:12px;padding:10px 10px 10px 12px;border-radius:var(--r-m);background:color-mix(in srgb,var(--good,#5DAA78) 18%,transparent);font-size:14px}
.mok span{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:var(--good,#5DAA78);color:#fff;flex:none}
.mok span svg{width:14px;height:14px;stroke-width:3}
.mok b{flex:1;min-width:0}
.mok button{font:800 13px var(--ui);padding:7px 12px;border-radius:var(--r-s);background:var(--surface2)}

/* notebooks: three equal columns, same margins on both sides */
.nbs{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:0!important;padding:2px 0 6px!important;overflow:visible!important}
html:not([data-lay="port"]) .nbs{grid-template-columns:repeat(auto-fill,minmax(120px,1fr))}
.nbs-b{width:auto!important;min-width:0}
.nbs-c{width:100%!important;height:auto!important;aspect-ratio:3/4}

/* living plants behind everything */
#flora{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden}
#flora .flx{position:absolute;inset:-6%;will-change:transform}
#flora canvas{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 1.6s ease,transform 2.4s cubic-bezier(.2,.7,.2,1);transform:scale(1.08)}
#flora.in canvas{opacity:var(--o,.6);transform:none}
#flora .fx0 canvas{filter:blur(22px);--o:.55}
#flora .fx1 canvas{filter:blur(8px);--o:.6;transition-delay:.25s}
#flora .fx2 canvas{filter:blur(1.2px);--o:.8;transition-delay:.5s}
#flora .fxd{position:absolute;inset:0;animation:fdrift var(--t,18s) ease-in-out infinite alternate}
@keyframes fdrift{from{transform:translate3d(-6px,4px,0) rotate(-.6deg)}to{transform:translate3d(6px,-4px,0) rotate(.6deg)}}
:root[data-theme="light"] #flora{opacity:.55}
@media (prefers-color-scheme:light){:root:not([data-theme="dark"]) #flora{opacity:.55}}
html.nb-open #flora,body.panel #flora{opacity:.35;transition:opacity .5s}
@media (prefers-reduced-motion:reduce){#flora .fxd{animation:none}}

/* scroll sparks */
#bgFx{position:absolute;inset:0;pointer-events:none}
#bgComet{display:none}
</style>`);

/* ---------- each Work / Ideas section: own colour, picture and the numbers that matter there ---------- */
Object.assign(ARTS,{
  'h-task':`<rect x="118" y="26" width="62" height="80" rx="10" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="2"/><rect x="136" y="20" width="26" height="12" rx="5" fill="currentColor" opacity=".8"/>${[0,1,2].map(i=>`<path d="M128 ${48+i*18}l5 5 9-10" fill="none" stroke="#fff" stroke-opacity="${i<2?.85:.35}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M148 ${50+i*18}h22" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/>`).join('')}<path d="M106 128c0-14 8-24 18-26M106 128c-2-12-12-18-22-16 2 10 10 16 22 16z" fill="#B9D7AE" fill-opacity=".85" stroke="#B9D7AE" stroke-width="1.5"/>`,
  'h-meeting':`<path d="M110 40h52a12 12 0 0 1 12 12v22a12 12 0 0 1-12 12h-30l-14 12v-12h-8a12 12 0 0 1-12-12V52a12 12 0 0 1 12-12z" fill="currentColor" fill-opacity=".28" stroke="currentColor" stroke-width="2"/><path d="M142 70h40a10 10 0 0 1 10 10v18a10 10 0 0 1-10 10h-4v10l-12-10h-24a10 10 0 0 1-10-10V80a10 10 0 0 1 10-10z" fill="currentColor" fill-opacity=".55"/>${[0,1,2].map(i=>`<circle cx="${124+i*12}" cy="63" r="3" fill="#fff" fill-opacity=".8"/>`).join('')}<path d="M86 136c4-14 14-20 24-20-2 12-12 20-24 20z" fill="#B9D7AE" fill-opacity=".8"/>`,
  'h-project':ARTS['h-work'],
  'h-job':`<rect x="112" y="52" width="76" height="54" rx="10" fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-width="2"/><path d="M136 52v-8a6 6 0 0 1 6-6h16a6 6 0 0 1 6 6v8M112 74h76" fill="none" stroke="currentColor" stroke-width="2"/><rect x="144" y="70" width="12" height="9" rx="2" fill="currentColor"/><path d="M96 134c14-6 24-18 26-34" fill="none" stroke="#B9D7AE" stroke-width="1.8"/>${[[104,128,40],[112,118,10],[118,106,-20]].map(([x,y,r])=>`<ellipse cx="${x}" cy="${y}" rx="4" ry="8" transform="rotate(${r} ${x} ${y})" fill="#B9D7AE" fill-opacity=".85"/>`).join('')}`,
  'h-grades':`<path d="M100 56l50-20 50 20-50 20z" fill="currentColor" fill-opacity=".75"/><path d="M120 64v20c0 8 14 14 30 14s30-6 30-14V64" fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-width="2"/><path d="M196 58v24" stroke="currentColor" stroke-width="2"/><circle cx="196" cy="84" r="3" fill="currentColor"/>${[0,1,2,3,4].map(i=>`<ellipse cx="${106+i*9}" cy="${128-i*5}" rx="3.5" ry="8" transform="rotate(${50-i*10} ${106+i*9} ${128-i*5})" fill="#B9D7AE" fill-opacity=".8"/>`).join('')}`,
  'h-expense':`${[0,1,2,3].map(i=>`<ellipse cx="150" cy="${112-i*12}" rx="26" ry="8" fill="currentColor" fill-opacity="${.35+i*.15}" stroke="#fff" stroke-opacity=".3"/>`).join('')}<path d="M150 74V44" stroke="#B9D7AE" stroke-width="2.2"/><path d="M150 56c-4-10-14-12-18-8 2 8 10 12 18 8zM150 50c4-10 14-14 20-9-3 9-12 12-20 9z" fill="#B9D7AE" fill-opacity=".9"/><circle cx="106" cy="40" r="2.5" fill="#fff" fill-opacity=".5"/>`,
  'h-idea':ARTS['h-mind'],
  'h-cards':`<rect x="122" y="44" width="70" height="46" rx="8" transform="rotate(10 157 67)" fill="currentColor" fill-opacity=".25"/><rect x="114" y="40" width="70" height="46" rx="8" transform="rotate(-4 149 63)" fill="currentColor" fill-opacity=".45"/><rect x="106" y="50" width="70" height="46" rx="8" fill="currentColor" fill-opacity=".75"/><path d="M118 66h34M118 76h22" stroke="#fff" stroke-opacity=".7" stroke-width="2.4" stroke-linecap="round"/><path d="M96 138c6-16 18-24 30-24-4 14-16 22-30 24z" fill="#B9D7AE" fill-opacity=".85"/>`,
  'h-trip':`<circle cx="160" cy="44" r="16" fill="currentColor" fill-opacity=".85"/><path d="M96 74c14-2 24-10 40-10s24 8 40 8M112 92c10-2 18-6 30-6s20 6 34 4" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/><path d="M104 132l28-6 16-20 6 4-10 18 30-4 8-10 6 2-6 12 4 10-6 2-8-8-30 6 2 20-6 2-12-18-26 4z" fill="#fff" fill-opacity=".8"/><path d="M180 132c4-12 12-18 20-18-2 10-10 16-20 18z" fill="#B9D7AE" fill-opacity=".8"/>`,
  'h-note':`<rect x="118" y="30" width="60" height="78" rx="6" transform="rotate(8 148 69)" fill="currentColor" fill-opacity=".25"/><rect x="112" y="30" width="60" height="78" rx="6" fill="currentColor" fill-opacity=".45" stroke="#fff" stroke-opacity=".35"/>${[0,1,2,3,4].map(i=>`<path d="M122 ${48+i*11}h${i===4?24:40}" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/>`).join('')}<path d="M96 140c10-30 30-56 70-80" fill="none" stroke="#B9D7AE" stroke-width="1.6"/>${[0,1,2,3,4,5].map(i=>`<ellipse cx="${104+i*10}" cy="${126-i*11}" rx="3" ry="7" transform="rotate(${-60+i*4} ${104+i*10} ${126-i*11})" fill="#B9D7AE" fill-opacity=".8"/>`).join('')}`,
  'h-reminder':`<path d="M150 30c-18 0-28 14-28 32v18l-8 12h72l-8-12V62c0-18-10-32-28-32z" fill="currentColor" fill-opacity=".35" stroke="currentColor" stroke-width="2"/><path d="M142 96a8 8 0 0 0 16 0" fill="none" stroke="currentColor" stroke-width="2"/><path d="M178 34c6 4 10 10 10 18M184 26c9 6 14 15 14 26" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/><circle cx="104" cy="122" r="7" fill="#F2B8D6" fill-opacity=".8"/>${[0,72,144,216,288].map(a=>`<ellipse cx="${(104+9*Math.cos(a*Math.PI/180)).toFixed(1)}" cy="${(122+9*Math.sin(a*Math.PI/180)).toFixed(1)}" rx="5" ry="3.5" transform="rotate(${a} ${(104+9*Math.cos(a*Math.PI/180)).toFixed(1)} ${(122+9*Math.sin(a*Math.PI/180)).toFixed(1)})" fill="#F2B8D6" fill-opacity=".55"/>`).join('')}<path d="M104 130v14" stroke="#B9D7AE" stroke-width="2"/>`,
  'h-scrap':`<path d="M118 40l40-6 6 30-10 4 8 10-40 8z" fill="currentColor" fill-opacity=".4" stroke="#fff" stroke-opacity=".35"/><path d="M150 76l36 6-6 34-38-8 6-10z" fill="currentColor" fill-opacity=".65"/><path d="M110 132c0-8 4-14 10-16M110 132c-6 0-10-6-8-12 6 0 9 5 8 12zM110 132c4-5 11-6 15-2-4 5-10 5-15 2zM110 132c-1-7 2-13 8-14 1 7-3 12-8 14z" fill="#B9D7AE" fill-opacity=".85" stroke="#B9D7AE" stroke-width="1.2"/>`
});
function heroAct(add,label){return`<div class="hero-actions"><button class="pill light" data-add="${add}">${ic('plus')}${label}</button></div>`}
function workHero(k){
  if(k==='task'){const a=of('task'),open=a.filter(e=>!e.done),td=open.filter(e=>e.due&&dayDiff(e.due)===0).length,late=open.filter(e=>e.due&&dayDiff(e.due)<0).length,dw=a.filter(e=>e.done&&Date.now()-(e.doneAt||0)<7*864e5).length;
    return heroBanner('Tasks',`${open.length}`,`open${td?` · <b>${td}</b> due today`:''}`,[['Due today',td],['Overdue',late],['Done · 7d',dw]],'',heroAct('task','New task'))}
  if(k==='meeting'){const a=of('meeting'),occ=a.map(e=>[e,nextOcc(e)]).filter(x=>x[1]&&dayDiff(x[1])>=0).sort((x,y)=>(x[1]+(x[0].time||'')).localeCompare(y[1]+(y[0].time||'')));
    const td=occ.filter(x=>x[1]===today()).length,wk=occ.filter(x=>dayDiff(x[1])<=7).length,nx=occ[0];
    return heroBanner('Meetings',`${wk}`,nx?`this week · next <b>${esc(nx[0].title)}</b>, ${esc(dayDiff(nx[1])===0?'today':dayDiff(nx[1])===1?'tomorrow':wdOf(nx[1]))}${nx[0].time?` ${esc(fmtT(nx[0].time))}`:''}`:'this week · nothing scheduled',[['Today',td],['Next 7 days',wk],['Recurring',a.filter(e=>e.repeat&&e.repeat!=='none'&&e.repeat!=='').length]],'',heroAct('meeting','New meeting'))}
  if(k==='project'){const a=of('project'),act=a.filter(e=>(e.status||'Active')==='Active'),steps=a.reduce((s,p)=>s+(p.steps||[]).filter(x=>!x.done).length,0);
    return heroBanner('Projects',`${act.length}`,`active${steps?` · <b>${steps}</b> open step${steps===1?'':'s'}`:''}`,[['Planning',a.filter(e=>e.status==='Planning').length],['Paused',a.filter(e=>e.status==='Paused').length],['Done',a.filter(e=>e.status==='Done').length]],'',heroAct('project','New project'))}
  return null}
function mindHero(k){
  const wk=e=>Date.now()-(e.created||0)<7*864e5,fs=of('folder').length;
  if(k==='idea'){const a=of('idea');return heroBanner('Ideas',`${a.length}`,`saved${fs?` across <b>${fs}</b> folder${fs===1?'':'s'}`:''}`,[['This week',a.filter(wk).length],['Tagged',a.filter(e=>e.tag).length],['Folders',fs]],'',heroAct('idea','New idea'))}
  if(k==='note'){const a=of('note'),last=a.reduce((m,e)=>Math.max(m,e.u||e.created||0),0);return heroBanner('Notes',`${a.length}`,last?`notes · last written <b>${esc(ago(last))}</b>`:'notes',[['This week',a.filter(wk).length],['In folders',a.filter(e=>e.folder).length]],'',heroAct('note','New note'))}
  if(k==='reminder'){const a=of('reminder'),open=a.filter(e=>!e.done),td=open.filter(e=>e.due&&dayDiff(e.due)===0).length,late=open.filter(e=>e.due&&dayDiff(e.due)<0).length;
    return heroBanner('Reminders',`${open.length}`,`open${td?` · <b>${td}</b> due today`:''}`,[['Due today',td],['Overdue',late],['Done',a.length-open.length]],'',heroAct('reminder','New reminder'))}
  if(k!=='scrap')return null;
  const a=of('scrap');return heroBanner('Scrap',`${a.length}`,'quick bits to sort later',[['This week',a.filter(wk).length]],'',heroAct('scrap','Jot something'))}
const HERO_RE=/<section class="hero[^"]*"[^>]*>[\s\S]*?<\/section>/;
const _vw3=viewWork;viewWork=function(){const k=state.sub.work;HERO_T='h-'+k;try{let h=_vw3();const n=workHero(k);if(n)h=h.replace(HERO_RE,n);return h}finally{HERO_T=''}};
const _vm3=viewMind;viewMind=function(){const k=state.sub.mind;HERO_T='h-'+k;try{let h=_vm3();const n=mindHero(k);if(n)h=h.replace(HERO_RE,n);return h}finally{HERO_T=''}};
const _vt3=viewToday;viewToday=function(){HERO_T='h-today';try{return _vt3()}finally{HERO_T=''}};
const _vp3=viewPlan;viewPlan=function(){HERO_T='h-today';try{return _vp3()}finally{HERO_T=''}};

/* weight: "195 lb" stays together, the date goes underneath */
const _vh3=viewHealth;viewHealth=function(){let h=_vh3();if(state.sub.health==='weight')h=h.replace(/<div class="big num">([^<]*)<\/div>\s*<div class="lead">lb on ([^<]*)<\/div>/,'<div class="big num">$1<small class="bu">lb</small></div><div class="lead">$2</div>');return h};

/* Activity: match what the Fitbit app shows (calories burned, latest heart rate), and say which heart rate is which */
const _av3=activityView;activityView=function(){let h=_av3();if(!syncOn()||!SYNC.healthOn)return h;
  const d=hday(today())||{},hr=HC.hr&&Date.now()-HC.hr.t<3*36e5?HC.hr:null;
  const extra=[['Burned',d.burnKcal?`${fmtN(d.burnKcal)}`:'—'],['Heart rate',hr&&num(hr.bpm)?`${Math.round(num(hr.bpm))}`:'—']];
  h=h.replace(/(<div class="hero-stats">)/,`$1${extra.map(([l,v])=>`<div><div class="cap">${l}</div><b class="num">${v}</b></div>`).join('')}`);
  h=h.replace(/(<div class="hstat)/,`<p class="small" style="margin:10px 2px 4px">Heart rate is your latest reading${hr?` (${esc(new Date(hr.t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}))})`:''}, like the Fitbit app’s home screen. Resting HR is your overnight baseline, so it’s lower.</p>$1`);
  return h};

/* ---------- keep the section chips where you left them; greeting always fits on one line ---------- */
function fitHello(){const h=$('#top .hello h1');if(!h)return;h.style.fontSize='';
  const parts=[h.querySelector('.hl1'),h.querySelector('em')].filter(Boolean);const avail=h.clientWidth;if(!avail)return;
  const w=parts.length?Math.max(...parts.map(p=>p.getBoundingClientRect().width)):h.scrollWidth;
  if(w>avail){const fs=parseFloat(getComputedStyle(h).fontSize);h.style.fontSize=Math.max(15,fs*avail/w*.97).toFixed(1)+'px'}}
const _render3=render;render=function(a,f,d){
  const c=document.querySelector('#view .chips[role=tablist]'),sl=c?c.scrollLeft:null,tab=state.tab;
  _render3(a,f,d);
  const n=document.querySelector('#view .chips[role=tablist]');
  if(n){if(sl!=null&&tab===state.tab)n.scrollLeft=sl;const on=n.querySelector('.chip.on');
    if(on){const l=on.offsetLeft-n.offsetLeft,r=l+on.offsetWidth;if(l<n.scrollLeft+8||r>n.scrollLeft+n.clientWidth-8)n.scrollTo({left:Math.max(0,l-(n.clientWidth-on.offsetWidth)/2),behavior:sl!=null&&tab===state.tab&&!noMotion()?'smooth':'auto'})}}
  fitHello()};
addEventListener('resize',()=>setTimeout(fitHello,120));
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitHello);

/* ---------- living foliage: soft, out-of-focus leaves at the edges, three depths like a camera shot through plants ---------- */
(function(){
  const host=document.getElementById('bgcurve');if(!host||document.getElementById('flora'))return;
  const F=document.createElement('div');F.id='flora';F.setAttribute('aria-hidden','true');
  F.innerHTML=['fx0','fx1','fx2'].map((c,i)=>`<div class="flx ${c}"><div class="fxd" style="--t:${[22,17,13][i]}s;animation-delay:-${i*4}s"><canvas></canvas></div></div>`).join('');host.after(F);
  const layers=[...F.querySelectorAll('.flx')],cvs=[...F.querySelectorAll('canvas')];
  let seed=7;const R=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};
  const light=()=>{const t=document.documentElement.dataset.theme;return t==='light'||(t!=='dark'&&matchMedia('(prefers-color-scheme: light)').matches)};
  /* one leaf, drawn from its stem (0,0) along +x: shaded body, glossy highlight, midrib and side veins */
  function leaf(x,len,wid,bend,c1,c2,hi){
    x.beginPath();x.moveTo(0,0);
    x.bezierCurveTo(len*.28,-wid*1.05,len*.72,-wid*.85+bend*.3,len,bend);
    x.bezierCurveTo(len*.72,wid*.85+bend*.3,len*.28,wid*1.05,0,0);x.closePath();
    const g=x.createLinearGradient(0,-wid,len*.4,wid);g.addColorStop(0,c2);g.addColorStop(1,c1);x.fillStyle=g;x.fill();
    x.save();x.clip();const h=x.createLinearGradient(0,-wid,0,wid*.2);h.addColorStop(0,hi);h.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=h;x.globalAlpha*=.35;x.fillRect(0,-wid*1.1,len,wid*1.1);x.restore();
    x.strokeStyle=hi;x.globalAlpha*=.55;x.lineWidth=Math.max(1,wid*.06);x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(len*.5,bend*.35,len*.97,bend*.95);x.stroke();
    x.lineWidth=Math.max(.6,wid*.025);for(let i=1;i<8;i++){const t=i/8,px=len*t,py=bend*t*t;x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px+len*.06,py-wid*.5*(1-t),px+len*.12,py-wid*.8*(1-t*.8));x.moveTo(px,py);x.quadraticCurveTo(px+len*.06,py+wid*.5*(1-t),px+len*.12,py+wid*.8*(1-t*.8));x.stroke()}
  }
  /* a palm-like frond: arching stem with leaflets on both sides */
  function frond(x,len,c1,c2,hi){x.strokeStyle=c1;x.lineWidth=3;x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(len*.5,-len*.12,len,len*.05);x.stroke();
    for(let i=2;i<20;i++){const t=i/20,px=len*t,py=-len*.12*4*t*(1-t)*.9+len*.05*t*t,ln=len*.34*(1-t*.65),a=.95-t*.4;
      for(const sgn of[-1,1]){x.save();x.translate(px,py);x.rotate(sgn*a);leaf(x,ln,ln*.13,sgn*ln*.06,c1,c2,hi);x.restore()}}}
  function paint(){
    const W=Math.round(innerWidth*1.12),H=Math.round(innerHeight*1.12),L=light();seed=7;
    const pal=L?{c1:'#5E8C6A',c2:'#9BC4A2',hi:'rgba(255,255,255,.9)',glow:'rgba(160,210,170,.35)'}:{c1:'#0C2618',c2:'#2F6A47',hi:'rgba(190,240,200,.85)',glow:'rgba(70,150,110,.28)'};
    cvs.forEach((cv,li)=>{const k=li===2?1:.5;cv.width=Math.round(W*k);cv.height=Math.round(H*k);const x=cv.getContext('2d');if(!x)return;x.setTransform(k,0,0,k,0,0);x.clearRect(0,0,W,H);
      if(li===0){const g=x.createRadialGradient(W*.82,H*.18,0,W*.82,H*.18,W*.7);g.addColorStop(0,pal.glow);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,W,H);
        const g2=x.createRadialGradient(W*.1,H*.92,0,W*.1,H*.92,W*.6);g2.addColorStop(0,pal.glow);g2.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g2;x.fillRect(0,0,W,H)}
      /* leaves come in from the edges and corners, never across the middle of the page */
      const spots=li===0?[[0,.15,.2],[1,.05,2.6],[1,.55,3.3],[0,.7,-.3],[0,1,-.7],[1,.95,3.8],[.5,1.02,-1.6],[.2,0,.9]]
        :li===1?[[1,.02,2.4],[0,.88,-.5],[1,.78,3.6],[0,.35,.15]]:[[1,1.02,3.9],[0,1.04,-.9],[1.02,.3,3.0]];
      spots.forEach(([fx,fy,ang],i)=>{x.save();x.translate(fx*W,fy*H);x.rotate(ang+(R()-.5)*.3);
        const base=Math.min(W,H)*(li===0?.55:li===1?.42:.36)*(.8+R()*.4);x.globalAlpha=li===2?.95:.9;
        if(li===1&&i%2===0)frond(x,base*1.3,pal.c1,pal.c2,pal.hi);
        else{const n=li===2?2:3;for(let j=0;j<n;j++){x.save();x.rotate((j-(n-1)/2)*.45+(R()-.5)*.2);leaf(x,base*(1-j*.12),base*(.17+R()*.08),(R()-.5)*base*.2,pal.c1,pal.c2,pal.hi);x.restore()}}
        x.restore()})});
  }
  paint();let pw=innerWidth,ph=innerHeight,rt;
  addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(Math.abs(innerWidth-pw)>40||Math.abs(innerHeight-ph)>160){pw=innerWidth;ph=innerHeight;paint()}},300)});
  try{matchMedia('(prefers-color-scheme: light)').addEventListener('change',paint)}catch(e){}
  new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  /* the leaves come into focus as the home screen appears after the startup animation */
  afterSplash(()=>requestAnimationFrame(()=>F.classList.add('in')));
  /* depth while scrolling: near leaves move more than far ones */
  let raf=0;SC.addEventListener('scroll',()=>{if(raf||noMotion())return;raf=requestAnimationFrame(()=>{raf=0;const y=Math.min(SC.scrollTop,2000);layers.forEach((l,i)=>l.style.transform=`translate3d(0,${(-y*[.015,.035,.07][i]).toFixed(1)}px,0)`)})},{passive:true});
})();

/* ---------- scrolling: a comet with a glowing tail runs along the curve and throws off sparks and tiny leaves ---------- */
(function(){
  const host=document.getElementById('bgcurve');if(!host)return;
  const cv=document.createElement('canvas');cv.id='bgFx';host.appendChild(cv);const x=cv.getContext('2d');if(!x)return;
  let W=0,H=0,dpr=1;function size(){W=host.clientWidth;H=host.clientHeight;dpr=Math.min(1.5,devicePixelRatio||1);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.width=W+'px';cv.style.height=H+'px';x.setTransform(dpr,0,0,dpr,0,0)}
  size();addEventListener('resize',()=>setTimeout(size,200));
  const pt=u=>{const seg=u<.5?[[82,-4],[18,14],[104,34],[50,52]]:[[50,52],[-4,70],[-2,80],[64,104]],v=u<.5?u*2:(u-.5)*2,m=1-v;
    const b=i=>m*m*m*seg[0][i]+3*m*m*v*seg[1][i]+3*m*v*v*seg[2][i]+v*v*v*seg[3][i];return[b(0)/100*W,b(1)/100*H]};
  const cs=()=>{const s=getComputedStyle(document.documentElement);return[s.getPropertyValue('--accent').trim()||'#F06D44',s.getPropertyValue('--sage-soft').trim()||'#557262']};
  let energy=0,prog=0,shown=0,lastY=0,last=0,raf=0,P=[];const COLS=['#F06D44','#FFB27A','#9CC49A','#C8EE9C'];
  function frame(){
    energy*=.93;shown+=(prog-shown)*.18;x.clearRect(0,0,W,H);
    const[acc]=cs(),e=Math.min(1,energy);
    if(e>.01){
      const tail=.05+e*.12,N=26;x.lineCap='round';
      for(let i=0;i<N;i++){const u0=Math.max(0,shown-tail*(1-i/N)),u1=Math.max(0,shown-tail*(1-(i+1)/N));const[a,b]=pt(Math.min(1,u0)),[c,d]=pt(Math.min(1,u1));
        const t=i/N;x.strokeStyle=t<.5?`rgba(157,196,154,${(e*t*.9).toFixed(3)})`:acc;x.globalAlpha=t<.5?1:e*t;x.lineWidth=1+t*5*e;x.shadowColor=acc;x.shadowBlur=14*t;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()}
      x.globalAlpha=1;const[hx,hy]=pt(Math.min(1,shown));const g=x.createRadialGradient(hx,hy,0,hx,hy,26+30*e);g.addColorStop(0,`rgba(255,226,190,${(.9*e).toFixed(3)})`);g.addColorStop(.3,`rgba(240,109,68,${(.45*e).toFixed(3)})`);g.addColorStop(1,'rgba(240,109,68,0)');
      x.shadowBlur=0;x.fillStyle=g;x.beginPath();x.arc(hx,hy,26+30*e,0,7);x.fill();
      if(P.length<140)for(let k=0;k<Math.round(e*3);k++)P.push({x:hx,y:hy,vx:(Math.random()-.5)*2.4,vy:(Math.random()-.6)*2.4,l:1,d:.012+Math.random()*.02,c:COLS[(Math.random()*COLS.length)|0],leaf:Math.random()<.18,r:Math.random()*6.3})}
    x.shadowBlur=0;
    for(const p of P){p.x+=p.vx;p.y+=p.vy;p.vy+=.025;p.vx*=.985;p.l-=p.d;p.r+=.06;if(p.l<=0)continue;x.globalAlpha=Math.max(0,p.l)*.9;x.fillStyle=p.c;
      if(p.leaf){x.save();x.translate(p.x,p.y);x.rotate(p.r);x.beginPath();x.ellipse(0,0,2.2,4.5,0,0,7);x.fill();x.restore()}else{x.beginPath();x.arc(p.x,p.y,1+p.l*1.6,0,7);x.fill()}}
    x.globalAlpha=1;P=P.filter(p=>p.l>0);
    if(energy>.01||P.length)raf=requestAnimationFrame(frame);else{raf=0;x.clearRect(0,0,W,H)}
  }
  SC.addEventListener('scroll',()=>{if(noMotion())return;const y=SC.scrollTop,now=performance.now(),dt=Math.max(16,now-last),v=Math.abs(y-lastY)/dt;last=now;lastY=y;
    const max=Math.max(1,SC.scrollHeight-SC.clientHeight);prog=Math.min(1,y/max);energy=Math.min(1.2,energy+v*.3);if(!raf)raf=requestAnimationFrame(frame)},{passive:true});
})();

/* ---------- focus timer on the lock screen / Dynamic Island / Mac & iPad media controls ----------
   iOS only lets real apps show Live Activities. A web app can show a "Now playing" card instead:
   Life plays an inaudible loop while a session runs and fills the card with the phase and time left;
   the progress bar there counts down by itself. Play/pause on the lock screen pauses the timer. */
const FM={a:null,on:false,key:'',art:null};
/* artwork with the minutes left drawn on it: the lock screen and the expanded Dynamic Island show artwork, so the time shows there too */
function fmArt(txt,col){try{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,512,512);g.addColorStop(0,'#2B3A2F');g.addColorStop(1,'#131311');x.fillStyle=g;x.fillRect(0,0,512,512);
  x.strokeStyle=col;x.lineWidth=26;x.lineCap='round';x.beginPath();x.arc(256,256,200,-Math.PI/2,Math.PI*1.5);x.globalAlpha=.25;x.stroke();x.globalAlpha=1;
  x.fillStyle='#F2EDE3';x.font='800 '+(txt.length>4?150:190)+'px Geist, system-ui, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,256,262);
  return c.toDataURL('image/png')}catch(e){return null}}
function silentWav(){const sr=8000,n=sr*2,b=new ArrayBuffer(44+n),v=new DataView(b),w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
  w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);
  for(let i=0;i<n;i++)v.setUint8(44+i,128);return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))}
function fmToggle(){const f=FOCUS();if(!f||f.phase==='ready')return;if(f.paused!=null){f.pStart=Date.now()-(phaseLen(f,f.phase)*6e4-f.paused);f.paused=null}else f.paused=focusLeft();save();pushSchedule(true);paintFocus();fmSync(true)}
function fmStart(){
  if(!('mediaSession' in navigator)||FM.on)return;
  try{if(!FM.a){FM.a=new Audio(silentWav());FM.a.loop=true;FM.a.setAttribute('playsinline','')}
    if(!fmJarvisTalking()){const p=FM.a.play();if(p&&p.catch)p.catch(()=>{FM.on=false})}FM.on=true;
    fmHandlers();
    setTimeout(()=>fmSync(true),80)}catch(e){}}
/* lock-screen play/pause/next belong to the focus timer, except while JARVIS is talking (see fmYield) */
function fmHandlers(){try{const ms=navigator.mediaSession;
  ms.setActionHandler('play',()=>{fmToggle()});ms.setActionHandler('pause',()=>{fmToggle()});
  try{ms.setActionHandler('nexttrack',()=>{skipPhase();fmSync(true)})}catch(e){}
  try{ms.setActionHandler('stop',()=>{openFocusRun()})}catch(e){}}catch(e){}}
/* JARVIS's voice (ui4 JA) and this silent loop share one iOS audio session. While JARVIS speaks, the loop must not
   restart (that would cut the voice off at the minute mark) and the lock-screen buttons control the voice instead. */
function fmJarvisTalking(){try{return!!(FM.yield||(typeof JH!=='undefined'&&JH.playing))}catch(e){return!!FM.yield}}
function fmYield(on,audio){FM.yield=!!on;if(!('mediaSession' in navigator))return;
  try{const ms=navigator.mediaSession;
    if(on){ms.setActionHandler('play',()=>{try{audio&&audio.play()}catch(e){}});ms.setActionHandler('pause',()=>{try{audio&&audio.pause()}catch(e){}});
      try{ms.setActionHandler('nexttrack',null)}catch(e){}try{ms.setActionHandler('stop',()=>{try{audio&&audio.pause()}catch(e){}})}catch(e){}
      try{ms.metadata=new MediaMetadata({title:'JARVIS',artist:'Life',artwork:[{src:'icon-512.png',sizes:'512x512',type:'image/png'}]});ms.playbackState='playing'}catch(e){}}
    else if(FM.on){fmHandlers();fmSync(true)}
    else{try{ms.metadata=null;ms.playbackState='none'}catch(e){}}}catch(e){}}
function fmStop(){FM.on=false;FM.key='';try{FM.a&&FM.a.pause()}catch(e){}try{navigator.mediaSession.metadata=null;navigator.mediaSession.playbackState='none'}catch(e){}}
function fmSync(force){
  if(!FM.on)return;const f=FOCUS();if(!f){fmStop();return}if(fmJarvisTalking())return;
  const ph=f.phase==='ready'?'ready':f.phase,len=phaseLen(f,ph==='ready'?f.nextPhase:ph)*60,left=Math.ceil(focusLeft()/1000),mm=Math.floor(left/60);
  const title=ph==='ready'?`Ready · ${PHASE[f.nextPhase][0]} next`:`${PHASE[ph][0]} · ${mm}:${pad(left%60)} left${f.paused!=null?' · paused':''}`;
  const key=`${ph}|${f.paused!=null}|${f.round}|${mm}`;if(!force&&key===FM.key)return;FM.key=key;
  try{const ms=navigator.mediaSession;
    const art=fmArt(ph==='ready'?'▶':`${mm}′`,PHASE[ph][1]);
    ms.metadata=new MediaMetadata({title,artist:f.label||'Focus',album:f.mode==='single'?'Life · Focus timer':`Life · Pomodoro round ${((f.round-1)%f.cfg.rounds)+1}/${f.cfg.rounds}`,artwork:[...(art?[{src:art,sizes:'512x512',type:'image/png'}]:[]),{src:'icon-512.png',sizes:'512x512',type:'image/png'}]});
    if(ph!=='ready'&&len>0&&ms.setPositionState)ms.setPositionState({duration:len,position:Math.max(0,Math.min(len,len-left)),playbackRate:1});
    const paused=f.paused!=null||ph==='ready';ms.playbackState=paused?'paused':'playing';
    if(paused){FM.a.pause()}else if(FM.a.paused){FM.a.play().catch(()=>{})}}catch(e){}}
/* any tap on a focus control is a real user gesture, which is what lets the card appear */
window.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#fcGo,#fcNext,#fcPause,#fcPill,#fcOpen,[data-focus]'))fmStart()},true);
setInterval(()=>{if(FOCUS()){if(FM.on)fmSync(false)}else if(FM.on)fmStop()},1000);

/* no sounds from Life for now; turning "Tick sound" on in Look & feel brings it back */
const _tick3=tick;tick=function(){if(lsGet('ishiros.snd')==='1')_tick3()};
document.addEventListener('click',e=>{const b=e.target.closest('[data-snd]');if(b)lsSet('ishiros.snd',b.dataset.snd)},true);

/* Lucide icons (ISC licence, lucide.dev) — one consistent outline set for the whole app */
Object.assign(P,{"activity":"<path d=\"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2\"/>","arrow":"<path d=\"M12 5v14\"/><path d=\"m19 12-7 7-7-7\"/>","bell":"<path d=\"M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9\"/><path d=\"M10.3 21a1.94 1.94 0 0 0 3.4 0\"/>","block":"<rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/><path d=\"M16 2v4\"/><path d=\"M3 10h18\"/><path d=\"M8 2v4\"/><path d=\"M17 14h-6\"/><path d=\"M13 18H7\"/><path d=\"M7 14h.01\"/><path d=\"M17 18h.01\"/>","bolt":"<path d=\"M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z\"/>","book":"<path d=\"M12 7v14\"/><path d=\"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z\"/>","brief":"<path d=\"M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16\"/><rect width=\"20\" height=\"14\" x=\"2\" y=\"6\" rx=\"2\"/>","cal":"<path d=\"M8 2v4\"/><path d=\"M16 2v4\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/><path d=\"M3 10h18\"/>","calc":"<rect width=\"16\" height=\"20\" x=\"4\" y=\"2\" rx=\"2\"/><line x1=\"8\" x2=\"16\" y1=\"6\" y2=\"6\"/><line x1=\"16\" x2=\"16\" y1=\"14\" y2=\"18\"/><path d=\"M16 10h.01\"/><path d=\"M12 10h.01\"/><path d=\"M8 10h.01\"/><path d=\"M12 14h.01\"/><path d=\"M8 14h.01\"/><path d=\"M12 18h.01\"/><path d=\"M8 18h.01\"/>","camera":"<path d=\"M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z\"/><circle cx=\"12\" cy=\"13\" r=\"3\"/>","cards":"<path d=\"m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z\"/><path d=\"m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65\"/><path d=\"m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65\"/>","chart":"<path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/><path d=\"M18 17V9\"/><path d=\"M13 17V5\"/><path d=\"M8 17v-3\"/>","check":"<path d=\"M20 6 9 17l-5-5\"/>","chev":"<path d=\"m6 9 6 6 6-6\"/>","class":"<path d=\"M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z\"/><path d=\"M22 10v6\"/><path d=\"M6 12.5V16a6 3 0 0 0 12 0v-3.5\"/>","close":"<path d=\"M18 6 6 18\"/><path d=\"m6 6 12 12\"/>","cloud":"<path d=\"M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z\"/>","code":"<polyline points=\"16 18 22 12 16 6\"/><polyline points=\"8 6 2 12 8 18\"/>","coffee":"<path d=\"M10 2v2\"/><path d=\"M14 2v2\"/><path d=\"M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1\"/><path d=\"M6 2v2\"/>","copy":"<rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\"/><path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\"/>","cpu":"<rect width=\"16\" height=\"16\" x=\"4\" y=\"4\" rx=\"2\"/><rect width=\"6\" height=\"6\" x=\"9\" y=\"9\" rx=\"1\"/><path d=\"M15 2v2\"/><path d=\"M15 20v2\"/><path d=\"M2 15h2\"/><path d=\"M2 9h2\"/><path d=\"M20 15h2\"/><path d=\"M20 9h2\"/><path d=\"M9 2v2\"/><path d=\"M9 20v2\"/>","edit":"<path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\"/><path d=\"m15 5 4 4\"/>","expense":"<path d=\"M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1\"/><path d=\"M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4\"/>","ext":"<path d=\"M8 2v4\"/><path d=\"M16 2v4\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/><path d=\"M3 10h18\"/><path d=\"M8 14h.01\"/><path d=\"M12 14h.01\"/><path d=\"M16 14h.01\"/><path d=\"M8 18h.01\"/><path d=\"M12 18h.01\"/><path d=\"M16 18h.01\"/>","flame":"<path d=\"M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z\"/>","flask":"<path d=\"M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2\"/><path d=\"M8.5 2h7\"/><path d=\"M7 16h10\"/>","focus":"<line x1=\"10\" x2=\"14\" y1=\"2\" y2=\"2\"/><line x1=\"12\" x2=\"15\" y1=\"14\" y2=\"11\"/><circle cx=\"12\" cy=\"14\" r=\"8\"/>","folder":"<path d=\"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z\"/>","food":"<path d=\"M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2\"/><path d=\"M7 2v20\"/><path d=\"M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7\"/>","game":"<line x1=\"6\" x2=\"10\" y1=\"11\" y2=\"11\"/><line x1=\"8\" x2=\"8\" y1=\"9\" y2=\"13\"/><line x1=\"15\" x2=\"15.01\" y1=\"12\" y2=\"12\"/><line x1=\"18\" x2=\"18.01\" y1=\"10\" y2=\"10\"/><path d=\"M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z\"/>","gear":"<path d=\"M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>","globe":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\"/><path d=\"M2 12h20\"/>","grades":"<path d=\"M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z\"/><path d=\"M22 10v6\"/><path d=\"M6 12.5V16a6 3 0 0 0 12 0v-3.5\"/>","health":"<path d=\"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z\"/>","heart":"<path d=\"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z\"/>","heartp":"<path d=\"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z\"/><path d=\"M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27\"/>","idea":"<path d=\"M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5\"/><path d=\"M9 18h6\"/><path d=\"M10 22h4\"/>","injury":"<path d=\"M10 10.01h.01\"/><path d=\"M10 14.01h.01\"/><path d=\"M14 10.01h.01\"/><path d=\"M14 14.01h.01\"/><path d=\"M18 6v11.5\"/><path d=\"M6 6v12\"/><rect x=\"2\" y=\"6\" width=\"20\" height=\"12\" rx=\"2\"/>","job":"<path d=\"M12 12h.01\"/><path d=\"M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2\"/><path d=\"M22 13a18.15 18.15 0 0 1-20 0\"/><rect width=\"20\" height=\"14\" x=\"2\" y=\"6\" rx=\"2\"/>","leaf":"<path d=\"M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z\"/><path d=\"M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12\"/>","link":"<path d=\"M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71\"/><path d=\"M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71\"/>","list":"<path d=\"M3 12h.01\"/><path d=\"M3 18h.01\"/><path d=\"M3 6h.01\"/><path d=\"M8 12h13\"/><path d=\"M8 18h13\"/><path d=\"M8 6h13\"/>","mail":"<rect width=\"20\" height=\"16\" x=\"2\" y=\"4\" rx=\"2\"/><path d=\"m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7\"/>","meeting":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"/>","mind":"<path d=\"M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5\"/><path d=\"M9 18h6\"/><path d=\"M10 22h4\"/>","money":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8\"/><path d=\"M12 18V6\"/>","moon":"<path d=\"M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z\"/>","music":"<path d=\"M9 18V5l12-2v13\"/><circle cx=\"6\" cy=\"18\" r=\"3\"/><circle cx=\"18\" cy=\"16\" r=\"3\"/>","note":"<path d=\"M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4\"/><path d=\"M2 6h4\"/><path d=\"M2 10h4\"/><path d=\"M2 14h4\"/><path d=\"M2 18h4\"/><path d=\"M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z\"/>","pause":"<rect x=\"14\" y=\"4\" width=\"4\" height=\"16\" rx=\"1\"/><rect x=\"6\" y=\"4\" width=\"4\" height=\"16\" rx=\"1\"/>","pen":"<path d=\"M12 20h9\"/><path d=\"M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z\"/>","person":"<circle cx=\"12\" cy=\"8\" r=\"5\"/><path d=\"M20 21a8 8 0 0 0-16 0\"/>","plan":"<path d=\"M8 2v4\"/><path d=\"M16 2v4\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/><path d=\"M3 10h18\"/><path d=\"M8 14h.01\"/><path d=\"M12 14h.01\"/><path d=\"M16 14h.01\"/><path d=\"M8 18h.01\"/><path d=\"M12 18h.01\"/><path d=\"M16 18h.01\"/>","plane":"<path d=\"M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z\"/>","play":"<polygon points=\"6 3 20 12 6 21 6 3\"/>","plus":"<path d=\"M5 12h14\"/><path d=\"M12 5v14\"/>","project":"<path d=\"M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z\"/><path d=\"M8 10v4\"/><path d=\"M12 10v2\"/><path d=\"M16 10v6\"/>","reminder":"<path d=\"M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9\"/><path d=\"M10.3 21a1.94 1.94 0 0 0 3.4 0\"/>","restore":"<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"/><path d=\"M3 3v5h5\"/>","review":"<path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/><path d=\"m19 9-5 5-4-4-3 3\"/>","rocket":"<path d=\"M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z\"/><path d=\"m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z\"/><path d=\"M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0\"/><path d=\"M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5\"/>","scan":"<path d=\"M3 7V5a2 2 0 0 1 2-2h2\"/><path d=\"M17 3h2a2 2 0 0 1 2 2v2\"/><path d=\"M21 17v2a2 2 0 0 1-2 2h-2\"/><path d=\"M7 21H5a2 2 0 0 1-2-2v-2\"/><path d=\"M8 7v10\"/><path d=\"M12 7v10\"/><path d=\"M17 7v10\"/>","scrap":"<path d=\"M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8Z\"/><path d=\"M15 3v4a2 2 0 0 0 2 2h4\"/>","search":"<circle cx=\"11\" cy=\"11\" r=\"8\"/><path d=\"m21 21-4.3-4.3\"/>","search2":"<circle cx=\"11\" cy=\"11\" r=\"8\"/><path d=\"m21 21-4.3-4.3\"/>","spark":"<path d=\"M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z\"/><path d=\"M20 3v4\"/><path d=\"M22 5h-4\"/><path d=\"M4 17v2\"/><path d=\"M5 18H3\"/>","star":"<path d=\"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z\"/>","target":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><circle cx=\"12\" cy=\"12\" r=\"6\"/><circle cx=\"12\" cy=\"12\" r=\"2\"/>","task":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m9 12 2 2 4-4\"/>","today":"<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2\"/><path d=\"M12 20v2\"/><path d=\"m4.93 4.93 1.41 1.41\"/><path d=\"m17.66 17.66 1.41 1.41\"/><path d=\"M2 12h2\"/><path d=\"M20 12h2\"/><path d=\"m6.34 17.66-1.41 1.41\"/><path d=\"m19.07 4.93-1.41 1.41\"/>","trash":"<path d=\"M3 6h18\"/><path d=\"M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6\"/><path d=\"M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2\"/><line x1=\"10\" x2=\"10\" y1=\"11\" y2=\"17\"/><line x1=\"14\" x2=\"14\" y1=\"11\" y2=\"17\"/>","trip":"<path d=\"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z\"/><path d=\"M15 5.764v15\"/><path d=\"M9 3.236v15\"/>","undo":"<path d=\"M9 14 4 9l5-5\"/><path d=\"M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11\"/>","users":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"/>","weight":"<path d=\"m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z\"/><path d=\"m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z\"/><path d=\"M7 21h10\"/><path d=\"M12 3v18\"/><path d=\"M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2\"/>","work":"<path d=\"M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16\"/><rect width=\"20\" height=\"14\" x=\"2\" y=\"6\" rx=\"2\"/>","workout":"<path d=\"M14.4 14.4 9.6 9.6\"/><path d=\"M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829z\"/><path d=\"m21.5 21.5-1.4-1.4\"/><path d=\"M3.9 3.9 2.5 2.5\"/><path d=\"M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z\"/>","wrench":"<path d=\"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z\"/>","bus":"<path d=\"M8 6v6\"/><path d=\"M15 6v6\"/><path d=\"M2 12h19.6\"/><path d=\"M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3\"/><circle cx=\"7\" cy=\"18\" r=\"2\"/><path d=\"M9 18h5\"/><circle cx=\"16\" cy=\"18\" r=\"2\"/>","wind":"<path d=\"M12.8 19.6A2 2 0 1 0 14 16H2\"/><path d=\"M17.5 8a2.5 2.5 0 1 1 2 4H2\"/><path d=\"M9.8 4.4A2 2 0 1 1 11 8H2\"/>","phone":"<rect width=\"14\" height=\"20\" x=\"5\" y=\"2\" rx=\"2\" ry=\"2\"/><path d=\"M12 18h.01\"/>","video":"<path d=\"M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z\"/><path d=\"m6.2 5.3 3.1 3.9\"/><path d=\"m12.4 3.4 3.1 4\"/><path d=\"M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z\"/>","terminal":"<polyline points=\"4 17 10 11 4 5\"/><line x1=\"12\" x2=\"20\" y1=\"19\" y2=\"19\"/>","lock":"<circle cx=\"12\" cy=\"16\" r=\"1\"/><rect x=\"3\" y=\"10\" width=\"18\" height=\"12\" rx=\"2\"/><path d=\"M7 10V7a5 5 0 0 1 10 0v3\"/>","shield":"<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\"/><path d=\"m9 12 2 2 4-4\"/>","image":"<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" ry=\"2\"/><circle cx=\"9\" cy=\"9\" r=\"2\"/><path d=\"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21\"/>","sparkles":"<path d=\"M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z\"/><path d=\"M20 3v4\"/><path d=\"M22 5h-4\"/><path d=\"M4 17v2\"/><path d=\"M5 18H3\"/>","gauge":"<path d=\"m12 14 4-4\"/><path d=\"M3.34 19a10 10 0 1 1 17.32 0\"/>","footprints":"<path d=\"M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z\"/><path d=\"M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z\"/><path d=\"M16 17h4\"/><path d=\"M4 13h4\"/>","bed":"<path d=\"M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8\"/><path d=\"M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4\"/><path d=\"M12 4v6\"/><path d=\"M2 18h20\"/>","send":"<path d=\"M3.714 3.048a.498.498 0 0 0-.683.627l2.843 7.627a2 2 0 0 1 0 1.396l-2.842 7.627a.498.498 0 0 0 .682.627l18-8.5a.5.5 0 0 0 0-.904z\"/><path d=\"M6 12h16\"/>","mic":"<path d=\"M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z\"/><path d=\"M19 10v2a7 7 0 0 1-14 0v-2\"/><line x1=\"12\" x2=\"12\" y1=\"19\" y2=\"22\"/>","bot":"<path d=\"M12 8V4H8\"/><rect width=\"16\" height=\"12\" x=\"4\" y=\"8\" rx=\"2\"/><path d=\"M2 14h2\"/><path d=\"M20 14h2\"/><path d=\"M15 13v2\"/><path d=\"M9 13v2\"/>","droplet":"<path d=\"M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z\"/>","pill":"<path d=\"m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z\"/><path d=\"m8.5 8.5 7 7\"/>","cart":"<circle cx=\"8\" cy=\"21\" r=\"1\"/><circle cx=\"19\" cy=\"21\" r=\"1\"/><path d=\"M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12\"/>","car":"<path d=\"M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2\"/><circle cx=\"7\" cy=\"17\" r=\"2\"/><path d=\"M9 17h6\"/><circle cx=\"17\" cy=\"17\" r=\"2\"/>","bag":"<path d=\"M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z\"/><path d=\"M3 6h18\"/><path d=\"M16 10a4 4 0 0 1-8 0\"/>","receipt":"<path d=\"M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z\"/><path d=\"M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8\"/><path d=\"M12 17.5v-11\"/>","party":"<path d=\"M5.8 11.3 2 22l10.7-3.79\"/><path d=\"M4 3h.01\"/><path d=\"M22 8h.01\"/><path d=\"M15 2h.01\"/><path d=\"M22 20h.01\"/><path d=\"m22 2-2.24.75a2.9 2.9 0 0 0-1.96 3.12c.1.86-.57 1.63-1.45 1.63h-.38c-.86 0-1.6.6-1.76 1.44L14 10\"/><path d=\"m22 13-.82-.33c-.86-.34-1.82.2-1.98 1.11c-.11.7-.72 1.22-1.43 1.22H17\"/><path d=\"m11 2 .33.82c.34.86-.2 1.82-1.11 1.98C9.52 4.9 9 5.52 9 6.23V7\"/><path d=\"M11 13c1.93 1.93 2.83 4.17 2 5-.83.83-3.07-.07-5-2-1.93-1.93-2.83-4.17-2-5 .83-.83 3.07.07 5 2Z\"/>","school":"<path d=\"M14 22v-4a2 2 0 1 0-4 0v4\"/><path d=\"m18 10 3.447 1.724a1 1 0 0 1 .553.894V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7.382a1 1 0 0 1 .553-.894L6 10\"/><path d=\"M18 5v17\"/><path d=\"m4 6 7.106-3.553a2 2 0 0 1 1.788 0L20 6\"/><path d=\"M6 5v17\"/><circle cx=\"12\" cy=\"9\" r=\"2\"/>","dot":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><circle cx=\"12\" cy=\"12\" r=\"1\"/>","dumbbell":"<path d=\"M14.4 14.4 9.6 9.6\"/><path d=\"M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829z\"/><path d=\"m21.5 21.5-1.4-1.4\"/><path d=\"M3.9 3.9 2.5 2.5\"/><path d=\"M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z\"/>","book2":"<path d=\"M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20\"/>","sleep":"<path d=\"M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8\"/><path d=\"M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4\"/><path d=\"M12 4v6\"/><path d=\"M2 18h20\"/>","steps":"<path d=\"M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z\"/><path d=\"M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z\"/><path d=\"M16 17h4\"/><path d=\"M4 13h4\"/>","refresh":"<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\"/><path d=\"M21 3v5h-5\"/><path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\"/><path d=\"M8 16H3v5\"/>","ext2":"<path d=\"M15 3h6v6\"/><path d=\"M10 14 21 3\"/><path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\"/>","grid":"<rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"7\" x=\"14\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"7\" x=\"14\" y=\"14\" rx=\"1\"/><rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\"/>","sun":"<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2\"/><path d=\"M12 20v2\"/><path d=\"m4.93 4.93 1.41 1.41\"/><path d=\"m17.66 17.66 1.41 1.41\"/><path d=\"M2 12h2\"/><path d=\"M20 12h2\"/><path d=\"m6.34 17.66-1.41 1.41\"/><path d=\"m19.07 4.93-1.41 1.41\"/>","sunrise":"<path d=\"M12 2v8\"/><path d=\"m4.93 10.93 1.41 1.41\"/><path d=\"M2 18h2\"/><path d=\"M20 18h2\"/><path d=\"m19.07 10.93-1.41 1.41\"/><path d=\"M22 22H2\"/><path d=\"m8 6 4-4 4 4\"/><path d=\"M16 18a4 4 0 0 0-8 0\"/>","clock":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><polyline points=\"12 6 12 12 16.5 12\"/>","zap":"<path d=\"M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z\"/>","dollar":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8\"/><path d=\"M12 18V6\"/>","check2":"<path d=\"M21.801 10A10 10 0 1 1 17 3.335\"/><path d=\"m9 11 3 3L22 4\"/>","x2":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m15 9-6 6\"/><path d=\"m9 9 6 6\"/>","pin":"<path d=\"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0\"/><circle cx=\"12\" cy=\"10\" r=\"3\"/>","heartbeat":"<path d=\"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z\"/><path d=\"M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27\"/>","sparkle":"<path d=\"M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z\"/>","apple":"<path d=\"M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06Z\"/><path d=\"M10 2c1 .5 2 2 2 5\"/>","salad":"<path d=\"M7 21h10\"/><path d=\"M12 21a9 9 0 0 0 9-9H3a9 9 0 0 0 9 9Z\"/><path d=\"M11.38 12a2.4 2.4 0 0 1-.4-4.77 2.4 2.4 0 0 1 3.2-2.77 2.4 2.4 0 0 1 3.47-.63 2.4 2.4 0 0 1 3.37 3.37 2.4 2.4 0 0 1-1.1 3.7 2.51 2.51 0 0 1 .03 1.1\"/><path d=\"m13 12 4-4\"/><path d=\"M10.9 7.25A3.99 3.99 0 0 0 4 10c0 .73.2 1.41.54 2\"/>","glass":"<path d=\"M5.116 4.104A1 1 0 0 1 6.11 3h11.78a1 1 0 0 1 .994 1.105L17.19 20.21A2 2 0 0 1 15.2 22H8.8a2 2 0 0 1-2-1.79z\"/><path d=\"M6 12a5 5 0 0 1 6 0 5 5 0 0 0 6 0\"/>","frown":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M16 16s-1.5-2-4-2-4 2-4 2\"/><line x1=\"9\" x2=\"9.01\" y1=\"9\" y2=\"9\"/><line x1=\"15\" x2=\"15.01\" y1=\"9\" y2=\"9\"/>","meh":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><line x1=\"8\" x2=\"16\" y1=\"15\" y2=\"15\"/><line x1=\"9\" x2=\"9.01\" y1=\"9\" y2=\"9\"/><line x1=\"15\" x2=\"15.01\" y1=\"9\" y2=\"9\"/>","smile":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M8 14s1.5 2 4 2 4-2 4-2\"/><line x1=\"9\" x2=\"9.01\" y1=\"9\" y2=\"9\"/><line x1=\"15\" x2=\"15.01\" y1=\"9\" y2=\"9\"/>","laugh":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M18 13a6 6 0 0 1-6 5 6 6 0 0 1-6-5h12Z\"/><line x1=\"9\" x2=\"9.01\" y1=\"9\" y2=\"9\"/><line x1=\"15\" x2=\"15.01\" y1=\"9\" y2=\"9\"/>","flower":"<path d=\"M12 5a3 3 0 1 1 3 3m-3-3a3 3 0 1 0-3 3m3-3v1M9 8a3 3 0 1 0 3 3M9 8h1m5 0a3 3 0 1 1-3 3m3-3h-1m-2 3v-1\"/><circle cx=\"12\" cy=\"8\" r=\"2\"/><path d=\"M12 10v12\"/><path d=\"M12 22c4.2 0 7-1.667 7-5-4.2 0-7 1.667-7 5Z\"/><path d=\"M12 22c-4.2 0-7-1.667-7-5 4.2 0 7 1.667 7 5Z\"/>","tv":"<rect width=\"20\" height=\"15\" x=\"2\" y=\"7\" rx=\"2\" ry=\"2\"/><polyline points=\"17 2 12 7 7 2\"/>","monitor":"<rect width=\"20\" height=\"14\" x=\"2\" y=\"3\" rx=\"2\"/><line x1=\"8\" x2=\"16\" y1=\"21\" y2=\"21\"/><line x1=\"12\" x2=\"12\" y1=\"17\" y2=\"21\"/>","smartphone":"<rect width=\"14\" height=\"20\" x=\"5\" y=\"2\" rx=\"2\" ry=\"2\"/><path d=\"M12 18h.01\"/>","hand":"<path d=\"M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2\"/><path d=\"M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2\"/><path d=\"M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8\"/><path d=\"M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15\"/>","instagram":"<rect width=\"20\" height=\"20\" x=\"2\" y=\"2\" rx=\"5\" ry=\"5\"/><path d=\"M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z\"/><line x1=\"17.5\" x2=\"17.51\" y1=\"6.5\" y2=\"6.5\"/>","youtube":"<path d=\"M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17\"/><path d=\"m10 15 5-3-5-3z\"/>","layers":"<path d=\"m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z\"/><path d=\"m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65\"/><path d=\"m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65\"/>","breathe":"<path d=\"M12.8 19.6A2 2 0 1 0 14 16H2\"/><path d=\"M17.5 8a2.5 2.5 0 1 1 2 4H2\"/><path d=\"M9.8 4.4A2 2 0 1 1 11 8H2\"/>","eye":"<path d=\"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>","shieldlock":"<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\"/><path d=\"m9 12 2 2 4-4\"/>"});


/* ===================== ui4: premium pass + new features =====================
   Design system (one radius scale, one icon pack, glass, layered depth, real photos),
   Today summary, readiness, buses, job emails, AI food photos, reels, social-media pause, JARVIS, encryption UI. */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="ui4css">
:root{--r-xl:28px;--r-l:22px;--r-m:16px;--r-s:12px;--r-xs:8px;
  --depth:0 1px 1px rgb(0 0 0 / .10),0 4px 10px rgb(0 0 0 / .10),0 18px 36px -8px rgb(0 0 0 / .22);
  --depth-hi:0 2px 2px rgb(0 0 0 / .12),0 10px 20px rgb(0 0 0 / .14),0 30px 60px -12px rgb(0 0 0 / .35)}
/* one icon pack: Lucide outline, one stroke, soft tinted tiles */
svg.i{stroke-width:1.85}
.ico{background:color-mix(in srgb,var(--c2) 26%,var(--surface));color:var(--c1);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c1) 26%,transparent);border-radius:var(--r-s)}
.ico::before{display:none}
.ico svg.i{stroke-width:2;filter:none}
.chip.on .ico{background:color-mix(in srgb,var(--c2) 40%,var(--surface))}
:root[data-theme="light"] .ico,:root:not([data-theme]) .ico{color:var(--c2)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .ico{color:var(--c1)}}
svg.ie{width:1.05em;height:1.05em;vertical-align:-.16em;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.hring svg.ie{width:22px;height:22px}.mcat span svg.ie{width:22px;height:22px}

/* glass + depth: cards float over the photo/foliage background */
.card-s{background:color-mix(in srgb,var(--surface) calc(var(--glass-tint,69) * 1%),transparent);-webkit-backdrop-filter:blur(calc(var(--glass-blur,26) * 1px)) saturate(1.5);backdrop-filter:blur(calc(var(--glass-blur,26) * 1px)) saturate(1.5);border:1px solid color-mix(in srgb,var(--ink) 9%,transparent);box-shadow:inset 0 1px 0 rgb(255 255 255 / .06),var(--depth)}
.hero{box-shadow:inset 0 1px 0 rgb(255 255 255 / .16),var(--depth-hi);border-radius:var(--r-xl)}
.ib,.chip,.banner,.fd-search{-webkit-backdrop-filter:blur(16px) saturate(1.5);backdrop-filter:blur(16px) saturate(1.5)}
.ib{border-radius:var(--r-m);background:color-mix(in srgb,var(--surface) 70%,transparent)}
.banner{background:color-mix(in srgb,var(--surface) 70%,transparent);border-radius:var(--r-l)}
.card-s:active,.tile:active{transform:scale(.985)}
.card-s,.tile{transition:transform .25s cubic-bezier(.3,1.4,.5,1)}
/* status bar: no solid band; content and photo run edge to edge, a soft fade keeps the clock readable */
body::before{background:linear-gradient(to bottom,rgb(0 0 0 / .5),rgb(0 0 0 / 0))!important;height:calc(env(safe-area-inset-top,0px) + 14px)!important;pointer-events:none}
:root[data-theme="light"] body::before{background:linear-gradient(to bottom,rgb(255 255 255 / .6),rgb(255 255 255 / 0))!important}
.top{top:calc(env(safe-area-inset-top,0px) + 4px);gap:8px}
.top .ib{width:42px;height:42px;border-radius:var(--r-m)}
/* floating header = compact glass pill: one line title, smaller controls, a blur strip behind so nothing peeks around it */
.top .hello h1,.top .av,.top .ib,.top .hello .cap{transition:font-size .3s cubic-bezier(.22,1,.36,1),width .3s,height .3s,opacity .2s,margin .3s}
.top.float{padding:7px 7px 7px 12px;border-radius:var(--r-xl);min-height:56px;
  background:linear-gradient(135deg,rgb(255 255 255 / .11),rgb(255 255 255 / .03)),color-mix(in srgb,var(--bg) 62%,transparent);
  -webkit-backdrop-filter:blur(30px) saturate(1.9);backdrop-filter:blur(30px) saturate(1.9);
  box-shadow:inset 0 1px 0 rgb(255 255 255 / .18),inset 0 0 0 1px rgb(255 255 255 / .10),0 12px 30px rgb(0 0 0 / .28)}
:root[data-theme="light"] .top.float{background:linear-gradient(135deg,rgb(255 255 255 / .55),rgb(255 255 255 / .25))}
.hello .cap,.hello h1{margin-left:0;padding-left:0;text-indent:0;text-align:left}
.top.float .hello .cap{opacity:0;height:0;margin:0;overflow:hidden}
.top.float .hello h1{font-size:21px;line-height:1.15;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.top.float .hello h1 br{display:none}
.top .avr{transition:opacity .25s}.top.float .avr{opacity:0}
.top.float .av{width:36px;height:36px;font-size:12.5px;margin:0 4px 0 2px}
.top.float .ib{width:38px;height:38px;border-radius:var(--r-s)}
.top.float::before{content:"";position:absolute;z-index:-1;left:-40px;right:-40px;top:calc(-6px - env(safe-area-inset-top,0px));bottom:-18px;
  background:linear-gradient(to bottom,rgb(0 0 0 / .35),transparent);
  -webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);pointer-events:none;
  -webkit-mask:linear-gradient(to bottom,#000 72%,transparent);mask:linear-gradient(to bottom,#000 72%,transparent)}
.ib.jvb{color:var(--accent)}

/* one radius system everywhere: sheet/hero 30 · card 22 · tile 16 · small 12 · chips round. Nothing square. */
:where(.card-s){border-radius:var(--r-l)}
.card-s.bus,.card-s.rdy,.tray.card-s,.gcard.card-s{border-radius:var(--r-l);overflow:hidden}
.wk-cols{border-radius:var(--r-m)}
.sheet{border-radius:var(--r-xl)!important}
.sheet.m-bottom{left:8px;right:8px;bottom:calc(8px + var(--gap,0px));max-width:560px;padding-bottom:calc(18px + env(safe-area-inset-bottom,0px) * .5)}
.sheet.m-bottom.tall{top:calc(8px + env(safe-area-inset-top,0px));padding-bottom:calc(10px + env(safe-area-inset-bottom,0px) * .5)}
.sheet.m-top,.sheet.m-zoom{border-radius:var(--r-xl)!important}
.nb-mcard{border-radius:var(--r-xl)!important;margin-bottom:8px}
.menu{border-radius:var(--r-l)}


/* background: deep near-black with slow orange + green light, film grain, vignette (no photos, no lines) */
#mesh{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;background:#050906}
#mesh i{position:absolute;will-change:transform}
#mesh .m1{width:140vmax;height:140vmax;left:-70vmax;top:-60vmax;border-radius:50%;background:radial-gradient(closest-side,rgb(46 125 82 / .34),rgb(31 92 62 / .12) 50%,transparent 75%);animation:mx1 40s ease-in-out infinite alternate}
#mesh .m2{width:130vmax;height:130vmax;right:-66vmax;bottom:-64vmax;border-radius:50%;background:radial-gradient(closest-side,rgb(62 120 80 / .30),rgb(20 60 40 / .12) 52%,transparent 76%);animation:mx2 46s ease-in-out infinite alternate}
#mesh .m3{width:180vmax;height:70vmax;left:-40vmax;top:22vh;transform-origin:50% 50%;transform:rotate(-28deg);
  background:linear-gradient(180deg,transparent 0%,rgb(240 109 68 / .0) 28%,rgb(240 109 68 / .13) 46%,rgb(242 166 90 / .09) 54%,transparent 76%);animation:mx3 34s ease-in-out infinite alternate}
#mesh .m4{width:70vmax;height:70vmax;right:-20vmax;top:-18vmax;border-radius:50%;background:radial-gradient(closest-side,rgb(240 109 68 / .10),transparent 70%);animation:mx1 52s ease-in-out infinite alternate-reverse}
#mesh::before{content:"";position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 40%,rgb(0 0 0 / .18) 30%,rgb(0 0 0 / .72) 100%)}
#mesh::after{content:"";position:absolute;inset:-50%;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .6 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");background-size:180px;opacity:.08;mix-blend-mode:overlay}
@keyframes mx1{to{transform:translate3d(10vmax,8vmax,0) scale(1.08)}}
@keyframes mx2{to{transform:translate3d(-9vmax,-10vmax,0) scale(1.1)}}
@keyframes mx3{from{transform:rotate(-28deg) translate3d(-6vmax,0,0)}to{transform:rotate(-22deg) translate3d(8vmax,4vmax,0)}}
:root[data-theme="light"] #mesh{background:#EEF0E6}:root[data-theme="light"] #mesh::before{opacity:.2}:root[data-theme="light"] #mesh i{opacity:.5}
@media (prefers-reduced-motion:reduce){#mesh i{animation:none}}
#bgPhoto{display:none!important}
#flora{z-index:0;opacity:.6}
#bgcurve>canvas:not(#bgFx){opacity:.6}
/* performance: nothing in the background animates on its own (every frame of motion behind glass forces all the glass to re-blur); it moves only when you scroll */
#flora .fxd,#mesh i{animation:none!important}
.rings-on .avr g{animation-iteration-count:1!important;animation-duration:2.4s!important;animation-timing-function:cubic-bezier(.22,1,.36,1)!important}
/* hero art: the section's own colour as soft light, a warm/green counter-glow, grain, and a huge faded word layered behind */
.hero .hart{position:absolute;inset:0;z-index:0;overflow:hidden;border-radius:inherit;pointer-events:none}
.hart i{position:absolute;border-radius:50%}
.hart .g1{width:110%;aspect-ratio:1;right:-48%;top:-62%;background:radial-gradient(closest-side,color-mix(in srgb,var(--hc,#F06D44) 70%,#fff 0%),transparent 72%);opacity:.55}
.hart .g2{width:90%;aspect-ratio:1;left:-40%;bottom:-70%;background:radial-gradient(closest-side,rgb(240 109 68 / .45),transparent 70%);opacity:.6}
.h-food .hart .g2,.h-expense .hart .g2,.h-trip .hart .g2{background:radial-gradient(closest-side,rgb(134 207 160 / .35),transparent 70%)}
.hart::after{content:"";position:absolute;inset:0;mix-blend-mode:normal!important;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .6 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");background-size:160px;opacity:.13;mix-blend-mode:overlay}
.hart .hw{position:absolute;right:16px;top:12px;max-width:58%;text-align:right;font:800 44px/1 var(--ui);letter-spacing:-.035em;white-space:nowrap;overflow:hidden;
  background:linear-gradient(180deg,rgb(255 255 255 / .30),rgb(255 255 255 / .06));-webkit-background-clip:text;background-clip:text;color:transparent}
@keyframes hg{to{transform:translate3d(-8%,6%,0) scale(1.12)}}
/* 3D glass stack per section: three floating plates in perspective, the section's icon embossed on top, two glowing orbs */
.hart .h3d{position:absolute;right:24px;top:84px;width:56px;height:56px;transform-style:preserve-3d;transform:perspective(520px) rotateX(55deg) rotateZ(-40deg);animation:none}
.h3d .p{position:absolute;inset:0;border-radius:var(--r-m);display:grid;place-items:center;transform-style:preserve-3d}
.h3d .p1{transform:translateZ(0);background:color-mix(in srgb,var(--hc,#F06D44) 40%,#000);box-shadow:0 26px 40px rgb(0 0 0 / .45)}
.h3d .p2{transform:translateZ(14px);background:linear-gradient(135deg,color-mix(in srgb,var(--hc,#F06D44) 70%,#fff 10%),color-mix(in srgb,var(--hc,#F06D44) 45%,#000));opacity:.85;border:1px solid rgb(255 255 255 / .2)}
.h3d .p3{transform:translateZ(30px);background:linear-gradient(135deg,rgb(255 255 255 / .42),rgb(255 255 255 / .08));border:1px solid rgb(255 255 255 / .45);box-shadow:inset 0 1px 0 rgb(255 255 255 / .6),0 0 30px color-mix(in srgb,var(--hc,#F06D44) 50%,transparent)}
.h3d .p3 svg{width:28px;height:28px;stroke:#fff;stroke-width:1.8;filter:drop-shadow(0 2px 6px rgb(0 0 0 / .35))}
.h3d .o{position:absolute;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,var(--hc,#F06D44) 45%,transparent 72%)}
.h3d .o1{width:18px;height:18px;right:-14px;top:-10px;transform:translateZ(56px)}
.h3d .o2{width:11px;height:11px;left:-12px;bottom:6px;transform:translateZ(44px);background:radial-gradient(circle at 35% 30%,#fff,#86CFA0 45%,transparent 72%)}
@keyframes h3in{from{opacity:0;translate:0 10px}to{opacity:1;translate:0 0}}
@keyframes h3o{to{margin-top:-8px}}
.hart .hw{z-index:0}
@media (prefers-reduced-motion:reduce){.hart .h3d,.h3d .o{animation:none}}
.hero.hasph .hero-art{opacity:0!important;transition:opacity .6s}
.hero.h-today .hart .g2{display:none}

/* Today summary */
.tsum{padding:20px 18px 18px}
.ts-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}
.ts-main{display:grid;grid-template-columns:126px minmax(0,1fr);gap:18px;align-items:center}
.ts-dial{position:relative;width:118px;height:118px;display:grid;place-items:center;text-align:center}
.ts-dial svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}
.ts-dial circle{fill:none;stroke-linecap:round}
.ts-dial .tk{stroke:rgb(255 255 255 / .14)}
.ts-dial .pg{transition:stroke-dashoffset 1.4s cubic-bezier(.22,1,.36,1)}
.ts-dial .ticks line{stroke:rgb(255 255 255 / .25);stroke-width:1}
.ts-dial b{font:900 38px/1 var(--dot);letter-spacing:.02em;display:block}
.ts-dial small{display:block;font:600 10.5px var(--ui);opacity:.8;margin-top:2px}
.ts-ring{position:relative;width:126px;height:126px;display:grid;place-items:center;color:inherit}
.ts-ring svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}
.ts-ring circle{fill:none;stroke-linecap:round;transition:stroke-dashoffset 1.4s cubic-bezier(.22,1,.36,1)}
.ts-c{position:relative;text-align:center}.ts-c b{display:block;font:900 30px/1 var(--dot)}.ts-c b.sm{font-size:21px}.ts-c small{display:block;font:600 10px var(--ui);opacity:.75;margin-top:3px}
.ts-leg{display:flex;flex-direction:column;gap:9px;min-width:0}
.ts-leg>button{display:grid;grid-template-columns:1fr auto;grid-template-rows:auto auto;gap:3px 8px;align-items:baseline;color:inherit;text-align:left;min-width:0}
.ts-leg .tl{display:flex!important;flex-direction:row!important;justify-content:flex-start!important;align-items:center;gap:6px;font:600 11.5px var(--ui);opacity:.85;white-space:nowrap}
.ts-leg .tl i{width:7px;height:7px;border-radius:50%}
.ts-leg .tv{white-space:nowrap}.ts-leg .tv b{font:700 14px var(--mono)}.ts-leg .tv small{font:500 11px var(--ui);opacity:.65;margin-left:3px}
.ts-leg .tb{grid-column:1/-1;height:4px;border-radius:2px;background:rgb(255 255 255 / .13);overflow:hidden}.ts-leg .tb i{display:block;height:100%;border-radius:inherit}
.ts-verdict{display:inline-flex;align-items:center;gap:6px;font:700 12px var(--ui);color:#C8EE9C;margin-top:2px}.ts-verdict svg.i{width:14px;height:14px}
.ts-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:16px}
.ts-grid>button,.ts-grid>div{background:rgb(255 255 255 / .09);border:1px solid rgb(255 255 255 / .10);border-radius:var(--r-m);padding:10px 8px;text-align:left;color:inherit;min-width:0;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.ts-grid svg.i{width:16px;height:16px;opacity:.85}
.ts-grid b{display:block;font:700 16px/1.15 var(--mono);margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ts-grid small{display:block;font:600 10.5px var(--ui);opacity:.7;white-space:nowrap}
.ts-next{display:flex;gap:8px;margin-top:10px;overflow-x:auto;scrollbar-width:none}
.ts-next::-webkit-scrollbar{display:none}
.ts-pill{display:inline-flex;align-items:center;gap:7px;flex:none;padding:8px 12px;border-radius:999px;background:rgb(0 0 0 / .22);border:1px solid rgb(255 255 255 / .12);font:600 12.5px var(--ui);color:inherit;white-space:nowrap}
.ts-pill svg.i{width:15px;height:15px}
.ts-pill b{font-weight:800}
.tsum .hero-actions{margin-top:14px}

/* buses */
.bus{padding:6px 0}
.busrow{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;padding:12px 16px}
.busrow+.busrow{border-top:1px solid var(--line)}
.busrt{width:46px;height:46px;border-radius:var(--r-s);display:grid;place-items:center;font:800 13px var(--ui);color:#fff;letter-spacing:.02em}
.busrt.nmg{background:linear-gradient(160deg,#8C2F39,#5E1F27)}.busrt.cas{background:linear-gradient(160deg,#2F5D8C,#1F3E5E)}
.busmid{min-width:0}.busmid b{display:block;font:700 15px var(--ui);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.busmid small{display:block;color:var(--muted);font-size:12.5px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.buseta{text-align:right}.buseta b{display:block;font:900 26px/1 var(--dot)}.buseta small{font:600 11px var(--ui);color:var(--muted)}
.buseta.soon b{color:var(--accent)}

/* readiness card */
.rdy{display:grid;grid-template-columns:auto 1fr;gap:16px;align-items:center;padding:16px}
.rdy .ts-dial{width:96px;height:96px}.rdy .ts-dial b{font-size:30px}
.rdy .ts-dial .tk{stroke:var(--surface2)}
.rdy .ts-dial .ticks line{stroke:var(--line)}
.rdy h3{margin:0 0 6px;font:500 20px var(--serif)}
.rbar{display:grid;grid-template-columns:70px 1fr auto;gap:8px;align-items:center;font-size:12.5px;margin-top:6px}
.rbar>i{height:6px;border-radius:3px;background:var(--surface2);overflow:hidden}.rbar>i>i{display:block;height:100%;border-radius:inherit}
.rbar span{color:var(--muted)}.rbar b{font:700 12px var(--mono)}

/* chat (JARVIS) */
.jv-st{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--muted);margin-bottom:10px;min-height:36px}.jv-st span{flex:1}
.jv-act{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 14px;border-radius:999px;background:var(--surface2);font:700 13px var(--ui);color:var(--ink)}.jv-act svg{width:15px;height:15px}.jv-act.pri{background:var(--good);color:#0E1A14}.jv-act:disabled{opacity:.6}
.jv-note:empty{display:none}.jv-note{margin:0 0 10px}
.jv-stop{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;height:40px;margin-top:6px;border-radius:999px;background:color-mix(in srgb,var(--late) 18%,transparent);color:var(--late);font:700 13.5px var(--ui)}.jv-stop svg{width:15px;height:15px}.jv-stop[hidden]{display:none}
.jv-ai.loc{border:1px solid color-mix(in srgb,var(--good) 40%,transparent)}
.jv-st i{width:8px;height:8px;border-radius:50%;background:var(--muted)}.jv-st.on i{background:var(--good);box-shadow:0 0 10px var(--good)}
.jv-log{display:flex;flex-direction:column;gap:10px;max-height:50vh;overflow-y:auto;padding:4px 2px 10px}
.jv-me,.jv-ai{max-width:85%;padding:10px 14px;border-radius:var(--r-m);font-size:14.5px;line-height:1.4;white-space:pre-wrap;overflow-wrap:anywhere}
.jv-me{align-self:flex-end;background:var(--accent);color:var(--accent-ink);border-bottom-right-radius:6px}
.jv-ai{align-self:flex-start;background:var(--surface2);border-bottom-left-radius:6px}
.jv-ai.wait{opacity:.7;font-style:italic}
.jv-in{display:flex;gap:8px;margin-top:8px}.jv-in input{flex:1;min-width:0;height:48px;border-radius:var(--r-l);border:1px solid var(--line);background:var(--surface);color:var(--ink);padding:0 18px;font:500 15px var(--ui)}
.jv-in button{width:48px;height:48px;border-radius:50%;background:var(--accent);color:var(--accent-ink);display:grid;place-items:center}
.jv-sugg{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}.jv-sugg button{font:600 12.5px var(--ui);padding:7px 12px;border-radius:999px;background:var(--surface2)}

/* AI food */
.aif{display:flex;flex-direction:column;gap:12px}
.aif-pick{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.aif-pick label{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;height:110px;border-radius:var(--r-l);border:1.5px dashed var(--line);background:var(--surface);font:700 14px var(--ui);cursor:pointer}
.aif-pick label svg.i{width:26px;height:26px;color:var(--accent)}
.aif-prev{width:100%;max-height:220px;object-fit:cover;border-radius:var(--r-l)}
.aif-row{display:grid;grid-template-columns:28px 1fr 70px;gap:10px;align-items:center;padding:10px 4px;border-bottom:1px solid var(--line)}
.aif-row b{display:block;font-size:14.5px}.aif-row small{color:var(--muted);font-size:12px}
.aif-row input[type=number]{width:70px;height:36px;border-radius:var(--r-s);border:1px solid var(--line);background:var(--surface);color:var(--ink);text-align:center;font:600 14px var(--ui)}
.aif-row input[type=checkbox]{width:22px;height:22px;accent-color:var(--accent)}

/* setup guides */
.k-lock,.k-shieldlock{--c1:#9CD67E;--c2:#3E7A4A}.k-image{--c1:#7FD3FF;--c2:#2D7FB8}.k-sparkles{--c1:#D8C8FF;--c2:#6B55C8}.k-bot{--c1:#FFB27A;--c2:#C8552E}
.k-video{--c1:#F2B8D6;--c2:#A8457A}.k-breathe{--c1:#A6E3C2;--c2:#2F8A5A}.k-bus{--c1:#F28A92;--c2:#8C2F39}.k-job{--c1:#B9C6FF;--c2:#5568D8}
.steps{counter-reset:s;list-style:none;padding:0;margin:0 0 14px}
.steps li{display:block!important;counter-increment:s;position:relative;padding:0 0 14px 40px;font-size:14px;line-height:1.45}
.steps li::before{content:counter(s);position:absolute;left:0;top:-2px;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:var(--surface2);font:800 13px var(--ui)}
.steps code{font:600 12.5px var(--mono);background:var(--surface2);padding:2px 6px;border-radius:var(--r-xs);word-break:break-all}
.pv{display:grid;place-items:center;margin:4px 0 16px}
.pv i{width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--sage-soft) 70%,#fff),var(--sage));animation:pvb 8s ease-in-out infinite;box-shadow:0 0 40px color-mix(in srgb,var(--sage-soft) 60%,transparent)}
@keyframes pvb{0%,100%{transform:scale(.6)}40%,55%{transform:scale(1)}}
</style>`);

/* older iOS (before 16.2) drops every color-mix() declaration, which left the glass cards transparent: give those a plain colour */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="cmixfb">
@supports not (background:color-mix(in srgb,red 50%,blue)){
  .card-s,.banner{background:rgb(22 26 23 / .78)}
  .ib{background:rgb(22 26 23 / .72)}
  .ico,.chip.on .ico{background:rgb(255 255 255 / .10);box-shadow:inset 0 0 0 1px rgb(255 255 255 / .14)}
  .top.float{background:linear-gradient(135deg,rgb(255 255 255 / .11),rgb(255 255 255 / .03)),rgb(10 12 11 / .7)}
  .jv-stop{background:rgb(240 109 68 / .18)}.jv-ai.loc{border:1px solid rgb(134 207 160 / .4)}
  .mok{background:rgb(93 170 120 / .18)}
  .fdp .fill{background:linear-gradient(to top,rgb(255 255 255 / .35),rgb(255 255 255 / .1))}
  .h3d .p1{background:rgb(60 30 20)}.h3d .p2{background:linear-gradient(135deg,rgb(255 160 120 / .8),rgb(120 50 30 / .9))}
  .pv i{background:radial-gradient(circle,#CFE3D3,var(--sage))}
  :root[data-theme="light"] .card-s,:root[data-theme="light"] .banner,:root[data-theme="light"] .ib{background:rgb(255 255 255 / .8)}
}
</style>`);

/* ---------- emoji → the same icon pack everywhere ---------- */
const EMO={'💧':'droplet','💊':'pill','😴':'bed','📚':'book2','🚶':'footprints','🏋️':'dumbbell','🏋':'dumbbell','🧘':'flower','🤸':'activity','📝':'pen','🥦':'salad','🚫':'x2','🦷':'sparkle','📵':'smartphone','🌅':'sunrise','🧠':'idea','🔥':'flame','🍔':'food','🛒':'cart','🚗':'car','🛍️':'bag','🛍':'bag','🧾':'receipt','🎉':'party','✈️':'plane','✈':'plane','🎓':'school','🍽':'food','😵':'frown','😕':'meh','🙂':'smile','😀':'laugh','🏃':'footprints','☕':'coffee','🎮':'game','🎵':'music','💰':'money','💵':'money','🛏':'bed','✅':'check2','⭐':'star'};
const EMO_RE=new RegExp(Object.keys(EMO).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g');
function deEmoji(root){
  if(!root)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>(EMO_RE.lastIndex=0,EMO_RE.test(n.nodeValue))&&!n.parentElement.closest('textarea,input,[contenteditable],.nb-view,#nbView')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});
  const nodes=[];while(w.nextNode())nodes.push(w.currentNode);
  for(const n of nodes){EMO_RE.lastIndex=0;const span=document.createElement('span');span.style.display='contents';
    span.innerHTML=esc(n.nodeValue).replace(EMO_RE,m=>`<svg class="ie" viewBox="0 0 24 24" aria-hidden="true">${P[EMO[m]]||''}</svg>`).replace(/️/g,'');n.replaceWith(span)}}
const _openSheet4=openSheet;openSheet=function(h){const r=_openSheet4(h);try{deEmoji($('#sheetBody'))}catch(e){}return r};

/* ---------- art instead of photos: layered gradient light + grain + one big editorial word per section ---------- */
const HWORD={'h-food':'Fuel','h-activity':'Move','h-weight':'Weight','h-workout':'Train','h-injury':'Heal','h-sleep':'Rest','h-task':'Tasks','h-meeting':'Meet','h-project':'Build',
  'h-job':'Career','h-grades':'Grades','h-expense':'Money','h-work':'Work','h-idea':'Ideas','h-note':'Notes','h-reminder':'Remind','h-scrap':'Scrap','h-cards':'Cards','h-trip':'Trips','h-mind':'Ideas','h-today':''};
const HICON={'h-food':'food','h-activity':'activity','h-weight':'weight','h-workout':'workout','h-injury':'injury','h-sleep':'bed','h-task':'task','h-meeting':'meeting','h-project':'project',
  'h-job':'job','h-grades':'grades','h-expense':'expense','h-work':'task','h-idea':'idea','h-note':'note','h-reminder':'reminder','h-scrap':'scrap','h-cards':'cards','h-trip':'trip','h-mind':'idea'};
const HGLID=new Set();
function hydratePhotos(){
  for(const h of $$('#view .hero[data-ph]:not(.hasph),#view .hero.fdc:not(.hasph)')){
    const t=h.dataset.ph||'h-food',w=h.classList.contains('fdc')?'':HWORD[t];if(w===undefined)continue;
    h.classList.add('hasph');
    const box=document.createElement('div');box.className='hph hart';const icn=HICON[t];box.innerHTML=`<i class="g1"></i><i class="g2"></i>${w?`<span class="hw">${w}</span>`:''}${icn&&w?`<div class="h3d" aria-hidden="true"><b class="p p1"></b><b class="p p2"></b><b class="p p3">${ic(icn)}</b><i class="o o1"></i><i class="o o2"></i></div>`:''}`;h.prepend(box);if(w)h.classList.add('hasw');{const d=box.querySelector('.h3d');if(d&&!HGLID.has(t)){HGLID.add(t);try{d.animate([{opacity:0,translate:'16px 0'},{opacity:1,translate:'0 0'}],{duration:520,easing:'cubic-bezier(.22,1,.36,1)'})}catch(e){}}}
  }
}
function bgPhoto(){
  if($('#mesh'))return;
  const m=document.createElement('div');m.id='mesh';m.setAttribute('aria-hidden','true');m.innerHTML='<i class="m1"></i><i class="m2"></i><i class="m3"></i><i class="m4"></i>';
  const host=document.getElementById('bgcurve');if(host)host.before(m);else document.body.prepend(m);
}
bgPhoto();
/* ---------- JARVIS one tap away: header button on every tab ---------- */
const _header4=header;header=function(){return _header4().replace('<button class="ib" id="searchBtn"',`<button class="ib jvb" data-jarvis aria-label="JARVIS">${ic('bot')}</button><button class="ib" id="searchBtn"`)};

/* ---------- radius & render hooks ---------- */
const _render4=render;render=function(a,f,d){_render4(a,f,d);try{deEmoji($('#view'));deEmoji($('#top'))}catch(e){}hydratePhotos();if(state.tab==='today')busTick(false);if(state.tab==='work'&&state.sub.work==='job')importJobs()};
afterSplash(()=>setTimeout(()=>{bgPhoto();hydratePhotos();deEmoji($('#view'))},600));

/* ---------- readiness: overnight resting HR vs your normal, last night's sleep, yesterday's training ---------- */
function readiness(){
  if(typeof hday!=='function')return null;const td=today(),h=hday(td)||{},y=hday(addDays(-1))||{};
  const rhrT=num(h.restingHr),rhr=rhrT||num(y.restingHr)||0,sleep=num(h.sleepMin)||0;
  const base=[];for(let i=1;i<=21;i++){const d=hday(addDays(-i));if(d&&num(d.restingHr))base.push(num(d.restingHr))}
  if(!rhr&&!sleep)return null;
  const b=base.length>=4?base.reduce((s,v)=>s+v,0)/base.length:null;
  const load=of('workout').filter(e=>e.date===addDays(-1)).reduce((s,e)=>s+num(e.minutes),0);
  // only last night's resting HR counts; yesterday's is a weak stand-in, so it can't earn more than half marks
  let pr=b&&rhr?Math.max(0,Math.min(1,1-(rhr-b+1)/8)):.5;if(!rhrT)pr=Math.min(pr,.5);           // 1 bpm under normal ≈ full marks; 7 over ≈ zero
  // no sleep recorded counts as no sleep: a missing night must never look like a good one
  const ps=sleep?Math.max(0,Math.min(1,sleep/480)):0;
  const pl=load>120?.4:load>75?.7:1;
  const score=Math.round(100*(pr*.45+ps*.4+pl*.15));
  const label=score>=85?'Ready to push':score>=68?'Train normally':score>=50?'Go easy today':'Recover today';
  return{score,label,rhr,base:b?Math.round(b):null,sleep,load,parts:[['Heart',pr,b&&rhr?`${rhr} vs ${Math.round(b)} bpm${rhrT?'':' (yesterday)'}`:'need a few nights'],['Sleep',ps,sleep?`${(sleep/60).toFixed(1)} h`:'none recorded'],['Training',pl,load?`${load} min yesterday`:'rest day']]}}
function dial(v,max,col,label,big){const r=50,c=2*Math.PI*r,p=Math.max(0,Math.min(1,v/max));
  return`<div class="ts-dial"><svg viewBox="0 0 120 120"><g class="ticks">${Array.from({length:40},(_,i)=>{const a=i/40*Math.PI*2;return`<line x1="${(60+57*Math.cos(a)).toFixed(1)}" y1="${(60+57*Math.sin(a)).toFixed(1)}" x2="${(60+(i%5?55:53)*Math.cos(a)).toFixed(1)}" y2="${(60+(i%5?55:53)*Math.sin(a)).toFixed(1)}"/>`}).join('')}</g><circle class="tk" cx="60" cy="60" r="${r}" stroke-width="9"/><circle class="pg" cx="60" cy="60" r="${r}" stroke-width="9" stroke="${col}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${c.toFixed(1)}" data-off="${(c*(1-p)).toFixed(1)}"/></svg><div><b class="num">${big}</b><small>${label}</small></div></div>`}
function animDials(root){requestAnimationFrame(()=>requestAnimationFrame(()=>$$('[data-off]',root||document).forEach(c=>c.style.strokeDashoffset=c.dataset.off)))}

/* ---------- Today: one card that sums up the whole day ---------- */
function rings3(vals){const R=[54,43,32],C=['#F06D44','#FFC46B','#9CD67E'];
  return`<svg viewBox="0 0 120 120">${vals.map((v,i)=>{const c=2*Math.PI*R[i];return`<circle cx="60" cy="60" r="${R[i]}" stroke="rgb(255 255 255 / .13)" stroke-width="9"/><circle cx="60" cy="60" r="${R[i]}" stroke="${C[i]}" stroke-width="9" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${c.toFixed(1)}" data-off="${(c*(1-Math.max(0,Math.min(1,v)))).toFixed(1)}"/>`}).join('')}</svg>`}
function nextUp(){const now=new Date(),nm=now.getHours()*60+now.getMinutes(),td=today();
  const items=dayItems(td).filter(e=>!e.allDay).map(e=>{const t=e.type==='meeting'?e.time:e.start;return{e,t,m:toMin(t)}}).filter(x=>x.m!=null&&x.m>=nm-5).sort((a,b)=>a.m-b.m);return items[0]||null}
function todayHero(){
  const td=today(),g=db.settings,food=of('food').filter(e=>e.date===td),kcal=sumKcal(food),prot=sumProt(food);
  const act=of('workout').filter(e=>e.date===td).reduce((s,e)=>s+num(e.minutes),0);
  const actGoal=Math.max(15,Math.round(num(g.active)/7));
  const h=typeof hday==='function'?hday(td)||{}:{},yd=typeof hday==='function'?hday(addDays(-1))||{}:{};
  const steps=num(h.steps),sleep=num(h.sleepMin)||num(yd.sleepMin);
  const due=db.entries.filter(e=>(e.type==='task'||e.type==='reminder')&&!e.done&&e.due&&dayDiff(e.due)<=0).length+(typeof extDue==='function'?extDue(0,0).length:0);
  const spent=of('expense').filter(e=>e.date===td).reduce((s,e)=>s+num(e.amount),0);
  const R=readiness(),left=g.kcal-kcal;
  const nx=nextUp(),bus=busNext('NMG');
  const date=new Date().toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'});
  return`<section class="hero h-today tsum" data-ph="h-today">
    <div class="ts-top"><span class="cap">${esc(date)}</span><span class="cap">${left>=0?`${fmtN(left)} kcal left`:`${fmtN(-left)} kcal over`}</span></div>
    <div class="ts-main">
      <button class="ts-ring" data-goto="health:${R?'activity':'food'}" aria-label="Today's rings">${rings3([kcal/g.kcal,prot/g.protein,act/actGoal])}<div class="ts-c"><b class="num${String(R?R.score:fmtN(Math.max(0,left))).length>3?' sm':''}">${R?R.score:fmtN(Math.max(0,left))}</b><small>${R?'readiness':'kcal left'}</small></div></button>
      <div class="ts-leg">
        ${[['#F06D44','Calories',kcal,g.kcal,''],['#FFC46B','Protein',prot,g.protein,'g'],['#9CD67E','Active',act,actGoal,' min']].map(([c,l,v,goal,u])=>`<button data-goto="health:${l==='Active'?'workout':'food'}"><span class="tl"><i style="background:${c}"></i>${l}</span><span class="tv"><b class="num">${fmtN(v)}</b><small>/ ${fmtN(goal)}${u}</small></span><span class="tb"><i style="width:${Math.min(100,goal?v/goal*100:0).toFixed(1)}%;background:${c}"></i></span></button>`).join('')}
        ${R?`<span class="ts-verdict">${ic('activity')}${esc(R.label)}</span>`:''}
      </div>
    </div>
    <div class="ts-grid">
      <button data-goto="health:activity">${ic('steps')}<b>${steps?fmtK(steps):'—'}</b><small>steps</small></button>
      <button data-goto="health:activity">${ic('bed')}<b>${sleep?(sleep/60).toFixed(1)+'h':'—'}</b><small>sleep</small></button>
      <button data-goto="work:task">${ic('task')}<b>${due}</b><small>due today</small></button>
      <button data-goto="work:expense">${ic('expense')}<b>${money(Math.round(spent))}</b><small>spent</small></button>
    </div>
    <div class="ts-next">${nx?`<button class="ts-pill" data-open="${esc(nx.e.id)}">${ic(nx.e.type==='class'?'class':'meeting')}<b>${esc(nx.e.title)}</b>${esc(fmtT(nx.t))}</button>`:`<span class="ts-pill">${ic('cal')}Nothing else scheduled</span>`}${bus?`<span class="ts-pill" data-bus>${ic('bus')}<b>NMG</b><span data-eta="${esc(bus)}">${esc(etaTxt(bus))}</span></span>`:''}</div>
    <div class="hero-actions"><button class="pill light" data-add="food">${ic('food')}Log food</button><button class="pill glassy" id="fab2">${ic('plus')}Add</button><button class="pill glassy" data-jarvis>${ic('bot')}JARVIS</button></div>
  </section>`}
const fmtK=n=>n>=10000?(n/1000).toFixed(1)+'k':fmtN(n);
const _vt4=viewToday;viewToday=function(){let h=_vt4();h=h.replace(/<section class="hero h-today"[\s\S]*?<\/section>/,todayHero());const b=busCard();if(b)h=h.replace(/(<section class="sec"><div class="sec-h"><h2>Due)/,b+'$1');return h};
document.addEventListener('click',e=>{if(e.target.closest('#fab2')){e.stopImmediatePropagation();openAdd()}},true);
const _render4b=render;render=function(a,f,d){_render4b(a,f,d);animDials($('#view'))};

/* ---------- buses: NMG at your stop + CAS ---------- */
const BUS={};const busCfg=()=>db.settings.bus||[{route:'NMG',stop:'1411',name:'Red Maple'},{route:'CAS',stop:'8005',name:'Transit Center'}];
function busNext(route){const b=BUS[route];if(!b)return null;const n=Date.now();const d=(b.deps||[]).map(x=>Date.parse(x)).filter(t=>t>n-30000)[0];return d||null}
function etaTxt(t){const m=Math.round((t-Date.now())/6e4);return m<=0?'now':m<60?`${m} min`:new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}
function busCard(){
  if(!syncOn())return'';const cfg=busCfg();
  return section(`${'Bus'}<em> times</em>`,`<div class="card-s bus">${cfg.map(c=>{const b=BUS[c.route]||{},n=Date.now(),ds=(b.deps||[]).map(x=>Date.parse(x)).filter(t=>t>n-30000);const nx=ds[0];
    return`<div class="busrow"><span class="busrt ${esc(String(c.route||'').toLowerCase().replace(/[^a-z0-9-]/g,''))}">${esc(c.route)}</span><div class="busmid"><b>${esc(b.stopName||c.name||('Stop '+c.stop))}</b><small>${ds.length>1?'Then '+ds.slice(1,4).map(t=>new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})).join(' · '):b.at?'No more buses listed today':'Loading…'}</small></div><div class="buseta${nx&&nx-n<6e5?' soon':''}"><b data-eta="${nx||''}">${nx?esc(etaTxt(nx).replace(' min','')):'—'}</b><small>${nx&&nx-n<36e5?'min':''}</small></div></div>`}).join('')}</div>`,`<button class="link" data-panel="bus">${ic('gear')}Stops</button>`)}
let busT=0,busLast=0,busP=null;
/* one request round at a time: a call while one is running shares it instead of firing another */
function busTick(force){
  if(!syncOn())return Promise.resolve();if(busP)return busP;if(!force&&Date.now()-busLast<55000)return Promise.resolve();busLast=Date.now();
  busP=busFetch().finally(()=>{busP=null});return busP}
async function busFetch(){
  const cfg=busCfg();let changed=false;
  await Promise.all(cfg.map(async c=>{try{const r=await api(`/bus?route=${encodeURIComponent(c.route)}&stop=${encodeURIComponent(c.stop)}`);const old=JSON.stringify(BUS[c.route]&&BUS[c.route].deps);BUS[c.route]=r;if(JSON.stringify(r.deps)!==old)changed=true}catch(e){}}));
  if(changed&&state.tab==='today'&&!document.querySelector('.sheet-wrap:not([hidden]) input:focus')){const y=SC.scrollTop;_render4(false);SC.scrollTop=y;deEmoji($('#view'));hydratePhotos();animDials($('#view'))}
}
setInterval(()=>{if(document.hidden)return;$$('[data-eta]').forEach(el=>{const t=+el.dataset.eta;if(t){const s=etaTxt(t);el.textContent=el.closest('.buseta')?s.replace(' min',''):s}});if(state.tab==='today')busTick(false)},20000);
/* stop picker: one route at a time, search, your stop pinned on top; picking updates in place (the sheet used to collapse to "Loading…" and reopen) */
const BUS_STOPS={};let BUS_R='';
document.addEventListener('click',async e=>{const b=e.target.closest('[data-panel="bus"],[data-busstop],[data-busrt]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();
  if(b.dataset.busrt){BUS_R=b.dataset.busrt;const q=$('#busQ');if(q)q.value='';drawBusSet(true);return}
  if(b.dataset.busstop){const route=b.dataset.busroute||'',stop=b.dataset.busstop,name=b.dataset.busname||'';if(!route)return;
    db.settings.bus=busCfg().map(c=>c.route===route?{route,stop,name}:c);save();delete BUS[route];busTick(true);toast(`${route} · ${name}`);
    const q=$('#busQ');if(q)q.value='';drawBusSet(true);return}
  BUS_R=(busCfg()[0]||{}).route||'NMG';openBusSet()},true);
document.addEventListener('input',e=>{if(e.target&&e.target.id==='busQ')drawBusSet(false)});
function openBusSet(){
  const cfg=busCfg();if(!cfg.some(c=>c.route===BUS_R))BUS_R=(cfg[0]||{}).route||'NMG';
  openSheet(`${sheetHead('Bus <em>stops</em>')}<p class="small" style="margin-top:0">Pick the stop you catch each bus from. Departures refresh every minute while Today is open.</p>
    ${cfg.length>1?`<div class="seg2 bus-seg">${cfg.map(c=>`<button data-busrt="${esc(c.route)}" aria-pressed="${c.route===BUS_R}">${esc(c.route)}</button>`).join('')}</div>`:''}
    <input id="busQ" type="search" placeholder="Search stops or stop number" autocomplete="off" enterkeyhint="search">
    <div id="busSet" class="bus-set"><p class="hint">Loading stops…</p></div>`);
  drawBusSet(false)}
async function busStops(route){if(BUS_STOPS[route])return BUS_STOPS[route];const r=await api(`/bus/stops?route=${encodeURIComponent(route)}`);return BUS_STOPS[route]=Array.isArray(r.stops)?r.stops:[]}
async function drawBusSet(top){
  const el=$('#busSet');if(!el)return;const R=BUS_R,c=busCfg().find(x=>x.route===R)||{};
  $$('.bus-seg [data-busrt]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.busrt===R)));
  let st;try{st=await busStops(R)}catch(e){el.innerHTML=`<p class="hint">${esc(e.message)}</p>`;return}
  if(R!==BUS_R||!$('#busSet'))return;
  const q=(($('#busQ')||{}).value||'').trim().toLowerCase(),cur=st.find(s=>s.code===c.stop);
  const btn=(s,on)=>`<button class="trow${on?' on':''}" data-busroute="${esc(R)}" data-busstop="${esc(s.code)}" data-busname="${esc(s.name)}"><span>${esc(s.name)}<small>Stop ${esc(s.code)}</small></span>${on?ic('check'):''}</button>`;
  const rest=st.filter(s=>s.code!==c.stop&&(!q||(s.name+' '+s.code).toLowerCase().includes(q)));
  el.innerHTML=(cur&&!q?`<div class="set-grp">Your ${esc(R)} stop</div>${btn(cur,true)}`:'')+`<div class="set-grp">${q?rest.length+' match'+(rest.length===1?'':'es'):'All '+esc(R)+' stops'}</div>`+(rest.map(s=>btn(s,false)).join('')||'<p class="hint">No stops match.</p>');
  if(top){const sc=el.closest('.sheet,.sheet-body,.sheet-in')||el.parentElement;try{sc.scrollTo({top:0,behavior:'smooth'})}catch(x){}}}
(document.body||document.head).insertAdjacentHTML('beforeend',`<style>.bus-seg{margin:4px 0 10px}#busQ{width:100%;margin:0 0 6px}.bus-set .trow.on{box-shadow:inset 0 0 0 1.5px var(--accent)}.bus-set .trow.on .i{color:var(--accent)}</style>`);

/* ---------- Activity: readiness card on top ---------- */
const _av4=activityView;activityView=function(){let h=_av4();const R=readiness();if(!R)return h;
  const col=R.score>=68?'#86CFA0':R.score>=50?'#F0B35C':'#F06D44';
  const card=section('Readiness',`<div class="card-s rdy">${dial(R.score,100,col,'of 100',R.score)}<div><h3>${esc(R.label)}</h3>${R.parts.map(([l,p,t])=>`<div class="rbar"><span>${l}</span><i><i style="width:${Math.round(p*100)}%;background:${p>=.8?'#86CFA0':p>=.55?'#F0B35C':'#F06D44'}"></i></i><b>${esc(t)}</b></div>`).join('')}</div></div>`);
  return h.replace(/(<\/section>)/,'$1'+card)};

/* ---------- job applications from your Gmail labels (subjects only) ---------- */
const GENERIC=/myworkday|workday|greenhouse|lever\.co|icims|smartrecruiters|ashbyhq|successfactors|taleo|jobvite|workablemail|workable|gmail|outlook|hotmail|indeed|linkedin|handshake|joinhandshake|tsenta|oraclecloud|eightfold|avature|phenom|paradox|hirevue|codesignal|hackerrank|mail\./i;
function jobCompany(m){
  const s=m.subject||'',dom=(m.domain||'').toLowerCase();
  let c=(/\bat ([A-Z][\w&.'\- ]{1,30}?)(?:[!.,:|–-]|\s+for\b|\s+as\b|$)/.exec(s)||/(?:applying to|application to|applied to|interest in|joining)\s+([A-Z][\w&.'\- ]{1,30}?)(?:[!.,:|–-]|\s+for\b|\s+as\b|$)/i.exec(s)||[])[1];
  if(c&&/^(the|a|an|our|your)\b/i.test(c))c='';
  if(!c&&dom&&!GENERIC.test(dom)){const p=dom.split('.').filter(x=>!/^(em|mail|email|e|careers?|jobs?|talent|recruit\w*|hr|notify|notifications?|info|news|us|uk|global)$/.test(x));const base=p.length>1?p[p.length-2]:p[0];if(base)c=base.charAt(0).toUpperCase()+base.slice(1)}
  if(!c){const f=(m.from||'').replace(/\b(careers?|recruit(?:ing|ment|er|ers)?|talent( acquisition)?|jobs?|hiring|team|hr|people|university( recruiting)?|no-?reply|notifications?|via workday|workday|the)\b/gi,'').replace(/[@<>"]/g,'').replace(/\s{2,}/g,' ').trim();if(f.length>1)c=f}
  return(c||'').replace(/\s{2,}/g,' ').trim().slice(0,40)}
function jobRole(m){const s=m.subject||'';return((/(?:[Ff]or (?:the )?|[Pp]osition:?\s*|[Rr]ole:?\s*|[–-]\s*)([A-Z][\w/&,()'\- ]{2,60}?)(?: [Pp]osition| [Rr]ole| at |\s*[|–-]|$)/.exec(s)||[])[1]||'').trim().slice(0,60)}
function jobStage(m){const l=(m.label||'').toLowerCase(),s=(m.subject||'').toLowerCase();
  if(/reject/.test(l)||/unfortunately|not (?:be )?moving forward|other candidates|regret/.test(s))return'Rejected';
  if(/offer/.test(s)&&!/offering/.test(s))return'Offer';
  if(/interview|schedul|phone screen|meet the team|next round|superday|availability/.test(s))return'Interview';
  if(/assess|interview|codesignal|hackerrank|\boa\b|test|challenge/.test(l+s))return'Assessment';
  if(/post-application|form|wotc|self-identif|eeo/.test(l))return null;
  return'Applied'}
const STG=['Saved','Applied','Assessment','Interview','Offer','Rejected'];
let JOBS_AT=0;
async function importJobs(force){
  if(!syncOn()||uiLocked()||(!force&&Date.now()-JOBS_AT<10*6e4))return;JOBS_AT=Date.now();
  let r;try{r=await api('/jobs')}catch(e){return}
  if(uiLocked())return;
  const seen=new Set(of('job').flatMap(j=>j.mailIds||[]).map(String));let made=0,moved=0;
  const by={};for(const m of (Array.isArray(r&&r.items)?r.items:[]).filter(m=>m&&typeof m==='object'&&m.id!=null).sort((a,b)=>(a.date||'').localeCompare(b.date||''))){const c=jobCompany(m);if(!c)continue;(by[c.toLowerCase().replace(/[^a-z0-9]/g,'')]=by[c.toLowerCase().replace(/[^a-z0-9]/g,'')]||{c,ms:[]}).ms.push(m)}
  for(const[k,{c,ms}]of Object.entries(by)){
    const fresh=ms.filter(m=>!seen.has(String(m.id)));if(!fresh.length)continue;
    let j=of('job').find(x=>(x.title||'').toLowerCase().replace(/[^a-z0-9]/g,'')===k);
    if(!j){j={id:uid(),type:'job',created:Date.now(),title:c,role:ms.map(jobRole).find(Boolean)||'',stage:'Applied',date:(ms[0].date||'').slice(0,10),src:'gmail',mailIds:[]};db.entries.push(j);made++}
    /* every mail id stays remembered (a short list made old mails count as new again), and only a mail newer than the
       last one seen can move the stage, so an old rejection can't overwrite a later offer */
    for(const m of fresh){const st=jobStage(m);j.mailIds=(j.mailIds||[]).concat(String(m.id)).slice(-500);
      const md=String(m.date||''),older=!!(j.lastMailAt&&md&&md<String(j.lastMailAt));if(!st||older)continue;
      const cur=STG.indexOf(j.stage||'Applied'),nx=STG.indexOf(st);if(st==='Rejected'||nx>cur||(j.stage==='Rejected'&&nx>=STG.indexOf('Assessment'))){if(j.stage!==st)moved++;j.stage=st}
      j.lastMail=String(m.subject||'').slice(0,120);if(md)j.lastMailAt=md}
    if(!j.role)j.role=ms.map(jobRole).find(Boolean)||''}
  if(made||moved){save();if(state.tab==='work'){const y=SC.scrollTop;render(false);SC.scrollTop=y}toast(`Gmail: ${made} new application${made===1?'':'s'}${moved?`, ${moved} updated`:''}`)}
}
afterSplash(()=>setTimeout(()=>importJobs(true),4000));
const _subOf4=subOf;subOf=function(e){if(e.type==='job'&&e.src==='gmail'&&e.lastMail)return[e.role,e.lastMail].filter(Boolean).join(' · ');return _subOf4(e)};

/* ---------- AI food: photo or a sentence → foods with macros (free Gemini, through your server) ---------- */
const AIF={img:null,text:'',items:null,busy:false,err:''};
/* AI output is untrusted (a photo can carry text that steers it): every number becomes a finite, clamped number and
   every string a short plain string before anything is stored or rendered (CONTRACTS §4) */
const clampN=(v,lo,hi,dp=0)=>{let n=Number(v);if(!Number.isFinite(n))n=0;n=Math.min(hi,Math.max(lo,n));const f=10**dp;return Math.round(n*f)/f};
const cleanStr=(v,n=80)=>String(v==null?'':v).replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n);
function aiFoodClean(items){return(Array.isArray(items)?items:[]).filter(x=>x&&typeof x==='object').slice(0,30).map(x=>({
  name:cleanStr(x.name)||'Food',kcal:clampN(x.kcal,0,5000),protein:clampN(x.protein,0,500,1),fat:clampN(x.fat,0,500,1),carbs:clampN(x.carbs,0,500,1),
  grams:clampN(x.grams,0,3000),confidence:/^(low|medium|high)$/i.test(cleanStr(x.confidence,10))?cleanStr(x.confidence,10).toLowerCase():'',on:x.on!==false}))}
const _flBody4=flBody;flBody=function(){if(FL.tab!=='ai')return _flBody4();
  if(!syncOn())return`<div class="notice">Connect your server first (Settings → Connections), then add a free Gemini key under AI.</div>`;
  if(AIF.items)AIF.items=aiFoodClean(AIF.items);
  return`<div class="aif">${AIF.img&&/^data:image\//.test(AIF.img)?`<img class="aif-prev" src="${esc(AIF.img)}" alt="Your photo">`:''}
    <div class="aif-pick"><label>${ic('camera')}Take photo<input type="file" accept="image/*" capture="environment" id="aifCam" hidden></label><label>${ic('image')}Choose photo<input type="file" accept="image/*" id="aifLib" hidden></label></div>
    <label class="fld" for="aifTxt" style="margin:0"><span>Or describe it</span><textarea id="aifTxt" rows="2" placeholder="e.g. 2 rotis, a bowl of dal and rice">${esc(AIF.text)}</textarea></label>
    <button class="primary" id="aifGo" ${AIF.busy?'disabled':''}>${AIF.busy?'Looking…':`${ic('sparkles')}Find the foods`}</button>
    ${AIF.err?`<div class="notice">${esc(AIF.err)}</div>`:''}
    ${AIF.items?(AIF.items.length?`<div>${AIF.items.map((x,i)=>`<div class="aif-row"><input type="checkbox" data-aifon="${i}" ${x.on!==false?'checked':''} aria-label="Include ${esc(x.name)}"><div><b>${esc(x.name)}</b><small>${esc(fmtN(x.kcal))} kcal · ${esc(String(x.protein))}P ${esc(String(x.fat))}F ${esc(String(x.carbs))}C${x.confidence?` · ${esc(x.confidence)} confidence`:''}</small></div><input type="number" inputmode="decimal" min="0" max="3000" data-aifg="${i}" value="${esc(String(x.grams))}" aria-label="Grams"></div>`).join('')}</div><button class="primary" id="aifAdd">${ic('plus')}Add to picked foods</button><p class="small">Estimates from a photo can be off by 20–30%. Adjust the grams before adding.</p>`:'<p class="hint">No food found in that.</p>'):''}</div>`};
function shrink(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{const s=Math.min(1,800/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.74))};im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('Couldn’t read that photo'))};im.src=u})}
document.addEventListener('change',async e=>{if(e.target.id!=='aifCam'&&e.target.id!=='aifLib')return;const f=e.target.files&&e.target.files[0];if(!f)return;try{AIF.img=await shrink(f);AIF.items=null;AIF.err='';flRefresh(false)}catch(x){toast(x.message)}});
document.addEventListener('input',e=>{if(e.target.id==='aifTxt')AIF.text=e.target.value;const g=e.target.dataset&&e.target.dataset.aifg;if(g!==undefined&&AIF.items){const x=AIF.items[+g],n=clampN(e.target.value,0,3000);if(x&&n>0&&x.grams>0){const f=n/x.grams;x.kcal=Math.round(x.kcal*f);x.protein=+(x.protein*f).toFixed(1);x.fat=+(x.fat*f).toFixed(1);x.carbs=+(x.carbs*f).toFixed(1);x.grams=n}}});
document.addEventListener('click',async e=>{const b=e.target.closest('#aifGo,#aifAdd,[data-aifon]');if(!b)return;
  if(b.dataset.aifon!==undefined){const x=AIF.items&&AIF.items[+b.dataset.aifon];if(x)x.on=b.checked;return}
  e.stopImmediatePropagation();e.preventDefault();
  if(b.id==='aifGo'){if(!AIF.img&&!AIF.text.trim()){toast('Take a photo or describe what you ate');return}AIF.busy=true;AIF.err='';flRefresh(false);
    try{const r=await Promise.race([api('/ai/food',{method:'POST',body:JSON.stringify({image:AIF.img||undefined,text:AIF.text})}),new Promise((_,rej)=>setTimeout(()=>rej(new Error('No answer after 50 seconds. Check your connection, or tap Find again.')),50000))]);AIF.items=aiFoodClean(r&&r.items);if(!AIF.items.length)AIF.err=r.note||'No food found in that photo. Try closer, or describe it.'}catch(x){AIF.err=/^5\d\d$|1102|exceeded/.test(x.message)?'Your server hit a limit on that photo. Try again (photos are now sent smaller).':x.message}AIF.busy=false;flRefresh(false);return}
  if(b.id==='aifAdd'){const pick=aiFoodClean(AIF.items).filter(x=>x.on!==false);pick.forEach(x=>FL.cart.push({name:x.name,grams:x.grams,per100:null,servings:null,k:x.kcal,p:x.protein,f:x.fat,c:x.carbs}));AIF.items=null;AIF.img=null;AIF.text='';flRefresh();tick();toast(`${pick.length} added. Tap Log to save them.`)}
},true);

/* ---------- reels → guides (shared from Instagram / TikTok / YouTube via a Shortcut) ---------- */
let REELS_AT=0;
const strList=v=>Array.isArray(v)?v.map(x=>cleanStr(typeof x==='object'&&x?(x.text||x.name||''):x,300)).filter(Boolean).slice(0,60):[];
async function importReels(force){
  if(!syncOn()||uiLocked()||(!force&&Date.now()-REELS_AT<5*6e4))return;REELS_AT=Date.now();let list;try{list=await api('/reels')}catch(e){return}
  if(uiLocked()||!Array.isArray(list)||!list.length)return;
  /* each saved note remembers its reel id, so a reel whose server-side delete failed is never imported twice */
  const have=new Set(of('note').map(n=>n.reel).filter(Boolean));let added=0;const ids=[];
  let fold=of('folder').find(f=>f.title==='Reels');
  for(const r of list){try{
    if(!r||typeof r!=='object')continue;const rid=r.id!=null?String(r.id):'';if(rid)ids.push(rid);if(rid&&have.has(rid))continue;
    const title=cleanStr(r.title,120)||(r.kind==='recipe'?'Reel recipe':r.kind==='workout'?'Reel workout':'Reel');
    const ing=strList(r.ingredients),steps=strList(r.steps),tips=strList(r.tips);
    const ex=(Array.isArray(r.exercises)?r.exercises:[]).filter(x=>x&&typeof x==='object'&&cleanStr(x.name)).slice(0,40);
    const ps=r.perServing&&typeof r.perServing==='object'?r.perServing:null,pk=ps?clampN(ps.kcal,0,5000):0;
    const lines=[cleanStr(r.summary,2000),r.servings?`Serves ${cleanStr(r.servings,20)}`:'',pk?`Per serving: ${pk} kcal · ${clampN(ps.protein,0,500)}P ${clampN(ps.fat,0,500)}F ${clampN(ps.carbs,0,500)}C`:'',
      ing.length?'Ingredients:\n'+ing.map(x=>'• '+x).join('\n'):'',steps.length?'Steps:\n'+steps.map((x,i)=>`${i+1}. ${x}`).join('\n'):'',
      ex.length?'Workout:\n'+ex.map(x=>`• ${cleanStr(x.name)}${x.sets?` — ${cleanStr(x.sets,10)}×${cleanStr(x.reps,20)}`:''}${x.notes?` (${cleanStr(x.notes,120)})`:''}`).join('\n'):'',tips.length?'Tips:\n'+tips.map(x=>'• '+x).join('\n'):'',r.source&&r.source!=='video'?'Source: '+cleanStr(r.source,300):''].filter(Boolean).join('\n\n');
    if(!fold){fold={id:uid(),type:'folder',title:'Reels',created:Date.now()};db.entries.push(fold)}
    db.entries.push({id:uid(),type:'note',created:Number.isFinite(+r.at)&&+r.at>0?+r.at:Date.now(),title,notes:lines.slice(0,8000),folder:fold.id,tag:r.kind==='recipe'?'Recipe':r.kind==='workout'?'Workout':'Reel',reel:rid||undefined});
    if(r.kind==='recipe'&&pk)lib().push({name:title,k:pk,p:clampN(ps.protein,0,500,1),f:clampN(ps.fat,0,500,1),c:clampN(ps.carbs,0,500,1),serving:'1 serving',recipe:true,fav:true,src:'Reel'});
    if(r.kind==='workout'&&ex.length){db.templates=db.templates||[];db.templates.push({id:uid(),name:title,ex:ex.map(x=>({name:cleanStr(x.name),sets:clampN(x.sets,1,20)||3,reps:cleanStr(x.reps,20)}))})}
    if(rid)have.add(rid);added++}catch(e){}}
  if(added)save();if(ids.length){try{await api('/reels',{method:'DELETE',body:JSON.stringify({ids})})}catch(e){}}
  if(!added)return;toast(`${added} reel${added>1?'s':''} saved to Ideas → Reels`);if(state.tab==='mind'){const y=SC.scrollTop;render(false);SC.scrollTop=y}}
/* the health import (ext.js) must not write either while the passcode screen is up */
try{if(typeof importHealth==='function'){const _importHealth4=importHealth;importHealth=function(){if(uiLocked())return;return _importHealth4.apply(this,arguments)}}}catch(e){}
afterSplash(()=>setTimeout(()=>importReels(true),5000));
document.addEventListener('visibilitychange',()=>{if(!document.hidden){importReels();importJobs()}});

/* ---------- JARVIS on your laptop, from here ---------- */
let JV={log:[],seen:0,launcher:0,waking:null,t:0,local:[],since:Date.now(),open:new Set(),restartAt:0};
async function jvLoad(){try{const r=await api('/jarvis/log');JV.log=Array.isArray(r.log)?r.log:[];jvApplyStop();JV.seen=r.seen||0;JV.launcher=r.launcher||0;const wa=r.wakeAt||JV.wakeAt||0;JV.waking=r.waking&&wa&&Date.now()-wa<120000&&!(r.seen&&r.seen>wa)?r.waking:null;jvPaint()}catch(e){}}
/* questions the app can answer itself, instantly, without the laptop */
function jvTime(e){const t=e.allDay?'':(e.type==='meeting'?e.time:e.start)||'';const hm=t.length>5?t.slice(11,16):t;return hm?fmtT(hm):'All day'}
/* text as typed or heard, lower-case, straight apostrophes, no "Jarvis," / "please" in front, no end punctuation */
const jvQ=t=>String(t||'').toLowerCase().replace(/[’‘`]/g,"'").replace(/\s+/g,' ').trim().replace(/[?.!]+$/,'').replace(/^(?:hey |ok |okay )?jarvis[,.]?\s+/,'').replace(/^please\s+/,'').trim();
/* commands, never questions: these must reach the AI (reminders) or the laptop (email, calendar changes) */
const JV_NOTQ=/\b(remind|reminder|e-?mail|mail|text|message|send|schedule (?:a|an|my|the)|book|add|create|open|cancel|move|reschedule|submit|set|start|delete|remove|invite|call|reply)\b/;
const JV_ASK=/^(?:what(?:'s| is| are| do| does)?|whats|show(?: me)?|list|read(?: me)?|tell me|do i have|have i got|any|is there|are there|how many|when(?:'s| is)?)\b/;
function jvLocal(t){const q=jvQ(t);if(!q||JV_NOTQ.test(q)||!JV_ASK.test(q))return null;
  const day=/\btomorrow\b/.test(q)?addDays(1):today(),when=day===today()?'today':'tomorrow';
  if(/\b(due|assignments?|homework|deadlines?)\b/.test(q)){
    const d=dueWeek().filter(e=>!e.done&&!(typeof isExtDone==='function'&&e.xid&&isExtDone(e)));if(!d.length)return'Nothing due this week.';
    return'Due this week:\n'+d.slice(0,10).map(e=>`${fmtLong(e.due||e.date)} · ${e.title||e.name}`).join('\n')}
  if(/\b(calendar|schedule|classes|class|meetings?|events?)\b/.test(q)||/^what(?:'s| is)? on\b|^what do i have\b|^whats on\b/.test(q)){
    const it=dayItems(day);if(!it.length)return`Nothing on your calendar ${when}.`;
    return`${when==='today'?'Today':'Tomorrow'}:\n`+it.slice(0,12).map(e=>`${jvTime(e)} · ${e.title||e.name||e.course||'(busy)'}`).join('\n')}
  return null}
/* a Stop tapped here sticks: commands that were running or queued then stay "Stopped." even if the server log still says running */
function jvApplyStop(){if(!JV.stopAt)return;JV.log.forEach(x=>{if(x&&!x.reply&&(x.state==='running'||x.state==='queued')&&(x.at||0)<=JV.stopAt){x.state='error';x.reply='Stopped.'}})}
function jvState(){const now=Date.now(),on=now-JV.seen<20000,lau=now-JV.launcher<60000;return{on,lau}}
function jvPaint(){const L=$('#jvLog');if(!L)return;const{on,lau}=jvState();
  const st=$('#jvSt');if(st){st.className='jv-st'+(on?' on':'');
    const txt=on?'Laptop online':JV.waking?'Starting JARVIS on your laptop…':JV.wakeFail&&Date.now()-JV.wakeFail<6e5&&!(JV.seen>JV.wakeFail-120000)?'Didn’t start: your laptop didn’t answer':JV.seen?`JARVIS off · last seen ${esc(ago(JV.seen))}`:'JARVIS hasn’t checked in yet';
    const rs=JV.restartAt&&Date.now()-JV.restartAt<45000&&JV.seen<JV.restartAt+3000;const act=on||rs?`<button class="jv-act" data-jvwake="stop">${ic('close')}Stop</button><button class="jv-act${rs?' busy':''}" data-jvwake="restart" ${rs?'disabled':''}>${ic('refresh')}${rs?'Restarting…':'Restart'}</button>`:JV.waking?`<button class="jv-act pri busy" disabled>${ic('play')}Starting…</button><button class="jv-act" data-jvwake="cancel">${ic('close')}Cancel</button>`:`<button class="jv-act pri" data-jvwake="start">${ic('play')}Start JARVIS</button>`;
    st.innerHTML=`<i></i><span>${txt}</span>${act}`}
  const nt=$('#jvNote');if(nt)nt.innerHTML=!on&&!lau?'Your laptop isn’t answering. It’s asleep, offline, or hasn’t been logged into since the update. Wake it and tap Start.':'';
  const all=[...JV.log.map(x=>({...x})),...JV.local].sort((a,b)=>(a.at||0)-(b.at||0)).slice(-30);
  const run=all.some(x=>!x.reply&&(x.state==='running'||x.state==='queued')&&(x.at||0)>=JV.since&&Date.now()-(x.at||0)<6e5);
  const html=all.length?all.map(x=>`<div class="jv-me">${esc(x.text==='__voicetest'?'Voice test':/^__say:/.test(x.text)?'Briefing':x.text)}</div>${x.reply?`<div class="jv-ai${x.local?' loc':''}">${esc(x.reply)}${x.reply!=='Stopped.'?`<button class="jvplay" data-jvplay="${esc(x.local?'':(x.id||''))}" data-jvtext="${esc(x.reply)}" aria-label="Play">${ic('play')}</button>`:''}</div>`:`<div class="jv-ai wait">${x.state==='running'?`<details class="jvsteps"${JV.open.has(x.id)?' open':''} data-jvid="${esc(x.id||'')}"><summary><span class="jvdot"></span>Working on it…${(x.steps||[]).length?`<em>${x.steps.length} step${x.steps.length>1?'s':''}</em>`:''}<i class="chev">${ic('chev')}</i></summary><ol>${(x.steps||[]).length?x.steps.map(l=>`<li>${esc(l.replace(/[\[\]]/g,'').trim())}</li>`).join(''):'<li class="mu">Waiting for the first step…</li>'}</ol></details>`:on?'Sent…':'Waiting for your laptop…'}</div>`}`).join(''):'<p class="hint">Type anything you’d say to JARVIS. Calendar and due-date questions are answered here instantly; everything else runs on your laptop.</p>';
  /* repaint only when something changed, and only follow new messages if you were already at the bottom (or just sent one) */
  if(html!==L._h){const near=L.scrollHeight-L.scrollTop-L.clientHeight<48;L._h=html;L.innerHTML=html;if((near||JV.stick)&&!JV.keepScroll)L.scrollTop=L.scrollHeight}
  JV.stick=false;JV.keepScroll=false;
  const sb=$('#jvStop');if(sb)sb.hidden=!run}
function openJarvis(){NAV_DIR=1;FORCE_MODE='m-bottom tall';openSheet(`${sheetHead('<em>JARVIS</em>')}${needSrv()}<div class="jv-st" id="jvSt"><i></i><span>Checking…</span></div><p class="small jv-note" id="jvNote"></p><div class="jv-log" id="jvLog"></div>
  <button class="jv-stop" id="jvStop" hidden>${ic('close')}Stop</button>
  <div class="jv-in"><input id="jvIn" placeholder="Ask JARVIS to do something" enterkeyhint="send" autocomplete="off"><button id="jvSend" aria-label="Send">${ic('send')}</button></div>
  <div class="jv-sugg">${['What’s on my calendar today?','What’s due this week?','Open Canvas in Opera','Open Outlook','Lock my laptop'].map(s=>`<button data-jvs="${esc(s)}">${esc(s)}</button>`).join('')}</div>
  <p class="small">Final submit, pay and send steps still need you to say "confirm" on the laptop.</p>`);jvLoad();clearInterval(JV.t);JV.t=setInterval(()=>{if(!$('#jvLog'))clearInterval(JV.t);else jvLoad()},5000)}
async function jvSend(t){t=(t||'').trim();if(!t)return;const i=$('#jvIn');if(i)i.value='';
  const loc=jvLocal(t);if(loc){JV.local.push({text:t,reply:loc,at:Date.now(),local:true});jvPaint();return}
  JV.log.push({text:t,state:'queued',at:Date.now()});jvPaint();
  try{await api('/jarvis/cmd',{method:'POST',body:JSON.stringify({text:t})});jvLoad()}catch(e){toast('Couldn’t send: '+e.message)}}
async function jvWake(mode,quiet){if(mode==='stop'){JV.stopAt=Date.now();JV.log.forEach(x=>{if(!x.reply&&(x.state==='running'||x.state==='queued')){x.state='error';x.reply='Stopped.'}});jvPaint()}if(mode==='restart'){JV.restartAt=Date.now();jvPaint()}try{await api('/jarvis/wake',{method:'POST',body:JSON.stringify({mode})});if(mode==='cancel'){JV.waking=null;JV.wakeAt=0;clearTimeout(JV.wakeT);jvPaint()}else if(mode!=='stop'){JV.waking=mode;JV.wakeAt=Date.now();clearTimeout(JV.wakeT);JV.wakeT=setTimeout(()=>{if(JV.waking&&!jvState().on){JV.waking=null;JV.wakeFail=Date.now();jvPaint()}},120000)}jvPaint();if(!quiet)toast(mode==='stop'?'Stopping…':mode==='restart'?'Restarting JARVIS…':'Starting JARVIS…');setTimeout(jvLoad,1500)}catch(e){toast('Couldn’t reach your server: '+e.message)}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-jarvis],#jvSend,[data-jvs],[data-jvwake],#jvStop');if(!b)return;e.stopImmediatePropagation();e.preventDefault();
  if(b.dataset.jarvis!==undefined)return openJarvis();if(b.id==='jvSend')return jvSend($('#jvIn').value);
  if(b.dataset.jvwake)return jvWake(b.dataset.jvwake);if(b.id==='jvStop')return jvWake('stop');jvSend(b.dataset.jvs)},true);
document.addEventListener('keydown',e=>{if(e.target.id==='jvIn'&&e.key==='Enter'){if(e.isComposing||e.keyCode===229)return;e.preventDefault();jvSend(e.target.value)}});
addEventListener('life-live',e=>{const m=e.detail||{};if(m.t==='jarvis'&&$('#jvLog'))jvLoad()});

/* ---------- Connections: encryption, photos, AI, social-media pause, reels, JARVIS, jobs ---------- */
const _openConn4=openConn;openConn=function(){_openConn4();if(!syncOn())return;const w=$('#sheetBody [data-panel="widget"]');if(!w)return;
  const cfg=SV.cfg||{};
  w.insertAdjacentHTML('afterend',`<div class="set-grp">Private &amp; smart</div>
    ${connRow('e2e','lock',`End-to-end encryption`,E2E.key?'On · the server only stores scrambled data':'Off · turn on so only your devices can read your data',!!E2E.key)}
    ${connRow('ai','sparkles','AI (free Gemini)','Food from a photo, reels into guides',lsGet('ishiros.aiok')==='1')}
    ${connRow('jarvis','bot','JARVIS','Send commands to your laptop',false)}
    ${connRow('jobs','job','Job emails','Applications from your Gmail labels',false)}
    ${connRow('reels','video','Reel saver','Share a reel → recipe or workout guide',false)}
    ${connRow('stopper','breathe','Social media pause','A breathing pause before Instagram & co.',false)}
    ${connRow('bus','bus','Bus times','NMG and CAS stops',true)}`);
  deEmoji($('#sheetBody'))};
const keyForm=(id,label,ph,note)=>`<label class="fld" for="${id}"><span>${label}</span><input id="${id}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${ph}"></label>${note?`<p class="small" style="margin-top:-8px">${note}</p>`:''}`;
const WURL=()=>(SYNC.url||'').replace(/\/+$/,'');
function openE2E(){NAV_DIR=1;openSheet(`${sheetHead('End-to-end <em>encryption</em>','conn')}
  <div class="pv"><span class="ico k-folder" style="width:64px;height:64px;border-radius:var(--r-l)">${ic('shieldlock')}</span></div>
  ${E2E.key?`<div class="notice">On. This device encrypts your entries, notebooks and server backups before they leave. Your server only stores scrambled copies of those.</div>
    <p class="small">Use the same passphrase on your iPad and laptop (Settings → Connections → End-to-end encryption). If you forget it, the server copy can’t be read. Your devices still have your data.</p>
    <div class="set-grp">Check a passphrase</div>
    <p class="small" style="margin-top:0">Type a passphrase to see if it’s the one this device uses. Nothing is changed or sent.</p>
    <label class="fld" for="e2eCk"><span>Passphrase</span><input id="e2eCk" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
    <div class="sh-actions"><button class="secondary" id="e2eCheck" style="flex:1">${ic('check')}Check passphrase</button></div>
    <p class="small" id="e2eMsg" role="status" aria-live="polite"></p>
    <div class="sh-actions"><button class="secondary" id="e2eForget" style="flex:1">Forget passphrase on this device</button></div>`
  :`<p class="small" style="margin-top:0">Pick a passphrase you’ll remember (4+ words is best). It never leaves your devices. If another device already uses encryption, type the same passphrase it uses.</p>
    <label class="fld" for="e2eP1"><span>Passphrase</span><input id="e2eP1" type="password" autocomplete="new-password" autocapitalize="off" spellcheck="false"></label>
    <label class="fld" for="e2eP2"><span>Same again</span><input id="e2eP2" type="password" autocomplete="new-password" autocapitalize="off" spellcheck="false"></label>
    <div class="sh-actions"><button class="primary" id="e2eOn" style="flex:1">${ic('lock')}Turn on</button></div>
    <p class="small" id="e2eMsg" role="status" aria-live="polite"></p>`}
  <p class="small">What stays readable on the server: reminder and schedule notification times, health numbers from Google (they come from Google, not this app), the Home-screen widget summary (the widget can’t decrypt) and quick-capture text from Shortcuts.</p>`)}
/* ---- passphrase → key, checked BEFORE it is used anywhere ----
   The typed passphrase is tried as typed, then with common slips fixed (spaces at the ends, first letter's case,
   smart quotes/dashes from the iPhone keyboard, Unicode form). Each try is one PBKDF2 run (~0.5 s). */
async function e2eDeriveForm(pass,server,form){
  if(form==='NFKC')return e2eDerive(pass,server);
  const enc=new TextEncoder(),salt=await crypto.subtle.digest('SHA-256',enc.encode('life-e2e-v1:'+String(server||'').replace(/\/+$/,'').toLowerCase()));
  const base=await crypto.subtle.importKey('raw',enc.encode(pass.normalize(form)),'PBKDF2',false,['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},base,256))}
function e2eVariants(p){
  const ascii=s=>s.replace(/[‘’‚‛′´]/g,"'").replace(/[“”„‟″]/g,'"').replace(/[‐-―−]/g,'-').replace(/…/g,'...').replace(/[   ]/g,' ');
  const flip=s=>{const i=s.search(/\S/);if(i<0)return s;const c=s[i],f=c===c.toUpperCase()?c.toLowerCase():c.toUpperCase();return f===c?s:s.slice(0,i)+f+s.slice(i+1)};
  const out=[],seen=new Set();
  const add=(s,why,form)=>{if(!s)return;const k=form+'\u0000'+s.normalize(form);if(seen.has(k))return;seen.add(k);out.push({s,why,form})};
  const t=p.trim(),A=ascii(p),At=ascii(t);
  const bases=[[p,''],[t,'without the spaces at the start or end'],[flip(p),'with the first letter’s case switched'],[flip(t),'trimmed and with the first letter’s case switched'],
    [A,'with plain quotes and dashes'],[At,'trimmed, with plain quotes and dashes'],[flip(A),'with plain quotes/dashes and the first letter’s case switched'],[flip(At),'trimmed, plain quotes/dashes, first letter’s case switched']];
  for(const[s,why]of bases)add(s,why,'NFKC');
  for(const[s,why]of bases)if(s.normalize('NFC')!==s.normalize('NFKC'))add(s,(why?why+', ':'')+'in the other Unicode form','NFC');
  return out}
/* true if `raw` opens the sealed box (a local CryptoKey only: nothing global changes) */
async function e2eOpens(raw,box){try{const k=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);await crypto.subtle.decrypt({name:'AES-GCM',iv:e2eUnb64(box.iv)},k,e2eUnb64(box.ct));return true}catch(e){return false}}
async function e2eFindKey(pass,server,test,progress){const vs=e2eVariants(pass);
  for(let i=0;i<vs.length;i++){if(progress)progress(i,vs.length);const raw=await e2eDeriveForm(vs[i].s,server,vs[i].form);if(await test(raw))return{raw,why:vs[i].why,tries:i+1};raw.fill(0)}
  return{raw:null,tries:vs.length}}
async function e2eStoreKey(raw){
  if(typeof e2eSetKey==='function')return e2eSetKey(raw);
  await e2eUse(raw);localStorage.setItem('ishiros.e2e',e2eB64(raw))}
async function e2eClear(){try{if(typeof e2eForget==='function')await e2eForget()}catch(x){}try{localStorage.removeItem('ishiros.e2e')}catch(x){}E2E.key=null;E2E.on=false}
const E2EFRESH={pass:''};
const e2eSay=(t,bad)=>{const m=$('#e2eMsg');if(m){m.innerHTML=bad?`<b style="color:var(--late)">${esc(t)}</b>`:esc(t)}};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-panel="e2e"],[data-panel="photos"],[data-panel="ai"],[data-panel="jarvis"],[data-panel="jobs"],[data-panel="reels"],[data-panel="stopper"],#e2eOn,#e2eForget,#e2eCheck,#e2eFresh,#aiSave,#aiTest,#jobsNow');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
  const p=b.dataset.panel;
  if(p==='e2e')return openE2E();
  if(b.id==='e2eForget'){arm(b,'Tap again — this device stops syncing until you enter it again',async()=>{await e2eClear();openE2E()});return}
  if(b.id==='e2eCheck'){const p1=($('#e2eCk')||{}).value||'';if(!p1){e2eSay('Type the passphrase to check first.',true);return}if(!E2E.key){openE2E();return}
    b.disabled=true;const lbl=b.innerHTML;b.textContent='Checking…';
    try{/* seal a throwaway value with this device's key; a passphrase is right if its key opens it */
      const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},E2E.key,new TextEncoder().encode('life-check'));
      const box={iv:e2eB64(iv),ct:e2eB64(ct)};
      const f=await e2eFindKey(p1,WURL(),raw=>e2eOpens(raw,box),(i,n)=>{e2eSay(`Checking… ${i+1} of ${n}`)});
      if(f.raw){f.raw.fill(0);e2eSay(f.why?`Close: it matches this device ${f.why}. Type it that way on your other devices.`:'Yes, that’s the passphrase this device uses.')}
      else e2eSay(`No, that isn’t the passphrase this device uses (also tried ${f.tries-1} common variations).`,true)}
    catch(x){e2eSay('Couldn’t check: '+x.message,true)}
    b.disabled=false;b.innerHTML=lbl;return}
  if(b.id==='e2eFresh'){const pass=E2EFRESH.pass;if(!pass){openE2E();return}
    arm(b,'Tap again to replace the server copy',async()=>{b.disabled=true;b.textContent='Encrypting…';
      try{const raw=await e2eDeriveForm(pass.trim(),WURL(),'NFKC');E2E.key=null;await e2eStoreKey(raw);
        const cur=await api('/sync');
        const p=await api('/sync',{method:'PUT',headers:{'X-Life-Device':DEVICE},body:JSON.stringify({base:cur.ver,doc:await e2eSeal(docForPush(db))})});
        SYNCST.ver=p.ver;SYNCST.keyBad=false;SYNCST.err='';E2EFRESH.pass='';
        try{await syncNotes(true)}catch(x){}cloudBackup(true);
        toast('Done. Your server now holds this device’s data. Use the same passphrase on your other devices.');openE2E()}
      catch(x){await e2eClear();e2eSay('Couldn’t start fresh, nothing was replaced: '+x.message,true);b.disabled=false;b.textContent='Start fresh with this device’s data'}});
    return}
  if(b.id==='e2eOn'){const a=$('#e2eP1').value,c=$('#e2eP2').value;if(a.trim().length<8){e2eSay('Use at least 8 characters.',true);return}if(a!==c){e2eSay('The two passphrases don’t match each other. Type them again.',true);return}
    b.disabled=true;const lbl=b.innerHTML;const reset=()=>{b.disabled=false;b.innerHTML=lbl};b.textContent='Checking…';
    /* 1) what's on the server now (another device may have turned encryption on first) */
    let r;try{r=await api('/sync')}catch(x){e2eSay('Couldn’t reach your server, so nothing was changed: '+x.message,true);reset();return}
    const box=r&&r.doc&&r.doc.e2e&&r.doc.iv&&r.doc.ct?r.doc:null;let raw=null,why='';
    try{
      if(box){/* 2) derive locally and test-open the server copy; the key is not used anywhere until this passes */
        const f=await e2eFindKey(a,WURL(),k=>e2eOpens(k,box),(i,n)=>{e2eSay(i?`Checking variations of what you typed… ${i+1} of ${n}`:'Checking your passphrase…')});
        if(!f.raw){await e2eClear();e2eSay(`The passphrase is wrong: it doesn’t open the data your other device encrypted (also tried ${f.tries-1} common variations: spaces, first-letter case, smart quotes). On a device where encryption is on, use “Check passphrase” to confirm the right one.`,true);
          E2EFRESH.pass=a;const m=$('#e2eMsg');if(m)m.insertAdjacentHTML('beforeend',`<div class="notice" style="margin-top:10px">Nobody has the old passphrase any more? Start fresh: this device’s data replaces the locked copy on your server, encrypted with the passphrase you just typed. Then type that same passphrase on your other devices; their data merges back in.</div><div class="sh-actions"><button class="secondary" id="e2eFresh" style="flex:1">Start fresh with this device’s data</button></div>`);
          reset();return}
        raw=f.raw;why=f.why}
      else{e2eSay('Making your key…');raw=await e2eDeriveForm(a.trim(),WURL(),'NFKC')}}
    catch(x){await e2eClear();e2eSay('Couldn’t make the key on this device: '+x.message,true);reset();return}
    /* 3) only now: store and switch on */
    try{E2E.key=null;await e2eStoreKey(raw)}catch(x){await e2eClear();e2eSay((box?'The passphrase is right, but this':'This')+' device couldn’t store the key, so encryption stays off: '+x.message,true);reset();return}
    e2eSay('Syncing…');let synced=true;try{await syncNow(true);if(typeof SYNCST!=='undefined'&&SYNCST.err)throw new Error(SYNCST.err)}catch(x){synced=false;e2eSay('Encryption is on and the passphrase is right, but the first sync failed: '+x.message+'. It will retry by itself.',true)}
    try{await syncNotes(true)}catch(x){}if(!box)cloudBackup(true);
    if(synced){toast(why?`Encrypted. Your passphrase matched ${why}.`:box?'Encrypted. This device can read your synced data.':'Encrypted. Enter the same passphrase on your other devices.');openE2E()}
    return}
  if(p==='ai'){NAV_DIR=1;openSheet(`${sheetHead('AI · <em>Gemini</em>','conn')}<p class="small" style="margin-top:0">Gemini’s free tier powers food-from-a-photo (Food → Log → AI) and the reel saver. Free-tier requests may be used by Google to improve its products.</p>
    <ol class="steps"><li>Open <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> and sign in.</li><li>Tap <b>Create API key</b> and copy it.</li><li>Paste it below. It’s stored on your server only, never in this app.</li></ol>
    ${keyForm('aiKey','Gemini API key',SV.cfg&&SV.cfg.geminiKey?'Saved (paste to replace)':'Paste here','')}<div class="sh-actions"><button class="primary" id="aiSave" style="flex:1">Save &amp; test</button>${SV.cfg&&SV.cfg.geminiKey?'<button id="aiTest" style="flex:1">Test key</button>':''}</div><p class="small" id="aiRes" aria-live="polite"></p>`);if(!SV.cfg)loadCfg();return}
  if(b.id==='aiSave'||b.id==='aiTest'){const k=b.id==='aiSave'?$('#aiKey').value.trim():'';if(b.id==='aiSave'&&!k){toast('Paste the key first');return}
    const out=$('#aiRes');b.disabled=true;if(out)out.textContent=k?'Saving and testing…':'Testing…';
    try{if(k)SV.cfg=await api('/config',{method:'PUT',body:JSON.stringify({geminiKey:k})});await api('/ai/test',{method:'POST',body:'{}'});lsSet('ishiros.aiok','1');if(out)out.innerHTML='<b style="color:var(--good)">Working.</b> Food → Log → AI is ready.';}
    catch(x){if(out)out.innerHTML='<b style="color:var(--late)">Not working:</b> '+esc(x.message)}b.disabled=false;return}
  if(p==='jarvis')return openJarvis();
  if(p==='jobs'){NAV_DIR=1;openSheet(`${sheetHead('Job <em>emails</em>','conn')}<p class="small" style="margin-top:0">Your Google Apps Script sends Life one line per email in your job labels: sender, subject, date and label. Never the body. Life turns them into applications in Work → Jobs and moves each one forward as interviews and rejections come in.</p>
    <ol class="steps"><li>Open your “Life Gmail sync” project at <a href="https://script.google.com" target="_blank" rel="noopener">script.google.com</a> (or create it).</li><li>Replace the code with the new <a href="${GH}apps-script/Gmail.gs" target="_blank" rel="noopener">Gmail.gs</a>, keeping your WORKER_URL and LIFE_KEY lines.</li><li>Choose <b>setup</b> → Run. The first run sends your whole job-email history; after that it checks every hour.</li></ol>
    <div class="sh-actions"><button class="secondary" id="jobsNow" style="flex:1">${ic('refresh')}Check now</button></div>`);return}
  if(b.id==='jobsNow'){await importJobs(true);toast('Checked');return}
  if(p==='reels'){NAV_DIR=1;openSheet(`${sheetHead('Reel <em>saver</em>','conn')}<p class="small" style="margin-top:0">Share a reel to “Save to Life” and Gemini turns it into a guide: recipes go to Ideas → Reels and your food library (with macros), workouts become a workout template.</p>
    <ol class="steps"><li>Open <b>Shortcuts</b> → <b>+</b> → name it <b>Save to Life</b> → (i) → turn on <b>Show in Share Sheet</b>, accepting <b>URLs</b> and <b>Media</b>.</li>
    <li>Add <b>Get Type</b> → <b>If</b> Type contains <code>URL</code>: <b>Get Contents of URL</b> <code>${esc(WURL())}/reels</code>, POST, header <code>X-Life-Key</code> = your key, JSON body <code>url</code> = Shortcut Input.</li><li>Under <b>Otherwise</b>: the same call but Request Body <b>File</b> = Shortcut Input.</li><li>Add <b>Show Notification</b> with the result.</li>
    <li>Instagram/TikTok: tap Share → <b>Save to Life</b>. If Instagram hides the caption, save or screen-record the reel and share the video from Photos instead. YouTube links work directly.</li></ol>`);return}
  if(p==='stopper'){const pu=`${location.origin}${location.pathname.replace(/[^/]*$/,'')}pause.html`;NAV_DIR=1;openSheet(`${sheetHead('Social media <em>pause</em>','conn')}
    <div class="pv"><i></i></div><p class="small" style="margin-top:0;text-align:center">When you open Instagram, TikTok or YouTube, your phone shows a 30-second breathing pause first. Then you choose to close it or go in for 10 minutes.</p>
    <div class="set-grp">Shortcut 1 · Life Allow</div><ol class="steps"><li>Shortcuts → <b>+</b> → name it exactly <b>Life Allow</b>.</li><li>Add <b>Text</b> with <b>Current Date</b> in it → <b>Save File</b> to <code>Shortcuts/life-pass.txt</code>, “Ask Where” off, Overwrite on.</li><li>Add <b>Open App</b> → Instagram (or whichever app).</li></ol>
    <div class="set-grp">Shortcut 2 · the pause</div><ol class="steps"><li>Shortcuts → <b>Automation</b> → <b>+</b> → <b>App</b> → choose Instagram, TikTok, YouTube → <b>Is Opened</b> → <b>Run Immediately</b>.</li>
    <li>Add <b>Get File</b> <code>Shortcuts/life-pass.txt</code> (Error If Not Found off) → <b>Get Dates from Input</b> → <b>Get Time Between Dates</b> (that date and Current Date, in Minutes).</li>
    <li>Add <b>If</b> minutes <b>is less than 10</b> → <b>Stop This Shortcut</b> → End If.</li>
    <li>Add <b>Open URLs</b>: <code>${esc(pu)}?app=Instagram</code></li>
    <li>Optional, to count pauses in Life: <b>Get Contents of URL</b> <code>${esc(WURL())}/screen</code>, POST, header <code>X-Life-Key</code>, JSON <code>app</code> = Instagram, <code>event</code> = paused.</li></ol>
    <p class="small">Apple doesn’t let Home-Screen web apps block other apps, so this uses Apple’s own Shortcuts. It’s free and runs on your phone.</p>`);return}
},true);
async function loadCfg(){try{SV.cfg=await api('/config')}catch(e){}}

/* ---------- replace a leaked key: two taps, then this device switches over; the rest are updated by hand ---------- */
document.addEventListener('click',async e=>{const b=e.target.closest('#keyNew');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
  if(!b.dataset.arm){b.dataset.arm='1';b.textContent='Tap again to replace the key everywhere';setTimeout(()=>{if(b.isConnected){delete b.dataset.arm;b.textContent='Make a new key (if this one leaked)'}},5000);return}
  b.disabled=true;b.textContent='Replacing…';
  try{const r=await api('/key/rotate',{method:'POST',body:'{}'});if(!r.key)throw new Error('no key');SYNC.key=r.key;saveSync();
    toast('New key saved on this device. Update your other devices, Gmail script, widget and JARVIS.');setTimeout(()=>location.reload(),2200)}
  catch(x){toast('Couldn’t replace it: '+x.message);b.disabled=false;delete b.dataset.arm;b.textContent='Make a new key (if this one leaked)'}},true);

/* ===================== JARVIS HUD: arc-reactor screen, talk to it (free: the phone's own speech recognition + voice) ===================== */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="jvhcss">
#jvHud{position:fixed;inset:0;z-index:80;display:flex;flex-direction:column;color:#F4EFE6;background:radial-gradient(90% 60% at 50% 32%,rgb(240 109 68 / .16),transparent 70%),radial-gradient(80% 60% at 50% 110%,rgb(46 125 82 / .32),transparent 70%),#070908;
  padding:calc(env(safe-area-inset-top,0px) + 10px) max(16px,env(safe-area-inset-right,0px)) calc(env(safe-area-inset-bottom,0px) + 12px) max(16px,env(safe-area-inset-left,0px));
  opacity:0;transform:scale(1.04);transition:opacity .35s ease,transform .45s cubic-bezier(.22,1,.36,1);font-family:var(--ui)}
#jvHud.on{opacity:1;transform:none}
#jvHud::before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgb(255 255 255 / .025) 0 1px,transparent 1px 3px),radial-gradient(circle at 50% 36%,transparent 0 30%,rgb(0 0 0 / .45) 75%)}
#jvHud>*{position:relative}
.jvh-top{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px;padding:4px 4px 0 2px}
.jvh-st{display:flex;align-items:center;gap:8px;margin:14px 2px 12px;font:500 11px/1.3 var(--mono);letter-spacing:.06em;text-transform:uppercase;color:rgb(244 239 230 / .6);min-height:34px}
.jvh-st span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jvh-st i{width:7px;height:7px;flex:none}
.jvh-st .jv-act{flex:none;height:32px;font:600 12.5px var(--ui);text-transform:none;letter-spacing:0;padding:0 12px;background:rgb(255 255 255 / .08);color:#F4EFE6;border:1px solid rgb(255 255 255 / .12)}.jvh-st .jv-act.pri{background:#86CFA0;color:#08140D;border:0}
.jvh-brand{font:700 13px/1 var(--mono);letter-spacing:.32em;color:#F06D44;text-shadow:0 0 12px rgb(240 109 68 / .6)}
.jvh-top .jv-st{flex:1;margin:0;font:400 11px/1.3 var(--mono);letter-spacing:.06em;text-transform:uppercase;color:rgb(244 239 230 / .6);min-height:0}
.jvh-top .jv-st i{width:7px;height:7px;flex:none}.jvh-top .jv-st span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.jvh-top .jv-act{height:30px;font-size:12px;padding:0 11px;background:rgb(255 255 255 / .08);color:#F4EFE6;border:1px solid rgb(255 255 255 / .12)}
.jvh-top .jv-act.pri{background:#86CFA0;color:#08140D;border:0}
.jvh-x{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:rgb(255 255 255 / .07);border:1px solid rgb(255 255 255 / .12);color:#F4EFE6}
.jvh-stage{flex:1 1 0;min-height:250px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:6px 0 10px}
.jvh-r{width:min(62vw,30vh,290px);aspect-ratio:1;position:relative;border-radius:50%;flex:none}
.jvh-r svg{width:100%;height:100%;overflow:visible}

.jvh-r g[class^=r]{transition:stroke .5s ease}
#jvHud.listen .r1,#jvHud.listen .r4{stroke:#86CFA0}#jvHud.listen .r2{stroke:#F06D44}#jvHud.listen .r3{stroke:#CFF5DC}
#jvHud.listen .core{filter:hue-rotate(100deg) saturate(1.1)}
#jvHud.think .r1,#jvHud.think .r4{stroke:#F2A65A}
.jvh-mode{transition:color .4s}#jvHud.think .jvh-mode{color:#F2A65A;text-shadow:0 0 10px rgb(242 166 90 / .5)}#jvHud.speak .jvh-mode{color:#F06D44;text-shadow:0 0 10px rgb(240 109 68 / .5)}
.jvh-r .core{transition:transform .3s;transform-box:view-box;transform-origin:100px 100px}
.jvh-r::before{content:"";position:absolute;inset:-12%;border-radius:50%;background:radial-gradient(closest-side,rgb(240 109 68 / .30),rgb(240 109 68 / .08) 55%,transparent 72%);transition:background .5s}
#jvHud.listen .jvh-r::before{background:radial-gradient(closest-side,rgb(134 207 160 / .32),rgb(134 207 160 / .08) 55%,transparent 72%)}
html.ix-on #flora,html.ix-on #mesh,html.ix-on #bgcurve,html.ix-on .dock,html.ix-on #scroller,html.jv-open #scroller,html.jv-open #flora,html.jv-open #mesh,html.jv-open #bgcurve,html.jv-open .dock{visibility:hidden}
@keyframes jvspin{to{transform:rotate(360deg)}}
@keyframes jvpulse{0%,100%{transform:scale(1)}50%{transform:scale(1.09)}}
#jvHud.listen .core{animation:jvpulse .8s ease-in-out infinite}#jvHud.speak .core{animation:jvpulse .5s ease-in-out infinite}#jvHud.think .core{animation:jvpulse 1.6s ease-in-out infinite}
.jvh-mode{font:400 11px var(--mono);letter-spacing:.3em;text-transform:uppercase;color:#86CFA0;text-shadow:0 0 10px rgb(134 207 160 / .5)}
.jvh-sub{min-height:2.7em;max-width:94%;text-align:center;font:italic 500 19px/1.35 var(--serif);color:#F4EFE6;opacity:.92;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;padding:0 4px 2px}
.jvh-log{flex:0 1 auto;max-height:22vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px;padding:10px;margin:0 0 10px;border-radius:var(--r-l);background:rgb(255 255 255 / .04);border:1px solid rgb(255 255 255 / .08);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.jvh-log:empty,.jvh-log:has(>.hint:only-child){display:none}
.jvh-log .jv-me{background:linear-gradient(135deg,#F06D44,#E0582F);color:#1A0D07}.jvh-log .jv-ai{background:rgb(255 255 255 / .08);color:#F4EFE6}
.jvh-log .jv-me,.jvh-log .jv-ai{font-size:14px;padding:8px 12px}
#jvHud .jv-stop{margin:0 0 10px}
#jvHud .jv-note{color:#F2A65A;text-align:center;font-size:12.5px;margin:0 0 8px}
.jvh-in{display:flex;gap:8px;align-items:center}
.jvh-in input{flex:1;min-width:0;height:50px;border-radius:var(--r-xl);border:1px solid rgb(255 255 255 / .14);background:rgb(255 255 255 / .06);color:#F4EFE6;padding:0 18px;font:500 15px var(--ui)}
.jvh-in input::placeholder{color:rgb(244 239 230 / .45)}
.jvh-mic,.jvh-in #jvSend{width:50px;height:50px;border-radius:50%;display:grid;place-items:center;flex:none}
.jvh-mic{background:radial-gradient(circle at 35% 30%,#FFB089,#F06D44 60%,#B9431F);color:#1A0D07;box-shadow:0 0 0 6px rgb(240 109 68 / .14),0 0 26px rgb(240 109 68 / .5)}
#jvHud.listen .jvh-mic{background:radial-gradient(circle at 35% 30%,#CFF5DC,#86CFA0 60%,#2E7D52);box-shadow:0 0 0 8px rgb(134 207 160 / .18),0 0 30px rgb(134 207 160 / .6)}
.jvh-in #jvSend{background:rgb(255 255 255 / .1);color:#F4EFE6}
#jvHud .jv-sugg{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-top:10px}#jvHud .jv-sugg::-webkit-scrollbar{display:none}
#jvHud .jv-sugg button{flex:none;background:rgb(255 255 255 / .06);border:1px solid rgb(255 255 255 / .1);color:#F4EFE6}

@media (prefers-reduced-motion:reduce){.jvh-r g{animation:none!important}}
/* toasts (Undo) show above the JARVIS screen */
#jvHud~.toast{z-index:90;bottom:calc(132px + env(safe-area-inset-bottom,0px))}
</style>`);
function jvReactor(){
  let t='';for(let i=0;i<72;i++){const a=i*5*Math.PI/180,l=i%6?92:88,c=Math.cos(a),s=Math.sin(a);t+=`<line x1="${(100+96*c).toFixed(2)}" y1="${(100+96*s).toFixed(2)}" x2="${(100+l*c).toFixed(2)}" y2="${(100+l*s).toFixed(2)}"/>`}
  let coils='';for(let i=0;i<10;i++){coils+=`<path d="M ${100+40*Math.cos(i*.628)} ${100+40*Math.sin(i*.628)} A 40 40 0 0 1 ${100+40*Math.cos(i*.628+.45)} ${100+40*Math.sin(i*.628+.45)}"/>`}
  return`<svg viewBox="0 0 200 200" aria-hidden="true"><defs><radialGradient id="jvCore"><stop offset="0" stop-color="#FFF7EC"/><stop offset=".35" stop-color="#FFC9A8"/><stop offset=".7" stop-color="#F06D44" stop-opacity=".85"/><stop offset="1" stop-color="#F06D44" stop-opacity="0"/></radialGradient></defs>
  <g class="r0" stroke="#F4EFE6" stroke-opacity=".38" stroke-width=".7">${t}</g>
  <g class="r1 glow" fill="none" stroke="#F06D44" stroke-width="2.6" stroke-linecap="round"><circle cx="100" cy="100" r="83" stroke-dasharray="46 10 8 10 2 10" /></g>
  <g class="r2 gl2" fill="none" stroke="#86CFA0" stroke-width="5" stroke-opacity=".75"><circle cx="100" cy="100" r="72" stroke-dasharray="1.6 3.2"/></g>
  <g class="r3" fill="none" stroke="#F2A65A" stroke-width="1.4"><circle cx="100" cy="100" r="61" stroke-dasharray="70 26 20 26"/><circle cx="100" cy="100" r="56" stroke-opacity=".35" stroke-dasharray="4 8"/></g>
  <g class="r4 glow" fill="none" stroke="#F06D44" stroke-width="9" stroke-opacity=".9">${coils}</g>
  <g class="core"><circle cx="100" cy="100" r="30" fill="url(#jvCore)"/><circle cx="100" cy="100" r="19" fill="none" stroke="#FFF2E4" stroke-opacity=".8" stroke-width="1.2"/>
  <text x="100" y="103.5" text-anchor="middle" font-family="Space Mono,monospace" font-size="8.5" font-weight="700" letter-spacing="1.6" fill="#2A1208">JARVIS</text></g></svg>`}
const SRC=window.SpeechRecognition||window.webkitSpeechRecognition;
const JH={rec:null,listening:false,heard:'',seen:new Set(),voice:null,lastSub:''};
function jvHudState(){const h=$('#jvHud');if(!h)return;const run=[...JV.log].some(x=>!x.reply&&(x.state==='running'||x.state==='queued')&&(x.at||0)>=JV.since&&Date.now()-(x.at||0)<6e5);
  const speaking=JH.playing||(typeof speechSynthesis!=='undefined'&&speechSynthesis.speaking);
  h.classList.toggle('listen',JH.listening);h.classList.toggle('think',!JH.listening&&run);h.classList.toggle('speak',!JH.listening&&!run&&speaking);
  const mic=$('#jvhMic');if(mic){mic.setAttribute('aria-pressed',String(!!JH.listening));mic.setAttribute('aria-label',JH.listening?'Stop listening':'Talk')}
  const m=$('#jvhMode');if(m&&!h.classList.contains('boot'))m.textContent=JH.listening?'Listening':run?'Working':speaking?'Speaking':'Standing by'}
function jvSay(text){try{if(typeof speechSynthesis==='undefined'||!text)return;if(speechSynthesis.speaking||speechSynthesis.pending)speechSynthesis.cancel();if(speechSynthesis.paused)speechSynthesis.resume();const u=new SpeechSynthesisUtterance(String(text).slice(0,400));
  const vs=speechSynthesis.getVoices();JH.voice=JH.voice||vs.find(v=>/Daniel|Arthur|en-GB/i.test(v.name+' '+v.lang)&&/en-GB/i.test(v.lang))||vs.find(v=>/en-GB/i.test(v.lang))||null;
  if(JH.voice)u.voice=JH.voice;u.lang=JH.voice?JH.voice.lang:'en-GB';u.rate=1.02;u.pitch=.92;u.onstart=u.onend=()=>jvHudState();speechSynthesis.speak(u);setTimeout(jvHudState,60)}catch(e){}}
function jvSub(t){const s=$('#jvhSub');if(s&&t!==JH.lastSub){JH.lastSub=t;s.textContent=t;try{s.animate([{opacity:0,transform:'translateY(6px)'},{opacity:.92,transform:'none'}],{duration:320,easing:'ease-out'})}catch(e){}}}
const _jvPaintH=jvPaint;jvPaint=function(){_jvPaintH();if(!$('#jvHud'))return;
  /* speak + subtitle replies that arrive while the screen is open */
  const all=[...JV.log,...JV.local];for(const x of all){const k=(x.id||x.at)+'|'+(x.reply?1:0);if(x.reply&&!JH.seen.has(k)){JH.seen.add(k);if(JH.armed){jvSub(x.reply);if(!JH.listening&&x.reply!=='Stopped.')jvSpeak(x.reply,x.local?null:x.id)}}}
  JH.armed=true;jvHudState()};
function jvListen(){
  if(JH.listening){jvFinish();return}
  if(!SRC){toast('Voice isn’t available here. Tap the text box and use the keyboard’s mic instead.');const i=$('#jvIn');if(i)i.focus();return}
  let wait=0;try{if(speechSynthesis.speaking){speechSynthesis.cancel();wait=300}}catch(e){}
  setTimeout(()=>{
    let r;try{r=new SRC()}catch(e){toast('Voice isn’t available here.');return}
    JH.rec=r;JH.done=false;JH.heard='';r.lang='en-US';r.interimResults=true;r.continuous=true;r.maxAlternatives=1;
    const bump=()=>{clearTimeout(JH.quiet);JH.quiet=setTimeout(jvFinish,1500)};
    r.onstart=()=>{JH.listening=true;JH.boost=1;jvSub('Listening…');jvHudState();clearTimeout(JH.cap);JH.cap=setTimeout(jvFinish,12000);JH.quiet=setTimeout(jvFinish,6000)};
    r.onresult=e=>{let t='';for(let i=0;i<e.results.length;i++)t+=e.results[i][0].transcript;JH.heard=t;JH.boost=1;jvSub(t);bump()};
    r.onerror=e=>{const m=e&&e.error;if(m==='not-allowed'||m==='service-not-allowed')jvSub('Allow the microphone and speech recognition for Life, then try again.');else if(m==='no-speech')jvSub('I didn’t catch that.');jvFinish()};
    r.onend=()=>jvFinish();
    try{r.start()}catch(e){JH.listening=false;jvHudState()}
  },wait)}
/* always ends: stop the recogniser, abort it if it hangs, then send what was heard (once) */
function jvFinish(){
  if(JH.done)return;JH.done=true;clearTimeout(JH.quiet);clearTimeout(JH.cap);
  const r=JH.rec;JH.listening=false;jvHudState();
  try{r&&r.stop()}catch(e){}setTimeout(()=>{try{r&&r.abort()}catch(e){}},500);
  const t=(JH.heard||'').trim();JH.heard='';if(t)setTimeout(()=>jvSend(t),120)}
/* the reactor spins by script so it can speed up and slow down smoothly: slow when idle, fast while you talk */
const JSPIN={a:[0,0,0,0,0],dir:[1,-1,1,-1,1],base:[5,14,22,32,9],speed:.35,raf:0,last:0};
function jvSpin(now){const h=$('#jvHud');if(!h){JSPIN.raf=0;return}
  const dt=Math.min(.05,(now-(JSPIN.last||now))/1000);JSPIN.last=now;
  const target=JH.listening?2.8*(1+(JH.boost||0)):h.classList.contains('think')?1.5:h.classList.contains('speak')?2:.35;
  JH.boost=Math.max(0,(JH.boost||0)-dt*1.5);JSPIN.speed+=(target-JSPIN.speed)*Math.min(1,dt*3);
  const gs=h.querySelectorAll('.jvh-r g[class^=r]');
  gs.forEach((g,i)=>{JSPIN.a[i]=(JSPIN.a[i]+JSPIN.dir[i]*JSPIN.base[i]*JSPIN.speed*dt)%360;g.setAttribute('transform',`rotate(${JSPIN.a[i].toFixed(2)} 100 100)`)});
  JSPIN.raf=requestAnimationFrame(jvSpin)}
openJarvis=function(){
  if($('#jvHud'))return;
  const h=document.createElement('div');h.id='jvHud';h.setAttribute('role','dialog');h.setAttribute('aria-modal','true');h.setAttribute('aria-label','JARVIS');JV.prevFocus=document.activeElement;
  h.innerHTML=`<div class="jvh-top"><span class="jvh-brand">J.A.R.V.I.S</span><button class="jvh-x" id="jvhX" aria-label="Close">${ic('close')}</button></div>
    ${syncOn()?'':`<p class="jv-note">Connect your server first (Settings → Connections).</p>`}
    <div class="jvh-stage"><div class="jvh-r" id="jvhR" aria-hidden="true">${jvReactor()}</div><div class="jvh-mode" id="jvhMode">Standing by</div><button class="jvh-hush" id="jvhHush" hidden aria-label="Stop speaking"><i></i>Stop speaking</button><button class="jvh-vbtn" id="jvhVoice" aria-label="Change voice">${ic('sparkles')}Voice</button><div class="jvh-vlist" id="jvhVlist" hidden></div><div class="jv-st jvh-st" id="jvSt"><i></i><span>Linking…</span></div><div class="jvh-sub" id="jvhSub">Tap the mic and talk.</div></div>
    <p class="jv-note" id="jvNote"></p><div class="jvh-log jv-log" id="jvLog"></div>
    <button class="jv-stop" id="jvStop" hidden>${ic('close')}Stop</button>
    <div class="jvh-in"><button class="jvh-mic" id="jvhMic" aria-label="Talk" aria-pressed="false">${ic('mic')}</button><input id="jvIn" placeholder="Or type a command" enterkeyhint="send" autocomplete="off"><button id="jvSend" aria-label="Send">${ic('send')}</button></div>
    <div class="jv-sugg">${['Brief me','Next bus','Start a 25 minute focus','What’s due this week?','Open Spotify','Lock my laptop'].map(s=>`<button data-jvs="${esc(s)}">${esc(s)}</button>`).join('')}</div>`;
  document.body.appendChild(h);
  /* modal: the page behind can't be reached by keyboard or screen reader while JARVIS is open */
  JV.inerted=[...document.body.children].filter(n=>n!==h&&!n.inert&&!/^(SCRIPT|STYLE|LINK)$/.test(n.tagName)&&!n.classList.contains('toast'));JV.inerted.forEach(n=>{n.inert=true});
  setTimeout(()=>{try{const m=h.querySelector('#jvhMic');if(m&&h.isConnected)m.focus({preventScroll:true})}catch(e){}},60);
  if(!JV.booted){JV.booted=1;h.classList.add('boot');const m=h.querySelector('#jvhMode');if(m)m.textContent='Initializing';setTimeout(()=>{h.classList.remove('boot');jvHudState()},1500)}JH.armed=false;JH.seen.clear();requestAnimationFrame(()=>h.classList.add('on'));JSPIN.last=0;if(!JSPIN.raf)JSPIN.raf=requestAnimationFrame(jvSpin);setTimeout(()=>document.documentElement.classList.add('jv-open'),380);
  jvLoad();clearInterval(JV.t);JV.t=setInterval(()=>{if(!$('#jvLog'))clearInterval(JV.t);else jvLoad()},4000);
  try{speechSynthesis&&speechSynthesis.getVoices()}catch(e){}
};
function closeJarvis(){const h=$('#jvHud');if(!h)return;try{JR.cancel&&(JR.on||JR.starting)&&JR.cancel()}catch(e){}JR.starting=false;(JV.inerted||[]).forEach(n=>{n.inert=false});JV.inerted=null;try{const f=JV.prevFocus;JV.prevFocus=null;if(f&&f.isConnected&&f.focus)f.focus({preventScroll:true})}catch(e){}try{typeof JA!=='undefined'&&JA.pause()}catch(e){}document.documentElement.classList.remove('jv-open');JH.done=true;clearTimeout(JH.quiet);clearTimeout(JH.cap);try{JH.rec&&JH.rec.abort()}catch(e){}JH.listening=false;try{speechSynthesis.cancel()}catch(e){}clearInterval(JV.t);h.classList.remove('on');setTimeout(()=>h.remove(),380)}
document.addEventListener('click',e=>{const b=e.target.closest('#jvhX,#jvhMic');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
  if(b.id==='jvhX')return closeJarvis();jvListen()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#jvHud'))closeJarvis()});

/* ===================== opening: "Welcome, Ishir" · a phone twirls in 3D showing the app · glowing curves orbit
   around it (passing behind AND in front) · the phone's screen grows into the real app. Classic intro kept as an option. ===================== */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="ixcss">
#ix{position:fixed;inset:0;z-index:95;overflow:hidden;background:radial-gradient(80% 55% at 50% 42%,rgb(240 109 68 / .20),transparent 70%),radial-gradient(90% 60% at 50% 105%,rgb(46 125 82 / .38),transparent 70%),#080A09;
  display:grid;place-items:center;transition:opacity .45s ease}
#ix canvas{position:absolute;inset:0;width:100%;height:100%}
#ix .ixs{position:relative;width:150px;height:310px;perspective:900px;z-index:2}
#ix .ixp{position:absolute;inset:0;transform-style:preserve-3d;will-change:transform}
#ix .ixf,#ix .ixb{position:absolute;inset:0;border-radius:34px;backface-visibility:hidden;-webkit-backface-visibility:hidden}
#ix .ixb{transform:rotateY(180deg);background:linear-gradient(145deg,#2A2D2A,#121412 60%,#1C1F1C);box-shadow:inset 0 0 0 2px #3A3F3A}
#ix .ixb::before{content:"";position:absolute;left:16px;top:16px;width:44px;height:44px;border-radius:var(--r-m);background:#0A0B0A;box-shadow:inset 0 0 0 2px #2F332F}
#ix .ixb::after{content:"";position:absolute;inset:0;border-radius:inherit;background:radial-gradient(circle at 50% 55%,rgb(240 109 68 / .5),transparent 18%)}
#ix .ixf{background:#0B0D0B;box-shadow:0 0 0 3px #2F332F,0 0 0 4px #4A504A,0 30px 70px rgb(0 0 0 / .6),0 0 60px rgb(240 109 68 / .18);overflow:hidden}
#ix .ixsc{position:absolute;inset:6px;border-radius:var(--r-xl);overflow:hidden;background:radial-gradient(120% 60% at 0 0,rgb(240 109 68 / .45),transparent 60%),radial-gradient(120% 60% at 100% 100%,rgb(46 125 82 / .6),transparent 60%),#0E110E}
#ix .ixsc i{position:absolute;display:block;border-radius:var(--r-s)}
#ix .ixisl{left:50%;top:7px;width:44px;height:13px;margin-left:-22px;border-radius:var(--r-xs)!important;background:#000}
#ix .k1{left:10px;right:10px;top:30px;height:96px;border-radius:var(--r-m)!important;background:linear-gradient(140deg,#5E7C63,#2C4234);box-shadow:inset 0 1px 0 rgb(255 255 255 / .2)}
#ix .k1::before{content:"";position:absolute;left:12px;top:16px;width:52px;height:52px;border-radius:50%;border:6px solid #F06D44;border-right-color:#F2A65A;border-bottom-color:rgb(255 255 255 / .15)}
#ix .k1::after{content:"";position:absolute;left:76px;right:12px;top:22px;height:6px;border-radius:3px;background:rgb(255 255 255 / .55);box-shadow:0 14px 0 rgb(255 255 255 / .3),0 28px 0 rgb(255 255 255 / .3)}
#ix .k2{left:10px;width:58px;top:134px;height:50px;background:rgb(255 255 255 / .08)}
#ix .k3{right:10px;width:58px;top:134px;height:50px;background:rgb(240 109 68 / .5)}
#ix .k4{left:10px;right:10px;top:192px;height:40px;background:rgb(255 255 255 / .07)}
#ix .k5{left:10px;right:44px;bottom:12px;height:26px;border-radius:var(--r-m)!important;background:rgb(255 255 255 / .1)}
#ix .k6{right:10px;bottom:12px;width:26px;height:26px;border-radius:50%!important;background:#F06D44}
#ix .ixsc::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgb(255 255 255 / .16) 45%,transparent 60%);transform:translateX(-120%);animation:ixsheen 1.2s .5s ease-in-out forwards}
@keyframes ixsheen{to{transform:translateX(120%)}}
#ix .ixw{position:absolute;left:0;right:0;top:calc(50% - 250px);text-align:center;z-index:3;font:500 clamp(30px,9vw,44px)/1.1 var(--serif);color:#F4EFE6;opacity:0;letter-spacing:-.01em}
#ix .ixw em{font-style:italic;color:#F06D44}
</style>`);
/* ===== opening v4: compositor-only. The vines/leaves are painted ONCE into three canvases (with glow), then only
   transform + opacity animate: they spiral in, curl, then spiral into the ring around your avatar. The cover fades,
   the background flares, and parts of Home light up in a wave. Covers the full screen (iOS reports a shorter height). ===== */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="ix4css">
#ix3{position:fixed;left:0;right:0;top:0;height:calc(100vh + 140px);height:calc(100lvh + 140px);z-index:2147483000;pointer-events:none;overflow:hidden;contain:strict}
#ix3 .bg{position:absolute;inset:0;background:radial-gradient(80% 50% at 50% 40%,rgb(240 109 68 / .16),transparent 70%),radial-gradient(90% 50% at 50% 95%,rgb(46 125 82 / .30),transparent 70%),#080A09}
#ix3 canvas{position:absolute;left:0;top:0;will-change:transform,opacity;opacity:0}
#ix3 .sh{position:absolute;left:50%;top:var(--ixh,50vh);width:min(120vw,560px);height:220px;margin:-110px 0 0 calc(min(120vw,560px) / -2);border-radius:50%;background:radial-gradient(closest-side,rgb(6 8 7 / .92),rgb(6 8 7 / .7) 55%,transparent 100%);opacity:0;will-change:opacity}
#ix3 .wl{position:absolute;left:0;right:0;top:calc(var(--ixh,50vh) - .55em);text-shadow:0 2px 18px rgb(0 0 0 / .9),0 0 2px rgb(0 0 0 / .8);text-align:center;font:500 clamp(28px,8.5vw,40px)/1.1 var(--serif);color:#F4EFE6;opacity:0;will-change:transform,opacity}
#ix3 .wl em{font-style:italic;color:#F06D44}
#ix3 .rg{position:absolute;border-radius:50%;border:2.5px solid #F2A65A;box-shadow:0 0 14px rgb(240 109 68 / .9),0 0 34px rgb(240 109 68 / .45),inset 0 0 12px rgb(240 109 68 / .6);opacity:0;will-change:transform,opacity}
#ixGlow{position:fixed;left:0;right:0;top:0;height:calc(100vh + 140px);height:calc(100lvh + 140px);z-index:4;pointer-events:none;opacity:0;will-change:opacity,transform;
  background:radial-gradient(60% 40% at 20% 10%,rgb(240 109 68 / .30),transparent 70%),radial-gradient(70% 45% at 85% 55%,rgb(134 207 160 / .20),transparent 70%),radial-gradient(80% 40% at 30% 100%,rgb(63 163 107 / .30),transparent 70%)}
.ixg{animation:ixgl 1.5s ease-out both}
@keyframes ixgl{0%{box-shadow:0 0 0 0 rgb(242 166 90 / 0)}25%{box-shadow:0 0 0 1px rgb(242 166 90 / .9),0 0 22px rgb(240 109 68 / .6)}100%{box-shadow:0 0 0 0 rgb(242 166 90 / 0),0 0 0 rgb(240 109 68 / 0)}}
.ixt{animation:ixtx 1.3s ease-out both}@keyframes ixtx{0%{text-shadow:0 0 14px rgb(240 109 68 / .9)}100%{text-shadow:none}}
</style>`);
function ixPaint(cv,W,H,L,cx,cy){
  const dpr=Math.min(W*H>700000?1.25:2,devicePixelRatio||1);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.width=W+'px';cv.style.height=H+'px';
  const x=cv.getContext('2d');if(!x)return;x.scale(dpr,dpr);x.lineCap='round';
  let seed=11+L*97;const r=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const C=[['#F06D44','240,109,68'],['#86CFA0','134,207,160'],['#F2A65A','242,166,90'],['#3FA36B','63,163,107']];
  for(let i=0;i<3;i++){const c=C[(i+L)%4],a=(i/3+L/9)*Math.PI*2+r()*.6,R=Math.max(W,H)*.8,q=Math.min(W,H)*(.16+r()*.2);
    const p=[[cx+Math.cos(a)*R,cy+Math.sin(a)*R],[cx+Math.cos(a+.8)*R*.5,cy+Math.sin(a+.8)*R*.5],[cx+Math.cos(a+1.7)*q*1.8,cy+Math.sin(a+1.7)*q*1.8],[cx+Math.cos(a+2.4)*q,cy+Math.sin(a+2.4)*q],[cx+Math.cos(a+3.3)*q*.45,cy+Math.sin(a+3.3)*q*.45]];
    const path=()=>{x.beginPath();x.moveTo(p[0][0],p[0][1]);x.bezierCurveTo(p[1][0],p[1][1],p[2][0],p[2][1],p[3][0],p[3][1]);x.quadraticCurveTo(p[4][0]+30,p[4][1]-20,p[4][0],p[4][1])};
    x.shadowColor=`rgba(${c[1]},.9)`;x.shadowBlur=16;x.strokeStyle=`rgba(${c[1]},.35)`;x.lineWidth=7;path();x.stroke();
    x.shadowBlur=6;x.strokeStyle=c[0];x.lineWidth=2.2;path();x.stroke();
    /* curl at the end */
    x.beginPath();x.arc(p[4][0],p[4][1],7+r()*6,0,Math.PI*1.5);x.lineWidth=1.8;x.stroke()}
  x.shadowBlur=10;
  for(let k=0;k<7;k++){const lx=W*(.08+r()*.84),ly=H*(.1+r()*.75),s=.9+r()*1.3,rot=r()*6.28;x.save();x.translate(lx,ly);x.rotate(rot);x.scale(s,s);
    x.shadowColor='rgba(134,207,160,.6)';x.fillStyle=r()<.55?'#2E7D52':'#86CFA0';x.beginPath();x.moveTo(0,0);x.bezierCurveTo(5,-7,16,-8,24,0);x.bezierCurveTo(16,8,5,7,0,0);x.fill();x.restore()}
  for(let k=0;k<10;k++){x.shadowColor='rgba(240,109,68,.9)';x.fillStyle=r()<.5?'#F06D44':'#F2A65A';x.beginPath();x.arc(W*r(),H*r(),1.2+r()*2.2,0,7);x.fill()}
}
/* ===================== intro v5: glass + splines + pixel art + pixel-wave reveal =====================
   One clock. Phase A (0..TA): waves draw in over a dark pixel grid, glass panes float up, a pixel-art sprout builds,
   greeting appears. Phase B (TA..T), everything at once: the dark dissolves as a wave of pixels from the centre
   (Home shows underneath), the sprout explodes, waves swell and fade, glass panes morph onto Home's cards,
   greeting flies into the header. Then the glow burst. */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="ix5css">
#ix3.ix5{background:none}
#ix3.ix5 canvas{position:absolute;left:0;top:0;opacity:1}
#ix3.ix5 .rg{position:absolute;box-sizing:border-box;border:2px solid rgb(255 236 214 / .9);border-radius:50%;box-shadow:0 0 18px rgb(255 176 122 / .55),inset 0 0 14px rgb(255 176 122 / .35);opacity:0;will-change:transform,opacity;z-index:3}
#ix3.ix5 .fb{position:absolute;border-radius:50%;background:radial-gradient(circle at 35% 30%,#FFD2B8,#F06D44 60%,#C94E2A);box-shadow:0 0 16px rgb(240 109 68 / .8),0 0 40px rgb(240 109 68 / .4);opacity:0;will-change:transform,opacity;z-index:3}
#ix3.ix5 .gp{position:absolute;left:0;top:0;border-radius:var(--r-xl);opacity:0;transform-origin:0 0;will-change:transform,opacity;overflow:hidden;
  background:linear-gradient(135deg,rgb(255 255 255 / .16),rgb(255 255 255 / .04) 55%,rgb(240 109 68 / .06));
  border:1px solid rgb(255 255 255 / .24);
  box-shadow:inset 0 1px 0 rgb(255 255 255 / .4),inset 0 -24px 48px rgb(240 109 68 / .12),inset 0 24px 48px rgb(134 207 160 / .08);
  background:linear-gradient(135deg,rgb(255 255 255 / .2),rgb(255 255 255 / .07) 55%,rgb(240 109 68 / .1))!important}
#ix3.ix5 .gp i{position:absolute;inset:-40%;will-change:transform;background:linear-gradient(115deg,transparent 42%,rgb(255 255 255 / .14) 50%,transparent 58%);transform:translateX(-12%)}
@keyframes ix5sh{0%{transform:translateX(-45%)}60%,100%{transform:translateX(45%)}}
#ix3.ix5 .wl{z-index:5}
</style>`);
const IX_SPRITE=[
"....ooo....",
"...oOOOo...",
"....ooo....",
".....s.....",
".gg..s..gg.",
"gGGg.s.gGGg",
"gGGGgsgGGGg",
".gGGgsgGGg.",
"..ggssgg...",
".....s.....",
"...aaaaa...",
"..aAAAAAa..",
"...aaaaa..."];
const IX_COL={o:'#F06D44',O:'#FFB07A',s:'#2E7D52',g:'#3FA36B',G:'#86CFA0',a:'#F2A65A',A:'#FFD08A'};
function ixRun(preview){
  if($('#ix3'))return;
  const W=innerWidth,H=innerHeight,cx=W/2,cy=H*.47;
  const TA=700,T=2300,MOVE=T-TA,EZ='cubic-bezier(.65,0,.35,1)';
  const ez=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,eo=k=>1-Math.pow(1-k,3),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
  const el=document.createElement('div');el.id='ix3';el.className='ix5';el.setAttribute('aria-hidden','true');
  el.innerHTML=`<canvas class="cv"></canvas><canvas class="fx"></canvas><div class="gp g3"><i></i></div><div class="gp g2"><i></i></div><div class="gp g1"><i></i></div><div class="rg"></div><div class="fb"></div><div class="wl"></div>`;
  el.style.background='#070908';document.body.appendChild(el);{const b0=document.getElementById('boot0');if(b0)b0.remove()}
  document.documentElement.classList.remove('ix-on');document.documentElement.classList.add('ix-run');window.__ixLive=true;
  try{splashBg.style.display='none';splash.style.display='none'}catch(e){}
  if(!preview){SC.style.opacity='1';SC.style.transition='none'}
  const HH=Math.max(H,el.getBoundingClientRect().height||H),dpr0=devicePixelRatio||1;
  const mk=(c,d)=>{c.width=Math.round(W*d);c.height=Math.round(HH*d);c.style.width=W+'px';c.style.height=HH+'px';const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);return x};
  const cv=el.querySelector('.cv'),fxc=el.querySelector('.fx'),M=mk(cv,Math.min(1.5,dpr0)),X=mk(fxc,1),P=X;
  /* backdrop: near-black with theme glows and a faint pixel dot grid, painted once */
  const S=Math.round(cl(W/28,14,26)),cols=Math.ceil(W/S),rows=Math.ceil(HH/S);
  const B=M;
  B.fillStyle='#070908';B.fillRect(0,0,W,HH);
  const rg=(x,y,r,c)=>{const g=B.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'rgba(0,0,0,0)');B.fillStyle=g;B.fillRect(0,0,W,HH)};
  rg(W*.15,HH*.12,W*.9,'rgba(240,109,68,.20)');rg(W*.9,HH*.85,W*.95,'rgba(46,125,82,.34)');rg(cx,cy,W*.6,'rgba(242,166,90,.08)');
  B.fillStyle='rgba(255,255,255,.07)';for(let i=0;i<=cols;i++)for(let j=0;j<=rows;j++)B.fillRect(i*S-.75,j*S-.75,1.5,1.5);
  /* every pixel cell gets a reveal moment: distance from the centre plus a little noise */
  const hash=(i,j)=>{let h=(i*374761393+j*668265263)^0x5bd1e995;h=(h^(h>>>13))*1274126177;return((h^(h>>>16))>>>0)/4294967295};
  const dmax=Math.hypot(Math.max(cx,W-cx),Math.max(cy,HH-cy)),cells=[];
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const x=i*S,y=j*S,d=Math.hypot(x+S/2-cx,y+S/2-cy)/dmax,n=hash(i,j);cells.push({x,y,rv:cl(d*.86+(n-.5)*.16,0,.98),n,i,j})}
  const grid=new Array(cols*rows);cells.forEach(c=>grid[c.i*rows+c.j]=c);cells.sort((a,b)=>a.rv-b.rv);let ptr=0;
  const TC=['240,109,68','134,207,160','242,166,90','63,163,107','255,176,122','156,214,126'];
  /* glass panes: centred, measured for the greeting */
  const g1=el.querySelector('.g1'),g2=el.querySelector('.g2'),g3=el.querySelector('.g3');
  const pw=Math.min(W-40,340),ph=Math.min(230,H*.3),P1={x:cx-pw/2,y:cy-ph/2,w:pw,h:ph},P2={x:Math.max(14,cx-pw*.6),y:cy-ph*.9,w:pw*.58,h:ph*.58},P3={x:Math.min(W-14-pw*.52,cx+pw*.1),y:cy+ph*.3,w:pw*.52,h:ph*.52};
  const place=(g,r)=>Object.assign(g.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});
  place(g1,P1);place(g2,P2);place(g3,P3);
  const A=(n,k,o)=>{try{return n&&n.animate(k,o)}catch(e){return null}};
  /* all three panes arrive together, on one curve (no 3D tilt: it rendered jagged on iPhone) */
  [[g3,-6],[g2,5],[g1,0]].forEach(([g,rot])=>{g.style.transformOrigin='50% 50%';A(g,[{opacity:0,transform:`translateY(28px) rotate(${rot*1.8}deg) scale(.94)`},
    {opacity:1,transform:`translateY(0) rotate(${rot}deg) scale(1)`}],{duration:TA*.9,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'})});
  /* two more things that land on Home: a ring (-> your avatar) and a warm dot (-> the + button) */
  const rgE=el.querySelector('.rg'),fbE=el.querySelector('.fb'),RR=Math.round(Math.min(pw,ph)*.19),R0={x:cx-RR,y:P1.y+ph*.3-RR,w:RR*2,h:RR*2},FD=14,F0={x:cx-FD/2,y:P1.y+ph*.78-FD/2,w:FD,h:FD};
  place(rgE,R0);place(fbE,F0);
  A(rgE,[{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'scale(1)'}],{duration:TA*.8,delay:TA*.25,easing:'cubic-bezier(.2,.8,.25,1)',fill:'both'});
  A(fbE,[{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'scale(1)'}],{duration:TA*.6,delay:TA*.45,easing:'cubic-bezier(.2,.8,.25,1)',fill:'both'});
  /* greeting: exact copy of #hi, centred under the sprite, then flown onto #hi */
  const wl=el.querySelector('.wl'),HI=()=>document.getElementById('hi'),hi0=HI();
  const rng=n=>{const r=document.createRange();r.selectNodeContents(n);return r.getBoundingClientRect()};
  const tvis=n=>{if(!n||!n.textContent.trim())return null;const r=rng(n);return r.width>0&&r.bottom>0&&r.top<innerHeight?r:null};
  let ox=0,oy=0,w0=1,h0=1;const gOK=!!tvis(hi0);
  if(gOK){const cs=getComputedStyle(hi0),em0=hi0.querySelector('em');wl.innerHTML=hi0.innerHTML;
    Object.assign(wl.style,{left:'0',top:'0',right:'auto',width:'max-content',whiteSpace:'nowrap',transformOrigin:'0 0',opacity:'0',fontFamily:cs.fontFamily,fontWeight:cs.fontWeight,fontStyle:cs.fontStyle,fontSize:cs.fontSize,lineHeight:cs.lineHeight,letterSpacing:cs.letterSpacing,color:cs.color});
    wl.querySelectorAll('br').forEach(n=>n.remove());wl.querySelectorAll('.gl').forEach(n=>n.style.display='inline-block');
    const em=wl.querySelector('em');if(em&&em0){const ec=getComputedStyle(em0);em.style.marginLeft=ec.marginLeft;em.style.color=ec.color;em.style.fontStyle=ec.fontStyle}}
  else wl.innerHTML=`Welcome, <em>${esc(firstName())}</em>`;
  const meas=()=>{const tf=wl.style.transform;wl.style.transform='none';const b=wl.getBoundingClientRect(),r=rng(wl);ox=r.left-b.left;oy=r.top-b.top;w0=Math.max(1,r.width);h0=Math.max(1,r.height);wl.style.transform=tf};
  if(gOK){meas();try{document.fonts&&document.fonts.ready.then(()=>{if(el.isConnected)meas()})}catch(e){}}
  const fs=parseFloat(wl.style.fontSize)||28,gy=P1.y+ph*.56;
  let fcnt=0,lastT=null,goB=false,glowed=false,homeOn=false,pre=null;const pdpr=Math.min(1.5,dpr0);
  let t0=performance.now();
  const FL=[];let fl0=0;
  const frame=now=>{if(fl0)FL.push(Math.round(now-fl0));fl0=now;if(now-t0>=T&&FL.length&&!preview){try{const s=FL.slice(2),sl=s.filter(x=>x>20);localStorage.setItem('ixperf',JSON.stringify({at:new Date().toISOString(),frames:s.length,avgFps:Math.round(1000*s.length/s.reduce((a,b)=>a+b,0)),slow:sl.length,worst:Math.max(...s),slowAt:FL.map((d,i)=>[d,FL.slice(0,i).reduce((a,b)=>a+b,0)]).filter(x=>x[0]>20).map(x=>x[1]+'ms:'+x[0]).join(' ')}))}catch(e){}FL.length=0}
    const _c0=performance.now();try{frame0(now)}finally{if(window.__ixProf)window.__ixProf.push([now-t0,performance.now()-_c0])}};
  const frame0=now=>{
    if(!el.isConnected){const h=HI();if(h)h.style.opacity='';return}
    const t=now-t0,pa=cl(t/TA,0,1),pb=t<TA?0:cl((t-TA)/MOVE,0,1),eb=ez(pb);
    if(t>=TA&&!goB){goB=true;phaseB()}
    /* ---- base canvas: unrevealed dark pixels, glowing front, twinkles, waves ---- */
    if(!pre&&t>=TA-200)premeasure();
    const LITE=false;   /* the per-frame pixel dissolve redrew a full-screen canvas every frame (the main source of intro lag on iPhone); the backdrop now fades on the GPU instead */
    if(!LITE)X.clearRect(0,0,W,HH);
    const rk=cl(pb/.8,0,1),front=pb>0?(rk<.5?2*rk*rk:1-Math.pow(-2*rk+2,2)/2)*1.06:-1;
    /* erase only the cells the wave front passed since the last frame */
    while(!LITE&&ptr<cells.length&&cells[ptr].rv<=front){const c=cells[ptr++];M.clearRect(c.x-.5,c.y-.5,S+1,S+1)}
    if(!LITE&&pb>0&&front<1.06){
      for(let q=ptr-1;q>=0&&cells[q].rv>front-.055;q--){const c=cells[q],k=1-(front-c.rv)/.055,z=(S-2)*k*k;X.fillStyle=`rgba(${c.n<.5?'255,176,122':'242,166,90'},${.2+.5*k})`;X.fillRect(c.x+S/2-z/2,c.y+S/2-z/2,z,z)}
      for(let q=ptr;q<cells.length&&cells[q].rv<=front+.03;q++){const c=cells[q],k=1-(c.rv-front)/.03;X.fillStyle=`rgba(255,238,216,${.15+.55*k})`;X.fillRect(c.x+1,c.y+1,S-2,S-2)}}
    /* ---- greeting ---- */
    const Sg=gOK?Math.min((pw-28)/w0,Math.max(1,Math.min(34,W*.08)/fs)):1;
    let s=Sg,Xg=cx-w0*s/2-ox*s,Yg=gy-h0*s/2-oy*s,o=1;
    if(t<TA){const k=eo(cl((t-TA*.35)/(TA*.65),0,1));o=k;Yg+=10*(1-k)}
    else if(gOK){const r=(lastT&&(++fcnt%6))?lastT:(tvis(HI())||lastT);if(r){lastT=r;const ebg=ez(cl(pb/.62,0,1)),st=r.width/w0;Xg+=(r.left-ox*st-Xg)*ebg;Yg+=(r.top-oy*st-Yg)*ebg;s+=(st-s)*ebg}}
    else o=1-eb;
    const h=HI();
    if(h&&h.style.transition!=='none')h.style.transition='none';
    if(gOK){if(t>T-200){const k=cl((t-(T-200))/200,0,1);o=1-k;if(h)h.style.opacity=String(k)}else if(h)h.style.opacity='0'}
    wl.style.opacity=String(o);wl.style.transform=`translate(${Xg}px,${Yg}px) scale(${s})`;
    if(t<T)requestAnimationFrame(frame);
    else{wl.style.opacity='0';if(h){h.style.opacity='';h.style.transition=''}window.__ixEnd=t;if(!glowed){glowed=true;ixGlowAll()}A(el,[{opacity:1},{opacity:0}],{duration:180,fill:'forwards'});setTimeout(done,190)}
  };
  /* measure where the panes will land a moment before the shatter, so the shatter frame does no layout work */
  function premeasure(){
    if(!homeOn){homeOn=true;document.documentElement.classList.remove('ix-on')}
    const dockTop=(document.querySelector('.dock .tabs')||{getBoundingClientRect:()=>({top:innerHeight})}).getBoundingClientRect().top;
    /* a card counts if its top is on screen above the dock; a tall card is cut at the dock, so the pane lands on the part you see */
    const box=n=>{const r=n&&n.getBoundingClientRect();if(!(r&&r.width>W*.4&&r.height>40&&r.top>=0&&r.top<dockTop-70))return null;
      const b=Math.min(r.bottom,dockTop-10);return{left:r.left,top:r.top,width:r.width,height:b-r.top,right:r.right,bottom:b}};
    const tg=[...document.querySelectorAll('#view .hero,#view .banner,#view .sec .card-s,#view .tiles,#view .chips')].map(n=>[n,box(n),getComputedStyle(n).borderRadius]).filter(x=>x[1]).sort((a,b)=>a[1].top-b[1].top);
    const used=new Set(),pick=()=>{for(const x of tg)if(!used.has(x[0])&&![...used].some(u=>u.contains(x[0])||x[0].contains(u))){used.add(x[0]);return x}return null};
    pre=[pick(),pick(),pick()];   /* a pane with no card of its own fades where it is (never stacks on another) */
  }
  function phaseB(){
    if(!el.isConnected)return;window.__ixB=performance.now()-t0;el.style.background='transparent';document.documentElement.classList.remove('ix-run');
    if(!pre)premeasure();
    /* glass panes morph exactly onto Home's cards (FLIP), then hand over */
    [[g1,P1,0,pre[0]],[g2,P2,5,pre[1]],[g3,P3,-6,pre[2]]].forEach(([g,src,rot,tx])=>{
      g.getAnimations().forEach(a=>a.cancel());
      if(!tx){A(g,[{opacity:1,transform:`rotate(${rot}deg)`},{opacity:0,transform:`rotate(${rot}deg) scale(.96)`}],{duration:500,easing:'cubic-bezier(.16,1,.3,1)',fill:'forwards'});return}
      const [n,r,br]=tx,R0=getComputedStyle(g).borderRadius||'28px';
      const gl=document.createElement('b');gl.style.cssText='position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;will-change:opacity;box-shadow:inset 0 0 0 1.5px rgb(255 214 170 / .85),inset 0 0 22px rgb(240 109 68 / .35)';g.appendChild(gl);
      const o={duration:900,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'};
      A(g,[{left:src.x+'px',top:src.y+'px',width:src.w+'px',height:src.h+'px',borderRadius:R0,transform:`rotate(${rot}deg)`,opacity:1,offset:0},
           {left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',borderRadius:br||'24px',transform:'rotate(0deg)',opacity:1,offset:.8},
           {left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',borderRadius:br||'24px',transform:'rotate(0deg)',opacity:0,offset:1}],o);
      A(gl,[{opacity:0},{opacity:0,offset:.5},{opacity:1,offset:.8},{opacity:0}],{duration:900,fill:'both'});
    });
    /* ring -> avatar, dot -> the + button: same glide, same clock */
    const flip=(n,src,tgt,rad,dur,delay)=>{n.getAnimations().forEach(a=>a.cancel());if(!tgt){A(n,[{opacity:1},{opacity:0}],{duration:MOVE*.5,easing:EZ,fill:'forwards'});return}
      place(n,{x:tgt.left,y:tgt.top,w:tgt.width,h:tgt.height});n.style.borderRadius=rad;
      const sx=src.w/tgt.width,sy=src.h/tgt.height;n.style.transformOrigin='0 0';
      A(n,[{transform:`translate(${src.x-tgt.left}px,${src.y-tgt.top}px) scale(${sx},${sy})`,opacity:1},{transform:'none',opacity:1,offset:.78},{transform:'none',opacity:0}],{duration:dur,delay,easing:'cubic-bezier(.16,1,.3,1)',fill:'forwards'})};
    const box=n=>{const r=n&&n.getBoundingClientRect();return r&&r.width>10&&r.bottom>0&&r.top<innerHeight?r:null};
    flip(rgE,R0,box(document.getElementById('avBtn')),'50%',980,40);
    flip(fbE,F0,box(document.querySelector('.dock .fab')),'50%',1050,90);
  }
  const done=()=>{if(!el.isConnected||window.__ixHold)return;el.remove();document.documentElement.classList.remove('ix-run');window.__ixLive=false;if(window.__ixPend){window.__ixPend=false;setTimeout(()=>render(false),60)}const h=HI();if(h)h.style.transition='';if(h)h.style.opacity='';if(!preview){SC.style.transition='';setTimeout(endSplash,1500)}};
  /* let Home and the overlay paint first (the expensive frame), then start every animation on one clock */
  const pre0=el.getAnimations({subtree:true});pre0.forEach(x=>x.pause());
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!el.isConnected)return;t0=performance.now();pre0.forEach(x=>x.play());requestAnimationFrame(frame)}));
  setTimeout(()=>{if(!glowed&&el.isConnected){glowed=true;try{ixGlowAll()}catch(e){}}done()},T+2500);
}
/* end of intro: a lot of Home lights up at once (one bloom, same moment), then fades.
   Halos are drawn on their own layer so the cards' glass/blur is never touched. */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="ixglocss">
#ixGlo{position:fixed;inset:0;z-index:2147482999;pointer-events:none;overflow:hidden}
#ixGlo i{position:absolute;box-sizing:border-box;opacity:0;will-change:opacity,transform}
.ixtg{animation:ixtg 1.8s cubic-bezier(.22,1,.36,1) both}
@keyframes ixtg{0%{text-shadow:0 0 0 rgb(240 109 68 / 0)}20%{text-shadow:0 0 10px rgb(255 176 122 / .95),0 0 26px rgb(240 109 68 / .7)}100%{text-shadow:0 0 0 rgb(240 109 68 / 0)}}
.ixsg{animation:ixsg 1.8s cubic-bezier(.22,1,.36,1) both}
@keyframes ixsg{0%{filter:none}20%{filter:drop-shadow(0 0 6px rgb(255 176 122 / .95)) drop-shadow(0 0 16px rgb(240 109 68 / .6))}100%{filter:none}}
@media (prefers-reduced-motion:reduce){#ixGlo{display:none}.ixtg,.ixsg{animation:none}}
</style>`);
function ixGlowAll(){
  try{
    const old=document.getElementById('ixGlo');if(old)old.remove();
    const vis=n=>{const r=n.getBoundingClientRect();return r.width>=16&&r.height>=16&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth&&getComputedStyle(n).visibility!=='hidden'?r:null};
    const sel='#avBtn,.top .ib,#view .hero,#view .card-s,#view .banner,#view .tile,#view .ts-tile,#view .chip,#view .pill,#view button,#view input,.dock .fab,.dock';
    const seen=new Set(),items=[];
    document.querySelectorAll(sel).forEach(n=>{if(seen.has(n)||n.closest('#ix3,#ixGlo'))return;seen.add(n);const r=vis(n);if(!r)return;const br=parseFloat(getComputedStyle(n).borderTopLeftRadius)||0;if(br<6)return;if(!n.matches('.dock,.dock *,#view .hero,#view .card-s')){const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!t||!(n===t||n.contains(t)))return}items.push([n,r])});
    const lay=document.createElement('div');lay.id='ixGlo';lay.setAttribute('aria-hidden','true');
    const C=['240 109 68','134 207 160','242 166 90','99 196 133'];
    items.slice(0,9).forEach(([n,r],i)=>{
      const c=C[i%4],big=r.width*r.height>40000,b=document.createElement('i');
      b.style.cssText=`will-change:opacity;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(n).borderRadius||'16px'};`+
        `border:2px solid rgb(${c} / 1);box-shadow:0 0 ${big?22:14}px rgb(${c} / .7),inset 0 0 ${big?18:10}px rgb(${c} / .35)`;
      lay.appendChild(b);
      try{b.animate([{opacity:0},{opacity:1,offset:.2},{opacity:.85,offset:.45},{opacity:0}],{duration:2000,easing:'cubic-bezier(.22,1,.36,1)',fill:'forwards'})}catch(e){}
    });
    document.body.appendChild(lay);setTimeout(()=>lay.remove(),2100);
    const tx=[...document.querySelectorAll('#hi')].filter(vis);
    const sv=[];
    tx.forEach(n=>{n.classList.remove('ixtg');void n.offsetWidth;n.classList.add('ixtg')});
    sv.forEach(n=>{n.classList.remove('ixsg');void n.offsetWidth;n.classList.add('ixsg')});
    setTimeout(()=>{tx.forEach(n=>n.classList.remove('ixtg'));sv.forEach(n=>n.classList.remove('ixsg'))},1900);
  }catch(e){}
}
const _runSplash4=runSplash;runSplash=function(){if((db.settings.intro||'orbit')==='classic')return _runSplash4();ixRun(false)};
document.addEventListener('click',e=>{if(e.target.closest('[data-introplay]')){e.preventDefault();e.stopImmediatePropagation();closeSheet();setTimeout(()=>ixRun(true),350)}},true);

/* greeting + name always on ONE line; the font shrinks only as much as needed to fit */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="hicss">#hi br{display:none}#hi em{margin-left:.26em}#hi{white-space:nowrap;overflow:visible}#hi .hl1,#hi em{display:inline}</style>`);
fitHello=function(){const h=$('#top .hello h1');if(!h)return;h.style.transition='none';h.style.fontSize='';
  const avail=h.parentElement?h.parentElement.clientWidth:h.clientWidth;if(!avail)return;
  const r=document.createRange();r.selectNodeContents(h);const w=r.getBoundingClientRect().width;
  if(w>avail){const fs=parseFloat(getComputedStyle(h).fontSize);h.style.fontSize=Math.max(13,fs*avail/w*.97).toFixed(1)+'px'}requestAnimationFrame(()=>h.style.transition='')};
/* a web font that arrives late changes the greeting's width after it was fitted: fit again whenever fonts finish loading */
try{document.fonts&&document.fonts.addEventListener&&document.fonts.addEventListener('loadingdone',()=>requestAnimationFrame(()=>fitHello()))}catch(e){}
(function(){const t=document.getElementById('top');if(!t||!window.MutationObserver)return;let last=t.classList.contains('float');
  new MutationObserver(()=>{const f=t.classList.contains('float');if(f!==last){last=f;requestAnimationFrame(()=>fitHello())}}).observe(t,{attributes:true,attributeFilter:['class']});
  /* the header animates between floating and normal; measuring mid-animation gave a too-big greeting that ran into the buttons.
     Re-fit whenever the greeting's box actually changes width and once the header's transitions finish. */
  const hb=t.querySelector('.hello');let lw=0,tm=0;const refit=()=>{clearTimeout(tm);tm=setTimeout(fitHello,60)};
  if(hb&&window.ResizeObserver)new ResizeObserver(es=>{const w=Math.round(es[0].contentRect.width);if(w!==lw){lw=w;refit()}}).observe(hb);
  t.addEventListener('transitionend',e=>{if(e.target===t||e.target.closest('.ib,.av,.hello'))refit()});})();
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="hgap">#top .hello{min-width:0;margin-right:10px}</style>`);

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="hwfix">
.hero.hasw>*:not(.hart):not(.hero-actions):not(.cbar):not(.mstats):not([class*=stat]):not(.hero-art){max-width:calc(100% - 96px)}
.hero.hasw>.cap:first-of-type,.hero.hasw>.cap{max-width:40%}
#jvHud .jvh-top{min-height:48px}
#jvHud .jvh-x{width:38px;height:38px}
#jvHud .jvh-st{margin:22px 2px 14px;flex-wrap:wrap;row-gap:10px}
#jvHud .jvh-st .jv-act{margin-left:auto}
</style>`);

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="jvfix2">
#jvHud .jvh-st{margin:2px 0 0;justify-content:center;flex-wrap:nowrap;gap:10px;min-height:32px;max-width:100%}
#jvHud .jvh-st span{flex:0 1 auto}
#jvHud .jvh-st .jv-act{margin-left:4px;height:30px}
</style>`);

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="topfix">.top.float::before{display:none!important}</style>`);

/* ===== wide screens (iPad / landscape / laptop): predictable grid instead of newspaper columns =====
   full-width: chips, hero, banners, week/timeline, notebooks, footers; everything else fills 2-3 even columns left to right */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="widegrid">
html:not([data-lay="port"]) .pane{columns:auto!important;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));column-gap:24px;row-gap:0;align-items:start;grid-auto-flow:row dense}
html:not([data-lay="port"]) .pane>*{grid-column:auto;min-width:0}
html:not([data-lay="port"]) .pane>.chips,html:not([data-lay="port"]) .pane>.hero,html:not([data-lay="port"]) .pane>.banner,html:not([data-lay="port"]) .pane>.qbar,
html:not([data-lay="port"]) .pane>.sprig,html:not([data-lay="port"]) .pane>.lay-wide,html:not([data-lay="port"]) .pane>.sec:has(.wk),html:not([data-lay="port"]) .pane>.sec:has(.abars),
html:not([data-lay="port"]) .pane>.sec:has(#nbStrip),html:not([data-lay="port"]) .pane>.sec:has(.nbs),html:not([data-lay="port"]) .pane>.sec:has(.fd-meal),html:not([data-lay="port"]) .pane>.tsum,
html:not([data-lay="port"]) .pane>:not(.sec):not(.card-s){grid-column:1/-1}
html:not([data-lay="port"]) .pane>.sec{margin-top:22px}
html:not([data-lay="port"]) .nbs{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))!important}
html:not([data-lay="port"]) .hero{padding:26px 28px 24px}
html:not([data-lay="port"]) .hart .h3d{right:34px;top:92px;width:70px;height:70px}
html:not([data-lay="port"]) .hart .hw{right:30px;top:18px;font-size:54px}
</style>`);

(document.body||document.head).insertAdjacentHTML('beforeend',`<style>.h3d .o{display:none}</style>`);

document.addEventListener('toggle',e=>{const d=e.target;if(!d.matches||!d.matches('details.jvsteps'))return;const id=d.dataset.jvid;if(d.open)JV.open.add(id);else JV.open.delete(id);JV.keepScroll=true},true);
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="jvsteps">
.jv-ai.wait{font-style:normal;opacity:1;min-width:62%}
.jvsteps summary{list-style:none;display:flex;align-items:center;gap:8px;cursor:pointer;font-style:italic;color:rgb(244 239 230 / .85)}
.jvsteps summary::-webkit-details-marker{display:none}
.jvsteps summary em{font:600 11px var(--mono);font-style:normal;color:#86CFA0;background:rgb(134 207 160 / .12);padding:2px 7px;border-radius:999px;margin-left:auto}
.jvsteps .chev{display:grid;place-items:center;width:20px;height:20px;transition:transform .3s cubic-bezier(.22,1,.36,1);margin-left:4px}.jvsteps .chev svg{width:14px;height:14px}
.jvsteps summary:not(:has(em)) .chev{margin-left:auto}
.jvsteps[open] .chev{transform:rotate(180deg)}
.jvdot{width:8px;height:8px;border-radius:50%;background:#F2A65A;box-shadow:0 0 10px #F2A65A;animation:jvdp 1s ease-in-out infinite;flex:none}
@keyframes jvdp{50%{opacity:.35}}
.jvsteps ol{margin:10px 0 2px;padding:0 0 0 2px;list-style:none;display:flex;flex-direction:column;gap:6px;max-height:34vh;overflow:auto;font:400 12px/1.45 var(--mono);color:rgb(244 239 230 / .78);counter-reset:s}
.jvsteps li{counter-increment:s;display:grid;grid-template-columns:22px 1fr;gap:4px;overflow-wrap:anywhere}
.jvsteps li::before{content:counter(s);color:#F06D44;font-weight:700}
.jvsteps li:last-child{color:#F4EFE6}
.jvsteps li.mu{opacity:.6}.jvsteps li.mu::before{content:"…"}
@keyframes jvsl{from{opacity:0;transform:translateY(4px)}}
.jv-act.busy svg{animation:jvrs .8s linear infinite}
@keyframes jvrs{to{transform:rotate(360deg)}}
.jv-act:active{transform:scale(.94)}.jv-act{transition:transform .15s ease,background .3s}
</style>`);

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="jvboot">
#jvHud.boot .jvh-r{animation:jvb 1.3s cubic-bezier(.22,1,.36,1) both}
#jvHud.boot .jvh-r g{animation:jvbg .9s ease-out both}
#jvHud.boot .jvh-r g:nth-of-type(1){animation-delay:.05s}#jvHud.boot .jvh-r g:nth-of-type(2){animation-delay:.18s}#jvHud.boot .jvh-r g:nth-of-type(3){animation-delay:.3s}
#jvHud.boot .jvh-r g:nth-of-type(4){animation-delay:.42s}#jvHud.boot .jvh-r g:nth-of-type(5){animation-delay:.54s}#jvHud.boot .jvh-r g:nth-of-type(6){animation-delay:.7s}
#jvHud.boot .jvh-r::after{content:"";position:absolute;left:-10%;right:-10%;height:2px;top:0;background:linear-gradient(90deg,transparent,#86CFA0,transparent);box-shadow:0 0 12px #86CFA0;animation:jvscan 1.1s ease-in-out .1s both}
#jvHud.boot .jvh-mode{animation:jvbt .3s steps(2) 4}
@keyframes jvb{0%{transform:scale(.55);opacity:0;filter:brightness(2.2)}55%{transform:scale(1.05);opacity:1}100%{transform:none;filter:none}}
@keyframes jvbg{from{opacity:0}to{opacity:1}}
@keyframes jvscan{0%{top:0;opacity:0}15%{opacity:1}85%{opacity:1}100%{top:100%;opacity:0}}
@keyframes jvbt{50%{opacity:.25}}
</style>`);

/* every tappable thing gets a tiny press motion. :where() has zero specificity, so anything that already
   defines its own transition or :active effect keeps it untouched. */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="pressfx">
:where(button,a.btn,label.pill,[role="button"],[data-open],[data-add],.chip,.tile,.navrow,.trow){transition:transform .16s cubic-bezier(.22,1,.36,1),filter .16s ease}
:where(button,a.btn,label.pill,[role="button"],[data-open],[data-add],.chip,.tile,.navrow,.trow):active{transform:scale(.965);filter:brightness(1.08)}
@media (prefers-reduced-motion:reduce){:where(button,[role="button"]):active{transform:none}}
</style>`);

/* ---------- camera flash (torch) for the barcode scanner and the AI food camera ---------- */
async function torchSet(video,on){const st=video&&video.srcObject;const tr=st&&st.getVideoTracks&&st.getVideoTracks()[0];if(!tr)throw new Error('Start the camera first');
  const cap=tr.getCapabilities?tr.getCapabilities():{};if(cap&&cap.torch===false)throw new Error('no torch');
  await tr.applyConstraints({advanced:[{torch:on}]});return on}
function torchBtn(id){return`<button type="button" class="torch" id="${id}" aria-pressed="false" aria-label="Flash">${ic('bolt')}<span>Flash</span></button>`}
document.addEventListener('click',async e=>{const b=e.target.closest('#scanTorch,#aicTorch');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
  const v=document.getElementById(b.id==='scanTorch'?'scanvid':'aicVid'),on=b.getAttribute('aria-pressed')!=='true';
  try{await torchSet(v,on);b.setAttribute('aria-pressed',String(on))}catch(x){toast(/first/.test(x.message)?x.message:'This phone doesn’t let web apps use the flash. Turn on the Flashlight in Control Center instead.')}},true);
/* scanner: add the flash button over the camera box */
const _flBodyT=flBody;flBody=function(){let h=_flBodyT();if(FL.tab==='scan')h=h.replace('<div class="frame"></div></div>','<div class="frame"></div>'+torchBtn('scanTorch')+'</div>');return h};
/* AI photo: an in-app camera with flash (the phone's own camera keeps its own flash button too) */
const AIC={stream:null,gen:0};
function aicStop(){AIC.gen++;try{AIC.stream&&AIC.stream.getTracks().forEach(t=>t.stop())}catch(e){}AIC.stream=null}
/* the camera never outlives its sheet: closing the sheet (any way) stops it */
try{const _closeSheetA=closeSheet;closeSheet=function(){aicStop();return _closeSheetA.apply(this,arguments)}}catch(e){}
setInterval(()=>{if(!AIC.stream)return;const v=document.getElementById('aicVid');if(!v||!v.isConnected||!v.offsetParent||v.closest('[hidden]'))aicStop()},1000);
document.addEventListener('click',async e=>{const b=e.target.closest('#aicOpen,#aicShot,#aicClose');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
  if(b.id==='aicOpen'){const box=$('#aicBox');if(!box)return;aicStop();const my=AIC.gen;box.hidden=false;
    try{const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280}},audio:false});
      const v=$('#aicVid');
      /* a second tap or a closed sheet while we waited: this stream is no longer wanted */
      if(my!==AIC.gen||!v||!v.isConnected){st.getTracks().forEach(t=>t.stop());return}
      AIC.stream=st;v.srcObject=st;await v.play()}
    catch(x){if(my!==AIC.gen)return;aicStop();const bx=$('#aicBox');if(bx)bx.hidden=true;toast('Camera not available here. Use “Take photo” instead.')}return}
  if(b.id==='aicClose'){aicStop();const box=$('#aicBox');if(box)box.hidden=true;return}
  if(b.id==='aicShot'){const v=$('#aicVid');if(!v||!v.videoWidth)return;const s=Math.min(1,800/Math.max(v.videoWidth,v.videoHeight)),c=document.createElement('canvas');c.width=Math.round(v.videoWidth*s);c.height=Math.round(v.videoHeight*s);
    c.getContext('2d').drawImage(v,0,0,c.width,c.height);AIF.img=c.toDataURL('image/jpeg',.74);AIF.items=null;AIF.err='';aicStop();flRefresh(false)}},true);
const _flBodyA=flBody;flBody=function(){let h=_flBodyA();if(FL.tab==='ai'&&!AIF.img)h=h.replace('<div class="aif-pick">',`<div class="aic" id="aicBox" hidden><video id="aicVid" playsinline muted></video>${torchBtn('aicTorch')}<div class="aic-bar"><button type="button" id="aicClose" aria-label="Close camera">${ic('close')}</button><button type="button" class="aic-shot" id="aicShot" aria-label="Take photo"></button><span></span></div></div><div class="aif-pick"><button type="button" class="aic-open" id="aicOpen">${ic('camera')}Camera + flash</button>`);if(FL.tab!=='ai')aicStop();return h};
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="torchcss">
.scanbox{position:relative}
.torch{position:absolute;right:12px;top:12px;z-index:3;display:flex;align-items:center;gap:6px;height:36px;padding:0 12px;border-radius:999px;background:rgb(0 0 0 / .5);color:#fff;font:700 12.5px var(--ui);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid rgb(255 255 255 / .2)}
.torch svg{width:16px;height:16px}.torch[aria-pressed="true"]{background:#F2C14E;color:#1A1205;border-color:transparent;box-shadow:0 0 18px rgb(242 193 78 / .6)}
.aic{position:relative;border-radius:var(--r-l);overflow:hidden;background:#000;margin-bottom:12px;aspect-ratio:3/4;max-height:52vh}
.aic video{width:100%;height:100%;object-fit:cover;display:block}
.aic-bar{position:absolute;left:0;right:0;bottom:12px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:0 16px}
.aic-bar button:first-child{width:40px;height:40px;border-radius:50%;background:rgb(0 0 0 / .5);color:#fff;display:grid;place-items:center}
.aic-shot{width:66px;height:66px;border-radius:50%;background:#fff;box-shadow:0 0 0 4px rgb(0 0 0 / .35),0 0 0 7px #fff}
.aif-pick{grid-template-columns:repeat(3,1fr)!important}
.aic-open{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;height:110px;border-radius:var(--r-l);border:1.5px dashed var(--line);background:var(--surface);font:700 13.5px var(--ui);color:var(--ink);text-align:center}.aic-open svg.i{width:26px;height:26px;color:var(--accent)}
</style>`);

(document.body||document.head).insertAdjacentHTML('beforeend',`<style>#aifGo{height:52px;min-height:52px;width:100%;display:flex;align-items:center;justify-content:center;gap:8px;border-radius:999px;margin-top:12px}</style>`);

/* iPhone only lets a page talk after it has spoken once during a tap: "unlock" the voice on every JARVIS tap */
function jvUnlockVoice(){try{if(typeof speechSynthesis==='undefined'||JH.unlocked)return;const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u);speechSynthesis.getVoices();JH.unlocked=true}catch(e){}}
document.addEventListener('pointerdown',e=>{if(e.target.closest('#jvHud,[data-jarvis]'))jvUnlockVoice()},true);
document.addEventListener('keydown',e=>{if(e.target&&e.target.id==='jvIn')jvUnlockVoice()},true);
try{if(typeof speechSynthesis!=='undefined')speechSynthesis.onvoiceschanged=()=>{JH.voice=null}}catch(e){}
/* the glow behind the reactor breathes while it listens, works or talks, and pulses once when you send a command */
const _jvSendP=jvSend;jvSend=async function(t){const r=$('#jvhR');if(r&&(t||'').trim()){r.classList.remove('kick');void r.offsetWidth;r.classList.add('kick')}return _jvSendP(t)};
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="jvglow">
.jvh-r::before{will-change:transform,opacity}
#jvHud.listen .jvh-r::before{animation:jvgl .9s ease-in-out infinite}
#jvHud.think .jvh-r::before{animation:jvgl 1.6s ease-in-out infinite}
#jvHud.speak .jvh-r::before{animation:jvgl .55s ease-in-out infinite}
.jvh-r.kick::before{animation:jvkick .9s cubic-bezier(.22,1,.36,1)}
@keyframes jvgl{0%,100%{transform:scale(1);opacity:.85}50%{transform:scale(1.18);opacity:1}}
@keyframes jvkick{0%{transform:scale(1);opacity:1}35%{transform:scale(1.35);opacity:1;filter:brightness(1.6)}100%{transform:scale(1);opacity:.85}}
</style>`);

/* JARVIS's real voice on the phone: the laptop sends its spoken reply (same calm British neural voice) and the phone
   plays it. Answers the phone makes itself, or if the audio isn't there, use the best built-in iPhone voice instead. */
const JA=new Audio();JA.preload='auto';JA.setAttribute('playsinline','');
const SILENT='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#jvHud,[data-jarvis]')||JH.aUnlocked)return;try{JA.src=SILENT;const p=JA.play();if(p)p.then(()=>{JH.aUnlocked=true}).catch(()=>{})}catch(x){}},true);
JA.onplay=()=>{JH.playing=true;jvHudState();if(JA.src!==SILENT&&typeof fmYield==='function')fmYield(true,JA)};
JA.onended=JA.onpause=()=>{const was=JH.playing;JH.playing=false;jvHudState();if(was&&typeof fmYield==='function')fmYield(false)};
async function jvSpeak(text,id){
  if(id&&syncOn()){try{const r=await fetch(SYNC.url.replace(/\/+$/,'')+'/jarvis/voice?id='+encodeURIComponent(id),{headers:{'X-Life-Key':SYNC.key}});
    if(r.ok){const b=await r.blob();if(b.size>200){if(JA.dataset.u)URL.revokeObjectURL(JA.dataset.u);const u=URL.createObjectURL(b);JA.dataset.u=u;JA.src=u;await JA.play();return}}}catch(e){}}
  jvSay(text)}
/* built-in fallback: a natural-sounding voice at normal pitch and pace (no more deep, slow robot) */
function jvPickVoice(){const vs=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));if(!vs.length)return null;
  const score=v=>(/premium/i.test(v.name)?40:/enhanced/i.test(v.name)?30:0)+(/en-GB/i.test(v.lang)?12:/en-US/i.test(v.lang)?6:0)+(/Daniel|Arthur|Oliver|Jamie|Malcolm|Evan|Nathan|Aaron/i.test(v.name)?10:0)-(/compact|eloquence|grandpa|grandma|bad news|bells|boing|bubbles|cellos|jester|organ|superstar|trinoids|whisper|wobble|zarvox|albert|fred|junior|ralph|kathy/i.test(v.name)?100:0);
  return vs.sort((a,b)=>score(b)-score(a))[0]}
jvSay=function(text){try{if(typeof speechSynthesis==='undefined'||!text)return;if(speechSynthesis.speaking||speechSynthesis.pending)speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(String(text).slice(0,400));const v=jvPickVoice();if(v){u.voice=v;u.lang=v.lang}else u.lang='en-GB';u.rate=1;u.pitch=1;
  u.onstart=u.onend=()=>jvHudState();speechSynthesis.speak(u);setTimeout(jvHudState,60)}catch(e){}};

/* replay a reply, stop speaking, and say why if the phone can't play the voice */
async function jvSpeak2(text,id){
  JH.why="";if(id&&syncOn()){for(let k=0;k<1;k++){try{const r=await fetch(SYNC.url.replace(/\/+$/,'')+'/jarvis/voice?id='+encodeURIComponent(id),{headers:{'X-Life-Key':SYNC.key}});
      if(r.ok){const b=await r.blob();if(b.size>200){if(JA.dataset.u)URL.revokeObjectURL(JA.dataset.u);const u=URL.createObjectURL(b);JA.dataset.u=u;JA.src=u;try{await JA.play();return}catch(e){JH.why='This app is blocking sound until you tap somewhere in JARVIS.'}}}
      else JH.why=r.status===404?'The laptop didn’t send its voice for this reply (restart JARVIS on the laptop).':'Voice download failed ('+r.status+').'}catch(e){JH.why='Couldn’t download the voice.'}
    break}}
  if(syncOn()){try{const r=await fetch(SYNC.url.replace(/\/+$/,'')+'/jarvis/tts',{method:'POST',headers:{'X-Life-Key':SYNC.key,'Content-Type':'application/json'},body:JSON.stringify({text:String(text).slice(0,600),voice:(SV.cfg&&SV.cfg.jarvisVoice)||''})});
    if(r.ok){const b=await r.blob();if(b.size>200){if(JA.dataset.u)URL.revokeObjectURL(JA.dataset.u);const u=URL.createObjectURL(b);JA.dataset.u=u;JA.src=u;try{await JA.play();return}catch(e){}}}}catch(e){}}
  if(typeof speechSynthesis==='undefined'){toast(JH.why||'This browser has no voice to speak with.');return}
  jvSay(text);setTimeout(()=>{try{if(!speechSynthesis.speaking&&!JH.playing&&JH.why)toast(JH.why)}catch(e){}},1500)}
jvSpeak=jvSpeak2;
function jvHush(){try{JA.pause();JA.currentTime=0}catch(e){}try{speechSynthesis.cancel()}catch(e){}JH.playing=false;jvHudState()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-jvplay],#jvhHush');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
  if(b.id==='jvhHush')return jvHush();jvHush();jvSpeak(b.dataset.jvtext,b.dataset.jvplay||null)},true);
setInterval(()=>{const h=$('#jvhHush');if(!h)return;const on=(JH.playing&&!JA.paused&&!JA.ended)||(typeof speechSynthesis!=='undefined'&&speechSynthesis.speaking);if(h.hidden===on)h.hidden=!on},250);
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="jvfix3">
#jvHud .jvh-stage{overflow:hidden;min-height:0}
#jvHud .jvh-sub{-webkit-line-clamp:2;font-size:clamp(15px,4.4vw,19px);min-height:0;max-height:2.8em;margin-bottom:4px}
#jvHud .jvh-r{width:min(58vw,27vh,270px)}
.jvh-hush{display:inline-flex;align-items:center;gap:7px;height:28px;padding:0 12px;border-radius:999px;background:rgb(255 255 255 / .08);border:1px solid rgb(255 255 255 / .14);color:#F4EFE6;font:600 12px var(--ui)}
.jvh-hush[hidden]{display:none}
.jvh-hush i{width:9px;height:9px;border-radius:2px;background:#F06D44;box-shadow:0 0 8px #F06D44}
.jv-ai{position:relative}
.jvplay{display:inline-grid;place-items:center;width:24px;height:24px;margin:-2px -4px -6px 8px;border-radius:50%;background:rgb(255 255 255 / .08);vertical-align:middle;color:#F2A65A}
.jvplay svg{width:12px;height:12px}
</style>`);

/* ===== JARVIS mic v2: record on the phone, transcribe with your free Gemini key on your server.
   (iPhone home-screen apps often listen with the built-in recogniser but never return the words.) ===== */
const JR={on:false};
function wavEncode(chunks,rate){let n=0;for(const c of chunks)n+=c.length;const b=new ArrayBuffer(44+n*2),v=new DataView(b);
  const w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);let o=44;
  for(const c of chunks)for(let i=0;i<c.length;i++,o+=2){const x=Math.max(-1,Math.min(1,c[i]));v.setInt16(o,x<0?x*0x8000:x*0x7fff,true)}return b}
async function jvRecord(){
  if(JR.on){JR.stop&&JR.stop();return}
  if(JR.starting)return;/* a second tap while the mic is still opening */
  if(!syncOn()){toast('Connect your server first');return}
  JR.starting=true;const hud=$('#jvHud');const gone=()=>!JR.starting||!hud||!hud.isConnected||!hud.classList.contains('on');
  JR.cancel=()=>{JR.starting=false};
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}catch(e){JR.starting=false;jvSub('Allow the microphone for Life, then try again.');return}
  if(gone()){JR.starting=false;try{stream.getTracks().forEach(t=>t.stop())}catch(e){}return}
  try{speechSynthesis.cancel()}catch(e){}try{JA.pause()}catch(e){}
  let ctx;try{const AC=window.AudioContext||window.webkitAudioContext;ctx=new AC();await ctx.resume()}catch(e){JR.starting=false;try{stream.getTracks().forEach(t=>t.stop());ctx&&ctx.close()}catch(x){}jvSub('Couldn’t open the microphone.');return}
  if(gone()){JR.starting=false;try{stream.getTracks().forEach(t=>t.stop());ctx.close()}catch(e){}return}
  JR.starting=false;
  const src=ctx.createMediaStreamSource(stream),proc=ctx.createScriptProcessor(4096,1,1),mute=ctx.createGain();mute.gain.value=0;
  const ratio=ctx.sampleRate/16000,chunks=[];let started=false,quiet=0,t0=performance.now(),done=false,peak=0;
  JR.on=true;JR.noise=null;JR.thr=0.01;JH.listening=true;JH.boost=1;jvSub('Listening… tap the mic again when you’re done');jvHudState();
  /* send=false (closed, cancelled, or nothing above the noise floor was heard): drop the audio, never transcribe it */
  const finish=async(send,quiet)=>{if(done)return;done=true;JR.on=false;JH.listening=false;try{proc.disconnect();src.disconnect();stream.getTracks().forEach(t=>t.stop());ctx.close()}catch(e){}jvHudState();
    if(quiet||!$('#jvHud'))return;
    const secs=chunks.reduce((t,c)=>t+c.length,0)/16000;if(!send||!started||secs<0.6){jvSub('I didn’t hear anything. Tap the mic, speak, then tap it again.');return}
    jvSub('Thinking…');const h=$('#jvHud');if(h)h.classList.add('think');
    try{const b=new Blob([wavEncode(chunks,16000)]);const url=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.replace(/^data:[^;]*/,'data:audio/wav'));f.readAsDataURL(b)});
      const r=await api('/ai/stt',{method:'POST',body:JSON.stringify({audio:url})});if(!$('#jvHud'))return;/* closed while transcribing: don't act */const t=cleanStr(r&&r.text,500);
      if(!t){jvSub('I didn’t catch that.');return}jvSub(t);jvSend(t)}
    catch(e){jvSub(/Gemini key|geminiKey|Connections → AI/i.test(e.message)?'Add your free Gemini key (Settings → Connections → AI) so I can understand speech.':'Couldn’t understand that: '+e.message)}finally{jvHudState()}};
  JR.stop=()=>finish(true);JR.cancel=()=>finish(false,true);
  proc.onaudioprocess=e=>{if(done)return;const d=e.inputBuffer.getChannelData(0);let sum=0;for(let i=0;i<d.length;i++)sum+=d[i]*d[i];const rms=Math.sqrt(sum/d.length);peak=Math.max(peak*.95,rms);
    const out=new Float32Array(Math.floor(d.length/ratio));for(let i=0;i<out.length;i++)out[i]=d[Math.floor(i*ratio)];chunks.push(out);
    const dt=d.length/ctx.sampleRate,thr=JR.thr;JR.noise=JR.noise==null?rms:Math.min(JR.noise*1.002+1e-5,Math.max(JR.noise*.98,rms));JR.thr=Math.max(0.004,(JR.noise||0)*2.6);if(rms>thr){started=true;quiet=0;JH.boost=Math.min(1.5,rms*25)}else if(started)quiet+=dt;
    const el=(performance.now()-t0)/1000;JR.el=el;if((started&&quiet>1.5)||el>15)finish(true);else if(!started&&el>10)finish(false)};
  src.connect(proc);proc.connect(mute);mute.connect(ctx.destination);
}
jvListen=jvRecord;

/* voice picker: all free Microsoft neural voices, used by the laptop and played on the phone */
const JVOICES=[['jarvis','JARVIS','The movie AI · offline on your laptop'],['en-US-AndrewMultilingualNeural','Andrew','Warm, natural'],['en-US-BrianMultilingualNeural','Brian','Relaxed, conversational'],['en-GB-RyanNeural','Ryan','British, crisp'],
  ['en-GB-ThomasNeural','Thomas','British, soft'],['en-US-ChristopherNeural','Christopher','Deep, steady'],['en-IE-ConnorNeural','Connor','Irish, friendly'],['en-US-AvaMultilingualNeural','Ava','Warm, female'],['en-GB-SoniaNeural','Sonia','British, female']];
document.addEventListener('click',async e=>{const b=e.target.closest('#jvhVoice,[data-jvvoice]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
  const L=$('#jvhVlist');if(!L)return;
  if(b.id==='jvhVoice'){if(!L.hidden){L.hidden=true;return}if(!SV.cfg)try{SV.cfg=await api('/config')}catch(x){}const cur=(SV.cfg&&SV.cfg.jarvisVoice)||'jarvis';
    L.innerHTML=JVOICES.map(([id,n,d])=>`<button data-jvvoice="${id}" class="${id===cur?'on':''}"><b>${n}</b><small>${d}</small>${id===cur?ic('check'):''}</button>`).join('');L.hidden=false;return}
  const v=b.dataset.jvvoice;try{SV.cfg=await api('/config',{method:'PUT',body:JSON.stringify({jarvisVoice:v})});L.hidden=true;toast('Voice changed. Saying hello in it…');
    await api('/jarvis/cmd',{method:'POST',body:JSON.stringify({text:'__voicetest'})});jvLoad()}catch(x){toast('Couldn’t change the voice: '+x.message)}},true);
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="jvvoice">
.jvh-vbtn{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 12px;border-radius:999px;background:rgb(255 255 255 / .06);border:1px solid rgb(255 255 255 / .12);color:rgb(244 239 230 / .85);font:600 12px var(--ui)}
.jvh-vbtn svg{width:13px;height:13px;color:#F2A65A}
.jvh-vlist{position:absolute;left:50%;top:50%;transform:translate(-50%,-30%);z-index:5;width:min(92%,360px);max-height:52vh;overflow:auto;padding:6px;border-radius:var(--r-l);background:rgb(20 22 20 / .96);border:1px solid rgb(255 255 255 / .12);box-shadow:0 20px 50px rgb(0 0 0 / .6);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px)}
.jvh-vlist[hidden]{display:none}
.jvh-vlist button{display:grid;grid-template-columns:1fr auto;align-items:center;width:100%;text-align:left;padding:10px 14px;border-radius:var(--r-m);color:#F4EFE6}
.jvh-vlist button b{font:700 15px var(--ui)}.jvh-vlist button small{grid-column:1;font:500 12px var(--ui);color:rgb(244 239 230 / .6)}
.jvh-vlist button svg{grid-row:1/3;grid-column:2;width:18px;height:18px;color:#86CFA0}
.jvh-vlist button.on{background:rgb(134 207 160 / .12)}
.jvh-stage{position:relative}
/* phone in landscape (short screen): small reactor, no voice button, status row with Start/Restart always visible */
@media (max-height:500px){
  #jvHud{padding-top:calc(env(safe-area-inset-top,0px) + 4px);padding-bottom:calc(env(safe-area-inset-bottom,0px) + 6px)}
  #jvHud .jvh-top{min-height:36px}
  #jvHud .jvh-stage{flex:0 0 auto;min-height:0;overflow:visible;flex-direction:row;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px 12px;padding:2px 0 6px}
  #jvHud .jvh-r{width:54px!important;height:54px}
  #jvHud .jvh-r::before{inset:-6%}
  #jvHud .jvh-vbtn{display:none}
  #jvHud .jvh-mode{order:1}
  #jvHud .jvh-st{order:2;flex:0 1 auto;margin:0;min-height:30px}
  #jvHud .jvh-hush{order:3}
  #jvHud .jvh-sub{order:4;flex:1 1 100%;-webkit-line-clamp:1;max-height:1.4em;font-size:15px;margin:0}
  #jvHud .jvh-log{max-height:26vh;margin-bottom:6px}
  #jvHud .jv-sugg{margin-top:6px}
  #jvHud .jvh-in input,#jvHud .jvh-mic,#jvHud .jvh-in #jvSend{height:44px}
  #jvHud .jvh-mic,#jvHud .jvh-in #jvSend{width:44px}
}
</style>`);

/* ===================== JARVIS on the phone: Life actions by voice, morning briefing, and a brain for when the laptop is off ===================== */
const jvNorm=s=>String(s||'').toLowerCase().replace(/[’‘']/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const JV_STOP=new Set('the my a an to as for and of off on in at it its this that please item task todo habit reminder today'.split(' '));
const jvWords=s=>{const w=jvNorm(s).split(' ').filter(Boolean),m=w.filter(x=>!JV_STOP.has(x));return m.length?m:w};
const jvStem=w=>w.length>4&&/ies$/.test(w)?w.slice(0,-3)+'y':w.length>3&&/s$/.test(w)&&!/ss$/.test(w)?w.slice(0,-1):w;
function jvWordEq(a,b){a=jvStem(a);b=jvStem(b);if(a===b)return true;const[x,y]=a.length<=b.length?[a,b]:[b,a];return x.length>=5&&y.startsWith(x)&&x.length/y.length>=.6}
/* how well a spoken name fits an item's name: 1 = same words. all = every meaningful spoken word is in the name. */
function jvScore(q,name){const nq=jvNorm(q),nn=jvNorm(name);if(!nq||!nn)return{s:0,all:false,any:false};if(nq===nn)return{s:1,all:true,any:true};
  const qw=jvWords(q),nw=jvWords(name),qh=qw.filter(w=>nw.some(v=>jvWordEq(w,v))).length,nh=nw.filter(v=>qw.some(w=>jvWordEq(w,v))).length;
  return{s:.6*qh/qw.length+.4*nh/nw.length,all:qh===qw.length,any:qh>0}}
const JV_MIN=.8;
/* strict lookup: a hit needs every meaningful word to match and a score of 0.8+, and must clearly beat any other hit.
   Otherwise no hit, plus up to 3 near misses to offer as "Did you mean …?" */
function jvFind(q,list,get,min=JV_MIN){const sc=[];for(const x of list||[]){const n=get(x);if(!n)continue;const r=jvScore(q,n);if(r.any)sc.push({x,n:String(n),s:r.s,all:r.all})}
  sc.sort((a,b)=>b.s-a.s);const ok=sc.filter(c=>c.all&&c.s>=min);
  if(ok.length){/* any other item that also contains every spoken word and scores close makes it ambiguous */
    const top=ok[0],rivals=sc.filter(c=>c!==top&&c.all&&top.s-c.s<.15&&jvNorm(c.n)!==jvNorm(top.n));
    if(!rivals.length)return{hit:top.x,name:top.n,alts:[]};
    return{hit:null,alts:[top,...rivals].slice(0,3)}}
  return{hit:null,alts:sc.filter(c=>c.s>=.3).slice(0,2)}}
function jvMatch(q,list,get){return jvFind(q,list,get).hit}
const jvOpenItems=()=>db.entries.filter(e=>(e.type==='task'||e.type==='reminder')&&!e.done);
function jvClock(t){if(!t)return'';const m=/^(\d{1,2}):(\d{2})$/.exec(t);if(!m)return t;return fmtT(`${m[1].padStart(2,'0')}:${m[2]}`)}
function jvBusLine(route){const c=busCfg().find(x=>x.route===route);const nx=busNext(route);if(!c)return`No ${route} stop is set.`;
  if(!nx)return`No ${route} buses listed right now at ${c.name||'your stop'}.`;const m=Math.max(0,Math.round((nx-Date.now())/6e4));
  return`Next ${route} at ${c.name||'your stop'} in ${m} minute${m===1?'':'s'}, at ${new Date(nx).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}.`}
/* every Life change JARVIS makes returns an undo, shown as an Undo toast */
function jvStartFocus(min,label){
  if(FOCUS())return{text:'A focus session is already running. Finish or end it first, then ask again.'};
  const p=PS(),id=uid();label=cleanStr(label,60);
  db.focusNow={id,started:Date.now(),label:label||'Focus',ref:'',mode:'single',cfg:{...p,mode:'single',single:min},phase:'focus',round:1,pStart:Date.now(),paused:null,focusMs:0,done:0};
  save();pushSchedule(true);render(false);
  return{text:`Started a ${min}-minute focus${label?' on '+label:''}.`,undo:()=>{const f=FOCUS();if(!f||f.id!==id)return;if(typeof finishFocus==='function')finishFocus(true);else{db.focusNow=null;save();pushSchedule(true);render(false)}}}}
const jvTargets=()=>[...jvOpenItems().map(e=>({k:'task',e,n:e.title})),...habits().map(h=>({k:'habit',e:h,n:h.name}))];
function jvApply(t){
  if(t.k==='task'){const id=t.e.id,e=find(id);if(!e||e.done)return{text:`“${t.e.title}” is already done.`};setDone(id,true,null);return{text:`Done. Marked “${e.title}” complete.`,undo:()=>setDone(id,false,null)}}
  const h=t.e,td=today(),L=hlog();L[td]=L[td]||{};const prev=L[td][h.id];L[td][h.id]=Math.min(h.target||1,hCount(h,td)+1);save();render(false);
  return{text:`Ticked ${h.name}${(h.target||1)>1?` (${L[td][h.id]} of ${h.target})`:''}.`,undo:()=>{const L2=hlog();L2[td]=L2[td]||{};if(prev)L2[td][h.id]=prev;else delete L2[td][h.id];save();render(false)}}}
/* only: 'habit' to look at habits only. soft: no "did you mean", just null when nothing fits */
function jvComplete(title,only,soft){const list=jvTargets().filter(x=>!only||x.k===only),f=jvFind(title,list,x=>x.n);
  if(f.hit)return jvApply(f.hit);if(soft)return null;
  if(f.alts.length===1){const a=f.alts[0];JV.pending={k:a.x.k,id:a.x.e.id,at:Date.now()};return{text:`Did you mean “${a.n}”? Say “yes” to ${a.x.k==='habit'?'tick it':'mark it done'}.`,ask:true}}
  if(f.alts.length>1)return{text:`Did you mean ${f.alts.map(a=>`“${a.n}”`).join(' or ')}? Say the full name, like “mark ${f.alts[0].n} done”.`,ask:true};
  return{text:`I couldn’t find “${title}” in your open tasks or habits.`}}
function jvConfirm(){const p=JV.pending;JV.pending=null;if(!p||Date.now()-p.at>120000)return null;
  const t=jvTargets().find(x=>x.k===p.k&&x.e.id===p.id);return t?jvApply(t):{text:'That one’s already done.'}}
async function jvSetStop(route,name){route=cleanStr(route,8).toUpperCase();name=cleanStr(name,80);if(!/^[A-Z0-9]{1,8}$/.test(route)||!name)return{text:'Say which bus and which stop, like “set the NMG stop to Red Maple”.'};
  try{const r=await api('/bus/stops?route='+encodeURIComponent(route));const s=jvFind(name,Array.isArray(r.stops)?r.stops:[],x=>x&&x.name,.5).hit;
    if(!s)return{text:`I couldn’t find one ${route} stop called “${name}”.`};const prev=db.settings.bus?JSON.parse(JSON.stringify(db.settings.bus)):null;
    const st={route,stop:cleanStr(s.code,20),name:cleanStr(s.name,80)};db.settings.bus=busCfg().map(c=>c.route===route?st:c);if(!db.settings.bus.some(c=>c.route===route))db.settings.bus.push(st);
    save();delete BUS[route];busTick(true);
    return{text:`${route} stop set to ${st.name}.`,undo:()=>{if(prev)db.settings.bus=prev;else delete db.settings.bus;save();delete BUS[route];busTick(true)}}}
  catch(e){return{text:'Couldn’t reach the bus service: '+e.message}}}
/* morning briefing, written to be spoken */
function jvBriefing(){const td=today(),h=new Date().getHours(),g=db.settings,parts=[];
  parts.push(`${h<12?'Good morning':h<17?'Good afternoon':'Good evening'}, ${firstName()}.`);
  const R=readiness&&readiness();if(R)parts.push(`Readiness is ${R.score}: ${R.label.toLowerCase()}.`);
  const nm=new Date().getHours()*60+new Date().getMinutes();
  const it=dayItems(td).filter(e=>!e.allDay).map(e=>{const t=e.type==='meeting'?e.time:e.start;return{e,m:toMin(t),t}}).filter(x=>x.m!=null&&x.m>=nm-5).sort((a,b)=>a.m-b.m);
  if(it.length)parts.push(`You have ${it.length} thing${it.length>1?'s':''} left today. Next is ${it[0].e.title||'an event'} at ${fmtT(it[0].t)}${it.length>1?`, then ${it[1].e.title||'another'} at ${fmtT(it[1].t)}`:''}.`);else parts.push('Your calendar is clear for the rest of today.');
  const due=jvOpenItems().filter(e=>e.due&&e.due<=td),urg=jvOpenItems().filter(e=>+e.urg===3);
  if(due.length)parts.push(`${due.length} item${due.length>1?'s are':' is'} due${due.some(e=>e.due<td)?' or overdue':''}: ${due.slice(0,3).map(e=>e.title).join(', ')}.`);
  if(urg.length)parts.push(`High priority: ${urg.slice(0,2).map(e=>e.title).join(' and ')}.`);
  const food=of('food').filter(e=>e.date===td),k=Math.round(sumKcal(food)),p=Math.round(sumProt(food));
  parts.push(k?`You've had ${k} calories and ${p} grams of protein, ${Math.max(0,g.kcal-k)} calories left.`:`Nothing logged yet today; your target is ${g.kcal} calories and ${g.protein} grams of protein.`);
  const nx=busNext('NMG');if(nx){const m=Math.max(0,Math.round((nx-Date.now())/6e4));parts.push(`The next NMG bus is in ${m} minute${m===1?'':'s'}.`)}
  const hs=habits().filter(x=>hCount(x,td)<(x.target||1));if(hs.length)parts.push(`Still to do: ${hs.slice(0,3).map(x=>x.name.toLowerCase()).join(', ')}.`);
  return parts.join(' ')}
/* free, instant commands the app understands itself. Only explicit forms count ("mark X done", "tick X", "tick off X",
   "check off X", "I took/drank my X" for habits); anything else returns null and goes to the AI or the laptop. */
function jvIntent(t){const q=jvQ(t);let m;if(!q)return null;
  if(/^(?:yes|yeah|yep|yup|yes please|correct|that one|do it|right)$/.test(q))return{k:'yes'};
  if(/^(?:brief me|morning briefing|briefing|good morning|what'?s my day(?: look like)?|give me (?:a|my) (?:rundown|briefing))$/.test(q)||
     (/\b(?:brief|briefing|rundown)\b/.test(q)&&q.split(/\s+/).length<=8&&!/\b(?:email|send|write|draft|text|message|slack|teams|doc|document|report)\b/.test(q)))return{k:'brief'};
  if((m=/^(?:mark|set)\s+(.+?)\s+(?:as\s+)?(?:done|complete|completed|finished)$/.exec(q)))return{k:'complete',what:m[1]};
  if((m=/^(?:tick|tick off|check off|cross off)\s+(.+?)(?:\s+(?:as\s+)?(?:done|complete|completed|finished))?$/.exec(q)))return{k:'complete',what:m[1]};
  if((m=/^i(?: just)? (?:took|drank) (?:my |the )?(.+)$/.exec(q))&&!/\b\d/.test(m[1]))return{k:'habit',what:m[1]};
  if((m=/^(?:set|change|switch)\s+(?:the\s+|my\s+)?(nmg|cas)\s+(?:bus\s+)?stop\s+to\s+(.+)$/.exec(q)))return{k:'stop',route:m[1],what:m[2]};
  if((m=/^(?:can you |could you )?(?:start|begin)\s+(?:a\s+)?(\d{1,3})[\s-]*(?:min(?:ute)?s?)\s+(?:focus|pomodoro|timer|session)(?:\s+(?:on|for)\s+(.+))?$/.exec(q))||(m=/^(?:focus|pomodoro)\s+(?:for\s+)?(\d{1,3})\s*(?:min(?:ute)?s?)(?:\s+(?:on|for)\s+(.+))?$/.exec(q)))return{k:'focus',min:+m[1],what:m[2]||''};
  if(/^(?:when(?:'s| is)?|what time is|next)\b.{0,24}\bbus\b|^bus times?\b|\bnext (?:nmg|cas) bus\b/.test(q))return{k:'bus',q};
  return null}
async function jvLife(t){const it=jvIntent(t);if(!it){JV.pending=null;return null}
  if(it.k==='yes')return jvConfirm();
  JV.pending=null;
  if(it.k==='brief')return{text:jvBriefing(),brief:true};
  if(it.k==='complete')return jvComplete(it.what);
  if(it.k==='habit')return jvComplete(it.what,'habit',true);
  if(it.k==='stop')return jvSetStop(it.route,it.what);
  if(it.k==='focus'){const n=Math.max(5,Math.min(240,it.min));return jvStartFocus(n,it.what?it.what.replace(/^\w/,c=>c.toUpperCase()):'')}
  if(it.k==='bus'){if(!Object.keys(BUS).length)await busTick(true);const q=it.q,r=/\bcas\b/.test(q)?['CAS']:/\bnmg\b/.test(q)?['NMG']:busCfg().map(c=>c.route);return{text:r.map(jvBusLine).join(' ')}}
  return null}
/* the phone's own brain (Gemini via your server) - used for Life requests always, and for anything else only while the laptop is offline */
function jvContext(){const td=today(),g=db.settings,food=of('food').filter(e=>e.date===td);
  return{now:new Date().toString().slice(0,24),today:td,weekday:wdOf(td),name:firstName(),
    calendar:dayItems(td).slice(0,12).map(e=>({title:e.title,time:e.allDay?'all day':(e.type==='meeting'?e.time:e.start)})),
    tomorrow:dayItems(addDays(1)).slice(0,8).map(e=>({title:e.title,time:e.allDay?'all day':(e.type==='meeting'?e.time:e.start)})),
    open:jvOpenItems().slice(0,30).map(e=>({type:e.type,title:e.title,due:e.due||'',time:e.time||'',urgency:+e.urg||0})),
    food:{kcal:Math.round(sumKcal(food)),protein:Math.round(sumProt(food)),goals:{kcal:g.kcal,protein:g.protein,fat:g.fat,carbs:g.carbs},items:food.slice(-8).map(e=>e.title)},
    habits:habits().map(h=>({name:h.name,done:hCount(h,td),target:h.target||1})),
    bus:busCfg().map(c=>({route:c.route,stop:c.name,next:busNext(c.route)?new Date(busNext(c.route)).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):null})),
    readiness:(()=>{try{const R=readiness();return R?{score:R.score,label:R.label}:null}catch(e){return null}})()}}
/* the AI's action list is untrusted: at most 5, known types only, every value clamped (CONTRACTS §4), strict matching
   for "complete", and one Undo for the lot */
const JV_ACTS=new Set(['add_task','add_reminder','log_food','tick_habit','complete','start_focus','set_bus_stop','needs_laptop']);
function jvRemove(id){const i=db.entries.findIndex(x=>x.id===id);if(i>=0)db.entries.splice(i,1)}
async function jvActions(acts){const undos=[],notes=[];let needLaptop=false,added=0;
  const list=(Array.isArray(acts)?acts:[]).filter(a=>a&&typeof a==='object'&&JV_ACTS.has(a.type)).slice(0,5);
  for(const a of list){try{
    if(a.type==='add_task'||a.type==='add_reminder'){const due=cleanStr(a.due,10),tm=/^(\d{1,2}):(\d{2})$/.exec(cleanStr(a.time,5));
      const o={id:uid(),type:a.type==='add_task'?'task':'reminder',title:cleanStr(a.title,200)||'Untitled',due:/^\d{4}-\d{2}-\d{2}$/.test(due)&&!isNaN(Date.parse(due))?due:(a.type==='add_reminder'?today():''),created:Date.now()};
      if(tm&&+tm[1]<24&&+tm[2]<60)o.time=tm[1].padStart(2,'0')+':'+tm[2];const u=clampN(a.urgency,0,3);if(u>0)o.urg=u;if(o.type==='task')o.priority='Normal';
      db.entries.push(o);added++;undos.push(()=>jvRemove(o.id))}
    else if(a.type==='log_food'){const o={id:uid(),type:'food',created:Date.now(),title:cleanStr(a.title,80)||'Food',meal:['Breakfast','Lunch','Dinner','Snack'].includes(a.meal)?a.meal:mealNow(),
      grams:clampN(a.grams,0,3000)||undefined,kcal:clampN(a.kcal,0,5000),protein:clampN(a.protein,0,500,1),fat:clampN(a.fat,0,500,1),carbs:clampN(a.carbs,0,500,1),date:today(),time:new Date().toTimeString().slice(0,5),src:'jarvis'};
      db.entries.push(o);added++;undos.push(()=>jvRemove(o.id))}
    else if(a.type==='tick_habit'||a.type==='complete'){const r=jvComplete(cleanStr(a.title,120),a.type==='tick_habit'?'habit':null);if(r&&r.undo)undos.push(r.undo);else if(r&&r.text)notes.push(r.text)}
    else if(a.type==='start_focus'){const r=jvStartFocus(clampN(a.minutes||25,5,240),cleanStr(a.title,60));if(r.undo)undos.push(r.undo);else notes.push(r.text)}
    else if(a.type==='set_bus_stop'&&a.route&&a.stop){const r=await jvSetStop(a.route,a.stop);if(r.undo)undos.push(r.undo);else notes.push(r.text)}
    else if(a.type==='needs_laptop')needLaptop=true}catch(e){}}
  if(added){save();render(false)}
  return{needLaptop,notes,undo:undos.length?()=>{undos.slice().reverse().forEach(f=>{try{f()}catch(e){}});save();render(false)}:null}}
async function jvAsk(t){const r=await api('/jarvis/ask',{method:'POST',body:JSON.stringify({text:t,context:jvContext()})});const x=await jvActions(r&&r.actions);
  const reply=cleanStr(r&&r.reply,1500)||'Done.';return{text:x.notes.length?reply+'\n'+x.notes.join('\n'):reply,needLaptop:x.needLaptop,undo:x.undo}}
/* Life requests the phone's AI handles (it can add reminders/tasks and log food). Email, calendar changes, "check …"
   and everything else go to the laptop. */
const JV_LIFE=/^(?:can you |could you )?(?:remind me\b|set (?:a |an )?reminder\b|add (?:a |an )?(?:task|todo|to-do|reminder)\b|create (?:a |an )?(?:task|reminder)\b|new (?:task|reminder)\b|log\s+(?!in\b|into\b|on\b|onto\b|out\b|off\b|me\b)|i (?:just )?(?:ate|had|drank)\b|for (?:breakfast|lunch|dinner|a snack),? i\b)|\b(?:calories|kcal|protein|carbs|macros|my habits?)\b/;
const jvIsLife=t=>JV_LIFE.test(jvQ(t));
/* where a request goes, without doing it (used by the tests): local | life:<kind> | ai | laptop */
function jvRoute(t,online){if(jvLocal(t))return'local';const it=jvIntent(t);if(it&&it.k!=='yes')return'life:'+it.k;if(it&&it.k==='yes'&&JV.pending)return'life:yes';return jvIsLife(t)||!online?'ai':'laptop'}
function jvLocalPush(t,reply){JV.local.push({text:t,reply,at:Date.now(),local:true});JV.stick=true;jvPaint()}
function jvUndoToast(text,undo){if(!undo)return;const m=String(text||'Done').split('\n')[0];toastAct(m.length>48?m.slice(0,46)+'…':m,'Undo',()=>{try{undo()}catch(e){}toast('Undone')})}
jvSend=async function(t){t=(t||'').trim();if(!t)return;const i=$('#jvIn');if(i)i.value='';JV.stick=true;
  const r=$('#jvhR');if(r){r.classList.remove('kick');void r.offsetWidth;r.classList.add('kick')}
  const loc=jvLocal(t);if(loc){JV.pending=null;return jvLocalPush(t,loc)}
  try{const l=await jvLife(t);if(l){
      if(l.brief&&jvState().on){/* laptop online: it speaks the briefing in the JARVIS voice */
        JV.log.push({text:'Briefing',state:'queued',at:Date.now()});jvPaint();await api('/jarvis/cmd',{method:'POST',body:JSON.stringify({text:'__say:'+l.text})});return jvLoad()}
      jvLocalPush(t,l.text);jvUndoToast(l.text,l.undo);return}}catch(e){}
  const online=jvState().on;
  if(jvIsLife(t)||!online){const tmp={text:t,state:'running',at:Date.now(),local:true,steps:[online?'Life request · handled on your phone':'Laptop offline · answering on your phone']};JV.local.push(tmp);jvPaint();
    try{const a=await jvAsk(t);tmp.reply=a.text;tmp.state='done';jvUndoToast(a.text,a.undo);
      if(a.needLaptop){tmp.reply+=jvState().on?' Sent to your laptop.':' Queued: it runs when JARVIS is on. Tap Start to turn it on.';await api('/jarvis/cmd',{method:'POST',body:JSON.stringify({text:t})})}}
    catch(e){tmp.reply='I couldn’t answer that: '+e.message;tmp.state='error'}jvPaint();return}
  JV.log.push({text:t,state:'queued',at:Date.now()});jvPaint();
  try{await api('/jarvis/cmd',{method:'POST',body:JSON.stringify({text:t})});jvLoad()}catch(e){toast('Couldn’t send: '+e.message)}};
/* first JARVIS open of the day (after 5 AM): it briefs you */
const _openJarvisB=openJarvis;openJarvis=function(){_openJarvisB();const d=today(),h=new Date().getHours();if(h>=5&&lsGet('ishiros.brief')!==d){lsSet('ishiros.brief',d);setTimeout(()=>jvSend('brief me'),1700)}};

/* smoother scrolling: per-card background blur is the most expensive thing iOS paints while scrolling (every card re-blurs
   the background each frame). The background behind cards is a soft static gradient, so a slightly denser tint looks the same. */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="perfglass">
.card-s,.chip,.ts-grid>button,.ts-grid>div{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
.card-s{background:color-mix(in srgb,var(--surface) calc((var(--glass-tint,69) + 17) * 1%),transparent)}
@supports not (background:color-mix(in srgb,red 50%,blue)){.card-s{background:rgb(24 26 24 / .86)}}
</style>`);

/* laptop/desktop: full-screen background blurs cost far more on a big window (the blur is redrawn for every pixel behind it).
   On wide screens the dimmed backdrop behind sheets is a flat tint, and big glass panels use a lighter blur. */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="perfwide">
@media (min-width:900px){
  .wrap.blurred .scrim{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;background:rgb(6 8 7 / .62)!important}
  .sheet{-webkit-backdrop-filter:blur(12px) saturate(1.3)!important;backdrop-filter:blur(12px) saturate(1.3)!important}
  .tabs,.dock::before,.top.float,.ib,.fd-search,.banner{-webkit-backdrop-filter:blur(8px)!important;backdrop-filter:blur(8px)!important}
  #flora,#mesh,#bgcurve{will-change:auto!important}
}
</style>`);

/* ===================== polish 5: centred icons, one radius scale, timeline text, steady header,
   projects that group tasks, daily injury log ===================== */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="polish5">
/* --- icons: optically centred in every icon button; the svg is a block inside a centring flex box --- */
.ib,.x,.fab,.chk,.wk-nav,.insi,.qbi,.ico,.pj-act,.il-x,.dchip,.stepadd .primary,.chk i{display:inline-flex;align-items:center;justify-content:center;line-height:0}
.chip,.link,.pill,.primary,.secondary,.danger,.banner button,.ilq,.ptag{display:inline-flex;align-items:center;justify-content:center}
:is(.ib,.x,.fab,.chk,.chk i,.wk-nav,.insi,.qbi,.ico,.chip,.link,.pill,.primary,.secondary,.danger,.navrow,.tabs button,.banner button,.ilq,.pj-act,.il-x,.dchip,.h3d .p3)>svg{display:block;flex:none;margin:0}
:where(button):has(>svg:only-child){display:inline-flex;align-items:center;justify-content:center;line-height:0}
.ico .emo{line-height:1;display:block}
.h3d .p3 svg{transform:translateZ(0)}
.secondary{gap:8px}.secondary svg.i{width:18px;height:18px}
.tabs button{align-items:center;justify-content:center}
/* --- one radius scale: inner radius = outer radius - padding --- */
.blk{border-radius:var(--r-s)}.blk.sh{border-radius:var(--r-xs)}.blk.wide{border-radius:var(--r-s)}
input,textarea,.sel-btn{border-radius:var(--r-m)}
.kv{border-radius:var(--r-l)}
.wcol{border-radius:var(--r-xs)}
.rvcard{border-radius:var(--r-l)}
.rvcard .sh-actions button{border-radius:var(--r-m);height:48px}
.link{border-radius:999px}
/* --- week / day timeline: titles top-aligned with padding, never clipped; the now-line runs under the events --- */
.blk{z-index:3;display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;padding:4px 5px;overflow:hidden}
.blk:not(.wide){padding:4px 4px}
.blk.sh{justify-content:center;padding-top:0;padding-bottom:0}
.blk .bt{display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden;text-overflow:ellipsis;max-height:none;overflow-wrap:break-word;flex:none}
.blk .bt.one{display:block;white-space:nowrap;-webkit-line-clamp:unset}
.blk.wide .bt{font-size:13px;line-height:16px}
.blk small{flex:none;margin-top:1px}
.nowline{z-index:2;pointer-events:none}
/* --- lists: dots / checks sit on the first line of text --- */
.rvlist li{display:flex;align-items:flex-start;gap:8px}.rvlist li>svg.i{margin-top:calc((1lh - 1em) / 2);width:1em;height:1em;flex:none}
.wk-key span{line-height:1}
/* --- project tag shown on tasks elsewhere --- */
.ptag{gap:5px;height:20px;padding:0 8px 0 6px;margin:0 6px 0 0;border-radius:999px;font:700 11px/1 var(--ui);vertical-align:1px;max-width:60%;white-space:nowrap;overflow:hidden;
  color:var(--pc2,#7D55B5);background:color-mix(in srgb,var(--pc1,#C9A7E8) 22%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--pc1,#C9A7E8) 35%,transparent)}
.ptag i{width:6px;height:6px;border-radius:50%;background:var(--pc2,#7D55B5);flex:none}
.ptag span{overflow:hidden;text-overflow:ellipsis}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .ptag{color:var(--pc1,#C9A7E8)}}
:root[data-theme="dark"] .ptag{color:var(--pc1,#C9A7E8)}
/* --- project cards + sheet --- */
.pjgrid{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}
.pjcard{display:flex;flex-direction:column;gap:12px;padding:14px;border-radius:var(--r-l);text-align:left;width:100%;min-width:0}
.pj-top{display:flex;align-items:center;gap:12px;min-width:0}
.pj-top .ico{width:44px;height:44px;border-radius:var(--r-s);flex:none}
.pj-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.pj-t b{font-weight:800;font-size:15.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pj-t small{font-size:12.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pj-top>svg.chev{transform:rotate(-90deg);color:var(--muted);width:18px;height:18px}
.pjbar{display:block;height:8px;border-radius:999px;background:color-mix(in srgb,var(--ink) 10%,transparent);overflow:hidden}
.pjbar i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,var(--accent),color-mix(in srgb,var(--accent) 70%,#fff));min-width:0;transition:width .5s cubic-bezier(.22,1,.36,1)}
.pj-meta{display:flex;justify-content:space-between;gap:10px;font:600 12px/1.2 var(--ui);color:var(--muted)}
.pj-prog{display:flex;align-items:center;gap:12px;margin:2px 0 18px}.pj-prog .pjbar{flex:1}.pj-prog b{font:800 13px var(--ui);min-width:38px;text-align:right}
.pj-h{display:flex;align-items:center;justify-content:space-between;margin:18px 0 8px}
.pj-h .cap{margin:0}
.psteps{list-style:none;margin:0;padding:2px 0;border-radius:var(--r-l);background:color-mix(in srgb,var(--surface) 70%,transparent);border:1px solid color-mix(in srgb,var(--ink) 9%,transparent)}
.psteps:empty{display:none}
.psteps li{display:flex;align-items:center;gap:6px;padding:6px 8px 6px 4px;min-height:56px;min-width:0}
.psteps li+li{border-top:1px solid color-mix(in srgb,var(--ink) 9%,transparent)}
.psteps .chk{width:40px;height:40px;margin:0}
.psteps .st{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;font-weight:700;font-size:14.5px;line-height:1.3;overflow-wrap:anywhere}
.psteps .st small{font-weight:600;font-size:12px;color:var(--muted)}
.psteps .st small.late{color:var(--late)}
.psteps li.done .st>span{text-decoration:line-through;color:var(--muted)}
.pj-acts{display:flex;align-items:center;gap:6px;flex:none;align-self:center}
.pj-act{width:34px;height:34px;border-radius:50%;background:color-mix(in srgb,var(--ink) 8%,transparent);color:var(--ink2)}
.pj-act svg.i{width:16px;height:16px}
.pj-act.del:hover{color:var(--late)}
.stepadd{display:flex;gap:8px;margin-top:10px;align-items:center}
.stepadd input[type=text],.stepadd input:not([type]){flex:1;min-width:0;height:46px}
.stepadd .primary{width:46px;height:46px;padding:0;flex:none;border-radius:50%}
.dchip{position:relative;flex:none;height:46px;min-width:46px;padding:0 12px;gap:6px;border-radius:var(--r-m);font:700 13px var(--ui);color:var(--ink2);white-space:nowrap;
  background:color-mix(in srgb,var(--surface) 80%,transparent);border:1px solid color-mix(in srgb,var(--ink) 14%,transparent);cursor:pointer}
.dchip svg.i{width:17px;height:17px}
.dchip.set{color:var(--accent);border-color:color-mix(in srgb,var(--accent) 45%,transparent)}
.dchip input{position:absolute;inset:0;width:100%;height:100%;opacity:0;padding:0;margin:0;border:0;cursor:pointer;min-width:0}
.dchip input::-webkit-calendar-picker-indicator{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.pjgrp .list{margin-bottom:6px}
.pj-empty{margin:0;padding:12px 2px;color:var(--muted);font-size:13.5px}
.pj-delask{display:flex;flex-direction:column;gap:10px;width:100%}
.pj-delask p{margin:0 0 4px;font-size:14px;line-height:1.4;color:var(--ink2)}
.pj-delask .row3{display:flex;gap:8px;flex-wrap:wrap}.pj-delask .row3>button{flex:1 1 140px;height:48px}
/* --- injuries: quick log button, sheet, log form --- */
.ilq{flex:none;gap:4px;height:32px;padding:0 11px 0 8px;border-radius:999px;font:800 12px/1 var(--ui);color:#fff;background:linear-gradient(160deg,#F28A92,#B83A4E);box-shadow:inset 0 1px 0 rgb(255 255 255 / .3);margin-left:6px}
.ilq svg.i{width:14px;height:14px;stroke-width:2.6}
.row .ilq+.pain,.row .pain+.ilq{margin-left:8px}
.il-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 12px}
.il-stats>div{padding:10px 12px;border-radius:var(--r-m);background:color-mix(in srgb,var(--surface) 70%,transparent);border:1px solid color-mix(in srgb,var(--ink) 9%,transparent);min-width:0}
.il-stats b{display:block;font:800 20px/1.1 var(--ui)}.il-stats span{display:block;font-size:11.5px;color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.il-spark{padding:12px 12px 8px;border-radius:var(--r-l);background:color-mix(in srgb,var(--surface) 70%,transparent);border:1px solid color-mix(in srgb,var(--ink) 9%,transparent);margin-bottom:12px}
.il-spark svg{display:block;width:100%;height:64px;overflow:visible}
.il-spark .ax{display:flex;justify-content:space-between;font:400 10px var(--mono);color:var(--muted);margin-top:4px;text-transform:uppercase}
.il-strip{display:grid;grid-template-columns:repeat(14,minmax(0,1fr));gap:3px;margin:0 0 6px}
.il-day{display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 0;border-radius:var(--r-xs);font:400 9.5px/1 var(--mono);color:var(--muted);min-width:0}
.il-day b{font:800 12px/1 var(--ui);color:var(--ink)}
.il-day i{width:18px;height:18px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:800 9.5px/1 var(--ui);font-style:normal;color:#fff;background:color-mix(in srgb,var(--ink) 8%,transparent)}
.il-day.on{background:var(--ink);color:var(--bg)}.il-day.on b{color:var(--bg)}
.il-day.today b{color:var(--accent)}.il-day.on.today b{color:var(--bg)}
.ilrows{list-style:none;margin:0 0 6px;padding:2px 0;border-radius:var(--r-l);background:color-mix(in srgb,var(--surface) 70%,transparent);border:1px solid color-mix(in srgb,var(--ink) 9%,transparent)}
.ilrow{display:flex;align-items:flex-start;gap:12px;width:100%;padding:11px 14px;text-align:left;min-width:0}
.ilrows li+li .ilrow{border-top:1px solid color-mix(in srgb,var(--ink) 9%,transparent)}
.ilp{width:32px;height:32px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font:800 14px/1 var(--ui);color:#fff}
.ilb{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;padding-top:1px}
.ilb b{font-weight:800;font-size:14px;line-height:1.3}.ilb small{font-size:12.5px;line-height:1.35;color:var(--muted);overflow-wrap:anywhere}
.ilb .ilmeds{color:var(--ink2)}
.il-meds{list-style:none;margin:0 0 12px;padding:0;display:flex;flex-direction:column;gap:6px}
.il-meds li{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:var(--r-m);background:color-mix(in srgb,var(--surface) 70%,transparent);border:1px solid color-mix(in srgb,var(--ink) 9%,transparent);font-size:13.5px;min-width:0}
.il-meds li b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.il-meds li span{color:var(--muted);font:600 12.5px var(--ui);white-space:nowrap}
.il-meds .pill-i{width:26px;height:26px;border-radius:var(--r-xs);flex:none;display:flex;align-items:center;justify-content:center;background:color-mix(in srgb,#62C7BE 22%,transparent);color:#1F7C80}
.il-meds .pill-i svg.i{width:15px;height:15px}
.il-when{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:10px}
.il-when input{min-width:0;width:100%;-webkit-appearance:none;appearance:none;height:52px}
.il-pain{display:flex;align-items:center;gap:14px;margin:4px 0 2px}
.il-pain output{width:52px;height:52px;border-radius:var(--r-m);display:flex;align-items:center;justify-content:center;font:800 22px/1 var(--ui);color:#fff;flex:none}
.il-pain input{flex:1;padding:0;border:0;background:none}
.il-scale{display:flex;justify-content:space-between;font:400 10px var(--mono);color:var(--muted);margin:0 0 14px 66px;text-transform:uppercase}
.il-mchips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}
.il-mchips .chip{height:36px;padding:0 13px;font-size:13px;gap:6px}
.il-mchips .chip svg.i{width:14px;height:14px}
.il-mchips .chip.new{border-style:dashed;color:var(--accent)}
.il-picked{list-style:none;margin:0 0 10px;padding:0;display:flex;flex-direction:column;gap:6px}
.il-picked li{display:grid;grid-template-columns:minmax(0,1fr) 92px 104px 34px;align-items:center;gap:6px;padding:6px 6px 6px 12px;border-radius:var(--r-m);background:color-mix(in srgb,var(--surface) 70%,transparent);border:1px solid color-mix(in srgb,var(--ink) 9%,transparent)}
.il-picked b{font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.il-picked input{height:38px;padding:0 8px;font-size:13.5px;border-radius:var(--r-s);min-width:0;-webkit-appearance:none;appearance:none}
.il-x{width:34px;height:34px;border-radius:50%;background:color-mix(in srgb,var(--ink) 8%,transparent)}.il-x svg.i{width:15px;height:15px}
.il-new{display:grid;grid-template-columns:minmax(0,1fr) 96px 46px;gap:6px;margin:0 0 12px}
.il-new input{height:46px;min-width:0}.il-new .primary{width:46px;height:46px;padding:0;border-radius:50%}
@media (max-width:380px){.il-picked li{grid-template-columns:minmax(0,1fr) 76px 92px 32px}}
/* --- focus card --- */
.fcard .rvgrid{align-items:start;margin:4px 0 12px}
.fcard .rvgrid>div{min-width:0}.fcard .rvgrid span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fcard .sh-actions{display:flex;gap:8px}.fcard .sh-actions button{flex:1 1 0;min-width:0;gap:8px;padding:0 12px}
.fcard .sh-actions svg.i{width:17px;height:17px}
/* --- header: the toggle never changes the header's height in the layout (fixed box; only paint and transforms change) --- */
#top{height:var(--toph,auto);box-sizing:border-box}
#top.float{height:var(--toph,auto);min-height:0}
</style>`);

/* ---------- projects: a task / reminder links to a project with project:<id> (old entries may hold the project's title) ---------- */
const projById=id=>{const p=id?find(id):null;return p&&p.type==='project'?p:null};
function projOf(e){if(!e||!e.project)return null;const p=projById(e.project);if(p)return p;const t=String(e.project).trim().toLowerCase();if(!t)return null;return of('project').find(x=>(x.title||'').trim().toLowerCase()===t)||null}
function projLabel(e){const p=projOf(e);return p?(p.title||'Project'):(e&&e.project&&!projById(e.project)&&!/^[a-z0-9]{10,}$/.test(e.project)?e.project:'')}
const projItems=p=>db.entries.filter(e=>(e.type==='task'||e.type==='reminder')&&e.project&&projOf(e)===p);
function projStats(p){const s=p.steps||[],it=projItems(p),done=s.filter(x=>x.done).length+it.filter(x=>x.done).length,tot=s.length+it.length;return{s,it,done,tot,pct:tot?done/tot:0,open:it.filter(x=>!x.done).length}}
const pcol=p=>{const c=p&&p.color!==undefined&&p.color!==''?PICK_COLS[+p.color]:null;return c?`--pc1:${c[0]};--pc2:${c[1]}`:''};
TYPES.task.f=TYPES.task.f.map(f=>f[0]==='project'?['project','Project','project']:f);
if(!TYPES.reminder.f.some(f=>f[0]==='project'))TYPES.reminder.f.push(['project','Project','project']);
const _field5=field;
field=function(f,v){
  if(f[2]!=='project')return _field5(f,v);
  let cur=v||'';const m=cur?projOf({project:cur}):null;if(m)cur=m.id;
  if(!cur&&PJ_CTX&&projById(PJ_CTX))cur=PJ_CTX;
  const ps=of('project').filter(p=>(p.status||'Active')!=='Done'||p.id===cur).sort((a,b)=>(a.title||'').localeCompare(b.title||''));
  const opts=[['','No project'],...ps.map(p=>[p.id,p.title||'Project'])];if(cur&&!opts.some(o=>o[0]===cur))opts.push([cur,cur]);
  return`<label class="fld" for="f_project"><span>${f[1]}</span>${selectHTML('project',opts,cur,'f_project')}</label>`;
};
let PJ_CTX=null,ROW_NOPTAG=false;
const _row5=row;
row=function(e){
  let h=_row5(e);
  if((e.type==='task'||e.type==='reminder')&&!ROW_NOPTAG){const p=projOf(e);
    if(p){const tag=`<span class="ptag" style="${pcol(p)}"><i></i><span>${esc(p.title||'Project')}</span></span>`;
      const i=h.indexOf('<span class="rs">');
      if(i>=0)h=h.slice(0,i+17)+tag+h.slice(i+17);
      else{const j=h.indexOf('</button>',h.indexOf('class="rowbtn"'));if(j>0)h=h.slice(0,j)+`<span class="rs">${tag}</span>`+h.slice(j)}}}
  if(e.type==='injury'&&e.status!=='Healed'){const j=h.lastIndexOf('</li>');h=h.slice(0,j)+`<button class="ilq" data-injlog="${esc(e.id)}" aria-label="Log ${esc(e.title||'injury')} today">${ic('plus')}Log</button>`+h.slice(j)}
  return h;
};
function projCards(a){
  return`<div class="pjgrid">${a.map(p=>{const st=projStats(p),nx=st.s.find(x=>!x.done);
    const sub=[nx?`Next: ${nx.t}`:p.next?`Next: ${p.next}`:'',].filter(Boolean).join(' · ')||(st.tot?'All done':'No steps or tasks yet');
    return`<button class="card-s pjcard" data-open="${esc(p.id)}"><span class="pj-top">${tileE(p)}<span class="pj-t"><b>${esc(p.title||'Project')}</b><small>${esc(sub)}</small></span>${ic('chev','i chev')}</span>
      <span class="pjbar"><i style="width:${Math.round(st.pct*100)}%"></i></span>
      <span class="pj-meta"><span>${st.s.length?`${st.s.filter(x=>x.done).length}/${st.s.length} steps`:'No steps'}</span><span>${st.it.length?`${st.open} open · ${st.it.length-st.open} done`:'No tasks'}</span></span></button>`}).join('')}</div>`;
}
const dueTxt=d=>{if(!d)return'';const n=dayDiff(d);return n<0?`${relDue(d)}`:`Due ${relDue(d).toLowerCase()==='today'?'today':relDue(d).toLowerCase()==='tomorrow'?'tomorrow':relDue(d)}`};
const dchip=(id,val,label)=>`<label class="dchip${val?' set':''}" title="${esc(label)}">${ic('cal')}<span>${val?esc(fmtDate(val)):'Date'}</span><input id="${id}" type="date" value="${esc(val||'')}" aria-label="${esc(label)}"></label>`;
function projSheetHTML(e){
  const st=projStats(e),s=st.s,open=st.it.filter(x=>!x.done).sort(byDue),done=st.it.filter(x=>x.done).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
  ROW_NOPTAG=true;let L1,L2;try{L1=open.length?list(open,''):`<p class="pj-empty">Nothing open. Add a task below.</p>`;L2=done.length?list(done,''):''}finally{ROW_NOPTAG=false}
  return`<div id="pjSheet" data-pid="${esc(e.id)}"><div class="sh-h"><div class="lhs"><span class="cap">Project · ${esc(e.status||'Active')}</span></div><button type="button" class="x" data-close aria-label="Close">${ic('close')}</button></div>
    <div class="dhead">${tileE(e)}<div style="min-width:0"><h3>${esc(e.title||'Project')}</h3><div class="rs" style="margin-top:4px">${st.tot?`${st.done} of ${st.tot} done`:'No steps or tasks yet'}${st.open?` · ${st.open} open task${st.open===1?'':'s'}`:''}</div></div></div>
    <div class="pj-prog"><span class="pjbar"><i style="width:${Math.round(st.pct*100)}%"></i></span><b class="num">${Math.round(st.pct*100)}%</b></div>
    <div class="pj-h"><span class="cap">Steps${s.length?` · ${s.filter(x=>x.done).length}/${s.length}`:''}</span></div>
    <ul class="psteps" id="stepList">${s.map(x=>{const late=x.due&&!x.done&&dayDiff(x.due)<0;return`<li class="${x.done?'done':''}"><button class="chk${x.done?' on':''}" data-step="${e.id}:${x.id}" aria-label="${x.done?'Mark not done':'Mark done'}"><i><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7"/></svg></i></button><span class="st"><span>${esc(x.t)}</span>${x.due?`<small class="${late?'late':''}">${esc(dueTxt(x.due))}</small>`:''}</span><span class="pj-acts"><button class="pj-act" data-steptask="${e.id}:${x.id}" aria-label="Make it a task" title="Make it a task">${ic('check')}</button><button class="pj-act del" data-stepdel="${e.id}:${x.id}" aria-label="Delete step" title="Delete step">${ic('close')}</button></span></li>`}).join('')}</ul>
    <div class="stepadd"><input id="stepIn" placeholder="Add a step" enterkeyhint="done" autocomplete="off">${dchip('stepDue','','Step due date (optional)')}<button class="primary" id="stepAdd" data-pid="${esc(e.id)}" aria-label="Add step">${ic('plus')}</button></div>
    <div class="pj-h"><span class="cap">Tasks &amp; reminders · ${st.it.length}</span></div>
    <div class="pjgrp"><div class="cap" style="margin:0 0 6px;opacity:.8">Open · ${open.length}</div>${L1}${done.length?`<div class="cap" style="margin:12px 0 6px;opacity:.8">Done · ${done.length}</div>${L2}`:''}</div>
    <div class="stepadd"><input id="pjTaskIn" placeholder="Add task to this project" enterkeyhint="done" autocomplete="off">${dchip('pjTaskDue','','Task due date (optional)')}<button class="primary" id="pjTaskAdd" data-pid="${esc(e.id)}" aria-label="Add task">${ic('plus')}</button></div>
    ${e.notes?`<div class="cap" style="margin:18px 0 8px">Notes</div><div class="notes">${esc(e.notes)}</div>`:''}
    <div class="sh-actions"><button class="primary" data-edit="${esc(e.id)}">${ic('edit')}Edit project</button></div></div>`;
}
openProject=function(id){
  const e=find(id);if(!e)return;const html=projSheetHTML(e);
  if(!wrap.hidden&&wrap.classList.contains('open')&&$('#pjSheet')){const sh=$('.sheet'),sb=sh.scrollTop;$('#sheetBody').innerHTML=html;sh.scrollTop=sb}else openSheet(html);
};
function pjAddTask(pid){const p=find(pid),inp=$('#pjTaskIn'),t=(inp&&inp.value||'').trim();if(!p)return;if(!t){inp&&inp.focus();return}
  db.entries.push({id:uid(),type:'task',title:t,project:p.id,due:($('#pjTaskDue')||{}).value||'',priority:'Normal',created:Date.now()});delete p.sample;save();render(false);openProject(pid);
  setTimeout(()=>{const i=$('#pjTaskIn');i&&i.focus({preventScroll:true})},30)}
/* delete a project: choose what happens to its tasks and reminders */
function pjDeleteAsk(btn,p){
  const it=projItems(p),acts=btn.closest('.sh-actions');if(!acts)return;
  acts.innerHTML=`<div class="pj-delask"><p><b>Delete “${esc(p.title||'Project')}”?</b> It has ${it.length} task${it.length===1?'':'s'} and reminder${it.length===1?'':'s'} linked to it.</p>
    <div class="row3"><button type="button" class="secondary" data-pjdel="unassign" data-pid="${esc(p.id)}">Keep them, unassign</button><button type="button" class="danger" data-pjdel="all" data-pid="${esc(p.id)}">Delete them too</button></div>
    <button type="button" class="link" data-pjdel="cancel" data-pid="${esc(p.id)}" style="align-self:center">Cancel</button></div>`;
}
function pjDelete(pid,mode){const p=find(pid);if(!p)return;const it=projItems(p),ids=new Set(it.map(x=>x.id));
  if(mode==='all')db.entries=db.entries.filter(x=>!ids.has(x.id)&&x.id!==pid);
  else{it.forEach(x=>{x.project='';delete x.sample});db.entries=db.entries.filter(x=>x.id!==pid)}
  save();closeSheet();render(false);toast(mode==='all'?`Deleted project and ${it.length} item${it.length===1?'':'s'}`:'Project deleted · tasks kept')}

/* ---------- injuries: a daily log (pain 0–10, notes, medication) stored in db.injlog; meds you reuse in db.meds.
   Both are lists of objects with ids, so sync merges them item by item like entries. ---------- */
const injlog=()=>(db.injlog=Array.isArray(db.injlog)?db.injlog:[]);
const medsL=()=>(db.meds=Array.isArray(db.meds)?db.meds:[]);
const injLogs=id=>injlog().filter(x=>x&&x.inj===id&&x.at).sort((a,b)=>b.at.localeCompare(a.at));
const painCol=p=>`hsl(${Math.round(130-12*Math.max(0,Math.min(10,num(p))))} 62% ${p>=7?46:44}%)`;
const nowT=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
const dayAvg=l=>l.length?l.reduce((s,x)=>s+num(x.pain),0)/l.length:null;
function injSpark(id){
  const L=injLogs(id),by={};L.forEach(x=>{(by[x.at.slice(0,10)]=by[x.at.slice(0,10)]||[]).push(x)});
  const pts=[];for(let i=29;i>=0;i--){const d=addDays(-i),a=by[d];if(a)pts.push([29-i,dayAvg(a)])}
  if(pts.length<2)return`<div class="il-spark"><p class="small" style="margin:0">${pts.length?'One day logged. The 30-day trend appears after a second day.':'No logs yet. Tap “Log today” to start a 30-day pain trend.'}</p></div>`;
  const W=300,H=60,X=i=>(i/29*W).toFixed(1),Y=v=>(H-4-(v/10)*(H-8)).toFixed(1);
  const line=pts.map(([i,v],k)=>`${k?'L':'M'}${X(i)} ${Y(v)}`).join(''),area=`${line}L${X(pts[pts.length-1][0])} ${H}L${X(pts[0][0])} ${H}Z`;
  const last=pts[pts.length-1];
  return`<div class="il-spark"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Pain over the last 30 days">
    <defs><linearGradient id="ilg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F28A92" stop-opacity=".45"/><stop offset="1" stop-color="#F28A92" stop-opacity="0"/></linearGradient></defs>
    <path d="M0 ${Y(5)}H${W}" stroke="currentColor" stroke-opacity=".12" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>
    <path d="${area}" fill="url(#ilg)"/><path d="${line}" fill="none" stroke="#E0566A" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
    <circle cx="${X(last[0])}" cy="${Y(last[1])}" r="3.5" fill="#E0566A" vector-effect="non-scaling-stroke"/></svg>
    <div class="ax"><span>30 days ago</span><span>Pain 0–10</span><span>Today</span></div></div>`;
}
let INJ_SEL=null;
function medLine(m){return[m.name||(medsL().find(x=>x.id===m.med)||{}).name||'Medication',m.dose,m.time?fmtT(m.time):''].filter(Boolean).join(' · ')}
function injSheetHTML(e){
  const L=injLogs(e.id),td=today(),tl=L.filter(x=>x.at.slice(0,10)===td),by={};L.forEach(x=>{(by[x.at.slice(0,10)]=by[x.at.slice(0,10)]||[]).push(x)});
  const cur=L.length?num(L[0].pain):num(e.pain),w7=L.filter(x=>dayDiff(x.at.slice(0,10))>-7),a7=dayAvg(w7);
  const days=[...Array(14)].map((_,i)=>addDays(i-13));
  const strip=`<div class="il-strip">${days.map(d=>{const a=by[d],v=a?dayAvg(a):null;return`<button class="il-day${d===td?' today':''}${INJ_SEL===d?' on':''}" data-ilday="${d}" aria-label="${esc(fmtLong(d))}${v!=null?`, pain ${v.toFixed(1)}`:''}"><span>${wdOf(d).slice(0,1)}</span><b>${+d.slice(8)}</b><i${v!=null?` style="background:${painCol(v)}"`:''}>${v!=null?Math.round(v):''}</i></button>`}).join('')}</div>`;
  const showDays=Object.keys(by).sort().reverse().filter(d=>!INJ_SEL||d===INJ_SEL).slice(0,INJ_SEL?1:10);
  const meds=tl.flatMap(x=>(x.meds||[]).map(m=>({...m,_at:x.at}))).sort((a,b)=>(a.time||a._at.slice(11)).localeCompare(b.time||b._at.slice(11)));
  const rowsFor=d=>`<ul class="ilrows">${by[d].map(x=>`<li><button class="ilrow" data-ilog="${esc(x.id)}" data-inj="${esc(e.id)}"><span class="ilp" style="background:${painCol(x.pain)}">${Math.round(num(x.pain))}</span><span class="ilb"><b>${esc(fmtT(x.at.slice(11,16)))}</b>${x.notes?`<small>${esc(x.notes)}</small>`:''}${(x.meds||[]).length?`<small class="ilmeds">💊 ${esc(x.meds.map(medLine).join(', '))}</small>`:''}</span></button></li>`).join('')}</ul>`;
  const kv=[['Status',e.status||'Active'],e.date?['Started',fmtLong(e.date)]:null].filter(Boolean);
  return`<div id="injSheet" data-inj="${esc(e.id)}"><div class="sh-h"><div class="lhs"><span class="cap">Injury · ${esc(e.status||'Active')}</span></div><button type="button" class="x" data-close aria-label="Close">${ic('close')}</button></div>
    <div class="dhead">${tileE(e)}<div style="min-width:0"><h3>${esc(e.title||'Injury')}</h3><div class="rs" style="margin-top:4px">${esc([e.date?`since ${fmtDate(e.date)}`:'',L.length?`${L.length} log${L.length===1?'':'s'}`:'not logged yet'].filter(Boolean).join(' · '))}</div></div></div>
    <div class="il-stats"><div><b class="num" style="color:${painCol(cur)}">${Math.round(cur)}<small style="font-size:12px;color:var(--muted)">/10</small></b><span>pain now</span></div><div><b class="num">${a7!=null?a7.toFixed(1):'—'}</b><span>7-day average</span></div><div><b class="num">${tl.length}</b><span>logs today</span></div></div>
    ${injSpark(e.id)}
    <div class="sh-actions" style="margin:0 0 6px"><button class="primary" data-injlog="${esc(e.id)}">${ic('plus')}Log today</button></div>
    <div class="pj-h"><span class="cap">Today’s meds</span></div>
    ${meds.length?`<ul class="il-meds">${meds.map(m=>`<li><span class="pill-i">${ic('check')}</span><b>${esc(m.name||'Medication')}</b><span>${esc([m.dose,m.time?fmtT(m.time):fmtT(m._at.slice(11,16))].filter(Boolean).join(' · '))}</span></li>`).join('')}</ul>`:`<p class="pj-empty" style="padding-top:0">No medication logged today.</p>`}
    <div class="pj-h"><span class="cap">Last 14 days</span>${INJ_SEL?`<button class="link" data-ilday="">Show all</button>`:''}</div>
    ${strip}
    ${showDays.length?showDays.map(d=>`<div class="cap" style="margin:12px 0 6px">${esc(dayDiff(d)===0?'Today':dayDiff(d)===-1?'Yesterday':fmtLong(d))} · ${by[d].length} entr${by[d].length===1?'y':'ies'} · avg ${dayAvg(by[d]).toFixed(1)}</div>${rowsFor(d)}`).join(''):`<p class="pj-empty">${INJ_SEL?'Nothing logged that day.':'Entries you log show up here, grouped by day.'}</p>`}
    <ul class="kv" style="margin-top:16px">${kv.map(([l,v])=>`<li><span class="cap">${esc(l)}</span><b>${esc(v)}</b></li>`).join('')}</ul>
    ${e.notes?`<div class="cap" style="margin-bottom:8px">Notes</div><div class="notes">${esc(e.notes)}</div>`:''}
    <div class="sh-actions"><button class="secondary" data-edit="${esc(e.id)}">${ic('edit')}Edit injury</button></div></div>`;
}
function openInjury(id,keep){const e=find(id);if(!e)return;if(!keep)INJ_SEL=null;const html=injSheetHTML(e);
  if(!wrap.hidden&&wrap.classList.contains('open')&&$('#injSheet')){const sh=$('.sheet'),sb=sh.scrollTop;$('#sheetBody').innerHTML=html;sh.scrollTop=sb}else openSheet(html)}
const _odInj=openDetail;openDetail=function(id){const e=find(id);if(e&&e.type==='injury')return openInjury(id);return _odInj(id)};
let ILF=null;
function ilMedsHTML(){return ILF.meds.map((m,i)=>`<li><b>${esc(m.name)}</b><input data-ilm="${i}" data-k="dose" value="${esc(m.dose||'')}" placeholder="Dose" aria-label="Dose of ${esc(m.name)}"><input data-ilm="${i}" data-k="time" type="time" value="${esc(m.time||'')}" aria-label="Time taken"><button type="button" class="il-x" data-ilmx="${i}" aria-label="Remove ${esc(m.name)}">${ic('close')}</button></li>`).join('')}
function ilChipsHTML(){return medsL().map(m=>`<button type="button" class="chip" data-ilpick="${esc(m.id)}">${ic('plus')}${esc(m.name)}${m.dose?`<small style="opacity:.6;font-weight:600">${esc(m.dose)}</small>`:''}</button>`).join('')+`<button type="button" class="chip new" data-ilnew>${ic('plus')}New med</button>`}
function openInjLog(injId,logId){
  const e=find(injId);if(!e)return;const x=logId?injlog().find(l=>l.id===logId):null;
  ILF={inj:injId,id:x?x.id:'',meds:x?(x.meds||[]).map(m=>({...m})):[]};
  const at=x?x.at:`${today()}T${nowT()}`,p=x?num(x.pain):(injLogs(injId)[0]?num(injLogs(injId)[0].pain):num(e.pain));
  openSheet(`<form id="ilForm">${sheetHead(`${x?'Edit':'Log'} <em>${esc(e.title||'injury')}</em>`,`open:${injId}`)}
    <div class="il-when"><label class="fld" for="ilDate"><span>Date</span><input id="ilDate" type="date" value="${esc(at.slice(0,10))}" required></label><label class="fld" for="ilTime"><span>Time</span><input id="ilTime" type="time" value="${esc(at.slice(11,16))}" required></label></div>
    <label class="fld" for="ilPain"><span>Pain</span></label>
    <div class="il-pain"><output id="ilOut" style="background:${painCol(p)}">${Math.round(p)}</output><input id="ilPain" type="range" min="0" max="10" step="1" value="${Math.round(p)}" style="--p:${Math.round(p)*10}%" aria-label="Pain from 0 to 10"></div>
    <div class="il-scale"><span>0 none</span><span>5</span><span>10 worst</span></div>
    <label class="fld" for="ilNotes"><span>Notes (optional)</span><textarea id="ilNotes" rows="2" placeholder="What made it better or worse?">${esc(x?x.notes||'':'')}</textarea></label>
    <div class="fld" style="margin-bottom:4px"><span>Medication taken</span></div>
    <ul class="il-picked" id="ilPicked">${ilMedsHTML()}</ul>
    <div class="il-mchips" id="ilChips">${ilChipsHTML()}</div>
    <div class="il-new" id="ilNew" hidden><input id="ilNewName" placeholder="Medication name" autocomplete="off"><input id="ilNewDose" placeholder="Dose" autocomplete="off"><button type="button" class="primary" id="ilNewAdd" aria-label="Save medication">${ic('check')}</button></div>
    <div class="sh-actions">${x?`<button type="button" class="danger" id="ilDel">Delete</button>`:''}<button class="primary" type="submit">Save</button></div></form>`);
}
function ilRefreshMeds(){const a=$('#ilPicked');if(a)a.innerHTML=ilMedsHTML();const c=$('#ilChips');if(c)c.innerHTML=ilChipsHTML()}
function ilSave(){
  const d=$('#ilDate').value||today(),t=$('#ilTime').value||nowT(),e=find(ILF.inj);if(!e)return;
  const o={inj:ILF.inj,at:`${d}T${t}`,pain:Math.max(0,Math.min(10,num($('#ilPain').value))),notes:($('#ilNotes').value||'').trim(),meds:ILF.meds.filter(m=>m.name).map(m=>({med:m.med||'',name:m.name,dose:(m.dose||'').trim(),time:m.time||''}))};
  const L=injlog();if(ILF.id){const x=L.find(l=>l.id===ILF.id);if(x)Object.assign(x,o)}else L.push({id:uid(),created:Date.now(),...o});
  const latest=injLogs(ILF.inj)[0];if(latest&&num(e.pain)!==latest.pain){e.pain=latest.pain;delete e.sample}
  save();render(false);toast('Logged');NAV_DIR=-1;openInjury(ILF.inj);
}

/* ---------- focus card: no repeated numbers; three aligned stats, centred buttons ---------- */
focusSection=function(){
  const w=focusWeek(),td=of('focus').filter(e=>e.date===today()),tdm=td.reduce((s,e)=>s+num(e.minutes),0);
  const named=w.by.filter(([k])=>k&&k!=='Focus'&&k!=='focus');
  const third=named.length?[fmtDurS(named[0][1]),named[0][0]]:[fmtDurS(tdm),'today'];
  return section('Focus <em>this week</em>',`<div class="card-s rvcard fcard"><div class="rvgrid"><div><b class="num">${fmtDurS(w.total)}</b><span>this week</span></div><div><b class="num">${w.n}</b><span>session${w.n===1?'':'s'}</span></div><div><b class="num">${third[0]}</b><span>${esc(third[1])}</span></div></div><div class="sh-actions" style="margin:0"><button class="secondary" data-focus="">${ic('play')}<span>${FOCUS()?'Open timer':'Start Pomodoro'}</span></button><button class="secondary" id="fcLog3">${ic('list')}<span>Log</span></button></div></div>`,`<button class="link" data-focus="">${ic('plus')}Focus</button>`);
};

/* ---------- clicks for all of the above (window capture runs before the app's document handlers) ---------- */
window.addEventListener('click',ev=>{
  const t=ev.target;if(!t.closest)return;
  const stop=()=>{ev.preventDefault();ev.stopImmediatePropagation()};
  const dc=t.closest('.dchip');if(dc&&t.tagName!=='INPUT'){const i=dc.querySelector('input');stop();try{i.showPicker()}catch(e){i.focus();i.click()}return}
  if(t.closest('.dchip input')){const i=t.closest('.dchip input');try{if(i.showPicker){ev.preventDefault();i.showPicker()}}catch(e){}ev.stopImmediatePropagation();return}
  let b=t.closest('#pjTaskAdd');if(b){stop();pjAddTask(b.dataset.pid);return}
  b=t.closest('#pjSheet [data-chk]');if(b){stop();const x=find(b.dataset.chk);if(!x)return;x.done=!x.done;x.doneAt=Date.now();delete x.sample;save();if(x.done){tick();toast('Done')}
    b.classList.toggle('on',x.done);anim(b.querySelector('i'),{scale:[.5,1]},{spring:true,k:600,d:14});const pid=$('#pjSheet').dataset.pid;setTimeout(()=>{render(false);if($('#pjSheet'))openProject(pid)},x.done?380:0);return}
  b=t.closest('#pjSheet [data-steptask]');if(b){stop();const[pid,sid]=b.dataset.steptask.split(':'),p=find(pid),s=p&&(p.steps||[]).find(x=>x.id===sid);if(!s)return;
    db.entries.push({id:uid(),type:'task',title:s.t,project:p.id,due:s.due||'',priority:'Normal',created:Date.now()});save();render(false);openProject(pid);toast('Added as a task in this project');return}
  b=t.closest('#delBtn');if(b){const f=$('#entryForm');const p=f&&f.dataset.type==='project'?find(f.dataset.id):null;if(p&&projItems(p).length){stop();pjDeleteAsk(b,p);return}}
  b=t.closest('[data-pjdel]');if(b){stop();const m=b.dataset.pjdel;if(m==='cancel'){openForm('project',b.dataset.pid);return}pjDelete(b.dataset.pid,m);return}
  b=t.closest('[data-injlog]');if(b){stop();openInjLog(b.dataset.injlog);return}
  b=t.closest('[data-ilog]');if(b){stop();openInjLog(b.dataset.inj,b.dataset.ilog);return}
  b=t.closest('[data-ilday]');if(b&&$('#injSheet')){stop();const d=b.dataset.ilday;INJ_SEL=d&&INJ_SEL!==d?d:null;openInjury($('#injSheet').dataset.inj,true);return}
  b=t.closest('[data-ilpick]');if(b&&ILF){stop();const m=medsL().find(x=>x.id===b.dataset.ilpick);if(m){ILF.meds.push({med:m.id,name:m.name,dose:m.dose||'',time:nowT()});ilRefreshMeds()}return}
  b=t.closest('[data-ilmx]');if(b&&ILF){stop();ILF.meds.splice(+b.dataset.ilmx,1);ilRefreshMeds();return}
  b=t.closest('[data-ilnew]');if(b){stop();const n=$('#ilNew');n.hidden=!n.hidden;if(!n.hidden)setTimeout(()=>$('#ilNewName').focus(),30);return}
  b=t.closest('#ilNewAdd');if(b&&ILF){stop();const nm=($('#ilNewName').value||'').trim(),ds=($('#ilNewDose').value||'').trim();if(!nm){$('#ilNewName').focus();return}
    let m=medsL().find(x=>(x.name||'').toLowerCase()===nm.toLowerCase());if(!m){m={id:uid(),name:nm,dose:ds};medsL().push(m);save()}
    ILF.meds.push({med:m.id,name:m.name,dose:ds||m.dose||'',time:nowT()});$('#ilNewName').value='';$('#ilNewDose').value='';$('#ilNew').hidden=true;ilRefreshMeds();return}
  b=t.closest('#ilDel');if(b&&ILF){stop();arm(b,'Tap again to delete',()=>{db.injlog=injlog().filter(x=>x.id!==ILF.id);const e=find(ILF.inj),l=injLogs(ILF.inj)[0];if(e&&l)e.pain=l.pain;save();render(false);toast('Deleted');NAV_DIR=-1;openInjury(ILF.inj)});return}
},true);
document.addEventListener('submit',ev=>{if(ev.target.id!=='ilForm')return;ev.preventDefault();ilSave()});
document.addEventListener('input',ev=>{const t=ev.target;
  if(t.id==='ilPain'){const v=+t.value,o=$('#ilOut');t.style.setProperty('--p',v*10+'%');if(o){o.textContent=v;o.style.background=painCol(v)}return}
  if(t.dataset&&t.dataset.ilm!==undefined&&ILF){const m=ILF.meds[+t.dataset.ilm];if(m)m[t.dataset.k]=t.value;return}
  const dc=t.closest&&t.closest('.dchip');if(dc){dc.classList.toggle('set',!!t.value);dc.querySelector('span').textContent=t.value?fmtDate(t.value):'Date'}});
document.addEventListener('change',ev=>{const t=ev.target,dc=t.closest&&t.closest('.dchip');if(dc){dc.classList.toggle('set',!!t.value);dc.querySelector('span').textContent=t.value?fmtDate(t.value):'Date'}});
document.addEventListener('keydown',ev=>{if(ev.key!=='Enter')return;
  if(ev.target.id==='pjTaskIn'){ev.preventDefault();pjAddTask($('#pjTaskAdd').dataset.pid)}
  else if(ev.target.id==='ilNewName'||ev.target.id==='ilNewDose'){ev.preventDefault();$('#ilNewAdd').click()}},true);

/* ---------- header: one fixed layout height for both states, so floating can never move the scroll position ---------- */
(function(){const t=document.getElementById('top');if(!t)return;let tm=0;
  function measure(){const top=document.getElementById('top');if(!top||top.classList.contains('float'))return;
    top.style.setProperty('--toph','auto');const h=Math.ceil(top.getBoundingClientRect().height);if(h>20)top.style.setProperty('--toph',h+'px')}
  window.measureTop=measure;
  const later=()=>{clearTimeout(tm);tm=setTimeout(measure,420)};
  const _rT=render;render=function(a,f,d){const r=_rT(a,f,d);requestAnimationFrame(measure);return r};
  addEventListener('resize',later);
  new MutationObserver(()=>{if(!t.classList.contains('float'))later()}).observe(t,{attributes:true,attributeFilter:['class']});
  requestAnimationFrame(measure);setTimeout(measure,600);
  /* the greeting fit runs on resize / class change; it can no longer move layout, and it is capped so nothing can make it loop */
  const _fit=fitHello;let n=0,t0=0;fitHello=function(){const now=performance.now();if(now-t0>1000){t0=now;n=0}if(++n>6)return;return _fit()};
})();

/* Notebooks strip: keep showing the last strip while it refreshes, so the page never collapses and jumps on re-render */
(function(){if(typeof notebookStrip!=='function')return;const _nb=notebookStrip;let last='';
  notebookStrip=async function(){const el=$('#nbStrip');if(el&&last&&!el.querySelector('.nbs'))el.innerHTML=last;
    await _nb();const e2=$('#nbStrip');if(e2&&e2.querySelector('.nbs'))last=e2.innerHTML}})();

/* ===================== Home v2 (Oct 21): reminders on Home; schedule, due-this-week and food log live in their own tabs ===================== */
TODAY_SECS.splice(1,0,['rem','Reminders','Your open reminders, soonest first']);
/* (old one-time Home setup removed: it ran before data loaded) */
function homeReminders(){
  const rs=of('reminder').filter(e=>!e.done).sort((a,b)=>((a.due||'9999')+(a.time||'')).localeCompare((b.due||'9999')+(b.time||''))).slice(0,6);
  const n=of('reminder').filter(e=>!e.done).length;
  return section('Your <em>reminders</em>',list(rs,'No reminders. Add one with the + button.'),`<button class="link" data-goto="mind:reminder">${n>6?'All '+n:'All'}</button>`);
}
/* removed from the Today tab outright (still in their own tabs): due this week, today's schedule, eaten today */
for(let i=TODAY_SECS.length-1;i>=0;i--)if(['due','sched','eaten'].includes(TODAY_SECS[i][0]))TODAY_SECS.splice(i,1);
const TODAY_OUT=/<section class="sec"><div class="sec-h"><h2>(Due <em>this week|Today’s <em>schedule|Eaten <em>today)[\s\S]*?<\/section>/g;
const _vtHome2=viewToday;viewToday=function(){let h=_vtHome2().replace(TODAY_OUT,'');const H=new Set([...(db.settings.todayHide||[]),'due','sched','eaten']);
  if(!H.has('rem')){const r=homeReminders(),i=h.indexOf('<section class="sec"><div class="sec-h"><h2>Habits');
    if(i>=0)h=h.slice(0,i)+r+h.slice(i);else{const c=h.indexOf('<div class="chips"');const e=c>=0?h.indexOf('</div>',c)+6:-1;h=e>5?h.slice(0,e)+r+h.slice(e):h+r}}
  /* the bus card used to sit in front of "Due this week"; keep it on Home when that section is hidden */
  {const sp=h.indexOf('<div class="sprig'),ii=h.indexOf('<section class="sec"><div class="sec-h"><h2>Insights');
    if(sp>=0&&ii>sp){const ie=h.indexOf('</section>',ii)+10,ins=h.slice(ii,ie);h=h.slice(0,ii)+h.slice(ie);const L=h.indexOf('<section class="sec"><div class="sec-h"><h2>Logging'),at=L>=0?L:h.indexOf('<div class="sprig');h=h.slice(0,at)+ins+h.slice(at)}}
  if(H.has('due')&&typeof busCard==='function'&&!/class="card-s bus"/.test(h)){const b=busCard();if(b){const i=h.indexOf('<section class="sec"><div class="sec-h"><h2>Logging');h=i>=0?h.slice(0,i)+b+h.slice(i):h+b}}
  return h};
/* big Home card: each of the four tiles gets its own colour so they read apart at a glance */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="tsTint">
.ts-grid>button{--tc:255 255 255;background:linear-gradient(155deg,rgb(var(--tc) / .26),rgb(var(--tc) / .07) 70%)!important;border:1px solid rgb(var(--tc) / .38)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .14);position:relative;overflow:hidden}
.ts-grid>button::before{content:"";position:absolute;left:10px;right:10px;top:0;height:2px;border-radius:0 0 2px 2px;background:rgb(var(--tc))}
.ts-grid>button svg.i{color:rgb(var(--tc));opacity:1}
.ts-grid>button small{color:rgb(var(--tc));opacity:.95}
.ts-grid>button:nth-child(1){--tc:134 207 160}
.ts-grid>button:nth-child(2){--tc:169 155 255}
.ts-grid>button:nth-child(3){--tc:240 109 68}
.ts-grid>button:nth-child(4){--tc:255 196 107}
:root[data-theme="light"] .ts-grid>button small{filter:brightness(.7)}
</style>`);

/* ===================== design accents (Oct 21): the intro's pixel + spline language, used sparingly ===================== */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="pxcss">
/* 1. pixel progress bars */
.ts-leg .tb{height:6px!important;border-radius:1px!important;-webkit-mask:repeating-linear-gradient(90deg,#000 0 6px,transparent 6px 8px);mask:repeating-linear-gradient(90deg,#000 0 6px,transparent 6px 8px)}
.ts-leg .tb i{border-radius:0!important}
/* 2. pixel glyph on section titles */
.sec-h h2::before{content:"";display:inline-block;width:4px;height:4px;margin:0 13px 0 1px;vertical-align:.2em;background:#F06D44;box-shadow:4px -4px 0 #86CFA0,8px 0 0 #F2A65A;opacity:.9}
/* 3 + 4. spline waves and a pixel dither inside the big header cards */
.hero{isolation:isolate}
.hero>.pxw{position:absolute;left:0;right:0;bottom:0;width:100%;height:46px;pointer-events:none;z-index:-1;opacity:.6}
.hero>.pxd{position:absolute;right:0;bottom:0;width:112px;height:112px;pointer-events:none;z-index:-1;opacity:.3;mix-blend-mode:soft-light}
/* 5. pixel sprout in empty states */
.empty svg.pxs{width:40px;height:44px;flex:none;shape-rendering:crispEdges;filter:drop-shadow(0 0 6px rgb(240 109 68 / .25))}
/* 6. pixel sparkle on the active dock tab */
#tabs button.on{position:relative}
#tabs button.on::after{content:"";position:absolute;top:8px;right:12px;width:3px;height:3px;background:#FFE2B8;box-shadow:3px 3px 0 rgb(255 255 255 / .55),-3px 3px 0 rgb(255 255 255 / .3);animation:pxtw 2.6s steps(2) infinite;pointer-events:none}
@keyframes pxtw{0%,70%{opacity:1}85%{opacity:.25}100%{opacity:1}}
@media (prefers-reduced-motion:reduce){#tabs button.on::after{animation:none}}
</style>`);
const PX_SPROUT=(()=>{const C=IX_COL;let r='';IX_SPRITE.forEach((row,j)=>[...row].forEach((c,i)=>{if(C[c])r+=`<rect x="${i}" y="${j}" width="1" height="1" fill="${C[c]}"/>`}));
  return`<svg class="pxs" viewBox="0 0 ${IX_SPRITE[0].length} ${IX_SPRITE.length}" aria-hidden="true">${r}</svg>`})();
const PX_WAVE=(()=>{const L=(y,a,ph)=>{let d=`M0 ${y}`;for(let x=0;x<=300;x+=10)d+=` L${x} ${(y+a*Math.sin(x/300*Math.PI*2*1.4+ph)+a*.4*Math.sin(x/300*Math.PI*2*3.1-ph)).toFixed(1)}`;return d};
  return`<svg class="pxw" viewBox="0 0 300 46" preserveAspectRatio="none" aria-hidden="true"><path d="${L(26,9,0)}" fill="none" stroke="rgb(255 255 255 / .22)" stroke-width="1.2" vector-effect="non-scaling-stroke"/><path d="${L(31,7,1.9)}" fill="none" stroke="rgb(240 109 68 / .45)" stroke-width="1.2" vector-effect="non-scaling-stroke"/><path d="${L(36,6,3.6)}" fill="none" stroke="rgb(134 207 160 / .40)" stroke-width="1.2" vector-effect="non-scaling-stroke"/></svg>`})();
const PX_DITHER=(()=>{let r='';const N=14,h=(i,j)=>{let x=(i*73856093^j*19349663)>>>0;x=(x^(x>>>13))*1274126177>>>0;return(x%1000)/1000};
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const d=Math.hypot(N-1-i,N-1-j)/(N*1.15);if(h(i,j)>d*1.05)r+=`<rect x="${i*8}" y="${j*8}" width="6" height="6" fill="${h(j,i)<.25?'#F2A65A':'#fff'}"/>`}
  return`<svg class="pxd" viewBox="0 0 112 112" aria-hidden="true" shape-rendering="crispEdges">${r}</svg>`})();
function pxDecorate(root){try{
  root.querySelectorAll('.hero').forEach(h=>{if(!h.querySelector(':scope>.pxw'))h.insertAdjacentHTML('afterbegin',PX_WAVE+PX_DITHER)});
  root.querySelectorAll('.empty svg.art').forEach(s=>s.outerHTML=PX_SPROUT);
}catch(e){}}
const _renderPx=render;render=function(a,f,d){_renderPx(a,f,d);pxDecorate(document.getElementById('view')||document)};

/* ===================== extra headline styles (free Google Fonts, loaded only when picked) ===================== */
const HEAD_FONTS={tech:'Tektur:wght@500;700',wide:'Michroma',pixel:'Pixelify+Sans:wght@500;700',groovy:'Shrikhand',flare:'Gloock'};
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="headx">
:root[data-head="tech"]{--serif:'Tektur','Geist',sans-serif}
:root[data-head="wide"]{--serif:'Michroma','Geist',sans-serif}
:root[data-head="pixel"]{--serif:'Pixelify Sans','Geist',sans-serif}
:root[data-head="groovy"]{--serif:'Shrikhand','Geist',serif}
:root[data-head="flare"]{--serif:'Gloock',Georgia,serif}
:root[data-head="tech"] :is(h1,h2,h3){font-weight:700;letter-spacing:.01em}
:root[data-head="wide"] :is(h1,h2,h3){font-weight:400;letter-spacing:-.05em}
:root[data-head="wide"] #hi,:root[data-head="wide"] .hero .big{letter-spacing:-.03em}
:root[data-head="pixel"] :is(h1,h2,h3){font-weight:600;letter-spacing:.02em}
:root[data-head="groovy"] :is(h1,h2,h3){font-weight:400;letter-spacing:0}
:root[data-head="groovy"] :is(h1,h2,h3) em,:root[data-head="tech"] :is(h1,h2,h3) em,:root[data-head="wide"] :is(h1,h2,h3) em,:root[data-head="pixel"] :is(h1,h2,h3) em{font-style:normal}
:root[data-head="flare"] :is(h1,h2,h3){font-weight:400;letter-spacing:-.005em}
.lookset .seg2:has([data-look="head"]){flex-wrap:wrap;row-gap:6px}
.lookset .seg2:has([data-look="head"]) button{flex:1 1 22%}
</style>`);
function headFont(){const k=document.documentElement.dataset.head,f=HEAD_FONTS[k];if(!f||document.getElementById('hf-'+k))return;
  const l=document.createElement('link');l.id='hf-'+k;l.rel='stylesheet';l.href=`https://fonts.googleapis.com/css2?family=${f}&display=swap`;
  l.onload=()=>{try{(document.fonts?document.fonts.ready:Promise.resolve()).then(()=>{if(typeof fitHello==='function')fitHello()})}catch(e){}};document.head.appendChild(l)}
headFont();new MutationObserver(headFont).observe(document.documentElement,{attributes:true,attributeFilter:['data-head']});

/* ===================== type themes by area (Headlines → "By area", the default) =====================
   Today = Michroma (wide/futuristic) · Week = Pixelify Sans (pixel) · Work = Tektur (technical)
   Health = Gloock (editorial) · Ideas = Shrikhand (groovy). Page title, greeting, section titles and the
   big card's watermark word take the area's face; body text, numbers and panels stay as they are. */
HEAD_FONTS.areas='Michroma&family=Pixelify+Sans:wght@500;700&family=Tektur:wght@500;700&family=Gloock&family=Shrikhand';

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="areacss">
:root[data-head="areas"][data-area="today"] :is(#top,#view){--serif:'Michroma','Geist',sans-serif;--areaf:'Michroma','Geist',sans-serif}
:root[data-head="areas"][data-area="plan"] :is(#top,#view){--serif:'Pixelify Sans','Geist',sans-serif;--areaf:'Pixelify Sans','Geist',sans-serif}
:root[data-head="areas"][data-area="work"] :is(#top,#view){--serif:'Tektur','Geist',sans-serif;--areaf:'Tektur','Geist',sans-serif}
:root[data-head="areas"][data-area="health"] :is(#top,#view){--serif:'Gloock',Georgia,serif;--areaf:'Gloock',Georgia,serif}
:root[data-head="areas"][data-area="mind"] :is(#top,#view){--serif:'Shrikhand','Geist',serif;--areaf:'Shrikhand','Geist',serif}
:root[data-head="areas"] :is(#top,#view) :is(h1,h2,h3) em{font-style:normal}
:root[data-head="areas"] .hart .hw{font-family:var(--areaf,var(--ui))}
/* per-face tuning so every area sits at the same visual size */
:root[data-head="areas"][data-area="today"] :is(#top,#view) :is(h1,h2){font-weight:400;letter-spacing:-.045em}
:root[data-head="areas"][data-area="today"] #view h2{font-size:17px}
:root[data-head="areas"][data-area="today"] .hello h1{font-size:clamp(17px,5vw,21px)}
:root[data-head="areas"][data-area="plan"] :is(#top,#view) :is(h1,h2){font-weight:600;letter-spacing:.01em}
:root[data-head="areas"][data-area="work"] :is(#top,#view) :is(h1,h2){font-weight:700;letter-spacing:.005em}
:root[data-head="areas"][data-area="work"] #view h2{font-size:21px}
:root[data-head="areas"][data-area="health"] :is(#top,#view) :is(h1,h2){font-weight:400}
:root[data-head="areas"][data-area="mind"] :is(#top,#view) :is(h1,h2){font-weight:400;letter-spacing:.005em}
:root[data-head="areas"][data-area="mind"] #view h2{font-size:21px}
:root[data-head="areas"][data-area="today"] .hart .hw{letter-spacing:-.06em;font-size:34px;font-weight:400}
:root[data-head="areas"][data-area="mind"] .hart .hw{font-weight:400;letter-spacing:0}
:root[data-head="areas"][data-area="health"] .hart .hw{font-weight:400}
:root[data-head="areas"][data-area="plan"] .hart .hw{font-weight:700}
</style>`);
const _renderArea=render;render=function(a,f,d){document.documentElement.dataset.area=state.tab;_renderArea(a,f,d)};
document.documentElement.dataset.area=state.tab;headFont();

/* ===================== sync: merge settings, habit ticks and other plain objects FIELD BY FIELD =====================
   Before: an object like settings or the habit log synced as one block, so the last device to touch ANY field
   replaced every field (a font choice or a habit tick could vanish). Now each field (two levels deep, e.g.
   hlog → day → habit) carries its own change time in db._fu, and the newer side wins per field.
   Older copies without _fu fall back to the block's time, so mixed app versions still merge sensibly. */
(function(){
  if(typeof mergeDocs!=='function'||typeof SYNC_SKIP==='undefined')return;
  SYNC_SKIP.add('_fu');
  const isPO=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const FU_SKIP=new Set(['entries','tomb','_ku','_fu','_loc']);
  const poKeys=d=>Object.keys(d||{}).filter(k=>!FU_SKIP.has(k)&&isPO(d[k]));
  const SEP='\u0001';
  const flat=o=>{const m={};for(const a of Object.keys(o||{})){const v=o[a];if(isPO(v)&&Object.keys(v).length){for(const b of Object.keys(v))m[a+SEP+b]=JSON.stringify(v[b])}else m[a]=JSON.stringify(v===undefined?null:v)}return m};
  const unflat=m=>{const o={};const ps=Object.keys(m).sort();
    for(const p of ps)if(p.indexOf(SEP)<0){try{o[p]=JSON.parse(m[p])}catch(e){}}
    for(const p of ps){const i=p.indexOf(SEP);if(i<0)continue;const a=p.slice(0,i),b=p.slice(i+1);if(!isPO(o[a]))o[a]={};try{o[a][b]=JSON.parse(m[p])}catch(e){}}
    return o};
  const sortDeep=v=>Array.isArray(v)?v.map(sortDeep):isPO(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sortDeep(v[k])])):v;
  const FLAT={};
  const _sb=syncBase;syncBase=function(){_sb();for(const k of Object.keys(FLAT))delete FLAT[k];for(const k of poKeys(db))FLAT[k]=flat(db[k])};
  const _st=stampSync;stampSync=function(){const had=!!SH.map;_st();if(!had)return;
    const now=Date.now();let ch=false;db._fu=db._fu||{};
    const keys=new Set([...poKeys(db),...Object.keys(FLAT)]);
    for(const k of keys){const cur=isPO(db[k])?flat(db[k]):{},old=FLAT[k]||{},fu=db._fu[k]||(db._fu[k]={});
      for(const p of new Set([...Object.keys(cur),...Object.keys(old)]))if(cur[p]!==old[p]){fu[p]=now;ch=true}
      FLAT[k]=cur}
    if(ch){SYNCST.dirty=true;SYNCST.gen++}};
  const _md=mergeDocs;mergeDocs=function(L,R){const out=_md(L,R);
    const lk=L._ku||{},rk=R._ku||{},lf=L._fu||{},rf=R._fu||{};out._fu={};
    for(const k of new Set([...Object.keys(lf),...Object.keys(rf)]))out._fu[k]={...(rf[k]||{})};
    for(const k of new Set([...poKeys(L),...poKeys(R)])){
      if((L[k]!=null&&!isPO(L[k]))||(R[k]!=null&&!isPO(R[k])))continue;
      const a=L[k]?flat(L[k]):{},b=R[k]?flat(R[k]):{},fa=lf[k]||{},fb=rf[k]||{},res={},fu={};
      for(const p of new Set([...Object.keys(a),...Object.keys(b),...Object.keys(fa),...Object.keys(fb)])){
        const ta=fa[p]!=null?fa[p]:(p in a?(lk[k]||0):0),tb=fb[p]!=null?fb[p]:(p in b?(rk[k]||0):0);
        const src=ta>=tb?a:b;if(p in src)res[p]=src[p];fu[p]=Math.max(ta,tb)}
      out[k]=unflat(res);out._fu[k]=fu}
    if(out.settings)out.settings=cleanSettings(out.settings);
    return out};
  /* compare copies by content, not by key order, so two devices never ping-pong uploads */
  const _cn=canon;canon=function(d){if(!d)return'';const o={...d};for(const k of [...poKeys(d),'_fu'])if(o[k])o[k]=sortDeep(o[k]);return _cn(o)};
})();

/* ===================== fixed type system (Oct 22): no font picker; every face has a job =====================
   Gloock (Flare)  → headlines: page titles, greeting, section titles, panel titles
   Tektur          → numbers and data labels (everything that used the mono face)
   Michroma        → small caps labels (dates, "KCAL LEFT", stat captions)
   Pixelify Sans   → the big faded word on each tab's main card
   Shrikhand       → Ideas only: its page title and card word (the creative corner)
   Geist stays the body font; Doto stays on the big dial number. */
HEAD_FONTS.type='Gloock&family=Tektur:wght@400;500;600;700;800&family=Michroma&family=Pixelify+Sans:wght@500;700&family=Shrikhand';
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="typecss">
:root[data-head="type"]{--serif:'Gloock',Georgia,serif;--mono:'Tektur','Space Mono',ui-monospace,monospace}
:root[data-head="type"] :is(h1,h2,h3){font-weight:400;letter-spacing:-.005em}
:root[data-head="type"] :is(h1,h2,h3,#hi) em{font-style:italic;color:var(--accent)}
:root[data-head="type"] .cap{font-family:'Michroma','Geist',sans-serif;font-size:9.5px;letter-spacing:.06em;font-weight:400}
:root[data-head="type"] .hart .hw{font-family:'Pixelify Sans','Geist',sans-serif;font-weight:700;letter-spacing:0}
:root[data-head="type"][data-area="mind"] #top h1,:root[data-head="type"][data-area="mind"] .hart .hw{font-family:'Shrikhand','Geist',serif;font-weight:400}
:root[data-head="type"] :is(.ts-grid b,.ts-leg .tv b,.num,b.num){font-variant-numeric:tabular-nums}
/* more weight where the eye needs it */
:root[data-head="type"] :is(.ts-leg .tl,.ts-grid small,.chip,.pill,.habit,.habit b,.habit span,.link,.trow b,.fld>span,.seg2 button,.folder b,.ts-pill,.ts-pill b,.qbar input,.tab span,#tabs button){font-weight:700}
:root[data-head="type"] .ts-leg .tv small{font-weight:600}
</style>`);
(function(){const _al=applyLook;applyLook=function(){const g=db.settings;g.head='type';g.corners='round';g.icons='color';g.intro='orbit';_al();headFont()}})();
document.documentElement.dataset.head='type';headFont();
/* "Plan this day": each task card has a fixed width; the title wraps to two lines, then ends in … — never spills out */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="tchipfix">
.tray-l .tchip{flex:none;width:clamp(140px,42vw,210px);max-width:none!important;min-width:0;white-space:normal;overflow:hidden;box-sizing:border-box}
.tray-l .tchip .tt{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;width:100%;line-height:1.25;word-break:break-word}
.tray-l .tchip small{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
</style>`);
/* Week: the full "Due this week" list (tasks, reminders and Canvas/calendar due items) now lives here */
const _vpDue=viewPlan;viewPlan=function(){let h=_vpDue();
  const due=[...db.entries.filter(e=>(e.type==='task'||e.type==='reminder')&&!e.done&&e.due&&dayDiff(e.due)<=7),...(typeof extDue==='function'?extDue(0,7):[])].sort(byDue);
  const openN=due.filter(e=>!(e.done||(e.type==='ext'&&typeof isExtDone==='function'&&isExtDone(e)))).length;
  const sec=section('Due <em>this week</em>',list(due,'Nothing due in the next 7 days.'),`<span class="cap">${openN} open</span>`);
  const i=h.indexOf('<section class="sec"><div class="sec-h"><h2>All <em>classes');return i>=0?h.slice(0,i)+sec+h.slice(i):h+sec};

/* ===================== motion pass (Oct 22): natural, never-instant feedback; Apple-style ease-out curves =====================
   --ease-out: the iOS sheet curve; --spring: a soft overshoot for things that land. Presses dip in ~0.12 s and spring back
   ~0.4 s; colour/state changes cross-fade instead of flipping. Reduce Motion turns all of it off. */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="motioncss">
:root{--ease-out:cubic-bezier(.32,.72,0,1);--spring:cubic-bezier(.34,1.36,.64,1)}
:where(button,.chip,.pill,.tile,.ts-tile,.card-s,.row,.folder,.habit,.tchip,.ib,.sw,.seg2 button,.link,.ts-grid>button,.ts-leg>button){
  transition:transform .42s var(--spring),background-color .28s var(--ease-out),color .28s var(--ease-out),border-color .28s var(--ease-out),box-shadow .32s var(--ease-out),opacity .28s var(--ease-out)}
:where(button,.chip,.pill,.tile,.ts-tile,.folder,.habit,.tchip,.ib,.sw,.seg2 button,.ts-grid>button):active{transform:scale(.955);transition-duration:.14s,.14s,.14s,.14s,.14s,.14s;transition-timing-function:var(--ease-out)}
:where(.card-s,.row,.ts-leg>button):active{transform:scale(.985);transition-duration:.14s;transition-timing-function:var(--ease-out)}
.tabs .ind{transition:background-color .3s var(--ease-out),-webkit-backdrop-filter .3s var(--ease-out),backdrop-filter .3s var(--ease-out),box-shadow .3s var(--ease-out)}
.tabs .ind::before,.tabs .ind::after{transition:opacity .3s var(--ease-out)}
#tabs button svg,#tabs button span{transition:color .3s var(--ease-out),transform .42s var(--spring),opacity .3s var(--ease-out)}
.sheet{transition-timing-function:var(--ease-out)!important}
input,textarea,select{transition:border-color .25s var(--ease-out),box-shadow .25s var(--ease-out),background-color .25s var(--ease-out)}
/* big cards: the old flat drawing never shows once the 3D art is used (it used to flash over the text), and the 3D art settles in */
.hero[data-ph] .hero-art,.hero.hasph .hero-art{display:none!important}
.hart .h3d{animation:h3settle .7s var(--ease-out) both}
.hart .hw{animation:hwIn .6s var(--ease-out) both}
@keyframes h3settle{from{opacity:0;transform:perspective(520px) rotateX(55deg) rotateZ(-40deg) translateZ(-24px) scale(.9)}to{opacity:1;transform:perspective(520px) rotateX(55deg) rotateZ(-40deg)}}
@keyframes hwIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){:where(button,.chip,.pill,.tile,.card-s,.row,.folder,.habit,.tchip,.ib,.sw){transition:none!important}.hart .h3d,.hart .hw{animation:none!important}}
html[data-motion="off"] .hart .h3d,html[data-motion="off"] .hart .hw{animation:none!important}
</style>`);

/* ===================== big-card art in real 3D (Oct 22) =====================
   Each card's own drawing (or its icon when it has none) becomes a solid 3D object: 7 copies stacked in depth,
   darker toward the back, tilted in perspective, with a soft floor shadow. Replaces the stacked glass panels.
   Built in the same frame as the card, so nothing flashes; it settles in once with an ease-out. */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="a3dcss">
.hart .h3d{display:none!important}
.hero .a3d{position:absolute;right:12px;top:56px;width:124px;height:98px;z-index:0;pointer-events:none;perspective:620px;animation:a3in .7s var(--ease-out,cubic-bezier(.32,.72,0,1)) both}
.hero .a3d .a3w{position:absolute;inset:0;transform-style:preserve-3d;transform:rotateX(18deg) rotateY(-28deg) rotateZ(3deg)}
.hero .a3d svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;color:color-mix(in srgb,var(--hc,#F06D44) var(--lt,100%),#000)}
.hero .a3d svg.f{color:color-mix(in srgb,var(--hc,#F06D44) 70%,#fff);filter:drop-shadow(0 0 6px color-mix(in srgb,var(--hc,#F06D44) 60%,transparent))}
.hero .a3d svg.ic{inset:12% 18%;width:64%;height:76%}
.hero .a3d svg.ic *{stroke-width:2.1}
.hero .a3d .ash{position:absolute;left:14%;right:8%;bottom:-16px;height:18px;border-radius:50%;background:radial-gradient(closest-side,rgb(0 0 0 / .4),transparent);transform:rotateZ(3deg)}
@keyframes a3in{from{opacity:0;transform:translateY(8px) scale(.94)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.hero .a3d{animation:none}}
html[data-motion="off"] .hero .a3d{animation:none}
</style>`);
const A3D_SEEN={};
function art3d(t){
  let inner='',vb='0 0 200 156',cls='';
  if(typeof ARTS!=='undefined'&&ARTS[t])inner=ARTS[t];
  else{const ico=typeof HICON!=='undefined'&&HICON[t]?ic(HICON[t]):'';const m=ico.match(/<svg[^>]*viewBox="([^"]+)"[^>]*>([\s\S]*)<\/svg>/);if(!m)return'';vb=m[1];inner=m[2];cls=' ic'}
  const N=7;let L='';
  for(let k=N-1;k>=1;k--)L+=`<svg class="${cls.trim()}" viewBox="${vb}" style="transform:translateZ(${(-k*2.4).toFixed(1)}px);--lt:${Math.round(78-k*7)}%" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  L+=`<svg class="f${cls}" viewBox="${vb}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  return`<div class="a3d" aria-hidden="true"><div class="ash"></div><div class="a3w">${L}</div></div>`;
}
(function(){const _hp=hydratePhotos;hydratePhotos=function(){_hp();
  for(const h of $$('#view .hero[data-ph].hasph')){h.querySelectorAll('.h3d').forEach(x=>x.remove());if(h.querySelector(':scope>.a3d'))continue;const t=h.dataset.ph;if(!HWORD[t])continue;
    h.querySelectorAll(':scope>.hero-art,.h3d').forEach(x=>x.remove());const a=art3d(t);if(a){h.insertAdjacentHTML('afterbegin',a);const k=state.tab+':'+t,now=Date.now();if(now-(A3D_SEEN[k]||0)<4000)h.querySelector(':scope>.a3d').style.animation='none';A3D_SEEN[k]=now}}}})();

/* ===================== every pop-up grows out of the button that opened it, and goes back into it =====================
   Panels: scale up from the tapped button (or the last touch point) with the iOS ease-out curve; closing — by X, tapping
   outside or swiping down — shrinks back into that same point. Menus already drop from their button. */
let POPPT=null;
document.addEventListener('pointerdown',e=>{if(!e.target.closest||e.target.closest('.sheet'))return;POPPT=[e.clientX,e.clientY]},true);
(function(){
  const sh=()=>$('.sheet'),EO='cubic-bezier(.32,.72,0,1)';
  const originPt=()=>{const b=typeof lastTrigger!=='undefined'&&lastTrigger&&lastTrigger.isConnected?lastTrigger.getBoundingClientRect():null;
    if(b&&b.width)return[b.left+b.width/2,b.top+b.height/2];return POPPT||[innerWidth/2,innerHeight-40]};
  const layoutRect=s=>{try{s.getAnimations().forEach(x=>x.cancel())}catch(e){}const t=s.style.transform,tr=s.style.transition;s.style.transition='none';s.style.transform='none';const r=s.getBoundingClientRect();s.style.transform=t;s.style.transition=tr;return{left:r.left,top:r.top,width:r.width,height:r.height}};
  /* express the grow point from the edge the panel is attached to, so it stays on the button if the panel's height changes */
  const orgCss=(s,pt,L)=>{const x=(pt[0]-L.left).toFixed(1);
    if(s.classList.contains('m-bottom')&&!s.classList.contains('tall'))return`${x}px calc(100% - ${(L.top+L.height-pt[1]).toFixed(1)}px)`;
    if(s.classList.contains('m-zoom'))return`${x}px calc(50% + ${(pt[1]-(L.top+L.height/2)).toFixed(1)}px)`;
    return`${x}px ${(pt[1]-L.top).toFixed(1)}px`};
  const _open=openSheet;openSheet=function(h){
    const wasOpen=!wrap.hidden&&wrap.classList.contains('open');const r=_open.apply(this,arguments);
    const s=sh();if(wasOpen||!s||noMotion())return r;
    const pt=originPt();s._org=pt;const L=layoutRect(s);
    s.style.transformOrigin=orgCss(s,pt,L);s.style.transition='none';
    try{s.getAnimations().forEach(a=>a.cancel());const a=s.animate([{transform:'scale(.1)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:460,easing:EO});a.onfinish=()=>{s.style.transition=''}}catch(e){s.style.transition=''}
    return r};
  const _close=closeSheet;closeSheet=function(){
    const s=sh();if(!s||wrap.hidden||noMotion())return _close.apply(this,arguments);
    const cur=s.style.transform&&s.style.transform!=='none'?s.style.transform:'translate(0,0)';
    const pt=s._org||originPt(),L=layoutRect(s);
    s.style.transformOrigin=orgCss(s,pt,L);
    const r=_close.apply(this,arguments);
    try{s.getAnimations().forEach(a=>a.cancel());s.animate([{transform:cur,opacity:1},{transform:'translate(0,0) scale(.1)',opacity:0}],{duration:300,easing:'cubic-bezier(.4,0,.6,1)',fill:'forwards'})}catch(e){}
    return r};
})();
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="popcss">
.menu{transform-origin:50% 0;transition:opacity .26s cubic-bezier(.32,.72,0,1),transform .34s cubic-bezier(.32,.72,0,1)!important}
.menu.hide{transform:scale(.3) translateY(-10px)!important}
.menu.up.hide{transform:scale(.3) translateY(10px)!important}
</style>`);


/* ===================== Oct 22 fixes =====================
   1. "Stop speaking" really hides when JARVIS is quiet (its display style was overriding [hidden]).
   2. Card watermark word: room for descenders (the g in "Grades" was clipped into a b).
   3. Today: the quick-add bar is gone.
   4. Ideas tabs in your order: Ideas, Reminders, Notes, Trips, Cards, Scrap. */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="fix22">
.jvh-hush[hidden]{display:none!important}
.hart .hw{line-height:1.22!important;padding-bottom:.1em;top:6px!important;overflow:visible!important}
</style>`);
for(let i=TODAY_SECS.length-1;i>=0;i--)if(TODAY_SECS[i][0]==='quick')TODAY_SECS.splice(i,1);
{const _vtQ=viewToday;viewToday=function(){return _vtQ().replace(/<form class="qbar"[\s\S]*?<\/form>/,'')}}
{const ORD=['idea','reminder','note','trip','cards','scrap'];TABS.mind.subs.sort((a,b)=>{const x=ORD.indexOf(a[0]),y=ORD.indexOf(b[0]);return(x<0?99:x)-(y<0?99:y)})}

/* 5. pop-ups grow from the button you actually touched: the element under your finger at touch-down wins over
      the last "trigger" the app remembered (that one could be stale and send the animation to the wrong place). */
let POPEL=null,POPAT=0;
document.addEventListener('pointerdown',e=>{if(!e.target.closest||e.target.closest('.sheet'))return;POPEL=e.target.closest('button,a,[role=button],.chip,.tile,.row,.card-s,.habit,.folder,.ib,.fab,[data-add],[data-open]');POPAT=Date.now()},true);
{const _o=openSheet;openSheet=function(){const keep=typeof lastTrigger!=='undefined'?lastTrigger:null;
  if(POPEL&&POPEL.isConnected&&Date.now()-POPAT<2500){try{lastTrigger=POPEL}catch(e){}}
  return _o.apply(this,arguments)}}

/* 6. Leave-for-class alerts. The server watches live NMG times every minute and pings you: start getting ready
      (bus − 45), finish packing (bus − 15), leave now (bus − walk − 1). Works with the phone locked and the laptop off.
      Only class START TIMES go to the server (no names). Settings: db.settings.leave = {on, walk, ride, buffer}. */
function leavePlan(){
  const g=db.settings.leave||{},b=(typeof busCfg==='function'?busCfg():[])[0]||{route:'NMG',stop:'1411',name:'Red Maple'};
  const classes=[];for(let i=0;i<7;i++){const d=addDays(i);of('class').filter(e=>(e.days||[]).includes(wdOf(d))&&e.start).forEach(e=>{const t=+atLocal(d,e.start);if(t>Date.now())classes.push(t)})}
  return{on:g.on!==false,route:b.route,stop:b.stop,stopName:b.name||'',walk:g.walk||7,ride:g.ride||12,buffer:g.buffer??3,tz:Intl.DateTimeFormat().resolvedOptions().timeZone,classes:[...new Set(classes)].sort((a,b)=>a-b)}}
let LEAVE_T=0;
async function leaveSync(force){try{if(typeof syncOn!=='function'||!syncOn())return;const p=leavePlan(),k=JSON.stringify(p);
  if(!force&&lsGet('ishiros.leave')===k&&Date.now()-(+lsGet('ishiros.leaveAt')||0)<6*36e5)return;
  await api('/leave',{method:'PUT',body:k});lsSet('ishiros.leave',k);lsSet('ishiros.leaveAt',String(Date.now()))}catch(e){}}
afterSplash(()=>setTimeout(()=>leaveSync(),4000));
document.addEventListener('visibilitychange',()=>{if(!document.hidden){clearTimeout(LEAVE_T);LEAVE_T=setTimeout(()=>leaveSync(),3000)}});
{const _as=afterSave;afterSave=function(){_as.apply(this,arguments);clearTimeout(LEAVE_T);LEAVE_T=setTimeout(()=>leaveSync(),5000)}}

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="ixrun">html.ix-run .dock,html.ix-run nav.tabs{visibility:hidden!important}</style>`);
/* while the intro plays, background updates (sync, bus, calendar) don't rebuild Home under it; one render happens right after */
{const _rI=render;render=function(a,f,d){if(window.__ixLive&&!a&&!f){window.__ixPend=true;return}return _rI.apply(this,arguments)}}

/* full-screen overlays (JARVIS, focus timer, card study, notebooks) grow from the button you touched and shrink back into it */
{const POPIDS=new Set(['jvHud','fcView','crWrap','nbView']),EO='cubic-bezier(.32,.72,0,1)';
  const pt=()=>{if(POPEL&&POPEL.isConnected&&Date.now()-POPAT<2500){const r=POPEL.getBoundingClientRect();if(r.width)return[r.left+r.width/2,r.top+r.height/2]}return POPPT||[innerWidth/2,innerHeight-40]};
  const popIn=el=>{if(noMotion())return;const p=pt();el._org=p;el.style.transformOrigin=`${p[0]}px ${p[1]}px`;
    try{el.getAnimations().forEach(a=>a.cancel());el.animate([{transform:'scale(.06)',opacity:0,borderRadius:'44px'},{transform:'none',opacity:1,borderRadius:'0px'}],{duration:480,easing:EO})}catch(e){}};
  const popOut=el=>{if(noMotion())return;const p=el._org||pt();el.style.transformOrigin=`${p[0]}px ${p[1]}px`;
    try{el.getAnimations().forEach(a=>a.cancel());const a=el.animate([{transform:'none',opacity:1},{transform:'scale(.06)',opacity:0,borderRadius:'44px'}],{duration:300,easing:'cubic-bezier(.4,0,.6,1)',fill:'forwards'});
      setTimeout(()=>{if(!el.classList.contains('on'))a.cancel()},700)}catch(e){}};
  new MutationObserver(ms=>{for(const m of ms){const el=m.target;if(!POPIDS.has(el.id))continue;const on=el.classList.contains('on'),was=(m.oldValue||'').split(/\s+/).includes('on');
    if(on&&!was)popIn(el);else if(!on&&was)popOut(el)}}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class'],attributeOldValue:true});}

/* ===================== Oct 22 (evening) =====================
   a. "Stop speaking" follows what is REALLY playing: our own utterance start/end (iOS can leave speechSynthesis.speaking stuck on). */
try{if(typeof speechSynthesis!=='undefined'){const _sp=speechSynthesis.speak.bind(speechSynthesis),_cn=speechSynthesis.cancel.bind(speechSynthesis);
  speechSynthesis.speak=u=>{const n=String(u&&u.text||'').length;JH.ttsUntil=Date.now()+Math.min(60000,1800+n*85);const end=()=>{JH.ttsUntil=0;try{jvHudState()}catch(e){}};try{u.addEventListener('end',end);u.addEventListener('error',end)}catch(e){}return _sp(u)};
  speechSynthesis.cancel=()=>{JH.ttsUntil=0;return _cn()}}}catch(e){}
const jvTalking=()=>(!JA.paused&&!JA.ended&&JA.currentTime>0)||Date.now()<(JH.ttsUntil||0);

JA.addEventListener('ended',()=>{JH.playing=false});JA.addEventListener('pause',()=>{JH.playing=false});

/* b. card watermark word: Pixelify at a lighter weight with a little tracking, so C and G keep their openings (bold closed them into O and B) */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="hwfix">
:root[data-head="type"] .hart .hw{font-weight:500!important;letter-spacing:.045em!important}
/* c. weekly nutrition: premium meter look */
.fdw-grid{gap:9px 5px!important}
.fdw-c{height:58px!important;border-radius:var(--r-s)!important;margin:0 1px!important;background:linear-gradient(180deg,rgb(255 255 255 / .06),rgb(255 255 255 / .015))!important;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .07),inset 0 1px 0 rgb(255 255 255 / .08)}
:root[data-theme="light"] .fdw-c{background:linear-gradient(180deg,rgb(0 0 0 / .05),rgb(0 0 0 / .02))!important;box-shadow:inset 0 0 0 1px rgb(0 0 0 / .06)}
.fdw-c i{opacity:1!important;background:linear-gradient(180deg,color-mix(in srgb,var(--k) 55%,#fff) 0%,var(--k) 38%,color-mix(in srgb,var(--k) 72%,#000) 100%)!important;
  box-shadow:0 0 16px color-mix(in srgb,var(--k) 55%,transparent);border-radius:9px 9px 3px 3px;
  -webkit-mask:repeating-linear-gradient(0deg,#000 0 4px,transparent 4px 5.5px);mask:repeating-linear-gradient(0deg,#000 0 4px,transparent 4px 5.5px);
  transform-origin:50% 100%;animation:fdwGrow .8s var(--ease-out,cubic-bezier(.32,.72,0,1)) both}
details.fd-wk[open] .fdw-c:nth-child(9n+3) i{animation-delay:.03s}details.fd-wk[open] .fdw-c:nth-child(9n+4) i{animation-delay:.06s}details.fd-wk[open] .fdw-c:nth-child(9n+5) i{animation-delay:.09s}
details.fd-wk[open] .fdw-c:nth-child(9n+6) i{animation-delay:.12s}details.fd-wk[open] .fdw-c:nth-child(9n+7) i{animation-delay:.15s}details.fd-wk[open] .fdw-c:nth-child(9n+8) i{animation-delay:.18s}
@keyframes fdwGrow{from{transform:scaleY(0)}to{transform:none}}
.fdw-c.zero::after{top:auto!important;bottom:7px;width:4px!important;height:4px!important;margin-left:-2px!important;border-radius:50%!important;background:currentColor;opacity:.22}
.fdw-rl{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font:800 11px var(--ui)!important;background:color-mix(in srgb,currentColor 16%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,currentColor 35%,transparent)}
.fdw-d{font:700 11px var(--ui)!important;letter-spacing:.04em;padding:4px 0 2px!important;border-radius:var(--r-xs)}
.fdw-d.on{color:#fff!important;background:var(--accent);box-shadow:0 4px 14px color-mix(in srgb,var(--accent) 45%,transparent)}
.fdw-hl{border:1.5px solid color-mix(in srgb,var(--accent) 80%,#fff)!important;border-radius:var(--r-m)!important;box-shadow:0 0 18px color-mix(in srgb,var(--accent) 35%,transparent)}
.fdw-tot{font:700 15px var(--mono)!important}
@media (prefers-reduced-motion:reduce){.fdw-c i{animation:none}}
</style>`);

/* d. 3D card art never covers text: it fits into the free space between the card's word and its first line of text on that side, or hides */
function fitArt(root){for(const h of (root||document).querySelectorAll('#view .hero')){const a=h.querySelector(':scope>.a3d');if(!a)continue;
  a.style.display='';a.style.top='';a.style.scale='';const ar=a.getBoundingClientRect(),hr=h.getBoundingClientRect();if(!ar.width)continue;
  const w=h.querySelector('.hart .hw'),wr=w&&w.getBoundingClientRect();let start=(wr&&wr.height?wr.bottom:hr.top+40)+4;
  /* every word on the art's side of the card is an obstacle; take the first gap tall enough (min 40 px), shrinking the art to fit */
  const obs=[];const tw=document.createTreeWalker(h,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.nodeValue.trim()&&!n.parentElement.closest('.a3d,.hart,.pxw,.pxd')?1:3});
  for(let n;(n=tw.nextNode());){const rg=document.createRange();rg.selectNodeContents(n);for(const r of rg.getClientRects())if(r.width&&r.right>ar.left+4&&r.left<ar.right-4)obs.push([r.top-6,r.bottom+4])}
  /* buttons, pills and the action row count as their whole shape, not just their label */
  h.querySelectorAll('button,.pill,a,.chip,.hero-actions,input,.seg2').forEach(el=>{if(el.closest('.a3d,.hart'))return;const r=el.getBoundingClientRect();if(r.width&&r.height&&r.right>ar.left+4&&r.left<ar.right-4)obs.push([r.top-8,r.bottom+4])});
  obs.push([hr.bottom-12,hr.bottom]);obs.sort((x,y)=>x[0]-y[0]);
  let room=0;for(const[t,bt]of obs){if(bt<=start)continue;if(t-start>=40){room=t-start;break}start=Math.max(start,bt)}
  room-=8;if(room<40){a.style.display='none';continue}
  const sc=Math.min(1,room/(ar.height/(parseFloat(getComputedStyle(a).scale)||1)));a.style.top=(start-hr.top)+'px';a.style.transformOrigin='100% 0';a.style.scale=sc<1?sc.toFixed(3):''}}
{const _rF=render;render=function(){const r=_rF.apply(this,arguments);try{requestAnimationFrame(()=>fitArt());setTimeout(fitArt,750);setTimeout(fitArt,1800)}catch(e){}return r}}
try{document.fonts&&document.fonts.ready.then(()=>fitArt())}catch(e){}
addEventListener('resize',()=>setTimeout(fitArt,150));

/* ===================== Oct 22 (night) =====================
   a. JARVIS: iOS can leave speechSynthesis.speaking stuck on. Every check in the app (status text, Stop-speaking button)
      now reads the truth: our own utterance window, and whether the reply audio is actually playing. */
try{if(typeof speechSynthesis!=='undefined')Object.defineProperty(speechSynthesis,'speaking',{configurable:true,get:()=>Date.now()<(JH.ttsUntil||0)})}catch(e){}
try{Object.defineProperty(JH,'playing',{configurable:true,get:()=>!JA.paused&&!JA.ended&&JA.currentTime>0,set(v){}})}catch(e){}

/* b. the 3D art on every big card floats, slowly and continuously (compositor-only, so it costs almost nothing) */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="floatcss">
.hero .a3d .a3w{animation:a3float 6.5s ease-in-out infinite alternate}
.hero .a3d .ash{animation:a3shadow 6.5s ease-in-out infinite alternate}
@keyframes a3float{from{transform:rotateX(18deg) rotateY(-31deg) rotateZ(3deg) translate3d(0,3px,0)}to{transform:rotateX(14deg) rotateY(-23deg) rotateZ(2deg) translate3d(0,-5px,0)}}
@keyframes a3shadow{from{opacity:1;transform:rotateZ(3deg) scaleX(1)}to{opacity:.7;transform:rotateZ(3deg) scaleX(.86)}}
@media (prefers-reduced-motion:reduce){.hero .a3d .a3w,.hero .a3d .ash{animation:none}}
html[data-motion="off"] .hero .a3d .a3w,html[data-motion="off"] .hero .a3d .ash{animation:none}
/* c. no colour fades while the app comes back from the background (they showed as white flashes) */
html.resuming *,html.resuming *::before,html.resuming *::after{transition:none!important}
/* d. reminders by importance: a bold rail, a tinted row and a clear tag */
.row.imp{position:relative;box-shadow:none!important}
.row.imp::before{content:"";position:absolute;left:0;top:10px;bottom:10px;width:4px;border-radius:0 4px 4px 0;background:var(--imp)}
.row.imp.lv-Urgent,.row.imp.lv-High{background:linear-gradient(90deg,color-mix(in srgb,var(--imp) 16%,transparent),transparent 70%)!important}
.row.imp .chk i{border-color:color-mix(in srgb,var(--imp) 70%,transparent)!important}
.row.imp .rowbtn{align-items:flex-start}
.imp-tag{align-self:flex-start;flex:none;width:max-content;max-width:100%;display:inline-flex;align-items:center;gap:5px;margin:4px 0 1px;padding:3px 9px 3px 7px;border-radius:var(--r-xs);font:800 11px/1.2 var(--ui);letter-spacing:.06em;text-transform:uppercase;color:color-mix(in srgb,var(--imp) 62%,var(--ink));background:color-mix(in srgb,var(--imp) 18%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--imp) 35%,transparent)}
.imp-tag svg{width:12px;height:12px;flex:none;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.lv-Urgent .imp-tag{color:#fff;background:var(--imp);box-shadow:0 4px 14px -4px color-mix(in srgb,var(--imp) 80%,transparent)}
.lv-Urgent .imp-tag::after{content:"";width:6px;height:6px;border-radius:50%;background:#fff;animation:impP 1.6s ease-in-out infinite}
@keyframes impP{50%{opacity:.25}}
</style>`);
document.addEventListener('visibilitychange',()=>{const r=document.documentElement;if(document.hidden)r.classList.add('resuming');else setTimeout(()=>r.classList.remove('resuming'),600)});
addEventListener('pagehide',()=>document.documentElement.classList.add('resuming'));
addEventListener('pageshow',()=>setTimeout(()=>document.documentElement.classList.remove('resuming'),600));
const IMP={Urgent:'#F0533F',High:'#F2A65A',Normal:'#86CFA0',Low:'#7FB8E0'};
const IMP_I={Urgent:'<path d="M8 3v6M8 12.5v.5M12 3v6M12 12.5v.5" transform="translate(-2 0)"/>',High:'<path d="M8 3v7M8 13v.5"/>',Normal:'<path d="M3.5 8.5l3 3 6-7"/>',Low:'<path d="M8 3v9M4.5 8.5L8 12l3.5-3.5"/>'};
{const _rowI=row;row=function(e){let h=_rowI(e);if(e&&e.type==='reminder'){const k=IMP[e.importance]?e.importance:'Normal',c=IMP[k];
  h=h.replace(/<li([^>]*?) class="row/,`<li$1 style="--imp:${c}" class="row imp lv-${k}`);
  if(!e.done)h=h.replace(/(<span class="rt">[\s\S]*?<\/span>)/,`$1<span class="imp-tag"><svg viewBox="0 0 16 16">${IMP_I[k]}</svg>${k==='Normal'?'Normal':k}</span>`)}return h}}
/* Home: Urgent and High reminders first, then by date */
{const RANK={Urgent:0,High:1,Normal:2,Low:3};homeReminders=function(){
  const all=of('reminder').filter(e=>!e.done),rs=all.sort((a,b)=>((RANK[a.importance]??2)-(RANK[b.importance]??2))||((a.due||'9999')+(a.time||'')).localeCompare((b.due||'9999')+(b.time||''))).slice(0,6);
  return section('Your <em>reminders</em>',list(rs,'No reminders. Add one with the + button.'),`<button class="link" data-goto="mind:reminder">${all.length>6?'All '+all.length:'All'}</button>`)}}

/* Oct 23: tab labels get breathing room from their icons; the pixel sparkle on the active dock tab is gone;
   a server that can't be reached says so clearly instead of "Looking…" for 50 s */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="oct23">
.fl-tabs button{gap:7px!important;height:62px!important}
#tabs button.on::after,.tabs button.on::after,nav.tabs button.on::after{content:none!important;display:none!important;animation:none!important}
</style>`);
{const _api=api;api=async function(path,o){try{return await _api.apply(this,arguments)}catch(e){
  if(/Load failed|Failed to fetch|NetworkError|access control/i.test(String(e&&e.message||e)))throw new Error(navigator.onLine?'Your Life server isn’t answering right now (it may have hit its free daily limit; it resets at 8 pm). Try again later.':'You’re offline.');
  throw e}}}

/* ===================== Oct 23 (b): live meeting status, inline projects, smart jobs, grades layout ===================== */
/* ---- meetings know if they're upcoming, happening now or over (default length 1 h; set "Ends" for exact) ---- */
if(!TYPES.meeting.f.some(f=>f[0]==='end')){const i=TYPES.meeting.f.findIndex(f=>f[0]==='time');TYPES.meeting.f.splice(i+1,0,['end','Ends (optional)','time'])}
const hmMin=t=>{const m=/^(\d{1,2}):(\d{2})/.exec(t||'');return m?+m[1]*60+ +m[2]:null};
const nowMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
/* status of the occurrence that matters right now: {st:'live'|'soon'|'up'|'done'|'past', d:date, s:start min, en:end min} */
function meetInfo(e){
  const td=today(),rep=e.repeat&&e.repeat!=='Never'&&e.repeat!=='none';let d=nextOcc(e,td);if(!d&&!e.date)return{st:'up',d:''};if(!d)return{st:'past',d:e.date};
  const s=hmMin(e.time),en0=hmMin(e.end),en=s==null?null:(en0!=null&&en0>s?en0:s+60),n=nowMin();
  if(d<td)return{st:'past',d,s,en};
  if(d>td)return{st:'up',d,s,en};
  if(s==null)return{st:'up',d,s,en,allDay:true};
  if(n<s)return{st:s-n<=60?'soon':'up',d,s,en,mins:s-n};
  if(n<en)return{st:'live',d,s,en,left:en-n};
  if(rep){const d2=nextOcc(e,shiftDays(td,1));return d2?{st:'up',d:d2,s,en,endedToday:true}:{st:'done',d,s,en}}
  return{st:'done',d,s,en};
}
const mm2t=m=>fmtT(`${pad(Math.floor(m/60)%24)}:${pad(m%60)}`);
function meetRow(e,I){
  let h=row(e);const sub=[I.s!=null?`${mm2t(I.s)}–${mm2t(I.en)}`:'',e.with].filter(Boolean).join(' · ');
  const pill=I.st==='live'?`<span class="mt-pill live"><i></i>Now · ${I.left} min left</span>`:I.st==='soon'?`<span class="mt-pill soon">in ${I.mins} min</span>`:I.st==='done'?`<span class="mt-pill done">Done</span>`:I.d?`<span class="meta plain">${esc(I.d===today()?(I.allDay?'Today':mm2t(I.s)):relDue(I.d))}</span>`:'';
  h=h.replace(/<span class="rs">[\s\S]*?<\/span><\/button>/,`<span class="rs">${esc(sub)}</span></button>`).replace(/<span class="meta[^"]*">[^<]*<\/span>(?=<\/li>)/,'');
  const j=h.lastIndexOf('</li>');h=h.slice(0,j)+pill+h.slice(j);
  return h.replace('<li class="row',`<li class="row mt-${I.st}${I.st==='done'||I.st==='past'?' done':''}`);
}
const mKey=x=>(x[1].d||'9999')+String(x[1].s==null?9999:x[1].s).padStart(4,'0');
function meetSections(){
  const all=of('meeting').map(e=>[e,meetInfo(e)]);
  const live=all.filter(x=>x[1].st==='live').sort((a,b)=>mKey(a).localeCompare(mKey(b)));
  const up=all.filter(x=>x[1].st==='up'||x[1].st==='soon').sort((a,b)=>mKey(a).localeCompare(mKey(b)));
  const done=all.filter(x=>x[1].st==='done').sort((a,b)=>mKey(b).localeCompare(mKey(a)));
  const past=all.filter(x=>x[1].st==='past').sort((a,b)=>mKey(b).localeCompare(mKey(a))).slice(0,10);
  const ul=a=>`<ul class="list card-s">${a.map(x=>meetRow(...x)).join('')}</ul>`;
  let h='';
  if(live.length)h+=section('Happening <em>now</em>',ul(live));
  h+=section('Upcoming',up.length?ul(up):emptyBox('No meetings coming up.'));
  if(done.length)h+=section('Earlier <em>today</em>',ul(done));
  if(past.length)h+=section('Past',ul(past));
  return h;
}
{const _vwMt=viewWork;viewWork=function(){let h=_vwMt();if(state.sub.work!=='meeting')return h;
  const re=/<section class="sec"><div class="sec-h"><h2>(?:Upcoming|Past)<\/h2>[\s\S]*?<\/section>/g,i=h.search(re);if(i<0)return h;
  return h.slice(0,i)+meetSections()+h.slice(i).replace(re,'')}}
{const _wh6=workHero;workHero=function(k){if(k!=='meeting')return _wh6(k);
  const a=of('meeting'),I=a.map(e=>[e,meetInfo(e)]),td=today();
  const live=I.filter(x=>x[1].st==='live'),next=I.filter(x=>x[1].st==='up'||x[1].st==='soon').sort((x,y)=>mKey(x).localeCompare(mKey(y)));
  const wk=next.filter(x=>x[1].d&&dayDiff(x[1].d)<=7).length+live.length,left=I.filter(x=>x[1].d===td&&x[1].st!=='done'&&!x[1].endedToday).length;
  const nx=next[0],when=nx&&(nx[1].d===td?(nx[1].allDay?'today':`today ${mm2t(nx[1].s)}`):`${dayDiff(nx[1].d)===1?'tomorrow':wdOf(nx[1].d)}${nx[1].s!=null?' '+mm2t(nx[1].s):''}`);
  const line=live.length?`now <b>${esc(live[0][0].title)}</b> · ${live[0][1].left} min left${nx?` · then ${esc(nx[0].title)}`:''}`:nx?`coming up · next <b>${esc(nx[0].title)}</b>, ${esc(when)}`:'nothing coming up';
  return heroBanner('Meetings',`${wk}`,line,[['Left today',left],['Next 7 days',wk],['Done today',I.filter(x=>x[1].st==='done'||x[1].endedToday).length]],'',heroAct('meeting','New meeting'))}}
/* repaint when a meeting starts or ends */
let MT_SIG='';setInterval(()=>{if(document.hidden||state.tab!=='work'||state.sub.work!=='meeting'||!wrap.hidden)return;
  const sig=of('meeting').map(e=>{const I=meetInfo(e);return I.st+(I.st==='live'?I.left:I.st==='soon'?I.mins:'')}).join();
  if(sig===MT_SIG)return;MT_SIG=sig;if(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;const y=SC.scrollTop;render(false);SC.scrollTop=y},20000);

/* ---- projects: tap a card to open it in place (steps, tasks, add); the pencil edits the project's details ---- */
const PJ_OPEN=new Set();
function pjBody(p){
  const st=projStats(p),s=st.s,open=st.it.filter(x=>!x.done).sort(byDue),done=st.it.filter(x=>x.done).length;
  const chk=(on,attr,lbl)=>`<button class="chk${on?' on':''}" ${attr} aria-label="${lbl}"><i><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7"/></svg></i></button>`;
  const steps=s.map(x=>{const late=x.due&&!x.done&&dayDiff(x.due)<0;return`<li class="${x.done?'done':''}">${chk(x.done,`data-pjs="${esc(p.id)}:${esc(x.id)}"`,x.done?'Mark not done':'Mark done')}<span class="st"><span>${esc(x.t)}</span>${x.due?`<small class="${late?'late':''}">${esc(dueTxt(x.due))}</small>`:''}</span><button class="pj-act del" data-pjsdel="${esc(p.id)}:${esc(x.id)}" aria-label="Delete step">${ic('close')}</button></li>`}).join('');
  const tasks=open.map(t=>{const late=t.due&&dayDiff(t.due)<0;return`<li>${chk(false,`data-pjt="${esc(t.id)}"`,'Mark done')}<button class="st pjx-open" data-open="${esc(t.id)}"><span>${esc(t.title||'Task')}</span>${t.due?`<small class="${late?'late':''}">${esc(dueTxt(t.due))}</small>`:''}</button></li>`}).join('');
  const add=(k,ph)=>`<div class="stepadd pjx-add"><input data-pjin="${k}" data-pid="${esc(p.id)}" placeholder="${ph}" enterkeyhint="done" autocomplete="off">${dchip(`pjd_${k}_${p.id}`,'',`${k==='step'?'Step':'Task'} due date (optional)`)}<button class="primary" data-pjadd="${k}" data-pid="${esc(p.id)}" aria-label="Add ${k}">${ic('plus')}</button></div>`;
  return`<div class="pjx-b">
    <div class="pj-h"><span class="cap">Next steps${s.length?` · ${s.filter(x=>x.done).length}/${s.length}`:''}</span></div>
    ${steps?`<ul class="psteps">${steps}</ul>`:''}${add('step','Add a step')}
    <div class="pj-h"><span class="cap">Open tasks · ${open.length}${done?` <span style="opacity:.6">· ${done} done</span>`:''}</span></div>
    ${tasks?`<ul class="psteps">${tasks}</ul>`:''}${add('task','Add a task')}
    ${p.notes?`<div class="cap" style="margin:6px 0 4px">Notes</div><div class="notes">${esc(p.notes)}</div>`:''}</div>`;
}
projCards=function(a){
  return`<div class="pjgrid">${a.map(p=>{const st=projStats(p),nx=st.s.find(x=>!x.done),o=PJ_OPEN.has(p.id);
    const sub=(nx?`Next: ${nx.t}`:p.next?`Next: ${p.next}`:'')||(st.tot?'All done':'No steps or tasks yet');
    return`<div class="card-s pjcard pjx${o?' open':''}" data-pjcard="${esc(p.id)}"><div class="pjx-h"><button class="pjx-tog" data-pjx="${esc(p.id)}" aria-expanded="${o}"><span class="pj-top">${tileE(p)}<span class="pj-t"><b>${esc(p.title||'Project')}</b><small>${esc(sub)}</small></span>${ic('chev','i chev')}</span></button><button class="pjx-edit" data-edit="${esc(p.id)}" aria-label="Edit ${esc(p.title||'project')}">${ic('edit')}</button></div>
      <span class="pjbar"><i style="width:${Math.round(st.pct*100)}%"></i></span>
      <span class="pj-meta"><span>${st.s.length?`${st.s.filter(x=>x.done).length}/${st.s.length} steps`:'No steps'}</span><span>${st.it.length?`${st.open} open · ${st.it.length-st.open} done`:'No tasks'}</span></span>${o?pjBody(p):''}</div>`}).join('')}</div>`;
};
function pjRerender(focusSel){const y=SC.scrollTop;render(false);SC.scrollTop=y;if(focusSel){const i=document.querySelector(focusSel);i&&i.focus({preventScroll:true})}}
function pjxAdd(k,pid){const p=find(pid),inp=document.querySelector(`[data-pjin="${k}"][data-pid="${CSS.escape(pid)}"]`),t=(inp&&inp.value||'').trim();if(!p)return;if(!t){inp&&inp.focus();return}
  const due=(document.getElementById(`pjd_${k}_${pid}`)||{}).value||'';
  if(k==='step'){p.steps=p.steps||[];p.steps.push({id:uid(),t,due,done:false})}else db.entries.push({id:uid(),type:'task',title:t,project:p.id,due,priority:'Normal',created:Date.now()});
  delete p.sample;save();pjRerender(`[data-pjin="${k}"][data-pid="${CSS.escape(pid)}"]`)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pjx],[data-pjs],[data-pjsdel],[data-pjt],[data-pjadd]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();const d=b.dataset;
  if(d.pjx){const card=b.closest('.pjx');if(PJ_OPEN.has(d.pjx))PJ_OPEN.delete(d.pjx);else PJ_OPEN.add(d.pjx);pjRerender();const n=document.querySelector(`[data-pjcard="${CSS.escape(d.pjx)}"] .pjx-b`);if(n&&n.animate)n.animate([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.16,1,.3,1)'});return}
  if(d.pjadd){pjxAdd(d.pjadd,d.pid);return}
  if(d.pjt){const t=find(d.pjt);if(!t)return;t.done=true;t.doneAt=Date.now();delete t.sample;save();tick();pjRerender();return}
  const[pid,sid]=(d.pjs||d.pjsdel).split(':'),p=find(pid);if(!p)return;
  if(d.pjsdel){p.steps=(p.steps||[]).filter(x=>x.id!==sid);save();pjRerender();return}
  const s=(p.steps||[]).find(x=>x.id===sid);if(!s)return;s.done=!s.done;save();if(s.done)tick();pjRerender()},true);
document.addEventListener('keydown',e=>{const k=e.target.dataset&&e.target.dataset.pjin;if(e.key==='Enter'&&k){e.preventDefault();pjxAdd(k,e.target.dataset.pid)}},true);
document.addEventListener('change',e=>{const l=e.target.closest&&e.target.closest('.pjx .dchip');if(!l)return;const v=e.target.value;l.classList.toggle('set',!!v);const sp=l.querySelector('span');if(sp)sp.textContent=v?fmtDate(v):'Date'});

/* ---- jobs: Gemini reads each job email (server side); Applied stays tucked away ---- */
{const _jc=jobCompany,_js=jobStage,_jr=jobRole;
  jobCompany=m=>{if(m&&m.ai&&!m.ai.job)return'';return m&&m.ai&&m.ai.company?m.ai.company:_jc(m)};
  jobStage=m=>{if(m&&m.ai){if(!m.ai.job||m.ai.stage==='Form'||m.ai.stage==='Other')return null;return m.ai.stage}return _js(m)};
  jobRole=m=>m&&m.ai&&m.ai.role?m.ai.role:_jr(m);}
const jkey=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
/* after the import: re-read every job's emails so a later reading (or a later email) fixes the stage and the date */
let JOBS_LAST=null;{const _aj=api;api=async function(p){const r=await _aj.apply(this,arguments);if(p==='/jobs')JOBS_LAST=r;return r}}
{const _ij=importJobs;importJobs=async function(force){
  JOBS_LAST=null;await _ij(force);const r=JOBS_LAST;JOBS_LAST=null;if(!r||uiLocked())return;
  const items=(Array.isArray(r&&r.items)?r.items:[]).filter(m=>m&&m.id!=null),byId=new Map(items.map(m=>[String(m.id),m]));let ch=0;
  /* merge duplicates made before the AI knew the real company */
  for(const j of of('job').filter(j=>j.src==='gmail')){
    const ms=(j.mailIds||[]).map(id=>byId.get(String(id))).filter(m=>m&&m.ai&&m.ai.job&&m.ai.company);if(!ms.length)continue;
    const cnt={};ms.forEach(m=>{cnt[m.ai.company]=(cnt[m.ai.company]||0)+1});const best=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0][0];
    if(jkey(best)&&jkey(best)!==jkey(j.title)){const twin=of('job').find(x=>x!==j&&jkey(x.title)===jkey(best));
      if(twin){twin.mailIds=[...new Set([...(twin.mailIds||[]),...(j.mailIds||[])])].slice(-500);if(!twin.role)twin.role=j.role;db.entries=db.entries.filter(x=>x!==j);ch++;continue}
      j.title=best;ch++}}
  for(const j of of('job').filter(j=>j.src==='gmail')){
    const ms=(j.mailIds||[]).map(id=>byId.get(String(id))).filter(Boolean).filter(m=>jobStage(m)).sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));if(!ms.length)continue;
    const last=ms[ms.length-1],st=jobStage(last),md=String(last.date||'');
    if(j.manualAt&&md&&md<j.manualAt)continue;   /* you moved it yourself after that email */
    if(st&&j.stage!==st){j.stage=st;(j.history=j.history||[]).push({stage:st,date:md.slice(0,10)||today()});ch++}
    const w=last.ai&&last.ai.when;if((st==='Interview'||st==='Assessment')&&w&&w!==j.next){j.next=w;ch++}
    if(!j.role){const ro=ms.map(jobRole).find(Boolean);if(ro){j.role=ro;ch++}}
    j.lastMail=String(last.subject||'').slice(0,120);j.lastMailAt=md}
  if(ch){save();if(state.tab==='work'&&state.sub.work==='job'){const y=SC.scrollTop;render(false);SC.scrollTop=y}}
}}
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-jstage]');if(!b)return;const j=find(b.dataset.jstage.split('|')[0]);if(j)j.manualAt=new Date().toISOString()},true);
let JB_APPLIED=false;
{const _vj6=viewJobs;viewJobs=function(){let h=_vj6();const a=of('job'),n=a.filter(e=>(e.stage||'Applied')==='Applied').length+a.filter(e=>e.stage==='Saved').length;
  if(!JB_APPLIED)h=h.replace(/<section class="sec"><div class="sec-h"><h2>(?:Applied|Saved)<\/h2>[\s\S]*?<\/section>/g,'');
  if(n){const btn=`<button class="link jb-more" data-jbapplied>${JB_APPLIED?'Hide':'Show'} ${n} waiting to hear back</button>`;const i=h.indexOf('<details class="sec">');h=i>=0?h.slice(0,i)+btn+h.slice(i):h+btn}
  return h}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-jbapplied]');if(!b)return;e.stopImmediatePropagation();JB_APPLIED=!JB_APPLIED;const y=SC.scrollTop;render(false);SC.scrollTop=y},true);
{const _so6=subOf;subOf=function(e){if(e.type==='job'&&e.next&&dayDiff(e.next)>=0&&(e.stage==='Interview'||e.stage==='Assessment'))return[`${e.stage==='Interview'?'Interview':'Due'} ${relDue(e.next)}`,e.role].filter(Boolean).join(' · ');return _so6(e)}}

/* ---- grades sheet: nothing cut off, tidy add-score form ---- */
{const _ocg=openClassGrades;openClassGrades=function(cid){_ocg(cid);const f=$('#gAdd');if(!f)return;
  const d=f.querySelector('input[name=date]');if(d&&!d.closest('.gdate')){const l=document.createElement('label');l.className='gdate';l.innerHTML=`${ic('cal')}<span>${d.value?fmtDate(d.value):'Date'}</span>`;d.replaceWith(l);l.appendChild(d);d.addEventListener('change',()=>{l.querySelector('span').textContent=d.value?fmtDate(d.value):'Date';l.classList.toggle('set',!!d.value)})}
  const mx=f.querySelector('input[name=max]');if(mx&&!mx.closest('.gmax')){const l=document.createElement('label');l.className='gmax';l.innerHTML='<span>out of</span>';mx.replaceWith(l);l.appendChild(mx)}}}

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="oct23b">
.mt-pill{flex:none;margin-left:6px;font:700 12px var(--ui);padding:5px 10px;border-radius:999px;white-space:nowrap;background:var(--surface2);color:var(--muted)}
.mt-pill.live{background:color-mix(in srgb,#5FD08A 22%,transparent);color:#7FE0A3;display:inline-flex;align-items:center;gap:6px}
.mt-pill.live i{width:7px;height:7px;border-radius:50%;background:#5FD08A;animation:mtPulse 1.6s ease-in-out infinite}
@keyframes mtPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.35;transform:scale(.7)}}
.mt-pill.soon{background:color-mix(in srgb,var(--accent) 20%,transparent);color:var(--accent)}
li.row.mt-live{box-shadow:inset 3px 0 0 #5FD08A}
li.row.mt-done .rt,li.row.mt-past .rt{text-decoration:none}
li.row.mt-done,li.row.mt-past{opacity:.6}
.pjx{gap:10px}.pjx-h{display:flex;align-items:flex-start;gap:6px;min-width:0}
.pjx-tog{flex:1;min-width:0;text-align:left;padding:0;background:none;border:0;color:inherit}
.pjx .chev{transition:transform .35s cubic-bezier(.16,1,.3,1)}.pjx.open .chev{transform:rotate(180deg)}
.pjx-edit{flex:none;width:38px;height:38px;border-radius:var(--r-s);display:grid;place-items:center;background:var(--surface2);color:var(--muted)}
.pjx-edit .i{width:17px;height:17px}
.pjx-b{display:flex;flex-direction:column;gap:8px;padding-top:4px;border-top:1px solid color-mix(in srgb,var(--ink) 9%,transparent);margin-top:2px}
.pjx-b .pj-h{margin:6px 0 0}.pjx-b .stepadd{margin:0}
.pjx-open{background:none;border:0;padding:0;color:inherit;text-align:left;cursor:pointer}
.jb-more{display:block;margin:4px auto 18px;font-weight:700}
/* grades */
.gsum{display:grid!important;grid-template-columns:1fr 1fr;gap:10px}
.gsum>div,.gsum>label{min-width:0}
.gcat{display:grid!important;grid-template-columns:minmax(0,1fr) 62px 48px 34px;gap:5px!important;align-items:center;gap:6px}
.gcat>input{min-width:0;padding:0 4px!important}
.gw{padding:0 8px!important;height:36px;justify-content:flex-end;gap:3px}
.gw input{width:34px!important;padding:0!important;margin:0;font:700 15px var(--ui)!important;font-variant-numeric:tabular-nums;text-align:right;letter-spacing:0;min-width:0}
.gcat .gp{width:auto!important;text-align:center}
.gcat .x{width:34px;height:34px}
.gadd{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
.gadd>input[name=name]{grid-column:1/-1}
.gadd>select{grid-column:span 3}.gadd>input[name=score]{grid-column:span 3}
.gadd .gmax{grid-column:span 3}.gadd .gdate{grid-column:span 3}
.gadd .gex{grid-column:span 3;display:flex;align-items:center;gap:8px;font-weight:700}
.gadd>button{grid-column:span 3}
.gadd>input,.gadd>select{width:100%}
.gcat .link{justify-self:stretch;text-align:center;padding:6px 2px!important;font-size:12px!important}
.gcat>input{font-size:14.5px!important}.gcat .gp{font-size:12px}.gw{padding:0 6px!important}.gw input{width:28px!important}
.gw input,.gcat>input,.gsum input,.gmax input{background:none!important;box-shadow:none!important;border:0!important;outline:0;-webkit-appearance:none;appearance:none}
.gsum input{padding:0!important;height:auto!important;font:800 26px var(--ui)!important}
.gadd .gex{height:42px;border-radius:var(--r-s);border:1px solid var(--line);background:var(--bg);padding:0 12px;justify-content:flex-start}
.gadd .gex input{width:20px!important;height:20px!important;flex:none;margin:0;accent-color:var(--accent);box-shadow:none!important;border-radius:5px}
.gmax,.gdate{position:relative;display:flex;align-items:center;gap:8px;height:42px;border-radius:var(--r-s);border:1px solid var(--line);background:var(--bg);padding:0 12px;min-width:0;font:600 14px var(--ui);color:var(--muted)}
.gmax span{flex:none;font-size:13px}.gmax input{border:0!important;height:100%!important;padding:0!important;background:none!important;text-align:right;flex:1;min-width:0}
.gdate .i{width:17px;height:17px;flex:none}.gdate.set{color:var(--ink)}
.gdate input{position:absolute;inset:0;opacity:0;width:100%!important;height:100%!important}
</style>`);

/* the dark launch cover (build.py) goes as soon as the intro or Home is on screen */
{const _es0=endSplash;endSplash=function(){const b0=document.getElementById('boot0');if(b0)b0.remove();return _es0.apply(this,arguments)};
 setTimeout(()=>{const b0=document.getElementById('boot0');if(b0&&!document.getElementById('ix3'))b0.remove()},6000);}

SRCL.VT='VT Dining (published nutrition)';
/* ===================== Oct 27: food search that forgives plurals, brand spellings and word order ===================== */
{const cmp=s=>s.toLowerCase().replace(/['’`.\-&]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
 const stem=w=>w.length>4&&/ies$/.test(w)?w.slice(0,-3)+'y':w.length>5&&/(ches|shes|oes|xes)$/.test(w)?w.slice(0,-2):w.length>3&&/s$/.test(w)&&!/ss$/.test(w)?w.slice(0,-1):w;
 const BRAND={mcdonalds:'mcdonalds',mcd:'mcdonalds',maccas:'mcdonalds',cfa:'chickfila',chickfila:'chickfila',cookout:'cook out',canes:'raising canes',bww:'buffalo wild wings',bdubs:'buffalo wild wings',jj:'jimmy johns',dd:'dunkin',dunkin:'dunkin',sbux:'starbucks',pj:'papa johns',tbell:'taco bell',bk:'burger king',moes:'moes',jerseymikes:'jersey mikes',fivegu:'five guys'};
/* common staples: the everyday row first (USDA lists dozens of variants with similar names) */
 const PIN={egg:['Egg, whole, cooked, hard-boiled','Egg, whole, cooked, scrambled','Egg, whole, cooked, fried','Egg, whole, raw, fresh'],
  rice:['Rice, white, cooked, NS as to fat','Rice, cooked','Rice, brown, cooked, NS as to fat'],'white rice':['Rice, white, cooked, NS as to fat'],'brown rice':['Rice, brown, cooked, NS as to fat'],
  'chicken breast':['Chicken breast, boneless skinless, cooked'],chicken:['Chicken breast, boneless skinless, cooked'],
  pizza:['Pizza, cheese, from frozen, thin crust'],oatmeal:['Oatmeal, regular or quick, made with water, no added fat'],oat:['Oatmeal, regular or quick, made with water, no added fat'],
  milk:['Milk, whole','Milk, whole, 3.25% milkfat, with added vitamin D'],bread:['Bread, white','Bread, whole wheat, made from home recipe or purchased at bakery'],
  pasta:['Pasta, cooked'],apple:['Apple, raw'],potato:['Potato, baked, NFS'],avocado:['Avocado, raw','Avocados, raw, California'],
  'greek yogurt':['Greek yogurt'],bagel:['Bagel'],tortilla:['Tortilla, flour'],'ground beef':['Beef, ground, 80% lean meat / 20% fat, raw'],
  'peanut butter':['Peanut butter, chunk style, with salt'],banana:['Banana']};
 searchFoods=function(q){
  if(!FOODS)return[];
  let qs=cmp(q);for(const[k,v]of Object.entries(BRAND))qs=qs.replace(new RegExp('\\b'+k+'\\b','g'),v);
  const words=qs.split(' ').filter(Boolean);if(!words.length)return[];
  const ws=words.map(stem);
  const out=[];
  for(const x of FOODS){
    if(!x.lcc){x.lcc=' '+cmp(x.lc)+' ';x.lcj=x.lcc.replace(/ /g,'')}
    let ok=true;for(let i=0;i<words.length;i++){const w=words[i],s=ws[i];if(!(x.lcc.includes(w)||x.lcc.includes(s)||(w.length>3&&x.lcj.includes(w)))){ok=false;break}}
    if(!ok)continue;
    const nl=cmp(x.n);
    let sc=nl.startsWith(ws[0])?0:(' '+nl+' ').includes(' '+ws[0])?3:7;
    sc+=x.n.length/28+(x.n.split(',').length-1)*.7;
    {const nn=' '+nl+' ';for(let i=0;i<words.length;i++)sc+=nn.includes(' '+words[i]+' ')||nn.includes(' '+ws[i]+' ')?-.8:.7}   /* whole words beat fragments (eggs -> Egg, not Eggnog) */
    sc+=x.s==='IN'?-1.5:x.s==='ONB'?2.5:x.s==='ONR'||x.s==='RC'||x.s==='VT'?.5:0;
    if(!x.sg)sc+=1.2;                                   /* foods with a real serving size first */
    if(/\b(raw|cooked|boiled|plain)\b/.test(nl))sc-=.4;
    if(words.length===1){const head=cmp(x.n.split(',')[0]);if(head===words[0]||head===ws[0]||stem(head)===ws[0])sc-=1.6}   /* "eggs" -> Egg, whole… before Egg salad */
    if(/\b(fish|roe|substitute|dried|powder|frozen|dry mix)\b/.test(nl)&&!words.some(w=>/fish|roe|substitute|dried|powder|frozen|mix/.test(w)))sc+=1;
    if(/[A-Z]{4,}/.test(x.n))sc+=1.5;
    {const m=/ (?:by|at) (.+)$/i.exec(x.n);if(m){const chain=' '+cmp(m[1])+' ';if(words.some(w=>chain.includes(' '+w)))sc-=1.2}}   /* "moes burrito" -> Moe's rows first */
    out.push([sc,x]);
  }
  const P=PIN[ws.join(' ')]||PIN[words.join(' ')];if(P)for(const o of out){const k=P.indexOf(o[1].n);if(k>=0)o[0]=-20+k}
  return out.sort((a,b)=>a[0]-b[0]).slice(0,50).map(o=>o[1]);
 }}

/* ===================== Oct 27: each Today section gets its own tint (same palette as the hero tiles; low enough to keep contrast) ===================== */
const TONES=[[/reminder/,'242 128 120'],[/habit/,'98 199 190'],[/progress/,'242 166 90'],[/insight/,'169 155 255'],[/streak/,'134 207 160'],
  [/weight/,'124 183 222'],[/injur/,'224 96 116'],[/mail|inbox/,'125 170 255'],[/bus/,'214 120 96'],[/caffeine/,'196 140 92'],[/rhythm|circadian|peak/,'255 196 107'],
  [/recovery/,'134 207 160'],[/crowd|campus/,'98 180 230'],[/deadline|milestone/,'240 109 68'],[/next|schedule|plan|class/,'156 214 126'],[/focus/,'232 150 210'],[/money|spend/,'230 190 90']];
function toneSections(root){try{let k=0;(root||document).querySelectorAll('#view .sec').forEach(s=>{if(state.tab==='today'){if(s.dataset.shade==null)s.dataset.shade=String(k%4);k++}else delete s.dataset.shade;if(s.dataset.tone)return;const h=s.querySelector('.sec-h h2');if(!h)return;const t=h.textContent.toLowerCase();const m=TONES.find(([re])=>re.test(t));if(m){s.dataset.tone='1';s.style.setProperty('--tc',m[1])}})}catch(e){}}
{const _rT=render;render=function(a,f,d){_rT(a,f,d);toneSections(document.getElementById('view'))}}
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="tones">
/* Today's sections: solid neutral greys in four steps (no colour wash), crisp hairline edges, tiles one step lighter than their card.
   Colour stays only in each heading's italic word. */
#view{--sh0:#1A1A1D;--sh1:#26262A;--sh2:#323237;--sh3:#3D3D43;--shIn:rgb(255 255 255 / .07);--shEdge:rgb(255 255 255 / .13);--shTop:rgb(255 255 255 / .06);--shDrop:0 14px 30px -18px rgb(0 0 0 / .75)}
#view .sec[data-shade="0"]{--shd:var(--sh0)}#view .sec[data-shade="1"]{--shd:var(--sh1)}#view .sec[data-shade="2"]{--shd:var(--sh2)}#view .sec[data-shade="3"]{--shd:var(--sh3)}
#view .sec[data-shade] :is(.card-s,.habit,.stat,.ts-tile,.hstat,.tchip,.il-spark){
  background:var(--shd)!important;border:1px solid var(--shEdge)!important;
  box-shadow:inset 0 1px 0 var(--shTop),var(--shDrop)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
#view .sec[data-shade] .card-s :is(.card-s,.habit,.stat,.ts-tile,.hstat,.tchip){background:linear-gradient(var(--shIn),var(--shIn)),var(--shd)!important;border-color:rgb(255 255 255 / .06)!important;box-shadow:none!important}
#view .sec[data-shade] .list.card-s>li+li{border-color:rgb(255 255 255 / .065)}
#view .sec[data-tone] .sec-h h2 em{color:rgb(var(--tc))!important}
:root[data-theme="light"] #view{--sh0:#FFFFFF;--sh1:#F9F9FA;--sh2:#F3F3F5;--sh3:#EDEDF0;--shIn:rgb(0 0 0 / .035);--shEdge:rgb(0 0 0 / .09);--shTop:rgb(255 255 255 / .9);--shDrop:0 12px 26px -18px rgb(30 30 40 / .35)}
@media (prefers-color-scheme:light){:root:not([data-theme="dark"]) #view{--sh0:#FFFFFF;--sh1:#F9F9FA;--sh2:#F3F3F5;--sh3:#EDEDF0;--shIn:rgb(0 0 0 / .035);--shEdge:rgb(0 0 0 / .09);--shTop:rgb(255 255 255 / .9);--shDrop:0 12px 26px -18px rgb(30 30 40 / .35)}}
:root[data-theme="light"] #view .sec[data-shade] .list.card-s>li+li{border-color:rgb(0 0 0 / .07)}
</style>`);

/* ===================== Oct 27 features: rhythm, caffeine, recovery, campus crowds, job board, deadline rings, leave-by for meetings =====================
   Everything here reads the data the app already has (Fitbit days, food log, workouts, injuries, jobs, calendar, grades, buses)
   and renders into existing screens with the same building blocks (section(), .card-s, .cap, .num). New data lives in
   db.caf / db.crowd / db.wakeLog: arrays of {id} objects (or a date map) so sync merges them item by item. */
const hmM=t=>{const m=/^(\d{1,2}):(\d{2})/.exec(t||'');return m?+m[1]*60+ +m[2]:null};
const mClock=m=>{m=((Math.round(m)%1440)+1440)%1440;return fmtT(`${pad(Math.floor(m/60))}:${pad(m%60)}`)};
const nowM=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()+d.getSeconds()/60};
const median=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),i=s.length>>1;return s.length%2?s[i]:(s[i-1]+s[i])/2};
const sdev=a=>{if(a.length<2)return 0;const m=a.reduce((s,v)=>s+v,0)/a.length;return Math.sqrt(a.reduce((s,v)=>s+(v-m)**2,0)/(a.length-1))};

/* ---------------------------------------------------------------- 1. body rhythm (circadian alignment) */
const wakeLog=()=>(db.wakeLog=db.wakeLog&&typeof db.wakeLog==='object'&&!Array.isArray(db.wakeLog)?db.wakeLog:{});
function rhythmData(){
  const nights=[];
  for(let i=0;i<14;i++){const d=addDays(-i),h=(typeof hday==='function'&&hday(d))||{};
    const w=hmM(h.wake)??hmM(wakeLog()[d]),b=hmM(h.bed);
    if(w==null&&b==null)continue;
    nights.push({d,wake:w,bed:b==null?null:(b<12*60?b+1440:b),sleep:num(h.sleepMin)||0,rhr:num(h.restingHr)||0})}
  if(!nights.length)return null;
  const W=nights.map(n=>n.wake).filter(v=>v!=null),B=nights.map(n=>n.bed).filter(v=>v!=null);
  const uw=median(W),ub=median(B),sw=sdev(W),sb=sdev(B);
  const spread=W.length>1&&B.length>1?(sw+sb)/2:W.length>1?sw:B.length>1?sb:30,score=Math.max(0,Math.min(100,Math.round(100-spread*1.1)));
  // does keeping to the usual bedtime pay off? compare sleep on nights near vs away from it
  let pay=null;if(ub!=null){const near=nights.filter(n=>n.bed!=null&&Math.abs(n.bed-ub)<=30&&n.sleep),far=nights.filter(n=>n.bed!=null&&Math.abs(n.bed-ub)>30&&n.sleep);
    if(near.length>=3&&far.length>=2){const a=near.reduce((s,n)=>s+n.sleep,0)/near.length,b=far.reduce((s,n)=>s+n.sleep,0)/far.length;pay={near:a,far:b}}}
  const td=nights.find(n=>n.d===today()),wake=td&&td.wake!=null?td.wake:uw;
  return{nights,uw,ub,sw,sb,score,pay,wake,todayKnown:!!(td&&td.wake!=null),n:nights.length}}
function rhythmWindows(R){if(!R||R.wake==null)return null;const w=R.wake,bed=R.ub!=null?R.ub:w+16*60;
  return[{k:'Wake-up ramp',a:w,b:w+90,c:'124 183 222'},{k:'Peak focus',a:w+150,b:w+330,c:'255 196 107'},{k:'Afternoon dip',a:w+420,b:w+510,c:'169 155 255'},
    {k:'Second wind',a:w+570,b:w+720,c:'134 207 160'},{k:'Wind down',a:bed-90,b:bed,c:'232 150 210'}]}
const wakeToday=()=>wakeLog()[today()]||((typeof hday==='function'&&hday(today()))||{}).wake||'';
function wakeAsk(){const R=rhythmData(),v=wakeToday()||(R&&R.uw!=null?`${pad(Math.floor(R.uw/60)%24)}:${pad(Math.round(R.uw%60))}`:'08:00');
  openSheet(`${sheetHead('When did you <em>wake up</em>?')}<input type="time" id="wkT" value="${esc(v)}" style="width:100%"><div style="display:grid;grid-template-columns:1fr ${wakeLog()[today()]?'1fr':''};gap:8px;margin-top:12px"><button class="primary" data-wakesave>Save</button>${wakeLog()[today()]?'<button class="secondary" data-wakeclear>Clear</button>':''}</div><p class="small">Sets today’s focus windows. Fitbit fills this in automatically once it’s reconnected.</p>`)}
function rhythmCard(compact){
  const R=rhythmData();
  const tw=wakeToday(),upBtn=tw?`<button class="link" data-wakeup="edit">${ic('check')}Up ${esc(fmtT(tw))}</button>`:`<button class="link" data-wakeup>${ic('check')}I’m up</button>`;
  if(!R)return section('Body <em>rhythm</em>',`<div class="card-s rv-rhythm"><p class="small" style="margin:0">Your peak-focus window comes from your wake and bed times. Fitbit sends them once it’s reconnected, or tap <b>I’m up</b> each morning.</p></div>`,upBtn);
  const W=rhythmWindows(R),n=nowM()+(nowM()<(R.wake||0)-120?1440:0),cur=W&&W.find(x=>n>=x.a&&n<x.b);
  const lo=R.wake,hi=(R.ub!=null?R.ub:R.wake+960)+30,span=Math.max(60,hi-lo),pc=v=>Math.max(0,Math.min(100,(v-lo)/span*100));
  const bar=W?`<div class="rh-bar">${W.map(x=>`<i style="left:${pc(x.a).toFixed(1)}%;width:${(pc(x.b)-pc(x.a)).toFixed(1)}%;--c:${x.c}" title="${esc(x.k)}"></i>`).join('')}${n>=lo&&n<=hi?`<b style="left:${pc(n).toFixed(1)}%"></b>`:''}</div>
    <div class="rh-ax"><span>${esc(mClock(lo))}</span><span>${esc(mClock(hi))}</span></div>`:'';
  const pk=W&&W[1],dip=W&&W[2];
  const head=cur?`<b>${esc(cur.k)}</b> right now${cur.k==='Peak focus'?' — do your hardest work':cur.k==='Afternoon dip'?' — admin, walking, a short nap':cur.k==='Wind down'?' — screens down, no caffeine':''}`:pk&&n<pk.a?`Peak focus starts at <b>${esc(mClock(pk.a))}</b>`:`Peak focus was ${esc(mClock(pk.a))}–${esc(mClock(pk.b))}`;
  const stats=`<div class="rh-st"><div><b class="num">${R.score}</b><span>consistency</span></div><div><b class="num">${R.uw!=null?esc(mClock(R.uw)):'—'}</b><span>usual wake${R.uw!=null&&R.n>1?' ±'+Math.round(R.sw)+'m':''}</span></div><div><b class="num">${R.ub!=null?esc(mClock(R.ub)):'—'}</b><span>${R.ub!=null?'usual bed ±'+Math.round(R.sb)+'m':'bedtime (needs Fitbit)'}</span></div></div>`;
  const pay=R.pay?`<p class="small" style="margin:10px 0 0">On nights within 30 min of your usual bedtime you slept <b>${(R.pay.near/60).toFixed(1)} h</b>, vs ${(R.pay.far/60).toFixed(1)} h otherwise.</p>`:'';
  const legend=W?`<div class="rh-lg">${W.slice(1,4).map(x=>`<span><i style="--c:${x.c}"></i>${esc(x.k)} ${esc(mClock(x.a))}–${esc(mClock(x.b))}</span>`).join('')}</div>`:'';
  return section('Body <em>rhythm</em>',`<div class="card-s rv-rhythm"><p class="rh-now">${head}</p>${bar}${compact?'':legend}${compact?'':stats}${compact?'':pay}${R.todayKnown?'':`<p class="small" style="margin:8px 0 0;opacity:.75">Using your usual wake time — tap “I’m up” for today’s exact window.</p>`}</div>`,upBtn);
}

/* ---------------------------------------------------------------- 2. caffeine half-life */
const CAF_P=[['Coffee','☕',140],['Espresso','☕',64],['Cold brew','🧊',200],['Matcha','🍵',70],['Celsius','⚡',200],['Tea','🫖',47]];
const cafLog=()=>(db.caf=Array.isArray(db.caf)?db.caf:[]);
const CAF_RX=[[/cold ?brew/i,200],[/\b(celsius|bang|reign|ghost energy|c4 energy)\b/i,200],[/\bmonster\b/i,160],[/red ?bull/i,80],[/\bespresso|americano|double shot\b/i,128],[/\b(latte|cappuccino|flat white|macchiato|mocha)\b/i,130],[/\bmatcha\b/i,70],[/\bcoffee\b/i,140],[/\b(chai)\b/i,50],[/\b(black|green|earl grey|english breakfast) tea\b/i,45],[/\b(diet coke|coke zero|coca-cola|coke|pepsi|dr pepper|mountain dew)\b/i,45],[/energy drink/i,150]];
function cafDoses(){const from=Date.now()-30*36e5,out=cafLog().filter(x=>x&&x.at>from).map(x=>({at:x.at,mg:num(x.mg),name:x.name,id:x.id}));
  for(const e of of('food')){const t=e.created||0;if(t<from)continue;const hit=CAF_RX.find(([re])=>re.test(e.title||''));if(hit&&!/decaf/i.test(e.title))out.push({at:t,mg:hit[1]*(num(e.servings)||1),name:e.title,food:true})}
  return out.sort((a,b)=>a.at-b.at)}
const HL=5*36e5,ABS=45*6e4;
const cafAt=(t,ds)=>ds.reduce((s,d)=>{const dt=t-d.at;if(dt<0)return s;return s+d.mg*(dt<ABS?dt/ABS:Math.pow(.5,(dt-ABS)/HL))},0);
function bedTs(){const R=rhythmData(),b=R&&R.ub!=null?R.ub:hmM(db.settings.bedtime)??(23*60+30);const d=new Date();d.setHours(0,0,0,0);return d.getTime()+b*6e4+(b<12*60?864e5:0)}
function caffeineCard(){
  const ds=cafDoses(),now=Date.now(),bed=bedTs(),cur=cafAt(now,ds),atBed=cafAt(bed,ds);
  const chips=`<div class="caf-p">${CAF_P.map(([n,e,mg])=>`<button class="chip caf-b" data-caf="${esc(n)}|${mg}"><span>${e} ${esc(n)}</span><small>${mg} mg</small></button>`).join('')}</div>`;
  if(!ds.length)return section('Caffeine',`<div class="card-s caf"><p class="small" style="margin:0 0 10px">Nothing in your system. Log a drink and see when it clears before bed (half-life ≈ 5 h).</p>${chips}</div>`);
  // curve: 6 AM today → 3 AM, 50 mg = the "won't hurt sleep" line
  const d0=new Date();d0.setHours(6,0,0,0);const t0=Math.min(d0.getTime(),ds[0].at),t1=Math.max(bed+2*36e5,now+36e5),N=90;
  const pts=[];let mx=60;for(let i=0;i<=N;i++){const t=t0+(t1-t0)*i/N,v=cafAt(t,ds);mx=Math.max(mx,v);pts.push([t,v])}
  const Wd=300,Hd=86,X=t=>((t-t0)/(t1-t0)*Wd).toFixed(1),Y=v=>(Hd-4-v/mx*(Hd-12)).toFixed(1);
  const line=pts.map(([t,v],i)=>`${i?'L':'M'}${X(t)} ${Y(v)}`).join(''),area=`${line}L${Wd} ${Hd}L0 ${Hd}Z`;
  let clear=null;for(const[t,v]of pts)if(t>now&&v<50){clear=t;break}
  // latest time another regular coffee still leaves you under 50 mg at bedtime
  let cut=null;if(atBed<50){const left=50-atBed;cut=bed-ABS-HL*Math.log2(140/left)}
  const tm=t=>new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
  const svg=`<svg class="caf-g" viewBox="0 0 ${Wd} ${Hd}" preserveAspectRatio="none" role="img" aria-label="Caffeine in your body today">
    <defs><linearGradient id="cafg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C48C5C" stop-opacity=".55"/><stop offset="1" stop-color="#C48C5C" stop-opacity="0"/></linearGradient></defs>
    <path d="M0 ${Y(50)}H${Wd}" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>
    <path d="${area}" fill="url(#cafg)"/><path d="${line}" fill="none" stroke="#E0A06A" stroke-width="2" vector-effect="non-scaling-stroke"/>
    <path d="M${X(now)} 0V${Hd}" stroke="currentColor" stroke-opacity=".55" vector-effect="non-scaling-stroke"/>
    <path d="M${X(bed)} 0V${Hd}" stroke="#A99BFF" stroke-opacity=".9" stroke-dasharray="2 3" vector-effect="non-scaling-stroke"/></svg>
    <div class="caf-ax"><span>${esc(tm(t0))}</span><span>now</span><span style="color:#A99BFF">bed ${esc(tm(bed))}</span></div>`;
  const msg=atBed>=50?`<b>${Math.round(atBed)} mg</b> still in you at bedtime — that can cut deep sleep. Skip more caffeine today.`:
    `${clear?`Below 50 mg by <b>${esc(tm(clear))}</b>. `:''}${cut&&cut>now?`Last coffee by <b>${esc(tm(cut))}</b> to sleep clean.`:cut?'Another coffee now would still be in you at bedtime.':''}`;
  const today0=new Date();today0.setHours(0,0,0,0);const tot=ds.filter(x=>x.at>=today0.getTime()).reduce((s,x)=>s+x.mg,0);
  return section('Caffeine',`<div class="card-s caf"><div class="caf-top"><div><b class="num">${Math.round(cur)}</b><span>mg in you now</span></div><div><b class="num">${Math.round(tot)}</b><span>mg today${tot>400?' · over 400':''}</span></div></div>${svg}<p class="small caf-msg">${msg}</p>${chips}</div>`,
    cafLog().some(x=>x.at>Date.now()-6*36e5)?`<button class="link" data-cafundo>Undo last</button>`:'');
}

/* ---------------------------------------------------------------- 3. recovery & soreness predictor */
const MG={chest:[60,'Chest'],back:[72,'Back'],shoulders:[48,'Shoulders'],arms:[48,'Arms'],legs:[72,'Legs'],core:[48,'Core']};
const PM2G={chest:'chest',lats:'back','middle back':'back','lower back':'back',traps:'back',shoulders:'shoulders',biceps:'arms',triceps:'arms',forearms:'arms',quadriceps:'legs',hamstrings:'legs',glutes:'legs',calves:'legs',adductors:'legs',abductors:'legs',abdominals:'core'};
const KW2G=[[/bench|chest|fly|push ?up|dip/i,['chest','arms']],[/row|pull|lat|chin|deadlift|back/i,['back','arms']],[/press|shoulder|raise|delt/i,['shoulders']],[/curl|tricep|bicep|arm/i,['arms']],[/squat|leg|lunge|calf|hamstring|glute|rdl|run|jog|sprint|hike|bike|cycl/i,['legs']],[/ab|core|plank|crunch/i,['core']],
  [/\bpush\b/i,['chest','shoulders','arms']],[/\bpull\b/i,['back','arms']],[/upper/i,['chest','back','shoulders','arms']],[/lower/i,['legs']],[/full ?body/i,['chest','back','legs','core']]];
function groupsOf(name){const x=(typeof EXDB!=='undefined'&&EXDB||[]).find(e=>e.name.toLowerCase()===String(name).toLowerCase());if(x&&PM2G[x.pm])return[PM2G[x.pm]];
  const out=new Set();KW2G.forEach(([re,g])=>{if(re.test(name))g.forEach(v=>out.add(v))});return[...out]}
const MOB={back:['Cat–cow · 10 slow reps','Bird-dog · 3×8 each side, 5 s hold','Dead bug · 3×8','Glute bridge · 3×12','McGill curl-up · 3×6, 8 s hold','Child’s pose · 60 s'],
  knee:['Quad sets · 3×10, 5 s hold','Straight-leg raise · 3×10','Wall sit (pain-free depth) · 3×20 s','Hamstring stretch · 2×30 s'],
  shoulder:['Pendulum swings · 30 s','Band external rotation · 3×12','Wall slides · 2×10','Doorway pec stretch · 2×30 s'],
  ankle:['Ankle alphabet · 2 rounds','Calf raises · 3×12','Single-leg balance · 3×30 s'],neck:['Chin tucks · 2×10','Upper-trap stretch · 2×30 s each side','Thoracic extension on a chair · 10'],
  wrist:['Wrist flexor stretch · 2×30 s','Tendon glides · 2 rounds','Rice-bucket / grip squeezes · 2×20'],general:['Hip flexor stretch · 2×30 s each','World’s greatest stretch · 5 each side','Easy walk · 20 min']};
const injArea=t=>{t=String(t||'').toLowerCase();return/back|spine|lumbar/.test(t)?'back':/knee|patell|acl|menisc/.test(t)?'knee':/shoulder|rotator/.test(t)?'shoulder':/ankle|achilles/.test(t)?'ankle':/neck/.test(t)?'neck':/wrist|hand|forearm/.test(t)?'wrist':'general'};
function recovery(){
  const now=Date.now(),last={};
  for(const w of of('workout')){if(!w.date)continue;const t=+atLocal(w.date,'18:00');if(now-t>6*864e5||t>now+864e5)continue;
    const sets={};(w.ex||[]).forEach(x=>groupsOf(x.name).forEach(g=>sets[g]=(sets[g]||0)+Math.max(1,(x.sets||[]).length)));
    if(!Object.keys(sets).length)groupsOf(w.title).forEach(g=>sets[g]=(sets[g]||0)+Math.max(3,Math.round(num(w.minutes)/12)));
    for(const[g,s]of Object.entries(sets))if(!last[g]||last[g].t<t)last[g]={t,s}}
  const R=typeof readiness==='function'?readiness():null;
  const groups=Object.entries(MG).map(([g,[h,label]])=>{const l=last[g];if(!l)return{g,label,pct:1};const need=h*(l.s>14?1.3:l.s>8?1:.8),hrs=(now-l.t)/36e5;
    return{g,label,pct:Math.max(0,Math.min(1,hrs/need)),ready:l.t+need*36e5,sets:l.s}});
  const inj=of('injury').filter(e=>e.status!=='Healed').map(e=>{const L=typeof injLogs==='function'?injLogs(e.id):[];return{e,pain:L.length?num(L[0].pain):num(e.pain),area:injArea(e.title)}});
  const hurt=inj.find(x=>x.pain>=6);
  let verdict,tone;
  if(hurt){verdict=`Rest day — ${hurt.e.title||'your injury'} is at ${hurt.pain}/10. Mobility only.`;tone='rest'}
  else if(R&&R.score<50){verdict='Recovery day — readiness is low. Walk and stretch.';tone='rest'}
  else{const ready=groups.filter(x=>x.pct>=.95).map(x=>x.label),sore=groups.filter(x=>x.pct<.7);
    verdict=sore.length?`Train ${ready.length?ready.slice(0,3).join(', '):'light'} — ${sore.map(x=>x.label).join(', ')} still recovering.`:'Everything is recovered — good day to train hard.';tone=sore.length?'mid':'go'}
  return{groups,inj,verdict,tone,R}}
function recoveryCard(){
  const V=recovery();
  const bars=V.groups.map(x=>`<div class="rc-row"><span>${esc(x.label)}</span><i><i style="width:${Math.round(x.pct*100)}%;background:${x.pct>=.95?'#86CFA0':x.pct>=.7?'#F0B35C':'#F06D44'}"></i></i><b class="num">${x.pct>=.95?'ready':x.ready?esc(relDue(iso(new Date(x.ready)))+' '+new Date(x.ready).toLocaleTimeString([],{hour:'numeric'})):'—'}</b></div>`).join('');
  const areas=[...new Set([...V.inj.map(x=>x.area),...(V.groups.find(g=>g.g==='back'&&g.pct<.7)?['back']:[])])].slice(0,2);
  const mob=areas.length?areas.map(a=>`<div class="cap" style="margin:12px 0 6px">${a==='general'?'Mobility':esc(a[0].toUpperCase()+a.slice(1))+' mobility'} · 10 min</div><ul class="rc-mob">${MOB[a].map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`).join(''):'';
  return section('Recovery',`<div class="card-s rc ${V.tone}"><p class="rc-v">${esc(V.verdict)}</p>${bars}${mob}<p class="small" style="margin:10px 0 0;opacity:.7">From your last 6 days of workouts${V.R?', readiness':''}${V.inj.length?' and injury log':''}. Big muscles need ~72 h, small ~48 h.</p></div>`)}

/* ---------------------------------------------------------------- 4. campus crowds (bus = live; places = typical + your reports) */
const PLACES=[['newman','Newman Library','lib'],['torg','Torgersen Bridge','lib'],['turner','Turner Place','din'],['owens','Owens','din'],['d2','D2','din'],['westend','West End','din'],['squires','Squires','din'],['war','War Memorial Gym','gym'],['mccomas','McComas Gym','gym']];
const CURVE={lib:[20,15,10,5,5,5,5,8,10,20,35,45,50,55,60,65,65,55,55,65,70,65,50,35],
  din:[0,0,0,0,0,0,0,25,40,30,30,70,90,75,35,25,30,60,85,80,45,25,10,0],
  gym:[0,0,0,0,0,0,35,40,30,25,25,30,45,40,40,60,75,90,90,80,60,40,15,0]};
const crowdLog=()=>(db.crowd=Array.isArray(db.crowd)?db.crowd:[]);
function crowdNow(id,type){const d=new Date(),h=d.getHours(),wd=d.getDay(),c=CURVE[type];
  let v=c[h]+(c[(h+1)%24]-c[h])*d.getMinutes()/60;if(wd===0||wd===6)v*=type==='gym'?.8:type==='lib'?(wd===0&&h>=14?.95:.55):.6;
  if(type!=='gym'&&wd>=1&&wd<=5&&d.getMinutes()>=50)v=Math.min(100,v*1.12);              // class change
  const mine=crowdLog().filter(x=>x.place===id),recent=mine.filter(x=>Date.now()-x.at<45*6e4).pop();
  const same=mine.filter(x=>{const t=new Date(x.at);return Math.abs(t.getHours()-h)<=1&&((t.getDay()===0||t.getDay()===6)===(wd===0||wd===6))&&Date.now()-x.at<56*864e5});
  if(same.length)v=v*.5+same.reduce((s,x)=>s+x.v,0)/same.length*.5;
  if(recent)v=v*.3+recent.v*.7;
  return{v:Math.round(Math.max(0,Math.min(100,v))),mine:!!(recent||same.length),recent:!!recent}}
const crowdWord=v=>v>=80?'Packed':v>=60?'Busy':v>=35?'Moderate':v>=12?'Quiet':'Empty';
function crowdCard(){
  const rows=PLACES.map(([id,name,type])=>{const c=crowdNow(id,type),closed=type!=='lib'&&c.v===0&&!c.recent;
    const wait=type==='din'&&!closed?` · ~${Math.max(1,Math.round(c.v/100*15))} min line`:'';
    return`<button class="cw-row" data-crowd="${id}"><span class="cw-n"><b>${esc(name)}</b><small>${closed?'Likely closed':crowdWord(c.v)+wait}${c.recent?' · you reported':''}</small></span><span class="cw-b"><i style="width:${closed?0:c.v}%;background:${c.v>=80?'#F06D44':c.v>=60?'#F0B35C':'#86CFA0'}"></i></span></button>`}).join('');
  const bus=busCfg().map(c=>{const L=(BUS[c.route]||{}).load||[];if(!L.length)return'';const ps=L.map(x=>x.pct).sort((a,b)=>b-a);
    return`<span class="cw-bus"><b>${esc(c.route)}</b> ${ps.slice(0,3).map(p=>`<i class="${p>=80?'hot':p>=50?'mid':''}">${p}%</i>`).join(' ')}</span>`}).join('');
  return section('Campus <em>now</em>',`<div class="card-s cw">${bus?`<div class="cw-live"><span class="cap">Buses right now · live</span>${bus}</div>`:''}${rows}<p class="small" style="margin:10px 0 0;opacity:.7">Buses are live from Blacksburg Transit. Places are typical for this hour, tuned by what you report — tap one to say how busy it is.</p></div>`)}
function crowdAsk(id){const p=PLACES.find(x=>x[0]===id);if(!p)return;
  openSheet(`${sheetHead(`How busy is <em>${esc(p[1])}</em>?`)}<div class="cw-ask">${[['Empty',5],['Quiet',25],['Moderate',50],['Busy',72],['Packed',92]].map(([w,v])=>`<button class="secondary" data-crowdset="${id}|${v}">${w}</button>`).join('')}</div><p class="small">Your reports shape the estimate for this place at this time of day.</p>`)}

/* ---------------------------------------------------------------- 5. job board (kanban) tied to the calendar */
const JCOLS=[['Applied','Applied'],['Assessment','OA'],['Interview','Interview'],['Offer','Offer']];
function jobCal(j){const name=String(j.title||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').trim();if(name.length<3)return null;
  const re=new RegExp('\\b'+name.split(/\s+/)[0].replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i');
  for(let i=0;i<30;i++){const d=addDays(i);const evs=[...(typeof extOn==='function'?extOn(d):[]),...of('meeting').filter(m=>m.date===d)];
    const hit=evs.find(e=>re.test(e.title||''));if(hit)return{date:d,time:hit.start||hit.time||'',title:hit.title}}
  return null}
function jobBoard(){
  const a=of('job');
  const cols=JCOLS.map(([st,label])=>{const items=a.filter(j=>(j.stage||'Applied')===st).sort((x,y)=>(y.lastMailAt||y.date||'').localeCompare(x.lastMailAt||x.date||''));
    const show=items.slice(0,st==='Applied'?25:60);
    return`<div class="kb-col" data-kbcol="${st}"><div class="kb-h"><b>${label}</b><span class="num">${items.length}</span></div>${show.map(j=>{const cal=jobCal(j),nx=cal?cal.date:j.next;
      return`<div class="kb-card" data-open="${esc(j.id)}"><b>${esc(j.title||'Company')}</b>${j.role?`<small>${esc(j.role)}</small>`:''}${nx?`<span class="kb-d${cal?' cal':''}">${cal?ic('cal'):''}${esc(relDue(nx))}${cal&&cal.time?' '+esc(fmtT(cal.time)):''}</span>`:''}
        <span class="kb-mv">${st!=='Applied'?`<button data-kbmv="${esc(j.id)}|-1" aria-label="Move back">‹</button>`:'<i></i>'}${st!=='Offer'?`<button data-kbmv="${esc(j.id)}|1" aria-label="Move forward">›</button>`:''}</span></div>`}).join('')}${items.length>show.length?`<p class="small kb-more">+${items.length-show.length} more in the list view</p>`:''}${!items.length?'<p class="small kb-more">Nothing here yet</p>':''}</div>`}).join('');
  return`<section class="sec"><div class="sec-h"><h2>Pipeline</h2><span class="cap">${a.filter(j=>j.stage==='Rejected').length} rejected</span></div><div class="kb">${cols}</div></section>`}
function jobAutoCal(){let ch=0;for(const j of of('job')){if(['Offer','Rejected'].includes(j.stage))continue;const c=jobCal(j);if(c&&c.date!==j.next){j.next=c.date;ch++}}if(ch)save()}

/* ---------------------------------------------------------------- 6. deadline countdown rings */
function deadlines(projOnly){
  const now=Date.now(),out=[],cut=now+21*864e5;
  const add=(id,title,sub,due,start,open,proj)=>{if(due>now-36e5&&due<cut)out.push({id,title,sub,due,start:Math.min(start||due-14*864e5,due-864e5),open,proj})};
  for(const e of db.entries){
    if((e.type==='task'||e.type==='reminder')&&!e.done&&e.due){const big=/^(High|Urgent)$/.test(e.priority||e.importance||'')||e.project||/exam|final|project|presentation|report|paper|deliverable|interview|deadline|due/i.test(e.title||'');
      if(big)add(e.id,e.title,e.project&&typeof projOf==='function'&&projOf(e)?projOf(e).title:e.type==='task'?'Task':'Reminder',+atLocal(e.due,e.time||'23:59'),e.created,e.id,!!e.project)}
    if(e.type==='project'&&(e.status||'Active')!=='Done')(e.steps||[]).filter(s=>!s.done&&s.due).forEach(s=>add(e.id+':'+s.id,s.t,e.title||'Project',+atLocal(s.due,'23:59'),e.created,e.id,true))}
  try{const G=db.grades||{};for(const[cid,g]of Object.entries(G)){const c=find(cid);(g.items||[]).filter(i=>i.exam&&i.date&&(i.score===''||i.score==null)).forEach(i=>add('g:'+i.id,i.name,(c&&c.title)||'Exam',+atLocal(i.date,'09:00'),null,null))}}catch(e){}
  try{if(typeof extOn==='function')for(let i=0;i<21;i++){const d=addDays(i);extOn(d).filter(e=>/exam|midterm|final|project|presentation|report|paper/i.test(e.title)&&!(typeof isExtDone==='function'&&isExtDone(e))).forEach(e=>add(e.id,e.title,e.course||'Canvas',+atLocal(d,e.start||'23:59'),null,null))}}catch(e){}
  const seen=new Set();return out.filter(x=>!seen.has(x.id)&&seen.add(x.id)&&(!projOnly||x.proj)).sort((a,b)=>a.due-b.due).slice(0,6)}
const leftParts=ms=>{if(ms<=0)return['now',''];const m=Math.round(ms/6e4);if(m<60)return[String(Math.max(1,m)),'min'];const h=Math.floor(m/60);if(h<48)return[h+'h',(m%60)+'m'];const d=Math.floor(h/24);return[d+'d',(h%24)+'h']};
const leftHtml=ms=>{const[a,b]=leftParts(ms);return`<span>${a}</span>${b?`<small>${b}</small>`:''}`};
const leftTxt=ms=>{if(ms<=0)return'now';const h=ms/36e5;if(h<1)return`${Math.max(1,Math.round(ms/6e4))}m`;if(h<48)return`${Math.floor(h)}h ${Math.round((h%1)*60)}m`;const d=Math.floor(h/24);return`${d}d ${Math.round(h%24)}h`};
function countdownCard(projOnly){
  const D=deadlines(projOnly);if(!D.length)return'';const now=Date.now();
  return section('Deadlines',`<div class="cd">${D.map(x=>{const tot=x.due-x.start,left=x.due-now,p=Math.max(0,Math.min(1,1-left/tot)),r=26,C=2*Math.PI*r,col=left<864e5?'#F06D44':left<3*864e5?'#F0B35C':'#86CFA0';
    return`<button class="cd-i" ${x.open?`data-open="${esc(x.open)}"`:''} data-cdue="${x.due}" data-cstart="${x.start}"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="${r}" style="stroke:color-mix(in srgb,var(--ink) 14%,transparent)" stroke-width="6" fill="none"/><circle cx="32" cy="32" r="${r}" stroke="${col}" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C*p).toFixed(1)}" transform="rotate(-90 32 32)"/></svg>
      <b class="num cd-l">${leftHtml(left)}</b><span class="cd-t">${esc(x.title||'')}</span><small>${esc(x.sub||'')} · ${esc(relDue(iso(new Date(x.due))))}</small></button>`}).join('')}</div>`)}
setInterval(()=>{if(document.hidden)return;const now=Date.now();document.querySelectorAll('.cd-i[data-cdue]').forEach(b=>{const l=b.querySelector('.cd-l');if(l)l.innerHTML=leftHtml(+b.dataset.cdue-now)})},30000);

/* ---------------------------------------------------------------- 7. leave-by for meetings (bus) */
if(!TYPES.meeting.f.some(f=>f[0]==='place')){const i=TYPES.meeting.f.findIndex(f=>f[0]==='with');TYPES.meeting.f.splice(i>=0?i:TYPES.meeting.f.length,0,['place','Where (building, or Zoom)','text'])}
const inPerson=p=>!!p&&!/zoom|teams|meet\.google|google meet|online|virtual|webex|call|phone|remote/i.test(p);
function meetingStarts(days=7){const out=[];for(let i=0;i<days;i++){const d=addDays(i);of('meeting').filter(m=>inPerson(m.place)&&m.time&&(m.date===d||(typeof meetingOn==='function'&&m.repeat&&m.repeat!=='Never'&&meetingOn(m,d)))).forEach(m=>{const t=+atLocal(d,m.time);if(t>Date.now())out.push({t,m})})}return out}
{const _lp=leavePlan;leavePlan=function(){const p=_lp();p.classes=[...new Set([...p.classes,...meetingStarts().map(x=>x.t)])].sort((a,b)=>a-b);return p}}
function leaveLine(){const g=db.settings.leave||{},walk=g.walk||7,ride=g.ride||12,buf=g.buffer??3,c=busCfg()[0];if(!c)return'';const b=BUS[c.route]||{};const deps=(b.deps||[]).map(x=>Date.parse(x)).filter(t=>t>Date.now());
  const ms=meetingStarts(1).slice(0,2);if(!ms.length)return'';
  return ms.map(({t,m})=>{const ok=deps.filter(d=>d+(ride+buf)*6e4<=t).pop();const leave=ok?ok-(walk+1)*6e4:null;
    return`<div class="lv-row">${ic('bus')}<span><b>${esc(m.title||'Meeting')}</b> at ${esc(fmtT(m.time))} · ${esc(m.place)}<small>${ok?`Leave by <b>${new Date(leave).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}</b> for the ${esc(c.route)} at ${new Date(ok).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}`:deps.length?'Bus times for then aren’t out yet — you’ll get a leave alert.':'You’ll get leave alerts 45, 15 and ~8 min before your bus.'}</small></span></div>`}).join('')}

/* ---------------------------------------------------------------- wiring into screens */
{const _vtF=viewToday;viewToday=function(){let h=_vtF();const H=new Set(db.settings.todayHide||[]),on=k=>!H.has(k);
  const after=(re,html)=>{if(!html)return;const m=re.exec(h);if(m){const i=h.indexOf('</section>',m.index)+10;h=h.slice(0,i)+html+h.slice(i)}else h+=html};
  if(on('deadlines'))after(/<section class="sec"><div class="sec-h"><h2>Your <em>reminders/,countdownCard());
  if(on('rhythm'))after(/<section class="sec"><div class="sec-h"><h2>Your <em>progress/,rhythmCard(true));
  if(on('caffeine'))after(/<section class="sec"><div class="sec-h"><h2>Body <em>rhythm/,caffeineCard());
  const lv=leaveLine();if(lv)h=h.replace(/(<div class="card-s bus">)/,'$1'+`<div class="lv">${lv}</div>`);
  if(on('crowd'))after(/<section class="sec"><div class="sec-h"><h2>Bus<em> times/,crowdCard());
  return h}}
{const _avF=activityView;activityView=function(){let h=_avF();const i=h.indexOf('</section>',h.indexOf('<section class="sec"><div class="sec-h"><h2>Readiness'));
  const add=rhythmCard(false)+recoveryCard();return i>9?h.slice(0,i+10)+add+h.slice(i+10):add+h}}
let JB_BOARD=(()=>{try{return localStorage.getItem('lifeJobBoard')==='1'}catch(e){return false}})();
{const _vjF=viewJobs;viewJobs=function(){let h=_vjF();try{jobAutoCal()}catch(e){}
  const seg=`<div class="seg2 kb-seg"><button data-kbview="0" aria-pressed="${!JB_BOARD}">List</button><button data-kbview="1" aria-pressed="${JB_BOARD}">Board</button></div>`;
  const i=h.indexOf('</section>',h.indexOf('<section class="hero'))+10;if(i<10)return h;
  if(!JB_BOARD)return h.slice(0,i)+seg+h.slice(i);
  return h.slice(0,i)+seg+jobBoard()}}
{const _vwF=viewWork;viewWork=function(){let h=_vwF();if(state.sub.work!=='project')return h;const c=countdownCard(true);if(!c)return h;const i=h.indexOf('</section>',h.indexOf('<section class="hero'))+10;return i>9?h.slice(0,i)+c+h.slice(i):h}}

document.addEventListener('click',e=>{
  const b=e.target.closest('[data-caf],[data-cafundo],[data-wakeup],[data-wakesave],[data-wakeclear],[data-crowd],[data-crowdset],[data-kbview],[data-kbmv]');if(!b)return;
  e.stopImmediatePropagation();e.preventDefault();const d=b.dataset,keep=()=>{const y=SC.scrollTop;render(false);SC.scrollTop=y};
  if(d.caf){const[n,mg]=d.caf.split('|');cafLog().push({id:uid(),at:Date.now(),mg:+mg,name:n});save();tick();keep();toast(`${n} logged · ${mg} mg`);return}
  if(d.cafundo!==undefined){const L=cafLog();L.sort((a,b)=>a.at-b.at);const x=L.pop();save();keep();if(x)toastAct(`Removed ${x.name}`.slice(0,60),'Undo',()=>{cafLog().push(x);save();tick();keep()});return}
  if(d.wakeup!==undefined){const h=new Date().getHours();if(d.wakeup==='edit'||wakeToday()||h<3||h>=14){wakeAsk();return}
    wakeLog()[today()]=nowT();save();keep();toast(`Woke at ${fmtT(nowT())} — today’s windows updated`);return}
  if(d.wakesave!==undefined){const v=(($('#wkT')||{}).value||'').trim();if(!/^\d{1,2}:\d{2}$/.test(v)){toast('Pick a time');return}
    if(hmM(v)>nowM()+1){toast('That’s later than now');return}wakeLog()[today()]=v;save();closeSheet();keep();toast(`Wake time set to ${fmtT(v)}`);return}
  if(d.wakeclear!==undefined){delete wakeLog()[today()];save();closeSheet();keep();toast('Cleared');return}
  if(d.crowd){crowdAsk(d.crowd);return}
  if(d.crowdset){const[id,v]=d.crowdset.split('|');crowdLog().push({id:uid(),place:id,at:Date.now(),v:+v});if(crowdLog().length>400)db.crowd=crowdLog().slice(-400);save();closeSheet();keep();toast('Thanks — noted');return}
  if(d.kbview!==undefined){JB_BOARD=d.kbview==='1';try{localStorage.setItem('lifeJobBoard',JB_BOARD?'1':'0')}catch(x){}keep();return}
  if(d.kbmv){const[id,dir]=d.kbmv.split('|'),j=find(id);if(!j)return;const order=JCOLS.map(c=>c[0]),i=Math.max(0,order.indexOf(j.stage||'Applied')),n=order[Math.max(0,Math.min(order.length-1,i+ +dir))];
    if(n!==j.stage){j.stage=n;(j.history=j.history||[]).push({stage:n,date:today()});j.manualAt=new Date().toISOString();delete j.sample;save();if(n==='Offer'){tick();toast('Offer recorded')}keep()}return}
},true);
if(!P.bus)P.bus='<rect x="4" y="4" width="16" height="14" rx="3"/><path d="M4 11h16M8 18v2M16 18v2"/><circle cx="8" cy="14.5" r=".8"/><circle cx="16" cy="14.5" r=".8"/>';

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="featcss">
.rv-rhythm,.caf,.rc,.cw{padding:14px 14px 14px}
.rh-now{margin:0 0 12px;font-size:15px;line-height:1.35}
.rh-bar{position:relative;height:16px;border-radius:999px;background:rgb(255 255 255 / .07);overflow:hidden}
.rh-bar i{position:absolute;top:0;bottom:0;border-radius:999px;background:linear-gradient(90deg,rgb(var(--c) / .55),rgb(var(--c) / .95))}
.rh-bar b{position:absolute;top:-3px;bottom:-3px;width:3px;margin-left:-1.5px;border-radius:2px;background:var(--ink);box-shadow:0 0 0 2px rgb(0 0 0 / .35)}
.rh-ax,.caf-ax{display:flex;justify-content:space-between;font:600 11px var(--ui);color:var(--muted);margin-top:6px}
.rh-lg{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:10px;font-size:12.5px;color:var(--ink2)}
.rh-lg i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:rgb(var(--c))}
.rh-st,.caf-top{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}
.caf-top{grid-template-columns:1fr 1fr;margin:0 0 8px}
.rh-st>div,.caf-top>div{display:flex;flex-direction:column;gap:2px;min-width:0}
.rh-st b,.caf-top b{font-size:20px}.rh-st span,.caf-top span{font-size:11.5px;color:var(--muted)}
.caf-g{width:100%;height:86px;display:block;color:var(--ink)}
.caf-msg{margin:10px 0 10px}
.caf-p{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.caf-p::-webkit-scrollbar{display:none}.caf-p .chip{height:auto;min-height:50px;padding:7px 4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:13px;line-height:1.15;white-space:nowrap;min-width:0}.caf-p .chip span{display:inline-flex;align-items:center;gap:4px;max-width:100%;overflow:hidden;text-overflow:ellipsis}.caf-p .chip .i{width:15px;height:15px;flex:none}.caf-p small{opacity:.6;font-weight:600;font-size:11px}
.rc-v{margin:0 0 12px;font-weight:700;font-size:15px;line-height:1.35}
.rc.rest .rc-v{color:#F28A92}.rc.go .rc-v{color:#86CFA0}
.rc-row{display:grid;grid-template-columns:82px 1fr auto;align-items:center;gap:10px;margin:7px 0;font-size:13px}
.rc-row>i{height:8px;border-radius:999px;background:rgb(255 255 255 / .08);overflow:hidden}.rc-row>i>i{display:block;height:100%;border-radius:999px}
.rc-row b{font-size:11.5px;color:var(--muted);min-width:64px;text-align:right}
.rc-mob{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px;font-size:13.5px;color:var(--ink2)}
.cw-live{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin-bottom:10px}
.cw-bus{font:600 13px var(--ui)}.cw-bus i{font-style:normal;padding:2px 7px;border-radius:999px;background:rgb(134 207 160 / .2);color:#9fdcb4;margin-left:2px}
.cw-bus i.mid{background:rgb(240 179 92 / .2);color:#F0B35C}.cw-bus i.hot{background:rgb(240 109 68 / .22);color:#FF9A7A}
.cw-row{display:grid;grid-template-columns:1fr 92px;align-items:center;gap:10px;width:100%;text-align:left;padding:8px 0;border-top:1px solid rgb(255 255 255 / .06)}
.cw-n{display:flex;flex-direction:column;min-width:0}.cw-n b{font-size:14.5px}.cw-n small{font-size:12px;color:var(--muted)}
.cw-b{height:8px;border-radius:999px;background:rgb(255 255 255 / .08);overflow:hidden}.cw-b i{display:block;height:100%;border-radius:999px}
.cw-ask{display:grid;gap:8px}
.kb-seg{margin:14px 0 4px}
.kb{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(220px,78%);gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 -16px;padding:2px 16px 8px;scrollbar-width:none}
.kb::-webkit-scrollbar{display:none}
.kb-col{scroll-snap-align:start;border-radius:var(--r-l);padding:10px;background:color-mix(in srgb,var(--surface) 80%,transparent);border:1px solid var(--line);display:flex;flex-direction:column;gap:8px;max-height:62vh;overflow-y:auto}
.kb-h{display:flex;justify-content:space-between;align-items:center;padding:2px 4px 4px}.kb-h span{font-size:12px;color:var(--muted)}
.kb-col[data-kbcol="Assessment"] .kb-h b{color:#F0B35C}.kb-col[data-kbcol="Interview"] .kb-h b{color:#A99BFF}.kb-col[data-kbcol="Offer"] .kb-h b{color:#86CFA0}
.kb-card{position:relative;display:flex;flex-direction:column;gap:3px;padding:10px 10px 8px;border-radius:var(--r-m);background:var(--surface2);text-align:left;cursor:pointer}
.kb-card b{font-size:14px}.kb-card small{font-size:12px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kb-d{align-self:flex-start;display:inline-flex;align-items:center;gap:4px;font:700 11.5px var(--ui);padding:3px 8px;border-radius:999px;background:rgb(169 155 255 / .18);color:#C4BBFF;margin-top:2px}
.kb-d .i{width:12px;height:12px}
.kb-mv{display:flex;justify-content:space-between;margin-top:4px}.kb-mv button{width:34px;height:28px;border-radius:var(--r-s);background:rgb(255 255 255 / .07);font-size:17px;font-weight:700;color:var(--ink2)}
.kb-more{margin:2px 4px;opacity:.7}
.cd{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.cd-i{position:relative;display:grid;grid-template-columns:58px 1fr;grid-template-rows:auto auto;align-items:center;column-gap:10px;padding:10px;border-radius:var(--r-l);background:var(--surface);border:1px solid var(--line);text-align:left;min-width:0}
.cd-i svg{grid-row:1/3;width:58px;height:58px}
.cd-l{position:absolute;left:10px;top:10px;width:58px;height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;gap:2px}.cd-l span{font-size:15px;font-weight:800;letter-spacing:-.03em}.cd-l small{font-size:10px;font-weight:700;opacity:.65;letter-spacing:.02em}
.cd-t{font-weight:700;font-size:13.5px;line-height:1.2;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.cd-i small{font-size:11.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lv{display:flex;flex-direction:column;gap:8px;padding-bottom:10px;margin-bottom:10px;border-bottom:1px solid rgb(255 255 255 / .07)}
.lv-row{display:flex;gap:10px;align-items:flex-start;font-size:13.5px}.lv-row .i{width:18px;height:18px;flex:none;margin-top:2px;color:#F0B35C}
.lv-row small{display:block;color:var(--muted);font-size:12.5px;margin-top:2px}.lv-row small b{color:var(--ink)}
:root[data-theme="light"] .rh-bar,:root[data-theme="light"] .rc-row>i,:root[data-theme="light"] .cw-b{background:rgb(0 0 0 / .07)}
</style>`);

/* ===================== Nov 2: Fall 2026 grades, filled from Canvas + each syllabus (runs once per account) =====================
   Each class gets its syllabus categories, weights and letter scale. Rules: a blank, "-" or "EX" score is never counted;
   an explicit 0 is. Work that is due later shows under "Coming up · not counted". Lowest-two quizzes / lowest participation
   are dropped where the syllabus says so. If a class isn't in your schedule yet, it is added (no meeting times) so it shows here. */
const GRADES_F26=[{"k":"risk","re":"4644|\\brisk","title":"ISE 4644 Risk Analysis","scale":[["A",93,4],["A-",90,3.7],["B+",88,3.3],["B",83,3],["B-",80,2.7],["C+",78,2.3],["C",73,2],["C-",70,1.7],["D+",68,1.3],["D",63,1],["D-",60,0.7],["F",0,0]],"cats":[{"id":"c26risk-ex","name":"Exams","w":30},{"id":"c26risk-deb","name":"Debates","w":25},{"id":"c26risk-proj","name":"Project","w":30},{"id":"c26risk-att","name":"Attendance","w":15}],"items":[{"name":"Exam 1","cat":"c26risk-ex","score":96,"max":100,"date":"","exam":true,"id":"g26risk-1"},{"name":"Exam 2","cat":"c26risk-ex","score":"","max":100,"date":"","exam":true,"id":"g26risk-2"},{"name":"Exam 3","cat":"c26risk-ex","score":"","max":100,"date":"","exam":true,"id":"g26risk-3"},{"name":"Attendance so far (Canvas total)","cat":"c26risk-att","score":8,"max":11,"date":"","note":"Canvas counts 11 sessions","id":"g26risk-4"},{"name":"Attendance A1","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"present · in the total above","id":"g26risk-5"},{"name":"Attendance A2","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"present · in the total above","id":"g26risk-6"},{"name":"Attendance A3","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"absent · in the total above","id":"g26risk-7"},{"name":"Attendance A4","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"not marked · in the total above","id":"g26risk-8"},{"name":"Attendance A5","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"present · in the total above","id":"g26risk-9"},{"name":"Attendance A6","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"absent · in the total above","id":"g26risk-10"},{"name":"Attendance A7","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"present · in the total above","id":"g26risk-11"},{"name":"Attendance A8","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"present · in the total above","id":"g26risk-12"},{"name":"Attendance A9","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"absent · in the total above","id":"g26risk-13"},{"name":"Attendance A10","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"absent · in the total above","id":"g26risk-14"},{"name":"Attendance A11","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"absent · in the total above","id":"g26risk-15"},{"name":"Attendance A12","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"present · in the total above","id":"g26risk-16"},{"name":"Attendance A13","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"present · in the total above","id":"g26risk-17"},{"name":"Attendance A14","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"absent · in the total above","id":"g26risk-18"},{"name":"Attendance A15","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"absent · in the total above","id":"g26risk-19"},{"name":"Attendance A16","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"not marked · in the total above","id":"g26risk-20"},{"name":"Attendance A17","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"not marked · in the total above","id":"g26risk-21"},{"name":"Attendance A18","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"absent · in the total above","id":"g26risk-22"},{"name":"Attendance A19","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"present · in the total above","id":"g26risk-23"},{"name":"Attendance A20","cat":"c26risk-att","score":"","max":1,"date":"","wait":true,"note":"absent · in the total above","id":"g26risk-24"}]},{"k":"geog","re":"1014|world reg|geog","title":"GEOG 1014 World Regions","scale":[["A",89.5,4],["B",79.7,3],["C",70.15,2],["D",60,1],["F",0,0]],"cats":[{"id":"c26geog-ex","name":"Exams","w":61.5},{"id":"c26geog-qz","name":"Quizzes","w":29.2},{"id":"c26geog-dis","name":"Discussions","w":9.3}],"items":[{"name":"Module 1 Starter Quiz","cat":"c26geog-qz","score":10,"max":10,"date":"2026-09-11","id":"g26geog-1"},{"name":"Discussion: People + Place – North America","cat":"c26geog-dis","score":10,"max":10,"date":"2026-09-18","id":"g26geog-2"},{"name":"Module 3 – Tourism Changes in the Americas","cat":"c26geog-qz","score":20,"max":20,"date":"2026-09-25","id":"g26geog-3"},{"name":"Americas Google Earth Activity","cat":"c26geog-qz","score":48,"max":50,"date":"2026-10-02","id":"g26geog-4"},{"name":"Exam 1 – Americas & Caribbean","cat":"c26geog-ex","score":50,"max":50,"date":"2026-10-09","exam":true,"id":"g26geog-5"},{"name":"Discussion: Scotland vs. Budapest","cat":"c26geog-dis","score":10,"max":10,"date":"2026-10-23","id":"g26geog-6"},{"name":"Reading Quiz — Place Promotion & Branding","cat":"c26geog-qz","score":15,"max":15,"date":"2026-10-30","id":"g26geog-7"},{"name":"Exam 2: Europe & Russia (Ch.2–3)","cat":"c26geog-ex","score":58,"max":60,"date":"2026-11-13","exam":true,"id":"g26geog-8"},{"name":"Discussion: China and Africa","cat":"c26geog-dis","score":"","max":10,"date":"2026-12-04","id":"g26geog-9"},{"name":"World Regions Final Exam","cat":"c26geog-ex","score":90,"max":90,"date":"2026-12-15","exam":true,"id":"g26geog-10"}]},{"k":"pm","re":"4005|project manage","title":"ISE 4005 Project Mgmt & System Design","scale":[["A",94,4],["A-",90,3.7],["B+",87,3.3],["B",84,3],["B-",80,2.7],["C+",77,2.3],["C",74,2],["C-",70,1.7],["D+",67,1.3],["D",64,1],["D-",60,0.7],["F",0,0]],"cats":[{"id":"c26pm-ch","name":"Charter","w":8},{"id":"c26pm-team","name":"Team","w":12},{"id":"c26pm-ind","name":"Individual","w":10},{"id":"c26pm-pres","name":"Prototype pres.","w":10},{"id":"c26pm-rep","name":"Written report","w":10},{"id":"c26pm-pdr","name":"Design review","w":10},{"id":"c26pm-prof","name":"Professionalism","w":10},{"id":"c26pm-cli","name":"Client review","w":10},{"id":"c26pm-adv","name":"Advisor review","w":10},{"id":"c26pm-contrib","name":"Contributions","w":10}],"items":[{"name":"Team Meeting Minutes","cat":"c26pm-team","score":10,"max":10,"date":"2026-08-31","id":"g26pm-1"},{"name":"9/2 In Class Activity","cat":"c26pm-team","score":2,"max":2,"date":"2026-09-02","id":"g26pm-2"},{"name":"Development Approach","cat":"c26pm-team","score":15,"max":15,"date":"2026-09-11","id":"g26pm-3"},{"name":"Team Contract","cat":"c26pm-team","score":15,"max":15,"date":"2026-09-11","id":"g26pm-4"},{"name":"Agile PM In Class Exercise","cat":"c26pm-team","score":3,"max":3,"date":"2026-09-18","id":"g26pm-5"},{"name":"Sept 28 In Class Team Discussion notes","cat":"c26pm-team","score":0,"max":3,"date":"2026-09-28","id":"g26pm-6"},{"name":"Advisor Meeting Log part 1","cat":"c26pm-team","score":3,"max":3,"date":"2026-10-02","id":"g26pm-7"},{"name":"Travel Budgeting","cat":"c26pm-team","score":5,"max":5,"date":"2026-10-02","id":"g26pm-8"},{"name":"Back to School Selfie","cat":"c26pm-ind","score":2,"max":2,"date":"2026-08-24","id":"g26pm-9"},{"name":"Project Preferences","cat":"c26pm-ind","score":5,"max":5,"date":"2026-08-27","id":"g26pm-10"},{"name":"Asset Map","cat":"c26pm-ind","score":10,"max":10,"date":"2026-08-31","id":"g26pm-11"},{"name":"Attendance 8/31","cat":"c26pm-ind","score":2,"max":2,"date":"2026-08-31","id":"g26pm-12"},{"name":"Team Meeting Time","cat":"c26pm-ind","score":2,"max":2,"date":"2026-08-31","id":"g26pm-13"},{"name":"Agile PM Reading","cat":"c26pm-ind","score":10,"max":10,"date":"2026-09-14","id":"g26pm-14"},{"name":"Agile PM Reading Quiz","cat":"c26pm-ind","score":12,"max":12,"date":"2026-09-14","id":"g26pm-15"},{"name":"Professionalism questions","cat":"c26pm-ind","score":1,"max":1,"date":"2026-09-15","id":"g26pm-16"},{"name":"Attendance 10/5","cat":"c26pm-ind","score":2,"max":2,"date":"2026-10-05","id":"g26pm-17"},{"name":"Requirements and Constraints – In Class","cat":"c26pm-ind","score":2,"max":2,"date":"2026-10-07","id":"g26pm-18"},{"name":"Participation 10/12","cat":"c26pm-ind","score":0,"max":2,"date":"2026-10-12","note":"missing","id":"g26pm-19"},{"name":"Attendance 10/21","cat":"c26pm-ind","score":0,"max":2,"date":"2026-10-21","id":"g26pm-20"},{"name":"Strengths Assessment","cat":"c26pm-ind","score":"","max":6,"date":"2026-10-05","id":"g26pm-21"},{"name":"Societal Factors – In Class","cat":"c26pm-ind","score":"","max":4,"date":"2026-10-07","id":"g26pm-22"},{"name":"Presentation Review Quiz","cat":"c26pm-ind","score":"","max":5,"date":"2026-10-16","id":"g26pm-23"},{"name":"Peer Evaluations (CATME) – Midterm","cat":"c26pm-ind","score":"","max":5,"date":"2026-10-19","id":"g26pm-24"},{"name":"GTA Charter Check in","cat":"c26pm-ch","score":10,"max":10,"date":"2026-10-20","id":"g26pm-25"},{"name":"Project Charter","cat":"c26pm-ch","score":"","max":100,"date":"2026-10-26","note":"turned in late","id":"g26pm-26"},{"name":"Concept generation and decision criteria","cat":"c26pm-team","score":"","max":40,"date":"2026-11-06","id":"g26pm-27"},{"name":"Midterm Presentation","cat":"c26pm-team","score":"","max":40,"date":"2026-11-13","id":"g26pm-28"},{"name":"End of Fall Advisor Meeting Log","cat":"c26pm-team","score":"","max":5,"date":"2026-11-20","id":"g26pm-29"},{"name":"Presentation Attendance – Midterm","cat":"c26pm-ind","score":"","max":30,"date":"2026-11-20","id":"g26pm-30"},{"name":"Proposal and Prototype Presentation","cat":"c26pm-pres","score":"","max":100,"date":"2026-12-01","id":"g26pm-31"},{"name":"End of Fall Meeting Minutes","cat":"c26pm-team","score":"","max":5,"date":"2026-12-04","id":"g26pm-32"},{"name":"Final Peer Evaluations (CATME)","cat":"c26pm-ind","score":"","max":5,"date":"2026-12-09","id":"g26pm-33"},{"name":"End of Fall Contribution Log","cat":"c26pm-contrib","score":"","max":40,"date":"2026-12-09","id":"g26pm-34"},{"name":"Prototype Design Review (client)","cat":"c26pm-pdr","score":"","max":100,"date":"2026-12-09","id":"g26pm-35"},{"name":"Written Report","cat":"c26pm-rep","score":"","max":100,"date":"2026-12-09","id":"g26pm-36"},{"name":"Advisor Review/Feedback","cat":"c26pm-adv","score":"","max":100,"date":"2026-12-18","id":"g26pm-37"},{"name":"Client Review/Feedback","cat":"c26pm-cli","score":"","max":100,"date":"2026-12-18","id":"g26pm-38"},{"name":"Professionalism","cat":"c26pm-prof","score":"","max":100,"date":"2026-12-18","id":"g26pm-39"}]},{"k":"hnfe","re":"2544|functional food|hnfe","title":"HNFE 2544 Functional Foods for Health","scale":null,"cats":[{"id":"c26hnfe-ex","name":"Exams","w":29.4},{"id":"c26hnfe-qz","name":"Quizzes","w":35.3,"drop":2},{"id":"c26hnfe-cp","name":"Participation","w":11.8,"drop":1},{"id":"c26hnfe-hw","name":"Homework","w":23.5}],"items":[{"name":"Quiz 1","cat":"c26hnfe-qz","score":30,"max":30,"date":"2026-09-02","id":"g26hnfe-1"},{"name":"Quiz 2","cat":"c26hnfe-qz","score":27,"max":30,"date":"2026-09-06","id":"g26hnfe-2"},{"name":"Quiz 3","cat":"c26hnfe-qz","score":30,"max":30,"date":"2026-09-13","id":"g26hnfe-3"},{"name":"Quiz 4","cat":"c26hnfe-qz","score":30,"max":30,"date":"2026-09-20","id":"g26hnfe-4"},{"name":"Homework 1","cat":"c26hnfe-hw","score":60,"max":60,"date":"2026-09-21","id":"g26hnfe-5"},{"name":"Quiz 5","cat":"c26hnfe-qz","score":30,"max":30,"date":"2026-09-27","id":"g26hnfe-6"},{"name":"Exam 1","cat":"c26hnfe-ex","score":98,"max":100,"date":"2026-10-02","exam":true,"id":"g26hnfe-7"},{"name":"CP1: Current Trends in Functional Foods","cat":"c26hnfe-cp","score":20,"max":20,"date":"2026-10-07","id":"g26hnfe-8"},{"name":"CP2: Sources of Information","cat":"c26hnfe-cp","score":20,"max":20,"date":"2026-10-07","id":"g26hnfe-9"},{"name":"Quiz 6","cat":"c26hnfe-qz","score":30,"max":30,"date":"2026-10-07","id":"g26hnfe-10"},{"name":"Quiz 7","cat":"c26hnfe-qz","score":30,"max":30,"date":"2026-10-11","id":"g26hnfe-11"},{"name":"CP3: Sources of Information on Protein","cat":"c26hnfe-cp","score":"","max":20,"date":"2026-10-18","id":"g26hnfe-12"},{"name":"Quiz 8","cat":"c26hnfe-qz","score":30,"max":30,"date":"2026-10-18","id":"g26hnfe-13"},{"name":"Homework 2","cat":"c26hnfe-hw","score":60,"max":60,"date":"2026-10-19","id":"g26hnfe-14"},{"name":"Quiz 9","cat":"c26hnfe-qz","score":30,"max":30,"date":"2026-10-25","id":"g26hnfe-15"},{"name":"CP4: Discussion on probiotics","cat":"c26hnfe-cp","score":"","max":20,"date":"2026-10-28","id":"g26hnfe-16"},{"name":"Quiz 10","cat":"c26hnfe-qz","score":"","max":30,"date":"2026-11-04","id":"g26hnfe-17"},{"name":"Quiz 11","cat":"c26hnfe-qz","score":"","max":30,"date":"2026-11-08","id":"g26hnfe-18"},{"name":"Homework 3","cat":"c26hnfe-hw","score":"","max":60,"date":"2026-11-17","id":"g26hnfe-19"},{"name":"Exam 2","cat":"c26hnfe-ex","score":"","max":100,"date":"","exam":true,"id":"g26hnfe-20"},{"name":"Final Exam","cat":"c26hnfe-ex","score":"","max":100,"date":"","exam":true,"id":"g26hnfe-21"}]},{"k":"careers","re":"2044|careers","title":"ISE 2044 Careers in ISE","scale":null,"cats":[{"id":"c26careers-dis","name":"Discussions","w":18},{"id":"c26careers-alum","name":"Alumni interview","w":22},{"id":"c26careers-prog","name":"Book progress","w":7.5},{"id":"c26careers-book","name":"Book reflection","w":17.5},{"id":"c26careers-plan","name":"Career plan","w":17},{"id":"c26careers-att","name":"Attendance","w":18}],"items":[{"name":"Discussion #1 (Gabe Kafity)","cat":"c26careers-dis","score":20,"max":20,"date":"2026-09-08","id":"g26careers-1"},{"name":"Discussion #2 (Olivia Ferrare)","cat":"c26careers-dis","score":19,"max":20,"date":"2026-09-15","id":"g26careers-2"},{"name":"Discussion #3 (Lauren Carpenito)","cat":"c26careers-dis","score":20,"max":20,"date":"2026-09-22","id":"g26careers-3"},{"name":"Discussion #4 (Marty Muscatello)","cat":"c26careers-dis","score":20,"max":20,"date":"2026-09-29","id":"g26careers-4"},{"name":"Discussion #5 (Ian Rehmert)","cat":"c26careers-dis","score":"","max":20,"date":"2026-10-06","wait":true,"note":"shows 0 but isn’t in Canvas’s total","id":"g26careers-5"},{"name":"Discussion #6 (Sydney Weeks)","cat":"c26careers-dis","score":20,"max":20,"date":"2026-10-13","id":"g26careers-6"},{"name":"Progress Report on Book Reflection","cat":"c26careers-prog","score":"","max":75,"date":"2026-10-16","id":"g26careers-7"},{"name":"Discussion #7 (Rebecca Ovelgoenner)","cat":"c26careers-dis","score":"","max":20,"date":"2026-10-20","wait":true,"note":"shows 0 but isn’t in Canvas’s total","id":"g26careers-8"},{"name":"Discussion #8 (Mary Hill)","cat":"c26careers-dis","score":"","max":20,"date":"2026-10-27","id":"g26careers-9"},{"name":"Attendance","cat":"c26careers-att","score":180,"max":180,"date":"","id":"g26careers-10"},{"name":"Discussion #9","cat":"c26careers-dis","score":"","max":20,"date":"","id":"g26careers-11"},{"name":"Final Book Reflection","cat":"c26careers-book","score":"","max":100,"date":"2026-11-20","id":"g26careers-12"},{"name":"Alumni Interview Summary","cat":"c26careers-alum","score":"","max":100,"date":"","id":"g26careers-13"},{"name":"Career Plan","cat":"c26careers-plan","score":"","max":100,"date":"","id":"g26careers-14"}]},{"k":"opt","re":"3434|applied opt|optimization","title":"ISE 3434 Applied Optimization","scale":null,"cats":[{"id":"c26opt-qz","name":"Quizzes","w":10},{"id":"c26opt-ic","name":"In-class","w":10},{"id":"c26opt-proj","name":"Term project","w":30},{"id":"c26opt-as","name":"Assignments","w":50}],"items":[{"name":"In-Class 1","cat":"c26opt-ic","score":100,"max":100,"date":"2026-08-28","id":"g26opt-1"},{"name":"In-class 2","cat":"c26opt-ic","score":100,"max":100,"date":"2026-09-02","id":"g26opt-2"},{"name":"Quiz 1","cat":"c26opt-qz","score":100,"max":100,"date":"2026-09-04","id":"g26opt-3"},{"name":"In-class 3","cat":"c26opt-ic","score":100,"max":100,"date":"2026-09-11","id":"g26opt-4"},{"name":"In-Class 4","cat":"c26opt-ic","score":100,"max":100,"date":"2026-09-16","id":"g26opt-5"},{"name":"Assignment 1","cat":"c26opt-as","score":90,"max":100,"date":"2026-09-17","id":"g26opt-6"},{"name":"Quiz 2","cat":"c26opt-qz","score":100,"max":100,"date":"2026-09-24","id":"g26opt-7"},{"name":"In-Class 5","cat":"c26opt-ic","score":"","max":100,"date":"2026-09-28","note":"marked missing, no score","id":"g26opt-8"},{"name":"In-Class 6","cat":"c26opt-ic","score":"","max":100,"date":"2026-10-02","ex":true,"id":"g26opt-9"},{"name":"Assignment 2","cat":"c26opt-as","score":100,"max":100,"date":"2026-10-04","id":"g26opt-10"},{"name":"Quiz 3","cat":"c26opt-qz","score":100,"max":100,"date":"2026-10-08","id":"g26opt-11"},{"name":"In-Class 7","cat":"c26opt-ic","score":"","max":100,"date":"2026-10-16","note":"marked missing, no score","id":"g26opt-12"},{"name":"Assignment 3","cat":"c26opt-as","score":"","max":100,"date":"2026-10-20","id":"g26opt-13"},{"name":"In-class 8","cat":"c26opt-ic","score":"","max":100,"date":"2026-10-23","note":"marked missing, no score","id":"g26opt-14"},{"name":"Quiz 4","cat":"c26opt-qz","score":100,"max":100,"date":"2026-10-25","id":"g26opt-15"},{"name":"In-Class 9","cat":"c26opt-ic","score":100,"max":100,"date":"2026-10-30","id":"g26opt-16"},{"name":"Assignment 4","cat":"c26opt-as","score":"","max":100,"date":"2026-11-05","id":"g26opt-17"},{"name":"Assignment 5","cat":"c26opt-as","score":"","max":100,"date":"","id":"g26opt-18"},{"name":"Term Project","cat":"c26opt-proj","score":"","max":100,"date":"","id":"g26opt-19"}]}];
function seedGradesF26(){
  try{if(typeof isLocked==='function'&&isLocked())return;if(!db||!Array.isArray(db.entries))return;
    const S=db.settings.seeds=db.settings.seeds||{};if(S.gradesF26b)return;
    /* a meeting is never a course: drop any grades that landed on one (v1 matched "Senior design team meeting") */
    for(const c of of('class'))if(/meeting/i.test(c.title||'')){c.noGrades=true;if(G()[c.id])delete G()[c.id]}
    const cls=of('class').filter(c=>!c.noGrades&&!c.sample);let n=0;
    for(const C of GRADES_F26){const re=new RegExp(C.re,'i');let c=cls.find(x=>re.test(x.title||''))||find('cls26-'+C.k);
      if(!c){c={id:'cls26-'+C.k,type:'class',title:C.title,days:[],created:Date.now()};db.entries.push(c)}
      const old=G()[c.id];if(old&&Array.isArray(old.items)&&old.items.length&&!S.gradesF26){(db.gradesBackup=db.gradesBackup||{})[c.id]=old}
      G()[c.id]={credits:(old&&old.credits)||3,target:'A',scale:C.scale||undefined,cats:C.cats.map(x=>({...x})),items:C.items.map(x=>({...x}))};n++}
    S.gradesF26=S.gradesF26||Date.now();S.gradesF26b=Date.now();save();if(typeof DATA_VER!=='undefined')DATA_VER++}catch(e){console.warn('grades seed',e)}}
{const _rG=render;let tried=false;render=function(){const r=_rG.apply(this,arguments);if(!tried&&db&&Array.isArray(db.entries)&&!(typeof isLocked==='function'&&isLocked())){tried=true;seedGradesF26()}return r}}
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="gr26">
.gi-h{display:flex;justify-content:space-between;align-items:center;margin:14px 2px 6px;font:700 11px var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.gi-h span{font-family:var(--ui);letter-spacing:0;opacity:.8}
.gitem.up .gsc{color:#C4BBFF}.gitem.wait{opacity:.62}.gitem.zero .gsc{color:var(--late)}
.gcard .gnext{display:block;margin-top:6px;font-size:12px;color:var(--muted)}.gcard .gnext b{color:var(--ink2)}
</style>`);

/* ===================== Nov 2: Recomp — the cut from 199 to 180–185 lb, losing fat while building muscle back =====================
   First sub-tab of Health. Everything is read from what the app already has: weigh-ins, MacroFactor (via Apple Health → your
   server), Fitbit burn + steps, the Life food log and workouts. New data: db.settings.journey (targets) and db.jwaist (waist). */
const JRN=()=>{const s=db.settings;if(!s.journey||typeof s.journey!=='object')s.journey={};const j=s.journey;
  const D={start:'2026-11-02',startW:199,lo:180,hi:185,protein:180,steps:10000,gymDays:4,remind:true,kcal:''};
  for(const k in D)if(j[k]===undefined)j[k]=D[k];return j};
const jKcal=()=>num(JRN().kcal)||num(db.settings.kcal)||2200;
const jGoal=()=>(num(JRN().lo)+num(JRN().hi))/2;
const jWaist=()=>(db.jwaist=Array.isArray(db.jwaist)?db.jwaist:[]);
const wkStart=s=>{const d=new Date(s+'T00:00');d.setDate(d.getDate()-((d.getDay()+6)%7));return iso(d)};

/* one day, from every source: MacroFactor totals (Apple Health) win over the Life food log so nothing is counted twice */
function jDay(d){
  const h=(typeof hday==='function'&&hday(d))||{},foods=of('food').filter(e=>e.date===d),own=foods.filter(e=>e.src!=='mf');
  const mf=num(h.kcal)||0,ownK=sumKcal(own),eaten=mf>0?mf:(ownK||sumKcal(foods));
  const prot=num(h.protein)>0?num(h.protein):sumProt(own.length?own:foods);
  const burn=num(h.burnKcal)||0,steps=num(h.steps)||0,gym=of('workout').filter(e=>e.date===d);
  const ws=of('weight').filter(e=>e.date===d).map(e=>num(e.value)).filter(v=>v>0);
  return{d,eaten,src:mf>0?'MacroFactor':eaten?'Life log':'',prot,burn,def:burn&&eaten?burn-eaten:null,steps,gym,w:ws.length?ws[ws.length-1]:null}}

/* trend from the start of the cut only, seeded at the start weight (so an older, lower trend can't fake progress) */
function jTrend(){const J=JRN(),pts=[{date:J.start,v:num(J.startW),t:num(J.startW)}];
  const daily=dailyWeights(weights().filter(e=>e.date>=J.start));let t=num(J.startW),prev=new Date(J.start+'T00:00').getTime();
  for(const e of daily){const d=new Date(e.date+'T00:00').getTime(),dd=Math.max(1,Math.round((d-prev)/864e5));t=e.date===J.start?e.value:t+(1-Math.pow(.9,dd))*(e.value-t);prev=d;
    if(e.date===J.start){pts[0]={date:e.date,v:e.value,t:e.value}}else pts.push({date:e.date,v:e.value,t})}
  return pts}
function jRate(tr){const p=tr.filter(x=>x.date>=addDays(-21)).map(x=>({x:new Date(x.date+'T00:00').getTime()/864e5,y:x.t}));
  if(p.length<3||p[p.length-1].x-p[0].x<6)return null;const n=p.length,mx=p.reduce((s,q)=>s+q.x,0)/n,my=p.reduce((s,q)=>s+q.y,0)/n,sxx=p.reduce((s,q)=>s+(q.x-mx)**2,0);
  return sxx?p.reduce((s,q)=>s+(q.x-mx)*(q.y-my),0)/sxx*7:null}

/* gym: sessions this week, and how many weeks in a row hit the target (this week counts once it's hit) */
function jGym(){const J=JRN(),wo=of('workout').filter(e=>e.date&&dayDiff(e.date)<=0),by={};
  for(const e of wo){const k=wkStart(e.date);(by[k]=by[k]||new Set()).add(e.date)}
  const thisW=wkStart(today()),cnt=k=>(by[k]?by[k].size:0),now=cnt(thisW);let streak=now>=J.gymDays?1:0;
  for(let i=1;i<60;i++){const k=wkStart(addDays(-7*i));if(cnt(k)>=J.gymDays)streak++;else break}
  let dayStreak=0;for(let i=0;i<120;i++){const d=addDays(-i);if(wo.some(e=>e.date===d))dayStreak++;else if(i===0)continue;else break}
  return{now,streak,dayStreak,total:wo.filter(e=>e.date>=J.start).length}}

/* pixel log: one square per day, coloured by how well that day went on the chosen metric */
const JMET=[['all','All goals'],['kcal','Calories'],['def','Deficit'],['prot','Protein'],['steps','Steps'],['gym','Gym']];
let JM=(()=>{try{return localStorage.getItem('lifeJMet')||'all'}catch(e){return'all'}})(),JRG=(()=>{try{return+(localStorage.getItem('lifeJRange'))||5}catch(e){return 5}})();
function jScore(x,m){const J=JRN(),T=jKcal();
  const kc=x.eaten?(Math.abs(x.eaten-T)<=150?4:x.eaten<T?(x.eaten>T-500?3:2):(x.eaten<=T+300?2:1)):0;
  const pr=x.prot?(x.prot>=J.protein?4:x.prot>=J.protein*.85?3:x.prot>=J.protein*.7?2:1):0;
  const st=x.steps?(x.steps>=J.steps?4:x.steps>=J.steps*.75?3:x.steps>=J.steps*.5?2:1):0;
  const df=x.def==null?0:x.def>=500?4:x.def>=250?3:x.def>=0?2:1,gy=x.gym.length?4:0;
  if(m==='kcal')return kc;if(m==='prot')return pr;if(m==='steps')return st;if(m==='def')return df;if(m==='gym')return gy;
  const hits=[kc>=3,pr>=3,st>=3,gy>0||df>=3].filter(Boolean).length,any=x.eaten||x.prot||x.steps||x.gym.length;return any?Math.max(1,hits):0}
function jPixel(){
  const weeks=JRG,d0=new Date(wkStart(today())+'T00:00');d0.setDate(d0.getDate()-(weeks-1)*7);
  const days=[];for(let i=0;i<weeks*7;i++){const d=new Date(d0);d.setDate(d0.getDate()+i);days.push(iso(d))}
  const cell=s=>{if(dayDiff(s)>0)return`<button class="fut" aria-hidden="true" tabindex="-1"></button>`;const x=jDay(s),v=jScore(x,JM);
    return`<button class="${v?'l'+v:''}${s===today()?' now':''}${s===JRN().start?' st':''}" data-jd="${s}" aria-label="${esc(fmtLong(s))}"></button>`};
  let grid;
  if(weeks<=6){const hd=['M','T','W','T','F','S','S'].map(x=>`<span class="cap">${x}</span>`).join('');
    grid=`<div class="jhm" style="--rows:${weeks}">${hd}${days.map(cell).join('')}</div>`}
  else{let cells='',lastM=-1;for(let w=0;w<weeks;w++){const dd=new Date(days[w*7]+'T00:00'),m=dd.getMonth();cells+=`<span class="mo">${m!==lastM?dd.toLocaleDateString(undefined,{month:'short'}):''}</span>`;lastM=m;for(let k=0;k<7;k++)cells+=cell(days[w*7+k])}
    grid=`<div class="hm" style="grid-template-columns:repeat(${weeks},minmax(0,1fr))">${cells}</div>`}
  const hit=days.filter(s=>dayDiff(s)<=0&&jScore(jDay(s),JM)>=3).length,past=days.filter(s=>dayDiff(s)<=0).length;
  const lg={all:'goals hit',kcal:'on target',def:'deficit',prot:'protein',steps:'steps',gym:'gym days'}[JM];
  return section('The <em>log</em>',`<div class="heat card-s jheat">
    <div class="jm-chips">${JMET.map(([k,l])=>`<button class="chip${k===JM?' on':''}" data-jmet="${k}">${l}</button>`).join('')}</div>
    <div class="heat-top"><span class="cap num">${hit}/${past} days · ${lg}</span><div class="seg2" style="width:196px">${[[1,'W'],[5,'M'],[13,'3M'],[26,'6M']].map(([n,l])=>`<button data-jrg="${n}" aria-pressed="${JRG===n}">${l}</button>`).join('')}</div></div>
    ${grid}
    <div class="legend"><span class="cap">Missed</span><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i><span class="cap">Nailed</span></div></div>`)}

function jDaySheet(s){const x=jDay(s),J=JRN(),T=jKcal(),tr=jTrend().find(p=>p.date===s);
  const row=(k,v,sub)=>`<div class="jd-r"><span>${k}</span><b class="num">${v}</b>${sub?`<small>${sub}</small>`:''}</div>`;
  openSheet(`${sheetHead(`${esc(wdOf(s))} <em>${esc(fmtDate(s))}</em>`)}<div class="card-s jd">
    ${row('Eaten',x.eaten?fmtN(Math.round(x.eaten))+' kcal':'—',x.src?`${esc(x.src)} · target ${fmtN(T)}`:'')}
    ${row('Burned',x.burn?fmtN(x.burn)+' kcal':'—',x.burn?'Fitbit':'')}
    ${row(x.def!=null&&x.def<0?'Surplus':'Deficit',x.def==null?'—':`${fmtN(Math.abs(Math.round(x.def)))} kcal`,x.def==null?'needs MacroFactor + Fitbit for the day':x.def>=0?`ate less than you burned · ≈${(x.def/3500).toFixed(2)} lb fat`:'ate more than you burned')}
    ${row('Protein',x.prot?Math.round(x.prot)+' g':'—',`goal ${J.protein} g`)}
    ${row('Steps',x.steps?fmtN(x.steps):'—',`goal ${fmtN(J.steps)}`)}
    ${row('Gym',x.gym.length?esc(x.gym.map(g=>g.title||'Workout').join(', ')):'Rest','')}
    ${row('Weight',x.w?x.w.toFixed(1)+' lb':'—',tr?`trend ${tr.t.toFixed(1)}`:'')}</div>`)}

/* ---- the screen ---- */
function journeyView(){
  const J=JRN(),T=jKcal(),tr=jTrend(),last=tr[tr.length-1],cur=last.t,lost=num(J.startW)-cur,goal=jGoal(),toGo=Math.max(0,cur-num(J.hi)),rate=jRate(tr);
  const pct=Math.max(0,Math.min(1,(num(J.startW)-cur)/(num(J.startW)-goal)));
  const wks=Math.max(1,Math.round((Date.now()-new Date(J.start+'T00:00').getTime())/(7*864e5)));
  const lastW=tr.length>1?tr[tr.length-1]:null;
  let h=chipsSub('health')+heroBanner(`Road to <em>${num(J.lo)}–${num(J.hi)}</em>`,cur.toFixed(1),
    `lb trend · ${lost>=.05?`<b>${lost.toFixed(1)} lb</b> down since ${esc(fmtDate(J.start))}`:`started at <b>${num(J.startW)}</b> on ${esc(fmtDate(J.start))}`}`,
    [['To go',toGo>0?toGo.toFixed(1):'in range'],['Rate / wk',rate==null?'—':`${rate>0?'+':'−'}${Math.abs(rate).toFixed(1)}`],['Week',wks]],'#FF9A6B',
    `<div class="hero-actions"><button class="pill light" data-add="weight">${ic('weight')}Weigh in</button><button class="pill glassy" id="jGymBtn">${ic('workout')}Log gym</button><button class="pill glassy" id="jSet">${ic('gear')}Targets</button></div>`);

  /* progress bar: start → goal zone */
  const span=num(J.startW)-num(J.lo)+2,xp=v=>Math.max(0,Math.min(100,(num(J.startW)-v)/span*100));
  const eta=rate&&rate<-.1&&toGo>0?addDays(Math.ceil(toGo/Math.abs(rate)*7)):null;
  const pr=num(J.startW)*.01,pace=rate==null?'Weigh in most mornings — the pace shows after about a week.':rate>=0?'Trend isn’t moving down yet. Check calories are logged every day.':Math.abs(rate)>pr*1.05?`Losing ${Math.abs(rate).toFixed(1)} lb/wk — faster than ~1% of bodyweight a week, which risks muscle. Eat ~150 kcal more and keep protein high.`:Math.abs(rate)<pr*.45?`Losing ${Math.abs(rate).toFixed(1)} lb/wk — slower than ~0.5% a week. Trim ~150 kcal or add steps.`:`Losing ${Math.abs(rate).toFixed(1)} lb/wk — inside the 0.5–1% a week range that keeps muscle.`;
  h+=section('Progress',`<div class="card-s jprog"><div class="jbar"><i style="width:${(pct*100).toFixed(1)}%"></i><em style="left:${xp(num(J.hi))}%;right:${100-xp(num(J.lo))}%"></em><b style="left:${xp(cur)}%"></b></div>
    <div class="jax"><span>${num(J.startW)}</span><span>goal ${num(J.lo)}–${num(J.hi)}</span></div>
    <p class="jmsg">${pace}${eta?` At this pace you reach ${num(J.hi)} around <b>${esc(fmtLong(eta))}</b>.`:''}</p></div>`);

  /* today */
  const x=jDay(today()),g=jGym(),hT=(typeof hday==='function'&&hday(today()))||{};
  h+=section('Today',`<div class="tiles jtiles">
    <div class="tile card-s">${ring(x.eaten/T,'food')}<div><b class="num">${x.eaten?fmtN(Math.round(x.eaten)):'—'}<small>/${fmtN(T)}</small></b><div class="cap">Eaten${x.src==='MacroFactor'?' · MF':''}</div></div></div>
    <div class="tile card-s">${ring(x.burn?Math.min(1,x.burn/3000):0,'activity')}<div><b class="num">${x.burn?fmtN(x.burn):'—'}</b><div class="cap">Burned</div></div></div>
    <div class="tile card-s">${ring(x.def!=null?Math.max(0,Math.min(1,x.def/750)):0,'weight')}<div><b class="num">${x.def==null?'—':fmtN(Math.abs(Math.round(x.def)))}</b><div class="cap">${x.def!=null&&x.def<0?'Surplus':'Deficit'}</div></div></div>
    <div class="tile card-s">${ring(x.prot/J.protein,'food')}<div><b class="num">${x.prot?Math.round(x.prot):'—'}<small>/${J.protein}g</small></b><div class="cap">Protein</div></div></div>
    <div class="tile card-s">${ring(x.steps/J.steps,'workout')}<div><b class="num">${x.steps?fmtN(x.steps):'—'}</b><div class="cap">Steps</div></div></div>
    <div class="tile card-s">${ring(g.now/J.gymDays,'workout')}<div><b class="num">${g.now}<small>/${J.gymDays}</small></b><div class="cap">Gym · week</div></div></div>
  </div>${!x.src||x.src!=='MacroFactor'?`<p class="small jnote">${num(hT.kcal)?'':'MacroFactor calories show up here once the Apple Health shortcut has run today (Settings → Connections → Fitbit &amp; Apple Health).'}</p>`:''}`);

  /* streaks */
  h+=section('Streaks',`<div class="card-s jstreak">
    <div><b class="num">${g.streak}</b><span>week${g.streak===1?'':'s'} at ${J.gymDays}+ gym days</span></div>
    <div><b class="num">${g.dayStreak}</b><span>day${g.dayStreak===1?'':'s'} trained in a row</span></div>
    <div><b class="num">${g.total}</b><span>sessions since ${esc(fmtDate(J.start))}</span></div></div>`);

  h+=jPixel();
  h+=jGymCard();

  /* weekly check-in */
  const wkRows=[];for(let i=0;i<6;i++){const ws=wkStart(addDays(-7*i));if(ws<wkStart(J.start))break;const ds=[...Array(7)].map((_,k)=>{const d=new Date(ws+'T00:00');d.setDate(d.getDate()+k);return iso(d)}).filter(d=>dayDiff(d)<=0);
    const xs=ds.map(jDay),av=f=>{const v=xs.map(f).filter(n=>n);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
    const tw=[...tr].reverse().find(p=>p.date<=ds[ds.length-1]&&p.date>=ws);
    wkRows.push({ws,w:tw?tw.t:null,k:av(z=>z.eaten),p:av(z=>z.prot),s:av(z=>z.steps),def:av(z=>z.def),gym:new Set(xs.filter(z=>z.gym.length).map(z=>z.d)).size})}
  h+=section('Weekly <em>check-in</em>',`<div class="card-s jweeks"><div class="jw-h"><span>Week of</span><span>Trend</span><span>Kcal</span><span>Prot</span><span>Steps</span><span>Gym</span></div>
    ${wkRows.map(r=>`<div class="jw-r"><span>${esc(fmtDate(r.ws))}</span><b class="num">${r.w?r.w.toFixed(1):'—'}</b><span class="num">${r.k?fmtN(Math.round(r.k)):'—'}</span><span class="num">${r.p?Math.round(r.p):'—'}</span><span class="num">${r.s?(r.s/1000).toFixed(1)+'k':'—'}</span><span class="num">${r.gym}</span></div>`).join('')}
    <p class="small" style="margin:8px 0 0;opacity:.75">Daily averages for days with data. Trend = smoothed weight at the end of the week.</p></div>`);

  /* waist: the recomp check (weight alone can't tell fat from muscle) */
  const W=jWaist().slice().sort((a,b)=>a.date.localeCompare(b.date)),w0=W[0],wl=W[W.length-1];
  h+=section('Waist',`<div class="card-s jwaist"><div class="jw-top"><div><b class="num">${wl?num(wl.in).toFixed(1):'—'}<small> in</small></b><span>${wl?`${esc(fmtDate(wl.date))}${w0&&w0!==wl?` · ${(num(wl.in)-num(w0.in)>0?'+':'−')}${Math.abs(num(wl.in)-num(w0.in)).toFixed(1)} since ${esc(fmtDate(w0.date))}`:''}`:'Measure at the navel, relaxed, once a week'}</span></div>
    <form id="jWaistF" class="jw-in"><input name="in" type="number" inputmode="decimal" step="0.1" placeholder="inches" aria-label="Waist in inches"><button class="secondary" type="submit">Log</button></form></div>
    <p class="small" style="margin:8px 0 0;opacity:.75">Weight down + waist down = fat loss. Weight flat + waist down = recomp working (fat out, muscle in).</p></div>`);
  return h}

function jGymCard(){
  const today_=of('workout').filter(e=>e.date===today());
  const G=[['Chest','chest'],['Back','back'],['Shoulders','shoulders'],['Arms','arms'],['Legs','legs'],['Core','core'],['Cardio','cardio']];
  return section('What did you <em>hit</em>?',`<div class="card-s jgym">${today_.length?`<p class="small" style="margin:0 0 10px">Today: <b>${esc(today_.map(w=>w.title||'Workout').join(', '))}</b></p>`:''}
    <div class="jg-chips">${G.map(([l,k])=>`<button class="chip" data-jg="${l}" aria-pressed="false">${l}</button>`).join('')}</div>
    <div class="jg-row"><label class="jg-min"><input id="jgMin" type="number" inputmode="numeric" value="60" aria-label="Minutes"><span>min</span></label><button class="primary" id="jgSave" disabled>Log session</button><button class="secondary" data-add="workout">Full logger</button></div></div>`)}

function jSettings(){const J=JRN();
  openSheet(`${sheetHead('Recomp <em>targets</em>')}<div class="qa" style="grid-template-columns:1fr 1fr">
    ${[['start','Start date','date',J.start],['startW','Start weight (lb)','number',J.startW],['lo','Goal low (lb)','number',J.lo],['hi','Goal high (lb)','number',J.hi],['kcal','Calories / day','number',J.kcal||jKcal()],['protein','Protein (g)','number',J.protein],['steps','Steps / day','number',J.steps],['gymDays','Gym days / week','number',J.gymDays]]
      .map(([k,l,t,v])=>`<label class="fld"><span>${l}</span><input data-jset="${k}" type="${t}" ${t==='number'?'inputmode="decimal" step="any"':''} value="${esc(v)}"></label>`).join('')}</div>
    ${trow('id="jRem"',!!J.remind,'Weigh-in reminder','8:00 AM each day until you’ve weighed in')}
    <p class="small">Match Calories to MacroFactor’s daily target so the log colours mean the same thing in both apps.</p>
    <div class="sh-actions"><button class="primary" id="jSave" style="flex:1">Save</button></div>`)}

/* weigh-in reminders: today's and tomorrow's 8 AM reminder exist while the setting is on; a weigh-in ticks them off */
function jReminders(){const J=JRN();if(isLocked())return;let ch=false;
  for(const d of[today(),addDays(1)]){const id='jw-'+d,ex=find(id),weighed=of('weight').some(e=>e.date===d);
    if(!J.remind||d<J.start){if(ex&&!ex.done){db.entries=db.entries.filter(e=>e.id!==id);ch=true}continue}
    if(!ex&&!weighed&&(d!==today()||new Date().getHours()<11)){db.entries.push({id,type:'reminder',title:'Weigh in (before eating)',due:d,time:'08:00',importance:'Normal',created:Date.now()});ch=true}
    else if(ex&&!ex.done&&weighed){ex.done=true;ch=true}}
  if(ch)save()}

/* one-time setup for this cut: today's 199 lb weigh-in, the goal weight, and MacroFactor calories feeding the food rings */
function jBoot(){if(isLocked()||!db||!Array.isArray(db.entries))return;const J=JRN(),S=db.settings.seeds=db.settings.seeds||{};
  if(!S.recomp1){S.recomp1=Date.now();
    if(!of('weight').some(e=>e.date===J.start&&!e.sample))db.entries.push({id:uid(),type:'weight',value:num(J.startW),date:J.start,created:Date.now()});
    if(db.settings.goalWeight===''||db.settings.goalWeight==null)db.settings.goalWeight=jGoal();
    state.sub.health='journey';save()}
  try{if(typeof SYNC!=='undefined'&&SYNC.mfImport===undefined){SYNC.mfImport=true;saveSync()}}catch(e){}
  jReminders()}

/* wiring */
if(!TABS.health.subs.some(s=>s[0]==='journey'))TABS.health.subs.unshift(['journey','Recomp']);
state.sub.health='journey';
HWORD['h-journey']='Recomp';HICON['h-journey']='journey';
if(!P.journey)P.journey='<path d="M12 3c1 3 4 4.5 4 8.5a4 4 0 0 1-8 0c0-1.6.7-2.8 1.6-3.8.2 1.6 1 2.6 2 2.8C11 8 11 5.5 12 3z"/><path d="M5 21h14"/>';
{const _vhJ=viewHealth;viewHealth=function(){if(state.sub.health==='journey'){HERO_T='h-journey';try{return journeyView()+sprig('health')}finally{HERO_T=''}}return _vhJ.apply(this,arguments)}}
{const _rJ=render;let booted=false;render=function(){if(!booted&&db&&Array.isArray(db.entries)&&!isLocked()){booted=true;try{jBoot()}catch(e){console.warn('recomp',e)}}return _rJ.apply(this,arguments)}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)try{jReminders()}catch(e){}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-jmet],[data-jrg],[data-jd],#jSet,#jSave,#jGymBtn,[data-jg],#jgSave');if(!b)return;
  e.preventDefault();e.stopImmediatePropagation();const d=b.dataset,keep=()=>{const y=SC.scrollTop;render(false);SC.scrollTop=y};
  if(d.jmet){JM=d.jmet;try{localStorage.setItem('lifeJMet',JM)}catch(x){}keep();return}
  if(d.jrg){JRG=+d.jrg;try{localStorage.setItem('lifeJRange',String(JRG))}catch(x){}keep();return}
  if(d.jd){jDaySheet(d.jd);return}
  if(b.id==='jSet'){jSettings();return}
  if(b.id==='jSave'){const J=JRN();$$('[data-jset]').forEach(i=>{const k=i.dataset.jset;J[k]=i.type==='number'?(i.value===''?'':num(i.value)):i.value});
    const r=$('#jRem');if(r)J.remind=r.getAttribute('aria-pressed')==='true';db.settings.goalWeight=jGoal();save();closeSheet();jReminders();keep();toast('Targets saved');return}
  if(b.id==='jGymBtn'){const s=$('.jgym');if(s)s.scrollIntoView({behavior:'smooth',block:'center'});return}
  if(d.jg){const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(on));b.classList.toggle('on',on);const sv=$('#jgSave');if(sv)sv.disabled=!$$('[data-jg][aria-pressed="true"]').length;return}
  if(b.id==='jgSave'){const gs=$$('[data-jg][aria-pressed="true"]').map(x=>x.dataset.jg);if(!gs.length)return;const m=num(($('#jgMin')||{}).value)||60;
    db.entries.push({id:uid(),type:'workout',title:gs.join(' + '),date:today(),minutes:m,created:Date.now()});save();tick();keep();
    const g=jGym();toast(`${gs.join(' + ')} logged · ${g.now}/${JRN().gymDays} this week`);return}
},true);
document.addEventListener('click',e=>{const t=e.target.closest('#jRem');if(!t)return;e.preventDefault();e.stopImmediatePropagation();t.setAttribute('aria-pressed',String(t.getAttribute('aria-pressed')!=='true'))},true);
document.addEventListener('submit',e=>{if(e.target.id!=='jWaistF')return;e.preventDefault();const v=num(new FormData(e.target).get('in'));if(!(v>15&&v<80)){toast('Enter inches, e.g. 36.5');return}
  const L=jWaist(),ex=L.find(x=>x.date===today());if(ex)ex.in=v;else L.push({id:uid(),date:today(),in:v});save();const y=SC.scrollTop;render(false);SC.scrollTop=y;toast(`Waist ${v.toFixed(1)} in`)});

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="jrcss">
.hero.h-journey{background:linear-gradient(158deg,#6A3A24 0%,#43261A 58%,#2C1A13 100%);--hc:#FFB58C}
.hero.h-journey .big{font:700 58px/1 var(--mono);letter-spacing:-.05em}
.k-journey{--c1:#FFB07A;--c2:#D9552E}
.jprog{padding:16px}
.jbar{position:relative;height:14px;border-radius:999px;background:color-mix(in srgb,var(--ink) 9%,var(--surface));overflow:visible}
.jbar>i{position:absolute;left:0;top:0;bottom:0;border-radius:999px;background:linear-gradient(90deg,#D9552E,#FFB07A)}
.jbar>em{position:absolute;top:-3px;bottom:-3px;border-radius:999px;background:rgb(134 207 160 / .28);box-shadow:inset 0 0 0 1.5px rgb(134 207 160 / .8)}
.jbar>b{position:absolute;top:-5px;width:4px;height:24px;margin-left:-2px;border-radius:2px;background:var(--ink);box-shadow:0 0 0 2px rgb(0 0 0 / .35)}
.jax{display:flex;justify-content:space-between;margin-top:8px;font:600 11px var(--mono);color:var(--muted);text-transform:uppercase}
.jmsg{margin:12px 0 0;font-size:14px;line-height:1.45}
.jtiles{grid-template-columns:repeat(3,minmax(0,1fr))!important}
.jnote{margin:8px 2px 0;opacity:.75}
.jstreak{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:14px}
.jstreak>div{display:flex;flex-direction:column;gap:3px;min-width:0}.jstreak b{font-size:30px;letter-spacing:-.03em}.jstreak span{font-size:12px;color:var(--muted);line-height:1.3}
.jm-chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 0 10px}.jm-chips::-webkit-scrollbar{display:none}.jm-chips .chip{height:34px;padding:0 12px;font-size:13px;flex:none}
.jhm{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}
.jhm .cap{text-align:center;font-size:10px}
.jhm button{aspect-ratio:1;border-radius:var(--r-xs);background:color-mix(in srgb,var(--ink) 9%,var(--surface));padding:0}
.jhm button.fut{background:transparent;pointer-events:none;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ink) 8%,transparent)}
.jhm button.now,.jheat .hm button.now{box-shadow:0 0 0 1.5px var(--ink)}
.jhm button.st,.jheat .hm button.st{outline:2px dashed #FFB07A;outline-offset:1px}
.jheat .jhm button.l1,.jheat .hm button.l1,.jheat .legend .l1{background:#5A2A20}
.jheat .jhm button.l2,.jheat .hm button.l2,.jheat .legend .l2{background:#9A4A2A}
.jheat .jhm button.l3,.jheat .hm button.l3,.jheat .legend .l3{background:#D9773F}
.jheat .jhm button.l4,.jheat .hm button.l4,.jheat .legend .l4{background:#FFB07A}
.jd{padding:6px 14px}.jd-r{display:grid;grid-template-columns:90px 1fr;align-items:baseline;padding:10px 0;border-bottom:1px solid var(--line);gap:2px 10px}.jd-r:last-child{border:0}
.jd-r>span{color:var(--muted);font-size:13px}.jd-r b{font-size:16px}.jd-r small{grid-column:2;color:var(--muted);font-size:12px}
.jgym{padding:14px}.jg-chips{display:flex;flex-wrap:wrap;gap:8px}.jg-chips .chip{height:38px;padding:0 14px}
.jg-chips .chip[aria-pressed="true"]{background:var(--accent);color:var(--accent-ink);border-color:transparent}
.jg-row{display:grid;grid-template-columns:92px 1fr 1fr;gap:8px;margin-top:12px;align-items:center}
.jg-min{display:flex;align-items:center;gap:6px;height:44px;padding:0 12px;border-radius:var(--r-s);border:1px solid var(--line);background:var(--bg)}
.jg-min input{width:100%;border:0!important;background:none!important;box-shadow:none!important;padding:0!important;height:auto!important;font:700 16px var(--ui)}.jg-min span{color:var(--muted);font-size:13px}
.jg-row .primary:disabled{opacity:.45}
.jweeks{padding:12px 14px}.jw-h,.jw-r{display:grid;grid-template-columns:1.2fr 1fr 1fr .8fr .9fr .6fr;gap:6px;align-items:baseline}
.jw-h{font:700 10px var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--muted);padding-bottom:6px;border-bottom:1px solid var(--line)}
.jw-r{padding:9px 0;border-bottom:1px solid var(--line);font-size:13.5px}.jw-r:last-of-type{border:0}.jw-r>span:first-child{color:var(--ink2)}
.jwaist{padding:14px}.jw-top{display:flex;justify-content:space-between;align-items:center;gap:12px}.jw-top>div{display:flex;flex-direction:column;gap:2px;min-width:0}
.jw-top b{font-size:28px}.jw-top b small{font-size:13px;color:var(--muted)}.jw-top span{font-size:12.5px;color:var(--muted)}
.jw-in{display:flex;gap:6px;flex:none}.jw-in input{width:88px}
</style>`);

/* ===================== Nov 3: premium pass =====================
   One surface system (deep, cool graphite cards; nested tiles one clear step lighter), reminders as their own cards,
   deadlines as countdown tickets, masonry on wide screens (no holes), collapsible Today sections, no flicker on habit taps,
   and nudges through the day (meals, protein, gym, steps, sitting). */
const DK=(sel,css)=>`:root[data-theme="dark"] ${sel}{${css}}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) ${sel}{${css}}}`;
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="prem">
/* ---- tokens: cooler, deeper dark theme ---- */
${DK('','--surface:#181818;--surface2:#252525;--line:#313131;--muted:#A3A3A3;--ink2:#D9D9D9;--card-shadow:inset 0 1px 0 rgb(255 255 255 / .05);--pf1:#1B1B1B;--pf2:#171717;--pin:#262626;--pin2:#2A2A2A;--pedge:rgb(255 255 255 / .10);--pedge2:rgb(255 255 255 / .14)')}
/* ---- cards ---- */
${DK('#view .card-s,#view .habit,#view .tile,#view .stat,#view .hstat,#view .gcard','background:linear-gradient(180deg,var(--pf1),var(--pf2))!important;border:1px solid var(--pedge)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .045)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important')}
${DK('#view .card-s :is(.card-s,.habit,.tile,.stat,.hstat,.tchip,.kb-card,.cd-i,.dl,.caf-b,.jd-r)','background:linear-gradient(180deg,var(--pin2),var(--pin))!important;border:1px solid var(--pedge2)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .06)!important')}
${DK('#view .sec .sec-h h2 em','text-shadow:none')}
/* the old grey steps are gone: every Today card uses the same deep surface */
#view .sec[data-shade]{--shd:var(--pf2)}
/* habit + progress tiles: deep card, ring track darker, crisp label */
${DK('#view .habit .hring','background:radial-gradient(closest-side,#121212 79%,transparent 80% 100%),conic-gradient(var(--accent) var(--p),#333333 0)')}
${DK('#view .habit small,#view .tile .cap','color:#AAAAAA')}
/* ---- hero mini tiles (steps / sleep / due / spent): solid dark glass for contrast ---- */
.hero .ts-grid>button{background:rgb(0 0 0 / .45)!important;border:1px solid rgb(255 255 255 / .12)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .08)!important}
.hero .ts-grid>button b{color:#F6F3EC!important}
.hero .ts-grid>button small{filter:brightness(1.25) saturate(1.1);font-weight:700}
.hero .ts-leg>button{background:rgb(0 0 0 / .32)!important;border:1px solid rgb(255 255 255 / .10)!important;border-radius:var(--r-m)!important;padding:8px 10px 9px!important;overflow:hidden}
.hero .ts-leg>button .tb{border-radius:3px;overflow:hidden}

/* ---- reminders: each its own card; badge · title + meta · check ---- */

ul.rml>li.row.rmd{position:relative;display:grid;grid-template-columns:42px minmax(0,1fr) auto;align-items:center;gap:12px;padding:12px 12px 12px 12px!important;border-radius:var(--r-l);min-height:0;
  background:linear-gradient(180deg,var(--pf1,var(--surface)),var(--pf2,var(--surface)))!important;border:1px solid var(--pedge,var(--line))!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .045)!important;overflow:hidden}

li.row.rmd::after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(90% 160% at 0% 50%,color-mix(in srgb,var(--imp) 16%,transparent),transparent 55%);opacity:0}

.rm-b{position:relative;z-index:1;width:42px;height:42px;border-radius:var(--r-m);display:grid;place-items:center;color:var(--imp);background:var(--surface2);box-shadow:inset 0 0 0 1px rgb(255 255 255 / .08)}
.rm-b svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}
.lv-Urgent .rm-b{box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--imp) 70%,transparent)}
li.rmd .rowbtn{position:relative;z-index:1;display:flex!important;flex-direction:column;align-items:flex-start;gap:5px;min-width:0;padding:0!important;text-align:left}
li.rmd .rt{font-size:15.5px;line-height:1.25;font-weight:700;white-space:normal!important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;max-width:100%}
.rm-m{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;font:600 12.5px var(--ui);color:var(--muted)}
.rm-m b{font:800 10.5px/1 var(--ui);letter-spacing:.09em;text-transform:uppercase;color:var(--imp)}
.rm-m .late{color:var(--late);font-weight:800}.rm-m .tdy{color:var(--soon);font-weight:700}
li.rmd .chk{position:relative;z-index:1;margin:0!important}

li.rmd.done{opacity:.6}
/* ---- deadlines: countdown tickets ---- */
.dls{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.dl{position:relative;display:flex;flex-direction:column;gap:6px;padding:13px 14px 14px;border-radius:var(--r-l);text-align:left;min-width:0;overflow:hidden;
  background:linear-gradient(180deg,var(--pf1,var(--surface)),var(--pf2,var(--surface)));border:1px solid var(--pedge,var(--line));box-shadow:inset 0 1px 0 rgb(255 255 255 / .045)}

.dl .cd-l{position:static!important;width:auto!important;height:auto!important;display:flex!important;align-items:baseline;gap:5px;color:var(--u);place-items:initial}
.dl .cd-l span{font:800 25px/1 var(--mono);letter-spacing:-.04em}.dl .cd-l small{font:700 14px/1 var(--mono);opacity:.75}
.dl-t{font-weight:700;font-size:14px;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:var(--ink)}
.dl-s{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dl-bar{display:block;height:3px;border-radius:3px;background:rgb(255 255 255 / .07);margin-top:4px;overflow:hidden}
.dl-bar>i{display:block;height:100%;border-radius:3px;background:var(--u)}
:root[data-theme="light"] .dl-bar{background:rgb(0 0 0 / .07)}
/* ---- motivation line on Today ---- */
.mot{display:flex;align-items:center;gap:12px;width:100%;margin:14px 0 0;padding:12px 14px;border-radius:var(--r-m);text-align:left;
  background:linear-gradient(180deg,var(--pf1,var(--surface)),var(--pf2,var(--surface)));border:1px solid var(--pedge,var(--line))}
.mot .mi{flex:none;width:34px;height:34px;border-radius:var(--r-s);display:grid;place-items:center;background:var(--surface2);color:var(--accent)}
.mot .mi svg.i{width:18px;height:18px}
.mot b{display:block;font-size:14.5px;line-height:1.3}.mot small{display:block;margin-top:2px;font-size:12.5px;color:var(--muted)}
/* ---- collapsible Today sections ---- */
html[data-ltab="today"] #view .sec-h h2{cursor:pointer}
html[data-ltab="today"] #view .sec-h h2::after{content:"";display:inline-block;width:7px;height:7px;margin:0 0 4px 10px;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(45deg);opacity:.55;transition:transform .25s}
#view .sec.col .sec-h h2::after{transform:rotate(-45deg);margin-bottom:1px}
#view .sec.col>:not(.sec-h){display:none!important}
#view .sec.col{margin-bottom:-4px}
/* ---- wide screens: masonry (rows of 4px; each card spans its own height, so columns pack with no holes) ---- */
html:not([data-lay="port"]) .pane.mas{grid-auto-rows:4px!important;row-gap:0!important;align-items:start}
html:not([data-lay="port"]) .pane.mas>.sec{margin-top:0!important;padding-top:20px}
/* ---- small fixes ---- */
.caf.cafE .small{margin:0 0 10px!important}
.dl .cd-l{display:block!important;text-align:left;white-space:nowrap}.dl .cd-l small{margin-left:5px}
/* nested corners follow the outer card (outer radius minus its padding) */
#view .card-s :is(.card-s,.habit,.tile,.stat,.hstat,.tchip,.kb-card,.caf-b,.cw-row,.rc-row){border-radius:var(--r-m)}
html:not([data-lay="port"]) .pane>.sprig{order:99}
/* wide hero: rings + bars on the left, the four stats as a 2×2 on the right */
html:not([data-lay="port"]) .tsum{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);column-gap:28px;align-items:center}
html:not([data-lay="port"]) .tsum>.ts-top,html:not([data-lay="port"]) .tsum>.ts-next,html:not([data-lay="port"]) .tsum>.hero-actions{grid-column:1/-1}
html:not([data-lay="port"]) .tsum>.ts-grid{grid-template-columns:repeat(2,minmax(0,1fr));margin-top:0}
html:not([data-lay="port"]) .tsum .hero-actions{max-width:640px}
/* long lists start short */
.cw.short .cw-row:nth-of-type(n+5){display:none}
.cw-more{display:block;width:100%;margin-top:6px;padding:10px 0 0;border-top:1px solid var(--pedge,var(--line));text-align:center;font:700 13px var(--ui);color:var(--muted)}
</style>`);
(document.body||document.head).insertAdjacentHTML('beforeend',`<style>${DK('#view .sec[data-shade] :is(.card-s,.habit,.stat,.ts-tile,.hstat,.tchip,.il-spark)','background:linear-gradient(180deg,var(--pf1),var(--pf2))!important;border:1px solid var(--pedge)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .045)!important')}${DK('#view .sec[data-shade] .card-s :is(.card-s,.habit,.stat,.ts-tile,.hstat,.tchip)','background:linear-gradient(180deg,var(--pin2),var(--pin))!important;border:1px solid var(--pedge2)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .06)!important')}</style>`);

/* ---- reminders ---- */
const RM_I={Urgent:'<path d="M5.5 3.2v6.2M5.5 12.6v.2M10.5 3.2v6.2M10.5 12.6v.2"/>',High:'<path d="M8 3.2v6.4M8 12.6v.2"/>',Normal:'<path d="M3.6 8.4l2.9 2.9 5.9-6.6"/>',Low:'<path d="M8 3.2v8.6M4.6 8.6L8 12l3.4-3.4"/>'};
{const _rowP=row;row=function(e){const h=_rowP(e);if(!e||e.type!=='reminder')return h;
  const k=IMP[e.importance]?e.importance:'Normal',chk=(h.match(/<button class="chk[\s\S]*?<\/button>/)||[''])[0],sub=subOf(e)||'',n=e.due?dayDiff(e.due):null;
  return`<li class="row rmd lv-${k}${e.done?' done':''}" style="--imp:${IMP[k]}"><span class="rm-b" aria-hidden="true"><svg viewBox="0 0 16 16">${RM_I[k]}</svg></span><button class="rowbtn" data-open="${esc(e.id)}"><span class="rt">${esc(titleOf(e))}</span><span class="rm-m"><b>${k}</b>${sub?`<span class="${!e.done&&n!=null&&n<0?'late':!e.done&&n===0?'tdy':''}">${esc(sub)}</span>`:''}</span></button>${chk}</li>`}}

/* ---- deadlines ---- */
countdownCard=function(projOnly){const D=deadlines(projOnly);if(!D.length)return'';const now=Date.now();
  return section('Deadlines',`<div class="dls">${D.map(x=>{const tot=x.due-x.start,left=x.due-now,p=Math.max(0,Math.min(1,1-left/tot)),col=left<864e5?'#FF7A55':left<3*864e5?'#F0B35C':'#86CFA0';
    return`<button class="dl" ${x.open?`data-open="${esc(x.open)}"`:''} data-cdue="${x.due}" data-cstart="${x.start}" style="--u:${col}"><b class="num cd-l">${leftHtml(left)}</b><span class="dl-t">${esc(x.title||'')}</span><span class="dl-s">${esc(x.sub||'')} · ${esc(relDue(iso(new Date(x.due))))}</span><i class="dl-bar"><i style="width:${(p*100).toFixed(1)}%"></i></i></button>`}).join('')}</div>`)};
setInterval(()=>{if(document.hidden)return;const now=Date.now();document.querySelectorAll('.dl[data-cdue]').forEach(b=>{const l=b.querySelector('.cd-l');if(l)l.innerHTML=leftHtml(+b.dataset.cdue-now)})},30000);

/* ---- habit taps update in place (the whole screen used to re-render, which flickered) ---- */
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-habit]');if(!b||!b.closest('#view'))return;
  e.preventDefault();e.stopImmediatePropagation();
  const h=habits().find(x=>x.id===b.dataset.habit);if(!h)return;const td=today(),L=hlog();L[td]=L[td]||{};const c=hCount(h,td);L[td][h.id]=c>=h.target?0:c+1;save();
  try{const tmp=document.createElement('div');tmp.innerHTML=habitSection();const nb=tmp.querySelector(`[data-habit="${CSS.escape(h.id)}"]`);
    if(nb){b.className=nb.className;b.setAttribute('aria-label',nb.getAttribute('aria-label'));const r=b.querySelector('.hring'),nr=nb.querySelector('.hring');if(r&&nr)r.style.setProperty('--p',nr.style.getPropertyValue('--p'));
      const s=b.querySelector('small'),ns=nb.querySelector('small');if(s&&ns){s.innerHTML=ns.innerHTML;try{deEmoji(s)}catch(x){}}}}catch(x){}
  try{for(const k in VIEWS)if(k!==state.tab)delete VIEWS[k]}catch(x){}
  if(L[td][h.id]>=h.target){tick();try{anim(b,{scale:[.9,1]},{spring:true,k:500,d:14})}catch(x){}const s=hStreak(h);if(s>1)toast(`${h.name} · ${s}-day streak`)}},true);

/* ---- progress tiles: right icons (footprints for steps, bed for sleep) and MacroFactor protein ---- */
{const _ht=healthTiles;healthTiles=function(){let h=_ht();const parts=h.split('<div class="tile card-s">');if(parts.length>=4){parts[1]=parts[1].replace(/<svg class="i"[\s\S]*?<\/svg>/,ic('steps'));parts[2]=parts[2].replace(/<svg class="i"[\s\S]*?<\/svg>/,ic('bed'));h=parts.join('<div class="tile card-s">')}return h}}
{const _tl=tiles;tiles=function(){let h=_tl();try{const x=jDay(today());if(x.src==='MacroFactor'&&x.prot){const g=db.settings;h=h.replace(/(<button class="tile card-s" data-goto="health:food">)[\s\S]*?(<\/button>)/,`$1${ring(x.prot/g.protein,'food')}<div><b class="num">${fmtN(Math.round(x.prot))}<small>g</small></b><div class="cap">Protein</div></div>$2`)}}catch(e){}return h}}

/* ---- caffeine with nothing logged: one line, not a paragraph ---- */
{const _cc=caffeineCard;caffeineCard=function(){let h=_cc();if(/Nothing in your system/.test(h))h=h.replace('class="card-s caf"','class="card-s caf cafE"').replace(/Nothing in your system\.[^<]*/,'Nothing in your system. Tap what you drink:');return h}}

/* ---- motivation line: the one thing that moves the cut forward right now ---- */
function motLine(){try{
  const J=JRN(),hr=new Date().getHours(),x=jDay(today()),g=jGym(),tr=jTrend(),cur=tr[tr.length-1].t,lost=num(J.startW)-cur,day=Math.max(1,dayDiff(J.start)*-1+1);
  const weighed=of('weight').some(e=>e.date===today()&&!e.sample),wd=(new Date().getDay()+6)%7,daysLeft=7-wd,needGym=Math.max(0,J.gymDays-g.now);
  const pick=[];
  if(!weighed&&hr<12)pick.push(['weight',`Day ${day} of the cut — weigh in before breakfast`,`Started at ${num(J.startW)} · goal ${J.lo}–${J.hi}`]);
  if(hr>=15&&x.prot<J.protein*.5)pick.push(['food',`Protein ${Math.round(x.prot)} of ${J.protein} g`,'Behind for this time of day']);
  if(needGym&&!x.gym.length&&hr>=12&&needGym>=daysLeft-1)pick.push(['workout',`${needGym} gym day${needGym>1?'s':''} left to hit ${J.gymDays} this week`,needGym>=daysLeft?'Today is a must':'Going today keeps the week safe']);
  if(hr>=17&&x.steps&&x.steps<J.steps*.6)pick.push(['steps',`${fmtN(x.steps)} steps — a 20-minute walk adds about 2,000`,`Goal ${fmtN(J.steps)}`]);
  if(hr>=19&&x.eaten&&x.eaten<jKcal()-900)pick.push(['food',`${fmtN(Math.round(jKcal()-x.eaten))} kcal left — eat a real dinner`,'Too big a deficit costs muscle']);
  if(x.prot>=J.protein)pick.push(['check','Protein goal hit','Muscle protected for today']);
  if(!pick.length)pick.push(['activity',lost>=.3?`Down ${lost.toFixed(1)} lb since ${fmtDate(J.start)}`:`Day ${day} of the cut`,g.streak?`${g.streak}-week gym streak · keep it going`:`${g.now}/${J.gymDays} gym days this week`]);
  const [i,t,s]=pick[0];return`<button class="mot" data-goto="health:journey"><span class="mi">${ic(i)}</span><span><b>${esc(t)}</b><small>${esc(s)}</small></span></button>`}catch(e){return''}}
{const _vtM=viewToday;viewToday=function(){let h=_vtM();const m=motLine();if(m){const i=h.indexOf('</section>',h.indexOf('<section class="hero'));if(i>0)h=h.slice(0,i+10)+m+h.slice(i+10)}return h}}

/* ---- collapsible Today sections (tap a heading) ---- */
let TCOLS=(()=>{try{return new Set(JSON.parse(localStorage.getItem('lifeCollapsed')||'[]'))}catch(e){return new Set()}})();
const secKey=s=>{const h=s.querySelector('.sec-h h2');return h?h.textContent.trim().toLowerCase():''};
function applyCols(){if(state.tab!=='today')return;document.querySelectorAll('#view .sec').forEach(s=>s.classList.toggle('col',TCOLS.has(secKey(s))))}
document.addEventListener('click',e=>{const h=e.target.closest('#view .sec-h h2');if(!h||state.tab!=='today'||e.target.closest('button,a'))return;
  const s=h.closest('.sec'),k=secKey(s);if(!k)return;TCOLS.has(k)?TCOLS.delete(k):TCOLS.add(k);try{localStorage.setItem('lifeCollapsed',JSON.stringify([...TCOLS]))}catch(x){}
  s.classList.toggle('col',TCOLS.has(k));masonry()});

/* ---- masonry for wide screens ---- */
let masT=0;const masRO=typeof ResizeObserver==='function'?new ResizeObserver(()=>{cancelAnimationFrame(masT);masT=requestAnimationFrame(masonry)}):null;
function masonry(){
  const wide=document.documentElement.dataset.lay!=='port';
  document.querySelectorAll('#view .pane').forEach(p=>{
    if(!wide){if(p.classList.contains('mas')){p.classList.remove('mas');[...p.children].forEach(c=>c.style.gridRowEnd='')}return}
    if(getComputedStyle(p).display!=='grid')return;p.classList.add('mas');
    for(const c of p.children){if(c.offsetParent===null&&getComputedStyle(c).display==='none'){c.style.gridRowEnd='';continue}
      const cs=getComputedStyle(c),hgt=c.getBoundingClientRect().height+parseFloat(cs.marginTop||0)+parseFloat(cs.marginBottom||0);
      c.style.gridRowEnd=`span ${Math.max(1,Math.ceil(hgt/4))}`;if(masRO&&!c.__mo){c.__mo=1;masRO.observe(c)}}})}
{const _rP=render;render=function(){const r=_rP.apply(this,arguments);document.documentElement.dataset.ltab=state.tab;try{applyCols()}catch(e){}requestAnimationFrame(masonry);setTimeout(masonry,400);return r}}
addEventListener('resize',()=>{cancelAnimationFrame(masT);masT=requestAnimationFrame(masonry)});
try{document.fonts&&document.fonts.ready.then(()=>masonry())}catch(e){}

/* ---- nudges through the day (pushed by your server; MacroFactor/Fitbit checks happen there at send time) ---- */
{const _bs=buildSchedule;buildSchedule=function(){const out=_bs();try{
  const n=NS();if(!n.nudges||typeof JRN!=='function')return out;
  const J=JRN(),now=Date.now(),add=(id,dt,title,body,cond,url)=>{const t=dt.getTime();if(t>now-6e4&&t<now+2*864e5)out.push({id,at:dt.toISOString(),title,body,url:url||APP_URL+'#today',tag:id,...(cond?{cond}:{})})};
  for(let i=0;i<2;i++){const d=addDays(i);if(d<J.start)continue;const x=jDay(d),wd=(new Date(d+'T12:00').getDay()+6)%7;
    const busy=m=>dayItems(d).some(e=>{const cl=e.type==='class'||e.type==='ext';const s=toMin(cl?e.start:e.time);if(s==null)return false;let en=cl?toMin(e.end):s+60;if(en==null||en<=s)en=s+60;return m>=s-5&&m<=en})
    /* meals: skipped on the server if MacroFactor (via Apple Health) already shows enough */
    if(x.eaten<150)add(`nu:bf:${d}`,atMin(d,10*60+30),'Breakfast logged?','Log it in MacroFactor — protein early makes 180 g easy.',{kcalBelow:150});
    if(x.eaten<600)add(`nu:ln:${d}`,atMin(d,14*60),'Lunch check','Nothing much logged yet. Log lunch so the day’s numbers stay honest.',{kcalBelow:600});
    if(x.eaten<1400)add(`nu:dn:${d}`,atMin(d,20*60+15),'Close the day','Log dinner in MacroFactor. A logged day is a day that counts.',{kcalBelow:1400});
    if(x.prot<J.protein*.65)add(`nu:pr:${d}`,atMin(d,18*60+30),`Protein check · goal ${J.protein} g`,'Under two-thirds of your goal so far.',{proteinBelow:Math.round(J.protein*.65)});
    if(x.steps<J.steps*.7)add(`nu:st:${d}`,atMin(d,19*60+30),'Steps are low today','A 20-minute walk adds about 2,000 steps and ~100 kcal.',{stepsBelow:Math.round(J.steps*.7)});
    /* gym: only when this week's target is in danger */
    if(!x.gym.length){const g=jGym(),need=Math.max(0,J.gymDays-(i===0?g.now:g.now)),left=7-wd;if(need&&need>=left-1)add(`nu:gy:${d}`,atMin(d,16*60+45),need>=left?'Gym today — no slack left':'Gym today keeps the week on track',`${need} session${need>1?'s':''} still needed for ${J.gymDays} this week.`)}
    /* sitting: weekdays 10:50-18:50, skipped during classes/meetings and on the server if you've moved */
    if(wd<5)for(let m=10*60+50;m<=18*60+50;m+=60){if(busy(m))continue;add(`nu:mv:${d}:${m}`,atMin(d,m),'Stand up for 3 minutes','You’ve been sitting about an hour. Walk, refill water, stretch.',{moveBelow:250})}
  }}catch(e){}return out.sort((a,b)=>a.at.localeCompare(b.at)).slice(0,300)}}

/* campus: first four places, the rest one tap away */
let CW_ALL=false;
{const _cw=crowdCard;crowdCard=function(){let h=_cw();if(CW_ALL)return h;return h.replace('class="card-s cw"','class="card-s cw short"').replace(/(<p class="small" style="margin:10px 0 0;opacity:\.7">)/,'<button class="cw-more" data-cwall>Show all 9 places</button>$1')}}
document.addEventListener('click',e=>{if(!e.target.closest('[data-cwall]'))return;e.preventDefault();e.stopImmediatePropagation();CW_ALL=true;const y=SC.scrollTop;render(false);SC.scrollTop=y},true);
/* insights with too little data: one line */
{const _vtI=viewToday;viewToday=function(){let h=_vtI();return h.replace(/Insights appear once there are about 10 days[^<]*/,'Insights unlock after about 10 days of synced sleep and logging.')}}


/* the end-of-intro halo burst over every card read as white flashes: off */
ixGlowAll=function(){};
/* coming back to Life within 30 minutes never replays the intro (iOS sometimes reloads the app in the background) */

document.addEventListener('visibilitychange',()=>{if(document.hidden)try{localStorage.setItem('lifeHiddenAt',String(Date.now()))}catch(e){}});
addEventListener('pagehide',()=>{try{localStorage.setItem('lifeHiddenAt',String(Date.now()))}catch(e){}});

/* reminder lists: decided in the HTML, not with :has() (iOS kept the old box after switching tabs) */
const rmlFix=h=>h.replace(/<ul class="list card-s">((?:(?!<\/ul>)[\s\S])*?)<\/ul>/g,(m,inner)=>{const lis=inner.match(/<li\b[^>]*>/g)||[];return lis.length&&lis.every(t=>/class="row rmd/.test(t))?`<ul class="list rml">${inner}</ul>`:m});
/* no eval here: the app's security policy blocks it (that's why the box kept coming back on the phone) */
{const f=viewToday;viewToday=function(){return rmlFix(f.apply(this,arguments))}}
{const f=viewMind;viewMind=function(){return rmlFix(f.apply(this,arguments))}}
{const f=viewPlan;viewPlan=function(){return rmlFix(f.apply(this,arguments))}}
{const f=viewWork;viewWork=function(){return rmlFix(f.apply(this,arguments))}}
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="rmfix2">
ul.list.rml{display:grid;gap:10px;margin:0;padding:0;list-style:none;background:none;border:0;box-shadow:none}
ul.rml>li.row.rmd{border-radius:var(--r-l)!important;margin:0!important}
ul.rml>li.row.rmd .rm-b{border-radius:var(--r-s)}
ul.list.card-s>li.row.rmd{display:grid;grid-template-columns:42px minmax(0,1fr) auto;align-items:center;gap:12px}
ul.list.card-s>li.row.rmd .rm-b{border-radius:var(--r-s)}
</style>`);
/* debug aid (off unless localStorage.lifeDbgRender=1): records who calls render and how long it takes */
try{if(localStorage.getItem('lifeDbgRender')==='1'){window.__rc=[];const _rD=render;render=function(){const t=performance.now(),r=_rD.apply(this,arguments);window.__rc.push([Math.round(t),Math.round(performance.now()-t),state.tab,(new Error().stack||'').split('\n').slice(2,6).map(s=>s.trim().replace(/^at /,'').replace(/\(.*?([a-z0-9]+\.js)[^:]*:(\d+):\d+\)/,'@$1:$2')).join(' < ')]);return r}}}catch(e){}
/* while the intro covers the screen, nothing underneath is painted (Home still lays out so the panes can land on it) */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="ixhide">html.ix-run #scroller,html.ix-run #bgcurve,html.ix-run #bgGlow,html.ix-run #flora,html.ix-run .top{visibility:hidden!important}</style>`);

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
.co-dd{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 0;border-radius:var(--r-s);background:var(--surface2);font-size:11px;color:var(--muted)}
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

/* ============================================================================
   SIGNAL — behaviour half. The look is skin.css (inlined in <head>).
   This file switches html[data-skin], adds the page headline, runs the dock,
   the tab change and the opening, and puts the Classic / Signal switch in
   Look & feel. With Classic selected every function here steps aside.
   ========================================================================== */
const SKIN_KEY='lifeSkin',SKIN='signal';
function skinOn(){return document.documentElement.dataset.skin===SKIN}
const sgPort=()=>document.documentElement.dataset.lay==='port';
function sgLight(){const r=document.documentElement;return r.dataset.theme==='light'||(!r.dataset.theme&&matchMedia('(prefers-color-scheme:light)').matches)}
function skinSet(v){
  const r=document.documentElement,on=v===SKIN,was=skinOn();
  if(on)r.dataset.skin=SKIN;else r.removeAttribute('data-skin');
  try{localStorage.setItem(SKIN_KEY,on?SKIN:'')}catch(e){}
  const m=document.querySelector('meta[name="theme-color"]');
  if(m){if(!m.dataset.orig)m.dataset.orig=m.content;m.content=on?(sgLight()?'#E8E7E2':'#151515'):m.dataset.orig}
  if(was!==on){try{for(const k in VIEWS)delete VIEWS[k]}catch(e){}}   /* pages are cached per interface */
}
{const _al=applyLook;applyLook=function(){const r=_al.apply(this,arguments);try{skinSet(db.settings.skin===SKIN?SKIN:'classic');
  /* Signal has one palette: the Classic accent and big-card colours stay saved for Classic, they are just not applied here */
  if(skinOn()){const st=document.documentElement.style;st.removeProperty('--accent');st.removeProperty('--sage');st.removeProperty('--sage-soft')}}catch(e){}return r}}
{const _lp=lookPanel;lookPanel=function(){let h=_lp.apply(this,arguments);const cur=db.settings.skin===SKIN?SKIN:'classic';
  const seg=`<div class="lookset"><span class="cap">Interface</span><div class="seg2"><button data-look="skin" data-val="classic" aria-pressed="${cur==='classic'}">Classic</button><button data-look="skin" data-val="${SKIN}" aria-pressed="${cur===SKIN}">Signal</button></div>
    <p class="hint" style="margin:8px 0 0">Signal is a second interface for the same app. Classic stays one tap away, and nothing you have saved changes.</p></div>`;
  h=h.replace('<p class="hint">Changes apply instantly behind this panel.</p>','<p class="hint">Changes apply instantly behind this panel.</p>'+seg);
  h=h.replace('<div class="lookset"><span class="cap">Big card colour</span>','<div class="lookset" id="lookHero"><span class="cap">Big card colour</span>');
  h=h.replace('<div class="lookset"><span class="cap">Accent colour</span>','<div class="lookset" id="lookAccent"><span class="cap">Accent colour</span>');
  return h}}
{const _sl=setLook;setLook=function(key,val){if(key==='skin'){db.settings.skin=val===SKIN?SKIN:'';save();applyLook();
    try{render(false)}catch(e){}setTimeout(()=>{try{moveInd(true)}catch(e){}},60);
    try{document.querySelectorAll('[data-look="skin"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.val===(val===SKIN?SKIN:'classic'))))}catch(e){}
    return}
  return _sl.apply(this,arguments)}}

/* ---------- the scene: every tab opens on a drawn landscape; the orange disc is its sun ----------
   Ridgelines are ridged noise sampled finely, so slopes curve and peaks vary like eroded rock
   instead of zig-zagging. Each layer is shaded lighter with distance and separated by haze. */
const SG_W=390,SG_H=220;
function sgRnd(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>((s=s*16807%2147483647)-1)/2147483646}
function sgRidge(seed,base,amp,sharp,freq){const r=sgRnd(seed),oct=[[1,1],[2.3,.42],[4.7,.13]],ph=oct.map(()=>r()*6.283),N=64;let d=`M0 ${SG_H} `;
  for(let i=0;i<=N;i++){const x=i/N;let n=0,tot=0;oct.forEach(([f,a],j)=>{const s=Math.sin(x*f*freq*6.283+ph[j]),rg=1-Math.abs(s),sm=(s+1)/2;n+=(sharp*Math.pow(rg,1.6)+(1-sharp)*sm)*a;tot+=a});
    d+=`L${(x*SG_W).toFixed(1)} ${(base-amp*n/tot).toFixed(1)} `}
  return d+`L${SG_W} ${SG_H}Z`}
const SG_TONE=[['#9a4630','#7a3230'],['#6a2a30','#4a1c28'],['#3c1722','#2a101a'],['#1f0c14','#150a10']];
function sgLayer(i,d,k){const id=`sgG${k}${i}`;return `<svg class="sgr r${i+1}" viewBox="0 0 ${SG_W} ${SG_H}" preserveAspectRatio="none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SG_TONE[i][0]}"/><stop offset="1" stop-color="${SG_TONE[i][1]}"/></linearGradient></defs><path fill="url(#${id})" d="${d}"/></svg>`}
function sgSky(){const h=new Date().getHours()+new Date().getMinutes()/60;
  /* how much of the horizon is lit: full at sunrise and sunset, a low ember through the night */
  const day=h>=6&&h<=20,t=day?(h-6)/14:0,g=day?.55+.45*Math.abs(Math.cos(Math.PI*t)):.3;
  return{h,day,t,g}}
function sgSun(k,W){const s=sgSky();
  if(k==='today'){const x=W*(.66+.16*(s.day?s.t:.5)),y=s.day?286-Math.sin(Math.PI*s.t)*16:290;return{x,y,d:120}}
  return{plan:{x:W*.78,y:158,d:76},work:{x:W*.7,y:196,d:150},health:{x:W*.8,y:170,d:104},mind:{x:W*.72,y:150,d:64}}[k]||{x:W*.75,y:180,d:110}}
/*            sharp  amp   freq   per layer, far to near */
const SG_LAND={today:[[.75,96,1.25],[.6,74,1.5],[.4,50,1.1],[.2,30,.9]],plan:[[.25,54,1.2],[.2,46,1.6],[.15,34,1.1],[.1,22,.9]],work:[[.7,112,1.35],[.6,84,1.6],[.4,54,1.2],[.2,30,.9]],health:[[0,60,1.1],[0,48,1.5],[0,36,1],[0,22,.8]]};
function sgScene(k){
  const W=Math.min(innerWidth,sgPort()?innerWidth:1200),s=sgSky(),sun=sgSun(k,W),g=s.g;
  const sky=`linear-gradient(180deg,#15111b 0%,#231422 ${(30-14*g).toFixed(0)}%,#4a1f2d ${(56-22*g).toFixed(0)}%,#8f3a2c ${(78-20*g).toFixed(0)}%,#d36a34 ${(94-14*g).toFixed(0)}%,#f0a258 ${(108-10*g).toFixed(0)}%)`;
  const r=sgRnd(71),stars=!s.day||k==='mind'?`<svg class="sgstars" viewBox="0 0 ${SG_W} ${SG_H}" preserveAspectRatio="xMidYMid slice">${[...Array(k==='mind'?26:10)].map(()=>`<circle cx="${(r()*SG_W).toFixed(1)}" cy="${(r()*(k==='mind'?120:46)).toFixed(1)}" r="${(r()*.8+.35).toFixed(2)}" opacity="${(r()*.6+.25).toFixed(2)}"/>`).join('')}</svg>`:'';
  let land;
  if(k==='mind')land=sgLayer(1,sgRidge(9,150,20,.1,1),k)+`<div class="sgwater"><i style="left:${(sun.x-34).toFixed(0)}px"></i></div>`;
  else{const L=SG_LAND[k]||SG_LAND.today,bases=[150,172,194,212],seed={today:11,plan:31,work:53,health:77}[k]||11;
    land=L.map((p,i)=>sgLayer(i,sgRidge(seed+i*17,bases[i],p[1],p[0],p[2]),k)+(i===1?'<div class="sghaze"></div>':'')).join('')}
  let head;
  if(k==='today'){const d=new Date();let due=0;try{due=db.entries.filter(e=>(e.type==='task'||e.type==='reminder')&&!e.done&&e.due&&dayDiff(e.due)<=0).length}catch(e){}
    head=`<header class="sgh"><span class="sgl"><i>${esc(d.toLocaleDateString('en-US',{weekday:'long'}))}</i></span><span class="sgl sg2"><i>${d.getDate()} ${esc(d.toLocaleDateString('en-US',{month:'long'}))}</i></span></header>`
      +(due?`<button class="sgpill" data-goto="mind:reminder"><b>${due}</b>due today</button>`:'')}
  else head=`<header class="sgh"><span class="sgl"><i>${esc(TABS[k].title)}</i></span></header>`;
  return `<div class="sgscene" data-k="${k}"><div class="sgsky" style="background:${sky}"></div>${stars}<i class="sgglow" style="--sx:${(sun.x-sun.d*1.6).toFixed(0)}px;--sv:${(sun.y-sun.d*1.6).toFixed(0)}px;width:${(sun.d*3.2).toFixed(0)}px;height:${(sun.d*3.2).toFixed(0)}px"></i><i class="sgsun" style="--sx:${(sun.x-sun.d/2).toFixed(0)}px;--sv:${(sun.y-sun.d/2).toFixed(0)}px;width:${sun.d}px;height:${sun.d}px"></i>${land}<div class="sghd">${head}</div></div><div class="sgcap"><i></i></div>`}

/* Today, rebuilt: the classic summary card is read once and laid out again as tiles. Every graphic has its own
   corner of its tile, so no number ever sits under one. */
const sgAttrs=el=>el?[...el.attributes].filter(a=>a.name!=='class'&&a.name!=='style').map(a=>`${a.name}="${esc(a.value)}"`).join(' '):'';
function sgBento(hero){
  const q=s=>hero.querySelector(s),qa=s=>[...hero.querySelectorAll(s)],tx=n=>n?n.textContent.trim():'';
  const ring=q('.ts-ring'),legs=qa('.ts-leg>button'),grid=qa('.ts-grid>button'),left=tx(qa('.ts-top .cap')[1]),verdict=tx(q('.ts-verdict')),next=q('.ts-pill'),acts=q('.hero-actions');
  if(!ring||legs.length<3||grid.length<2)return null;
  const leg=i=>{const b=legs[i],bar=b.querySelector('.tb i');return{a:sgAttrs(b),l:tx(b.querySelector('.tl')),v:tx(b.querySelector('.tv b')),g:tx(b.querySelector('.tv small')),p:Math.max(0,Math.min(100,parseFloat(bar&&bar.style.width)||0))}};
  const cal=leg(0),pro=leg(1),lm=left.match(/^([\d,.\-]+)\s*(.*)$/),C=2*Math.PI*30,rp=Math.max(0,Math.min(100,parseFloat(tx(ring.querySelector('.ts-c b')).replace(/,/g,''))||0));
  const cap=s=>s?s.charAt(0).toUpperCase()+s.slice(1):s;
  const small=b=>{const ico=b.querySelector('svg');return `<button class="sgt s" ${sgAttrs(b)}>${ico?`<span class="ic">${ico.outerHTML}</span>`:''}<span class="n">${esc(tx(b.querySelector('b')))}</span><span class="l">${esc(cap(tx(b.querySelector('small'))))}</span></button>`};
  /* the big tile: readiness when the watch has synced; otherwise what is due this week, with a bar per day */
  let big={a:sgAttrs(ring),l:cap(tx(ring.querySelector('.ts-c small'))||'today'),n:tx(ring.querySelector('.ts-c b')),v:verdict,g:`<svg class="sgring" viewBox="0 0 72 72"><circle cx="36" cy="36" r="30"/><circle class="a" cx="36" cy="36" r="30" stroke-dasharray="${(C*rp/100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 36 36)"/></svg>`};
  if(!/read/i.test(big.l)){
    try{const days=[...Array(7)].map((_,i)=>addDays(i)),per=days.map(()=>0);let next=null,total=0;
      for(const e of db.entries){if(e.done)continue;const d=(e.type==='task'||e.type==='reminder')?e.due:(e.type==='meeting'?e.date:null);if(!d)continue;
        const dd=dayDiff(d);if(dd<0){if(e.type!=='meeting'){per[0]++;total++;if(!next)next=e}continue}if(dd>6)continue;per[dd]++;total++;if(!next||dayDiff(next.due||next.date)>dd||dayDiff(next.due||next.date)<0&&false)next=next&&dayDiff(next.due||next.date)<=dd?next:e}
      const mx=Math.max(1,...per),lab=days.map(d=>new Date(d+'T12:00').toLocaleDateString('en-US',{weekday:'narrow'}));
      big={a:'data-goto="work:task"',l:'Due this week',n:String(total),v:next?next.title:'Nothing due',
        g:`<span class="sgwk">${per.map((c,i)=>`<span class="d${i?'':' on'}"><span class="bar" style="height:${c?Math.max(6,Math.round(c/mx*30)):3}px"></span><span class="lb">${lab[i]}</span></span>`).join('')}</span>`}}catch(e){big.l='Today'}}
  const el=document.createElement('div');el.className='sgbento';
  el.innerHTML=`<button class="sgt big${big.g.includes('sgwk')?' wk':''}" ${big.a}><span class="sgin"><span class="l">${esc(big.l)}</span>${big.g}
      <span class="n">${esc(big.n)}</span><span class="v">${esc(big.v)}</span></span></button>
    <button class="sgt kc" ${cal.a}><span class="l">${esc(lm?(/^kcal/i.test(lm[2])?lm[2].replace(/^kcal/i,'Calories'):cap(lm[2])):'Calories')}</span><span class="n">${esc(lm?lm[1]:cal.v)}</span><span class="sgbar"><i style="width:${cal.p.toFixed(0)}%"></i></span></button>
    ${small(grid[0])}${small(grid[1])}
    <button class="sgt pr" ${pro.a}><span class="l">${esc(pro.l)}</span><span class="n">${esc(pro.v)}<small>${esc(pro.g)}</small></span><span class="sgbar"><i style="width:${pro.p.toFixed(0)}%"></i></span></button>
    ${grid[2]?small(grid[2]):''}${grid[3]?small(grid[3]):''}
    ${next&&!/^\s*nothing/i.test(next.textContent)?`<div class="sgt nx">${next.innerHTML}</div>`:''}`;
  if(acts){acts.classList.add('sgacts');el.appendChild(acts)}
  return el}

{const _bp=buildPane;buildPane=function(k){const p=_bp.apply(this,arguments);
  try{if(skinOn()&&!p.querySelector(':scope>.sgscene')){
    p.insertAdjacentHTML('afterbegin',sgScene(k));
    if(k==='today'){const hero=p.querySelector(':scope>.hero.h-today');if(hero){const b=sgBento(hero);if(b){hero.before(b);hero.classList.add('sgoff')}}}}}catch(e){console.error(e)}
  return p}}
/* the + sheet, sorted: what belongs to this tab first, then everything else by area */
const SG_GROUPS=[['Health',['food','workout','weight','injury']],['Work',['task','meeting','project','job','expense']],['Notes',['reminder','note','idea','scrap','trip']],['School',['class']]];
{const _oa=openAdd;openAdd=function(){const r=_oa.apply(this,arguments);
  try{if(skinOn()){const g=document.querySelector('#sheetBody .typegrid');if(g&&!g.classList.contains('sgadd')){
    const btn=Object.fromEntries([...g.querySelectorAll('.tilt[data-add]')].map(b=>[b.dataset.add,b])),used=new Set();
    const wrap=document.createElement('div');wrap.className='typegrid sgadd';
    SG_GROUPS.forEach(([name,keys])=>{const have=keys.filter(k=>btn[k]);if(!have.length)return;const sec=document.createElement('div');sec.className='sgag';sec.innerHTML=`<div class="sgah">${name}</div><div class="sgar"></div>`;have.forEach(k=>{sec.lastChild.appendChild(btn[k]);used.add(k)});wrap.appendChild(sec)});
    const rest=Object.keys(btn).filter(k=>!used.has(k));if(rest.length){const sec=document.createElement('div');sec.className='sgag';sec.innerHTML=`<div class="sgah">More</div><div class="sgar"></div>`;rest.forEach(k=>sec.lastChild.appendChild(btn[k]));wrap.appendChild(sec)}
    g.replaceWith(wrap);const h=document.querySelector('#sheetBody .sh-h h3');if(h)h.textContent='Add'}}}catch(e){console.error(e)}
  return r}}
/* The scene's parallax is a CSS scroll timeline (runs on the compositor, no script per frame).
   Script only flips one class when the sheet reaches the bar, and fades the headline where timelines are missing. */
const SG_TL=(()=>{try{return CSS.supports('animation-timeline: scroll()')}catch(e){return false}})();
{let raf=0,over=null;const on=()=>{if(raf||!skinOn())return;raf=requestAnimationFrame(()=>{raf=0;const s=document.querySelector('#view .sgscene'),t=document.getElementById('top');if(!s||!t)return;
    const y=SC.scrollTop,o=y>s.offsetHeight-t.offsetHeight-40;if(o!==over){over=o;document.documentElement.classList.toggle('sg-over',o)}
    if(!SG_TL){const h=s.querySelector('.sghd');if(h)h.style.opacity=Math.max(0,1-y/46).toFixed(2)}})};
  try{SC.addEventListener('scroll',on,{passive:true})}catch(e){}
  window.sgOver=()=>{over=null;on()}}

/* ---------- changing tabs: the same sun travels to its place in the next scene, the land rises, the page comes up ---------- */
let SG_SUN=null;
function sgRoll(root,delay){if(noMotion())return;
  root.querySelectorAll('.sgh .sgl>i').forEach((n,i)=>{try{n.animate([{transform:'translateY(105%)'},{transform:'none'}],{duration:620,delay:(delay||0)+i*70,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'})}catch(e){}})}
function sgArrive(v,from,delay,light){if(noMotion())return;const A=(n,k,o)=>{try{return n&&n.animate(k,o)}catch(e){return null}},OUT='cubic-bezier(.2,.8,.2,1)',d0=delay||0;
  const sun=v.querySelector('.sgsun');
  if(sun&&from){const r=sun.getBoundingClientRect();if(r.width){const dx=from.left+from.width/2-(r.left+r.width/2),dy=from.top+from.height/2-(r.top+r.height/2),sc=from.width/r.width;
    [sun,v.querySelector('.sgglow')].forEach(n=>A(n,[{translate:`${dx}px ${dy}px`,scale:String(sc)},{translate:'0 0',scale:'1'}],{duration:760,delay:d0,easing:'cubic-bezier(.5,0,.15,1)',fill:'backwards'}))}}

  sgRoll(v,d0+90);
  const rest=[...v.children].filter(n=>!n.matches('.sgscene')&&n.getBoundingClientRect().top<innerHeight).slice(0,light?3:4);
  rest.forEach((n,i)=>A(n,[{opacity:0,transform:'translateY(54px)'},{opacity:1,transform:'none'}],{duration:620,delay:d0+110+i*45,easing:OUT,fill:'backwards'}));
  v.querySelectorAll('.sgring .a').forEach(c=>{const da=c.getAttribute('stroke-dasharray');A(c,[{strokeDasharray:'0 200'},{strokeDasharray:da}],{duration:900,delay:d0+320,easing:OUT,fill:'backwards'})});
  v.querySelectorAll('.sgbar i').forEach(b=>A(b,[{transform:'scaleX(0)'},{transform:'none'}],{duration:700,delay:d0+360,easing:OUT,fill:'backwards'}))}
{const _r=render;render=function(){if(skinOn()){try{const s=document.querySelector('#view .sgsun');SG_SUN=s?s.getBoundingClientRect():null}catch(e){SG_SUN=null}}
  const r=_r.apply(this,arguments);
  if(skinOn()){try{const t=document.getElementById('top'),s=document.querySelector('#view .sgscene');if(t&&s)s.style.setProperty('--tb',t.offsetHeight+'px');sgOver()}catch(e){}}
  return r}}
{const _pi=playIn;playIn=function(first,dir){
  if(!skinOn()||noMotion()||first||dir===undefined)return _pi.apply(this,arguments);
  const v=document.querySelector('#view .pane');if(!v)return;
  v.getAnimations?.().forEach(a=>a.cancel());sgArrive(v,SG_SUN,0)}}

/* ---------- the opening ----------
   An orange disc lands, floods the screen, carries the date across it, then pulls back
   into the + button it will be for the rest of the session. */
function sgRun(preview){
  if(document.getElementById('ix3')||document.getElementById('sgx'))return;
  const R=document.documentElement,W=innerWidth,H=innerHeight,OUT='cubic-bezier(.2,.8,.2,1)',IO='cubic-bezier(.7,0,.2,1)';
  const A=(n,k,o)=>{try{return n&&n.animate(k,o)}catch(e){return null}};
  let g1='';try{const hi=document.getElementById('hi');g1=hi?hi.textContent.replace(/\s+/g,' ').replace(/,\s*/,', ').trim():''}catch(e){}
  const el=document.createElement('div');el.id='sgx';el.setAttribute('aria-hidden','true');
  el.innerHTML=`<div class="cv"></div><div class="ds"></div><div class="tx"><div class="gr">${esc(g1)}</div><header class="sgh">${(document.querySelector('#view .sgh')||{innerHTML:''}).innerHTML}</header></div>`;
  document.body.appendChild(el);{const b0=document.getElementById('boot0');if(b0)b0.remove()}
  R.classList.remove('ix-on','ix-run');window.__ixLive=true;
  try{splashBg.style.display='none';splash.style.display='none'}catch(e){}
  if(!preview){SC.style.opacity='1';SC.style.transition='none'}
  const q=s=>el.querySelector(s),cv=q('.cv'),ds=q('.ds'),tx=q('.tx'),gr=q('.gr'),lines=[...el.querySelectorAll('.sgl>i')];
  /* line the words up with where Home keeps them, so the handover is a change of colour, not of place */
  const home=document.querySelector('#view .sgh'),hr=home&&home.getBoundingClientRect(),hi=document.getElementById('hi'),gh=hi&&hi.getBoundingClientRect();
  const onHome=hr&&hr.top>40&&hr.top<H*.5;
  tx.style.left=(onHome?hr.left:16)+'px';tx.style.right='auto';tx.style.width=(onHome?hr.width:W-32)+'px';tx.style.top=(onHome?hr.top:118)+'px';
  gr.style.cssText+=`position:absolute;left:0;bottom:calc(100% + 14px);white-space:nowrap`;
  const realSun=document.querySelector('#view .sgsun'),fab=realSun||document.getElementById('fab'),fr=fab&&fab.getBoundingClientRect(),fx=fr&&fr.width?fr.left+fr.width/2:W-50,fy=fr&&fr.width?fr.top+fr.height/2:H-60,fs0=(fr&&fr.width?fr.width:60);
  const D=Math.ceil(Math.hypot(W,H)+60),cx=W/2,cy=H/2,cover=1,S0=61/D;ds.style.cssText+=`width:${D}px;height:${D}px;margin:${-D/2}px 0 0 ${-D/2}px`;
  const at=(x,y,s)=>`translate(${x}px,${y}px) scale(${s})`;
  const T1=380,T2=940,T3=1780,T4=2480;   /* landed · flooded · starts to pull back · gone */
  const run=()=>{
    A(ds,[{transform:at(cx,cy,0)},{transform:at(cx,cy,S0)}],{duration:T1-80,delay:80,easing:'cubic-bezier(.3,1.5,.5,1)',fill:'both'});
    A(ds,[{transform:at(cx,cy,S0)},{transform:at(cx,cy,cover)}],{duration:T2-T1,delay:T1,easing:IO,fill:'forwards'});
    A(gr,[{opacity:0},{opacity:1}],{duration:300,delay:T2-140,fill:'both'});
    lines.forEach((n,i)=>A(n,[{transform:'translateY(105%)'},{transform:'none'}],{duration:620,delay:T2-180+i*80,easing:OUT,fill:'both'}));
    /* once the screen is orange, Home can sit underneath, ready */
    setTimeout(()=>{if(el.isConnected)cv.style.visibility='hidden'},T2+20);
    setTimeout(()=>{if(!el.isConnected)return;
      lines.forEach((n,i)=>A(n,[{transform:'none'},{transform:'translateY(-105%)'}],{duration:340,delay:i*50,easing:'cubic-bezier(.6,0,.8,.2)',fill:'forwards'}));
      A(gr,[{opacity:1},{opacity:0}],{duration:200,fill:'forwards'});
      A(ds,[{transform:at(cx,cy,cover)},{transform:at(fx,fy,fs0/D)}],{duration:T4-T3,easing:IO,fill:'forwards'});
      try{const pane=document.querySelector('#view .pane');if(pane)sgArrive(pane,null,240,true);
        
      }catch(e){}},T3);
    setTimeout(done,T4);
  };
  const done=()=>{if(!el.isConnected||window.__ixHold)return;el.remove();R.classList.remove('ix-run');window.__ixLive=false;
    if(fab&&!realSun)A(fab,[{transform:'scale(1)'},{transform:'scale(1.14)'},{transform:'scale(1)'}],{duration:420,easing:'cubic-bezier(.3,1.4,.5,1)'});
    if(window.__ixPend){window.__ixPend=false;setTimeout(()=>render(false),60)}
    const h=document.getElementById('hi');if(h){h.style.transition='';h.style.opacity='';h.style.visibility=''}
    if(!preview){SC.style.transition='';setTimeout(endSplash,200)}};
  /* let the first heavy frame (Home + overlay) paint, then start everything on one clock */
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(el.isConnected)run()}));
  setTimeout(()=>{if(el.isConnected)done()},T4+2200);
}
{const _rs=runSplash;runSplash=function(){if(skinOn()&&!noMotion())return sgRun(false);return _rs.apply(this,arguments)}}
/* "Play it now" in Look & feel: ours answers first (window, capture) and only when Signal is on */
window.addEventListener('click',e=>{if(!skinOn())return;const b=e.target.closest&&e.target.closest('[data-introplay]');if(!b)return;
  e.preventDefault();e.stopImmediatePropagation();closeSheet();setTimeout(()=>{SC.scrollTop=0;sgRun(true)},380)},true);

/* Settings: one grouped list, each row with the icon that says what it is */
const SG_SET={profile:'person',goals:'target',home:'grid',sched:'cal',look:'sparkle',conn:'link',security:'lock',backup:'cloud',data:'layers',about:'heart'};
{const _os=openSettings;openSettings=function(){const r=_os.apply(this,arguments);
  try{if(skinOn())document.querySelectorAll('#sheetBody .navrow[data-panel]').forEach(b=>{const k=SG_SET[b.dataset.panel],i=b.querySelector('.ico');if(k&&i&&P[k])i.innerHTML=ic(k)})}catch(e){}
  return r}}

/* ===================== Nov 30: the + sheet, urgency colours, caffeine + sleep, own icons =====================
   2. The + sheet: what you add most (and most recently) comes first, right where the thumb rests; the rest is grouped
      and colour-coded by area.
   3. Reminders: four levels with one colour scale (cool = can wait, warm = act). Urgent is the loudest thing on screen.
   4. Caffeine: a searchable drink list (coffee shops, energy drinks, tea, soda), your own half-life, and a graph that
      marks when caffeine drops below the sleep line, a suggested bedtime and when you'll likely fall asleep.
   5. Own icons everywhere emojis or check/exclamation glyphs used to be. */

/* ---------------------------------------------------------------- icons */
Object.assign(P,{
  cup:'<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8.5 3.5c-.6.9.6 1.6 0 2.5M12 3.5c-.6.9.6 1.6 0 2.5"/>',
  espresso:'<path d="M6 11h9v2.5a4.5 4.5 0 0 1-9 0z"/><path d="M15 12h1.3a1.8 1.8 0 0 1 0 3.6h-1.7"/><path d="M4 20.5h13"/><path d="M9 5.5c-.5.8.5 1.4 0 2.2M12 5.5c-.5.8.5 1.4 0 2.2"/>',
  iced:'<path d="M6.5 8h11l-1.4 12.2a1 1 0 0 1-1 .8H8.9a1 1 0 0 1-1-.8z"/><path d="M5.5 8h13"/><path d="M13.5 8l2-5.5h2"/><rect x="9" y="11" width="2.6" height="2.6" rx=".6"/><rect x="12.2" y="13.8" width="2.6" height="2.6" rx=".6"/>',
  can:'<path d="M7.5 5.5h9v14a1.5 1.5 0 0 1-1.5 1.5h-6a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M8.5 3h7l1 2.5h-9z"/><path d="M12.6 9l-2.2 3.6h3.2l-2.2 3.6"/>',
  bottle:'<path d="M10 2.5h4v3.2l1.8 2.6c.3.5.5 1.1.5 1.7v9.5a1.5 1.5 0 0 1-1.5 1.5H9.2a1.5 1.5 0 0 1-1.5-1.5V10c0-.6.2-1.2.5-1.7L10 5.7z"/><path d="M7.7 12.5h8.6M7.7 16.5h8.6"/>',
  tea:'<path d="M5 8.5h11V14a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M10.5 8.5V4"/><rect x="9" y="11.2" width="3" height="3.2" rx=".5"/>',
  matcha:'<path d="M3.5 12h17a8.5 7 0 0 1-17 0z"/><path d="M9 21h6"/><path d="M12 12V4M10 11.5l1-6M14 11.5l-1-6"/>',
  capsule:'<path d="M8.4 19.4a3.9 3.9 0 0 1-5.5-5.5l6.6-6.6a3.9 3.9 0 0 1 5.5 5.5z"/><path d="M6.2 10.6l5.5 5.5"/><path d="M17.5 4.5l2 2M20 3l1 1"/>',
  shot:'<path d="M9.5 3h5v2.5l1.5 2V20a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V7.5l1.5-2z"/><path d="M12.5 10l-1.8 3h2.6l-1.8 3"/>',
  choc:'<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M5 9.2h14M5 14.8h14M12 3.5v17"/>',
  scoop:'<path d="M3.5 13.5a5.5 5.5 0 0 0 11 0z"/><path d="M14.5 13.5l6-6"/><path d="M6 10.6c1.2-2 4.3-2 5.5 0"/>',
  hdot:'<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/>',
  ok2:'<circle cx="12" cy="12" r="7.5" stroke="#5FBF8A"/><circle cx="12" cy="12" r="3" fill="#5FBF8A" stroke="none"/>',
  warn2:'<path d="M12 3.8l8.2 8.2-8.2 8.2L3.8 12z" stroke="#E8A33D"/><path d="M8.6 12h6.8" stroke="#E8A33D"/>',
  moon:'<path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"/>',
  drop2:'<path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5z"/>',
  chev:'<path d="M7 10l5 5 5-5"/>',
  grid2:'<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2"/>'
});
Object.assign(EMO,{'⚠️':'warn2','⚠':'warn2','✅':'ok2','🔴':'hdot','🗓️':'cal','🗓':'cal','☕':'cup','🧊':'iced','🍵':'matcha','⚡':'can','🫖':'tea','💡':'idea','🔗':'link','📥':'scrap','🔔':'reminder','☑️':'task','☑':'task','⚖️':'weight','⚖':'weight','🍽️':'food','🖼':'image'});
/* the regex was built from the old map: rebuild it so the new keys convert too */
try{EMO_RE.compile(Object.keys(EMO).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g')}catch(e){}

/* ---------------------------------------------------------------- 3. reminder levels */
const LV=['Low','Normal','High','Urgent'];
const LV_C={Urgent:'#FF4D3D',High:'#F2A33A',Normal:'',Low:'#8C9BB4'};
const LV_U={Low:1,Normal:0,High:2,Urgent:3},U_LV=['Normal','Low','High','Urgent'];
function lvOf(e){if(!e)return'Normal';if(LV_U[e.importance]!=null)return e.importance;return U_LV[+e.urg||0]||'Normal'}
function lvSet(e,l){e.importance=l;const u=LV_U[l];if(u)e.urg=u;else delete e.urg;e.updated=Date.now()}
const lvBars=l=>{const n=l==='Urgent'?3:l==='High'?2:l==='Low'?1:0;return`<span class="lvb lv${n}" aria-hidden="true"><i></i><i></i><i></i></span>`};
/* old data: a swipe-set urg with no importance, or the other way round, is brought into line once */
function lvSync(){let ch=false;for(const e of db.entries){if(e.type!=='reminder'&&e.type!=='task')continue;
  if(e.type==='reminder'&&LV_U[e.importance]!=null){const u=LV_U[e.importance];if((+e.urg||0)!==u){if(u)e.urg=u;else delete e.urg;ch=true}}
  else if(e.type==='reminder'&&+e.urg&&!e.importance){e.importance=U_LV[+e.urg];ch=true}}
  if(ch)save()}
setTimeout(()=>{try{lvSync()}catch(e){}},1200);
{const _row30=row;row=function(e){
  if(!e||(e.type!=='reminder'&&!(e.type==='task'&&+e.urg)))return _row30.apply(this,arguments);
  const h=_row30.apply(this,arguments),l=lvOf(e),chk=(h.match(/<button class="chk[\s\S]*?<\/button>/)||[''])[0],sub=subOf(e)||'',n=e.due?dayDiff(e.due):null;
  if(e.type==='task')return h.replace(/<li([^>]*?) class="row([^"]*)"/,`<li$1 class="row$2 lvr lv-${l}"`).replace(/(<span class="rt">[\s\S]*?<\/span>)/,`$1${e.done?'':`<span class="lvt">${lvBars(l)}${l}</span>`}`);
  return`<li data-sid="${esc(e.id)}" class="row rmd lvr lv-${l}${e.done?' done':''}"><span class="rm-b" aria-hidden="true">${l==='Normal'?ic('reminder'):lvBars(l)}</span><button class="rowbtn" data-open="${esc(e.id)}"><span class="rt">${esc(titleOf(e))}</span><span class="rm-m">${l!=='Normal'&&!e.done?`<b class="lvt">${l}</b>`:''}${sub?`<span class="${!e.done&&n!=null&&n<0?'late':!e.done&&n===0?'tdy':''}">${esc(sub)}</span>`:''}</span></button>${chk}</li>`}}
/* swipe right on a reminder or task: the four levels, in their colours */
swEnsureL=function(r){let s=r.querySelector(':scope>.swl');if(s)return s;const e=find(r.dataset.sid||'');if(!e||!(e.type==='reminder'||e.type==='task')||e.done)return null;
  const cur=lvOf(e);s=document.createElement('div');s.className='swl';
  s.innerHTML=LV.map(l=>`<button type="button" class="sw-${l}${cur===l?' on':''}" data-lvl="${l}" aria-label="${l}">${l==='Normal'?ic('reminder'):lvBars(l)}<span>${l}</span></button>`).join('');
  r.appendChild(s);r.style.setProperty('--swl','272px');r.dataset.swlw=272;return s};
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-lvl]');if(!b)return;ev.stopImmediatePropagation();ev.preventDefault();
  if(b.closest('.lvpick')){const w=b.closest('.lvpick');w.querySelector('input').value=b.dataset.lvl;w.querySelectorAll('[data-lvl]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));w.dataset.v=b.dataset.lvl;return}
  const r=b.closest('li.row'),x=r&&find(r.dataset.sid);if(!x)return;const l=b.dataset.lvl;lvSet(x,l);try{swClose(r)}catch(e){}save();
  toast(l==='Urgent'?'Urgent: you’ll be reminded through the day until it’s done':l==='High'?'High: reminded every 3 hours until done':`Set to ${l}`);setTimeout(()=>render(false),380)},true);
/* the form: Importance is four coloured buttons instead of a drop-down */
{const _of30=openForm;openForm=function(type){const r=_of30.apply(this,arguments);
  try{if(type==='reminder'){const inp=document.querySelector('#sheetBody input[name="importance"]');const sel=inp&&inp.closest('.sel');if(sel){const v=LV_U[inp.value]!=null?inp.value:'Normal';
    const w=document.createElement('div');w.className='lvpick';w.dataset.v=v;w.innerHTML=`<input type="hidden" name="importance" value="${esc(v)}">${['Low','Normal','High','Urgent'].map(l=>`<button type="button" data-lvl="${l}" class="sw-${l}" aria-pressed="${l===v}">${l==='Normal'?ic('reminder'):lvBars(l)}<span>${l}</span></button>`).join('')}`;
    sel.replaceWith(w)}}}catch(e){console.error(e)}
  return r}}
/* saving a reminder keeps the nagging level (urg) in step with the importance picked in the form */
{const _sv30=save;save=function(){try{for(const e of db.entries){if(e.type==='reminder'&&LV_U[e.importance]!=null){const u=LV_U[e.importance];if((+e.urg||0)!==u){if(u)e.urg=u;else delete e.urg}}}}catch(x){}return _sv30.apply(this,arguments)}}

/* ---------------------------------------------------------------- 2. the + sheet */
const AREAS=[
  ['Health','#5FBF8A',['food','caffeine','workout','weight','injury']],
  ['Work','#5B8DEF',['task','meeting','project','job']],
  ['School','#9A7BEA',['class','grades','cards']],
  ['Money & travel','#E8A33D',['expense','trip']],
  ['Notes','#E07A93',['reminder','note','idea','scrap']]];
const AREA_OF={};AREAS.forEach(([n,c,ks])=>ks.forEach(k=>AREA_OF[k]=[n,c]));
const ADD_X={caffeine:['Caffeine','cup'],grades:['Grade','grades'],cards:['Flashcard','cards']};
const addLabel=k=>ADD_X[k]?ADD_X[k][0]:TYPES[k]?TYPES[k].label.replace('Job application','Job'):k;
const addIcon=k=>ADD_X[k]?ADD_X[k][1]:k;
const addOk=k=>ADD_X[k]?(k!=='grades'||typeof openClassGrades==='function')&&(k!=='cards'||typeof openCardForm==='function'):!!TYPES[k];
const useLog=()=>{try{return JSON.parse(localStorage.getItem('lifeAddUse')||'{}')}catch(e){return{}}};
function useNote(k){try{const u=useLog();(u[k]=u[k]||[]).push(Date.now());u[k]=u[k].slice(-40);localStorage.setItem('lifeAddUse',JSON.stringify(u))}catch(e){}}
/* frecency: every add counts, recent ones count more (half-life 10 days) */
function addRank(){const now=Date.now(),H=10*864e5,s={};const bump=(k,t)=>{if(!t||!AREA_OF[k])return;const a=now-t;if(a<0||a>90*864e5)return;s[k]=(s[k]||0)+Math.pow(.5,a/H)};
  for(const e of db.entries)bump(e.type,e.created);
  try{for(const c of (db.caf||[]))bump('caffeine',c.at)}catch(e){}
  const u=useLog();for(const k in u)for(const t of u[k])bump(k,t);
  return s}
function addTile(k,big){const[,c]=AREA_OF[k]||['','#888'];
  return`<button class="${big?'ad-big':'ad-pill'}" ${ADD_X[k]?`data-addx="${k}"`:`data-add="${k}"`} style="--ac:${c}"><span class="ad-i">${ic(addIcon(k))}</span><span class="ad-l">${esc(addLabel(k))}</span></button>`}
{const _oa30=openAdd;openAdd=function(){
  const t=TABS[state.tab],k=t.subs?state.sub[state.tab]:null;
  if(k&&(TYPES[k]||k==='workout'||k==='grades'||k==='cards'||k==='expense'))return _oa30.apply(this,arguments);
  const sc=addRank(),all=AREAS.flatMap(a=>a[2]).filter(addOk);
  let top=all.filter(x=>sc[x]>0).sort((a,b)=>sc[b]-sc[a]).slice(0,6);
  for(const x of (t.add||[]).concat(['food','task','reminder','caffeine','weight','note']))if(top.length<6&&!top.includes(x)&&addOk(x))top.push(x);
  openSheet(`${sheetHead('Add')}
    <div class="ad-cap">Most used</div><div class="ad-top">${top.map(x=>addTile(x,true)).join('')}</div>
    <div class="ad-q"></div>
    ${AREAS.map(([n,c,ks])=>{const r=ks.filter(addOk);return r.length?`<div class="ad-g" style="--ac:${c}"><div class="ad-h"><i></i>${esc(n)}</div><div class="ad-row">${r.map(x=>addTile(x,false)).join('')}</div></div>`:''}).join('')}`);
  const sh=document.querySelector('.sheet');if(sh)sh.classList.add('ad-sheet');
  try{const q=document.querySelector('#sheetBody .ad-q');if(q&&typeof quickBar==='function')q.innerHTML=quickBar('qcAdd')}catch(e){}
}}
{const _os30=openSheet;openSheet=function(){const s=document.querySelector('.sheet');if(s)s.classList.remove('ad-sheet');return _os30.apply(this,arguments)}}
document.addEventListener('click',e=>{const a=e.target.closest('#sheetBody [data-add],#sheetBody [data-addx]');if(!a)return;const k=a.dataset.add||a.dataset.addx;useNote(k);
  if(!a.dataset.addx)return;e.preventDefault();e.stopImmediatePropagation();
  if(k==='caffeine')return openCaf();if(k==='grades')return openClassGrades(null);if(k==='cards')return openCardForm()},true);

/* ---------------------------------------------------------------- 4. caffeine */
/* mg per serving. Chains: Starbucks / Dunkin' published figures; cans: the number printed on the can (US). */
const DRINKS=[
  ['Coffee shop','Brewed coffee','8 oz',95,'cup'],['Coffee shop','Starbucks Pike Place','grande',310,'cup'],['Coffee shop','Starbucks Cold Brew','grande',205,'iced'],
  ['Coffee shop','Starbucks Nitro Cold Brew','grande',280,'iced'],['Coffee shop','Starbucks Iced Coffee','grande',185,'iced'],['Coffee shop','Starbucks Caffè Americano','grande',225,'cup'],
  ['Coffee shop','Starbucks Latte / Cappuccino','grande',150,'cup'],['Coffee shop','Starbucks Flat White','grande',195,'cup'],['Coffee shop','Starbucks Iced Shaken Espresso','grande',255,'iced'],
  ['Coffee shop','Starbucks Coffee Frappuccino','grande',95,'iced'],['Coffee shop','Starbucks Chai Latte','grande',95,'tea'],
  ['Coffee shop','Dunkin’ Original Blend','medium',210,'cup'],['Coffee shop','Dunkin’ Iced Coffee','medium',297,'iced'],['Coffee shop','Dunkin’ Cold Brew','medium',260,'iced'],
  ['Coffee shop','Dunkin’ Latte','medium',166,'cup'],['Coffee shop','Dunkin’ Americano','medium',245,'cup'],['Coffee shop','Dunkin’ Frozen Coffee','medium',295,'iced'],['Coffee shop','Dunkin’ Energy Cold Brew','medium',378,'iced'],
  ['Coffee','Espresso','single shot',64,'espresso'],['Coffee','Espresso','double shot',128,'espresso'],['Coffee','Cold brew (home)','12 oz',200,'iced'],['Coffee','Instant coffee','8 oz',62,'cup'],['Coffee','Decaf coffee','8 oz',2,'cup'],
  ['Energy drink','Monster Energy','16 oz can',160,'can'],['Energy drink','Monster Ultra (zero sugar)','16 oz can',150,'can'],['Energy drink','Java Monster','15 oz can',200,'can'],
  ['Energy drink','Celsius','12 oz can',200,'can'],['Energy drink','Celsius Essentials','16 oz can',270,'can'],['Energy drink','Celsius Heat','16 oz can',300,'can'],
  ['Energy drink','Red Bull','8.4 oz can',80,'can'],['Energy drink','Red Bull','12 oz can',114,'can'],['Energy drink','Red Bull','16 oz can',151,'can'],
  ['Energy drink','Alani Nu','12 oz can',200,'can'],['Energy drink','Ghost Energy','16 oz can',200,'can'],['Energy drink','C4 Energy','16 oz can',200,'can'],['Energy drink','Prime Energy','12 oz can',200,'can'],
  ['Energy drink','Bang','16 oz can',300,'can'],['Energy drink','Reign','16 oz can',300,'can'],['Energy drink','Rockstar','16 oz can',160,'can'],['Energy drink','NOS','16 oz can',160,'can'],
  ['Energy drink','Full Throttle','16 oz can',160,'can'],['Energy drink','Gatorade Fast Twitch','12 oz',200,'bottle'],['Energy drink','Starbucks Baya Energy','12 oz can',170,'can'],
  ['Energy drink','G Fuel (can)','16 oz can',140,'can'],['Energy drink','Guru','8.4 oz can',140,'can'],['Energy drink','Zevia Energy','12 oz can',120,'can'],['Energy drink','Mountain Dew Kickstart','16 oz can',92,'can'],
  ['Energy drink','5-hour Energy','shot',200,'shot'],['Energy drink','5-hour Energy Extra Strength','shot',230,'shot'],
  ['Tea','Black tea','8 oz',47,'tea'],['Tea','Green tea','8 oz',28,'tea'],['Tea','Matcha','1 tsp powder',70,'matcha'],['Tea','Yerba mate','8 oz',80,'tea'],
  ['Soda','Coca-Cola','12 oz can',34,'bottle'],['Soda','Diet Coke','12 oz can',46,'bottle'],['Soda','Coke Zero','12 oz can',34,'bottle'],['Soda','Pepsi','12 oz can',38,'bottle'],
  ['Soda','Mountain Dew','12 oz can',54,'bottle'],['Soda','Dr Pepper','12 oz can',41,'bottle'],
  ['Other','Caffeine pill','1 tablet',200,'capsule'],['Other','Pre-workout (C4 Original)','1 scoop',150,'scoop'],['Other','Dark chocolate','1 oz',23,'choc']];
const CAF_G=['Coffee shop','Coffee','Energy drink','Tea','Soda','Other'];
const CS2={q:'',pick:null,mult:1,ago:0};
const cafHL=()=>({fast:4,typ:5,slow:6.5}[db.settings.cafHL]||5)*36e5;
const CAF_LINE=50,LAT=15*6e4,NEED=8*36e5;
const cafAt2=(t,ds)=>{const HLx=cafHL();return ds.reduce((s,d)=>{const dt=t-d.at;if(dt<0)return s;return s+d.mg*(dt<ABS?dt/ABS:Math.pow(.5,(dt-ABS)/HLx))},0)};
const drinkIcon=n=>{const d=DRINKS.find(x=>x[1]===n||`${x[1]} · ${x[2]}`===n);if(d)return d[4];return/cold|iced|nitro|frapp/i.test(n)?'iced':/espresso/i.test(n)?'espresso':/tea|chai|mate/i.test(n)?'tea':/matcha/i.test(n)?'matcha':/coke|pepsi|dew|soda|pepper/i.test(n)?'bottle':/monster|celsius|bull|bang|ghost|energy|reign|alani|prime|rockstar|c4/i.test(n)?'can':/pill|tablet/i.test(n)?'capsule':'cup'};
/* when you should sleep: 8 h before your usual wake-up (or your set bedtime), but never before the caffeine clears */
function sleepPlan(ds,now){
  const R=typeof rhythmData==='function'?rhythmData():null,d0=new Date();d0.setHours(0,0,0,0);
  let wake=R&&R.uw!=null?R.uw:null,ideal;
  if(wake!=null){let w=d0.getTime()+wake*6e4;if(w<now+4*36e5)w+=864e5;ideal=w-NEED-LAT}else ideal=bedTs();
  if(ideal<now-2*36e5)ideal+=864e5;
  let ready=null;const step=5*6e4;if(cafAt2(now,ds)<CAF_LINE)ready=now;else for(let t=now;t<now+30*36e5;t+=step)if(cafAt2(t,ds)<CAF_LINE){ready=t;break}
  const bed=Math.max(ideal,ready||ideal),asleep=bed+LAT,cost=Math.max(0,(ready||0)-ideal);
  return{ideal,ready,bed,asleep,cost,wake:wake!=null?ideal+NEED+LAT:null,atBed:cafAt2(ideal,ds)}}
const tmS=t=>new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
function cafGraph(ds,now,S){
  const d6=new Date();d6.setHours(6,0,0,0);const t0=Math.min(d6.getTime(),ds.length?ds[0].at:now,now-3*36e5),t1=Math.max(S.asleep+90*6e4,now+3*36e5),N=120;
  const pts=[];let mx=120;for(let i=0;i<=N;i++){const t=t0+(t1-t0)*i/N,v=cafAt2(t,ds);mx=Math.max(mx,v);pts.push([t,v])}
  const W=320,H=132,top=22,bot=20,X=t=>(t-t0)/(t1-t0)*W,Y=v=>H-bot-v/mx*(H-bot-top);
  const f=n=>n.toFixed(1),line=pts.map(([t,v],i)=>`${i?'L':'M'}${f(X(t))} ${f(Y(v))}`).join(''),area=`${line}L${W} ${H-bot}L0 ${H-bot}Z`;
  const past=pts.filter(([t])=>t<=now),pl=past.map(([t,v],i)=>`${i?'L':'M'}${f(X(t))} ${f(Y(v))}`).join('');
  const mark=(t,cls,lab,y)=>`<g class="cg-m ${cls}"><path d="M${f(X(t))} ${top-4}V${H-bot}"/><text x="${f(Math.min(W-2,Math.max(2,X(t))))}" y="${y}" text-anchor="${X(t)<40?'start':X(t)>W-40?'end':'middle'}">${lab}</text></g>`;
  const cv=cafAt2(now,ds);
  return`<div class="cg"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Caffeine in your body, with bedtime and sleep time">
    <defs><linearGradient id="cgf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E0A06A" stop-opacity=".42"/><stop offset="1" stop-color="#E0A06A" stop-opacity="0"/></linearGradient>
      <clipPath id="cgc"><rect x="0" y="0" width="${W}" height="${f(Y(CAF_LINE))}"/></clipPath></defs>
    ${S.ready&&S.ready>now?`<rect class="cg-wired" x="${f(X(now))}" y="${top-4}" width="${f(X(S.ready)-X(now))}" height="${f(H-bot-top+4)}"/>`:''}
    <path d="${area}" fill="url(#cgf)"/>
    <path d="${line}" class="cg-l fut"/><path d="${pl}" class="cg-l"/>
    <path d="${line}" class="cg-l hot" clip-path="url(#cgc)"/>
    <path d="M0 ${f(Y(CAF_LINE))}H${W}" class="cg-th"/><text x="2" y="${f(Y(CAF_LINE)-4)}" text-anchor="start" class="cg-tl">${CAF_LINE} mg sleep line</text>
    ${mark(now,'now','now',top-8)}
    ${S.ready&&S.ready>now+10*6e4&&Math.abs(X(S.ready)-X(S.bed))>70?mark(S.ready,'rdy',`clear ${tmS(S.ready)}`,top-8):S.ready&&S.ready>now+10*6e4?mark(S.ready,'rdy','',top-8):''}
    ${mark(S.bed,'bed',`bed ${tmS(S.bed)}`,top-8)}
    <g class="cg-z"><circle cx="${f(X(S.asleep))}" cy="${f(H-bot)}" r="9"/><svg x="${f(X(S.asleep)-6)}" y="${f(H-bot-6)}" width="12" height="12" viewBox="0 0 24 24">${P.moon}</svg></g>
    <circle cx="${f(X(now))}" cy="${f(Y(cv))}" r="4" class="cg-dot"/></svg>
    <div class="cg-ax"><span>${esc(tmS(t0))}</span><span class="cg-as">${ic('moon')}asleep ≈ ${esc(tmS(S.asleep))}</span><span>${esc(tmS(t1))}</span></div></div>`}
caffeineCard=function(){
  const ds=cafDoses(),now=Date.now(),cur=cafAt2(now,ds),S=sleepPlan(ds,now);
  const d0=new Date();d0.setHours(0,0,0,0);const tot=ds.filter(x=>x.at>=d0.getTime()).reduce((s,x)=>s+x.mg,0);
  const rec=[];for(const c of cafLog().slice().reverse()){if(rec.length>=3)break;if(c&&c.name&&!rec.some(r=>r.name===c.name))rec.push(c)}
  const dd=CS2.pick||(rec[0]?{n:rec[0].name,mg:rec[0].mg}:{n:'Brewed coffee · 8 oz',mg:95});
  const pick=`<div class="caf-pk"><button class="caf-dd" data-cafdd aria-haspopup="dialog"><span class="caf-di">${ic(drinkIcon(dd.n))}</span><span class="caf-dn"><b>${esc(dd.n)}</b><small>${Math.round(dd.mg)} mg</small></span>${ic('chev')}</button><button class="primary caf-go" data-caflog="${esc(dd.n)}|${Math.round(dd.mg)}">Log</button></div>
    ${rec.length?`<div class="caf-rc">${rec.map(c=>`<button data-caflog="${esc(c.name)}|${Math.round(c.mg)}">${ic(drinkIcon(c.name))}<span>${esc(c.name.split(' · ')[0])}</span><small>${Math.round(c.mg)}</small></button>`).join('')}</div>`:''}`;
  if(!ds.length)return section('Caffeine',`<div class="card-s caf2"><p class="small" style="margin:0 0 12px">Nothing in your system. Suggested bed tonight ${esc(tmS(S.bed))}, asleep around ${esc(tmS(S.asleep))}.</p>${pick}</div>`);
  const msg=S.cost>10*6e4?`Caffeine pushes sleep back <b>${Math.round(S.cost/6e4)} min</b>: it drops under ${CAF_LINE} mg at <b>${esc(tmS(S.ready))}</b>. Skip more today.`:
    `In bed by <b>${esc(tmS(S.bed))}</b> and you’ll likely be asleep around <b>${esc(tmS(S.asleep))}</b>${S.wake?`, ${Math.round(NEED/36e5)} h before your usual ${esc(tmS(S.wake))} wake-up`:''}.`;
  let cut='';if(S.cost<=10*6e4){const left=CAF_LINE-S.atBed;if(left>0){const c=S.ideal-ABS-cafHL()*Math.log2(95/left);cut=c>now?` Last 8 oz coffee by <b>${esc(tmS(c))}</b>.`:' Another coffee now would still be in you at bedtime.'}}
  return section('Caffeine',`<div class="card-s caf2"><div class="caf-st"><div><b class="num">${Math.round(cur)}</b><span>mg in you</span></div><div><b class="num">${Math.round(tot)}</b><span>mg today${tot>400?' · over 400':''}</span></div><div><b class="num">${esc(tmS(S.asleep).replace(/\s?[AP]M/i,''))}<small>${esc((tmS(S.asleep).match(/[AP]M/i)||[''])[0])}</small></b><span>likely asleep</span></div></div>
    ${cafGraph(ds,now,S)}<p class="small caf-msg">${msg}${cut}</p>${pick}</div>`,
    cafLog().some(x=>x.at>Date.now()-6*36e5)?`<button class="link" data-cafundo>Undo last</button>`:'')};
function cafSheetBody(){
  const q=CS2.q.trim().toLowerCase(),hit=DRINKS.filter(d=>!q||(d[1]+' '+d[2]+' '+d[0]).toLowerCase().includes(q));
  const p=CS2.pick;
  return`${p?`<div class="caf-sel card-s"><div class="caf-sh"><span class="caf-di">${ic(drinkIcon(p.n))}</span><div><b>${esc(p.n)}</b><small>${Math.round(p.mg*CS2.mult)} mg</small></div></div>
    <div class="caf-o"><span class="cap">Amount</span><div class="seg2">${[[.5,'Half'],[1,'One'],[1.5,'1½'],[2,'Two']].map(([v,l])=>`<button data-cafm="${v}" aria-pressed="${CS2.mult===v}">${l}</button>`).join('')}</div></div>
    <div class="caf-o"><span class="cap">When</span><div class="seg2">${[[0,'Now'],[30,'30 min ago'],[60,'1 h ago'],[120,'2 h ago']].map(([v,l])=>`<button data-cafa="${v}" aria-pressed="${CS2.ago===v}">${l}</button>`).join('')}</div></div>
    <button class="primary caf-save" data-cafsave>Log ${Math.round(p.mg*CS2.mult)} mg</button></div>`:''}
    <label class="fld caf-s" for="cafQ"><span>Find a drink</span><input id="cafQ" type="search" autocomplete="off" placeholder="Monster, cold brew, Celsius, matcha" value="${esc(CS2.q)}"></label>
    ${CAF_G.map(g=>{const r=hit.filter(d=>d[0]===g);return r.length?`<div class="caf-gh">${g}</div><div class="caf-l">${r.map(d=>`<button data-cafpick="${esc(d[1]+' · '+d[2])}|${d[3]}" aria-pressed="${!!(p&&p.n===d[1]+' · '+d[2])}"><span class="caf-di">${ic(d[4])}</span><span class="caf-ln"><b>${esc(d[1])}</b><small>${esc(d[2])}</small></span><b class="num">${d[3]}<small> mg</small></b></button>`).join('')}</div>`:''}).join('')||'<p class="hint">No match. Enter the amount below.</p>'}
    <div class="caf-gh">Something else</div><div class="caf-cu"><label class="fld" for="cafN"><span>Drink</span><input id="cafN" placeholder="${esc(CS2.q||'e.g. Iced latte')}"></label><label class="fld" for="cafMg"><span>Caffeine (mg)</span><input id="cafMg" type="number" inputmode="numeric" placeholder="120"></label><button class="secondary" data-cafcustom>Use</button></div>
    <div class="caf-gh">How fast you clear caffeine</div><div class="seg2">${[['fast','Fast · 4 h'],['typ','Typical · 5 h'],['slow','Slow · 6.5 h']].map(([v,l])=>`<button data-cafhl="${v}" aria-pressed="${(db.settings.cafHL||'typ')===v}">${l}</button>`).join('')}</div>
    <p class="small" style="margin:8px 2px 0;color:var(--muted)">Half-life varies by person (roughly 3–7 h). Slow if coffee keeps you up for hours; fast if it wears off quickly. The sleep line is ${CAF_LINE} mg, and “asleep” adds ${LAT/6e4} minutes to fall asleep.</p>`}
function openCaf(){CS2.mult=1;CS2.ago=0;NAV_DIR=1;FORCE_MODE='m-bottom tall';openSheet(`${sheetHead('Caf<em>feine</em>')}<div id="cafB">${cafSheetBody()}</div>`)}
function cafRefresh(keepFocus){const b=$('#cafB');if(!b)return;const f=document.activeElement&&document.activeElement.id==='cafQ',pos=f?document.activeElement.selectionStart:0;b.innerHTML=cafSheetBody();try{deEmoji(b)}catch(e){}if(f||keepFocus){const q=$('#cafQ');q.focus({preventScroll:true});try{q.setSelectionRange(pos,pos)}catch(e){}}}
function cafAdd(name,mg,ago){cafLog().push({id:uid(),at:Date.now()-(ago||0)*6e4,mg:Math.round(mg),name});save();tick();
  const S=sleepPlan(cafDoses(),Date.now());toast(`${name.split(' · ')[0]} · ${Math.round(mg)} mg. ${S.cost>10*6e4?`Clears by ${tmS(S.ready)}`:`Asleep ≈ ${tmS(S.asleep)}`}`);render(false)}
let cafT=0;
document.addEventListener('input',e=>{if(e.target.id!=='cafQ')return;CS2.q=e.target.value;clearTimeout(cafT);cafT=setTimeout(()=>cafRefresh(true),120)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-cafdd],[data-caflog],[data-cafpick],[data-cafm],[data-cafa],[data-cafsave],[data-cafcustom],[data-cafhl]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
  const d=b.dataset;
  if(d.cafdd!=null)return openCaf();
  if(d.caflog){const[n,mg]=d.caflog.split('|');cafAdd(n,+mg,0);return}
  if(d.cafpick){const[n,mg]=d.cafpick.split('|');CS2.pick={n,mg:+mg};CS2.mult=1;CS2.ago=0;cafRefresh();try{$('.sheet').scrollTo({top:0,behavior:'smooth'})}catch(x){}return}
  if(d.cafm){CS2.mult=+d.cafm;cafRefresh();return}
  if(d.cafa){CS2.ago=+d.cafa;cafRefresh();return}
  if(d.cafsave!=null&&CS2.pick){useNote('caffeine');cafAdd(CS2.pick.n,CS2.pick.mg*CS2.mult,CS2.ago);closeSheet();return}
  if(d.cafcustom!=null){const n=($('#cafN').value||CS2.q||'Caffeine').trim(),mg=num($('#cafMg').value);if(!mg){toast('Enter the caffeine in mg');return}CS2.pick={n,mg};CS2.mult=1;cafRefresh();try{$('.sheet').scrollTo({top:0,behavior:'smooth'})}catch(x){}return}
  if(d.cafhl){db.settings.cafHL=d.cafhl;save();cafRefresh();render(false);return}},true);

/* habits: icon picker */
document.addEventListener('click',e=>{const b=e.target.closest('[data-hico]');if(!b)return;e.preventDefault();const w=b.closest('.hicop');w.querySelector('#hIco').value='i:'+b.dataset.hico;w.querySelectorAll('[data-hico]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))},true);

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="nov30">
/* the + sheet */
.sheet.ad-sheet{max-height:min(70dvh,640px)!important}
.ad-cap{font:800 12px var(--ui);color:var(--muted);margin:2px 2px 8px}
.ad-top{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.ad-big{display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;gap:12px;min-height:86px;padding:12px;border-radius:var(--r-m);text-align:left;
  background:color-mix(in srgb,var(--ac) 16%,var(--surface2));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ac) 30%,transparent);font:750 14.5px var(--ui);color:var(--ink);transition:transform .14s ease-out}
.ad-big:active,.ad-pill:active{transform:scale(.95)}
.ad-big .ad-i{width:36px;height:36px;border-radius:var(--r-s);display:grid;place-items:center;background:var(--ac);color:#fff}
.ad-big .ad-i svg{width:20px;height:20px}
.ad-q{margin:12px 0 4px}
.ad-q .qbar{margin:0}
.ad-g{margin:14px 0 0}
.ad-h{display:flex;align-items:center;gap:8px;font:800 13px var(--ui);color:var(--ink);margin:0 2px 8px}
.ad-h i{width:8px;height:8px;border-radius:50%;background:var(--ac)}
.ad-row{display:flex;flex-wrap:wrap;gap:6px}
.ad-pill{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 14px 0 6px;border-radius:999px;background:var(--surface2);font:700 13.5px var(--ui);color:var(--ink);transition:transform .14s ease-out}
.ad-pill .ad-i{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;color:var(--ac);background:color-mix(in srgb,var(--ac) 20%,transparent)}
.ad-pill .ad-i svg{width:16px;height:16px}
/* reminder levels: one scale, cool to warm */
.lv-Urgent{--imp:#FF4D3D}.lv-High{--imp:#F2A33A}.lv-Normal{--imp:var(--muted)}.lv-Low{--imp:#8C9BB4}
.lvb{display:inline-flex;align-items:flex-end;gap:2px;height:14px}
.lvb i{width:3.5px;border-radius:2px;background:currentColor;opacity:.25}
.lvb i:nth-child(1){height:6px}.lvb i:nth-child(2){height:10px}.lvb i:nth-child(3){height:14px}
.lvb.lv1 i:nth-child(-n+1),.lvb.lv2 i:nth-child(-n+2),.lvb.lv3 i{opacity:1}
li.row.rmd.lvr{--imp:var(--muted)}
li.row.rmd.lv-Urgent{--imp:#FF4D3D;background:linear-gradient(90deg,rgb(255 77 61 / .22),rgb(255 77 61 / .07) 60%,transparent)!important;box-shadow:inset 0 0 0 1.5px rgb(255 77 61 / .55)!important}
li.row.rmd.lv-Urgent .rt{color:#FF8577}
li.row.rmd.lv-Urgent .rm-b{background:#FF4D3D!important;color:#fff!important;box-shadow:0 0 0 4px rgb(255 77 61 / .18)!important;animation:lvP 2.2s ease-in-out infinite}
@keyframes lvP{50%{box-shadow:0 0 0 7px rgb(255 77 61 / .06)}}
li.row.rmd.lv-High{--imp:#F2A33A;background:linear-gradient(90deg,rgb(242 163 58 / .14),transparent 60%)!important}
li.row.rmd.lv-High .rm-b{color:#F2A33A!important;box-shadow:inset 0 0 0 1.5px rgb(242 163 58 / .7)!important;background:rgb(242 163 58 / .12)!important}
li.row.rmd.lv-Low .rt{opacity:.78}
li.row.rmd.lv-Low .rm-b{color:#8C9BB4!important}
li.row.rmd.lv-Normal .rm-b{color:var(--ink)!important}
li.row.rmd .rm-b svg.i{width:19px;height:19px}
li.row.rmd .rm-m b.lvt{font:800 11px var(--ui);letter-spacing:.02em;text-transform:none;color:var(--imp)!important}
li.row.rmd.lv-Urgent .rm-m b.lvt{color:#fff!important;background:#FF4D3D;padding:2px 8px;border-radius:999px}
li.row.rmd::after{display:none}
li.row.lvr:not(.rmd).lv-Urgent{box-shadow:inset 5px 0 0 #FF4D3D!important;background:linear-gradient(90deg,rgb(255 77 61 / .18),transparent 55%)!important}
li.row.lvr:not(.rmd).lv-High{box-shadow:inset 4px 0 0 #F2A33A!important}
li.row.lvr:not(.rmd).lv-Low{box-shadow:inset 3px 0 0 #8C9BB4!important}
.lvt{display:inline-flex;align-items:center;gap:6px;font:800 11px var(--ui);color:var(--imp)}
li.row.lvr:not(.rmd) .lvt{margin-top:4px}
.swl{width:var(--swl,0px)}
.swl button{gap:4px}
.swl .sw-Low{background:#5F6C82}.swl .sw-Normal{background:#4A4740}.swl .sw-High{background:#C98320}.swl .sw-Urgent{background:#E5352B}
.swl button .lvb{height:16px}.swl button .lvb i{background:#fff}.swl button svg.i{width:18px;height:18px}
.lvpick{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.lvpick button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;height:62px;border-radius:var(--r-m);background:var(--surface2);font:750 12.5px var(--ui);color:var(--muted);transition:background .2s,color .2s}
.lvpick .sw-Low{--lc:#8C9BB4}.lvpick .sw-Normal{--lc:var(--ink)}.lvpick .sw-High{--lc:#F2A33A}.lvpick .sw-Urgent{--lc:#FF4D3D}
.lvpick button{color:var(--lc)}
.lvpick button[aria-pressed="true"]{background:color-mix(in srgb,var(--lc) 22%,var(--surface2));box-shadow:inset 0 0 0 2px var(--lc)}
.lvpick .sw-Urgent[aria-pressed="true"]{background:#FF4D3D;color:#fff;box-shadow:none}
.lvpick svg.i{width:18px;height:18px}
/* caffeine */
.caf2{padding:14px}
.caf-st{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 8px}
.caf-st b{display:block;font-size:22px;line-height:1.1}.caf-st b small{font-size:12px;margin-left:2px;color:var(--muted)}
.caf-st span{font-size:12px;color:var(--muted);font-weight:600}
.cg{margin:4px 0 0}
.cg svg{display:block;width:100%;height:auto;overflow:visible}
.cg-l{fill:none;stroke:#E0A06A;stroke-width:2.2;stroke-linejoin:round}.cg-l.fut{stroke-dasharray:4 4;opacity:.75}
.cg-l.hot{stroke:#FF6A4D;stroke-width:2.6}
.cg-th{stroke:currentColor;stroke-opacity:.35;stroke-dasharray:2 4}
.cg-tl{font:700 9px var(--ui);fill:var(--muted)}
.cg-wired{fill:#FF6A4D;fill-opacity:.07}
.cg-m path{stroke-width:1.2}.cg-m text{font:800 9.5px var(--ui)}
.cg-m.now path{stroke:var(--ink);stroke-opacity:.5}.cg-m.now text{fill:var(--muted)}
.cg-m.rdy path{stroke:#86CFA0;stroke-dasharray:3 3}.cg-m.rdy text{fill:#86CFA0}
.cg-m.bed path{stroke:#A99BFF;stroke-dasharray:3 3}.cg-m.bed text{fill:#A99BFF}
.cg-z circle{fill:#A99BFF}.cg-z svg path{fill:#fff;stroke:none}
.cg-dot{fill:#E0A06A;stroke:var(--surface,#222);stroke-width:2}
.cg-ax{display:flex;justify-content:space-between;align-items:center;font:600 11px var(--ui);color:var(--muted);margin-top:2px}
.cg-as{display:inline-flex;align-items:center;gap:4px;color:#A99BFF;font-weight:800}.cg-as svg{width:12px;height:12px}
.caf-msg{margin:10px 0 12px}
.caf-pk{display:flex;gap:8px}
.caf-dd{flex:1;min-width:0;display:flex;align-items:center;gap:10px;height:52px;padding:0 12px 0 6px;border-radius:var(--r-m);background:var(--surface2);text-align:left}
.caf-dd>svg.i{width:18px;height:18px;flex:none;color:var(--muted)}
.caf-dn{flex:1;min-width:0;display:flex;flex-direction:column}.caf-dn b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.caf-dn small{font-size:12px;color:var(--muted);font-weight:600}
.caf-di{width:40px;height:40px;flex:none;border-radius:var(--r-s);display:grid;place-items:center;background:rgb(224 160 106 / .18);color:#E0A06A}.caf-di svg{width:22px;height:22px}
.caf-go{flex:none!important;width:auto!important;min-width:0!important;height:52px;padding:0 22px;border-radius:var(--r-m)}
.caf-rc{display:flex;gap:6px;margin-top:8px;overflow-x:auto;scrollbar-width:none}
.caf-rc button{flex:none;display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 12px 0 8px;border-radius:999px;background:var(--surface2);font:700 12.5px var(--ui);color:var(--ink)}
.caf-rc svg{width:16px;height:16px;color:#E0A06A}.caf-rc small{color:var(--muted);font-weight:700}
.caf-sel{padding:14px;margin:0 0 14px}
.caf-sh{display:flex;align-items:center;gap:12px;margin-bottom:12px}.caf-sh b{display:block;font-size:16px}.caf-sh small{color:var(--muted);font-weight:700}
.caf-o{margin:0 0 10px}.caf-o .cap{display:block;margin:0 0 6px}
.caf-save{width:100%;margin-top:4px}
.caf-gh{font:800 13px var(--ui);margin:16px 2px 8px}
.caf-l{display:flex;flex-direction:column;border-radius:var(--r-m);overflow:hidden;background:var(--surface2)}
.caf-l button{display:flex;align-items:center;gap:12px;padding:8px 14px 8px 8px;text-align:left;border-bottom:1px solid var(--line)}
.caf-l button:last-child{border-bottom:0}
.caf-l button[aria-pressed="true"]{background:rgb(224 160 106 / .14)}
.caf-ln{flex:1;min-width:0;display:flex;flex-direction:column}.caf-ln b{font-size:14.5px}.caf-ln small{font-size:12px;color:var(--muted);font-weight:600}
.caf-l .num{font-size:15px}.caf-l .num small{font-size:11px;color:var(--muted)}
.caf-cu{display:grid;grid-template-columns:minmax(0,1fr) 110px auto;gap:8px;align-items:end}
.caf-cu .secondary{height:48px}
/* habit icons */
.hicop{grid-column:1/-1}
.hicog{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:4px;margin-top:6px}
.hicog button{aspect-ratio:1;border-radius:var(--r-s);display:grid;place-items:center;background:var(--surface2);color:var(--muted)}
.hicog button[aria-pressed="true"]{background:var(--accent);color:#fff}
.hicog svg{width:17px;height:17px}
.hring>span svg.i,.hico svg.i{width:18px;height:18px}
.hsugg .chip svg.i{width:15px;height:15px;vertical-align:-3px}
</style>`);

/* v242: UX pass from Laws of UX / NN/g: 44px touch targets, undo on caffeine removal */
document.head.insertAdjacentHTML('beforeend',`<style id="ux5">
button.bkx,button.link,button.chip,button.ad-pill,button.rowbtn,button.wk-nav,button.x,button.ib,
button[data-jd],button[data-jrg],button[data-calf],button[data-calview],button[data-hadd],button[data-jg],button[data-jmet],button[data-goto],button[data-bk],button[data-wakeup],button[data-focus]{min-height:44px;min-width:44px;touch-action:manipulation}
button[data-jrg]{padding-left:10px;padding-right:10px}
.blk.wide,input#quickAdd,#sheet input[type=text],#sheet input[type=search]{min-height:44px}
#clearSamples,.qbar input,.qbar button{min-height:44px}
.toast.act button{min-height:44px;min-width:56px}
</style>`);
{const _os5=openSettings;openSettings=function(){const r=_os5.apply(this,arguments);const g=document.querySelector('.sheet .set-grp');if(g&&!document.getElementById('tryNext'))g.insertAdjacentHTML('beforebegin','<a id="tryNext" href="next/" style="display:flex;align-items:center;justify-content:center;min-height:48px;margin:0 0 14px;border-radius:var(--r-m);background:var(--accent);color:#fff;font-weight:700;text-decoration:none">Try the new design</a>');return r}}

/* v244 (Dec 8): caffeine at any time, habits that fill in from Fitbit, a calmer live scene,
   the due-this-week tile rebuilt, deeper + sheet and calendar. Numerals: Doto (SIL OFL 1.1), digits only. */
const D8_FONT='d09GMgABAAAAAAPkAA4AAAAAIDwAAAOMAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGhYGYD9TVEFUQABsEQgKtiy7IgE2AiQDKgsoAAQgBYN+ByAMBxuUIQCeBXaTMzVaBqHVZeXj5b0MMh7+f7///Vz7XLWEmTeziiduo+HpQSVBZHSSehLr4u17/fdom2gm0a8Cm7fVkSeakRc9RC13+9dbZFnggXQtCO494sAjCDTk8j+z0P/vXtNUsszxgNU5oxD8AgErzev7N23epFCypYFEPGe1a6liC7ZI+z5lLLikvrYNiSUf8MBon5iZXjn4JxOoAZIQOkIu7csuyJOG0sWl+7+AEZ/NjVSqpGqlnFJWSkUEAMyZU4tHxliW3RgUyC5ERkD8my7GIISShJ6ECdKOrbfcxcmjfHBDyGkJpKiCEGhnF0BChp5MoCdnH0dFSZKMMdF0ywYwxgTTzRwY/MHgMwIllJCUFVQ0dJS0teTl1NVkikKIAU3QBZPwgUZG4xQH5AAVTW0dDXlNdU15ZVVNRTQ11dr3D5QNneXM2Soung07e7ZCph60iFdsWgXDNPRoOlxrxdxJKgqnpjsJux46RuAI+P1ec73QjJdCM/XIPAseePL2Hd5rvHHhUcRNa6XFl054Fwi0xcORyD2Mo1xPpoFnorHqHVOblEwGpmgETUHwd8/LT34WLDLgvf8o+5+k7FC2vx1cse+59O5BrkWNOXjcAe59qfvMvbrxKXzeeb9q3jV//swdv7Hwgkssf4nFzkfl7CvknQVgUr6We8PPXVvUlI9zifAe+9zdxj56F7B/tBl/Uk05iBnjQ0L3rPOPyNPsF75rOVr3IXqFq9jesLmx0QLibfkxdgX7rvt5K0Bg3dx97P1Jr568Bni5I7z2o08R4zfIuzBsOfrI0/bqhjv8uJsXRWTB2GWYl+lc+WAKe7O6qr6LyE+f9HMDj3x6pPDkvP8aQRfDJ6ivBgLBpzXz+opW/Ffy7Dd8vVI+8G3cneX//+gtu4CCBIL/qxvSPqG8xNpvmgYp/nWSiIk+bTc3LTvQjcPiKwh0XdWQTOTKuEZfhTGuqaThmcos8H40J6fyhkVBFYyKMZm2SqzqCDqxpa9CLQ68RlUjjrhCjVVHYLgBmGeOeRaYWR87xi4cATZAAwS26SCJqEbuXms04FCnB6Zo3DVo9C5mm+0oIfW4UWnnIGTsnaAJE6KjFc+KtZ9tNJk3WEfrFdVvfSGYkdfaOZplThss/1Xd5Gy5nu6au439ypZvE5AFhTC2144boZFVs4he74/wa2uOoAo7v3fgA4Or5iGk+Vb8ruc2AAAA';
const D8='html:root[data-skin="signal"]';

/* ---------------------------------------------------------------- caffeine: any time, and editable afterwards */
const d8hm=t=>{const d=new Date(t);return pad(d.getHours())+':'+pad(d.getMinutes())};
function d8AgoFrom(hm){const m=/^(\d\d):(\d\d)$/.exec(hm||'');if(!m)return 0;const n=new Date(),t=new Date(n);t.setHours(+m[1],+m[2],0,0);let ago=(n-t)/6e4;if(ago<0)ago+=1440;return ago}
{const _b=cafSheetBody;cafSheetBody=function(){
  if(CS2.at&&CS2.ago!==CS2._agoAt)CS2.at='';
  let h=_b.apply(this,arguments);
  const when=`<div class="caf-o"><span class="cap">When</span><div class="seg2">${[[0,'Now'],[60,'1 h ago'],[120,'2 h ago']].map(([v,l])=>`<button data-cafa="${v}" aria-pressed="${!CS2.at&&CS2.ago===v}">${l}</button>`).join('')}</div>
    <label class="caf-at" for="cafAt"><span>Or the time you had it</span><input type="time" id="cafAt" value="${esc(CS2.at||'')}"></label>
    ${CS2.at?`<p class="small caf-atn">Counts from ${esc(fmtT(CS2.at))}${(()=>{const n=new Date();return CS2.at>pad(n.getHours())+':'+pad(n.getMinutes())})()?' yesterday':''}, ${Math.floor(CS2.ago/60)} h ${Math.floor(CS2.ago%60)} min ago.</p>`:''}</div>`;
  h=h.replace(/<div class="caf-o"><span class="cap">When<\/span>[\s\S]*?<\/div><\/div>/,when);
  const L=cafLog().filter(x=>x.at>Date.now()-24*36e5).sort((a,b)=>b.at-a.at);
  if(L.length)h+=`<div class="caf-gh">Logged in the last 24 hours</div><div class="caf-ed">${L.map(x=>`<div class="caf-er"><span class="caf-ln"><b>${esc(String(x.name).split(' · ')[0])}</b><small>${Math.round(x.mg)} mg</small></span><input type="time" data-cafet="${esc(x.id)}" value="${d8hm(x.at)}" aria-label="Time for ${esc(x.name)}"><button class="link" data-cafdel="${esc(x.id)}">Remove</button></div>`).join('')}</div><p class="small" style="margin:6px 2px 0;color:var(--muted)">Change a time here if you logged a drink late. The curve and bedtime update straight away.</p>`;
  return h}}
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.matches)return;
  if(t.id==='cafAt'){CS2.at=t.value||'';CS2.ago=CS2.at?d8AgoFrom(CS2.at):0;CS2._agoAt=CS2.ago;cafRefresh();return}
  if(t.matches('[data-cafet]')){const x=cafLog().find(y=>y.id===t.dataset.cafet),m=/^(\d\d):(\d\d)$/.exec(t.value||'');if(!x||!m)return;
    const d=new Date(x.at);d.setHours(+m[1],+m[2],0,0);let at=d.getTime();if(at>Date.now())at-=864e5;x.at=at;save();tick();render(false);cafRefresh();toast(`Moved to ${fmtT(t.value)}`)}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cafdel]');if(!b)return;e.preventDefault();
  const L=cafLog(),i=L.findIndex(y=>y.id===b.dataset.cafdel);if(i<0)return;const x=L.splice(i,1)[0];save();render(false);cafRefresh();
  toastAct(`Removed ${x.name}`.slice(0,60),'Undo',()=>{cafLog().push(x);save();render(false);cafRefresh()})});
{const _a=cafAdd;cafAdd=function(name,mg,ago){const r=_a.apply(this,arguments);
  if(!ago)try{toastAct(`${String(name).split(' · ')[0]} logged for ${fmtT(d8hm(Date.now()))}`,'Earlier?',()=>openCaf())}catch(e){}
  return r}}
{const _o=openCaf;openCaf=function(){CS2.at='';CS2._agoAt=0;return _o.apply(this,arguments)}}

/* ---------------------------------------------------------------- habits that fill themselves in from Fitbit */
function hAutoRule(h){const n=String(h.name||'').toLowerCase();let m;
  if(/sleep/.test(n)){m=n.match(/(\d+(?:\.\d+)?)\s*h/);return{k:'sleep',need:(m?+m[1]:7)*60,src:'Fitbit sleep'}}
  if(/step/.test(n)){m=n.match(/(\d+(?:\.\d+)?)\s*(k)?/);return{k:'steps',need:m?Math.round(+m[1]*(m[2]||+m[1]<100?1000:1)):10000,src:'Fitbit steps'}}
  if(/^up by|^wake/.test(n)){m=n.match(/(\d{1,2})(?::(\d\d))?/);return m?{k:'wake',need:+m[1]*60+(+m[2]||0),src:'Fitbit wake time'}:null}
  if(/\b(gym|workout|lift|train)/.test(n))return{k:'gym',src:'your workouts'};
  return null}
const hAutoMarks=()=>{try{return JSON.parse(localStorage.getItem('lifeHAuto')||'{}')}catch(e){return{}}};
function hAuto(){
  try{if(typeof isLocked==='function'&&isLocked())return false}catch(e){return false}
  const hs=habits().map(h=>[h,hAutoRule(h)]).filter(x=>x[1]),W=wakeLog();let ch=false;const M=hAutoMarks();let mch=false;
  for(let i=0;i<14;i++){const d=addDays(-i),h=(typeof hday==='function'&&hday(d))||null;
    if(h&&/^\d\d:\d\d$/.test(h.wake||'')&&!W[d]){W[d]=h.wake;ch=true}
    for(const[hb,r]of hs){let ok=false;
      if(r.k==='sleep')ok=!!h&&num(h.sleepMin)>=r.need;
      else if(r.k==='steps')ok=!!h&&num(h.steps)>=r.need;
      else if(r.k==='wake'){const w=h&&hmM(h.wake);ok=w!=null&&w<=r.need}
      else if(r.k==='gym')ok=of('workout').some(e=>e.date===d);
      if(ok&&hCount(hb,d)<hb.target){(hlog()[d]=hlog()[d]||{})[hb.id]=hb.target;ch=true;(M[d]=M[d]||{})[hb.id]=1;mch=true}}}
  if(mch){const keep={};for(let i=0;i<21;i++){const d=addDays(-i);if(M[d])keep[d]=M[d]}try{localStorage.setItem('lifeHAuto',JSON.stringify(keep))}catch(e){}}
  if(ch)save();return ch}
{const _h=habitSection;habitSection=function(){try{hAuto()}catch(e){console.error(e)}
  let s=_h.apply(this,arguments);const M=hAutoMarks()[today()]||{};
  for(const h of habits()){const r=hAutoRule(h);if(!r)continue;const id=String(h.id).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    s=s.replace(new RegExp(`(data-habit="${id}"[\\s\\S]*?<small>)(Tap when done|Done)`),(m,a,b)=>a+(b==='Done'?(M[h.id]?`Done · from ${r.src}`:'Done'):`Fills in from ${r.src}`))}
  return s}}
{const _i=importHealth;importHealth=function(){const r=_i.apply(this,arguments);try{if(hAuto()&&state.tab==='today')render(false)}catch(e){}return r}}

/* ---------------------------------------------------------------- the scene: clouds, moon, stars, and a sun that keeps time */
function d8SkyBg(g){return`linear-gradient(180deg,#15111b 0%,#231422 ${(30-14*g).toFixed(0)}%,#4a1f2d ${(56-22*g).toFixed(0)}%,#8f3a2c ${(78-20*g).toFixed(0)}%,#d36a34 ${(94-14*g).toFixed(0)}%,#f0a258 ${(108-10*g).toFixed(0)}%)`}
function d8Extras(k){const s=sgSky(),r=sgRnd(k.length*37+5);
  const tile=(seed,f1,f2,cut)=>`url(data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='640' height='170'><filter id='c' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='${f1} ${f2}' numOctaves='4' seed='${seed}' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 .72  0 0 0 0 .56  0 0 0 ${cut[0]} ${cut[1]}'/></filter><rect width='640' height='170' filter='url(#c)'/></svg>`).replace(/'/g,'%27').replace(/\(/g,'%28').replace(/\)/g,'%29')})`;
  const cl=`<i class="sgc c0" style="background-image:${tile(7,'.0062','.021',[3.1,-1.55])}"></i><i class="sgc c1" style="background-image:${tile(23,'.0094','.03',[3.4,-1.82])}"></i>`;
  const st=!s.day?`<svg class="sgst2" viewBox="0 0 ${SG_W} ${SG_H}" preserveAspectRatio="xMidYMid slice">${[0,1].map(g=>`<g class="g${g}">${[...Array(9)].map(()=>`<circle cx="${(r()*SG_W).toFixed(1)}" cy="${(r()*70+4).toFixed(1)}" r="${(r()*.7+.3).toFixed(2)}"/>`).join('')}</g>`).join('')}</svg>`:'';
  const moon=!s.day&&k==='today'?`<svg class="sgmoon" viewBox="0 0 24 24"><path d="M20.2 14.6A8.6 8.6 0 0 1 9.4 3.8a8.6 8.6 0 1 0 10.8 10.8z"/></svg>`:'';
  return`<div class="sgx2">${st}${moon}${cl}</div>`}
function d8Tile(p){p.querySelectorAll('.sgt.big .v').forEach(v=>{if(v.dataset.d8)return;v.dataset.d8='1';
  if(v.closest('.wk')&&v.textContent.trim()&&!/^nothing/i.test(v.textContent))v.innerHTML=`<small>Next</small>${esc(v.textContent.trim())}`})}
{const _bp8=buildPane;buildPane=function(k){const p=_bp8.apply(this,arguments);
  try{if(skinOn()){const sc=p.querySelector(':scope>.sgscene'),sky=sc&&sc.querySelector('.sgsky');if(sky&&!sc.querySelector('.sgx2'))(sc.querySelector('.sgstars')||sky).insertAdjacentHTML('afterend',d8Extras(k));d8Tile(p)}}catch(e){console.error(e)}
  return p}}
/* once a minute the sun, its glow and the sky move to where the clock says they are */
setInterval(()=>{try{if(!skinOn()||document.hidden)return;const sc=document.querySelector('#view .sgscene[data-k="today"]');if(!sc)return;
  const W=Math.min(innerWidth,sgPort()?innerWidth:1200),sun=sgSun('today',W),n=sc.querySelector('.sgsun'),g=sc.querySelector('.sgglow'),sky=sc.querySelector('.sgsky');
  if(n){n.style.setProperty('--sx',(sun.x-sun.d/2).toFixed(0)+'px');n.style.setProperty('--sv',(sun.y-sun.d/2).toFixed(0)+'px')}
  if(g){g.style.setProperty('--sx',(sun.x-sun.d*1.6).toFixed(0)+'px');g.style.setProperty('--sv',(sun.y-sun.d*1.6).toFixed(0)+'px')}
  if(sky)sky.style.background=d8SkyBg(sgSky().g)}catch(e){}},60000);

/* arriving on a tab: the sun comes up from behind the ridges, the land settles, the page follows. Transform and opacity only. */
let D8_INTRO=false;
sgArrive=function(v,from,delay,light){if(noMotion())return;const A=(n,k,o)=>{try{return n&&n.animate(k,o)}catch(e){return null}},OUT='cubic-bezier(.22,.8,.24,1)',d0=delay||0,big=D8_INTRO;
  const sc=D8_FLOOD?null:v.querySelector('.sgscene');
  if(sc){const rise=big?150:64,dur=big?1500:820;
    ['.sgsun','.sgglow'].forEach(q=>{const n=sc.querySelector(q);if(!n)return;const sx=n.style.getPropertyValue('--sx')||'0px',sv=n.style.getPropertyValue('--sv')||'0px';
      A(n,[{transform:`translate3d(${sx},calc(${sv} + ${rise}px),0)`,opacity:q==='.sgglow'?0:1},{transform:`translate3d(${sx},${sv},0)`,opacity:1}],{duration:dur,delay:d0,easing:OUT,fill:'backwards'})});
    sc.querySelectorAll('.sgr').forEach((n,i)=>A(n,[{transform:`translate3d(0,${(big?18:8)+i*(big?10:5)}px,0)`},{transform:'none'}],{duration:big?1100:640,delay:d0+i*45,easing:OUT,fill:'backwards'}));
    A(sc.querySelector('.sgx2'),[{opacity:0},{opacity:1}],{duration:big?1200:600,delay:d0+120,easing:'ease-out',fill:'backwards'})}
  sgRoll(v,d0+(big?260:70));
  const rest=[...v.children].filter(n=>!n.matches('.sgscene')&&n.getBoundingClientRect().top<innerHeight).slice(0,light?3:4);
  rest.forEach((n,i)=>A(n,[{opacity:0,transform:'translate3d(0,18px,0)'},{opacity:1,transform:'none'}],{duration:440,delay:d0+(big?420:90)+i*40,easing:OUT,fill:'backwards'}));
  v.querySelectorAll('.sgring .a').forEach(c=>{const da=c.getAttribute('stroke-dasharray');A(c,[{strokeDasharray:'0 200'},{strokeDasharray:da}],{duration:900,delay:d0+320,easing:OUT,fill:'backwards'})});
  v.querySelectorAll('.sgbar i').forEach(b=>A(b,[{transform:'scaleX(0)'},{transform:'none'}],{duration:700,delay:d0+360,easing:OUT,fill:'backwards'}))};
/* the opening: the orange disc floods the screen, then pulls back and becomes the sun. The ridges wait below the
   frame until it has landed and only then rise in front of it, so the disc never has to jump behind anything. */
let D8_FLOOD=false;
const sgRunFlood=sgRun;
sgRun=function(preview){
  if(document.getElementById('ix3')||document.getElementById('sgx'))return;
  const sc=document.querySelector('#view .sgscene'),T3=1780,T4=2480,RISE=760,A=(n,k,o)=>{try{return n&&n.animate(k,o)}catch(e){return null}};
  D8_FLOOD=true;const r=sgRunFlood.apply(this,arguments);
  if(sc&&document.getElementById('sgx')){const tot=T4+RISE,o=T4/tot;
    [...sc.querySelectorAll('.sgr,.sghaze,.sgwater')].forEach((n,i)=>A(n,[{transform:'translate3d(0,240px,0)',offset:0},{transform:'translate3d(0,240px,0)',offset:o,easing:'cubic-bezier(.22,.8,.24,1)'},{transform:'none',offset:1}],{duration:tot+i*70,fill:'backwards'}));
    A(sc.querySelector('.sgglow'),[{opacity:0,offset:0},{opacity:0,offset:o},{opacity:1,offset:1}],{duration:tot+200,fill:'backwards'});
    A(sc.querySelector('.sgx2'),[{opacity:0,offset:0},{opacity:0,offset:o},{opacity:1,offset:1}],{duration:tot+400,fill:'backwards'})}
  setTimeout(()=>{D8_FLOOD=false},T4+400);
  return r};
/* ---------------------------------------------------------------- styles */
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dec8">
@font-face{font-family:"Doto8";src:url(data:font/woff2;base64,${D8_FONT}) format("woff2");font-weight:900;font-display:swap}

/* caffeine: time */
.caf-at{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:10px;font:600 13.5px var(--ui);color:var(--muted)}
.caf-at input,.caf-er input{height:44px;min-width:112px;padding:0 12px;border-radius:var(--r-s);background:var(--surface2);color:var(--ink);font:600 15px var(--ui);border:0;font-variant-numeric:tabular-nums}
.caf-atn{margin:8px 0 0;color:var(--muted)}
.caf-ed{display:grid;gap:6px}
.caf-er{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:10px;min-height:56px;padding:6px 6px 6px 14px;border-radius:var(--r-m);background:var(--surface2)}
.caf-er .caf-ln{display:grid;min-width:0}.caf-er .caf-ln b{font:600 14.5px var(--ui);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.caf-er .caf-ln small{color:var(--muted);font:500 12.5px var(--ui)}
.caf-er input{background:var(--bg)}
.caf-er .link{min-height:44px;padding:0 8px}

/* the + sheet: raised keys on one neutral surface; colour stays on the icon only */
.ad-cap,.ad-h{font-weight:600}
.ad-top{gap:10px}
.ad-big,.ad-pill{transition:transform .14s ease-out,box-shadow .14s ease-out}
.ad-big{min-height:98px;padding:13px;border-radius:var(--r-l);font-weight:600;
  background:linear-gradient(180deg,color-mix(in srgb,var(--ink) 9%,var(--surface2)),var(--surface2) 70%);
  box-shadow:inset 0 1px 0 color-mix(in srgb,var(--ink) 14%,transparent),inset 0 0 0 1px color-mix(in srgb,var(--ink) 6%,transparent),0 1px 2px rgb(0 0 0 / .28),0 12px 22px -14px rgb(0 0 0 / .7)}
.ad-big .ad-i{width:40px;height:40px;border-radius:var(--r-m);background:linear-gradient(180deg,color-mix(in srgb,var(--ac) 82%,#fff),var(--ac) 58%);box-shadow:inset 0 1px 0 rgb(255 255 255 / .38),inset 0 -1px 0 rgb(0 0 0 / .18),0 6px 10px -6px rgb(0 0 0 / .65)}
.ad-big:active,.ad-pill:active{transform:scale(.97);box-shadow:inset 0 1px 0 color-mix(in srgb,var(--ink) 8%,transparent),inset 0 0 0 1px color-mix(in srgb,var(--ink) 6%,transparent),0 1px 1px rgb(0 0 0 / .3)}
.ad-row{gap:8px}
.ad-pill{height:46px;padding:0 16px 0 7px;font-weight:600;
  background:linear-gradient(180deg,color-mix(in srgb,var(--ink) 7%,var(--surface2)),var(--surface2));
  box-shadow:inset 0 1px 0 color-mix(in srgb,var(--ink) 12%,transparent),inset 0 0 0 1px color-mix(in srgb,var(--ink) 5%,transparent),0 1px 2px rgb(0 0 0 / .25),0 8px 14px -10px rgb(0 0 0 / .6)}
.ad-pill .ad-i{width:32px;height:32px;background:var(--bg);color:var(--ac);box-shadow:inset 0 1px 2px rgb(0 0 0 / .45)}
.ad-g{margin-top:18px}

/* scene extras */
${D8} .sgx2{position:absolute;inset:0;pointer-events:none}
${D8} .sgc{position:absolute;left:0;top:calc(var(--tb,62px) - 6px);width:1280px;height:170px;background-size:640px 170px;background-repeat:repeat-x;opacity:.5;animation:d8drift 150s linear infinite;will-change:transform;-webkit-mask:linear-gradient(180deg,transparent,#000 22%,#000 62%,transparent);mask:linear-gradient(180deg,transparent,#000 22%,#000 62%,transparent)}
${D8} .sgc.c1{top:calc(var(--tb,62px) + 44px);opacity:.34;animation-duration:95s}
${D8} .sgst2{position:absolute;inset:0;width:100%;height:100%;fill:#F5F3EE}
${D8} .sgst2 g{animation:d8tw 5.5s ease-in-out infinite alternate}
${D8} .sgst2 g.g1{animation-duration:7.5s;animation-delay:-3s}
${D8} .sgmoon{position:absolute;right:26px;top:calc(var(--tb,62px) + 18px);width:26px;height:26px;fill:#EFE3D0;opacity:.9}
${D8} .sgsun,${D8} .sgglow{transition:transform 1.6s cubic-bezier(.22,.8,.24,1)}
@keyframes d8drift{from{transform:translate3d(0,0,0)}to{transform:translate3d(-640px,0,0)}}
@keyframes d8tw{from{opacity:.25}to{opacity:.9}}
${D8}[data-motion="off"] :is(.sgc,.sgst2 g){animation:none}
@media (prefers-reduced-motion:reduce){${D8} :is(.sgc,.sgst2 g){animation:none}}

/* the big Today tile: one fixed frame, four rows, nothing can land on anything else */
${D8} #view .sgt.big{position:relative!important;display:block!important;height:186px!important;padding:0!important;overflow:hidden}
${D8} #view .sgt.big .sgin{position:absolute!important;inset:15px 16px 14px!important;height:auto!important;display:grid!important;grid-template-columns:minmax(0,1fr)!important;grid-template-rows:auto auto minmax(0,1fr) auto!important;row-gap:0;text-align:left}
${D8} #view .sgt.big .l{grid-area:1/1!important;margin:0!important;font:500 13.5px/1.2 var(--sgf)!important}
${D8} #view .sgt.big .n{grid-area:2/1!important;margin:6px 0 0!important;align-self:start!important;font-size:42px!important;line-height:1!important}
${D8} #view .sgt.big .v{grid-area:3/1!important;margin:6px 0 0!important;align-self:start!important;min-width:0;max-width:100%;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;font:600 13.5px/1.25 var(--sgf)!important;order:0!important}
${D8} #view .sgt.big .v small{display:inline-block;margin-right:6px;font:500 12px var(--sgf);color:var(--paper-sub);opacity:.85}
${D8} #view .sgt.big .sgwk{grid-area:4/1!important;order:0!important;margin:0!important;height:54px!important;display:flex!important;align-items:flex-end;gap:5px;width:100%}
${D8} #view .sgt.big:not(.wk) .sgin{grid-template-rows:auto minmax(0,1fr) auto auto!important}
${D8} #view .sgt.big:not(.wk) .n{grid-area:3/1!important;align-self:end!important;font-size:50px!important}
${D8} #view .sgt.big:not(.wk) .v{grid-area:4/1!important}
${D8} #view .sgt.big .sgring{position:absolute!important;right:0;top:0;width:56px;height:56px}
${D8} .sgwk .bar{border-radius:5px}
/* numerals set in dots, the way a timer shows them */
${D8} #view .sgt.big .n,${D8} #view .sgt.kc .n{font-family:"Doto8",var(--sgf)!important;letter-spacing:.01em!important;font-weight:900!important}

/* calendar: flat event blocks with a colour rail, lighter numerals, a raised card */
${D8} .wk.card-s{background:linear-gradient(180deg,color-mix(in srgb,var(--ink) 4%,var(--surface)),var(--surface) 120px);box-shadow:inset 0 1px 0 color-mix(in srgb,var(--ink) 9%,transparent),0 1px 2px rgb(0 0 0 / .3),0 18px 30px -22px rgb(0 0 0 / .8)}
${D8} .wk .blk{background:color-mix(in srgb,var(--c1,#9B95E8) 24%,var(--surface2))!important;color:var(--ink)!important;box-shadow:none!important;border-left:3px solid var(--c1,#9B95E8);border-radius:var(--r-xs);padding:4px 5px 4px 6px;font-weight:600}
${D8} .wk .blk .bt{-webkit-line-clamp:2;line-clamp:2;overflow-wrap:normal;word-break:normal}
${D8} .wk .wcol .blk:not(.wide) .bt{display:block;white-space:nowrap;text-overflow:clip;-webkit-mask:linear-gradient(90deg,#000 72%,transparent);mask:linear-gradient(90deg,#000 72%,transparent)}
${D8} .wk .wcol.on{background:color-mix(in srgb,var(--ink) 5%,transparent)!important}
${D8} .mgrid .mh,${D8} .wk-head .wd span{text-transform:none;letter-spacing:0;font:500 12px var(--sgf);color:var(--muted)}
${D8} .mgrid .mc b.num,${D8} .wk-head .wd b.num{font-weight:600!important;letter-spacing:-.01em!important}
${D8} .mgrid .mc .dots{height:5px;gap:3px;width:100%;justify-content:center}
${D8} .mgrid .mc .dots i{width:5px;height:5px;flex:none;background:var(--c1,var(--muted));box-shadow:none;border:0}
${D8} .mgrid .mc .dots i.due{background:var(--accent)}
${D8} .mgrid .mc.today,${D8} .wk-head .wd.today{box-shadow:0 1px 2px rgb(0 0 0 / .35),0 8px 14px -8px rgb(0 0 0 / .7)}
${D8} .mgrid .mc.out b{opacity:.45}
</style>`);

/* Designs: complete looks layered on the Signal structure. Each design is one file in src/designs/ that registers itself in
   DESIGNS and injects CSS scoped to html:root[data-skin="signal"][data-design="<id>"]. The choice is kept on this phone only. */
const DESIGNS={signal:{name:'Signal',note:'Dusk ridgeline, orange sun',sw:['#161616','#232323','#FF5A1F','#F5F3EE']}};
function DZ(){let id='signal';try{id=localStorage.getItem('lifeDesign')||'signal'}catch(e){}return DESIGNS[id]?id:'signal'}
function dzSel(id){return`html:root[data-skin="signal"][data-design="${id}"]`}
function dzApply(){const id=DZ(),R=document.documentElement;R.dataset.design=id;
  try{const m=document.querySelector('meta[name="theme-color"]'),c=DESIGNS[id].chrome;if(m&&c&&skinOn())m.content=c}catch(e){}}
function dzSet(id){if(!DESIGNS[id])return;try{localStorage.setItem('lifeDesign',id)}catch(e){}
  try{if(!skinOn())setLook('skin','signal')}catch(e){}
  dzApply();for(const k in VIEWS)delete VIEWS[k];try{render(false)}catch(e){console.error(e)}}
/* the headline block every scene carries: the date on Today, the tab title elsewhere */
function dzHead(k){
  if(k==='today'){const d=new Date();let due=0;try{due=db.entries.filter(e=>(e.type==='task'||e.type==='reminder')&&!e.done&&e.due&&dayDiff(e.due)<=0).length}catch(e){}
    return`<header class="sgh"><span class="sgl"><i>${esc(d.toLocaleDateString('en-US',{weekday:'long'}))}</i></span><span class="sgl sg2"><i>${d.getDate()} ${esc(d.toLocaleDateString('en-US',{month:'long'}))}</i></span></header>`
      +(due?`<button class="sgpill" data-goto="mind:reminder"><b>${due}</b>due today</button>`:'')}
  return`<header class="sgh"><span class="sgl"><i>${esc(TABS[k].title)}</i></span></header>`}
/* wrap a design's own backdrop in the frame the rest of the skin expects */
function dzScene(k,inner){return`<div class="sgscene dz" data-k="${k}">${inner||''}<div class="sghd">${dzHead(k)}</div></div><div class="sgcap"><i></i></div>`}
{const _s=sgScene;sgScene=function(k){const d=DESIGNS[DZ()];if(d&&d.scene){try{const h=d.scene(k);if(h)return h}catch(e){console.error(e)}}return _s.apply(this,arguments)}}
/* a design's opening: the engine owns the bookkeeping, the design owns the picture.
   intro(el, api) draws into the full-screen overlay `el` and returns how long it runs, in ms.
   api: {W,H,A(node,keyframes,opts),reveal(delay) = bring the page in underneath,preview} */
function dzIntro(preview,fn){
  if(document.getElementById('ix3')||document.getElementById('sgx'))return;
  const R=document.documentElement,el=document.createElement('div');el.id='sgx';el.className='dzx';el.setAttribute('aria-hidden','true');
  document.body.appendChild(el);{const b0=document.getElementById('boot0');if(b0)b0.remove()}
  R.classList.remove('ix-on','ix-run');window.__ixLive=true;
  try{splashBg.style.display='none';splash.style.display='none'}catch(e){}
  if(!preview){SC.style.opacity='1';SC.style.transition='none'}
  let fin=false;const done=()=>{if(fin||window.__ixHold)return;fin=true;el.remove();R.classList.remove('ix-run');window.__ixLive=false;
    if(window.__ixPend){window.__ixPend=false;setTimeout(()=>render(false),60)}
    const h=document.getElementById('hi');if(h){h.style.transition='';h.style.opacity='';h.style.visibility=''}
    if(!preview){SC.style.transition='';setTimeout(endSplash,200)}};
  const A=(n,k,o)=>{try{return n&&n.animate(k,o)}catch(e){return null}};
  const api={W:innerWidth,H:innerHeight,A,preview,reveal:(delay)=>{try{const p=document.querySelector('#view .pane');if(p)sgArrive(p,null,delay||0,true)}catch(e){}}};
  requestAnimationFrame(()=>requestAnimationFrame(()=>{let ms=1200;try{ms=Math.max(300,Math.min(4000,+fn(el,api)||1200))}catch(e){console.error(e);ms=0}setTimeout(done,ms)}));
  setTimeout(done,5200)}
{const _r=sgRun;sgRun=function(preview){const d=DESIGNS[DZ()];if(d&&d.intro)return dzIntro(preview,d.intro);return _r.apply(this,arguments)}}
/* the picker */
function openDesigns(){const cur=DZ();NAV_DIR=1;
  openSheet(`${sheetHead('<em>Design</em>')}<p class="small" style="margin:0 2px 12px;color:var(--muted)">Each one changes colours, type, surfaces, the backdrop and the opening. Your data and where things are stay the same.</p>
    <div class="dzl">${Object.entries(DESIGNS).map(([id,d])=>`<button class="dzr" data-dz="${id}" aria-pressed="${id===cur}"><span class="dzs" style="background:${d.sw[0]}"><i style="background:${d.sw[1]}"></i><i style="background:${d.sw[2]}"></i><i style="background:${d.sw[3]}"></i></span><span class="dzn"><b>${esc(d.name)}</b><small>${esc(d.note||'')}</small></span><span class="dzc">${id===cur?'On':''}</span></button>`).join('')}</div>
    <div class="sh-actions"><button class="secondary" data-introplay style="flex:1">Play the opening</button></div>`)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-dz],[data-dzopen]');if(!b)return;e.preventDefault();
  if(b.dataset.dzopen!=null){openDesigns();return}
  dzSet(b.dataset.dz);openDesigns();toast(`${DESIGNS[DZ()].name} is on`)});
{const _os=openSettings;openSettings=function(){const r=_os.apply(this,arguments);try{const g=document.querySelector('.sheet .set-grp');if(g&&!document.getElementById('dzOpen'))g.insertAdjacentHTML('beforebegin',`<button id="dzOpen" class="dzo" data-dzopen><span><b>Design</b><small>${esc(DESIGNS[DZ()].name)} · ${Object.keys(DESIGNS).length} to choose from</small></span>${ic('chev','i chev r')}</button>`)}catch(e){}return r}}
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dzcss">
.dzl{display:grid;gap:8px}
.dzr{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:14px;min-height:68px;padding:8px 16px 8px 8px;border-radius:var(--r-m);background:var(--surface2);text-align:left;color:var(--ink)}
.dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--accent)}
.dzs{width:74px;height:52px;border-radius:var(--r-s);display:flex;align-items:flex-end;gap:5px;padding:8px;box-shadow:inset 0 0 0 1px rgb(128 128 128 / .25)}
.dzs i{flex:1;height:100%;border-radius:5px}.dzs i:nth-child(2){height:62%}.dzs i:nth-child(3){height:34%}
.dzn{display:grid;min-width:0}.dzn b{font:600 16px var(--ui)}.dzn small{font:500 13px var(--ui);color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dzc{font:600 13px var(--ui);color:var(--accent)}
.dzo{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:60px;margin:0 0 14px;padding:10px 16px;border-radius:var(--r-m);background:var(--surface2);color:var(--ink);text-align:left}
.dzo span{display:grid}.dzo b{font:600 16px var(--ui)}.dzo small{font:500 13px var(--ui);color:var(--muted)}
#sgx.dzx{position:fixed;inset:0;z-index:2147483500;overflow:hidden;pointer-events:none;contain:strict}
html:root[data-skin="signal"] .sgscene.dz{background:var(--bg)}
</style>`);
try{const m=/[#&]design=([a-z0-9-]+)/.exec(location.hash);if(m&&DESIGNS[m[1]])localStorage.setItem('lifeDesign',m[1])}catch(e){}
dzApply();

/* after every design has registered: honour a #design= link and apply the saved choice */
try{const m=/[#&]design=([a-z0-9-]+)/.exec(location.hash);if(m&&DESIGNS[m[1]])localStorage.setItem('lifeDesign',m[1])}catch(e){}
dzApply();

/* ===================== boot ===================== */
load();try{if(!LOCKED_BLOB&&typeof syncBase==='function')syncBase()}catch(e){}
try{(window.AFTER_LOAD||[]).forEach(f=>{try{f()}catch(e){}})}catch(e){}
const splash=document.getElementById('splash'),splashBg=document.getElementById('splashBg');
if(!LOCKED_BLOB&&(db.settings.intro||'orbit')!=='classic')document.documentElement.classList.add('ix-boot');else document.documentElement.classList.add('ix-classic');
let NOINTRO=false;try{NOINTRO=sessionStorage.getItem('lifeNoIntro')==='1';sessionStorage.removeItem('lifeNoIntro')}catch(e){}
SPLASHING=!(noMotion()||LOCKED_BLOB||NOINTRO);
if(!LOCKED_BLOB&&db.settings.startTab&&TABS[db.settings.startTab])state.tab=db.settings.startTab;
if(LOCKED_BLOB){db.settings={...DEF,lockMin:LOCKED_BLOB.lockMin||5};showLock('unlock')}
else{applyLay(false);applyLook();render(false)}
function endSplash(){document.documentElement.classList.add('rings-on','booted');document.documentElement.classList.remove('ix-boot');if(!splash.isConnected&&!SPLASHING)return;splash.remove();splashBg.remove();const h=$('#hi');if(h)h.style.visibility='';flushAfterSplash()}
if(noMotion()||LOCKED_BLOB||NOINTRO){endSplash()}
else runSplash();
handleHash();
/* notification taps while Life is already open only change the #fragment */
addEventListener('hashchange',()=>handleHash());
afterSplash(()=>{dailySnap();adaptCheck()});
afterSplash(()=>setTimeout(()=>{if(!$('#lock')&&syncOn()){refreshStatus();loadExt();loadMail();loadHealth();cloudBackup(false);pushSchedule(false)}},300));
afterSplash(()=>setTimeout(loadFoods,1500));
