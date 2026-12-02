/* Levels and XP curve, streaks, daily reset, week rollover and streak freezes. */
/* ---------------- progression ---------------- */
const xpAt = L => 100 * (L - 1) + 25 * (L - 1) * (L - 2);
function levelInfo(xp = S.xp) {
  let L = 1; while (xpAt(L + 1) <= xp) L++;
  const into = xp - xpAt(L), need = xpAt(L + 1) - xpAt(L);
  return { level: L, into, need, title: titleFor(L) };
}
function titleFor(L) { return L >= 50 ? 'Grandmaster' : L >= 30 ? 'Master Mind' : L >= 20 ? 'Strategist' : L >= 10 ? 'Thinker' : L >= 5 ? 'Solver' : 'Novice'; }
function streak() {
  let d = new Date(); let n = 0;
  if (!S.dailyDone[dayKey(d)] && !S.frozen[dayKey(d)]) d = addDays(d, -1);
  while (S.dailyDone[dayKey(d)] || S.frozen[dayKey(d)]) { n++; d = addDays(d, -1); }
  return n;
}
function ensureWeek() {
  const wk = dayKey(mondayOf(new Date())) + (S.weekBump ? '+' + S.weekBump : '');
  if (S.weekKey !== wk) { if (S.weekKey && typeof settleWeek === 'function') settleWeek(S.weekKey); S.weekKey = wk; S.weekScore = 0; S.leagueBase = S.demo ? 6200 : 0; save(); }
}
function applyFreezes() {
  // Once a day: if the days just before today were missed right after a streak, spend held freezes on them.
  const today = dayKey(); if (S.freezeCheck === today) return; S.freezeCheck = today;
  const has = k => S.dailyDone[k] || S.frozen[k];
  const gap = []; let d = addDays(new Date(), -1);
  while (!has(dayKey(d)) && gap.length <= ECON.freeze.maxGap) { gap.push(dayKey(d)); d = addDays(d, -1); }
  if (!gap.length || !has(dayKey(d)) || gap.length > S.freezes) { save(); return; }
  gap.forEach(k => S.frozen[k] = true); S.freezes -= gap.length; S.freezeUsed = { day: today, n: gap.length }; save();
}
function ensureToday() {
  const t = dayKey();
  if (S.hintDay !== t) { S.hintDay = t; S.freeHintUsed = false; }
  if (S.solvesToday.day !== t) S.solvesToday = { day: t, byLevel: {} };
}
const MINI = [
  { id: 'rush', name: 'Sudoku Rush', lvl: 3, color: '#0E7C70', desc: 'Solve as many 4×4 and 6×6 Sudokus as you can in 2 minutes.', hook: '+30 seconds' },
  { id: 'merge', name: 'Number Merge', lvl: 6, color: '#B45A00', desc: 'Swipe tiles to merge equal numbers and reach the target tile.', hook: 'Undo the last 3 moves' },
  { id: 'block', name: 'Block Sudoku', lvl: 8, color: '#6A3FD1', desc: 'Place blocks on a 9×9 grid. Clear rows, columns or boxes.', hook: 'Rotate or swap a piece' },
  { id: 'match', name: 'Number Match', lvl: 10, color: '#C0392B', desc: 'Clear pairs that are equal or add up to 10. Add rows when stuck.', hook: 'Extra row' },
  { id: 'nono', name: 'Nonogram', lvl: 15, color: '#2F5BEA', desc: 'Fill cells from the row and column clues to reveal a picture.', hook: 'Reveal a line' },
  { id: 'coin', name: 'Coin Drop Merge', lvl: 20, color: '#A67C00', desc: 'Drop numbered coins into a jar. Equal coins merge.', hook: 'Remove the top coin' },
  { id: 'kakuro', name: 'Kakuro', lvl: 25, color: '#16705A', desc: 'A number crossword: each run adds up to its clue, with no repeats.', hook: 'Hint a run' },
  { id: 'path', name: 'Number Path', lvl: 30, color: '#8E3B8E', desc: 'Draw one line 1→2→3… through every cell.', hook: 'Show the next 3 steps' },
  { id: 'tap', name: 'Tap in Order', lvl: 35, color: '#4A5262', desc: 'Tap 1 to 25 on a shuffled grid as fast as you can.', hook: 'Double coins' },
  { id: 'sum', name: 'Hidden Sum', lvl: 40, color: '#1F6E8C', desc: 'Find groups of adjacent cells that add up to a target.', hook: 'Reveal one group' }
];
const UNLOCKS = [[3, 'Friend duels · Sudoku Rush'], [ECON.league.unlockLevel, 'Weekly leagues · free board theme'], [6, 'Number Merge'], [8, 'Block Sudoku'], [10, 'Number Match · avatar frame · "Thinker"'], [15, 'Nonogram · second free theme'], [20, 'Coin Drop Merge · "Strategist"'], [25, 'Kakuro · premium font'], [30, 'Number Path · "Master Mind"'], [35, 'Tap in Order'], [40, 'Hidden Sum'], [50, 'Gold board theme · "Grandmaster"']].sort((a, b) => a[0] - b[0]); // sorted, so moving an unlock level in config keeps the road in order
