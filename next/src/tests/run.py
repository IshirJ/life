"""Full verification: every primary screen in light and dark, the main flows, target-size + contrast + console audits, cross-version data check."""
import asyncio,subprocess,sys,time,json,os
from playwright.async_api import async_playwright
PORT=8767;OUT='/home/claude/t5';SEED=open(OUT+'/seed.js').read();AUD=open(OUT+'/audit.js').read()
SCREENS=[('today',"open('today')"),('plan-day',"(NAV.seg.plan='day',open('plan'))"),('plan-agenda',"(NAV.seg.plan='agenda',open('plan'))"),('plan-month',"(NAV.seg.plan='month',open('plan'))"),('plan-todo',"(NAV.seg.plan='todo',open('plan'))"),
 ('body-food',"(NAV.seg.body='food',open('body'))"),('body-train',"(NAV.seg.body='train',open('body'))"),('body-weight',"(NAV.seg.body='weight',open('body'))"),('body-rhythm',"(NAV.seg.body='rhythm',open('body'))"),
 ('life',"open('life')"),('classes',"open('life','classes')"),('grades',"open('life','grades')"),('gclass',"open('life','gclass',gradeClasses()[1].id)"),('cards',"open('life','cards')"),('projects',"open('life','projects')"),('project',"open('life','project',of('project')[0].id)"),
 ('jobs',"open('life','jobs')"),('job',"open('life','job',of('job')[0].id)"),('money',"open('life','money')"),('notes',"open('life','notes')"),('trips',"open('life','trips')"),('trip',"open('life','trip',of('trip')[0].id)"),('focus',"open('life','focus')"),
 ('review',"open('life','review')"),('insights',"open('life','insights')"),('campus',"open('life','bus')"),('timeline',"(NAV.tlDay=today(),open('today','timeline'))"),('injury',"open('body','injury',of('injury')[0].id)"),('settings',"open('life','settings')"),
 ('sheet-capture',"capOpen('add')"),('sheet-capture-typed',"(capOpen('add'),qs('#capQ').value='task email Bansal fri',qs('#capQ').dispatchEvent(new Event('input')))"),('sheet-search',"(capOpen('find'),qs('#capQ').value='capstone',qs('#capQ').dispatchEvent(new Event('input')))"),
 ('sheet-task',"(closeAll(),openForm('task'))"),('sheet-reminder',"(closeAll(),openForm('reminder'))"),('sheet-meeting',"(closeAll(),openForm('meeting'))"),('sheet-class',"(closeAll(),openForm('class'))"),('sheet-food',"ACT['food.log']()"),('sheet-caffeine',"(closeAll(),ACT['caf.open']())"),
 ('sheet-workout',"(closeAll(),WKS=null,ACT['wk.start']({dataset:{tpl:'tp1'}}))"),('sheet-coach',"(closeAll(),WKS=null,ACT['coach.open']())"),('sheet-nutrients',"(closeAll(),ACT['mic.open']())"),('sheet-habits',"(closeAll(),ACT['habit.manage']())"),('sheet-study',"(closeAll(),ACT['cards.study']())"),
 ('sheet-passcode',"(closeAll(),ACT['lock.open']())"),('sheet-progress',"(closeAll(),ACT['ex.progress']())"),('sheet-jarvis',"(closeAll(),ACT['jarvis.open']())"),('lock',"(closeAll(),lockScreen('set1'))")]
