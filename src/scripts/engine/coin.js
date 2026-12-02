/* Coin Drop Merge engine (mini-game 5). UI-free. A jar of `cols` columns, each a stack of coins (bottom first) up to `rows`.
   Dropping a coin puts it on top of a column. Equal coins that touch (left, right, above or below) merge into the dropped
   (or moving) coin, which doubles once for each coin it takes in; the merged value is added to the score. Coins above a
   removed coin fall down and may merge again (a chain). The game is over when every column is full. The next coin comes
   from `drops`, never more than an eighth of the biggest coin (at least 2), drawn from the seed, so a game is repeatable. */
function makeCoin(E) {
  const start = (C, seed) => { const st = { cols: C.cols, rows: C.rows, jar: [...Array(C.cols)].map(() => []), seed, drops: 0, score: 0, top: 0, merges: 0, nid: 1 }; st.next = nextValue(C, st); st.after = nextValue(C, st, 1); return st; };
  function nextValue(C, st, ahead = 0) {
    const r = E.rng(st.seed + (st.drops + ahead) * 7919), cap = Math.max(2, st.top / 8), pool = C.drops.filter(v => v <= cap);
    return pool[(r() * pool.length) | 0];
  }
  const where = (st, id) => { for (let c = 0; c < st.cols; c++) { const r = st.jar[c].findIndex(k => k.id === id); if (r >= 0) return [c, r]; } return null; };
  const at = (st, c, r) => c >= 0 && c < st.cols && r >= 0 ? st.jar[c][r] : undefined;
  const canDrop = (st, c) => st.jar[c].length < st.rows;
  const full = st => st.jar.every(col => col.length >= st.rows);
  // drop the next coin into column c; returns { state, gained, merges: [{ id, v, took }] } or null if the column is full
  function drop(C, st0, c) {
    if (!canDrop(st0, c)) return null;
    const st = JSON.parse(JSON.stringify(st0)), coin = { id: st.nid++, v: st.next };
    st.jar[c].push(coin); st.drops++;
    let gained = 0; const merges = [], active = [coin.id];
    for (let guard = 0; active.length && guard < 200; guard++) {
      const id = active.shift(), pos = where(st, id); if (!pos) continue;
      const [x, y] = pos, me = st.jar[x][y];
      const nb = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].map(([a, b]) => [a, b, at(st, a, b)]).filter(([, , k]) => k && k.v === me.v);
      if (!nb.length) continue;
      const moved = [];
      nb.sort((p, q) => q[1] - p[1]).forEach(([a, b]) => { st.jar[a].slice(b + 1).forEach(k => moved.push(k.id)); st.jar[a].splice(b, 1); });
      me.v *= 2 ** nb.length; gained += me.v; st.merges++; merges.push({ id: me.id, v: me.v, took: nb.length });
      active.push(me.id, ...moved.filter(k => k !== me.id));
    }
    st.score += gained; st.top = Math.max(st.top, ...st.jar.flat().map(k => k.v));
    st.next = st.after; st.after = nextValue(C, st, 1);
    return { state: st, gained, merges };
  }
  // the PRD hook: remove the top coin of the tallest column (the leftmost if several)
  function removeTop(st0) {
    const st = JSON.parse(JSON.stringify(st0)); let best = -1;
    st.jar.forEach((col, c) => { if (col.length && (best < 0 || col.length > st.jar[best].length)) best = c; });
    if (best >= 0) st.jar[best].pop();
    return st;
  }
  return { start, drop, canDrop, full, removeTop, nextValue };
}
const Coin = makeCoin(Engine);
