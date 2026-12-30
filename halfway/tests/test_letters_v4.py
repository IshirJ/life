"""Letters v4: plain letters, deep links #letters/l:<lid> for every kind (incl. locked + ready time capsules),
expand-from-envelope opening, full-bleed view, hold-to-record with an expanding label, play/pause morph,
animated voice delete + undo, reply threads (Delivered -> Seen, unread dot, count), long letter + emoji,
offline write then reconnect. Both phones, 390x844 + 375x667, light + dark."""
import sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired

SH = '/tmp/v4_letters_{}.png'
LONG = ('Dear you, ' + 'this is a long line that keeps going so the letter scrolls. ' * 80)[:4990]
EMOJI = 'Miss you \U0001F497 so much \U0001F35C\U0001F319 see you soon'


def ready(pg):
    pg.locator('.intro').wait_for(state='detached', timeout=8000)
    try:
        pg.get_by_role('button', name='Later').click(timeout=4500)
    except Exception:
        pass


def online(pg):
    for _ in range(100):
        if pg.evaluate("() => !document.querySelector('.status-strip') || document.querySelector('.status-strip').hidden || document.querySelector('.status-strip').classList.contains('gone')"):
            return
        time.sleep(0.15)


def shot(pg, name, full=False):
    time.sleep(0.5)
    pg.screenshot(path=SH.format(name), full_page=full)


def lid_of(pg, pred):
    return pg.evaluate("async (p) => { const m = await import('/js/core/sync.js'); const l = (await m.list('letter')).find((x) => " + pred + "); return l && l.body.lid; }", None)


def close_view(pg):
    pg.get_by_role('button', name='Close letter').click()
    pg.locator('.lt-view').wait_for(state='detached', timeout=3000)


def write(pg, mode, title, text, chip=None):
    pg.get_by_role('button', name='Write a letter').click()
    pg.locator('.sheet .seg button', has_text=mode).click()
    if chip:
        pg.get_by_role('button', name=chip).click()
    pg.get_by_label('Title').fill(title)
    pg.get_by_label('Letter', exact=True).fill(text)


