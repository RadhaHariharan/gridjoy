"""Visual regression: 84 screens compared pixel by pixel with tests/visual/baseline.
Run `python3 tests/run.py --update-baseline` after an intended design change to accept the new look."""
import os
from helpers import *

BASE = os.path.join(ROOT, 'tests', 'visual', 'baseline')
OUT = os.path.join(ROOT, 'tests', 'visual', 'latest')
STATES = [
  ('home', "showTab('home')"), ('daily', "showTab('daily')"), ('games', "showTab('games')"),
  ('league', "leagueTab='league';showTab('leagues')"), ('friends', "leagueTab='friends';showTab('leagues')"), ('global', "leagueTab='global';showTab('leagues')"),
  ('profile', "showTab('profile')"), ('settings', "showTab('settings')"), ('store', "showTab('store')"),
  ('game', "newGame(2,{seed:4242});openGame()"), ('hint1', "newGame(2,{seed:4242});openGame();openHint()"),
  ('hint3', "newGame(2,{seed:4242});openGame();S.freeHintUsed=false;openHint();hintNext();hintNext()"),
  ('picker', "showTab('home');pickDifficulty()"), ('pause', "newGame(2,{seed:4242});openGame();G.started=true;setPaused(true)"),
  ('killer', "newGame(2,{seed:4242,variant:'killer'});openGame()"),
  ('rush', "S.rush.intro=true;S.rush.tutorial=true;S.unlockedEarly.rush=true;openRush()"),
  ('merge', "S.merge.intro=true;S.merge.tutorial=true;S.unlockedEarly.merge=true;openMerge();startMerge(1,{seed:5})"),
  ('match', "S.match.intro=true;S.match.tutorial=true;S.unlockedEarly.match=true;openMatch();startMatch(1,{seed:5})"),
  ('block', "S.block.intro=true;S.block.tutorial=true;S.unlockedEarly.block=true;openBlock();startBlock(1,{seed:5})"),
  ('result', "showTab('home');S.leagueResult={wk:'2026-11-23',rank:2,n:30,pts:12000,from:3,to:4,outcome:'up',coins:300,bonus:500,seen:false};leagueResultSheet()"),
]
NOISE = 8  # out of 255; the same machine can render a few edge pixels 1–2 shades apart between runs
NOISE_PIXELS = 4  # a screen counts as changed only if more pixels than this move by more than NOISE (single pixels can flicker)
DEVS = [('iph', 393, 852, True), ('ipadl', 1180, 820, False)]

async def capture(b):
    os.makedirs(OUT, exist_ok=True); names = []
    for theme in ('light', 'dark'):
        for dn, w, h, mob in DEVS:
            for name, js in STATES:
                pg, _ = await page(b, w, h, f"loadDemo(); S.settings.theme='{theme}'; S.firstPlayDay=dayKey(); save()", mobile=mob, frozen=True)
                await pg.evaluate(js); await pg.wait_for_timeout(500)
                f = f'{theme}_{dn}_{name}.png'; await pg.screenshot(path=os.path.join(OUT, f)); names.append(f); await pg.context.close()
    for t in ('live', 'coins', 'leagues'):
        pg, _ = await page(b, 1440, 900, "loadDemo(); S.firstPlayDay=dayKey(); save()", mobile=False, frozen=True, preview='phone', inspector='1')
        await pg.click(f'[data-ins="{t}"]'); await pg.wait_for_timeout(300)
        f = f'desk_ins_{t}.png'; await pg.screenshot(path=os.path.join(OUT, f)); names.append(f)
        if t == 'leagues':
            await pg.click('[data-insmode="dev"]'); await pg.wait_for_timeout(300); await pg.screenshot(path=os.path.join(OUT, 'desk_dev.png')); names.append('desk_dev.png')
        await pg.context.close()
    return names

def changed(d):
    from PIL import ImageChops
    r, g, bl = d.split(); m = ImageChops.lighter(ImageChops.lighter(r, g), bl)  # largest channel difference per pixel
    return sum(1 for v in m.point(lambda v: 255 if v > NOISE else 0).getdata() if v) > NOISE_PIXELS

async def test_screens_match_baseline(b):
    from PIL import Image, ImageChops
    names = await capture(b)
    expect(os.path.isdir(BASE), "no baseline yet: run `python3 tests/run.py --update-baseline`")
    diffs = []
    for f in names:
        p = os.path.join(BASE, f)
        if not os.path.exists(p): diffs.append(f + ' (new)'); continue
        a, c = Image.open(p).convert('RGB'), Image.open(os.path.join(OUT, f)).convert('RGB')
        # ignore anti-aliasing noise: a pixel counts as changed only if a channel moves by more than NOISE
        if a.size != c.size or changed(ImageChops.difference(a, c)): diffs.append(f)
    expect(not diffs, f"{len(diffs)} screen(s) changed: {', '.join(diffs[:8])}. Compare tests/visual/latest with tests/visual/baseline.")
