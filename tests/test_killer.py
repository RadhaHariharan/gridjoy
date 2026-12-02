"""Killer Sudoku (a Sudoku variant): valid cages, graded by logic, hints solve every step, the play flow, conflicts, stats and badges."""
from helpers import *

async def test_killer_puzzles_are_valid_and_graded(b):
    pg, errors = await page(b, 1440, 900, preview='phone')
    r = await pg.evaluate("""(()=>{ const bad=[], ms=[];
      for (let lv=0; lv<LV.length; lv++) for (let s=1; s<=3; s++) {
        const t=performance.now(), p=Killer.generate(lv, s*7919+lv, {fixed:true}); ms.push(performance.now()-t);
        const cover=new Set(p.cages.flatMap(c=>c.cells)); if (cover.size!==81) bad.push(lv+': cages do not cover the grid');
        for (const cg of p.cages) { const v=cg.cells.map(i=>p.solution[i]); if (new Set(v).size!==v.length) bad.push(lv+': repeat in a cage'); if (v.reduce((a,x)=>a+x,0)!==cg.sum) bad.push(lv+': wrong sum'); if (cg.cells.length<2) bad.push(lv+': one-cell cage'); }
        if (p.puzzle.some((v,i)=>v&&v!==p.solution[i])) bad.push(lv+': wrong given');
        const g=Killer.grade(p).grade, [lo,hi]=Killer.SPEC[lv].grade; if (g<lo||g>hi) bad.push(lv+': grade '+g);
        // hints alone solve it, every step right, no unexplained step (logic solve = exactly one solution)
        const gg=p.puzzle.slice(); for (let k=0; k<81 && gg.some(v=>!v); k++) { const H=Killer.explain(gg,p.solution,null,p); if (H.d!==p.solution[H.i]) { bad.push(lv+': wrong hint'); break; } if (H.tech==='Candidate check') bad.push(lv+': unexplained step'); gg[H.i]=H.d; }
        if (Killer.generate(lv, s*7919+lv, {fixed:true}).puzzle.join('')!==p.puzzle.join('')) bad.push(lv+': not repeatable');
      } return {bad, maxMs: Math.round(Math.max(...ms))} })()""")
    expect(not r['bad'], f"Killer puzzles: {r['bad'][:6]}")
    expect(not errors, errors)

