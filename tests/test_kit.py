"""The six mini-games on the kit (screens/minikit.js): Nonogram, Coin Drop Merge, Kakuro, Number Path, Tap in Order, Hidden Sum.
Engines (every puzzle has an answer, and exactly one where the game needs it), unlock levels, the first visit (how to play
→ a tutorial played with real taps and drags → lobby), real input on a level (mistakes cost lives, free refusals cost
nothing), level rewards and replays equal Rules, the hook for coins and for an ad, a loss and its rescue, an uncleared
level pays nothing, leave and Continue change nothing, Endless puzzles one after another, layout on iPhone SE and iPad,
and the player guide, rewards calculator and Dev mode for each game."""
from helpers import *

IDS = ['nono', 'coin', 'kakuro', 'path', 'tap', 'sum']
SETUP = ("loadDemo(); S.coins=1000; S.miniLeague=null; for (const id of MK_IDS) { S.unlockedEarly[id]=true; "
         "S[id]={...S[id], intro:true, tutorial:true} } save()")
SNAP = "JSON.stringify({coins:S.coins, xp:S.xp, week:S.weekScore, league:S.miniLeague, st:{...S['%s'], game:null}})"

async def test_kit_engines(b):
    pg, errors = await page(b, 393, 852)
    r = await pg.evaluate("""(()=>{ const bad=[];
      // Number Path: one answer, 1 and n² shown, the line steps to a neighbour each time
      for (const n of [4,5,6]) for (let s=1;s<=6;s++) { const p=Path.generate(n,.3,s*13+n), c=Path.count(n,p.clue,2,2000000);
        if (c.found!==1||!c.complete) bad.push(`path ${n}/${s} has ${c.found} answers`);
        if (p.clue[p.sol[0]]!==1||p.clue[p.sol[n*n-1]]!==n*n) bad.push('path ends not shown');
        if (new Set(p.sol).size!==n*n||p.sol.some((c2,k)=>k&&Math.abs(Math.floor(c2/n)-Math.floor(p.sol[k-1]/n))+Math.abs(c2%n-p.sol[k-1]%n)!==1)) bad.push('path line'); }
      // Kakuro: runs of 2+, no repeats, sums right, exactly one answer with the given cells
      for (const n of [4,5,6,7]) for (let s=1;s<=4;s++) { const p=Kakuro.generate(n,s*7+n), fixed={}; p.given.forEach((v,i)=>{ if(v) fixed[i]=p.sol[i]; });
        const c=Kakuro.solve(p.N,p.cells,fixed,2,3000000); if (c.found!==1||!c.complete) bad.push(`kakuro ${n}/${s} has ${c.found}`);
        for (const run of Kakuro.runs(p.N,p.cells)) { const d=run.cells.map(i=>p.sol[i]); if (run.cells.length<2||new Set(d).size!==d.length||d.reduce((a,v)=>a+v,0)!==run.sum) bad.push('kakuro run'); } }
      // Nonogram: line logic alone solves every picture; clues match the picture
      for (const n of [5,8,10]) for (let s=1;s<=3;s++) { const p=Nono.generate(n,s*5+n); if (!Nono.solvable(p.sol,n)) bad.push(`nono ${n}/${s}`); if (JSON.stringify(Nono.clues(p.sol,n))!==JSON.stringify({rows:p.rows,cols:p.cols})) bad.push('nono clues'); }
      // Hidden Sum: groups connected, 2+ cells, add up to the target; split() finds a full split; a bad group is caught
      for (const [n,T] of ECON.sum.levels) for (let s=1;s<=4;s++) { const p=Sum.generate(n,T,s*3+n+T), by={}; p.group.forEach((g,i)=>(by[g]=by[g]||[]).push(i));
        for (const g of Object.values(by)) if (g.length<2||!Sum.connected(n,g)||g.reduce((a,i)=>a+p.vals[i],0)!==T) bad.push('sum group');
        const sp=Sum.split(n,T,p.vals,new Array(n*n).fill(0)); if (!sp||sp.flat().length!==n*n) bad.push('sum split'); }
      if (Sum.split(2,5,[1,4,4,1],[0,0,0,0])===null) bad.push('sum 2x2'); if (Sum.split(2,5,[1,2,3,4],[0,0,0,0])!==null) bad.push('sum diagonal must not count');
      // Coin Drop: equal coins that touch merge and chain
      const C={...ECON.coin}, st=Coin.start(C,1); st.jar=st.jar.map(()=>[]); st.jar[0]=[{id:1,v:4}]; st.jar[1]=[{id:2,v:2}]; st.next=2; st.after=2; st.nid=100;
      const r1=Coin.drop(C,st,1); if (!r1||r1.state.jar[0].length!==0||JSON.stringify(r1.state.jar[1].map(k=>k.v))!=='[8]'||r1.gained!==12) bad.push('coin chain '+JSON.stringify(r1&&r1.state.jar.slice(0,2)));
      if (r1 && r1.merges.length!==2) bad.push('coin merges '+r1.merges.length);
      // Tap in Order: a shuffle of 1…n²
      const t=Tap.layout(5,9); if (t.slice().sort((a,b)=>a-b).join()!==[...Array(25)].map((_,k)=>k+1).join()) bad.push('tap');
      return bad; })()""")
    expect(r == [], r)
    expect(not errors, errors)

