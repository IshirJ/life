/* ---- worker glue (new): loads the 283k-food list once, answers searches without ever blocking the page ---- */
const ROOT=new URL('../',self.location.href).href;
let ready=null,total=0,done=false;
const SR={IN:'India (IFCT)',US:'USDA',TL:'TempoLife',FNDDS:'USDA FNDDS',FDN:'USDA Foundation',ON:'OpenNutrition',ONR:'OpenNutrition · Restaurant',ONB:'OpenNutrition · Brand',RC:'Restaurant (published nutrition)',RCE:'Restaurant · estimate from typical recipe',VT:'VT Dining (published nutrition)'};
const out=x=>({name:x.n,per100:{k:x.k,p:x.p,f:x.f,c:x.c},grams:x.sg||100,servingG:x.sg||null,servingLabel:x.sl||'',src:SR[x.s]||x.s||'Database',fid:x.id||undefined});
function prep(from){for(let i=from;i<FOODS.length;i++){const x=FOODS[i];x.lcc=' '+fdbCmp(x.lc)+' ';x.lcj=x.lcc.replace(/ /g,'')}}
async function load(){
  const t=await (await fetch(ROOT+'foods.txt')).text();FOODS=[];
  for(const l of t.split('\n')){if(l)FOODS.push(fdbParse(l))}
  prep(0);total=FOODS.length;postMessage({t:'ready',n:total,done:false});
  try{const m=await (await fetch(ROOT+'fdb/meta.json')).json();
    for(let i=0;i<m.bfiles;i++){const r=await fetch(`${ROOT}fdb/b${i}.txt`);if(!r.ok)throw 0;const tt=await r.text(),from=FOODS.length;
      for(const l of tt.split('\n')){if(l)FOODS.push(fdbParse(l))}prep(from);total=FOODS.length;postMessage({t:'ready',n:total,done:i===m.bfiles-1});await new Promise(r=>setTimeout(r,0))}
    done=true}catch(e){postMessage({t:'ready',n:total,done:false,partial:true})}
}
onmessage=async e=>{const m=e.data;
  if(m.t==='load'){ready=ready||load().catch(()=>{ready=null;postMessage({t:'fail'})});return}
  if(m.t==='search'){ready=ready||load().catch(()=>{ready=null});if(!FOODS){await ready}
    let res=[];try{res=FOODS?searchFoods(m.q).map(out):[]}catch(x){}
    postMessage({t:'res',id:m.id,q:m.q,res,n:total,done})}
};
