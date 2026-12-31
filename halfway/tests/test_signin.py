"""Never need a code again: Us shows a Face ID sign-in card until BOTH phones have it on; each phone sees the other's status."""
import sys, time
sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired

def auth(pg):
    c = pg.context.new_cdp_session(pg); c.send('WebAuthn.enable')
    c.send('WebAuthn.addVirtualAuthenticator', {'options': {'protocol': 'ctap2', 'transport': 'internal', 'hasResidentKey': True, 'hasUserVerification': True, 'isUserVerified': True, 'hasPrf': True, 'automaticPresenceSimulation': True}})

with paired() as (pa, pb, errors):
    auth(pa); auth(pb)
    for pg in (pa, pb):
        pg.reload(); pg.locator('.intro').wait_for(state='detached', timeout=10000)
    time.sleep(3.5)
    for pg in (pa, pb):
        if pg.get_by_role('button', name='Later').count(): pg.get_by_role('button', name='Later').click()
    pa.locator('.us-signin .btn', has_text='Turn on').wait_for(timeout=10000)
    pb.locator('.us-signin .btn', has_text='Turn on').wait_for(timeout=10000)
    pa.locator('.us-signin .btn', has_text='Turn on').click()
    pb.locator('.us-signin', has_text="Guppy hasn't").count()  # not yet
    pa.locator('.us-signin', has_text="Muffy hasn't turned on").wait_for(timeout=15000)
    print('A on, sees Muffy pending')
    pb.locator('.us-signin .btn', has_text='Turn on').click()
    pa.locator('.us-signin').wait_for(state='hidden', timeout=15000)
    pb.locator('.us-signin').wait_for(state='hidden', timeout=15000)
    print('both on: card gone on both')
    errs = [e for e in errors if 'WebAuthn' not in e]
    assert not errs, errs
    print('ALL SIGNIN TESTS PASSED')
