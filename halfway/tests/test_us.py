import sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired, URL

with paired() as (pa, pb, errors):
    pa.goto(URL + '#us'); pb.goto(URL + '#us')
    pa.locator('.clock.them .nm').wait_for()
    time.sleep(1.5)
    assert pa.locator('.clock.them .nm').inner_text() == 'Maya', pa.locator('.clock.them .nm').inner_text()
    assert pb.locator('.clock.them .nm').inner_text() == 'Ishir'
    pb.locator('.us-head .pill', has_text='is here').wait_for(timeout=8000)
    # heartbeat: hold 1.2 s
    box = pa.locator('.heart-btn').bounding_box()
    pa.mouse.move(box['x'] + 60, box['y'] + 60); pa.mouse.down(); time.sleep(1.2); pa.mouse.up()
    pb.wait_for_selector('.toast:has-text("Ishir is thinking of you")', timeout=8000)
    print('heartbeat OK:', pb.locator('.toast').inner_text())
    # mood
    pb.get_by_role('button', name='Set mine').click()
    pb.get_by_role('button', name='missing you').click()
    pa.locator('.mood-line .muted', has_text='missing you').first.wait_for(timeout=8000)
    print('mood OK')
    # sticky note
    pa.get_by_role('button', name='Leave one for Maya').click()
    pa.locator('.sheet textarea').fill('Call me when you land')
    pa.get_by_role('button', name='Pin it').click()
    pb.wait_for_selector('.note-text:has-text("Call me when you land")', timeout=8000)
    print('note OK')
    # meet-up countdown
    pa.locator('.card button:has-text("Add")').first.click()
    pa.locator('.sheet input[type=date]').first.fill('2027-01-10')
    pa.get_by_placeholder('Where (optional)').fill('Dubai')
    pa.get_by_role('button', name='Save').click()
    pb.wait_for_selector('.count-num', timeout=8000)
    pb.locator('.cap', has_text='in Dubai').first.wait_for(timeout=8000)
    print('countdown OK:', pb.locator('.count-num').first.inner_text(), 'days')
    # goodnight streak
    pa.get_by_role('button', name='Goodnight', exact=True).click(); pb.get_by_role('button', name='Goodnight', exact=True).click()
    pa.locator('.streak .count-num', has_text='1').wait_for(timeout=8000)
    print('streak OK')
    # durable: B reloads and still sees everything
    pb.reload(); pb.locator('.note-text').wait_for(timeout=8000)
    time.sleep(1)
    pa.screenshot(path='/tmp/us_a.png', full_page=True); pb.screenshot(path='/tmp/us_b.png', full_page=True)
    pa.locator('.icon-btn[aria-label=Settings]').click(); time.sleep(0.5); pa.screenshot(path='/tmp/us_settings.png')
    assert not errors, errors
    print('ALL US TESTS PASSED, errors:', errors)