async def test_killer_play_flow(b):
    pg, errors = await page(b, 393, 852, "loadDemo(); S.killerIntro=false; S.pool={}; save()")
    await pg.evaluate("showTab('games')"); await pg.wait_for_timeout(200)
    await pg.click('[data-act="killer-play"]'); await pg.wait_for_timeout(250)
    expect(await pg.inner_text('#sheet-title') == 'How to play Killer', "first Play shows how to play")
    for _ in range(2): await pg.click('#sheet [data-act="killer-how-step"][data-d="1"]'); await pg.wait_for_timeout(120)
    await pg.click('#sheet [data-act="killer-how-done"]'); await pg.wait_for_timeout(250)
    expect(await pg.inner_text('#sheet-title') == 'New Killer game', "then the Killer level picker")
    await pg.click('#sheet .dl-row[data-lv="1"]')
    await pg.wait_for_function("!document.getElementById('pz-loader') && document.getElementById('game').classList.contains('active')", timeout=20000)
    r = await pg.evaluate("({v:G.variant, cages:G.cages.length, sums:document.querySelectorAll('#board .cg-sum').length, head:document.getElementById('g-name').textContent})")
    expect(r['v'] == 'killer' and r['sums'] == r['cages'] and r['head'] == 'Killer · Easy', f"Killer game on screen {r}")
    # conflicts: a repeat inside a cage is flagged in "conflicts" checking mode
    r = await pg.evaluate("""(()=>{ S.settings.checking='conflicts'; S.settings.dup=true; const cg=G.cages.find(c=>c.cells.filter(i=>!G.given[i]).length>=2), [a,b]=cg.cells.filter(i=>!G.given[i]);
      G.values[a]=G.solution[a]; G.values[b]=G.solution[a]; renderGame(); const flagged=document.querySelector(`#board .cell[data-i="${b}"]`).classList.contains('err'); G.values[a]=0; G.values[b]=0; renderGame(); return flagged })()""")
    expect(r, "a repeat inside a cage is flagged")
    # finishing: Killer stats are kept apart from Classic, and the first Killer badge is earned
    c0 = await pg.evaluate("(S.stats['easy']||{}).won||0")
    await pg.evaluate("G.values=G.solution.slice(); checkComplete()"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("({k:(S.stats['killer-easy']||{}).won||0, c:(S.stats['easy']||{}).won||0, badge:BADGES.find(x=>x.id==='killer1').ok(), sheet:document.getElementById('sheet').innerText})")
    expect(r['k'] == 1 and r['c'] == c0 and r['badge'] and 'Killer · Easy' in r['sheet'], f"finish {dict((k, v) for k, v in r.items() if k != 'sheet')}")
    # the next Killer puzzle is made in the background once Killer has been played
    await pg.wait_for_function("(S.pool.k1||[]).length>=1", timeout=60000)
    expect(not errors, errors)

async def test_killer_lessons(b):
    pg, errors = await page(b, 1440, 900, preview='phone')
    for tid in ('cage-combination', 'rule-of-45'):
        await pg.evaluate(f"closeSheet(true); openLesson('{tid}')"); await pg.wait_for_timeout(400)
        r = await pg.evaluate("({cages:document.querySelectorAll('#sheet .mb .cg-sum').length, play:!!document.querySelector('#sheet [data-act=\"killer-play\"]'), title:document.getElementById('sheet-title').textContent})")
        expect(r['cages'] > 10 and r['play'], f"{tid} lesson: worked example with cages and a way to play {r}")
    n = await pg.evaluate("masteredTechs().length + '/' + TECHS.filter(practiceable).length")
    expect(n.split('/')[1] == str(await pg.evaluate("TECHS.filter(t=>t.hint&&!t.variant).length")), f"Killer techniques are not counted as Academy badges ({n})")
    expect(not errors, errors)

async def test_each_mode_keeps_its_own_game(b):
    """Classic and Killer each keep an unfinished game; the Games tab offers Continue for each; Home resumes the latest."""
    pg, errors = await page(b, 393, 852, "loadDemo(); S.killerIntro=true; S.saved={}; S.game=null; save()")
    await pg.evaluate("newGame(2,{seed:21}); openGame(); G.started=true; G.time=192; const i=G.values.findIndex(v=>!v); place(i, G.solution[i]); saveGame()")
    await pg.evaluate("newGame(3,{seed:22,variant:'killer'}); openGame(); G.started=true; G.time=75; const j=G.values.findIndex(v=>!v); place(j, G.solution[j]); saveGame(); showTab('games')")
    await pg.wait_for_timeout(250)
    r = await pg.evaluate("({c:!!savedGame('classic'), k:!!savedGame('killer'), home:S.game.variant, btns:[...document.querySelectorAll('[data-act=\"resume-mode\"]')].map(b=>b.dataset.mode)})")
    expect(r == {'c': True, 'k': True, 'home': 'killer', 'btns': ['classic', 'killer']}, f"both games kept {r}")
    await pg.click('[data-act="resume-mode"][data-mode="classic"]'); await pg.wait_for_timeout(300)
    expect(await pg.evaluate("G.variant===null && G.level===2 && G.time>=192"), "Continue on Classic resumes the Classic game")
    # starting a new Killer game doesn't ask about the Classic one
    await pg.evaluate("saveGame(); showTab('games'); startGameFlow(1,{variant:'killer'})"); await pg.wait_for_timeout(250)
    expect(await pg.evaluate("!document.getElementById('sheet').classList.contains('show') || document.getElementById('sheet-title').textContent!=='Start a new game?' || document.getElementById('sheet-body').innerText.includes('Killer')"), "only a same-mode game is replaced")
    # finishing the Killer game leaves the Classic one for Home's Continue
    await pg.evaluate("closeSheet(true); resumeGame('killer'); G.values=G.solution.slice(); checkComplete()"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("({k:!!savedGame('killer'), c:!!savedGame('classic'), home:S.game && S.game.variant})")
    expect(r == {'k': False, 'c': True, 'home': None}, f"after finishing Killer {r}")
    expect(not errors, errors)
