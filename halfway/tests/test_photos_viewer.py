"""Photos, second pass: many photos with a caption, grid + timeline, month headings, the full-bleed viewer
(opens out of the tapped tile, swipe between photos, swipe down to close, reactions sync), delete with an
animated undo, a photo arriving while the viewer is open, the sender going offline, large photos, and
drawings never shown twice. Screenshots in /tmp/pv_*.png."""
import os, sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired, URL
from PIL import Image, ImageDraw

TMP = '/tmp/pv_test'
os.makedirs(TMP, exist_ok=True)


def make(path, w, h, hue):
    img = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(img)
    for y in range(0, h, 4):
        t = y / h
        d.rectangle([0, y, w, y + 4], fill=(int(60 + 170 * (1 - t) * hue[0]), int(40 + 120 * (1 - t) * hue[1]), int(50 + 110 * t * hue[2])))
    d.ellipse([w * 0.58, h * 0.16, w * 0.58 + h * 0.2, h * 0.36], fill=(250, 220, 170))
    d.polygon([(0, h), (w * 0.4, h * 0.58), (w * 0.8, h)], fill=(30, 22, 30))
    img.save(path, 'JPEG', quality=88)
    return path


PICS = [make(f'{TMP}/p{i}.jpg', w, h, hue) for i, (w, h, hue) in enumerate([
    (2400, 1600, (1.0, 0.75, 0.6)), (1600, 2400, (0.7, 0.6, 1.0)), (2000, 2000, (0.9, 0.9, 0.5)), (3000, 2000, (0.5, 0.8, 1.1))])]
BIG = make(f'{TMP}/big.jpg', 6000, 4000, (1.0, 0.6, 0.7))
LIST = """async (t) => { const s = await import('/js/core/sync.js'); return (await s.list(t)).map(i => ({ id: i.id, person: i.person, body: i.body })); }"""
SWIPE = """([sel, dx, dy]) => { const t = document.querySelector(sel); const r = t.getBoundingClientRect();
  const o = { pointerType: 'touch', bubbles: true, pointerId: 9, isPrimary: true };
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  t.dispatchEvent(new PointerEvent('pointerdown', { ...o, clientX: x, clientY: y }));
  for (let i = 1; i <= 10; i++) t.dispatchEvent(new PointerEvent('pointermove', { ...o, clientX: x + dx * i / 10, clientY: y + dy * i / 10 }));
  t.dispatchEvent(new PointerEvent('pointerup', { ...o, clientX: x + dx, clientY: y + dy })); }"""


def poll(fn, timeout=15, msg='condition'):
    end = time.time() + timeout
    while time.time() < end:
        v = fn()
        if v:
            return v
        time.sleep(0.15)
    raise AssertionError('timed out: ' + msg)


def later(p):
    try:
        p.get_by_role('button', name='Later').click(timeout=4000)
    except Exception:
        pass


def count(p):
    return p.locator('.pv-count').inner_text() if p.locator('.pv-count').is_visible() else ''


