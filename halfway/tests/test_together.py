import sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired, URL


def hub(pg):
    # Back to the hub: the sub-screen's back button if there is one, else the dock tab.
    pg.evaluate("() => { location.hash = 'together'; }")
    pg.locator('.tg-entry').first.wait_for()


def open_(pg, sub):
    hub(pg)
    pg.locator(f'.tg-entry[data-id="{sub}"]').click()
    pg.locator('#main .screen-title').wait_for()


def shot(pg, name):
    time.sleep(0.35)
    pg.screenshot(path=f'/tmp/v2_together_{name}.png', full_page=True)


def status(pg, sub):
    return pg.locator(f'.tg-entry[data-id="{sub}"] .tg-status').inner_text()


with paired() as (pa, pb, errors):
    hub(pa); hub(pb)
    assert pa.locator('.tg-entry').nth(1).get_attribute('data-id') == 'quiz'
    assert status(pa, 'quiz') == 'Not started', status(pa, 'quiz')
    shot(pa, 'hub_empty')
    # quiz status reads the partner's quiz items (quiz.js is built separately; seed one item directly)
    pb.evaluate("async () => { const m = await import('/js/core/sync.js'); for (let i = 0; i < 3; i++) await m.putItem('quiz', { q: i, a: 1 }, { notice: null }); }")
    pa.locator('.tg-entry[data-id="quiz"] .tg-status', has_text='Muffy answered 3').wait_for(timeout=10000)
    assert 'due' in pa.locator('.tg-entry[data-id="quiz"]').get_attribute('class')
    pb.locator('.tg-entry[data-id="quiz"] .tg-status', has_text='You answered 3').wait_for(timeout=10000)
    print('hub OK: quiz entry first, status from partner quiz items')

    # ---- 1. daily question: hidden until both answered ----
    open_(pa, 'daily'); open_(pb, 'daily')
    qa = pa.locator('.tg-question').inner_text(); qb = pb.locator('.tg-question').inner_text()
    assert qa == qb, (qa, qb)  # Dubai and Madrid time zones see the same question
    pa.locator('.tg-qcard .cap', has_text='New question in').wait_for()
    shot(pa, 'daily_open')
    pa.get_by_placeholder('Your answer').fill('The shawarma from the place by the metro.')
    pa.get_by_role('button', name='Answer', exact=True).click()
    pa.locator('.tg-ans.me p', has_text='shawarma').wait_for(timeout=8000)
    pb.locator('.tg-wait', has_text='Guppy answered. Answer to see theirs.').wait_for(timeout=10000)
    assert pb.locator('text=shawarma').count() == 0, 'partner answer leaked before answering'
    shot(pb, 'daily_hidden')
    pb.get_by_placeholder('Your answer').fill('Churros at San Gines, obviously.')
    pb.get_by_role('button', name='Answer', exact=True).click()
    pb.locator('.tg-ans.them p', has_text='shawarma').wait_for(timeout=8000)
    pa.locator('.tg-ans.them p', has_text='Churros').wait_for(timeout=10000)
    shot(pa, 'daily_both')
    print('daily OK: same question on both, hidden until both answered')

    # ---- 2. this or that ----
    open_(pa, 'tot'); open_(pb, 'tot')
    shot(pa, 'tot_play')
    a_picks = [0, 1, 0, 0, 1, 1, 0, 1, 0, 0]
    b_picks = [0, 1, 0, 1, 1, 0, 0, 1, 0, 1]   # differs at 3, 5, 9 -> 7 matches
    for x in a_picks:
        pa.locator('.tg-opt').nth(x).click(); time.sleep(0.08)
    pa.locator('text=Waiting for Muffy to finish').wait_for(timeout=8000)
    pb.locator('.tg-wait', has_text='Guppy finished. Your turn.').wait_for(timeout=10000)
    shot(pa, 'tot_waiting')
    for x in b_picks:
        pb.locator('.tg-opt').nth(x).click(); time.sleep(0.08)
    pb.locator('.tg-score[aria-label="You matched on 7 of 10"]').wait_for(timeout=8000)
    pa.locator('.tg-score[aria-label="You matched on 7 of 10"]').wait_for(timeout=10000)
    pa.locator('.tg-score-n span', has_text='7').first.wait_for(timeout=3000)
    assert pa.locator('.tg-score-n').inner_text().replace('\n', '') == '7/10'
    assert pa.locator('.tg-res.match').count() == 7
    shot(pa, 'tot_result')
    print('this or that OK: matched on 7 of 10 on both')

    # ---- 3. tic-tac-toe: full game, Guppy wins on the diagonal ----
    open_(pa, 'ttt'); open_(pb, 'ttt')
    shot(pa, 'ttt_empty')
    pa.get_by_role('button', name='Start a game').click()
    pa.locator('.tg-ttt-status', has_text='Your move').wait_for(timeout=8000)
    pb.locator('.tg-ttt-status', has_text='Waiting for Guppy').wait_for(timeout=10000)
    cell = lambda pg, i: pg.locator('.tg-cell').nth(i)
    # out-of-turn tap by B is ignored (button disabled, and no move is stored)
    assert cell(pb, 4).is_disabled()
    seq = [(pa, 0), (pb, 1), (pa, 4), (pb, 2), (pa, 8)]
    for n, (pg, i) in enumerate(seq):
        other = pb if pg is pa else pa
        pg.locator('.tg-ttt-status', has_text='Your move').wait_for(timeout=10000)
        cell(pg, i).click()
        other.locator('.tg-cell').nth(i).locator('svg').wait_for(timeout=10000)
        if n == 2:
            shot(pb, 'ttt_mid')
    pa.locator('.tg-ttt-status', has_text='You won').wait_for(timeout=8000)
    pb.locator('.tg-ttt-status', has_text='Guppy won').wait_for(timeout=10000)
    assert pa.locator('.tg-cell.win').count() == 3 and pb.locator('.tg-cell.win').count() == 3
    assert pb.locator('.tg-winline line').count() == 1
    shot(pa, 'ttt_won'); shot(pb, 'ttt_lost')
    pb.get_by_role('button', name='Rematch').click()
    pb.locator('.tg-ttt-status', has_text='Your move').wait_for(timeout=8000)  # Muffy goes first in the rematch
    pa.locator('.tg-ttt-status', has_text='Waiting for Muffy').wait_for(timeout=10000)
    pa.locator('.tg-scoreline', has_text='You 1').wait_for()
    print('tic-tac-toe OK: full game synced, win line on both, rematch alternates first player')

    # ---- 4. date night timer ----
    open_(pa, 'date'); hub(pb)
    shot(pa, 'date_setup')
    pa.get_by_placeholder('Past Lives, episode 3').fill('Past Lives')
    pa.get_by_role('radio', name='10 s').click()
    pa.get_by_role('button', name='Start countdown').click()
    pa.locator('.tg-count', has_text='0:').wait_for(timeout=5000)
    pb.locator('.tg-dn .tg-dn-num', has_text='0:').wait_for(timeout=8000)  # partner on the hub sees it too
    shot(pa, 'date_count'); shot(pb, 'date_hub_banner')
    pb.locator('.tg-dn').click()
    pb.locator('.tg-count', has_text='0:').wait_for(timeout=5000)
    assert pb.locator('.tg-dn-label', has_text='Past Lives').count() == 1
    pa.locator('.tg-count', has_text='Press play now').wait_for(timeout=15000)
    pb.locator('.tg-count', has_text='Press play now').wait_for(timeout=5000)
    shot(pb, 'date_zero')
    pa.get_by_role('button', name='Start countdown').wait_for(timeout=40000)   # auto-cleared after 30 s
    pb.get_by_role('button', name='Start countdown').wait_for(timeout=10000)
    print('date night OK: countdown on both, "Press play now" at zero, auto-cleared')

    # ---- 5. bucket list ----
    open_(pa, 'bucket'); open_(pb, 'bucket')
    shot(pa, 'bucket_empty')
    for t in ('See the northern lights in Tromso', 'Cook paella together in Valencia', 'Desert camping in Liwa'):
        pa.get_by_placeholder('Somewhere to go, something to try').fill(t)
        pa.get_by_role('button', name='Add', exact=True).click()
        time.sleep(0.2)
    pb.locator('.tg-bk', has_text='Desert camping').wait_for(timeout=10000)
    pb.locator('.tg-bk', has_text='Cook paella').get_by_role('button', name='Mark done').click()
    pa.locator('.tg-bk.done', has_text='Cook paella').wait_for(timeout=10000)
    pa.locator('.tg-bk.done .cap', has_text='Done by Muffy').wait_for()
    shot(pa, 'bucket_ticked')
    pa.locator('.tg-bk.done', has_text='Cook paella').get_by_role('button', name='Mark not done').click()
    pb.locator('.tg-bk:not(.done)', has_text='Cook paella').wait_for(timeout=10000)
    # delete by the partner (bucket items can be deleted by either person), undo first
    pb.locator('.tg-bk', has_text='Desert camping').get_by_role('button', name='Delete').click()
    pb.locator('.tg-bk', has_text='Desert camping').wait_for(state='detached', timeout=3000)
    pb.locator('.toast button', has_text='Undo').click()
    pb.locator('.tg-bk', has_text='Desert camping').wait_for(timeout=3000)
    time.sleep(5.5)
    assert pa.locator('.tg-bk', has_text='Desert camping').count() == 1, 'undo did not keep the item'
    pb.locator('.tg-bk', has_text='Desert camping').get_by_role('button', name='Delete').click()
    shot(pb, 'bucket_undo_toast')
    time.sleep(5.6)
    pa.locator('.tg-bk', has_text='Desert camping').wait_for(state='detached', timeout=10000)
    assert pa.locator('.tg-bk').count() == 2
    print('bucket OK: add, tick, untick, undo-delete, delete by partner')

    # ---- 6. halfway point ----
    open_(pa, 'geo'); open_(pb, 'geo')
    # Both profile cities are known, so the result shows straight away, no asking.
    pa.locator('.tg-who-city', has_text='Dubai').wait_for(timeout=5000)
    pa.locator('.tg-dist .big').wait_for(timeout=5000)
    shot(pa, 'geo_profile')
    # "Change" is the one way to pick another city; the pick syncs to the other phone.
    pb.locator('.tg-who-row.mine').click()
    pb.get_by_placeholder('Search cities').fill('madr')
    shot(pb, 'geo_picker')
    pb.locator('.tg-city', has_text='Madrid').click()
    pa.get_by_role('button', name='Change your city, now Dubai').wait_for(timeout=5000)
    for pg in (pa, pb):
        pg.locator('.tg-dist .big').wait_for(timeout=10000)
    km_a = pa.locator('.tg-dist .big').inner_text(); km_b = pb.locator('.tg-dist .big').inner_text()
    assert km_a == km_b, (km_a, km_b)
    km = int(km_a.replace(',', '').replace('km', '').strip())
    assert 5600 <= km <= 5699, km
    mid = pa.locator('.tg-mid').inner_text()
    print('halfway OK:', km, 'km |', mid.replace('\n', ' | '))
    shot(pa, 'geo_result'); shot(pb, 'geo_result_b')

    # ---- hub statuses + durability: B reloads and still has everything ----
    hub(pa)
    pb.reload(); pb.locator('nav.dock').wait_for(); hub(pb)
    pb.locator('.tg-entry[data-id="geo"] .tg-status', has_text='km apart').wait_for(timeout=10000)
    st = {s: status(pb, s) for s in ('daily', 'tot', 'ttt', 'date', 'bucket', 'geo')}
    print('hub statuses (Muffy):', st)
    assert st['daily'] == 'You both answered' and st['tot'] == 'You matched on 7 of 10'
    assert st['ttt'] == 'Your move' and st['bucket'] == '2 to do, 0 done'
    shot(pa, 'hub'); shot(pb, 'hub_b')

    # desktop and landscape sanity
    pa.set_viewport_size({'width': 844, 'height': 390}); shot(pa, 'hub_landscape')
    open_(pa, 'ttt'); shot(pa, 'ttt_landscape')
    pa.set_viewport_size({'width': 390, 'height': 844})

    # dark mode pass over every view
    for pg in (pa, pb):
        pg.emulate_media(color_scheme='dark')
    hub(pa); shot(pa, 'dark_hub')
    for sub in ('daily', 'tot', 'ttt', 'date', 'bucket', 'geo'):
        open_(pa, sub); shot(pa, f'dark_{sub}')
    open_(pb, 'ttt'); shot(pb, 'dark_ttt_b')
    pa.set_viewport_size({'width': 844, 'height': 390})
    hub(pa); shot(pa, 'dark_hub_landscape')
    open_(pa, 'ttt'); shot(pa, 'dark_ttt_landscape')
    pa.set_viewport_size({'width': 390, 'height': 844})

    time.sleep(0.5)
    assert not errors, errors
    print('zero console errors')
