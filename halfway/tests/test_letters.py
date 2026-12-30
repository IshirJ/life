"""Letters tab: open-when letters, time-locked letters, voice notes, synced between two paired iPhones.

Run with wrangler dev on 127.0.0.1:8787:  python3 halfway/tests/test_letters.py
Uses the harness's pairing flow, but launches Chromium with a fake microphone.
"""
import contextlib, re, sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
import harness
from harness import URL, fill_profile
from playwright.sync_api import sync_playwright, expect

SHOT = '/tmp/v2_letters_{}.png'
LETTER = "Put on the grey hoodie I left.\n\nNow breathe out slowly, four counts. I'm right here, halfway."
CAPSULE = 'If you are reading this, the week is over.\nI hope it went the way you wanted.'


@contextlib.contextmanager
def paired_with_mic():
    """Same flow as harness.paired(), with a fake audio device and microphone permission."""
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'])
        dev = dict(p.devices['iPhone 14'])
        dev.pop('default_browser_type', None)
        perms = ['clipboard-read', 'clipboard-write', 'microphone']
        ca = browser.new_context(**dev, permissions=perms, timezone_id='Asia/Dubai')
        cb = browser.new_context(**dev, permissions=perms, timezone_id='Europe/Madrid')
        pa, pb = ca.new_page(), cb.new_page()
        watch = lambda pg, t: (pg.on('console', lambda m: m.type == 'error' and errors.append(f'{t} console: {m.text}')),
                               pg.on('pageerror', lambda e: errors.append(f'{t} pageerror: {e}')))
        watch(pa, 'A'); watch(pb, 'B')
        pa.goto(URL)
        pa.get_by_role('button', name='Create our space').click()
        fill_profile(pa, 'Ishir', 'Dubai')
        pa.get_by_role('button', name='Create space').click()
        code_el = pa.locator('.invite-code')
        code_el.wait_for(timeout=15000)
        code = code_el.get_attribute('aria-label').strip()
        pb.goto(URL)
        pb.get_by_role('button', name='I have a code').click()
        pb.get_by_placeholder('HW-XXXXXX-XXXXXXX-XXXXXXX').fill(code)
        pb.get_by_role('button', name='Join').click()
        pb.get_by_placeholder('Your first name').wait_for(timeout=30000)
        fill_profile(pb, 'Maya', 'Madrid')
        pb.get_by_role('button', name='Save').click()
        for pg in (pa, pb):
            pg.get_by_role('button', name='They match').wait_for(timeout=20000)
        for pg in (pa, pb):
            pg.get_by_role('button', name='They match').click()
            pg.locator('nav.dock').wait_for()
        time.sleep(1.0)
        try:
            yield browser, ca, cb, pa, pb, errors, watch
        finally:
            browser.close()


def shot(page, name):
    page.wait_for_timeout(350)
    page.screenshot(path=SHOT.format(name))
    print('  screenshot', SHOT.format(name))


def poll(page, expr, timeout=15000):
    """wait_for_function trips the app's CSP (no unsafe-eval), so poll with evaluate instead."""
    end = time.time() + timeout / 1000
    while time.time() < end:
        if page.evaluate(expr):
            return
        page.wait_for_timeout(150)
    raise AssertionError(f'timed out waiting for: {expr}')


def online(page):
    poll(page, "!document.querySelector('.status-strip') || document.querySelector('.status-strip').hidden || document.querySelector('.status-strip').classList.contains('gone')")


