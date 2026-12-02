"""Mini-game scenarios, the same checks for Number Merge, Number Match and Block Sudoku:
leaving and continuing changes nothing; the HUD shows the saved best (a "New best" mark while this game beats it);
Endless can be ended by choice and pays exactly what Rules say; below the minimum score it pays nothing; the shared
League budget caps what an Endless game adds; Rush pays no XP when nothing is solved."""
from helpers import *

GAMES = {
    # id: (open + start Endless, start level 1, state var, score expr, set score, leave, continue, end action, rewards expr, league expr)
    'merge': dict(endless="openMerge(); startMerge(MG_ENDLESS,{seed:3})", level="openMerge(); startMerge(0,{seed:3})", var='MG',
                  score='MG.st.score', set='MG.st.score={v}; renderMergePlay()', hud='#mg-score',
                  rw='Rules.mergeEndlessRewards({v}, Merge.maxTile(MG.st))', lg='Rules.mergeLeague(MG_ENDLESS,{v})'),
    'match': dict(endless="openMatch(); startMatch(MT_ENDLESS,{seed:3})", level="openMatch(); startMatch(0,{seed:3})", var='MT',
                  score='MT.score', set='MT.score={v}; renderMatchPlay()', hud='#mt-score',
                  rw='Rules.matchEndlessRewards({v})', lg='Rules.matchLeague(MT_ENDLESS,{v})'),
    'block': dict(endless="openBlock(); startBlock(BK_ENDLESS,{seed:3})", level="openBlock(); startBlock(0,{seed:3})", var='BK',
                  score='BK.score', set='BK.score={v}; renderBlockPlay()', hud='#bk-score',
                  rw='Rules.blockEndlessRewards({v})', lg='Rules.blockLeague({v})'),
}
# the six kit games (screens/minikit.js) share one set of actions (mk-end, mk-leave…); their leave/continue checks are in test_kit
for _id in ['nono', 'coin', 'kakuro', 'path', 'tap', 'sum']:
    GAMES[_id] = dict(endless=f"mkOpen('{_id}'); mkStart('{_id}', MK_ENDLESS, {{seed:3}})", level=f"mkOpen('{_id}'); mkStart('{_id}', 0, {{seed:3}})", var='MK',
                      score='MK.score', set='MK.score={v}; mkPaint()', hud='#mk-score', act='mk', kit=True,
                      rw=f"Rules.miniEndlessRewards('{_id}',{{v}})", lg=f"Rules.miniLeague('{_id}',MK_ENDLESS,{{v}})")
SETUP = ("loadDemo(); S.coins=500; S.miniLeague=null; for (const k of ['merge','match','block','nono','coin','kakuro','path','tap','sum']) { const n=(ECON[k].targets||ECON[k].levels).length; "
         "S[k]={...S[k], intro:true, tutorial:true, unlocked:n, endlessBest:300, bestScore:300, game:null}; S.unlockedEarly[k]=true } save()")
A = lambda g: GAMES[g].get('act', g)  # the action prefix: merge-end, match-end… or mk-end for kit games
SNAP = "JSON.stringify({coins:S.coins, xp:S.xp, week:S.weekScore, league:S.miniLeague, st:{...S['%s'], game:null}})"

async def test_leave_and_continue_change_nothing(b):
    pg, errors = await page(b, 393, 852, SETUP)
    for g, d in GAMES.items():
        if d.get('kit'): continue
        for mode in ('endless', 'level'):
            await pg.evaluate(d[mode]); await pg.wait_for_timeout(150)
            await pg.evaluate(d['set'].format(v=450)); await pg.wait_for_timeout(100)
            before = await pg.evaluate(SNAP % g)
            await pg.click(f'#{g} [data-act="{g}-leave"]'); await pg.wait_for_timeout(200)
            expect(await pg.evaluate(SNAP % g) == before, f"{g} {mode}: leaving changed saved stats")
            lobby = await pg.inner_text(f'#{g}')
            expect('450' in lobby and 'Continue' in lobby, f"{g} {mode}: the lobby shows the game in progress")
            expect('Best score' in lobby and await pg.evaluate(f"S['{g}'].bestScore") == 300, f"{g} {mode}: best score unchanged in the lobby")
            await pg.click(f'#{g} [data-act="{g}-continue"]'); await pg.wait_for_timeout(250)
            expect(await pg.evaluate(d['score']) == 450, f"{g} {mode}: Continue restores the score")
            expect(await pg.evaluate(SNAP % g) == before, f"{g} {mode}: continuing changed saved stats")
            # the HUD shows the saved best, and marks this game's score as a new best
            r = await pg.evaluate(f"""(()=>{{ const sc=document.querySelector('{d['hud']}').parentElement, tiles=[...document.querySelectorAll('#{g} .rs-sc')].map(t=>t.innerText.replace(/\\s+/g,' '));
                return {{nb: sc.classList.contains('nb'), tiles}} }})()""")
            expect(r['nb'] == (mode == 'endless' or g == 'merge'), f"{g} {mode}: 450 beats the best of 300, so the score is marked where a best is shown {r}")
            if mode == 'endless' or g == 'merge':
                expect(any(t.lower().startswith('best 300') for t in r['tiles']), f"{g} {mode}: the Best tile shows the saved 300, not this game {r}")
            await pg.evaluate(f"{d['var']}=null; S['{g}'].game=null; save()")
    expect(not errors, errors)

