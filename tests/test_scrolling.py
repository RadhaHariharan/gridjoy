"""Scrolling: pinned short column on wide two-column pages; sheets and the hint panel on small phones."""
from helpers import *

PAGES = ['leagues:league', 'leagues:friends', 'leagues:global', 'daily']

async def test_short_column_stays_pinned(b):
    for name, (w, h, preview) in {'iPad portrait': (1440, 900, 'ipadp'), 'iPad landscape': (1440, 900, 'ipadl'), 'fill 1440': (1440, 900, 'fit'), 'fill 1100': (1100, 760, 'fit')}.items():
        pg, errors = await page(b, w, h, mobile=False, preview=preview)
        for tab in PAGES:
            await show(pg, tab); t = tab.split(':')[0]
            await pg.evaluate(f"document.getElementById('tab-{t}').scrollTop=99999"); await pg.wait_for_timeout(250)
            r = await pg.evaluate(f"""(()=>{{const sc=document.getElementById('tab-{t}'),st=sc.querySelector('.is-stick');if(!st)return null;
              const k=sc.getBoundingClientRect().height/sc.offsetHeight, ab=sc.querySelector('.appbar').getBoundingClientRect(),r=st.getBoundingClientRect(),sr=sc.getBoundingClientRect();
              st.scrollTop=99999; return {{gap:(r.top-ab.bottom)/k, inside:r.bottom<=sr.bottom+1, end:st.scrollTop+st.clientHeight>=st.scrollHeight-2}}}})()""")
            expect(r, f"{name} {tab}: no column pinned")
            expect(6 <= r['gap'] <= 16 and r['inside'] and r['end'], f"{name} {tab}: pinned column {r}")
        expect(not errors, errors)
        await pg.context.close()

async def test_nothing_pinned_on_phones(b):
    pg, _ = await page(b, 393, 852)
    for tab in PAGES + ['profile']:
        await show(pg, tab)
        expect(not await pg.evaluate("!!document.querySelector('.is-stick')"), f"{tab}: phones should have one scroll")

SHEETS = [('difficulty picker', "pickDifficulty()"), ('level', "ACTIONS['level']()"), ('streak freeze', "S.freezes=0;ACTIONS['buy-freeze']()"),
          ('store purchase', "showTab('store');ACTIONS['buy'](document.querySelector('[data-act=buy]'))"), ('league shield', "leagueTab='league';showTab('leagues');S.shield='';ACTIONS['shield']()"),
          ('league result', "S.leagueResult={wk:'2026-11-23',rank:2,n:30,pts:12000,from:3,to:4,outcome:'up',coins:300,bonus:500,seen:false};leagueResultSheet()"),
          ('in-game settings', "showTab('home');newGame(2,{seed:9});openGame();quickSettings()")]

async def test_sheets_fit_small_phones(b):
    for w, h in ((375, 667), (330, 600)):
        pg, errors = await page(b, w, h, "loadDemo(); S.coins=5000; save()")
        for name, js in SHEETS:
            await pg.evaluate("closeSheet(true)"); await pg.wait_for_timeout(120); await pg.evaluate(js); await pg.wait_for_timeout(400)
            r = await pg.evaluate("""(()=>{const a=document.getElementById('app').getBoundingClientRect(),sh=document.getElementById('sheet'),r=sh.getBoundingClientRect();
              const scrolls=[sh,...sh.querySelectorAll('*')].some(e=>e.scrollHeight>e.clientHeight+2&&['auto','scroll'].includes(getComputedStyle(e).overflowY));
              const btns=[...sh.querySelectorAll('.btn')].filter(b=>b.offsetParent);const last=btns[btns.length-1];let ok=true;
              if(last){last.scrollIntoView({block:'nearest'});const q=last.getBoundingClientRect();ok=q.bottom<=a.bottom+1}
              return {fits:r.top>=a.top-1&&r.bottom<=a.bottom+1, clipped:sh.scrollHeight>sh.clientHeight+2&&!scrolls, button:ok}})()""")
            expect(r['fits'] and not r['clipped'] and r['button'], f"{w}x{h} {name}: {r}")
        expect(not errors, errors)
        await pg.context.close()

async def test_hint_panel_scrolls_inside(b):
    pg, _ = await page(b, 375, 667)
    await pg.evaluate("S.freeHintUsed=false; S.coins=500; save(); newGame(2,{seed:12345}); openGame(); openHint(); hintNext(); hintNext()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{const ft=document.querySelector('#hint-panel .hp-foot').getBoundingClientRect(),a=document.getElementById('app').getBoundingClientRect();return {footer:ft.bottom<=a.bottom+1}})()")
    expect(r['footer'], "hint buttons should stay visible on iPhone SE")

async def test_sheet_headers_stay_fixed(b):
    """Every sheet with a title keeps it (and its close button) fixed; only the content below scrolls."""
    pg, errors = await page(b, 375, 667, preview='se')
    cases = {
      'pick difficulty': "pickDifficulty()",
      'game settings': "newGame(2,{seed:5}); openGame(); G.started=true; S.settings.checking='off'; quickSettings()",
      'out of mistakes': "failSheet()",
      'not enough coins': "openHint(); insufficient(60, 3, ()=>{})",
      'academy': "closeHint(); openAcademy()",
      'lesson': "openLesson('x-wing')",
      'lesson without practice': "openLesson('skyscraper')",
      'level': "ACTIONS['level']()",
      'new duel': "ACTIONS['new-duel']()",
      'unlock': "S.pendingUnlock={from:2,to:10}; unlockSheet()",
      'win': "newGame(2,{seed:6}); openGame(); G.started=true; G.time=300; G.values=G.solution.slice(); checkComplete()",
    }
    for name, js in cases.items():
        await pg.evaluate(f"closeSheet(true); S.coins=1000; {js}"); await pg.wait_for_timeout(950 if name == 'win' else 450)
        r = await pg.evaluate("""(async()=>{ const b=document.getElementById('sheet-body'); b.scrollTop=0; await new Promise(r=>setTimeout(r,50));
          const t=()=>document.getElementById('sheet-title').getBoundingClientRect().top, t0=t(); b.scrollTop=9999; await new Promise(r=>setTimeout(r,50));
          return {pinned:!!document.querySelector('#sheet-head #sheet-title') && !!document.querySelector('#sheet-head [data-act="close-sheet"]'), moved:Math.round(t0-t())} })()""")
        expect(r['pinned'] and r['moved'] == 0, f"{name}: {r}")
    expect(not errors, errors)
