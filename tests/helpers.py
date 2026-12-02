"""Shared helpers for the GridJoy test suite (Playwright, Python)."""
import os, shutil, datetime
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'dist', 'gridjoy.html')
NOANIM = "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}"
FROZEN = datetime.datetime(2026, 12, 2, 10, 30, 0)   # fixed clock for repeatable screenshots

PHONES = {'iPhone SE': (375, 667), 'iPhone 15': (393, 852), 'narrow 330': (330, 700)}
TABLETS = {'iPad portrait': (820, 1180), 'iPad landscape': (1180, 820)}
TABS = ['home', 'daily', 'games', 'leagues:league', 'leagues:friends', 'leagues:global', 'profile', 'settings', 'store']

def chrome_path():
    """Use a system Chrome if CHROME is set or one is found; otherwise Playwright's bundled Chromium."""
    for p in [os.environ.get('CHROME'), '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', shutil.which('google-chrome') or '']:
        if p and os.path.exists(p): return p
    return None

class Check(Exception):
    pass

def expect(cond, msg):
    if not cond: raise Check(msg)

async def page(browser, w, h, setup="loadDemo(); save()", mobile=None, frozen=False, preview='fit', inspector='0'):
    """Open the app at a size with saved data prepared by `setup` (JS). Returns (page, errors)."""
    mobile = w < 700 if mobile is None else mobile
    ctx = await browser.new_context(viewport={'width': w, 'height': h}, is_mobile=mobile, has_touch=mobile)
    pg = await ctx.new_page(); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    if frozen: await pg.clock.set_fixed_time(FROZEN)
    await pg.goto(URL)
    await pg.evaluate(f"{setup}; localStorage.setItem('gridjoy.preview','{preview}'); localStorage.setItem('gridjoy.inspector','{inspector}'); localStorage.removeItem('gridjoy.pvpos')")
    await pg.reload()
    if frozen: await pg.add_style_tag(content=NOANIM)
    await pg.wait_for_timeout(350)
    return pg, errors

async def show(pg, tab):
    name, _, sub = tab.partition(':')
    await pg.evaluate(f"{('leagueTab=%r;' % sub) if sub else ''} showTab('{name}')")
    await pg.wait_for_timeout(300)

OVERFLOW = """(root)=>{const a=document.getElementById('app').getBoundingClientRect();const out=[];
 document.querySelectorAll(root+' *').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&(r.right>a.right+1||r.left<a.left-1))out.push(e.className||e.tagName)});
 document.querySelectorAll(root+' *').forEach(e=>{const s=getComputedStyle(e);if(e.scrollWidth>e.clientWidth+1&&!['visible','hidden','clip'].includes(s.overflowX))out.push('sideways scroll: '+(e.className||e.tagName))});
 return out.slice(0,4)}"""

def launch_args():
    p = chrome_path()
    return {'executable_path': p, 'args': ['--no-sandbox']} if p else {}

async def with_browser(fn):
    async with async_playwright() as p:
        b = await p.chromium.launch(**launch_args())
        try: return await fn(b)
        finally: await b.close()