def main():
    with paired_with_mic() as (browser, ca, cb, pa, pb, errors, watch):
        for pg in (pa, pb):
            pg.locator('nav.dock button[data-id=letters]').click()
            pg.locator('.screen-title', has_text='Letters').wait_for()
            online(pg)
        expect(pa.locator('.lt-pane .lt-empty').first).to_be_visible()
        shot(pa, '01_empty')

        # ---------- 1. open-when letter ----------
        pa.get_by_role('button', name='Write a letter').click()
        pa.get_by_role('button', name="you can't sleep").click()
        pa.get_by_label('Title').fill('For the 3 a.m. version of you')
        pa.get_by_label('Letter', exact=True).fill(LETTER)
        shot(pa, '02_write_when')
        pa.get_by_role('button', name='Seal letter').click()
        expect(pa.locator('.sheet')).to_have_count(0)
        sent = pa.locator('.lt-env.mine', has_text="you can't sleep")
        expect(sent).to_contain_text('Not opened yet')
        env_b = pb.locator('.lt-env:not(.mine)', has_text="you can't sleep")
        env_b.wait_for(timeout=15000)
        assert env_b.locator('.lt-seal').count() == 1, 'unopened letter should carry the seal'
        expect(env_b).to_contain_text('Open when')
        shot(pb, '03_b_sealed')
        shot(pa, '04_a_sent_unopened')
        env_b.click()
        view = pb.locator('.lt-view')
        expect(view).to_be_visible()
        assert pb.locator('.lt-paper-text').inner_text() == LETTER, pb.locator('.lt-paper-text').inner_text()
        expect(pb.locator('.lt-hero-title')).to_have_text('For the 3 a.m. version of you')
        pb.wait_for_timeout(700)
        shot(pb, '05_b_letter_open')
        pb.get_by_role('button', name='Close letter').click()
        expect(view).to_have_count(0)
        expect(sent).to_contain_text(re.compile(r'Opened (just now|1 min ago)'), timeout=15000)
        shot(pa, '06_a_sent_opened')
        shot(pb, '07_b_after_open')
        print('PASS open-when letter: sealed on B, opened on B with exact text, A sees "Opened"')

        # ---------- 2. date-locked letter ----------
        pa.get_by_role('button', name='Write a letter').click()
        pa.locator('.sheet .seg button', has_text='On a date').click()
        expect(pa.locator('.lt-date')).to_be_visible()
        shot(pa, '08_write_date')
        pa.get_by_label('Visible line').fill('For Sunday night, after the long week')
        pa.get_by_label('Title').fill('Week one, done')
        pa.get_by_label('Letter', exact=True).fill(CAPSULE)
        at_ms, local = pa.evaluate("""() => { const t = Date.now() + 7000; const d = new Date(t); const p = (n) => String(n).padStart(2, '0');
            return [Math.floor(t / 1000) * 1000, `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}${d.getSeconds() ? ':' + p(d.getSeconds()) : ''}`]; }""")
        pa.locator('.lt-date').fill(local)
        pa.get_by_role('button', name='Seal until then').click()
        expect(pa.locator('.sheet')).to_have_count(0)
        cap_a = pa.locator('.lt-capsule')
        cap_b = pb.locator('.lt-capsule')
        cap_b.wait_for(timeout=15000)
        expect(cap_a.locator('.lt-cap-count')).to_contain_text('Opens in')
        expect(cap_b.locator('.lt-cap-count')).to_contain_text('Opens in')
        expect(cap_b).to_contain_text('For Sunday night, after the long week')
        shot(pa, '09_a_capsule_countdown')
        shot(pb, '10_b_capsule_countdown')
        # Early tap: nothing opens.
        cap_b.click()
        pb.wait_for_timeout(400)
        assert pb.locator('.lt-view').count() == 0, 'capsule opened before its time'
        expect(pb.locator('.toast')).to_contain_text('Opens in')
        # Ask the relay directly before the time: it must refuse.
        early = pb.evaluate("""async () => { const m = await import('/js/core/sync.js'); const items = await m.list('letter');
            const it = items.find((x) => x.body.mode === 'date'); return m.tlGet(it.body.lid); }""")
        assert early.get('locked') and 'share' not in early, early
        print('  relay before time:', {k: early[k] for k in ('locked',)})
        wait = at_ms - pa.evaluate('Date.now()') + 1200
        if wait > 0:
            pa.wait_for_timeout(wait)
        expect(cap_b.locator('.lt-cap-count')).to_have_text('Ready to open')
        expect(cap_a.locator('.lt-cap-count')).to_have_text('Ready to open')
        shot(pb, '11_b_capsule_ready')
        cap_b.click()
        expect(pb.locator('.lt-view')).to_be_visible(timeout=10000)
        assert pb.locator('.lt-paper-text').inner_text() == CAPSULE
        expect(pb.locator('.lt-hero-title')).to_have_text('Week one, done')
        pb.wait_for_timeout(700)
        shot(pb, '12_b_capsule_open')
        pb.get_by_role('button', name='Close letter').click()
        cap_a.click()
        expect(pa.locator('.lt-view')).to_be_visible(timeout=10000)
        assert pa.locator('.lt-paper-text').inner_text() == CAPSULE
        pa.wait_for_timeout(700)
        shot(pa, '13_a_capsule_open')
        pa.get_by_role('button', name='Close letter').click()
        expect(cap_a).to_contain_text('opened', timeout=10000)
        shot(pa, '14_a_letters_after')
        # Nothing readable is stored: the item holds only iv/ct, never the share or plaintext.
        leak = pa.evaluate("""async () => { const m = await import('/js/core/sync.js'); const it = (await m.list('letter')).find((x) => x.body.mode === 'date');
            return JSON.stringify(it.body); }""")
        assert 'Week one' not in leak and 'share' not in leak and 'text' not in leak, leak
        print('PASS date letter: countdown on both, refused early, both read exact text after the time')

        # ---------- 3. voice note ----------
        for pg in (pa, pb):
            pg.locator('.seg[role=tablist] button', has_text='Voice').click()
        expect(pa.get_by_role('button', name='Record a voice note')).to_be_visible()
        shot(pa, '15_voice_idle')
        pa.get_by_role('button', name='Record a voice note').click()
        expect(pa.get_by_role('button', name='Stop recording')).to_be_visible(timeout=10000)
        pa.wait_for_timeout(2600)
        scaled = pa.evaluate("[...document.querySelectorAll('.vr-meter i')].map((b) => b.style.transform)")
        assert any(s and s != 'scaleY(0.120)' for s in scaled), scaled
        shot(pa, '16_voice_recording')
        pa.get_by_role('button', name='Stop recording').click()
        expect(pa.locator('.vr-preview')).to_be_visible(timeout=10000)
        shot(pa, '17_voice_preview')
        pa.locator('.vr-preview .vn-play').click()
        pa.wait_for_timeout(600)
        assert pa.evaluate("document.querySelector('.vr-preview audio').currentTime") > 0, 'preview did not play'
        pa.get_by_role('button', name='Send').click()
        expect(pa.locator('.vn-row')).to_have_count(1, timeout=15000)
        row_b = pb.locator('.vn-row')
        row_b.wait_for(timeout=20000)
        poll(pb, "(() => { const a = document.querySelector('.vn-row audio'); return !!(a && a.src && a.duration > 0 && isFinite(a.duration)); })()", 20000)
        dur = pb.evaluate("document.querySelector('.vn-row audio').duration")
        mime = pb.evaluate("""async () => { const m = await import('/js/core/sync.js'); return (await m.list('voice'))[0].body.mime; }""")
        print(f'  B audio duration {dur:.2f}s, mime {mime}')
        assert dur > 0
        expect(row_b).to_contain_text('Guppy')
        row_b.locator('.vn-play').click()
        pb.wait_for_timeout(700)
        assert pb.evaluate("document.querySelector('.vn-row audio').currentTime") > 0, 'B playback did not start'
        shot(pb, '18_b_voice_playing')
        shot(pa, '19_a_voice_list')
        # Delete with undo, then undo.
        pa.get_by_role('button', name='Delete voice note').click()
        expect(pa.locator('.vn-row')).to_have_count(0)
        pa.locator('.toast').get_by_role('button', name='Undo').click()
        expect(pa.locator('.vn-row')).to_have_count(1)
        print('PASS voice note: recorded with fake mic, arrived on B, duration > 0, plays; delete undo works')

        # ---------- 4. durable: a page opened later still has everything ----------
        pb2 = cb.new_page()
        watch(pb2, 'B2')
        pb2.goto(URL + '#letters')
        pb2.locator('.lt-env', has_text="you can't sleep").wait_for(timeout=15000)
        expect(pb2.locator('.lt-capsule')).to_have_count(1)
        pb2.locator('.seg[role=tablist] button', has_text='Voice').click()
        poll(pb2, "(() => { const a = document.querySelector('.vn-row audio'); return !!(a && a.duration > 0); })()")
        pb2.close()
        print('PASS reopened page shows letters, capsule and voice note')

        # ---------- 5. microphone denied ----------
        pd = ca.new_page()
        watch(pd, 'D')
        pd.add_init_script("navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('denied', 'NotAllowedError'));")
        pd.goto(URL + '#letters')
        pd.locator('.seg[role=tablist] button', has_text='Voice').click()
        pd.get_by_role('button', name='Record a voice note').click()
        expect(pd.locator('.vr')).to_contain_text('Settings')
        shot(pd, '20_mic_denied')
        pd.close()

        # ---------- 6. more envelopes, then dark mode ----------
        def write(pg, chip, title, text):
            pg.locator('.seg[role=tablist] button', has_text='Letters').click()
            pg.get_by_role('button', name='Write a letter').click()
            pg.locator('.sheet .seg button', has_text='Open when').click()
            pg.get_by_role('button', name=chip).click()
            pg.get_by_label('Title').fill(title)
            pg.get_by_label('Letter', exact=True).fill(text)
            pg.get_by_role('button', name='Seal letter').click()
            expect(pg.locator('.sheet')).to_have_count(0)
        write(pb, 'you miss me', 'Read this slowly', 'Count the days on your fingers. Then stop, because it is fewer than you think.')
        write(pb, 'you had a bad day', '', 'Tea, the blanket, and one episode. That is the whole plan.')
        write(pa, 'you need a laugh', 'The pigeon story', 'Remember the pigeon at the station that stole the entire croissant.')
        pa.locator('.lt-env:not(.mine)', has_text='you miss me').wait_for(timeout=15000)
        pa.locator('.lt-env:not(.mine)', has_text='bad day').wait_for(timeout=15000)
        pa.evaluate('window.scrollTo(0, 0)')
        assert pa.locator('.lt-env:not(.mine) .lt-seal').count() == 2
        shot(pa, '23_light_many')
        pa.screenshot(path=SHOT.format('23_light_many_full'), full_page=True)
        for pg in (pa, pb):
            pg.emulate_media(color_scheme='dark')
        shot(pa, '24_dark_letters')
        pa.screenshot(path=SHOT.format('24_dark_letters_full'), full_page=True)
        pa.locator('.lt-env:not(.mine)', has_text='you miss me').click()
        expect(pa.locator('.lt-view')).to_be_visible()
        pa.wait_for_timeout(700)
        shot(pa, '25_dark_letter_open')
        pa.get_by_role('button', name='Close letter').click()
        pb.locator('.lt-capsule').click()
        expect(pb.locator('.lt-view')).to_be_visible(timeout=10000)
        pb.wait_for_timeout(700)
        shot(pb, '26_dark_capsule_open')
        pb.get_by_role('button', name='Close letter').click()
        pa.locator('.seg[role=tablist] button', has_text='Voice').click()
        shot(pa, '27_dark_voice')
        pb.locator('.seg[role=tablist] button', has_text='Voice').click()
        pb.locator('.vn-row .vn-play').click()
        pb.wait_for_timeout(900)
        shot(pb, '28_dark_voice_playing')
        pa.locator('.seg[role=tablist] button', has_text='Letters').click()
        pa.set_viewport_size({'width': 844, 'height': 390})
        shot(pa, '29_dark_landscape')
        pa.set_viewport_size({'width': 390, 'height': 844})
        for pg in (pa, pb):
            pg.emulate_media(color_scheme='light')

        # ---------- 7. landscape / desktop sanity ----------
        pa.set_viewport_size({'width': 1200, 'height': 800})
        pa.locator('.seg[role=tablist] button', has_text='Letters').click()
        shot(pa, '21_desktop')
        pa.set_viewport_size({'width': 844, 'height': 390})
        shot(pa, '22_landscape')

        # No banned DOM APIs in the module.
        src = open('/home/claude/life/halfway/app/js/features/letters.js').read()
        for bad in ('innerHTML', 'outerHTML', 'insertAdjacentHTML', 'document.write', 'eval(', 'new Function', "setAttribute('style'", 'sync.js', 'db.js'):
            assert bad not in src, bad
        assert not errors, errors
        print('PASS zero console errors')


if __name__ == '__main__':
    main()
