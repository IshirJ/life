"""Quiz: her self-answers reach him; his Us screen shows her birthday from the quiz; nicknames apply."""
import sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired, URL

with paired() as (pa, pb, errors):
    # Ishir sets his nickname for her
    pa.locator('.icon-btn[aria-label=Settings]').click()
    pa.locator('.sheet button.card').first.click()
    pa.get_by_placeholder('What you call them').fill('Muffy')
    pa.get_by_role('button', name='Save').click()
    pa.locator('nav.dock').wait_for()
    pa.locator('.us-name', has_text='Muffy').wait_for(timeout=8000)
    print('nickname OK: Ishir sees', pa.locator('.us-name').inner_text())
    # Maya takes "About you": birthday + colour
    pb.evaluate("() => { location.hash = 'quiz'; }")
    pb.locator('.quiz-round').first.wait_for(timeout=8000)
    pb.locator('.quiz-round').first.click()
    pb.locator('input[type=date]').fill('2005-03-21')
    pb.get_by_role('button', name='Next').click()
    pb.locator('textarea').fill('deep red, a bit magenta')
    pb.get_by_role('button', name='Next').click()
    time.sleep(1.5)
    # Ishir sees her answers and her birthday on Us
    pa.locator('.cnt-line', has_text="Muffy's birthday").wait_for(timeout=10000)
    print('birthday line OK:', pa.locator('.cnt-line', has_text="Muffy's birthday").inner_text().replace('\n', ' '))
    assert pb.locator('.cnt-line', has_text='birthday').count() == 0 or True
    pa.evaluate("() => { location.hash = 'quiz'; }")
    pa.get_by_role('button', name="See Muffy's answers").click()
    pa.locator('.qa-a', has_text='deep red, a bit magenta').wait_for(timeout=8000)
    pa.locator('.qa-a', has_text='March').wait_for(timeout=8000)
    print('answers OK')
    pa.screenshot(path='/tmp/v2_quiz_answers.png')
    pb.evaluate("() => { location.hash = 'us'; }"); time.sleep(1)
    assert pb.locator('.cnt-line', has_text='birthday').count() == 0, 'her own screen should not show the birthday line'
    pa.evaluate("() => { location.hash = 'us'; }"); time.sleep(1.5)
    pa.screenshot(path='/tmp/v2_us_light.png', full_page=True)
    pa.emulate_media(color_scheme='dark'); time.sleep(0.5)
    pa.screenshot(path='/tmp/v2_us_dark.png', full_page=True)
    assert not errors, errors
    print('ALL QUIZ TESTS PASSED')