async def test_kit_unlock_and_first_visit(b):
    pg, errors = await page(b, 393, 852, "loadDemo(); S.xp=xpAt(14); save()")
    lv = await pg.evaluate("Object.fromEntries(MK_IDS.map(id=>[id, mkInfo(id).lvl]))")
    expect(lv == {'nono': 15, 'coin': 20, 'kakuro': 25, 'path': 30, 'tap': 35, 'sum': 40}, lv)
    for g in IDS:
        expect(not await pg.evaluate(f"mkUnlocked('{g}')"), f"{g}: locked below Level {lv[g]}")
        await pg.evaluate(f"S.xp=xpAt({lv[g]}); save()")
        expect(await pg.evaluate(f"mkUnlocked('{g}')"), f"{g}: open at Level {lv[g]}")
    await show(pg, 'games')
    games = await pg.inner_text('#main')
    expect(all(n in games for n in ['Nonogram', 'Coin Drop Merge', 'Kakuro', 'Number Path', 'Tap in Order', 'Hidden Sum']), "Games tab lists all six")
    for g in IDS:
        c0, x0 = await pg.evaluate("[S.coins, S.xp]")
        await pg.evaluate(f"closeSheet(true); ACTIONS['{g}-open']()"); await pg.wait_for_timeout(300)
        expect(await pg.evaluate("document.getElementById('sheet').classList.contains('open') || !!document.querySelector('.sheet.open')") or 'How to play' in await pg.inner_text('#sheet'), f"{g}: first visit opens how to play")
        for _ in range(2):
            await pg.click('#sheet [data-act="mk-how-step"][data-d="1"]'); await pg.wait_for_timeout(120)
        await pg.click('#sheet [data-act="mk-how-done"]'); await pg.wait_for_timeout(300)
        r = await pg.evaluate("({tut: MK && MK.tutorial, coach: !!document.querySelector('.rs-coach'), hook: !!document.getElementById('mk-hook')})")
        expect(r['tut'] and r['coach'] and not r['hook'], f"{g}: then the tutorial board, with a coach line and no hook {r}")
    expect(not errors, errors)

async def _drag(pg, sel, cells):
    """drag the mouse across board cells (by data-i) with pointer events"""
    pts = []
    for i in cells:
        bb = await pg.locator(f'{sel} [data-i="{i}"]').bounding_box(); pts.append((bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2))
    await pg.mouse.move(*pts[0]); await pg.mouse.down()
    for p in pts[1:]:
        await pg.mouse.move(*p, steps=4)
    await pg.mouse.up(); await pg.wait_for_timeout(200)

