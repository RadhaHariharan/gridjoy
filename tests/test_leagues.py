"""Leagues: rewards and rivals by league, week settlement (promotion, demotion, shield, bonus), the floating rank row."""
from helpers import *

NAMES = ['Pebble', 'Bronze', 'Silver', 'Gold', 'Emerald', 'Diamond']

async def test_higher_leagues_pay_more_and_are_harder(b):
    pg, _ = await page(b, 393, 852)
    rewards = await pg.evaluate("TIERS.map((t,i)=>leagueRewards(i)[0])")
    leaders = await pg.evaluate("TIERS.map((t,i)=>leagueStandings(S.weekKey,1,0,i).all[0].s)")
    expect(rewards == [100, 150, 200, 300, 400, 500], f"top-5 rewards by league {rewards}")
    expect(all(leaders[i] < leaders[i + 1] for i in range(5)), f"rivals should get stronger each league {leaders}")
    text = await pg.evaluate("(()=>{let t='';for(const k of ['home','leagues','profile']){showTab(k);t+=document.getElementById('app').innerText}return t})()")
    expect(' tier' not in text.lower(), "the word 'tier' should not appear in the app")

async def test_week_end_outcomes(b):
    pg, errors = await page(b, 1440, 900, preview='phone', inspector='1')
    await pg.click('[data-insmode="dev"]')
    async def end(tier, best, rank, shield=False):
        await pg.evaluate(f"S.tier={tier}; S.bestTier={best}; save(); DV.rank={rank}; renderInspector(true)"); await pg.click('[data-dev="rank"]')
        if shield: await pg.evaluate("S.shield=S.weekKey; save()")
        c0 = await pg.evaluate("S.coins"); await pg.click('[data-dev="endweek"]'); await pg.wait_for_timeout(450)
        r = await pg.evaluate("({to:S.tier, best:S.bestTier, out:S.tierHistory[0].outcome, title:document.getElementById('sheet-title')?document.getElementById('sheet-title').textContent:''})")
        r['coins'] = await pg.evaluate("S.coins") - c0; await pg.evaluate("closeSheet(true)"); return r
    r = await end(3, 3, 2);  expect((r['to'], r['coins'], r['out']) == (4, 800, 'up'), f"Gold #2 should promote with 300 + 500 first-time bonus {r}")
    r = await end(3, 4, 2);  expect((r['to'], r['coins']) == (4, 300), f"promotion to a league reached before pays no bonus {r}")
    r = await end(4, 4, 15); expect((r['to'], r['coins'], r['out']) == (4, 80, 'stay'), f"Emerald #15 stays with +80 {r}")
    r = await end(4, 4, 28); expect((r['to'], r['coins'], r['out'], r['best']) == (3, 0, 'down', 4), f"Emerald #28 moves down, best stays Emerald {r}")
    r = await end(3, 4, 28, True); expect((r['to'], r['out']) == (3, 'shield'), f"shield blocks the drop {r}")
    r = await end(5, 5, 2);  expect((r['to'], r['coins'], r['out']) == (5, 500, 'top'), f"Diamond top 5 stays with +500, no bonus {r}")
    r = await end(5, 4, 2);  expect(r['coins'] == 500, f"no first-time bonus without an actual promotion {r}")
    r = await end(0, 0, 29); expect((r['to'], r['out']) == (0, 'bottom'), f"Pebble bottom 5 stays {r}")
    expect('Promoted to' in (await end(3, 3, 3))['title'], "results sheet title")
    await pg.evaluate("S.demo=false; S.weekScore=0; save()"); n0 = await pg.evaluate("S.tierHistory.length")
    await pg.click('[data-dev="endweek"]'); await pg.wait_for_timeout(300)
    expect(await pg.evaluate("S.tierHistory.length") == n0, "a week with no points should not be ranked")
    expect(not errors, errors)

async def test_real_week_rollover_shows_results(b):
    pg, _ = await page(b, 393, 852, "loadDemo(); S.weekKey=dayKey(addDays(mondayOf(new Date()),-7)); S.weekScore=3000; S.leagueResult=null; save()")
    await pg.wait_for_timeout(1300)
    t = await pg.evaluate("document.getElementById('sheet').classList.contains('show') && document.getElementById('sheet-title').textContent")
    expect(t and 'League' in t, f"results sheet should open after a week ends, got {t!r}")

async def test_floating_rank_row(b):
    for dev, (w, h) in {'iPhone 15': (393, 852), 'iPhone SE': (375, 667), 'iPad landscape': (1180, 820)}.items():
        pg, _ = await page(b, w, h)
        await show(pg, 'leagues:league')
        STATE = """(()=>{const sc=document.getElementById('tab-leagues'),row=document.getElementById('my-row'),st=document.querySelector('.lg-me');
          const below=row.getBoundingClientRect().top>=sc.getBoundingClientRect().bottom-1;return {below, shown:!st.classList.contains('hide')&&st.offsetHeight>0}})()"""
        sh = await pg.evaluate("document.getElementById('tab-leagues').scrollHeight")
        for y in list(range(0, sh, 70)) + [sh, 0, sh, sh // 2, 0]:
            await pg.evaluate(f"document.getElementById('tab-leagues').scrollTop={y}"); await pg.wait_for_timeout(70)
            s = await pg.evaluate(STATE)
            expect(s['shown'] == s['below'], f"{dev} scroll {y}: floating row shown={s['shown']} but your row below={s['below']}")
        await pg.context.close()

async def test_duel_rematch(b):
    pg, errors = await page(b, 1440, 900, preview='phone')
    await pg.evaluate("ensureDuels(); S.coins=500; save(); leagueTab='friends'; showTab('leagues')"); await pg.wait_for_timeout(250)
    d = await pg.evaluate("S.duels.find(x=>x.status==='won'||x.status==='lost')")
    await pg.click(f'[data-act="rematch"][data-id="{d["id"]}"]'); await pg.wait_for_timeout(200)
    n0 = await pg.evaluate("S.duels.length")
    await pg.click('#rm-fresh'); await pg.wait_for_timeout(200)
    r = await pg.evaluate("({n:S.duels.length, coins:S.coins, seed:S.duels[S.duels.length-1].seed})")
    expect(r['n'] == n0 + 1 and r['coins'] == 500 and r['seed'] != d['seed'], f"fresh rematch is free {r}")
    await pg.click(f'[data-act="rematch"][data-id="{d["id"]}"]'); await pg.wait_for_timeout(200)
    await pg.click('#rm-same'); await pg.wait_for_timeout(200)
    r = await pg.evaluate("({coins:S.coins, seed:S.duels[S.duels.length-1].seed})")
    expect(r['coins'] == 500 - await pg.evaluate("ECON.duel.rematchSameSeed") and r['seed'] == d['seed'], f"same-puzzle rematch {r}")
    expect(not errors, errors)
