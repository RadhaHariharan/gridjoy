"""Layout: every tab on every size fits the screen, with no sideways scrolling and a fixed app bar."""
from helpers import *

async def test_every_tab_fits_every_size(b):
    for dev, (w, h) in {**PHONES, **TABLETS}.items():
        for theme in ('light', 'dark'):
            pg, errors = await page(b, w, h, f"loadDemo(); S.settings.theme='{theme}'; save()")
            for tab in TABS:
                await show(pg, tab)
                bad = await pg.evaluate(OVERFLOW, f"#tab-{tab.split(':')[0]}")
                expect(not bad, f"{dev} {theme} {tab}: content past the screen edge {bad}")
            expect(not errors, f"{dev} {theme}: console errors {errors}")
            await pg.context.close()

async def test_app_bar_stays_put_when_scrolling(b):
    pg, _ = await page(b, 393, 852)
    for tab in TABS:
        await show(pg, tab); name = tab.split(':')[0]
        top = await pg.evaluate(f"(()=>{{const s=document.getElementById('tab-{name}');s.scrollTop=99999;return Math.round(s.querySelector('.appbar').getBoundingClientRect().top-s.getBoundingClientRect().top)}})()")
        expect(top == 0, f"{tab}: app bar moved {top}px when scrolled")
    # full-screen pages outside the tabs: the mini-game lobbies use the same sticky app bar
    for w, h in ((375, 667), (393, 852)):
        pg2, errors = await page(b, w, h, "loadDemo(); S.rush={...S.rush,intro:true,tutorial:true}; S.merge={...S.merge,intro:true,tutorial:true}; S.unlockedEarly.rush=true; S.unlockedEarly.merge=true; save()")
        for name, js in (('Rush lobby', 'openRush()'), ('Merge lobby', 'openMerge()')):
            await pg2.evaluate(js); await pg2.wait_for_timeout(200)
            r = await pg2.evaluate("""(async()=>{ const s=document.querySelector('#app > .screen.active .scroll'), hd=s && s.querySelector('.appbar'); if(!hd) return {header:false};
              s.scrollTop=0; await new Promise(r=>setTimeout(r,50)); const t0=hd.getBoundingClientRect().top; s.scrollTop=99999; await new Promise(r=>setTimeout(r,100));
              return {header:true, scrolls:s.scrollTop>0, moved:Math.round(t0-hd.getBoundingClientRect().top)} })()""")
            expect(r.get('header') and r['scrolls'] and r['moved'] == 0, f"{w}x{h} {name}: header must stay fixed {r}")
        expect(not errors, errors)
        await pg2.context.close()

async def test_new_player_screens(b):
    pg, errors = await page(b, 375, 667, "S=freshState(); S.onboarded=true; save()")
    for tab in TABS:
        await show(pg, tab)
        bad = await pg.evaluate(OVERFLOW, f"#tab-{tab.split(':')[0]}")
        expect(not bad, f"new player {tab}: {bad}")
    expect(not errors, f"console errors {errors}")

async def test_daily_cards_equal_width(b):
    for w in (320, 375, 393, 430):
        pg, _ = await page(b, w, 800)
        await show(pg, 'daily')
        ws = await pg.evaluate("[...document.querySelectorAll('#tab-daily .dl-card')].map(e=>Math.round(e.getBoundingClientRect().width))")
        expect(len(set(ws)) == 1, f"{w}px: Daily cards have different widths {ws}")
        await pg.context.close()

async def test_game_header_aligns_with_board(b):
    for dev, (w, h) in {**PHONES, **TABLETS}.items():
        pg, errors = await page(b, w, h)
        await pg.evaluate("newGame(2,{seed:777}); openGame()"); await pg.wait_for_timeout(300)
        r = await pg.evaluate("""(()=>{const f=document.getElementById('board-frame').getBoundingClientRect(),s=document.querySelector('.g-status').getBoundingClientRect(),
          t=document.querySelector('.g-title').getBoundingClientRect(),l=document.querySelector('.gt-l').getBoundingClientRect(),a=document.getElementById('app').getBoundingClientRect(),
          pad=document.getElementById(document.querySelector('#game.landscape')?'pad-b':'pad-a').getBoundingClientRect();
          return {stats:Math.abs(s.left-f.left)<=2&&Math.abs(s.right-f.right)<=2, titleNextToBack:t.left-l.right<=8, padOnScreen:pad.bottom<=a.bottom+1}})()""")
        expect(all(r.values()), f"{dev}: game header {r}")
        expect(not errors, f"{dev}: {errors}")
        await pg.context.close()
