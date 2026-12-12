"""Local data at rest: with the app lock on, nothing readable is left in IndexedDB before unlock.

Run with wrangler dev on 127.0.0.1:8787:  python3 halfway/tests/test_atrest.py
1. Paired phones. Maya pins a sticky note and sends a photo (real JPEG). Ishir turns on the PIN in Settings.
2. Ishir reloads: lock screen; the raw IndexedDB stores (items, blobs, chunks, outbox, kv) contain neither
   the note text nor JPEG bytes, the device's private keys are not in clear, only the PIN-wrapped vault exists.
3. Unlock with the keypad: note and photo render again. lockNow drops every key from memory and removes the
   notification keys (generic push text); unlocking brings the notice keys back.
4. Migration: a device written by the previous version (plaintext items/blobs, raw couple key, or a v1 PIN
   lock) is encrypted transparently on the next load / unlock.
"""
import sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired, URL, _ctx, fill_profile
from playwright.sync_api import expect, sync_playwright

NOTE = 'Pistachio gelato at the corner place, 7pm'
LEGACY = 'Legacy plaintext note from the old version'
PIN = '482916'

# Dump every IndexedDB store as raw bytes and search for a UTF-8 needle and the JPEG start-of-image marker.
RAW_SCAN = """async (needles) => {
  const d = await new Promise((res, rej) => { const r = indexedDB.open('halfway'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const te = new TextEncoder();
  const pats = needles.map((n) => te.encode(n));
  const soi = new Uint8Array([0xFF, 0xD8, 0xFF]);
  const find = (u8, p) => { outer: for (let i = 0; i + p.length <= u8.length; i++) { for (let j = 0; j < p.length; j++) if (u8[i + j] !== p[j]) continue outer; return true; } return false; };
  const hits = [];
  const counts = {};
  async function walk(v, path, store) {
    if (v == null) return;
    if (typeof v === 'string') { const u = te.encode(v); pats.forEach((p, i) => { if (find(u, p)) hits.push(`${store}${path}: text ${needles[i]}`); }); return; }
    if (v instanceof Blob) return walk(new Uint8Array(await v.arrayBuffer()), path, store);
    if (v instanceof ArrayBuffer) return walk(new Uint8Array(v), path, store);
    if (ArrayBuffer.isView(v)) { const u = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
      pats.forEach((p, i) => { if (find(u, p)) hits.push(`${store}${path}: bytes ${needles[i]}`); });
      if (find(u, soi)) hits.push(`${store}${path}: JPEG SOI`); return; }
    if (typeof CryptoKey !== 'undefined' && v instanceof CryptoKey) return;
    if (typeof v === 'object') for (const [k, x] of Object.entries(v)) await walk(x, `${path}.${k}`, store);
  }
  for (const store of ['items', 'blobs', 'chunks', 'outbox', 'kv']) {
    const t = d.transaction(store);
    const os = t.objectStore(store);
    const [vals, keys] = await Promise.all([os.getAll(), os.getAllKeys()].map((r) => new Promise((res) => { r.onsuccess = () => res(r.result); })));
    counts[store] = vals.length;
    for (let i = 0; i < vals.length; i++) await walk(vals[i], `[${keys[i]}]`, store);
  }
  const kv = async (k) => new Promise((res) => { const r = d.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => res(r.result); });
  const items = await new Promise((res) => { const r = d.transaction('items').objectStore('items').getAll(); r.onsuccess = () => res(r.result); });
  const blobs = await new Promise((res) => { const r = d.transaction('blobs').objectStore('blobs').getAll(); r.onsuccess = () => res(r.result); });
  const dev = await kv('device');
  const lock = await kv('lock');
  const has = Object.fromEntries(await Promise.all(['vault', 'kek', 'ck', 'ntKey', 'ntKeys', 'ntNames', 'atRest'].map(async (k) => [k, (await kv(k)) !== undefined])));
  d.close();
  return { hits, counts, has,
    plainItems: items.filter((r) => 'body' in r || !r.x).map((r) => r.id),
    plainBlobs: blobs.filter((b) => 'blob' in b || !b.x).map((b) => b.id),
    devicePriv: !!(dev && (dev.sigPriv || dev.ecdhPriv)),
    lockV: lock ? lock.v : null };
}"""

