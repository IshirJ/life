"""Photos tab end-to-end: send, sync, full image arrival, EXIF stripping, reactions, delete+undo, drawings, validation."""
import io, os, sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired, URL
from PIL import Image, ImageDraw

TMP = '/tmp/photos_test'
os.makedirs(TMP, exist_ok=True)


def make_jpeg(path, w, h, hue, gps=True):
    img = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(img)
    # warm dusk-like gradient with some shapes so screenshots look like real photos
    for y in range(h):
        t = y / h
        r = int(40 + 160 * (1 - t) * hue[0]); g = int(30 + 110 * (1 - t) * hue[1]); b = int(40 + 120 * t * hue[2])
        d.line([(0, y), (w, y)], fill=(r, g, b))
    d.ellipse([w * 0.6, h * 0.18, w * 0.6 + h * 0.22, h * 0.40], fill=(250, 214, 165))
    d.polygon([(0, h), (w * 0.35, h * 0.55), (w * 0.7, h), ], fill=(25, 20, 28))
    d.polygon([(w * 0.4, h), (w * 0.75, h * 0.62), (w, h * 0.85), (w, h)], fill=(35, 28, 36))
    exif = Image.Exif()
    exif[0x010F] = 'TestCam'  # Make
    if gps:
        exif[0x8825] = {1: 'N', 2: (25.0, 12.0, 30.0), 3: 'E', 4: (55.0, 16.0, 10.0)}
    img.save(path, 'JPEG', quality=90, exif=exif.tobytes())
    raw = open(path, 'rb').read()
    assert b'Exif' in raw, 'fixture should carry EXIF'
    return path


P1 = make_jpeg(f'{TMP}/sunset.jpg', 3000, 2000, (1.0, 0.8, 0.6))
P2 = make_jpeg(f'{TMP}/portrait.jpg', 1800, 2700, (0.6, 0.7, 1.0))
P3 = make_jpeg(f'{TMP}/sea.jpg', 2400, 1600, (0.3, 0.7, 1.2))
P4 = make_jpeg(f'{TMP}/field.jpg', 2000, 2000, (0.9, 1.0, 0.4))

LIB = 'input[type=file][multiple]'
CAM = 'input[type=file][capture]'
GRID_TILES = '.ph-grid .ph-tile'

# Read a stored blob through the sync layer (test-only; blobs are encrypted at rest, so the raw IndexedDB
# record holds only ciphertext; the app itself never does this from a feature).
READ_BLOB = """async (f) => {
  const sync = await import('/js/core/sync.js');
  const blob = await sync.fileBlob(f);
  if (!blob) return null;
  const rec = { blob };
  const u8 = new Uint8Array(await rec.blob.arrayBuffer());
  const has = (s) => { const n = [...s].map((c) => c.charCodeAt(0)); outer: for (let i = 0; i + n.length <= u8.length; i++) { for (let j = 0; j < n.length; j++) if (u8[i + j] !== n[j]) continue outer; return true; } return false; };
  let app1 = false; for (let i = 2; i + 1 < u8.length && i < 64; i++) if (u8[i] === 0xFF && u8[i + 1] === 0xE1) app1 = true;
  return { size: u8.length, soi: u8[0] === 0xFF && u8[1] === 0xD8, exif: has('Exif'), gps: has('GPS'), testcam: has('TestCam'), app1, type: rec.blob.type };
}"""

PUT_DRAWING = """async () => {
  const sync = await import('/js/core/sync.js');
  const c = document.createElement('canvas'); c.width = 600; c.height = 600;
  const x = c.getContext('2d'); x.fillStyle = '#141211'; x.fillRect(0, 0, 600, 600);
  x.strokeStyle = '#d9917f'; x.lineWidth = 14; x.lineCap = 'round';
  x.beginPath(); x.moveTo(300, 470); x.bezierCurveTo(60, 300, 160, 90, 300, 210); x.bezierCurveTo(440, 90, 540, 300, 300, 470); x.stroke();
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  const f = await sync.putFile(blob, { kind: 'drawing' });
  await sync.putItem('drawing', { f, w: 600, h: 600 }, { notice: null });
  return f;
}"""

