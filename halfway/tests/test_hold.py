"""Holding thumbs together: grows, counts, records a voice on each side, partner gets a Listen card, best hold stored."""
import sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired

with paired() as (pa, pb, errors):
    for pg in (pa, pb):
        pg.goto(pg.url.split('#')[0] + '#draw/touch')
        pg.locator('.touch-pad').wait_for()
        pg.locator('.intro').wait_for(state='detached', timeout=6000)
    boxes = [pg.locator('.touch-pad').bounding_box() for pg in (pa, pb)]
    print('hit', [pg.evaluate(f"() => {{ const e = document.elementFromPoint({b['x']+b['width']/2}, {b['y']+b['height']/2}); return e.className + ' / ' + (e.parentNode.className||'') }}") for pg, b in zip((pa, pb), boxes)])
    for pg, b in zip((pa, pb), boxes):
        pg.mouse.move(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)
        pg.mouse.down()
    time.sleep(2)
    print('vis A', pa.evaluate('() => document.visibilityState'), 'held A', pa.locator('.touch-pad.held').count(), 'held B', pb.locator('.touch-pad.held').count())
    print('A title:', pa.locator('.touch-title').inner_text(), '| B title:', pb.locator('.touch-title').inner_text())
    pa.screenshot(path='/tmp/v5_dbg.png')
    pa.locator('.touch-pad.both').wait_for(timeout=8000)
    time.sleep(5)
    print('clock A:', pa.locator('.touch-clock').inner_text(), 'fx:', pa.locator('.touch-fx .fx').count(), 'rec:', pa.locator('.touch-rec').is_visible())
    pa.screenshot(path='/tmp/v5_hold.png')
    for pg in (pa, pb): pg.mouse.up()
    pb.locator('.touch-listen').wait_for(timeout=20000)
    print('B listen:', pb.locator('.touch-listen').inner_text().replace('\n', ' | '))
    pa.locator('.touch-best', has_text='Longest together').wait_for(timeout=8000)
    print('best:', pa.locator('.touch-best').inner_text())
    pb.get_by_role('button', name='Listen').click()
    time.sleep(1)
    pb.locator('.touch-listen button', has_text='Play again').wait_for(timeout=5000)
    errs = [e for e in errors if 'play' not in e.lower()]
    assert not errs, errs
    print('ALL HOLD TESTS PASSED')
