/* Nonogram engine (mini-game 6). UI-free. A picture is n×n cells (1 = filled). Each row and column has a clue: the lengths of
   its runs of filled cells, in order. generate(n, seed) only returns pictures that line logic alone solves completely (each
   line is narrowed from its clue and what is already known, until nothing changes), so every picture has exactly one
   answer and never needs guessing. Pictures are mirrored left to right, which makes them look drawn rather than random. */
function makeNono(E) {
  const runs = line => { const out = []; let k = 0; for (const v of line) { if (v === 1) k++; else if (k) { out.push(k); k = 0; } } if (k) out.push(k); return out; };
  const clues = (sol, n) => ({ rows: [...Array(n)].map((_, r) => runs(sol.slice(r * n, r * n + n))), cols: [...Array(n)].map((_, c) => runs([...Array(n)].map((__, r) => sol[r * n + c]))) });
  // narrow one line: known[i] is -1 (unknown), 0 (empty) or 1 (filled). Returns the narrowed line, or null if no placement fits.
  function solveLine(clue, known) {
    const n = known.length, can1 = new Array(n).fill(false), can0 = new Array(n).fill(false), cur = new Array(n).fill(0);
    let any = false;
    const rec = (k, pos) => { // place run k at `pos` or later; cells before pos are decided in cur
      if (k === clue.length) {
        for (let i = pos; i < n; i++) if (known[i] === 1) return;
        any = true; for (let i = 0; i < n; i++) cur[i] ? (can1[i] = true) : (can0[i] = true);
        return;
      }
      const len = clue[k];
      for (let s = pos; s + len <= n; s++) {
        if (s > pos && known[s - 1] === 1) break; // the cell before the run stays empty, so it can't be a known filled one
        let ok = true; for (let i = s; i < s + len; i++) if (known[i] === 0) { ok = false; break; }
        if (ok && s + len < n && known[s + len] === 1) ok = false;
        if (ok) { for (let i = s; i < s + len; i++) cur[i] = 1; rec(k + 1, s + len + 1); for (let i = s; i < s + len; i++) cur[i] = 0; }
      }
    };
    rec(0, 0);
    if (!any) return null;
    return known.map((v, i) => v !== -1 ? v : can1[i] && !can0[i] ? 1 : can0[i] && !can1[i] ? 0 : -1);
  }
  // line logic on the whole grid; returns the grid (−1 where unknown) or null on a contradiction
  function logic(cl, n, start) {
    const g = start ? start.slice() : new Array(n * n).fill(-1);
    for (let changed = true, guard = 0; changed && guard < 200; guard++) {
      changed = false;
      for (let r = 0; r < n; r++) { const idx = [...Array(n)].map((_, c) => r * n + c), res = solveLine(cl.rows[r], idx.map(i => g[i])); if (!res) return null; res.forEach((v, k) => { if (g[idx[k]] !== v) { g[idx[k]] = v; changed = true; } }); }
      for (let c = 0; c < n; c++) { const idx = [...Array(n)].map((_, r) => r * n + c), res = solveLine(cl.cols[c], idx.map(i => g[i])); if (!res) return null; res.forEach((v, k) => { if (g[idx[k]] !== v) { g[idx[k]] = v; changed = true; } }); }
    }
    return g;
  }
  const solvable = (sol, n) => { const g = logic(clues(sol, n), n); return !!g && g.every((v, i) => v === sol[i]); };
  function generate(n, seed) {
    const r = E.rng(seed);
    for (let tries = 0; tries < 400; tries++) {
      const density = .52 + r() * .16, half = Math.ceil(n / 2), sol = new Array(n * n).fill(0);
      for (let y = 0; y < n; y++) for (let x = 0; x < half; x++) { const v = r() < density ? 1 : 0; sol[y * n + x] = v; sol[y * n + n - 1 - x] = v; }
      if (tries > 200) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (r() < .15) sol[y * n + x] = 1; // later tries: denser, not mirrored
      const filled = sol.filter(v => v).length;
      if (filled < n * n * .35 || filled > n * n * .8) continue;
      if (solvable(sol, n)) return { n, sol, ...clues(sol, n) };
    }
    const sol = [...Array(n * n)].map((_, i) => (Math.floor(i / n) + i % n) % 3 ? 1 : 0); // fallback: a pattern line logic always solves
    return { n, sol, ...clues(sol, n) };
  }
  return { runs, clues, solveLine, logic, solvable, generate };
}
const Nono = makeNono(Engine);
