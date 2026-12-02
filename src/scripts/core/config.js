/* Every economy number in one place: prices, rewards, limits, multipliers and thresholds.
   Logic (core/rules.js and the game) and the text people read (screens, Inspector) both read from here,
   so changing a value here changes it everywhere. Difficulty data (par, base coins, XP, multiplier) is in Engine.LEVELS.
   The 6 leagues (reward multiplier, rival strength, first-time bonus) are TIERS in screens/leagues.js. */
const ECON = Object.freeze({
  startCoins: 200,
  daily: { coins: 30, xp: 50, byWeekday: [4, 1, 2, 2, 3, 2, 3] }, // daily difficulty (LEVELS index) by weekday, Sunday first: Easy Monday … Expert Sunday
  firstSolveXp: 20,                                         // first solve of the day
  perfectXpMult: 1.25,
  levelUpCoins: 50,                                         // per level gained
  streak: { bonusFrom: 7, bonusMult: 1.1 },                 // coin bonus on every puzzle once the streak is 7+
  freeze: { cost: 150, max: 2, maxGap: 2, premiumPerWeek: 1 }, // used automatically for up to 2 missed days; Premium gets 1 free a week
  shield: { cost: 200 },                                    // League shield, current week only
  trophy: { monthlyTarget: 20 },                            // dailies in a calendar month
  confirmSpendOver: 100,                                    // spends above this many coins ask to confirm; smaller ones are one tap
  boardCheck: { cost: 20, everyMin: 5 },                    // Check my board: flags wrong numbers, once per 5 minutes of play per puzzle
  milestones: { from: 50, every: 5, coins: 250 },           // after Level 50: every 5 levels, coins and an avatar frame
  duel: { rematchSameSeed: 20, xpWin: 30, xpLoss: 10, penaltySeconds: 30 }, // same-puzzle rematch price; XP for a duel result; seconds added per mistake or hint
  secondChance: 50,                                         // coins to continue after the mistake limit
  adCoins: { amount: 25, perDay: 5 },                       // Store: watch an ad for coins
  miniGames: { unlockEarly: 1000, boostCoins: 40 },       // unlock a mini-game before its level; boost without the ad
  miniLeague: { dailyCap: 1500 },                           // all mini-games together add at most this many League points a day (each game also caps per result)
  // Number Merge: reach targets[level] on a size×size board. Coins and XP per level cleared (XP within the PRD's 10–30).
  // undo: when out of moves (or any time), undo the last `moves` moves for an ad or ECON.miniGames.boostCoins, up to perGame times.
  merge: { size: 4, targets: [64, 128, 256, 512, 1024, 2048], coins: [5, 8, 12, 16, 22, 30], xp: { base: 10, per: 4, max: 30 }, undo: { moves: 3, perGame: 3 }, fourChance: .1, tutorialTarget: 16,
    replay: { coinShare: .25, xp: 10 },                     // clearing a level again: a share of its coins (at least 1) and flat XP
    endless: { minScore: 1000, coinsPer: 1000, coinCap: 20, xp: { base: 10, perDoubling: 5, from: 256, max: 30 } }, // after all levels: coins by score, XP by biggest tile; nothing below minScore
    league: { base: 50, per: 40, endlessPer: 40, endlessCap: 300 } }, // League points: a level clear pays base + per × level; Endless 1 per endlessPer points, up to endlessCap
  // Block Sudoku: reach targets[level] points. Points per cell placed, per row/column/box cleared, and per extra unit in one
  // move; coins and XP per level cleared (first time), replays, Endless, the rotate/swap rescue and League points (by score).
  block: { targets: [150, 300, 500, 800, 1200, 1800], points: { cell: 1, unit: 18, combo: 10 }, coins: [6, 9, 12, 16, 20, 26], xp: { base: 10, per: 4, max: 30 },
    replay: { coinShare: .25, xp: 10 }, rescue: { perGame: 3 },
    endless: { minScore: 200, coinsPer: 200, coinCap: 20, xp: { base: 10, per: 2, every: 500, max: 30 } }, // Endless pays nothing below minScore (no free XP for ending at once)
    league: { per: 5, cap: 400 } },
  // Number Match: clear the board. levels = [rows, adds] each; points per pair, per cleared row and for a cleared board;
  // coins and XP per level cleared (first time), replays, Endless (board refills), the Extra row boost and League points.
  match: { levels: [[3, 5], [4, 5], [5, 4], [6, 4], [7, 3], [8, 3]], points: { pair: 10, row: 25, clear: 100 }, coins: [6, 9, 12, 16, 20, 26], xp: { base: 10, per: 4, max: 30 },
    replay: { coinShare: .25, xp: 10 }, hints: 3, extra: { perGame: 3 },
    endless: { rows: 6, adds: 3, refill: 4, minScore: 100, coinsPer: 100, coinCap: 20, xp: { base: 10, per: 2, every: 200, max: 30 } }, // nothing below minScore
    league: { base: 60, per: 35, endlessPer: 5, endlessCap: 300 } },
  // The six kit mini-games (screens/minikit.js) share one shape:
  //   levels: one entry per level (its size or target); coins/xp: per level cleared the first time (XP within the PRD's 10–30);
  //   replay: a cleared level again; lives: mistakes allowed per game (0 = none); hook: the PRD's rewarded boost, up to perGame;
  //   points: score per puzzle (cells × perCell + solve − mistakes × mistake, never below 0);
  //   endless: after all levels, puzzles or rounds until you're out of lives or tap End game; pays from minScore by score;
  //   league: base + per × level for a level cleared; Endless 1 per endlessPer points, up to endlessCap (then miniLeague.dailyCap).
  // Nonogram: fill the picture from row and column clues; levels = grid size.
  nono: { levels: [5, 6, 7, 8, 10, 10], coins: [6, 9, 12, 16, 20, 26], xp: { base: 10, per: 4, max: 30 }, replay: { coinShare: .25, xp: 10 }, lives: 3, hook: { perGame: 3 },
    points: { perCell: 1, solve: 50, mistake: 10 }, endless: { size: 8, minScore: 100, coinsPer: 100, coinCap: 20, xp: { base: 10, per: 2, every: 200, max: 30 } },
    league: { base: 60, per: 35, endlessPer: 5, endlessCap: 300 } },
  // Coin Drop Merge: drop coins into a jar of `cols` columns, `rows` high; equal coins that touch merge. levels = the coin to make.
  coin: { cols: 6, rows: 8, levels: [32, 64, 128, 256, 512, 1024], drops: [1, 2, 4, 8], coins: [6, 9, 12, 16, 20, 26], xp: { base: 10, per: 4, max: 30 }, replay: { coinShare: .25, xp: 10 }, lives: 0, hook: { perGame: 3 },
    endless: { minScore: 500, coinsPer: 500, coinCap: 20, xp: { base: 10, per: 2, every: 1000, max: 30 } },
    league: { base: 60, per: 35, endlessPer: 20, endlessCap: 300 } },
  // Kakuro: each run of white cells adds up to its clue, no repeats in a run. levels = the size of the play area (a clue row and column are added around it).
  kakuro: { levels: [4, 5, 5, 6, 6, 7], coins: [6, 9, 12, 16, 20, 26], xp: { base: 10, per: 4, max: 30 }, replay: { coinShare: .25, xp: 10 }, lives: 3, hook: { perGame: 3 },
    points: { perCell: 3, solve: 50, mistake: 10 }, endless: { size: 6, minScore: 100, coinsPer: 100, coinCap: 20, xp: { base: 10, per: 2, every: 200, max: 30 } },
    league: { base: 60, per: 35, endlessPer: 5, endlessCap: 300 } },
  // Number Path: draw one line 1→2→3… through every cell, matching the numbers shown. levels = grid size.
  path: { levels: [4, 4, 5, 5, 6, 6], clues: [.45, .35, .4, .3, .35, .28], // clues: the share of numbers shown (at least; more if needed for one answer)
    coins: [6, 9, 12, 16, 20, 26], xp: { base: 10, per: 4, max: 30 }, replay: { coinShare: .25, xp: 10 }, lives: 0, hook: { perGame: 3, steps: 3 },
    points: { perCell: 2, solve: 50, mistake: 0 }, endless: { size: 6, clues: .3, minScore: 100, coinsPer: 100, coinCap: 20, xp: { base: 10, per: 2, every: 200, max: 30 } },
    league: { base: 60, per: 35, endlessPer: 5, endlessCap: 300 } },
  // Tap in Order: tap 1…n² on a shuffled grid. levels = [grid size, par seconds]; a wrong tap adds `penalty` seconds.
  // Endless: back-to-back 5×5 rounds; each must finish within `limit` seconds; a round scores max(min, round − perSecond × seconds).
  tap: { levels: [[3, 8], [4, 14], [4, 10], [5, 25], [5, 19], [5, 15]], penalty: 1, coins: [6, 9, 12, 16, 20, 26], xp: { base: 10, per: 4, max: 30 }, replay: { coinShare: .25, xp: 10 }, lives: 0, hook: { perGame: 1 },
    endless: { size: 5, limit: 25, round: 100, perSecond: 3, min: 10, minScore: 100, coinsPer: 100, coinCap: 20, xp: { base: 10, per: 2, every: 200, max: 30 } },
    league: { base: 60, per: 35, endlessPer: 5, endlessCap: 300 } },
  // Hidden Sum: split the grid into groups of touching cells that each add up to the target. levels = [grid size, target].
  sum: { levels: [[4, 10], [4, 12], [5, 12], [5, 15], [6, 15], [6, 20]], coins: [6, 9, 12, 16, 20, 26], xp: { base: 10, per: 4, max: 30 }, replay: { coinShare: .25, xp: 10 }, lives: 3, hook: { perGame: 3 },
    points: { perCell: 2, solve: 50, mistake: 10 }, endless: { size: 6, target: 15, minScore: 100, coinsPer: 100, coinCap: 20, xp: { base: 10, per: 2, every: 200, max: 30 } },
    league: { base: 60, per: 35, endlessPer: 5, endlessCap: 300 } },
  // Sudoku Rush: a timed run of small Sudokus (4×4, then 6×6 after sizeUpAfter solves). givens = starting numbers per size.
  rush: { seconds: 120, boostSeconds: 30, wrongPenalty: 5, sizeUpAfter: 3, givens: { 4: 6, 6: 14 }, points: { 4: 10, 6: 25 }, coins: { 4: 1, 6: 3 }, coinCap: 40, xp: { base: 10, per: 2, max: 30 }, ten: 10,
    league: { 4: 30, 6: 80, perRun: 500 } },                // League points from a run: per puzzle, capped per run (then the shared miniLeague.dailyCap)
  inviteCoins: 200,                                         // each, when an invited friend joins (shown only in the prototype)
  coins: {
    speed: [[.5, 1.5], [.75, 1.3], [1, 1.15], [Infinity, 1]],   // [time ÷ par at most, multiplier]
    accuracy: { none: 1.2, few: 1, fewMax: 2, many: .9 },        // 0 mistakes / 1–2 / 3+; capped at 1 after restart or Relax
    assists: { technique: .1, answer: .2, autoNotes: .2, floor: .5 },
    farmCap: { maxLevel: 1, after: 10, mult: .5 },               // Beginner/Easy pay half after 10 solves at that level today
  },
  score: { perNumber: 10, comboStep: .1, comboMax: 5, comboWindowS: 15, unit: 50, digit: 30, mistake: 20, perfectMult: 1.2 },
  intro: { simpleWins: 5 },                                 // first solves show a simple reward summary (details on tap)
  academy: { practice: 5 },                                 // Technique Academy: practice puzzles per technique badge
  skillTrendDays: 30,                                       // Profile skill profile: trend window
  hints: { technique: 30, answer: 60, easyMaxLevel: 1, easyMult: .5, surgeAfter: 3, surgeMult: 1.5, learnerPuzzles: 3, premiumPerDay: 10, adPerDay: 10, nudgePerPuzzle: 3 },
  league: { group: 30, promote: 5, demote: 5, base: [100, 50, 20], baseRanks: [5, 10], unlockLevel: 5 },
});