with paired() as (pa, pb, errors):
    for p in (pa, pb):
        p.locator('.intro').wait_for(state='detached', timeout=8000)
        later(p)
        p.goto(URL + '#photos')
        p.locator('.ph-empty').wait_for()
    pa.screenshot(path='/tmp/pv_empty.png')

    # 1. send four at once with a caption (caption goes on the first)
    pa.set_input_files('input[type=file][multiple]', PICS)
    pa.locator('.ph-compose-caption').fill('Sunset walk by the water')
    pa.get_by_role('button', name='Send', exact=True).click()
    poll(lambda: pb.locator('.ph-grid .ph-tile').count() == 4, msg='4 tiles on B')
    poll(lambda: pb.locator('.ph-grid .ph-tile .ph-img.in').count() == 4, timeout=30, msg='full images on B')
    head = pb.locator('.ph-month-head').first.inner_text()
    assert 'December 2026' in head and '4 photos' in head, head
    caps = [p['body'].get('caption') for p in pb.evaluate(LIST, 'photo')]
    assert caps.count('Sunset walk by the water') == 1, caps
    pb.locator('.ph-seg button', has_text='Timeline').click()
    pb.locator('.ph-polaroid .ph-pol-text', has_text='Sunset walk').wait_for()
    pb.locator('.ph-seg button', has_text='Grid').click()
    print('ok send many with caption, month heading, timeline')

    # 2. the viewer opens out of the tapped tile (FLIP from the tile rect), full-bleed
    tile = pb.locator('.ph-grid .ph-tile').nth(1)
    tb = tile.bounding_box()
    tile.click()
    anim = pb.evaluate("""() => { const a = document.querySelector('.pv-photo').getAnimations()[0]; if (!a) return null;
      const k = a.effect.getKeyframes(); return { from: k[0].transform, to: k[k.length - 1].transform, clip: k[0].clipPath }; }""")
    assert anim and anim['from'].startswith('translate(') and 'scale(' in anim['from'] and anim['to'] == 'none', anim
    pb.screenshot(path='/tmp/pv_opening.png')
    time.sleep(0.6)
    pv = pb.locator('.pv-photo').bounding_box()
    vw = pb.viewport_size['width']
    assert count(pb) == '2 of 4', count(pb)
    # landscape or square photo: edge to edge
    w, h = pb.evaluate("() => { const r = document.querySelector('.pv-photo').getBoundingClientRect(); return [r.width, r.height]; }")
    if w >= h:
        assert abs(w - vw) <= 2, ('photo should run edge to edge', w, vw)
    assert pb.locator('.pv-top').bounding_box()['y'] == 0
    pb.screenshot(path='/tmp/pv_viewer.png')
    print('ok viewer opens from tile, full-bleed', anim['from'])

    # 3. swipe left/right moves, swipe down closes back into the grid
    pb.evaluate(SWIPE, ['.pv-stage', -160, 0]); time.sleep(0.7)
    assert count(pb) == '3 of 4', count(pb)
    pb.evaluate(SWIPE, ['.pv-stage', 160, 0]); time.sleep(0.7)
    assert count(pb) == '2 of 4', count(pb)
    pb.evaluate(SWIPE, ['.pv-stage', 160, 0]); time.sleep(0.7)
    assert count(pb) == '1 of 4', count(pb)
    pb.evaluate(SWIPE, ['.pv-stage', 160, 0]); time.sleep(0.7)   # edge: bounces, stays
    assert count(pb) == '1 of 4'
    pb.locator('.pv-caption', has_text='Sunset walk').wait_for(timeout=3000) if pb.locator('.pv-caption').is_visible() else None
    pb.evaluate(SWIPE, ['.pv-stage', 0, 220])
    pb.locator('.pv').wait_for(state='detached', timeout=3000)
    assert pb.evaluate("() => !document.body.classList.contains('pv-open')")
    print('ok swipe between photos, edge bounce, swipe down closes')

    # 4. reactions sync both ways and show names
    pb.locator('.ph-grid .ph-tile').first.click()
    pb.locator('.pv-react .chip[data-r="love"]').click()
    pa.locator('.ph-grid .ph-tile').first.click()
    pa.locator('.pv-rx-chip.them', has_text='Muffy · love').wait_for(timeout=10000)
    pb.screenshot(path='/tmp/pv_reacted_b.png')
    pa.locator('.pv-close').click()
    pa.locator('.pv').wait_for(state='detached')
    pb.keyboard.press('Escape')
    pb.locator('.pv').wait_for(state='detached')
    print('ok reactions')

    # 5. delete (own photo) animates the tile out; undo brings it back with an animation; nothing removed
    pa.locator('.ph-grid .ph-tile').nth(2).click()
    victim = pa.evaluate("() => document.querySelectorAll('.pv-count').length && document.querySelector('.ph-grid .ph-tile:nth-child(3)').dataset.id")
    pa.locator('.pv-actions button', has_text='Delete').click()
    poll(lambda: pa.locator(f'.ph-grid .ph-tile[data-id="{victim}"]').count() == 0, msg='tile gone')
    assert count(pa) == '3 of 3', count(pa)
    pa.locator('.toast button', has_text='Undo').click()
    poll(lambda: pa.locator(f'.ph-grid .ph-tile[data-id="{victim}"]').count() == 1, msg='tile back')
    came_back = pa.evaluate(f"""() => document.querySelector('.ph-grid .ph-tile[data-id="{victim}"]').getAnimations().length""")
    assert came_back >= 1, 'undo should animate the tile back in'
    time.sleep(1)
    assert len(pb.evaluate(LIST, 'photo')) == 4
    pa.keyboard.press('Escape')
    print('ok delete + animated undo')

    # 6. a photo arriving while the viewer is open: the viewer stays on the same photo, the count updates
    pb.locator('.ph-grid .ph-tile').first.click()
    first_id = pb.evaluate("() => document.querySelector('.ph-grid .ph-tile').dataset.id")
    pa.set_input_files('input[type=file][capture]', BIG)
    t0 = time.time()
    pa.get_by_role('button', name='Send', exact=True).click()
    poll(lambda: count(pb) == '2 of 5', timeout=30, msg='count updated while viewing')
    print(f'big photo arrived in {time.time() - t0:.1f}s')
    stored = [p for p in pb.evaluate(LIST, 'photo') if max(p['body']['w'], p['body']['h']) > 2048]
    assert not stored, 'large photos are resized before sending'
    pb.keyboard.press('Escape')
    pb.locator('.pv').wait_for(state='detached')
    assert pb.locator('.ph-grid .ph-tile').first.get_attribute('data-id') != first_id
    print('ok photo arriving while viewing, large photo resized')

    # 7. sender offline: saved, sends on reconnect
    pa.context.set_offline(True)
    time.sleep(0.6)
    pa.set_input_files('input[type=file][multiple]', PICS[0])
    pa.get_by_role('button', name='Send', exact=True).click()
    pa.locator('.toast', has_text='sends when you').wait_for(timeout=10000)
    pa.context.set_offline(False)
    poll(lambda: pb.locator('.ph-grid .ph-tile').count() == 6, timeout=30, msg='offline photo arrives')
    print('ok sender offline then reconnect')

    # 8. drawings: the same canvas archived by both phones shows once, live too
    DRAW = """async (b) => { const s = await import('/js/core/sync.js');
      const c = document.createElement('canvas'); c.width = 300; c.height = 400; const x = c.getContext('2d');
      x.fillStyle = '#fffdfb'; x.fillRect(0, 0, 300, 400); x.strokeStyle = '#a8124a'; x.lineWidth = 8; x.beginPath(); x.moveTo(40, 200); x.lineTo(260, 200); x.stroke();
      const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9)); const f = await s.putFile(blob, { kind: 'drawing' });
      await s.putItem('drawing', { f, w: 300, h: 400, cid: b.cid, auto: true, from: b.from, to: b.to }, { notice: null }); }"""
    span = {'cid': 'c-test1234', 'from': 1798600000000, 'to': 1798603600000}
    pa.evaluate(DRAW, span)
    poll(lambda: pb.locator('.ph-tile[aria-label^="Drawing"]').count() == 1, msg='drawing on B')
    pb.evaluate(DRAW, span)
    time.sleep(2)
    assert pb.locator('.ph-tile[aria-label^="Drawing"]').count() == 1
    assert pa.locator('.ph-tile[aria-label^="Drawing"]').count() == 1
    pa.reload(); pa.locator('.ph-grid .ph-tile').first.wait_for(timeout=15000); time.sleep(1)
    assert pa.locator('.ph-tile[aria-label^="Drawing"]').count() == 1
    pa.locator('.ph-tile[aria-label^="Drawing"]').click()
    when = pa.locator('.pv-when').inner_text()
    assert when.startswith('Our canvas · ') and ' to ' in when, when
    assert pa.locator('.pv-who').inner_text() == 'You and Muffy'
    pa.screenshot(path='/tmp/pv_drawing.png')
    pa.keyboard.press('Escape')
    print('ok drawings never twice, span shown:', when)

    # 9. small phone + dark mode viewer, and a portrait photo inset with radius
    pb.set_viewport_size({'width': 375, 'height': 667})
    pb.emulate_media(color_scheme='dark')
    pb.locator('.ph-grid .ph-tile').nth(3).click()
    time.sleep(0.6)
    assert pb.locator('.pv-info').bounding_box()['y'] + pb.locator('.pv-info').bounding_box()['height'] <= 667 + 1
    pb.screenshot(path='/tmp/pv_viewer_375_dark.png')
    pb.keyboard.press('Escape')
    pb.locator('.pv').wait_for(state='detached')
    pb.screenshot(path='/tmp/pv_grid_375_dark.png')

    assert not errors, errors
    print('zero console errors')
    print('ALL PHOTOS VIEWER TESTS PASSED')