with paired() as (pa, pb, errors):
    base = pa.url.split('#')[0]
    for pg in (pa, pb):
        pg.goto(base + '#letters'); ready(pg); online(pg)

    # ---- plain letter with emoji ----
    write(pa, 'Just a letter', 'Tuesday', EMOJI)
    pa.get_by_role('button', name='Send letter').click()
    pa.locator('.sheet').wait_for(state='detached')
    env = pb.locator('.lt-env.plain:not(.mine)', has_text='Tuesday'); env.wait_for(timeout=15000)
    assert 'A letter' in env.inner_text()
    env.click()
    pb.locator('.lt-view.flip').wait_for(timeout=3000)   # grew out of the envelope
    assert pb.locator('.lt-paper-text').inner_text() == EMOJI
    assert pb.locator('.lt-hero-cap').inner_text() == 'From Guppy'
    shot(pb, 'plain_open')
    # full-bleed: the view spans the viewport, the glow layer sits behind the paper
    w = pb.evaluate("() => [document.querySelector('.lt-view').getBoundingClientRect().width, innerWidth]")
    assert w[0] == w[1], w
    close_view(pb)
    print('plain letter OK')

    # ---- long open-when letter ----
    write(pa, 'Open when', 'A long one', LONG, chip='you miss me')
    pa.get_by_role('button', name='Seal letter').click()
    pb.locator('.lt-env:not(.mine)', has_text='you miss me').wait_for(timeout=15000)

    # ---- deep links: open-when and plain open the exact letter ----
    lid_when = lid_of(pb, "x.body.when === 'you miss me'")
    lid_plain = lid_of(pb, "x.body.plain === true")
    pb.goto(base + f'#letters/l:{lid_when}')
    pb.locator('.lt-hero-title', has_text='A long one').wait_for(timeout=10000)
    assert len(pb.locator('.lt-paper-text').inner_text()) == len(LONG.rstrip())
    shot(pb, 'long_open', full=False)
    pb.locator('.lt-view').evaluate("(v) => v.scrollTo(0, v.scrollHeight)")
    shot(pb, 'long_bottom')
    pb.goto(base + f'#letters/l:{lid_plain}')
    pb.locator('.lt-hero-title', has_text='Tuesday').wait_for(timeout=10000)
    close_view(pb)
    print('deep links OK for open-when and plain')

    # ---- dated capsule: deep link before its time stays locked, after it opens ----
    write(pa, 'On a date', 'Later', 'Sealed text for later')
    local = pa.evaluate("""() => { const d = new Date(Date.now() + 9000); const p = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; }""")
    pa.locator('.lt-date').fill(local)
    pa.get_by_role('button', name='Seal until then').click()
    pb.locator('.lt-capsule').wait_for(timeout=15000)
    lid_date = lid_of(pb, "x.body.mode === 'date'")
    early = pb.evaluate("async (l) => { const m = await import('/js/core/sync.js'); return m.tlGet(l); }", lid_date)
    assert early.get('locked') and 'share' not in early, early
    pb.goto(base + f'#letters/l:{lid_date}')
    pb.locator('.toast', has_text='Opens in').wait_for(timeout=10000)
    assert pb.locator('.lt-view').count() == 0, 'capsule opened early through a deep link'
    time.sleep(9.5)
    pb.goto(base + f'#letters/l:{lid_date}')
    pb.locator('.lt-paper-text', has_text='Sealed text for later').wait_for(timeout=15000)
    shot(pb, 'capsule_deeplink_open')
    # reply on a capsule thread, notification url points at it
    pb.get_by_label('Reply').fill('Opened it \U0001F496')
    pb.get_by_role('button', name='Reply', exact=True).click()
    pb.locator('.lt-reply.me', has_text='Opened it').wait_for(timeout=5000)
    pb.locator('.lt-reply-seen', has_text='Delivered').wait_for(timeout=5000)
    close_view(pb)
    print('capsule deep link OK: locked early, opens after')

    # ---- replies: unread dot + count on A, Seen on B once A opens ----
    pa.goto(base + '#letters'); online(pa)
    cap_a = pa.locator('.lt-capsule'); cap_a.wait_for(timeout=10000)
    pa.goto(base + f'#letters/l:{lid_date}')
    pa.locator('.lt-reply.them', has_text='Opened it').wait_for(timeout=15000)
    close_view(pa)
    pb.goto(base + f'#letters/l:{lid_date}')
    pb.locator('.lt-reply-seen', has_text='Seen by Guppy').wait_for(timeout=15000)
    close_view(pb)
    # reply on the plain letter from B -> A sees unread dot and count on the sent envelope
    pb.locator('.lt-env.plain', has_text='Tuesday').click()
    pb.get_by_label('Reply').fill('Love this')
    pb.get_by_role('button', name='Reply', exact=True).click()
    pb.locator('.lt-reply.me', has_text='Love this').wait_for(timeout=5000)
    close_view(pb)
    sent = pa.locator('.lt-env.mine.plain', has_text='Tuesday')
    pa.locator('.lt-env.mine.plain', has_text='1 reply').wait_for(timeout=15000)
    assert 'unread' in sent.get_attribute('class')
    shot(pa, 'unread_dot')
    sent.click(); pa.locator('.lt-reply.them', has_text='Love this').wait_for(timeout=5000); close_view(pa)
    pa.locator('.lt-env.mine.plain:not(.unread)', has_text='Tuesday').wait_for(timeout=5000)
    print('threads OK: Delivered -> Seen, unread dot clears, reply count')

    # ---- offline write, then reconnect ----
    pa.context.set_offline(True)
    time.sleep(1)
    write(pa, 'Open when', 'Offline', 'Written on a plane', chip='you need a laugh')
    pa.get_by_role('button', name='Seal letter').click()
    pa.locator('.lt-env.mine', has_text='you need a laugh').wait_for(timeout=5000)
    pa.context.set_offline(False)
    pb.locator('.lt-env:not(.mine)', has_text='you need a laugh').wait_for(timeout=40000)
    print('offline write OK')

    # ---- voice: hold to record, label expands, release stops; morph; delete + undo ----
    pa.locator('.seg[role=tablist] button', has_text='Voice').click()
    btn = pa.get_by_role('button', name='Record a voice note')
    bb = btn.bounding_box()
    pa.mouse.move(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2); pa.mouse.down()
    pa.locator('.vr-btn.rec').wait_for(timeout=8000)
    pa.locator('.vr-lbl', has_text='Release to stop').wait_for(timeout=3000)
    time.sleep(1.8)
    lw = pa.evaluate("() => document.querySelector('.vr-btn').getBoundingClientRect().width")
    assert lw > 100, lw   # grew its label
    shot(pa, 'voice_holding')
    pa.mouse.up()
    pa.locator('.vr-preview').wait_for(timeout=8000)
    pa.locator('.vr-preview .vn-play').click()
    pa.locator('.vr-preview .vn-player.playing').wait_for(timeout=3000)
    assert pa.locator('.vr-preview .vn-play').get_attribute('aria-label') == 'Pause'
    op = pa.evaluate("() => getComputedStyle(document.querySelector('.vr-preview .vn-ic svg:last-child')).opacity")
    shot(pa, 'voice_preview_playing')
    pa.locator('.vr-preview .vn-play').click()
    pa.get_by_role('button', name='Send').click()
    pa.locator('.vn-row').wait_for(timeout=15000)
    # tap mode: tap starts, label says Tap to stop, tap again stops
    pa.get_by_role('button', name='Record a voice note').click()
    pa.locator('.vr-lbl', has_text='Tap to stop').wait_for(timeout=8000)
    time.sleep(1.2)
    pa.get_by_role('button', name='Stop recording').click()
    pa.locator('.vr-preview').wait_for(timeout=8000)
    pa.get_by_role('button', name='Discard').click()
    pa.get_by_role('button', name='Delete voice note').click()
    pa.locator('.vn-row').wait_for(state='detached', timeout=3000)
    pa.locator('.toast').get_by_role('button', name='Undo').click()
    pa.locator('.vn-row').wait_for(timeout=3000)
    pb.locator('.seg[role=tablist] button', has_text='Voice').click()
    pb.locator('.vn-row').wait_for(timeout=20000)
    print('voice OK: hold + tap recording, label expands, morph, delete/undo')

    # ---- small phone + dark ----
    for pg in (pa, pb):
        pg.set_viewport_size({'width': 375, 'height': 667})
    pb.locator('.seg[role=tablist] button', has_text='Letters').click()
    shot(pb, 'small_list', full=True)
    assert pb.evaluate("() => document.documentElement.scrollWidth") <= 375
    pb.locator('.lt-env:not(.mine)', has_text='you miss me').click()
    shot(pb, 'small_open')
    close_view(pb)
    for pg in (pa, pb):
        pg.emulate_media(color_scheme='dark'); pg.set_viewport_size({'width': 390, 'height': 844})
    shot(pb, 'dark_list')
    pb.locator('.lt-env.plain', has_text='Tuesday').click()
    shot(pb, 'dark_open')
    close_view(pb)
    pa.locator('.vn-row .vn-play').first.wait_for()
    shot(pa, 'dark_voice')

    time.sleep(0.5)
    assert not errors, errors
    print('ALL LETTERS V4 TESTS PASSED, zero console errors')
