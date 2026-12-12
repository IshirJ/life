"""Couple-key rotation when a device is removed. Three devices: Ishir's phone (A), Ishir's laptop (A, added
through a 'device' invite) and Maya's phone (B).

Run with wrangler dev on 127.0.0.1:8787:  python3 halfway/tests/test_rotation.py
1. Add the laptop through Settings -> Add another of my devices; it receives history and live items.
2. Ishir seals a time-locked letter (opens in ~25 s) before anything changes.
3. Maya's app is closed. Ishir removes the laptop in Settings -> Remove. His phone rotates to a new epoch,
   wraps the new key to Maya's phone only and sends a signed 'rekey' item under the old key; then sends a note
   under the new key.
4. Maya reopens: the rekey and the new-epoch note arrive in the same flush (new-epoch items wait until the
   key is in), she switches to the same epoch, her safety-code prompt appears, words match Ishir's.
5. Items flow both ways under the new epoch; the removed laptop was disconnected, never got the new key,
   can't reconnect and receives nothing new.
6. The letter sealed before the rotation opens on both phones after its time.
"""
import re, sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired, URL, _ctx, fill_profile
from playwright.sync_api import expect

LETTER = 'Sealed before the laptop went missing. Still yours.'

STATE = """async () => { const s = await import('/js/core/sync.js');
  return { ep: s.S.ep, eps: [...s.S.epKeys.keys()].sort(), members: Object.keys(s.S.session.members).length,
           verify: s.needsVerify(), status: s.S.status }; }"""
NOTE_OF = "async (p) => { const s = await import('/js/core/sync.js'); return (await s.field(`note.${p}`))?.text || null; }"


def poll(page, js, arg=None, timeout=20):
    end = time.time() + timeout
    last = None
    while time.time() < end:
        last = page.evaluate(js, arg) if arg is not None else page.evaluate(js)
        if last:
            return last
        time.sleep(0.2)
    raise AssertionError(f'timed out: {js[:160]} (last {last!r})')


def shot(page, name):
    page.wait_for_timeout(300)
    page.screenshot(path=f'/tmp/rotation_{name}.png')
    print('  screenshot', f'/tmp/rotation_{name}.png')


def pin_note(page, partner, text, first=False):
    page.locator('nav.dock button[data-id=us]').click()
    page.get_by_role('button', name=f'Leave one for {partner}' if first else 'Edit yours').click()
    page.locator('.sheet textarea').fill(text)
    page.get_by_role('button', name='Pin it').click()
    expect(page.locator('.sheet')).to_have_count(0)


