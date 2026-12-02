/* Kakuro engine (mini-game 8). UI-free. The board is (n+1)×(n+1): row 0 and column 0 hold only clues, the n×n area below
   and to the right holds white cells and a few black ones (placed symmetrically). Every white cell is in an across run and a
   down run of at least 2 cells; a run's clue is the sum of its digits, 1–9, with no digit twice in a run.
   generate(n, seed) makes a pattern, fills it at random, and counts answers with solve(); while a second answer exists it
   shows ("gives") one cell where that answer differs, so every puzzle has exactly one answer.
   Board: cells[i] = { w: true } for a white cell, or { a: sum or 0, d: sum or 0 } for a black/clue cell (a = across run to its
   right, d = down run below). sol[i] = the digit of a white cell. given[i] = 1 for a cell shown from the start. */
function makeKakuro(E) {
  const SUBS = []; // SUBS[len][sum] = digit masks (bit d = digit d) of every set of `len` different digits adding up to `sum`
  for (let L = 0; L <= 9; L++) SUBS.push([...Array(46)].map(() => []));
  for (let m = 0; m < 512; m++) { let L = 0, s = 0; for (let d = 1; d <= 9; d++) if (m >> (d - 1) & 1) { L++; s += d; } SUBS[L][s].push(m << 1); }
  const bits = m => { let c = 0; while (m) { m &= m - 1; c++; } return c; };
  // the runs of a board: [{ cells, sum, clue (index of the clue cell), dir: 'a' | 'd' }]
  function runs(N, cells) {
    const out = [];
    for (let i = 0; i < N * N; i++) {
      if (cells[i].w) continue;
      const r = Math.floor(i / N), c = i % N;
      for (const [dir, dr, dc] of [['a', 0, 1], ['d', 1, 0]]) {
        const run = []; let rr = r + dr, cc = c + dc;
        while (rr < N && cc < N && cells[rr * N + cc].w) { run.push(rr * N + cc); rr += dr; cc += dc; }
        if (run.length) out.push({ cells: run, sum: cells[i][dir] || 0, clue: i, dir });
      }
    }
    return out;
  }
  // a symmetric pattern for an n×n play area: every white cell in an across and a down run of 2 or more, whites connected
  function pattern(n, r) {
    const N = n + 1;
    for (let t = 0; t < 400; t++) {
      const black = new Uint8Array(N * N);
      for (let k = 0; k < N; k++) { black[k] = 1; black[k * N] = 1; }
      const want = Math.round(n * n * (n <= 4 ? .1 : .18));
      let placed = 0, guard = 0;
      while (placed < want && guard++ < 100) {
        const rr = 1 + ((r() * n) | 0), cc = 1 + ((r() * n) | 0), r2 = n + 1 - rr, c2 = n + 1 - cc;
        if (black[rr * N + cc]) continue;
        black[rr * N + cc] = 1; black[r2 * N + c2] = 1; placed += rr === r2 && cc === c2 ? 1 : 2;
      }
      if (patternOk(N, black)) return black;
    }
    // fallback: no interior blacks (always valid: every run is the whole row or column)
    const black = new Uint8Array(N * N); for (let k = 0; k < N; k++) { black[k] = 1; black[k * N] = 1; }
    return black;
  }
  function patternOk(N, black) {
    const white = [];
    for (let i = 0; i < N * N; i++) if (!black[i]) white.push(i);
    if (!white.length) return false;
    for (const i of white) {
      const r = Math.floor(i / N), c = i % N;
      const len = (dr, dc) => { let a = 0, rr = r - dr, cc = c - dc; while (rr >= 0 && cc >= 0 && !black[rr * N + cc]) { a++; rr -= dr; cc -= dc; } rr = r + dr; cc = c + dc; while (rr < N && cc < N && !black[rr * N + cc]) { a++; rr += dr; cc += dc; } return a + 1; };
      const h = len(0, 1), v = len(1, 0);
      if (h < 2 || v < 2 || h > 9 || v > 9) return false;
    }
    const seen = new Set([white[0]]), q = [white[0]];
    while (q.length) { const i = q.pop(), r = Math.floor(i / N), c = i % N; for (const j of [r > 0 && i - N, r < N - 1 && i + N, c > 0 && i - 1, c < N - 1 && i + 1]) if (j !== false && !black[j] && !seen.has(j)) { seen.add(j); q.push(j); } }
    return seen.size === white.length;
  }
  // fill white cells with digits, no digit twice in a run (random backtracking)
  function fill(N, cells, r) {
    const rs = runs(N, cells), of = {}; rs.forEach((run, k) => run.cells.forEach(i => (of[i] = of[i] || []).push(k)));
    const order = Object.keys(of).map(Number), used = new Array(rs.length).fill(0), val = {};
    let budget = 50000;
    const go = p => {
      if (p === order.length) return true;
      if (--budget < 0) return false;
      const i = order[p], [a, b] = of[i], free = ~(used[a] | used[b]);
      for (const d of E.util.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], r)) {
        if (!(free >> d & 1)) continue;
        used[a] |= 1 << d; used[b] |= 1 << d; val[i] = d;
        if (go(p + 1)) return true;
        used[a] &= ~(1 << d); used[b] &= ~(1 << d);
      }
      return false;
    };
    return go(0) ? val : null;
  }
  // count answers (up to `limit`); fixed[i] = digit already known. Picks the cell with the fewest choices each step.
  function solve(N, cells, fixed = {}, limit = 2, nodes = 200000) {
    const rs = runs(N, cells), of = {};
    rs.forEach((run, k) => run.cells.forEach(i => (of[i] = of[i] || []).push(k)));
    const whites = Object.keys(of).map(Number), val = {}, used = new Array(rs.length).fill(0), rem = rs.map(x => x.sum), left = rs.map(x => x.cells.length);
    const answers = []; let budget = nodes;
    const allowed = k => { let m = 0; for (const s of SUBS[left[k]][rem[k]] || []) if (!(s & used[k])) m |= s; return m; };
    const put = (i, d) => { val[i] = d; for (const k of of[i]) { used[k] |= 1 << d; rem[k] -= d; left[k]--; } };
    const take = (i, d) => { delete val[i]; for (const k of of[i]) { used[k] &= ~(1 << d); rem[k] += d; left[k]++; } };
    for (const i of whites) if (fixed[i]) { const d = fixed[i]; if (of[i].some(k => used[k] >> d & 1)) return { found: 0, answers, complete: true }; put(i, d); }
    if (rs.some((x, k) => rem[k] < 0)) return { found: 0, answers, complete: true };
    const go = () => {
      if (answers.length >= limit || --budget < 0) return;
      let best = -1, bm = 0, bc = 10;
      for (const i of whites) { if (val[i]) continue; const [a, b] = of[i], m = allowed(a) & allowed(b), c = bits(m); if (c < bc) { best = i; bm = m; bc = c; if (!c) return; } }
      if (best < 0) { answers.push({ ...val }); return; }
      for (let d = 1; d <= 9; d++) if (bm >> d & 1) { put(best, d); go(); take(best, d); if (answers.length >= limit) return; }
    };
    go();
    return { found: answers.length, answers, complete: budget >= 0 };
  }
  function build(N, black, val) {
    const cells = Array.from(black, b => b ? { a: 0, d: 0 } : { w: true });
    for (const run of runs(N, cells)) cells[run.clue][run.dir] = run.cells.reduce((s, i) => s + val[i], 0);
    return cells;
  }
  function generate(n, seed) {
    const r = E.rng(seed), N = n + 1;
    let best = null;
    for (let t = 0; t < 4; t++) {
      const black = pattern(n, r), val = fill(N, Array.from(black, b => b ? { a: 0, d: 0 } : { w: true }), r);
      if (!val) continue;
      const cells = build(N, black, val), given = new Array(N * N).fill(0), fixed = {};
      for (let guard = 0; guard < n * n; guard++) {
        const s = solve(N, cells, fixed, 2, 40000); // an unfinished count is treated as "not unique": one more cell is shown
        if (s.found === 1 && s.complete) break;
        const other = s.answers.find(a => Object.keys(val).some(i => a[i] !== val[i]));
        const i = other ? +Object.keys(val).find(k => other[k] !== val[k]) : +E.util.shuffle(Object.keys(val).filter(k => !fixed[k]), r)[0];
        if (Number.isNaN(i)) break;
        fixed[i] = val[i]; given[i] = 1;
      }
      const g = given.reduce((s, v) => s + v, 0);
      if (!best || g < best.g) best = { g, cells, given, val };
      if (!g) break;
    }
    const sol = new Array(N * N).fill(0); Object.entries(best.val).forEach(([i, d]) => { sol[+i] = d; });
    return { n, N, cells: best.cells, sol, given: best.given };
  }
  return { runs, pattern, fill, solve, generate, SUBS };
}
const Kakuro = makeKakuro(Engine);
