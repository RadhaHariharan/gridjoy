"""Text people read: no broken templates, no NaN/undefined, no "tier", and every number in it follows core/config.js."""
from helpers import *

BAD = ['${', 'undefined', 'NaN', '[object', 'Infinity', 'null coins', 'TODO']
INS_TABS = ['live', 'coins', 'score', 'xp', 'hints', 'daily', 'leagues', 'store']

def problems(text):
    out = [b for b in BAD if b in text]
    import re
    if re.search(r'\btiers?\b', text, re.I): out.append('"tier" (say League or group)')
    return out

async def test_rendered_text_is_clean(b):
    for setup, label in (("loadDemo(); save()", 'sample data'), ("localStorage.clear(); S = freshState(); S.onboarded = true; save()", 'fresh start')):
        pg, errors = await page(b, 1440, 900, setup, mobile=False, preview='phone', inspector='1')
        for t in TABS + ['level']:
            await show(pg, t) if t != 'level' else await pg.evaluate("showTab('level')")
            bad = problems(await pg.inner_text('#app'))
            expect(not bad, f"{label} · {t}: {bad}")
        for mode in ('explain', 'dev', 'tod'):
            await pg.click(f'[data-insmode="{mode}"]'); await pg.wait_for_timeout(100)
            tabs = INS_TABS if mode == 'explain' else [None]
            for t in tabs:
                if t: await pg.click(f'[data-ins="{t}"]'); await pg.wait_for_timeout(80)
                bad = problems(await pg.inner_text('#inspector'))
                expect(not bad, f"{label} · inspector {mode} {t or ''}: {bad}")
        # sheets people open often
        for js in ("ACTIONS['buy-freeze']()", "ACTIONS['shield']()", "newGame(2,{seed:3}); openGame(); G.started=true; openHint()"):
            await pg.evaluate(f"try{{ {js} }}catch(e){{}}"); await pg.wait_for_timeout(250)
            bad = problems(await pg.inner_text('#app'))
            expect(not bad, f"{label} · after {js}: {bad}")
            await pg.evaluate("try{ closeSheet(true); closeHint && closeHint(); }catch(e){}")
        expect(not errors, f"{label}: {errors[:3]}")
        await pg.context.close()

async def test_text_follows_config(b):
    """Change config values in the built page: the logic and the text people read must both follow."""
    import re, os
    html = open(os.path.join(ROOT, 'dist', 'gridjoy.html')).read()
    for a, z in (("freeze: { cost: 150,", "freeze: { cost: 175,"), ("shield: { cost: 200 }", "shield: { cost: 230 }"), ("premiumPerDay: 10,", "premiumPerDay: 12,"),
                 ("daily: { coins: 30, xp: 50,", "daily: { coins: 35, xp: 55,"), ("promote: 5, demote: 5", "promote: 4, demote: 4")):
        expect(a in html, f"config.js changed shape; update this test: {a}")
        html = html.replace(a, z, 1)
    path = os.path.join(ROOT, 'tests', '.config-mutant.html'); open(path, 'w').write(html)
    try:
        ctx = await b.new_context(viewport={'width': 1440, 'height': 900}); pg = await ctx.new_page()
        await pg.goto('file://' + path); await pg.evaluate("loadDemo(); save(); localStorage.setItem('gridjoy.preview','phone'); localStorage.setItem('gridjoy.inspector','1')"); await pg.reload(); await pg.wait_for_timeout(300)
        seen = ''
        for t in ['daily', 'store', 'leagues:league']:
            await show(pg, t); seen += await pg.inner_text('#app')
        for t in INS_TABS:
            await pg.click(f'[data-ins="{t}"]'); await pg.wait_for_timeout(60); seen += await pg.inner_text('#inspector')
        for want in ('175', '230', '12 free hints', '+35', '+55', 'Top 4', 'bottom 4'):
            expect(want in seen, f"text did not follow config: '{want}' missing")
        for stale in ('150 coins', '200 coins', '10 free hints', 'Top 5', 'bottom 5'):
            expect(stale not in seen, f"old value still shown: '{stale}' (typed by hand somewhere?)")
        await ctx.close()
    finally:
        os.remove(path)
