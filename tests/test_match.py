"""Number Match (mini-game 3): pairing rules, solvable level boards, unlock, first-time how to play + tutorial, levels and
rewards, the Extra row for coins or an ad, League points, saving, Endless, layout."""
from helpers import *

SETUP = "loadDemo(); S.match={...S.match, intro:true, tutorial:true}; S.unlockedEarly.match=true; S.coins=500; S.miniLeague=null; save()"

async def clear_by_pairs(pg, limit=200):
    """Tap pairs the engine finds until the board (or tutorial) is done."""
    for _ in range(limit):
        p = await pg.evaluate("MT && !MT.over && !MT.busy ? Match.findPair(MT.b) : null")
        if not p: break
        await pg.click(f'#mt-board [data-i="{p[0]}"]'); await pg.click(f'#mt-board [data-i="{p[1]}"]'); await pg.wait_for_timeout(260)

async def test_match_rules(b):
    pg, errors = await page(b, 393, 852)
    r = await pg.evaluate("""(()=>{ const bad=[], ok=(b,a,c,want,why)=>{ if (Match.canPair(b,a,c)!==want) bad.push(why) };
      ok([3,3,0,0,0,0,0,0,0],0,1,true,'equal neighbours');
      ok([3,7,0,0,0,0,0,0,0],0,1,true,'sum 10');
      ok([3,4,0,0,0,0,0,0,0],0,1,false,'neither');
      ok([5,2,5,0,0,0,0,0,0],0,2,false,'blocked in a row');
      ok([5,0,5,0,0,0,0,0,0].map((v,i)=>i===1?0:v),0,2,true,'cleared cell between');
      const col=new Array(18).fill(1); col[0]=4; col[9]=6; ok(col,0,9,true,'column');
      const dg=new Array(18).fill(1); dg[0]=2; dg[10]=8; ok(dg,0,10,true,'diagonal');
      const wrap=new Array(18).fill(0); wrap[8]=9; wrap[9]=1; wrap[17]=4; ok(wrap,8,9,true,'end of a row to the start of the next');
      // pairing removes a row once it is all cleared
      const two=[1,1,0,0,0,0,0,0,0, 2,3,4,5,6,7,8,9,1]; const res=Match.pair(two,0,1); if (res.rows!==1 || res.board.length!==9) bad.push('row removed');
      // add numbers copies the remaining numbers to the end
      const add=Match.addNumbers([1,0,2,0,0,0,0,0,0]); if (JSON.stringify(add.slice(9,11))!=='[1,2]') bad.push('add '+add);
      // every level board is cleared by the simple player within its adds
      ECON.match.levels.forEach(([rows,adds],lv)=>{ for (let s=1;s<=6;s++){ const g=Match.generate(rows,adds,s*97+lv); if (!g || !Match.greedy(g.board,adds)) { bad.push('level '+(lv+1)+' seed '+s); break; } } });
      return bad })()""")
    expect(not r, f"match rules: {r}")
    # the numbers in the way are named: 2 and 8 with 4 and 6 between them in reading order
    r = await pg.evaluate("Match.blockers([0,0,0,0,0,0,2,0,4, 6,0,0,0,0,0,0,0,8],6,17)")
    expect(r == [8, 9], f"blockers {r}")
    expect(not errors, errors)

