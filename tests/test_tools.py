"""Desktop preview tools: Inspector layout and calculators, Dev mode, the two-row draggable preview bar."""
from helpers import *

INS_TABS = ['live', 'coins', 'score', 'xp', 'hints', 'daily', 'leagues', 'store']

async def test_inspector_fits_every_window(b):
    for w, h in ((1440, 900), (1280, 800), (1100, 760)):
        for preview in ('phone', 'ipadl', 'fit'):
            pg, errors = await page(b, w, h, mobile=False, preview=preview, inspector='1')
            for t in INS_TABS:
                await pg.click(f'[data-ins="{t}"]'); await pg.wait_for_timeout(100)
                r = await pg.evaluate("""(()=>{const i=document.getElementById('inspector').getBoundingClientRect(),bar=document.getElementById('preview-bar').getBoundingClientRect(),d=document.getElementById('device').getBoundingClientRect();
                  const clip=[...document.querySelectorAll('#ins-body td,#ins-body b,#ins-body span,#ins-body label')].filter(e=>{const q=e.getBoundingClientRect();return q.width&&q.right>i.right-1}).length;
                  return {barClear:bar.right<=i.left-4&&bar.left>=0, deviceClear:d.right<=i.left-4, clip}})()""")
                expect(r['barClear'] and (preview == 'fit' or r['deviceClear']) and r['clip'] == 0, f"{w}x{h} {preview} {t}: {r}")
            expect(not errors, errors)
            await pg.context.close()

async def test_calculators(b):
    pg, _ = await page(b, 1440, 900, preview='phone', inspector='1')
    await pg.click('[data-ins="coins"]')
    expect(await pg.inner_text('#ins-body .in-total b') == '23 coins', "Medium in 9:00, no mistakes: 15 × 1.3 × 1.2 = 23")
    for _ in range(3): await pg.click('#ins-body [data-ic="c.mistakes"][data-d="1"]')
    expect(await pg.inner_text('#ins-body .in-total b') == '18 coins', "3 mistakes: 15 × 1.3 × 0.9 = 18")
    await pg.click('[data-ins="hints"]'); await pg.click('#ins-body [data-ic="h.level"][data-v="0"]')
    expect(await pg.inner_text('#ins-body .in-total b') == '15 / 30 coins', "Beginner hint prices")
    await pg.click('[data-ins="score"]')
    expect(await pg.inner_text('#ins-body .in-total b') == '5,587 pts', "score estimate")

async def test_live_tab_ticks_during_a_game(b):
    pg, _ = await page(b, 1440, 900, preview='phone', inspector='1')
    await pg.evaluate("newGame(2,{seed:5}); openGame(); G.started=true"); await pg.click('[data-ins="live"]')
    a = await pg.inner_text('#ins-body')
    try: await pg.wait_for_function("t => document.getElementById('ins-body').innerText !== t", arg=a, timeout=5000); changed = True
    except Exception: changed = False
    expect(changed, "Live tab should update every second while playing")

async def test_dev_simulated_win_is_real(b):
    pg, errors = await page(b, 1440, 900, "loadDemo(); S.firstPlayDay=dayKey(); save()", preview='phone', inspector='1')
    await pg.click('[data-insmode="dev"]')
    c0, x0, w0 = await pg.evaluate("[S.coins, S.xp, S.weekScore]")
    exp = await pg.evaluate("Rules.coins({level:2,t:540,mistakes:0,l2:0,l3:0,autoNotes:false,capped:false,solvesAtLevelToday:S.solvesToday.day===dayKey()?(S.solvesToday.byLevel[2]||0):0,daily:false,streak:streak()}).coins")
    await pg.click('[data-dev="win"]'); await pg.wait_for_timeout(1800)
    c1, x1, w1 = await pg.evaluate("[S.coins, S.xp, S.weekScore]")
    expect(c1 - c0 == exp and x1 - x0 == 50 and w1 > w0, f"simulated win: coins +{c1-c0} (rules {exp}), xp +{x1-x0}, points +{w1-w0}")
    await pg.evaluate("closeSheet(true)")
    for r in (3, 12, 28, 1):
        await pg.evaluate(f"DV.rank={r}; renderInspector(true)"); await pg.click('[data-dev="rank"]')
        expect(await pg.evaluate("leagueData().myRank") == r, f"jump to rank {r}")
    expect(not errors, errors)

