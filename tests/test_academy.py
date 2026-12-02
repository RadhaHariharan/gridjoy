"""Technique Academy: every hint technique has a lesson example and practice puzzles that need it; practice earns the badge, not coins."""
from helpers import *

async def test_practice_sets_and_examples(b):
    pg, errors = await page(b, 1440, 900, preview='phone')
    r = await pg.evaluate("""(()=>{const bad=[];
      for (const t of TECHS.filter(practiceable)) {
        const set=Engine.practiceSet(t.name, ECON.academy.practice), ex=Engine.exampleFor(t.name);
        if (set.length!==ECON.academy.practice) bad.push(t.name+': '+set.length+' practice puzzles');
        for (const p of set) { const q=Engine.fromBank(p.level,p.idx,7); if (!Engine.grade(q.puzzle).used.includes(t.name)) bad.push(t.name+': practice puzzle does not need it'); }
        if (!ex || ex.H.tech!==t.name) bad.push(t.name+': no worked example');
      } return bad})()""")
    expect(not r, f"practice sets: {r}")
    expect(not errors, errors)

async def test_practice_earns_badge_not_coins(b):
    pg, errors = await page(b, 1440, 900, preview='phone', inspector='1')
    await pg.click('[data-insmode="dev"]'); await pg.click('[data-dev="academy:one"]'); await pg.wait_for_timeout(200)
    c0, x0, m0 = await pg.evaluate("[S.coins, S.xp, masteredTechs().length]")
    await pg.evaluate("closeSheet(true); openLesson('x-wing')"); await pg.wait_for_timeout(250)
    await pg.click('#sheet [data-act="practice"]'); await pg.wait_for_timeout(400)
    r = await pg.evaluate("({academy:G.academy, needs:Engine.grade(G.puzzle).used.includes('X-Wing')})")
    expect(r == {'academy': 'x-wing', 'needs': True}, f"practice puzzle {r}")
    await pg.evaluate("G.values=G.solution.slice(); checkComplete()"); await pg.wait_for_timeout(900)
    c1, x1, m1, txt = await pg.evaluate("[S.coins, S.xp, masteredTechs().length, document.getElementById('sheet-body').innerText]")
    expect(c1 == c0 and x1 == x0, f"practice paid coins/XP: {c1-c0} / {x1-x0}")
    expect(m1 == m0 + 1 and 'X-Wing mastered' in txt, f"badge: {m0} → {m1}; sheet {txt[:160]!r}")
    expect(not errors, errors)

async def test_entry_points_open_lessons(b):
    pg, errors = await page(b, 1440, 900, "localStorage.clear(); S = freshState(); S.onboarded = true; save()", preview='phone')
    await pg.evaluate("showTab('home')"); await pg.wait_for_timeout(200)
    await pg.click('#app .duel-card.tip'); await pg.wait_for_timeout(250)
    title = await pg.inner_text('#sheet-title'); today = await pg.evaluate("Engine.techOfDay().name")
    expect(title == today, f"Home card opens today's lesson: {title!r} vs {today!r}")
    await pg.evaluate("closeSheet(true); S.devLearner=true; newGame(2,{seed:4242}); openGame(); G.started=true; openHint()"); await pg.wait_for_timeout(250)
    await pg.click('#hint-panel [data-act="hint-next"]'); await pg.wait_for_timeout(300)
    tech = await pg.evaluate("G.hint.H.tech")
    await pg.click('#hint-panel [data-act="academy"]'); await pg.wait_for_timeout(250)
    expect(await pg.inner_text('#sheet-title') == tech, f"Learn opens the {tech} lesson")
    await pg.evaluate("closeSheet(true); closeHint(); showTab('profile')"); await pg.wait_for_timeout(200)
    await pg.click('#tab-profile [data-act="academy-open"]'); await pg.wait_for_timeout(250)
    expect(await pg.inner_text('#sheet-title') == 'Technique Academy', "Profile opens the Academy")
    n = await pg.evaluate("document.querySelectorAll('#sheet .ac-row').length")
    expect(n == await pg.evaluate("TECHS.length"), f"Academy lists every technique ({n})")
    expect(not errors, errors)

async def test_profile_academy_card(b):
    """The Profile card: mastery per difficulty, the right next step, the badge shelf, and no clipped text on the smallest phone."""
    for setup, want_next in (("loadDemo(); save()", True), ("S=freshState(); S.onboarded=true; save()", True), ("loadDemo(); save()", False)):
        pg, errors = await page(b, 375, 667, setup, preview='se')
        if not want_next: await pg.evaluate("DEV_ACTIONS.academy('all')")
        await pg.evaluate("closeSheet(true); showTab('profile')"); await pg.wait_for_timeout(250)
        r = await pg.evaluate("""(()=>{ const c=document.querySelector('#tab-profile .acp'), cr=c.getBoundingClientRect(), av=TECHS.filter(practiceable);
          const levels=[...c.querySelectorAll('.acp-lvl em')].map(e=>e.textContent), expectL=LV.map((L,lv)=>av.filter(t=>t.lvl===lv)).filter(x=>x.length).map(x=>`${x.filter(t=>academyProgress(t).mastered).length}/${x.length}`);
          const next=c.querySelector('.acp-next'), nx=academyNext();
          return { levelsOk: JSON.stringify(levels)===JSON.stringify(expectL), nextOk: nx ? next && next.dataset.id===nx.id : !!c.querySelector('.acp-done'),
            shelf: c.querySelectorAll('.acp-badge:not(.more)').length===Math.min(av.length, ACP_SHELF-1) && !!c.querySelector('.acp-badge.more'), earnedFirst: (()=>{ const tiles=[...c.querySelectorAll('.acp-badge:not(.more)')].map(b=>b.classList.contains('on')); return tiles.indexOf(false)<0 || !tiles.slice(tiles.indexOf(false)).includes(true) })(),
            titleOneLine: c.querySelector('h2').getBoundingClientRect().height < 30,
            clipped: [...c.querySelectorAll('h2,b,span,em')].filter(e=>!e.closest('.acp-shelf')&&e.getBoundingClientRect().right>cr.right+1).length }})()""")
        expect(r['levelsOk'] and r['nextOk'] and r['shelf'] and r['earnedFirst'] and r['titleOneLine'] and r['clipped'] == 0, f"{setup} all={not want_next}: {r}")
        await pg.click('#tab-profile .acp [data-act="academy-open"]'); await pg.wait_for_timeout(250)
        expect(await pg.inner_text('#sheet-title') == 'Technique Academy', "See all opens the Academy")
        expect(not errors, errors)
        await pg.context.close()
