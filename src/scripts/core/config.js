/* Every economy number in one place: prices, rewards, limits, multipliers and thresholds.
   Logic (core/rules.js and the game) and the text people read (screens, Inspector) both read from here,
   so changing a value here changes it everywhere. Difficulty data (par, base coins, XP, multiplier) is in Engine.LEVELS.
   The 6 leagues (reward multiplier, rival strength, first-time bonus) are TIERS in screens/leagues.js. */
const ECON = Object.freeze({
  startCoins: 200,
  daily: { coins: 30, xp: 50, level: 2 },                 // daily puzzle is always Medium (LEVELS[2])
  firstSolveXp: 20,                                         // first solve of the day
  perfectXpMult: 1.25,
  levelUpCoins: 50,                                         // per level gained
  streak: { bonusFrom: 7, bonusMult: 1.1 },                 // coin bonus on every puzzle once the streak is 7+
  freeze: { cost: 150, max: 2, maxGap: 2 },                 // used automatically for up to 2 missed days
  shield: { cost: 200 },                                    // League shield, current week only
  trophy: { monthlyTarget: 20 },                            // dailies in a calendar month
  secondChance: 50,                                         // coins to continue after the mistake limit
  adCoins: { amount: 25, perDay: 5 },                       // Store: watch an ad for coins
  miniGames: { unlockEarly: 1000, boostCoins: 40 },       // unlock a mini-game before its level; boost without the ad
  inviteCoins: 200,                                         // each, when an invited friend joins (shown only in the prototype)
  coins: {
    speed: [[.5, 1.5], [.75, 1.3], [1, 1.15], [Infinity, 1]],   // [time ÷ par at most, multiplier]
    accuracy: { none: 1.2, few: 1, fewMax: 2, many: .9 },        // 0 mistakes / 1–2 / 3+; capped at 1 after restart or Relax
    assists: { technique: .1, answer: .2, autoNotes: .2, floor: .5 },
    farmCap: { maxLevel: 1, after: 10, mult: .5 },               // Beginner/Easy pay half after 10 solves at that level today
  },
  score: { perNumber: 10, comboStep: .1, comboMax: 5, comboWindowS: 15, unit: 50, digit: 30, mistake: 20, perfectMult: 1.2 },
  hints: { technique: 30, answer: 60, easyMaxLevel: 1, easyMult: .5, surgeAfter: 3, surgeMult: 1.5, learnerPuzzles: 3, premiumPerDay: 10, adPerDay: 10 },
  league: { group: 30, promote: 5, demote: 5, base: [100, 50, 20], baseRanks: [5, 10], unlockLevel: 5 },
});
