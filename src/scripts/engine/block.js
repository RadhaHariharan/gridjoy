/* Block Sudoku engine (mini-game 8): pieces on a 9×9 grid, clearing full rows, columns and 3×3 boxes, rotation and swaps. UI-free. */
/* The board is 81 cells (0 = empty, otherwise a colour index). A piece is a list of [row, col] cells. Placing a piece
   scores 1 per cell; every row, column or 3×3 box it completes clears and scores `unit` points, plus `combo` for each
   extra unit cleared by the same move. The tray holds 3 pieces and refills when all are placed. The game ends when no
   piece in the tray fits anywhere. The tray is drawn deterministically from a seed, so a game can be replayed and tested. */
function makeBlock(E) {
  const SHAPES = [
    [[0, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [2, 0]],
    [[0, 0], [0, 1], [1, 0], [1, 1]], [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [1, 0], [2, 0], [3, 0]],
    [[0, 0], [1, 0], [1, 1]], [[0, 1], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 0]], [[0, 0], [0, 1], [1, 1]],
    [[0, 0], [1, 0], [2, 0], [2, 1]], [[0, 0], [0, 1], [0, 2], [1, 0]], [[0, 0], [0, 1], [1, 1], [2, 1]], [[0, 2], [1, 0], [1, 1], [1, 2]],
    [[0, 0], [0, 1], [0, 2], [1, 1]], [[0, 1], [1, 0], [1, 1], [2, 1]], [[0, 0], [0, 1], [1, 1], [1, 2]], [[0, 1], [0, 2], [1, 0], [1, 1]],
    [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]],
    [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]]
  ];
  const norm = cells => { const r0 = Math.min(...cells.map(c => c[0])), c0 = Math.min(...cells.map(c => c[1])); return cells.map(([r, c]) => [r - r0, c - c0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); };
  const rotate = cells => norm(cells.map(([r, c]) => [c, -r])); // 90° clockwise
  const size = cells => [Math.max(...cells.map(c => c[0])) + 1, Math.max(...cells.map(c => c[1])) + 1];
  const UNITS = [...E.UNITS.row, ...E.UNITS.col, ...E.UNITS.box];
  const fitsAt = (b, cells, r, c) => cells.every(([dr, dc]) => { const rr = r + dr, cc = c + dc; return rr >= 0 && rr < 9 && cc >= 0 && cc < 9 && !b[rr * 9 + cc]; });
  const fitsAnywhere = (b, cells) => { for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) if (fitsAt(b, cells, r, c)) return true; return false; };
  // place a piece; returns { board, cleared: [cell indexes], units, gained }
  function place(b0, cells, r, c, colour, P) {
    const b = b0.slice(); cells.forEach(([dr, dc]) => { b[(r + dr) * 9 + c + dc] = colour; });
    const full = UNITS.filter(u => u.every(i => b[i])), cleared = [...new Set(full.flat())];
    cleared.forEach(i => { b[i] = 0; });
    const units = full.length, gained = cells.length * P.cell + units * P.unit + Math.max(0, units - 1) * P.combo;
    return { board: b, cleared, units, gained };
  }
  // a tray of 3 pieces, from a seed; `fit` asks that every piece fits on board b (used for swaps)
  function tray(seed, b, fit) {
    const r = E.rng(seed), out = [];
    for (let tries = 0; out.length < 3 && tries < 400; tries++) {
      const k = (r() * SHAPES.length) | 0, cells = norm(SHAPES[k]);
      if (fit && b && !fitsAnywhere(b, cells)) continue;
      out.push({ cells, colour: 1 + (k % 7) });
    }
    while (out.length < 3) out.push({ cells: [[0, 0]], colour: 1 });
    return out;
  }
  const stuck = (b, pieces) => pieces.filter(Boolean).every(p => !fitsAnywhere(b, p.cells));
  const rotationHelps = (b, pieces) => pieces.filter(Boolean).some(p => { let c = p.cells; for (let k = 0; k < 3; k++) { c = rotate(c); if (fitsAnywhere(b, c)) return true; } return false; });
  return { SHAPES, norm, rotate, size, fitsAt, fitsAnywhere, place, tray, stuck, rotationHelps };
}
const Block = makeBlock(Engine);
