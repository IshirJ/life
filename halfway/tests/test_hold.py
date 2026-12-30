"""Touch (route #draw/touch): one holding, both holding (grows, pooled + capped particles, clock counts up
via countUp, bloom only on the heart), voices recorded only while both hold, the mic released the moment the
hold ends and when leaving the tab, the Listen card (play, pause, Play again), the longest-hold record, names in
the copy, the full-bleed hero with the newest shared photo, and no swipe-to-tab while holding.
Screenshots in /tmp/hold_*.png."""
import os, sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired, URL
from PIL import Image

# Track every mic stream the page opens so we can prove they are stopped.
TRACK = """(() => { const md = navigator.mediaDevices; if (!md || md.__wrapped) return; md.__wrapped = true;
  const orig = md.getUserMedia.bind(md); window.__streams = [];
  md.getUserMedia = async (c) => { const s = await orig(c); window.__streams.push(s); return s; }; })()"""
LIVE_TRACKS = "() => (window.__streams || []).flatMap(s => s.getTracks()).filter(t => t.readyState === 'live').length"
OPENED = "() => (window.__streams || []).length"


def poll(fn, timeout=12, msg='condition'):
    end = time.time() + timeout
    while time.time() < end:
        v = fn()
        if v:
            return v
        time.sleep(0.1)
    raise AssertionError('timed out: ' + msg)


def later(p):
    try:
        p.get_by_role('button', name='Later').click(timeout=4000)
    except Exception:
        pass


def center(p):
    b = p.locator('.touch-pad').bounding_box()
    return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2


