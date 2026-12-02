# GridJoy prototype

An interactive, single-file HTML prototype of **GridJoy: Sudoku, Blocks & Numbers** (iOS). Everything runs in the browser with no backend; progress is saved in `localStorage`.

## Open it

Open `dist/gridjoy.html` in Chrome or Safari. On a desktop you get the preview tools:

- **Preview bar** (drag it by the dots on its left): device sizes on the first row; sample data, fresh start, theme and the Inspector on the second.
- **Inspector → Explain**: every formula (coins, score, XP, hints, daily and streak, leagues, earn and spend) with live calculators.
- **Inspector → Dev mode**: change real saved data and simulate real wins to test any scenario, including every hint and league outcome.
- **Number Merge** (Games tab, Level 6): slide and merge tiles to reach each level's target (64 to 2048); stuck? undo 3 moves for an ad or coins.
- **Sudoku Rush** (Games tab, Level 3): 2 minutes to solve as many 4×4 and 6×6 Sudokus as you can, with a tutorial, stats and badges.
- **Killer Sudoku** (Games tab): a Sudoku variant with cages, six levels, hints that explain cage logic, and a 3-step how to play.
- **Inspector → Technique of the day**: today's technique, the next 7 days, and every technique the app teaches. "Show on Home" puts any of them on the Home card in the device.

## Develop

```
npm run dev          # http://localhost:5173. Edits in src/ appear on save
```

- **CSS** changes swap in place without a reload, so an open puzzle or sheet stays.
- **JS and markup** changes reload the page, and your progress is kept.
- If a file has a syntax error, the page shows the file and line and keeps the last good build.

Every rebuild also updates `dist/gridjoy.html`. Needs Node 18 or later, no packages.

```
npm run build        # build dist/gridjoy.html once
npm run check        # fast static rules (under 1 s)
npm run puzzles      # rebuild the graded puzzle bank (only after changing how puzzles are graded)
```

**Agents and contributors: read [AGENTS.md](AGENTS.md) first.** It covers the rules, the change-impact matrix, the Definition of Done, and which docs to update.

## Test

```
pip install playwright pillow
python3 -m playwright install chromium
npm test                               # check + every test + pixel comparison
python3 tests/run.py hints leagues     # only some files
npm run test:update-visuals            # accept an intended design change
```

The suite covers:
- layout on every screen size;
- gameplay rewards, hints, leagues and scrolling;
- the preview tools;
- the text people read (no broken values, and numbers follow the config);
- a pixel comparison of 64 screens against `tests/visual/baseline`.

Set `CHROME=/path/to/chrome` to use a specific browser.

## Folder structure

```
AGENTS.md                  how to work on this project (start here)
GridJoy PRD — Sudoku, Blocks & Numbers.md   product spec (PRD)
docs/                      ARCHITECTURE.md, CHANGELOG.md
scripts/                   build.mjs, dev.mjs (live server), check.mjs (static rules), make-puzzles.mjs (puzzle bank)
dist/gridjoy.html          the built prototype (open this)
src/
  index.html               page template
  manifest.json            build order for styles and scripts
  assets/icons.svg         icon sprite
  markup/                  app.html (phone and iPad app), preview-tools.html (Inspector, preview bar)
  styles/
    tokens.css             colours, type, themes
    base.css               shared components
    shell.css              screens, app bar, sidebar, tab bar
    overlays.css           sheets, dialogs, toast, ad, win screen
    screens/               home, level, daily, games, leagues, profile, store, onboarding
    game/                  board.css (play screen), hint.css
    tools/                 preview.css, inspector.css (desktop only)
  scripts/                 loaded in this order:
    engine/sudoku.js
    engine/puzzle-bank.js
    core/config.js           every economy number (ECON)
    core/utils.js
    core/state.js
    core/rules.js
    core/progression.js
    core/settings.js
    ui/feedback.js
    ui/sheets.js
    ui/ads.js
    ui/navigation.js
    game/setup.js
    game/board.js
    game/input.js
    game/hints.js
    game/outcome.js
    game/controls.js
    ui/components.js
    screens/home.js
    screens/level.js
    screens/daily.js
    screens/games.js
    screens/leagues.js
    screens/profile.js
    screens/settings.js
    screens/store.js
    screens/onboarding.js
    ui/layout.js
    preview/device.js
    app/init.js
    tools/inspector.js
    tools/dev-mode.js
    preview/drag-bar.js
scripts/build.mjs          build script
tests/                     run.py and test_*.py, visual/baseline
docs/ARCHITECTURE.md       how the code fits together and where to change things
```
