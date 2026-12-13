"""Her phone loses everything (deleted app / reset). His phone lets it back in with a 'new phone' code and
re-sends the whole history: notes, letters, replies, reasons, photos (with the image), with the right authors."""
import sys, time, io
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired
from PIL import Image

def later(pg):
    time.sleep(3.2)
    if pg.get_by_role('button', name='Later').count(): pg.get_by_role('button', name='Later').click()

with paired() as (pa, pb, errors):
    pa.on('console', lambda m: print('A>', m.type, m.text[:160]) if m.type in ('warning','error') else None); pb.on('console', lambda m: print('B>', m.type, m.text[:160]) if m.type in ('warning','error') else None)
    for pg in (pa, pb): pg.locator('.intro').wait_for(state='detached', timeout=8000)
    later(pa); later(pb)
    # history from both sides
    pa.evaluate("""async () => { const s = await import('/js/core/sync.js');
      await s.putItem('letter', { lid: 'L1', mode: 'when', when: 'you miss me', title: 'Hi', text: 'From Guppy' }, { notice: null });
      await s.putItem('reason', { text: 'Guppy reason' }, { notice: null }); }""")
    pb.evaluate("""async () => { const s = await import('/js/core/sync.js');
      await s.putItem('lreply', { lid: 'L1', text: 'Muffy reply' }, { notice: null });
      await s.putItem('reason', { text: 'Muffy reason' }, { notice: null });
      await s.putItem('field', { k: 'note.B', v: { text: 'Muffy note', ts: Date.now() } }, { id: 'f:note.B', notice: null }); }""")
    buf = io.BytesIO(); Image.new('RGB', (900, 700), (200, 60, 110)).save(buf, 'JPEG'); open('/tmp/np.jpg', 'wb').write(buf.getvalue())
    pb.locator('nav.dock button[data-id=photos]').click(); time.sleep(1)
    pb.locator('input[type=file]:not([capture])').set_input_files('/tmp/np.jpg')
    pb.get_by_role('button', name='Send').click()
    time.sleep(6)
    n_a = pa.evaluate("async () => (await (await import('/js/core/store.js')).allItems()).length")
    print('items on his phone:', n_a)
    # her phone is wiped
    pb.evaluate("async () => { const d = await import('/js/core/db.js'); (await import('/js/core/sync.js')).disconnect(); await d.clearAll(); }")
    pb.reload(); pb.get_by_role('button', name='I have a code').wait_for()
    # he lets her back in
    pa.evaluate("() => { location.hash = 'us'; }")
    pa.evaluate("async () => (await import('/js/app.js')).default?.() ")  if False else None
    pa.locator('.us-top button, .icon-btn[aria-label=Settings]').first.click()
    pa.get_by_text('Muffy got a new phone').click()
    code = pa.locator('.invite-code').get_attribute('aria-label').strip()
    pb.get_by_role('button', name='I have a code').click()
    pb.get_by_placeholder('HW-XXXXXX-XXXXXXX-XXXXXXX').fill(code)
    pb.get_by_role('button', name='Join').click()
    for _ in range(40):
        if pb.get_by_role('button', name='They match').count() or pb.locator('nav.dock').count(): break
        time.sleep(1)
    time.sleep(8)
    assert pb.get_by_placeholder('Your first name').count() == 0, 'her profile came back, no form'
    time.sleep(12)
    pa.screenshot(path='/tmp/np_a.png'); pb.screenshot(path='/tmp/np_b.png')
    got = pb.evaluate("""async () => { const st = await import('/js/core/store.js'); const all = await st.allItems();
      const pick = (t) => all.filter(i => i.type === t).map(i => [i.person, i.body.text || i.body.title || i.body.k || i.body.f]);
      return { n: all.length, letter: pick('letter'), lreply: pick('lreply'), reason: pick('reason'), field: all.filter(i => i.type==='field').map(i=>[i.person,i.body.k]), photo: pick('photo'), file: pick('file') }; }""")
    print(got)
    assert ['A', 'Hi'] in got['letter'] or any(l[0]=='A' for l in got['letter']), 'letter by Guppy'
    assert ['B', 'Muffy reply'] in got['lreply'], 'her reply keeps her as author'
    assert ['B', 'Muffy reason'] in got['reason'] and ['A', 'Guppy reason'] in got['reason']
    assert any(f == ['B', 'note.B'] for f in got['field']), 'her own note is back'
    assert got['photo'], 'photo item back'
    has_blob = pb.evaluate("async () => { const st = await import('/js/core/store.js'); const all = await st.allItems(); const f = all.find(i => i.type==='file'); return !!(f && await st.getBlob(f.body.f)); }")
    assert has_blob, 'photo image back'
    print('ALL NEW-PHONE TESTS PASSED', 'errors:', errors)
