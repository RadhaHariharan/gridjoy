"""Block Sudoku (mini-game 8): placement and clearing rules, unlock, first-time how to play + tutorial, drag and tap play,
levels and rewards, the rotate or swap rescue for coins or an ad, League points, saving, layout."""
from helpers import *

SETUP = "loadDemo(); S.block={...S.block, intro:true, tutorial:true}; S.unlockedEarly.block=true; S.coins=500; S.miniLeague=null; save()"

async def test_block_rules(b):
    pg, errors = await page(b, 393, 852)
    r = await pg.evaluate("""(()=>{ const bad=[], P=ECON.block.points, e=new Array(81).fill(0);
      // a full row clears; score = cells + unit
      const row=e.slice(); for (let c=0;c<6;c++) row[c]=1;
      let x=Block.place(row,[[0,0],[0,1],[0,2]],0,6,2,P); if (x.units!==1||x.gained!==3+P.unit||x.board.some(v=>v)) bad.push('row '+JSON.stringify(x));
      // a row and a column at once: combo bonus, the shared cell cleared once
      const rc=e.slice(); for (let c=1;c<9;c++) rc[c]=1; for (let r=1;r<9;r++) rc[r*9]=1;
      x=Block.place(rc,[[0,0]],0,0,2,P); if (x.units!==2||x.gained!==1+2*P.unit+P.combo||x.cleared.length!==17) bad.push('combo '+x.units+' '+x.gained);
      // a 3×3 box clears
      const bx=e.slice(); [0,1,2,9,10,11,18,19].forEach(i=>bx[i]=1); x=Block.place(bx,[[0,0]],2,2,3,P); if (x.units!==1) bad.push('box');
      // fitting: off the board or onto a filled cell does not fit
      if (Block.fitsAt(e,[[0,0],[0,1]],0,8) || Block.fitsAt(row,[[0,0]],0,0) || !Block.fitsAt(e,[[0,0]],8,8)) bad.push('fits');
      // rotation: 4 turns return the piece; an L turns into another L
      const L=[[0,0],[1,0],[2,0],[2,1]]; let t=L; for (let k=0;k<4;k++) t=Block.rotate(t); if (JSON.stringify(t)!==JSON.stringify(Block.norm(L))) bad.push('rotate');
      if (JSON.stringify(Block.rotate([[0,0],[0,1],[0,2]]))!==JSON.stringify([[0,0],[1,0],[2,0]])) bad.push('bar');
      // trays are repeatable per seed; a "fit" tray only holds pieces that fit
      if (JSON.stringify(Block.tray(7))!==JSON.stringify(Block.tray(7))) bad.push('seed');
      const chk=e.map((_,i)=>(Math.floor(i/9)+i%9)%2?1:0); if (!Block.tray(3,chk,true).every(p=>Block.fitsAnywhere(chk,p.cells))) bad.push('fit tray');
      if (!Block.stuck(chk,[{cells:[[0,0],[0,1]]}]) || Block.rotationHelps(chk,[{cells:[[0,0],[0,1]]}])) bad.push('stuck');
      const gap=e.map(()=>1); gap[0]=gap[9]=0; if (!Block.stuck(gap,[{cells:[[0,0],[0,1]]}]) || !Block.rotationHelps(gap,[{cells:[[0,0],[0,1]]}])) bad.push('rotation helps');
      return bad })()""")
    expect(not r, f"block rules: {r}")
    # the level targets can be reached: a simple bot reaches level 1 most of the time
    r = await pg.evaluate("""(()=>{ let hit=0; for (let s=1;s<=30;s++){ let b=new Array(81).fill(0), tray=Block.tray(s), sc=0, n=0;
        for (let m=0;m<300;m++){ let best=null; tray.forEach((p,k)=>{ if(!p) return; for(let r=0;r<9;r++) for(let c=0;c<9;c++) if(Block.fitsAt(b,p.cells,r,c)){ const x=Block.place(b,p.cells,r,c,1,ECON.block.points); const v=x.gained*10-r-c; if(!best||v>best.v) best={v,k,x}; } });
          if(!best) break; b=best.x.board; sc+=best.x.gained; tray[best.k]=null; if(tray.every(t=>!t)){ n++; tray=Block.tray(s+n*7919); } }
        if (sc>=ECON.block.targets[0]) hit++; } return hit })()""")
    expect(r >= 20, f"level 1 is reachable by a simple player ({r} of 30)")
    expect(not errors, errors)

