"""Two-iPhone test harness for Halfway. Pairs two fresh browser contexts through the real UI.

Usage (wrangler dev must be running on 127.0.0.1:8787):
    from harness import paired
    with paired() as (pa, pb, errors):   # pa = creator (A, "Ishir"), pb = joiner (B, "Maya")
        pa.goto(URL + '#draw'); ...
`errors` collects console errors and page errors from both pages.
"""
import contextlib, re, time
from playwright.sync_api import sync_playwright

import os
URL = os.environ.get('HW_URL', 'http://127.0.0.1:8787/')


def _ctx(p, browser, tz):
    dev = dict(p.devices['iPhone 14'])
    dev.pop('default_browser_type', None)
    return browser.new_context(**dev, timezone_id=tz, permissions=['clipboard-read', 'clipboard-write', 'microphone'])


def fill_profile(page, name, city):
    page.get_by_placeholder('Your first name').fill(name)
    page.get_by_placeholder("City you're in now").fill(city)


@contextlib.contextmanager
def paired(headless=True):
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=headless, args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        ca, cb = _ctx(p, browser, 'Asia/Dubai'), _ctx(p, browser, 'Europe/Madrid')
        pa, pb = ca.new_page(), cb.new_page()
        for tag, pg in (('A', pa), ('B', pb)):
            pg.on('console', lambda m, t=tag: m.type == 'error' and errors.append(f'{t} console: {m.text}'))
            pg.on('pageerror', lambda e, t=tag: errors.append(f'{t} pageerror: {e}'))
        pa.goto(URL)
        pa.get_by_role('button', name='Create our space').click()
        fill_profile(pa, 'Ishir', 'Dubai')
        pa.get_by_role('button', name='Create space').click()
        code_el = pa.locator('.invite-code')
        code_el.wait_for(timeout=15000)
        code = code_el.get_attribute('aria-label').strip()
        assert re.match(r'^HW-[A-Z2-7]{6}-[A-Z2-7]{7}-[A-Z2-7]{7}$', code), code
        pb.goto(URL)
        pb.get_by_role('button', name='I have a code').click()
        pb.get_by_placeholder('HW-XXXXXX-XXXXXXX-XXXXXXX').fill(code)
        pb.get_by_role('button', name='Join').click()
        pb.get_by_placeholder('Your first name').wait_for(timeout=30000)
        fill_profile(pb, 'Maya', 'Madrid')
        pb.get_by_role('button', name='Save').click()
        pa.get_by_role('button', name='They match').wait_for(timeout=20000)
        pb.get_by_role('button', name='They match').wait_for(timeout=20000)
        wa = pa.locator('.card.raised').inner_text()
        wb = pb.locator('.card.raised').inner_text()
        assert wa == wb, (wa, wb)
        pa.get_by_role('button', name='They match').click()
        pb.get_by_role('button', name='They match').click()
        pa.locator('nav.dock').wait_for()
        pb.locator('nav.dock').wait_for()
        time.sleep(1.0)
        try:
            yield pa, pb, errors
        finally:
            browser.close()


if __name__ == '__main__':
    with paired() as (pa, pb, errors):
        print('paired OK; safety words matched')
        pa.screenshot(path='/tmp/hw_a.png')
        pb.screenshot(path='/tmp/hw_b.png')
        print('errors:', errors)
