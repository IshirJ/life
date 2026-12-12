import sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired, URL

INK = """() => { const c = document.querySelector('canvas.draw-ink'); if (!c || !c.width) return -1;
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
  for (let i = 3; i < d.length; i += 16) if (d[i] > 0) n++; return n; }"""
COUNT = """async (t) => { const s = await import('/js/core/sync.js'); return (await s.list(t)).length; }"""


def poll(p, js, timeout=10):
    end = time.time() + timeout
    while time.time() < end:
        if p.evaluate(js):
            return True
        time.sleep(0.15)
    raise AssertionError('timed out waiting for: ' + js)


BG_PX = """() => { const c = document.querySelector('canvas.draw-bg'); const d = c.getContext('2d').getImageData(Math.floor(c.width / 2), 4, 1, 1).data; return [d[0], d[1], d[2]]; }"""
PAPER = """() => getComputedStyle(document.documentElement).getPropertyValue('--raised').trim()"""


def hex_rgb(h):
    h = h.strip().lstrip('#'); return [int(h[i:i + 2], 16) for i in (0, 2, 4)]


def near(a, b, tol=6):
    return all(abs(x - y) <= tol for x, y in zip(a, b))


def ink(p):
    return p.evaluate(INK)


def wait_ink(p, cond, timeout=8):
    end = time.time() + timeout
    while time.time() < end:
        n = ink(p)
        if cond(n):
            return n
        time.sleep(0.1)
    raise AssertionError(f'ink condition not met, last={ink(p)}')


def stage_box(p):
    return p.locator('canvas.draw-ink').bounding_box()


def stroke(p, pts, lift=True, step_sleep=0.02):
    b = stage_box(p)
    xy = [(b['x'] + x * b['width'], b['y'] + y * b['height']) for x, y in pts]
    p.mouse.move(*xy[0]); p.mouse.down()
    for x, y in xy[1:]:
        p.mouse.move(x, y, steps=4); time.sleep(step_sleep)
    if lift:
        p.mouse.up()


def wave(y0, x0=0.15, x1=0.85, n=14, amp=0.05):
    return [(x0 + (x1 - x0) * i / (n - 1), y0 + (amp if i % 2 else -amp)) for i in range(n)]


