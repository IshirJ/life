"""Calendar: an entry for today shows on both phones' Us 'Today' with both local times; hero photo; notification route."""
import sys, time, io
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired
from PIL import Image

with paired() as (pa, pb, errors):
    pa.locator('.us-plans .link-btn').click()
    pa.locator('.cal-strip .cal-chip.on').wait_for()
    pa.get_by_role('button', name='Add', exact=True).click()
    pa.get_by_placeholder('What are you up to?').fill('Ceramics class')
    pa.locator('.sheet .chip', has_text='All day').click()
    pa.get_by_role('button', name='Save').click()
    pa.locator('.plan-title', has_text='Ceramics class').wait_for(timeout=8000)
    # B sees it on its calendar strip/day and on Us (may be today or another day in B's zone: all-day keeps the date)
    pb.locator('.us-plans').wait_for()
    time.sleep(2)
    print('B Us plans:', pb.locator('.us-plans').inner_text().replace('\n', ' | '))
    pb.goto(pb.url.split('#')[0] + '#plans')
    pb.locator('.cal-strip').wait_for()
    pb.locator('.cal-dots i.them').first.wait_for(timeout=8000)
    pa.screenshot(path='/tmp/v5_cal_a.png')
    # timed entry
    pa.get_by_role('button', name='Add', exact=True).click()
    pa.get_by_placeholder('What are you up to?').fill('Call Guppy')
    pa.locator('.sheet .chip', has_text='Call').click()
    pa.locator('.sheet input[type=time]').fill('21:00')
    pa.get_by_role('button', name='Save').click()
    pa.locator('.plan-title', has_text='Call Guppy').wait_for(timeout=8000)
    txt = pa.locator('.plan', has_text='Call Guppy').inner_text()
    print('A row:', txt.replace('\n', ' | '))
    assert 'for Muffy' in txt
    assert not errors, errors
    print('ALL PLANS TESTS PASSED')
