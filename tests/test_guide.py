"""Settings → How GridJoy works: every topic opens with clean text, and its numbers follow core/config.js."""
from helpers import *
import os, re

TOPICS = ['coins', 'lower', 'xp', 'league', 'hints', 'daily', 'games', 'calc', 'fair']

def bad_text(t):
    out = [b for b in ('${', 'undefined', 'NaN', '[object', 'Infinity') if b in t]
    if re.search(r'\btiers?\b', t, re.I): out.append('"tier"')
    return out

async def test_guide_opens_from_settings(b):
    for w, h in ((375, 667), (1180, 820)):
        pg, errors = await page(b, w, h, mobile=w < 700)
        await show(pg, 'settings')
        await pg.click('#tab-settings [data-act="guide-open"]'); await pg.wait_for_timeout(300)
        expect(await pg.inner_text('#sheet-title') == 'How GridJoy works', "Settings opens the guide")
        n = await pg.evaluate("document.querySelectorAll('#sheet [data-act=\"guide-topic\"]').length")
        expect(n == len(TOPICS), f"{n} topics listed")
        await pg.click(f'#sheet [data-act="guide-topic"][data-id="{TOPICS[0]}"]'); await pg.wait_for_timeout(250)
        for k, tid in enumerate(TOPICS):
            txt = await pg.inner_text('#sheet')
            expect(not bad_text(txt), f"{w}x{h} {tid}: {bad_text(txt)}")
            r = await pg.evaluate("""(()=>{ const s=document.getElementById('sheet').getBoundingClientRect(); const wide=[...document.querySelectorAll('#sheet .gd-t')].filter(t=>t.getBoundingClientRect().right>s.right+1).length; return {wide, pinned:!!document.querySelector('#sheet-head #sheet-title')} })()""")
            expect(r['wide'] == 0 and r['pinned'], f"{w}x{h} {tid}: {r}")
            if k + 1 < len(TOPICS): await pg.click('#sheet .gd-next'); await pg.wait_for_timeout(200)
        await pg.click('#sheet-head [data-act="guide-open"]'); await pg.wait_for_timeout(200)
        expect(await pg.inner_text('#sheet-title') == 'How GridJoy works', "back returns to all topics")
        expect(not errors, errors)
        await pg.context.close()

async def test_guide_follows_config(b):
    """Change config values in a copy of the build: the guide must show the new numbers, not typed ones."""
    html = open(os.path.join(ROOT, 'dist', 'gridjoy.html')).read()
    swaps = (("hints: { technique: 30, answer: 60,", "hints: { technique: 37, answer: 66,"), ("levelUpCoins: 50,", "levelUpCoins: 57,"),
             ("duel: { rematchSameSeed: 20, xpWin: 30, xpLoss: 10,", "duel: { rematchSameSeed: 20, xpWin: 33, xpLoss: 11,"), ("coinCap: 40, xp: { base: 10, per: 2, max: 30 }", "coinCap: 43, xp: { base: 10, per: 2, max: 30 }"),
             ("boardCheck: { cost: 20,", "boardCheck: { cost: 23,"), ("replay: { coinShare: .25, xp: 10 }", "replay: { coinShare: .25, xp: 12 }"),
             ("block: { targets: [150, 300, 500, 800, 1200, 1800], points: { cell: 1, unit: 18,", "block: { targets: [150, 300, 500, 800, 1200, 1777], points: { cell: 1, unit: 18,"),
             ("points: { pair: 10, row: 25, clear: 100 }", "points: { pair: 10, row: 25, clear: 111 }"))
    for a, z in swaps:
        expect(a in html, f"config.js changed shape; update this test: {a}")
        html = html.replace(a, z, 1)
    path = os.path.join(ROOT, 'tests', '.guide-mutant.html'); open(path, 'w').write(html)
    try:
        ctx = await b.new_context(viewport={'width': 1440, 'height': 900}); pg = await ctx.new_page()
        await pg.goto('file://' + path); await pg.evaluate("loadDemo(); save()"); await pg.reload(); await pg.wait_for_timeout(300)
        seen = ''
        for tid in TOPICS:
            await pg.evaluate(f"openGuideTopic('{tid}')"); await pg.wait_for_timeout(80); seen += await pg.inner_text('#sheet') + '\n'
        for want in ('37 / 66', '+57', '+33 / +11', 'up to 43 a run', '23', '12 XP', 'Block Sudoku', '1,777', 'Number Match', 'cleared board 111'):
            expect(want in seen, f"guide did not follow config: '{want}' missing")
        for stale in ('30 / 60', '+30 / +10', 'up to 40 a run'):
            expect(stale not in seen, f"old value still in the guide: {stale!r} (typed by hand?)")
        await ctx.close()
    finally:
        os.remove(path)
