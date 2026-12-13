"""Face ID sign-in: enable with a passkey (virtual authenticator with PRF), wipe the app's storage
(what deleting the home-screen icon does), sign back in with Face ID: same device, history re-sent, live sync works."""
import sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired

with paired() as (pa, pb, errors):
    cdp = pa.context.new_cdp_session(pa)
    cdp.send('WebAuthn.enable')
    cdp.send('WebAuthn.addVirtualAuthenticator', {'options': {'protocol': 'ctap2', 'transport': 'internal', 'hasResidentKey': True, 'hasUserVerification': True, 'isUserVerified': True, 'hasPrf': True, 'automaticPresenceSimulation': True}})
    pa.locator('.intro').wait_for(state='detached', timeout=8000)
    # some shared history first
    time.sleep(3)
    if pa.get_by_role('button', name='Later').count(): pa.get_by_role('button', name='Later').click()
    pb.get_by_role('button', name='Leave one').click(); pb.locator('.sheet textarea').fill('remember me'); pb.get_by_role('button', name='Pin it').click()
    pa.locator('.note-text', has_text='remember me').wait_for(timeout=10000)
    dev_before = pa.evaluate("async () => (await new Promise(r => { const q = indexedDB.open('halfway'); q.onsuccess = () => { const t = q.result.transaction('kv').objectStore('kv').get('session'); t.onsuccess = () => r(t.result); }; })).dev")
    pa.evaluate("() => import('/js/core/keep.js').then(k => k.enable('Guppy'))")
    time.sleep(2.5)
    assert pa.evaluate("() => import('/js/core/keep.js').then(k => k.enabled())")
    print('enabled; device', dev_before[:8])
    # "delete the app": wipe IndexedDB + storage, reload
    pa.evaluate("async () => { const ds = await indexedDB.databases(); for (const d of ds) await new Promise(r => { const q = indexedDB.deleteDatabase(d.name); q.onsuccess = q.onerror = q.onblocked = () => r(); }); localStorage.clear(); sessionStorage.clear(); }")
    pa.reload()
    pa.get_by_role('button', name='Sign back in with Face ID').click()
    pa.locator('.us-name', has_text='Muffy').wait_for(timeout=15000)
    dev_after = pa.evaluate("async () => (await new Promise(r => { const q = indexedDB.open('halfway'); q.onsuccess = () => { const t = q.result.transaction('kv').objectStore('kv').get('session'); t.onsuccess = () => r(t.result); }; })).dev")
    assert dev_after == dev_before, (dev_before, dev_after)
    pa.locator('.note-text', has_text='remember me').wait_for(timeout=20000)
    print('history re-sent from partner')
    pb.get_by_role('button', name='Edit yours').click(); pb.locator('.sheet textarea').fill('still here'); pb.get_by_role('button', name='Pin it').click()
    pa.locator('.note-text', has_text='still here').wait_for(timeout=10000)
    errs = [e for e in errors if 'WebAuthn' not in e]
    assert not errs, errs
    print('ALL KEEP TESTS PASSED')
