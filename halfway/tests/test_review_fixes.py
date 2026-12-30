"""Fresh-eyes review fixes (features): one sub-screen header pattern, hairline navigation lists, one primary
per screen, plain capsule copy with names, photo viewer closes on history back, 44px Draw/Touch segments with
a lighter selected segment in dark, symmetric letter padding, Halfway point from profile cities, short About
empty state, stable "Pinned note" heading, partner voice notes in accent, has-overlay on letter + photo views.
Screenshots in /tmp/rf_*.png."""
import os, sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired, URL
from PIL import Image

TMP = '/tmp/rf_test'
os.makedirs(TMP, exist_ok=True)
PIC = f'{TMP}/p.jpg'
Image.new('RGB', (1200, 900), (180, 90, 110)).save(PIC, 'JPEG')


def ready(pg):
    pg.locator('.intro').wait_for(state='detached', timeout=8000)
    try:
        pg.get_by_role('button', name='Later').click(timeout=4500)
    except Exception:
        pass


def shot(pg, name):
    time.sleep(0.4)
    pg.evaluate("() => document.querySelectorAll('.rv').forEach((n) => n.classList.add('in'))")
    pg.screenshot(path=f'/tmp/rf_{name}.png')


def primaries(pg):
    """Visible accent buttons on the screen (sheets excluded)."""
    return pg.evaluate("""() => [...document.querySelectorAll('#main .btn.primary, #main .ph-add-main:not(.plain)')]
        .filter((b) => b.offsetParent && !b.closest('.sheet')).map((b) => b.textContent.trim() || b.getAttribute('aria-label'))""")


def head_shape(pg):
    """Back button on the row above the title; returns [backBottom, titleTop]."""
    return pg.evaluate("""() => { const b = document.querySelector('#main .screen-head .icon-btn[aria-label^="Back"]');
        const t = document.querySelector('#main h1.screen-title');
        return b && t ? [b.getBoundingClientRect().bottom, t.getBoundingClientRect().top] : null; }""")