async def test_kit_tutorials_with_real_input(b):
    pg, errors = await page(b, 393, 852, SETUP.replace("tutorial:true", "tutorial:false"))
    for g in IDS:
        c0, x0, w0 = await pg.evaluate("[S.coins, S.xp, S.weekScore]")
        await pg.evaluate(f"mkOpen('{g}'); mkStart('{g}', 0, {{tutorial:true}})"); await pg.wait_for_timeout(250)
        if g == 'tap':
            for v in range(1, 10):
                await pg.click(f'#tap-board [data-v="{v}"]'); await pg.wait_for_timeout(40)
        elif g == 'coin':
            await pg.click('#cn-jar [data-c="2"]')
        elif g == 'nono':
            sol = await pg.evaluate("MK.st.sol")
            for i, v in enumerate(sol):
                if v: await pg.click(f'#nn-board [data-i="{i}"]'); await pg.wait_for_timeout(20)
        elif g == 'path':
            await _drag(pg, '#ph-board', await pg.evaluate("MK.st.sol"))
        elif g == 'kakuro':
            for i in [4, 5, 7, 8]:
                await pg.click(f'#kk-board [data-i="{i}"]'); d = await pg.evaluate(f"MK.st.sol[{i}]")
                await pg.click(f'.kk-pad [data-d="{d}"]'); await pg.wait_for_timeout(40)
        elif g == 'sum':
            for row in ([0, 1, 2], [3, 4, 5], [6, 7, 8]):
                await _drag(pg, '#sm-board', row)
        await pg.wait_for_timeout(400)
        r = await pg.evaluate(f"({{done:S['{g}'].tutorial, mk:MK, coins:S.coins-{c0}, xp:S.xp-{x0}, week:S.weekScore-{w0}, lobby:!!document.querySelector('#{g} .mg-levels')}})")
        expect(r['done'] and r['mk'] is None and r['lobby'], f"{g}: the tutorial, played by hand, ends in the lobby {r}")
        expect(r['coins'] == 0 and r['xp'] == 0 and r['week'] == 0, f"{g}: the tutorial pays nothing {r}")
    expect(not errors, errors)

