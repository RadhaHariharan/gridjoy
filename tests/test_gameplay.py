"""Gameplay: solving puzzles pays exactly what the rules say; daily, timer, pause, mistakes and streak freezes."""
from helpers import *

SOLVE = """async (o)=>{ newGame(o.level, o.daily ? {daily:true, dayKey:dayKey()} : {seed:o.seed}); openGame(); G.started=true;
  for (let i=0;i<81;i++) if(!G.values[i]) place(i, G.solution[i]); await new Promise(r=>setTimeout(r,700)); }"""

async def test_solve_pays_what_rules_say(b):
    pg, errors = await page(b, 393, 852, "loadDemo(); S.firstPlayDay=dayKey(); save()")
    before = await pg.evaluate("({coins:S.coins, xp:S.xp, done:S.completed, week:S.weekScore})")
    # an instant solve is under 50% of par, so speed is ×1.5; no mistakes ×1.2; no hints ×1.0
    expected = await pg.evaluate("Rules.coins({level:2,t:1,mistakes:0,l2:0,l3:0,autoNotes:false,capped:false,solvesAtLevelToday:S.solvesToday.day===dayKey()?(S.solvesToday.byLevel[2]||0):0,daily:false,streak:streak()}).coins")
    await pg.evaluate(SOLVE, {'level': 2, 'seed': 31, 'daily': False})
    after = await pg.evaluate("({coins:S.coins, xp:S.xp, done:S.completed, week:S.weekScore, sheet:document.getElementById('sheet').classList.contains('show')})")
    expect(after['done'] == before['done'] + 1, "solve not counted")
    expect(after['coins'] - before['coins'] == expected, f"coins +{after['coins']-before['coins']}, rules say +{expected}")
    expect(after['xp'] - before['xp'] == 50, f"perfect Medium should give 40 × 1.25 = 50 XP, got {after['xp']-before['xp']}")
    expect(after['week'] > before['week'], "no league points added")
    expect(after['sheet'], "win screen not shown")
    expect(not errors, errors)

async def test_daily_puzzle_and_streak(b):
    pg, errors = await page(b, 393, 852, "S=freshState(); S.onboarded=true; save()")
    await pg.evaluate(SOLVE, {'level': 2, 'seed': 0, 'daily': True})
    r = await pg.evaluate("({done:!!S.dailyDone[dayKey()], streak:streak(), coins:S.coins, xp:S.xp, lvl:G.level, want:dailyLevel(), base:LV[dailyLevel()].xp})")
    expect(r['done'] and r['streak'] == 1, f"daily not recorded {r}")
    expect(r['lvl'] == r['want'], f"daily should use the weekday's difficulty {r}")
    expect(r['xp'] >= 50 + 20 + r['base'], f"daily XP should include +50 daily, +20 first solve and the level's XP: {r}")
    # every weekday maps to a real difficulty
    days = await pg.evaluate("[...Array(7)].map((_,k)=>dailyLevel(dayKey(addDays(new Date(2026,11,6),k))))")
    expect(days == await pg.evaluate("ECON.daily.byWeekday"), f"weekday table {days}")
    expect(not errors, errors)

async def test_timer_runs_and_pause_freezes(b):
    pg, _ = await page(b, 393, 852)
    await pg.evaluate("newGame(2,{seed:5}); openGame(); G.started=true")
    t0 = await pg.evaluate("G.time"); await pg.wait_for_timeout(2300); t1 = await pg.evaluate("G.time")
    expect(t1 - t0 >= 2, f"timer not running ({t0} → {t1})")
    await pg.click('#g-timer-btn'); await pg.wait_for_timeout(300)
    p0 = await pg.evaluate("G.time"); await pg.wait_for_timeout(1800); p1 = await pg.evaluate("G.time")
    expect(p0 == p1, "timer kept running while paused")
    expect(await pg.evaluate("document.getElementById('pause-ov').classList.contains('show')"), "pause screen not shown")

async def test_mistake_limit_opens_second_chance(b):
    pg, _ = await page(b, 393, 852)
    await pg.evaluate("newGame(2,{seed:8}); openGame(); G.started=true; S.settings.checking='auto'; S.settings.limit=3")
    await pg.evaluate("(()=>{let k=0;for(let i=0;i<81&&k<3;i++) if(!G.values[i]){place(i,(G.solution[i]%9)+1);k++}})()"); await pg.wait_for_timeout(500)
    t = await pg.evaluate("document.getElementById('sheet').classList.contains('show') && document.getElementById('sheet-body').innerText")
    expect(t and ('chance' in t.lower() or 'mistake' in t.lower()), f"no second-chance sheet after 3 mistakes: {t!r}"[:160])

