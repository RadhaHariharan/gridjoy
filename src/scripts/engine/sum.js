/* Hidden Sum engine (mini-game 9). UI-free. An n×n grid of numbers 1–9 can be split into connected groups (cells touching
   up, down, left or right) that each add up to the target. generate(n, target, seed) grows random groups of 2–5 cells and
   gives each group numbers that add up to the target, so at least one split always exists.
   split(n, target, vals, taken) finds a split of the cells not yet taken (or null if there is none): the game uses it to
   refuse a group that would leave cells that can't be split, and for the hint "Reveal one group". Any split counts. */
function makeSum(E) {
  const nbrs = n => [...Array(n * n)].map((_, i) => { const r = Math.floor(i / n), c = i % n, out = []; if (r) out.push(i - n); if (r < n - 1) out.push(i + n); if (c) out.push(i - 1); if (c < n - 1) out.push(i + 1); return out; });
  // random numbers 1–9 adding up to `target` over k cells (k must allow it)
  function parts(k, target, r) {
    const out = new Array(k).fill(1); let left = target - k;
    while (left > 0) { const room = out.map((v, i) => v < 9 ? i : -1).filter(i => i >= 0), i = room[(r() * room.length) | 0]; const add = Math.min(left, 9 - out[i], 1 + ((r() * 4) | 0)); out[i] += add; left -= add; }
    return E.util.shuffle(out, r);
  }
  function generate(n, target, seed) {
    const r = E.rng(seed), N = n * n, nb = nbrs(n), minK = Math.max(2, Math.ceil(target / 9)), maxK = Math.min(5, target);
    for (let t = 0; t < 200; t++) {
      const group = new Array(N).fill(-1), groups = [];
      let ok = true;
      for (let i = 0; i < N && ok; i++) {
        if (group[i] >= 0) continue;
        const want = minK + ((r() * (maxK - minK + 1)) | 0), g = [i]; group[i] = groups.length;
        while (g.length < want) {
          const front = [...new Set(g.flatMap(c => nb[c]).filter(c => group[c] < 0))];
          if (!front.length) break;
          const c = front[(r() * front.length) | 0]; group[c] = groups.length; g.push(c);
        }
        if (g.length < minK) { // too small: join a neighbouring group if that stays at most maxK
          const near = [...new Set(g.flatMap(c => nb[c]).map(c => group[c]).filter(k => k >= 0 && k !== groups.length && groups[k].length + g.length <= maxK))];
          if (!near.length) { ok = false; break; }
          const k = near[(r() * near.length) | 0]; g.forEach(c => { group[c] = k; groups[k].push(c); });
          continue;
        }
        groups.push(g);
      }
      if (!ok) continue;
      const vals = new Array(N).fill(0);
      groups.forEach(g => parts(g.length, target, r).forEach((v, k) => { vals[g[k]] = v; }));
      return { n, target, vals, group, groups: groups.length };
    }
    // fallback: pairs along a snake (n is even in every config, so n² is even)
    const order = [...Array(N)].map((_, k) => { const row = Math.floor(k / n), c = k % n; return row * n + (row % 2 ? n - 1 - c : c); });
    const vals = new Array(N).fill(0), group = new Array(N).fill(-1);
    for (let k = 0; k + 1 < N; k += 2) { const [a, b] = parts(2, Math.min(target, 18), r); vals[order[k]] = a; vals[order[k + 1]] = b; group[order[k]] = group[order[k + 1]] = k / 2; }
    return { n, target: Math.min(target, 18), vals, group, groups: N / 2 };
  }
  // a split of the free cells into connected groups that add up to `target`, as a list of cell lists; null if none
  function split(n, target, vals, taken, nodes = 200000) {
    const N = n * n, nb = nbrs(n), used = Uint8Array.from(taken), out = []; let budget = nodes;
    const go = () => {
      let first = -1; for (let i = 0; i < N; i++) if (!used[i]) { first = i; break; }
      if (first < 0) return true;
      // every connected group that holds `first` and adds up to target (cells after `first` only, so each group is found once)
      const seen = new Set(), stack = [[[first], vals[first]]];
      while (stack.length) {
        if (--budget < 0) return false;
        const [g, s] = stack.pop();
        if (s === target) {
          const key = g.slice().sort((a, b) => a - b).join(','); if (seen.has(key)) continue; seen.add(key);
          g.forEach(c => { used[c] = 1; }); out.push(g);
          if (go()) return true;
          out.pop(); g.forEach(c => { used[c] = 0; });
          continue;
        }
        for (const c of g) for (const d of nb[c]) {
          if (used[d] || d < first || g.includes(d) || s + vals[d] > target) continue;
          const ng = [...g, d], key = ng.slice().sort((a, b) => a - b).join(',');
          if (seen.has('p' + key)) continue; seen.add('p' + key);
          stack.push([ng, s + vals[d]]);
        }
      }
      return false;
    };
    return go() ? out : null;
  }
  const connected = (n, cells) => { if (!cells.length) return false; const set = new Set(cells), nb = nbrs(n), seen = new Set([cells[0]]), q = [cells[0]]; while (q.length) { const i = q.pop(); for (const j of nb[i]) if (set.has(j) && !seen.has(j)) { seen.add(j); q.push(j); } } return seen.size === set.size; };
  return { nbrs, parts, generate, split, connected };
}
const Sum = makeSum(Engine);
