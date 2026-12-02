/* Mini Sudoku engine (4×4 and 6×6) for Sudoku Rush: generator with exactly one solution, solvable by singles. */
/* UI-free. A puzzle is { n, bw, bh, puzzle, solution } with boxes bw wide and bh tall (4×4: 2×2, 6×6: 3 wide × 2 tall).
   Every puzzle has exactly one solution and can be solved with singles alone, so Rush stays fast and fair. */
function makeMini(E) {
  const SHAPES = { 4: [2, 2], 6: [3, 2] };
  function geometry(n) {
    const [bw, bh] = SHAPES[n], units = [];
    for (let r = 0; r < n; r++) units.push([...Array(n).keys()].map(c => r * n + c));
    for (let c = 0; c < n; c++) units.push([...Array(n).keys()].map(r => r * n + c));
    for (let br = 0; br < n / bh; br++) for (let bc = 0; bc < n / bw; bc++) { const u = []; for (let r = 0; r < bh; r++) for (let c = 0; c < bw; c++) u.push((br * bh + r) * n + bc * bw + c); units.push(u); }
    const peers = [...Array(n * n).keys()].map(i => [...new Set(units.filter(u => u.includes(i)).flat())].filter(j => j !== i));
    return { n, bw, bh, units, peers, box: i => ((Math.floor(i / n / bh) * (n / bw)) + Math.floor((i % n) / bw)) };
  }
  const GEO = { 4: geometry(4), 6: geometry(6) };
  const cand = (geo, g, i) => { let m = 0; for (let d = 1; d <= geo.n; d++) m |= 1 << d; for (const p of geo.peers[i]) if (g[p]) m &= ~(1 << g[p]); return m; };
  function full(geo, r) {
    const g = new Array(geo.n * geo.n).fill(0);
    const go = i => { if (i === g.length) return true; const ds = E.util.shuffle([...Array(geo.n)].map((_, k) => k + 1), r); for (const d of ds) if (cand(geo, g, i) & (1 << d)) { g[i] = d; if (go(i + 1)) return true; } g[i] = 0; return false; };
    go(0); return g;
  }
  function count(geo, g0, limit = 2) {
    const g = g0.slice(); let n = 0;
    const go = () => { if (n >= limit) return; let best = -1, bm = 0, bc = 99; for (let i = 0; i < g.length; i++) if (!g[i]) { const m = cand(geo, g, i), c = E.util.bitCount(m); if (c < bc) { bc = c; best = i; bm = m; } } if (best < 0) { n++; return; } for (let d = 1; d <= geo.n; d++) if (bm & (1 << d)) { g[best] = d; go(); g[best] = 0; if (n >= limit) return; } };
    go(); return n;
  }
  function singlesSolve(geo, g0) {
    const g = g0.slice();
    for (let moved = true; moved;) {
      moved = false;
      for (let i = 0; i < g.length; i++) if (!g[i]) { const m = cand(geo, g, i); if (E.util.bitCount(m) === 1) { g[i] = E.digitsOf(m)[0]; moved = true; } }
      for (const u of geo.units) for (let d = 1; d <= geo.n; d++) { if (u.some(i => g[i] === d)) continue; const sp = u.filter(i => !g[i] && cand(geo, g, i) & (1 << d)); if (sp.length === 1) { g[sp[0]] = d; moved = true; } }
    }
    return g.every(v => v);
  }
  // remove numbers while the puzzle keeps one solution and stays solvable by singles, down to `keep` givens
  function generate(n, seed, keep) {
    const geo = GEO[n], r = E.rng(seed), solution = full(geo, r), puzzle = solution.slice();
    let filled = puzzle.length;
    for (const i of E.util.shuffle([...Array(puzzle.length).keys()], r)) {
      if (filled <= keep) break;
      const k = puzzle[i]; puzzle[i] = 0;
      if (count(geo, puzzle) !== 1 || !singlesSolve(geo, puzzle)) puzzle[i] = k; else filled--;
    }
    return { n, bw: geo.bw, bh: geo.bh, puzzle, solution, seed };
  }
  return { GEO, generate, count, singlesSolve, cand };
}
const Mini = makeMini(Engine);