async def test_first_time_tutorial_and_level(b):
    pg, errors = await page(b, 393, 852, "S=freshState(); S.onboarded=true; S.xp=xpAt(8); S.coins=500; save()")
    await pg.evaluate("showTab('games')"); await pg.wait_for_timeout(200)
    expect(await pg.evaluate("document.querySelector('.game-card[data-id=\"block\"]').dataset.act") == 'block-open', "unlocked at Level 8")
    await pg.click('.game-card[data-id="block"]'); await pg.wait_for_timeout(300)
    expect(await pg.inner_text('#sheet-title') == 'How to play Block', "first visit shows how to play")
    for _ in range(2): await pg.click('#sheet [data-act="block-how-step"][data-d="1"]'); await pg.wait_for_timeout(100)
    await pg.click('#sheet [data-act="block-how-done"]'); await pg.wait_for_timeout(300)
    expect(await pg.evaluate("BK.tutorial"), "then a practice board")
    # drag the 3-cell bar into the bottom row gap (row 8, columns 3–5)
    slot = await pg.locator('#bk-tray .bk-slot[data-k="0"]').bounding_box()
    cell = await pg.locator('#bk-board .bk-c[data-i="76"]').bounding_box()
    await pg.mouse.move(slot['x'] + slot['width'] / 2, slot['y'] + slot['height'] / 2); await pg.mouse.down()
    await pg.mouse.move(cell['x'] + cell['width'] / 2, cell['y'] + cell['height'] / 2, steps=12)
    expect(await pg.evaluate("document.querySelectorAll('#bk-board .pv-ok').length") == 3, "the drop preview shows where it lands")
    await pg.mouse.up(); await pg.wait_for_timeout(600)
    r = await pg.evaluate("({tut:S.block.tutorial, lobby:!!document.querySelector('.mg-levels'), open:document.querySelectorAll('.mg-level:not(.locked)').length})")
    expect(r == {'tut': True, 'lobby': True, 'open': 1}, f"tutorial done; only level 1 open {r}")
    # level 1: tap a piece, then a cell; reaching the target pays Rules.blockRewards
    await pg.click('[data-act="block-level"][data-l="0"]'); await pg.wait_for_timeout(250)
    c0, x0 = await pg.evaluate("[S.coins, S.xp]")
    await pg.evaluate("DEV_ACTIONS.block('near')"); await pg.wait_for_timeout(150)
    await pg.click('#bk-tray .bk-slot[data-k="0"]'); await pg.wait_for_timeout(100)
    expect(await pg.evaluate("BK.sel") == 0, "a tap selects the piece")
    await pg.click('#bk-board .bk-c[data-i="75"]'); await pg.wait_for_timeout(900)
    r = await pg.evaluate(f"({{coins:S.coins-{c0}, xp:S.xp-{x0}, rw:Rules.blockRewards(0), unlocked:S.block.unlocked, title:document.getElementById('sheet-title').textContent}})")
    expect(r['coins'] == r['rw']['coins'] and r['xp'] == r['rw']['xp'] and r['unlocked'] == 1 and r['title'] == 'Level 1 cleared', f"level cleared {r}")
    expect(10 <= r['rw']['xp'] <= 30, "XP within the PRD's 10–30")
    expect(not errors, errors)

