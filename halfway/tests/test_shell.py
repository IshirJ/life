"""The app shell: everything outside the five tabs.

Covers (each one a bug that was fixed, so it stays fixed):
- join: malformed code -> inline error (no toast over the keys), messy pasted code is normalised,
  unknown/expired code (404) -> inline error; Enter submits
- invite: titled with the partner's name (never "your person"); Copy shows "Copied"; device/new-phone screens have Back
- waiting for approval can be left ("Use a different code") and stops polling
- opening animation never takes input (pointer-events none) and a tap skips it
- offline pill floats over the page (no 28px layout shift), appears only for real outages, says "Back online"
- dock: tap direction (forward enters from the right, back from the left), drag the pill to switch,
  touch swipe both ways with the right slide direction, edge swipe springs back
- onboarding/safety/lock screens tear the mounted tab down (a hash change can't render a tab behind them)
- settings: switches flip in place (sheet stays open), PIN set with mismatch error, lock screen shows wrong PIN
  inline, 5 wrong PINs -> greyed pad + countdown that survives a reload, PIN cleared
- backup export (passphrase mismatch error, download) and import (wrong passphrase inline error, then restore)
- sheets: glass, Escape closes, pull-down closes, a closing sheet is not counted as .sheet
- notification deep links (#letters/l:<id>, #draw/touch, #plans, #photos, #us) via SW message and hash
- update banner when a new version lands while you're typing (version.json is routed, never rewritten)
- device removal from settings animates the row out and the removed phone is told
- 375x667 and dark mode screenshots of the shell screens
- one sheet on screen at a time: reopening while the old one slides out leaves one sheet (Us pinned note),
  a sheet opened from Settings (PIN) tucks Settings away and Settings comes back when it closes
- hidden routes light their parent dock tab (quiz/plans -> Together, about -> Us) with aria-current and the pill
- offline pill shows within 2 s of losing the connection, overlays (no layout shift), stays, says Back online
- Settings profile row shows the fixed nick (Guppy/Muffy), never the real first name
- unknown routes (#nonsense) fall back to #us
- toasts move to the top while a full-screen viewer is open (body.has-overlay / .pv-open / .lt-view)
Run: python3 tests/test_shell.py  (dev server on 127.0.0.1:8787)
"""
import sys, time, re, json
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired, _ctx, fill_profile, URL
from playwright.sync_api import sync_playwright

OUT = '/tmp/shell_'
NET_404 = 'status of 404'  # the browser logs the relay's 404 for a wrong code as a console error


def shot(pg, name):
    pg.evaluate("() => document.querySelectorAll('.rv').forEach(n => n.classList.add('in'))")
    pg.screenshot(path=f'{OUT}{name}.png')


def later(pg):
    time.sleep(3.2)
    if pg.get_by_role('button', name='Later').count(): pg.get_by_role('button', name='Later').click()
    pg.locator('.sheet').wait_for(state='detached', timeout=3000)


def touch_swipe(pg, x0, x1, y=420, steps=8, dt=0.016):
    cdp = pg.context.new_cdp_session(pg)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x0, 'y': y}]})
    for i in range(1, steps + 1):
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x0 + (x1 - x0) * i / steps, 'y': y}]})
        time.sleep(dt)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    cdp.detach()


def active_tab(pg):
    return pg.evaluate("() => document.querySelector('.dock button.on')?.dataset.id")


def screen_class(pg):
    return pg.evaluate("() => document.querySelector('#main > .screen')?.className")


