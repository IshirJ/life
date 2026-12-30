"""Us tab, v4: full-bleed hero (photo + scrim / ambient fallback), invite before pairing, heartbeat hold
(progress, early release, arrival + jar count-up on the other phone), reason a day, mood + care card,
pinned note set/edit/clear, counting (local-only birthday, monthly day), ritual (no double send, streak),
clocks (DST and half-hour zones), on this day, persistence and offline, 375px and dark screenshots.
Run: python3 tests/test_us_v4.py  (wrangler dev on 127.0.0.1:8787)"""
import sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired, URL, fill_profile

PHOTO = """async () => {
  const s = await import('/js/core/sync.js');
  const c = document.createElement('canvas'); c.width = 1200; c.height = 1600;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0,0,0,1600); g.addColorStop(0,'#f2b27a'); g.addColorStop(0.55,'#c9606a'); g.addColorStop(1,'#2b1a2a');
  x.fillStyle = g; x.fillRect(0,0,1200,1600);
  x.fillStyle = '#fbe0b0'; x.beginPath(); x.arc(800, 520, 140, 0, 7); x.fill();
  x.fillStyle = '#1d141c'; x.beginPath(); x.moveTo(0,1600); x.lineTo(420,980); x.lineTo(900,1600); x.fill();
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
  const f = await s.putFile(blob, {kind: 'photo'});
  const year = 365 * 86400000;
  await s.putItem('photo', {f, w: 1200, h: 1600, caption: 'Sunset walk'}, {notice: null, ts: Date.now() - year});
  return f;
}"""


def ready(pg):
    pg.locator('.intro').wait_for(state='detached', timeout=8000)


def later(pg):
    end = time.time() + 5
    while time.time() < end:
        if pg.get_by_role('button', name='Later').count():
            pg.get_by_role('button', name='Later').click(); return
        time.sleep(0.25)


def shot(pg, path, full=True):
    pg.evaluate("() => { scrollTo(0, 0); document.querySelectorAll('.rv').forEach(n => n.classList.add('in')); }")
    time.sleep(0.5)
    pg.screenshot(path=path, full_page=full)


def no_h_overflow(pg, tag):
    w = pg.evaluate("() => [document.documentElement.scrollWidth, innerWidth]")
    assert w[0] <= w[1], f'{tag}: horizontal overflow {w}'


def wait_eval(pg, js, timeout=10):
    end = time.time() + timeout
    while time.time() < end:
        if pg.evaluate(js): return
        time.sleep(0.2)
    raise AssertionError(f'timed out: {js}')


