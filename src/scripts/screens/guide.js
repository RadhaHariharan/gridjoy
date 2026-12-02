/* How GridJoy works: the player guide in Settings, built from ECON, LV and Rules so it always matches the game. */
/* Every number here is read from ECON (core/config.js), LV (Engine.LEVELS), TIERS, LOGIN, UNLOCKS, MINI or computed with
   Rules, never typed. When a game mechanic is added, changed or removed, update the matching topic here (AGENTS.md §9). */
const gdTable = (head, rows) => `<div class="gd-tw"><table class="gd-t"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const gdP = t => `<p class="gd-p">${t}</p>`;
const gdH = t => `<h3 class="gd-h">${t}</h3>`;
// a list of items, each with labelled effects: rows = [[name, [[label, text], …]], …] (reads better than a wide table on phones)
const gdList = rows => `<div class="gd-list">${rows.map(([n, fx]) => `<div class="gd-li"><b>${n}</b>${fx.map(([k, v]) => `<span><em>${k}</em>${v}</span>`).join('')}</div>`).join('')}</div>`;
const gdTip = t => `<div class="gd-tip">${ic('bulb', 'sm')}<span>${t}</span></div>`;
const gdX = v => '×' + (Number.isInteger(v) ? v.toFixed(1) : String(v));
const lvNames = ids => ids.map(i => LV[i].name).join(' and ');
// one kit mini-game (Nonogram, Coin Drop, Kakuro, Number Path, Tap in Order, Hidden Sum): how it plays and what it pays
function gdKit(id) {
  const D = MK_GAMES[id], K = ECON[id], EN = K.endless, info = MINI.find(g => g.id === id), last = K.levels.length - 1, how = D.how();
  const ends = /End game/.test(D.endsWhen) ? 'ends when you tap End game' : `ends when ${D.endsWhen} or you tap End game`;
  return gdH(`${info.name} · Level ${info.lvl}`) + gdP(`${D.intro} ${how[0][2]} ${how[1][2]}`)
    + gdTable(['Rule', 'Effect'], D.rules())
    + gdTable(['Reward', 'Amount'], [['First clear of a level', `${K.coins[0]}–${K.coins[last]} coins, ${Rules.miniRewards(id, 0).xp}–${Rules.miniRewards(id, last).xp} XP`], ['Replaying a level', `${Math.round(K.replay.coinShare * 100)}% of the coins, ${K.replay.xp} XP`],
      [`Endless game (after all levels; ${ends})`, `from ${nf(EN.minScore)} points: 1 coin per ${nf(EN.coinsPer)} points (up to ${EN.coinCap}), ${EN.xp.base}–${EN.xp.max} XP`],
      ['League points', `${Rules.miniLeague(id, 0)}–${Rules.miniLeague(id, last)} a level cleared; Endless 1 per ${K.league.endlessPer} points (up to ${K.league.endlessCap})`],
      D.double ? ['Double coins', 'watch an ad after winning a level, once a game'] : [D.hookName, `an ad or ${ECON.miniGames.boostCoins} coins, up to ${K.hook.perGame} a game`]]);
}

const GUIDE = [
  { id: 'coins', t: 'Coins', i: 'coin', s: 'How you earn and spend them', body: () => {
    const E = ECON, C = E.coins, sp = C.speed, med = LV[2];
    const ex = Rules.coins({ level: 2, t: med.par * 60 * .75, mistakes: 0, l2: 0, l3: 0, autoNotes: false, capped: false, solvesAtLevelToday: 0, daily: false, streak: 0 });
    return gdP('Coins are what you spend on hints, streak freezes and new looks. Every finished Sudoku pays coins, and how well you play changes how many.')
      + gdH('Rewards by difficulty') + gdP('Harder puzzles pay more coins, more XP and more League points. Killer Sudoku pays the same as Classic at each level.')
      + gdTable(['Difficulty', 'Base coins', 'XP', 'Points'], LV.map(l => [l.name, l.base, `+${l.xp}`, gdX(l.mult)]))
      + gdP(`A Perfect solve gives ${gdX(E.perfectXpMult)} XP (a ${LV[LV.length - 1].name} puzzle: +${Math.round(LV[LV.length - 1].xp * E.perfectXpMult)}) and ${gdX(E.score.perfectMult)} League points. "Points" multiplies every League point you score in that puzzle.`)
      + gdTable(['Difficulty', 'Par time', 'Hints'], LV.map((l, i) => [l.name, `${l.par} min`, `${Rules.hintPrice(i, 2, 0)} / ${Rules.hintPrice(i, 3, 0)} coins`]))
      + gdP('Par time is a typical solve time: finishing faster raises your coins and adds a League time bonus. Hints show the Technique / Answer price.')
      + gdH('Finishing a puzzle') + gdP('The base coins above are multiplied by how fast, how accurately and how independently you solved it.')
      + gdTable(['Speed (your time vs par)', 'Coins'], sp.map(([upTo, m]) => [upTo === Infinity ? 'Slower than par' : upTo === 1 ? 'Within par' : `Within ${Math.round(upTo * 100)}% of par`, gdX(m)]))
      + gdTable(['Accuracy', 'Coins'], [['No mistakes', gdX(C.accuracy.none)], [`1–${C.accuracy.fewMax} mistakes`, gdX(C.accuracy.few)], [`${C.accuracy.fewMax + 1} or more`, gdX(C.accuracy.many)]])
      + gdTable(['Help used', 'Coins'], [['Each Technique hint', `−${C.assists.technique}`], ['Each Answer hint', `−${C.assists.answer}`], ['Auto-notes', `−${C.assists.autoNotes}`], ['Never lower than', gdX(C.assists.floor)]])
      + gdTip(`Example: a ${med.name} puzzle solved in ${Math.round(med.par * .75)} minutes with no mistakes and no hints pays ${ex.coins} coins.`)
      + gdH('More ways to earn') + gdTable(['Source', 'Coins'], [
        ['Daily challenge', `+${E.daily.coins} on top`], [`Streak of ${E.streak.bonusFrom}+ days`, `${gdX(E.streak.bonusMult)} on every puzzle`], ['Each player level gained', `+${E.levelUpCoins}`],
        [`Every ${E.milestones.every} levels after ${E.milestones.from}`, `+${E.milestones.coins} and an avatar frame`],
        ['League week, by rank', `+${nf(Rules.leagueReward(E.league.baseRanks[1] + 1, E.league.group, 0))} to +${nf(Rules.leagueReward(1, E.league.group, TIERS.length - 1))}`],
        ['Reaching a League for the first time', `+${nf(TIERS[1].bonus)} to +${nf(TIERS[TIERS.length - 1].bonus)}`],
        ['Daily reward, 7-day cycle', LOGIN.map(v => '+' + v).join(', ')], ['Watch an ad in the Store', `+${E.adCoins.amount}, up to ${E.adCoins.perDay} a day`], ['Double a win with an ad', '×2 that puzzle']])
      + gdH('Spending') + gdTable(['Item', 'Coins'], [
        ['Technique / Answer hint', `${E.hints.technique} / ${E.hints.answer}`], ['Check my board', `${E.boardCheck.cost}`], ['Second chance after the mistake limit', `${E.secondChance}, or an ad`],
        ['Streak freeze', `${E.freeze.cost}`], ['League shield', `${E.shield.cost}`], ['Mini-game boost', `${E.miniGames.boostCoins}, or an ad`], ['Unlock a mini-game early', nf(E.miniGames.unlockEarly)], ['Board themes and fonts', 'in the Store']])
      + gdP(`Spends over ${E.confirmSpendOver} coins always ask you first. ${lvNames([...Array(C.farmCap.maxLevel + 1).keys()])} pay ${C.farmCap.mult === .5 ? 'half' : gdX(C.farmCap.mult)} after ${C.farmCap.after} solves at that level in one day, so higher levels are the better way to earn.`);
  } },
  { id: 'lower', t: 'What lowers your rewards', i: 'target', s: 'Mistakes, hints and other help', body: () => {
    const E = ECON, C = E.coins, A = C.assists, S2 = E.score, lv = 2, L = LV[lv], t = L.par * 60 * .75;
    const play = (mistakes, l2, l3, extra = {}) => { const perfect = !mistakes && !l2 && !l3 && !extra.capped; return { c: Rules.coins({ level: lv, t, mistakes, l2, l3, autoNotes: !!extra.auto, capped: !!extra.capped, solvesAtLevelToday: 0, daily: false, streak: 0 }).coins, x: Rules.xp({ level: lv, perfect, firstOfDay: false, daily: false, replay: false }).xp, perfect }; };
    const ex = [['No mistakes, no hints', play(0, 0, 0)], ['1 mistake', play(1, 0, 0)], ['1 Technique hint', play(0, 1, 0)], ['1 mistake and 1 Technique hint', play(1, 1, 0)], ['3 mistakes and 1 Answer hint', play(3, 0, 1)], ['Auto-notes on, no mistakes', play(0, 0, 0, { auto: true })]];
    return gdP('Every puzzle pays more when you solve it on your own, cleanly and quickly. Here is everything that lowers what you earn, so nothing is a surprise.')
      + gdH('Perfect solves') + gdP(`A solve is <b>Perfect</b> when you make no mistakes, use no Technique or Answer hints (free ones count too), don't restart and aren't in Relax mode. Perfect gives ${gdX(E.perfectXpMult)} XP and ${gdX(S2.perfectMult)} League points. Nudges, the Mistake check and the Note check keep it.`)
      + gdH(`The same ${L.name} puzzle, solved in ${Math.round(L.par * .75)} minutes`) + gdTable(['How it went', 'Coins', 'XP'], ex.map(([n, r]) => [n, r.c, `${r.x}${r.perfect ? ' (Perfect)' : ''}`]))
      + gdH('What each one changes') + gdList([
        ['Each mistake', [['Coins', `1–${C.accuracy.fewMax} mistakes ${gdX(C.accuracy.few)}, ${C.accuracy.fewMax + 1} or more ${gdX(C.accuracy.many)} (instead of ${gdX(C.accuracy.none)})`], ['XP and League points', `no Perfect · −${S2.mistake} × difficulty points · breaks your combo`]]],
        ['Technique hint', [['Coins', `−${A.technique} help`], ['XP and League points', 'no Perfect']]],
        ['Answer hint', [['Coins', `−${A.answer} help`], ['XP and League points', 'no Perfect · that cell scores 0']]],
        ['Auto-notes', [['Coins', `−${A.autoNotes} help`], ['XP and League points', 'no change']]],
        ['Slower than par', [['Coins', `speed ${gdX(C.speed[C.speed.length - 1][1])}`], ['XP and League points', 'no time bonus']]],
        ['Restart', [['Coins', `accuracy at most ${gdX(1)}`], ['XP and League points', 'no Perfect']]],
        ['Relax mode (after the mistake limit)', [['Coins', `accuracy at most ${gdX(1)}`], ['XP and League points', 'no Perfect · 0 League points']]],
        [`More than ${C.farmCap.after} ${lvNames([...Array(C.farmCap.maxLevel + 1).keys()])} solves in a day`, [['Coins', gdX(C.farmCap.mult)], ['XP and League points', 'no change']]],
        ['Nudge, Mistake check, Note check', [['Coins', 'no change'], ['XP and League points', 'no change']]]])
      + gdTip(`Help never takes away more than half your coins: the help multiplier stops at ${gdX(A.floor)}. Practice and replays pay nothing at all (see Fair play).`);
  } },
  { id: 'xp', t: 'XP and levels', i: 'star', s: 'How your player level grows', body: () => {
    const E = ECON, D = E.duel, R = E.rush, M = E.merge, MT = E.match, B = E.block;
    return gdP('XP raises your player level, which unlocks mini-games, Leagues and new looks. XP never goes down, and hints never reduce it.')
      + gdH('Earning XP') + gdTable(['Source', 'XP'], [
        ...LV.map(l => [`${l.name} puzzle`, `+${l.xp}`]), ['Perfect solve (no mistakes, no Technique or Answer hints, no restart)', gdX(E.perfectXpMult)], ['First puzzle of the day', `+${E.firstSolveXp}`], ['Daily challenge', `+${E.daily.xp}`],
        ['Duel won / lost', `+${D.xpWin} / +${D.xpLoss}`], ['Sudoku Rush run (at least 1 puzzle solved)', `+${R.xp.base} to +${R.xp.max}`], ['Number Merge level (first clear)', `+${Rules.mergeRewards(0).xp} to +${Rules.mergeRewards(M.targets.length - 1).xp}`], ['Block Sudoku level (first clear)', `+${Rules.blockRewards(0).xp} to +${Rules.blockRewards(B.targets.length - 1).xp}`], ['Number Match level (first clear)', `+${Rules.matchRewards(0).xp} to +${Rules.matchRewards(MT.levels.length - 1).xp}`], ['Nonogram, Coin Drop, Kakuro, Number Path, Tap in Order and Hidden Sum levels (first clear)', `+${Math.min(...MK_IDS.map(id => Rules.miniRewards(id, 0).xp))} to +${Math.max(...MK_IDS.map(id => Rules.miniRewards(id, ECON[id].levels.length - 1).xp))}`], ['Mini-game replay or Endless game', `+${M.replay.xp} to +${M.endless.xp.max}`]])
      + gdH('Levels') + gdP('Each level needs a little more XP than the one before.')
      + gdTable(['Level', 'Total XP', 'Title'], [2, 5, 10, 20, 30, 50].map(L => [L, nf(xpAt(L)), titleFor(L)]))
      + gdH('What levels unlock') + gdTable(['Level', 'Unlocks'], UNLOCKS.filter(u => u[0] <= E.milestones.from + E.milestones.every).map(u => [u[0], u[1]]))
      + gdTip('Practice puzzles, replays of a finished daily and Academy practice give no XP, so your level always reflects real play.');
  } },
  { id: 'league', t: 'League points', i: 'trophy', s: 'How weekly Leagues are ranked', body: () => {
    const L = ECON.league, S2 = ECON.score, R = ECON.rush.league;
    return gdP(`Each week you play in a group of ${L.group} players in your League. Your League points for the week decide your rank. On Monday the top ${L.promote} move up a League and the bottom ${L.demote} move down.`)
      + gdTable(['League', 'Rewards ×'], TIERS.map(t => [t.name, gdX(t.mult)]))
      + gdH('Points from a Sudoku') + gdP('Points reward solving skill. Every difficulty multiplies them.')
      + gdTable(['While you play', 'Points'], [['Correct number', `${S2.perNumber} × difficulty`], ['Quick combo', `+${Math.round(S2.comboStep * 100)}% a step, up to +${Math.round(S2.comboStep * S2.comboMax * 100)}%`], ['Row, column or box finished', `${S2.unit} × difficulty`], ['All nine of a number placed', `${S2.digit} × difficulty`], ['Mistake', `−${S2.mistake} × difficulty`], ['Number placed by a hint', '0']])
      + gdTable(['When you finish', 'Points'], [['Time bonus', 'seconds under par × difficulty'], ['Perfect solve (see What lowers your rewards)', `×${S2.perfectMult}`]])
      + gdTable(['Difficulty', 'Multiplier'], LV.map(l => [l.name, gdX(l.mult)]))
      + gdH('Points from mini-games') + gdP(`Mini-games add a little to your League points too. Each result is capped by its own game, and <b>all mini-games together add at most ${nf(ECON.miniLeague.dailyCap)} a day</b>, so Sudoku stays the main way to climb.`) + gdTable(['Game', 'League points'], miniLeagueRows())
      + gdTip(`Killer Sudoku earns points like Classic. Practice puzzles and replays earn none. A League shield (${ECON.shield.cost} coins) keeps you from moving down for one week.`);
  } },
  { id: 'hints', t: 'Hints', i: 'bulb', s: 'The three steps and what they cost', body: () => {
    const H = ECON.hints, C = ECON.coins.assists;
    return gdP('Hints teach instead of just giving answers. Each one has up to three steps.')
      + gdTable(['Step', 'What you see', 'Cost'], [['1 · Nudge', 'Where to look', `Free, up to ${H.nudgePerPuzzle} a puzzle`], ['2 · Technique', 'The technique, with the cells that prove it', `${Rules.hintPrice(2, 2, 0)} coins`], ['3 · Answer', 'The number, placed and explained', `${Rules.hintPrice(2, 3, 0)} coins`]])
      + gdTable(['Price rule', 'Effect'], [[lvNames([...Array(H.easyMaxLevel + 1).keys()]), `half price (${Rules.hintPrice(0, 2, 0)} / ${Rules.hintPrice(0, 3, 0)})`], [`After ${H.surgeAfter} paid hints in one puzzle`, gdX(H.surgeMult)]])
      + gdH('Free hints first') + gdP(`Before any coins are spent, GridJoy uses: your first ${H.learnerPuzzles} puzzles (all free), Premium's ${H.premiumPerDay} a day, one free hint each day, then hint tokens. Short of coins? Watch an ad for that hint (up to ${H.adPerDay} a day).`)
      + gdH('How hints affect rewards') + gdTable(['Hint', 'Coins', 'Points'], [['Nudge', 'no change', 'no change'], ['Technique', `−${C.technique} from the help multiplier`, 'no change'], ['Answer', `−${C.answer} from the help multiplier`, 'that cell scores 0']])
      + gdTip('A wrong number or a note that leaves out the answer is pointed out for free before any hint, so a hint never builds on a mistake.');
  } },
  { id: 'daily', t: 'Daily challenge and streaks', i: 'flame', s: 'One puzzle a day, for everyone', body: () => {
    const E = ECON, days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    return gdP(`Everyone gets the same daily puzzle, and it resets at local midnight. It pays +${E.daily.coins} coins and +${E.daily.xp} XP on top of the usual rewards.`)
      + gdTable(['Day', 'Difficulty'], days.map((d, k) => [d, LV[E.daily.byWeekday[(k + 1) % 7]].name]))
      + gdH('Streaks') + gdP(`Solve the daily on consecutive days to build a streak. From ${E.streak.bonusFrom} days, every puzzle pays ${gdX(E.streak.bonusMult)} coins.`)
      + gdTable(['Rule', 'Value'], [['Streak freeze', `${E.freeze.cost} coins, hold up to ${E.freeze.max}`], ['How a freeze works', `used by itself when you miss up to ${E.freeze.maxGap} days`], ['Premium', `${E.freeze.premiumPerWeek} free freeze a week`], ['Monthly trophy', `solve ${E.trophy.monthlyTarget} dailies in a month`], ['Missed days', 'playable as practice (no rewards)']]);
  } },
  { id: 'games', t: 'Killer Sudoku and mini-games', i: 'games', s: 'What each game rewards', body: () => {
    const R = ECON.rush, M = ECON.merge, MT = ECON.match, B = ECON.block, lvlOf = id => MINI.find(g => g.id === id).lvl, boost = ECON.miniGames.boostCoins;
    return gdH('Killer Sudoku') + gdP('A Sudoku variant with cages that add up to their sums. It uses the same six levels, hints, coins, XP and League points as Classic. Its stats and badges are kept separately.')
      + gdH(`Sudoku Rush · Level ${lvlOf('rush')}`) + gdTable(['Reward', 'Amount'], [['Coins', `${R.coins[4]} per 4×4, ${R.coins[6]} per 6×6 (up to ${R.coinCap} a run)`], ['XP', `${R.xp.base} + ${R.xp.per} per puzzle (up to ${R.xp.max}); none if nothing is solved`], ['League points', `up to ${nf(R.league.perRun)} a run (shared daily limit, see League points)`], [`+${R.boostSeconds} seconds`, `once a run: an ad or ${ECON.miniGames.boostCoins} coins`]])
      + gdP('Each mini-game has a short how-to-play and a practice board the first time you open it. Levels pay in full the first time you clear them; after the last level, Endless opens.')
      + gdH(`Number Merge · Level ${lvlOf('merge')}`) + gdTable(['Reward', 'Amount'], [['First clear of a level', `${M.coins[0]}–${M.coins[M.coins.length - 1]} coins, ${Rules.mergeRewards(0).xp}–${Rules.mergeRewards(M.targets.length - 1).xp} XP`], ['Replaying a level', `${Math.round(M.replay.coinShare * 100)}% of the coins, ${M.replay.xp} XP`], ['Endless game (after all levels; ends when you\'re stuck or tap End game)', `from ${nf(M.endless.minScore)} points: 1 coin per ${nf(M.endless.coinsPer)} points (up to ${M.endless.coinCap}), ${M.endless.xp.base}–${M.endless.xp.max} XP`], ['League points', `${Rules.mergeLeague(0)}–${Rules.mergeLeague(M.targets.length - 1)} a level cleared; Endless 1 per ${M.league.endlessPer} points (up to ${M.league.endlessCap})`], [`Undo ${M.undo.moves} moves`, `an ad or ${boost} coins, up to ${M.undo.perGame} a game`]])
      + gdH(`Block Sudoku · Level ${lvlOf('block')}`) + gdP(`Drag pieces onto a 9×9 board. A full row, column or 3×3 box clears: ${B.points.cell} point a cell, ${B.points.unit} a clear, +${B.points.combo} for each extra clear in one move. Each level has a score to reach, from ${nf(B.targets[0])} to ${nf(B.targets[B.targets.length - 1])}.`)
      + gdTable(['Reward', 'Amount'], [['First clear of a level', `${B.coins[0]}–${B.coins[B.coins.length - 1]} coins, ${Rules.blockRewards(0).xp}–${Rules.blockRewards(B.targets.length - 1).xp} XP`], ['Replaying a level', `${Math.round(B.replay.coinShare * 100)}% of the coins, ${B.replay.xp} XP`], ['Endless game (after all levels; ends when you\'re stuck or tap End game)', `from ${nf(B.endless.minScore)} points: 1 coin per ${nf(B.endless.coinsPer)} points (up to ${B.endless.coinCap}), ${B.endless.xp.base}–${B.endless.xp.max} XP`], ['League points', `1 per ${B.league.per} points when a game ends (up to ${B.league.cap})`], ['No piece fits: turn your pieces or get 3 new ones', `an ad or ${boost} coins, up to ${B.rescue.perGame} a game`]])
      + gdH(`Number Match · Level ${lvlOf('match')}`) + gdP(`Tap two numbers that are equal or add up to 10, with nothing but cleared cells between them (across, down, diagonally, or in reading order, where the end of one row runs on to the start of the next). If a 2 and an 8 have other numbers between them, clear those first. Clear the whole board to win the level. A pair scores ${MT.points.pair}, a cleared row ${MT.points.row}, a cleared board ${MT.points.clear}.`)
      + gdTable(['Reward', 'Amount'], [['First clear of a level', `${MT.coins[0]}–${MT.coins[MT.coins.length - 1]} coins, ${Rules.matchRewards(0).xp}–${Rules.matchRewards(MT.levels.length - 1).xp} XP`], ['Replaying a level', `${Math.round(MT.replay.coinShare * 100)}% of the coins, ${MT.replay.xp} XP`], ['Endless game (after all levels; ends when you\'re stuck or tap End game)', `from ${nf(MT.endless.minScore)} points: 1 coin per ${nf(MT.endless.coinsPer)} points (up to ${MT.endless.coinCap}), ${MT.endless.xp.base}–${MT.endless.xp.max} XP`], ['League points', `${Rules.matchLeague(0)}–${Rules.matchLeague(MT.levels.length - 1)} a level cleared; Endless 1 per ${MT.league.endlessPer} points (up to ${MT.league.endlessCap})`], ['Hints', `${MT.hints} free a game`], ['Out of pairs and adds: an Extra row', `an ad or ${boost} coins, up to ${MT.extra.perGame} a game`]])
      + MK_IDS.map(gdKit).join('')
      + gdTip(`Mini-games unlock with your player level, or early for ${nf(ECON.miniGames.unlockEarly)} coins. They are never sold for money.`);
  } },
  { id: 'calc', t: 'Rewards calculator', i: 'target', s: 'Try a result and see its coins, XP and League points', body: () => gdP('Pick a game and how it went. The numbers come from the same formulas the game uses.') + `<div class="gc" id="gc"></div>`, bind: () => { calcRender(true); setTimeout(() => { const g = $('[data-calc="game"]'); if (g) g.focus({ preventScroll: true }); }, 90); } }, // the sheet focuses its first input: keep the keyboard closed
  { id: 'fair', t: 'Fair play', i: 'shield', s: 'What earns nothing, and why', body: () => gdTable(['Situation', 'Rewards'], [
      ['Practice puzzles and replays of a finished daily', 'no coins, XP or points'], ['Technique Academy practice', 'badge progress only'], ['After a restart or in Relax mode', 'accuracy bonus capped at ×1.0, no Perfect'], ['Cells filled by an Answer hint', 'score 0 points'], ['Replaying a mini-game level', `${Math.round(ECON.merge.replay.coinShare * 100)}% of the coins and ${ECON.merge.replay.xp} XP`], ['A mini-game level not cleared, or a restarted board', 'no coins or XP'], ['An Endless game below its minimum score, or a Rush run with nothing solved', 'no coins or XP'], ['Leaving a mini-game to come back later', 'nothing changes until the game ends: score, best and rewards are counted then'], ['Mini-game League points', `at most ${nf(ECON.miniLeague.dailyCap)} a day, all mini-games together`]])
    + gdP('Every puzzle has exactly one solution and can be solved by logic, so you never need to guess. Ads never interrupt a puzzle: you choose when to watch one for a reward.') }
];

