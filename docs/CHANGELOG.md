# Change log

Newest first. Every task adds an entry. The format is in AGENTS.md §16.

## 2026-12-02 — Number Merge (mini-game 2)
- New mini-game, Number Merge (PRD mini-game 2, unlocks at Level 6 or early for 1,000 coins).
  - Swipe (or use the arrow keys) to slide every tile; two equal tiles merge into their sum.
  - Six levels with targets 64, 128, 256, 512, 1,024 and 2,048 on a 4×4 board. Clearing a level opens the next; you can keep playing past the target for a higher score.
  - Tiles slide and merges pop with short animations, in the app's own colors.
- When you run out of moves (or any time from the Undo button), you can undo the last 3 moves for an ad or 40 coins, up to 3 times a game. This is the PRD's rewarded-ad hook; after the last undo, only "end game" is left. Leaving keeps the board, and Continue restores it.
- PRD mini-game rules:
  - how to play in 3 slides;
  - a tutorial board (make a 16);
  - a stats card (best score, best tile, levels won, games);
  - 3 badges (First merge, Five-twelve, No going back).
- Rewards: coins 5–30 and XP 10–30 by level, via `Rules.mergeRewards` (PRD: "Mini-game level finished: 10–30 XP"). Only clearing a level pays. No League points (the PRD Score section lists only Sudoku and Rush).
- Inspector Earn & spend lists the reward and the undo. Dev mode has a Number Merge card (unlock, first time, clear all levels, reset, out of moves now, one merge from target).
- Fixed during testing: a key pressed in the moment after the tutorial's target was reached could act on a closed board. Moves now stop if their board was closed, and input pauses once a target is reached.
- Files: src/scripts/engine/merge.js (new), src/scripts/screens/merge.js (new), src/styles/screens/merge.css (new), markup/app.html (#merge), core/config.js (`ECON.merge`), core/rules.js (`mergeRewards`), core/state.js (`S.merge`), screens/games.js, screens/profile.js (badges), tools/inspector.js, tools/dev-mode.js, manifest; AGENTS.md §1, §5.2, §5.3, §6, §8, §14.2; README.
- Rules/numbers: new `ECON.merge`.
- Tests: new test_merge.py (rules, first-time flow and levels, out of moves with coins and ad, saving and Continue, iPhone SE layout). Visual: a Merge board added (72 → 76 screens).
- PRD: matches the mini-game rules, except "each game takes its turn in the daily challenge rotation" (not built, as for Rush).
- After all levels (added on review):
  - Replays pay less: full coins and XP only the first time you clear a level; a replay pays 25% of the coins (at least 1) and 10 XP (`ECON.merge.replay`, `Rules.mergeRewards(level, replay)`). The lobby shows which reward each level pays, and the cleared sheet says "First clear" or "Replay".
  - Endless unlocks once all 6 levels are cleared (shown locked before that): no target, beat your best. When a game ends it pays 1 coin per 1,000 points (up to 20) and 10–30 XP by the biggest tile (`ECON.merge.endless`, `Rules.mergeEndlessRewards`). Restarting pays nothing. It is saved and continued like a level.
  - The Games tab card says "Play · Endless" after the last level (it said "Play · level 6"), or "Continue" when a board is saved.
- Fixed: merge and slide sounds never played. A comment had been inserted mid-line in `mgMove`, swallowing the sound call.
- Tests: also merge · replay rewards endless and label.
- Not committed: left for the user to review and commit.

## 2026-12-02 — PRD: League points from Sudoku Rush
- PRD updated at the user's request:
  - "Weekly leagues" now says points come from Sudoku solves (Classic and Killer) plus a small, capped amount from Sudoku Rush.
  - The Score section gains "League points from Sudoku Rush": 30 per 4×4, 80 per 6×6, up to 500 a run, first 3 runs a day, at most 1,500 a day, as initial Remote Config tuning. It also notes that Killer uses the same score events as Classic, and that other mini-games add no League points unless listed.
- The matching "known difference" row is removed from AGENTS.md §1, since the PRD and the prototype now agree.
- Files: GridJoy PRD — Sudoku, Blocks & Numbers.md; AGENTS.md §1.
- Rules/numbers: none (the values already in `ECON.rush.league`).
- Tests: no change.
- PRD: matches.
- Follow-ups: none.

## 2026-12-02 — Sudoku Rush adds capped League points
- A Rush run now adds League points: 30 per 4×4 and 80 per 6×6 solved, up to 500 a run. Only the first 3 runs each day count, so at most 1,500 a day. For comparison, a Medium Sudoku solve is worth several thousand, so Sudoku stays the main source.
- The results screen shows the League line ("run 2 of 3 today" or "today's 3 counted runs are used"). The Rush lobby's Scoring card, Inspector → Leagues (new "Sudoku Rush points" card) and Earn & spend list the rule. Dev mode shows today's counted runs, and Reset stats clears them.
- Files: core/config.js (`ECON.rush.league`), core/rules.js (`rushRewards().league`), screens/rush.js (`S.rush.leagueDay`), tools/inspector.js, tools/dev-mode.js; AGENTS.md §1 (PRD difference), §5.3, §6.
- Rules/numbers: new `ECON.rush.league` {4: 30, 6: 80, perRun: 500, runsPerDay: 3}.
- Tests: added rush · rush league points are capped (per-run cap; the first 3 runs count, the 4th adds 0).
- PRD: differs. The PRD ranks Leagues by Sudoku puzzles only; this is a user decision, listed in AGENTS.md §1. The PRD itself is not changed.
- Follow-ups: none.

## 2026-12-02 — Sudoku Rush (mini-game 1)
- New mini-game, Sudoku Rush (PRD mini-game 1, unlocks at Level 3 or early for 1,000 coins): 2 minutes to solve as many small Sudokus as you can.
  - Starts with 4×4 and moves to 6×6 after 3 solves.
  - The selection jumps to the next empty cell after each correct number. A wrong number costs 5 s.
  - A 3-2-1 countdown starts each run, and it pauses when the app goes to the background.
- PRD mini-game rules, all met:
  - how to play in 3 slides;
  - an untimed tutorial grid the first time;
  - a stats card (best points, most solved, puzzles, per run);
  - 3 badges (Rush starter, Ten in a rush, Steady hands);
  - puzzles generated by code (`engine/mini.js`: exactly one solution, solvable by singles, under 1 ms each);
  - the rewarded-ad hook "+30 seconds" (once per run when time runs out: an ad or 40 coins, the PRD boost price).
- Rewards via `Rules.rushRewards`: points 10 per 4×4 and 25 per 6×6; coins 1 and 3 (up to 40); XP 10 + 2 per puzzle (up to 30, inside the PRD's 10–30). All in `ECON.rush`. Level-ups and unlock sheets work as after a Sudoku solve.
- Inspector Earn & spend lists the Rush reward and the boost. Dev mode has a Sudoku Rush card (unlock, first-time flow, reset stats, 5 s left).
- Files: src/scripts/engine/mini.js (new), src/scripts/screens/rush.js (new), src/styles/screens/rush.css (new), markup/app.html (#rush screen), core/config.js (`ECON.rush`), core/rules.js (`rushRewards`), core/state.js (`S.rush`), screens/games.js, screens/profile.js (badges), tools/inspector.js, tools/dev-mode.js, manifest; AGENTS.md §1, §5.2, §5.3, §6, §8, §9, §14.2; README.
- PRD: Abandoned rule changed at the user's request: no expiry for unfinished games (see the entry below).
- Tests: new test_rush.py (puzzles, unlock and first-time flow, run with penalty, size-up, boost and rewards, iPhone SE layout). Visual: the Rush lobby added (68 → 72 screens).
- Follow-ups: the PRD's "each mini-game takes its turn in the daily challenge rotation" is not built; it changes what the daily puzzle is, so it needs a product decision first.

## 2026-12-02 — One saved game per mode; Continue in the Games tab
- Classic and Killer each keep their own unfinished game (`S.saved.classic`, `S.saved.killer`). Starting a Killer game no longer replaces a Classic game in progress, and the reverse. A confirm only appears before replacing a game of the same mode, and it names the game (e.g. "Your Killer · Hard game at 1:15").
- Games tab: the Classic and Killer cards show "In progress · level", the time and cells filled, with Continue and New. Both cards use the same layout (buttons under the text); How to play is an info button on the Killer card.
- Home's Continue resumes the most recently played unfinished game. When you finish one, it falls back to the other mode's game.
- Old saves move their single `S.game` into the right slot on load.
- Files: game/setup.js (`gameMode`, `savedGame`, `gameProgress`, `resumeGame(mode)`, `saveGame`), game/outcome.js, core/state.js, screens/games.js, styles/screens/games.css, tools/dev-mode.js; AGENTS.md §5.3.
- Rules/numbers: none.
- Tests: added killer · each mode keeps its own game. Visual baseline updated after review for games (Classic's Play button now under its text).
- PRD: "Abandoned" updated at the user's request: one unfinished game per mode, kept with no time limit (the 7-day limit was dropped).
- Follow-ups: none.

## 2026-12-02 — Killer Sudoku (Sudoku variant)
- New: Killer Sudoku in the Games tab, as a Sudoku variant. The PRD lists Killer under "P2: Variants", not among the mini-games. It uses the Sudoku screen, the six levels, rewards, League points, hints, Check my board and the loader.
- Engine (`engine/killer.js`, UI-free; the worker runs it too):
  - Cages over a full grid: no repeats, no one-cell cages.
  - Solved and graded by logic: Cage combination (including digits every combination needs), Rule of 45 (one or two leftover cells), then all classic techniques. Solving by logic also proves exactly one solution.
  - When logic gets stuck, a starting number goes in the cell it is least sure about, and several cage layouts are compared. This keeps starting numbers low: about 0.6 on Medium, 3 on Hard, 5–6 on Expert and Master.
  - Killer has its own level ladder (`Killer.SPEC`): cage sizes, technique range and starting numbers, each with a one-line description. Killer difficulty comes from cage logic, not the classic X-Wing scale.
- Measured: each puzzle takes at most about 1.2 s in the background worker. Checked by hand: 72 puzzles, all valid, all solved by hints alone, with no unexplained step.
- Board: dotted cage outlines, sums in the corner, the selected cell's cage tinted, notes moved below the sum. Conflicts mode flags repeats in a cage and sums that go over (or, when full, miss) the target.
- Hints: "Use the cage sum here…" and "The Rule of 45 works here…", with the cage or the leftover cells highlighted.
- Games tab card with Play and How to play (3 slides, shown the first time); a Killer level picker; stats kept separately (`killer-<level>`); 3 badges (Cage opener, Cage crusher, Clean cages).
- Academy lessons for Cage combination and Rule of 45, with a worked example on a mini board with cages. You practise them in Killer Sudoku; they don't count toward Academy badges.
- Files: src/scripts/engine/killer.js (new), engine/sudoku.js (`ext` finders for `explain`/`grade`, `util`, stuck state, Killer techniques), game/setup.js, board.js, controls.js, hints.js, outcome.js, puzzle-pool.js, screens/games.js, profile.js, academy.js, home.js, core/state.js; styles game/board.css, screens/games.css, screens/academy.css; manifest; AGENTS.md §1, §5.2, §5.3, §9, §14.2; README.
- Rules/numbers: none (Killer uses the same rewards per level).
- Tests: new test_killer.py (valid and graded puzzles at every level, play flow, conflicts, stats and badge, background pool, lessons). Visual: a Killer board added (64 → 68 screens).
- Full suite: 47 of 47 pass. Seen again once: a desktop Inspector screenshot (desk_ins_live) shifted by a fraction of a pixel in one full run and passed twice on rerun.
- PRD: Killer is P2 in the PRD; built early at the user's request.
- Follow-ups: if the desktop screenshot flicker keeps coming back, capture desk_* screens after an extra layout pause.

## 2026-12-02 — Profile: Technique Academy card redesign
- The card now shows, top to bottom:
  - a header with an icon, title and "3 of 13 badges earned";
  - mastery by difficulty (a bar per level in its color, e.g. Medium 1/3);
  - one Continue / Up next card with a progress ring, the level and "2 more to the badge" (an "Every badge earned" state when all are done);
  - a single row of badge tiles (earned first, then in progress with their practice ring) ending in "+N More";
  - one "See all" link to the Academy.
- Replaces the old card's 13 wrapping chips and duplicate buttons. No sideways scrolling, following the layout rule.
- Files: src/scripts/screens/profile.js (`academyProfileCard`, `ACP_SHELF`), src/styles/screens/academy.css.
- Rules/numbers: none.
- Tests: added academy · profile academy card (sample, new and all-mastered players on iPhone SE: per-level counts, the right next step, badge row order, title on one line, nothing clipped, See all). Visual baseline updated after review for profile (light and dark, iPhone and iPad).
- PRD: n/a
- Follow-ups: none.

## 2026-12-02 — Fixed sheet headers; Technique Academy redesign
- Every sheet's title row (title, subtitle, close, optional back) now stays fixed while only the content scrolls. `openSheet` moves the `sheetHead` row into a new fixed `#sheet-head`, and a hairline appears under it once you scroll. The win screen's heading is pinned the same way and gained a close button. Checked all 18 sheets on iPhone SE: every titled sheet keeps its title fixed, and confirm dialogs and League results fit without scrolling.
- Technique Academy redesigned:
  - Index: a progress hero (ring and mastered count), a Continue / Up next card, an All / To learn / Mastered filter, and cards per difficulty with level-colored tiles, one-line rules and practice rings.
  - Lesson: a back button to All lessons, level and status tags, a "The rule" card in the level color, "How to spot it", and a worked example with a 3-step tab bar, a highlight legend and a "Try it yourself" finish. The practice set shows a numbered track with a clear call to action; a mastered technique shows a badge medallion. "More at {level}" links related lessons.
  - Profile card: progress bar, Continue card and badge chips. The win screen's practice block uses the same track.
- Files: src/scripts/ui/sheets.js, src/markup/app.html, src/styles/overlays.css, src/scripts/screens/academy.js, src/styles/screens/academy.css, screens/profile.js, game/outcome.js.
- Rules/numbers: none.
- Tests: added scrolling · sheet headers stay fixed (11 sheets on iPhone SE). Updated academy · entry points (counts list rows). tools · live tab ticks now waits up to 5 s for an update instead of sampling once at 2.2 s; it failed once under full-suite load. Visual baseline updated after review for profile (new Academy card) and picker (pinned header).
- PRD: n/a
- Follow-ups: none.

## 2026-12-02 — Fresh puzzles for every game, with an animated loader
- Every new game now gets a brand-new graded puzzle instead of a shuffled bank puzzle. A background worker (`game/puzzle-pool.js`, built from `makeEngine`) makes them with `Engine.generateGraded`, so the app never freezes.
- When the app opens, the worker makes one puzzle per difficulty and saves it (`S.pool`). New game uses it instantly, then the worker makes the next one. Measured: an Expert game started in 3 ms from the pool, and all 6 difficulties were ready about 4 s after the first game.
- With nothing ready (mostly the first time), the puzzle screen shows an animated loader: a mini board filling in, a moving bar, status lines and what the puzzle will need. It shows for at least 0.9 s so it never flashes, has a back button, and stays still with reduced motion.
- Daily and duel puzzles are made on demand from their seed with the same loader, so everyone gets the same puzzle. Today's daily is kept after it's made (`S.dailyPuzzle`).
- Academy practice still uses the bank (its puzzles must need one specific technique). Tests and Dev mode can still call `newGame` with a seed for a repeatable bank puzzle.
- Files: src/scripts/game/puzzle-pool.js (new), src/styles/game/loader.css (new), engine/sudoku.js (`makeEngine`), game/setup.js, game/outcome.js, core/state.js, app/init.js, tools/dev-mode.js (Fresh puzzles card), manifest; AGENTS.md §5.2, §5.3, §8; docs/ARCHITECTURE.md.
- Rules/numbers: none.
- Tests: added gameplay · fresh puzzles pool and loader (loader with an empty pool, fresh puzzle of the right grade and unique, pool fills every difficulty, next game instant from the pool, daily identical from two workers, cancel).
- PRD: matches "Every puzzle is verified for a unique solution at generation". The PRD's CloudKit daily bank (P1) can replace on-demand dailies later.
- Follow-ups: none.

## 2026-12-02 — Academy, notes-aware hints, chains and coloring, PRD items (branch game-improvements)
- Hints follow the player's pencil notes. A free Note check comes first when notes leave out a cell's answer, with a Refill notes button.
- Technique Academy (`screens/academy.js`): a lesson per technique (rule, how to spot it, a worked example on a mini board). Every hint technique has 5 practice puzzles from the bank that need it, and finishing them earns its badge (no coins or XP). Open it from the hint's Learn button, the Home Technique of the day card, or Profile.
- Hints and grading add Coloring and Chains (X-Chain). Master now covers XY-Wing, coloring and chains, as the PRD says. Bank rebuilt.
- Profile: the Technique score comes from Academy mastery plus solved puzzles that needed each technique; 30-day skill trend; avatar frames.
- PRD items built: 3 free nudges per puzzle; Check my board (20 coins, once per 5 min, only when checking isn't Auto); +250 coins and an avatar frame every 5 levels after 50; duel rematch (fresh puzzle free, same puzzle 20 coins); every spend over 100 coins confirms (`spendCoins`); Premium gets 1 free streak freeze a week.
- Daily difficulty by weekday (Easy Monday … Expert Sunday). New players see a simple reward summary for their first 5 solves, plus a one-time "New at Level N" sheet when something unlocks. The win sheet shows which techniques the puzzle needed.
- Rules/numbers: new ECON keys academy, intro, skillTrendDays, confirmSpendOver, boardCheck, milestones, duel, hints.nudgePerPuzzle, freeze.premiumPerWeek, daily.byWeekday (replaces daily.level).
- Tests: new test_academy.py; added notes, nudge limit and board check, milestones/confirm/Premium freeze, duel rematch, weekday daily tests.
- Puzzle bank grown to 200 per level (`npm run puzzles`, about 7 min); the first 60 per level are unchanged.
- The sample player's 30-day skill trend is derived from their current skills (steady small gains).
- Tests: also new player summary and unlock sheet. Visual baseline updated after review for profile (Academy card, skill trend), hint1 ("Free nudge 1 of 3") and friends (rematch button), light and dark, iPhone and iPad.
- `test_visual` also ignores up to `NOISE_PIXELS` (4) changed pixels per screen: one pixel on the dark iPad Daily screen flickered between two values from run to run.
- Because the bank now holds 200 puzzles per level, a seed can pick a different puzzle than before, so the game, hint and pause screenshots show a new Medium puzzle.
- Full suite: 41 of 41 pass. Seen once: the 2 desktop Inspector screenshots shifted by a fraction of a pixel in one full run and passed on the rerun (scaling flicker, not a content change).
- Follow-ups: none planned; a real backend (CloudKit) belongs in the SwiftUI app.

## 2026-12-02 — Hints and grading: Hidden Pair, Hidden Triple, Swordfish, XY-Wing
- Hints now explain 11 techniques. New: Hidden Pair, Hidden Triple, Swordfish and XY-Wing, each with its cells highlighted and a plain explanation.
- Grades are now: 0 singles · 1 Pointing, Naked or Hidden Pair · 2 Box-Line Reduction or a Naked or Hidden Triple · 3 X-Wing or Swordfish · 4 XY-Wing · 5 beyond (chains, coloring).
  - Expert now matches the PRD (X-Wing or Swordfish).
  - Master puzzles need exactly an XY-Wing, so hints can explain every step of every puzzle at every level. In a check of 360 generated puzzles, no hint fell back to "Candidate check".
- Hidden Pair moved from Hard to Medium in the technique list, because Medium puzzles can need it.
- Rebuilt the puzzle bank (`npm run puzzles`, about 70 s).
- Files: src/scripts/engine/sudoku.js (`hiddenSubsets`, `swordfish`, `xyWing`, `FINDER_GRADE`, `GRADES`, grade 5, `LEVELS` comment, technique flags), src/scripts/engine/puzzle-bank.js (regenerated); AGENTS.md §1, §5.2, §8.1.
- Rules/numbers: none.
- Tests: hints · hints explain launch techniques → hints · hints explain every technique. It adds a fixed Swordfish position, sweeps Medium to Master (400 puzzles: no wrong hint, no unexplained step, all 11 techniques seen). Checked by hand: 22,683 hints on 400 minimal puzzles, plus 3 Swordfish positions. No wrong hints, and the guard against wrong eliminations never fired. No visual change. 33 of 33 pass.
- PRD: Expert now matches. Master differs: chains and coloring are not built (AGENTS.md §1).
- Follow-ups: chains and coloring for hints and grading, so Master can include them.

## 2026-12-02 — Puzzles graded by the techniques they need
- Every puzzle now needs exactly its level's hardest technique, as the PRD asks. Before, the generator only counted givens: 93% of Medium puzzles and 42% of Master puzzles could be solved with singles alone.
  - Beginner, Easy: singles only (44 and 38 givens)
  - Medium: needs a Pointing Pair or Naked Pair (33)
  - Hard: needs Box-Line Reduction or a Naked Triple (29)
  - Expert: needs an X-Wing (about 26)
  - Master: needs something beyond X-Wing (about 25). Hints fall back to "Candidate check" for that step.
- New grader `Engine.grade(puzzle)`: solves like a person, easiest technique first, and reports the hardest step it needed.
- Searching for an X-Wing puzzle takes up to 2 s, too slow for New game. So `npm run puzzles` (new `scripts/make-puzzles.mjs`, about 20 s) builds `src/scripts/engine/puzzle-bank.js`: 60 graded puzzles per level. `Engine.generate(level, seed)` picks one by seed and disguises it: it relabels the digits, shuffles bands, stacks, rows and columns, and sometimes mirrors the grid. This never changes the techniques needed, takes under 5 ms, and the same seed always gives the same puzzle (dailies and duels still match).
- Faster hint finder (bit tricks for singles; explanation text is only built for steps that are used).
- Inspector → Technique of the day → By difficulty now shows what every puzzle at each level needs and its average givens.
- Files: src/scripts/engine/sudoku.js (`grade`, `GRADES`, `generateGraded`, `disguise`, new `generate`; `LEVELS[].singles` → `grade`; removed the unused `singlesSolvable`), src/scripts/engine/puzzle-bank.js (new, generated), src/manifest.json, scripts/make-puzzles.mjs (new), package.json (`npm run puzzles`), tools/inspector.js; AGENTS.md §1, §3, §5.2, §6, §9, §14.1; README; docs/ARCHITECTURE.md.
- Rules/numbers: none (no economy values).
- Tests: added gameplay · every level needs its technique (all 360 bank puzzles graded and unique; 240 generated puzzles with the right grade, valid solution, same puzzle for the same seed, under 50 ms). The hints X-Wing test now solves its fixed position directly. Checked by hand: 1,800 generated puzzles, all correct, at most 4.4 ms. Visual baseline updated for game, hint1, hint3 (light and dark, iPhone and iPad): the seeded Medium puzzle changed. 33 of 33 pass.
- PRD: matches "Difficulty is set by the solver's hardest technique" for Beginner to Hard. Differs for Expert and Master (listed in AGENTS.md §1): Swordfish puzzles count as Master, and Master is "beyond X-Wing" until the grader learns XY-Wing, chains and coloring.
- Follow-ups: teach the grader and hints Swordfish, XY-Wing and Hidden Pair/Triple, so that Expert and Master can be graded exactly. Then run `npm run puzzles`.

## 2026-12-02 — Test setup on this Mac: visual baselines and noise tolerance
- Installed the test tools (Playwright, Pillow, Chromium headless shell 159). Full suite: 32 of 32 pass.
- The saved visual baselines came from another machine or Chromium version: the last commit, with no changes, failed on all 64 screens here. Compared against that commit rendered on this Mac, this session's work changed only the 4 desk_* screens (the 3-button mode switch). The other 2 differences were rendering noise.
- Refreshed all 64 baselines on this Mac.
- `test_visual` now ignores anti-aliasing noise. A pixel counts as changed only if a color channel moves by more than `NOISE` (8 of 255). The same machine rendered 4–15 pixels 1–2 shades apart between runs, which made the test flaky.
- Files: tests/test_visual.py, tests/visual/baseline/*.png; AGENTS.md §14.4.
- Rules/numbers: none.
- Tests: visual baseline updated for all 64 screens (machine change; intended content change only in desk_dev, desk_ins_live, desk_ins_coins, desk_ins_leagues).
- PRD: n/a
- Follow-ups: if these tests run on another machine or in CI, refresh the baselines there the same way.

## 2026-12-02 — Hints explain all 7 launch techniques
- Hints now explain Naked Pair, Pointing Pair, Naked Triple, Box-Line Reduction and X-Wing, as well as Naked and Hidden Singles. When no single is on the board, the hint finder rules out candidates with these techniques (easiest first) until a single appears. The hint then names the technique, highlights its cells (the pair, the pointing cells, the X-Wing corners) and explains how it leads to the answer.
- If more than one step was needed, the Answer step says which earlier techniques were used. Steps that need a technique outside the 7 still get the "Candidate check" hint. Its text no longer claims a pair was used, which was not always true.
- The Technique of the day labels, the Inspector note and the "Learn" toast now say hints explain 7 techniques.
- Files: src/scripts/engine/sudoku.js (`findSingle` takes a candidate grid; new `pointing`, `nakedSubsets`, `boxLine`, `xWing`, `explain`), tools/inspector.js, game/controls.js; AGENTS.md §5.2, §8.1.
- Rules/numbers: none.
- Tests: added hints · hints explain launch techniques (a known X-Wing position, plus 300 Expert and Master puzzles solved by hints only: every hint correct, all 7 techniques seen). Checked by hand over 800 Expert and Master puzzles (44,541 hints, all correct, at most 3 ms each). Generated puzzles and seeds are unchanged.
- PRD: now matches "Techniques covered at launch" for hints.
- Follow-ups: hints for the Technique Academy (P1) techniques.

## 2026-12-02 — Inspector: Technique of the day mode
- New third Inspector mode, **Technique of the day**, next to Explain and Dev mode. It shows today's technique, the next 7 days, all 28 techniques (with the first difficulty that needs each, the Home tip, how to spot it, whether it is in the rotation, and whether hints explain it yet), and the hardest technique per difficulty.
- "Show on Home" puts any technique on the Home card in the device, even when a duel would normally replace it. "Back to today" clears it. It is a preview only and is never saved.
- Home's Technique of the day now rotates through all 28 techniques in list order (easiest first), one per calendar day, so a full cycle takes 28 days. Before, it cycled through 3 tips by day of the month. 7 are the PRD launch set (Naked and Hidden Single, Naked Pair, Pointing Pair, Naked Triple, Box-Line Reduction, X-Wing); the other 21 are Technique Academy (P1) techniques, shown in the rotation by request: Hidden Pair and Triple (Hard); Naked and Hidden Quad, Skyscraper, 2-String Kite, Empty Rectangle, XYZ-Wing, W-Wing, Finned X-Wing, Swordfish (Expert); Jellyfish, XY-Wing, Chains, Coloring, Unique Rectangle, BUG+1, Remote Pairs, X-Cycles, ALS-XZ, Forcing Chains (Master).
- Files: src/scripts/engine/sudoku.js (`TECHNIQUES`, `TOD_SET`, `techOfDay`), core/utils.js (`TECHS`), screens/home.js (`todCard`, `todPreview`), tools/inspector.js (`insTod`, mode switch), styles/tools/inspector.css; AGENTS.md §5.6, §8.1, §9; README.
- Rules/numbers: none.
- Tests: added tools · technique of the day mode; copy · rendered text is clean now also covers the new mode. The 4 desk_* baselines change because the mode switch now has 3 buttons.
- PRD: matches §P0 "Techniques covered at launch". The PRD plans 15–20 Academy lessons; the list now has 28 techniques, so the Academy will need to pick from them. Hints for the 7 launch techniques are in the entry above.
- Follow-ups: none.

## 2026-12-02 — Config in one place, live dev server, static checks, agent manual
- Every economy number now lives in `src/scripts/core/config.js` (`ECON`), and logic, screens, sheets, toasts, the Inspector and Dev mode read from it. Changing a price or reward in config now changes the game and every sentence that mentions it.
  - Covers: prices, rewards, limits, multipliers, League group size and zones, the unlock level, and mini-game costs.
- `npm run dev`: a live server that rebuilds on save. CSS swaps in place; JS and markup reload with state kept; syntax errors show file and line in an overlay.
- `npm run check`: fast static rules covering manifest sync, file headers, syntax, debug leftovers, unhandled `data-act`, typed economy numbers, "tier" in copy, storage keys, `!important` without a reason, and hand-typed difficulty colours.
- Fixes found while moving numbers:
  - The Daily "missed day" sheet now says how a freeze actually works: it is used automatically.
  - Dev mode said "Tier unchanged"; it now says "League unchanged".
  - Inspector → Earn & spend now lists "Unlock a mini-game early".
  - League ranges in the Inspector are computed, not typed.
- Files: src/scripts/core/config.js (new), core/rules.js, core/state.js, core/progression.js, game/{input,hints,board,outcome,controls}.js, screens/{daily,home,level,store,leagues,games}.js, tools/{inspector,dev-mode}.js, styles (`important-ok` notes only); scripts/{build,dev,check}.mjs; tests/run.py (finds test files automatically and runs check first), tests/test_copy.py (new)
- Rules/numbers: no values changed.
- Tests: added copy · rendered text is clean, copy · text follows config. 30 of 30 pass. No visual change (64 of 64 screens identical).
- PRD: checked the spec (project root, original name kept) against the code: formulas and prices match. Known differences are listed in AGENTS.md §1 (PRD alignment).
- Follow-ups: these PRD items are not built yet: nudge limit, Check my board, post-50 rewards, duel rematch price, weekly Premium freeze.

## Earlier
- Folder restructure from the single-file prototype into `src/` with a manifest build and a Playwright suite (28 checks, 64-screen pixel baseline).
- Before that:
  - hints: the ladder, free sources, ad hints and the not-enough-coins sheet;
  - Leagues: 6 Leagues, weekly groups of 30, promotion and first-time bonus;
  - the Inspector and Dev mode; the draggable two-row preview bar;
  - pinned columns;
  - redesigned Daily and Leagues screens; the game header; difficulty colours.
