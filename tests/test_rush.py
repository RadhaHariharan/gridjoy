"""Sudoku Rush (mini-game 1): valid small puzzles, unlock, first-time how to play + tutorial, the timed run, boost, rewards, layout."""
from helpers import *

async def solve_current(pg):
    for _ in range(60):
        st = await pg.evaluate("RUSH && RUSH.phase==='play' ? [RUSH.sel, RUSH.p.solution[RUSH.sel]] : null")
        if not st or st[0] < 0: return
        await pg.click(f'.rs-k[data-d="{st[1]}"]'); await pg.wait_for_timeout(30)

async def test_mini_puzzles_are_valid(b):
    pg, errors = await page(b, 393, 852)
    r = await pg.evaluate("""(()=>{ const bad=[];
      for (const n of [4,6]) for (let s=1; s<=60; s++) { const p=Mini.generate(n, s*97+n, ECON.rush.givens[n]), geo=Mini.GEO[n];
        if (Mini.count(geo,p.puzzle)!==1) bad.push(n+': not one solution'); if (!Mini.singlesSolve(geo,p.puzzle)) bad.push(n+': needs more than singles');
        for (const u of geo.units) if (new Set(u.map(i=>p.solution[i])).size!==n) bad.push(n+': bad unit');
        if (p.puzzle.some((v,i)=>v&&v!==p.solution[i])) bad.push(n+': wrong given'); }
      return bad })()""")
    expect(not r, f"mini puzzles: {r[:5]}")
    expect(not errors, errors)

async def test_unlock_and_first_time_flow(b):
    pg, errors = await page(b, 393, 852, "S=freshState(); S.onboarded=true; S.coins=2000; save()")
    await pg.evaluate("showTab('games')"); await pg.wait_for_timeout(200)
    expect(await pg.evaluate("document.querySelector('.game-card[data-id=\"rush\"]').dataset.act") == 'mini', "locked below its level")
    await pg.click('.game-card[data-id="rush"]'); await pg.wait_for_timeout(250)
    await pg.click('#unlock-early'); await pg.wait_for_timeout(250)
    await pg.click('#cf-ok'); await pg.wait_for_timeout(500)  # 1,000 coins: over the confirm limit
    expect(await pg.evaluate("S.unlockedEarly.rush && document.getElementById('rush').classList.contains('active')"), "unlocking early opens Rush")
    expect(await pg.inner_text('#sheet-title') == 'How to play Rush', "first visit shows how to play")
    for _ in range(2): await pg.click('#sheet [data-act="rush-how-step"][data-d="1"]'); await pg.wait_for_timeout(100)
    await pg.click('#sheet [data-act="rush-how-done"]'); await pg.wait_for_timeout(300)
    expect(await pg.evaluate("RUSH.phase==='tutorial' && RUSH.p.n===4"), "then an untimed practice grid")
    sol = await pg.evaluate("RUSH.p.solution")
    for _ in range(20):
        i = await pg.evaluate("RUSH && RUSH.phase==='tutorial' ? RUSH.sel : -1")
        if i < 0: break
        await pg.click(f'.rs-k[data-d="{sol[i]}"]'); await pg.wait_for_timeout(40)
    await pg.wait_for_timeout(900)
    r = await pg.evaluate("({lobby:!!document.querySelector('.rs-lobby'), tut:S.rush.tutorial, runs:S.rush.runs})")
    expect(r == {'lobby': True, 'tut': True, 'runs': 0}, f"tutorial done, back to the lobby, no run counted {r}")
    expect(not errors, errors)