# ---------------------------------------------------------------- solo: first launch, join, invite, intro, offline
with sync_playwright() as p:
    b = p.chromium.launch()
    for scheme in ('light', 'dark'):
        c = b.new_context(viewport={'width': 375, 'height': 667}, device_scale_factor=2, is_mobile=True, has_touch=True, color_scheme=scheme,
                          user_agent=p.devices['iPhone SE']['user_agent'])
        pg = c.new_page(); pg.goto(URL); pg.get_by_role('button', name='Create our space').wait_for(); time.sleep(1.2)
        shot(pg, f'welcome_375_{scheme}')
        c.close()

    ctx = _ctx(p, b, 'Asia/Dubai'); pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: m.type == 'error' and NET_404 not in m.text and errs.append(m.text))
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL)
    pg.get_by_role('button', name='I have a code').click()
    inp = pg.get_by_placeholder('HW-XXXXXX-XXXXXXX-XXXXXXX')
    pg.get_by_role('button', name='Join').click()
    assert 'Paste the code first' in pg.locator('.onb-err').inner_text()
    inp.fill('hello there'); inp.press('Enter')
    assert "doesn't look like a Halfway code" in pg.locator('.onb-err').inner_text()
    assert pg.locator('.toast').count() == 0, 'join errors must be inline, not a toast'
    inp.fill('x')
    assert pg.locator('.onb-err').count() == 0 or pg.locator('.onb-err').inner_text() == '', 'typing clears the error'
    # messy paste: lower case, spaces, no dashes -> normalised; unknown code -> 404 -> inline
    inp.fill(' hw aaaaaa aaaaaaa aaaaaaa ')
    pg.get_by_role('button', name='Join').click()
    pg.locator('.onb-err', has_text="isn't valid or has expired").wait_for(timeout=10000)
    assert inp.input_value() == 'HW-AAAAAA-AAAAAAA-AAAAAAA', inp.input_value()
    assert pg.get_by_role('button', name='Join').is_enabled()
    shot(pg, 'join_wrong')
    assert pg.evaluate("() => import('/js/app.js').then(m => m.normalizeCode('hwabcdefABCDEFGabcdefg'))") == 'HW-ABCDEF-ABCDEFG-ABCDEFG'
    pg.get_by_role('button', name='Back').click()

    # create + invite
    pg.get_by_role('button', name='Create our space').click()
    fill_profile(pg, 'Ishir', 'Dubai')
    pg.get_by_placeholder("City you're in now").press('Enter')  # Enter submits
    pg.locator('.invite-code').wait_for(timeout=15000)
    assert pg.locator('h1.screen-title').inner_text() == 'Invite Muffy'
    body = pg.locator('#app').inner_text()
    assert 'your person' not in body.lower() and 'your partner' not in body.lower(), body
    code = pg.locator('.invite-code').get_attribute('aria-label')
    pg.get_by_role('button', name='Copy').click()
    pg.get_by_role('button', name='Copied').wait_for(timeout=3000)
    assert pg.evaluate("() => navigator.clipboard.readText()") == code
    shot(pg, 'invite')

    # a phone enters a code whose creator isn't around -> waiting screen -> can leave it
    ctx3 = _ctx(p, b, 'Asia/Dubai'); p3 = ctx3.new_page(); p3.goto(URL)
    p3.get_by_role('button', name='Create our space').click(); fill_profile(p3, 'Other', 'Dubai')
    p3.get_by_role('button', name='Create space').click(); p3.locator('.invite-code').wait_for(timeout=15000)
    code3 = p3.locator('.invite-code').get_attribute('aria-label'); ctx3.close()
    ctx2 = _ctx(p, b, 'Europe/Madrid'); p2 = ctx2.new_page()
    p2.on('pageerror', lambda e: errs.append('p2 ' + str(e)))
    p2.goto(URL); p2.get_by_role('button', name='I have a code').click()
    p2.get_by_placeholder('HW-XXXXXX-XXXXXXX-XXXXXXX').fill(code3.lower().replace('-', ' '))
    p2.get_by_role('button', name='Join').click()
    p2.get_by_text('Connecting you').wait_for(timeout=10000)
    shot(p2, 'waiting')
    p2.get_by_role('button', name='Use a different code').click()
    p2.get_by_placeholder('HW-XXXXXX-XXXXXXX-XXXXXXX').wait_for()
    assert p2.evaluate("() => new Promise(r => { const q = indexedDB.open('halfway'); q.onsuccess = () => { const t = q.result.transaction('kv').objectStore('kv').get('joining'); t.onsuccess = () => r(t.result ?? null); }; })") is None
    ctx2.close()

    # the opening animation never takes input: a tap on the dock lands while it plays
    pg.get_by_role('button', name='Start using Halfway').click()
    pg.locator('nav.dock').wait_for()
    pg.locator('.intro').wait_for(state='attached', timeout=3000)
    assert pg.evaluate("() => getComputedStyle(document.querySelector('.intro')).pointerEvents") == 'none'
    time.sleep(0.3)
    shot(pg, 'intro')
    pg.locator('nav.dock button[data-id=letters]').click()
    assert active_tab(pg) == 'letters', 'tap during the intro must reach the page'
    pg.locator('.intro').wait_for(state='detached', timeout=2000)  # and it skipped straight to the end
    pg.locator('nav.dock button[data-id=us]').click(); time.sleep(0.8)

    # offline pill: floats, no layout shift, only after a real outage, then "Back online"
    for _ in range(150):
        if pg.evaluate("() => import('/js/core/sync.js').then(s => s.S.status === 'online' && !!s.S.ws)"): break
        time.sleep(0.1)
    time.sleep(1.8)
    y0 = pg.evaluate("() => document.querySelector('#main').getBoundingClientRect().top")
    assert 'gone' in pg.locator('.status-strip').get_attribute('class')
    # (a closed socket's close handshake can hang on the dev relay, so fire the close handler directly)
    pg.evaluate("() => import('/js/core/sync.js').then(s => { s.S.removed = true; const ws = s.S.ws; ws.onclose({ code: 1006 }); ws.onmessage = null; ws.close(); })")
    time.sleep(0.4)
    assert 'gone' in pg.locator('.status-strip').get_attribute('class'), 'a blip must not flash the pill'
    time.sleep(1.2)
    assert 'gone' not in pg.locator('.status-strip').get_attribute('class')
    assert 'Offline' in pg.locator('.status-strip').inner_text()
    y1 = pg.evaluate("() => document.querySelector('#main').getBoundingClientRect().top")
    assert y0 == y1, ('offline pill must overlay, not push', y0, y1)
    assert pg.evaluate("() => getComputedStyle(document.querySelector('.status-strip')).position") == 'fixed'
    shot(pg, 'offline')
    pg.evaluate("() => import('/js/core/sync.js').then(s => { s.S.removed = false; s.connect(); })")
    pg.locator('.status-strip', has_text='Back online').wait_for(timeout=8000)
    time.sleep(1.8)
    assert 'gone' in pg.locator('.status-strip').get_attribute('class')

    # update banner: a new version while typing waits and offers a reload (version.json routed, not rewritten)
    ctx.route('**/version.json*', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps({'v': 'shell-test-next'})))
    pg.locator('.icon-btn[aria-label=Settings], button[aria-label=Settings]').first.click()
    pg.get_by_text('Export encrypted backup').click()
    pg.get_by_placeholder('Passphrase (12+ characters)').focus()
    time.sleep(5.2)  # checkForUpdate is throttled to once per 5 s
    pg.evaluate("() => { window.__mark = 1; window.dispatchEvent(new Event('focus')); }")
    pg.locator('.update-bar', has_text='New version ready').wait_for(timeout=5000)
    assert pg.evaluate("() => window.__mark") == 1, 'must not reload while typing'
    shot(pg, 'update_bar')
    pg.get_by_role('button', name='Reload').click()
    pg.wait_for_load_state('load'); pg.locator('nav.dock').wait_for(timeout=10000)
    assert pg.evaluate("() => window.__mark") is None
    ctx.unroute('**/version.json*')
    assert not errs, errs
    b.close()
