"""GridJoy test runner.

  python3 tests/run.py                    run everything
  python3 tests/run.py hints leagues      run test files whose name contains these words
  python3 tests/run.py --update-baseline  accept the current look as the visual baseline

Needs: pip install playwright pillow && python3 -m playwright install chromium
Builds dist/gridjoy.html and runs the static checks (scripts/check.mjs) first.
"""
import asyncio, importlib, inspect, os, shutil, subprocess, sys, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import ROOT, Check, with_browser

# Every tests/test_*.py is picked up automatically; the slow pixel comparison runs last.
HERE = os.path.dirname(os.path.abspath(__file__))
FILES = sorted((f[:-3] for f in os.listdir(HERE) if f.startswith('test_') and f.endswith('.py')), key=lambda f: (f == 'test_visual', f))

def build():
    for script in ('build.mjs', 'check.mjs'):   # build, then the fast static checks; stop early if either fails
        r = subprocess.run(['node', os.path.join(ROOT, 'scripts', script)], capture_output=True, text=True)
        print((r.stdout + r.stderr).strip())
        if r.returncode: sys.exit(1)

async def main(args):
    build()
    if '--update-baseline' in args:
        import test_visual
        await with_browser(test_visual.capture)
        shutil.rmtree(test_visual.BASE, ignore_errors=True); shutil.copytree(test_visual.OUT, test_visual.BASE)
        print(f'Baseline updated: {len(os.listdir(test_visual.BASE))} screens'); return 0
    picks = [a for a in args if not a.startswith('-')]
    files = [f for f in FILES if not picks or any(p in f for p in picks)]
    results = []
    async def run_all(b):
        for f in files:
            mod = importlib.import_module(f)
            for name, fn in inspect.getmembers(mod, inspect.iscoroutinefunction):
                if not name.startswith('test_'): continue
                t0 = time.time()
                try: await fn(b); results.append((f, name, None, time.time() - t0)); print(f'  PASS  {f[5:]} · {name[5:].replace("_", " ")}  ({time.time()-t0:.0f}s)')
                except Check as e: results.append((f, name, str(e), 0)); print(f'  FAIL  {f[5:]} · {name[5:].replace("_", " ")}\n        {e}')
                except Exception as e: results.append((f, name, repr(e), 0)); print(f'  ERROR {f[5:]} · {name[5:].replace("_", " ")}\n        {traceback.format_exc(limit=2)}')
    await with_browser(run_all)
    bad = [r for r in results if r[2]]
    print(f'\n{len(results) - len(bad)} passed, {len(bad)} failed')
    return 1 if bad else 0

if __name__ == '__main__':
    sys.exit(asyncio.run(main(sys.argv[1:])))
