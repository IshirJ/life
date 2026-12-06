import asyncio,subprocess,sys,time
from playwright.async_api import async_playwright
SEED=open('/home/claude/t5/seed.js').read()
async def main():
  srv=subprocess.Popen([sys.executable,'-m','http.server','8770','-d','/home/claude/life'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
  try:
    async with async_playwright() as p:
      b=await p.chromium.launch()
      # A: fresh visit, own worker, offline reload
      ctx=await b.new_context(**p.devices['iPhone 14']);pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
      await pg.add_init_script(SEED);await pg.goto('http://localhost:8770/next/');await pg.wait_for_timeout(2500)
      print('A registered scope:',await pg.evaluate("navigator.serviceWorker.getRegistration('./').then(r=>r&&r.scope)"))
      await pg.reload();await pg.wait_for_timeout(1500);print('A controlled by:',await pg.evaluate("navigator.serviceWorker.controller&&navigator.serviceWorker.controller.scriptURL"))
      await ctx.set_offline(True);await pg.reload();await pg.wait_for_timeout(1500)
      print('A offline: tabbar=',await pg.evaluate("!!document.querySelector('.tabbar')"),'title=',await pg.evaluate("(document.querySelector('h1.title')||{}).textContent"),'font ok=',await pg.evaluate("document.fonts.check('16px Archivo')"),'errs',errs[:3])
      print('A caches:',await pg.evaluate("caches.keys()"));await ctx.close()
      # B: the classic app's worker controls the origin first, then /next/ is opened
      ctx=await b.new_context(**p.devices['iPhone 14']);pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
      await pg.add_init_script(SEED);await pg.add_init_script("sessionStorage.setItem('lifeNoIntro','1')")
      await pg.goto('http://localhost:8770/index.html');await pg.wait_for_timeout(6000)
      print('B root worker:',await pg.evaluate("navigator.serviceWorker.controller&&navigator.serviceWorker.controller.scriptURL"))
      await pg.goto('http://localhost:8770/next/');await pg.wait_for_timeout(1200)
      print('B first paint is classic page served at /next/?',await pg.evaluate("!!document.getElementById('boot0')||!document.querySelector('.tabbar')"))
      await pg.wait_for_timeout(8000)
      print('B after handover: tabbar=',await pg.evaluate("!!document.querySelector('.tabbar')"),'controller=',await pg.evaluate("navigator.serviceWorker.controller&&navigator.serviceWorker.controller.scriptURL"),'url',pg.url)
      print('B entries visible to new shell:',await pg.evaluate("typeof db!=='undefined'&&db.entries.length"))
      await pg.goto('http://localhost:8770/index.html');await pg.wait_for_timeout(3000);print('B classic still loads:',await pg.evaluate("typeof render==='function'&&db.entries.length"),'caches',await pg.evaluate("caches.keys()"))
      await ctx.close();await b.close()
  finally: srv.terminate()
asyncio.run(main())