async def test_rescue_league_and_saving(b):
    pg, errors = await page(b, 393, 852, SETUP)
    await pg.evaluate("openBlock(); startBlock(0,{seed:5})"); await pg.wait_for_timeout(200)
    await pg.evaluate("DEV_ACTIONS.block('stuck')"); await pg.wait_for_timeout(500)
    expect(await pg.inner_text('#sheet-title') == 'No piece fits', "no piece fits offers a rescue")
    expect(await pg.evaluate("!document.getElementById('br-rot-ad')"), "rotation is not offered when it would not help")
    await pg.click('#br-swap-c'); await pg.wait_for_timeout(300)
    r = await pg.evaluate("({spent:500-S.coins, used:BK.rescues, fits:!Block.stuck(BK.b,BK.tray)})")
    expect(r == {'spent': await pg.evaluate("ECON.miniGames.boostCoins"), 'used': 1, 'fits': True}, f"swap with coins {r}")
    # rotation: offered when a turned piece fits; the ad path works
    await pg.evaluate("BK.b=BK.b.map(()=>3); BK.b[0]=BK.b[9]=0; BK.tray=[{cells:[[0,0],[0,1]],colour:1},null,null]; renderBlockPlay(); bkStuck()"); await pg.wait_for_timeout(250)
    await pg.click('#br-rot-ad'); await pg.wait_for_selector('#ad-claim', timeout=8000); await pg.click('#ad-claim'); await pg.wait_for_timeout(300)
    expect(await pg.evaluate("BK.rotating && BK.rescues===2 && !!document.querySelector('.bk-rot')"), "rotate with an ad: ↻ buttons appear")
    await pg.click('.bk-rot'); await pg.wait_for_timeout(100)
    expect(await pg.evaluate("JSON.stringify(BK.tray[0].cells)") == '[[0,0],[1,0]]', "the piece turns")
    s0 = await pg.evaluate("BK.score")
    await pg.click('#bk-tray .bk-slot[data-k="0"]'); await pg.click('#bk-board .bk-c[data-i="0"]'); await pg.wait_for_timeout(500)
    expect(await pg.evaluate(f"BK.score>{s0} && BK.b.every(v=>!v) && !BK.rotating"), "the turned piece fills the gap and the full board clears")
    hidden = await pg.evaluate("[...document.querySelectorAll('#bk-board .bk-c')].filter(c=>c.classList.contains('clear')||getComputedStyle(c).opacity<.5).length")
    expect(hidden == 0, f"cleared cells show again as empty cells ({hidden} still hidden)")
    # out of rescues: only end the game; League points by score, within the shared budget
    await pg.evaluate("closeSheet(true); BK.rescues=ECON.block.rescue.perGame; BK.score=777; DEV_ACTIONS.block('stuck')"); await pg.wait_for_timeout(500)
    expect(await pg.evaluate("!document.getElementById('br-swap-ad') && !!document.getElementById('br-end')"), "no rescues left: only end the game")
    w0 = await pg.evaluate("S.weekScore")
    await pg.click('#br-end'); await pg.wait_for_timeout(400)
    r = await pg.evaluate(f"({{gain:S.weekScore-{w0}, exp:Rules.blockLeague(777), used:S.miniLeague.used, games:S.block.games, saved:S.block.game, sheet:document.getElementById('sheet').innerText}})")
    expect(r['gain'] == r['exp'] == r['used'] and r['games'] == 1 and r['saved'] is None and 'League' in r['sheet'], f"game over and League points {r}")
    # a board in progress is saved: leave, then Continue restores it
    await pg.evaluate("closeSheet(true); startBlock(0,{seed:11})"); await pg.wait_for_timeout(150)
    await pg.click('#bk-tray .bk-slot[data-k="0"]'); await pg.click('#bk-board .bk-c[data-i="40"]'); await pg.wait_for_timeout(400)
    before = await pg.evaluate("JSON.stringify([BK.b, BK.tray, BK.score])")
    await pg.click('#block [data-act="block-leave"]'); await pg.wait_for_timeout(200)
    expect('Continue' in await pg.inner_text('#block .mg-continue'), "the lobby offers Continue")
    await pg.click('#block [data-act="block-continue"]'); await pg.wait_for_timeout(250)
    expect(await pg.evaluate("JSON.stringify([BK.b, BK.tray, BK.score])") == before, "Continue restores the saved board")
    expect(not errors, errors)

