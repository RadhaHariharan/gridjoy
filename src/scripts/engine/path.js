/* Number Path engine (mini-game 7). UI-free. One line visits every cell of an n×n grid once, stepping up, down, left or right,
   numbered 1…n². Some numbers are shown (always 1 and n²). generate(n, share, seed) makes a random line, shows about `share`
   of its numbers, adds more where a second answer exists, then hides any number that isn't needed, never below `share`.
   So every puzzle has exactly one answer. count() is the solver: it walks 1→2→3… and prunes by distance to the next
   shown number and by parity (each step changes the colour of a chessboard square). */
function makePath(E) {
  const nbrs = n => [...Array(n * n)].map((_, i) => { const r = Math.floor(i / n), c = i % n, out = []; if (r) out.push(i - n); if (r < n - 1) out.push(i + n); if (c) out.push(i - 1); if (c < n - 1) out.push(i + 1); return out; });
  const dist = (n, a, b) => Math.abs(Math.floor(a / n) - Math.floor(b / n)) + Math.abs(a % n - b % n);
  // a random line through every cell (backtracking, fewest onward moves first, ties at random)
  function line(n, r) {
    const N = n * n, nb = nbrs(n), seen = new Uint8Array(N), out = [];
    const go = (i, budget) => {
      out.push(i); seen[i] = 1;
      if (out.length === N) return true;
      const opts = nb[i].filter(j => !seen[j]).map(j => [j, nb[j].filter(k => !seen[k]).length + r()]).sort((a, b) => a[1] - b[1]);
      for (const [j] of opts) { if (budget.n-- <= 0) break; if (go(j, budget)) return true; }
      out.pop(); seen[i] = 0; return false;
    };
    for (let t = 0; t < 50; t++) { out.length = 0; seen.fill(0); if (go((r() * N) | 0, { n: 20000 })) return out.slice(); }
    return [...Array(N)].map((_, k) => { const row = Math.floor(k / n), c = k % n; return row * n + (row % 2 ? n - 1 - c : c); }); // a snake, always valid
  }
  // count answers for shown numbers (clue[cell] = number or 0), up to `limit`; also returns the first answer found
  function count(n, clue, limit = 2, nodes = 300000) {
    const N = n * n, nb = nbrs(n), pos = new Array(N + 1).fill(-1);
    clue.forEach((v, i) => { if (v) pos[v] = i; });
    const nextShown = new Array(N + 2).fill(-1); for (let k = N; k >= 1; k--) nextShown[k] = pos[k] >= 0 ? k : nextShown[k + 1];
    const seen = new Uint8Array(N), at = [], answers = []; let found = 0, budget = nodes;
    const ok = (i, k) => { const t = nextShown[k + 1]; if (t < 0) return true; const d = dist(n, i, pos[t]), gap = t - k; return d <= gap && (gap - d) % 2 === 0; };
    const go = (i, k) => {
      if (--budget < 0 || found >= limit) return;
      at.push(i); seen[i] = 1;
      if (k === N) { found++; answers.push(at.slice()); }
      else if (pos[k + 1] >= 0) { const j = pos[k + 1]; if (!seen[j] && nb[i].includes(j)) go(j, k + 1); }
      else for (const j of nb[i]) if (!seen[j] && !clue[j] && ok(j, k + 1)) go(j, k + 1);
      at.pop(); seen[i] = 0;
    };
    if (pos[1] >= 0) go(pos[1], 1);
    return { found, first: answers[0] || null, answers, complete: budget >= 0 };
  }
  function generate(n, share, seed) {
    const r = E.rng(seed), N = n * n, sol = line(n, r), clue = new Array(N).fill(0);
    const show = k => { clue[sol[k - 1]] = k; };
    show(1); show(N);
    const want = Math.max(2, Math.round(N * share)), order = E.util.shuffle([...Array(N - 2)].map((_, k) => k + 2), r);
    for (const k of order) { if (clue.filter(v => v).length >= want) break; show(k); }
    for (let guard = 0; guard < N; guard++) { // add a number where a second answer differs from ours
      const c = count(n, clue);
      if (c.found === 1 && c.complete) break;
      const other = c.answers.find(a => a.some((cell, idx) => cell !== sol[idx]));
      const k = other ? sol.findIndex((cell, idx) => other[idx] !== cell) + 1 : order.find(v => !clue[sol[v - 1]]);
      if (!k) break; show(k);
    }
    for (const k of order) { // hide numbers that aren't needed, keeping at least `want`
      if (clue.filter(v => v).length <= want || !clue[sol[k - 1]]) continue;
      clue[sol[k - 1]] = 0; const c = count(n, clue);
      if (!(c.found === 1 && c.complete)) show(k);
    }
    return { n, sol, clue };
  }
  return { nbrs, line, count, generate };
}
const Path = makePath(Engine);