with paired() as (pa, pb, errors):
    # ---------- unpaired: invite card under the hero ----------
    browser = pa.context.browser
    cx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, timezone_id='Asia/Dubai')
    pc = cx.new_page()
    pc.on('console', lambda m: m.type == 'error' and errors.append(f'C console: {m.text}'))
    pc.on('pageerror', lambda e: errors.append(f'C pageerror: {e}'))
    pc.goto(URL)
    pc.get_by_role('button', name='Create our space').click()
    fill_profile(pc, 'Ishir', 'Dubai')
    pc.get_by_role('button', name='Create space').click()
    pc.get_by_role('button', name='Start using Halfway').click()
    pc.locator('.us-invite .invite-code').wait_for(timeout=10000)
    assert pc.locator('.us-state').inner_text().strip() == 'Waiting for Muffy', pc.locator('.us-state').inner_text()
    order = pc.evaluate("() => [...document.querySelector('.us').children].map(n => n.className.split(' ')[0])")
    assert order.index('us-invite') == order.index('us-hero') + 1, order
    assert pc.locator('.us-reason').is_hidden() and pc.locator('.us-fact').is_hidden()
    ready(pc); shot(pc, '/tmp/us4_invite.png')
    cx.close()
    print('ok invite before pairing')

    for pg in (pa, pb): ready(pg)
    for pg in (pa, pb): later(pg)

    # ---------- hero without photo: ambient glow, full bleed, under the status bar ----------
    box = pa.locator('.us-hero').bounding_box()
    assert box['x'] == 0 and box['y'] <= 0 and abs(box['width'] - 390) < 1, box
    assert pa.locator('.hero-glow').is_visible()
    assert pa.locator('.us-name').inner_text() == 'Muffy' and pb.locator('.us-name').inner_text() == 'Guppy'
    pa.locator('.us-state', has_text='Here now').wait_for(timeout=8000)
    assert 'Madrid' in pa.locator('.hero-where').inner_text()
    shot(pa, '/tmp/us4_empty_a.png')

    # ---------- clocks: pure gap function across DST and odd zones ----------
    gaps = pa.evaluate("""async () => {
      const u = await import('/js/features/us.js');
      const d = (s) => Date.parse(s);
      return [
        u.gapText('Asia/Dubai', 'Europe/Madrid', d('2026-12-30T12:00:00Z')),
        u.gapText('Asia/Dubai', 'Europe/Madrid', d('2027-07-01T12:00:00Z')),
        u.gapText('Asia/Dubai', 'Asia/Kolkata', d('2027-01-10T12:00:00Z')),
        u.gapText('Asia/Kolkata', 'Asia/Dubai', d('2027-01-10T12:00:00Z')),
        u.gapText('Asia/Dubai', 'Asia/Kathmandu', d('2027-01-10T12:00:00Z')),
        u.gapText('Europe/London', 'America/New_York', d('2027-03-20T12:00:00Z')),
        u.gapText('Europe/London', 'America/New_York', d('2027-04-05T12:00:00Z')),
        u.gapText('Europe/Madrid', 'Europe/Paris', d('2027-01-10T12:00:00Z')),
        u.gapText('Asia/Dubai', 'Not/AZone', d('2027-01-10T12:00:00Z')),
        u.daysToYearly('2024-02-29', new Date(2027, 1, 27)),
        u.monthlyToday('2025-01-31', new Date(2027, 1, 28)),
        u.monthlyToday('2025-01-12', new Date(2027, 1, 12)),
        u.monthlyToday('2025-01-12', new Date(2027, 1, 13)),
        u.ritualDay({ type: 'goodnight', ts: d('2027-01-10T22:30:00Z'), body: { tz: 'Asia/Dubai' } }),
        u.ritualDay({ type: 'goodnight', ts: d('2027-01-10T19:00:00Z'), body: { tz: 'Asia/Dubai' } }),
        u.ritualDay({ type: 'goodmorning', ts: d('2027-01-10T22:30:00Z'), body: { tz: 'Asia/Dubai' } }),
      ];
    }""")
    assert gaps[:8] == ['3 h behind', '2 h behind', '1 h 30 min ahead', '1 h 30 min behind', '1 h 45 min ahead',
                        '4 h behind', '5 h behind', 'Same time'], gaps
    assert isinstance(gaps[8], str) and gaps[8], 'a bad zone falls back instead of throwing'
    assert gaps[9:] == [1, True, True, False, '2027-01-10', '2027-01-10', '2027-01-11'], gaps
    assert pa.locator('.ut-diff').inner_text() == 'Muffy is 3 h behind', pa.locator('.ut-diff').inner_text()
    assert pb.locator('.ut-diff').inner_text() == 'Guppy is 3 h ahead', pb.locator('.ut-diff').inner_text()
    print('ok clocks, DST and half-hour zones')

    # ---------- heartbeat: early release, hold progress, arrival on the other phone ----------
    hb = pa.locator('.heart-btn').bounding_box()
    cx_, cy_ = hb['x'] + hb['width'] / 2, hb['y'] + hb['height'] / 2
    pa.mouse.move(cx_, cy_); pa.mouse.down(); time.sleep(0.08); pa.mouse.up()
    assert pa.locator('.heart-hint').inner_text() == 'Hold a little longer'
    time.sleep(0.5)
    assert pa.evaluate("async () => (await (await import('/js/core/sync.js')).list('tap')).length") == 0, 'early release must not send'
    pa.mouse.down(); time.sleep(1.6)
    off = pa.evaluate("() => parseFloat(document.querySelector('.heart-arc').style.strokeDashoffset)")
    full = pa.evaluate("() => 2 * Math.PI * 64")
    assert 0.2 * full < off < 0.75 * full, (off, full)
    assert 's' in pa.locator('.heart-hint').inner_text()
    pa.mouse.up()
    assert pa.locator('.heart-hint').inner_text() == 'Sent'
    pb.locator('.toast', has_text='Guppy is thinking of you').wait_for(timeout=8000)
    assert 'pulse' in pb.locator('.heart-btn').get_attribute('class')
    pb.locator('.jar-n', has_text='1').wait_for(timeout=5000)
    assert pb.locator('.jar g.drop').count() == 1, 'new heart drops into the jar'
    assert pb.locator('.heart-last').inner_text().startswith('From Guppy')
    time.sleep(2.8)
    assert pa.locator('.heart-hint').inner_text() == 'Hold to send a heartbeat', 'hint resets'
    print('ok heartbeat')

    # ---------- a reason a day ----------
    pb.get_by_role('button', name='Write one for Guppy').click()
    pb.get_by_role('button', name='Save').click()
    assert pb.locator('.sheet').count() == 1, 'empty reason must not save'
    long = 'You make every call feel like a walk home. ' * 6
    pb.get_by_label('Reason').fill(long)
    pb.evaluate("() => { const b = document.querySelector('.sheet .btn.primary'); b.click(); b.click(); }")  # rapid double tap
    pa.locator('.reason-text').wait_for(timeout=8000)
    time.sleep(0.5)
    assert pb.evaluate("async () => (await (await import('/js/core/sync.js')).list('reason')).length") == 1, 'double tap saves once'
    assert len(pa.locator('.reason-text').inner_text()) <= 240
    assert pb.locator('.us-reason .meta', has_text='1 written by you').count() == 1
    no_h_overflow(pa, 'long reason')
    print('ok reason')

    # ---------- right now: custom mood, care card when low ----------
    pb.evaluate("""async () => { const s = await import('/js/core/sync.js');
      for (const [q,a] of [['cheer','a long call and soup'],['snack','salted caramel'],['colour','deep red']]) await s.putItem('quiz', {s:'self', q, a}, {notice:null}); }""")
    pb.get_by_role('button', name='Set yours').click()
    pb.get_by_label('Your own words').fill('so tired after the exam')
    pb.get_by_label('Your own words').press('Enter')
    pa.locator('.mood-text', has_text='so tired after the exam').wait_for(timeout=8000)
    pa.locator('.care', has_text='a long call and soup').wait_for(timeout=5000)
    assert pa.locator('.care .btn').count() == 2
    assert pb.locator('.mood-mine').inner_text() == 'You: so tired after the exam'
    assert pb.get_by_role('button', name='Change yours').count() == 1
    pb.get_by_role('button', name='Change yours').click()
    pb.locator('.sheet .chip', has_text='Missing you').click()
    pa.locator('.mood-text', has_text='Missing you').wait_for(timeout=8000)
    time.sleep(0.5)
    assert pa.locator('.care').count() == 0, 'missing you is not a bad day'
    print('ok mood + care')

    # ---------- pinned note: set, edit, long text, clear ----------
    pa.get_by_role('button', name='Leave one').click()
    pa.locator('.sheet textarea').fill('Call me when you land')
    pa.get_by_role('button', name='Pin it').click()
    print('sheets after pin:', pa.locator('.sheet-title').all_inner_texts())
    pa.locator('.sheet').wait_for(state='detached', timeout=5000)
    pb.locator('.note-text', has_text='Call me when you land').wait_for(timeout=8000)
    assert pa.locator('.note-mine').inner_text() == 'Yours: Call me when you land'
    pa.get_by_role('button', name='Edit yours').click()
    assert pa.locator('.sheet textarea').input_value() == 'Call me when you land'
    pa.locator('.sheet textarea').fill('x' * 300)
    assert len(pa.locator('.sheet textarea').input_value()) == 280
    assert pa.locator('.note-left').inner_text() == '0 left'
    pa.get_by_role('button', name='Pin it').click()
    pb.locator('.note-text', has_text='xxxxxxxx').wait_for(timeout=8000)
    no_h_overflow(pb, 'long note')
    pa.get_by_role('button', name='Edit yours').click()
    pa.get_by_role('button', name='Remove my note').click()
    pa.locator('.toast', has_text='Note removed').wait_for()
    pb.locator('.us-note p.meta', has_text='Nothing pinned by Guppy yet').wait_for(timeout=8000)
    assert pa.get_by_role('button', name='Leave one').count() == 1
    print('ok note')

    # ---------- counting: dates, past meet-up hidden, local-only birthday ----------
    pa.get_by_role('button', name='Add dates').click()
    pa.get_by_label('Next time together').fill('2027-01-10')
    pa.get_by_label('Where').fill('Madrid')
    pa.get_by_label('Exclusive since').fill('2025-06-12')
    pa.get_by_label("Muffy's birthday").fill('2005-03-21')
    pa.get_by_role('button', name='Save').click()
    pb.locator('.us-count .meta', has_text='days until Madrid').wait_for(timeout=8000)
    pb.locator('.cnt-line', has_text='Exclusive anniversary').wait_for(timeout=8000)
    pa.locator('.cnt-line', has_text="Muffy's birthday").wait_for(timeout=5000)
    time.sleep(1.5)
    assert pb.locator('.cnt-line', has_text='birthday').count() == 0, 'birthday never syncs'
    assert pb.evaluate("async () => { const s = await import('/js/core/sync.js'); return JSON.stringify(await s.fieldsWithPrefix('')).includes('2005-03-21'); }") is False
    assert pa.evaluate("async () => { const s = await import('/js/core/sync.js'); return JSON.stringify(await s.fieldsWithPrefix('')).includes('2005-03-21'); }") is False
    time.sleep(0.8)
    since_days = pa.locator('.cnt[data-key=since] .cnt-num').inner_text().replace(',', '')
    assert since_days.isdigit() and int(since_days) > 500, since_days
    pa.evaluate("async () => (await import('/js/core/sync.js')).setField('meet.next', {date: '2026-01-02', place: 'Old'})")
    pb.locator('.cnt[data-key=meet]').wait_for(state='detached', timeout=8000)
    print('ok counting')

    # ---------- morning and night: no double send, streak ----------
    pa.get_by_role('button', name='Goodnight', exact=True).click()
    pa.locator('.ritual .btn.done', has_text='Sent').first.wait_for(timeout=5000)
    assert pa.locator('.ritual .btn[aria-pressed=true]').count() == 1
    pa.locator('.ritual .btn.done').first.click(force=True)
    time.sleep(0.5)
    n = pa.evaluate("async () => (await (await import('/js/core/sync.js')).list('goodnight')).length")
    assert n == 1, n
    pb.locator('.us-ritual .meta', has_text='Guppy said goodnight').wait_for(timeout=8000)
    pb.get_by_role('button', name='Goodnight', exact=True).click()
    pa.locator('.streak', has_text='1 night in a row').wait_for(timeout=8000)
    print('ok ritual')

    # ---------- shared photo: full-bleed hero + on this day ----------
    pb.evaluate(PHOTO)
    pa.locator('.us-hero.has-photo').wait_for(timeout=20000)
    pa.locator('.us-otd .otd-when', has_text='1 year ago').wait_for(timeout=10000)
    color = pa.evaluate("() => getComputedStyle(document.querySelector('.us-name')).color")
    assert color.replace(' ', '') == 'rgb(255,246,240)', color
    wait_eval(pa, "() => getComputedStyle(document.querySelector('.hero-scrim')).opacity === '1'")
    shot(pa, '/tmp/us4_photo_top_a.png', full=False)
    print('ok photo hero + on this day')

    # ---------- persistence + offline ----------
    pb.context.set_offline(True)
    pa.get_by_role('button', name='Leave one').click()
    pa.locator('.sheet textarea').fill('Offline hello')
    pa.get_by_role('button', name='Pin it').click()
    time.sleep(1)
    pb.context.set_offline(False)
    pb.locator('.note-text', has_text='Offline hello').wait_for(timeout=20000)
    pb.reload(); ready(pb)
    pb.locator('.note-text', has_text='Offline hello').wait_for(timeout=10000)
    print('ok offline + reload')

    # ---------- screenshots: 390 and 375, light and dark ----------
    later(pb)
    shot(pa, '/tmp/us4_full_a.png'); shot(pb, '/tmp/us4_full_b.png')
    for pg, tag in ((pa, 'a'), (pb, 'b')):
        pg.set_viewport_size({'width': 375, 'height': 667}); time.sleep(0.4)
        no_h_overflow(pg, f'375 {tag}')
        shot(pg, f'/tmp/us4_375_{tag}.png')
        pg.emulate_media(color_scheme='dark'); time.sleep(0.3)
        shot(pg, f'/tmp/us4_375_{tag}_dark.png')
    # ---------- perf: item bursts with Us open are coalesced, not one full repaint per item ----------
    BURST = """async (n) => { const s = await import('/js/core/sync.js'); const t0 = performance.now();
        for (let i = 0; i < n; i++) await s.putItem('reason', { text: 'burst ' + i }, { notice: null });
        await new Promise((r) => setTimeout(r, 400)); return performance.now() - t0; }"""
    pa.set_viewport_size({'width': 390, 'height': 844}); pa.emulate_media(color_scheme='light')
    pa.goto(pa.url.split('#')[0] + '#plans'); time.sleep(1)
    t_plans = pa.evaluate(BURST, 100)
    pa.goto(pa.url.split('#')[0] + '#us'); pa.locator('.us-reason').wait_for(timeout=8000); time.sleep(1)
    t_us = pa.evaluate(BURST, 100)
    print(f'100 reasons: #plans {t_plans:.0f} ms, #us {t_us:.0f} ms')
    assert t_us < t_plans * 1.6 + 1500, (t_us, t_plans)
    print('ok burst perf')
    assert not errors, errors
    print('ALL US V4 TESTS PASSED')