PUT_PHOTO = """async () => {
  const sync = await import('/js/core/sync.js');
  const c = document.createElement('canvas'); c.width = 640; c.height = 480;
  const x = c.getContext('2d'); x.fillStyle = '#d9917f'; x.fillRect(0, 0, 640, 480); x.fillStyle = '#141211'; x.fillRect(80, 80, 300, 200);
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
  const f = await sync.putFile(blob, { kind: 'photo' });
  await sync.putItem('photo', { f, w: 640, h: 480, caption: 'corner table' });
  return f;
}"""

HAS_SOI = """async (f) => { const s = await import('/js/core/sync.js'); const b = await s.fileBlob(f); if (!b) return false;
  const u = new Uint8Array(await b.arrayBuffer()); return u[0] === 0xFF && u[1] === 0xD8; }"""

NAMES = """async () => {
  const d = await new Promise((res) => { const r = indexedDB.open('halfway'); r.onsuccess = () => res(r.result); });
  const kv = (k) => new Promise((res) => { const r = d.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => res(r.result); });
  const key = await kv('ntKey'); const w = await kv('ntNames'); d.close();
  if (!key || !w) return null;
  const un = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); const b = atob(s + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };
  const p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(w.iv), additionalData: new TextEncoder().encode('nt-names') }, key, un(w.ct));
  return JSON.parse(new TextDecoder().decode(p));
}"""


def poll(page, js, arg=None, timeout=15):
    end = time.time() + timeout
    while time.time() < end:
        if page.evaluate(js, arg) if arg is not None else page.evaluate(js):
            return
        time.sleep(0.15)
    raise AssertionError(f'timed out: {js[:120]}')


def shot(page, name):
    page.wait_for_timeout(300)
    page.screenshot(path=f'/tmp/atrest_{name}.png')
    print('  screenshot', f'/tmp/atrest_{name}.png')


def press_pin(page, pin):
    for d in pin:
        page.locator(f'button[aria-label="{d}"]').click()


