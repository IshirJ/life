"""Quiz + About v4: all three rounds, no birthday question, Enter to advance, editing an answer from the
results view (syncs to the other phone), results refresh live, About empty state, full state and guess
score (count-up). Run: python3 tests/test_quiz_v4.py"""
import sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired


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


with paired() as (pa, pb, errors):
    for pg in (pa, pb): ready(pg)
    for pg in (pa, pb): later(pg)

    # About, empty
    go(pa, 'about')
    pa.locator('.ab-empty', has_text="Muffy hasn't answered the quiz yet").wait_for(timeout=8000)
    pa.screenshot(path='/tmp/quiz4_about_empty.png')

    # Muffy plays round 1 fully (no date inputs anywhere in it), using Enter to advance
    go(pb, 'quiz')
    pb.locator('.quiz-round').first.click()
    answers = {0: 'deep red, a bit magenta', 1: 'peonies', 2: 'pasta', 4: 'salted caramel', 6: 'a long call and soup'}
    for i in range(14):
        assert pb.locator('input[type=date]').count() == 0, 'no birthday question'
        q = pb.locator('.quiz-q').inner_text().lower()
        assert 'birthday' not in q and 'born' not in q, q
        if i in answers:
            pb.locator('textarea').fill(answers[i])
            pb.locator('textarea').press('Enter')
        else:
            pb.get_by_role('button', name='Skip').click()
        if i < 13: pb.locator('.screen-head .cap', has_text=f'{i + 2} of 14').wait_for(timeout=5000)
    pb.locator('.quiz-rounds').wait_for(timeout=5000)
    assert pb.locator('.quiz-round').first.locator('.qr-count').inner_text() == '5 of 14'
    # round 3 (us) has exactly one date question: when we became official
    pb.locator('.quiz-round').nth(2).click()
    dates = 0
    for i in range(8):
        if pb.locator('input[type=date]').count():
            dates += 1
            assert 'official' in pb.locator('.quiz-q').inner_text()
            pb.locator('input[type=date]').fill('2025-06-12')
            pb.get_by_role('button', name='Next').click()
        elif i == 0:
            pb.locator('textarea').fill('Torgersen Hall, ISE class'); pb.get_by_role('button', name='Next').click()
        elif i == 4:
            pb.locator('textarea').fill('Our song is the one from the car'); pb.get_by_role('button', name='Next').click()
        else:
            pb.get_by_role('button', name='Skip').click()
        if i < 7: pb.locator('.screen-head .cap', has_text=f'{i + 2} of 8').wait_for(timeout=5000)
    assert dates == 1
    pb.locator('.quiz-rounds').wait_for()
    print('ok rounds 1 and 3, no birthday question')

    # Guppy guesses (round 2): 2 right, 1 wrong
    go(pa, 'quiz')
    pa.locator('.quiz-round').nth(1).click()
    guesses = {0: 'magenta', 1: 'tulips', 4: 'caramel'}
    for i in range(14):
        if i == 0:  # rapid double Enter saves once and advances one question
            pa.locator('textarea').fill(guesses[0])
            pa.evaluate("() => { const t = document.querySelector('textarea'); for (let k = 0; k < 2; k++) t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }")
            pa.locator('.screen-head .cap', has_text='2 of 14').wait_for(timeout=5000)
            time.sleep(0.4)
            assert pa.locator('.screen-head .cap').inner_text() == '2 of 14'
            continue
        if i in guesses:
            pa.locator('textarea').fill(guesses[i]); pa.get_by_role('button', name='Next' if i < 13 else 'Done').click()
        else:
            pa.get_by_role('button', name='Skip').click()
        if i < 13: pa.locator('.screen-head .cap', has_text=f'{i + 2} of 14').wait_for(timeout=5000)
    pa.locator('.quiz-rounds').wait_for()
    pa.get_by_role('button', name="See Muffy's answers").click()
    pa.locator('.qa-a', has_text='deep red, a bit magenta').wait_for(timeout=8000)
    pa.locator('.qa-a', has_text='Our song is the one from the car').wait_for()

    # edit an answer from results: lands back on results, synced to Muffy
    row = pa.locator('.qa', has_text="Muffy's favourite flower?")
    row.get_by_role('button', name='Edit').click()
    assert pa.locator('textarea').input_value() == 'tulips'
    assert pa.get_by_role('button', name='Skip').count() == 0
    pa.locator('textarea').fill('peonies, pink ones')
    pa.get_by_role('button', name='Done').click()
    pa.locator('.qa-mine', has_text='peonies, pink ones').wait_for(timeout=5000)
    assert pa.locator('.screen-title').inner_text() == "Muffy's answers"
    # results refresh when Muffy answers more
    pb.evaluate("async () => (await import('/js/core/sync.js')).putItem('quiz', {s: 'self', q: 'song', a: 'Golden hour'}, {notice: null})")
    pa.locator('.qa-a', has_text='Golden hour').wait_for(timeout=8000)
    print('ok results, edit, live refresh')

    # About, full: care, favourites, us, score 3 of 3 (peonies now right)
    go(pa, 'about')
    pa.locator('.ab-care', has_text='a long call and soup').wait_for(timeout=8000)
    pa.locator('.ab-dl-row', has_text='peonies').wait_for()
    time.sleep(1)
    assert pa.locator('.ab-score-n').inner_text() == '3 of 3', pa.locator('.ab-score-n').inner_text()
    assert pa.locator('.ab-guess.ok').count() == 3
    assert pa.locator('.ab-mine').first.inner_text().startswith('You')
    pa.evaluate("() => document.querySelectorAll('.rv').forEach(n => n.classList.add('in'))")
    pa.screenshot(path='/tmp/quiz4_about_full.png', full_page=True)
    go(pb, 'quiz'); pb.locator('.quiz-rounds').wait_for(); pb.screenshot(path='/tmp/quiz4_home_b.png')
    pa.set_viewport_size({'width': 375, 'height': 667}); pa.emulate_media(color_scheme='dark'); time.sleep(0.4)
    pa.screenshot(path='/tmp/quiz4_about_375_dark.png', full_page=True)
    w = pa.evaluate("() => [document.documentElement.scrollWidth, innerWidth]")
    assert w[0] <= w[1], w
    assert not errors, errors
    print('ALL QUIZ V4 TESTS PASSED')