def main():
    with paired() as (pa, pb, errors):
        browser = pa.context.browser
        # ---------- 1. add Ishir's laptop ----------
        pa.locator('.icon-btn[aria-label=Settings]').click()
        pa.locator('.sheet button', has_text='Add another of my devices').click()
        code_el = pa.locator('.invite-code')
        code_el.wait_for(timeout=15000)
        code = code_el.get_attribute('aria-label').strip()
        cl = browser.new_context(viewport={'width': 1280, 'height': 800}, timezone_id='Asia/Dubai')
        pl = cl.new_page()
        pl.on('console', lambda m: m.type == 'error' and errors.append(f'L console: {m.text}'))
        pl.on('pageerror', lambda e: errors.append(f'L pageerror: {e}'))
        pl.goto(URL)
        pl.get_by_role('button', name='I have a code').click()
        pl.get_by_placeholder('HW-XXXXXX-XXXXXXX-XXXXXXX').fill(code)
        pl.get_by_role('button', name='Join').click()
        expect(pa.locator('.toast', has_text='Device added')).to_be_visible(timeout=30000)
        # the laptop lands on the profile form (if Ishir's profile hasn't arrived yet), the safety code, or the shell
        target = pl.locator('input[placeholder="Your first name"], button:has-text("They match"), nav.dock')
        target.first.wait_for(timeout=30000)
        if pl.get_by_placeholder('Your first name').count():
            fill_profile(pl, 'Ishir', 'Dubai')
            pl.get_by_role('button', name='Save').click()
        if pl.locator('nav.dock').count() == 0:
            pl.get_by_role('button', name='They match').click()
        pl.locator('nav.dock').wait_for(timeout=15000)
        for pg in (pa, pb, pl):
            poll(pg, "async () => { const s = await import('/js/core/sync.js'); return Object.keys(s.S.session.members).length === 3; }")
            pg.evaluate("async () => { const s = await import('/js/core/sync.js'); await s.markVerified(); }")
        pin_note(pb, 'Ishir', 'Before: dinner at 8', first=True)
        poll(pl, NOTE_OF, 'B')
        assert pl.evaluate(NOTE_OF, 'B') == 'Before: dinner at 8'
        sa, sb, sl = (pg.evaluate(STATE) for pg in (pa, pb, pl))
        assert sa['ep'] == sb['ep'] == sl['ep'] == '0', (sa, sb, sl)
        shot(pl, '01_laptop_paired')
        print('ok laptop added via device invite; it receives Maya\'s items; everyone on epoch 0')

        # ---------- 2. time-locked letter sealed before the rotation ----------
        at_ms = pa.evaluate("() => Date.now() + 25000")
        sealed = pa.evaluate("""async ([at, text]) => { const s = await import('/js/core/sync.js'); const C = await import('/js/core/crypto.js');
            const lid = C.newId(); const r = await s.tlSeal(lid, { title: 'Before the change', text }, at);
            if (!r) return null; await s.putItem('letter', { lid, mode: 'date', at, hint: 'For after the reset', iv: r.iv, ct: r.ct }, { notice: 'sealed a letter for you' }); return lid; }""", [at_ms, LETTER])
        assert sealed, 'relay did not confirm the time lock'
        poll(pb, "async () => (await (await import('/js/core/sync.js')).list('letter')).length === 1")
        print('ok letter sealed under epoch 0, opens in 25 s')

        # ---------- 3. Maya's app closed; Ishir removes the laptop ----------
        cb = pb.context
        pb.close()
        laptop_id = pl.evaluate("async () => (await import('/js/core/sync.js')).S.session.dev")
        pa.locator('nav.dock button[data-id=us]').click()
        pa.locator('.icon-btn[aria-label=Settings]').click()
        card = pa.locator('.sheet .card.row', has=pa.locator('button', has_text='Remove')).filter(has_text='Yours')
        expect(card).to_have_count(1)
        shot(pa, '02_settings_devices')
        card.locator('button', has_text='Remove').click()
        pa.get_by_role('dialog', name='Remove this device?').get_by_role('button', name='Remove').click()
        expect(pa.locator('.toast', has_text='New keys sent')).to_be_visible(timeout=15000)
        sa = pa.evaluate(STATE)
        assert sa['ep'] != '0' and re.match(r'^1\.[A-Za-z0-9_-]{8}$', sa['ep']), sa
        assert sa['eps'] == sorted(['0', sa['ep']]) and sa['members'] == 2 and sa['verify'], sa
        new_ep = sa['ep']
        expect(pl.locator('.toast', has_text='This device was removed')).to_be_visible(timeout=15000)
        shot(pl, '03_laptop_removed')
        # A note under the new epoch, while Maya is away
        pin_note(pa, 'Maya', 'After: new keys, same us', first=True)
        poll(pa, "async () => (await (await import('/js/core/sync.js')).pendingCount()) === 0")
        print(f'ok laptop removed: Ishir rotated to epoch {new_ep}; laptop disconnected')

        # ---------- 4. Maya reopens: rekey first, held new-epoch items next ----------
        # Force the hard ordering: hold back epoch-0 envelopes (the rekey) so new-epoch items reach the app
        # first. They must wait, unacknowledged, until the new key is in, then apply.
        cb.add_init_script("""(() => { const W = window.WebSocket; window.__order = [];
          window.WebSocket = class extends W {
            set onmessage(fn) { super.onmessage = (ev) => { let m; try { m = JSON.parse(ev.data); } catch {}
              const deliver = () => { if (m && m.t === 'msg') window.__order.push(m.e.ep || '0'); fn(ev); };
              if (m && m.t === 'msg' && !m.e.ep && !window.__noDelay) { setTimeout(deliver, 1500); return; } deliver(); }; }
            get onmessage() { return super.onmessage; } }; })()""")
        pb = cb.new_page()
        pb.on('console', lambda m: m.type == 'error' and errors.append(f'B2 console: {m.text}'))
        pb.on('pageerror', lambda e: errors.append(f'B2 pageerror: {e}'))
        pb.goto(URL)
        pb.locator('nav.dock').wait_for(timeout=15000)
        poll(pb, "async (ep) => (await import('/js/core/sync.js')).S.ep === ep", new_ep)
        poll(pb, NOTE_OF, 'A')
        assert pb.evaluate(NOTE_OF, 'A') == 'After: new keys, same us'
        pb.locator('.note-text', has_text='After: new keys').wait_for(timeout=10000)
        order = pb.evaluate("() => window.__order")
        assert new_ep in order and '0' in order and order.index(new_ep) < order.index('0'), order
        pb.evaluate("() => { window.__noDelay = true; }")
        sb = pb.evaluate(STATE)
        assert sb['eps'] == sa['eps'] and sb['members'] == 2, sb
        print('  arrival order at the app (epoch per envelope):', order)
        # safety-code prompt: device set changed
        expect(pb.locator('.toast', has_text='Check your safety code again')).to_be_visible(timeout=10000)
        shot(pb, '04_maya_safety_toast')
        assert sb['verify'] is True
        pb.locator('.icon-btn[aria-label=Settings]').click()
        expect(pb.locator('.sheet button', has_text='Safety code')).to_contain_text('Not checked yet')
        pb.locator('.sheet button', has_text='Safety code').click()
        pb.get_by_role('button', name='They match').wait_for(timeout=10000)
        words_b = pb.locator('.card.raised').inner_text()
        shot(pb, '05_maya_safety_words')
        wa = pa.evaluate("async () => (await (await import('/js/core/sync.js')).safetyWords()).join(' ')")
        assert len(wa.split()) == 8 and all(w in words_b.split() for w in wa.split()), (words_b, wa)
        pb.get_by_role('button', name='They match').click()
        pb.locator('nav.dock').wait_for()
        print('ok Maya picked up the new key (new-epoch item held until the rekey applied), safety prompt shown, words match Ishir\'s')

        # ---------- 5. traffic both ways under the new epoch; laptop gets nothing ----------
        pin_note(pb, 'Ishir', 'Reply under the new key')
        pa.locator('.note-text', has_text='Reply under the new key').wait_for(timeout=15000)
        pin_note(pa, 'Maya', 'And back again')
        pb.locator('.note-text', has_text='And back again').wait_for(timeout=15000)
        # envelopes on the wire carry the new epoch: seal one and look at it
        env = pa.evaluate("""async () => { const s = await import('/js/core/sync.js'); const sent = [];
            const orig = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { try { const m = JSON.parse(d); if (m.t === 'put') sent.push(m.e); } catch {} return orig.call(this, d); };
            await s.putItem('tap', { ms: 900 }, { notice: null }); await new Promise((r) => setTimeout(r, 500)); WebSocket.prototype.send = orig;
            return sent.map((e) => ({ ep: e.ep || null })); }""")
        assert env and all(e['ep'] == new_ep for e in env), env
        sl = pl.evaluate(STATE)
        assert sl['ep'] == '0' and sl['eps'] == ['0'], f'removed laptop must not hold the new key: {sl}'
        assert pl.evaluate(NOTE_OF, 'B') == 'Before: dinner at 8' and pl.evaluate(NOTE_OF, 'A') is None
        # it can't get back in: the relay refuses its socket
        pl.evaluate("async () => { const s = await import('/js/core/sync.js'); s.connect(); }")
        time.sleep(2)
        assert pl.evaluate("async () => (await import('/js/core/sync.js')).S.status") != 'online'
        assert pl.evaluate("async () => (await import('/js/core/sync.js')).S.removed") is True
        assert pl.evaluate(NOTE_OF, 'A') is None
        ids_a = pa.evaluate("async () => Object.keys((await import('/js/core/sync.js')).S.session.members)")
        assert laptop_id not in ids_a and laptop_id not in pb.evaluate("async () => Object.keys((await import('/js/core/sync.js')).S.session.members)")
        print('ok A<->B flow under the new epoch; laptop stuck on epoch 0, offline, received nothing new')

        # live channel still works across the rotation (presence + draw-like live message)
        got = pb.evaluate("""async () => { const s = await import('/js/core/sync.js'); window.__live = null; s.on('live:ping', (e) => { window.__live = e.data; }); return true; }""")
        poll(pa, "async () => (await import('/js/core/sync.js')).partnerOnline()")
        pa.evaluate("async () => (await import('/js/core/sync.js')).sendLive('ping', { n: 7 })")
        poll(pb, "() => window.__live && window.__live.n === 7")
        print('ok live channel under the new key')

        # ---------- 6. the pre-rotation letter opens after its time ----------
        for pg in (pa, pb):
            pg.locator('nav.dock button[data-id=letters]').click()
            pg.locator('.lt-capsule').wait_for(timeout=10000)
        wait = at_ms - pa.evaluate('Date.now()') + 1500
        if wait > 0:
            pa.wait_for_timeout(wait)
        cap_b = pb.locator('.lt-capsule')
        expect(cap_b.locator('.lt-cap-count')).to_have_text('Ready to open', timeout=10000)
        cap_b.click()
        expect(pb.locator('.lt-view')).to_be_visible(timeout=10000)
        assert pb.locator('.lt-paper-text').inner_text() == LETTER
        shot(pb, '06_maya_letter_open')
        pb.get_by_role('button', name='Close letter').click()
        cap_a = pa.locator('.lt-capsule')
        expect(cap_a.locator('.lt-cap-count')).to_have_text('Ready to open', timeout=10000)
        cap_a.click()
        expect(pa.locator('.lt-view')).to_be_visible(timeout=10000)
        assert pa.locator('.lt-paper-text').inner_text() == LETTER
        pa.get_by_role('button', name='Close letter').click()
        print('ok letter sealed under epoch 0 opens on both phones after the rotation')

        # ---------- 7. keys survive a reload (stored like the couple key) ----------
        pb.reload()
        pb.locator('nav.dock').wait_for(timeout=15000)
        assert pb.evaluate(STATE)['ep'] == new_ep
        pin_note(pa, 'Maya', 'After reload too')
        pb.locator('nav.dock button[data-id=us]').click()
        pb.locator('.note-text', has_text='After reload too').wait_for(timeout=15000)
        print('ok epoch keys persisted across reload')

        time.sleep(0.5)
        # The laptop's refused reconnects show up as failed WebSocket handshakes in its console; that is the point.
        real = [e for e in errors if not (e.startswith('L console') and 'WebSocket' in e)]
        assert not real, real
        print('zero console errors (removed laptop: only refused-socket messages)', len(errors) - len(real))
        print('ALL ROTATION TESTS PASSED')


if __name__ == '__main__':
    main()
