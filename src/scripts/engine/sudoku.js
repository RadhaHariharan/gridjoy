/* =========================================================
   GridJoy engine — puzzle generation, solving, hints
   ========================================================= */
const Engine = (() => {
  const ROW = i => (i / 9) | 0, COL = i => i % 9, BOX = i => ((ROW(i) / 3) | 0) * 3 + ((COL(i) / 3) | 0);
  const UNITS = { row: [], col: [], box: [] };
  for (let u = 0; u < 9; u++) { UNITS.row.push([]); UNITS.col.push([]); UNITS.box.push([]); }
  for (let i = 0; i < 81; i++) { UNITS.row[ROW(i)].push(i); UNITS.col[COL(i)].push(i); UNITS.box[BOX(i)].push(i); }
  const PEERS = [];
  for (let i = 0; i < 81; i++) {
    const s = new Set([...UNITS.row[ROW(i)], ...UNITS.col[COL(i)], ...UNITS.box[BOX(i)]]);
    s.delete(i); PEERS.push([...s]);
  }
  const ALL = 0x3FE; // bits 1..9
  const bitCount = m => { let c = 0; while (m) { m &= m - 1; c++; } return c; };
  const digitsOf = m => { const d = []; for (let k = 1; k <= 9; k++) if (m & (1 << k)) d.push(k); return d; };

  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function shuffle(arr, r) { for (let i = arr.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  function candidates(grid, i) {
    let m = ALL;
    for (const p of PEERS[i]) if (grid[p]) m &= ~(1 << grid[p]);
    return m;
  }
  // Count solutions up to `limit` (bitmask backtracking with MRV)
  function countSolutions(g0, limit = 2) {
    const g = g0.slice(); let count = 0;
    const rowM = new Array(9).fill(0), colM = new Array(9).fill(0), boxM = new Array(9).fill(0);
    for (let i = 0; i < 81; i++) if (g[i]) { const b = 1 << g[i]; if ((rowM[ROW(i)] | colM[COL(i)] | boxM[BOX(i)]) & b) return 0; rowM[ROW(i)] |= b; colM[COL(i)] |= b; boxM[BOX(i)] |= b; }
    (function rec() {
      if (count >= limit) return;
      let best = -1, bestM = 0, bestC = 10;
      for (let i = 0; i < 81; i++) if (!g[i]) {
        const m = ALL & ~(rowM[ROW(i)] | colM[COL(i)] | boxM[BOX(i)]); const c = bitCount(m);
        if (c < bestC) { bestC = c; best = i; bestM = m; if (c <= 1) break; }
      }
      if (best < 0) { count++; return; }
      if (bestC === 0) return;
      for (let k = 1; k <= 9; k++) if (bestM & (1 << k)) {
        const b = 1 << k, r = ROW(best), c = COL(best), x = BOX(best);
        g[best] = k; rowM[r] |= b; colM[c] |= b; boxM[x] |= b;
        rec();
        g[best] = 0; rowM[r] &= ~b; colM[c] &= ~b; boxM[x] &= ~b;
        if (count >= limit) return;
      }
    })();
    return count;
  }
  function solve(g0) {
    const g = g0.slice();
    (function rec() {
      let best = -1, bestM = 0, bestC = 10;
      for (let i = 0; i < 81; i++) if (!g[i]) { const m = candidates(g, i), c = bitCount(m); if (c < bestC) { bestC = c; best = i; bestM = m; if (c <= 1) break; } }
      if (best < 0) return true;
      for (const k of digitsOf(bestM)) { g[best] = k; if (rec()) return true; }
      g[best] = 0; return false;
    })();
    return g;
  }
  function fullGrid(r) {
    const g = new Array(81).fill(0);
    (function rec(i) {
      if (i === 81) return true;
      const ds = shuffle(digitsOf(candidates(g, i)), r);
      for (const d of ds) { g[i] = d; if (rec(i + 1)) return true; }
      g[i] = 0; return false;
    })(0);
    return g;
  }
  // Logical solver using singles only. Returns true if solvable with singles.
  function singlesSolvable(g0) {
    const g = g0.slice();
    for (let guard = 0; guard < 81; guard++) {
      const step = findSingle(g);
      if (!step) break;
      g[step.i] = step.d;
    }
    return g.every(v => v);
  }

  const LEVELS = [
    { id: 'beginner', name: 'Beginner', givens: 44, par: 6, base: 5, mult: 1, xp: 20, tech: 'Naked and Hidden Singles', singles: true },
    { id: 'easy', name: 'Easy', givens: 38, par: 8, base: 10, mult: 1.5, xp: 30, tech: 'Singles, more searching', singles: true },
    { id: 'medium', name: 'Medium', givens: 33, par: 12, base: 15, mult: 2, xp: 40, tech: 'Pairs and Pointing Pairs', singles: false },
    { id: 'hard', name: 'Hard', givens: 29, par: 18, base: 25, mult: 3, xp: 60, tech: 'Triples and Box-Line Reduction', singles: false },
    { id: 'expert', name: 'Expert', givens: 26, par: 25, base: 40, mult: 4, xp: 80, tech: 'X-Wing and Swordfish', singles: false },
    { id: 'master', name: 'Master', givens: 24, par: 35, base: 60, mult: 5, xp: 100, tech: 'XY-Wing, chains and coloring', singles: false }
  ];

  function generate(levelIdx, seed) {
    const L = LEVELS[levelIdx], r = rng(seed);
    const sol = fullGrid(r);
    const puz = sol.slice();
    const order = shuffle([...Array(81).keys()], r);
    let filled = 81;
    for (const i of order) {
      if (filled <= L.givens) break;
      const keep = puz[i]; puz[i] = 0;
      if (countSolutions(puz, 2) !== 1 || (L.singles && !singlesSolvable(puz))) { puz[i] = keep; continue; }
      filled--;
    }
    return { puzzle: puz, solution: sol, seed, level: levelIdx, givens: filled };
  }

  // ---------- Hint finder ----------
  const unitName = (type, idx) => type === 'box' ? `box ${idx + 1}` : type === 'row' ? `row ${idx + 1}` : `column ${idx + 1}`;
  function findSingle(g) {
    const cand = []; for (let i = 0; i < 81; i++) cand.push(g[i] ? 0 : candidates(g, i));
    // hidden singles (box first: easiest to see), then rows, cols
    for (const type of ['box', 'row', 'col']) {
      for (let u = 0; u < 9; u++) {
        const cells = UNITS[type][u];
        for (let d = 1; d <= 9; d++) {
          if (cells.some(i => g[i] === d)) continue;
          const spots = cells.filter(i => cand[i] & (1 << d));
          if (spots.length === 1) return { i: spots[0], d, tech: 'Hidden Single', type, unit: u, cells };
        }
      }
    }
    for (let i = 0; i < 81; i++) if (cand[i] && bitCount(cand[i]) === 1) return { i, d: digitsOf(cand[i])[0], tech: 'Naked Single' };
    return null;
  }
  function explain(g, solution) {
    const s = findSingle(g);
    if (s && solution[s.i] === s.d) {
      const proof = new Set(), area = new Set();
      if (s.tech === 'Hidden Single') {
        s.cells.forEach(i => area.add(i));
        for (const i of s.cells) {
          if (i === s.i) continue;
          if (g[i]) { proof.add(i); continue; }
          const blocker = PEERS[i].find(p => g[p] === s.d);
          if (blocker !== undefined) proof.add(blocker);
        }
        const where = unitName(s.type, s.unit);
        return {
          i: s.i, d: s.d, tech: 'Hidden Single', proof: [...proof], area: [...area],
          nudge: `Look at ${where}. One number has only one place it can go.`,
          nudgeArea: [...area],
          technique: `There's a Hidden Single in ${where}. The ${s.d} can only go in one cell: the highlighted ${s.d}s already rule out every other empty cell.`,
          steps: [`${cap(where)} still needs a ${s.d}.`, `Every other empty cell in ${where} shares a row, column or box with a ${s.d} (highlighted).`, `So the ${s.d} must go in row ${ROW(s.i) + 1}, column ${COL(s.i) + 1}.`],
          missing: null
        };
      }
      const seen = {}; const blockers = [];
      for (const p of PEERS[s.i]) if (g[p] && !seen[g[p]]) { seen[g[p]] = 1; blockers.push(p); }
      const r = ROW(s.i), c = COL(s.i);
      return {
        i: s.i, d: s.d, tech: 'Naked Single', proof: blockers, area: [...new Set([...UNITS.row[r], ...UNITS.col[c], ...UNITS.box[BOX(s.i)]])],
        nudge: `Look at row ${r + 1}. One cell there has only one possible number.`,
        nudgeArea: UNITS.row[r],
        technique: `There's a Naked Single at row ${r + 1}, column ${c + 1}. Its row, column and box already hold eight different digits, so only one number is left.`,
        steps: [`Row ${r + 1}, column ${c + 1} sees the digits ${digitsOf(ALL & ~(1 << s.d)).join(', ')} in its row, column and box.`, `That leaves only one candidate.`, `So the answer is ${s.d}.`],
        missing: s.d
      };
    }
    // Fallback: cell with fewest candidates (needs a technique beyond singles)
    let best = -1, bc = 10;
    for (let i = 0; i < 81; i++) if (!g[i]) { const c = bitCount(candidates(g, i)); if (c < bc) { bc = c; best = i; } }
    if (best < 0) return null;
    const cs = digitsOf(candidates(g, best)), r = ROW(best), c = COL(best);
    return {
      i: best, d: solution[best], tech: 'Candidate check', proof: [], area: [...UNITS.row[r], ...UNITS.col[c]],
      nudge: `Look at row ${r + 1}, column ${c + 1}. It has the fewest possibilities on the board.`,
      nudgeArea: [best],
      technique: `This cell can only be ${cs.join(' or ')}. The next step needs a technique beyond singles (pairs or a wing). Try pencilling the candidates in its box.`,
      steps: [`Possible numbers here: ${cs.join(', ')}.`, `Eliminating with pairs in this box leaves ${solution[best]}.`, `So the answer is ${solution[best]}.`],
      missing: null
    };
  }
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  return { ROW, COL, BOX, UNITS, PEERS, LEVELS, rng, hashStr, generate, countSolutions, solve, candidates, digitsOf, explain, findSingle };
})();