with paired() as (pa, pb, errors):
    for p in (pa, pb):
        p.locator('nav.dock button[aria-label="Draw"]').click()
        p.locator('canvas.draw-ink').wait_for()
    pb.locator('.draw-pres', has_text='Guppy is here').wait_for(timeout=10000)
    pa.locator('.draw-pres', has_text='Muffy is here').wait_for(timeout=10000)
    # both sides agree on the canvas id
    time.sleep(1.0)
    ca = pa.evaluate("async () => (await import('/js/core/sync.js')).field('draw.canvas')")
    cb = pb.evaluate("async () => (await import('/js/core/sync.js')).field('draw.canvas')")
    assert ca and ca == cb, (ca, cb)
    pa.screenshot(path='/tmp/draw_empty.png')
    assert ink(pa) == 0 and ink(pb) == 0

    # 1. live: A draws, B sees pixels before A lifts
    pa.locator('.draw-swatch[aria-label="Red"]').click()
    stroke(pa, wave(0.3), lift=False)
    n_live = wait_ink(pb, lambda n: n > 50)
    assert pb.locator('.draw-activity.on').count() == 1, 'B should show "Guppy is drawing"'
    assert pb.locator('.draw-ring.on').count() == 1
    assert 'Guppy is drawing' in pb.locator('.draw-activity').inner_text()
    pb.screenshot(path='/tmp/draw_live_b.png'); pb.screenshot(path='/tmp/v2_draw_live.png')
    print('live OK: B pixels before A lifted =', n_live)
    pa.mouse.up()
    time.sleep(1.5)
    assert pb.evaluate(COUNT, 'stroke') == 1, 'durable stroke item reached B'
    na, nb = ink(pa), ink(pb)
    print('after lift: A', na, 'B', nb)
    assert abs(na - nb) / max(na, nb) < 0.15, (na, nb)

    # B draws too, in sage, thick
    pb.locator('.draw-swatch[aria-label="Ink"]').click()
    pb.locator('button[aria-label="Thick line"]').click()
    stroke(pb, [(0.2, 0.6), (0.35, 0.7), (0.5, 0.62), (0.65, 0.75), (0.8, 0.65)])
    time.sleep(1.5)
    assert pa.evaluate(COUNT, 'stroke') == 2
    pa.screenshot(path='/tmp/draw_two.png')
    print('B -> A OK')
    # paper = --raised, light and dark; strokes re-ink on scheme change
    assert near(pa.evaluate(BG_PX), hex_rgb(pa.evaluate(PAPER))), (pa.evaluate(BG_PX), pa.evaluate(PAPER))
    pa.screenshot(path='/tmp/v2_draw_light.png')
    pa.emulate_media(color_scheme='dark'); time.sleep(0.6)
    dark_paper = hex_rgb(pa.evaluate(PAPER))
    assert sum(dark_paper) < 200, dark_paper
    poll(pa, "() => { const c = document.querySelector('canvas.draw-bg'); const d = c.getContext('2d').getImageData(Math.floor(c.width / 2), 4, 1, 1).data; return d[0] + d[1] + d[2] < 200; }")
    assert ink(pa) > 50
    pa.screenshot(path='/tmp/v2_draw_dark.png')
    pa.emulate_media(color_scheme='light'); time.sleep(0.6)
    assert near(pa.evaluate(BG_PX), hex_rgb(pa.evaluate(PAPER)))
    print('paper follows light/dark OK')

    # 2. durable: B reloads and still sees both strokes
    before = ink(pb)
    pb.screenshot(path='/tmp/draw_b_before_reload.png')
    pb.reload(); pb.locator('canvas.draw-ink').wait_for()
    after = wait_ink(pb, lambda n: n > 0)
    time.sleep(0.8); after = ink(pb)
    pb.screenshot(path='/tmp/draw_b_after_reload.png')
    print('B reload: before', before, 'after', after)
    assert abs(after - before) / before < 0.1, (before, after)  # same size canvas, same strokes

    # 3. undo: A undoes its own stroke, gone on both
    a_before, b_before = ink(pa), ink(pb)
    pa.locator('button[aria-label="Undo my last line"]').click()
    wait_ink(pa, lambda n: n < a_before * 0.8)
    wait_ink(pb, lambda n: n < b_before * 0.8)
    time.sleep(0.5)
    assert pa.evaluate(COUNT, 'stroke') == 1 and pb.evaluate(COUNT, 'stroke') == 1
    assert pa.locator('button[aria-label="Undo my last line"]').is_disabled(), 'A has nothing left to undo'
    print('undo OK: A', a_before, '->', ink(pa), ' B', b_before, '->', ink(pb))

    # 4. eraser: A erases across B's sage stroke
    a_before, b_before = ink(pa), ink(pb)
    pa.locator('button[aria-label="Eraser"]').click()
    pa.locator('button[aria-label="Thick line"]').click()
    stroke(pa, [(0.5, 0.45), (0.5, 0.6), (0.5, 0.75), (0.5, 0.9)])
    wait_ink(pb, lambda n: n < b_before * 0.93)
    time.sleep(1.0)
    print('eraser OK: A', a_before, '->', ink(pa), ' B', b_before, '->', ink(pb))
    pa.screenshot(path='/tmp/draw_erased.png')
    # draw some more so the saved picture has content
    pa.locator('.draw-swatch[aria-label="Pink"]').click()
    pa.locator('button[aria-label="Medium line"]').click()
    stroke(pa, [(0.3, 0.2), (0.4, 0.12), (0.5, 0.2), (0.6, 0.12), (0.7, 0.2)])
    pa.locator('.draw-swatch[aria-label="Ink"]').click()
    pa.locator('button[aria-label="Thin line"]').click()
    stroke(pa, [(0.5, 0.25), (0.5, 0.35), (0.48, 0.42)])
    pa.mouse.click(stage_box(pa)['x'] + 60, stage_box(pa)['y'] + 60)  # a dot
    time.sleep(1.2)
    pa.screenshot(path='/tmp/draw_a.png')
    pb.screenshot(path='/tmp/draw_b.png')

    # 5. save to gallery
    pa.locator('button[aria-label="Save to gallery"]').click()
    pa.wait_for_selector('.toast:has-text("Saved to the gallery")', timeout=8000)
    assert pa.evaluate(COUNT, 'drawing') == 1
    poll(pb, "async () => (await (await import('/js/core/sync.js')).list('drawing')).length === 1")
    f = pb.evaluate("async () => (await (await import('/js/core/sync.js')).list('drawing'))[0].body")
    poll(pb, f"async () => !!(await (await import('/js/core/sync.js')).fileBlob('{f['f']}'))", 15)
    # render the saved JPEG on B for a look
    pb.evaluate(f"""async () => {{ const s = await import('/js/core/sync.js'); const u = await s.fileUrl('{f['f']}');
      const img = document.createElement('img'); img.src = u; img.id = 'saved-preview'; img.style.position = 'fixed'; img.style.inset = '0';
      img.style.width = '100%'; img.style.zIndex = '999'; img.style.background = '#000'; document.body.appendChild(img); await img.decode(); }}""")
    pb.screenshot(path='/tmp/draw_saved_jpeg.png')
    px = pb.evaluate("""() => { const i = document.getElementById('saved-preview'); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight;
      const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(c.width - 6, c.height - 6, 1, 1).data; return [d[0], d[1], d[2]]; }""")
    assert near(px, hex_rgb(pa.evaluate(PAPER)), 8), ('saved JPEG background should be the paper colour', px)
    pb.evaluate("document.getElementById('saved-preview').remove()")
    print('save OK:', f)

    # 6. Touch mode
    for p in (pa, pb):
        p.get_by_role('tab', name='Touch').click()
    time.sleep(1.2)
    pa.screenshot(path='/tmp/draw_touch_idle.png')
    ba, bb = pa.locator('.touch-pad').bounding_box(), pb.locator('.touch-pad').bounding_box()
    pa.mouse.move(ba['x'] + ba['width'] / 2, ba['y'] + ba['height'] / 2); pa.mouse.down()
    pb.wait_for_selector('.touch-ring.them.on', timeout=5000)
    assert 'Guppy is holding on' in pb.locator('.touch-text').inner_text()
    pa.screenshot(path='/tmp/draw_touch_waiting.png'); pb.screenshot(path='/tmp/v2_draw_touch_partner.png')
    pb.mouse.move(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2); pb.mouse.down()
    pa.wait_for_selector('.touch-pad.both', timeout=5000)
    pb.wait_for_selector('.touch-pad.both', timeout=5000)
    for _ in range(25):  # held across several 400 ms keepalives
        time.sleep(0.1)
        st = (pa.locator('.touch-pad.both').count(), pb.locator('.touch-pad.both').count(), pa.locator('.touch-pad.held').count(), pb.locator('.touch-pad.held').count(), pa.locator('.touch-ring.them.on').count(), pb.locator('.touch-ring.them.on').count())
        if st != (1, 1, 1, 1, 1, 1): print('touch state', st)
    assert pa.locator('.touch-pad.both').count() == 1 and pb.locator('.touch-pad.both').count() == 1
    assert "You're both here" in pa.locator('.touch-text').inner_text()
    pa.screenshot(path='/tmp/draw_touch_both.png'); pa.screenshot(path='/tmp/v2_draw_touch_light.png')
    pa.emulate_media(color_scheme='dark'); time.sleep(0.8)
    pa.screenshot(path='/tmp/v2_draw_touch_dark.png')
    pa.emulate_media(color_scheme='light')
    print('touch glow OK')
    pb.mouse.up()
    pa.wait_for_selector('.touch-pad:not(.both)', timeout=3000)
    assert 'Waiting for Muffy' in pa.locator('.touch-text').inner_text()
    pa.mouse.up()
    print('touch release OK')

    # 7. partner offline in Touch mode
    pb.goto('about:blank')
    pa.locator('.touch-text', has_text="Muffy isn't in the app right now").wait_for(timeout=10000)
    pa.screenshot(path='/tmp/draw_touch_offline.png')
    print('offline copy OK')

    # 8. new canvas (confirm) clears for both
    pb.goto(URL + '#draw'); pb.locator('nav.dock').wait_for(); pb.locator('nav.dock button[aria-label="Draw"]').click(); pb.locator('canvas.draw-ink').wait_for()
    pa.get_by_role('tab', name='Draw').click()
    wait_ink(pb, lambda n: n > 0)
    old = pa.evaluate("async () => (await import('/js/core/sync.js')).field('draw.canvas')")
    pa.locator('button[aria-label="New canvas"]').click()
    pa.locator('.sheet').wait_for()
    pa.screenshot(path='/tmp/draw_newcanvas_confirm.png')
    pa.locator('.sheet button', has_text='New canvas').click()
    wait_ink(pa, lambda n: n == 0)
    wait_ink(pb, lambda n: n == 0)
    new = pb.evaluate("async () => (await import('/js/core/sync.js')).field('draw.canvas')")
    assert new != old
    print('new canvas OK')

    # 9. draw over a photo (mount with a photo sub-route; shell doesn't restore sub from the URL)
    fid = pa.evaluate("""async () => {
      const c = document.createElement('canvas'); c.width = 900; c.height = 1200; const x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 900, 1200); g.addColorStop(0, '#3c4a5a'); g.addColorStop(1, '#a5765e');
      x.fillStyle = g; x.fillRect(0, 0, 900, 1200); x.fillStyle = '#e8d7b9'; x.beginPath(); x.arc(620, 380, 120, 0, 7); x.fill();
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
      const s = await import('/js/core/sync.js'); return s.putFile(blob, { kind: 'photo' }); }""")
    pa.evaluate(f"""async () => {{
      const {{ makeApi }} = await import('/js/core/api.js'); const api = makeApi(() => {{}}); api.sub = 'photo:{fid}';
      api.openSettings = () => {{}}; await api._loadProfiles();
      const main = document.getElementById('main'); main.replaceChildren(); const s = document.createElement('div'); s.className = 'screen'; main.append(s);
      const mod = (await import('/js/features/draw.js')).default; window.__photoDraw = await mod.mount(s, api); }}""")
    pa.wait_for_selector('.draw-stage.has-photo', timeout=8000)
    pa.locator('.draw-swatch[aria-label="Cream"]').click()
    stroke(pa, wave(0.7, amp=0.04))
    time.sleep(1.0)
    pa.screenshot(path='/tmp/draw_photo.png')
    strokes = pa.evaluate("async () => (await (await import('/js/core/sync.js')).list('stroke')).map(s => s.body.cid)")
    assert f'p-{fid}' in strokes, strokes
    print('photo canvas OK')

    # landscape + desktop layouts
    pb.set_viewport_size({'width': 844, 'height': 390}); time.sleep(0.6)
    pb.screenshot(path='/tmp/draw_landscape.png')
    pb.emulate_media(color_scheme='dark'); time.sleep(0.5); pb.screenshot(path='/tmp/v2_draw_landscape_dark.png'); pb.emulate_media(color_scheme='light')
    pa.set_viewport_size({'width': 844, 'height': 390}); time.sleep(0.6)
    pa.screenshot(path='/tmp/draw_landscape_photo.png')
    pb.set_viewport_size({'width': 1280, 'height': 860}); time.sleep(0.6)
    pb.screenshot(path='/tmp/draw_desktop.png')
    pb.set_viewport_size({'width': 844, 'height': 390}); pb.get_by_role('tab', name='Touch').click(); time.sleep(0.6)
    pb.screenshot(path='/tmp/v2_draw_touch_landscape.png')
    pb.emulate_media(color_scheme='dark'); time.sleep(0.4); pb.screenshot(path='/tmp/v2_draw_touch_landscape_dark.png'); pb.emulate_media(color_scheme='light')
    pb.get_by_role('tab', name='Draw').click()
    pb.set_viewport_size({'width': 390, 'height': 664})

    time.sleep(0.5)
    assert not errors, errors
    print('zero console errors')
    print('ALL DRAW TESTS PASSED')
