/* Number Match engine (mini-game 3): pair equal numbers or numbers adding to 10, add numbers when stuck, verified boards. UI-free. */
/* A board is a flat array in reading order, `width` cells per row, 0 = cleared. Two numbers pair when they are equal or
   add up to 10 and nothing but cleared cells lies between them: along a row, a column or a diagonal, or in reading order
   (so the end of one row connects to the start of the next). A row that becomes fully cleared is removed. "Add numbers"
   copies every remaining number, in order, to the end. generate() only returns boards that a simple player (always take
   the first pair it finds, add numbers when stuck) can clear within the level's adds, so every level is solvable. */
function makeMatch(E) {
  const W = 9;
  const rowOf = i => Math.floor(i / W), colOf = i => i % W;
  const fits = (a, b) => a && b && (a === b || a + b === 10);
  function between(b, i, j) { // cells strictly between i and j along a shared line, or null if they share no line
    if (i > j) [i, j] = [j, i];
    const dr = rowOf(j) - rowOf(i), dc = colOf(j) - colOf(i), out = [];
    if (dr === 0) { for (let k = i + 1; k < j; k++) out.push(k); return out; }
    if (dc === 0) { for (let k = i + W; k < j; k += W) out.push(k); return out; }
    if (Math.abs(dr) === Math.abs(dc)) { const step = dc > 0 ? W + 1 : W - 1; for (let k = i + step; k < j; k += step) out.push(k); return out; }
    return null;
  }
  function canPair(b, i, j) {
    if (i === j || !fits(b[i], b[j])) return false;
    const line = between(b, i, j);
    if (line && line.every(k => !b[k])) return true;
    const [a, z] = i < j ? [i, j] : [j, i]; // reading order: everything in between is cleared
    for (let k = a + 1; k < z; k++) if (b[k]) return false;
    return true;
  }
  // the numbers in the way of two that add up: the shortest list along their shared line or in reading order
  function blockers(b, i, j) {
    const [a, z] = i < j ? [i, j] : [j, i], reading = [];
    for (let k = a + 1; k < z; k++) if (b[k]) reading.push(k);
    const line = between(b, i, j), onLine = line ? line.filter(k => b[k]) : null;
    return onLine && onLine.length < reading.length ? onLine : reading;
  }
  function findPair(b) {
    for (let i = 0; i < b.length; i++) if (b[i]) for (let j = i + 1; j < b.length; j++) if (b[j] && canPair(b, i, j)) return [i, j];
    return null;
  }
  // clear a pair; remove fully cleared rows. Returns { board, rows: number of rows removed, removedRows: [row indexes] }
  function pair(b0, i, j) {
    const b = b0.slice(); b[i] = 0; b[j] = 0;
    const removedRows = [];
    for (let r = Math.ceil(b.length / W) - 1; r >= 0; r--) { const cells = b.slice(r * W, r * W + W); if (cells.every(v => !v)) { b.splice(r * W, W); removedRows.push(r); } }
    return { board: b, rows: removedRows.length, removedRows };
  }
  const addNumbers = b => b.concat(b.filter(v => v));
  const left = b => b.filter(v => v).length;
  // a simple player, used to verify boards: take the first pair; when stuck, add numbers (if any are left)
  function greedy(b0, adds, maxSteps = 4000) {
    let b = b0.slice(), used = 0;
    for (let s = 0; s < maxSteps; s++) {
      if (!left(b)) return { cleared: true, adds: used };
      const p = findPair(b);
      if (p) { b = pair(b, p[0], p[1]).board; continue; }
      if (used >= adds || b.length > W * 40) return { cleared: false, adds: used };
      b = addNumbers(b); used++;
    }
    return { cleared: false, adds: used };
  }
  // a board of `rows` rows that the simple player clears with at most `adds` adds
  function generate(rows, adds, seed) {
    const r = E.rng(seed);
    for (let t = 0; t < 300; t++) {
      const b = [...Array(rows * W)].map(() => 1 + ((r() * 9) | 0));
      const g = greedy(b, adds);
      if (g.cleared) return { board: b, seed, check: g };
    }
    return null;
  }
  return { W, rowOf, colOf, fits, canPair, blockers, findPair, pair, addNumbers, left, greedy, generate };
}
const Match = makeMatch(Engine);