async def test_streak_freeze_is_used_automatically(b):
    setup = lambda gap, fz: f"S=freshState(); S.onboarded=true; S.freezes={fz}; for(let k={gap}+1;k<={gap}+7;k++) S.dailyDone[dayKey(addDays(new Date(),-k))]={{t:500,m:0,h:0}}; save()"
    for gap, fz, kept in ((1, 1, True), (2, 2, True), (2, 1, False), (3, 2, False)):
        pg, _ = await page(b, 393, 852, setup(gap, fz)); await pg.wait_for_timeout(300)
        r = await pg.evaluate("({streak:streak(), freezes:S.freezes})")
        expect((r['streak'] >= 7) == kept, f"missed {gap} day(s) holding {fz}: streak {r['streak']}")
        expect(r['freezes'] == (fz - gap if kept else fz), f"missed {gap} holding {fz}: freezes left {r['freezes']}")
        await pg.context.close()

async def test_every_level_needs_its_technique(b):
    pg, errors = await page(b, 1440, 900, preview='phone')
    r = await pg.evaluate("""(()=>{const out={};
      PUZZLE_BANK.forEach((list, lv) => { out['bank'+lv] = list.filter(k => { const p=[...k].map(Number); return Engine.grade(p).grade!==LV[lv].grade || Engine.countSolutions(p,2)!==1; }).length; });
      for (let lv=0; lv<LV.length; lv++) { let bad=0, slow=0;
        for (let s=1; s<=40; s++) { const seed=s*2654435761>>>0, t=performance.now(), p=Engine.generate(lv, seed); if (performance.now()-t > 50) slow++;
          const sol=p.solution, okSol=p.puzzle.every((v,i)=>!v||v===sol[i]) && Engine.countSolutions(p.puzzle,2)===1;
          if (!okSol || Engine.grade(p.puzzle).grade!==LV[lv].grade || Engine.generate(lv, seed).puzzle.join('')!==p.puzzle.join('')) bad++; }
        out['gen'+lv]=bad; out['slow'+lv]=slow; }
      return out})()""")
    expect(all(v == 0 for v in r.values()), f"graded puzzles (bank: wrong or not unique; gen: wrong grade, bad solution or not repeatable; slow: over 50 ms): {r}")
    expect(not errors, errors)

async def test_level_milestones_confirm_and_premium_freeze(b):
    pg, errors = await page(b, 1440, 900, preview='phone')
    # after Level 50: every 5 levels pay milestone coins and a frame, through the same Rules the game uses
    r = await pg.evaluate("""(()=>{ const M=ECON.milestones, x=Rules.levelRewards(M.from-1, M.from+2*M.every);
      S.owned.frames=[]; S.equip.frame=''; const c0=S.coins, g=grantLevels(M.from+M.every-1, M.from+M.every);
      return {coins:x.coins, expect:ECON.levelUpCoins*(2*M.every+1)+2*M.coins, ms:x.milestones, frame:g.frames.map(f=>f.id), equipped:S.equip.frame, paid:S.coins-c0, one:ECON.levelUpCoins+M.coins}})()""")
    expect(r['coins'] == r['expect'] and len(r['ms']) == 2 and r['frame'] == ['bronze'] and r['equipped'] == 'bronze' and r['paid'] == r['one'], f"milestones {r}")
    # spends over the limit ask first; smaller ones are one tap
    r = await pg.evaluate("""(()=>{ S.coins=5000; let n=0; spendCoins(ECON.confirmSpendOver, 'a test', ()=>n++); const small=n===1 && S.coins===5000-ECON.confirmSpendOver;
      spendCoins(ECON.confirmSpendOver+1, 'a test', ()=>n++); const asked=document.getElementById('sheet').classList.contains('show') && n===1; document.getElementById('cf-ok').click();
      return {small, asked, paid:n===2}})()""")
    expect(all(r.values()), f"confirm rule {r}")
    # Premium: one free freeze a week, only with room to hold it
    r = await pg.evaluate("""(()=>{ closeSheet(true); S.premium=true; S.freezes=0; S.premFreezeWeek=''; const a=premiumWeeklyFreeze(), b=premiumWeeklyFreeze();
      S.premFreezeWeek=''; S.freezes=ECON.freeze.max; const c=premiumWeeklyFreeze(); return {first:a, again:b, full:c}})()""")
    expect(r == {'first': True, 'again': False, 'full': False}, f"premium freeze {r}")
    expect(not errors, errors)

