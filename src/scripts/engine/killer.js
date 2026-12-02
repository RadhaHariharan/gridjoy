/* Killer Sudoku engine: cages over a full grid, cage-aware logical grading and hints (cage combinations, Rule of 45). */
/* makeKiller(E) has no outside dependencies besides the Sudoku engine it is given, so the puzzle worker can run it too.
   A Killer puzzle is { puzzle, solution, cages: [{ cells, sum }], cageOf: [81] }. Every puzzle is solved by logic alone
   (cage combinations, Rule of 45, then all classic techniques), which also proves it has exactly one solution. */
function makeKiller(E) {
  const { ROW, COL, BOX, UNITS, LEVELS, digitsOf } = E, U = E.util;
  // COMBOS[k][s]: bitmasks of k different digits (1–9) that add up to s
  const COMBOS = [...Array(10)].map(() => []);
  for (let m = 2; m < 1024; m += 2) { const ds = digitsOf(m), s = ds.reduce((a, b) => a + b, 0); (COMBOS[ds.length][s] || (COMBOS[ds.length][s] = [])).push(m); }
  const combosFor = (k, s) => (COMBOS[k] && COMBOS[k][s]) || [];
  // Killer's own ladder. grade: [lowest, highest] hardest step (same scale as Engine.grade); givens: on Beginner and Easy
  // top up to this many starting numbers; on harder levels use as few as possible (best of several layouts in `ms`).
  const SPEC = [
    { min: 2, max: 3, grade: [0, 0], givens: 22, ms: 300, desc: 'Small cages and plenty of starting numbers' },
    { min: 2, max: 3, grade: [0, 0], givens: 12, ms: 300, desc: 'Small cages, fewer starting numbers' },
    { min: 2, max: 4, grade: [1, 1], givens: 0, ms: 900, desc: 'Rule of 45 and pairs, almost no starting numbers' },
    { min: 2, max: 4, grade: [2, 2], givens: 0, ms: 1200, desc: 'Triples and box-line logic inside cages' },
    { min: 2, max: 5, grade: [2, 3], givens: 0, ms: 1500, desc: 'Large cages, very few starting numbers' },
    { min: 2, max: 6, grade: [2, 4], givens: 0, ms: 1500, desc: 'The biggest cages and the fewest numbers' }  // Master: the biggest cages and the fewest starting numbers
  ];
  const nbrs = i => [i - 9, i + 9, COL(i) ? i - 1 : -1, COL(i) < 8 ? i + 1 : -1].filter(j => j >= 0 && j < 81);

  function makeCages(sol, r, spec) {
    const cageOf = new Array(81).fill(-1), cages = [];
    for (const start of U.shuffle([...Array(81).keys()], r)) {
      if (cageOf[start] >= 0) continue;
      const size = spec.min + ((r() * (spec.max - spec.min + 1)) | 0), cells = [start];
      let used = 1 << sol[start]; cageOf[start] = cages.length;
      while (cells.length < size) {
        const opts = [];
        for (const c of cells) for (const n of nbrs(c)) if (cageOf[n] < 0 && !(used & (1 << sol[n])) && !opts.includes(n)) opts.push(n);
        if (!opts.length) break;
        const n = opts[(r() * opts.length) | 0]; cells.push(n); cageOf[n] = cages.length; used |= 1 << sol[n];
      }
      cages.push({ cells, sum: 0 });
    }
    // a one-cell cage is just a given: merge it into a neighbouring cage when the digit isn't there yet
    cages.forEach((c, ci) => {
      if (c.cells.length !== 1) return;
      const i = c.cells[0];
      for (const n of nbrs(i)) { const t = cages[cageOf[n]]; if (t !== c && t.cells.length < spec.max + 1 && !t.cells.some(x => sol[x] === sol[i])) { t.cells.push(i); c.cells = []; cageOf[i] = cageOf[n]; break; } }
    });
    const out = cages.filter(c => c.cells.length).map(c => ({ cells: c.cells.sort((a, b) => a - b), sum: c.cells.reduce((a, x) => a + sol[x], 0) }));
    const of = new Array(81).fill(-1); out.forEach((c, k) => c.cells.forEach(i => { of[i] = k; }));
    return { cages: out, cageOf: of };
  }

  // can the digits of mask m be given one per cell, each from that cell's candidates?
  function assignable(m, cells, cand) {
    const ds = digitsOf(m), usedCell = new Array(cells.length).fill(false);
    const go = k => { if (k === ds.length) return true; const b = 1 << ds[k]; for (let j = 0; j < cells.length; j++) if (!usedCell[j] && cand[cells[j]] & b) { usedCell[j] = true; if (go(k + 1)) return true; usedCell[j] = false; } return false; };
    return go(0);
  }
  const comboText = (ms) => ms.slice(0, 3).map(m => digitsOf(m).join(' + ')).join(' or ') + (ms.length > 3 ? ` (or ${ms.length - 3} more)` : '');
  const cageName = cg => `the ${cg.cells.length}-cell cage of ${cg.sum}`;

  // finders for Engine.explain / Engine.grade: (cand, g) → elimination steps
  function finders(K) {
    const cageCombo = (cand, g) => {
      const out = [];
      for (const cg of K.cages) {
        const open = cg.cells.filter(i => !g[i]); if (!open.length) continue;
        const placed = cg.cells.filter(i => g[i]), usedM = placed.reduce((a, i) => a | (1 << g[i]), 0), rem = cg.sum - placed.reduce((a, i) => a + g[i], 0);
        const valid = combosFor(open.length, rem).filter(m => !(m & usedM) && assignable(m, open, cand));
        const allowed = valid.reduce((a, m) => a | m, 0);
        const removes = open.filter(i => cand[i] & ~allowed).map(i => [i, cand[i] & ~allowed]);
        // a digit used by every possible combination must be in the cage: rule it out of cells that see all its empty cells
        const must = valid.length ? valid.reduce((a, m) => a & m, 1022) : 0;
        if (!removes.length && must) for (const d of digitsOf(must)) {
          const bit = 1 << d, unit = U.ALL_UNITS.find(un => open.every(i => un.cells.includes(i)));
          if (!unit) continue;
          const rm = unit.cells.filter(i => !cg.cells.includes(i) && !g[i] && cand[i] & bit).map(i => [i, bit]);
          if (!rm.length) continue;
          const where = U.unitName(unit.type, unit.u);
          out.push({ tech: 'Cage combination', removes: rm, pattern: cg.cells.slice(), area: [...new Set([...unit.cells, ...cg.cells])],
            nudge: `Look at ${cageName(cg)} and ${where}.`,
            text: `${U.cap(cageName(cg))} can only be ${comboText(valid)}. Every one of those uses a ${d}, so the ${d} for ${where} is inside this cage, and no other cell in ${where} can be ${d}.` });
          break;
        }
        if (!removes.length || !valid.length) continue;
        const gone = digitsOf(removes.reduce((a, [, m]) => a | m, 0)), where = U.cellsText(removes.map(x => x[0]));
        out.push({
          tech: 'Cage combination', removes, pattern: cg.cells.slice(), area: cg.cells.slice(),
          nudge: `Look at ${cageName(cg)}. Only a few sets of numbers add up to it.`,
          text: `${U.cap(cageName(cg))}${placed.length ? `, with ${U.listAnd(placed.map(i => g[i]))} already in it, needs ${rem} from its ${open.length} empty cell${open.length > 1 ? 's' : ''}, and` : ''} can only be ${comboText(valid)} (no repeats inside a cage). That rules out ${U.listAnd(gone, 'and')} in ${where}.`
        });
      }
      return out;
    };
    const rule45 = (cand, g) => {
      const out = [];
      for (const { type, u, cells } of U.ALL_UNITS) {
        const where = U.unitName(type, u), kind = type === 'col' ? 'column' : type;
        const inside = K.cages.filter(cg => cg.cells.every(i => cells.includes(i))), covered = new Set(inside.flatMap(c => c.cells));
        const innies = cells.filter(i => !covered.has(i));
        if (innies.length === 1 && !g[innies[0]]) {
          const i = innies[0], S = inside.reduce((a, c) => a + c.sum, 0), v = 45 - S;
          if (v >= 1 && v <= 9 && cand[i] & ~(1 << v)) out.push({
            tech: 'Rule of 45', removes: [[i, cand[i] & ~(1 << v)]], pattern: [...covered], area: cells.slice(),
            nudge: `Add up the cages that sit fully inside ${where}.`,
            text: `Every ${kind} adds up to 45. In ${where}, the cages that sit fully inside it add up to ${S} (highlighted), so the one cell left, ${U.cellName(i)}, must be 45 − ${S} = ${v}.`
          });
        }
        // two cells left over: they add up to a known total, so only some pairs of different digits fit
        if (innies.length === 2 && innies.some(i => !g[i])) {
          const S = inside.reduce((a, c) => a + c.sum, 0), tot = 45 - S, open = innies.filter(i => !g[i]), placedSum = innies.filter(i => g[i]).reduce((a, i) => a + g[i], 0);
          const usedM = innies.filter(i => g[i]).reduce((a, i) => a | (1 << g[i]), 0), valid = combosFor(open.length, tot - placedSum).filter(m => !(m & usedM) && assignable(m, open, cand));
          const allowed = valid.reduce((a, m) => a | m, 0), removes = valid.length ? open.filter(i => cand[i] & ~allowed).map(i => [i, cand[i] & ~allowed]) : [];
          if (removes.length) out.push({
            tech: 'Rule of 45', removes, pattern: [...covered], area: cells.slice(),
            nudge: `Add up the cages that sit fully inside ${where}.`,
            text: `Every ${kind} adds up to 45. In ${where}, the cages fully inside it add up to ${S} (highlighted), so the two cells left, ${U.cellsText(innies)}, add up to ${tot}. That only fits ${comboText(valid)}, which rules out ${U.listAnd(digitsOf(removes.reduce((a, [, m]) => a | m, 0)))} there.`
          });
        }
        const touching = K.cages.filter(cg => cg.cells.some(i => cells.includes(i))), outside = touching.flatMap(cg => cg.cells.filter(i => !cells.includes(i)));
        if (outside.length === 1 && !g[outside[0]]) {
          const i = outside[0], T = touching.reduce((a, c) => a + c.sum, 0), v = T - 45;
          if (v >= 1 && v <= 9 && cand[i] & ~(1 << v)) out.push({
            tech: 'Rule of 45', removes: [[i, cand[i] & ~(1 << v)]], pattern: touching.flatMap(c => c.cells), area: cells.slice(),
            nudge: `Add up the cages that touch ${where}.`,
            text: `Every ${kind} adds up to 45. The cages that touch ${where} add up to ${T}, and only ${U.cellName(i)} sticks out of it, so that cell must be ${T} − 45 = ${v}.`
          });
        }
      }
      return out;
    };
    return { finders: [{ f: cageCombo, grade: 0 }, { f: rule45, grade: 1 }] };
  }
  const grade = K => E.grade(K.puzzle, finders(K));
  const explain = (g, solution, notes, K) => E.explain(g, solution, notes, finders(K));

  // A puzzle whose hardest step fits the level. When logic gets stuck, a starting number goes in the cell it is least sure
  // about (most candidates), which removes the most doubt. Several cage layouts are tried within SPEC.ms and the one with
  // the fewest starting numbers wins. Deterministic for a seed (the time budget only decides how many layouts are tried,
  // so dailies and duels pass `fixed: true` to use a fixed number of tries instead).
  function generate(levelIdx, seed, opts = {}) {
    const r = E.rng(seed), spec = SPEC[levelIdx], [lo, hi] = spec.grade, t0 = Date.now();
    let best = null;
    for (let attempt = 0; attempt < 60; attempt++) {
      if (best && (opts.fixed ? attempt >= 6 : Date.now() - t0 > spec.ms)) break;
      const solution = U.fullGrid(r), { cages, cageOf } = makeCages(solution, r, spec);
      const K = { puzzle: new Array(81).fill(0), solution, cages, cageOf };
      let res = grade(K);
      for (let guard = 0; guard < 81 && res.grade > hi; guard++) {
        const st = res.stuck; let pick = -1, most = 0; // solved but too hard: no stuck state, so any empty cell
        for (let i = 0; i < 81; i++) if (!(st ? st.g[i] : K.puzzle[i])) { const n = st ? U.bitCount(st.cand[i]) : 1 + r(); if (n > most || (n === most && r() < .5)) { most = n; pick = i; } }
        if (pick < 0) break;
        K.puzzle[pick] = solution[pick]; res = grade(K);
      }
      if (res.grade < lo || res.grade > hi) continue;
      const n = K.puzzle.filter(v => v).length;
      if (!best || n < best.n) best = { K, n, grade: res.grade };
      if (!opts.fixed && n <= spec.givens) break;
    }
    if (!best) return generate(levelIdx, E.hashStr(seed + ':again'), opts);
    const K = best.K, order = U.shuffle([...Array(81).keys()], r);
    let n = best.n; // Beginner and Easy: extra starting numbers, as long as the level's grade holds
    for (const i of order) { if (n >= spec.givens) break; if (K.puzzle[i]) continue; K.puzzle[i] = K.solution[i]; const g2 = grade(K).grade; if (g2 >= lo && g2 <= hi) n++; else K.puzzle[i] = 0; }
    return { ...K, seed, level: levelIdx, grade: grade(K).grade, variant: 'killer' };
  }
  return { SPEC, COMBOS, combosFor, makeCages, finders, grade, explain, generate };
}
const Killer = makeKiller(Engine);
