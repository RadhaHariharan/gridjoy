# AGENTS.md — GridJoy prototype

The operating manual for any AI agent or developer working in this folder. Read it fully before your first change. It tells you how the project works, what every change touches, how to verify it, and what to write down when you finish.

> **Order of authority.** The user's message in your current session comes first. Then the product spec ([`GridJoy PRD — Sudoku, Blocks & Numbers.md`](<GridJoy PRD — Sudoku, Blocks & Numbers.md>), in the project root). Then this file. Then the code. If they disagree, do not guess: follow the higher one, and point out the conflict in your final message.

---

## 0. Quick start (do this every session)

```bash
npm run dev          # live server: http://localhost:5173 (edits appear on save, no manual build)
npm run check        # static rules, under 1 second. Run it often
npm test             # full suite: build + check + 30 browser tests + 64-screen pixel comparison (~4 min)
```

1. Read this file, then the parts of the product spec [`GridJoy PRD — Sudoku, Blocks & Numbers.md`](<GridJoy PRD — Sudoku, Blocks & Numbers.md>) that relate to your task, then `docs/CHANGELOG.md` (the newest entries) so you know what changed recently.
2. Start `npm run dev` and open the URL. Work with the page open. CSS changes swap in place and JS or markup changes reload with state kept (see §4).
3. Before you write code, find your change in the **change-impact matrix (§9)** and list every place it touches.
4. When you finish, go through the **Definition of Done (§15)** and the **doc updates (§16)**. A task is not done until `npm test` passes and the change log has your entry.

Requirements: Node 18 or later (no npm packages). For tests: Python 3.9+, `pip install playwright pillow`, `python3 -m playwright install chromium`.

---

## 1. What this is

**GridJoy: Sudoku, Blocks & Numbers** is an iOS app, to be built in SwiftUI. This folder is its **interactive HTML prototype**. It is the living design and the behaviour specification: the SwiftUI build copies the screens, flows, numbers and rules from here. So:

- **Everything must be realistic for iOS.** Use native patterns: large-title app bars, bottom sheets, tab bar on iPhone, sidebar on iPad, safe areas, Dynamic Type (senior mode), haptics settings, and reduced motion. Do not use web-only patterns such as hover-only controls, right-click menus, or tiny click targets. Touch targets must be at least 44 pt.
- **It runs with no backend.** State lives in `localStorage`. Rivals, friends and ads are simulated and labelled as such (§13).
- **Two audiences use it:**
  - the person reviewing the design, who uses the app inside the device frame;
  - the person checking the numbers, who uses the desktop **preview tools**: the preview bar, the Inspector, and Dev mode.

  Both must always be correct.

### Product spec

[`GridJoy PRD — Sudoku, Blocks & Numbers.md`](<GridJoy PRD — Sudoku, Blocks & Numbers.md>) (in the project root, under its original name; do not move or rename it) is the product requirements document, owned by the product owner.
- Read the relevant sections before changing a feature.
- If it is missing, or the owner keeps it at another path, ask the user; do not invent requirements.
- If the prototype and the PRD disagree, flag it in your final message and in the change log. Never silently "fix" either side unless the task asks you to.

### PRD alignment (keep this list current)

How the PRD maps to this code:

- **Values.** The PRD's "initial tuning, controlled through Remote Config" values are `ECON` here; `config.js` is the prototype's Remote Config.
- **Formulas.** The PRD's sections *Coin formula*, *Spending coins*, *Player levels and XP* and *Score* are implemented in `Rules`. These match the PRD exactly:
  - the XP curve (`100 + 50(L−1)` per level is the same as the cumulative `100(L−1) + 25(L−1)(L−2)`);
  - speed, accuracy and assists;
  - the score events;
  - hint prices and the ×1.5 surge;
  - freeze, shield, second chance, early unlock and boost prices.
- **Words.** The PRD says "tiers" for Leagues. The product UI deliberately says **League** and **group** (§12), so keep it that way in screens.

Known differences. Do not "fix" these unasked; when a task touches one, ask or follow the user:

| Topic | PRD | Prototype | Status |
|---|---|---|---|
| Default theme | System | Light | user decision (light by default) |
| League week coins | "League placement 50–500" | 20–500 by rank × League multiplier, plus a one-time first-time bonus (100–1,000) | redesigned with the user; PRD not yet updated |

