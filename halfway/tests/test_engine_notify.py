"""Notification payloads through the real service worker (CDP push delivery): fixed names, deep-link
routes validated, garbage notices still say who, the private form while the app is locked, and notice keys
gone when the app reopens locked. Uses Chromium's new headless mode (the headless shell has no notifications)."""
import sys, time, json
sys.path.insert(0, '/home/claude/life/halfway/tests')
from playwright.sync_api import BrowserType
_launch = BrowserType.launch
def _with_channel(self, **kw):
    kw.setdefault('channel', 'chromium')
    return _launch(self, **kw)
BrowserType.launch = _with_channel
from harness import paired
from test_engine_lib import settle, me, to_shell, relay_errors

warn = []
with paired() as (pa, pb, errors):
    for t, pg in (('A', pa), ('B', pb)): pg.on('console', lambda m, t=t: m.type in ('warning', 'error') and warn.append(f'{t}: {m.text[:200]}'))
    settle(pa, pb)
    # ---- notifications through the real service worker ----
    pb.context.grant_permissions(['notifications'], origin=pb.evaluate('() => location.origin'))
    cdp = pb.context.new_cdp_session(pb)
    regs = {}
    cdp.on('ServiceWorker.workerRegistrationUpdated', lambda ev: [regs.__setitem__(r['scopeURL'], r['registrationId']) for r in ev['registrations']])
    cdp.send('ServiceWorker.enable')
    for _ in range(20):
        if regs: break
        pb.wait_for_timeout(500)  # lets Playwright dispatch the CDP events (time.sleep doesn't)
    assert regs, 'service worker registered'
    origin = pb.evaluate("() => location.origin")
    reg_id = list(regs.values())[0]

    pa.evaluate("""() => { window.__env = []; const o = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { if (typeof d === 'string' && d.startsWith('{"t":"put"')) window.__env.push(JSON.parse(d).e); return o.call(this, d); }; }""")

    def notice_from_a(t, body, opts):
        """The envelope A really sends (captured on its socket); its push payload is what the relay would send."""
        iid = pa.evaluate("async ([t, b, o]) => { window.__env = []; const it = await (await import('/js/core/sync.js')).putItem(t, b, o); return it.id; }", [t, body, opts])
        for _ in range(40):
            envs = pa.evaluate("() => window.__env.filter(e => e.nt)")
            if envs: break
            pa.wait_for_timeout(250)
        e = envs[-1]
        return {'k': 'msg', 'i': e['id'], 'f': e['dev'], 'nt': e['nt'], **({'e': e['ep']} if e.get('ep') else {})}

    def deliver(payload):
        pb.evaluate("async () => { const r = await navigator.serviceWorker.ready; for (const n of await r.getNotifications()) n.close(); }")
        cdp.send('ServiceWorker.deliverPushMessage', {'origin': origin, 'registrationId': reg_id, 'data': json.dumps(payload)})
        for _ in range(20):
            ns = pb.evaluate("async () => { const r = await navigator.serviceWorker.ready; return (await r.getNotifications()).map(n => ({ title: n.title, body: n.body, url: n.data && n.data.url, tag: n.tag })); }")
            if ns: return ns[-1]
            time.sleep(0.3)
        raise AssertionError('no notification shown')

    n = deliver(notice_from_a('letter', {'lid': 'NoticeLetter00001', 'text': 'x'}, {}))
    assert n['title'] == 'Guppy' and n['body'] == 'Guppy wrote you a letter' and n['url'] == 'letters', n
    n = deliver(notice_from_a('tap', {'ms': 900}, {'url': 'javascript:alert(1)'}))
    assert n['url'] == 'us' and n['tag'] == 'tap' and n['body'] == 'Guppy is thinking of you', n
    n = deliver(notice_from_a('photo', {'f': 'x'}, {'url': 'photos/../../evil'}))
    assert n['url'] == 'us', n
    n = deliver(notice_from_a('hold', {'ms': 1}, {'notice': 'held your hand'}))
    assert n['url'] == 'draw/touch' and n['body'] == 'Guppy held your hand', n
    n = deliver({'k': 'msg', 'i': 'x' * 22, 'f': me(pa)['dev'], 'nt': 'A' * 40})  # garbage notice: who, never what
    assert n['title'] == 'Guppy' and 'your person' not in n['body'].lower(), n
    n = deliver({'k': 'join'})
    assert 'invite code' in n['body'], n
    # app lock on and locked: the phone says who, never what
    pb.evaluate("async () => { const s = await import('/js/core/sync.js'); await s.setPin('123456'); await s.lockNow(); }")
    n = deliver(notice_from_a('letter', {'lid': 'NoticeLetter00002', 'text': 'secret'}, {}))
    assert n['title'] == 'Guppy' and n['body'] == 'Guppy sent you something', n
    pb.reload()  # closed while unlocked earlier, reopened locked: notice keys must not linger
    time.sleep(2)
    assert pb.evaluate("async () => !(await (await import('/js/core/db.js')).kvGet('ntKey'))"), 'notice key gone while locked'
    pb.evaluate("async () => { const s = await import('/js/core/sync.js'); await s.unlock('123456'); await s.clearPin(); }")
    pb.reload(); to_shell(pb)
    print('notifications: names, deep links validated, private while locked')


    errs = [e for e in errors if 'Failed to load resource' not in e and 'Push API in incognito' not in e]  # Chrome's own note: test contexts are incognito
    assert not errs, errs
    assert not relay_errors(warn), relay_errors(warn)
    print('ALL NOTIFICATION TESTS PASSED')