async def test_preview_bar_two_rows_and_drag(b):
    for w, h, ins in ((1440, 900, '0'), (1280, 800, '1'), (1100, 760, '1')):
        pg, _ = await page(b, w, h, mobile=False, preview='phone', inspector=ins)
        r = await pg.evaluate("""(()=>{const rows=[...document.querySelectorAll('.pv-row')].map(e=>e.getBoundingClientRect().top),b=document.getElementById('preview-bar').getBoundingClientRect(),d=document.getElementById('device').getBoundingClientRect();
          return {rows:rows.length===2&&rows[1]>rows[0], onScreen:b.left>=0&&b.right<=innerWidth, clearOfDevice:d.top>=b.bottom}})()""")
        expect(all(r.values()), f"{w}x{h}: {r}")
        await pg.context.close()
    pg, _ = await page(b, 1440, 900, mobile=False, preview='phone')
    g = await pg.locator('#pv-grip').bounding_box()
    await pg.mouse.move(g['x'] + 4, g['y'] + 4); await pg.mouse.down(); await pg.mouse.move(g['x'] - 200, g['y'] + 900, steps=8); await pg.mouse.up()
    moved = await pg.evaluate("document.getElementById('preview-bar').getBoundingClientRect().bottom<=innerHeight")
    await pg.reload(); await pg.wait_for_timeout(400)
    kept = await pg.evaluate("document.getElementById('preview-bar').classList.contains('placed')")
    expect(moved and kept, "preview bar should stay inside the window and remember its position")

async def test_technique_of_the_day_mode(b):
    for w, h in ((1440, 900), (1100, 760)):
        pg, errors = await page(b, w, h, mobile=False, preview='phone', inspector='1')
        await pg.click('[data-insmode="tod"]'); await pg.wait_for_timeout(150)
        r = await pg.evaluate("""(()=>{const i=document.getElementById('inspector').getBoundingClientRect(),m=document.getElementById('ins-mode');
          const clip=[...document.querySelectorAll('#ins-body td,#ins-body b,#ins-body span,#ins-mode button')].filter(e=>{const q=e.getBoundingClientRect();return q.width&&q.right>i.right-1}).length;
          return {clip, modeFits: m.scrollWidth<=m.clientWidth, tabsHidden: document.getElementById('ins-tabs').hidden,
            items: document.querySelectorAll('.tod-item').length, all: TECHS.length, today: document.querySelector('.tod-hero b').textContent, expected: Engine.techOfDay().name}})()""")
        expect(r['clip'] == 0 and r['modeFits'] and r['tabsHidden'] and r['items'] == r['all'] and r['today'] == r['expected'], f"{w}x{h}: {r}")
        expect(not errors, errors)
        await pg.context.close()
    # every launch technique comes up within one cycle; "Show on Home" forces the card even when a duel would replace it
    pg, errors = await page(b, 1440, 900, preview='phone', inspector='1')
    seen = await pg.evaluate("new Set([...Array(Engine.TOD_SET.length)].map((_, i) => Engine.techOfDay(addDays(new Date(2026, 0, 1), i)).id)).size")
    expect(seen == await pg.evaluate("Engine.TOD_SET.length"), f"rotation covers every launch technique ({seen})")
    await pg.click('[data-insmode="tod"]'); await pg.click('#inspector [data-tod="xy-wing"]'); await pg.wait_for_timeout(300)
    expect('XY-Wing' in await pg.inner_text('#app .duel-card.tip'), "Home shows the previewed technique")
    await pg.click('#inspector [data-tod="today"]'); await pg.wait_for_timeout(300)
    expect(await pg.evaluate("todPreview === null"), "Back to today clears the preview")
    expect(not errors, errors)