Built ahead of the PRD's schedule: **Number Merge** (mini-game 2, Level 6), **Block Sudoku** (mini-game 8, Level 8, rescue = the PRD's "Rotate or swap a piece") and **Number Match** (mini-game 3, Level 10, the PRD's "Extra row"), each with how to play, a tutorial, a stats card, 3 badges, levels + Endless and XP of 10–30. Mini-game League points follow the PRD Score section: each result capped per game, all mini-games together at most `ECON.miniLeague.dailyCap` a day (`awardMiniLeague`). **Sudoku Rush** (mini-game 1, unlocks at Level 3): how to play, tutorial, stats card, 3 badges and the +30 s boost as the PRD's mini-game rules ask. Not yet done for it: "each game takes its turn in the daily challenge rotation". **Nonogram, Coin Drop Merge, Kakuro, Number Path, Tap in Order and Hidden Sum** (mini-games at Levels 15–40) share one kit (`screens/minikit.js`) with the same parts and each PRD hook. **Killer Sudoku** (PRD P2 "Variants"), as a Sudoku variant that shares the Sudoku screen, levels, hints and rewards. It has its own level ladder (`Killer.SPEC`): Killer difficulty comes from cage logic and fewer starting numbers, not from the classic X-Wing scale.

When you build one of these, put its numbers in `ECON`, update the Inspector and Dev mode (§7, §8), and move the row out of this table in the same change.

---

## 2. Non-negotiable rules

| # | Rule | Why |
|---|---|---|
| R1 | **Every economy number lives in `src/scripts/core/config.js` (`ECON`).** That covers prices, rewards, limits, multipliers and thresholds. Logic and the text people read (screens, sheets, toasts, Inspector, Dev mode) must read the number from there. Never type `150`, `"10 free hints"` and so on by hand. | One edit must change the logic and every sentence. `npm run check` (rule `econ`) and `test_copy · text follows config` enforce this. |
| R2 | **Every reward formula lives in `src/scripts/core/rules.js` (`Rules`).** The game, the win screen, the Inspector calculators and Dev mode all call `Rules.*`. Never re-implement a formula anywhere else. | The calculators and the real game can never disagree. |
| R3 | **Edit `src/`, never `dist/`.** `dist/gridjoy.html` is generated by the build and is overwritten on every build. | Changes made in dist are lost. |
| R4 | **Never delete files.** Move anything unwanted into `_to_delete/` (create it if needed) and say so in your final message. | The user's folder may not allow deletes, and they decide what goes. |
| R5 | **Terminology** (§12): **League** is one of the 6 levels (Pebble → Diamond); **group** is the weekly 30 players. Never say "tier" in text people read (code identifiers like `S.tier`/`TIERS` are fine). | This confused the product before. `npm run check` rule `copy` blocks it. |
| R6 | **No visible scrollbars, one scroll per region.** Phones have one page scroll. On two-column iPad/desktop pages, the shorter column is pinned (§10). | A design rule the user set. |
| R7 | **Every screen at every size** (§10) must have: no sideways overflow, no clipped text, and nothing hidden under the app bar, tab bar or home indicator. | Tests cover this; your change must not need an exception. |
| R8 | **Honest prototype** (§13): purchases, ads and rivals are simulated and visibly labelled; nothing pretends to be real money or real people. | Trust, and App Store rules. |
| R9 | **State changes are backward compatible.** Add new fields to `freshState()`; migrate old saves in `load()`; never rename or delete a saved key without a migration. | Reviewers have saved progress; a bad save shows a blank app. |
| R10 | **No dependencies, no frameworks, no modules.** Plain HTML/CSS/JS, classic scripts that share globals, in manifest order. | It must open by double-clicking a single file, and it maps 1:1 to SwiftUI views. |
| R11 | **Visual changes are deliberate.** If the pixel test fails, look at every changed screen. Accept a new baseline only for screens you meant to change, and list them in the change log. | The baseline is the only thing guarding the 64 reference screens. |
| R12 | **Leave it better or equal.** No `console.log`, `debugger`, commented-out code, TODO placeholders, dead CSS or unused functions. | `npm run check` blocks the obvious cases; review the rest yourself. |
| R13 | **The player guide must match the game.** Settings → How GridJoy works (`screens/guide.js`) explains how coins, XP, League points, hints, streaks and every game work. When you add, change or remove a game mechanic (a reward, a way to earn or spend, a cap, a game or mode, a hint or League rule), update the matching topic in the same change. Read numbers from `ECON`/`Rules`, never type them. | Players learn the game from it; a stale guide teaches the wrong rules. `test_guide · guide follows config` and `copy · rendered text is clean` check it. |

---

## 3. Repository map

```
AGENTS.md                 this file (CLAUDE.md points here)
GridJoy PRD — Sudoku, Blocks & Numbers.md   product spec (PRD; owned by the product owner; keep its name and place)
README.md                 human quick start
package.json              npm scripts only (no dependencies)
docs/
  ARCHITECTURE.md         short architecture overview for humans
  CHANGELOG.md            what changed, newest first; every task adds an entry
scripts/
  build.mjs               src → dist/gridjoy.html (exports buildHtml for the others)
  dev.mjs                 live dev server with CSS hot-swap and auto-reload
  check.mjs               fast static rules (manifest, syntax, econ literals, copy, actions, storage keys…)
  make-puzzles.mjs        npm run puzzles: rebuilds src/scripts/engine/puzzle-bank.js (graded puzzles)
dist/gridjoy.html         generated single-file prototype; open it directly or share it
src/
  index.html              page template with placeholders (@styles, @scripts, @include)
  manifest.json           ORDER of style and script files; the build follows it exactly
  assets/icons.svg        SVG sprite; use with ic('name', size)
  markup/app.html         static shell: device, screens, app bars, tab bar, sidebar, sheets
  markup/preview-tools.html  desktop-only: preview bar, Inspector shell
  styles/                 tokens → base → shell → overlays → screens/* → game/* → tools/*
  scripts/                see §5 for load order and responsibilities
tests/
  run.py                  runner (finds every test_*.py automatically; visual runs last)
  helpers.py              page(), show(), expect(), sizes, frozen clock
  test_*.py               the suite (§14)
  visual/baseline/        64 reference screenshots (committed)
  visual/latest/          screenshots from the last run (ignored by git)
_to_delete/               files waiting for the user to delete (never delete yourself)
```

---

## 4. Development loop

`npm run dev` starts `scripts/dev.mjs`, a zero-dependency server that watches `src/` (debounced, 80 ms).

| You save… | The page… | State |
|---|---|---|
| a `.css` file | swaps styles in place, without reloading | everything kept: the open sheet, the puzzle, scroll |
| a `.js`, `.html`, `.svg` or `manifest.json` | reloads | kept: `S` and the current puzzle are in localStorage, and scroll positions of elements with an `id` are restored |
| something that does not parse, or a missing file | shows a red overlay naming the **file:line**; the page keeps the last good build | kept |

- Each successful rebuild also rewrites `dist/gridjoy.html`, so the file is always current.
- The reload client is injected only into served pages and never into dist; tests check this.
- Options: `PORT=5200 npm run dev`, or `npm run dev -- --open` to open the browser.
- If port 5173 is busy, the next free port is used.

Useful console helpers on the dev page (all globals):

| Helper | What it does |
|---|---|
| `loadDemo(); save(); render(curTab)` | load the sample player |
| `S = freshState(); save(); location.reload()` | start fresh |
| `showTab('leagues')`, `leagueTab = 'friends'; render('leagues')` | navigate |
| `newGame(2, {seed: 5}); openGame()` | start a Medium puzzle with a fixed seed |
| `Rules.coins({...})`, `Rules.hintPrice(level, step, paid)` | try a formula |
| `setInspector(true)` | open the Inspector |

---

## 5. Architecture

### 5.1 How it runs
- `src/index.html` is a template. The build replaces `<!-- @styles -->`, `<!-- @scripts -->` and every `<!-- @include path -->`, in the order given by `src/manifest.json`.
- Scripts are **classic scripts sharing one global scope**: a `const` declared in an earlier file is visible to later files.
  - A function may *call* something defined later, as long as the call happens after load.
  - Top-level code may only *use* things defined earlier. Using a `let`/`const` before its line throws a TDZ error, which blanks the app. This happened once with `insMode`.
- CSS order is the cascade: a later file wins at equal specificity. Put a rule in the file for its area (§10.4); do not fix order problems with `!important`.

### 5.2 Script load order and responsibilities (`manifest.json`)

| # | File | Owns |
|---|---|---|
| 1 | `engine/sudoku.js` | `Engine`: generator (`generate` picks a bank puzzle by seed and disguises it; `generateGraded` searches, used only by `npm run puzzles`), grader (`grade`: hardest step needed, 0–5; names in `GRADES`), solver, hint finder (`explain`: singles, then Pointing Pair, Naked Pair, Hidden Pair, Box-Line Reduction, Naked Triple, Hidden Triple, X-Wing, Swordfish, XY-Wing, Coloring, Chains (X-Chain) on a candidate grid, starting from the player's notes; `FINDERS` easiest first), `LEVELS`, `TECHNIQUES`, rng/hash |
| 1a | `engine/killer.js` | `Killer` (from `makeKiller(Engine)`): cages over a full grid, `SPEC` (Killer's own level ladder: cage sizes, grade range, starting numbers, `desc`), `generate`, `grade`/`explain` via the engine's `ext` finders (Cage combination incl. cage-forced digits, Rule of 45 with 1 or 2 cells). UI-free; the puzzle worker runs it too |
| 1c | `engine/mini.js` | `Mini` (from `makeMini(Engine)`): 4×4 and 6×6 Sudokus for Sudoku Rush (`generate(n, seed, keep)`: one solution, solvable by singles). UI-free |
| 1d | `engine/merge.js` | `Merge` (from `makeMerge(Engine)`): Number Merge board rules: `start`, `move(state, dir)` (slides, merges once per pair, spawns a 2 or 4 deterministically per seed and move), `canMove`, `maxTile`. UI-free |
| 1e | `engine/match.js` | `Match` (from `makeMatch(Engine)`): Number Match rules on a 9-wide board in reading order: `canPair` (equal or sum 10, nothing but cleared cells between along a row, column, diagonal or reading order), `pair` (removes cleared rows), `addNumbers`, `findPair`, and `generate(rows, adds, seed)`, which keeps only boards a simple player clears within the adds. UI-free |
| 1f | `engine/block.js` | `Block` (from `makeBlock(Engine)`): Block Sudoku rules on a 9×9 board: 25 piece `SHAPES`, `rotate`, `fitsAt`/`fitsAnywhere`, `place` (clears full rows, columns and 3×3 boxes; scores cells, units and combos), `tray(seed, board, fit)` (3 pieces from a seed; `fit` keeps only pieces that fit, for swaps), `stuck`, `rotationHelps`. UI-free |
| 1g | `engine/tap.js` | `Tap.layout(n, seed)`: a shuffled order of 1…n² for Tap in Order. UI-free |
| 1h | `engine/coin.js` | `Coin` (from `makeCoin(Engine)`): Coin Drop Merge jar rules: `start(C, seed)`, `drop(C, state, col)` (falls, merges touching equal coins, chains; returns `{state, gained, merges}`), `canDrop`, `full`, `removeTop` (the hook), `nextValue` (never more than an eighth of the biggest coin). UI-free |
| 1i | `engine/nono.js` | `Nono` (from `makeNono(Engine)`): Nonogram `runs`, `clues`, `solveLine` (all placements of a line's runs), `solvable` (line logic alone finishes it), `generate(n, seed)` (mirrored pictures kept only if line logic solves them). UI-free |
| 1j | `engine/path.js` | `Path` (from `makePath(Engine)`): Number Path `line(n, r)` (a random line through every cell), `count(n, clue, limit)` (the solver, pruned by distance and parity), `generate(n, share, seed)` (shows about `share` of the numbers, adds more until there is exactly one answer, hides any that aren't needed). UI-free |
| 1k | `engine/kakuro.js` | `Kakuro` (from `makeKakuro(Engine)`): `pattern` (symmetric black cells; every white cell in runs of 2–9), `fill`, `runs`, `solve(N, cells, fixed, limit)` (fewest-choices-first with digit sets per run), `generate(n, seed)` (shows given cells until exactly one answer). UI-free |
| 1l | `engine/sum.js` | `Sum` (from `makeSum(Engine)`): Hidden Sum `generate(n, target, seed)` (random connected groups of 2–5 cells, numbers 1–9 adding up to the target), `split(n, target, vals, taken)` (finds a split of the cells left, or null), `connected`, `nbrs`. UI-free |
| 1b | `engine/puzzle-bank.js` | `PUZZLE_BANK`: 200 pre-graded puzzles per difficulty (the script is deterministic, so existing entries keep their index and saved Academy progress stays valid), generated by `scripts/make-puzzles.mjs`. Never edit by hand |
| 2 | `core/config.js` | **`ECON`**: every economy number (see §6) |
| 3 | `core/utils.js` | `$`, `$$`, `LV` (= `Engine.LEVELS`), `nf` (number format), `dayKey`, `addDays`, `fmtShort`, `fmtMS`… |
| 4 | `core/state.js` | `KEY`, `DEFAULT_SETTINGS`, `freshState()`, `load()` (merge + migrations), `save()`, `S`, `DIFF_COLORS` |
| 5 | `core/rules.js` | **`Rules`**: speed, accuracy, assists, coins, finishScore, xp, leagueReward, tierMove, hintPrice, isPerfect |
| 6 | `core/progression.js` | XP curve (`xpAt`, `levelInfo`, titles), streak, `applyFreezes`, week keys, `MINI` games, `UNLOCKS` |
| 7 | `core/settings.js` | applies theme, accent, senior mode, board theme, number font, motion to the document |
| 8–11 | `ui/feedback.js`, `ui/sheets.js`, `ui/ads.js`, `ui/navigation.js` | toast and haptics, `openSheet`/`closeSheet`/`confirmSheet`, simulated ads (`showAd`), `render(tab)`/`showTab`/`curTab`/`prevTab` |
| 12 | `game/setup.js` | `G`, `newGame(level, opts)`, `openGame`, `saveGame`, Relax/practice/replay modes |
| 13 | `game/board.js` | `renderGame()`: board, number pad, app bar (best time, timer, pause/restart/settings icons), hint-button badge |
| 14 | `game/input.js` | placing numbers, notes, mistakes, live scoring (combo, rows/boxes, digits; numbers from `ECON.score`), undo/redo, pause (`setPaused`) |
| 15 | `game/hints.js` | hint panel and ladder, `hintCost` (who pays), `insufficient` sheet, ad hints (`AD_HINTS_PER_DAY`, `adHintsLeft`) |
| 16 | `game/outcome.js` | win screen (uses `Rules`), mistake limit / second chance, `restartGame`, level-up coins, records |
| 17 | `game/controls.js` | difficulty picker, the delegated `data-act` click dispatcher, quick settings, keyboard |
| 18 | `ui/components.js` | `ACTIONS = {}` registry, `avatar`, shared fragments |
| 18b | `game/puzzle-pool.js` | Fresh puzzles: a background worker (built from `makeEngine`) runs `Engine.generateGraded`; `S.pool` keeps `POOL.perLevel` ready per difficulty (`fillPool` on app open and after each game); `beginGame` (called by `startGameFlow`) takes one instantly or shows the animated loader (`showPuzzleLoader`). Daily and duels are made on demand from their seed (same for everyone); today's daily is kept in `S.dailyPuzzle`. Must load after `ui/components.js` (`ACTIONS`). |
| 19 | `screens/home.js` | Home: greeting, continue card, difficulty towers, daily and duels strip, trophy strip, League card |
| 20 | `screens/level.js` | Level and XP screen: progress, XP sources, the unlock road |
| 21 | `screens/daily.js` | Daily: today's card, streak card and chain, freeze pill and sheet, month calendar, trophy |
| 22 | `screens/games.js` | Mini-games: list, locks, early unlock, boosts |
| 23 | `screens/leagues.js` | `TIERS`, `leagueStandings`, `leagueData`, `settleWeek`, League/Friends/Global tabs, result sheet, shield, floating rank row |
| 24 | `screens/profile.js` | Profile: name, stats, League line, badges, trophy cabinet, rename, Technique Academy card (`academyProfileCard`: mastery per difficulty, next step, one row of badges); skill profile (Technique = Academy mastery + `S.techSeen`) |
| 24c | `screens/rush.js` | Sudoku Rush (mini-game 1): lobby (stats card, 3 badges, scoring), how to play (3 slides), a guided untimed tutorial grid, the timed run (`RUSH`: countdown, HUD, auto-advancing input, −`wrongPenalty` s, size-up to 6×6), the once-per-run +`boostSeconds` boost (ad or coins), results with `Rules.rushRewards`. Stats in `S.rush`; a run is not saved |
| 24d | `screens/merge.js` | Number Merge (mini-game 2): lobby (Continue, 6 levels with targets, stats card, 3 badges), how to play (3 slides), a tutorial board (reach 16), Endless (`MG_ENDLESS`, open once all levels are cleared), the board (sliding and merge animations, swipe and arrow keys), undo the last 3 moves for an ad or coins (up to 3 a game, offered when out of moves), level cleared (`Rules.mergeRewards`), results. The board in progress is saved in `S.merge.game` |
| 24e | `screens/match.js` | Number Match (mini-game 3): lobby (Continue, 6 levels + Endless, stats card, 3 badges, scoring), how to play (3 slides), a tutorial board, play (tap two numbers; add numbers; 3 free hints a game; the board scrolls inside its own area), the Extra row hook (ad or coins, up to 3 a game) when out of pairs and adds, level cleared, results. Board in progress in `S.match.game` |
| 24f | `screens/block.js` | Block Sudoku (mini-game 8): lobby (Continue, 6 score targets + Endless, stats card, 3 badges, scoring), how to play (3 slides), a tutorial board, play (drag a piece onto the board with a drop preview, or tap a piece then a cell; clears flash; tray refills after 3), the rescue hook when no piece fits (rotate the pieces or 3 new pieces, ad or coins, up to 3 a game), level cleared (next level or keep playing), results with League points by score. Board in progress in `S.block.game` |
| 24g | `screens/minikit.js` | **The mini-game kit** shared by the six games below: `mkRegister(id, def)` (def: art, how, chip, levelSub, rules, hook*, make, tutorial, board, bind, paint, hud, help, check, cells/points, hook, rescue, onWin/onOver, solve/lose for Dev mode), the lobby (Continue, 6 levels + Endless, stats card, 3 badges, scoring, help rows), how to play (3 slides), first-visit tutorial, play (HUD, stage, hook button, End game or Restart), `mkMoved` / `mkMistake` / `mkSolved`, the hook sheet (ad or coins, up to `hook.perGame`), the rescue when a game is lost, `mkWin` (Rules.miniRewards + League) and `mkOver` (Endless: Rules.miniEndlessRewards + League). `MK` is the game in progress, saved in `S.<id>.game`; `MK_IDS` lists the six games |
| 24h | `screens/tap.js` | Tap in Order: tap 1…n² on a shuffled grid against par; a wrong tap adds `penalty` seconds; Endless rounds must finish within `endless.limit`; the hook is "Double coins" after a level win |
| 24i | `screens/coin.js` | Coin Drop Merge: tap a column to drop the next coin; make the level's coin; the hook removes the top coin, also offered when the jar is full |
| 24j | `screens/nono.js` | Nonogram: tap or drag to fill, ✕ mode to cross; a wrong cell costs a life and is corrected; finished lines cross out the rest; the hook reveals a row (also the rescue, with 1 life back) |
| 24k | `screens/path.js` | Number Path: drag from the end of the line (or arrow keys); drag back or tap the line to undo; steps onto a shown number that doesn't fit are refused with the reason; the hook draws the next 3 steps after undoing any wrong part |
| 24l | `screens/kakuro.js` | Kakuro: tap a cell, then 1–9 (pad or keys); a digit already in the run is refused for free; another wrong digit costs a life; the hook fills a run (also the rescue, with 1 life back) |
| 24m | `screens/sum.js` | Hidden Sum: tap or drag touching cells; a group is taken when it hits the target; over the target is refused for free; a group that leaves the rest unsplittable costs a life; the hook reveals one group (also the rescue) |
| 24b | `screens/academy.js` | Technique Academy: lesson sheets (rule, how to spot, worked example on a mini board), practice puzzles from `Engine.practiceSet`, progress in `S.academy`, `academyRecord` (called by `finishGame`) |
| 25 | `screens/settings.js` | Settings screen and options (including the About GridJoy section); `loadDemo()` (sample player); reset |
| 25b | `screens/guide.js` | **How GridJoy works** (Settings → About GridJoy): the player guide to coins, XP and levels, League points, hints, the daily and streaks, Killer and mini-games, and fair play. Every number is read from `ECON`, `LV`, `TIERS`, `LOGIN`, `UNLOCKS`, `MINI` or `Rules`. **Update it whenever a game mechanic is added, changed or removed** (§2 R13) |
| 26 | `screens/store.js` | Store: `THEMES`, `FONTS`, coin packs, `SKUS`, Premium, `LOGIN` rewards, freeze/shield rows, ad coins |
| 27 | `screens/onboarding.js` | first-run onboarding flow |
| 28 | `ui/layout.js` | `stickCols()` pinned columns, layout on resize |
| 29 | `preview/device.js` | `DEVICES` (se, phone, ipadp, ipadl, fit), device frame, simulated safe areas, preview-bar buttons |
| 30 | `app/init.js` | boot: load → apply settings → first render → onboarding |
| 31 | `tools/inspector.js` | Inspector shell, Explain tabs (`insLive`, `insCoins`, `insScore`, `insXP`, `insHints`, `insDaily`, `insLeagues`, `insStore`), calculator state `IC` |
| 32 | `tools/dev-mode.js` | Dev mode cards and `DEV_ACTIONS` |
| 33 | `preview/drag-bar.js` | dragging the preview bar (position saved in `gridjoy.pvpos`) |

Each file begins with a one-line `/* description */` header. Keep it accurate when a file's role changes (`npm run check` requires a header).

### 5.3 State
- **`S`** is the saved player state. It is stored as JSON in `localStorage['gridjoy.prototype.v1']`. Call `save()` after every change.
- **`G`** is the current puzzle. `saveGame()` keeps one unfinished game per mode in `S.saved.classic` / `S.saved.killer` (so starting Killer never replaces a Classic game) and mirrors the most recent one into `S.game` (Home's Continue). `resumeGame(mode)` resumes a mode's game; `startGameFlow` only asks before replacing a game of the same mode.
- **`freshState()`** gives the default for every field: `coins: ECON.startCoins`, `xp`, `stats`, `dailyDone`, `frozen`, `freezes`, `weekKey`, `weekScore`, `tier`, `bestTier`, `tierHistory`, `leagueResult`, `shield`, `owned`, `equip`, `premium`, `premHints`, `academy` (technique id → `{ done: ['level:bankIndex', …] }`), `techSeen` (technique name → solved puzzles that needed it), `skillLog` (day → the 4 skill values after that day's last solve; kept for `ECON.skillTrendDays`), `pool` (key → ready fresh puzzles `[{puzzle, solution, seed, cages?, cageOf?}]`; keys `'0'`–`'5'` Classic, `'k0'`–`'k5'` Killer once `killerOn`), `killerOn`, `lastKiller`, `killerIntro` (how-to-play seen), `dailyPuzzle` (`{dayKey, puzzle, solution}`, today's daily once made), `rush` (`{intro, tutorial, runs, best, puzzles, bestPuzzles, flawless}`), `match` (`{intro, tutorial, games, cleared, unlocked, bestScore, rowsBest, clean, game, endlessBest, endlessGames}`), `block` (`{intro, tutorial, games, cleared, unlocked, bestScore, comboBest, clean, game, endlessBest, endlessGames}`), `miniLeague` (`{day, used}`: mini-game League points given today), `merge` (`{intro, tutorial, games, cleared, unlocked, bestScore, bestTile, clean, game, endlessBest, endlessGames}`; `game` = the board in progress, level −1 = Endless), `pendingUnlock` (`{from, to}` levels; Home shows the one-time "New at Level N" sheet, `unlockSheet`), and so on.
- These fields are added lazily: `hintTokens`, `adHints {day, used}`, `devLearner`, `freezeCheck`, `freezeUsed`, `weekBump` (Dev mode's simulated week end), `premFreezeWeek` (Monday of the week Premium's free freeze was given). Puzzle fields on `G`: `variant` (`'killer'` or null), `cages`, `cageOf` (Killer), `academy`, `bankIdx` (Academy practice), `boardCheckAt` (play time of the last Check my board).
- **`load()`** merges `{...freshState(), ...saved}` and `settings` with `DEFAULT_SETTINGS`, then runs migrations: `themeMigrated`, a `tier` from old `devTier`/demo saves, and `bestTier`.
- **Storage keys.** Only these exist; `npm run check` rule `storage` blocks others.

  | Key | Holds |
  |---|---|
  | `gridjoy.prototype.v1` | `S` |
  | `gridjoy.preview` | the chosen device |
  | `gridjoy.inspector` | `'1'` or `'0'` |
  | `gridjoy.pvpos` | the preview bar position |

  The dev server also uses `sessionStorage['gridjoy.dev.scroll']`, only on served pages.

**To add a field:**
1. Add it to `freshState()`.
2. If old saves need a value derived from existing data, migrate in `load()`.
3. Set it in `loadDemo()` (screens/settings.js) if the sample player should show it.
4. Add a Dev mode control if it affects a scenario people test (§8).
5. Note it in §5.3 of this file.

### 5.4 Rendering and actions
- `render(tab)` rebuilds a whole tab from `S`. Screens are pure functions that return HTML strings, plus event wiring after insertion. Do not keep UI state in the DOM; keep it in `S` or in a small module-level `let` (for example `leagueTab`, `calOffset`, `insTab`).
- **Buttons** declare `data-act="name"`. One delegated click listener (`game/controls.js`) first checks the game's own actions (undo, redo, erase, notes, hint, hint-next, hint-close, resume, restart, newpick, pz-home, close-sheet), then `ACTIONS[name](el, event)`. Register new actions in the screen file as `ACTIONS['my-action'] = (el, e) => {…}`. `npm run check` rule `action` fails if a `data-act` has no handler.
- Tab buttons use `data-tab`.
- **Sheets:** use `openSheet(html)`, `confirmSheet({title, body, ok, onOk})` and `closeSheet(instant?)`. Sheets must fit an iPhone SE (`test_scrolling · sheets fit small phones`).
  - Start every titled sheet with `sheetHead(title, sub, { back, backLabel })`. `openSheet` moves that row into the fixed `#sheet-head`, so the title and close button never scroll (`test_scrolling · sheet headers stay fixed`). A hero sheet can do the same by giving its first element the `sh-head` class (see the win screen). Don't put a title or close button anywhere else in a sheet.
- **Headers never scroll away.** Every tab and every full-screen page (for example the mini-game lobbies) starts its `.scroll` with the shared `appbar({ title, sub, left, right })`. It is sticky, and `ui/navigation.js` adds the hairline once you scroll. Don't build a page header any other way. Sheets use `sheetHead` (above). Covered by `layout · app bar stays put when scrolling` and `scrolling · sheet headers stay fixed`.
- **Toasts:** `toast('text')`, short and in sentence case.

### 5.5 Layout system
- `#app` is a size container (`container-type: size; container-name: app`). **Use `@container app (…)` queries, not `@media`**, for app layout. The app is rendered inside a scaled device frame, so the viewport is not the device.
- App breakpoints (container width):

  | Width | Layout |
  |---|---|
  | below 360 | narrow phone |
  | below 700 | phone (one column, tab bar) |
  | 700 and up | two columns and sidebar (iPad) |
  | 900, 1100 | wider content steps |
  | 640 | specific components |

  Height: `max-height: 700px` is the short-phone (iPhone SE) adjustment.
- `@media` is used only for the desktop preview chrome (1439, 1180, 1099 and 760).
- Safe areas are simulated: `--sim-top`/`--safe-top` and the bottom inset come from `DEVICES` (notch, Dynamic Island, home indicator). Always pad with these variables, never fixed pixels.
- **Pinned columns** (`stickCols()` in `ui/layout.js`), on two-column pages:
  - the shorter column gets `.is-stick` and stays under the app bar;
  - if it is taller than the visible area, it scrolls inside itself;
  - its max-height subtracts trailing content and divides by the preview scale factor `k = rect.height / offsetHeight`;
  - phones never pin.

### 5.6 Desktop preview tools (not part of the iOS app)
- **Preview bar** (`markup/preview-tools.html`, `preview/device.js`, `preview/drag-bar.js`). It has two rows:
  - row 1: device sizes (iPhone SE, iPhone 15, iPad portrait, iPad landscape, Fill window);
  - row 2: Load sample data, Fresh start, Dark/Light, Inspector.

  It can be dragged; the position is saved, and it is clamped to the window.
- **Inspector** (`tools/inspector.js`) is a right-side panel with three modes: **Explain**, **Dev** and **Technique of the day**. See §7, §8 and §8.1.
- These tools show only on desktop-size windows. They must never cover the device. `test_tools · inspector fits every window` checks 1440, 1280 and 1100 widths with every device.

---

## 6. Single sources of truth

| What | Where | Read it as |
|---|---|---|
| Economy numbers (prices, rewards, limits, multipliers, thresholds) | `core/config.js` → `ECON` | `ECON.freeze.cost`; in the Inspector the alias `E` = `ECON` |
| Reward formulas | `core/rules.js` → `Rules` | `Rules.coins(o)`, `Rules.hintPrice(l, step, paid)` |
| Difficulty data (name, givens, par minutes, base coins, mult, XP, technique, `grade`) | `engine/sudoku.js` → `Engine.LEVELS` (alias `LV`) | `LV[i].par` |
| Difficulty colours | `core/state.js` → `DIFF_COLORS` (Beginner `#38BDF8`, Easy `#22C55E`, Medium `#EAB308`, Hard `#F97316`, Expert `#EF4444`, Master `#A855F7`) | pass to CSS as `style="--lv:${DIFF_COLORS[i]}"` |
| Leagues (name, colours, reward mult, first-time bonus, rival strength, rivals label) | `screens/leagues.js` → `TIERS` (6 entries) | `TIERS[S.tier]` |
| Level curve, titles, unlocks | `core/progression.js` → `xpAt`, `levelInfo`, `titleFor`, `UNLOCKS`, `MINI` | |
| Store catalogue (board themes, fonts, coin packs, Premium SKUs, login rewards) | `screens/store.js` → `THEMES`, `FONTS`, `SKUS`, `LOGIN` | |
| Settings and defaults | `core/state.js` → `DEFAULT_SETTINGS`; options in `screens/settings.js` | |
| Sample player | `screens/settings.js` → `loadDemo()` | |
| Colours, type, spacing, radii, themes | `styles/tokens.css` (CSS custom properties per `data-theme`) | `var(--accent)` |

### `ECON` at a glance (keep this table in sync with config.js)

| Key | Value | Meaning |
|---|---|---|
| `startCoins` | 200 | new player's coins |
| `daily` | coins 30, xp 50, byWeekday [4,1,2,2,3,2,3] | daily puzzle reward; difficulty by weekday, Sunday first (Easy Monday … Expert Sunday), read through `dailyLevel(day)` |
| `firstSolveXp` | 20 | first solve of the day |
| `perfectXpMult` | 1.25 | XP for a Perfect solve |
| `levelUpCoins` | 50 | per level gained |
| `streak` | bonusFrom 7, bonusMult 1.1 | coin bonus with a streak of 7+ days |
| `freeze` | cost 150, max 2, maxGap 2, premiumPerWeek 1 | streak freeze price, how many you can hold, days one gap can cover, free freezes a week for Premium (`premiumWeeklyFreeze`) |
| `shield` | cost 200 | League shield for the current week |
| `trophy.monthlyTarget` | 20 | dailies for the monthly trophy |
| `secondChance` | 50 | coins to continue after the mistake limit |
| `confirmSpendOver` | 100 | spends above this ask to confirm (`spendCoins` in ui/sheets.js); smaller ones are one tap |
| `boardCheck` | cost 20, everyMin 5 | Check my board: price, minutes of play between checks (per puzzle) |
| `milestones` | from 50, every 5, coins 250 | after Level 50, every 5 levels pay coins and an avatar frame (`FRAMES`, `grantLevels`) |
| `duel` | rematchSameSeed 20, xpWin 30, xpLoss 10, penaltySeconds 30 | rematch on the same puzzle (a fresh puzzle is free); XP for a duel result; seconds added per mistake or hint |
| `adCoins` | amount 25, perDay 5 | Store "watch an ad" |
| `miniGames` | unlockEarly 1000, boostCoins 40 | mini-game early unlock; boost without the ad |
| `inviteCoins` | 200 | shown only; not active in the prototype |
| `coins.speed` | `[[.5,1.5],[.75,1.3],[1,1.15],[∞,1]]` | time ÷ par at most → multiplier |
| `coins.accuracy` | none 1.2, few 1 (up to 2), many .9 | capped at 1 after a restart or in Relax |
| `coins.assists` | technique .1, answer .2, autoNotes .2, floor .5 | subtracted from 1 |
| `coins.farmCap` | maxLevel 1, after 10, mult .5 | Beginner/Easy pay half after 10 solves at that level today |
| `score` | perNumber 10, comboStep .1, comboMax 5, comboWindowS 15, unit 50, digit 30, mistake 20, perfectMult 1.2 | League points while playing |
| `skillTrendDays` | 30 | Profile skill profile trend window (days) |
| `intro` | simpleWins 5 | a player's first solves show a simple reward summary on the win sheet (details on tap) |
| `merge` | size 4, targets [64…2048], coins [5, 8, 12, 16, 22, 30], xp {base 10, per 4, max 30}, undo {moves 3, perGame 3}, fourChance .1, tutorialTarget 16, replay {coinShare .25, xp 10}, endless {minScore 1000, coinsPer 1000, coinCap 20, xp {base 10, perDoubling 5, from 256, max 30}}, league {base 50, per 40, endlessPer 40, endlessCap 300} | Number Merge: board size, level targets, coins and XP for a first clear (PRD 10–30 XP), replay rewards, Endless rewards (coins by score, XP by biggest tile), undo boost (priced with `miniGames.boostCoins`), chance a new tile is a 4 |
| `match` | levels [[3,5]…[8,3]] (rows, adds), points {pair 10, row 25, clear 100}, coins [6…26], xp {base 10, per 4, max 30}, replay {coinShare .25, xp 10}, hints 3, extra {perGame 3}, endless {rows 6, adds 3, refill 4, minScore 100, coinsPer 100, coinCap 20, xp {base 10, per 2, every 200, max 30}}, league {base 60, per 35, endlessPer 5, endlessCap 300} | Number Match: level boards, scoring, rewards (first clear, replay, Endless), free hints, the Extra row boost (priced with `miniGames.boostCoins`), League points per result |
| `block` | targets [150, 300, 500, 800, 1200, 1800], points {cell 1, unit 18, combo 10}, coins [6…26], xp {base 10, per 4, max 30}, replay {coinShare .25, xp 10}, rescue {perGame 3}, endless {minScore 200, coinsPer 200, coinCap 20, xp {base 10, per 2, every 500, max 30}}, league {per 5, cap 400} | Block Sudoku: level score targets, scoring, rewards (first clear, replay, Endless), the rotate or swap rescue (priced with `miniGames.boostCoins`), League points by score when a game ends |
| `nono` | levels [5, 6, 7, 8, 10, 10] (picture size), coins [6…26], xp {base 10, per 4, max 30}, replay {coinShare .25, xp 10}, lives 3, hook {perGame 3}, points {perCell 1, solve 50, mistake 10}, endless {size 8, minScore 100, coinsPer 100, coinCap 20, xp {…}}, league {base 60, per 35, endlessPer 5, endlessCap 300} | Nonogram (kit game): sizes, lives, scoring, rewards, Reveal a line, League points |
| `coin` | cols 6, rows 8, levels [32…1024] (coin to make), drops [1, 2, 4, 8], coins [6…26], xp, replay, lives 0, hook {perGame 3}, endless {minScore 500, coinsPer 500, coinCap 20, xp {every 1000}}, league {…, endlessPer 20} | Coin Drop Merge: jar size, targets, coins that can drop, rewards, Remove the top coin |
| `kakuro` | levels [4, 5, 5, 6, 6, 7] (play area), coins, xp, replay, lives 3, hook {perGame 3}, points {perCell 3, solve 50, mistake 10}, endless {size 6, …}, league | Kakuro: board sizes, lives, scoring, rewards, Hint a run |
| `path` | levels [4, 4, 5, 5, 6, 6], clues [.45 … .28] (share of numbers shown), coins, xp, replay, lives 0, hook {perGame 3, steps 3}, points {perCell 2, solve 50}, endless {size 6, clues .3, …}, league | Number Path: sizes, clue share, rewards, Show the next 3 steps |
| `tap` | levels [[3, 8] … [5, 15]] (size, par seconds), penalty 1, coins, xp, replay, lives 0, hook {perGame 1}, endless {size 5, limit 25, round 100, perSecond 3, min 10, minScore 100, …}, league | Tap in Order: sizes and par, wrong-tap penalty, Endless round scoring (`Rules.tapRoundPoints`), Double coins |
| `sum` | levels [[4, 10] … [6, 20]] (size, target), coins, xp, replay, lives 3, hook {perGame 3}, points {perCell 2, solve 50, mistake 10}, endless {size 6, target 15, …}, league | Hidden Sum: sizes and targets, lives, scoring, rewards, Reveal one group |
| `miniLeague` | dailyCap 1500 | all mini-games together add at most this many League points a day (`awardMiniLeague`, `S.miniLeague`); each game caps its own results first |
| `rush` | seconds 120, boostSeconds 30, wrongPenalty 5, sizeUpAfter 3, givens {4: 6, 6: 14}, points {4: 10, 6: 25}, coins {4: 1, 6: 3}, coinCap 40, xp {base 10, per 2, max 30}, ten 10, league {4: 30, 6: 80, perRun 500} | Sudoku Rush: run length, boost, penalty, when grids grow, starting numbers, points, coins (capped), XP (PRD 10–30), the "Ten in a rush" badge target, League points (capped per run, then the shared `miniLeague` daily cap) |
| `academy` | practice 5 | practice puzzles per technique badge in the Technique Academy |
| `hints` | technique 30, answer 60, easyMaxLevel 1, easyMult .5, surgeAfter 3, surgeMult 1.5, learnerPuzzles 3, premiumPerDay 10, adPerDay 10, nudgePerPuzzle 3 | hint prices, free sources and free nudges per puzzle |
| `league` | group 30, promote 5, demote 5, base `[100,50,20]`, baseRanks `[5,10]`, unlockLevel 5 | weekly group and rewards |

### Key formulas (they live in `Rules`; repeated here so you can reason about them)
- **Coins** = `LEVELS.base × speed × accuracy × assists`.
  - Then ×`farmCap.mult` if farming.
  - Then round.
  - Then + `daily.coins` for the daily.
  - Then × `streak.bonusMult` (rounded) with a streak of `bonusFrom`+ days.
- **Points** = points placed while playing + time bonus `(par s − time s) × mult` if under par. Then ×`perfectMult` if Perfect. Relax and replays score 0.
  - While playing, a correct number scores `perNumber × mult × (1 + comboStep × combo)`. A combo counts correct numbers within `comboWindowS`, up to `comboMax`.
  - A finished row, column or box adds `unit × mult`. All nine of a digit adds `digit × mult`.
  - A mistake costs `mistake × mult`; points never go below 0.
- **XP**: `LEVELS.xp` (×`perfectXpMult` if Perfect), + `firstSolveXp`, + `daily.xp`. To reach level L you need `100(L−1) + 25(L−1)(L−2)` total XP.
- **Perfect** means 0 mistakes, no technique or answer hints, no restart, not Relax.
- **Hint price**: technique `hints.technique` / answer `hints.answer`. ×`easyMult` at Beginner and Easy. ×`surgeMult` once `surgeAfter` paid hints have been used in the puzzle. Step 1 (the nudge) is always free.
- **Who pays for a hint** (`hintCost` in `game/hints.js`), first match wins:
  1. learner: fewer than `learnerPuzzles` completed puzzles, or Dev's `S.devLearner`;
  2. Premium: `premiumPerDay` a day;
  3. the free hint of the day;
  4. hint tokens (`S.hintTokens`);
  5. coins.

  If the player can't afford it, the sheet offers: watch an ad (`adPerDay` a day), the free nudge, buy coins, and Premium.
- **League week** (`settleWeek`):
  - The rank is final. Reward = base for the rank × `TIERS[league].mult`.
  - Top `promote` move up; bottom `demote` move down, unless a shield is active.
  - The first-time bonus `TIERS[to].bonus` is paid only if `to > from && to > bestTier`.
  - A week with 0 points is not ranked.
  - `asShown` settles using the standings the player actually saw.

---

## 7. Inspector contract (Explain mode)

The Inspector is how reviewers check the economy. **It must always say exactly what the game does.**

- **Tabs:**

  | Tab | Function |
  |---|---|
  | Live | `insLive` |
  | Coins | `insCoins` |
  | Score | `insScore` |
  | XP | `insXP` |
  | Hints | `insHints` |
  | Daily | `insDaily` |
  | Leagues | `insLeagues` |
  | Earn & spend | `insStore` |

  Each tab has a Formula card, reference tables, and (where useful) a calculator.
- **Live** reflects the current player and puzzle and refreshes every second while playing. The interval only runs while the Inspector is open on that tab.
- **Calculators** keep their inputs in `IC` (`IC.c`, `IC.s`, `IC.x`, `IC.h`, `IC.l`). Their results **must come from `Rules.*`**, not from a copy of the formula. Building blocks: `insRange`, `insStep`, `insLevels`, `insToggle` (inputs) and `insResult` (output).
- **Tables and notes** are generated from `ECON`, `LV`, `TIERS` and `Rules`. For example, speed rows come from `E.coins.speed`, and league columns from `E.league.baseRanks`. Use the helper `xm(v)` to show a multiplier (`×1.0`, `×1.15`).
- **When you add or change a rule, number or feature that affects coins, points, XP, hints, streaks, leagues or the store, update the matching Inspector tab in the same change.** A feature that can be earned or spent must appear in Earn & spend.
- Layout: it must fit 1440×900, 1280×800 and 1100×760 with every device size, with no clipped cells. Long tables wrap (`insTable` switches to a text layout automatically when the last column is long).
- Plain language: say "coins", "points", "XP" and "League". Explain *why* as well as *what* in notes.

## 8. Dev mode contract

Dev mode changes **real saved data** through the same code paths as the game, so any scenario can be reproduced in seconds.

- **Cards** (top to bottom):
  - Simulate a win
  - Hint scenarios
  - Current puzzle (solve, almost solve, add a mistake, set time, use or reset free nudges, make Check my board ready)
  - Wallet (coins, hint tokens, free hint, Premium)
  - Level & XP
  - Streak & daily (streak, freezes, Premium weekly freeze, clear daily)
  - Personal bests
  - Technique Academy (none, one left to master, half, all)
  - Sudoku Rush (unlock, first-time flow, reset stats, 5 s left in a run)
  - Number Merge (unlock, first-time flow, clear all levels, reset, out of moves now, one merge from target)
  - Number Match (unlock, first-time flow, clear all levels, reset, out of pairs and adds, one pair from clear)
  - Block Sudoku (unlock, first-time flow, clear all levels, reset, no piece fits, one piece from target)
  - One card each for Nonogram, Coin Drop Merge, Kakuro, Number Path, Tap in Order and Hidden Sum (`kit:<id>.<action>`: unlock, first-time flow, clear all levels, reset; during a game, win this level / finish this puzzle and lose now, which opens the rescue offer where the game has one)
  - Mini-game League points (today's shared budget: reset, leave 100)
  - Fresh puzzles (ready per difficulty, empty the pool, fill now, preview the loader)
  - League (points, rank, League, end week, shield)
  - Presets (sample, veteran, brand-new)
- **Handlers** live in `DEV_ACTIONS` (key → function). Buttons are made with `devBtn('key:value', label)`. After a change, call `devRefresh('toast text')`, which saves, re-renders the app and the panel, and shows a toast.
- **Rules:**
  1. **Use the real path.** "Simulate a win" runs `Rules.coins`/`Rules.xp`/`Rules.finishScore` and the real outcome code. Do not add coins directly to fake a win.
  2. **Read the live game state** via `devPlaying()`, not a stale `G`.
  3. **Readouts** (for example "Next hint: Free (first 3 puzzles)") must call the same decision function as the game (`hintCost` logic), with numbers from `ECON`.
  4. **Every new feature with state gets a Dev control** that sets it to its interesting edge cases. For example: 0/1/many, at limit, over limit, new day, week end.
  5. Limits shown in Dev mode come from `ECON` (for example "You can hold at most `${ECON.freeze.max}` freezes").
  6. Dev text is still text people read: no "tier", no placeholders.

## 8.1 Technique of the day mode

`insTod()` in `tools/inspector.js`. It shows today's technique (the same one Home shows), the next 7 days, every technique in `TECHS`, and the hardest technique per difficulty.

- **Data:** `Engine.TECHNIQUES` (alias `TECHS`) in `engine/sudoku.js`. Each one has a name, the first difficulty that needs it (`lvl`), the Home tip, how to spot it, `launch` (PRD P0 launch set) and `hint` (the hint engine can explain it today). Add or edit techniques there only.
- **Rotation:** `Engine.techOfDay(date)` cycles through `Engine.TOD_SET` (every technique, in list order), one per local calendar day. Home and the Inspector both call it.
- **Hints:** a technique's `hint: true` means `Engine.explain` can find it and explain it. Set it only when the finder exists (in `FINDERS`, with a grade in `FINDER_GRADE`) and `test_hints · hints explain every technique` covers it. After adding a finder, run `npm run puzzles`.
- **Show on Home:** sets `todPreview` (in memory, never saved), which makes Home show that technique's card even when a duel would replace it. "Back to today" clears it.

---

## 9. Change-impact matrix

Find your change in the left column. Do **everything** in the row, then run the checks in the last column.

| If you change… | Also update | Then verify |
|---|---|---|
| **A game mechanic** (a reward or how it's earned, a way to spend, a cap or limit, a hint or League rule, a game, variant or mode added or removed) | the code and `ECON`/`Rules` as usual, **and the matching topic in `screens/guide.js`** (How GridJoy works); the Inspector tab; the PRD if it is a product decision (flag it) | test_guide (all), copy · rendered text is clean |
| **An economy number** (price, reward, limit, threshold) | Only `core/config.js`. If the number was still typed somewhere, replace it with `ECON.*`. Update the `ECON` table in §6. Tests with hard-coded expectations (§14.3) may need new values; recompute them from the formula, don't copy what the app shows. | `npm run check` (econ), `npm test` (copy · text follows config, gameplay, hints, tools · calculators) |
| **A reward formula** (coins, points, XP, hint price, league reward or move) | `core/rules.js`; the Inspector Formula card and reference table for that tab; the win-screen breakdown (it uses `Rules.coins(...).lines`); §6 "Key formulas"; the PRD if it is a product decision (flag it) | gameplay · solve pays what rules say, tools · calculators, tools · dev simulated win is real |
| **Who pays for a hint, or the hint flow** | `game/hints.js` (`hintCost`, `insufficient`, ad limit); the badge on the hint button (`game/board.js`); the Dev "Hint scenarios" card and its readout; Inspector → Hints; §6 | test_hints (all), scrolling · hint panel scrolls inside |
| **Leagues** (group size, zones, rewards, rivals, week end) | `ECON.league` / `TIERS` / `settleWeek` / `leagueStandings`; league screen zones and the floating rank row; result sheet; Inspector → Leagues (calculator + tables + "When the week ends"); Dev League card; Profile league line; §6 | test_leagues (all), copy · text follows config, visual (league screens) |
| **Streak, daily or freeze** | `core/progression.js`; `screens/daily.js` (calendar, streak card, freeze pill and sheet); Store freeze row; Inspector → Daily; Dev Streak card | gameplay · daily puzzle and streak, gameplay · streak freeze is used automatically |
| **XP curve or level unlocks** | `core/progression.js` (`xpAt`, `UNLOCKS`, `MINI`); Level screen road; Inspector → XP (curve and unlocks are generated); Dev Level card | tools · calculators, layout · new player screens |
| **A new saved field** | `freshState()`, a `load()` migration if needed, `loadDemo()`, a Dev control, §5.3 | open with an **old** save: `localStorage` from before your change → app still loads (`page()` with an old JSON in setup) |
| **A new setting** | `DEFAULT_SETTINGS`; the option in `screens/settings.js`; apply it in `core/settings.js`; the quick-settings sheet in `game/controls.js` if it is game-related | layout · every tab fits every size (settings), visual (settings screens) |
| **A new screen, tab or sheet** | Markup in `markup/app.html` if static, or a `screens/x.js` returning HTML; CSS in `styles/screens/x.css`; **both files added to `manifest.json`** in the right place; navigation (tab bar + sidebar + `render`); `TABS` in `tests/helpers.py`; visual captures in `test_visual.py`; Inspector/Dev if it has economy; README folder tree | `npm run check` (manifest), layout · every tab fits every size, scrolling tests, then `npm run test:update-visuals` for the new screens only |
| **A new file** | Add it to `manifest.json` (order matters, §5.2), with a `/* one-line header */` | `npm run check` |
| **A button/action** | `data-act="name"` + `ACTIONS['name']` in the owning screen file | `npm run check` (action) |
| **CSS for an area** | The area's file only; use tokens (`var(--…)`), container queries for layout, simulated safe-area variables; no `!important` (or `/* important-ok: why */`) | dev server in all 5 devices × light/dark, then `npm test` (layout + visual) |
| **Colours, type, spacing tokens** | `styles/tokens.css` for **every** theme: light, dark, truedark, sepia, contrast | visual (light + dark sets), check contrast and sepia by hand in the dev server |
| **Difficulty colours** | `DIFF_COLORS` only | visual |
| **Copy (any text people read)** | The string where it is rendered; numbers via `ECON`; terminology §12 | `npm run check` (copy), copy · rendered text is clean |
| **The Inspector or Dev layout** | `styles/tools/*.css`, `tools/*.js` | tools · inspector fits every window, tools · preview bar two rows and drag, visual desk_* screens |
| **Preview bar or device frames** | `preview/*.js`, `markup/preview-tools.html`, `styles/tools/preview.css`; `DEVICES` sizes are real iOS logical sizes, so don't invent new ones | tools · preview bar two rows and drag, layout · every tab fits every size |
| **A solving technique or the Technique of the day** | `Engine.TECHNIQUES` / `techOfDay` in `engine/sudoku.js`; the Home card (`todCard` in `screens/home.js`) and the Inspector mode update from it | tools · technique of the day mode, copy · rendered text is clean |
| **A mini-game** (Sudoku Rush, or the next one) | its engine (UI-free) and `screens/<game>.js` + `styles/screens/<game>.css` + a `.screen` in `markup/app.html`; numbers in `ECON.<game>`, rewards in `Rules`; the Games tab card (`live` in renderGames); PRD rules: how to play (≤ 3 slides), a tutorial level, a stats card, ≥ 3 badges, solvable generated levels; Inspector Earn & spend; a Dev card | its test file, layout on iPhone SE, visual |
| **A Sudoku variant** (Killer, or a new one) | the variant's engine file next to `engine/sudoku.js` (UI-free; add it to the worker in `game/puzzle-pool.js`); `G.variant`; labels via `levelLabel`/`levelTech`/`statKey` in `game/setup.js`; board drawing in `game/board.js`; hints via `ext` finders; Games tab card + how to play; 3 badges; Academy lessons with `variant` set (no practice sets) | test_killer (all), visual (killer screens) |
| **Sudoku engine** | `engine/sudoku.js`; keep `LEVELS` fields; puzzles must stay unique-solution; seeds must stay deterministic (visual tests depend on seeds) | gameplay tests, visual (game, hint screens) |
| **Difficulty grading** (the grader, a technique finder, `LEVELS[].grade` or `givens`) | `engine/sudoku.js`, then `npm run puzzles` to rebuild `engine/puzzle-bank.js`; the bank changes every puzzle, so expect a deliberate visual update for game, hint and pause screens | gameplay · every level needs its technique, hints tests, then `npm run test:update-visuals` |
| **Sample player** | `loadDemo()`; many tests and all 64 visuals use it; expect a deliberate baseline update | full suite; update visuals deliberately |
| **Build, dev server, checker** | `scripts/*.mjs`; README/AGENTS command sections | `npm run build`, `npm run check`, start `npm run dev` and edit a CSS file and a JS file, `npm test` |

---

## 10. Devices, sizes and layout checks

Check every change in the dev server at these sizes (preview bar), in **light and dark**:

| Device | Size (pt) | Notes |
|---|---|---|
| iPhone SE | 375 × 667 | smallest height; no Dynamic Island; sheets must fit |
| iPhone 15 | 393 × 852 | Dynamic Island, home indicator |
| Narrow phone | 330 × 700 | tests only; nothing may overflow sideways |
| iPad portrait | 820 × 1180 | two columns, sidebar |
| iPad landscape | 1180 × 820 | two columns, pinned shorter column |
| Fill window | 1440 / 1280 / 1100 wide | with the Inspector open, device must stay clear of the panel |

### 10.1 Scrolling rules
- Scrollbars are hidden everywhere inside `#app` (`styles/shell.css`). Use `overflow: auto`, never `scroll`.
- **Phones:** one page scroll; the app bar stays put; the tab bar never covers content (bottom padding includes the tab bar and the safe area).
- **Two columns:** the shorter column is pinned (§5.5). Don't create a second scroll in a column that fits.
- **Sheets and the hint panel:** a fixed header and footer with a scrolling body.
- The floating League rank row shows only while your row is below the visible area. It must have no frame or background bleed.

### 10.2 Accessibility and settings to check
- **Themes:** System, Light (default), Dark, True dark, Sepia, High contrast. All tokens must exist for each.
- **Senior mode** (`data-senior="on"`): larger numbers and text. Nothing may clip or overflow on iPhone SE.
- **Reduced motion** (setting or OS): no animations. This is the only global `!important`, and it is marked `important-ok`.
- **Left-handed** layout, number size, number font, and accent colour.
- Buttons without text have an `aria-label`. Toggles use `role="switch"` and `aria-checked`. Use real `<button>`s for actions.
- Touch targets are at least 44 × 44 pt. Text contrast is at least 4.5:1 (check Sepia and the soft-colour chips).

### 10.3 Visual language (keep it consistent)
- Cards use the radius tokens and hairline borders; avoid heavy shadows.
- **Compact density:** match the redesigned Daily and Leagues screens, which are the reference for "enterprise level".
- Difficulty is always shown with its colour (meter, dot or chip) using `DIFF_COLORS`.
- League gems use `gem(color, size)`, and icons use `ic(name, size)` with sizes `xs`, `sm` or default. Do not paste raw SVG; add icons to `assets/icons.svg`.
- App bar titles are left-aligned next to the back button, on every screen including Play.

### 10.4 Where CSS goes
| Area | File |
|---|---|
| tokens and themes | `styles/tokens.css` |
| shared components (buttons, chips, lists, cards) | `styles/base.css` |
| screens, app bar, sidebar, tab bar, pinned columns, scrollbars | `styles/shell.css` |
| sheets, dialogs, toast, ad, win screen | `styles/overlays.css` |
| one screen | `styles/screens/<tab>.css` |
| board and play screen / hint panel | `styles/game/board.css` / `styles/game/hint.css` |
| desktop tools | `styles/tools/preview.css`, `styles/tools/inspector.css` |

---

## 11. Writing code

- Use `const`/`let` and arrow functions, and keep functions small. Name things for what they mean, the same way across files (`tier` = League index in code, `group` = the 30 players).
- **HTML in template strings:**
  - escape any user-entered or external text (the player name, rival and friend names) with `esc()` (core/utils.js) before inserting it;
  - use `nf()` for numbers people read (1,000), `fmtShort`/`fmtMS` for times, and `dayKey()` for dates;
  - never inline new colours; use tokens.
- **No timers left running:** clear intervals when a screen or tab closes, as `insTimer` does.
- **Determinism:** puzzles, rivals and sample data come from seeded RNG (`Engine.rng(Engine.hashStr(...))`). Do not use `Math.random()` for anything shown in tests or visuals.
- **Dates:** "today" is local midnight via `dayKey()`; weeks start Monday 00:00 (`mondayOf`). Tests freeze the clock at 2026-12-02 10:30.
- **Performance:** a full `render(tab)` should stay under about 16 ms on desktop. Avoid layout thrash in scroll handlers; use requestAnimationFrame, as the floating rank row does.
- **SwiftUI mapping** (PRD *Technical requirements*: Swift 6, SwiftUI, iOS 17+, @Observable view models, SwiftData, a pure-Swift puzzle engine package):
  - keep one screen per file and one component per function;
  - keep state in `S` (this becomes the model or store);
  - keep formulas in `Rules` (a Swift `enum Rules`) and numbers in `ECON` (a Swift `Config` fed by Remote Config);
  - keep `engine/sudoku.js` free of UI (it becomes the Swift engine package; seeds must stay reproducible).

  Don't mix layout tricks into logic.

---

## 12. Copy and terminology

- Write in plain, friendly language, in sentence case, with short sentences and no jargon. Say "coins", "points", "XP", "hint", "streak", "daily".
- **League** means one of the 6: Pebble, Bronze, Silver, Gold, Emerald, Diamond. You "move up a League" or "move down a League".
- **Group** means the 30 players you compete with this week. "Your group", "#4 in your group".
- **Never "tier"** in text people read. "Promotion zone", "Safe zone" and "Demotion zone" are the zone names.
- Hints have 3 steps: **Nudge** (always free), **Technique**, **Answer**.
- Write numbers with `nf()`. Times use `m:ss`. Prices say "coins" after the number ("150 coins").
- No exclamation-mark spam. Make toasts confirm what happened ("Streak freeze added").
- Every number in text comes from `ECON`, `LV`, `TIERS` or `Rules`. The checker and `test_copy` enforce this.

## 13. Honest prototype

- **Purchases:** confirmation sheets say they are simulated; Apple shows local prices. Never ask for payment details.
- **Ads:** `showAd(...)` is a simulated full-screen ad with a countdown. Ad limits are real (`ECON.hints.adPerDay`, `ECON.adCoins.perDay`).
- **Rivals, friends and global players** are sample players, labelled as such where shown. Invite rewards are "shown, not active in the prototype".
- Don't add features that need a server (real accounts, chat, real-time duels) without the PRD asking for them. Simulate them clearly if it does.

---

## 14. Tests

### 14.1 Commands
```bash
npm run check                      # static rules (also runs first inside npm test)
npm test                           # everything
python3 tests/run.py hints leagues # only files whose name contains these words
npm run test:update-visuals        # accept the current look as the new baseline (deliberately!)
npm run puzzles                    # rebuild the graded puzzle bank (~7 min); only after grading changes
CHROME=/path/to/chrome npm test    # use a specific browser
```

### 14.2 What covers what

| File | Covers |
|---|---|
| `test_copy.py` | rendered text on every tab, the Inspector (all tabs + Dev), common sheets, for fresh and sample players: no `${`, `undefined`, `NaN`, `[object`, `Infinity`, "tier". Plus **config-follow**: changes `ECON` values in a copy of the build and checks the new numbers appear and the old ones are gone. |
| `test_layout.py` | every tab at every size (overflow, app bar stays put), equal-width daily cards, game header alignment, new-player screens |
| `test_academy.py` | every hint technique has 5 practice puzzles that need it and a worked example; practice → badge with no coins or XP; Home card, hint Learn and Profile open lessons |
| `test_guide.py` | Settings → How GridJoy works: opens from Settings, every topic renders clean text (no `${`, NaN, "tier"), tables fit iPhone SE and iPad, the header is pinned, Next and back work; **config-follow**: changes `ECON` values in a copy of the build and checks the guide shows the new numbers |
| `test_merge.py` | Number Merge: merge rules (each pair once, score = merges, no overlaps, repeatable per seed); unlocked at Level 6; first visit → how to play → tutorial → lobby with only level 1 open; clearing a level pays `Rules.mergeRewards` and opens the next; out of moves → undo for coins or an ad, up to the per-game limit, then only "end game"; a saved board comes back with Continue; fits iPhone SE |
| `test_rush.py` | Sudoku Rush: 4×4/6×6 puzzles have one solution and need only singles; locked below Level 3 and unlock-early opens it; first visit → how to play → untimed tutorial → lobby; a run (wrong-number penalty, grids grow to 6×6, time up → coin boost +30 s once, results = `Rules.rushRewards`, stats and badge); the run screen fits iPhone SE with 44 pt keys |
| `test_killer.py` | Killer puzzles at every level: cages cover the grid with no repeats and right sums, grade in the level's range, hints solve every step with none unexplained, repeatable per seed; the play flow (how to play → picker → loader → game), cage conflicts, separate stats and the first Killer badge, the background Killer pool; Killer lessons |
| `test_gameplay.py` | rewards on solve equal `Rules`, mistake limit → second chance, daily + streak, automatic freeze, timer and pause, every level's puzzles need its technique (bank and generator), weekday daily difficulty, level milestones + confirm rule + Premium weekly freeze, the new-player reward summary and the unlock sheet |
| `test_hints.py` | coin prices, the free-source order, the not-enough-coins sheet + ad limit, Dev readout = panel, every hint technique explained (fixed positions + sweep), hints follow the player's notes and the Note check, the free-nudge limit and Check my board |
| `test_leagues.py` | week outcomes (up/stay/down/shield/top/bottom, bonus only on first promotion), real week rollover, higher leagues pay more and are harder, the floating rank row, duel rematch (fresh free, same puzzle costs coins) |
| `test_scrolling.py` | the pinned column, nothing pinned on phones, sheets fit small phones, the hint panel scrolls inside |
| `test_tools.py` | the Inspector fits every window, calculators, the Live tab ticks, the Dev simulated win is real, the preview bar has two rows and drags, the Technique of the day mode |
| `test_match.py` | Number Match: pairing rules (equal or 10; across, down, diagonal, reading order; only cleared cells between), rows removed, add numbers, every level board cleared by the simple player; unlocked at Level 10; first visit → how to play → tutorial → lobby; a cleared level pays `Rules.matchRewards` and `Rules.matchLeague`; out of pairs and adds → Extra row for coins or an ad, up to the limit; an uncleared level pays nothing; Continue; replay and Endless rewards; fits iPhone SE (board scrolls inside, tools on screen) |
| `test_block.py` | Block Sudoku: rows, columns and boxes clear with combo scoring; fitting, rotation, seeded trays, swaps that fit, stuck and "rotation helps"; a simple player reaches level 1; unlocked at Level 8; first visit → how to play → tutorial (drag with a drop preview) → lobby; tap a piece then a cell; a cleared level pays `Rules.blockRewards`; the rescue (3 new pieces for coins, rotate for an ad), then only "end game"; League points `Rules.blockLeague(score)` within the shared budget; Continue; replay, keep playing and Endless; fits iPhone SE and iPad |
| `test_mini_scenarios.py` | Merge, Match, Block and the six kit games (Endless checks), the same checks: leaving and continuing changes no saved stat (coins, XP, League, best, games); the HUD shows the saved best and labels the score "New best" while this game beats it; Endless has End game (no Restart), its confirm shows what ending pays, and the payout equals `Rules` exactly; below `endless.minScore` it pays nothing; Keep playing keeps the game; an Endless game adds only what is left of the day's mini-game League budget; a Rush run with nothing solved pays no XP |
| `test_kit.py` | The six kit mini-games (Nonogram, Coin Drop Merge, Kakuro, Number Path, Tap in Order, Hidden Sum): engines (one answer for Path and Kakuro, line-solvable Nonograms, splittable Hidden Sum grids, coin chains); unlock levels 15–40 and the first visit (how to play → tutorial); each tutorial played with real taps and drags; mistakes cost lives where a game has them and free refusals cost nothing; level and replay rewards equal `Rules.miniRewards` and `Rules.miniLeague`; the hook for coins and for an ad, up to its limit (Tap: double coins); a loss offers the rescue where there is one, and an uncleared level pays nothing; leave and Continue; Endless moves to the next puzzle; layout on iPhone SE and iPad; the guide, the rewards calculator and the Dev mode cards |
| `test_visual.py` | 84 screens (light/dark × iPhone/iPad landscape × 20 screens, including a Killer board, the Rush lobby and Merge, Match and Block boards, + 4 desktop tool views), frozen clock, no animations, pixel comparison |

### 14.3 Hard-coded expectations

These come from the current `ECON` and formulas. If you change a related number, recompute them by hand and update them:

- **Inspector coin calculator:** Medium, 9:00, no mistakes → `23 coins` (15 × 1.3 × 1.2). With 3 mistakes → `18 coins` (× 0.9).
- **Beginner hint prices:** `15 / 30 coins`.
- **Score calculator default:** `5,587 pts`.
- **League rewards at rank 1:** `[100, 150, 200, 300, 400, 500]` (base × mult).
- **Hint coin flow:** 1000 → 970 → 910 (30, then 60). After 3 paid hints the price is 45 (30 × 1.5).
- **Perfect Medium XP:** 50 (40 × 1.25).
- **Gold, rank 2:** +800 (100 × 3 + Emerald first-time bonus 500).
- **Emerald, rank 15:** +80 (20 × 4).
- **Ad hint:** leaves `9 left` (`adPerDay` − 1).
- **Config-follow test values:** freeze 175, shield 230, 12 hints, daily +35/+55, Top 4/bottom 4.

### 14.4 Visual baseline workflow
1. When `npm test` fails on `visual`, it lists the screens that changed. Compare `tests/visual/latest/<name>.png` with `tests/visual/baseline/<name>.png`.
2. If **every** changed screen is an intended change, run `npm run test:update-visuals`. List the accepted screens in the change log.
3. If any change is unintended, fix the code. Never update the baseline to make a test pass.
4. Small rendering noise is ignored: a pixel counts as changed only if a color channel moves by more than `NOISE` (8 of 255), and a screen only if more than `NOISE_PIXELS` (4) pixels changed, in `test_visual.py`. Baselines are tied to the machine and Chromium version that made them; on a new machine, check that the original code fails everywhere (not just your screens) before refreshing them all.

### 14.5 Writing a test
- Add a coroutine `async def test_<what>(b):` to a `tests/test_<area>.py` file; new files are picked up automatically.
- Use `page(b, w, h, setup_js, preview=..., inspector=...)`, `show(pg, 'tab[:sub]')` and `expect(cond, 'message that explains the rule')`.
- Test behaviour through the UI and through `Rules`, and compute expected values from the rule, not from the screen.
- Close contexts. Keep each test under about 15 s.
- Every bug you fix gets a test that would have caught it.

---

## 15. Definition of Done

Tick every box before you report a task as finished.

**Correctness**
- [ ] The change does what the user asked, matches the PRD, or you flagged the difference.
- [ ] Every row of the change-impact matrix (§9) for this change is done.
- [ ] Numbers come from `ECON`; formulas from `Rules`; nothing typed twice.
- [ ] Inspector explains the new behaviour (tables, formula, calculator, Earn & spend) and Dev mode can reproduce its edge cases.
- [ ] If a game mechanic was added, changed or removed: Settings → How GridJoy works (`screens/guide.js`) explains it, with numbers from `ECON`/`Rules`.
- [ ] Old saves still load (no renamed keys without a migration).
- [ ] Mini-games: every way a game can end (cleared, stuck, End game, restart, leave and Continue, Next level) is tested, and the coins, XP, League points, best and game count each pays equal `Rules`. Saved stats change only when a game ends; a HUD never shows an unsaved value as "best"; no ending pays for doing nothing. Add new games to `tests/test_mini_scenarios.py`.

**Quality**
- [ ] Checked in the dev server: iPhone SE, iPhone 15, iPad portrait, iPad landscape, Fill window with the Inspector; light and dark; senior mode on the screens you touched.
- [ ] No sideways overflow, clipped text, double scrolls or visible scrollbars; the app bar and tab bar are correct.
- [ ] Copy follows §12; no "tier"; no placeholders.
- [ ] Accessibility: labels, switches, 44 pt targets, reduced motion respected.
- [ ] No `console.log`, dead code, unused CSS, or stray files (unwanted files moved to `_to_delete/`).

**Verification**
- [ ] `npm run check` → `check: OK` with no new warnings.
- [ ] `npm test` → all pass. Any baseline update was deliberate and is listed.
- [ ] Bug fixes have a new test.
- [ ] `dist/gridjoy.html` rebuilt (the dev server or `npm run build` does this).

**Docs** (§16)
- [ ] `docs/CHANGELOG.md` entry added.
- [ ] Every other doc whose facts changed is updated.

---

## 16. Docs to update when you finish

| If your change… | Update |
|---|---|
| anything at all | **`docs/CHANGELOG.md`**: add an entry at the top (format below) |
| adds, changes or removes a game mechanic (rewards, earning, spending, caps, a game or mode, hint or League rules) | the matching topic in `src/scripts/screens/guide.js` (Settings → How GridJoy works), which players read to learn the game |
| changes an `ECON` value or key, a formula, or the hint/league/streak rules | AGENTS.md §6 (ECON table and key formulas); `docs/ARCHITECTURE.md` "Rules live in one place" / "Leagues in one paragraph" if affected |
| adds, removes or moves a file, or changes the load order | AGENTS.md §3 and §5.2; the README folder tree |
| adds a saved field, storage key or setting | AGENTS.md §5.3 (and the checker's `KEYS` list in `scripts/check.mjs` for storage keys) |
| adds a test file or changes the hard-coded expectations | AGENTS.md §14.2/§14.3 |
| changes commands, the dev server or the checker | README "Open it / Develop / Test" and AGENTS.md §0, §4, §14.1 |
| adds a new rule that agents keep getting wrong | AGENTS.md §2 or §9, and, if it can be checked mechanically, a rule in `scripts/check.mjs` |
| implements or deviates from the PRD | the change log ("PRD:" line); never edit, move or rename the PRD unless the user asks |

**Change-log entry format** (newest first):

```md
## 2026-12-02 — Short title of the change
- What changed, in user terms (1–4 bullets).
- Files: src/scripts/…, src/styles/…
- Rules/numbers: ECON.freeze.cost 150 → 175 (or "none")
- Tests: added test_x · y; updated expectation z; visual baseline updated for: light_iph_daily, dark_iph_daily (or "no visual change")
- PRD: matches §4.2 / differs: … (or "n/a")
- Follow-ups: anything left undone, with a reason (or "none")
```

Keep AGENTS.md accurate. If you find it wrong, fix it in the same change and say so in the change log. Outdated instructions are worse than none.

---

## 17. Pitfalls we have already hit (don't repeat them)

| Symptom | Cause | Rule |
|---|---|---|
| Blank app, "Cannot access X before initialization" | top-level code used a `let/const` from later in the file or a later file | declare before use; check load order |
| Cards in a column with different widths | `align-items: start` on a flex column | let cards stretch; set widths on the container |
| Pinned column jumps or goes negative | max-height ignored trailing content or the preview scale | use `stickCols()` (it accounts for both); don't hand-roll `position: sticky` heights |
| Floating rank row flickers or stays visible | IntersectionObserver missed fast scrolls | scroll + rAF check: show only when `row.top >= scroller.bottom − 1` |
| Week result disagreed with the rank on screen | settled with full-week scores instead of the shown standings | `settleWeek(week, asShown)` |
| First-time bonus paid without a promotion | missing `to > from` | the bonus needs `to > from && to > bestTier` |
| Dev readout wrong during play | it read a stale `G` | use `devPlaying()` |
| A number changed in one place but the old one stays in text | typed by hand | `ECON` + `npm run check` |
| Grey "inactive" days looked broken | low-contrast disabled styling | use dated dashed outlines, not grey fills |
| White frame around a floating element | background from the card class | floating elements have transparent chrome |

## 18. Glossary

| Term | Meaning |
|---|---|
| `S` | the saved player state |
| `G` | the current puzzle |
| `LV` | the difficulty levels (0 Beginner … 5 Master) |
| `ECON` / `E` | economy config |
| `Rules` | reward formulas |
| `TIERS` | the 6 Leagues (code name) |
| League | one of the 6 levels of competition |
| group | the 30 players in your weekly competition |
| par | target time per difficulty, in minutes |
| Perfect | 0 mistakes, no technique or answer hints, no restart, not Relax |
| Relax mode | play without timer pressure; earns no points |
| learner | a player in their first `ECON.hints.learnerPuzzles` puzzles; hints are free |
| freeze | protects the streak automatically on a missed day |
| shield | protects you from moving down a League this week |
| Inspector | desktop panel that explains the rules (Explain) and changes data (Dev) |
| preview bar | desktop bar for device sizes and tools |