async def main():
  srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'-d','/home/claude/life'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
  rep={'errors':[],'small':{},'contrast':{},'overflow':[],'flows':{}}
  try:
    async with async_playwright() as p:
      b=await p.chromium.launch()
      for theme in ['light','dark']:
        ctx=await b.new_context(**p.devices['iPhone 14'],service_workers='block');pg=await ctx.new_page()
        pg.on('pageerror',lambda e:rep['errors'].append('PAGEERR '+str(e)[:240]));pg.on('console',lambda m:rep['errors'].append('CONSOLE '+m.text[:240]) if m.type=='error' else None)
        await pg.add_init_script(SEED);await pg.add_init_script(f"try{{localStorage.setItem('lifeNext.theme','\"{theme}\"');localStorage.setItem('lifeNext.hints','{{}}')}}catch(e){{}}")
        await pg.goto(f'http://localhost:{PORT}/next/index.html');await pg.wait_for_timeout(900)
        for name,js in (SCREENS if not os.environ.get('FLOWS') else []):
          await pg.evaluate("()=>{const l=document.querySelector('#lock');if(l)l.remove()}")
          await pg.evaluate(js);await pg.wait_for_timeout(520)
          a=await pg.evaluate(AUD)
          if a['small']:rep['small'][f'{theme}:{name}']=a['small']
          if a['contrast']:rep['contrast'][f'{theme}:{name}']=a['contrast']
          if a['overflowX']:rep['overflow'].append(f'{theme}:{name}')
          await pg.screenshot(path=f'{OUT}/{theme}-{name}.png')
          if not name.startswith('sheet') and name!='lock':
            await pg.screenshot(path=f'{OUT}/full/{theme}-{name}.png',full_page=False) if False else None
        await pg.evaluate("()=>{const l=document.querySelector('#lock');if(l)l.remove();closeAll()}")
        if theme=='light': await flows(pg,rep)
        await ctx.close()
      await b.close()
  finally: srv.terminate()
  json.dump(rep,open(OUT+'/report.json','w'),indent=1)
  print('console/page errors:',len(rep['errors']),rep['errors'][:6]);print('small targets:',sum(len(v) for v in rep['small'].values()));
  for k,v in list(rep['small'].items())[:14]:print('  ',k,v[:4])
  print('contrast fails:',sum(len(v) for v in rep['contrast'].values()))
  for k,v in list(rep['contrast'].items())[:14]:print('  ',k,v[:4])
  print('overflowX:',rep['overflow']);print('flows:');[print('  ',k,v) for k,v in rep['flows'].items()]
