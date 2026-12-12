"""Letters: reply threads under a letter, live on both phones, with Seen receipts and reply counts."""
import sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired

with paired() as (pa, pb, errors):
    for pg in (pa, pb):
        pg.goto(pg.url.split('#')[0] + '#letters'); pg.locator('.intro').wait_for(state='detached', timeout=8000)
    pa.get_by_role('button', name='Write a letter').click()
    pa.get_by_role('button', name="you can't sleep").click()
    pa.get_by_label('Title').fill('Hi')
    pa.get_by_label('Letter', exact=True).fill('A letter body')
    pa.get_by_role('button', name='Seal letter').click()
    env_b = pb.locator('.lt-env:not(.mine)', has_text="you can't sleep"); env_b.wait_for(timeout=15000)
    env_b.click()
    pb.locator('.lt-thread').wait_for()
    pb.get_by_label('Reply').fill('Love this')
    pb.get_by_role('button', name='Reply', exact=True).click()
    pb.locator('.lt-reply.me', has_text='Love this').wait_for(timeout=5000)
    pa.locator('.lt-env.mine', has_text='1 reply').wait_for(timeout=10000)
    assert pa.locator('.lt-env.mine.unread').count() == 1
    pa.locator('.lt-env.mine').click()
    pa.locator('.lt-reply.them', has_text='Love this').wait_for(timeout=5000)
    print('views', pa.locator('.lt-view').count(), pa.locator('.lt-reply-input').count()); pa.locator('.lt-reply-input').last.fill('Back at you')
    pa.get_by_role('button', name='Reply', exact=True).click()
    pb.locator('.lt-reply.them', has_text='Back at you').wait_for(timeout=10000)
    pa.locator('.lt-reply-seen', has_text='Seen by').wait_for(timeout=10000)
    time.sleep(0.5); pb.screenshot(path='/tmp/v5_thread.png', full_page=True)
    assert not errors, errors
    print('ALL THREAD TESTS PASSED')
