"""Together v4: calendar status on the hub, date night plan (set/edit/countdown), bucket drag reorder +
animated delete/undo, tic-tac-toe draw + simultaneous rematch from both phones, this-or-that score count-up,
names never fall back to "your person". Both phones, 390x844 and 375x667, light and dark."""
import re, sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired, URL

SH = '/tmp/v4_together_{}.png'


def ready(pg):
    pg.locator('.intro').wait_for(state='detached', timeout=8000)
    try:
        pg.get_by_role('button', name='Later').click(timeout=4500)
    except Exception:
        pass


def go(pg, sub=None):
    pg.goto(pg.url.split('#')[0] + '#together' + (f'/{sub}' if sub else ''))
    if sub:
        pg.locator('#main .screen-title').wait_for()
    else:
        pg.locator('.tg-entry').first.wait_for()


def shot(pg, name, full=True):
    pg.evaluate("() => document.querySelectorAll('.rv').forEach((n) => n.classList.add('in'))")
    time.sleep(0.45)
    pg.screenshot(path=SH.format(name), full_page=full)


def status(pg, sub):
    return pg.locator(f'.tg-entry[data-id="{sub}"] .tg-status').inner_text()


with paired() as (pa, pb, errors):
    for pg in (pa, pb):
        go(pg); ready(pg)

    # ---- hub: calendar row has a real status, never a blank line ----
    pa.locator('.tg-entry[data-id="calendar"] .tg-status', has_text='Nothing planned yet').wait_for(timeout=8000)
    for sub in ('calendar', 'quiz', 'daily', 'tot', 'ttt', 'date', 'bucket', 'geo'):
        t = status(pa, sub).strip()
        assert t and not re.search(r'\byour (person|partner)\b', t), (sub, t)
    print('hub OK: every row has a status')

    # ---- date night plan: set on A, countdown on both, edit, hub + calendar status ----
    go(pa, 'date'); go(pb, 'date')
    pa.get_by_role('button', name='Plan a date night').click()
    pa.get_by_label('What', exact=True).fill('Ramen over video')
    tomorrow, hhmm = pa.evaluate("() => { const d = new Date(Date.now() + 2*86400000); const p = (n) => String(n).padStart(2,'0'); return [`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`, '20:30']; }")
    pa.get_by_label('Day').fill(tomorrow); pa.get_by_label('Time').fill(hhmm)
    pa.get_by_role('button', name='Plan it').click()
    pa.locator('.tg-plan-title', has_text='Ramen over video').wait_for(timeout=8000)
    pb.locator('.tg-plan-title', has_text='Ramen over video').wait_for(timeout=10000)
    c1 = pb.locator('.tg-plan-count').inner_text(); time.sleep(1.3); c2 = pb.locator('.tg-plan-count').inner_text()
    assert c1 != c2 and 'd' in c1, (c1, c2)   # it counts
    assert pb.locator('.tg-plan .cap', has_text='for Guppy').count() == 1
    assert pb.get_by_role('button', name='Open calendar').count() == 1   # not hers to change
    shot(pa, 'date_plan')
    pa.get_by_role('button', name='Change').click()
    pa.get_by_label('What', exact=True).fill('Ramen, then a film')
    pa.get_by_role('button', name='Save').click()
    pb.locator('.tg-plan-title', has_text='Ramen, then a film').wait_for(timeout=10000)
    go(pb)
    pb.locator('.tg-entry[data-id="date"] .tg-status', has_text='Ramen, then a film, in').wait_for(timeout=8000)
    pb.locator('.tg-entry[data-id="calendar"] .tg-status', has_text='Next: Ramen, then a film').wait_for(timeout=8000)
    print('date night plan OK: set, counting on both, edit synced, hub statuses')

    # ---- this or that: score counts up ----
    go(pa, 'tot'); go(pb, 'tot')
    for x in [0] * 10:
        pa.locator('.tg-opt').nth(x).click(); time.sleep(0.06)
    pa.locator('text=Waiting for Muffy to finish').wait_for(timeout=8000)
    for x in [0] * 7 + [1] * 3:
        pb.locator('.tg-opt').nth(x).click(); time.sleep(0.06)
    pa.locator('.tg-score[aria-label="You matched on 7 of 10"]').wait_for(timeout=10000)
    seen = set()
    for _ in range(30):
        seen.add(pa.locator('.tg-score-n span').first.inner_text()); time.sleep(0.03)
    pa.locator('.tg-score-n span', has_text='7').first.wait_for()
    print('this or that OK: score frames', sorted(seen))

    # ---- tic-tac-toe: a draw, then both tap Rematch at the same moment ----
    go(pa, 'ttt'); go(pb, 'ttt')
    pa.get_by_role('button', name='Start a game').click()
    pa.locator('.tg-ttt-status', has_text='Your move').wait_for(timeout=8000)
    seq = [(pa, 0), (pb, 1), (pa, 2), (pb, 4), (pa, 3), (pb, 5), (pa, 7), (pb, 6), (pa, 8)]   # X O X / X O O / O X X
    for pg, i in seq:
        oth = pb if pg is pa else pa
        pg.locator('.tg-ttt-status', has_text='Your move').wait_for(timeout=10000)
        assert oth.locator('.tg-cell').nth(i).is_disabled()   # turn enforcement on the other phone
        pg.locator('.tg-cell').nth(i).click()
        oth.locator('.tg-cell').nth(i).locator('svg').wait_for(timeout=10000)
    for pg in (pa, pb):
        pg.locator('.tg-ttt-status', has_text='Draw').wait_for(timeout=8000)
        pg.locator('.tg-scoreline', has_text='Draws 1').wait_for(timeout=4000)
    shot(pb, 'ttt_draw')
    # simultaneous rematch
    pa.evaluate("() => setTimeout(() => [...document.querySelectorAll('button')].find((b) => b.textContent === 'Rematch').click(), 300)")
    pb.evaluate("() => setTimeout(() => [...document.querySelectorAll('button')].find((b) => b.textContent === 'Rematch').click(), 300)")
    time.sleep(2.5)
    n_games = pa.evaluate("async () => { const m = await import('/js/core/sync.js'); return (await m.list('tttnew')).length; }")
    gs = pa.evaluate("async () => { const m = await import('/js/core/sync.js'); return [...new Set((await m.list('tttnew')).map((x) => x.body.g))].length; }")
    assert gs == 2, (n_games, gs)   # first game + ONE rematch, even if both phones stored a start
    pb.locator('.tg-ttt-status', has_text='Your move').wait_for(timeout=8000)   # Muffy first in the rematch
    pa.locator('.tg-ttt-status', has_text='Waiting for Muffy').wait_for(timeout=8000)
    pb.locator('.tg-cell').nth(4).click()
    pa.locator('.tg-cell').nth(4).locator('svg').wait_for(timeout=8000)
    pa.locator('.tg-ttt-status', has_text='Your move').wait_for(timeout=8000)
    # rapid double tap: only one move lands
    pa.locator('.tg-cell').nth(0).click(); pa.locator('.tg-cell').nth(1).click(force=True)
    time.sleep(1.5)
    marks = pb.locator('.tg-cell svg').count()
    assert marks == 2, marks
    print('tic-tac-toe OK: draw, simultaneous rematch is one game, rapid taps land once')

    # ---- bucket: add, drag reorder (syncs), animated delete + undo ----
    go(pa, 'bucket'); go(pb, 'bucket')
    for t in ('One', 'Two', 'Three'):
        pa.get_by_placeholder('Somewhere to go, something to try').fill(t)
        pa.get_by_role('button', name='Add', exact=True).click(); time.sleep(0.3)
    pb.locator('.tg-bk', has_text='One').wait_for(timeout=10000)
    order = lambda pg: [x.strip() for x in pg.locator('.tg-bk:not(.done) .tg-bk-txt > div:first-child').all_inner_texts()]
    assert order(pa) == ['Three', 'Two', 'One'], order(pa)
    g = pa.locator('.tg-bk', has_text='Three').locator('.tg-grip').bounding_box()
    tgt = pa.locator('.tg-bk', has_text='One').bounding_box()
    pa.mouse.move(g['x'] + g['width'] / 2, g['y'] + g['height'] / 2); pa.mouse.down()
    for k in range(1, 11):
        pa.mouse.move(g['x'] + g['width'] / 2, g['y'] + g['height'] / 2 + (tgt['y'] + tgt['height'] * 0.8 - g['y']) * k / 10); time.sleep(0.03)
    shift = pa.locator('.tg-bk', has_text='Two').evaluate("(n) => n.style.transform")
    assert 'translateY(-' in shift, shift   # Two moved out of the way while dragging
    shot(pa, 'bucket_dragging', full=False)
    pa.mouse.up(); time.sleep(0.6)
    assert order(pa) == ['Two', 'One', 'Three'], order(pa)
    for _ in range(40):
        if order(pb) == ['Two', 'One', 'Three']: break
        time.sleep(0.25)
    assert order(pb) == ['Two', 'One', 'Three'], order(pb)
    # tick One: it animates to Done
    pb.locator('.tg-bk', has_text='One').get_by_role('button', name='Mark done').click()
    pa.locator('.tg-bk.done', has_text='One').wait_for(timeout=10000)
    # delete Two with animated leave, then undo brings it back in place
    pa.locator('.tg-bk', has_text='Two').get_by_role('button', name='Delete').click()
    pa.locator('.tg-bk', has_text='Two').wait_for(state='detached', timeout=3000)
    pa.locator('.toast button', has_text='Undo').click()
    pa.locator('.tg-bk', has_text='Two').wait_for(timeout=3000)
    assert order(pa)[0] == 'Two', order(pa)
    pa.reload(); ready(pa); pa.locator('.tg-bk', has_text='Two').wait_for(timeout=10000)
    assert order(pa) == ['Two', 'Three'], order(pa)   # order persists across reload
    shot(pa, 'bucket')
    print('bucket OK: drag reorder synced + persisted, others moved aside, delete/undo')

    # ---- offline then online: a bucket add made offline arrives later ----
    pa.context.set_offline(True)
    pa.get_by_placeholder('Somewhere to go, something to try').fill('Offline idea')
    pa.get_by_role('button', name='Add', exact=True).click()
    pa.locator('.tg-bk', has_text='Offline idea').wait_for(timeout=5000)
    time.sleep(1)
    pa.context.set_offline(False)
    pb.locator('.tg-bk', has_text='Offline idea').wait_for(timeout=30000)
    print('offline OK')

    # ---- deep links + small phone + dark ----
    for pg in (pa, pb):
        pg.set_viewport_size({'width': 375, 'height': 667})
    for sub in (None, 'daily', 'tot', 'ttt', 'date', 'bucket', 'geo'):
        go(pa, sub); shot(pa, f'small_{sub or "hub"}')
        w = pa.evaluate("() => document.documentElement.scrollWidth")
        assert w <= 375, (sub, w)
    for pg in (pa, pb):
        pg.emulate_media(color_scheme='dark'); pg.set_viewport_size({'width': 390, 'height': 844})
    for sub in (None, 'date', 'bucket', 'ttt'):
        go(pb, sub); shot(pb, f'dark_{sub or "hub"}')

    time.sleep(0.5)
    assert not errors, errors
    print('ALL TOGETHER V4 TESTS PASSED, zero console errors')