def main():
    with paired() as (pa, pb, errors):
        # ---- content from Maya: a sticky note and a photo ----
        pb.get_by_role('button', name='Leave one for Ishir').click()
        pb.locator('.sheet textarea').fill(NOTE)
        pb.get_by_role('button', name='Pin it').click()
        pa.locator('.note-text', has_text=NOTE).wait_for(timeout=10000)
        f = pb.evaluate(PUT_PHOTO)
        poll(pa, HAS_SOI, f, 20)
        names = pa.evaluate(NAMES)
        assert names == {'A': 'Ishir', 'B': 'Maya'}, names
        print('ok note + photo arrived; notice names readable with the notice key while unlocked:', names)

        # Even without a PIN, records are encrypted (under the non-extractable vault key).
        r0 = pa.evaluate(RAW_SCAN, [NOTE, 'corner table'])
        assert not r0['hits'] and not r0['plainItems'] and not r0['plainBlobs'], r0
        assert r0['has']['vault'] and r0['has']['kek'] and not r0['has']['ck'], r0['has']
        print('ok without PIN: no plaintext at rest, vault under a non-extractable key', r0['counts'])

        # ---- Ishir turns on the app lock through Settings ----
        pa.locator('.icon-btn[aria-label=Settings]').click()
        pa.locator('.sheet button', has_text='App lock').click()
        pins = pa.locator('.sheet input[type=password]')
        pins.nth(0).fill(PIN)
        pins.nth(1).fill(PIN)
        pa.get_by_role('button', name='Turn on').click()
        expect(pa.locator('.toast', has_text='App lock on')).to_be_visible(timeout=10000)
        expect(pa.locator('.sheet')).to_have_count(0)

        # ---- reload: lock screen, and nothing readable on disk ----
        pa.reload()
        pa.get_by_text('Enter your PIN').wait_for(timeout=10000)
        assert pa.locator('nav.dock').count() == 0
        shot(pa, '01_locked')
        r = pa.evaluate(RAW_SCAN, [NOTE, 'corner table', 'Pistachio'])
        print('  raw stores before unlock:', r['counts'], r['has'])
        assert not r['hits'], r['hits']
        assert not r['plainItems'] and not r['plainBlobs'], (r['plainItems'], r['plainBlobs'])
        assert r['counts']['items'] > 0 and r['counts']['blobs'] >= 1, r['counts']
        assert r['lockV'] == 2 and not r['has']['vault'] and not r['has']['kek'] and not r['has']['ck'], r
        assert not r['devicePriv'], 'device private keys must live only inside the PIN vault'
        st = pa.evaluate("async () => { const s = await import('/js/core/sync.js'); return { keys: !!s.S.keys, vault: !!s.S.vault, ck: !!s.S.coupleKey, list: (await s.list('field')).length, blob: !!(await s.fileBlob(%r)) }; }" % f)
        assert st == {'keys': False, 'vault': False, 'ck': False, 'list': 0, 'blob': False}, st
        print('ok locked after reload: lock screen, no note text, no JPEG bytes, no private keys, nothing decryptable')

        # ---- unlock: everything renders ----
        press_pin(pa, '111111')
        expect(pa.locator('.toast', has_text='Wrong PIN')).to_be_visible(timeout=10000)
        press_pin(pa, PIN)
        pa.locator('nav.dock').wait_for(timeout=15000)
        pa.locator('.note-text', has_text=NOTE).wait_for(timeout=10000)
        shot(pa, '02_unlocked_us')
        pa.locator('nav.dock button[data-id=photos]').click()
        tile = pa.locator(f'.ph-grid .ph-tile[data-f="{f}"] img')
        tile.first.wait_for(timeout=10000)
        poll(pa, "(f) => [...document.querySelectorAll(`.ph-tile[data-f='${f}'] img`)].some((i) => i.complete && i.naturalWidth > 0)", f)
        shot(pa, '03_unlocked_photos')
        assert pa.evaluate(HAS_SOI, f)
        # still syncing after unlock
        pb.get_by_role('button', name='Edit yours').click()
        pb.locator('.sheet textarea').fill('Changed my mind: 8pm')
        pb.get_by_role('button', name='Pin it').click()
        pa.locator('nav.dock button[data-id=us]').click()
        pa.locator('.note-text', has_text='8pm').wait_for(timeout=10000)
        print('ok unlocked: note and photo render, sync continues')

        # ---- lockNow drops keys; notification keys go, so pushes fall back to generic text ----
        assert pa.evaluate(NAMES) == {'A': 'Ishir', 'B': 'Maya'}
        st = pa.evaluate("""async () => { const s = await import('/js/core/sync.js'); const st = await import('/js/core/store.js'); await s.lockNow();
            return { keys: !!s.S.keys, vault: !!s.S.vault, ck: !!s.S.coupleKey, pin: !!s.S.pinKey, dev: !!s.S.dev, store: st.ready(), eps: s.S.epKeys.size, list: (await s.list('field')).length }; }""")
        assert st == {'keys': False, 'vault': False, 'ck': False, 'pin': False, 'dev': False, 'store': False, 'eps': 0, 'list': 0}, st
        assert pa.evaluate(NAMES) is None
        r2 = pa.evaluate(RAW_SCAN, [NOTE, '8pm'])
        assert not r2['hits'] and not r2['has']['ntKey'] and not r2['has']['ntKeys'] and not r2['has']['ntNames'], r2
        print('ok lockNow: keys gone from memory, notice keys removed (service worker shows generic text)')
        pa.reload()
        pa.get_by_text('Enter your PIN').wait_for(timeout=10000)
        press_pin(pa, PIN)
        pa.locator('.note-text', has_text='8pm').wait_for(timeout=15000)
        assert pa.evaluate(NAMES) == {'A': 'Ishir', 'B': 'Maya'}

        # ---- turning the lock off keeps data readable and keeps it encrypted ----
        pa.locator('.icon-btn[aria-label=Settings]').click()
        pa.locator('.sheet button', has_text='App lock').click()
        pa.locator('.sheet button.danger', has_text='Turn off').click()
        expect(pa.locator('.toast', has_text='App lock off')).to_be_visible(timeout=10000)
        pa.reload()
        pa.locator('.note-text', has_text='8pm').wait_for(timeout=15000)
        r3 = pa.evaluate(RAW_SCAN, [NOTE, '8pm'])
        assert not r3['hits'] and r3['lockV'] is None and r3['has']['vault'] and r3['devicePriv'], r3
        print('ok lock off: opens without PIN, data still encrypted at rest')
        time.sleep(0.5)
        assert not errors, errors

    migration()
    print('ALL AT-REST TESTS PASSED')


