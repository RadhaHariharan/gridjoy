/* Kakuro (mini-game 8), on the mini-game kit: fill the white cells with 1–9 so each run adds up to its clue, with no digit
   twice in a run (engine/kakuro.js). Tap a cell, then a number on the pad (or type it). A digit already in the run is refused
   with no penalty, since the run shows it; any other wrong digit costs a life (ECON.kakuro.lives) and is not placed.
   Right digits stay. The PRD hook "Hint a run" fills the selected cell's run; when out of lives it also gives one life back. */
const kkRunsOf = (st, i) => Kakuro.runs(st.N, st.cells).filter(run => run.cells.includes(i));
const kkOpen = st => st.cells.map((c, i) => c.w && !st.vals[i] ? i : -1).filter(i => i >= 0);
function kkNext(st, from) { // the next empty cell: along the selected cell's across run first, then in reading order
  const open = kkOpen(st); if (!open.length) return -1;
  const across = kkRunsOf(st, from).find(r => r.dir === 'a'), inRun = across ? across.cells.find(i => i > from && !st.vals[i]) : undefined;
  return inRun ?? open.find(i => i > from) ?? open[0];
}
function kkEnter(d) {
  if (!MK || MK.id !== 'kakuro' || MK.over || MK.busy) return;
  const st = MK.st, i = st.sel;
  if (i < 0 || !st.cells[i] || !st.cells[i].w) { toast('Tap a white cell first'); return; }
  if (st.vals[i]) { toast('That cell is already right'); return; }
  const dup = kkRunsOf(st, i).find(run => run.cells.some(j => st.vals[j] === d));
  if (dup) { haptic('bad'); const m = `${d} is already in this ${dup.dir === 'a' ? 'across' : 'down'} run`; toast(m); mkSay(m); kkFlash(i); return; }
  if (st.sol[i] !== d) { kkFlash(i); mkMistake(`${d} doesn't fit there`); return; }
  st.vals[i] = d; haptic(); sound('tap'); mkSay(`${d} placed`);
  const nx = kkNext(st, i); if (nx >= 0) st.sel = nx;
  mkMoved();
}
const kkFlash = i => setTimeout(() => { const el = $(`#kk-board [data-i="${i}"]`); if (el) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); } }, 30);
function kkHintRun(st) {
  const runs = Kakuro.runs(st.N, st.cells), open = r => r.cells.some(i => !st.vals[i]);
  const run = kkRunsOf(st, st.sel).find(open) || runs.find(open); if (!run) return null;
  run.cells.forEach(i => { st.vals[i] = st.sol[i]; });
  const nx = kkNext(st, run.cells[run.cells.length - 1]); if (nx >= 0) st.sel = nx;
  return run;
}
const kkSum = run => `${run.sum} ${run.dir === 'a' ? 'across' : 'down'}`;
mkRegister('kakuro', {
  short: 'Kakuro', unit: 'puzzle',
  intro: 'Fill the cells with 1 to 9 so each run adds up to its clue, with no number twice in a run.',
  art: () => `<div class="kk-art"><i class="k"></i><i class="k"><s>4</s></i><i class="k"><s>6</s></i><i class="k"><u>3</u></i><b>1</b><b>2</b><i class="k"><u>7</u></i><b>3</b><b>4</b></div>`, // the tutorial board: 1+2=3, 3+4=7 across; 1+3=4, 2+4=6 down
  how: () => [
    ['grid', 'Runs and clues', 'A run is a line of white cells. The clue at its start is what the run adds up to: the number below the line for across, above it for down.'],
    ['plus', 'No number twice', 'Use 1 to 9, and never the same number twice in one run. Tap a cell, then a number. Right numbers stay.'],
    ['info', `${ECON.kakuro.lives} lives`, `A wrong number costs a life. Out of lives? Hint a run to get one back, for an ad or ${ECON.miniGames.boostCoins} coins.`]],
  chip: k => `${ECON.kakuro.levels[k]}×${ECON.kakuro.levels[k]}`,
  levelSub: k => `${ECON.kakuro.levels[k]}×${ECON.kakuro.levels[k]} board`,
  endlessSub: `${ECON.kakuro.endless.size}×${ECON.kakuro.endless.size} boards, one after another`,
  endsWhen: 'you are out of lives',
  stats: M => [[M.best ? `${M.best}×${M.best}` : '–', 'Biggest board'], [M.cleared, 'Levels won'], [nf(M.endlessBest), 'Endless best'], [M.games, 'Games']],
  rules: () => { const K = ECON.kakuro, P = K.points; return [['Wrong number', `−1 life (${K.lives} a game)`], ['Number already in the run', 'refused, no penalty'], ['Board solved', `${P.solve} + ${P.perCell} a cell, −${P.mistake} a mistake`]]; },
  hookName: 'Hint a run', hookBtn: 'Hint a run', hookSub: 'Fills the run of the cell you picked.', hookOnLoss: true,
  rescueText: 'Hint a run and get 1 life back?', rescueToast: 'A run filled, 1 life back',
  hookReady: m => kkOpen(m.st).length > 0,
  make: (level, seed) => { const n = level === MK_ENDLESS ? ECON.kakuro.endless.size : ECON.kakuro.levels[level], p = Kakuro.generate(n, seed), vals = p.sol.map((d, i) => p.given[i] ? d : 0); const st = { ...p, vals, sel: -1 }; st.sel = kkOpen(st)[0] ?? -1; return st; },
  tutorial: () => { const cells = [{ a: 0, d: 0 }, { a: 0, d: 4 }, { a: 0, d: 6 }, { a: 3, d: 0 }, { w: true }, { w: true }, { a: 7, d: 0 }, { w: true }, { w: true }];
    return { n: 2, N: 3, cells, sol: [0, 0, 0, 0, 1, 2, 0, 3, 4], given: new Array(9).fill(0), vals: new Array(9).fill(0), sel: 4 }; },
  coach: 'The top run adds up to 3: only 1 + 2 does. The left column adds up to 4: 1 + 3. Tap a number.',
  board: m => { const st = m.st, N = st.N;
    return `<div class="kk-board" id="kk-board" style="--N:${N}" role="grid" aria-label="Kakuro, ${st.n} by ${st.n}">${st.cells.map((c, i) => c.w
      ? `<button class="kk-c" data-i="${i}" role="gridcell"></button>`
      : `<div class="kk-k${c.a || c.d ? ' on' : ''}" aria-hidden="true">${c.d ? `<s>${c.d}</s>` : ''}${c.a ? `<u>${c.a}</u>` : ''}</div>`).join('')}</div>
      <div class="kk-pad" role="group" aria-label="Numbers">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button class="kk-d" data-act="kk-digit" data-d="${d}">${d}</button>`).join('')}</div>`; },
  bind: m => {
    const b = $('#kk-board'); if (!b) return;
    b.addEventListener('click', e => { const el = e.target.closest('.kk-c'); if (!el || !MK || MK.over) return; MK.st.sel = +el.dataset.i; haptic(); mkPaint(); });
    b.addEventListener('keydown', e => {
      const st = MK.st, N = st.N;
      if (/^[1-9]$/.test(e.key)) { e.preventDefault(); kkEnter(+e.key); return; }
      const mv = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: N, ArrowUp: -N }[e.key]; if (!mv) return;
      e.preventDefault(); let j = st.sel + mv; while (j >= 0 && j < N * N && !st.cells[j].w && Math.abs(mv) === N) j += mv;
      if (j >= 0 && j < N * N && st.cells[j].w && (Math.abs(mv) === N || Math.floor(j / N) === Math.floor(st.sel / N))) { st.sel = j; mkPaint(); const t = b.querySelector(`[data-i="${j}"]`); if (t) t.focus(); }
    });
  },
  paint: m => {
    const st = m.st, N = st.N, runs = st.sel >= 0 ? kkRunsOf(st, st.sel) : [], hot = new Set(runs.flatMap(r => r.cells));
    $$('#kk-board .kk-c').forEach(el => { const i = +el.dataset.i, v = st.vals[i];
      el.textContent = v || ''; el.classList.toggle('sel', i === st.sel); el.classList.toggle('hot', hot.has(i)); el.classList.toggle('given', !!st.given[i]); el.classList.toggle('done', !!v && !st.given[i]);
      el.tabIndex = i === st.sel ? 0 : -1;
      el.setAttribute('aria-label', `Row ${Math.floor(i / N)}, column ${i % N}${v ? `, ${v}` : ', empty'}${i === st.sel ? `, selected; runs ${kkRunsOf(st, i).map(kkSum).join(' and ')}` : ''}`); });
    const used = new Set(runs.flatMap(r => r.cells.map(i => st.vals[i]).filter(Boolean)));
    $$('.kk-pad .kk-d').forEach(btn => btn.classList.toggle('used', used.has(+btn.dataset.d)));
  },
  hud: m => m.level === MK_ENDLESS ? [mkScoreTile(), mkLivesTile(), mkBestTile()] : [mkLivesTile(), ['Size', `${m.st.n}×${m.st.n}`], ['Left', kkOpen(m.st).length]],
  help: m => { const st = m.st; if (st.sel < 0 || !st.cells[st.sel] || !st.cells[st.sel].w) return 'Tap a white cell, then a number.'; return `This cell: ${kkRunsOf(st, st.sel).map(r => `<b>${kkSum(r)}</b>`).join(' · ')}`; },
  check: m => kkOpen(m.st).length ? null : 'win',
  cells: st => st.cells.filter((c, i) => c.w && !st.given[i]).length,
  hook: m => { const run = kkHintRun(m.st); if (run) toast(`Filled the ${kkSum(run)} run`); },
  rescue: m => { m.lives = 1; kkHintRun(m.st); },
  onWin: (m, M) => { M.best = Math.max(M.best, m.st.n); },
  onOver: (m, M) => { if (m.level === MK_ENDLESS && m.puzzles) M.best = Math.max(M.best, ECON.kakuro.endless.size); },
  lostTitle: () => 'Out of lives',
  lostText: m => `${mkPlural(kkOpen(m.st).length, 'cell')} left to fill.`,
  overTitle: () => 'Out of lives',
  overText: m => `${m.st.n}×${m.st.n} board not finished`,
  winText: m => `${m.st.n}×${m.st.n} board · ${mkPlural(m.mistakes, 'mistake')} · score ${nf(m.score)}`,
  solve: m => { m.st.vals = m.st.sol.slice(); mkMoved(); },
  lose: m => { m.lives = 1; const st = m.st, i = kkOpen(st)[0]; if (i === undefined) return; st.sel = i; const used = new Set(kkRunsOf(st, i).flatMap(r => r.cells.map(j => st.vals[j]))); const d = [1, 2, 3, 4, 5, 6, 7, 8, 9].find(x => x !== st.sol[i] && !used.has(x)); kkEnter(d); }
});
ACTIONS['kk-digit'] = t => kkEnter(+t.dataset.d);