async def test_replay_and_endless(b):
    pg, errors = await page(b, 393, 852, SETUP.replace("tutorial:true", "tutorial:true, unlocked:1"))
    await pg.evaluate("openBlock(); startBlock(0,{seed:4})"); await pg.wait_for_timeout(150)
    c0 = await pg.evaluate("S.coins")
    await pg.evaluate("DEV_ACTIONS.block('near')"); await pg.click('#bk-tray .bk-slot[data-k="0"]'); await pg.click('#bk-board .bk-c[data-i="75"]'); await pg.wait_for_timeout(900)
    r = await pg.evaluate(f"({{coins:S.coins-{c0}, rp:Rules.blockRewards(0,true), sheet:document.getElementById('sheet').innerText}})")
    expect(r['coins'] == r['rp']['coins'] and 'Replay rewards' in r['sheet'], f"replay pays less {r}")
    # keep playing after a clear: the game goes on
    await pg.click('#bc-keep'); await pg.wait_for_timeout(200)
    expect(await pg.evaluate("!!BK && !BK.over && BK.cleared"), "keep playing continues the board")
    # Endless opens after the last level; ends with rewards by score
    await pg.evaluate("BK=null; S.block.unlocked=ECON.block.targets.length; S.block.game=null; save(); showTab('games')"); await pg.wait_for_timeout(200)
    expect('Play · Endless' in await pg.inner_text('.game-card[data-id="block"]'), "Games card points to Endless")
    await pg.evaluate("openBlock()"); await pg.click('#block .mg-level.endless'); await pg.wait_for_timeout(250)
    await pg.evaluate("BK.score=2345; BK.rescues=ECON.block.rescue.perGame"); c0, x0 = await pg.evaluate("[S.coins, S.xp]")
    await pg.evaluate("DEV_ACTIONS.block('stuck')"); await pg.wait_for_timeout(500); await pg.click('#br-end'); await pg.wait_for_timeout(400)
    r = await pg.evaluate(f"({{coins:S.coins-{c0}, xp:S.xp-{x0}, exp:Rules.blockEndlessRewards(2345), best:S.block.endlessBest}})")
    expect(r['coins'] == r['exp']['coins'] and r['xp'] == r['exp']['xp'] and r['best'] == 2345, f"Endless rewards {r}")
    expect(10 <= r['exp']['xp'] <= 30, "Endless XP within 10–30")
    expect(not errors, errors)

async def test_block_screen_fits_small_phones(b):
    for w, h in ((375, 667), (393, 852), (1024, 768)):
        pg, errors = await page(b, w, h, SETUP)
        await pg.evaluate("openBlock(); startBlock(0,{seed:2})"); await pg.wait_for_timeout(250)
        r = await pg.evaluate("""(()=>{ const a=document.getElementById('app').getBoundingClientRect(), t=document.getElementById('bk-tray').getBoundingClientRect(), bd=document.getElementById('bk-board').getBoundingClientRect(), x=document.querySelector('.bk-tools .btn').getBoundingClientRect();
          return {trayOnScreen: t.bottom<=a.bottom+1, toolsOnScreen: x.bottom<=a.bottom+1, boardInside: bd.left>=a.left && bd.right<=a.right, boardBig: bd.width>=260, cells: document.querySelectorAll('#bk-board .bk-c').length===81} })()""")
        expect(all(r.values()), f"{w}x{h}: {r}")
        expect(not await pg.evaluate(OVERFLOW, '#block'), f"{w}x{h}: nothing sideways")
        await pg.evaluate("renderBlockLobby()"); await pg.wait_for_timeout(100)
        expect(not await pg.evaluate(OVERFLOW, '#block'), f"{w}x{h}: lobby fits")
        expect(not errors, errors)
        await pg.context.close()