# Rewrites this device's storage the way the previous version kept it: raw couple key in kv 'ck' (or a v1
# PIN lock wrapping only the couple key), plaintext item bodies and plaintext blobs.
TO_LEGACY = """async ([text, pin]) => {
  const s = await import('/js/core/sync.js');
  const C = await import('/js/core/crypto.js');
  const ck = s.S.coupleKey.slice();
  const dev = s.S.session.dev;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; c.getContext('2d').fillRect(0, 0, 10, 10);
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg'));
  const d = await new Promise((res) => { const r = indexedDB.open('halfway'); r.onsuccess = () => res(r.result); });
  const lock = pin ? await (async () => { const salt = C.rand(16); const k = await C.passKey(pin, salt); return { salt: C.b64u(salt), ...(await C.aesEncrypt(k, ck, 'pin-v1')) }; })() : null;
  await new Promise((res, rej) => {
    const t = d.transaction(['items', 'blobs', 'kv'], 'readwrite');
    t.objectStore('items').put({ id: 'f:note.A', type: 'field', ts: Date.now(), person: 'A', dev, body: { k: 'note.A', v: { text, ts: Date.now() } } });
    t.objectStore('items').put({ id: 'legacyphoto0000000001', type: 'photo', ts: Date.now(), person: 'A', dev, body: { f: 'legacyblob00000000001', w: 64, h: 64 } });
    t.objectStore('blobs').put({ id: 'legacyblob00000000001', blob, mime: blob.type, size: blob.size, at: Date.now() });
    const kv = t.objectStore('kv');
    kv.delete('vault'); kv.delete('kek'); kv.delete('atRest');
    if (lock) { kv.put(lock, 'lock'); kv.delete('ck'); } else kv.put(ck, 'ck');
    t.oncomplete = res; t.onerror = () => rej(t.error);
  });
  d.close();
  return true;
}"""


def migration():
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = _ctx(p, b, 'Asia/Dubai').new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        pg.goto(URL)
        pg.get_by_role('button', name='Create our space').click()
        fill_profile(pg, 'Ishir', 'Dubai')
        pg.get_by_role('button', name='Create space').click()
        pg.get_by_role('button', name='Start using Halfway').click()
        pg.locator('nav.dock').wait_for()
        # --- no PIN: raw couple key + plaintext records ---
        pg.evaluate(TO_LEGACY, [LEGACY, None])
        r = pg.evaluate(RAW_SCAN, [LEGACY])
        assert r['hits'] and r['plainItems'] and r['plainBlobs'], 'legacy setup should be plaintext'
        pg.reload()
        pg.locator('nav.dock').wait_for(timeout=15000)
        r = pg.evaluate(RAW_SCAN, [LEGACY])
        assert not r['hits'] and not r['plainItems'] and not r['plainBlobs'], r
        assert r['has']['vault'] and not r['has']['ck'] and r['has']['atRest'], r['has']
        got = pg.evaluate("async () => { const s = await import('/js/core/sync.js'); return (await s.field('note.A')).text; }")
        assert got == LEGACY, got
        assert pg.evaluate(HAS_SOI, 'legacyblob00000000001')
        print('ok migration (no PIN): legacy plaintext encrypted on load, still readable')
        # --- v1 PIN lock: stays plaintext until the first unlock (no key before that), then migrates ---
        pg.evaluate(TO_LEGACY, [LEGACY + ' 2', '135790'])
        pg.reload()
        pg.get_by_text('Enter your PIN').wait_for(timeout=10000)
        press_pin(pg, '135790')
        pg.locator('nav.dock').wait_for(timeout=15000)
        r = pg.evaluate(RAW_SCAN, [LEGACY])
        assert not r['hits'] and not r['plainItems'] and not r['plainBlobs'] and r['lockV'] == 2, r
        assert not r['has']['vault'] and not r['has']['ck'], r['has']
        got = pg.evaluate("async () => { const s = await import('/js/core/sync.js'); return (await s.field('note.A')).text; }")
        assert got == LEGACY + ' 2', got
        pg.reload()
        pg.get_by_text('Enter your PIN').wait_for(timeout=10000)
        press_pin(pg, '135790')
        pg.locator('nav.dock').wait_for(timeout=15000)
        print('ok migration (v1 PIN): encrypted and re-wrapped as v2 on first unlock; PIN still works')
        assert not errs, errs
        b.close()


if __name__ == '__main__':
    main()
