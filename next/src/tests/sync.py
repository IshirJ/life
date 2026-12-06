"""Sync through the lifted code against a same-origin mock of the worker's /sync endpoint (push, remote change, pull-merge, delete tombstone)."""
import asyncio,sys,time,json,threading,http.server,functools
from playwright.async_api import async_playwright
STATE={'ver':0,'doc':None,'puts':0}
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
  def _j(self,o,code=200):
    b=json.dumps(o).encode();self.send_response(code);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
  def do_GET(self):
    if self.path.startswith('/mock/sync'):
      have=self.path.split('have=')[1] if 'have=' in self.path else None
      if have and int(have)==STATE['ver']:return self._j({'ver':STATE['ver'],'same':True})
      return self._j({'ver':STATE['ver'],'doc':STATE['doc']})
    if self.path.startswith('/mock/'):return self._j({'ok':True,'connections':{},'calendars':[],'events':[],'days':[],'items':[]} if 'inbox' not in self.path else [])
    return super().do_GET()
  def do_PUT(self):
    n=int(self.headers.get('Content-Length',0));body=self.rfile.read(n)
    if self.path.startswith('/mock/sync'):
      o=json.loads(body)
      if o.get('base')!=STATE['ver']:return self._j({'error':'conflict'},409)
      STATE['doc']=o['doc'];STATE['ver']+=1;STATE['puts']+=1;return self._j({'ver':STATE['ver']})
    return self._j({'ok':True})
  do_POST=do_PUT;do_DELETE=do_PUT
SEED=open('/home/claude/t5/seed.js').read()
async def main():
  srv=http.server.ThreadingHTTPServer(('localhost',8771),functools.partial(H,directory='/home/claude/life'));threading.Thread(target=srv.serve_forever,daemon=True).start()
  async with async_playwright() as p:
    b=await p.chromium.launch();ctx=await b.new_context(**p.devices['iPhone 14'],service_workers='block');pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
    await pg.add_init_script(SEED);await pg.add_init_script("localStorage.setItem('ishiros.sync',JSON.stringify({url:location.origin+'/mock',key:'test-key-not-real'}))")
    await pg.goto('http://localhost:8771/next/index.html');await pg.wait_for_timeout(2500)
    print('1 first sync pushed:',STATE['puts']>=1,'server entries',len(STATE['doc']['entries']) if STATE['doc'] else None,'err',await pg.evaluate("SYNCST.err"))
    await pg.evaluate("(()=>{addEntry({type:'task',title:'Made on phone'});refresh()})()");await pg.wait_for_timeout(3500)
    print('2 local add reached server:',any(e.get('title')=='Made on phone' for e in STATE['doc']['entries']),'u stamp',[e.get('u',0)>0 for e in STATE['doc']['entries'] if e.get('title')=='Made on phone'])
    # another device adds one entry, edits a habit count and deletes one entry
    d=STATE['doc'];now=int(time.time()*1000)+5000;victim=[e for e in d['entries'] if e.get('title')=='Renew lease paperwork'][0]
    d['entries']=[e for e in d['entries'] if e['id']!=victim['id']];d.setdefault('tomb',{})[victim['id']]=now
    d['entries'].append({'id':'remote1','type':'task','title':'Made on laptop','created':now,'u':now});STATE['ver']+=1
    await pg.evaluate("syncNow(true)");await pg.wait_for_timeout(2500)
    print('3 pull-merge: remote add',await pg.evaluate("of('task').some(e=>e.title==='Made on laptop')"),'remote delete applied',await pg.evaluate("!of('task').some(e=>e.title==='Renew lease paperwork')"),'local kept',await pg.evaluate("of('task').some(e=>e.title==='Made on phone')"),'err',repr(await pg.evaluate("SYNCST.err")))
    await pg.evaluate("delEntry(of('task').find(e=>e.title==='Made on phone').id,true)");await pg.wait_for_timeout(3500)
    print('4 local delete -> server:',not any(e.get('title')=='Made on phone' for e in STATE['doc']['entries']),'tombstone',len(STATE['doc'].get('tomb',{}))>=2)
    print('5 status text:',await pg.evaluate("syncStatusText()"),'| key shown in page text:',await pg.evaluate("(open('life','settings'),document.body.innerText.includes('test-key-not-real'))"),'errs',errs[:3])
    await b.close()
  srv.shutdown()
asyncio.run(main())