let guideAt = null;
function openGuide() {
  guideAt = null;
  openSheet(`${sheetHead('How GridJoy works', 'Coins, XP, League points and more, explained with the exact numbers the game uses.')}
    <div class="list">${GUIDE.map(g => `<button class="li" data-act="guide-topic" data-id="${g.id}"><span class="gd-ic">${ic(g.i, 'sm')}</span><div style="flex:1;min-width:0"><div class="t">${g.t}</div><div class="s">${g.s}</div></div>${ic('chev', 'sm')}</button>`).join('')}</div>
    <p class="muted" style="font-size:12.5px;margin:12px 2px 0">These numbers come straight from the game's settings, so they're always current.</p>`);
}
function openGuideTopic(id) {
  const k = GUIDE.findIndex(g => g.id === id), g = GUIDE[k], next = GUIDE[k + 1];
  guideAt = id;
  openSheet(`${sheetHead(g.t, g.s, { back: 'guide-open', backLabel: 'All topics' })}<div class="gd">${g.body()}</div>
    ${next ? `<button class="gd-next" data-act="guide-topic" data-id="${next.id}"><span><span class="ac-eyebrow">Next</span><b>${next.t}</b></span>${ic('chev', 'sm')}</button>` : `<button class="btn ghost block" style="margin-top:16px" data-act="guide-open">All topics</button>`}`);
  if (g.bind) g.bind();
}
ACTIONS['guide-open'] = () => openGuide();
ACTIONS['guide-topic'] = t => openGuideTopic(t.dataset.id);