with paired() as (pa, pb, errors):
    base = pa.url.split('#')[0]
    for pg in (pa, pb):
        ready(pg)

    # ---- 1. every pushed screen: back on its own row, title below ----
    for route in ['together/daily', 'together/tot', 'together/ttt', 'together/date', 'together/bucket', 'together/geo', 'plans', 'quiz', 'about']:
        pa.goto(base + '#' + route)
        pa.locator('#main h1.screen-title').wait_for(timeout=8000)
        time.sleep(0.3)
        hs = head_shape(pa)
        assert hs and hs[0] <= hs[1] + 1, (route, hs)
    print('ok: one header pattern on all pushed screens')

    # ---- 2. quiz rounds are hairline rows, about favourites a definition list ----
    pa.goto(base + '#quiz'); pa.locator('.quiz-round').first.wait_for()
    st = pa.evaluate("() => { const s = getComputedStyle(document.querySelectorAll('.quiz-round')[1]); return [s.borderTopWidth, s.boxShadow, s.backgroundColor, s.borderRadius]; }")
    assert st[0] == '1px' and st[1] == 'none' and st[3] == '0px', st
    assert pa.locator('.quiz-round .qr-arrow').count() == 3
    shot(pa, 'quiz_rows')

    # ---- 9. about empty: one short line + button ----
    pa.goto(base + '#about'); pa.locator('.ab-empty').wait_for()
    txt = pa.locator('.ab-empty p').inner_text()
    assert txt.count('Muffy') == 1 or txt.count('Maya') == 1, txt
    # B answers a few favourites, A sees a definition list (no tile grid)
    pb.evaluate("""async () => { const s = await import('/js/core/sync.js');
        for (const [q, a] of [['colour', 'Deep red'], ['flower', 'Peonies'], ['food', 'Ramen'], ['cheer', 'A long call']]) await s.putItem('quiz', { s: 'self', q, a }); }""")
    pa.locator('.ab-dl .ab-dl-row').nth(2).wait_for(timeout=15000)
    assert pa.locator('.ab-grid, .ab-tile').count() == 0
    pa.locator('.ab-care').wait_for(timeout=15000)
    assert pa.locator('.ab-care').count() == 1
    shot(pa, 'about_dl')
    print('ok: hairline lists, about definition list, short empty state')

    # ---- 3. one primary per screen ----
    pa.goto(base + '#together/date'); pa.locator('.tg-plan').wait_for(); time.sleep(0.6)
    p = primaries(pa)
    assert p == ['Plan a date night'], p
    pa.get_by_role('button', name='Plan a date night').click()
    pa.locator('.sheet .tg-plan-form').wait_for()
    pa.get_by_role('button', name='Plan it').click()
    pa.locator('.tg-plan.has').wait_for(timeout=8000); time.sleep(0.4)
    p = primaries(pa)
    assert p == ['Start countdown'], p
    pa.goto(base + '#letters'); pa.locator('.lt-empty:not(.sm)').wait_for()
    p = primaries(pa)
    assert p == ['Write the first one'], p
    pa.goto(base + '#photos'); pa.locator('.ph-empty').wait_for()
    p = primaries(pa)
    assert p == ['Choose photos'], p
    shot(pa, 'photos_empty')
    print('ok: one primary on date night (both states), empty letters, empty photos')

    # ---- 4. capsule copy uses names, no relay jargon ----
    pa.goto(base + '#letters'); pa.locator('.lt-empty:not(.sm)').wait_for()
    pa.get_by_role('button', name='Write a letter').click()
    pa.locator('.sheet .seg button', has_text='On a date').click()
    hint_ph = pa.get_by_label('Visible line').get_attribute('placeholder')
    assert 'Muffy' in hint_ph or 'Maya' in hint_ph, hint_ph
    note = pa.locator('.sheet .lt-note').inner_text()
    assert 'relay' not in note.lower() and "can't be opened before" in note and 'on either phone' in note, note
    pa.keyboard.press('Escape')
    pa.locator('.sheet').wait_for(state='detached', timeout=3000)
    pa.evaluate("() => document.querySelectorAll('.scrim').forEach((n) => n.click())")
    print('ok: capsule copy')

    # ---- 7 + has-overlay: open a letter, symmetric padding ----
    pa.get_by_role('button', name='Write a letter').click()
    pa.locator('.sheet .seg button', has_text='Just a letter').click()
    pa.get_by_label('Letter', exact=True).fill('Short and sweet ' * 30)
    pa.get_by_role('button', name='Send letter').click()
    pa.locator('.sheet').wait_for(state='detached')
    env = pb.locator('.lt-env.plain:not(.mine)')
    pb.goto(base + '#letters'); env.wait_for(timeout=15000)
    env.click(); pb.locator('.lt-view').wait_for(); time.sleep(0.6)
    pad = pb.evaluate("""() => { const p = document.querySelector('.lt-paper').getBoundingClientRect(); const t = document.querySelector('.lt-paper-text').getBoundingClientRect();
        return [t.left - p.left, p.right - t.right, document.body.classList.contains('has-overlay')]; }""")
    assert abs(pad[0] - pad[1]) <= 2, pad
    assert pad[2], 'letter view sets has-overlay'
    shot(pb, 'letter_open')
    pb.get_by_role('button', name='Close letter').click()
    pb.locator('.lt-view').wait_for(state='detached', timeout=3000)
    assert not pb.evaluate("() => document.body.classList.contains('has-overlay')")
    print('ok: letter padding symmetric', pad)

    # ---- 5. photo viewer: history back closes it and stays on Photos ----
    pa.goto(base + '#photos'); pa.locator('.ph-empty').wait_for()
    pa.set_input_files('input[type=file][multiple]', [PIC])
    pa.get_by_role('button', name='Send', exact=True).click()
    pa.locator('.ph-tile').first.wait_for(timeout=15000)
    assert pa.locator('.ph-add-main.plain').count() == 0
    time.sleep(0.5)
    pa.locator('.ph-tile').first.click()
    pa.locator('.pv').wait_for(); time.sleep(0.5)
    assert pa.evaluate("() => document.body.classList.contains('has-overlay')")
    pa.go_back()
    pa.locator('.pv').wait_for(state='detached', timeout=4000)
    assert pa.url.endswith('#photos'), pa.url
    assert pa.locator('.ph-tile').count() == 1
    assert not pa.evaluate("() => document.body.classList.contains('has-overlay')")
    # close button also pops the viewer's entry: back again leaves Photos' entry untouched
    pa.locator('.ph-tile').first.click(); pa.locator('.pv').wait_for(); time.sleep(0.5)
    pa.get_by_role('button', name='Close', exact=True).click()
    pa.locator('.pv').wait_for(state='detached', timeout=4000)
    time.sleep(0.4)
    assert pa.url.endswith('#photos'), pa.url
    print('ok: photo viewer closes on back')

    # ---- 6. Draw/Touch segments: 44px each; dark selected lighter than track ----
    for scheme in ('light', 'dark'):
        pa.emulate_media(color_scheme=scheme)
        pa.goto(base + '#draw'); pa.locator('.draw-seg').wait_for(); time.sleep(0.4)
        hs = pa.evaluate("() => [...document.querySelectorAll('.draw-seg button')].map((b) => b.getBoundingClientRect().height)")
        assert all(h >= 44 for h in hs), hs
        lum = pa.evaluate("""() => {
            const seg = document.querySelector('.draw-seg'), on = seg.querySelector('button.on');
            return [getComputedStyle(seg).backgroundColor, getComputedStyle(on).backgroundColor]; }""")
        if scheme == 'dark':
            def rgb(s):
                import re
                v = [float(x) for x in re.findall(r'[\d.]+', s)]
                if s.startswith('color(srgb'):
                    v = [x * 255 for x in v[:3]] + v[3:]
                return v
            seg, on = rgb(lum[0]), rgb(lum[1])
            ls = 0.2126 * seg[0] + 0.7152 * seg[1] + 0.0722 * seg[2]
            lo = 0.2126 * on[0] + 0.7152 * on[1] + 0.0722 * on[2]
            assert lo > ls, ('selected should be lighter than the track in dark', lum)
            shot(pa, 'draw_seg_dark')
    pa.emulate_media(color_scheme='light')
    print('ok: draw segments')

    # ---- 8. halfway point uses both profile cities straight away ----
    pa.goto(base + '#together/geo'); pa.locator('.tg-who-grid').wait_for()
    pa.locator('.tg-dist').wait_for(timeout=8000)
    body = pa.locator('#main').inner_text()
    assert 'Dubai' in body and 'Madrid' in body, body
    assert 'Pick your city' not in body and 'Tap to pick' not in body and 'Use Dubai' not in body, body
    assert pa.locator('.tg-who-act', has_text='Change').count() == 1
    shot(pa, 'geo')
    print('ok: halfway point from profile cities')

    # ---- 10. pinned note heading is stable, author in meta ----
    pb.goto(base + '#us')
    pa.goto(base + '#us'); pa.locator('.us-note', has_text='Pinned note').wait_for(timeout=8000)
    pb.locator('.us-note').get_by_role('button', name='Leave one').click(timeout=8000)
    pb.locator('.sheet textarea').fill('Thinking of you')
    pb.locator('.sheet .btn.primary').click()
    pa.locator('.us-note .note-text', has_text='Thinking of you').wait_for(timeout=15000)
    t = pa.locator('.us-note').inner_text()
    assert 'Pinned note' in t and 'Pinned by' not in t, t
    assert pa.locator('.us-note .note-by').inner_text().startswith('From '), t
    print('ok: pinned note heading')

    # ---- 11. partner voice notes use the accent waveform ----
    pb.goto(base + '#letters'); pb.locator('.seg[role=tablist] button', has_text='Voice').click()
    pb.get_by_role('button', name='Record a voice note').click()
    pb.locator('.vr-lbl', has_text='Tap to stop').wait_for(timeout=8000)
    time.sleep(1.2)
    pb.get_by_role('button', name='Stop recording').click()
    pb.locator('.vr-preview').wait_for(timeout=8000)
    pb.get_by_role('button', name='Send').click()
    pb.locator('.vn-row.mine').wait_for(timeout=15000)
    pa.goto(base + '#letters'); pa.locator('.seg[role=tablist] button', has_text='Voice').click()
    pa.locator('.vn-row.them').wait_for(timeout=20000)
    col = pa.evaluate("""() => [getComputedStyle(document.querySelector('.vn-row.them .vn-wave i')).backgroundColor,
        getComputedStyle(document.querySelector('.vn-row.them')).getPropertyValue('--accent').trim()]""")
    mine_col = pb.evaluate("() => getComputedStyle(document.querySelector('.vn-row.mine .vn-wave i')).backgroundColor")
    assert col[0] != mine_col, (col, mine_col)
    shot(pa, 'voice_them')
    print('ok: partner voice in accent')

    assert not errors, errors
    print('ALL OK')