async def test_run_boost_and_rewards(b):
    pg, errors = await page(b, 393, 852, "loadDemo(); S.rush={...S.rush, intro:true, tutorial:true}; S.coins=500; save()")
    await pg.evaluate("openRush()"); await pg.wait_for_timeout(200)
    await pg.click('[data-act="rush-start"]')
    await pg.wait_for_function("RUSH && RUSH.phase==='play'", timeout=5000)
    left0 = await pg.evaluate("RUSH.left")
    wrong = await pg.evaluate("(RUSH.p.solution[RUSH.sel] % 4) + 1"); await pg.click(f'.rs-k[data-d="{wrong}"]'); await pg.wait_for_timeout(80)
    r = await pg.evaluate(f"({{m:RUSH.mistakes, lost:{left0}-RUSH.left}})")
    expect(r['m'] == 1 and r['lost'] >= await pg.evaluate("ECON.rush.wrongPenalty*1000"), f"a wrong number costs time {r}")
    for _ in range(await pg.evaluate("ECON.rush.sizeUpAfter")):
        await solve_current(pg); await pg.wait_for_timeout(450)
    expect(await pg.evaluate("RUSH.p.n") == 6, "grids grow to 6×6")
    # time up → boost with coins → +30 s; second time up → results straight away
    await pg.evaluate("RUSH.left=200"); await pg.wait_for_timeout(600)
    expect(await pg.inner_text('#sheet-title') == "Time's up", "boost offered when time runs out")
    c0 = await pg.evaluate("S.coins"); await pg.click('#rb-coins'); await pg.wait_for_timeout(200)
    r = await pg.evaluate(f"({{spent:{c0}-S.coins, phase:RUSH.phase, left:Math.round(RUSH.left/1000)}})")
    expect(r['spent'] == await pg.evaluate("ECON.miniGames.boostCoins") and r['phase'] == 'play' and r['left'] > 25, f"boost {r}")
    await pg.evaluate("RUSH.left=200"); await pg.wait_for_timeout(700)
    exp = await pg.evaluate("Rules.rushRewards(RUSH)")
    r = await pg.evaluate("({title:document.getElementById('sheet-title').textContent, runs:S.rush.runs, best:S.rush.best, badge:BADGES.find(b=>b.id==='rush1').ok()})")
    expect(r['title'] == f"{exp['points']} points" and r['runs'] == 1 and r['best'] == exp['points'] and r['badge'], f"results {r} vs {exp}")
    expect(not errors, errors)

async def test_run_screen_fits_small_phones(b):
    for w, h, prev in ((375, 667, 'se'), (393, 852, 'phone')):
        pg, errors = await page(b, w, h, "loadDemo(); S.rush={...S.rush, intro:true, tutorial:true}; save()")
        await pg.evaluate("openRush(); startRun()"); await pg.wait_for_function("RUSH && RUSH.phase==='play'", timeout=5000)
        for n in (4, 6):
            if n == 6: await pg.evaluate("RUSH.solved4=3; rushPuzzle(); renderRushPlay()")
            r = await pg.evaluate("""(()=>{ const a=document.getElementById('app').getBoundingClientRect(), pad=document.querySelector('.rs-pad').getBoundingClientRect(), bd=document.getElementById('rs-board').getBoundingClientRect();
              const keys=[...document.querySelectorAll('.rs-k')].map(k=>k.getBoundingClientRect().height);
              return {padOnScreen: pad.bottom<=a.bottom+1, boardInside: bd.left>=a.left && bd.right<=a.right, keys44: Math.min(...keys)>=44} })()""")
            expect(all(r.values()), f"{w}x{h} {n}x{n}: {r}")
        expect(not errors, errors)
        await pg.context.close()

async def test_rush_league_points_are_capped(b):
    """A run adds League points capped per run, then the daily budget shared by all mini-games."""
    pg, errors = await page(b, 393, 852, "loadDemo(); S.rush={...S.rush, intro:true, tutorial:true}; S.miniLeague=null; save()")
    r = await pg.evaluate("""(()=>{ const L=ECON.rush.league, cap=Rules.rushRewards({solved4:3, solved6:20}).league, small=Rules.rushRewards({solved4:2, solved6:0}).league;
      return {cap: cap===L.perRun, small: small===2*L[4]} })()""")
    expect(all(r.values()), f"per-run cap {r}")
    per = await pg.evaluate("Rules.rushRewards({solved4:3, solved6:1}).league")
    budget = await pg.evaluate("ECON.miniLeague.dailyCap")
    # leave less than one run's worth in today's budget: the run fills it exactly, the next adds nothing
    await pg.evaluate(f"S.miniLeague={{day:dayKey(), used:{budget}-{per // 2}}}; save()")
    gains = []
    for k in range(2):
        await pg.evaluate("closeSheet(true); openRush(); startRun()"); await pg.wait_for_function("RUSH && RUSH.phase==='play'", timeout=5000)
        await pg.evaluate("RUSH.solved4=3; RUSH.solved6=1; RUSH.boostUsed=true")
        w0 = await pg.evaluate("myWeek()")
        await pg.evaluate("RUSH.left=150"); await pg.wait_for_timeout(600)
        gains.append(await pg.evaluate(f"myWeek()-{w0}"))
    expect(gains == [per // 2, 0], f"League points: {gains} (expected {per // 2} to fill today's budget, then 0)")
    expect("today's mini-game limit" in await pg.inner_text('#sheet'), "results explain the daily limit")
    expect(not errors, errors)
