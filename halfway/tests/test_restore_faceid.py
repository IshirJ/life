"""Face ID sign-in restore for BOTH people: his phone deleted+re-added, then hers. Same device comes back,
the other phone re-sends the full history (right authors, files, fields), and live sync works after.
Needs HW_URL=http://localhost:8787/ (WebAuthn wants a real host name)."""
import sys, os, time
os.environ.setdefault('HW_URL', 'http://localhost:8787/')
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired
from test_engine_lib import settle, seed, wait_same, me, authors, to_shell, relay_errors

AUTH = {'options': {'protocol': 'ctap2', 'transport': 'internal', 'hasResidentKey': True, 'hasUserVerification': True, 'isUserVerified': True, 'hasPrf': True, 'automaticPresenceSimulation': True}}


def wipe_to_welcome(pg):
    pg.evaluate("""async () => { try { (await import('/js/core/sync.js')).disconnect(); } catch {}
      const ds = await indexedDB.databases(); for (const d of ds) await new Promise(r => { const q = indexedDB.deleteDatabase(d.name); q.onsuccess = q.onerror = q.onblocked = () => r(); });
      localStorage.clear(); sessionStorage.clear(); }""")
    pg.reload()


warn = []
with paired() as (pa, pb, errors):
    for t, pg in (('A', pa), ('B', pb)):
        pg.on('console', lambda m, t=t: m.type in ('warning', 'error') and warn.append(f'{t}: {m.text[:200]}'))
        cdp = pg.context.new_cdp_session(pg); cdp.send('WebAuthn.enable'); cdp.send('WebAuthn.addVirtualAuthenticator', AUTH)
    settle(pa, pb)
    seed(pa, pb)
    wait_same(pa, pb); wait_same(pb, pa)
    for pg, label in ((pa, 'Guppy'), (pb, 'Muffy')):
        pg.evaluate("(l) => import('/js/core/keep.js').then(k => k.enable(l))", label)
        assert pg.evaluate("() => import('/js/core/keep.js').then(k => k.enabled())")
    time.sleep(2)

    for who, pg, other in (('A', pa, pb), ('B', pb, pa)):
        before = me(pg)
        wipe_to_welcome(pg)
        pg.get_by_role('button', name='Sign back in with Face ID').click()
        to_shell(pg)
        after = me(pg)
        assert after == before, (before, after)
        wait_same(other, pg, what=f'Face ID restore of {who}')
        au = authors(pg)
        assert ['A', 'From Guppy'] in au['letter'] and ['B', 'Muffy reply'] in au['lreply'], au
        assert any(p == 'B' for p, _ in au['drawing']) and any(p == 'A' for p, _ in au['photo']), au
        # still a working pair: both directions
        pg.evaluate("(w) => import('/js/core/sync.js').then(s => s.putItem('reason', { text: 'back via Face ID ' + w }, { notice: null }))", who)
        other.evaluate("(w) => import('/js/core/sync.js').then(s => s.putItem('reason', { text: 'welcome back ' + w }, { notice: null }))", who)
        wait_same(pg, other, what='restored -> other'); wait_same(other, pg, what='other -> restored')
        print(f'Face ID restore of {who}: same device, full history, live sync OK')

    errs = [e for e in errors if 'WebAuthn' not in e and 'Failed to load resource' not in e]
    assert not errs, errs
    assert not relay_errors(warn), relay_errors(warn)
    print('ALL FACE ID RESTORE TESTS PASSED')