async def test_first_time_tutorial_and_level(b):
    pg, errors = await page(b, 393, 852, "S=freshState(); S.onboarded=true; S.xp=xpAt(10); S.coins=500; S.miniLeague=null; save()")
    await pg.evaluate("showTab('games')"); await pg.wait_for_timeout(200)
    expect(await pg.evaluate("document.querySelector('.game-card[data-id=\"match\"]').dataset.act") == 'match-open', "unlocked at Level 10")
    await pg.click('.game-card[data-id="match"]'); await pg.wait_for_timeout(300)
    expect(await pg.inner_text('#sheet-title') == 'How to play Match', "first visit shows how to play")
    for _ in range(2): await pg.click('#sheet [data-act="match-how-step"][data-d="1"]'); await pg.wait_for_timeout(100)
    await pg.click('#sheet [data-act="match-how-done"]'); await pg.wait_for_timeout(300)
    expect(await pg.evaluate("MT.tutorial"), "then a practice board")
    await clear_by_pairs(pg); await pg.wait_for_timeout(400)
    r = await pg.evaluate("({tut:S.match.tutorial, lobby:!!document.querySelector('.mg-levels'), open:document.querySelectorAll('.mg-level:not(.locked)').length})")
    expect(r == {'tut': True, 'lobby': True, 'open': 1}, f"tutorial done; only level 1 open {r}")
    # level 1: clearing the board pays Rules.matchRewards and League points by level
    await pg.click('[data-act="match-level"][data-l="0"]'); await pg.wait_for_timeout(250)
    c0, x0, w0 = await pg.evaluate("[S.coins, S.xp, S.weekScore]")
    await pg.evaluate("DEV_ACTIONS.match('near')"); await pg.wait_for_timeout(150)
    await pg.click('#mt-board [data-i="0"]'); await pg.click('#mt-board [data-i="1"]'); await pg.wait_for_timeout(600)
    r = await pg.evaluate(f"({{coins:S.coins-{c0}, xp:S.xp-{x0}, league:S.weekScore-{w0}, rw:Rules.matchRewards(0), lg:Rules.matchLeague(0), unlocked:S.match.unlocked, title:document.getElementById('sheet-title').textContent}})")
    expect(r['coins'] == r['rw']['coins'] and r['xp'] == r['rw']['xp'] and r['unlocked'] == 1 and r['title'] == 'Level 1 cleared', f"level cleared {r}")
    expect(r['league'] == r['lg'], f"League points by level {r}")
    # a blocked pair says which numbers are in the way and marks them; clearing them lets the pair through
    await pg.wait_for_timeout(900)  # let the badge toast from the clear pass
    await pg.evaluate("closeSheet(true); startMatch(0,{seed:3}); MT.b=[0,0,0,0,0,0,2,0,4, 6,0,0,0,0,0,0,0,8]; mtPaint()"); await pg.wait_for_timeout(100)
    await pg.click('#mt-board [data-i="17"]'); await pg.click('#mt-board [data-i="6"]'); await pg.wait_for_timeout(400)
    r = await pg.evaluate("({toast:document.getElementById('toast').textContent, way:[...document.querySelectorAll('#mt-board .mt-c.way')].map(c=>+c.dataset.i)})")
    expect('4 and 6 are in the way' in r['toast'] and r['way'] == [8, 9], f"blocked pair explained {r}")
    await pg.click('#mt-board [data-i="8"]'); await pg.click('#mt-board [data-i="9"]'); await pg.wait_for_timeout(350)
    await pg.click('#mt-board [data-i="17"]'); await pg.click('#mt-board [data-i="6"]'); await pg.wait_for_timeout(600)
    expect(await pg.inner_text('#sheet-title') == 'Level 1 cleared', "after 4 + 6, the 2 and 8 pair and the board clears")
    expect(10 <= await pg.evaluate("Rules.matchRewards(0).xp") <= 30, "XP within the PRD's 10–30")
    expect(not errors, errors)

async def test_extra_row_and_saving(b):
    pg, errors = await page(b, 393, 852, SETUP)
    await pg.evaluate("openMatch(); startMatch(0,{seed:5})"); await pg.wait_for_timeout(200)
    await pg.evaluate("DEV_ACTIONS.match('stuck')"); await pg.wait_for_timeout(700)
    expect(await pg.inner_text('#sheet-title') == 'Out of pairs', "out of pairs and adds offers an Extra row")
    n0 = await pg.evaluate("MT.b.length")
    await pg.click('#mx-coins'); await pg.wait_for_timeout(300)
    r = await pg.evaluate(f"({{spent:500-S.coins, used:MT.extras, grew:MT.b.length>{n0}}})")
    expect(r == {'spent': await pg.evaluate("ECON.miniGames.boostCoins"), 'used': 1, 'grew': True}, f"Extra row with coins {r}")
    for k in range(await pg.evaluate("ECON.match.extra.perGame") - 1):
        await pg.evaluate("closeSheet(true); DEV_ACTIONS.match('stuck')"); await pg.wait_for_timeout(700)
        await pg.click('#mx-ad'); await pg.wait_for_selector('#ad-claim', timeout=8000); await pg.click('#ad-claim'); await pg.wait_for_timeout(300)
        expect(await pg.evaluate("MT.extras") == k + 2, "watching the ad adds a row too")
    await pg.evaluate("closeSheet(true); DEV_ACTIONS.match('stuck')"); await pg.wait_for_timeout(700)
    expect(await pg.evaluate("!document.getElementById('mx-ad') && !!document.getElementById('mx-end')"), "no extra rows left: only end the game")
    await pg.click('#mx-end'); await pg.wait_for_timeout(400)
    r = await pg.evaluate("({games:S.match.games, saved:S.match.game, league:(S.miniLeague&&S.miniLeague.used)||0})")
    expect(r == {'games': 1, 'saved': None, 'league': 0}, f"an uncleared level ends with no rewards {r}")
    # a board in progress is saved: leave, then Continue restores it
    await pg.evaluate("closeSheet(true); startMatch(1,{seed:11})"); await pg.wait_for_timeout(200)
    p = await pg.evaluate("Match.findPair(MT.b)")
    await pg.click(f'#mt-board [data-i="{p[0]}"]'); await pg.click(f'#mt-board [data-i="{p[1]}"]'); await pg.wait_for_timeout(350)
    before = await pg.evaluate("JSON.stringify([MT.b, MT.score, MT.adds])")
    await pg.click('#match [data-act="match-leave"]'); await pg.wait_for_timeout(200)
    await pg.click('#match [data-act="match-continue"]'); await pg.wait_for_timeout(250)
    expect(await pg.evaluate("JSON.stringify([MT.b, MT.score, MT.adds])") == before, "Continue restores the saved board")
    expect(not errors, errors)

