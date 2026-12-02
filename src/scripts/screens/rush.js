/* Sudoku Rush (mini-game 1): lobby with stats and badges, how to play, a guided tutorial, the 2-minute run, boost and results. */
/* A run: ECON.rush.seconds to solve as many small Sudokus as possible (4×4, then 6×6 after sizeUpAfter solves). A wrong
   number costs wrongPenalty seconds. When time runs out, once per run: +boostSeconds for an ad or ECON.miniGames.boostCoins.
   Rewards come from Rules.rushRewards. Stats live in S.rush; the run itself (RUSH) is not saved: leaving ends it. */
let RUSH = null, rushTimer = null;
const rushOpen = () => { const g = MINI.find(x => x.id === 'rush'); return levelInfo().level >= g.lvl || S.unlockedEarly.rush; };
const rushFmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${pad2(s % 60)}`; };
const rushSay = t => { const l = $('#rs-live'); if (l) l.textContent = t; };

/* ---------- lobby ---------- */
function renderRushLobby() {
  const R = S.rush, avg = R.runs ? (R.puzzles / R.runs).toFixed(1) : '–', E = ECON.rush;
  const badges = BADGES.filter(b => b.id.startsWith('rush'));
  $('#rush').innerHTML = `<div class="scroll"><div class="rs-lobby">
    <header class="rs-bar"><button class="icon-btn" data-act="rush-back" aria-label="Back to Games">${ic('back')}</button><b>Sudoku Rush</b><button class="icon-btn" data-act="rush-how" aria-label="How to play">${ic('info')}</button></header>
    <section class="rs-hero">
      <div class="rs-hero-art" aria-hidden="true">${[1, 0, 3, 0, 0, 4, 0, 2, 2, 0, 4, 0, 0, 1, 0, 3].map(v => `<i>${v || ''}</i>`).join('')}</div>
      <h1>Sudoku Rush</h1>
      <p>Solve as many small Sudokus as you can in ${E.seconds % 60 ? `${E.seconds} seconds` : `${E.seconds / 60} minutes`}. 4×4 first, then 6×6.</p>
      <button class="btn primary big rs-play" data-act="rush-start">${ic('bolt', 'sm')}Start a run</button>
    </section>
    <section class="card pad20 rs-stats"><div class="between"><h2 class="h-sec">Your stats</h2><span class="muted" style="font-size:12.5px">${R.runs} run${R.runs === 1 ? '' : 's'}</span></div>
      <div class="rs-stat-grid"><div><b class="num">${nf(R.best)}</b><span>Best points</span></div><div><b class="num">${R.bestPuzzles}</b><span>Most solved</span></div><div><b class="num">${nf(R.puzzles)}</b><span>Puzzles</span></div><div><b class="num">${avg}</b><span>Per run</span></div></div>
    </section>
    <section class="card pad20"><div class="between"><h2 class="h-sec">Rush badges</h2><span class="muted num" style="font-size:12.5px">${badges.filter(b => b.ok()).length} / ${badges.length}</span></div>
      <div class="rs-badges">${badges.map(b => { const ok = b.ok(); return `<button class="rs-badge ${ok ? 'on' : ''}" data-act="badge" data-id="${b.id}" aria-label="${b.n}, ${ok ? 'earned' : 'not earned yet'}"><span>${ic(ok ? b.i : 'lock', 'sm')}</span><b>${b.n}</b><em>${b.d}</em></button>`; }).join('')}</div>
    </section>
    <section class="card pad20 rs-rules"><h2 class="h-sec" style="margin-bottom:8px">Scoring</h2>
      <div class="rs-rule"><span>4×4 solved</span><b>+${E.points[4]} pts</b></div><div class="rs-rule"><span>6×6 solved</span><b>+${E.points[6]} pts</b></div><div class="rs-rule"><span>Wrong number</span><b>−${E.wrongPenalty} s</b></div><div class="rs-rule"><span>Rewards</span><b>coins and ${E.xp.base}–${E.xp.max} XP</b></div><div class="rs-rule"><span>League points</span><b>${E.league[4]} per 4×4, ${E.league[6]} per 6×6 · up to ${E.league.perRun} a run, ${E.league.runsPerDay} runs a day</b></div>
    </section>
  </div></div>`;
}
function openRush() {
  if (!rushOpen()) return;
  showScreen('rush'); renderRushLobby();
  if (!S.rush.intro) { rushSlide = 0; rushHow(true); }
}

/* ---------- how to play (3 slides) and the tutorial ---------- */
const RUSH_HOW = [
  ['bolt', 'Beat the clock', `You have ${ECON.rush.seconds / 60} minutes. Solve one small Sudoku and the next one appears straight away.`],
  ['grid', 'Small grids, same rules', 'Every row, column and box holds each number once: 1 to 4 on a 4×4, 1 to 6 on a 6×6. After 3 solves, the grids grow to 6×6.'],
  ['clock', 'Careful beats fast', `A wrong number costs ${ECON.rush.wrongPenalty} seconds. When time runs out you can add ${ECON.rush.boostSeconds} seconds once, for an ad or ${ECON.miniGames.boostCoins} coins.`]
];
let rushSlide = 0, rushHowFirst = false;
function rushHow(first) {
  rushHowFirst = first;
  const [i, t, d] = RUSH_HOW[rushSlide], last = rushSlide === RUSH_HOW.length - 1;
  openSheet(`${sheetHead('How to play Rush', `${rushSlide + 1} of ${RUSH_HOW.length}`)}
    <div class="kh"><span class="kh-ic">${ic(i)}</span><h3>${t}</h3><p>${d}</p></div>
    <div class="kh-dots" aria-hidden="true">${RUSH_HOW.map((_, k) => `<i class="${k === rushSlide ? 'on' : ''}"></i>`).join('')}</div>
    <div class="row" style="gap:8px;margin-top:16px"><button class="btn ghost" style="flex:1" data-act="rush-how-step" data-d="-1" ${rushSlide ? '' : 'disabled'}>Back</button><button class="btn primary" style="flex:2" data-act="${last ? 'rush-how-done' : 'rush-how-step'}" data-d="1">${last ? (first && !S.rush.tutorial ? 'Try a practice grid' : 'Got it') : 'Next'}</button></div>`);
}
function startTutorial() {
  rushStop();
  const p = Mini.generate(4, 20251202, 8);
  RUSH = { phase: 'tutorial', p, values: p.puzzle.slice(), sel: p.puzzle.findIndex(v => !v), solved4: 0, solved6: 0, mistakes: 0, left: 0 };
  showScreen('rush'); renderRushPlay();
}

/* ---------- the run ---------- */
function rushPuzzle() {
  const n = RUSH.solved4 + RUSH.solved6 >= ECON.rush.sizeUpAfter ? 6 : 4;
  RUSH.p = Mini.generate(n, (Math.random() * 2 ** 31) | 0, ECON.rush.givens[n]);
  RUSH.values = RUSH.p.puzzle.slice(); RUSH.sel = RUSH.values.findIndex(v => !v);
}
function startRun() {
  rushStop(); closeSheet(true);
  RUSH = { phase: 'count', solved4: 0, solved6: 0, mistakes: 0, left: ECON.rush.seconds * 1000, boostUsed: false, paused: false, count: 3 };
  rushPuzzle(); showScreen('rush'); renderRushPlay();
  const step = () => {
    if (!RUSH || RUSH.phase !== 'count') return;
    RUSH.count--; const c = $('#rs-count');
    if (RUSH.count > 0) { if (c) { c.innerHTML = `<b>${RUSH.count}</b>`; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } setTimeout(step, 650); return; }
    RUSH.phase = 'play'; RUSH.last = performance.now(); if (c) c.remove(); $('#rush .rs-play-wrap').classList.remove('counting');
    rushTimer = setInterval(rushTick, 100); rushSay('Go');
  };
  setTimeout(step, 650);
}
function rushTick() {
  if (!RUSH || RUSH.phase !== 'play') return;
  const now = performance.now(), dt = now - RUSH.last; RUSH.last = now;
  if (RUSH.paused) return;
  RUSH.left -= dt; rushHud();
  if (RUSH.left <= 0) rushTimeUp();
}
const rushStop = () => { clearInterval(rushTimer); rushTimer = null; };
function rushHud() {
  if (!RUSH || RUSH.phase === 'tutorial') return;
  const t = $('#rs-t'), bar = $('#rs-tbar'), pts = Rules.rushRewards(RUSH).points;
  if (t) { t.textContent = rushFmt(RUSH.left); t.parentElement.classList.toggle('low', RUSH.left < 15000); }
  if (bar) bar.style.width = `${Math.max(0, Math.min(100, RUSH.left / (ECON.rush.seconds * 1000) * 100))}%`;
  const s = $('#rs-s'); if (s) s.textContent = nf(pts);
  const n = $('#rs-n'); if (n) n.textContent = RUSH.solved4 + RUSH.solved6;
}
function renderRushPlay() {
  const R = RUSH, p = R.p, tut = R.phase === 'tutorial';
  $('#rush').innerHTML = `<div class="rs-play-wrap ${R.phase === 'count' ? 'counting' : ''}" style="--n:${p.n}">
    <header class="rs-bar"><button class="icon-btn" data-act="${tut ? 'rush-back' : 'rush-pause'}" aria-label="${tut ? 'Leave practice' : 'Pause'}">${ic(tut ? 'back' : 'pause')}</button><b>${tut ? 'Practice grid' : `Sudoku Rush · ${p.n}×${p.n}`}</b><span class="rs-bar-sp"></span></header>
    ${tut ? `<div class="rs-coach">${ic('bulb', 'sm')}<span>Tap an empty cell, then the number that fits. Each row, column and 2×2 box holds 1 to 4 once. No clock on this one.</span></div>`
      : `<div class="rs-hud"><div class="rs-time"><span>Time</span><b id="rs-t" class="num">${rushFmt(R.left)}</b><i><b id="rs-tbar" style="width:${R.left / (ECON.rush.seconds * 1000) * 100}%"></b></i></div><div class="rs-sc"><span>Points</span><b id="rs-s" class="num">${nf(Rules.rushRewards(R).points)}</b></div><div class="rs-sc"><span>Solved</span><b id="rs-n" class="num">${R.solved4 + R.solved6}</b></div></div>`}
    <div class="rs-board-wrap"><div class="rs-board" id="rs-board" role="grid" aria-label="${p.n} by ${p.n} Sudoku">${p.puzzle.map((_, i) => `<button class="rs-c" data-act="rush-cell" data-i="${i}"></button>`).join('')}</div>${R.phase === 'count' ? `<div class="rs-count" id="rs-count" aria-live="assertive"><b>3</b></div>` : ''}</div>
    <div class="rs-pad">${[...Array(p.n)].map((_, k) => `<button class="rs-k" data-act="rush-key" data-d="${k + 1}" aria-label="Number ${k + 1}">${k + 1}</button>`).join('')}</div>
    <p class="sr-only" id="rs-live" aria-live="polite"></p>
  </div>`;
  rushPaint();
}
function rushPaint() {
  const R = RUSH, p = R.p, n = p.n;
  $$('#rs-board .rs-c').forEach(el => {
    const i = +el.dataset.i, v = R.values[i], r = Math.floor(i / n), c = i % n;
    el.textContent = v || '';
    el.className = 'rs-c' + (p.puzzle[i] ? ' given' : v ? ' player' : '') + (i === R.sel ? ' sel' : '') + ((c + 1) % p.bw === 0 && c < n - 1 ? ' br' : '') + ((r + 1) % p.bh === 0 && r < n - 1 ? ' bb' : '');
    el.setAttribute('aria-label', `Row ${r + 1}, column ${c + 1}, ${v ? v + (p.puzzle[i] ? ', given' : '') : 'empty'}`);
  });
  const used = {}; R.values.forEach(v => { if (v) used[v] = (used[v] || 0) + 1; });
  $$('#rush .rs-k').forEach(k => k.classList.toggle('done', (used[+k.dataset.d] || 0) >= n));
}
function rushFloat(text, cls, anchor) {
  const a = anchor || $('#rs-board'); if (!a) return;
  const f = document.createElement('span'); f.className = 'rs-float ' + cls; f.textContent = text;
  const b = a.getBoundingClientRect(), w = $('#rush').getBoundingClientRect();
  f.style.left = `${b.left - w.left + b.width / 2}px`; f.style.top = `${b.top - w.top + b.height / 2}px`;
  $('#rush').appendChild(f); setTimeout(() => f.remove(), 900);
}
function rushPlace(d) {
  const R = RUSH; if (!R || (R.phase !== 'play' && R.phase !== 'tutorial') || R.paused) return;
  const i = R.sel; if (i < 0 || R.p.puzzle[i] || R.values[i] === R.p.solution[i]) return;
  const cell = $(`#rs-board .rs-c[data-i="${i}"]`);
  if (d !== R.p.solution[i]) { // wrong: shake, and in a run cost time
    R.mistakes++; haptic('bad'); sound('bad');
    if (cell) { cell.textContent = d; cell.classList.add('wrong'); setTimeout(() => { if (cell) { cell.classList.remove('wrong'); cell.textContent = R.values[i] || ''; } }, 450); }
    if (R.phase === 'play') { R.left -= ECON.rush.wrongPenalty * 1000; rushHud(); rushFloat(`−${ECON.rush.wrongPenalty} s`, 'bad', $('#rs-t')); rushSay(`Not ${d}. Minus ${ECON.rush.wrongPenalty} seconds.`); if (R.left <= 0) rushTimeUp(); }
    else rushSay(`Not ${d}. Look at its row, column and box.`);
    return;
  }
  R.values[i] = d; haptic(); sound('ok');
  if (cell) { cell.classList.add('pop'); setTimeout(() => cell && cell.classList.remove('pop'), 220); }
  const next = (() => { for (let k = 1; k <= R.values.length; k++) { const j = (i + k) % R.values.length; if (!R.values[j]) return j; } return -1; })();
  R.sel = next; rushPaint();
  if (next < 0) rushSolved();
}
function rushSolved() {
  const R = RUSH, n = R.p.n;
  if (R.phase === 'tutorial') { S.rush.tutorial = true; S.rush.intro = true; save(); $('#rs-board').classList.add('solved'); rushSay('Solved'); setTimeout(() => { renderRushLobby(); toast("Nice. You're ready for a real run."); }, 700); return; }
  if (n === 4) R.solved4++; else R.solved6++;
  $('#rs-board').classList.add('solved'); rushFloat(`+${ECON.rush.points[n]}`, 'good'); rushHud(); rushSay(`Solved. ${R.solved4 + R.solved6} so far.`);
  setTimeout(() => { if (!RUSH || RUSH !== R || R.phase !== 'play') return; rushPuzzle(); renderRushPlay(); }, 380);
}
function rushTimeUp() {
  const R = RUSH; if (!R || R.phase !== 'play') return;
  R.left = 0; R.phase = 'over'; rushStop(); rushHud();
  if (R.boostUsed) { rushFinish(); return; }
  const c = ECON.miniGames.boostCoins, s = ECON.rush.boostSeconds, solved = R.solved4 + R.solved6;
  openSheet(`${sheetHead("Time's up", `You solved ${solved} puzzle${solved === 1 ? '' : 's'}. Keep going?`)}
    <div class="list">
      <button class="li" id="rb-ad"><span style="color:var(--accent)">${ic('video')}</span><div style="flex:1"><div class="t">Watch a short ad · +${s} seconds</div><div class="s">Once per run</div></div>${ic('chev', 'sm')}</button>
      <button class="li" id="rb-coins" ${S.coins < c ? 'aria-disabled="true"' : ''}><span style="color:var(--coin)">${ic('coin')}</span><div style="flex:1"><div class="t">${c} coins · +${s} seconds</div><div class="s">${S.coins < c ? `You have ${nf(S.coins)} coins` : 'Once per run'}</div></div>${ic('chev', 'sm')}</button>
    </div>
    <button class="btn primary block" style="margin-top:14px" id="rb-end">See results</button>`, { onClose: () => { if (RUSH === R && R.phase === 'over') rushFinish(); } });
  const resume = () => { R.boostUsed = true; R.left = s * 1000; R.phase = 'play'; R.last = performance.now(); closeSheet(true); rushHud(); rushTimer = setInterval(rushTick, 100); rushSay(`Plus ${s} seconds`); rushFloat(`+${s} s`, 'good', $('#rs-t')); };
  $('#rb-ad').onclick = () => { closeSheet(true); showAd(`+${s} seconds`, resume); };
  $('#rb-coins').onclick = () => { if (S.coins < c) { toast(`Not enough coins: +${s} seconds costs ${c}`); return; } closeSheet(true); spendCoins(c, `+${s} seconds`, resume); };
  $('#rb-end').onclick = () => { closeSheet(true); rushFinish(); };
}
function rushFinish() {
  const R = RUSH; if (!R || R.phase === 'done') return;
  R.phase = 'done'; rushStop();
  const rw = Rules.rushRewards(R), solved = R.solved4 + R.solved6, st = S.rush, before = levelInfo().level;
  const prevBadges = new Set(BADGES.filter(b => b.ok()).map(b => b.id));
  const newBest = rw.points > st.best;
  st.runs++; st.puzzles += solved; st.best = Math.max(st.best, rw.points); st.bestPuzzles = Math.max(st.bestPuzzles, solved);
  if (solved >= 5 && !R.mistakes) st.flawless = true;
  S.coins += rw.coins; S.xp += rw.xp;
  // League points: capped per run, and only the first ECON.rush.league.runsPerDay runs each day count
  ensureWeek(); const today = dayKey();
  if (!st.leagueDay || st.leagueDay.day !== today) st.leagueDay = { day: today, runs: 0 };
  const leagueCounts = st.leagueDay.runs < ECON.rush.league.runsPerDay && rw.league > 0, leaguePts = leagueCounts ? rw.league : 0;
  if (leagueCounts) { st.leagueDay.runs++; S.weekScore += leaguePts; }
  const after = levelInfo().level; let lvl = null;
  if (after > before) { lvl = grantLevels(before, after); if (UNLOCKS.some(u => u[0] > before && u[0] <= after)) S.pendingUnlock = { from: before, to: after }; }
  save();
  const earned = BADGES.filter(b => b.ok() && !prevBadges.has(b.id));
  sound('win');
  openSheet(`<header class="sh-head win-hero"><button class="icon-btn sh-close win-x" data-act="close-sheet" aria-label="Close">${ic('close', 'sm')}</button><div class="win-badge rs-win">${ic('bolt')}</div><h2 id="sheet-title" style="font-size:26px">${nf(rw.points)} points</h2><div class="muted" style="font-size:14px">${newBest ? 'New personal best · ' : ''}Sudoku Rush</div></header>
    <div class="statgrid" style="margin:4px 0 10px"><div class="stat"><span>Solved</span><b class="num">${solved}</b><small>${R.solved4} × 4×4 · ${R.solved6} × 6×6</small></div><div class="stat"><span>Mistakes</span><b>${R.mistakes}</b><small>−${R.mistakes * ECON.rush.wrongPenalty} s</small></div><div class="stat"><span>Best</span><b class="num">${nf(st.best)}</b><small>points</small></div></div>
    <div class="ledger"><div class="l" style="color:var(--ink);font-weight:700"><span>Rewards</span><span><span style="color:var(--coin)">+${rw.coins} coins</span> · <span style="color:var(--xp)">+${rw.xp} XP</span></span></div>
      <div class="l"><span>Coins: ${ECON.rush.coins[4]} per 4×4, ${ECON.rush.coins[6]} per 6×6 (up to ${ECON.rush.coinCap})</span><span class="num">+${rw.coins}</span></div>
      <div class="l"><span>XP: ${ECON.rush.xp.base} + ${ECON.rush.xp.per} per puzzle (up to ${ECON.rush.xp.max})</span><span class="num">+${rw.xp}</span></div>
      <div class="l"><span>${leagueCounts ? `League points (run ${st.leagueDay.runs} of ${ECON.rush.league.runsPerDay} today, up to ${ECON.rush.league.perRun})` : rw.league ? `League points: today's ${ECON.rush.league.runsPerDay} counted runs are used` : 'League points'}</span><span class="num">+${nf(leaguePts)}</span></div>
      ${lvl ? `<div class="l"><span>Level ${after} reached</span><span class="num">+${nf(lvl.coins)} coins</span></div>` : ''}</div>
    ${earned.length ? `<div class="rs-earned">${earned.map(b => `<span>${ic(b.i, 'xs')}${b.n}</span>`).join('')}</div>` : ''}
    <div class="row" style="gap:8px;margin-top:16px"><button class="btn ghost" style="flex:1" id="rr-lobby">Done</button><button class="btn primary" style="flex:2" id="rr-again">${ic('bolt', 'sm')}Play again</button></div>`, { onClose: () => renderRushLobby() });
  $('#rr-again').onclick = () => { closeSheet(true); startRun(); };
  $('#rr-lobby').onclick = () => { closeSheet(true); renderRushLobby(); };
  if (earned.length) setTimeout(() => toast(`Badge earned: ${earned[0].n}`), 700);
}
function rushPause(on) {
  const R = RUSH; if (!R || R.phase !== 'play') return;
  R.paused = on; R.last = performance.now();
  $('#rush .rs-play-wrap').classList.toggle('paused', on);
  if (on) openSheet(`${sheetHead('Paused', `${rushFmt(R.left)} left · ${R.solved4 + R.solved6} solved`)}<div class="stack gap8"><button class="btn primary block" id="rp-go">${ic('play', 'sm')}Resume</button><button class="btn ghost block" id="rp-end">End this run</button></div>`, { onClose: () => rushPause(false) });
  else closeSheet(true);
  const go = $('#rp-go'); if (go) go.onclick = () => rushPause(false);
  const end = $('#rp-end'); if (end) end.onclick = () => { closeSheet(true); R.paused = false; R.phase = 'over'; rushFinish(); };
}
document.addEventListener('visibilitychange', () => { if (document.hidden && RUSH && RUSH.phase === 'play' && !RUSH.paused) rushPause(true); });
document.addEventListener('keydown', e => {
  if (!$('#rush').classList.contains('active') || !RUSH || $('#sheet').classList.contains('show')) return;
  const n = RUSH.p ? RUSH.p.n : 4;
  if (/^[1-9]$/.test(e.key) && +e.key <= n) { e.preventDefault(); rushPlace(+e.key); return; }
  const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[e.key];
  if (mv && RUSH.sel >= 0) { e.preventDefault(); const j = RUSH.sel + mv; if (j >= 0 && j < n * n) { RUSH.sel = j; rushPaint(); } }
  if (e.key === 'p' || e.key === 'P') rushPause(true);
});

ACTIONS['rush-open'] = () => openRush();
ACTIONS['rush-start'] = () => { if (!S.rush.tutorial) { startTutorial(); return; } startRun(); };
ACTIONS['rush-back'] = () => { rushStop(); RUSH = null; showTab('games'); };
ACTIONS['rush-how'] = () => { rushSlide = 0; rushHow(false); };
ACTIONS['rush-how-step'] = t => { rushSlide = Math.max(0, Math.min(RUSH_HOW.length - 1, rushSlide + +t.dataset.d)); rushHow(rushHowFirst); };
ACTIONS['rush-how-done'] = () => { closeSheet(true); S.rush.intro = true; save(); if (rushHowFirst && !S.rush.tutorial) startTutorial(); };
ACTIONS['rush-cell'] = t => { if (!RUSH || RUSH.phase === 'count') return; const i = +t.dataset.i; if (RUSH.p.puzzle[i]) return; RUSH.sel = i; rushPaint(); };
ACTIONS['rush-key'] = t => rushPlace(+t.dataset.d);
ACTIONS['rush-pause'] = () => rushPause(true);