# Partner sends malformed bodies; the receiver must ignore them (or drop just the bad thumb).
PUT_BAD = """async (goodF) => {
  const sync = await import('/js/core/sync.js');
  await sync.putItem('photo', { f: 'x'.repeat(100), w: 10, h: 10 }, { notice: null });
  await sync.putItem('photo', { f: goodF, w: -5, h: 10 }, { notice: null });
  await sync.putItem('photo', { f: goodF, w: 2048, h: 1365, caption: 'y'.repeat(400) }, { notice: null });
  await sync.putItem('photo', { f: goodF, w: 2048, h: 1365, caption: 'bad thumb', thumb: 'javascript:alert(1)' }, { notice: null });
  await sync.putItem('reaction', { target: 'nope', r: '<b>x</b>' }, { notice: null });
}"""


def poll(page, js, arg=None, timeout=15):
    end = time.time() + timeout
    while time.time() < end:
        if page.evaluate(js, arg):
            return True
        time.sleep(0.2)
    raise AssertionError('timed out waiting for: ' + js[:120])


def shot(page, name):
    page.screenshot(path=f'/tmp/photos_{name}.png')


def v2(page, name, dark_too=True):
    """Design v2 screenshots in light and dark."""
    page.emulate_media(color_scheme='light'); time.sleep(0.35)
    page.screenshot(path=f'/tmp/v2_photos_{name}_light.png')
    if dark_too:
        page.emulate_media(color_scheme='dark'); time.sleep(0.35)
        page.screenshot(path=f'/tmp/v2_photos_{name}_dark.png')
        page.emulate_media(color_scheme='light'); time.sleep(0.2)


def wait_tiles(page, n, timeout=25):
    end = time.time() + timeout
    while time.time() < end:
        c = page.locator(GRID_TILES).count()
        if c == n:
            return
        time.sleep(0.25)
    raise AssertionError(f'expected {n} tiles, got {page.locator(GRID_TILES).count()}')


def full_loaded(page, f, timeout=30):
    sel = f'.ph-tile[data-f="{f}"] img.ph-img'
    poll(page, """(sel) => { const i = document.querySelector(sel); return i && i.complete && i.naturalWidth > 0; }""", arg=sel, timeout=timeout)
    return page.eval_on_selector(sel, 'i => [i.naturalWidth, i.naturalHeight]')