/* ---------- Rewards calculator (a guide topic, also opened from Settings) ----------
   Every result is computed with Rules, exactly as the game pays it. */
const CALC = { game: 'sudoku', level: 2, min: 9, mistakes: 0, l2: 0, l3: 0, auto: false, restart: false, daily: false, first: false, streak: 0, s4: 3, s6: 1, mode: 'first', lv: 0, score: 1000, tile: 512 };
const calcGames = () => [['sudoku', 'Sudoku (Classic or Killer)'], ['rush', 'Sudoku Rush'], ['merge', 'Number Merge'], ['block', 'Block Sudoku'], ['match', 'Number Match'], ...MK_IDS.map(id => [id, MINI.find(g => g.id === id).name])];
const calcLevels = id => ({ merge: ECON.merge.targets, block: ECON.block.targets, match: ECON.match.levels }[id] || ECON[id].levels).length;
function calcForm() {
  const C = CALC, sel = (k, opts, label) => `<label class="gc-f"><span>${label}</span><select data-calc="${k}">${opts.map(([v, t]) => `<option value="${v}" ${String(C[k]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  const num = (k, label, min = 0, max = 999999) => `<label class="gc-f"><span>${label}</span><input type="number" inputmode="numeric" min="${min}" max="${max}" value="${C[k]}" data-calc="${k}"></label>`;
  const tog = (k, label) => `<label class="gc-t"><input type="checkbox" data-calc="${k}" ${C[k] ? 'checked' : ''}><span>${label}</span></label>`;
  let f = sel('game', calcGames(), 'Game');
  if (C.game === 'sudoku') f += sel('level', LV.map((l, i) => [i, `${l.name} · par ${l.par} min`]), 'Difficulty') + num('min', 'Time (minutes)', 1, 600) + num('mistakes', 'Mistakes', 0, 50) + num('l2', 'Technique hints', 0, 50) + num('l3', 'Answer hints', 0, 50) + num('streak', 'Streak (days)', 0, 999)
    + `<div class="gc-ts">${tog('auto', 'Auto-notes on')}${tog('restart', 'Restarted or in Relax mode')}${tog('daily', 'Daily challenge')}${tog('first', 'First puzzle of the day')}</div>`;
  else if (C.game === 'rush') f += num('s4', '4×4 puzzles solved', 0, 99) + num('s6', '6×6 puzzles solved', 0, 99);
  else {
    f += sel('mode', [['first', 'Level cleared, first time'], ['replay', 'Level replayed'], ['endless', 'Endless game']], 'Result');
    if (C.mode !== 'endless') f += sel('lv', [...Array(calcLevels(C.game))].map((_, k) => [k, `Level ${k + 1}`]), 'Level');
    if (C.mode === 'endless' || C.game === 'block') f += num('score', 'Score', 0);
    if (C.mode === 'endless' && C.game === 'merge') f += num('tile', 'Biggest tile', 2);
  }
  return `<div class="gc-form">${f}</div><div id="gc-out"></div>`;
}
function calcOut() {
  const C = CALC, rows = [], tip = [];
  let coins = 0, xp = 0, league = null;
  if (C.game === 'sudoku') {
    const lv = +C.level, t = Math.max(1, +C.min) * 60, perfect = !C.mistakes && !C.l2 && !C.l3 && !C.restart;
    const c = Rules.coins({ level: lv, t, mistakes: +C.mistakes, l2: +C.l2, l3: +C.l3, autoNotes: C.auto, capped: C.restart, solvesAtLevelToday: 0, daily: C.daily, streak: +C.streak }), x = Rules.xp({ level: lv, perfect, firstOfDay: C.first, daily: C.daily, replay: false });
    coins = c.coins; xp = x.xp; c.lines.forEach(([a, b]) => rows.push([a, b]));
    const fs = Rules.finishScore({ level: lv, t, placed: 0, perfect: false, relax: false, replay: false });
    rows.push(['XP', x.lines.join(' · ')]);
    tip.push(perfect ? `Perfect solve: ${gdX(ECON.perfectXpMult)} XP and ${gdX(ECON.score.perfectMult)} on every League point.` : 'Not Perfect: a mistake, a Technique or Answer hint, or a restart takes away the Perfect bonus.');
    tip.push(`League points come from each number you place (${ECON.score.perNumber} × ${gdX(LV[lv].mult)}), finished rows, columns and boxes, minus ${ECON.score.mistake} × ${gdX(LV[lv].mult)} a mistake, plus a time bonus of <b>${nf(fs.timeBonus)}</b> here.${C.restart ? ' Relax mode earns no League points.' : ''}`);
  } else if (C.game === 'rush') {
    const r = Rules.rushRewards({ solved4: +C.s4, solved6: +C.s6 }); coins = r.coins; xp = r.xp; league = r.league;
    rows.push(['Puzzles', `${+C.s4} × 4×4, ${+C.s6} × 6×6`], ['Rush points', nf(r.points)]);
    if (!(+C.s4 + +C.s6)) tip.push('A run with nothing solved pays no XP.');
  } else {
    const id = C.game, lv = +C.lv, endless = C.mode === 'endless', replay = C.mode === 'replay', score = Math.max(0, +C.score);
    const rw = endless ? ({ merge: () => Rules.mergeEndlessRewards(score, Math.max(2, +C.tile)), block: () => Rules.blockEndlessRewards(score), match: () => Rules.matchEndlessRewards(score) }[id] || (() => Rules.miniEndlessRewards(id, score)))()
      : ({ merge: Rules.mergeRewards, block: Rules.blockRewards, match: Rules.matchRewards }[id] || ((l, r) => Rules.miniRewards(id, l, r)))(lv, replay);
    coins = rw.coins; xp = rw.xp;
    league = id === 'block' ? Rules.blockLeague(score) : ({ merge: Rules.mergeLeague, match: Rules.matchLeague }[id] || ((l, s2) => Rules.miniLeague(id, l, s2)))(endless ? -1 : lv, score);
    const EN = ECON[id].endless;
    if (endless) { rows.push(['Score', nf(score)]); if (score < EN.minScore) tip.push(`Endless pays nothing below ${nf(EN.minScore)} points.`); else tip.push(`1 coin per ${nf(EN.coinsPer)} points, up to ${EN.coinCap}.`); }
    else rows.push(['Level', `${lv + 1}${replay ? ' (replay)' : ''}`]);
    if (replay) tip.push(`A replay pays ${Math.round(ECON[id].replay.coinShare * 100)}% of the coins and ${ECON[id].replay.xp} XP.`);
    const left = miniLeagueLeft(); if (league > left) tip.push(`You have ${nf(left)} mini-game League points left today, so this would add ${nf(left)}.`);
    else tip.push(`All mini-games together add at most ${nf(ECON.miniLeague.dailyCap)} League points a day (${nf(left)} left today).`);
  }
  const li = levelInfo(), after = levelInfo(S.xp + xp);
  rows.push(['Your level', after.level > li.level ? `${li.level} → <b>${after.level}</b>` : `${li.level} · ${nf(li.into + xp)} of ${nf(li.need)} XP`]);
  const tot = `<div class="gc-tot"><div><b class="num">${nf(coins)}</b><span>coins</span></div><div><b class="num">+${nf(xp)}</b><span>XP</span></div><div><b class="num">${league === null ? '–' : nf(league)}</b><span>League points</span></div></div>`;
  return tot + gdTable(['How it adds up', ''], rows) + tip.map(gdTip).join('');
}
function calcRender(form) {
  const box = $('#gc'); if (!box) return;
  if (form) {
    box.innerHTML = calcForm();
    box.querySelectorAll('[data-calc]').forEach(el => el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', () => {
      const k = el.dataset.calc; CALC[k] = el.type === 'checkbox' ? el.checked : el.tagName === 'SELECT' && !['game', 'mode'].includes(k) ? +el.value : el.type === 'number' ? (el.value === '' ? 0 : +el.value) : el.value;
      if (k === 'game') { CALC.lv = 0; CALC.mode = 'first'; CALC.score = { merge: 2000, block: 1500, match: 600 }[CALC.game] || 500; }
      if (k === 'game' || k === 'mode') calcRender(true); else $('#gc-out').innerHTML = calcOut();
    }));
  }
  $('#gc-out').innerHTML = calcOut();
}
ACTIONS['calc-open'] = () => openGuideTopic('calc');
