"""Calendar v4: validation, all-day + timed entries on both phones, both time zones (DST and India +5:30,
including a time that falls on a different day for the partner), deep link to a day, past days, animated
sorting, delete with animated undo (and a real delete reaching the other phone), Us preview.
Run: python3 tests/test_plans_v4.py"""
import sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired, URL


def ready(pg):
    pg.locator('.intro').wait_for(state='detached', timeout=8000)


def later(pg):
    end = time.time() + 5
    while time.time() < end:
        if pg.get_by_role('button', name='Later').count():
            pg.get_by_role('button', name='Later').click(); return
        time.sleep(0.25)


def go(pg, route):
    pg.evaluate(f"() => {{ location.hash = '{route}'; }}")


def add(pg, title, date, time_=None, kind=None):
    pg.get_by_role('button', name='Add', exact=True).click()
    pg.locator('.sheet').get_by_placeholder('What are you up to?').fill(title)
    if kind: pg.locator('.sheet .chip', has_text=kind).click()
    pg.locator('.sheet').get_by_label('Day', exact=True).fill(date)
    if time_: pg.locator('.sheet').get_by_label('Time', exact=True).fill(time_)
    else: pg.locator('.sheet .cal-allday').click()
    pg.get_by_role('button', name='Save').click()
    pg.locator('.sheet').wait_for(state='detached', timeout=5000)


