/* Dev mode: changes real saved data and simulates real wins for testing. */
/* ---------------- DEV MODE ----------------
   Every action changes real saved state. "Simulate a win" plays a real puzzle through the game's own
   placement and finish code, so coins, XP, league points, stats and bests update exactly as in play. */
const DV = { level: 2, min: 9, mistakes: 0, l2: 0, l3: 0, combo: 'natural', daily: false, setLevel: 12, streak: 7, rank: 5, tier: 3, best: { 0: '', 1: '', 2: '', 3: '', 4: '', 5: '' } };
IC.dv = DV;
const devBtn = (act, label, kind = '') => `<button class="dv-btn ${kind}" data-dev="${act}">${label}</button>`;
const parseMS = v => { const m = String(v).trim().match(/^(\d{1,3})(?::(\d{1,2}))?$/); return m ? (+m[1]) * 60 + (+(m[2] || 0)) : NaN; };
function devRefresh(msg) {
  save(); applySettings(); buildNav(); paintThemeBtn();
  if ($('#game').classList.contains('active') && G) renderGame(); else if ($('#main').classList.contains('active')) render(curTab);
  renderInspector(true); if (msg) toast(msg);
}
function devRankTarget(n) {
  const d = leagueData(), others = d.all.filter(p => !p.me).map(p => p.s).sort((a, b) => b - a);
  const target = n === 1 ? others[0] + 10 : n > others.length ? Math.max(0, others[others.length - 1] - 10) : others[n - 1] + 5;
  return target - (myWeek() - S.weekScore); // value for S.weekScore
}
const devPlaying = () => !!(G && !G.finished && $('#game').classList.contains('active'));
function devHintSource(step) { // mirrors hintCost(): who pays for the next hint at this step
  const lvl = devPlaying() ? G.level : 2, paid = devPlaying() ? G.paidHints : 0, price = Rules.hintPrice(lvl, step, paid);
  if (S.devLearner != null ? S.devLearner : S.completed < ECON.hints.learnerPuzzles) return ['free', `Free (first ${ECON.hints.learnerPuzzles} puzzles)`];
  if (S.premium) { const t = dayKey(), used = S.premHints && S.premHints.day === t ? S.premHints.used : 0; if (used < ECON.hints.premiumPerDay) return ['free', `Premium (${ECON.hints.premiumPerDay - used} left today)`]; }
  if (!S.freeHintUsed) return ['free', "Today's free hint"];
  if (S.hintTokens > 0) return ['free', `Hint token (${S.hintTokens} left)`];
  if (S.coins >= price) return ['coin', `${price} coins (you have ${nf(S.coins)})`];
  return ['none', `Can't afford ${price} → ${adHintsLeft() ? `ad (${adHintsLeft()} left) or buy coins` : 'no ads left, buy coins or nudge'}`];
}
function devHints() {
  const seg = (lab, opts) => `<div class="in-field"><label>${lab}</label><div class="in-seg" style="grid-template-columns:repeat(${opts.length},minmax(0,1fr))">${opts.map(([a, t, on]) => `<button role="radio" aria-checked="${on}" data-dev="${a}">${t}</button>`).join('')}</div></div>`;
  const prem = S.premium ? (S.premHints && S.premHints.day === dayKey() && S.premHints.used >= ECON.hints.premiumPerDay ? 'p0' : 'p10') : 'off';
  const learner = S.devLearner != null ? S.devLearner : S.completed < ECON.hints.learnerPuzzles, ads = adHintsLeft();
  const t2 = devHintSource(2), t3 = devHintSource(3), lvlName = devPlaying() ? LV[G.level].name : 'Medium (new puzzle)';
  const tag = ([k, t]) => `<b class="dv-src ${k}">${t}</b>`;
  return `<p class="dv-sub">Free hints are used first, in this order: first 3 puzzles, Premium, today's free hint, hint tokens. Then coins. If coins run short, the "Not enough coins" sheet offers an ad, the free nudge, coins or Premium.</p>
    <div class="dv-next"><div><span>Next Technique hint · ${lvlName}</span>${tag(t2)}</div><div><span>Next Answer hint · ${lvlName}</span>${tag(t3)}</div></div>
    <div class="dv-row">${devBtn('hs:coins', 'Coins pay')}${devBtn('hs:broke', "Can't afford")}${devBtn('hs:noads', 'Out of ad hints')}${devBtn('hs:daily', 'Free daily')}${devBtn('hs:token', 'Token')}${devBtn('hs:premium', 'Premium')}</div>
    <div class="in-form" style="margin-top:10px">
      ${seg("Today's free hint", [['hfree:1', 'Available', !S.freeHintUsed], ['hfree:0', 'Used', !!S.freeHintUsed]])}
      ${seg('Hint tokens', [0, 1, 2, 5].map(n => [`htok:${n}`, String(n), (S.hintTokens || 0) === n]))}
      ${seg('Premium', [['hprem:off', 'Off', prem === 'off'], ['hprem:p10', '10 left', prem === 'p10'], ['hprem:p0', '0 left', prem === 'p0']])}
      ${seg('First 3 puzzles free', [['hlearn:1', 'On', learner], ['hlearn:0', 'Off', !learner]])}
      ${seg('Coins', [0, 20, 45, 100, 1000].map(n => [`hcoins:${n}`, nf(n), S.coins === n]))}
      ${seg('Ad hints left today', [['hads:10', '10', ads === 10], ['hads:1', '1', ads === 1], ['hads:0', '0', ads === 0]])}
      ${devPlaying() ? seg('Paid hints this puzzle', [0, 2, 3].map(n => [`hpaid:${n}`, String(n) + (n >= 3 ? ' (×1.5)' : ''), G.paidHints === n])) : ''}
    </div>
    <div class="dv-row">${devBtn('hopen', `${ic('bulb', 'xs')}${devPlaying() ? 'Open the hint panel' : 'Start a Medium puzzle and open a hint'}`, 'primary wide')}</div>` +
    insNote('In the hint panel, the Technique and Answer buttons show who pays. Tap one with "Can\'t afford" set to see the Not enough coins sheet.');
}
function insDev() {
  const li = levelInfo(), L = LV[DV.level], lim = S.settings.checking === 'off' ? 9 : S.settings.limit - 1;
  const inGame = G && !G.finished && $('#game').classList.contains('active');
  const dailyDone = !!S.dailyDone[dayKey()];
  return `<p class="dv-intro">${ic('info', 'xs')}<span>Dev mode changes your real saved data in this browser. Use <b>Reset everything</b> to start over.</span></p>` +
  insCard('Simulate a win', `<p class="dv-sub">Plays a real puzzle to the end through the game's own scoring, then shows the win screen.</p><div class="in-form">
      ${insLevels('dv', 'level', DV.daily ? dailyLevel() : DV.level, DV.daily)}
      ${insRange('dv', 'min', DV.min, 'Solve time', .5, 60, .5, `${fmtMS(DV.min)} · ${Math.round(DV.min / LV[DV.daily ? dailyLevel() : DV.level].par * 100)}% of par`)}
      <div class="in-grid3">${insStep('dv', 'mistakes', Math.min(DV.mistakes, lim), 'Mistakes', lim)}${insStep('dv', 'l2', DV.l2, 'Technique hints', 9)}${insStep('dv', 'l3', DV.l3, 'Answer hints', 9)}</div>
      <div class="in-field"><label>Combos</label><div class="in-seg two"><button role="radio" aria-checked="${DV.combo === 'natural'}" data-ic="dv.combo" data-sv="natural">Fast streak (×1.5 max)</button><button role="radio" aria-checked="${DV.combo === 'none'}" data-ic="dv.combo" data-sv="none">No combos</button></div></div>
      <div class="in-toggles">${insToggle('dv', 'daily', DV.daily, `Today's daily puzzle${dailyDone ? ' (already solved: replay earns 0)' : ''}`)}</div>
    </div><div class="dv-row">${devBtn('win', `${ic('play', 'xs')}Win ${DV.daily ? 'daily' : L.name} puzzle`, 'primary wide')}</div>` +
    (S.settings.checking !== 'off' ? insNote(`Mistakes are capped at ${lim} so the ${S.settings.limit}-mistake limit doesn't end the game.`) : ''), 'real') +
  insCard('Hint scenarios', devHints(), 'test') +
  (inGame ? insCard('Current puzzle', `<div class="dv-row">${devBtn('g-solve', 'Solve now')}${devBtn('g-almost', 'Leave 1 cell')}${devBtn('g-mistake', 'Add a mistake')}${devBtn('g-time', '+1 minute')}</div><div class="dv-kv"><span>Free nudges used</span><b>${G.hintsL1} of ${ECON.hints.nudgePerPuzzle}</b></div><div class="dv-kv"><span>Check my board</span><b>${boardCheckWait() ? 'in ' + fmt(boardCheckWait()) : 'ready'}${S.settings.checking === 'auto' ? ' (hidden while checking is Auto)' : ''}</b></div><div class="dv-row">${devBtn('g-nudges', 'Use all free nudges')}${devBtn('g-nudge0', 'Reset nudges', 'ghost')}${devBtn('g-check', 'Board check ready', 'ghost')}</div>`, 'live') : '') +
  insCard('Wallet', `<div class="dv-kv"><span>Coins</span><b>${nf(S.coins)}</b></div><div class="dv-row">${devBtn('coins:100', '+100')}${devBtn('coins:1000', '+1,000')}${devBtn('coins:10000', '+10,000')}${devBtn('coins:0', 'Set to 0', 'ghost')}</div>
    <div class="dv-kv"><span>Hint tokens</span><b>${S.hintTokens || 0}</b></div><div class="dv-row">${devBtn('tokens:1', '+1 hint')}${devBtn('tokens:5', '+5 hints')}${devBtn('freehint', "Reset today's free hint", 'ghost')}</div>
    <div class="dv-kv"><span>Premium</span><b>${S.premium ? `On · ${ECON.hints.premiumPerDay} free hints a day` : 'Off'}</b></div><div class="dv-row">${devBtn('premium', S.premium ? 'Turn Premium off' : 'Turn Premium on', 'ghost')}</div>` +
    insNote('Hint tokens are used after the learner, Premium and daily free hints, before coins.')) +
  insCard('Level & XP', `<div class="dv-kv"><span>Now</span><b>Level ${li.level} · ${nf(S.xp)} XP</b></div><div class="dv-row">${devBtn('xp:100', '+100 XP')}${devBtn('xp:1000', '+1,000 XP')}${devBtn('xp:10000', '+10,000 XP')}</div>
    <div class="in-form" style="margin:10px 0 0">${insRange('dv', 'setLevel', DV.setLevel, 'Go to level', 1, 100, 1, `Level ${DV.setLevel} · ${titleFor(DV.setLevel)}`)}</div><div class="dv-row">${devBtn('setlevel', `Go to Level ${DV.setLevel}`, 'primary')}</div>` +
    insNote('Going to a level sets XP to the start of it. Level-up coins are not paid, because no level was earned.')) +
  insCard('Streak & daily', `<div class="dv-kv"><span>Now</span><b>${streak()}-day streak · best ${Math.max(S.bestStreak, streak())} · ${S.freezes}/${ECON.freeze.max} freezes</b></div>
    <div class="in-form" style="margin:8px 0 0">${insRange('dv', 'streak', DV.streak, 'Streak length (days before today)', 0, 60, 1, DV.streak + ' days')}</div>
    <div class="dv-row">${devBtn('streak', `Set ${DV.streak}-day streak`, 'primary')}${devBtn('freeze', '+1 freeze')}${devBtn('premfreeze', 'Premium weekly freeze')}${devBtn('clear-daily', 'Clear daily history', 'ghost')}</div>` +
    insNote("Rewrites solved dailies for the days before today. Solve today's daily with Simulate a win.")) +
  insCard('Personal bests', `<p class="dv-sub">Type a time as m:ss. Leave blank to keep the current value.</p><table class="in-table dv-best"><thead><tr><th>Level</th><th>Now</th><th>Set best</th></tr></thead><tbody>${LV.map((l, i) => { const s = S.stats[l.id]; return `<tr><td><span class="dv-dot" style="background:${DIFF_COLORS[i]}"></span>${l.name}</td><td>${s && s.best ? fmtShort(s.best) : '–'}</td><td><input class="dv-in" inputmode="numeric" placeholder="${s && s.best ? fmtShort(s.best) : 'e.g. ' + Math.round(l.par * .8) + ':00'}" data-best="${i}" value="${DV.best[i]}" aria-label="New best for ${l.name}"></td></tr>`; }).join('')}</tbody></table>
    <div class="dv-row">${devBtn('bests', 'Save bests', 'primary')}${devBtn('clear-bests', 'Clear all bests', 'ghost')}</div>`) +
  insCard('League', (() => { const lv = li.level >= ECON.league.unlockLevel || S.demo; if (!lv) return `<p class="dv-sub">Leagues unlock at Level 5. Use Level & XP above to get there.</p>`; const d = leagueData(); return `<div class="dv-kv"><span>Now</span><b>${d.tier.name} · #${d.myRank} of ${d.all.length} · ${nf(d.me.s)} pts</b></div>
    <div class="dv-row">${devBtn('pts:500', '+500 pts')}${devBtn('pts:2000', '+2,000 pts')}${devBtn('pts:-500', '−500 pts', 'ghost')}</div>
    <div class="in-form" style="margin:10px 0 0">${insRange('dv', 'rank', DV.rank, 'Jump to rank', 1, 30, 1, '#' + DV.rank + (DV.rank <= 5 ? ' · promotion' : DV.rank > 25 ? ' · demotion' : ' · safe'))}
    <div class="in-field"><label>League</label><div class="in-seg six">${TIERS.map((t, i) => `<button role="radio" aria-checked="${d.tierIdx === i}" data-dev="tier:${i}">${t.name}</button>`).join('')}</div></div></div>
    <div class="dv-row">${devBtn('rank', `Jump to #${DV.rank}`, 'primary')}${devBtn('shield', S.shield === S.weekKey ? 'Remove shield' : 'Activate shield', 'ghost')}</div>
    <div class="dv-row">${devBtn('endweek', `${ic('refresh', 'xs')}End this week now`, 'primary wide')}</div>`; })() +
    insNote('End this week settles your current rank for real: the week reward is paid, you move league (with the first-time bonus if it applies), and the results screen opens. A new group then starts at 0 points.')) +
  insCard('Sudoku Rush', `<div class="dv-kv"><span>Now</span><b>${rushOpen() ? 'unlocked' : 'locked'} · ${S.rush.runs} runs · best ${S.rush.best}</b></div>
    <div class="dv-row">${devBtn('rush:unlock', 'Unlock')}${devBtn('rush:first', 'First time (how to play + tutorial)')}${devBtn('rush:reset', 'Reset stats', 'ghost')}${RUSH && RUSH.phase === 'play' ? devBtn('rush:end', '5 s left', 'primary') : ''}</div>` +
    insNote(`A run is ${ECON.rush.seconds} s; a wrong number costs ${ECON.rush.wrongPenalty} s; the +${ECON.rush.boostSeconds} s boost is offered once when time runs out.`)) +
  insCard('Number Merge', `<div class="dv-kv"><span>Now</span><b>${mergeOpen() ? 'unlocked' : 'locked'} · ${S.merge.unlocked} of ${ECON.merge.targets.length} levels · best tile ${S.merge.bestTile || '–'}</b></div>
    <div class="dv-row">${devBtn('merge:unlock', 'Unlock')}${devBtn('merge:first', 'First time (how to play + tutorial)')}${devBtn('merge:levels', 'Clear all levels')}${devBtn('merge:reset', 'Reset', 'ghost')}${MG && !MG.tutorial && !MG.over ? devBtn('merge:stuck', 'Out of moves now', 'primary') + devBtn('merge:near', 'One merge from target', 'primary') : ''}</div>` +
    insNote(`Out of moves: undo the last ${ECON.merge.undo.moves} moves for an ad or ${ECON.miniGames.boostCoins} coins, up to ${ECON.merge.undo.perGame} times a game.`)) +
  insCard('Number Match', `<div class="dv-kv"><span>Now</span><b>${matchOpen() ? 'unlocked' : 'locked'} · ${S.match.unlocked} of ${ECON.match.levels.length} levels · best ${nf(S.match.bestScore)}</b></div>
    <div class="dv-row">${devBtn('match:unlock', 'Unlock')}${devBtn('match:first', 'First time (how to play + tutorial)')}${devBtn('match:levels', 'Clear all levels')}${devBtn('match:reset', 'Reset', 'ghost')}${MT && !MT.tutorial && !MT.over ? devBtn('match:stuck', 'Out of pairs and adds', 'primary') + devBtn('match:near', 'One pair from clear', 'primary') : ''}</div>` +
    insNote(`Out of adds and pairs: an Extra row for an ad or ${ECON.miniGames.boostCoins} coins, up to ${ECON.match.extra.perGame} a game.`)) +
  insCard('Block Sudoku', `<div class="dv-kv"><span>Now</span><b>${blockOpen() ? 'unlocked' : 'locked'} · ${S.block.unlocked} of ${ECON.block.targets.length} levels · best ${nf(S.block.bestScore)}</b></div>
    <div class="dv-row">${devBtn('block:unlock', 'Unlock')}${devBtn('block:first', 'First time (how to play + tutorial)')}${devBtn('block:levels', 'Clear all levels')}${devBtn('block:reset', 'Reset', 'ghost')}${BK && !BK.tutorial && !BK.over ? devBtn('block:stuck', 'No piece fits', 'primary') + devBtn('block:near', 'One piece from target', 'primary') : ''}</div>` +
    insNote(`No piece fits: rotate the pieces or swap for 3 new ones, for an ad or ${ECON.miniGames.boostCoins} coins, up to ${ECON.block.rescue.perGame} a game.`)) +
  MK_IDS.map(id => { const M = S[id], E2 = ECON[id], D = MK_GAMES[id], live = MK && MK.id === id && !MK.tutorial && !MK.over, k = (a, l, c) => devBtn(`kit:${id}.${a}`, l, c);
    return insCard(MINI.find(g => g.id === id).name, `<div class="dv-kv"><span>Now</span><b>${mkUnlocked(id) ? 'unlocked' : 'locked'} · ${Math.min(M.unlocked, E2.levels.length)} of ${E2.levels.length} levels · ${M.games} games · Endless best ${nf(M.endlessBest)}</b></div>
    <div class="dv-row">${k('unlock', 'Unlock')}${k('first', 'First time (how to play + tutorial)')}${k('levels', 'Clear all levels')}${k('reset', 'Reset', 'ghost')}${live ? k('win', MK.level === MK_ENDLESS ? `Finish this ${D.unit}` : 'Win this level', 'primary') + (D.lose ? k('lose', D.hookOnLoss ? 'Lose now (rescue offer)' : 'Lose now', 'primary') : '') : ''}</div>` +
    insNote(`${D.hookName}: an ad or ${ECON.miniGames.boostCoins} coins, up to ${E2.hook.perGame} a game. ${E2.lives ? `${E2.lives} lives a game.` : 'No lives.'} Start a game to see Win and Lose.`)); }).join('') +
  insCard('Mini-game League points', `<div class="dv-kv"><span>Today</span><b>${nf(ECON.miniLeague.dailyCap - miniLeagueLeft())} of ${nf(ECON.miniLeague.dailyCap)} used</b></div><div class="dv-row">${devBtn('minileague:reset', 'Reset today')}${devBtn('minileague:almost', 'Leave 100')}</div>` +
    insNote('All mini-games share this daily League budget; each result is capped by its own game first.')) +
  insCard('Fresh puzzles', `<div class="dv-kv"><span>Ready now</span><b>${LV.map((l, i) => `${l.name.slice(0, 3)} ${(S.pool[i] || []).length}`).join(' · ')}</b></div>
    <div class="dv-kv"><span>Background worker</span><b>${poolBusy ? 'making a puzzle…' : 'idle'}</b></div>
    <div class="dv-row">${devBtn('pool:empty', 'Empty (shows the loader next game)')}${devBtn('pool:fill', 'Fill now')}${devBtn('pool:loader', 'Preview the loader', 'ghost')}</div>` +
    insNote(`Each difficulty keeps ${POOL.perLevel} fresh puzzle ready. New game takes it instantly and the worker makes the next one; with none ready, the loader shows while one is made.`)) +
  (() => { const av = TECHS.filter(practiceable), m = masteredTechs().length; return insCard('Technique Academy', `<div class="dv-kv"><span>Mastered</span><b>${m} of ${av.length}</b></div>
    <div class="dv-row">${devBtn('academy:none', 'None')}${devBtn('academy:one', 'One left to master')}${devBtn('academy:half', 'Half mastered')}${devBtn('academy:all', 'All mastered')}</div>` +
    insNote(`"One left to master" sets every technique to ${ECON.academy.practice - 1} of ${ECON.academy.practice} practice puzzles, so finishing any practice puzzle earns a badge.`)); })() +
  insCard('Presets', `<div class="dv-row">${devBtn('preset:sample', 'Sample player')}${devBtn('preset:veteran', 'Veteran · Level 30')}${devBtn('preset:new', 'Brand-new player')}</div>
    <div class="dv-row">${devBtn('reset', 'Reset everything', 'danger')}</div>`);
}
async function devWin() {
  const lvl = DV.daily ? dailyLevel() : DV.level, lim = S.settings.checking === 'off' ? 9 : S.settings.limit - 1;
  const mistakes = Math.min(DV.mistakes, lim), snd = S.settings.sound, hap = S.settings.haptics;
  S.settings.sound = false; S.settings.haptics = 'off'; closeSheet(true);
  newGame(lvl, DV.daily ? { daily: true, dayKey: dayKey() } : {}); openGame(); G.devFreeze = true; G.started = true;
  const empty = []; for (let i = 0; i < 81; i++) if (!G.values[i]) empty.push(i);
  empty.slice(0, DV.l3).forEach(i => { G.values[i] = G.solution[i]; G.hintCells.push(i); }); G.hintsL3 = Math.min(DV.l3, empty.length); G.hintsL2 = DV.l2;
  const rest = empty.slice(G.hintsL3), last = rest.pop();
  for (let k = 0; k < mistakes && rest.length; k++) { const i = rest[k]; place(i, (G.solution[i] % 9) + 1); }
  for (const i of rest) { if (DV.combo === 'none') G.lastCorrect = 0; place(i, G.solution[i]); }
  G.time = Math.round(DV.min * 60);
  if (last !== undefined) { if (DV.combo === 'none') G.lastCorrect = 0; place(last, G.solution[last]); }
  setTimeout(() => { S.settings.sound = snd; S.settings.haptics = hap; save(); renderInspector(true); }, 700);
}
function devStreak(n) {
  const today = dayKey();
  for (let k = 1; k <= 400; k++) { const key = dayKey(addDays(new Date(), -k)); delete S.dailyDone[key]; delete S.frozen[key]; }
  for (let k = 1; k <= n; k++) S.dailyDone[dayKey(addDays(new Date(), -k))] = { t: 480 + ((k * 37) % 300), m: k % 3 === 0 ? 1 : 0, h: 0 };
  S.bestStreak = Math.max(S.bestStreak, streak()); S.freezeCheck = today;
}
const devHintBase = () => { S.devLearner = false; S.premium = false; S.freeHintUsed = true; S.hintDay = dayKey(); S.hintTokens = 0; adHintsLeft(); S.adHints.used = 0; };
const DEV_ACTIONS = {
  block: v => {
    if (v === 'unlock') S.unlockedEarly.block = true;
    if (v === 'first') S.block = { ...S.block, intro: false, tutorial: false };
    if (v === 'levels') S.block = { ...S.block, intro: true, tutorial: true, unlocked: ECON.block.targets.length };
    if (v === 'reset') S.block = { intro: S.block.intro, tutorial: S.block.tutorial, games: 0, cleared: 0, unlocked: 0, bestScore: 0, comboBest: 0, clean: false, game: null, endlessBest: 0, endlessGames: 0 };
    if ((v === 'stuck' || v === 'near') && BK && !BK.over) {
      if (v === 'stuck') { // a checkerboard of holes: only single cells would fit, and the tray has none
        BK.b = BK.b.map((_, i) => (Math.floor(i / 9) + i % 9) % 2 ? 3 : 0); BK.b[0] = 3;
        BK.tray = [{ cells: [[0, 0], [0, 1]], colour: 1 }, { cells: [[0, 0], [1, 0]], colour: 2 }, { cells: [[0, 0], [0, 1], [1, 0], [1, 1]], colour: 4 }];
      } else { // one bar from the target: a row with a 3-cell gap and a 3-cell bar in the tray
        BK.b = new Array(81).fill(0); for (let c = 0; c < 9; c++) if (c < 3 || c > 5) BK.b[72 + c] = 2;
        BK.tray = [{ cells: [[0, 0], [0, 1], [0, 2]], colour: 1 }, null, null];
        if (BK.level >= 0) BK.score = Math.max(BK.score, ECON.block.targets[BK.level] - 20);
      }
      BK.sel = -1; renderBlockPlay(); bkSave();
      devRefresh(v === 'near' ? 'Place the bar in the bottom gap to reach the target' : 'No piece fits: the rescue offer opens'); if (v === 'stuck') setTimeout(bkStuck, 300); return;
    }
    devRefresh({ unlock: 'Block Sudoku unlocked', first: 'Next visit shows how to play and the tutorial', levels: 'All Block levels cleared', reset: 'Block progress reset' }[v]);
  },
  match: v => {
    if (v === 'unlock') S.unlockedEarly.match = true;
    if (v === 'first') S.match = { ...S.match, intro: false, tutorial: false };
    if (v === 'levels') S.match = { ...S.match, intro: true, tutorial: true, unlocked: ECON.match.levels.length };
    if (v === 'reset') S.match = { intro: S.match.intro, tutorial: S.match.tutorial, games: 0, cleared: 0, unlocked: 0, bestScore: 0, rowsBest: 0, clean: false, game: null, endlessBest: 0, endlessGames: 0 };
    if ((v === 'stuck' || v === 'near') && MT && !MT.over) {
      MT.b = v === 'near' ? [3, 7, 0, 0, 0, 0, 0, 0, 0] : [1, 2, 1, 2, 1, 2, 1, 2, 1, 3, 4, 3, 4, 3, 4, 3, 4, 3]; // nothing equal or adding to 10 is connected
      MT.adds = v === 'stuck' ? 0 : MT.adds; MT.sel = -1; renderMatchPlay(); mtSave();
      devRefresh(v === 'near' ? 'Tap 3 then 7 to clear the board' : 'Out of pairs and adds: tap a number to see the Extra row offer'); if (v === 'stuck') setTimeout(mtStuck, 300); return;
    }
    devRefresh({ unlock: 'Number Match unlocked', first: 'Next visit shows how to play and the tutorial', levels: 'All Match levels cleared', reset: 'Match progress reset' }[v]);
  },
  kit: v => { // kit mini-games: kit:<id>.<action>
    const [id, a] = v.split('.'), D = MK_GAMES[id], f = freshState()[id];
    if (a === 'unlock') S.unlockedEarly[id] = true;
    if (a === 'first') S[id] = { ...S[id], intro: false, tutorial: false };
    if (a === 'levels') S[id] = { ...S[id], intro: true, tutorial: true, unlocked: ECON[id].levels.length };
    if (a === 'reset') { S[id] = { ...f, intro: S[id].intro, tutorial: S[id].tutorial }; if (MK && MK.id === id) { mkStopClock(); MK = null; } }
    if ((a === 'win' || a === 'lose') && MK && MK.id === id && !MK.over) { (a === 'win' ? D.solve : D.lose)(MK); save(); renderInspector(true); return; }
    if ($('#' + id).classList.contains('active') && !MK) mkLobby(id);
    devRefresh({ unlock: `${MINI.find(g => g.id === id).name} unlocked`, first: 'Next visit shows how to play and the tutorial', levels: 'All levels cleared: Endless is open', reset: 'Progress reset' }[a]);
  },
  minileague: v => { S.miniLeague = { day: dayKey(), used: v === 'almost' ? ECON.miniLeague.dailyCap - 100 : 0 }; devRefresh(v === 'almost' ? '100 mini-game League points left today' : 'Mini-game League points reset for today'); },
  merge: v => {
    if (v === 'unlock') S.unlockedEarly.merge = true;
    if (v === 'first') S.merge = { ...S.merge, intro: false, tutorial: false };
    if (v === 'levels') S.merge = { ...S.merge, intro: true, tutorial: true, unlocked: ECON.merge.targets.length };
    if (v === 'reset') S.merge = { intro: S.merge.intro, tutorial: S.merge.tutorial, games: 0, cleared: 0, unlocked: 0, bestScore: 0, bestTile: 0, clean: false, game: null };
    if ((v === 'stuck' || v === 'near') && MG && !MG.over) {
      const n = MG.st.size, half = MG.level === MG_ENDLESS ? 1024 : mgTarget() / 2; let id = MG.st.nextId;
      // a full board with no equal neighbours (they differ by 1 or 2 doublings); "near" puts two halves of the target side by side
      MG.st = { ...MG.st, tiles: [...Array(n * n)].map((_, k) => ({ id: id++, v: v === 'near' && k < 2 ? half : 2 ** (1 + ((2 * Math.floor(k / n) + k % n) % Math.max(3, Math.log2(mgTarget()) - 1))), r: Math.floor(k / n), c: k % n })), nextId: id + 1 };
      if (v === 'near') MG.st.tiles = MG.st.tiles.filter(t => !(t.r === n - 1 && t.c === n - 1));
      renderMergePlay(); mgSave(); devRefresh(v === 'near' ? 'Swipe left to reach the target' : 'Board is out of moves: swipe to see the undo offer'); return;
    }
    devRefresh({ unlock: 'Number Merge unlocked', first: 'Next visit shows how to play and the tutorial', levels: 'All Merge levels cleared', reset: 'Merge progress reset' }[v]);
  },
  rush: v => {
    if (v === 'unlock') S.unlockedEarly.rush = true;
    if (v === 'first') S.rush = { ...S.rush, intro: false, tutorial: false };
    if (v === 'reset') S.rush = { intro: S.rush.intro, tutorial: S.rush.tutorial, runs: 0, best: 0, puzzles: 0, bestPuzzles: 0, flawless: false };
    if (v === 'end' && RUSH && RUSH.phase === 'play') { RUSH.left = 5000; rushHud(); }
    devRefresh({ unlock: 'Sudoku Rush unlocked', first: 'Next Rush shows how to play and the tutorial', reset: 'Rush stats reset', end: '5 seconds left in this run' }[v]);
  },
  pool: v => {
    if (v === 'empty') { S.pool = {}; S.dailyPuzzle = null; save(); renderInspector(true); toast('Puzzle pool emptied: the next game shows the loader'); return; }
    if (v === 'fill') { fillPool().then(() => renderInspector(true)); renderInspector(true); toast('Making fresh puzzles in the background'); return; }
    if (v === 'loader') { showPuzzleLoader(S.lastDiff); setTimeout(() => hidePuzzleLoader(), 3500); }
  },
  academy: v => {
    const av = TECHS.filter(practiceable), keys = t => Engine.practiceSet(t.name, ECON.academy.practice).map(p => `${p.level}:${p.idx}`);
    S.academy = {};
    av.forEach((t, k) => { const all = keys(t), n = v === 'all' ? all.length : v === 'one' ? all.length - 1 : v === 'half' && k < Math.ceil(av.length / 2) ? all.length : 0; if (n) S.academy[t.id] = { done: all.slice(0, n) }; });
    devRefresh({ none: 'Academy progress cleared', one: 'Every technique is one practice puzzle from its badge', half: 'Half the techniques mastered', all: 'Every technique mastered' }[v]);
  },
  hs: v => { devHintBase();
    if (v === 'coins') S.coins = Math.max(S.coins, 1000);
    if (v === 'broke') S.coins = 0;
    if (v === 'noads') { S.coins = 0; S.adHints.used = AD_HINTS_PER_DAY; }
    if (v === 'daily') S.freeHintUsed = false;
    if (v === 'token') S.hintTokens = 2;
    if (v === 'premium') { S.premium = true; S.premHints = { day: dayKey(), used: 0 }; }
    devRefresh({ coins: 'Hints now cost coins', broke: "0 coins: hints open the Not enough coins sheet", noads: '0 coins and no ad hints left', daily: "Next hint uses today's free hint", token: 'Next hints use tokens', premium: `Premium: ${ECON.hints.premiumPerDay} free hints today` }[v]); },
  hfree: v => { S.freeHintUsed = v === '0'; S.hintDay = dayKey(); devRefresh(); },
  htok: v => { S.hintTokens = +v; devRefresh(); },
  hprem: v => { S.premium = v !== 'off'; S.premHints = { day: dayKey(), used: v === 'p0' ? ECON.hints.premiumPerDay : 0 }; devRefresh(); },
  hlearn: v => { S.devLearner = v === '1'; devRefresh(); },
  hcoins: v => { S.coins = +v; devRefresh(); },
  hads: v => { adHintsLeft(); S.adHints.used = AD_HINTS_PER_DAY - +v; devRefresh(); },
  hpaid: v => { if (G) G.paidHints = +v; devRefresh(); },
  hopen: () => { if (!(G && !G.finished && $('#game').classList.contains('active'))) { closeSheet(true); newGame(2, {}); openGame(); } closeHint(); openHint(); renderInspector(true); },
  win: () => devWin(),
  'g-solve': () => { closeHint(); G.devFreeze = true; for (let i = 0; i < 81; i++) if (!G.values[i] || G.values[i] !== G.solution[i]) { if (G.values[i]) G.values[i] = 0; place(i, G.solution[i]); } },
  'g-almost': () => { const e = []; for (let i = 0; i < 81; i++) if (!G.values[i]) e.push(i); e.slice(0, -1).forEach(i => place(i, G.solution[i])); devRefresh('All but one cell filled'); },
  'g-mistake': () => { const i = G.values.findIndex(v => !v); if (i >= 0) place(i, (G.solution[i] % 9) + 1); renderInspector(true); },
  'g-time': () => { G.time += 60; devRefresh('+1 minute on the clock'); },
  'g-nudges': () => { G.hintsL1 = ECON.hints.nudgePerPuzzle; devRefresh('All free nudges used: the next hint opens at the Technique step'); },
  'g-nudge0': () => { G.hintsL1 = 0; devRefresh('Free nudges reset'); },
  'g-check': () => { G.boardCheckAt = null; devRefresh('Check my board is ready'); },
  premfreeze: () => { S.premFreezeWeek = ''; devRefresh(premiumWeeklyFreeze() ? 'Premium weekly freeze added' : S.premium ? `No room: you hold ${S.freezes} of ${ECON.freeze.max}` : 'Turn Premium on first'); },
  coins: v => { S.coins = v === '0' ? 0 : S.coins + +v; devRefresh(v === '0' ? 'Coins set to 0' : `+${nf(+v)} coins`); },
  tokens: v => { S.hintTokens = (S.hintTokens || 0) + +v; devRefresh(`+${v} hint token${v === '1' ? '' : 's'}`); },
  freehint: () => { S.freeHintUsed = false; S.hintDay = dayKey(); devRefresh("Today's free hint is available again"); },
  premium: () => { S.premium = !S.premium; S.noAds = S.premium || S.noAds; devRefresh(S.premium ? 'Premium on' : 'Premium off'); },
  xp: v => { const b = levelInfo().level; S.xp += +v; const a = levelInfo().level; const g = a > b ? grantLevels(b, a) : null; devRefresh(`+${nf(+v)} XP${g ? ` · Level ${a} (+${nf(g.coins)} coins${g.frames.length ? `, ${g.frames.map(f => f.n).join(', ')} frame` : ''})` : ''}`); },
  setlevel: () => { S.xp = xpAt(DV.setLevel); devRefresh(`Now Level ${DV.setLevel}`); },
  streak: () => { devStreak(DV.streak); devRefresh(`${streak()}-day streak set`); },
  freeze: () => { if (S.freezes >= ECON.freeze.max) { toast(`You can hold at most ${ECON.freeze.max} freezes`); return; } S.freezes++; devRefresh('+1 streak freeze'); },
  'clear-daily': () => { S.dailyDone = {}; S.frozen = {}; devRefresh('Daily history cleared'); },
  bests: () => {
    let n = 0, bad = 0;
    $$('#ins-body [data-best]').forEach(inp => { const v = inp.value.trim(); if (!v) return; const t = parseMS(v), l = LV[+inp.dataset.best]; if (!(t > 0)) { bad++; return; } const s = S.stats[l.id] || (S.stats[l.id] = { played: 0, won: 0, best: 0, total: 0, perfect: 0 }); s.best = t; if (!s.won) { s.won = 1; s.played = Math.max(1, s.played); s.total = t; } n++; });
    LV.forEach((_, i) => DV.best[i] = ''); devRefresh(bad ? `${n} saved · ${bad} not understood (use m:ss)` : `${n} best time${n === 1 ? '' : 's'} saved`);
  },
  'clear-bests': () => { LV.forEach(l => { if (S.stats[l.id]) S.stats[l.id].best = 0; }); devRefresh('Bests cleared'); },
  pts: v => { S.weekScore += +v; devRefresh(`${+v > 0 ? '+' : ''}${nf(+v)} league points`); },
  rank: () => { ensureWeek(); S.weekScore = devRankTarget(DV.rank); devRefresh(`Now #${leagueData().myRank} in the league`); },
  tier: v => { S.tier = +v; devRefresh(`Now in ${TIERS[+v].name} League`); },
  endweek: () => { ensureWeek(); const res = settleWeek(S.weekKey, true); S.weekBump = (S.weekBump || 0) + 1; S.weekKey = dayKey(mondayOf(new Date())) + '+' + S.weekBump; S.weekScore = 0; save(); devRefresh(res ? '' : 'No points this week, so you were not ranked. League unchanged.'); if (res) leagueResultSheet(); },
  shield: () => { S.shield = S.shield === S.weekKey ? '' : S.weekKey; devRefresh(S.shield ? 'League shield active' : 'League shield removed'); },
  preset: v => {
    const st = { ...S.settings };
    if (v === 'sample') { loadDemo(); G = null; }
    else if (v === 'new') { S = freshState(); S.onboarded = true; S.settings = st; G = null; }
    else { loadDemo(); G = null; S.xp = xpAt(30) + 900; S.coins = 25000; S.tier = 5; S.bestTier = 5; S.tierHistory = []; S.freezes = 2; S.bestStreak = 60; devStreak(45); S.completed = 640; S.perfects = 180; S.hintTokens = 10; }
    S.settings = st; S.game = null; S.saved = {}; showTab('home'); devRefresh({ sample: 'Sample player loaded', new: 'Brand-new player', veteran: 'Veteran loaded: Level 30, Diamond League' }[v]);
  },
  reset: () => confirmSheet({ title: 'Reset everything?', body: 'Deletes all progress, coins and history in this browser. Your settings are kept.', ok: 'Reset', danger: true, onOk: () => { const st = { ...S.settings }; S = freshState(); S.settings = st; S.onboarded = true; G = null; showTab('home'); devRefresh('Everything reset'); } })
};
document.addEventListener('click', e => {
  const m = e.target.closest('[data-insmode]'); if (m) { insMode = m.dataset.insmode; renderInspector(); return; }
  const sv = e.target.closest('#inspector [data-sv]'); if (sv) { const [g, k] = sv.dataset.ic.split('.'); DV[k] = sv.dataset.sv; renderInspector(true); e.stopImmediatePropagation(); return; }
  const d = e.target.closest('#inspector [data-dev]'); if (!d) return;
  const [a, v] = d.dataset.dev.split(':'); DEV_ACTIONS[a] && DEV_ACTIONS[a](v);
}, true);
document.addEventListener('input', e => { const b = e.target.closest('#inspector [data-best]'); if (b) DV.best[b.dataset.best] = b.value; });