async def test_endless_end_game_pays_rules(b):
    pg, errors = await page(b, 393, 852, SETUP)
    for g, d in GAMES.items():
        await pg.evaluate(d['endless']); await pg.wait_for_timeout(150)
        expect(await pg.evaluate(f"!document.querySelector('#{g} [data-act=\"{A(g)}-restart\"]') && !!document.querySelector('#{g} [data-act=\"{A(g)}-end\"]')"), f"{g}: Endless has End game instead of Restart")
        score = 2400
        await pg.evaluate("S.miniLeague=null; save()")  # each game starts with today's full League budget
        await pg.evaluate(d['set'].format(v=score)); await pg.wait_for_timeout(100)
        rw = await pg.evaluate(d['rw'].format(v=score)); lg = await pg.evaluate(d['lg'].format(v=score))
        c0, x0, w0, games0 = await pg.evaluate(f"[S.coins, S.xp, S.weekScore, S['{g}'].games]")
        await pg.click(f'#{g} [data-act="{A(g)}-end"]'); await pg.wait_for_timeout(250)
        body = await pg.inner_text('#sheet')
        expect(f"+{rw['coins']} coin" in body and f"+{rw['xp']} XP" in body, f"{g}: the confirm shows what ending pays {body!r} {rw}")
        await pg.click('#cf-ok'); await pg.wait_for_timeout(400)
        r = await pg.evaluate(f"({{coins:S.coins-{c0}, xp:S.xp-{x0}, week:S.weekScore-{w0}, games:S['{g}'].games-{games0}, best:S['{g}'].endlessBest, saved:S['{g}'].game, title:document.getElementById('sheet-title').textContent}})")
        # a level-up on the way also pays level coins; this account has XP room, so compare exactly
        expect(r['coins'] == rw['coins'] and r['xp'] == rw['xp'] and r['week'] == lg and r['games'] == 1, f"{g}: rewards {r} vs {rw} + {lg} League")
        expect(r['best'] == score and r['saved'] is None and str(score)[:1] in r['title'], f"{g}: best saved, game closed, results shown {r}")
        await pg.evaluate(f"closeSheet(true); {d['var']}=null")
    expect(not errors, errors)

async def test_endless_below_minimum_pays_nothing(b):
    pg, errors = await page(b, 393, 852, SETUP)
    for g, d in GAMES.items():
        mn = await pg.evaluate(f"ECON.{g}.endless.minScore")
        expect(await pg.evaluate(d['rw'].format(v=mn - 1).replace('Merge.maxTile(MG.st)', '2048')) == {'coins': 0, 'xp': 0}, f"{g}: nothing below {mn}")
        expect(await pg.evaluate(d['rw'].format(v=mn).replace('Merge.maxTile(MG.st)', '2')) != {'coins': 0, 'xp': 0}, f"{g}: pays from {mn}")
        await pg.evaluate(d['endless']); await pg.wait_for_timeout(150)
        await pg.evaluate(d['set'].format(v=0)); c0, x0 = await pg.evaluate("[S.coins, S.xp]")
        await pg.click(f'#{g} [data-act="{A(g)}-end"]'); await pg.wait_for_timeout(250)
        expect('earns nothing' in await pg.inner_text('#sheet'), f"{g}: the confirm says ending at 0 earns nothing")
        await pg.click('#cf-ok'); await pg.wait_for_timeout(400)
        r = await pg.evaluate(f"({{coins:S.coins-{c0}, xp:S.xp-{x0}, sheet:document.getElementById('sheet').innerText}})")
        expect(r['coins'] == 0 and r['xp'] == 0 and f"from {mn:,} points" in r['sheet'], f"{g}: no free XP for ending at once {r}")
        # "Keep playing" leaves the game running
        await pg.evaluate(f"closeSheet(true); {d['endless']}"); await pg.wait_for_timeout(150)
        await pg.click(f'#{g} [data-act="{A(g)}-end"]'); await pg.wait_for_timeout(200)
        await pg.click('#sheet [data-act="close-sheet"]'); await pg.wait_for_timeout(250)
        expect(await pg.evaluate(f"!!{d['var']} && !{d['var']}.over"), f"{g}: Keep playing keeps the game")
        await pg.evaluate(f"{d['var']}=null")
    expect(await pg.evaluate("Rules.rushRewards({}).xp") == 0 and await pg.evaluate("Rules.rushRewards({solved4:1}).xp") == await pg.evaluate("ECON.rush.xp.base + ECON.rush.xp.per"), "Rush: no XP for a run with nothing solved")
    expect(not errors, errors)

async def test_endless_league_within_daily_budget(b):
    pg, errors = await page(b, 393, 852, SETUP)
    for g, d in GAMES.items():
        await pg.evaluate(f"S.miniLeague={{day:dayKey(), used:ECON.miniLeague.dailyCap-40}}; save(); {d['endless']}"); await pg.wait_for_timeout(150)
        await pg.evaluate(d['set'].format(v=5000)); w0 = await pg.evaluate("S.weekScore")
        await pg.click(f'#{g} [data-act="{A(g)}-end"]'); await pg.wait_for_timeout(200); await pg.click('#cf-ok'); await pg.wait_for_timeout(400)
        r = await pg.evaluate(f"({{week:S.weekScore-{w0}, used:S.miniLeague.used, cap:ECON.miniLeague.dailyCap, sheet:document.getElementById('sheet').innerText}})")
        expect(r['week'] == 40 and r['used'] == r['cap'], f"{g}: only what is left of today's budget {r}")
        await pg.evaluate(f"closeSheet(true); {d['var']}=null")
    expect(not errors, errors)
