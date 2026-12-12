"""Plans calendar syncs with both local times; a shared photo becomes the Us hero background."""
import sys, time, io
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired, URL
from PIL import Image

with paired() as (pa, pb, errors):
    pa.get_by_role('button', name='Add one').click()
    pa.locator('.plans').wait_for()
    pa.get_by_role('button', name='Add a plan').click()
    pa.locator('.sheet .chip', has_text='Date').click()
    pa.get_by_placeholder('What').fill('Movie night')
    pa.locator('.sheet input[type=datetime-local]').fill('2027-01-09T21:00')
    pa.get_by_role('button', name='Save').click()
    pa.locator('.plan-title', has_text='Movie night').wait_for(timeout=8000)
    pb.locator('.plan-mini-t', has_text='Movie night').wait_for(timeout=10000)
    line = pb.locator('.plan-mini .meta').first.inner_text()
    print('B sees plan:', line)
    assert 'Guppy' in line
    # photo -> hero background on both
    buf = io.BytesIO(); Image.new('RGB', (1200, 900), (180, 90, 120)).save(buf, 'JPEG'); open('/tmp/hero.jpg', 'wb').write(buf.getvalue())
    pa.locator('nav.dock button[data-id=photos]').click(); time.sleep(1)
    pa.locator('input[type=file]:not([capture])').set_input_files('/tmp/hero.jpg')
    pa.get_by_role('button', name='Send').click(); time.sleep(3)
    pa.locator('nav.dock button[data-id=us]').click()
    pa.locator('.us-hero.has-photo').wait_for(timeout=10000)
    pb.locator('nav.dock button[data-id=photos]').click(); time.sleep(2); pb.locator('nav.dock button[data-id=us]').click()
    pb.locator('.us-hero.has-photo').wait_for(timeout=15000)
    print('hero photo OK on both')
    time.sleep(1); pb.screenshot(path='/tmp/v4_us_b.png')
    pb.locator('nav.dock button[data-id=us]').click()
    assert not errors, errors
    print('ALL PLANS TESTS PASSED')
