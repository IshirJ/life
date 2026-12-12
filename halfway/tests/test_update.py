"""A new deploy (new version.json) reloads the open app once when it comes back to the foreground."""
import sys, time, json, pathlib
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import _ctx, fill_profile, URL
from playwright.sync_api import sync_playwright
V = pathlib.Path('/home/claude/life/halfway/app/version.json')
orig = V.read_text()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = _ctx(p, b, 'Asia/Dubai').new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL); pg.get_by_role('button', name='Create our space').click()
        fill_profile(pg, 'Ishir', 'Dubai'); pg.get_by_role('button', name='Create space').click()
        pg.get_by_role('button', name='Start using Halfway').click(); pg.locator('nav.dock').wait_for()
        pg.evaluate("() => { window.__marker = 1; }")
        time.sleep(6)
        pg.evaluate("() => window.dispatchEvent(new Event('focus'))"); time.sleep(2)
        assert pg.evaluate("() => window.__marker") == 1, 'reloaded without a new version'
        V.write_text(json.dumps({'v': 'new-build'})); time.sleep(4)  # wrangler picks up the asset
        time.sleep(6)
        pg.evaluate("() => window.dispatchEvent(new Event('focus'))")
        pg.wait_for_load_state('load'); time.sleep(3)
        assert pg.evaluate("() => window.__marker") is None, 'did not reload on new version'
        pg.locator('nav.dock').wait_for(timeout=10000)
        assert not errs, errs
        print('UPDATE TEST PASSED: no reload without change, one reload on new version, app back in shell')
        b.close()
finally:
    V.write_text(orig)
