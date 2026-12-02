# Architecture

## How it runs

The prototype is one HTML page. Scripts are plain browser scripts (no modules) that share globals, so **order matters**: `src/manifest.json` lists them in load order and the build concatenates them. Styles are also order-sensitive (later rules win), so keep new rules in the file for their area.

- `S` is the saved player state (`core/state.js`), stored in `localStorage` under `gridjoy.prototype.v1`. `load()` merges new defaults and migrates old saves.
- `G` is the current puzzle (`game/setup.js`), saved inside `S.game` so a puzzle survives a reload.
- `render(tab)` (`ui/navigation.js`) redraws a whole tab from `S`. Screens are functions that return HTML (`screens/*.js`).
- Buttons use `data-act="name"`; handlers live in the `ACTIONS` registry (`ui/components.js` and each screen).

## Numbers and rules live in one place

- `core/config.js` (`ECON`) holds every economy number: prices, rewards, limits, multipliers and thresholds.
- `core/rules.js` (`Rules`) holds every reward formula: coins, league points at the finish, XP, hint prices, league rewards and league moves.

The game, the win screen, the Inspector (tables and calculators) and Dev mode all read from these two, so they cannot disagree. To change an amount, change it in config; every screen and explanation updates. `npm run check` and the copy tests fail if a number is typed by hand elsewhere.

| Topic | Where |
|---|---|
| Prices, rewards, limits, multipliers | `core/config.js` |
| Coins, points, XP, hint prices, league rewards (formulas) | `core/rules.js` |
| Level curve, streaks, daily reset, week rollover, streak freezes | `core/progression.js` |
| Who pays for a hint (free sources, tokens, coins, ads) | `game/hints.js` (`hintCost`, `insufficient`) |
| Leagues (6 leagues, weekly groups of 30, settlement) | `screens/leagues.js` (`TIERS`, `leagueStandings`, `settleWeek`) |
| Sudoku generation, grading, solving, hint techniques | `engine/sudoku.js` |
| Fresh puzzles for every game: background worker, ready pool, loader | `game/puzzle-pool.js` |
| Pre-graded puzzles for Academy practice (rebuild with `npm run puzzles`) | `engine/puzzle-bank.js` |

## Leagues in one paragraph

There are 6 **leagues** (Pebble to Diamond). Each week you compete in a **group** of 30 players from your league. At the end of the week your rank is final: the week reward is the base for your rank (100 / 50 / 20 / 0 by default) times your league's multiplier (×1 to ×5); the top 5 move up and the bottom 5 move down (by default; set in `ECON.league`) unless a League shield is active; reaching a league for the first time pays a one-time bonus. Higher leagues have stronger rivals. A week with no points is not ranked.

## Desktop preview tools

`preview/` (device frames, the two-row preview bar, dragging) and `tools/` (Inspector, Dev mode) only appear on desktop browsers. They are not part of the iOS app.

## Wide screens

On two-column pages, `stickCols()` in `ui/layout.js` pins the shorter column under the app bar; if it is taller than the screen it scrolls on its own. Phones have one column and one scroll.

## Changing the design safely

Work with `npm run dev` open. Before finishing, run `npm run check` and `npm test`; AGENTS.md has the full checklist. If the visual test reports changed screens, open `tests/visual/latest` next to `tests/visual/baseline`. If the change is intended, run `npm run test:update-visuals`.
