"""Draw tab, second pass: presence from live strokes, tools sync, undo, save without duplicates,
24-hour auto-archive (faked clock), rotate/resize, offline drawing then reconnect, swipe vs draw,
keyboard undo, and no 'your person' fallback copy. Screenshots in /tmp/drawmore_*.png."""
import sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired, URL

INK = """() => { const c = document.querySelector('canvas.draw-ink'); if (!c || !c.width) return -1;
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
  for (let i = 3; i < d.length; i += 16) if (d[i] > 0) n++; return n; }"""
LIST = """async (t) => { const s = await import('/js/core/sync.js'); return (await s.list(t)).map(i => ({ id: i.id, ts: i.ts, person: i.person, body: i.body })); }"""
FIELD = """async () => (await import('/js/core/sync.js')).field('draw.canvas')"""


def poll(fn, timeout=12, msg='condition'):
    end = time.time() + timeout
    while time.time() < end:
        v = fn()
        if v:
            return v
        time.sleep(0.15)
    raise AssertionError('timed out: ' + msg)


def stroke(p, pts, lift=True):
    b = p.locator('canvas.draw-ink').bounding_box()
    xy = [(b['x'] + x * b['width'], b['y'] + y * b['height']) for x, y in pts]
    p.mouse.move(*xy[0]); p.mouse.down()
    for x, y in xy[1:]:
        p.mouse.move(x, y, steps=4); time.sleep(0.02)
    if lift:
        p.mouse.up()


def wave(y0, x0=0.15, x1=0.85, n=12, amp=0.04):
    return [(x0 + (x1 - x0) * i / (n - 1), y0 + (amp if i % 2 else -amp)) for i in range(n)]


def later(p):
    try:
        p.get_by_role('button', name='Later').click(timeout=4000)
    except Exception:
        pass


def strokes_on(p, cid):
    return [s for s in p.evaluate(LIST, 'stroke') if s['body'].get('cid') == cid]


