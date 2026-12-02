/* Hidden Sum (mini-game 9), on the mini-game kit: split the grid into groups of touching cells that each add up to the
   target (engine/sum.js). Tap or drag cells to build a group; it is taken as soon as it adds up to the target. Going over the
   target is refused with no penalty. A group that adds up but leaves cells that can no longer be split costs a life
   (ECON.sum.lives). The PRD hook "Reveal one group" takes a right group for you; out of lives, it also gives one life back. */
let sumDrag = null;
const sumSel = st => st.sel.reduce((s, i) => s + st.vals[i], 0);
const sumFree = st => st.taken.filter(g => g < 0).length;
function sumAdd(i) { // add cell i to the group being built; returns false when the drag should stop
  const st = MK.st;
  if (st.taken[i] >= 0) { if (!sumDrag) toast('That cell is already in a group'); return false; }
  if (st.sel.includes(i)) return true;
  if (st.sel.length && !st.sel.some(j => Sum.nbrs(st.n)[j].includes(i))) { if (!sumDrag) { st.sel = [i]; return sumAfter(); } return true; }
  st.sel.push(i); return sumAfter();
}
function sumAfter() {
  const st = MK.st, s = sumSel(st);
  if (s > st.target) { const i = st.sel.pop(); haptic('bad'); const m = `That makes ${s}, over ${st.target}`; toast(m); mkSay(m); sumFlash([i]); return false; }
  if (s === st.target) { sumTake(); return false; }
  haptic(); mkSay(`Selected ${s} of ${st.target}`); return true;
}
function sumTake() {
  const st = MK.st, g = st.sel.slice(), taken = st.taken.map(v => v >= 0 ? 1 : 0); g.forEach(i => { taken[i] = 1; });
  if (!Sum.split(st.n, st.target, st.vals, taken)) { st.sel = []; sumFlash(g); mkMistake(`Those add up to ${st.target}, but the cells left could not all make ${st.target}`); return; }
  g.forEach(i => { st.taken[i] = st.groups; }); st.groups++; st.sel = []; sound('ok'); mkSay(`Group ${st.groups} found`);
}
const sumFlash = cells => setTimeout(() => cells.forEach(i => { const el = $(`#sm-board [data-i="${i}"]`); if (el) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); } }), 30);
function sumReveal(st) {
  const taken = st.taken.map(v => v >= 0 ? 1 : 0), sp = Sum.split(st.n, st.target, st.vals, taken); if (!sp || !sp.length) return null;
  const g = sp[0]; g.forEach(i => { st.taken[i] = st.groups; }); st.groups++; st.sel = []; return g;
}
mkRegister('sum', {
  short: 'Hidden Sum', unit: 'grid',
  intro: 'Split the grid into groups of touching cells that each add up to the target.',
  art: () => `<div class="sm-art">${[[3, 0], [7, 0], [6, 1], [2, 2], [8, 2], [4, 1], [5, 3], [5, 3], [8, 2]].map(([v, g]) => `<i style="--h:${g * 70 + 200}">${v}</i>`).join('')}</div>`,
  how: () => [
    ['target', 'Hit the target', 'Tap or drag touching cells (up, down, left or right) to build a group. It is taken as soon as it adds up to the target.'],
    ['grid', 'Use every cell', 'Every cell must end up in a group. A group that adds up but leaves cells that can no longer make the target costs a life.'],
    ['info', `${ECON.sum.lives} lives`, `Going over the target is free: you just pick again. Out of lives? Reveal one group to get one back, for an ad or ${ECON.miniGames.boostCoins} coins.`]],
  chip: k => `${ECON.sum.levels[k][0]}×${ECON.sum.levels[k][0]} · ${ECON.sum.levels[k][1]}`,
  levelSub: k => `${ECON.sum.levels[k][0]}×${ECON.sum.levels[k][0]}, groups of ${ECON.sum.levels[k][1]}`,
  endlessSub: `${ECON.sum.endless.size}×${ECON.sum.endless.size} grids of ${ECON.sum.endless.target}, one after another`,
  endsWhen: 'you are out of lives',
  stats: M => [[M.best || 0, 'Most in Endless'], [M.cleared, 'Levels won'], [nf(M.endlessBest), 'Endless best'], [M.games, 'Games']],
  rules: () => { const E = ECON.sum, P = E.points; return [['Over the target', 'refused, no penalty'], ['A group that leaves no way to finish', `−1 life (${E.lives} a game)`], ['Grid split', `${P.solve} + ${P.perCell} a cell, −${P.mistake} a mistake`]]; },
  hookName: 'Reveal one group', hookBtn: 'Reveal group', hookSub: 'Takes one right group for you.', hookOnLoss: true,
  rescueText: 'Reveal one group and get 1 life back?', rescueToast: 'A group revealed, 1 life back',
  hookReady: m => sumFree(m.st) > 0,
  make: (level, seed) => { const [n, T] = level === MK_ENDLESS ? [ECON.sum.endless.size, ECON.sum.endless.target] : ECON.sum.levels[level], p = Sum.generate(n, T, seed); return { n, target: p.target, vals: p.vals, taken: new Array(n * n).fill(-1), groups: 0, sel: [] }; },
  tutorial: () => ({ n: 3, target: 10, vals: [2, 3, 5, 4, 4, 2, 1, 6, 3], taken: new Array(9).fill(-1), groups: 0, sel: [] }),
  coach: 'Each group must add up to 10. Drag across the top row: 2 + 3 + 5.',
  board: m => { const n = m.st.n; return `<div class="sm-board" id="sm-board" style="--n:${n}" role="grid" aria-label="Hidden Sum, ${n} by ${n}, target ${m.st.target}">${m.st.vals.map((v, i) => `<div class="sm-c" data-i="${i}" role="gridcell" tabindex="${i ? -1 : 0}">${v}</div>`).join('')}</div>`; },
  bind: m => {
    const b = $('#sm-board'); if (!b) return;
    const cellAt = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest && el.closest('#sm-board .sm-c'); };
    b.addEventListener('pointerdown', e => {
      const el = cellAt(e); if (!el || !MK || MK.over || MK.busy) return;
      e.preventDefault(); const st = MK.st, i = +el.dataset.i;
      if (st.sel.includes(i)) { // tap a picked cell to drop it (and any cells only joined through it)
        const rest = st.sel.filter(j => j !== i); st.sel = Sum.connected(st.n, rest) ? rest : [];
        haptic(); mkMoved(); return;
      }
      if (!sumAdd(i)) { mkMoved(); return; }
      sumDrag = { stop: false }; mkPaint();
      const move = ev => { const c = cellAt(ev); if (!c || !sumDrag || sumDrag.stop || !MK) return; const j = +c.dataset.i; if (MK.st.sel.includes(j)) return; if (!sumAdd(j)) sumDrag.stop = true; mkPaint(); };
      const up = () => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); sumDrag = null; mkMoved(); };
      document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
    b.addEventListener('keydown', e => {
      const el = e.target.closest('.sm-c'); if (!el) return; const n = m.st.n, i = +el.dataset.i, mv = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: n, ArrowUp: -n }[e.key];
      if (mv) { e.preventDefault(); const j = Math.max(0, Math.min(n * n - 1, i + mv)), t = b.querySelector(`[data-i="${j}"]`); if (t) { el.tabIndex = -1; t.tabIndex = 0; t.focus(); } return; }
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const st = MK.st; if (st.sel.includes(i)) { const rest = st.sel.filter(j => j !== i); st.sel = Sum.connected(st.n, rest) ? rest : []; } else sumAdd(i); mkMoved(); }
      if (e.key === 'Escape') { MK.st.sel = []; mkMoved(); }
    });
  },
  paint: m => {
    const st = m.st, n = st.n;
    $$('#sm-board .sm-c').forEach(el => { const i = +el.dataset.i, g = st.taken[i], r = Math.floor(i / n), c = i % n, same = j => j >= 0 && j < n * n && st.taken[j] === g;
      el.classList.toggle('sel', st.sel.includes(i)); el.classList.toggle('in', g >= 0);
      if (g >= 0) { el.style.setProperty('--h', (g * 47 + 200) % 360); el.classList.toggle('jr', c < n - 1 && same(i + 1)); el.classList.toggle('jb', r < n - 1 && same(i + n)); el.classList.toggle('jl', c > 0 && same(i - 1)); el.classList.toggle('jt', r > 0 && same(i - n)); }
      else el.classList.remove('jr', 'jb', 'jl', 'jt');
      el.setAttribute('aria-label', `Row ${r + 1}, column ${c + 1}, ${st.vals[i]}${g >= 0 ? `, in group ${g + 1}` : st.sel.includes(i) ? ', picked' : ''}`); });
  },
  hud: m => m.level === MK_ENDLESS ? [mkScoreTile(), mkLivesTile(), mkBestTile()] : [mkLivesTile(), ['Target', m.st.target], ['Cells left', sumFree(m.st)]],
  help: m => { const st = m.st, s = sumSel(st); return st.sel.length ? `Picked <b>${s}</b> of ${st.target} · tap a picked cell to drop it` : `Make groups of touching cells that add up to <b>${st.target}</b>.`; },
  check: m => sumFree(m.st) ? null : 'win',
  cells: st => st.n * st.n,
  hook: m => { if (sumReveal(m.st)) toast('One group revealed'); },
  rescue: m => { m.lives = 1; sumReveal(m.st); },
  onOver: (m, M) => { if (m.level === MK_ENDLESS) M.best = Math.max(M.best, m.puzzles); },
  lostTitle: () => 'Out of lives',
  lostText: m => `${mkPlural(sumFree(m.st), 'cell')} left to group.`,
  overTitle: () => 'Out of lives',
  overText: m => `${mkPlural(sumFree(m.st), 'cell')} left`,
  winText: m => `${m.st.groups} groups of ${m.st.target} · ${mkPlural(m.mistakes, 'mistake')} · score ${nf(m.score)}`,
  resultStats: m => [['Grids', m.puzzles, 'finished'], ['Groups shown', m.hooks, 'used'], ['Endless best', nf(S.sum.endlessBest), 'all games']],
  solve: m => { while (sumReveal(m.st)); mkMoved(); },
  lose: m => { m.lives = 1; const st = m.st, taken = st.taken.map(v => v >= 0 ? 1 : 0);
    // a wrong group for testing: two touching cells that add up to the target but leave cells that can't be split
    for (let a = 0; a < st.n * st.n; a++) { if (st.taken[a] >= 0) continue; for (const b of Sum.nbrs(st.n)[a]) { if (st.taken[b] >= 0 || st.vals[a] + st.vals[b] !== st.target) continue; const t = taken.slice(); t[a] = t[b] = 1; if (!Sum.split(st.n, st.target, st.vals, t)) { st.sel = [a, b]; sumTake(); return; } } }
    st.sel = []; mkMistake('Test mistake'); }
});
