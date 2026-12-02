/* Nonogram (mini-game 6), on the mini-game kit: fill cells from the row and column clues to reveal a picture (engine/nono.js).
   Tap or drag to fill; switch to ✕ to mark empty cells. A wrong cell costs a life (ECON.nono.lives) and is corrected for you.
   A line whose filled cells are all found is crossed out by itself. The PRD hook "Reveal a line" fills one row; when out of
   lives it also gives one life back. Levels: picture sizes (ECON.nono.levels). Endless: picture after picture. */
let nonoMode = 'fill', nonoDrag = null;
const nonoRowIdx = (n, r) => [...Array(n)].map((_, c) => r * n + c);
const nonoColIdx = (n, c) => [...Array(n)].map((_, r) => r * n + c);
const nonoLineDone = (st, idx) => idx.every(i => !st.sol[i] || st.cells[i] === 1);
function nonoAutoCross(st, i) {
  const r = Math.floor(i / st.n), c = i % st.n;
  for (const idx of [nonoRowIdx(st.n, r), nonoColIdx(st.n, c)]) if (nonoLineDone(st, idx)) idx.forEach(k => { if (!st.cells[k]) st.cells[k] = 2; });
}
// apply one cell; returns false after a mistake (so a drag stops there)
function nonoApply(i, action) {
  const st = MK.st;
  if (st.cells[i]) return true;
  if (action === 'fill') {
    if (st.sol[i]) { st.cells[i] = 1; nonoAutoCross(st, i); return true; }
    st.cells[i] = 2; nonoFlash(i); mkMistake('That cell is empty in the picture'); return false;
  }
  if (!st.sol[i]) { st.cells[i] = 2; return true; }
  st.cells[i] = 1; nonoAutoCross(st, i); nonoFlash(i); mkMistake('That cell is part of the picture'); return false;
}
const nonoFlash = i => setTimeout(() => { const el = $(`#nn-board [data-i="${i}"]`); if (el) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); } }, 30);
function nonoRevealLine(st) {
  for (let r = 0; r < st.n; r++) { const idx = nonoRowIdx(st.n, r); if (idx.some(i => !st.cells[i])) { idx.forEach(i => { st.cells[i] = st.sol[i] ? 1 : 2; }); idx.forEach(i => { if (st.sol[i]) nonoAutoCross(st, i); }); return r; } }
  return -1;
}
mkRegister('nono', {
  short: 'Nonogram', unit: 'picture',
  intro: 'Fill cells from the row and column clues to reveal a picture.',
  art: () => { const p = '0101011111111110111000100'; return `<div class="nn-art">${p.split('').map(v => `<i class="${v === '1' ? 'on' : ''}"></i>`).join('')}</div>`; },
  how: () => [
    ['grid', 'Read the clues', 'The numbers beside a row (and above a column) are its runs of filled cells, in order. "3 1" means three filled cells, a gap, then one.'],
    ['check', 'Fill and cross', 'Tap or drag to fill cells. Switch to ✕ to mark cells you know are empty. A finished line crosses out the rest by itself.'],
    ['info', `${ECON.nono.lives} lives`, `A wrong cell costs a life and is corrected for you. Out of lives? Reveal a line to get one back, for an ad or ${ECON.miniGames.boostCoins} coins.`]],
  chip: k => `${ECON.nono.levels[k]}×${ECON.nono.levels[k]}`,
  levelSub: k => `${ECON.nono.levels[k]}×${ECON.nono.levels[k]} picture`,
  endlessSub: `${ECON.nono.endless.size}×${ECON.nono.endless.size} pictures, one after another`,
  endsWhen: 'you are out of lives',
  stats: M => [[M.best ? `${M.best}×${M.best}` : '–', 'Biggest picture'], [M.cleared, 'Levels won'], [nf(M.endlessBest), 'Endless best'], [M.games, 'Games']],
  rules: () => { const N = ECON.nono, P = N.points; return [['Wrong cell', `−1 life (${N.lives} a game)`], ['Picture solved', `${P.solve} + ${P.perCell} a cell, −${P.mistake} a mistake`]]; },
  hookName: 'Reveal a line', hookBtn: 'Line', hookSub: 'Fills one whole row for you.', hookOnLoss: true,
  rescueText: 'Reveal a line and get 1 life back?', rescueToast: 'A line revealed, 1 life back',
  hookReady: m => m.st.cells.some(v => !v),
  make: (level, seed) => { const n = level === MK_ENDLESS ? ECON.nono.endless.size : ECON.nono.levels[level], p = Nono.generate(n, seed); return { ...p, cells: new Array(n * n).fill(0) }; },
  tutorial: () => { const n = 5, sol = '0101011111111110111000100'.split('').map(Number); return { n, sol, ...Nono.clues(sol, n), cells: new Array(n * n).fill(0) }; },
  coach: 'Rows 2 and 3 say 5: fill them all the way across. Then follow the other clues.',
  board: m => { const st = m.st, n = st.n, rw = Math.max(...st.rows.map(c => Math.max(1, c.length))), ch = Math.max(...st.cols.map(c => Math.max(1, c.length)));
    return `<div class="nn-board" id="nn-board" style="--n:${n};--rw:${rw};--ch:${ch}" role="grid" aria-label="Nonogram, ${n} by ${n}">
      <div class="nn-corner"></div>
      ${st.cols.map((c, k) => `<div class="nn-cc" data-c="${k}">${(c.length ? c : [0]).map(v => `<b>${v}</b>`).join('')}</div>`).join('')}
      ${[...Array(n)].map((_, r) => `<div class="nn-rc" data-r="${r}">${(st.rows[r].length ? st.rows[r] : [0]).map(v => `<b>${v}</b>`).join('')}</div>${[...Array(n)].map((__, c) => { const i = r * n + c; return `<div class="nn-c ${c % 5 === 4 && c < n - 1 ? 'vr' : ''} ${r % 5 === 4 && r < n - 1 ? 'hr' : ''}" data-i="${i}" role="gridcell" tabindex="${i ? -1 : 0}"></div>`; }).join('')}`).join('')}
    </div>`; },
  bind: m => {
    const b = $('#nn-board'); if (!b) return;
    const stage = $('#mk-stage').getBoundingClientRect(), n = m.st.n, rw = +b.style.getPropertyValue('--rw'), ch = +b.style.getPropertyValue('--ch');
    const avail = Math.min(stage.width, 460), cs = Math.max(20, Math.min(44, Math.floor((avail - rw * 11 - 10) / n), Math.floor((window.innerHeight - 330 - ch * 13) / n)));
    b.style.setProperty('--cs', cs + 'px');
    const over = Math.max(b.scrollWidth - b.clientWidth, b.getBoundingClientRect().width - stage.width); // the clue column's real width is only known once drawn
    if (over > 0) b.style.setProperty('--cs', Math.max(16, cs - Math.ceil(over / n)) + 'px');
    const cellAt = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest && el.closest('#nn-board .nn-c'); };
    b.addEventListener('pointerdown', e => {
      const el = cellAt(e); if (!el || !MK || MK.over || MK.busy) return;
      e.preventDefault(); nonoDrag = { action: nonoMode, seen: new Set(), stop: false };
      const go = c => { const i = +c.dataset.i; if (nonoDrag.stop || nonoDrag.seen.has(i)) return; nonoDrag.seen.add(i); if (!nonoApply(i, nonoDrag.action)) nonoDrag.stop = true; else haptic(); mkPaint(); };
      go(el);
      const move = ev => { const c = cellAt(ev); if (c && nonoDrag) go(c); };
      const up = () => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); nonoDrag = null; mkMoved(); };
      document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
    b.addEventListener('keydown', e => {
      const el = e.target.closest('.nn-c'); if (!el) return;
      const i = +el.dataset.i, mv = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: n, ArrowUp: -n }[e.key];
      if (mv) { e.preventDefault(); const j = Math.max(0, Math.min(n * n - 1, i + mv)), t = b.querySelector(`[data-i="${j}"]`); if (t) { el.tabIndex = -1; t.tabIndex = 0; t.focus(); } return; }
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); nonoApply(i, e.key === ' ' ? 'cross' : nonoMode); mkMoved(); }
    });
  },
  paint: m => {
    const st = m.st, n = st.n;
    $$('#nn-board .nn-c').forEach(el => { const i = +el.dataset.i, v = st.cells[i]; el.classList.toggle('on', v === 1); el.classList.toggle('x', v === 2); el.setAttribute('aria-label', `Row ${Math.floor(i / n) + 1}, column ${i % n + 1}, ${v === 1 ? 'filled' : v === 2 ? 'empty' : 'unknown'}`); });
    $$('#nn-board .nn-rc').forEach(el => el.classList.toggle('done', nonoLineDone(st, nonoRowIdx(n, +el.dataset.r))));
    $$('#nn-board .nn-cc').forEach(el => el.classList.toggle('done', nonoLineDone(st, nonoColIdx(n, +el.dataset.c))));
    const t = $('#nn-mode'); if (t) { t.classList.toggle('on', nonoMode === 'cross'); t.setAttribute('aria-pressed', nonoMode === 'cross'); }
  },
  tools: () => `<button class="btn ghost" id="nn-mode" data-act="nono-mode" aria-pressed="false">✕ Cross</button>`,
  hud: m => m.level === MK_ENDLESS ? [mkScoreTile(), mkLivesTile(), mkBestTile()] : [mkLivesTile(), ['Size', `${m.st.n}×${m.st.n}`], ['Left', m.st.sol.filter((v, i) => v && m.st.cells[i] !== 1).length]],
  help: () => nonoMode === 'cross' ? 'Marking empty cells (✕). Tap ✕ Cross again to fill.' : 'Tap or drag to fill. Switch to ✕ Cross to mark empty cells.',
  check: m => m.st.sol.every((v, i) => !v || m.st.cells[i] === 1) ? 'win' : null,
  cells: st => st.n * st.n,
  hook: m => { const r = nonoRevealLine(m.st); toast(`Row ${r + 1} revealed`); },
  rescue: m => { m.lives = 1; nonoRevealLine(m.st); },
  onWin: (m, M) => { M.best = Math.max(M.best, m.st.n); },
  onOver: (m, M) => { if (m.level === MK_ENDLESS && m.puzzles) M.best = Math.max(M.best, ECON.nono.endless.size); },
  lostTitle: () => 'Out of lives',
  lostText: m => `${m.st.sol.filter((v, i) => v && m.st.cells[i] !== 1).length} cells left to find.`,
  overTitle: () => 'Out of lives',
  overText: m => `${m.st.n}×${m.st.n} picture not finished`,
  winText: m => `${m.st.n}×${m.st.n} picture · ${mkPlural(m.mistakes, 'mistake')} · score ${nf(m.score)}`,
  solve: m => { m.st.cells = m.st.sol.map(v => v ? 1 : 2); mkMoved(); },
  lose: m => { m.lives = 1; const i = m.st.sol.findIndex((v, k) => !v && !m.st.cells[k]); if (i >= 0) nonoApply(i, 'fill'); else mkMistake(); }
});
ACTIONS['nono-mode'] = () => { nonoMode = nonoMode === 'fill' ? 'cross' : 'fill'; mkPaint(); };
