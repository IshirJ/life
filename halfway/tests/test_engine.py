"""Sync engine durability and plumbing:
(d) both phones offline, items queued on both, reconnect: nothing lost, nothing twice, fields converge
(f) app reload (update) with items still in the outbox
(e) a phone away > 7 days (relay purged its backlog) heals itself by asking for a resync
(g) navigator.storage.persist() is requested at start
(i) big resync (400+ items, ~3 MB photos) after a wipe: paced under the relay budget, survives socket drops
    on both sides mid-way, no duplicates, no leftover pieces
Notification payloads: test_engine_notify.py."""
import sys, time, json
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired
from test_engine_lib import PUT, OUTBOX, wait_status, wait_outbox_empty, offline, count_types, settle, digest, wait_same, wipe, join_with_code, restore_invite, me, put_file, jpeg, to_shell, relay_errors

warn = []
with paired() as (pa, pb, errors):
    for t, pg in (('A', pa), ('B', pb)): pg.on('console', lambda m, t=t: m.type in ('warning', 'error') and warn.append(f'{t}: {m.text[:200]}'))
    settle(pa, pb)

    # ---- (g) persistent storage is requested ----
    pb.context.add_init_script("(() => { const p = navigator.storage && navigator.storage.persist; if (p) navigator.storage.persist = function () { window.__persistAsked = (window.__persistAsked || 0) + 1; return p.call(navigator.storage); }; })()")
    pb.reload(); to_shell(pb)
    assert pb.evaluate("() => window.__persistAsked") >= 1, 'navigator.storage.persist() not requested'
    print('(g) storage.persist requested')

    # ---- (d) both offline with queued items, then reconnect ----
    offline(pa, True); offline(pb, True)
    for i in range(30): pa.evaluate(PUT, ['reason', {'text': f'offA {i}'}])
    for i in range(30): pb.evaluate(PUT, ['reason', {'text': f'offB {i}'}])
    pa.evaluate("async () => (await import('/js/core/sync.js')).setField('meet.next', { at: 1, by: 'A' })")
    time.sleep(0.05)
    pb.evaluate("async () => (await import('/js/core/sync.js')).setField('meet.next', { at: 2, by: 'B' })")  # later write wins everywhere
    assert pa.evaluate(OUTBOX) >= 31 and pb.evaluate(OUTBOX) >= 31
    offline(pa, False); offline(pb, False)
    wait_status(pa, 'online'); wait_status(pb, 'online')
    wait_same(pa, pb, what='A offline queue'); wait_same(pb, pa, what='B offline queue')
    wait_outbox_empty(pa); wait_outbox_empty(pb)
    for pg in (pa, pb):
        assert count_types(pg, 'offA') == 30 and count_types(pg, 'offB') == 30
        assert pg.evaluate("async () => (await (await import('/js/core/sync.js')).field('meet.next')).by") == 'B', 'last writer wins on both phones'
    print('(d) offline queues: all 60 delivered once each, field converged')

    # ---- (f) reload (app update) with items still in the outbox ----
    offline(pa, True)
    for i in range(15): pa.evaluate(PUT, ['reason', {'text': f'upd {i}'}])
    assert pa.evaluate(OUTBOX) == 15
    pa.context.set_offline(False)
    pa.reload(); to_shell(pa)
    wait_same(pa, pb, what='outbox after reload'); wait_outbox_empty(pa)
    assert count_types(pb, 'upd') == 15
    print('(f) outbox survived a reload: 15/15 delivered once')

    # ---- (e) away > 7 days: the relay purged what was waiting; the phone asks for it again ----
    pb.evaluate("async () => (await import('/js/core/sync.js')).disconnect()"); wait_status(pb, 'offline')
    lost = pb.evaluate("""async () => { const st = await import('/js/core/store.js'); const d = await import('/js/core/db.js');
      const gone = (await st.allItems()).filter(i => i.person === 'A' && i.type === 'reason').slice(0, 5).map(i => i.id);
      for (const id of gone) await d.del('items', id);
      await d.kvSet('lastSync', Date.now() - 8 * 864e5);
      const s = await import('/js/core/sync.js'); s.connect(); return gone; }""")
    wait_same(pa, pb, what='resync after a long absence')
    print(f'(e) {len(lost)} purged items came back by self-requested resync')

    # ---- (i) big history + photos, her phone wiped, resync with socket drops on both sides ----
    pa.evaluate("""() => { window.__puts = []; const o = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { if (typeof d === 'string' && d.startsWith('{"t":"put"')) window.__puts.push(Date.now()); return o.call(this, d); }; }""")
    # The Us tab re-renders its whole list on every item (~60 ms each with hundreds of reasons, see report);
    # measure the engine on a light screen.
    for pg in (pa, pb): pg.evaluate("() => { location.hash = 'plans'; }")
    t0 = time.time()
    pa.evaluate("""async () => { const s = await import('/js/core/sync.js'); for (let i = 0; i < 420; i++) await s.putItem('reason', { text: 'bulk ' + i + ' ' + 'x'.repeat(i % 200) }, { notice: null }); }""")
    for k in range(3): put_file(pa, jpeg(f'/tmp/eng_big{k}.jpg', 1100, 900, noise=True))
    size = pa.evaluate("async () => { const st = await import('/js/core/store.js'); let n = 0; for (const id of await st.allBlobIds()) n += (await st.getBlob(id)).size; return n; }")
    print(f'big history: {len(digest(pa)["rows"])} items, {size / 1e6:.1f} MB of files (seeded in {time.time() - t0:.0f}s)')
    wait_same(pa, pb, timeout=240, what='bulk to her old phone')
    wipe(pb)
    t0 = time.time()
    join_with_code(pb, restore_invite(pa))
    pb.evaluate("() => { location.hash = 'plans'; }")
    drops = 0
    for _ in range(300):
        have = len(digest(pb)['rows'])
        if drops == 0 and have > 80: pb.evaluate("async () => (await import('/js/core/sync.js')).S.ws?.close()"); drops += 1
        elif drops == 1 and have > 250: pa.evaluate("async () => (await import('/js/core/sync.js')).S.ws?.close()"); drops += 1
        elif drops == 2 and have > 350: pb.evaluate("async () => (await import('/js/core/sync.js')).S.ws?.close()"); drops += 1
        if drops == 3: break
        time.sleep(0.5)
    assert drops == 3, f'socket drops done: {drops}'
    a, b = wait_same(pa, pb, timeout=300, what='big resync')
    took = time.time() - t0
    wait_outbox_empty(pa, 200)
    puts = pa.evaluate("() => window.__puts")
    peak = max(sum(1 for t in puts if s <= t < s + 10_000) for s in puts) if puts else 0
    assert peak <= 100, f'outbox pacing: {peak} puts in 10 s'
    assert len(b['rows']) == len(set(b['rows'])) and set(b['rows']) == set(a['rows']), 'identical, no duplicates'
    assert pb.evaluate("async () => (await (await import('/js/core/db.js')).all('chunks')).length") == 0, 'no leftover file pieces'
    assert pa.evaluate("async () => Object.keys((await (await import('/js/core/db.js')).kvGet('resyncJobs')) || {}).length") == 0, 'resync job finished'
    print(f'(i) big resync with 3 socket drops: {len(b["rows"])} items + files identical in {took:.0f}s, peak {peak} puts/10s')

    errs = [e for e in errors if 'Failed to load resource' not in e and 'ERR_INTERNET_DISCONNECTED' not in e]  # the browser's own lines while we pull the network
    assert not errs, errs
    assert not relay_errors(warn), relay_errors(warn)
    print('ALL ENGINE TESTS PASSED')
