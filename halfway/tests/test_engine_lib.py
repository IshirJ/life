"""Shared helpers for the engine / durability tests (test_engine*.py, test_restore*.py). Not a test itself."""
import sys, time, io, os, base64, random
sys.path.insert(0, '/home/claude/life/halfway/tests')

DIGEST = """async () => {
  const st = await import('/js/core/store.js');
  const all = await st.allItems();
  const rows = all.filter((i) => !i.deleted).map((i) => [i.id, i.type, i.person, i.dev, i.ts, JSON.stringify(i.body)].join('|')).sort();
  const tombs = all.filter((i) => i.type === 'del').map((i) => i.body.target).sort();
  const files = {};
  for (const m of all.filter((i) => i.type === 'file' && !i.deleted)) { const b = await st.getBlob(m.body.f); files[m.body.f] = b ? b.size : -1; }
  return { rows, tombs, files };
}"""


def later(pg):
    """Dismiss the 'Stay signed in' sheet if it shows up."""
    for _ in range(8):
        if pg.get_by_role('button', name='Later').count():
            try: pg.get_by_role('button', name='Later').first.click(timeout=2000)
            except Exception: pass
            return
        time.sleep(0.5)


def settle(pa, pb):
    for pg in (pa, pb): pg.locator('.intro').wait_for(state='detached', timeout=10000)
    time.sleep(3.2)
    later(pa); later(pb)


def digest(pg):
    return pg.evaluate(DIGEST)


def wait_same(src, dst, timeout=90, what='history'):
    """Wait until dst holds everything src holds (non-deleted items, tombstones, file blobs)."""
    t0 = time.time(); last = None
    while time.time() - t0 < timeout:
        a, b = digest(src), digest(dst)
        missing = sorted(set(a['rows']) - set(b['rows']))
        if not missing and set(a['tombs']) <= set(b['tombs']) and all(b['files'].get(f) == s for f, s in a['files'].items()):
            return a, b
        last = (len(missing), missing[:3], {f: (s, b['files'].get(f)) for f, s in a['files'].items() if b['files'].get(f) != s})
        time.sleep(1.5)
    raise AssertionError(f'{what} incomplete after {timeout}s: {last}')


def jpeg(path, w=900, h=700, noise=False, color=(200, 60, 110)):
    from PIL import Image
    if noise:
        img = Image.frombytes('RGB', (w, h), os.urandom(w * h * 3))
    else:
        img = Image.new('RGB', (w, h), color)
    img.save(path, 'JPEG', quality=92)
    return path


def put_file(pg, path, mime='image/jpeg'):
    """Store a file through the engine (as features do). Returns the file id."""
    b64 = base64.b64encode(open(path, 'rb').read()).decode()
    return pg.evaluate("""async ([b64, mime]) => { const s = await import('/js/core/sync.js');
      const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      return s.putFile(new Blob([u], { type: mime })); }""", [b64, mime])


SEED_A = """async (f) => { const s = await import('/js/core/sync.js');
  await s.putItem('letter', { lid: 'LidGuppyOne0001', mode: 'when', when: 'you miss me', title: 'Hi', text: 'From Guppy' }, { notice: null });
  await s.putItem('reason', { text: 'Guppy reason' }, { notice: null });
  await s.putItem('plan', { title: 'Lisbon', at: Date.now() + 864e5 * 30 }, { notice: null });
  await s.putItem('hold', { ms: 4200 }, { notice: null });
  await s.putItem('quiz', { q: 3, a: 'blue' }, { notice: null });
  await s.putItem('photo', { f: f, caption: 'us' }, { notice: null });
  await s.putItem('bucket', { text: 'see the aurora' }, { notice: null });
  const gone = await s.putItem('reason', { text: 'deleted reason' }, { notice: null });
  await s.removeItem(gone.id);
  await s.setField('note.A', { text: 'Guppy note', ts: Date.now() });
  await s.setField('meet.next', { at: Date.now() + 864e5 * 9 });
}"""

SEED_B = """async (f) => { const s = await import('/js/core/sync.js');
  await s.putItem('lreply', { lid: 'LidGuppyOne0001', text: 'Muffy reply' }, { notice: null });
  await s.putItem('reason', { text: 'Muffy reason' }, { notice: null });
  await s.putItem('drawing', { f: f, w: 600, h: 800 }, { notice: null });
  await s.putItem('answer', { q: 12, text: 'tea' }, { notice: null });
  await s.putItem('hold', { ms: 2500 }, { notice: null });
  await s.setField('note.B', { text: 'Muffy note', ts: Date.now() });
  await s.setField('mood.B', { m: 'cozy', ts: Date.now() });
}"""