async def test_replay_and_endless(b):
    pg, errors = await page(b, 393, 852, SETUP.replace("tutorial:true", "tutorial:true, unlocked:1"))
    await pg.evaluate("openMatch(); startMatch(0,{seed:4})"); await pg.wait_for_timeout(150)
    c0 = await pg.evaluate("S.coins")
    await pg.evaluate("DEV_ACTIONS.match('near')"); await pg.click('#mt-board [data-i="0"]'); await pg.click('#mt-board [data-i="1"]'); await pg.wait_for_timeout(600)
    r = await pg.evaluate(f"({{coins:S.coins-{c0}, rp:Rules.matchRewards(0,true), sheet:document.getElementById('sheet').innerText}})")
    expect(r['coins'] == r['rp']['coins'] and 'Replay rewards' in r['sheet'], f"replay pays less {r}")
    await pg.evaluate("closeSheet(true); MT=null; S.match.unlocked=ECON.match.levels.length; S.match.game=null; save(); showTab('games')"); await pg.wait_for_timeout(200)
    expect('Play · Endless' in await pg.inner_text('.game-card[data-id="match"]'), "Games card points to Endless")
    await pg.evaluate("openMatch()"); await pg.click('#match .mg-level.endless'); await pg.wait_for_timeout(250)
    # clearing an Endless board refills it instead of ending the game
    await pg.evaluate("DEV_ACTIONS.match('near')"); await pg.click('#mt-board [data-i="0"]'); await pg.click('#mt-board [data-i="1"]'); await pg.wait_for_timeout(500)
    expect(await pg.evaluate("!MT.over && Match.left(MT.b) > 0"), "Endless refills a cleared board")
    await pg.evaluate("MT.score=1234; MT.extras=ECON.match.extra.perGame"); c0, x0 = await pg.evaluate("[S.coins, S.xp]")
    await pg.evaluate("DEV_ACTIONS.match('stuck')"); await pg.wait_for_timeout(700); await pg.click('#mx-end'); await pg.wait_for_timeout(400)
    r = await pg.evaluate(f"({{coins:S.coins-{c0}, xp:S.xp-{x0}, exp:Rules.matchEndlessRewards(1234), best:S.match.endlessBest}})")
    expect(r['coins'] == r['exp']['coins'] and r['xp'] == r['exp']['xp'] and r['best'] == 1234, f"Endless rewards {r}")
    expect(10 <= r['exp']['xp'] <= 30, "Endless XP within 10–30")
    expect(not errors, errors)

async def test_match_screen_fits_small_phones(b):
    for w, h in ((375, 667), (393, 852), (1024, 768)):
        pg, errors = await page(b, w, h, SETUP)
        for name, js in (("level 6", "startMatch(5,{seed:2})"), ("Endless", "S.match.unlocked=ECON.match.levels.length; startMatch(MT_ENDLESS,{seed:2})")):
            await pg.evaluate("openMatch(); " + js); await pg.wait_for_timeout(250)
            r = await pg.evaluate("""(()=>{ const a=document.getElementById('app').getBoundingClientRect(), t=document.querySelector('.mt-tools').getBoundingClientRect(), bar=document.querySelector('#match .rs-bar').getBoundingClientRect(), w=document.getElementById('mt-wrap'), bs=[...document.querySelectorAll('.mt-tools .btn')];
              return {toolsOnScreen: t.bottom<=a.bottom+1, barOnScreen: bar.top>=a.top-1, boardScrollsInside: w.scrollHeight>=w.clientHeight, buttons44: bs.every(x=>x.getBoundingClientRect().height>=44), buttonsInside: bs.every(x=>x.getBoundingClientRect().right<=a.right-8 && x.scrollWidth<=x.clientWidth+1)} })()""")
            expect(all(r.values()), f"{w}x{h} {name}: {r}")
            expect(not await pg.evaluate(OVERFLOW, '#match'), f"{w}x{h} {name}: nothing sideways")
        expect(not errors, errors)
        await pg.context.close()