async def test_new_player_summary_and_unlock_sheet(b):
    pg, errors = await page(b, 393, 852, "S=freshState(); S.onboarded=true; S.xp=xpAt(3)-10; save()")
    await pg.evaluate("newGame(2,{seed:77}); openGame(); G.started=true; G.time=400; G.values=G.solution.slice(); checkComplete()")
    await pg.wait_for_timeout(900)
    r = await pg.evaluate("({simple:!!document.querySelector('.win-simple'), hidden:document.getElementById('w-detail').hidden, needs:document.querySelector('.win-needs').innerText})")
    expect(r['simple'] and r['hidden'] and 'needed' in r['needs'], f"first solves show a simple summary and the needed techniques {r}")
    await pg.click('#w-how'); expect(not await pg.evaluate("document.getElementById('w-detail').hidden"), "How it's counted opens the details")
    await pg.click('#w-home'); await pg.wait_for_timeout(900)
    t = await pg.evaluate("document.getElementById('sheet').classList.contains('show') ? document.getElementById('sheet-title').textContent : ''")
    expect(t == 'New at Level 3' and await pg.evaluate("S.pendingUnlock === null"), f"level-up unlock sheet on Home: {t!r}")
    # experienced players get the full ledger straight away
    await pg.evaluate("closeSheet(true); S.completed = ECON.intro.simpleWins + 3; save(); newGame(2,{seed:78}); openGame(); G.started=true; G.time=400; G.values=G.solution.slice(); checkComplete()")
    await pg.wait_for_timeout(900)
    expect(await pg.evaluate("!document.querySelector('.win-simple') && !document.getElementById('w-detail').hidden"), "full ledger after the first solves")
    expect(not errors, errors)

async def test_fresh_puzzles_pool_and_loader(b):
    pg, errors = await page(b, 393, 852, "S=freshState(); S.onboarded=true; S.pool={}; save()")
    # nothing ready: the loader shows, then a fresh puzzle of the right grade opens
    await pg.evaluate("S.pool={}; S.game=null; save(); startGameFlow(3)")
    expect(await pg.evaluate("!!document.getElementById('pz-loader')"), "loader shows when no puzzle is ready")
    await pg.wait_for_function("!document.getElementById('pz-loader') && document.getElementById('game').classList.contains('active')", timeout=20000)
    r = await pg.evaluate("({lvl:G.level, grade:Engine.grade(G.puzzle).grade, want:LV[3].grade, unique:Engine.countSolutions(G.puzzle,2)===1, ok:G.puzzle.every((v,i)=>!v||v===G.solution[i])})")
    expect(r['lvl'] == 3 and r['grade'] == r['want'] and r['unique'] and r['ok'], f"fresh puzzle {r}")
    # the background fills one per difficulty; the next game is instant and uses it
    await pg.wait_for_function("LV.every((_,i)=>(S.pool[i]||[]).length>=POOL.perLevel)", timeout=60000)
    r = await pg.evaluate("(()=>{ const ready=S.pool[2][0].puzzle.join(''); S.game=null; startGameFlow(2); return {instant:!document.getElementById('pz-loader'), same:G.puzzle.join('')===ready} })()")
    expect(r['instant'] and r['same'], f"next game from the pool {r}")
    # daily: made from the date, so every player gets the same puzzle
    r = await pg.evaluate("(async()=>{ const k=dayKey(), s=Engine.hashStr('gridjoy-daily-'+k); const a=await workerPuzzle(dailyLevel(k),s,true), b=await workerPuzzle(dailyLevel(k),s,false); return a.puzzle.join('')===b.puzzle.join('') })()")
    expect(r, "daily puzzle is the same from any worker")
    # cancelling the loader goes back without starting a game
    await pg.evaluate("S.pool={}; S.game=null; G=null; save(); showTab('home'); startGameFlow(4)"); await pg.wait_for_timeout(200)
    await pg.click('#pz-loader [data-act="loader-cancel"]'); await pg.wait_for_timeout(2500)
    expect(await pg.evaluate("!document.getElementById('pz-loader') && !document.getElementById('game').classList.contains('active')"), "cancel returns without opening a game")
    expect(not errors, errors)