print('solo shell OK')

# ---------------------------------------------------------------- paired
with paired() as (pa, pb, errors):
    for pg in (pa, pb): pg.locator('.intro').wait_for(state='detached', timeout=8000)
    later(pa); later(pb)

    # dock: tap direction
    pa.locator('nav.dock button[data-id=photos]').click(); time.sleep(0.1)
    assert 'enter-left' in screen_class(pa), screen_class(pa)  # forward: in from the right
    time.sleep(0.6)
    pa.locator('nav.dock button[data-id=draw]').click(); time.sleep(0.1)
    assert 'enter-right' in screen_class(pa), screen_class(pa)  # back: in from the left
    time.sleep(0.8)
    # dock drag: the pill follows, letting go opens that tab
    box = pa.locator('nav.dock').bounding_box()
    bl = pa.locator('nav.dock button[data-id=letters]').bounding_box()
    pa.mouse.move(box['x'] + 70, box['y'] + box['height'] / 2); pa.mouse.down()
    for i in range(1, 11): pa.mouse.move(box['x'] + 70 + (bl['x'] + bl['width'] / 2 - box['x'] - 70) * i / 10, box['y'] + box['height'] / 2); time.sleep(0.02)
    assert 'dragging' in pa.locator('nav.dock').get_attribute('class')
    pa.mouse.up(); time.sleep(0.8)
    assert active_tab(pa) == 'letters', active_tab(pa)
    ix = pa.evaluate("() => { const i = document.querySelector('.dock-ind'), b = document.querySelector('.dock button.on'); return [i.getBoundingClientRect().left, b.getBoundingClientRect().left]; }")
    assert abs(ix[0] - ix[1]) < 2, ix
    # touch swipe both ways with the right direction
    pa.locator('nav.dock button[data-id=together]').click(); time.sleep(1.0)
    touch_swipe(pa, 330, 80)  # finger to the left -> next tab
    time.sleep(0.15)
    assert active_tab(pa) == 'letters' and 'enter-left' in screen_class(pa), (active_tab(pa), screen_class(pa))
    time.sleep(1.0)
    touch_swipe(pa, 60, 320)  # finger to the right -> previous tab
    time.sleep(0.15)
    assert active_tab(pa) == 'together' and 'enter-right' in screen_class(pa), (active_tab(pa), screen_class(pa))
    time.sleep(1.0)
    pa.locator('nav.dock button[data-id=us]').click(); time.sleep(1.0)
    touch_swipe(pa, 60, 300)  # past the first tab: rubber-band, springs back
    time.sleep(0.6)
    assert active_tab(pa) == 'us'
    assert pa.evaluate("() => document.querySelector('#main > .screen').style.transform") in ('', 'none')

    # deep links from notification taps (service worker message) and plain hashes
    for route, tab in (('letters/l:abc123', 'letters'), ('draw/touch', 'draw'), ('plans', 'plans'), ('photos', 'photos'), ('us', 'us')):
        pa.evaluate(f"() => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', {{ data: {{ nav: '{route}' }} }}))")
        time.sleep(1.0)
        assert pa.evaluate("() => location.hash").startswith('#' + tab), (route, pa.evaluate("() => location.hash"))
        assert pa.locator('#main > .screen').count() == 1
        assert active_tab(pa) == ('together' if tab == 'plans' else tab), (route, active_tab(pa))  # plans lives under Together
    # tapping the open tab while on a sub-screen goes back to the tab's main screen
    pa.evaluate("() => { location.hash = 'draw/touch'; }"); time.sleep(1.0)
    pa.locator('nav.dock button[data-id=draw]').click(); time.sleep(0.8)
    assert pa.evaluate("() => location.hash") == '#draw', pa.evaluate("() => location.hash")
    pa.locator('nav.dock button[data-id=us]').click(); time.sleep(0.8)
    pa.evaluate("() => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { nav: 'javascript:alert(1)' } }))")
    time.sleep(0.4); assert pa.evaluate("() => location.hash") == '#us'

    # settings: switches flip in place
    def open_settings(pg):
        if not pg.locator('.icon-btn[aria-label=Settings], button[aria-label=Settings]').count():
            pg.locator('nav.dock button[data-id=us]').click(); time.sleep(0.8)
        pg.locator('.icon-btn[aria-label=Settings], button[aria-label=Settings]').first.click()
        pg.locator('.sheet[aria-label=Settings]').wait_for()
    open_settings(pa); time.sleep(0.5)
    shot(pa, 'settings')
    snd = pa.get_by_role('switch', name=re.compile('Sounds'))
    before = snd.get_attribute('aria-checked')
    snd.click(); time.sleep(0.2)
    assert snd.get_attribute('aria-checked') != before and pa.locator('.sheet[aria-label=Settings]').count() == 1
    snd.click(); assert snd.get_attribute('aria-checked') == before
    assert pa.evaluate("() => getComputedStyle(document.querySelector('.sheet')).backdropFilter").startswith('blur'), 'sheets are glass'
    # Escape closes; a closing sheet is never counted as an open .sheet
    pa.keyboard.press('Escape')
    assert pa.locator('.sheet').count() == 0
    pa.locator('.sheet-gone').wait_for(state='detached', timeout=1000)
    # pull down closes
    open_settings(pa); time.sleep(0.5)
    sb = pa.locator('.sheet').bounding_box()
    touch_swipe(pa, 195, 195, y=sb['y'] + 20, steps=1) if False else None
    cdp = pa.context.new_cdp_session(pa)
    y = sb['y'] + 16
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': 195, 'y': y}]})
    for i in range(1, 9): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': 195, 'y': y + 30 * i}]}); time.sleep(0.02)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); cdp.detach()
    time.sleep(0.4)
    assert pa.locator('.sheet').count() == 0, 'pull-down should close the sheet'

    # app lock: mismatch error, set, lock screen, wrong PIN inline, back-off with countdown that survives reload
    open_settings(pa)
    pa.get_by_role('switch', name=re.compile('App lock')).click()
    pa.get_by_placeholder('6 digits', exact=True).fill('123456'); pa.get_by_placeholder('Same 6 digits again').fill('123457')
    pa.get_by_role('button', name='Turn on').click()
    assert "don't match" in pa.locator('.sheet .onb-err').inner_text()
    pa.get_by_placeholder('Same 6 digits again').fill('123456')
    pa.get_by_role('button', name='Turn on').click()
    pa.get_by_text('App lock on').wait_for(timeout=20000)
    assert pa.locator('.sheet').count() == 0
    open_settings(pa)
    assert pa.get_by_role('switch', name=re.compile('App lock')).get_attribute('aria-checked') == 'true'
    pa.keyboard.press('Escape')
    pa.reload()
    pa.get_by_text('Enter your PIN').wait_for(timeout=10000)
    assert pa.locator('nav.dock').count() == 0
    # a hash change behind the lock screen must not mount a tab
    pa.evaluate("() => { location.hash = 'letters'; }"); time.sleep(0.6)
    assert pa.locator('nav.dock').count() == 0 and pa.locator('#main').count() == 0
    shot(pa, 'lock')
    def type_pin(pg, pin):
        for d in pin: pg.get_by_role('button', name=d, exact=True).click()
    type_pin(pa, '111111')
    pa.locator('.lock-msg.err', has_text='Wrong PIN').wait_for(timeout=10000)
    # the toast (if any) must not cover the keypad
    tb = pa.locator('.toast').bounding_box() if pa.locator('.toast').count() else None
    kb = pa.get_by_role('button', name='0', exact=True).bounding_box()
    assert not tb or tb['y'] >= kb['y'] + kb['height'], ('toast covers the keys', tb, kb)
    for _ in range(4):
        pa.keyboard.type('000000')  # hardware keys work too
        time.sleep(0.2)
        pa.wait_for_function if False else None
        for _ in range(60):
            if pa.evaluate("() => document.querySelector('.lock-msg').textContent") not in ('Checking…',): break
            time.sleep(0.1)
    pa.locator('.lock-pad.wait').wait_for(timeout=5000)
    assert 'Try again in' in pa.locator('.lock-msg').inner_text(), pa.locator('.lock-msg').inner_text()
    shot(pa, 'lock_wait')
    pa.reload(); pa.locator('.lock-pad.wait').wait_for(timeout=10000)  # survives a reload
    # (the wait is 30 s; skip it for the test by clearing the counter, as time passing would)
    pa.evaluate("() => new Promise(r => { const q = indexedDB.open('halfway'); q.onsuccess = () => { const t = q.result.transaction('kv', 'readwrite'); t.objectStore('kv').delete('pinFails'); t.oncomplete = () => r(); }; })")
    pa.reload(); pa.get_by_text('Enter your PIN').wait_for()
    type_pin(pa, '123456')
    pa.locator('nav.dock').wait_for(timeout=15000)
    assert active_tab(pa) == 'letters', 'deep link survives the lock screen'
    time.sleep(1)
    open_settings(pa)
    pa.get_by_role('switch', name=re.compile('App lock')).click()
    pa.get_by_role('button', name='Turn off').click()
    pa.get_by_text('App lock off').wait_for(timeout=10000)
    assert pa.locator('.sheet').count() == 0
    pa.reload(); pa.locator('nav.dock').wait_for(timeout=10000)

    # backup: export with a mismatch error, then a real file; import with a wrong passphrase, then right
    open_settings(pa)
    pa.get_by_text('Export encrypted backup').click()
    pa.get_by_placeholder('Passphrase (12+ characters)').fill('short')
    pa.get_by_role('button', name='Export', exact=True).click()
    assert '12 characters' in pa.locator('.sheet .onb-err').last.inner_text()
    pa.get_by_placeholder('Passphrase (12+ characters)').fill('correct horse battery')
    pa.get_by_placeholder('Same passphrase again').fill('correct horse batterx')
    pa.get_by_role('button', name='Export', exact=True).click()
    assert "don't match" in pa.locator('.sheet .onb-err').last.inner_text()
    pa.get_by_placeholder('Same passphrase again').fill('correct horse battery')
    with pa.expect_download(timeout=20000) as dl:
        pa.get_by_role('button', name='Export', exact=True).click()
    path = '/tmp/shell_backup.halfway'; dl.value.save_as(path)
    pa.get_by_text('Backup saved').wait_for(timeout=5000)
    assert pa.locator('.sheet[aria-label=Settings]').count() == 1, 'settings stays open under the export sheet'
    assert 'Last one' in pa.locator('.sheet[aria-label=Settings]').inner_text()
    pa.get_by_text('Import a backup').click()
    pa.get_by_role('button', name='Import', exact=True).click()
    assert 'Choose the backup file' in pa.locator('.sheet .onb-err').last.inner_text()
    pa.locator('.sheet input[type=file]').set_input_files(path)
    pa.get_by_placeholder('Passphrase', exact=True).fill('not the passphrase')
    pa.get_by_role('button', name='Import', exact=True).click()
    pa.locator('.sheet .onb-err', has_text='Wrong passphrase').wait_for(timeout=20000)
    assert pa.get_by_role('button', name='Import', exact=True).is_enabled()
    pa.get_by_placeholder('Passphrase', exact=True).fill('correct horse battery')
    pa.get_by_role('button', name='Import', exact=True).click()
    pa.get_by_text(re.compile(r'Restored \d+ items')).wait_for(timeout=20000)
    assert pa.locator('.sheet').count() == 0
    time.sleep(0.6)

    # "Muffy got a new phone" and "add another device" screens: named, with a way back
    open_settings(pa)
    pa.get_by_text('Muffy got a new phone').click()
    pa.locator('h1.screen-title', has_text="Muffy's new phone").wait_for()
    assert pa.locator('nav.dock').count() == 0
    pa.evaluate("() => { location.hash = 'photos'; }"); time.sleep(0.5)
    assert pa.locator('#main').count() == 0, 'hash change must not render a tab behind the invite screen'
    shot(pa, 'newphone')
    pa.get_by_role('button', name='Back').click(); pa.locator('nav.dock').wait_for()
    open_settings(pa)
    pa.get_by_text('Add another of my devices').click()
    pa.locator('h1.screen-title', has_text='Add a device').wait_for()
    pa.get_by_role('button', name='Done').click(); pa.locator('nav.dock').wait_for()

    # "They don't match" explains and goes back
    open_settings(pa); pa.get_by_text('Safety code').click()
    pa.get_by_role('button', name="They don't match").click()
    pa.get_by_role('button', name='Back').click()
    pa.get_by_role('button', name='They match').click(); pa.locator('nav.dock').wait_for()
    time.sleep(0.6)

    # dark mode + small phone screenshots
    pa.emulate_media(color_scheme='dark'); time.sleep(0.4)
    open_settings(pa); time.sleep(0.5); shot(pa, 'settings_dark'); pa.keyboard.press('Escape'); time.sleep(0.3)
    shot(pa, 'us_dark')
    pa.set_viewport_size({'width': 375, 'height': 667}); time.sleep(0.4)
    open_settings(pa); time.sleep(0.5); shot(pa, 'settings_375_dark'); pa.keyboard.press('Escape')
    pa.emulate_media(color_scheme='light'); pa.set_viewport_size({'width': 390, 'height': 844}); time.sleep(0.3)

    # remove Muffy's phone from Guppy's settings: row animates out, her phone is told
    open_settings(pa)
    pa.get_by_role('button', name="Remove Muffy's device").click()
    pa.locator('.sheet').last.get_by_role('button', name='Remove').click()
    pa.get_by_text('New keys sent').wait_for(timeout=15000)
    time.sleep(0.5)
    assert pa.locator('.sheet').count() == 0
    pb.get_by_text('This device was removed').wait_for(timeout=15000)

    errs = [e for e in errors if NET_404 not in e]
    assert not errs, errs
