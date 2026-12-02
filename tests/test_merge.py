"""Number Merge (mini-game 2): merge rules, unlock, first-time how to play + tutorial, levels, undo for coins or an ad, saving, layout."""
from helpers import *

async def test_merge_rules(b):
    pg, errors = await page(b, 393, 852)
    r = await pg.evaluate("""(()=>{ const bad=[];
      const row=(st,sp)=>[0,1,2,3].map(c=>{const t=st.tiles.find(t=>t.r===0&&t.c===c&&(!sp||t.id!==sp.id)); return t?t.v:0});
      for (const [inp,out] of [[[2,2,2,2],[4,4,0,0]],[[2,2,4,4],[4,8,0,0]],[[4,0,4,8],[8,8,0,0]],[[2,4,2,4],[2,4,2,4]],[[8,8,8,0],[16,8,0,0]]]) {
        const st=Merge.start(4,1,0,inp.map((v,c)=>v?[v,0,c]:null).filter(Boolean)), res=Merge.move(st,'left',0), got=row(res.state,res.spawned);
        if (JSON.stringify(got)!==JSON.stringify(out)) bad.push(inp+' -> '+got);
        if (res.moved && res.gained!==res.merges.reduce((a,m)=>a+m.v,0)) bad.push('score');
      }
      // random games: no overlaps, deterministic per seed
      for (let s=1; s<=40; s++) { let st=Merge.start(4,s,.1); for (let k=0; k<400 && Merge.canMove(st); k++) { const r=['left','down','right','up'].map(d=>Merge.move(st,d,.1)).find(x=>x.moved); if (!r) break; st=r.state; if (new Set(st.tiles.map(t=>t.r*4+t.c)).size!==st.tiles.length) { bad.push('overlap'); break; } } }
      const a=Merge.move(Merge.start(4,9,.1),'up',.1).state, c=Merge.move(Merge.start(4,9,.1),'up',.1).state; if (JSON.stringify(a)!==JSON.stringify(c)) bad.push('not repeatable');
      return bad })()""")
    expect(not r, f"merge rules: {r}")
    expect(not errors, errors)

