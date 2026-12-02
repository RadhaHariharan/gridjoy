/* Number Path (mini-game 7), on the mini-game kit: draw one line from 1 through every cell, in order, onto each shown number
   (engine/path.js). Drag from the end of your line to extend it; drag back, or tap a cell on the line, to undo to there.
   A step onto a shown number that doesn't fit is refused and explained. No lives. The PRD hook "Show the next 3 steps"
   draws the next steps of the answer (undoing first any part of your line that can't be right). */
let pathDrag = null;
const pathAdj = (n, a, b) => Math.abs(Math.floor(a / n) - Math.floor(b / n)) + Math.abs(a % n - b % n) === 1;
// try to put the next number on cell j; returns true if it was placed
function pathStep(j) {
  const st = MK.st, k = st.path.length + 1, end = st.path[st.path.length - 1];
  if (st.path.includes(j)) return false;
  if (!pathAdj(st.n, end, j)) return false;
  if (st.clue[j] && st.clue[j] !== k) { pathRefuse(j, `${k} can't go there: that cell is ${st.clue[j]}`); return false; }
  const shownAt = st.clue.indexOf(k);
  if (shownAt >= 0 && shownAt !== j) { pathRefuse(j, `${k} is shown somewhere else`); return false; }
  st.path.push(j); return true;
}
function pathRefuse(j, msg) {
  haptic('bad'); toast(msg); mkSay(msg);
  const el = $(`#ph-board [data-i="${j}"]`); if (el) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); }
  if (pathDrag) pathDrag.stop = true;
}
function pathShowSteps(st, steps) {
  let keep = 0; while (keep < st.path.length && st.path[keep] === st.sol[keep]) keep++;
  st.path = st.sol.slice(0, Math.min(st.sol.length, Math.max(1, keep) + steps));
  return keep;
}
mkRegister('path', {
  short: 'Path', unit: 'path',
  intro: 'Draw one line 1, 2, 3… through every cell, landing on each number shown.',
  art: () => `<svg class="ph-art" viewBox="0 0 3 3" aria-hidden="true"><polyline points=".5,.5 1.5,.5 2.5,.5 2.5,1.5 1.5,1.5 .5,1.5 .5,2.5 1.5,2.5 2.5,2.5"/>${[[.5, .5, 1], [2.5, 1.5, 4], [2.5, 2.5, 9]].map(([x, y, v]) => `<circle cx="${x}" cy="${y}" r=".32"/><text x="${x}" y="${y + .12}">${v}</text>`).join('')}</svg>`,
  how: () => [
    ['target', 'One line, in order', 'Start on 1 and step up, down, left or right to the next cell: 2, 3, 4… The line visits every cell exactly once.'],
    ['grid', 'Land on the numbers', 'Shown numbers must be on the line at exactly that step. Plan ahead so the line reaches each one in time.'],
    ['undo', 'Change your mind', `Drag back along the line, or tap a cell on it, to undo to there. Stuck? Show the next ${ECON.path.hook.steps} steps for an ad or ${ECON.miniGames.boostCoins} coins.`]],
  chip: k => `${ECON.path.levels[k]}×${ECON.path.levels[k]}`,
  levelSub: k => `${ECON.path.levels[k]}×${ECON.path.levels[k]}, 1 to ${ECON.path.levels[k] ** 2}`,
  endlessSub: `${ECON.path.endless.size}×${ECON.path.endless.size} paths, one after another`,
  endsWhen: 'you tap End game',
  stats: M => [[M.best || 0, 'Most in Endless'], [M.cleared, 'Levels won'], [nf(M.endlessBest), 'Endless best'], [M.games, 'Games']],
  rules: () => { const P = ECON.path.points; return [['Path finished', `${P.solve} + ${P.perCell} a cell`], ['Wrong step', 'refused, no penalty']]; },
  hookName: `Show the next ${ECON.path.hook.steps} steps`, hookBtn: `Next ${ECON.path.hook.steps}`, hookSub: 'Draws them for you, after undoing any part of your line that cannot be right.',
  hookReady: m => m.st.path.length < m.st.n * m.st.n,
  make: (level, seed) => { const n = level === MK_ENDLESS ? ECON.path.endless.size : ECON.path.levels[level], share = level === MK_ENDLESS ? ECON.path.endless.clues : ECON.path.clues[level], p = Path.generate(n, share, seed); return { ...p, path: [p.sol[0]] }; },
  tutorial: () => { const sol = [0, 1, 2, 5, 4, 3, 6, 7, 8], clue = [1, 0, 3, 0, 5, 0, 0, 0, 9]; return { n: 3, sol, clue, path: [0] }; },
  coach: 'Drag from 1 to the right, then down and back, through every cell to 9.',
  board: m => { const n = m.st.n; return `<div class="ph-board" id="ph-board" style="--n:${n}" role="grid" aria-label="Number Path, ${n} by ${n}"><svg class="ph-line" viewBox="0 0 ${n} ${n}" preserveAspectRatio="none" aria-hidden="true"><polyline id="ph-poly"/></svg>${[...Array(n * n)].map((_, i) => `<div class="ph-c" data-i="${i}" role="gridcell" tabindex="${i ? -1 : 0}"></div>`).join('')}</div>`; },
  bind: m => {
    const b = $('#ph-board'); if (!b) return;
    const cellAt = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest && el.closest('#ph-board .ph-c'); };
    b.addEventListener('pointerdown', e => {
      const el = cellAt(e); if (!el || !MK || MK.over || MK.busy) return;
      e.preventDefault(); const st = MK.st, i = +el.dataset.i, at = st.path.indexOf(i);
      if (at >= 0) st.path = st.path.slice(0, at + 1);
      else if (!pathStep(i)) { if (!pathAdj(st.n, st.path[st.path.length - 1], i)) toast('Continue from the end of your line'); return; }
      pathDrag = { stop: false }; mkPaint();
      const move = ev => { const c = cellAt(ev); if (!c || !pathDrag || pathDrag.stop) return; const j = +c.dataset.i, p = MK.st.path;
        if (p.length > 1 && p[p.length - 2] === j) { p.pop(); mkPaint(); } else if (pathStep(j)) { haptic(); mkPaint(); } };
      const up = () => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); pathDrag = null; mkMoved(); };
      document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
    b.addEventListener('keydown', e => { // arrow keys extend the line from its end; Backspace undoes one step
      const st = MK.st, end = st.path[st.path.length - 1], mv = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: st.n, ArrowUp: -st.n }[e.key];
      if (mv) { e.preventDefault(); const j = end + mv; if (j >= 0 && j < st.n * st.n && pathAdj(st.n, end, j)) { if (st.path[st.path.length - 2] === j) st.path.pop(); else pathStep(j); mkMoved(); } }
      if (e.key === 'Backspace' && st.path.length > 1) { e.preventDefault(); st.path.pop(); mkMoved(); }
    });
  },
  paint: m => {
    const st = m.st, n = st.n, end = st.path[st.path.length - 1];
    $$('#ph-board .ph-c').forEach(el => { const i = +el.dataset.i, at = st.path.indexOf(i), v = st.clue[i] || (at >= 0 ? at + 1 : '');
      el.textContent = v; el.classList.toggle('in', at >= 0); el.classList.toggle('given', !!st.clue[i]); el.classList.toggle('end', i === end);
      el.setAttribute('aria-label', `Row ${Math.floor(i / n) + 1}, column ${i % n + 1}${st.clue[i] ? `, shown ${st.clue[i]}` : ''}${at >= 0 ? `, step ${at + 1}` : ''}`); });
    const pl = $('#ph-poly'); if (pl) pl.setAttribute('points', st.path.map(i => `${i % n + .5},${Math.floor(i / n) + .5}`).join(' '));
  },
  hud: m => m.level === MK_ENDLESS ? [mkScoreTile(), ['Next', m.st.path.length + 1 > m.st.n ** 2 ? '✓' : m.st.path.length + 1], mkBestTile()] : [['Next', m.st.path.length + 1 > m.st.n ** 2 ? '✓' : m.st.path.length + 1], ['Size', `${m.st.n}×${m.st.n}`], ['Cells left', m.st.n ** 2 - m.st.path.length]],
  help: () => 'Drag from the end of your line. Drag back or tap the line to undo.',
  check: m => m.st.path.length === m.st.n * m.st.n ? 'win' : null,
  cells: st => st.n * st.n,
  hook: m => { const before = m.st.path.length, kept = pathShowSteps(m.st, ECON.path.hook.steps); toast(kept < before ? `Undid ${mkPlural(before - kept, 'wrong step')}, then showed the next ${ECON.path.hook.steps}` : `Showing the next ${ECON.path.hook.steps} steps`); },
  onOver: (m, M) => { if (m.level === MK_ENDLESS) M.best = Math.max(M.best, m.puzzles); },
  lostTitle: () => 'Stopped', lostText: () => '',
  overText: m => `${m.st.path.length} of ${m.st.n ** 2} cells`,
  winText: m => `${m.st.n}×${m.st.n} path · score ${nf(m.score)}`,
  resultStats: m => [['Paths', m.puzzles, 'finished'], ['Steps shown', m.hooks, 'used'], ['Endless best', nf(S.path.endlessBest), 'all games']],
  solve: m => { m.st.path = m.st.sol.slice(); mkMoved(); }
});