async def flows(pg,rep):
  F=rep['flows'];ev=pg.evaluate
  async def n(t): return await ev(f"of('{t}').length")
  # 1 add each entry type through its form
  vals={'class':{'title':'Test class','start':'11:00','end':'11:50'},'task':{'title':'Flow task','due':await ev('today()')},'meeting':{'title':'Flow meeting','time':'18:30'},'project':{'title':'Flow project'},'weight':{'value':'181.4'},'injury':{'title':'Knee','pain':'2'},'idea':{'title':'Flow idea'},'note':{'title':'Flow note','notes':'body'},'reminder':{'title':'Flow reminder','time':'21:00'},'scrap':{'notes':'flow scrap'},'job':{'title':'FlowCo','role':'Analyst'},'expense':{'title':'Flow lunch','amount':'9.5'},'trip':{'title':'Flow trip','place':'DC'},'folder':{'title':'Flow folder'},'focus':{'title':'Manual focus','minutes':'25'}}
  for t,v in vals.items():
    before=await n(t);await ev(f"(closeAll(),openForm('{t}',null,null,true))");await pg.wait_for_timeout(450);print('form',t,flush=True)
    for k,x in v.items(): await pg.fill(f'#eform [name="{k}"]',x)
    if t=='class': await pg.click('#eform .days button >> nth=1')
    if t=='reminder': await pg.select_option('#eform [name="importance"]','Urgent')
    await pg.click('[data-act="form.save"]');await pg.wait_for_timeout(350);F['add '+t]='ok' if await n(t)==before+1 else 'FAIL'
  F['reminder urgency stored']=await ev("(()=>{const r=of('reminder').find(e=>e.title==='Flow reminder');return r.importance+'/'+r.urg})()")
  # 2 complete + undo from Today
  await ev("open('today')");await pg.wait_for_timeout(400);tid=await ev("of('task').find(e=>e.title==='Flow task').id")
  await pg.click(f'[data-act="e.done"][data-id="{tid}"]');await pg.wait_for_timeout(600);d1=await ev(f"!!find('{tid}').done")
  await pg.click('.toast button');await pg.wait_for_timeout(400);d2=await ev(f"!!find('{tid}').done");F['complete then undo']=f'done={d1} after undo={d2}'
  # 3 delete + undo
  await ev(f"openForm(null,'{tid}')");await pg.wait_for_timeout(350);await pg.click('.sheet.on [data-act="e.del"]');await pg.wait_for_timeout(350);g1=await ev(f"!!find('{tid}')");await pg.click('.toast button');await pg.wait_for_timeout(300);F['delete then undo']=f'gone={not g1} restored={await ev(f"!!find(\'{tid}\')")}'
  # 4 natural-language capture
  for txt,typ in [('task read chapter 4 tomorrow','task'),('40g protein','food'),('spent 7.25 coffee','expense'),('remind me to stretch at 9pm','reminder'),('weight 180.2','weight'),('meeting study group tue 3pm','meeting')]:
    before=await n(typ);await pg.click('.fab');await pg.wait_for_timeout(350);await pg.fill('#capQ',txt);await pg.wait_for_timeout(150);await pg.press('#capQ','Enter');await pg.wait_for_timeout(450);F['capture "'+txt+'"']='ok' if await n(typ)==before+1 else 'FAIL'
  cb=await ev("cafLog().length");await pg.click('.fab');await pg.wait_for_timeout(300);await pg.fill('#capQ','coffee');await pg.press('#capQ','Enter');await pg.wait_for_timeout(400);F['capture "coffee" -> caffeine']='ok' if await ev("cafLog().length")==cb+1 else 'FAIL'
  await pg.click('.fab');await pg.wait_for_timeout(300);await pg.fill('#capQ','grades');await pg.press('#capQ','Enter');await pg.wait_for_timeout(400);F['command "grades" jumps']=await ev("cur().page")
  # 5 food: search in worker, pick, log, undo
  fb=await n('food');await ev("(NAV.seg.body='food',open('body'))");await pg.click('[data-act="food.log"]');await pg.wait_for_timeout(400)
  t0=time.time();await pg.fill('#flQ','chicken breast');await pg.wait_for_function("()=>{const r=document.querySelector('#flBody .frow .rt');return r&&/chicken/i.test(r.textContent)}",timeout=30000);F['food first search (cold, s)']=round(time.time()-t0,2)
  await pg.wait_for_timeout(2500);t0=time.time();await pg.fill('#flQ','greek yogurt');await pg.wait_for_function("()=>{const r=document.querySelector('#flBody .frow .rt');return r&&/yogurt/i.test(r.textContent)}",timeout=15000);F['food warm search (s)']=round(time.time()-t0,2);F['foods loaded']=await ev("FW.n")
  lag=await ev("()=>new Promise(r=>{const t=performance.now();fwSearch('rice');let worst=0,last=t;const iv=setInterval(()=>{const n=performance.now();worst=Math.max(worst,n-last-16);last=n},16);setTimeout(()=>{clearInterval(iv);r(Math.round(worst))},600)})");F['main-thread stall during search (ms)']=lag
  await pg.click('#flBody .frow >> nth=0');await pg.wait_for_timeout(300);await pg.click('[data-act="fl.add"]');await pg.wait_for_timeout(400);F['log food']='ok' if await n('food')==fb+1 else 'FAIL'
  F['food entry']=await ev("(()=>{const e=of('food').sort((a,b)=>b.created-a.created)[0];return e.title.slice(0,30)+' | '+e.kcal+' kcal | fid='+(e.fid?'y':'n')+' | per100='+(e.per100?'y':'n')})()")
  await pg.click('[data-act="fl.tab"][data-t="quick"]');await pg.fill('[data-form="fl.quick"] [name=title]','Dining bowl');await pg.fill('[data-form="fl.quick"] [name=kcal]','650');await pg.fill('[data-form="fl.quick"] [name=protein]','40');await pg.click('[data-form="fl.quick"] button.btn');await pg.wait_for_timeout(300);F['quick add food']='ok' if await n('food')==fb+2 else 'FAIL'
  await pg.click('[data-act="fl.tab"][data-t="scan"]');await pg.wait_for_timeout(300);await pg.fill('[data-form="fl.code"] [name=code]','041196910759');await pg.click('[data-form="fl.code"] button');await pg.wait_for_timeout(1800);F['barcode offline lookup']=await ev("(document.querySelector('#flBody .frow .rt')||{textContent:'none: '+((document.querySelector('#scanOut')||{}).textContent||'')}).textContent.slice(0,50)")
  await ev("closeAll()")
  # 6 caffeine
  cb=await ev("cafLog().length");await ev("ACT['caf.open']()");await pg.wait_for_timeout(350);await pg.click('[data-act="caf.add"] >> nth=0');await pg.wait_for_timeout(350);c1=await ev("cafLog().length");await pg.click('.toast button');await pg.wait_for_timeout(300);F['log caffeine then undo']=f'{cb}->{c1}->{await ev("cafLog().length")}';await ev("closeAll()")
  # 7 workout
  wb=await n('workout');await ev("(WKS=null,NAV.seg.body='train',open('body'))");await pg.click('[data-act="wk.start"][data-tpl="tp1"]');await pg.wait_for_timeout(400)
  await pg.fill('[data-wkset="0.0.w"]','170');await pg.fill('[data-wkset="0.0.r"]','8');await pg.click('[data-act="wk.sdone"] >> nth=0');await pg.click('[data-act="ex.pick"]');await pg.wait_for_timeout(500);await pg.fill('#exQ','squat');await pg.wait_for_timeout(400);await pg.click('#exL [data-act="ex.add"] >> nth=0');await pg.wait_for_timeout(350)
  nx=await ev("WKS.ex.length");await pg.click('[data-act="wk.finish"]');await pg.wait_for_timeout(400);F['workout: template, edit set, add exercise, finish']=f'exercises={nx} saved={await n("workout")==wb+1} toast="{await ev("(document.querySelector(\'.toast span\')||{}).textContent")}"'
  # 8 habits, focus, settings
  hb=await ev("hCount(habits()[0],today())");await ev("open('today')");await pg.click('[data-act="habit.tap"] >> nth=0');await pg.wait_for_timeout(300);F['habit tap']=f'{hb}->{await ev("hCount(habits()[0],today())")}'
  await ev("open('life','focus')");await pg.fill('#fcLabel','Flow focus');await pg.click('[data-act="focus.start"]');await pg.wait_for_timeout(500);run=await ev("!!FOCUS()");await ev("db.focusNow.pStart-=5*60000");await pg.click('[data-act="focus.rate"][data-n="4"]');await pg.click('[data-act="focus.finish"]');await pg.wait_for_timeout(400);F['focus start/finish']=f'running={run} saved={await ev("of(\'focus\').some(e=>e.title===\'Flow focus\'&&e.minutes>=4.9&&e.rating===4)")}'
  await ev("open('life','settings')");await pg.click('[data-act="set.theme"][data-t="dark"]');await pg.wait_for_timeout(200);th=await ev("document.documentElement.dataset.theme");await pg.click('[data-act="set.theme"][data-t="light"]');await pg.click('[data-act="set.flag"][data-k="clock24"]');await pg.wait_for_timeout(200);c24=await ev("db.settings.clock24");await pg.click('[data-act="set.flag"][data-k="clock24"]');F['settings: theme + 24h']=f'theme->{th} clock24->{c24}'
  await ev("ACT['goals.open']()");await pg.wait_for_timeout(300);await pg.fill('#goalsF [name=protein]','185');await pg.click('[data-act="goals.save"]');await pg.wait_for_timeout(200);F['settings: targets']=await ev("db.settings.protein")
  # 9 grades, cards, money, project step
  await ev("open('life','gclass',gradeClasses()[1].id)");await pg.fill('[data-form="g.add"] [name=name]','Quiz 3');await pg.fill('[data-form="g.add"] [name=score]','18');await pg.fill('[data-form="g.add"] [name=max]','20');await pg.click('[data-form="g.add"] button.btn');await pg.wait_for_timeout(300);F['grades add score']=await ev("gOf(gradeClasses()[1].id).items.some(i=>i.name==='Quiz 3'&&i.score===18)")
  await ev("ACT['cards.study']()");await pg.wait_for_timeout(300);await pg.click('[data-act="study.show"]');await pg.click('[data-act="study.rate"][data-q="4"]');await pg.wait_for_timeout(200);F['flashcard review']=await ev("CARDS().filter(c=>c.reps>=1&&c.last).length>0");await ev("closeAll()")
  eb=await n('expense');await ev("open('life','money')");await pg.fill('[data-form="money.add"] [name=amt]','6.5');await pg.click('[data-form="money.add"] button[value="Food"]');await pg.wait_for_timeout(300);F['money quick log']='ok' if await n('expense')==eb+1 else 'FAIL'
  # 10 passcode: set, lock, wrong, unlock; data intact
  cnt=await ev("db.entries.length");await ev("lockScreen('set1')")
  for _ in range(2):
    for d in '246810'[:6]: await pg.click(f'[data-act="pin.k"][data-n="{d}"]')
    await pg.wait_for_timeout(900)
  await pg.wait_for_timeout(1200);enc=await ev("localStorage.getItem('ishiros.life.v1').startsWith('{\"enc\"')");await ev("lockNowN()");await pg.wait_for_timeout(900);locked=await ev("isLocked()&&db.entries.length===0")
  for d in '111111': await pg.click(f'[data-act="pin.k"][data-n="{d}"]')
  await pg.wait_for_timeout(1500);wrong=await ev("document.querySelector('#lkM').textContent")
  for d in '246810': await pg.click(f'[data-act="pin.k"][data-n="{d}"]')
  await pg.wait_for_timeout(1800);F['passcode set/lock/unlock']=f'encrypted={enc} locked={locked} wrong="{wrong}" unlocked={await ev("!isLocked()&&db.entries.length")}=={cnt}'
  await ev("ACT['lock.off']()");await pg.wait_for_timeout(300);F['passcode off -> plain again']=await ev("localStorage.getItem('ishiros.life.v1').startsWith('{\"entries\"')||!localStorage.getItem('ishiros.life.v1').startsWith('{\"enc\"')")
  # 11 sync stamps + cross-version read: the classic app at the root opens the same document
  F['sync stamps on new entries']=await ev("of('task').filter(e=>e.title==='Flow task').every(e=>e.u>0)&&!!db._ku");nextN=await ev("db.entries.length")
  pg2=await pg.context.new_page();cerr=[];pg2.on('pageerror',lambda e:cerr.append(str(e)[:160]));await pg2.add_init_script("sessionStorage.setItem('lifeNoIntro','1')")
  await pg2.goto(f'http://localhost:{PORT}/index.html');await pg2.wait_for_timeout(3500)
  F['classic app reads the same data']=f'next={nextN} classic={await pg2.evaluate("db.entries.length")} classic sees Flow task={await pg2.evaluate("of(\'task\').some(e=>e.title===\'Flow task\')")} classic errors={cerr[:2]}'
  await pg2.evaluate("(()=>{db.entries.push({id:uid(),type:'task',title:'Written by classic',created:Date.now()});save()})()");await pg2.wait_for_timeout(500);await pg2.close()
  await pg.wait_for_timeout(500);F['new shell sees classic write (live, via storage event)']=await ev("of('task').some(e=>e.title==='Written by classic')")
asyncio.run(main())