with paired() as (pa, pb, errors):
    for p in (pa, pb):
        p.locator('.intro').wait_for(state='detached', timeout=8000)
        later(p)
        p.goto(URL + '#draw')
        p.locator('canvas.draw-ink').wait_for()
    pb.locator('.draw-pres', has_text='Guppy is here').wait_for(timeout=10000)
    time.sleep(0.8)
    cid = pa.evaluate(FIELD)
    assert cid and cid == pb.evaluate(FIELD)

    # 1. live stroke: B sees ink and the "is drawing" pill before A lifts; presence never says away while drawing
    pa.locator('.draw-swatch[aria-label="Red"]').click()
    pa.locator('.draw-width[aria-label="Thick line"]').click()
    stroke(pa, wave(0.25), lift=False)
    pb.locator('.draw-activity.on', has_text='Guppy is drawing').wait_for(timeout=5000)
    poll(lambda: pb.evaluate(INK) > 0, msg='live ink on B')
    assert 'away' not in pb.locator('.draw-pres').inner_text()
    pb.screenshot(path='/tmp/drawmore_live_b.png')
    pa.mouse.up()
    s1 = poll(lambda: strokes_on(pb, cid), msg='stroke stored on B')[0]
    assert s1['body']['pen'] == 'hi' and abs(s1['body']['w'] - 0.03) < 1e-9 and s1['body']['mode'] == 'draw', s1['body']
    print('ok live stroke, colour + width synced, presence pill')

    # 2. eraser stroke syncs as an erase
    pa.locator('.draw-tool[aria-label="Eraser"]').click()
    assert pa.locator('.draw-tool[aria-label="Eraser"]').get_attribute('aria-pressed') == 'true'
    stroke(pa, [(0.2, 0.25), (0.5, 0.25)])
    poll(lambda: any(s['body']['mode'] == 'erase' for s in strokes_on(pb, cid)), msg='erase stroke on B')
    pa.locator('.draw-swatch[aria-label="Ink"]').click()
    assert pa.locator('.draw-tool[aria-label="Eraser"]').get_attribute('aria-pressed') == 'false'
    print('ok eraser')

    # 3. undo (button and Cmd/Ctrl+Z) removes only my last line, on both phones
    stroke(pb, wave(0.6))
    poll(lambda: len(strokes_on(pa, cid)) == 3, msg='B stroke reached A')
    pa.locator('.draw-tool[aria-label="Undo my last line"]').click()
    poll(lambda: len(strokes_on(pb, cid)) == 2, msg='undo synced')
    assert all(s['person'] != 'A' or s['body']['mode'] != 'erase' for s in strokes_on(pb, cid))
    pa.locator('.draw-screen .screen-title').click()  # focus the page
    pa.keyboard.press('Control+z')
    poll(lambda: len([s for s in strokes_on(pb, cid) if s['person'] == 'A']) == 0, msg='ctrl+z synced')
    assert len(strokes_on(pa, cid)) == 1  # B's line stays
    print('ok undo button + keyboard')

    # 4. save to gallery, and saving the same lines again does not duplicate
    pa.locator('.draw-tool[aria-label="Save to gallery"]').click()
    poll(lambda: len(pa.evaluate(LIST, 'drawing')) == 1, msg='drawing saved')
    pa.locator('.draw-tool[aria-label="Save to gallery"]').click()
    pa.locator('.toast', has_text='Already saved in Photos').wait_for(timeout=5000)
    time.sleep(0.5)
    assert len(pa.evaluate(LIST, 'drawing')) == 1
    print('ok save + no duplicate save')

    # 5. rotate / resize: canvas keeps its 3:4 paper, stays above the dock, ink survives
    for vp in ({'width': 844, 'height': 390}, {'width': 375, 'height': 667}, {'width': 390, 'height': 844}):
        pa.set_viewport_size(vp)
        time.sleep(0.6)
        st = pa.locator('.draw-stage').bounding_box()
        dock = pa.locator('nav.dock').bounding_box()
        assert abs(st['width'] / st['height'] - 0.75) < 0.02, (vp, st)
        if vp['height'] > 500:
            assert st['y'] + st['height'] <= dock['y'] + 1, ('canvas under the dock', vp, st, dock)
        assert pa.evaluate(INK) > 0, ('ink lost after resize', vp)
        pa.screenshot(path=f"/tmp/drawmore_{vp['width']}x{vp['height']}.png")
    print('ok rotate/resize')

    # 6. swipe on the canvas or the Touch pad never changes tab (shell ignores data-noswipe)
    SWIPE = """(sel) => { const t = document.querySelector(sel); const r = t.getBoundingClientRect();
      const o = { pointerType: 'touch', bubbles: true, pointerId: 7, isPrimary: true };
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      t.dispatchEvent(new PointerEvent('pointerdown', { ...o, clientX: x, clientY: y }));
      for (let i = 1; i <= 10; i++) t.dispatchEvent(new PointerEvent('pointermove', { ...o, clientX: x - i * 20, clientY: y }));
      t.dispatchEvent(new PointerEvent('pointerup', { ...o, clientX: x - 200, clientY: y })); }"""
    pb.evaluate(SWIPE, '.draw-stage-wrap')
    time.sleep(0.6)
    assert pb.url.endswith('#draw'), pb.url
    print('ok swipe on canvas keeps Draw')

    # 7. offline drawing on A reaches B after reconnect
    n_before = len(strokes_on(pb, cid))
    pa.context.set_offline(True)
    time.sleep(0.5)
    stroke(pa, wave(0.8))
    time.sleep(0.5)
    assert len(strokes_on(pb, cid)) == n_before
    pa.context.set_offline(False)
    poll(lambda: len(strokes_on(pb, cid)) == n_before + 1, timeout=25, msg='offline stroke after reconnect')
    poll(lambda: pb.evaluate(INK) > 0)
    print('ok offline then reconnect')

    # 8. the 24-hour archive: fake the clock 25 h ahead on A, the canvas is saved with its time span,
    #    both phones move to the same fresh canvas, and the gallery never shows it twice.
    lines = strokes_on(pa, cid)
    first, last = min(s['ts'] for s in lines), max(s['ts'] for s in lines)
    pa.evaluate("() => { const real = Date.now.bind(Date); const off = 25 * 3600e3; Date.now = () => real() + off; document.dispatchEvent(new Event('visibilitychange')); }")
    new_cid = poll(lambda: (lambda c: c if c and c != cid else None)(pa.evaluate(FIELD)), timeout=15, msg='canvas switched')
    auto = poll(lambda: [d for d in pa.evaluate(LIST, 'drawing') if d['body'].get('auto')], timeout=15, msg='auto drawing')
    assert len(auto) == 1 and auto[0]['body']['cid'] == cid and auto[0]['body']['from'] == first and auto[0]['body']['to'] == last, auto
    poll(lambda: pb.evaluate(FIELD) == new_cid, msg='B on fresh canvas')
    poll(lambda: pb.evaluate(INK) == 0, msg='B canvas empty after archive')
    assert pa.evaluate(INK) == 0
    # a second, identical copy (the other phone archiving too) must not show twice
    pb.evaluate("""async (b) => { const s = await import('/js/core/sync.js'); await s.putItem('drawing', b, { notice: null }); }""", {**auto[0]['body']})
    pb.goto(URL + '#photos')
    pb.locator('.ph-grid .ph-tile').first.wait_for(timeout=15000)
    time.sleep(1.5)
    n_tiles = pb.locator('.ph-grid .ph-tile').count()
    assert n_tiles == 2, ('manual save + one archive expected', n_tiles)
    pb.locator('.ph-grid .ph-tile[aria-label^="Drawing"]').first.click()
    pb.locator('.pv-when').wait_for()
    whens = []
    for _ in range(2):
        whens.append(pb.locator('.pv-who').inner_text() + ' | ' + pb.locator('.pv-when').inner_text())
        pb.keyboard.press('ArrowRight'); time.sleep(0.5)
    assert any(w.startswith('You and Guppy | Our canvas') for w in whens), whens
    pb.screenshot(path='/tmp/drawmore_archived_viewer.png')
    pb.keyboard.press('Escape')
    print('ok 24h archive, span, no duplicates:', whens)

    # 9. no "your person" / "them" fallbacks anywhere in Draw or Touch
    for p in (pa,):
        p.goto(URL + '#draw/touch')
        p.locator('.touch-pad').wait_for()
        txt = p.locator('.draw-screen').inner_text().lower()
        assert 'your person' not in txt and 'your partner' not in txt, txt
    assert not errors, errors
    print('zero console errors')
    print('ALL DRAW MORE TESTS PASSED')
