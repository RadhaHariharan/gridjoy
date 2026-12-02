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
// The daily puzzle's difficulty for a day (same for everyone): set by weekday in ECON.daily.byWeekday.
const dailyLevel = (key = dayKey()) => ECON.daily.byWeekday[new Date(key + 'T12:00').getDay()];
function ensureWeek() {
  const wk = dayKey(mondayOf(new Date())) + (S.weekBump ? '+' + S.weekBump : '');
  if (S.weekKey !== wk) { if (S.weekKey && typeof settleWeek === 'function') settleWeek(S.weekKey); S.weekKey = wk; S.weekScore = 0; S.leagueBase = S.demo ? 6200 : 0; save(); }
}
// Mini-games share one daily League budget (ECON.miniLeague.dailyCap). Each result's points are first capped by its own
// game (Rules.*); this adds what still fits today to the week's points. Returns { given, asked, left } for the results sheet.
function awardMiniLeague(points) {
  ensureWeek(); const today = dayKey(), cap = ECON.miniLeague.dailyCap;
  if (!S.miniLeague || S.miniLeague.day !== today) S.miniLeague = { day: today, used: 0 };
  const given = Math.max(0, Math.min(points, cap - S.miniLeague.used));
  S.miniLeague.used += given; S.weekScore += given;
  return { given, asked: points, left: cap - S.miniLeague.used };
}
const miniLeagueLeft = () => ECON.miniLeague.dailyCap - (S.miniLeague && S.miniLeague.day === dayKey() ? S.miniLeague.used : 0);
// the results-sheet line for it
const miniLeagueLine = a => `<div class="l"><span>League points${a.asked > a.given ? ` · today's mini-game limit (${nf(ECON.miniLeague.dailyCap)}) reached` : ` · ${nf(a.left)} more from mini-games today`}</span><span class="num">+${nf(a.given)}</span></div>`;
// League points per mini-game, for the Inspector and the guide (each capped per result, then the shared daily budget)
function miniLeagueRows() {
  const E = ECON, rows = [['Sudoku Rush', `${E.rush.league[4]} per 4×4, ${E.rush.league[6]} per 6×6 · up to ${nf(E.rush.league.perRun)} a run`],
    ['Number Merge', `${Rules.mergeLeague(0)}–${Rules.mergeLeague(E.merge.targets.length - 1)} a level cleared · Endless up to ${nf(E.merge.league.endlessCap)}`]];
  if (E.block) rows.push(['Block Sudoku', `1 per ${E.block.league.per} points · up to ${nf(E.block.league.cap)} a game`]);
  if (E.match) rows.push(['Number Match', `${Rules.matchLeague(0)}–${Rules.matchLeague(E.match.levels.length - 1)} a level cleared · Endless up to ${nf(E.match.league.endlessCap)}`]);
  for (const id of ['nono', 'coin', 'kakuro', 'path', 'tap', 'sum']) if (E[id]) rows.push([MINI.find(g => g.id === id).name, `${Rules.miniLeague(id, 0)}–${Rules.miniLeague(id, E[id].levels.length - 1)} a level cleared · Endless 1 per ${E[id].league.endlessPer} points, up to ${nf(E[id].league.endlessCap)}`]);
  rows.push(['All mini-games together', `at most ${nf(E.miniLeague.dailyCap)} a day`]);
  return rows;
}
// Premium: ECON.freeze.premiumPerWeek free streak freeze each week (PRD), added when the player has room for it.
function premiumWeeklyFreeze() {
  const wk = dayKey(mondayOf(new Date()));
  if (!S.premium || S.premFreezeWeek === wk || S.freezes >= ECON.freeze.max) return false;
  S.freezes = Math.min(ECON.freeze.max, S.freezes + ECON.freeze.premiumPerWeek); S.premFreezeWeek = wk; save(); return true;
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
// Avatar frames earned every ECON.milestones.every levels after ECON.milestones.from (PRD: a cosmetic and coins).
const FRAMES = [['bronze', 'Bronze', '#B87333'], ['silver', 'Silver', '#9AA4AF'], ['gold', 'Gold', '#D4A017'], ['platinum', 'Platinum', '#7FA7B8'], ['emerald', 'Emerald', '#18A058'], ['ruby', 'Ruby', '#C0392B'], ['sapphire', 'Sapphire', '#2F5BEA'], ['amethyst', 'Amethyst', '#8E44AD'], ['obsidian', 'Obsidian', '#3A3F48'], ['aurora', 'Aurora', '#0EA5A0']].map(([id, n, c], k) => ({ id, n, c, lvl: ECON.milestones.from + ECON.milestones.every * (k + 1) }));
const frameAt = L => FRAMES.find(f => f.lvl === L);
// Pays every level gained (and milestone frames). Used by finishing a puzzle and by Dev mode.
function grantLevels(before, after) {
  const r = Rules.levelRewards(before, after), frames = [];
  S.coins += r.coins;
  for (const L of r.milestones) { const f = frameAt(L); if (f && !S.owned.frames.includes(f.id)) { S.owned.frames.push(f.id); frames.push(f); if (!S.equip.frame) S.equip.frame = f.id; } }
  return { coins: r.coins, frames };
}
// One-time sheet when a level-up unlocks something (shown on Home; S.pendingUnlock is set by finishGame).
function unlockInfo(t) {
  if (/league/i.test(t)) return ['Each week you join a group of players in your League. Every solve earns League points, and the top of the group moves up a League on Monday.', 'leagues'];
  if (/duel/i.test(t)) return ['Challenge a friend to the same puzzle. The fastest time wins, with a time penalty for each mistake or hint.', 'leagues'];
  if (typeof MINI !== 'undefined' && MINI.some(g => t.includes(g.name))) return ['A new mini-game is ready in the Games tab.', 'games'];
  if (/frame/i.test(t)) return ['A new avatar frame. Pick it on your Profile.', 'profile'];
  if (/theme|font/i.test(t)) return ['A new look for your board. Find it in the Store.', 'store'];
  return ['', 'home'];
}
function unlockSheet() {
  const p = S.pendingUnlock; if (!p) return; S.pendingUnlock = null; save();
  const items = UNLOCKS.filter(u => u[0] > p.from && u[0] <= p.to); if (!items.length) return;
  const go = unlockInfo(items[0][1])[1];
  openSheet(`${sheetHead(`New at Level ${p.to}`, items.length > 1 ? 'You unlocked a few things.' : 'You unlocked something new.')}
    <div class="list">${items.map(u => `<div class="li"><span class="lvl-badge" style="width:36px;height:36px;font-size:13px">${u[0]}</span><div style="flex:1"><div class="t">${u[1]}</div><div class="s">${unlockInfo(u[1])[0]}</div></div></div>`).join('')}</div>
    <div class="row" style="gap:8px;margin-top:14px"><button class="btn ghost" style="flex:1" data-act="close-sheet">Later</button><button class="btn primary" style="flex:1" id="ul-go">Show me</button></div>`);
  $('#ul-go').onclick = () => { closeSheet(true); if (go === 'leagues' && /duel/i.test(items[0][1])) leagueTab = 'friends'; showTab(go); };
}
const UNLOCKS = [[3, 'Friend duels · Sudoku Rush'], [ECON.league.unlockLevel, 'Weekly leagues · free board theme'], [6, 'Number Merge'], [8, 'Block Sudoku'], [10, 'Number Match · avatar frame · "Thinker"'], [15, 'Nonogram · second free theme'], [20, 'Coin Drop Merge · "Strategist"'], [25, 'Kakuro · premium font'], [30, 'Number Path · "Master Mind"'], [35, 'Tap in Order'], [40, 'Hidden Sum'], [50, 'Gold board theme · "Grandmaster"'], ...FRAMES.map(f => [f.lvl, `${f.n} avatar frame · +${ECON.milestones.coins} coins`])].sort((a, b) => a[0] - b[0]); // sorted, so moving an unlock level in config keeps the road in order