with paired() as (pa, pb, errors):
    for pg in (pa, pb):
        pg.locator('nav.dock button[data-id="photos"]').click()
    for pg in (pa, pb):
        pg.locator('.ph-empty').wait_for(timeout=15000)
    assert 'Photos you and Guppy send live here' in pb.locator('.ph-empty').inner_text(), pb.locator('.ph-empty').inner_text()
    shot(pa, 'empty_a'); v2(pa, 'empty')
    assert pa.locator('.ph-empty svg.ph-vase').count() == 1
    print('ok empty state on both')

    # ---- A sends a captioned photo from Library ----
    pa.set_input_files(LIB, P1)
    sheet = pa.locator('.sheet')
    sheet.locator('.ph-compose-item img').wait_for(timeout=15000)
    poll(pa, "() => !document.querySelector('.sheet .btn.primary').disabled")
    pa.locator('.ph-compose-caption').fill('Sunset from the balcony, thinking of you')
    shot(pa, 'compose_a'); v2(pa, 'compose')
    sheet.get_by_role('button', name='Send').click()
    pa.locator('.sheet').wait_for(state='detached', timeout=20000)
    wait_tiles(pa, 1)
    f1 = pa.locator(GRID_TILES).first.get_attribute('data-f')
    assert full_loaded(pa, f1)[0] == 2048
    print('ok A sent photo; local tile shows full image', f1)

    # ---- B receives; full image arrives at 2048 wide ----
    wait_tiles(pb, 1)
    assert pb.locator(GRID_TILES).first.get_attribute('data-f') == f1
    assert pb.locator('.ph-tile .ph-mark.them').count() == 1 and pa.locator('.ph-tile .ph-mark.me').count() == 1
    nw, nh = full_loaded(pb, f1)
    assert (nw, nh) == (2048, 1365), (nw, nh)
    pb.locator(f'.ph-tile[data-f="{f1}"] .ph-arriving').wait_for(state='detached', timeout=3000)
    print('ok B gallery shows it, full image naturalWidth', nw, 'x', nh)

    # ---- EXIF / GPS stripped in the bytes B received ----
    info = pb.evaluate(READ_BLOB, f1)
    print('   received blob:', info)
    assert info and info['soi'] and info['type'] == 'image/jpeg'
    assert not info['exif'] and not info['gps'] and not info['testcam'] and not info['app1'], info
    print('ok received bytes contain no Exif/GPS marker')

    # ---- more photos: camera (portrait, no caption) then 2 from library ----
    pa.set_input_files(CAM, P2)
    poll(pa, "() => { const b = document.querySelector('.sheet .btn.primary'); return b && !b.disabled; }", timeout=15)
    pa.locator('.sheet').get_by_role('button', name='Send').click()
    pa.locator('.sheet').wait_for(state='detached', timeout=20000)
    pa.set_input_files(LIB, [P3, P4])
    poll(pa, "() => { const b = document.querySelector('.sheet .btn.primary'); return b && !b.disabled && document.querySelectorAll('.sheet .ph-compose-item').length === 2; }", timeout=20)
    assert 'Send 2 photos' in pa.locator('.sheet-title').inner_text()
    pa.locator('.ph-compose-caption').fill('Two from the weekend')
    shot(pa, 'compose_multi_a'); v2(pa, 'compose_multi', dark_too=False)
    pa.locator('.sheet').get_by_role('button', name='Send').click()
    pa.locator('.sheet').wait_for(state='detached', timeout=30000)
    wait_tiles(pa, 4)
    wait_tiles(pb, 4)
    print('ok camera + multi-select library sends (4 photos on both)')

    # ---- drawing item (made like the Draw tab would) ----
    fd = pa.evaluate(PUT_DRAWING)
    wait_tiles(pa, 5); wait_tiles(pb, 5)
    assert pb.locator(f'.ph-tile[data-f="{fd}"] .ph-kind').count() == 1
    assert full_loaded(pb, fd)[0] == 600
    print('ok drawing items render in the gallery on both')

    # ---- partner validation ----
    pb.evaluate(PUT_BAD, f1)
    time.sleep(3)
    # bad f and bad w are ignored entirely; the over-long caption and the bad thumb are dropped, the photo kept
    wait_tiles(pa, 7)
    assert pa.locator(f'.ph-tile[data-f="{f1}"]').count() == 3
    assert pa.locator('.ph-tile img.ph-ph[src^="javascript"]').count() == 0
    pa.locator('.seg button', has_text='Timeline').click()
    assert 'yyyy' not in pa.locator('.ph-tl').inner_text()
    pa.locator('.seg button', has_text='Grid').click()
    print('ok malformed partner items ignored; over-long caption and invalid thumb dropped')
    # remove them again from B (B owns them) so the gallery stays tidy
    bad_ids = pa.evaluate("""() => [...document.querySelectorAll('.ph-grid .ph-tile .ph-mark.them')].map((m) => m.parentElement.dataset.id)""")
    assert len(bad_ids) == 2, bad_ids
    for bid in bad_ids:
        pb.evaluate("async (id) => { const s = await import('/js/core/sync.js'); await s.removeItem(id); }", bid)
    wait_tiles(pa, 5); wait_tiles(pb, 5)

    # wait until every image is in on B, then screenshots of grid
    for f in pb.eval_on_selector_all(GRID_TILES, 'ts => ts.map((t) => t.dataset.f)'):
        full_loaded(pb, f)
    shot(pa, 'grid_a'); shot(pb, 'grid_b'); v2(pb, 'grid')

    # ---- timeline ----
    for pg in (pa, pb):
        pg.locator('.seg button', has_text='Timeline').click()
        pg.locator('.ph-tl-entry').first.wait_for()
    tl = pb.locator('.ph-tl-entry').first.inner_text()
    assert '4 photos · 1 drawing' in tl.lower(), tl
    assert pb.locator('.ph-tl-entry .ph-polaroid').count() >= 1
    assert 'Sunset from the balcony, thinking of you' in tl, tl
    time.sleep(0.4)
    shot(pa, 'timeline_a'); shot(pb, 'timeline_b'); v2(pb, 'timeline')
    print('ok timeline shows month, counts and first caption')
    for pg in (pa, pb):
        pg.locator('.seg button', has_text='Grid').click()

    # ---- viewer + reactions ----
    pb.locator(f'.ph-grid .ph-tile[data-f="{f1}"]').click()
    pv = pb.locator('.pv')
    pv.wait_for()
    assert 'Sunset from the balcony' in pv.locator('.pv-caption').inner_text()
    assert 'Guppy' in pv.locator('.pv-meta').inner_text()
    assert pv.get_by_role('button', name='Delete').count() == 0, 'partner photo must not be deletable'
    assert pv.get_by_role('button', name='Draw on this').count() == 1
    pv.get_by_role('button', name='miss you').click()
    pa.locator(f'.ph-grid .ph-tile[data-f="{f1}"]').click()
    pa.locator('.pv').wait_for()
    poll(pa, "() => /Muffy · miss you/.test(document.querySelector('.pv-rx')?.textContent || '')", timeout=15)
    pa.locator('.pv').get_by_role('button', name='love').click()
    poll(pb, "() => /Guppy · love/.test(document.querySelector('.pv-rx').textContent) && /You · miss you/.test(document.querySelector('.pv-rx').textContent)", timeout=15)
    # latest wins: B changes its reaction
    pv.get_by_role('button', name='beautiful').click()
    poll(pa, "() => { const t = document.querySelector('.pv-rx').textContent; return /Muffy · beautiful/.test(t) && !/miss you/.test(t); }", timeout=15)
    time.sleep(0.4)
    shot(pa, 'viewer_a'); shot(pb, 'viewer_b'); v2(pb, 'viewer')
    print('ok reactions sync both ways, one per person, latest wins')

    # navigation: arrow key and swipe
    c0 = pb.locator('.pv-count').inner_text()
    pb.keyboard.press('ArrowLeft')
    c1 = pb.locator('.pv-count').inner_text()
    assert c0 != c1, (c0, c1)
    box = pb.locator('.pv-stage').bounding_box()
    y = box['y'] + box['height'] / 2
    cdp = pb.context.new_cdp_session(pb)
    x0 = box['x'] + box['width'] * 0.75
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x0, 'y': y}]})
    for i in range(1, 9):
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x0 - box['width'] * i * 0.06, 'y': y}]})
        time.sleep(0.016)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    time.sleep(0.4)
    assert pb.locator('.pv-count').inner_text() == c0, 'swipe left should go to the next (older) photo'
    pb.keyboard.press('Escape')
    pb.locator('.pv').wait_for(state='detached')
    print('ok viewer arrows/keys, swipe and Escape')

    # ---- delete + undo (A deletes its own photo) ----
    pa.keyboard.press('Escape'); pa.locator('.pv').wait_for(state='detached')
    victim = pa.locator(GRID_TILES).filter(has_not=pa.locator('.ph-kind')).first.get_attribute('data-f')  # newest photo
    pa.locator(f'.ph-grid .ph-tile[data-f="{victim}"]').click()
    pa.locator('.pv').get_by_role('button', name='Delete').click()
    pa.keyboard.press('Escape')
    wait_tiles(pa, 4, timeout=3)
    assert pa.locator('.toast').inner_text().startswith('Photo deleted')
    shot(pa, 'undo_toast_a')
    pa.locator('.toast').get_by_role('button', name='Undo').click()
    wait_tiles(pa, 5, timeout=3)
    time.sleep(6)
    wait_tiles(pa, 5, timeout=1); wait_tiles(pb, 5, timeout=1)
    print('ok delete hides immediately, undo restores, nothing removed on either side')

    # ---- delete without undo ----
    pa.locator(f'.ph-grid .ph-tile[data-f="{victim}"]').click()
    pa.locator('.pv').get_by_role('button', name='Delete').click()
    time.sleep(6)
    wait_tiles(pa, 4); wait_tiles(pb, 4)
    assert pa.locator(f'.ph-tile[data-f="{victim}"]').count() == 0 and pb.locator(f'.ph-tile[data-f="{victim}"]').count() == 0
    print('ok delete without undo removes it on both')

    # ---- durable: B reopens the app later and still has everything ----
    pb.reload()
    pb.locator(GRID_TILES).first.wait_for(timeout=15000)
    wait_tiles(pb, 4)
    assert full_loaded(pb, f1) == [2048, 1365]
    pb.locator('.ph-grid .ph-tile .ph-arriving').first.wait_for(state='detached', timeout=5000)
    print('ok reopened page still has the gallery with full images')

    # ---- arriving placeholder screenshot: block delivery to B, A sends, B sees thumb ----
    pb.context.set_offline(True)
    pa.set_input_files(CAM, P3)
    poll(pa, "() => { const b = document.querySelector('.sheet .btn.primary'); return b && !b.disabled; }", timeout=15)
    pa.locator('.sheet').get_by_role('button', name='Send').click()
    pa.locator('.sheet').wait_for(state='detached', timeout=20000)
    pb.context.set_offline(False)
    wait_tiles(pb, 5, timeout=40)
    pb.locator(GRID_TILES).first.locator('img.ph-img').wait_for(state='attached', timeout=40000)
    print('ok photo sent while partner offline arrives after reconnect')

    pb.locator(f'.ph-grid .ph-tile[data-f="{f1}"]').click()
    pb.locator('.pv').wait_for()
    time.sleep(0.5)
    shot(pb, 'viewer_b2')
    pb.set_viewport_size({'width': 844, 'height': 390})
    time.sleep(0.4)
    shot(pb, 'viewer_landscape_b'); v2(pb, 'viewer_landscape')
    pb.keyboard.press('Escape')
    time.sleep(0.3); v2(pb, 'grid_landscape')
    pb.locator('.seg button', has_text='Timeline').click(); time.sleep(0.3); v2(pb, 'timeline_landscape', dark_too=False)
    pb.locator('.seg button', has_text='Grid').click()
    pb.set_viewport_size({'width': 390, 'height': 664})

    # ---- placeholder look: drop one received blob on B and reopen, so its tile waits on the thumb ----
    pb.evaluate("""async (f) => {
      const d = await new Promise((res) => { const r = indexedDB.open('halfway'); r.onsuccess = () => res(r.result); });
      await new Promise((res) => { const t = d.transaction('blobs', 'readwrite'); t.objectStore('blobs').delete(f); t.oncomplete = res; });
    }""", f1)
    pb.reload()
    pb.locator(f'.ph-tile[data-f="{f1}"] .ph-arriving').wait_for(timeout=15000)
    assert pb.locator(f'.ph-tile[data-f="{f1}"] img.ph-ph[src^="data:image/jpeg;base64,"]').count() == 1
    time.sleep(0.6)
    shot(pb, 'arriving_b')
    print('ok tile without its blob shows the upscaled thumb and an arriving label')

    time.sleep(0.5)
    assert not errors, errors
    print('ok zero console errors')
    print('ALL PHOTOS TESTS PASSED')
