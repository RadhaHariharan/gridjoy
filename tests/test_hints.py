"""Hints: who pays for each hint, coin prices, the not-enough-coins sheet, ad hints and their daily limit."""
from helpers import *

BASE = "S.devLearner=false; S.premium=false; S.freeHintUsed=true; S.hintDay=dayKey(); S.hintTokens=0; adHintsLeft(); S.adHints.used=0;"

async def open_hint(pg, setup):
    await pg.evaluate(f"closeSheet(true); {BASE} {setup}; save(); newGame(2,{{seed:12345}}); openGame(); openHint()")
    await pg.wait_for_timeout(250)

async def tap_next(pg):
    await pg.click('#hint-panel [data-act="hint-next"]'); await pg.wait_for_timeout(350)

STATE = "({level:G.hint?G.hint.level:0, coins:S.coins, tokens:S.hintTokens, dailyFree:!S.freeHintUsed, sheet:document.getElementById('sheet').classList.contains('show')?document.getElementById('sheet-title').textContent:''})"

async def test_free_sources_are_used_in_order(b):
    pg, errors = await page(b, 393, 852)
    await open_hint(pg, "S.coins=500; S.freeHintUsed=false; S.hintTokens=2")
    await tap_next(pg); r = await pg.evaluate(STATE)
    expect(r['level'] == 2 and r['coins'] == 500 and not r['dailyFree'] and r['tokens'] == 2, f"daily free hint should be used before tokens {r}")
    await open_hint(pg, "S.coins=500; S.hintTokens=2")
    await tap_next(pg); r = await pg.evaluate(STATE)
    expect(r['level'] == 2 and r['coins'] == 500 and r['tokens'] == 1, f"token should pay {r}")
    await open_hint(pg, "S.coins=500; S.premium=true; S.premHints={day:dayKey(),used:0}")
    await tap_next(pg); r = await pg.evaluate("({level:G.hint.level, used:S.premHints.used, coins:S.coins})")
    expect(r == {'level': 2, 'used': 1, 'coins': 500}, f"Premium should pay {r}")
    await open_hint(pg, "S.coins=0; S.devLearner=true")
    await tap_next(pg); r = await pg.evaluate(STATE)
    expect(r['level'] == 2 and not r['sheet'], f"first 3 puzzles should be free {r}")
    expect(not errors, errors)

async def test_coin_prices(b):
    pg, _ = await page(b, 393, 852)
    await open_hint(pg, "S.coins=1000")
    await tap_next(pg); expect(await pg.evaluate("S.coins") == 970, "technique hint should cost 30 on Medium")
    await tap_next(pg); expect(await pg.evaluate("S.coins") == 910, "answer hint should cost 60 on Medium")
    await open_hint(pg, "S.coins=1000"); await pg.evaluate("G.paidHints=3; paintHint()")
    label = await pg.inner_text('#hint-panel .hp-foot .btn.primary')
    expect('45' in label, f"after 3 paid hints the price should be ×1.5 = 45, button says {label!r}")
    expect(await pg.evaluate("Rules.hintPrice(0,2,0)") == 15 and await pg.evaluate("Rules.hintPrice(1,3,0)") == 30, "Beginner/Easy should be half price")

async def test_cant_afford_offers_ad_and_ad_limit(b):
    pg, errors = await page(b, 393, 852)
    await open_hint(pg, "S.coins=0")
    await tap_next(pg); r = await pg.evaluate(STATE)
    expect(r['sheet'] == 'Not enough coins' and r['level'] == 1, f"should open the Not enough coins sheet {r}")
    await pg.click('#ins-ad'); await pg.wait_for_timeout(3600); await pg.click('#ad-claim'); await pg.wait_for_timeout(400)
    r = await pg.evaluate("({level:G.hint.level, left:adHintsLeft(), coins:S.coins})")
    expect(r == {'level': 2, 'left': 9, 'coins': 0}, f"watching the ad should give the hint and use 1 of 10 ad hints {r}")
    await open_hint(pg, "S.coins=0; S.adHints.used=AD_HINTS_PER_DAY")
    await tap_next(pg)
    dis = await pg.evaluate("document.getElementById('ins-ad').disabled")
    expect(dis, "ad option should be disabled with no ad hints left")
    await pg.click('#ins-nudge'); expect(await pg.evaluate("G.hint.level") == 1, "free nudge should stay available")
    expect(not errors, errors)

async def test_dev_readout_matches_panel(b):
    pg, _ = await page(b, 1440, 900, preview='phone', inspector='1')
    await pg.click('[data-insmode="dev"]')
    for preset, word in (('coins', '30 coins'), ('broke', "Can't afford 30"), ('daily', "Today's free hint"), ('token', 'Hint token'), ('premium', 'Premium')):
        await pg.evaluate("closeSheet(true); showTab('home')")
        await pg.click(f'[data-dev="hs:{preset}"]')
        said = await pg.evaluate("devHintSource(2)[1]")
        expect(word in said, f"preset {preset}: dev readout says {said!r}")

async def test_hints_explain_every_technique(b):
    pg, errors = await page(b, 1440, 900, preview='phone')
    # a known Expert position whose next step needs an X-Wing
    r = await pg.evaluate("""(()=>{const g=[...'050370401410508079067194502500701004700000125030050897025000710070005940000817250'].map(Number), sol=Engine.solve(g);
      const H=Engine.explain(g,sol); return {tech:H.tech, ok:H.d===sol[H.i]&&!g[H.i], proof:H.proof.length, text:H.technique}})()""")
    expect(r['tech'] == 'X-Wing' and r['ok'] and r['proof'] == 4 and 'an X-Wing' in r['text'], f"X-Wing hint {r}")
    # known positions for the rarer techniques (found by searching graded puzzles)
    for state, tech in (('060387200000240600000160000000632005020514308513798462750920834839450020040873500', 'Swordfish'),):
        r = await pg.evaluate(f"""(()=>{{const g=[...'{state}'].map(Number), sol=Engine.solve(g), H=Engine.explain(g,sol); return {{tech:H.tech, ok:H.d===sol[H.i]&&!g[H.i], proof:H.proof.length}}}})()""")
        expect(r['tech'] == tech and r['ok'] and r['proof'] >= 6, f"{tech} hint {r}")
    # solve Medium to Master puzzles with hints only: every hint right, no unexplained step, every hint technique seen
    r = await pg.evaluate("""(()=>{const seen={}; let wrong=0, unexplained=0;
      for (let lv=2; lv<6; lv++) for (let s=1; s<=100; s++) { const p=Engine.generate(lv, s*7919+lv), g=p.puzzle.slice();
        while (g.some(v=>!v)) { const H=Engine.explain(g,p.solution); if (H.d!==p.solution[H.i]||g[H.i]) wrong++; if (H.tech==='Candidate check') unexplained++; seen[H.tech]=1; g[H.i]=H.d; } }
      return {wrong, unexplained, missing: TECHS.filter(t=>t.hint&&!seen[t.name]).map(t=>t.name)}})()""")
    expect(r['wrong'] == 0 and r['unexplained'] == 0 and not r['missing'], f"hint sweep {r}")
    expect(not errors, errors)
