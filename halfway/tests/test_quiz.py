"""Quiz: her self-answers reach him and show around his app (daily little thing, About page, mood care).
No birthday question; the partner's birthday is a local-only field. A reason a day syncs."""
import sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired

with paired() as (pa, pb, errors):
    pa.locator('.us-name', has_text='Muffy').wait_for(timeout=8000)
    pb.locator('.us-name', has_text='Guppy').wait_for(timeout=8000)
    for pg in (pa, pb):
        pg.locator('.intro').wait_for(state='detached', timeout=8000)
    time.sleep(3.2)
    for pg in (pa, pb):
        if pg.get_by_role('button', name='Later').count(): pg.get_by_role('button', name='Later').click()
    pb.evaluate("() => { location.hash = 'quiz'; }")
    pb.locator('.quiz-round').first.click()
    assert pb.locator('input[type=date]').count() == 0, 'no birthday question'
    pb.locator('textarea').fill('deep red, a bit magenta')
    pb.get_by_role('button', name='Next').click()
    time.sleep(1.5)
    pa.locator('.fact-text', has_text='deep red, a bit magenta').wait_for(timeout=10000)
    print('daily little thing OK')
    pa.locator('.fact-card').click()
    pa.locator('.ab-dl-row', has_text='deep red, a bit magenta').wait_for(timeout=8000)
    print('about page OK')
    pa.evaluate("() => { location.hash = 'quiz'; }")
    pa.get_by_role('button', name="See Muffy's answers").click()
    pa.locator('.qa-a', has_text='deep red, a bit magenta').wait_for(timeout=8000)
    # a reason a day
    pb.evaluate("() => { location.hash = 'us'; }")
    pb.get_by_role('button', name='Write one for Guppy').click()
    pb.get_by_label('Reason').fill('You listen.')
    pb.get_by_role('button', name='Save').click()
    pa.evaluate("() => { location.hash = 'us'; }")
    pa.locator('.reason-text', has_text='You listen.').wait_for(timeout=10000)
    assert pb.locator('.reason-text').count() == 0
    print('reason OK')
    # local-only birthday
    pa.get_by_role('button', name='Add dates').click()
    pa.locator('.sheet input[type=date]').last.fill('2005-03-21')
    pa.get_by_role('button', name='Save').click()
    pa.locator('.cnt-line', has_text="Muffy's birthday").wait_for(timeout=5000)
    time.sleep(1.5)
    assert pb.locator('.cnt-line', has_text='birthday').count() == 0
    print('local birthday OK')
    assert not errors, errors
    print('ALL QUIZ TESTS PASSED')
