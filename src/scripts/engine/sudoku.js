/* =========================================================
   GridJoy engine — puzzle generation, solving, hints
   ========================================================= */
// makeEngine has no outside dependencies, so game/puzzle-pool.js can also run it inside a background worker.
function makeEngine() {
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
  // `grade` = the hardest step a puzzle at this level needs (see grade()): 0 singles, 1 pairs, 2 triples and box-line, 3 X-Wing or Swordfish, 4 XY-Wing, coloring or chains.
  // `givens` is a guide only: puzzles are topped up toward it without changing their grade.
  const LEVELS = [
    { id: 'beginner', name: 'Beginner', givens: 44, par: 6, base: 5, mult: 1, xp: 20, tech: 'Naked and Hidden Singles', grade: 0 },
    { id: 'easy', name: 'Easy', givens: 38, par: 8, base: 10, mult: 1.5, xp: 30, tech: 'Singles, more searching', grade: 0 },
    { id: 'medium', name: 'Medium', givens: 33, par: 12, base: 15, mult: 2, xp: 40, tech: 'Pairs and Pointing Pairs', grade: 1 },
    { id: 'hard', name: 'Hard', givens: 29, par: 18, base: 25, mult: 3, xp: 60, tech: 'Triples and Box-Line Reduction', grade: 2 },
    { id: 'expert', name: 'Expert', givens: 26, par: 25, base: 40, mult: 4, xp: 80, tech: 'X-Wing and Swordfish', grade: 3 },
    { id: 'master', name: 'Master', givens: 24, par: 35, base: 60, mult: 5, xp: 100, tech: 'XY-Wing, chains and coloring', grade: 4 }
  ];

  // Every solving technique the app teaches. `lvl` = first difficulty (LEVELS index) that needs it.
  // `launch` = in the PRD's launch set (P0); the rest arrive with Technique Academy (P1).
  // `hint` = the hint engine (explain) can name it and highlight its proof.
  const TECHNIQUES = [
    { id: 'naked-single', name: 'Naked Single', lvl: 0, launch: true, hint: true, tip: 'If a cell has only one possible number left, that number is the answer.', spot: 'Pencil in the candidates. A cell with a single candidate is solved.' },
    { id: 'hidden-single', name: 'Hidden Single', lvl: 0, launch: true, hint: true, tip: 'If a number fits in only one cell of a row, column or box, it goes there.', spot: 'Pick a number and scan one row, column or box for every cell it could still go.' },
    { id: 'naked-pair', name: 'Naked Pair', lvl: 2, launch: true, hint: true, tip: 'If two cells in a row, column or box can only be the same two numbers, remove those numbers from the rest of it.', spot: 'Look for two cells showing the same two pencil marks.' },
    { id: 'pointing-pair', name: 'Pointing Pair', lvl: 2, launch: true, hint: true, tip: "When a number's spots in a box sit in one line, remove it from the rest of that line.", spot: "Inside a box, check whether a number's candidates all sit on one row or column." },
    { id: 'naked-triple', name: 'Naked Triple', lvl: 3, launch: true, hint: true, tip: 'If three cells in a row, column or box share only three numbers between them, remove those numbers from the rest of it.', spot: 'Find three cells whose pencil marks together use just three numbers.' },
    { id: 'box-line', name: 'Box-Line Reduction', lvl: 3, launch: true, hint: true, tip: "When a number's spots in a row or column all sit in one box, remove it from the rest of that box.", spot: 'Scan a row or column for a number that only fits inside one box.' },
    { id: 'hidden-pair', name: 'Hidden Pair', lvl: 2, launch: false, hint: true, tip: 'If two numbers fit in only the same two cells of a row, column or box, remove every other number from those two cells.', spot: 'Pick two numbers and check whether they share exactly the same two spots in a unit.' },
    { id: 'hidden-triple', name: 'Hidden Triple', lvl: 3, launch: false, hint: true, tip: 'If three numbers fit in only the same three cells of a row, column or box, remove every other number from those cells.', spot: 'Look for three numbers whose spots in a unit all fall inside the same three cells.' },
    { id: 'x-wing', name: 'X-Wing', lvl: 4, launch: true, hint: true, tip: 'If a number fits in exactly two cells in each of two rows, and those cells share two columns, remove it from the rest of those columns.', spot: 'Look for one number making a rectangle of four candidates across two rows.' },
    { id: 'naked-quad', name: 'Naked Quad', lvl: 4, launch: false, hint: false, tip: 'If four cells in a row, column or box share only four numbers between them, remove those numbers from the rest of it.', spot: 'Find four cells whose pencil marks together use just four numbers.' },
    { id: 'hidden-quad', name: 'Hidden Quad', lvl: 4, launch: false, hint: false, tip: 'If four numbers fit in only the same four cells of a row, column or box, remove every other number from those cells.', spot: 'Look for four numbers whose spots in a unit all fall inside the same four cells.' },
    { id: 'skyscraper', name: 'Skyscraper', lvl: 4, launch: false, hint: false, tip: 'Two rows where a number has only two spots, lined up at one end: any cell that sees both loose ends can\'t be that number.', spot: 'Find a number with two spots in each of two rows, where one pair shares a column.' },
    { id: 'two-string-kite', name: '2-String Kite', lvl: 4, launch: false, hint: false, tip: 'A row and a column where a number has only two spots, joined inside one box: the cell that sees both free ends can\'t be that number.', spot: 'Look for a two-spot row and a two-spot column whose ends meet in the same box.' },
    { id: 'empty-rectangle', name: 'Empty Rectangle', lvl: 4, launch: false, hint: false, tip: 'When a number\'s spots in a box form an L, a two-spot link elsewhere uses that L to rule the number out of one cell.', spot: 'Find a box where a number\'s candidates sit on one row and one column only.' },
    { id: 'xyz-wing', name: 'XYZ-Wing', lvl: 4, launch: false, hint: false, tip: 'A cell with candidates XYZ sees an XZ cell and a YZ cell: any cell that sees all three can\'t be Z.', spot: 'Look for a three-candidate cell next to two two-candidate cells that share its numbers.' },
    { id: 'w-wing', name: 'W-Wing', lvl: 4, launch: false, hint: false, tip: 'Two cells with the same two candidates, linked by a number with only two spots: cells that see both can\'t hold their other number.', spot: 'Find two matching pairs that are not in the same unit, then look for a two-spot link between them.' },
    { id: 'finned-x-wing', name: 'Finned X-Wing', lvl: 4, launch: false, hint: false, tip: 'An X-Wing with one extra candidate, the fin. Remove the number only from cells that see the fin as well.', spot: 'Look for an almost-X-Wing where one row has an extra candidate in the same box as a corner.' },
    { id: 'cage-combination', name: 'Cage combination', lvl: 0, launch: false, hint: true, variant: 'killer', tip: 'In Killer Sudoku, a cage can only hold numbers that add up to its sum without repeating. A 2-cell cage of 3 must be 1 and 2.', spot: 'Look for small cages with very low or very high sums: they have only one or two possible sets of numbers.' },
    { id: 'rule-of-45', name: 'Rule of 45', lvl: 2, launch: false, hint: true, variant: 'killer', tip: 'Every row, column and box adds up to 45. Subtract the cages that sit fully inside it, and what is left is the value of the remaining cell.', spot: 'Find a row, column or box that is covered by whole cages except for one cell, or with one cage cell sticking out.' },
    { id: 'swordfish', name: 'Swordfish', lvl: 4, launch: false, hint: true, tip: 'An X-Wing across three rows and three columns: remove the number from the rest of those columns.', spot: 'Find a number that fits in two or three cells in each of three rows, all inside the same three columns.' },
    { id: 'jellyfish', name: 'Jellyfish', lvl: 5, launch: false, hint: false, tip: 'An X-Wing across four rows and four columns: remove the number from the rest of those columns.', spot: 'Find a number that fits in two to four cells in each of four rows, all inside the same four columns.' },
    { id: 'xy-wing', name: 'XY-Wing', lvl: 5, launch: false, hint: true, tip: 'A two-candidate cell sees two others that share a third number; any cell that sees both of those can\'t be that number.', spot: 'Look for three two-candidate cells: AB in the middle, AC and BC around it.' },
    { id: 'chains', name: 'Chains', lvl: 5, launch: false, hint: true, tip: 'Link cells where "if not here, then there" holds. Follow the chain to rule out a number at its ends.', spot: 'Start from a number with only two spots in a unit and follow the links.' },
    { id: 'coloring', name: 'Coloring', lvl: 5, launch: false, hint: true, tip: 'Give one number two colors along cells where it has only two spots. A cell that sees both colors can\'t hold it.', spot: 'Pick one number and shade its two-spot pairs in alternating colors.' },
    { id: 'unique-rectangle', name: 'Unique Rectangle', lvl: 5, launch: false, hint: false, tip: 'A puzzle has only one solution, so four cells in two boxes can\'t all end up as the same two numbers. Remove what would make that happen.', spot: 'Look for four cells in a rectangle across two boxes where three show the same two candidates.' },
    { id: 'bug-plus-one', name: 'BUG+1', lvl: 5, launch: false, hint: false, tip: 'When every unsolved cell but one has exactly two candidates, that last cell must be the number that appears three times in its units.', spot: 'Check whether all unsolved cells have two candidates except a single cell with three.' },
    { id: 'remote-pairs', name: 'Remote Pairs', lvl: 5, launch: false, hint: false, tip: 'A chain of cells that all hold the same two candidates: a cell that sees both ends of an even-length chain can\'t be either number.', spot: 'Follow cells with the same pair of candidates that see each other one after another.' },
    { id: 'x-cycles', name: 'X-Cycles', lvl: 5, launch: false, hint: false, tip: 'Loops built from a single number\'s strong and weak links. The loop shows which cells must be, or can\'t be, that number.', spot: 'Pick one number and join its two-spot units into a closed loop.' },
    { id: 'als-xz', name: 'ALS-XZ (Almost Locked Sets)', lvl: 5, launch: false, hint: false, tip: 'Two groups of cells, each with one more candidate than cells, linked by a shared number: the other shared number can\'t go where it sees both groups.', spot: 'Find two groups of N cells with N+1 candidates that share two numbers.' },
    { id: 'forcing-chains', name: 'Forcing Chains', lvl: 5, launch: false, hint: false, tip: 'Follow "if this cell is a 5, then…" step by step. If every choice leads to the same result, or one leads to a contradiction, you have your answer.', spot: 'Start from a cell with two candidates and follow what each choice forces.' }
  ];
  // Technique of the day: rotates through every technique in list order, one per local calendar day.
  const TOD_SET = TECHNIQUES;
  const techOfDay = (d = new Date()) => TOD_SET[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % TOD_SET.length];

  // Search for a puzzle whose hardest step matches the level's grade. Deterministic for a seed, but slow for
  // Hard and Expert (up to seconds), so the game uses generate() and the bank; scripts/make-puzzles.mjs uses this.
  // 1. strip a full grid to a minimal unique puzzle (the costly part);
  // 2. if it is too hard, add clues back in a few random orders, skipping any that would make it easier than
  //    the level, until the grade matches; 3. move toward the level's givens without changing the grade
  //    (add clues if there are too few, remove them if there are too many).
  function generateGraded(levelIdx, seed) {
    const L = LEVELS[levelIdx], r = rng(seed), want = L.grade;
    let near = null;
    for (let attempt = 0; attempt < 300; attempt++) {
      const sol = fullGrid(r), min = sol.slice();
      for (const i of shuffle([...Array(81).keys()], r)) { const k = min[i]; min[i] = 0; if (countSolutions(min, 2) !== 1) min[i] = k; }
      const g0 = grade(min).grade;
      if (g0 < want) { if (!near) near = { puz: min, sol }; continue; }
      for (let order = 0; order < (g0 === want ? 1 : 8); order++) {
        const puz = min.slice(); let gr = g0;
        const adds = shuffle([...Array(81).keys()].filter(i => !puz[i]), r);
        for (const i of adds) {
          if (gr === want) break;
          puz[i] = sol[i]; const ng = grade(puz).grade;
          if (ng < want) puz[i] = 0; else gr = ng;
        }
        if (gr !== want) { near = { puz, sol }; continue; }
        let filled = puz.filter(v => v).length;
        for (const i of shuffle([...Array(81).keys()], r)) {
          if (filled === L.givens) break;
          if (filled < L.givens && !puz[i]) { puz[i] = sol[i]; if (grade(puz).grade === want) filled++; else puz[i] = 0; }
          else if (filled > L.givens && puz[i]) { puz[i] = 0; if (countSolutions(puz, 2) === 1 && grade(puz).grade === want) filled--; else puz[i] = sol[i]; }
        }
        return { puzzle: puz, solution: sol, seed, level: levelIdx, givens: filled, grade: want };
      }
    }
    // Very rare: no exact match. Prefer the closest harder puzzle over an easier one.
    return { puzzle: near.puz, solution: near.sol, seed, level: levelIdx, givens: near.puz.filter(v => v).length, grade: grade(near.puz).grade };
  }

  // Disguise a puzzle: relabel digits, shuffle bands, stacks and the rows and columns inside them, maybe
  // mirror on the diagonal. None of this changes which techniques it needs, so the grade is kept.
  function disguise(puz, sol, r) {
    const digit = [0, ...shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], r)];
    const order = () => shuffle([0, 1, 2], r).flatMap(b => shuffle([0, 1, 2], r).map(k => b * 3 + k));
    const rows = order(), cols = order(), flip = r() < .5;
    const map = g => [...Array(81).keys()].map(i => { let R = rows[ROW(i)], C = cols[COL(i)]; if (flip) [R, C] = [C, R]; const v = g[R * 9 + C]; return v ? digit[v] : 0; });
    return { puzzle: map(puz), solution: map(sol) };
  }
  // The game's generator: pick a pre-graded puzzle from PUZZLE_BANK (engine/puzzle-bank.js) by seed and
  // disguise it. Instant, deterministic, and every puzzle needs exactly its level's hardest technique.
  function generate(levelIdx, seed) {
    const bank = typeof PUZZLE_BANK !== 'undefined' ? PUZZLE_BANK[levelIdx] : null;
    if (!bank || !bank.length) return generateGraded(levelIdx, seed);
    const r = rng(seed), base = [...bank[(r() * bank.length) | 0]].map(Number);
    const { puzzle, solution } = disguise(base, solve(base), r);
    return { puzzle, solution, seed, level: levelIdx, givens: puzzle.filter(v => v).length, grade: LEVELS[levelIdx].grade };
  }

  // Technique Academy: a bank puzzle by index, disguised by seed (same idea as generate()).
  function fromBank(levelIdx, idx, seed) {
    const base = [...PUZZLE_BANK[levelIdx][idx]].map(Number);
    const { puzzle, solution } = disguise(base, solve(base), rng(seed));
    return { puzzle, solution, seed, level: levelIdx, givens: puzzle.filter(v => v).length, grade: LEVELS[levelIdx].grade, bankIdx: idx };
  }
  // Up to `n` bank puzzles that need a technique (by name), easiest level first. Cached.
  const practiceCache = {};
  function practiceSet(name, n) {
    const key = name + n;
    if (practiceCache[key]) return practiceCache[key];
    const out = [];
    if (typeof PUZZLE_BANK !== 'undefined') {
      for (let lv = 0; lv < PUZZLE_BANK.length && out.length < n; lv++)
        PUZZLE_BANK[lv].forEach((k, idx) => { if (out.length < n && grade([...k].map(Number)).used.includes(name)) out.push({ level: lv, idx }); });
    }
    return (practiceCache[key] = out);
  }
  // A worked example: the first position in a practice puzzle where the hint for the next step is this technique.
  const exampleCache = {};
  function exampleFor(name) {
    if (name in exampleCache) return exampleCache[name];
    let found = null;
    for (const { level, idx } of practiceSet(name, 5)) {
      const g = [...PUZZLE_BANK[level][idx]].map(Number), sol = solve(g);
      for (let guard = 0; guard < 81 && !found; guard++) {
        if (g.every(v => v)) break;
        const H = explain(g, sol);
        if (H.tech === name) found = { g: g.slice(), H };
        else g[H.i] = H.d;
      }
      if (found) break;
    }
    return (exampleCache[name] = found);
  }

  // ---------- Hint finder ----------
  // Works on a candidate grid: singles first, then the launch elimination techniques (easiest first)
  // until a single appears. The hint names the technique that unlocked that single.
  const unitName = (type, idx) => type === 'box' ? `box ${idx + 1}` : type === 'row' ? `row ${idx + 1}` : `column ${idx + 1}`;
  const cellName = i => `row ${ROW(i) + 1}, column ${COL(i) + 1}`;
  const listAnd = (a, w = 'and') => a.length < 2 ? String(a[0]) : `${a.slice(0, -1).join(', ')} ${w} ${a[a.length - 1]}`;
  const cellsText = set => set.length === 1 ? cellName(set[0]) : set.every(i => ROW(i) === ROW(set[0])) ? `columns ${listAnd(set.map(i => COL(i) + 1))} of row ${ROW(set[0]) + 1}`
    : set.every(i => COL(i) === COL(set[0])) ? `rows ${listAnd(set.map(i => ROW(i) + 1))} of column ${COL(set[0]) + 1}`
    : listAnd(set.map(cellName));
  const ALL_UNITS = ['box', 'row', 'col'].flatMap(type => UNITS[type].map((cells, u) => ({ type, u, cells })));
  const baseCands = g => { const c = []; for (let i = 0; i < 81; i++) c.push(g[i] ? 0 : candidates(g, i)); return c; };
  function combos(arr, k, from = 0, pick = [], out = []) {
    if (pick.length === k) { out.push(pick.slice()); return out; }
    for (let j = from; j < arr.length; j++) { pick.push(arr[j]); combos(arr, k, j + 1, pick, out); pick.pop(); }
    return out;
  }
  function findSingle(g, cand = baseCands(g)) {
    // hidden singles (box first: easiest to see), then rows, cols. Bit tricks: `once` = numbers seen in
    // at least one cell of the unit, `twice` = in two or more; once & ~twice = numbers with exactly one spot.
    for (const { type, u, cells } of ALL_UNITS) {
      let once = 0, twice = 0;
      for (const i of cells) { const c = cand[i]; twice |= once & c; once |= c; }
      const hidden = once & ~twice;
      if (!hidden) continue;
      for (let d = 1; d <= 9; d++) if (hidden & (1 << d)) {
        if (cells.some(i => g[i] === d)) continue;
        return { i: cells.find(i => cand[i] & (1 << d)), d, tech: 'Hidden Single', type, unit: u, cells };
      }
    }
    for (let i = 0; i < 81; i++) { const c = cand[i]; if (c && !(c & (c - 1))) return { i, d: digitsOf(c)[0], tech: 'Naked Single' }; }
    return null;
  }

  // Each finder returns elimination steps: { tech, removes: [[cell, mask]], pattern, area, nudge, text }.
  const elim = (tech, removes, pattern, area, nudge, text) => removes.length ? [{ tech, removes, pattern, area, nudge, text }] : [];
  function nakedSubsets(cand, n, tech) {
    const out = [];
    for (const { type, u, cells } of ALL_UNITS) {
      const open = cells.filter(i => cand[i] && bitCount(cand[i]) <= n);
      for (const set of combos(open, n)) {
        const m = set.reduce((a, i) => a | cand[i], 0);
        if (bitCount(m) !== n) continue;
        const removes = cells.filter(i => !set.includes(i) && cand[i] & m).map(i => [i, cand[i] & m]);
        if (!removes.length) continue;
        const ds = digitsOf(m), where = unitName(type, u);
        out.push(...elim(tech, removes, set, cells, `Look at ${where}. ${n === 2 ? 'Two' : 'Three'} cells there share just ${n === 2 ? 'two' : 'three'} possible numbers.`,
          `In ${where}, the cells in ${cellsText(set)} can only be ${listAnd(ds)}. Those ${n === 2 ? 'two' : 'three'} numbers must go in those cells, so no other cell in ${where} can be ${listAnd(ds, 'or')}.`));
      }
    }
    return out;
  }
  function pointing(cand) { // box → line
    const out = [];
    for (let b = 0; b < 9; b++) for (let d = 1; d <= 9; d++) {
      let n = 0; for (const i of UNITS.box[b]) if (cand[i] & (1 << d)) n++;
      if (n < 2 || n > 3) continue; // 4+ spots can't share one row or column of a box
      const spots = UNITS.box[b].filter(i => cand[i] & (1 << d));
      if (spots.length < 2) continue;
      for (const [type, idx] of [['row', ROW], ['col', COL]]) {
        if (!spots.every(i => idx(i) === idx(spots[0]))) continue;
        const line = UNITS[type][idx(spots[0])];
        const removes = line.filter(i => BOX(i) !== b && cand[i] & (1 << d)).map(i => [i, 1 << d]);
        if (!removes.length) continue;
        const where = unitName(type, idx(spots[0]));
        out.push(...elim('Pointing Pair', removes, spots, [...UNITS.box[b], ...line], `Look at box ${b + 1} and where the ${d} can go.`,
          `In box ${b + 1}, every spot for the ${d} is in ${where}. Box ${b + 1}'s ${d} must be in that line, so no other cell in ${where} can be ${d}.`));
      }
    }
    return out;
  }
  function boxLine(cand) { // line → box
    const out = [];
    for (const type of ['row', 'col']) for (let u = 0; u < 9; u++) for (let d = 1; d <= 9; d++) {
      const line = UNITS[type][u];
      let n = 0; for (const i of line) if (cand[i] & (1 << d)) n++;
      if (n < 2 || n > 3) continue; // 4+ spots in a line can't fit in one box
      const spots = line.filter(i => cand[i] & (1 << d));
      if (spots.length < 2 || !spots.every(i => BOX(i) === BOX(spots[0]))) continue;
      const b = BOX(spots[0]);
      const removes = UNITS.box[b].filter(i => !line.includes(i) && cand[i] & (1 << d)).map(i => [i, 1 << d]);
      if (!removes.length) continue;
      const where = unitName(type, u);
      out.push(...elim('Box-Line Reduction', removes, spots, [...line, ...UNITS.box[b]], `Look at ${where} and where the ${d} can go.`,
        `In ${where}, every spot for the ${d} is inside box ${b + 1}. ${cap(where)}'s ${d} must be in that box, so no other cell in box ${b + 1} can be ${d}.`));
    }
    return out;
  }
  function xWing(cand) {
    const out = [];
    for (const [type, other, idx, oidx] of [['row', 'col', ROW, COL], ['col', 'row', COL, ROW]]) for (let d = 1; d <= 9; d++) {
      const twos = [];
      for (let u = 0; u < 9; u++) { const sp = UNITS[type][u].filter(i => cand[i] & (1 << d)); if (sp.length === 2) twos.push(sp); }
      for (const [a, b] of combos(twos, 2)) {
        if (oidx(a[0]) !== oidx(b[0]) || oidx(a[1]) !== oidx(b[1])) continue;
        const lines = [oidx(a[0]), oidx(a[1])], rows = [idx(a[0]), idx(b[0])], corners = [...a, ...b];
        const removes = lines.flatMap(l => UNITS[other][l]).filter(i => !corners.includes(i) && cand[i] & (1 << d)).map(i => [i, 1 << d]);
        if (!removes.length) continue;
        const L = t => t === 'row' ? 'rows' : 'columns';
        out.push(...elim('X-Wing', removes, corners, [...UNITS[type][rows[0]], ...UNITS[type][rows[1]], ...UNITS[other][lines[0]], ...UNITS[other][lines[1]]],
          `Look at where the ${d} can go in ${L(type)} ${rows[0] + 1} and ${rows[1] + 1}.`,
          `The ${d} fits in exactly two cells in ${L(type).slice(0, -1)} ${rows[0] + 1} and in ${L(type).slice(0, -1)} ${rows[1] + 1}, and they share ${L(other)} ${lines[0] + 1} and ${lines[1] + 1}. Whichever corners hold the ${d}, those ${L(other)} get their ${d} from these two ${L(type)}, so no other cell in ${L(other)} ${lines[0] + 1} or ${lines[1] + 1} can be ${d}.`));
      }
    }
    return out;
  }
  function hiddenSubsets(cand, n, tech) {
    const out = [];
    for (const { type, u, cells } of ALL_UNITS) {
      const spots = d => cells.filter(i => cand[i] & (1 << d));
      const ds = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => { const k = spots(d).length; return k >= 2 && k <= n; });
      for (const set of combos(ds, n)) {
        const where = [...new Set(set.flatMap(spots))];
        if (where.length !== n) continue;
        const keep = set.reduce((a, d) => a | (1 << d), 0);
        const removes = where.filter(i => cand[i] & ~keep).map(i => [i, cand[i] & ~keep]);
        if (!removes.length) continue;
        const unit = unitName(type, u), N = n === 2 ? 'two' : 'three';
        out.push(...elim(tech, removes, where.sort((a, b) => a - b), cells, `Look at ${unit}. ${n === 2 ? 'Two' : 'Three'} numbers there fit in only the same ${N} cells.`,
          `In ${unit}, the ${listAnd(set)} fit only in ${cellsText(where.sort((a, b) => a - b))}. Those ${N} cells must hold those ${N} numbers, so they can't be anything else.`));
      }
    }
    return out;
  }
  function swordfish(cand) {
    const out = [];
    for (const [type, other, idx, oidx] of [['row', 'col', ROW, COL], ['col', 'row', COL, ROW]]) for (let d = 1; d <= 9; d++) {
      const lines = [];
      for (let u = 0; u < 9; u++) { const sp = UNITS[type][u].filter(i => cand[i] & (1 << d)); if (sp.length >= 2 && sp.length <= 3) lines.push(sp); }
      for (const trio of combos(lines, 3)) {
        const cover = [...new Set(trio.flat().map(oidx))];
        if (cover.length !== 3) continue;
        const fish = trio.flat(), base = trio.map(sp => idx(sp[0]));
        const removes = cover.flatMap(l => UNITS[other][l]).filter(i => !fish.includes(i) && cand[i] & (1 << d)).map(i => [i, 1 << d]);
        if (!removes.length) continue;
        const L = t => t === 'row' ? 'rows' : 'columns', cs = cover.sort((a, b) => a - b).map(x => x + 1), bs = base.map(x => x + 1);
        out.push(...elim('Swordfish', removes, fish, [...base.flatMap(b => UNITS[type][b]), ...cover.flatMap(l => UNITS[other][l])],
          `Look at where the ${d} can go in ${L(type)} ${listAnd(bs)}.`,
          `In ${L(type)} ${listAnd(bs)}, the ${d} only fits in ${L(other)} ${listAnd(cs)}. Each of those ${L(type)} needs a ${d}, so these three ${L(type)} use up the ${d} for those three ${L(other)}. No other cell in ${L(other)} ${listAnd(cs, 'or')} can be ${d}.`));
      }
    }
    return out;
  }
  function xyWing(cand) {
    const out = [];
    const two = i => cand[i] && bitCount(cand[i]) === 2;
    for (let p = 0; p < 81; p++) {
      if (!two(p)) continue;
      const [x, y] = digitsOf(cand[p]);
      const wings = PEERS[p].filter(i => two(i) && bitCount(cand[i] & cand[p]) === 1);
      for (const a of wings) for (const b of wings) {
        if (a >= b || !(cand[a] & (1 << x)) === !(cand[b] & (1 << x))) continue; // one wing shares x, the other y
        const za = cand[a] & ~cand[p], zb = cand[b] & ~cand[p];
        if (za !== zb) continue;
        const z = digitsOf(za)[0];
        const removes = PEERS[a].filter(i => i !== p && i !== b && PEERS[b].includes(i) && cand[i] & za).map(i => [i, za]);
        if (!removes.length) continue;
        const [wx, wy] = cand[a] & (1 << x) ? [a, b] : [b, a];
        out.push(...elim('XY-Wing', removes, [p, a, b], [p, a, b, ...removes.map(r => r[0])],
          `Look at ${cellName(p)}. It can only be ${x} or ${y}, and two cells it sees share a third number.`,
          `${cap(cellName(p))} can only be ${x} or ${y}. If it's ${x}, then ${cellName(wx)} must be ${z}; if it's ${y}, then ${cellName(wy)} must be ${z}. Either way one of them is ${z}, so a cell that sees both of them can't be ${z}.`));
      }
    }
    return out;
  }
  // Strong links for one number: pairs of cells that are its only two spots in a row, column or box.
  function strongLinks(cand, d) {
    const links = new Map(), bit = 1 << d;
    for (const { cells } of ALL_UNITS) {
      const sp = cells.filter(i => cand[i] & bit);
      if (sp.length !== 2) continue;
      for (const [a, b] of [sp, [sp[1], sp[0]]]) { if (!links.has(a)) links.set(a, new Set()); links.get(a).add(b); }
    }
    return links;
  }
  const sees = (a, b) => a !== b && PEERS[a].includes(b);
  function coloring(cand) {
    const out = [];
    for (let d = 1; d <= 9; d++) {
      const links = strongLinks(cand, d), done = new Set(), bit = 1 << d;
      for (const start of links.keys()) {
        if (done.has(start)) continue;
        const color = new Map([[start, 0]]), queue = [start];
        while (queue.length) { const a = queue.shift(); for (const b of links.get(a)) if (!color.has(b)) { color.set(b, 1 - color.get(a)); queue.push(b); } }
        color.forEach((_, c) => done.add(c));
        if (color.size < 4) continue;
        const groups = [[...color].filter(([, c]) => c === 0).map(([i]) => i), [...color].filter(([, c]) => c === 1).map(([i]) => i)];
        const intro = `Follow the ${d}s through rows, columns and boxes where the ${d} has only two spots, giving them two colors in turn (${groups[0].length} and ${groups[1].length} cells, highlighted). In each such pair one cell is the ${d}, so exactly one color holds every ${d}.`;
        // rule 1: two cells of one color see each other → that color is wrong
        for (const k of [0, 1]) {
          const g = groups[k], clash = g.flatMap(a => g.filter(b => a < b && sees(a, b)).map(b => [a, b]))[0];
          if (!clash) continue;
          const removes = g.filter(i => cand[i] & bit).map(i => [i, bit]);
          out.push(...elim('Coloring', removes, [...color.keys()], [...color.keys()], `Look at where the ${d} has only two spots in its rows, columns and boxes.`,
            `${intro} Two cells of the same color, ${cellName(clash[0])} and ${cellName(clash[1])}, see each other, so that color can't be the ${d}. None of its ${g.length} cells can be ${d}.`));
        }
        // rule 2: a cell that sees both colors can't be d
        const removes = [];
        for (let i = 0; i < 81; i++) if (cand[i] & bit && !color.has(i) && groups[0].some(a => sees(a, i)) && groups[1].some(b => sees(b, i))) removes.push([i, bit]);
        if (removes.length) out.push(...elim('Coloring', removes, [...color.keys()], [...color.keys(), ...removes.map(r => r[0])], `Look at where the ${d} has only two spots in its rows, columns and boxes.`,
          `${intro} ${cap(cellsText(removes.map(r => r[0])))} ${removes.length > 1 ? 'see' : 'sees'} a cell of each color, so whichever color is right, ${removes.length > 1 ? 'they' : 'it'} can't be ${d}.`));
      }
    }
    return out;
  }
  // X-Chain: strong link, weak link, strong link … ending on a strong link. One of the two ends must be the number,
  // so a cell that sees both ends can't be. Shortest chains first (breadth-first), 3 to 9 links.
  function xChain(cand) {
    const out = [], seenPair = new Set();
    for (let d = 1; d <= 9; d++) {
      const links = strongLinks(cand, d), bit = 1 << d;
      const spots = [...Array(81).keys()].filter(i => cand[i] & bit);
      for (const start of links.keys()) {
        // state: [cell, path]; path length odd = we just used a strong link (the cell would be d if start isn't)
        let frontier = [[start, [start]]];
        for (let depth = 1; depth <= 9 && frontier.length; depth++) {
          const next = [];
          for (const [cell, path] of frontier) {
            const strong = depth % 2 === 1;
            const nbrs = strong ? [...(links.get(cell) || [])] : spots.filter(j => sees(cell, j));
            for (const j of nbrs) {
              if (path.includes(j)) continue;
              const np = [...path, j];
              if (strong && depth >= 3) {
                const key = d + ':' + Math.min(start, j) + ':' + Math.max(start, j);
                const removes = spots.filter(i => !np.includes(i) && sees(i, start) && sees(i, j)).map(i => [i, bit]);
                if (removes.length && !seenPair.has(key)) {
                  seenPair.add(key);
                  out.push(...elim('Chains', removes, np, [...np, ...removes.map(r => r[0])], `Look at where the ${d} can go. A chain of "if not here, then there" links ends in two cells that see the same cell.`,
                    `Follow a chain for the ${d}: ${np.map(cellName).join(' → ')}. Each odd link is a pair where one cell must be the ${d}, and each even link joins two cells that see each other, so they can't both be. Either way one end, ${cellName(start)} or ${cellName(j)}, is the ${d}. ${cap(cellsText(removes.map(r => r[0])))} ${removes.length > 1 ? 'see' : 'sees'} both ends, so ${removes.length > 1 ? 'they' : 'it'} can't be ${d}.`));
                }
              }
              next.push([j, np]);
            }
          }
          frontier = next.length > 4000 ? next.slice(0, 4000) : next;
        }
      }
    }
    return out;
  }
  // Easiest first. FINDER_GRADE (below) gives each one's difficulty grade.
  const FINDERS = [pointing, c => nakedSubsets(c, 2, 'Naked Pair'), c => hiddenSubsets(c, 2, 'Hidden Pair'), boxLine, c => nakedSubsets(c, 3, 'Naked Triple'), c => hiddenSubsets(c, 3, 'Hidden Triple'), xWing, swordfish, xyWing, coloring, xChain];
  const applyElim = (cand, e) => { const c = cand.slice(); for (const [i, m] of e.removes) c[i] &= ~m; return c; };

  // ---------- Grader ----------
  // Solves like a person (easiest technique first) and reports the hardest step needed:
  // 0 singles · 1 Pointing, Naked or Hidden Pair · 2 Box-Line Reduction, Naked or Hidden Triple · 3 X-Wing, Swordfish
  // · 4 XY-Wing, Coloring, Chains · 5 needs more than these.
  const FINDER_GRADE = [1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4];
  const GRADES = ['Singles only', 'A Pointing, Naked or Hidden Pair', 'Box-Line Reduction or a Naked or Hidden Triple', 'An X-Wing or Swordfish', 'An XY-Wing, coloring or a chain', 'A technique beyond chains and coloring'];
  // `ext` (variants such as Killer): { finders: [{ f, grade }] } run before the classic finders. Finders get (cand, g).
  const finderList = ext => ext ? [...ext.finders.map(x => x.f), ...FINDERS] : FINDERS;
  const gradeList = ext => ext ? [...ext.finders.map(x => x.grade), ...FINDER_GRADE] : FINDER_GRADE;
  function grade(puz, ext) {
    const g = puz.slice(), cand = baseCands(g), used = new Set(), FL = finderList(ext), GL = gradeList(ext);
    let hardest = 0;
    const place = (i, d) => { g[i] = d; cand[i] = 0; for (const p of PEERS[i]) cand[p] &= ~(1 << d); };
    for (let guard = 0; guard < 900; guard++) {
      if (g.every(v => v)) return { grade: hardest, used: [...used] };
      const s = findSingle(g, cand);
      if (s) { used.add(s.tech); place(s.i, s.d); continue; }
      let moved = false;
      for (let f = 0; f < FL.length && !moved; f++) {
        const list = FL[f](cand, g);
        if (!list.length) continue;
        for (const e of list) for (const [i, m] of e.removes) cand[i] &= ~m;
        hardest = Math.max(hardest, GL[f]); used.add(list[0].tech); moved = true;
      }
      if (!moved) break;
    }
    return { grade: 5, used: [...used], stuck: { g, cand } }; // where logic stopped (Killer uses it to place starting numbers)
  }

  // `base` = candidates from the placed numbers only. When the player's notes removed more, the text says so.
  function singleHint(g, s, base) {
    if (s.tech === 'Hidden Single') {
      const proof = new Set(), byNotes = [];
      for (const i of s.cells) {
        if (i === s.i) continue;
        if (g[i]) { proof.add(i); continue; }
        const blocker = PEERS[i].find(p => g[p] === s.d);
        if (blocker !== undefined) proof.add(blocker); else if (base[i] & (1 << s.d)) byNotes.push(i);
      }
      const where = unitName(s.type, s.unit), notes = byNotes.length > 0;
      return {
        i: s.i, d: s.d, tech: 'Hidden Single', proof: [...proof], area: s.cells.slice(),
        nudge: `Look at ${where}. One number has only one place it can go.`,
        nudgeArea: s.cells.slice(),
        technique: `There's a Hidden Single in ${where}. The ${s.d} can only go in one cell: the highlighted ${s.d}s${notes ? ' and your notes' : ' already'} rule out every other empty cell.`,
        steps: [`${cap(where)} still needs a ${s.d}.`,
          ...(proof.size ? [notes ? `Other empty cells in ${where} share a row, column or box with a ${s.d} (highlighted).` : `Every other empty cell in ${where} shares a row, column or box with a ${s.d} (highlighted).`] : []),
          ...(notes ? [`Your notes already rule out the ${s.d} in ${cellsText(byNotes)}.`] : []),
          `So the ${s.d} must go in ${cellName(s.i)}.`],
        missing: null
      };
    }
    const seen = {}; const blockers = [];
    for (const p of PEERS[s.i]) if (g[p] && !seen[g[p]]) { seen[g[p]] = 1; blockers.push(p); }
    const r = ROW(s.i), c = COL(s.i), notes = bitCount(base[s.i]) > 1;
    const seenDs = digitsOf(ALL & ~base[s.i]), noted = digitsOf(base[s.i] & ~(1 << s.d));
    return {
      i: s.i, d: s.d, tech: 'Naked Single', proof: blockers, area: [...new Set([...UNITS.row[r], ...UNITS.col[c], ...UNITS.box[BOX(s.i)]])],
      nudge: `Look at row ${r + 1}. One cell there has only one possible number.`,
      nudgeArea: UNITS.row[r],
      technique: notes
        ? `There's a Naked Single at ${cellName(s.i)}. Its row, column and box rule out ${listAnd(seenDs)}, and your notes rule out ${listAnd(noted)}, so only one number is left.`
        : `There's a Naked Single at ${cellName(s.i)}. Its row, column and box already hold eight different digits, so only one number is left.`,
      steps: notes
        ? [`${cap(cellName(s.i))} sees ${listAnd(seenDs)} in its row, column and box.`, `Your notes there rule out ${listAnd(noted)}.`, `That leaves only one candidate.`, `So the answer is ${s.d}.`]
        : [`${cap(cellName(s.i))} sees the digits ${digitsOf(ALL & ~(1 << s.d)).join(', ')} in its row, column and box.`, `That leaves only one candidate.`, `So the answer is ${s.d}.`],
      missing: notes ? null : s.d
    };
  }
  const badNote = (g, notes, solution) => notes ? notes.findIndex((m, i) => m && !g[i] && !(m & (1 << solution[i]))) : -1;
  function techniqueHint(e, s, earlier) {
    const then = s.tech === 'Naked Single'
      ? `That leaves ${cellName(s.i)} with only one possible number.`
      : `That leaves only one place for the ${s.d} in ${unitName(s.type, s.unit)}.`;
    const before = earlier.length ? `Earlier steps (${listAnd([...new Set(earlier.map(x => x.tech))])}) have already ruled out some numbers.` : '';
    return {
      i: s.i, d: s.d, tech: e.tech, proof: e.pattern.slice(), area: [...new Set([...e.area, ...(s.cells || [])])],
      nudge: e.nudge, nudgeArea: [...new Set(e.area)],
      technique: `${{ Chains: "There's a chain here.", Coloring: 'Coloring works here.', 'Cage combination': 'Use the cage sum here.', 'Rule of 45': 'The Rule of 45 works here.' }[e.tech] || `There's ${/^[AEIOX]/.test(e.tech) ? 'an' : 'a'} ${e.tech} here.`} ${e.text} ${then}`,
      steps: [...(before ? [before] : []), e.text, then, s.tech === 'Naked Single' ? `So the answer is ${s.d}.` : `So the ${s.d} goes in ${cellName(s.i)}.`],
      missing: null
    };
  }
  // `notes` (optional): the player's pencil marks per cell. Where a cell has notes, the hint works from them,
  // so it matches what the player sees. Notes that leave out a cell's answer are ignored here; the game
  // flags those first with a free Note check (badNote).
  function explain(g, solution, notes, ext) {
    const base = baseCands(g);
    let cand = base.map((m, i) => notes && notes[i] && !g[i] && notes[i] & (1 << solution[i]) ? m & notes[i] : m);
    const s0 = findSingle(g, cand);
    if (s0 && solution[s0.i] === s0.d) return singleHint(g, s0, base);
    const earlier = [];
    for (let round = 0; round < 30; round++) {
      let moved = false;
      for (const find of finderList(ext)) {
        const list = find(cand, g).filter(e => e.removes.every(([i, m]) => !(m & (1 << solution[i])))); // guard: never remove the real answer
        if (!list.length) continue;
        for (const e of list) { // one step that unlocks a single on its own makes the clearest hint
          const s = findSingle(g, applyElim(cand, e));
          if (s && solution[s.i] === s.d) return techniqueHint(e, s, earlier);
        }
        list.forEach(e => { cand = applyElim(cand, e); }); earlier.push(...list); moved = true;
        const s = findSingle(g, cand);
        if (s && solution[s.i] === s.d) { const last = list[list.length - 1]; earlier.splice(earlier.length - list.length); return techniqueHint(last, s, earlier); }
        break; // restart from the easiest technique after any progress
      }
      if (!moved) break;
    }
    // Fallback: cell with fewest candidates (needs a technique the hints don't explain yet)
    let best = -1, bc = 10;
    for (let i = 0; i < 81; i++) if (!g[i]) { const c = bitCount(cand[i]); if (c < bc) { bc = c; best = i; } }
    if (best < 0) return null;
    const cs = digitsOf(cand[best]), r = ROW(best), c = COL(best);
    return {
      i: best, d: solution[best], tech: 'Candidate check', proof: [], area: [...UNITS.row[r], ...UNITS.col[c]],
      nudge: `Look at row ${r + 1}, column ${c + 1}. It has the fewest possibilities on the board.`,
      nudgeArea: [best],
      technique: `This cell can only be ${cs.join(' or ')}. The next step needs a harder technique than hints explain yet, such as a chain or coloring. Try pencilling in the candidates around it.`,
      steps: [`Possible numbers here: ${cs.join(', ')}.`, `The next logical step needs a technique hints don't explain yet.`, `So the answer is ${solution[best]}.`],
      missing: null
    };
  }
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  return { ROW, COL, BOX, UNITS, PEERS, LEVELS, TECHNIQUES, TOD_SET, techOfDay, rng, hashStr, generate, generateGraded, fromBank, practiceSet, exampleFor, countSolutions, solve, candidates, digitsOf, explain, badNote, findSingle, grade, GRADES,
    util: { bitCount, fullGrid, shuffle, ALL_UNITS, cellName, unitName, listAnd, cellsText, cap } };
}
const Engine = makeEngine();