with paired() as (pa, pb, errors):
    for pg in (pa, pb): ready(pg)
    for pg in (pa, pb): later(pg)
    # pure helpers in odd zones
    r = pa.evaluate("""async () => {
      const p = await import('/js/features/plans.js');
      const at = Date.parse('2027-01-10T18:45:00Z');
      return [p.dayKey(at, 'Asia/Kolkata'), p.clock(at, 'Asia/Kolkata'), p.dayKey(at, 'Europe/Madrid'), p.clock(Date.parse('2027-04-05T17:00:00Z'), 'Europe/Madrid')];
    }""")
    assert r[0] == '2027-01-11' and r[1].replace('\u202f', ' ') in ('00:15', '12:15 AM') and r[2] == '2027-01-10' and r[3].replace('\u202f', ' ') in ('19:00', '7:00 PM'), r

    # deep link to a day
    go(pa, 'plans/2027-01-10'); go(pb, 'plans/2027-01-10')
    pa.locator('.cal-chip.on[data-k="2027-01-10"]').wait_for(timeout=8000)
    assert 'January' in pa.locator('.cal-day-title').inner_text()

    # validation
    pa.get_by_role('button', name='Add', exact=True).click()
    pa.get_by_role('button', name='Save').click()
    pa.locator('.toast', has_text='Add what it is').wait_for()
    pa.locator('.sheet').get_by_placeholder('What are you up to?').fill('No time yet')
    pa.get_by_role('button', name='Save').click()
    pa.locator('.toast', has_text='Pick a time or tap All day').wait_for()
    assert pa.locator('.sheet').count() == 1
    pa.locator('.scrim').click(position={'x': 10, 'y': 10})
    print('ok validation')

    # timed entries in Dubai: 21:00 Dubai = 18:00 Madrid (winter); 02:00 Dubai = 23:00 the day before in Madrid
    add(pa, 'Call Muffy', '2027-01-10', '21:00', 'Call')
    pa.locator('.plan-title', has_text='Call Muffy').wait_for(timeout=8000)
    t = pa.locator('.plan', has_text='Call Muffy').inner_text().replace('\u202f', ' ')
    assert ('21:00 for you' in t or '9:00 PM for you' in t) and ('18:00 for Muffy' in t or '6:00 PM for Muffy' in t), t
    pb.locator('.plan.theirs', has_text='Call Muffy').wait_for(timeout=8000)
    tb = pb.locator('.plan', has_text='Call Muffy').inner_text().replace('\u202f', ' ')
    assert ('18:00 for you' in tb or '6:00 PM for you' in tb) and 'for Guppy' in tb, tb
    assert pb.locator('.plan.theirs .icon-btn').count() == 0, 'cannot delete theirs'

    # animated sorting: an earlier entry slides in above
    add(pa, 'Early coffee', '2027-01-10', '02:00')
    titles = pa.locator('.plan-title').all_inner_texts()
    assert titles == ['Early coffee', 'Call Muffy'], titles
    te = pa.locator('.plan', has_text='Early coffee').inner_text()
    assert 'Sat' in te and 'for Muffy' in te, f'different day for her shows the weekday: {te}'
    pb.locator('.cal-chip[data-k="2027-01-09"] .cal-dots i.them').wait_for(timeout=8000)

    # DST: April 5 21:00 Dubai = 19:00 Madrid (CEST)
    add(pa, 'Spring call', '2027-04-05', '21:00')
    ts = pa.locator('.plan', has_text='Spring call').inner_text().replace('\u202f', ' ')
    assert '19:00 for Muffy' in ts or '7:00 PM for Muffy' in ts, ts
    assert pa.locator('.cal-chip.on[data-k="2027-04-05"]').count() == 1, 'strip follows a far day'
    print('ok time zones + DST')

    # India +5:30: Muffy moves to Kolkata (profile tz), Guppy's rows follow
    pb.evaluate("""async () => { const s = await import('/js/core/sync.js'); const p = await s.field('profile.B'); await s.setField('profile.B', { ...p, tz: 'Asia/Kolkata', city: 'Bangalore' }); }""")
    time.sleep(1.5)
    go(pa, 'us'); pa.locator('.us-name').wait_for(); go(pa, 'plans/2027-04-05')
    pa.locator('.plan', has_text='Spring call').wait_for(timeout=8000)
    ts = pa.locator('.plan', has_text='Spring call').inner_text().replace('\u202f', ' ')
    assert '22:30 for Muffy' in ts or '10:30 PM for Muffy' in ts, ts
    go(pa, 'us'); pa.locator('.ut-diff', has_text='Muffy is 1 h 30 min ahead').wait_for(timeout=8000)
    pb.evaluate("""async () => { const s = await import('/js/core/sync.js'); const p = await s.field('profile.B'); await s.setField('profile.B', { ...p, tz: 'Europe/Madrid', city: 'Madrid' }); }""")
    print('ok India +5:30')

    # all-day today, shown on both Us tabs
    today = pa.evaluate("async () => (await import('/js/features/plans.js')).dayKey(Date.now(), 'Asia/Dubai')")
    go(pa, 'plans')
    add(pa, 'Ceramics class', today, None, 'Date')
    pa.locator('.plan', has_text='Ceramics class').locator('.meta', has_text='All day').wait_for()
    go(pa, 'us')
    pa.locator('.us-plans .plan-mini', has_text='Ceramics class').wait_for(timeout=8000)
    assert pa.locator('.us-plans .us-head h2').inner_text() == 'Today'

    # past day
    past = pa.evaluate("() => { const d = new Date(Date.now() - 5 * 86400000); return d.toISOString().slice(0, 10); }")
    go(pa, f'plans/{past}')
    pa.locator('.cal-empty', has_text='Nothing was on').wait_for(timeout=8000)
    add(pa, 'Old dinner', past, '20:00')
    pa.locator('.plan.past', has_text='Old dinner').wait_for(timeout=8000)
    print('ok all-day, Us preview, past')

    # delete + animated undo
    go(pa, 'plans/2027-01-10'); go(pb, 'plans/2027-01-09')  # 02:00 Dubai is the evening before in Madrid
    pa.locator('.plan', has_text='Early coffee').wait_for(timeout=8000)
    pb.locator('.plan', has_text='Early coffee').wait_for(timeout=8000)
    pa.get_by_role('button', name='Delete Early coffee').click()
    pa.locator('.plan', has_text='Early coffee').wait_for(state='detached', timeout=3000)
    pa.locator('.toast', has_text='Removed').get_by_role('button', name='Undo').click()
    pa.locator('.plan', has_text='Early coffee').wait_for(timeout=3000)
    time.sleep(5.8)
    assert pb.locator('.plan', has_text='Early coffee').count() == 1, 'undo keeps it on her phone'
    pa.get_by_role('button', name='Delete Early coffee').click()
    pa.locator('.plan', has_text='Early coffee').wait_for(state='detached', timeout=3000)
    pb.locator('.plan', has_text='Early coffee').wait_for(state='detached', timeout=15000)
    pa.reload(); ready(pa)
    pa.locator('.plan', has_text='Call Muffy').wait_for(timeout=10000)
    assert pa.locator('.plan', has_text='Early coffee').count() == 0
    print('ok delete + undo')

    for pg, tag in ((pa, 'a'), (pb, 'b')):
        pg.screenshot(path=f'/tmp/plans4_{tag}.png')
    pa.get_by_role('button', name='Add', exact=True).click(); time.sleep(0.4)
    pa.screenshot(path='/tmp/plans4_sheet.png')
    pa.locator('.scrim').click(position={'x': 10, 'y': 10})
    pa.set_viewport_size({'width': 375, 'height': 667}); pa.emulate_media(color_scheme='dark'); time.sleep(0.4)
    pa.screenshot(path='/tmp/plans4_375_dark.png')
    w = pa.evaluate("() => [document.documentElement.scrollWidth, innerWidth]")
    assert w[0] <= w[1], w
    assert not errors, errors
    print('ALL PLANS V4 TESTS PASSED')