def seed(pa, pb, tag='seed'):
    fa = put_file(pa, jpeg(f'/tmp/eng_{tag}_a.jpg'))
    fb = put_file(pb, jpeg(f'/tmp/eng_{tag}_b.jpg', color=(40, 20, 60)), 'image/png')
    pa.evaluate(SEED_A, fa)
    pb.evaluate(SEED_B, fb)
    return fa, fb


def wipe(pg):
    """What deleting the Home Screen app does: all local storage gone."""
    pg.evaluate("""async () => { try { (await import('/js/core/sync.js')).disconnect(); } catch {}
      const ds = await indexedDB.databases(); for (const d of ds) await new Promise(r => { const q = indexedDB.deleteDatabase(d.name); q.onsuccess = q.onerror = q.onblocked = () => r(); });
      localStorage.clear(); sessionStorage.clear(); }""")
    pg.reload()
    pg.get_by_role('button', name='I have a code').wait_for(timeout=15000)


def join_with_code(pg, code):
    pg.get_by_role('button', name='I have a code').click()
    pg.get_by_placeholder('HW-XXXXXX-XXXXXXX-XXXXXXX').fill(code)
    pg.get_by_role('button', name='Join').click()
    for _ in range(60):
        if pg.get_by_role('button', name='They match').count() or pg.locator('nav.dock').count(): break
        if pg.get_by_placeholder('Your first name').count(): raise AssertionError('restored phone asked for a profile again')
        time.sleep(1)
    if pg.get_by_role('button', name='They match').count(): pg.get_by_role('button', name='They match').click()
    pg.locator('nav.dock').wait_for(timeout=20000)


def to_shell(pg, timeout=20):
    """After a reload: get past the safety-code screen (devices changed) to the dock."""
    for _ in range(timeout * 2):
        if pg.locator('nav.dock').count(): return
        if pg.get_by_role('button', name='They match').count():
            pg.get_by_role('button', name='They match').click()
        time.sleep(0.5)
    pg.locator('nav.dock').wait_for(timeout=5000)


def restore_invite(pg):
    return pg.evaluate("async () => (await import('/js/core/sync.js')).createInvite('restore')")


def me(pg):
    return pg.evaluate("async () => { const s = await import('/js/core/sync.js'); return { person: s.me(), dev: s.S.session.dev }; }")


def authors(pg):
    return pg.evaluate("""async () => { const st = await import('/js/core/store.js'); const all = await st.allItems();
      const o = {}; for (const i of all) if (!i.deleted && i.type !== 'del') (o[i.type] ||= []).push([i.person, i.body.text || i.body.title || i.body.k || i.body.f || i.body.ms || i.body.q || '']); return o; }""")


def relay_errors(msgs):
    return [m for m in msgs if 'relay error' in m]


PUT = "async ([t, b]) => (await import('/js/core/sync.js')).putItem(t, b, { notice: null })"
OUTBOX = "async () => (await import('/js/core/sync.js')).pendingCount()"
STATUS = "async () => (await import('/js/core/sync.js')).S.status"


def wait_status(pg, st, timeout=40):
    for _ in range(timeout * 2):
        if pg.evaluate(STATUS) == st: return
        time.sleep(0.5)
    raise AssertionError(f'status never {st}: {pg.evaluate(STATUS)}')


def wait_outbox_empty(pg, timeout=120):
    for _ in range(timeout):
        if pg.evaluate(OUTBOX) == 0: return
        time.sleep(1)
    raise AssertionError(f'outbox not drained: {pg.evaluate(OUTBOX)}')


def offline(pg, on):
    pg.context.set_offline(on)
    if on:
        wait_status(pg, 'offline', timeout=5)  # from the browser's 'offline' event, not a socket timeout


def count_types(pg, prefix):
    return pg.evaluate("""async (p) => { const st = await import('/js/core/store.js'); const all = await st.allItems();
      return all.filter(i => i.type === 'reason' && String(i.body.text).startsWith(p)).length; }""", prefix)