# ---------------------------------------------------------------- reviewer fixes: sheets, dock on hidden routes, offline, nick, routes, toasts
def visible_sheets(pg):
    return pg.evaluate("() => [...document.querySelectorAll('.sheet, .sheet-gone')].filter(n => getComputedStyle(n).visibility !== 'hidden').length")


with paired() as (pa, pb, errors):
    later(pa); later(pb)
    pa.locator('.intro').wait_for(state='detached', timeout=8000)

    # 1a. Us pinned note: Pin it, then reopen while the first sheet is still sliding out -> exactly one sheet
    pa.locator('nav.dock button[data-id=us]').click(); time.sleep(0.8)
    pa.get_by_role('button', name='Leave one').click()
    pa.locator('.sheet[aria-label="Pinned note"] textarea').fill('hello')
    pa.get_by_role('button', name='Pin it').click()
    pa.locator('.link-btn', has_text=re.compile('Edit yours|Leave one')).first.click()
    time.sleep(0.05)
    assert pa.locator('.sheet-gone').count() == 0, 'closing sheet left behind'
    assert pa.locator('.sheet').count() == 1
    time.sleep(0.5)
    assert visible_sheets(pa) == 1
    pa.keyboard.press('Escape'); pa.locator('.sheet').wait_for(state='detached')
    # 1b. the same sheet opened twice in a row replaces itself
    pa.evaluate("async () => { const ui = await import('/js/core/ui.js'); ui.sheet('Twice', document.createElement('div')); ui.sheet('Twice', document.createElement('div')); }")
    assert pa.locator('.sheet').count() == 1 and pa.locator('.scrim').count() == 1
    pa.keyboard.press('Escape'); pa.locator('.sheet').wait_for(state='detached'); time.sleep(0.3)
    assert pa.locator('.scrim').count() == 0

    # 1c. PIN sheet from Settings: Settings steps away (no glass on glass), and returns after Cancel/Escape
    pa.locator('button[aria-label=Settings]').first.click(); pa.locator('.sheet[aria-label=Settings]').wait_for()
    time.sleep(0.5)
    pa.locator('.sheet[aria-label=Settings] .set-row', has_text='App lock').click()
    pa.locator('.sheet[aria-label="Set a 6-digit PIN"]').wait_for(); time.sleep(0.5)
    assert visible_sheets(pa) == 1, 'two sheets visible at once'
    assert 'under' in pa.locator('.sheet[aria-label=Settings]').get_attribute('class')
    shot(pa, 'pin_over_settings')
    pa.keyboard.press('Escape'); time.sleep(0.5)
    assert pa.locator('.sheet[aria-label="Set a 6-digit PIN"]').count() == 0
    assert 'under' not in pa.locator('.sheet[aria-label=Settings]').get_attribute('class')
    assert visible_sheets(pa) == 1
    pa.get_by_role('button', name='Export encrypted backup').click()
    pa.locator('.sheet[aria-label="Export backup"]').wait_for(); time.sleep(0.4)
    assert visible_sheets(pa) == 1
    pa.locator('.scrim:not(.under)').click(position={'x': 20, 'y': 20}); time.sleep(0.5)
    assert visible_sheets(pa) == 1 and pa.locator('.sheet[aria-label=Settings]:not(.under)').count() == 1

    # devices list: last seen per device; 14+ days unseen reads "Probably an old phone"
    caps = pa.locator('.sheet[aria-label=Settings] .set-group .card.row .cap').all_inner_texts()
    assert any('in use now' in c for c in caps), caps
    assert all(('seen' in c) or ('in use now' in c) for c in caps), caps
    pa.keyboard.press('Escape'); pa.locator('.sheet').wait_for(state='detached')
    pa.evaluate("() => import('/js/core/sync.js').then(s => { for (const id of Object.keys(s.S.session.members)) if (id !== s.S.session.dev) s.S.seen[id] = Date.now() - 20 * 86400000; })")
    pa.locator('button[aria-label=Settings]').first.click(); pa.locator('.sheet[aria-label=Settings]').wait_for()
    assert pa.locator('.sheet[aria-label=Settings]', has_text='Probably an old phone').count() == 1

    # 4. profile row shows the fixed nick, never the real first name
    row_t = pa.locator('.sheet[aria-label=Settings] .set-row').first.locator('.set-t').inner_text()
    assert row_t == 'Guppy', row_t
    assert 'Ishir' not in pa.locator('.sheet[aria-label=Settings]').inner_text()
    pa.keyboard.press('Escape'); pa.locator('.sheet').wait_for(state='detached')
    pb.locator('nav.dock button[data-id=us]').click(); time.sleep(0.6)
    pb.locator('button[aria-label=Settings]').first.click(); pb.locator('.sheet[aria-label=Settings]').wait_for()
    assert pb.locator('.sheet[aria-label=Settings] .set-row').first.locator('.set-t').inner_text() == 'Muffy'
    assert 'Maya' not in pb.locator('.sheet[aria-label=Settings]').inner_text()
    pb.keyboard.press('Escape'); pb.locator('.sheet').wait_for(state='detached')

    # 2. hidden routes highlight their parent tab (class, aria-current and the pill under it)
    def dock_state(pg):
        return pg.evaluate("""() => { const on = document.querySelector('.dock button.on'); const cur = document.querySelector('.dock button[aria-current=page]');
          const ind = document.querySelector('.dock-ind'); const r = on && on.getBoundingClientRect(), ri = ind.getBoundingClientRect();
          return { on: on && on.dataset.id, cur: cur && cur.dataset.id, pill: ind.style.opacity !== '0' && r && Math.abs(r.left - ri.left) < 2 }; }""")
    for route, parent in (('quiz', 'together'), ('plans', 'together'), ('about', 'us')):
        pa.evaluate(f"() => {{ location.hash = '{route}'; }}"); time.sleep(1.0)
        st = dock_state(pa)
        assert st == {'on': parent, 'cur': parent, 'pill': True}, (route, st)
    # tapping the parent tab from a hidden section opens the tab itself
    pa.locator('nav.dock button[data-id=us]').click(); time.sleep(0.8)
    assert pa.evaluate("() => location.hash") == '#us'

    # 5. unknown route -> #us (hash replaced)
    pa.locator('nav.dock button[data-id=photos]').click(); time.sleep(0.8)
    pa.evaluate("() => { location.hash = 'nonsense'; }"); time.sleep(1.0)
    assert pa.evaluate("() => location.hash") == '#us'
    assert active_tab(pa) == 'us'
    pa.goto(URL + '#alsonothing'); pa.locator('nav.dock').wait_for(); time.sleep(1.5)
    assert pa.evaluate("() => location.hash") == '#us' and active_tab(pa) == 'us'
    later(pa)

    # 3. offline pill on Muffy's phone: within 2 s, floats (no layout shift), stays, then Back online
    pb.locator('nav.dock button[data-id=us]').click(); time.sleep(1.0)
    y0 = pb.evaluate("() => document.querySelector('#main > .screen').getBoundingClientRect().top")
    pb.context.set_offline(True)
    pb.locator('.status-strip:not(.gone)').wait_for(timeout=2000)
    assert 'Offline' in pb.locator('.status-strip').inner_text()
    time.sleep(0.5)  # let it finish sliding in
    assert pb.evaluate("() => getComputedStyle(document.querySelector('.status-strip')).position") == 'fixed'
    assert pb.evaluate("() => document.querySelector('#main > .screen').getBoundingClientRect().top") == y0
    assert pb.evaluate("() => document.querySelector('.status-strip').getBoundingClientRect().top") >= 8
    shot(pb, 'offline_pill')
    time.sleep(4)
    assert pb.locator('.status-strip:not(.gone)').count() == 1 and 'Offline' in pb.locator('.status-strip').inner_text()
    pb.context.set_offline(False)
    pb.locator('.status-strip', has_text='Back online').wait_for(timeout=15000)
    pb.locator('.status-strip.gone').wait_for(state='attached', timeout=8000)

    # invite refused for 'device limit' -> points to Settings, Devices
    pa.route('**/api/invite*', lambda r: r.fulfill(status=409, content_type='application/json', body='{"error":"device limit"}'))
    pa.locator('nav.dock button[data-id=us]').click(); time.sleep(0.6)
    pa.locator('button[aria-label=Settings]').first.click(); pa.locator('.sheet[aria-label=Settings]').wait_for()
    pa.get_by_text('Add another of my devices').click()
    pa.locator('.toast', has_text='Settings, Devices').wait_for(timeout=5000)
    pa.unroute('**/api/invite*')
    errors[:] = [e for e in errors if '409' not in e]

    # 6. toasts sit at the top while a full-screen viewer is open, at the bottom otherwise
    def toast_top(pg):
        pg.evaluate("async () => { const ui = await import('/js/core/ui.js'); ui.toast('Saved'); }")
        return pg.evaluate("() => document.querySelector('.toast').getBoundingClientRect().top")
    assert toast_top(pa) > 500
    pa.evaluate("() => document.body.classList.add('has-overlay')")
    assert toast_top(pa) < 120
    pa.evaluate("() => document.body.classList.remove('has-overlay')")
    pa.evaluate("() => { const d = document.createElement('div'); d.className = 'lt-view'; d.id = 'fakeview'; document.body.appendChild(d); }")
    assert toast_top(pa) < 120
    pa.evaluate("() => document.getElementById('fakeview').remove()")
    pa.evaluate("() => document.body.classList.add('pv-open')")
    assert toast_top(pa) < 120
    pa.evaluate("() => document.body.classList.remove('pv-open')")

    errs = [e for e in errors if NET_404 not in e and 'ERR_INTERNET_DISCONNECTED' not in e]
    assert not errs, errs

print('ALL SHELL TESTS PASSED')
