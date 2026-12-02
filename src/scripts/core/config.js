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
  duel: { rematchSameSeed: 20 },                            // rematch with a fresh puzzle is free; the same puzzle costs this
  secondChance: 50,                                         // coins to continue after the mistake limit
  adCoins: { amount: 25, perDay: 5 },                       // Store: watch an ad for coins
  miniGames: { unlockEarly: 1000, boostCoins: 40 },
  // Number Merge: reach targets[level] on a size×size board. Coins and XP per level cleared (XP within the PRD's 10–30).
  // undo: when out of moves (or any time), undo the last `moves` moves for an ad or ECON.miniGames.boostCoins, up to perGame times.
  merge: { size: 4, targets: [64, 128, 256, 512, 1024, 2048], coins: [5, 8, 12, 16, 22, 30], xp: { base: 10, per: 4, max: 30 }, undo: { moves: 3, perGame: 3 }, fourChance: .1, tutorialTarget: 16,
    replay: { coinShare: .25, xp: 10 },                     // clearing a level again: a share of its coins (at least 1) and flat XP
    endless: { coinsPer: 1000, coinCap: 20, xp: { base: 10, perDoubling: 5, from: 256, max: 30 } } }, // after all levels: coins by score, XP by biggest tile
  // Sudoku Rush: a timed run of small Sudokus (4×4, then 6×6 after sizeUpAfter solves). givens = starting numbers per size.
  rush: { seconds: 120, boostSeconds: 30, wrongPenalty: 5, sizeUpAfter: 3, givens: { 4: 6, 6: 14 }, points: { 4: 10, 6: 25 }, coins: { 4: 1, 6: 3 }, coinCap: 40, xp: { base: 10, per: 2, max: 30 }, ten: 10,
    league: { 4: 30, 6: 80, perRun: 500, runsPerDay: 3 } }, // League points from a run: per puzzle, capped per run; only the first runsPerDay runs a day count       // unlock a mini-game before its level; boost without the ad
  inviteCoins: 200,                                         // each, when an invited friend joins (shown only in the prototype)
  coins: {
    speed: [[.5, 1.5], [.75, 1.3], [1, 1.15], [Infinity, 1]],   // [time ÷ par at most, multiplier]
    accuracy: { none: 1.2, few: 1, fewMax: 2, many: .9 },        // 0 mistakes / 1–2 / 3+; capped at 1 after restart or Relax
    assists: { technique: .1, answer: .2, autoNotes: .2, floor: .5 },
    farmCap: { maxLevel: 1, after: 10, mult: .5 },               // Beginner/Easy pay half after 10 solves at that level today
  },
  score: { perNumber: 10, comboStep: .1, comboMax: 5, comboWindowS: 15, unit: 50, digit: 30, mistake: 20, perfectMult: 1.2 },
  intro: { simpleWins: 5 },                                 // first solves show a simple reward summary (details on tap)
  academy: { practice: 5 },
  skillTrendDays: 30,                                       // Profile skill profile: trend window                                // Technique Academy: practice puzzles per technique badge
  hints: { technique: 30, answer: 60, easyMaxLevel: 1, easyMult: .5, surgeAfter: 3, surgeMult: 1.5, learnerPuzzles: 3, premiumPerDay: 10, adPerDay: 10, nudgePerPuzzle: 3 },
  league: { group: 30, promote: 5, demote: 5, base: [100, 50, 20], baseRanks: [5, 10], unlockLevel: 5 },
});