async def test_kit_mistakes_and_free_refusals(b):
    pg, errors = await page(b, 393, 852, SETUP)
    # Nonogram: filling an empty cell costs a life and the cell is corrected (marked empty)
    await pg.evaluate("mkOpen('nono'); mkStart('nono', 0, {seed:5})"); await pg.wait_for_timeout(200)
    i = await pg.evaluate("MK.st.sol.findIndex(v=>!v)")
    await pg.click(f'#nn-board [data-i="{i}"]'); await pg.wait_for_timeout(200)
    r = await pg.evaluate(f"({{lives:MK.lives, cell:MK.st.cells[{i}], m:MK.mistakes}})")
    expect(r == {'lives': 2, 'cell': 2, 'm': 1}, f"nono: wrong fill {r}")
    # Kakuro: a digit already in the run is refused for free; another wrong digit costs a life and is not placed
    await pg.evaluate("mkOpen('kakuro'); mkStart('kakuro', 0, {seed:5})"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("""(()=>{ const st=MK.st; for (const i of kkOpen(st)) { for (const run of kkRunsOf(st,i)) { const other=run.cells.find(j=>j!==i && st.vals[j]); if (other!==undefined) return {i, dup:st.vals[other]}; } } return null })()""")
    if r is None:  # no shown number shares a run: place one right number first
        await pg.evaluate("(()=>{ const st=MK.st, i=kkOpen(st)[0]; st.sel=i; kkEnter(st.sol[i]); })()")
        r = await pg.evaluate("""(()=>{ const st=MK.st; for (const i of kkOpen(st)) for (const run of kkRunsOf(st,i)) { const o=run.cells.find(j=>j!==i && st.vals[j]); if (o!==undefined) return {i, dup:st.vals[o]}; } return null })()""")
    await pg.click(f'#kk-board [data-i="{r["i"]}"]'); await pg.click(f'.kk-pad [data-d="{r["dup"]}"]'); await pg.wait_for_timeout(150)
    r2 = await pg.evaluate(f"({{lives:MK.lives, v:MK.st.vals[{r['i']}]}})")
    expect(r2 == {'lives': 3, 'v': 0}, f"kakuro: a repeat in the run is refused for free {r2}")
    wrong = await pg.evaluate(f"(()=>{{ const st=MK.st, i={r['i']}, used=new Set(kkRunsOf(st,i).flatMap(x=>x.cells.map(j=>st.vals[j]))); return [1,2,3,4,5,6,7,8,9].find(d=>d!==st.sol[i]&&!used.has(d)) }})()")
    await pg.click(f'.kk-pad [data-d="{wrong}"]'); await pg.wait_for_timeout(150)
    r2 = await pg.evaluate(f"({{lives:MK.lives, v:MK.st.vals[{r['i']}]}})")
    expect(r2 == {'lives': 2, 'v': 0}, f"kakuro: a wrong digit costs a life and is not placed {r2}")
    # Number Path: a step onto a shown number that doesn't fit is refused, with the reason, at no cost
    await pg.evaluate("mkOpen('path'); mkStart('path', 0, {seed:5})"); await pg.wait_for_timeout(200)
    bad = await pg.evaluate("""(()=>{ const st=MK.st, n=st.n, end=st.path[0]; return Path.nbrs(n)[end].find(j=>st.clue[j] && st.clue[j]!==2) ?? null })()""")
    if bad is not None:
        await _drag(pg, '#ph-board', [await pg.evaluate("MK.st.path[0]"), bad])
        r = await pg.evaluate("({len:MK.st.path.length, m:MK.mistakes, toast:document.getElementById('toast').innerText})")
        expect(r['len'] == 1 and r['m'] == 0 and "can't go there" in r['toast'], f"path: refused step {r}")
    # dragging back undoes, and the line finishes the puzzle
    sol = await pg.evaluate("MK.st.sol")
    await _drag(pg, '#ph-board', sol[:4] + [sol[2]])
    expect(await pg.evaluate("MK.st.path.length") == 3, "path: dragging back along the line undoes a step")
    # the hook undoes a wrong part of the line first, then draws the next steps of the answer
    r = await pg.evaluate("""(()=>{ const st=MK.st, n=st.n, end=st.path[st.path.length-1]; const j=Path.nbrs(n)[end].find(c=>!st.path.includes(c) && c!==st.sol[st.path.length] && !st.clue[c]);
      if (j===undefined) return null; st.path.push(j); const before=st.path.length; MK_GAMES.path.hook(MK); return {ok: st.path.every((c,k)=>c===st.sol[k]), len: st.path.length, want: before-1+ECON.path.hook.steps, toast: document.getElementById('toast').innerText} })()""")
    if r: expect(r['ok'] and r['len'] == r['want'] and 'Undid 1 wrong step' in r['toast'], f"path: the hook fixes the line first {r}")
    # Hidden Sum: over the target is refused for free; a group that leaves no way to finish costs a life
    await pg.evaluate("mkOpen('sum'); mkStart('sum', 0, {tutorial:false}); MK.st={n:2,target:5,vals:[1,4,4,1],taken:[-1,-1,-1,-1],groups:0,sel:[]}; mkPlay()"); await pg.wait_for_timeout(150)
    await _drag(pg, '#sm-board', [1, 3, 2])  # 4 + 1 = 5 is a good group (cells 1 and 3); then 2 starts a new pick
    r = await pg.evaluate("({taken:MK.st.taken, lives:MK.lives})")
    expect(r['taken'][1] == 0 and r['taken'][3] == 0 and r['lives'] == 3, f"sum: a right group is taken {r}")
    await pg.evaluate("MK.st={n:3,target:5,vals:[4,1,4, 1,3,1, 4,1,4],taken:new Array(9).fill(-1),groups:0,sel:[]}; mkPlay()"); await pg.wait_for_timeout(150)
    await _drag(pg, '#sm-board', [4, 3, 0])  # 3 + 1 + 4 = 8: over 5 after the third cell, refused for free
    r = await pg.evaluate("({sel:MK.st.sel, lives:MK.lives, taken:MK.st.taken.filter(v=>v>=0).length})")
    expect(r['lives'] == 3 and r['taken'] == 0, f"sum: over the target costs nothing {r}")
    await pg.evaluate("MK.st.sel=[]; mkPaint()")
    await _drag(pg, '#sm-board', [0, 1])  # 4 + 1 = 5, but the centre 3 can then never make 5 with what is left
    r = await pg.evaluate("({lives:MK.lives, taken:MK.st.taken.filter(v=>v>=0).length})")
    expect(r == {'lives': 2, 'taken': 0}, f"sum: a group that leaves no way to finish costs a life {r}")
    # Tap in Order: a wrong tap adds the penalty to the clock
    await pg.evaluate("mkOpen('tap'); mkStart('tap', 0, {seed:5})"); await pg.wait_for_timeout(150)
    ms0 = await pg.evaluate("MK.ms"); await pg.click('#tap-board [data-v="2"]'); await pg.wait_for_timeout(80)
    r = await pg.evaluate(f"({{added:MK.ms-{ms0}, m:MK.mistakes, next:MK.st.next}})")
    expect(r['m'] == 1 and r['next'] == 1 and r['added'] >= 1000 * await pg.evaluate("ECON.tap.penalty"), f"tap: wrong tap {r}")
    # Coin Drop: a full column refuses the coin at no cost
    await pg.evaluate("mkOpen('coin'); mkStart('coin', 0, {seed:5}); MK.st.jar[0]=[...Array(MK.st.rows)].map((_,r)=>({id:700+r, v:r%2?8:16})); mkPaint()")
    j0 = await pg.evaluate("JSON.stringify(MK.st.jar)"); await pg.click('#cn-jar [data-c="0"]'); await pg.wait_for_timeout(100)
    expect(await pg.evaluate("JSON.stringify(MK.st.jar)") == j0, "coin: a full column takes no coin")
    await pg.evaluate("MK=null")
    expect(not errors, errors)

async def test_kit_level_rewards_and_replay(b):
    pg, errors = await page(b, 393, 852, SETUP)
    for g in IDS:
        for k, replay in ((0, False), (0, True), (1, False)):
            rw = await pg.evaluate(f"Rules.miniRewards('{g}', {k}, {str(replay).lower()})"); lg = await pg.evaluate(f"Math.min(Rules.miniLeague('{g}', {k}), miniLeagueLeft())")
            c0, x0, w0, L0, st0 = await pg.evaluate(f"[S.coins, S.xp, S.weekScore, levelInfo().level, {{...S['{g}']}}]")
            await pg.evaluate(f"closeSheet(true); mkOpen('{g}'); mkStart('{g}', {k}, {{seed:{11 + k}}}); MK_GAMES['{g}'].solve(MK)"); await pg.wait_for_timeout(500)
            L1 = await pg.evaluate("levelInfo().level"); lvc = await pg.evaluate(f"Rules.levelRewards({L0}, {L1}).coins")
            r = await pg.evaluate(f"({{coins:S.coins-{c0}, xp:S.xp-{x0}, week:S.weekScore-{w0}, st:S['{g}'], title:document.getElementById('sheet-title').textContent, body:document.getElementById('sheet').innerText}})")
            expect(r['coins'] == rw['coins'] + lvc and r['xp'] == rw['xp'] and r['week'] == lg, f"{g} L{k + 1}{' replay' if replay else ''}: {r['coins']}/{r['xp']}/{r['week']} vs {rw} + {lvc} level coins, {lg} League")
            expect(f"Level {k + 1} cleared" in r['title'] and ('Replay rewards' in r['body']) == replay, f"{g}: the win sheet says {r['title']!r}")
            expect(r['st']['games'] == st0['games'] + 1 and r['st']['cleared'] == st0['cleared'] + 1 and r['st']['unlocked'] == max(st0['unlocked'], k + 1) and r['st']['game'] is None, f"{g}: stats after a win {r['st']}")
        # Next level from the win sheet starts level 3
        await pg.click('#mk-w-next'); await pg.wait_for_timeout(300)
        expect(await pg.evaluate("MK && MK.level") == 2, f"{g}: Next level starts the next one")
        await pg.evaluate("MK=null; closeSheet(true)")
    expect(not errors, errors)

async def test_kit_hook_coins_ad_and_limit(b):
    pg, errors = await page(b, 393, 852, SETUP)
    for g in [x for x in IDS if x != 'tap']:
        await pg.evaluate(f"closeSheet(true); mkOpen('{g}'); mkStart('{g}', 1, {{seed:21}})"); await pg.wait_for_timeout(200)
        if g == 'coin':  # the hook needs coins in the jar (one per use)
            await pg.evaluate("MK.st.jar=MK.st.jar.map((_,c)=>[{id:800+c, v:c%2?4:8}]); mkPaint()")
        per, boost = await pg.evaluate(f"[ECON['{g}'].hook.perGame, ECON.miniGames.boostCoins]")
        for k in range(per):
            st0, c0 = await pg.evaluate("[JSON.stringify(MK.st), S.coins]")
            await pg.click('#mk-hook'); await pg.wait_for_timeout(200)
            if k % 2 == 0:
                await pg.click('#mk-h-c'); await pg.wait_for_timeout(300)
                expect(await pg.evaluate("S.coins") == c0 - boost, f"{g}: the hook costs {boost} coins")
            else:
                await pg.click('#mk-h-ad'); await pg.wait_for_selector('#ad-claim', timeout=8000); await pg.click('#ad-claim'); await pg.wait_for_timeout(300)
                expect(await pg.evaluate("S.coins") == c0, f"{g}: the ad hook is free")
            r = await pg.evaluate(f"({{hooks:MK && MK.hooks, changed:MK && JSON.stringify(MK.st)!=={st0!r}, over:!MK||MK.over}})")
            if r['over']: break  # the hook finished the puzzle
            expect(r['hooks'] == k + 1 and r['changed'], f"{g}: hook {k + 1} changed the board {r}")
        if await pg.evaluate("MK && !MK.over"):
            expect(await pg.evaluate("document.getElementById('mk-hook').disabled"), f"{g}: the hook is used up after {per}")
        await pg.evaluate("MK=null; closeSheet(true)")
    # Tap in Order: the hook doubles a level's coins with an ad
    await pg.evaluate("mkOpen('tap'); mkStart('tap', 2, {seed:3}); MK_GAMES.tap.solve(MK)"); await pg.wait_for_timeout(400)
    c0 = await pg.evaluate("S.coins"); rw = await pg.evaluate("Rules.miniRewards('tap', 2, false)")
    await pg.click('#mk-double'); await pg.wait_for_selector('#ad-claim', timeout=8000); await pg.click('#ad-claim'); await pg.wait_for_timeout(300)
    expect(await pg.evaluate("S.coins") - c0 == rw['coins'] and 'Coins doubled' in await pg.inner_text('#sheet'), "tap: the ad doubles the level's coins")
    expect(not errors, errors)

async def test_kit_loss_rescue_and_no_pay(b):
    pg, errors = await page(b, 393, 852, SETUP)
    for g in IDS:
        await pg.evaluate(f"closeSheet(true); mkOpen('{g}'); mkStart('{g}', 1, {{seed:31}})"); await pg.wait_for_timeout(200)
        has_lose, rescue = await pg.evaluate(f"[!!MK_GAMES['{g}'].lose, !!(MK_GAMES['{g}'].hookOnLoss && MK_GAMES['{g}'].rescue)]")
        if not has_lose:  # Number Path can't be lost: Restart pays nothing and counts a game
            c0, x0, games0 = await pg.evaluate(f"[S.coins, S.xp, S['{g}'].games]")
            await pg.click(f'#{g} [data-act="mk-restart"]'); await pg.wait_for_timeout(200); await pg.click('#cf-ok'); await pg.wait_for_timeout(300)
            r = await pg.evaluate(f"({{coins:S.coins-{c0}, xp:S.xp-{x0}, games:S['{g}'].games-{games0}, mk:!!MK && !MK.over}})")
            expect(r == {'coins': 0, 'xp': 0, 'games': 1, 'mk': True}, f"{g}: a restart pays nothing {r}")
            await pg.evaluate("MK=null"); continue
        await pg.evaluate("MK_GAMES[MK.id].lose(MK)"); await pg.wait_for_timeout(800)
        body = await pg.inner_text('#sheet')
        expect(await pg.evaluate("MK.lost") and 'End game and see results' in body, f"{g}: a loss offers the results {body!r}")
        expect(await pg.evaluate("!!document.getElementById('mk-h-c')") == rescue, f"{g}: a rescue is offered only where the game has one")
        if rescue:
            await pg.click('#mk-h-c'); await pg.wait_for_timeout(300)
            r = await pg.evaluate("({lost:MK.lost, over:MK.over, hooks:MK.hooks, lives:MK.lives})")
            expect(not r['lost'] and not r['over'] and r['hooks'] == 1 and (r['lives'] == 1 or g == 'coin'), f"{g}: the rescue keeps the game going {r}")
            await pg.evaluate("MK.hooks=ECON[MK.id].hook.perGame; MK_GAMES[MK.id].lose(MK)"); await pg.wait_for_timeout(800)
            expect(not await pg.evaluate("!!document.getElementById('mk-h-c')"), f"{g}: no rescue once the hook is used up")
        c0, x0, w0, games0 = await pg.evaluate(f"[S.coins, S.xp, S.weekScore, S['{g}'].games]")
        await pg.click('#mk-h-end'); await pg.wait_for_timeout(400)
        r = await pg.evaluate(f"({{coins:S.coins-{c0}, xp:S.xp-{x0}, week:S.weekScore-{w0}, games:S['{g}'].games-{games0}, saved:S['{g}'].game, body:document.getElementById('sheet').innerText}})")
        expect(r['coins'] == 0 and r['xp'] == 0 and r['week'] == 0 and r['games'] == 1 and r['saved'] is None, f"{g}: a lost level pays nothing {r}")
        expect('come with clearing the level' in r['body'], f"{g}: the results say why")
        await pg.evaluate("closeSheet(true); MK=null")
    expect(not errors, errors)

async def test_kit_leave_continue_and_endless(b):
    pg, errors = await page(b, 393, 852, SETUP + "; for (const id of MK_IDS) S[id].unlocked=ECON[id].levels.length; save()")
    for g in IDS:
        await pg.evaluate(f"closeSheet(true); mkOpen('{g}'); mkStart('{g}', 2, {{seed:41}})"); await pg.wait_for_timeout(200)
        if g == 'coin': await pg.click('#cn-jar [data-c="1"]')
        if g == 'tap': await pg.click('#tap-board [data-v="1"]')
        await pg.wait_for_timeout(150)
        st, snap = await pg.evaluate(f"[JSON.stringify(MK.st), {SNAP % g}]")
        await pg.click(f'#{g} [data-act="mk-leave"]'); await pg.wait_for_timeout(200)
        expect(await pg.evaluate(SNAP % g) == snap and 'Continue' in await pg.inner_text(f'#{g}'), f"{g}: leaving keeps the game and changes no stat")
        await pg.click(f'#{g} [data-act="mk-continue"]'); await pg.wait_for_timeout(250)
        expect(await pg.evaluate("JSON.stringify(MK.st)") == st and await pg.evaluate(SNAP % g) == snap, f"{g}: Continue restores the same board")
        await pg.evaluate("MK=null")
        # Endless: a finished puzzle scores and the next one starts, until End game
        await pg.evaluate(f"S['{g}'].game=null; mkStart('{g}', MK_ENDLESS, {{seed:51}})"); await pg.wait_for_timeout(200)
        pts = await pg.evaluate("(()=>{ const D=MK_GAMES[MK.id]; return D.points ? null : Rules.miniPuzzlePoints(MK.id, D.cells(MK.st), 0) })()")
        st0 = await pg.evaluate("JSON.stringify(MK.st)")
        await pg.evaluate("MK_GAMES[MK.id].solve(MK)"); await pg.wait_for_timeout(250)
        r = await pg.evaluate(f"({{puzzles:MK.puzzles, score:MK.score, fresh:JSON.stringify(MK.st)!=={st0!r}, over:MK.over}})")
        if g == 'coin':  # Coin Drop Endless has no target: making a coin doesn't end the game
            expect(not r['over'], f"coin: Endless goes on {r}")
        else:
            expect(r['puzzles'] == 1 and r['fresh'] and not r['over'] and (pts is None or r['score'] == pts), f"{g}: Endless moves to the next {r} (+{pts})")
        await pg.evaluate("MK=null; closeSheet(true)")
    expect(not errors, errors)

async def test_kit_layout_se_and_ipad(b):
    for w, h in ((375, 667), (1180, 820)):
        pg, errors = await page(b, w, h, SETUP + "; for (const id of MK_IDS) S[id].unlocked=ECON[id].levels.length; save()")
        for g in IDS:
            for lv in ('5', 'MK_ENDLESS'):
                await pg.evaluate(f"closeSheet(true); MK=null; mkOpen('{g}'); mkStart('{g}', {lv}, {{seed:61}})"); await pg.wait_for_timeout(300)
                ov = await pg.evaluate(OVERFLOW, f'#{g}')
                expect(ov == [], f"{g} {lv} {w}×{h}: overflow {ov}")
                r = await pg.evaluate(f"""(()=>{{ const vh=innerHeight, vw=innerWidth, box=e=>e&&e.getBoundingClientRect(), st=box(document.getElementById('mk-stage')), last=[...document.querySelectorAll('#{g} .mk-tools .btn')].map(box);
                  return {{tools: last.every(b=>b.bottom<=vh+1 && b.right<=vw+1 && b.width>=44), stage: st.height>120, hookOk: !document.getElementById('mk-hook') || box(document.getElementById('mk-hook')).height>=44,
                    boardFits: [...document.getElementById('mk-stage').children].every(c=>{{ const r=box(c); return r.left>=st.left-1 && r.right<=st.right+1 && c.scrollWidth<=c.clientWidth+1 }})}} }})()""")
                expect(all(r.values()), f"{g} {lv} {w}×{h}: tools on screen and a usable board {r}")
            await pg.evaluate(f"MK=null; mkLobby('{g}')"); await pg.wait_for_timeout(150)
            expect(await pg.evaluate(OVERFLOW, f'#{g}') == [], f"{g} lobby {w}×{h}: overflow")
        expect(not errors, errors)

async def test_kit_guide_calculator_and_dev(b):
    pg, errors = await page(b, 393, 852, SETUP)
    await pg.evaluate("ACTIONS['guide-topic']({dataset:{id:'games'}})"); await pg.wait_for_timeout(200)
    txt = await pg.inner_text('#sheet')
    for g in IDS:
        name, hook = await pg.evaluate(f"[mkInfo('{g}').name, MK_GAMES['{g}'].hookName]")
        expect(name in txt and hook in txt, f"guide: {name} and its {hook} are explained")
    await pg.evaluate("ACTIONS['guide-topic']({dataset:{id:'league'}})"); await pg.wait_for_timeout(150)
    txt = await pg.inner_text('#sheet')
    expect(all(n in txt for n in ['Nonogram', 'Hidden Sum', 'Kakuro']), "guide: League points list every mini-game")
    # Settings → Rewards calculator matches Rules for a few results
    await pg.evaluate("ACTIONS['calc-open']()"); await pg.wait_for_timeout(250)
    expect(await pg.evaluate("document.activeElement && document.activeElement.dataset.calc") == 'game', "calculator: focus on the game picker, so no keyboard pops up")
    for g, mode, lvl, score in (('kakuro', 'first', 3, 0), ('sum', 'replay', 2, 0), ('nono', 'endless', 0, 950), ('coin', 'endless', 0, 300)):
        await pg.select_option('[data-calc="game"]', g); await pg.wait_for_timeout(80)
        await pg.select_option('[data-calc="mode"]', mode); await pg.wait_for_timeout(80)
        if mode != 'endless': await pg.select_option('[data-calc="lv"]', str(lvl))
        else: await pg.fill('[data-calc="score"]', str(score))
        await pg.wait_for_timeout(80)
        want = await pg.evaluate(f"'{mode}'==='endless' ? Rules.miniEndlessRewards('{g}', {score}) : Rules.miniRewards('{g}', {lvl}, {str(mode == 'replay').lower()})")
        lg = await pg.evaluate(f"Rules.miniLeague('{g}', '{mode}'==='endless' ? -1 : {lvl}, {score})")
        tot = (await pg.inner_text('.gc-tot')).split()
        expect(tot[0] == f"{want['coins']:,}" and tot[2] == f"+{want['xp']}" and tot[4].replace(',', '') == str(lg), f"calculator {g} {mode}: {tot} vs {want} {lg}")
    await pg.select_option('[data-calc="game"]', 'sudoku'); await pg.wait_for_timeout(80)
    await pg.fill('[data-calc="mistakes"]', '2'); await pg.wait_for_timeout(80)
    want = await pg.evaluate("[Rules.coins({level:2,t:540,mistakes:2,l2:0,l3:0,autoNotes:false,capped:false,solvesAtLevelToday:0,daily:false,streak:0}).coins, Rules.xp({level:2,perfect:false,firstOfDay:false,daily:false,replay:false}).xp]")
    tot = (await pg.inner_text('.gc-tot')).split()
    expect(tot[0] == str(want[0]) and tot[2] == f"+{want[1]}", f"calculator Sudoku: {tot} vs {want}")
    # Dev mode: a card per game; clear all levels, then win and lose a game from the Inspector
    expect(not errors, errors)
    pg, errors = await page(b, 1440, 900, SETUP, preview='phone', inspector='1')  # the Inspector is a desktop preview tool
    await pg.evaluate("S.nono={...freshState().nono, intro:true, tutorial:true}; save(); mkOpen('nono'); mkStart('nono', 0, {seed:3})"); await pg.wait_for_timeout(200)
    await pg.click('[data-insmode="dev"]'); await pg.wait_for_timeout(200)
    ins = await pg.inner_text('#inspector')
    expect(all(n in ins for n in ['Nonogram', 'Coin Drop Merge', 'Kakuro', 'Number Path', 'Tap in Order', 'Hidden Sum']), "Dev mode has a card per game")
    c0 = await pg.evaluate("S.coins")
    await pg.click('[data-dev="kit:nono.win"]'); await pg.wait_for_timeout(500)
    expect(await pg.evaluate("S.coins") - c0 >= await pg.evaluate("Rules.miniRewards('nono',0,false).coins"), "Dev mode: the win pays the level's coins")
    expect('Level 1 cleared' in await pg.inner_text('#sheet'), "Dev mode: Win this level clears it the real way")
    await pg.evaluate("closeSheet(true)")
    await pg.click('[data-dev="kit:sum.levels"]'); await pg.wait_for_timeout(200)
    expect(await pg.evaluate("S.sum.unlocked") == await pg.evaluate("ECON.sum.levels.length") and await pg.evaluate("mkAllCleared('sum')"), "Dev mode: clear all levels opens Endless")
    await pg.click('[data-dev="kit:sum.reset"]'); await pg.wait_for_timeout(200)
    expect(await pg.evaluate("S.sum.unlocked") == 0 and await pg.evaluate("S.sum.tutorial"), "Dev mode: reset keeps the tutorial flag")
    expect(not errors, errors)
