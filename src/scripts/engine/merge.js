/* Number Merge engine (mini-game 2): slide and merge tiles on a square board, spawns, game over and undo history. UI-free. */
/* A game state is { size, tiles: [{ id, v, r, c }], score, moves, seed, nextId, best }. move(state, dir) returns a new
   state plus what happened (slides and merges, for animation). Spawns are deterministic per (seed, moves), so a game can
   be replayed and tested. Each equal pair merges once per move; the merged tile's value is added to the score. */
function makeMerge(E) {
  const DIRS = { left: [0, -1], right: [0, 1], up: [-1, 0], down: [1, 0] };
  const clone = st => ({ ...st, tiles: st.tiles.map(t => ({ ...t })) });
  const at = (st, r, c) => st.tiles.find(t => t.r === r && t.c === c);
  const empties = st => { const out = []; for (let r = 0; r < st.size; r++) for (let c = 0; c < st.size; c++) if (!at(st, r, c)) out.push([r, c]); return out; };
  function spawn(st, fourChance) {
    const free = empties(st); if (!free.length) return null;
    const r = E.rng(st.seed + st.moves * 7919 + st.nextId * 31);
    const [rr, cc] = free[(r() * free.length) | 0], v = r() < fourChance ? 4 : 2;
    const t = { id: st.nextId++, v, r: rr, c: cc }; st.tiles.push(t); return t;
  }
  function start(size, seed, fourChance, preset) {
    const st = { size, tiles: [], score: 0, moves: 0, seed, nextId: 1 };
    if (preset) preset.forEach(([v, r, c]) => st.tiles.push({ id: st.nextId++, v, r, c }));
    else { spawn(st, fourChance); spawn(st, fourChance); }
    return st;
  }
  // slide everything toward dir; returns { state, moved, slides: [{id, r, c}], merges: [{id, v, r, c, from: [id, id]}], spawned, gained }
  function move(st0, dir, fourChance) {
    const st = clone(st0), [dr, dc] = DIRS[dir], n = st.size, slides = [], merges = [], next = [];
    let gained = 0, moved = false;
    for (let line = 0; line < n; line++) {
      // cells of this line, ordered from the edge the tiles move toward
      const cells = [...Array(n).keys()].map(k => dr ? [dr > 0 ? n - 1 - k : k, line] : [line, dc > 0 ? n - 1 - k : k]);
      const tiles = cells.map(([r, c]) => at(st, r, c)).filter(Boolean);
      let pos = 0;
      for (let k = 0; k < tiles.length; k++) {
        const t = tiles[k], [r, c] = cells[pos], nxt = tiles[k + 1];
        if (nxt && nxt.v === t.v) {
          const m = { id: st.nextId++, v: t.v * 2, r, c, from: [t.id, nxt.id] };
          merges.push(m); next.push({ id: m.id, v: m.v, r, c }); gained += m.v;
          slides.push({ id: t.id, r, c }, { id: nxt.id, r, c });
          moved = true; k++;
        } else {
          if (t.r !== r || t.c !== c) moved = true;
          slides.push({ id: t.id, r, c }); next.push({ ...t, r, c });
        }
        pos++;
      }
    }
    if (!moved) return { state: st0, moved: false, slides: [], merges: [], spawned: null, gained: 0 };
    st.tiles = next; st.score += gained; st.moves++;
    const spawned = spawn(st, fourChance);
    return { state: st, moved: true, slides, merges, spawned, gained };
  }
  const canMove = st => empties(st).length > 0 || st.tiles.some(t => st.tiles.some(u => u.v === t.v && Math.abs(u.r - t.r) + Math.abs(u.c - t.c) === 1));
  const maxTile = st => st.tiles.reduce((a, t) => Math.max(a, t.v), 0);
  return { DIRS, clone, start, move, spawn, canMove, maxTile, empties };
}
const Merge = makeMerge(Engine);
