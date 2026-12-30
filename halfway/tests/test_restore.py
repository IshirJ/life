"""Data durability: every way a lost phone gets its full history back.
(a) her phone wiped -> his 'new phone' code -> everything back, right authors, files, fields, tombstones, letter keys
(b) his phone wiped -> her code lets him back (restore works for person A too)
(h) encrypted backup export -> local data lost -> import -> identical
Face ID restore for A and B is in test_restore_faceid.py."""
import sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired
from test_engine_lib import settle, seed, digest, wait_same, wipe, join_with_code, restore_invite, to_shell, me, authors, relay_errors

warn = []
with paired() as (pa, pb, errors):
    for t, pg in (('A', pa), ('B', pb)): pg.on('console', lambda m, t=t: m.type in ('warning', 'error') and warn.append(f'{t}: {m.text[:200]}'))
    settle(pa, pb)
    seed(pa, pb)
    # a time-locked letter whose date has passed, opened on his phone (the relay forgets the share 30 days later)
    lid = 'TlLetterGuppy0001'
    sealed = pa.evaluate("""async (lid) => { const s = await import('/js/core/sync.js');
      const box = await s.tlSeal(lid, { text: 'opened later' }, Date.now() - 1000);
      await s.putItem('letter', { lid, mode: 'date', iv: box.iv, ct: box.ct, at: Date.now() - 1000 }, { notice: null });
      if (!box) return 'seal failed';
      const r = await s.tlOpen(lid, box.iv, box.ct); return r.obj ? r.obj.text : JSON.stringify(r); }""", lid)
    assert sealed == 'opened later', sealed
    wait_same(pa, pb, what='initial sync A->B')
    wait_same(pb, pa, what='initial sync B->A')
    full = digest(pa)
    print('seeded:', len(full['rows']), 'items,', len(full['files']), 'files,', len(full['tombs']), 'tombstones')

    # ---- (a) her phone is wiped; he lets the new phone in ----
    old_b = me(pb)
    wipe(pb)
    join_with_code(pb, restore_invite(pa))
    nb = me(pb)
    assert nb['person'] == 'B' and nb['dev'] != old_b['dev'], nb
    wait_same(pa, pb, what='her restore')
    au = authors(pb)
    assert ['B', 'Muffy reply'] in au['lreply'] and ['A', 'From Guppy'] in au['letter'], au
    assert ['A', 'Guppy reason'] in au['reason'] and ['B', 'Muffy reason'] in au['reason'], au
    assert not any(r[1] == 'deleted reason' for r in au['reason']), 'deleted item stays deleted'
    assert any(p == 'B' for p, _ in au['drawing']) and any(p == 'A' for p, _ in au['photo'])
    assert {'note.A', 'note.B', 'profile.A', 'profile.B', 'mood.B', 'meet.next'} <= {k for _, k in au['field']}, au['field']
    for _ in range(20):
        share = pb.evaluate("async (lid) => (await import('/js/core/db.js')).kvGet('tl:' + lid)", lid)
        if share: break
        time.sleep(1)
    assert share, 'time-lock share of an opened letter came back with the history'
    opened = pb.evaluate("""async (lid) => { const s = await import('/js/core/sync.js'); const l = (await s.list('letter')).find(x => x.body.lid === lid);
      const r = await s.tlOpen(lid, l.body.iv, l.body.ct); return r.obj && r.obj.text; }""", lid)
    assert opened == 'opened later', opened
    assert pb.evaluate("async () => (await (await import('/js/core/db.js')).all('chunks')).length") == 0, 'no leftover file pieces'
    # live sync works both ways on the new phone
    pb.evaluate("async () => (await import('/js/core/sync.js')).putItem('reason', { text: 'from her new phone' }, { notice: null })")
    pa.evaluate("async () => (await import('/js/core/sync.js')).putItem('reason', { text: 'to her new phone' }, { notice: null })")
    wait_same(pb, pa, what='new phone -> him'); wait_same(pa, pb, what='him -> new phone')
    print('(a) her restore: OK')

    # ---- (b) his phone is wiped; she lets his new phone in ----
    old_a = me(pa)
    wipe(pa)
    join_with_code(pa, restore_invite(pb))
    na = me(pa)
    assert na['person'] == 'A' and na['dev'] != old_a['dev'], na
    wait_same(pb, pa, what='his restore')
    au = authors(pa)
    assert ['A', 'From Guppy'] in au['letter'] and ['B', 'Muffy reply'] in au['lreply'], au
    assert ['B', 'from her new phone'] in au['reason'] and ['A', 'to her new phone'] in au['reason'], au
    assert pa.locator('nav.dock').count() == 1
    pa.evaluate("async () => (await import('/js/core/sync.js')).putItem('reason', { text: 'his new phone writes' }, { notice: null })")
    wait_same(pa, pb, what='his new phone -> her')
    print('(b) his restore: OK')

    # ---- (h) backup round trip ----
    before = digest(pb)
    bk = pb.evaluate("""async () => { const s = await import('/js/core/sync.js'); const b = await s.exportBackup('correct horse battery'); return await b.text(); }""")
    # local data lost (session kept): items, files, letter shares gone
    pb.evaluate("""async () => { const d = await import('/js/core/db.js'); (await import('/js/core/sync.js')).disconnect();
      const db = await d.open(); await new Promise(r => { const t = db.transaction(['items', 'blobs', 'chunks'], 'readwrite'); for (const n of ['items', 'blobs', 'chunks']) t.objectStore(n).clear(); t.oncomplete = r; });
      for (const k of await d.keys('kv')) if (String(k).startsWith('tl:')) await d.kvDel(k); }""")
    pb.reload(); to_shell(pb)
    pb.evaluate("async () => (await import('/js/core/sync.js')).disconnect()")  # nothing may come from him: only the file restores
    assert len(digest(pb)['rows']) < len(before['rows'])
    bad = pb.evaluate("""async (t) => { const s = await import('/js/core/sync.js'); try { await s.importBackup(new File([t], 'x.halfway'), 'wrong passphrase'); return 'accepted'; } catch { return 'refused'; } }""", bk)
    assert bad == 'refused'
    n = pb.evaluate("""async (t) => (await import('/js/core/sync.js')).importBackup(new File([t], 'x.halfway'), 'correct horse battery')""", bk)
    after = digest(pb)
    assert set(before['rows']) == set(after['rows']), (len(before['rows']), len(after['rows']))
    assert before['files'] == after['files'] and set(before['tombs']) <= set(after['tombs'])
    assert pb.evaluate("async (lid) => !!(await (await import('/js/core/db.js')).kvGet('tl:' + lid))", lid), 'letter share in backup'
    n2 = pb.evaluate("""async (t) => (await import('/js/core/sync.js')).importBackup(new File([t], 'x.halfway'), 'correct horse battery')""", bk)
    assert n2 == 0, f'importing twice adds nothing ({n2})'
    print(f'(h) backup: {n} items restored, identical; second import adds 0')

    errs = [e for e in errors if 'Failed to load resource' not in e]
    assert not errs, errs
    assert not relay_errors(warn), relay_errors(warn)
    print('ALL RESTORE TESTS PASSED')
