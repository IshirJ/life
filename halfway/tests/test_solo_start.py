"""Creator uses the app before the partner joins, then pairs from the Us tab invite card."""
import sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import _ctx, fill_profile, URL
from playwright.sync_api import sync_playwright

errors = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pa = _ctx(p, b, 'Asia/Dubai').new_page(); pb = _ctx(p, b, 'Europe/Madrid').new_page()
    for t, pg in (('A', pa), ('B', pb)):
        pg.on('console', lambda m, t=t: m.type == 'error' and errors.append(f'{t}: {m.text}'))
        pg.on('pageerror', lambda e, t=t: errors.append(f'{t}: {e}'))
    pa.goto(URL); pa.get_by_role('button', name='Create our space').click()
    fill_profile(pa, 'Ishir', 'Dubai'); pa.get_by_role('button', name='Create space').click()
    pa.locator('.invite-code').wait_for()
    pa.screenshot(path='/tmp/solo_invite.png')
    pa.get_by_role('button', name='Start using Halfway').click()
    pa.locator('nav.dock').wait_for()
    pa.locator('.us-invite .invite-code').wait_for(timeout=8000)
    code = pa.locator('.us-invite .invite-code').get_attribute('aria-label')
    print('solo: dock + invite card shown, code', code)
    # use the app alone: pin a note and send a heartbeat before she exists
    pa.get_by_role('button', name='Leave one').click()
    pa.locator('.sheet textarea').fill('Made this before you joined')
    pa.get_by_role('button', name='Pin it').click()
    pa.screenshot(path='/tmp/solo_us.png', full_page=True)
    time.sleep(1)
    # she joins later
    pb.goto(URL); pb.get_by_role('button', name='I have a code').click()
    pb.get_by_placeholder('HW-XXXXXX-XXXXXXX-XXXXXXX').fill(code)
    pb.get_by_role('button', name='Join').click()
    pb.get_by_placeholder('Your first name').wait_for(timeout=30000)
    fill_profile(pb, 'Maya', 'Madrid'); pb.get_by_role('button', name='Save').click()
    pa.get_by_role('button', name='They match').wait_for(timeout=20000)
    pb.get_by_role('button', name='They match').wait_for(timeout=20000)
    assert pa.locator('.card.raised').inner_text() == pb.locator('.card.raised').inner_text()
    pa.get_by_role('button', name='They match').click(); pb.get_by_role('button', name='They match').click()
    pb.locator('.note-text', has_text='Made this before you joined').wait_for(timeout=10000)
    pa.locator('.us-name', has_text='Muffy').wait_for(timeout=10000)
    assert pa.locator('.us-invite', has_text='Invite your person').is_hidden()
    print('paired from Us tab; pre-pairing note reached her; invite card gone')
    pb.screenshot(path='/tmp/solo_b.png')
    assert not errors, errors
    print('ALL SOLO-START TESTS PASSED')
    b.close()