with paired() as (pa, pb, errors):
    for p in (pa, pb):
        p.locator('.intro').wait_for(state='detached', timeout=8000)
        later(p)
        p.context.add_init_script(TRACK)
        p.evaluate(TRACK)

    # a shared photo first, so the Touch hero has something real behind it
    os.makedirs('/tmp/hold_test', exist_ok=True)
    Image.new('RGB', (1200, 900), (190, 120, 110)).save('/tmp/hold_test/p.jpg', 'JPEG')
    pa.goto(URL + '#photos'); pa.locator('.ph-empty').wait_for()
    pa.set_input_files('input[type=file][multiple]', '/tmp/hold_test/p.jpg')
    pa.get_by_role('button', name='Send', exact=True).click()
    pa.locator('.ph-grid .ph-tile').first.wait_for(timeout=15000)

    for p in (pa, pb):
        p.goto(URL + '#draw/touch')
        p.locator('.touch-pad').wait_for()
    pa.locator('.touch-hero.has-photo').wait_for(timeout=10000)
    time.sleep(0.8)  # let the screen's entrance animation finish
    hero = pa.locator('.touch-hero').bounding_box()
    vp = pa.viewport_size
    assert abs(hero['x']) < 1 and abs(hero['y']) < 1 and abs(hero['width'] - vp['width']) < 1 and abs(hero['height'] - vp['height']) < 1, ('hero must be full-bleed', hero, vp)
    pb.locator('.draw-pres', has_text='Guppy is here').wait_for(timeout=10000)
    assert 'Muffy' in pa.locator('.touch-sub').inner_text()
    assert pa.locator('.touch-pad').get_attribute('data-noswipe') is not None
    pa.screenshot(path='/tmp/hold_idle.png')
    print('ok hero full-bleed with photo, names in copy')

    # 1. one holding: rings, partner sees "Guppy is holding on"; releasing alone stops any warmed mic at once
    x, y = center(pa)
    pa.mouse.move(x, y); pa.mouse.down()
    pb.locator('.touch-title', has_text='Guppy is holding on').wait_for(timeout=5000)
    assert pa.locator('.touch-title').inner_text() == 'Waiting for Muffy'
    assert pb.locator('.touch-ring.them.on').count() == 1
    pa.mouse.up()
    poll(lambda: pa.evaluate(LIVE_TRACKS) == 0, timeout=1, msg='mic released right after a lone hold')
    pb.locator('.touch-title', has_text='Hold your thumb').wait_for(timeout=5000)
    print('ok one holding, mic off on release')

    # 2. both holding: clock counts up via countUp, particles pooled and capped, bloom only on the heart
    OFF = "() => [document.querySelector('.touch-clock').offsetTop, document.querySelector('.touch-pad').offsetTop]"
    off0 = pa.evaluate(OFF)
    for p in (pa, pb):
        x, y = center(p)
        p.mouse.move(x, y); p.mouse.down()
    pa.locator('.touch-pad.both').wait_for(timeout=8000)
    pb.locator('.touch-pad.both').wait_for(timeout=8000)
    time.sleep(1.5)
    assert pa.locator('.touch-body.recording').count() == 1, 'recording while both hold'
    nodes = []
    for _ in range(12):
        time.sleep(0.5)
        nodes.append(pa.evaluate("() => document.querySelector('.touch-fx').childElementCount"))
    assert max(nodes) <= 28, ('particles must be capped', nodes)
    secs = int(pa.locator('.touch-clock').get_attribute('data-n'))
    assert secs >= 6, secs
    assert pa.locator('.touch-clock').inner_text() == f'0:{secs:02d}' or abs(int(pa.locator('.touch-clock').inner_text().split(':')[1]) - secs) <= 1
    assert pa.evaluate(OFF) == off0, ('clock and pad must not jump when the clock appears', off0, pa.evaluate(OFF))
    core_filter = pa.evaluate("() => getComputedStyle(document.querySelector('.touch-pad.both .touch-core')).filter")
    assert 'drop-shadow' in core_filter, core_filter
    assert 'Muffy' in pa.locator('.touch-sub').inner_text()
    pa.screenshot(path='/tmp/hold_both.png')
    pa.emulate_media(color_scheme='dark'); time.sleep(0.3)
    pa.screenshot(path='/tmp/hold_both_dark.png')
    pa.emulate_media(color_scheme='light')
    print(f'ok both holding: clock {secs}s, particles {max(nodes)} max, bloom {core_filter[:40]}')

    # 3. a swipe while holding never moves to another tab
    pb.evaluate("""() => { const t = document.querySelector('.touch-pad'); const r = t.getBoundingClientRect();
      const o = { pointerType: 'touch', bubbles: true, pointerId: 11 }; const x = r.left + r.width / 2, y = r.top + r.height / 2;
      t.dispatchEvent(new PointerEvent('pointerdown', { ...o, clientX: x, clientY: y }));
      for (let i = 1; i < 10; i++) t.dispatchEvent(new PointerEvent('pointermove', { ...o, clientX: x - i * 25, clientY: y })); }""")
    time.sleep(0.4)
    assert 'draw' in pb.url

    # 4. let go: mics released at once on both, voices arrive, record kept
    for p in (pa, pb):
        p.mouse.up()
    poll(lambda: pa.evaluate(LIVE_TRACKS) == 0 and pb.evaluate(LIVE_TRACKS) == 0, timeout=1, msg='mics released immediately')
    assert pa.evaluate(OPENED) >= 1
    pa.locator('.touch-best', has_text='Longest together').wait_for(timeout=8000)
    pb.locator('.touch-listen').wait_for(timeout=25000)
    assert 'Guppy left you a voice' in pb.locator('.touch-listen').inner_text()
    assert pb.locator('.touch-mic.folded').count() == 1, 'mic toggle folds to its icon next to the Listen card'
    pb.screenshot(path='/tmp/hold_listen.png')
    print('ok mics released, record:', pa.locator('.touch-best').inner_text())

    # 5. Listen: play, it can pause, then Play again
    dur = int(pb.locator('.touch-listen .meta').inner_text().split(' s')[0])
    pb.locator('.touch-play').click()
    pb.locator('.touch-play[aria-label="Pause"]').wait_for(timeout=5000)
    assert 'Guppy\'s last voice' in pb.locator('.touch-listen').inner_text()
    pb.locator('.touch-play').click()
    pb.locator('.touch-play[aria-label="Resume"]').wait_for(timeout=5000)
    pb.locator('.touch-play').click()
    pb.locator('.touch-play[aria-label="Pause"]').wait_for(timeout=5000)
    pb.locator('.touch-play[aria-label="Play again"]').wait_for(timeout=(dur + 15) * 1000)
    print('ok Listen -> Pause -> Resume -> Play again')

    # 6. leaving the tab mid-hold releases the mic
    for p in (pa, pb):
        x, y = center(p)
        p.mouse.move(x, y); p.mouse.down()
    pa.locator('.touch-body.recording').wait_for(timeout=8000)
    assert pa.evaluate(LIVE_TRACKS) >= 1
    pa.locator('nav.dock button[aria-label="Us"]').dispatch_event('click')
    poll(lambda: pa.evaluate(LIVE_TRACKS) == 0, timeout=2, msg='mic released when leaving the tab')
    pb.mouse.up()
    print('ok mic released on leaving the tab')

    errs = [e for e in errors if 'play' not in e.lower()]
    assert not errs, errs
    print('zero console errors')
    print('ALL HOLD TESTS PASSED')