async def test_first_time_and_levels(b):
    pg, errors = await page(b, 393, 852, "S=freshState(); S.onboarded=true; S.xp=xpAt(6); S.coins=500; save()")
    await pg.evaluate("showTab('games')"); await pg.wait_for_timeout(200)
    expect(await pg.evaluate("document.querySelector('.game-card[data-id=\"merge\"]').dataset.act") == 'merge-open', "unlocked at Level 6")
    await pg.click('.game-card[data-id="merge"]'); await pg.wait_for_timeout(300)
    expect(await pg.inner_text('#sheet-title') == 'How to play Merge', "first visit shows how to play")
    for _ in range(2): await pg.click('#sheet [data-act="merge-how-step"][data-d="1"]'); await pg.wait_for_timeout(100)
    await pg.click('#sheet [data-act="merge-how-done"]'); await pg.wait_for_timeout(300)
    expect(await pg.evaluate("MG.tutorial && MG.st.tiles.length===4"), "then a tutorial board")
    for k in range(200):
        if not await pg.evaluate("!!(MG && MG.tutorial)"): break
        await pg.keyboard.press(['ArrowLeft', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'][k % 6]); await pg.wait_for_timeout(150)
    await pg.wait_for_timeout(500)
    r = await pg.evaluate("({tut:S.merge.tutorial, lobby:!!document.querySelector('.mg-levels'), open:document.querySelectorAll('.mg-level:not(.locked)').length})")
    expect(r == {'tut': True, 'lobby': True, 'open': 1}, f"tutorial done; only level 1 open {r}")
    # clear level 1: rewards from Rules, level 2 opens
    await pg.click('[data-act="merge-level"][data-l="0"]'); await pg.wait_for_timeout(250)
    c0, x0 = await pg.evaluate("[S.coins, S.xp]")
    await pg.evaluate("DEV_ACTIONS.merge('near')"); await pg.wait_for_timeout(150)
    await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(700)
    r = await pg.evaluate(f"({{coins:S.coins-{c0}, xp:S.xp-{x0}, rw:Rules.mergeRewards(0), unlocked:S.merge.unlocked, title:document.getElementById('sheet-title').textContent}})")
    expect(r['coins'] == r['rw']['coins'] and r['xp'] == r['rw']['xp'] and r['unlocked'] == 1 and r['title'] == 'Level 1 cleared', f"level cleared {r}")
    expect(not errors, errors)

async def test_out_of_moves_undo_and_saving(b):
    pg, errors = await page(b, 393, 852, "loadDemo(); S.merge={...S.merge, intro:true, tutorial:true}; S.unlockedEarly.merge=true; S.coins=500; save()")
    await pg.evaluate("openMerge(); startMerge(0,{seed:3})"); await pg.wait_for_timeout(200)
    for d in ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp']: await pg.keyboard.press(d); await pg.wait_for_timeout(180)
    # out of moves → the undo offer; coins pay for it and the board can move again
    await pg.evaluate("DEV_ACTIONS.merge('stuck'); MG.history=[MG.history[0]||MG.st, MG.st, MG.st].slice(0,3)"); await pg.wait_for_timeout(150)
    expect(await pg.evaluate("!Merge.canMove(MG.st)"), "Dev board is out of moves")
    await pg.evaluate("mergeStuck()"); await pg.wait_for_timeout(250)
    expect(await pg.inner_text('#sheet-title') == 'Out of moves', "out of moves offers undo")
    await pg.click('#mu-coins'); await pg.wait_for_timeout(250)
    r = await pg.evaluate("({spent:500-S.coins, used:MG.undosUsed})")
    expect(r == {'spent': await pg.evaluate("ECON.miniGames.boostCoins"), 'used': 1}, f"undo with coins {r}")
    # the ad path also undoes; after perGame undos, only "end game" is left
    for k in range(await pg.evaluate("ECON.merge.undo.perGame") - 1):
        await pg.evaluate("DEV_ACTIONS.merge('stuck'); MG.history=[MG.st]; mergeStuck()"); await pg.wait_for_timeout(250)
        await pg.click('#mu-ad'); await pg.wait_for_selector('#ad-claim', timeout=8000); await pg.click('#ad-claim'); await pg.wait_for_timeout(300)
        expect(await pg.evaluate("MG.undosUsed") == k + 2, "watching the ad undoes too")
    await pg.evaluate("DEV_ACTIONS.merge('stuck'); MG.history=[MG.st]; mergeStuck()"); await pg.wait_for_timeout(250)
    expect(await pg.evaluate("!document.getElementById('mu-ad') && !!document.getElementById('mu-end')"), "no undos left: only end the game")
    await pg.click('#mu-end'); await pg.wait_for_timeout(400)
    r = await pg.evaluate("({games:S.merge.games, saved:S.merge.game})")
    expect(r['games'] == 1 and r['saved'] is None, f"game over recorded {r}")
    # a board in progress is saved: leave, then Continue restores it
    await pg.evaluate("closeSheet(true); startMerge(0,{seed:11})"); await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(250)
    before = await pg.evaluate("JSON.stringify(MG.st.tiles)")
    await pg.click('#merge [data-act="merge-leave"]'); await pg.wait_for_timeout(200)
    await pg.click('#merge [data-act="merge-continue"]'); await pg.wait_for_timeout(250)
    expect(await pg.evaluate("JSON.stringify(MG.st.tiles)") == before, "Continue restores the saved board")
    expect(not errors, errors)

async def test_merge_screen_fits_small_phones(b):
    for w, h in ((375, 667), (393, 852)):
        pg, errors = await page(b, w, h, "loadDemo(); S.merge={...S.merge, intro:true, tutorial:true}; S.unlockedEarly.merge=true; save()")
        await pg.evaluate("openMerge(); startMerge(0,{seed:2})"); await pg.wait_for_timeout(250)
        r = await pg.evaluate("""(()=>{ const a=document.getElementById('app').getBoundingClientRect(), t=document.querySelector('.mg-tools').getBoundingClientRect(), bd=document.getElementById('mg-board').getBoundingClientRect();
          return {toolsOnScreen: t.bottom<=a.bottom+1, boardInside: bd.left>=a.left && bd.right<=a.right, buttons44: [...document.querySelectorAll('.mg-tools .btn')].every(x=>x.getBoundingClientRect().height>=44)} })()""")
        expect(all(r.values()), f"{w}x{h}: {r}")
        expect(not errors, errors)
        await pg.context.close()

async def test_replay_rewards_endless_and_label(b):
    """First clears pay in full, replays pay less; Endless opens after the last level and pays by score and biggest tile."""
    pg, errors = await page(b, 393, 852, "loadDemo(); S.merge={...S.merge, intro:true, tutorial:true, unlocked:1}; S.unlockedEarly.merge=true; save()")
    async def clear(level):
        await pg.evaluate(f"closeSheet(true); openMerge(); startMerge({level},{{seed:4}})"); await pg.wait_for_timeout(150)
        c0, x0 = await pg.evaluate("[S.coins, S.xp]")
        await pg.evaluate("DEV_ACTIONS.merge('near')"); await pg.wait_for_timeout(150)
        await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(700)
        return await pg.evaluate(f"({{coins:S.coins-{c0}, xp:S.xp-{x0}, sheet:document.getElementById('sheet').innerText}})")
    r = await clear(0)  # level 1 was already cleared: a replay
    rp = await pg.evaluate("Rules.mergeRewards(0, true)")
    expect(r['coins'] == rp['coins'] and r['xp'] == rp['xp'] and 'Replay rewards' in r['sheet'], f"replay pays less {r} vs {rp}")
    expect(rp['coins'] < await pg.evaluate("Rules.mergeRewards(0).coins"), "a replay pays fewer coins than the first clear")
    r = await clear(1)  # level 2 for the first time
    fc = await pg.evaluate("Rules.mergeRewards(1)")
    expect(r['coins'] == fc['coins'] and 'First clear rewards' in r['sheet'], f"first clear pays in full {r}")
    # Endless: locked until every level is cleared, then open; the Games card says so
    await pg.evaluate("closeSheet(true); renderMergeLobby()"); await pg.wait_for_timeout(100)
    expect(await pg.evaluate("document.querySelector('.mg-level.endless').classList.contains('locked')"), "Endless locked before all levels")
    await pg.evaluate("S.merge.unlocked=ECON.merge.targets.length; S.merge.game=null; save(); showTab('games')"); await pg.wait_for_timeout(200)
    expect('Play · Endless' in await pg.inner_text('.game-card[data-id="merge"]'), "Games card points to Endless")
    await pg.evaluate("openMerge()"); await pg.wait_for_timeout(150)
    await pg.click('.mg-level.endless'); await pg.wait_for_timeout(250)
    expect(await pg.evaluate("MG.level===MG_ENDLESS && document.querySelector('.rs-bar b').textContent==='Endless'"), "Endless board")
    # an Endless game ends: rewards by score and biggest tile
    await pg.evaluate("MG.st.score=4321; DEV_ACTIONS.merge('stuck'); MG.history=[]; MG.undosUsed=ECON.merge.undo.perGame")
    c0, x0 = await pg.evaluate("[S.coins, S.xp]"); top = await pg.evaluate("Merge.maxTile(MG.st)")
    await pg.evaluate("mergeStuck()"); await pg.wait_for_timeout(250); await pg.click('#mu-end'); await pg.wait_for_timeout(400)
    exp = await pg.evaluate(f"Rules.mergeEndlessRewards(4321, {top})")
    r = await pg.evaluate(f"({{coins:S.coins-{c0}, xp:S.xp-{x0}, best:S.merge.endlessBest, games:S.merge.endlessGames}})")
    expect(r['coins'] == exp['coins'] and r['xp'] == exp['xp'] and r['best'] == 4321 and r['games'] == 1, f"Endless rewards {r} vs {exp}")
    expect(10 <= exp['xp'] <= 30, f"XP within the PRD's 10–30 ({exp})")
    expect(not errors, errors)
