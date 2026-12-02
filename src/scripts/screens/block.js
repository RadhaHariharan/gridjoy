/* Block Sudoku (mini-game 8): lobby with levels, stats and badges, how to play, a tutorial board, drag or tap play, rescue, results. */
/* Levels: reach ECON.block.targets[level] points; clearing a level pays Rules.blockRewards and opens the next; Endless after
   every level. When no piece fits: the PRD's "Rotate or swap a piece" hook, for an ad or ECON.miniGames.boostCoins, up to
   rescue.perGame a game. League points by score (Rules.blockLeague) when a game ends, within the shared daily budget.
   The board in progress is saved in S.block.game. Pieces can be dragged onto the board, or tapped and then placed with a tap. */
let BK = null, bkDrag = null;
const BK_ENDLESS = -1;
const BK_COLORS = ['', '#2F5BEA', '#18804A', '#B45A00', '#6A3FD1', '#C0392B', '#0E7C70', '#8E3B8E'];
const blockOpen = () => { const g = MINI.find(x => x.id === 'block'); return levelInfo().level >= g.lvl || S.unlockedEarly.block; };
const blockAllCleared = () => S.block.unlocked >= ECON.block.targets.length;
const bkLevelName = lv => lv === BK_ENDLESS ? 'Endless' : `Level ${lv + 1}`;
const bkTarget = () => BK.tutorial ? 0 : BK.level === BK_ENDLESS ? Infinity : ECON.block.targets[BK.level];
const bkSave = () => { S.block.game = BK && !BK.tutorial && !BK.over ? { level: BK.level, b: BK.b, tray: BK.tray, score: BK.score, seed: BK.seed, refills: BK.refills, rescues: BK.rescues, usedRescue: BK.usedRescue, cleared: BK.cleared, units: BK.units } : null; save(); };
const bkPieceHtml = (cells, colour, cls = '') => { const [h, w] = Block.size(cells); return `<span class="bk-piece ${cls}" style="--h:${h};--w:${w}">${cells.map(([r, c]) => `<i style="grid-row:${r + 1};grid-column:${c + 1};background:${BK_COLORS[colour]}"></i>`).join('')}</span>`; };

/* ---------- lobby ---------- */
function renderBlockLobby() {
  const M = S.block, E = ECON.block, g = M.game, badges = BADGES.filter(b => b.id.startsWith('block')), all = blockAllCleared();
  $('#block').innerHTML = `<div class="scroll">${appbar({ title: 'Block Sudoku', sub: `Mini-game · unlocks at Level ${MINI.find(x => x.id === 'block').lvl}`, left: `<button class="icon-btn ab-back" data-act="block-back" aria-label="Back to Games">${ic('back')}</button>`, right: `<button class="icon-btn filled" data-act="block-how" aria-label="How to play">${ic('info')}</button>` })}<div class="rs-lobby">
    <section class="rs-hero">
      <div class="bk-hero-art" aria-hidden="true">${'110011100110001110010011001110011000111100011100011'.padEnd(81, '0').split('').map((v, i) => `<i class="${v === '1' ? 'on' : ''} ${(Math.floor(Math.floor(i / 9) / 3) + Math.floor((i % 9) / 3)) % 2 ? '' : 'alt'}"></i>`).join('')}</div>
      <p>Drag pieces onto the 9×9 grid. Fill a row, a column or a 3×3 box to clear it and score.</p>
      ${g ? `<div class="mg-continue"><div><span class="ac-eyebrow">In progress</span><b>${bkLevelName(g.level)}${g.level >= 0 ? ` · reach ${nf(E.targets[g.level])}` : ''}</b><span>Score ${nf(g.score)}</span></div><button class="btn primary sm" data-act="block-continue">Continue</button></div>` : ''}
    </section>
    <section class="card pad20"><div class="between"><h2 class="h-sec">Levels</h2><span class="muted num" style="font-size:12.5px">${all ? 'All cleared · Endless open' : `${M.unlocked} of ${E.targets.length} cleared`}</span></div>
      <div class="mg-levels">${E.targets.map((t, k) => { const done = k < M.unlocked, open = k <= M.unlocked, rw = Rules.blockRewards(k, done);
        return `<button class="mg-level ${done ? 'done' : open ? 'next' : 'locked'}" ${open ? `data-act="block-level" data-l="${k}"` : 'aria-disabled="true"'} aria-label="Level ${k + 1}: reach ${t} points, ${done ? 'cleared' : open ? 'ready' : 'locked'}">
          <span class="bk-chip">${nf(t)}</span><span class="mg-level-txt"><b>Level ${k + 1}</b><span>Reach ${nf(t)} points · ${done ? 'replay ' : ''}+${rw.coins} coin${rw.coins === 1 ? '' : 's'}, +${rw.xp} XP</span></span>${done ? `<span class="ac-pill done">${ic('check', 'xs')}Cleared</span>` : open ? `<span class="ac-pill lvl" style="--lvl:var(--accent)">Play</span>` : ic('lock', 'sm')}</button>`; }).join('')}
        <button class="mg-level endless ${all ? 'next' : 'locked'}" ${all ? 'data-act="block-endless"' : 'aria-disabled="true"'} aria-label="Endless: ${all ? 'no target, beat your best' : 'clear all levels to unlock'}"><span class="mg-chip mg-inf" aria-hidden="true">∞</span><span class="mg-level-txt"><b>Endless</b><span>${all ? `No target. Play until no piece fits or tap End game${M.endlessBest ? ` · best ${nf(M.endlessBest)}` : ''}` : `Clear all ${E.targets.length} levels to unlock`}</span></span>${all ? `<span class="ac-pill lvl" style="--lvl:var(--accent)">Play</span>` : ic('lock', 'sm')}</button></div>
      <p class="mg-note">Full coins and XP the first time you clear a level; replays pay ${Math.round(E.replay.coinShare * 100)}% of the coins and ${E.replay.xp} XP.</p>
    </section>
    <section class="card pad20"><div class="between"><h2 class="h-sec">Your stats</h2><span class="muted" style="font-size:12.5px">${M.games} game${M.games === 1 ? '' : 's'}</span></div>
      <div class="rs-stat-grid"><div><b class="num">${nf(M.bestScore)}</b><span>Best score</span></div><div><b class="num">${M.comboBest}</b><span>Best combo</span></div><div><b class="num">${M.cleared}</b><span>Levels won</span></div><div><b class="num">${M.games}</b><span>Games</span></div></div>
    </section>
    <section class="card pad20"><div class="between"><h2 class="h-sec">Block badges</h2><span class="muted num" style="font-size:12.5px">${badges.filter(b => b.ok()).length} / ${badges.length}</span></div>
      <div class="rs-badges">${badges.map(b => { const ok = b.ok(); return `<button class="rs-badge bk-badge ${ok ? 'on' : ''}" data-act="badge" data-id="${b.id}" aria-label="${b.n}, ${ok ? 'earned' : 'not earned yet'}"><span>${ic(ok ? b.i : 'lock', 'sm')}</span><b>${b.n}</b><em>${b.d}</em></button>`; }).join('')}</div>
    </section>
    <section class="card pad20 rs-rules"><h2 class="h-sec" style="margin-bottom:8px">Scoring and help</h2>
      <div class="rs-rule"><span>Each cell placed</span><b>+${E.points.cell}</b></div><div class="rs-rule"><span>Each row, column or box cleared</span><b>+${E.points.unit}</b></div><div class="rs-rule"><span>Clearing several at once</span><b>+${E.points.combo} for each extra</b></div>
      <div class="rs-rule"><span>No piece fits</span><b>rotate or swap: an ad or ${ECON.miniGames.boostCoins} coins · up to ${E.rescue.perGame}</b></div>
    </section>
  </div></div>`;
}
function openBlock() {
  if (!blockOpen()) return;
  showScreen('block'); renderBlockLobby();
  if (!S.block.intro) { blockSlide = 0; blockHow(true); }
}

/* ---------- how to play (3 slides) and the tutorial ---------- */
const BLOCK_HOW = [
  ['grid', 'Place the pieces', 'Drag a piece from the tray onto the board, or tap a piece and then a cell. Pieces can go anywhere they fit.'],
  ['check', 'Fill to clear', `Fill a whole row, column or 3×3 box and it clears: +${ECON.block.points.unit} points each, and more when you clear several at once.`],
  ['refresh', 'Stuck?', `When no piece fits, the game ends. Up to ${ECON.block.rescue.perGame} times a game you can turn your pieces or swap them for 3 new ones, for an ad or ${ECON.miniGames.boostCoins} coins.`]
];
let blockSlide = 0, blockHowFirst = false;
function blockHow(first) {
  blockHowFirst = first;
  const [i, t, d] = BLOCK_HOW[blockSlide], last = blockSlide === BLOCK_HOW.length - 1;
  openSheet(`${sheetHead('How to play Block', `${blockSlide + 1} of ${BLOCK_HOW.length}`)}
    <div class="kh"><span class="kh-ic">${ic(i)}</span><h3>${t}</h3><p>${d}</p></div>
    <div class="kh-dots" aria-hidden="true">${BLOCK_HOW.map((_, k) => `<i class="${k === blockSlide ? 'on' : ''}"></i>`).join('')}</div>
    <div class="row" style="gap:8px;margin-top:16px"><button class="btn ghost" style="flex:1" data-act="block-how-step" data-d="-1" ${blockSlide ? '' : 'disabled'}>Back</button><button class="btn primary" style="flex:2" data-act="${last ? 'block-how-done' : 'block-how-step'}" data-d="1">${last ? (first && !S.block.tutorial ? 'Try a practice board' : 'Got it') : 'Next'}</button></div>`);
}
function startBlock(level, opts = {}) {
  closeSheet(true);
  const tutorial = !!opts.tutorial, seed = opts.seed ?? ((Math.random() * 2 ** 31) | 0);
  let b = new Array(81).fill(0), tray = Block.tray(seed);
  if (tutorial) { for (let c = 0; c < 9; c++) if (c < 3 || c > 5) b[72 + c] = 2; tray = [{ cells: [[0, 0], [0, 1], [0, 2]], colour: 1 }, { cells: [[0, 0]], colour: 4 }, { cells: [[0, 0], [1, 0]], colour: 3 }]; }
  BK = { level, tutorial, seed, b, tray, score: 0, refills: 0, rescues: 0, usedRescue: false, cleared: false, units: 0, sel: -1, rotating: false, over: false, busy: false };
  if (opts.resume) Object.assign(BK, opts.resume);
  showScreen('block'); renderBlockPlay(); bkSave();
}

/* ---------- play ---------- */
function renderBlockPlay() {
  const endless = BK.level === BK_ENDLESS;
  $('#block').innerHTML = `<div class="rs-play-wrap bk-play">
    <header class="rs-bar"><button class="icon-btn" data-act="block-leave" aria-label="${BK.tutorial ? 'Leave practice' : 'Save and go back'}">${ic('back')}</button><b>${BK.tutorial ? 'Practice board' : bkLevelName(BK.level)}</b><button class="icon-btn" data-act="block-how" aria-label="How to play">${ic('info')}</button></header>
    ${BK.tutorial ? `<div class="rs-coach">${ic('bulb', 'sm')}<span>Drag the long blue piece into the gap in the bottom row. A full row clears.</span></div>`
      : `<div class="rs-hud mg-hud"><div class="rs-sc"><span>Score</span><b id="bk-score" class="num">${nf(BK.score)}</b></div><div class="rs-sc"><span>${endless ? 'Best' : 'Target'}</span><b class="num" id="bk-goal">${nf(endless ? S.block.endlessBest : bkTarget())}</b></div><div class="rs-sc"><span>Rescues</span><b class="num" id="bk-res">${ECON.block.rescue.perGame - BK.rescues}</b></div></div>`}
    <div class="bk-board" id="bk-board" role="grid" aria-label="Block Sudoku board">${BK.b.map((_, i) => `<button class="bk-c ${(Math.floor(Math.floor(i / 9) / 3) + Math.floor((i % 9) / 3)) % 2 ? '' : 'alt'}" data-act="block-cell" data-i="${i}" tabindex="-1"></button>`).join('')}</div>
    <div class="bk-tray" id="bk-tray"></div>
    <p class="mg-help">${BK.rotating ? 'Rotation is on: tap ↻ on a piece, then place it.' : 'Drag a piece onto the board, or tap a piece and then a cell.'}</p>
    ${BK.tutorial ? '' : `<div class="bk-tools">${endless ? `<button class="btn ghost" data-act="block-end">${ic('check', 'sm')}End game</button>` : `<button class="btn ghost" data-act="block-restart">${ic('refresh', 'sm')}Restart</button>`}</div>`}
    <p class="sr-only" id="bk-live" aria-live="polite"></p>
  </div>`;
  bkPaint();
}
function bkPaint() { // also resets the clear animation, which ends with the cell hidden
  $$('#bk-board .bk-c').forEach(el => { const i = +el.dataset.i, v = BK.b[i]; el.style.background = v ? BK_COLORS[v] : ''; el.classList.toggle('on', !!v); el.classList.remove('clear'); el.setAttribute('aria-label', `Row ${Math.floor(i / 9) + 1}, column ${i % 9 + 1}, ${v ? 'filled' : 'empty'}`); });
  const t = $('#bk-tray'); if (!t) return;
  t.innerHTML = BK.tray.map((p, k) => p ? `<div class="bk-slot ${BK.sel === k ? 'sel' : ''} ${Block.fitsAnywhere(BK.b, p.cells) ? '' : 'nofit'}" data-k="${k}" role="button" tabindex="0" aria-label="Piece of ${p.cells.length} cell${p.cells.length > 1 ? 's' : ''}${BK.sel === k ? ', selected' : ''}">${bkPieceHtml(p.cells, p.colour)}${BK.rotating ? `<button class="bk-rot" data-act="block-rot" data-k="${k}" aria-label="Rotate this piece">↻</button>` : ''}</div>` : '<div class="bk-slot empty" aria-hidden="true"></div>').join('');
  $$('#bk-tray .bk-slot[data-k]').forEach(el => bkDragSetup(el, +el.dataset.k));
  const s = $('#bk-score'); if (s) { s.textContent = nf(BK.score); s.parentElement.classList.toggle('nb', BK.level === BK_ENDLESS && BK.score > S.block.endlessBest); }
  const r = $('#bk-res'); if (r) r.textContent = ECON.block.rescue.perGame - BK.rescues;
}
const bkSay = t => { const l = $('#bk-live'); if (l) l.textContent = t; };
function bkPreview(cells, r, c) {
  $$('#bk-board .bk-c').forEach(el => el.classList.remove('pv-ok', 'pv-bad'));
  if (r == null) return;
  const ok = Block.fitsAt(BK.b, cells, r, c);
  cells.forEach(([dr, dc]) => { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < 9 && cc >= 0 && cc < 9) { const el = $(`#bk-board .bk-c[data-i="${rr * 9 + cc}"]`); if (el) el.classList.add(ok ? 'pv-ok' : 'pv-bad'); } });
  return ok;
}
// drag a piece from the tray; a small move counts as a tap (select the piece, then tap a cell)
function bkDragSetup(el, k) {
  el.addEventListener('pointerdown', e => {
    if (e.target.closest('.bk-rot') || !BK || BK.busy || BK.over) return;
    e.preventDefault();
    const p = BK.tray[k], board = $('#bk-board').getBoundingClientRect(), cell = board.width / 9, touch = e.pointerType !== 'mouse';
    const fl = document.createElement('div'); fl.className = 'bk-float'; fl.style.setProperty('--cell', cell + 'px'); fl.innerHTML = bkPieceHtml(p.cells, p.colour, 'big');
    const [h, w] = Block.size(p.cells), offX = w * cell / 2, offY = h * cell / 2 + (touch ? cell * 1.4 : 0);
    bkDrag = { k, x0: e.clientX, y0: e.clientY, moved: false, fl, cell, offX, offY, r: null, c: null };
    const move = ev => {
      if (!bkDrag) return;
      if (!bkDrag.moved && Math.hypot(ev.clientX - bkDrag.x0, ev.clientY - bkDrag.y0) > 8) { bkDrag.moved = true; document.body.appendChild(fl); el.classList.add('lift'); }
      if (!bkDrag.moved) return;
      const x = ev.clientX - offX, y = ev.clientY - offY; fl.style.transform = `translate(${x}px, ${y}px)`;
      const b2 = $('#bk-board').getBoundingClientRect(), r = Math.round((y - b2.top) / cell), c = Math.round((x - b2.left) / cell);
      const inside = r > -h && r < 9 && c > -w && c < 9;
      bkDrag.r = inside ? r : null; bkDrag.c = inside ? c : null; bkPreview(p.cells, bkDrag.r, bkDrag.c);
    };
    const up = () => {
      document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
      const d = bkDrag; bkDrag = null; fl.remove(); el.classList.remove('lift'); bkPreview(p.cells, null);
      if (!d) return;
      if (!d.moved) { BK.sel = BK.sel === k ? -1 : k; bkPaint(); bkSay(BK.sel === k ? 'Piece selected. Tap a cell to place it.' : 'Piece deselected'); return; }
      if (d.r != null && Block.fitsAt(BK.b, p.cells, d.r, d.c)) bkPlace(k, d.r, d.c); else { haptic('bad'); bkSay("That piece doesn't fit there"); }
    };
    document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  });
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); BK.sel = BK.sel === k ? -1 : k; bkPaint(); } });
}
function bkCell(i) { // tap mode: place the selected piece with its first cell on the tapped cell
  if (!BK || BK.sel < 0 || BK.busy || BK.over) { if (BK && BK.sel < 0) toast('Pick a piece from the tray first'); return; }
  const p = BK.tray[BK.sel], [r0, c0] = p.cells[0], r = Math.floor(i / 9) - r0, c = i % 9 - c0;
  if (Block.fitsAt(BK.b, p.cells, r, c)) bkPlace(BK.sel, r, c);
  else { bkPreview(p.cells, r, c); haptic('bad'); setTimeout(() => bkPreview(p.cells, null), 450); bkSay("That piece doesn't fit there"); }
}
function bkPlace(k, r, c) {
  const p = BK.tray[k], res = Block.place(BK.b, p.cells, r, c, p.colour, ECON.block.points);
  BK.busy = true; haptic(); sound(res.units ? 'ok' : 'tap');
  BK.b = res.board.map((v, i) => res.cleared.includes(i) ? 0 : v);
  const before = BK.b.slice(); res.cleared.forEach(i => { before[i] = p.colour; });
  BK.tray[k] = null; BK.sel = -1; BK.rotating = false; BK.score += res.gained; BK.units = Math.max(BK.units, res.units);
  if (!BK.tutorial) S.block.comboBest = Math.max(S.block.comboBest, res.units);
  // show the placed piece, then flash and clear any completed rows, columns or boxes
  const shown = res.board.slice(); res.cleared.forEach(i => { shown[i] = p.colour; });
  const saveB = BK.b; BK.b = shown; bkPaint(); BK.b = saveB;
  res.cleared.forEach(i => { const el = $(`#bk-board .bk-c[data-i="${i}"]`); if (el) el.classList.add('clear'); });
  if (res.units) { bkSay(`${res.units} cleared, plus ${res.gained} points`); if (res.units > 1 && !BK.tutorial) toast(`Combo ×${res.units} · +${res.gained}`); }
  const game = BK;
  setTimeout(() => {
    if (BK !== game) return;
    BK.busy = false;
    if (BK.tray.every(x => !x)) { BK.refills++; BK.tray = Block.tray(BK.seed + BK.refills * 7919); }
    bkPaint(); bkSave();
    if (BK.tutorial) { if (res.units) bkTutorialDone(); return; }
    if (!BK.cleared && BK.score >= bkTarget()) { BK.cleared = true; setTimeout(blockCleared, 250); return; }
    if (Block.stuck(BK.b, BK.tray)) setTimeout(bkStuck, 300);
  }, res.cleared.length ? 260 : 60);
}
function bkTutorialDone() { S.block.tutorial = true; S.block.intro = true; BK = null; save(); renderBlockLobby(); showScreen('block'); toast('Row cleared. Pick a level to start.'); }

/* ---------- rescue (rotate or swap), level cleared, results ---------- */
function bkStuck() {
  if (!BK || BK.over || !Block.stuck(BK.b, BK.tray)) return;
  const E = ECON.block, c = ECON.miniGames.boostCoins, left = E.rescue.perGame - BK.rescues, can = left > 0, rot = can && Block.rotationHelps(BK.b, BK.tray);
  const row = (id, icon, col, t, s) => `<button class="li" id="${id}"><span style="color:${col}">${ic(icon)}</span><div style="flex:1"><div class="t">${t}</div><div class="s">${s}</div></div>${ic('chev', 'sm')}</button>`;
  openSheet(`${sheetHead('No piece fits', `Score ${nf(BK.score)}. ${can ? `${rot ? 'Rotate or swap your pieces' : 'Swap for 3 new pieces'}? ${left} rescue${left === 1 ? '' : 's'} left this game.` : 'No rescues left this game.'}`)}
    ${can ? `<div class="list">${row('br-swap-ad', 'video', 'var(--accent)', 'Watch an ad · 3 new pieces', 'They will fit the board')}${row('br-swap-c', 'coin', 'var(--coin)', `${c} coins · 3 new pieces`, `You have ${nf(S.coins)}`)}
      ${rot ? row('br-rot-ad', 'video', 'var(--accent)', 'Watch an ad · rotate your pieces', 'Turn any piece until you place one') + row('br-rot-c', 'coin', 'var(--coin)', `${c} coins · rotate your pieces`, `You have ${nf(S.coins)}`) : ''}</div>` : ''}
    <button class="btn ${can ? 'ghost' : 'primary'} block" style="margin-top:14px" id="br-end">End game and see results</button>`, { onClose: () => { if (BK && !BK.over && Block.stuck(BK.b, BK.tray) && !BK.rotating) blockOver(); } });
  const done = kind => () => {
    BK.rescues++; BK.usedRescue = true; closeSheet(true);
    if (kind === 'swap') { BK.refills++; BK.tray = Block.tray(BK.seed + BK.refills * 7919, BK.b, true); toast('3 new pieces'); }
    else { BK.rotating = true; toast('Rotation on: tap ↻ on a piece'); }
    renderBlockPlay(); bkSave();
  };
  const pay = (id, kind, coins) => { const el = $('#' + id); if (!el) return; el.onclick = () => { closeSheet(true); if (coins) { if (S.coins < c) { toast(`Not enough coins: a rescue costs ${c}`); bkStuck(); return; } spendCoins(c, kind === 'swap' ? 'new pieces' : 'rotating your pieces', done(kind)); } else showAd(kind === 'swap' ? '3 new pieces' : 'Rotate your pieces', done(kind)); }; };
  pay('br-swap-ad', 'swap', false); pay('br-swap-c', 'swap', true); pay('br-rot-ad', 'rot', false); pay('br-rot-c', 'rot', true);
  $('#br-end').onclick = () => { closeSheet(true); blockOver(); };
}
function blockCleared() {
  const M = S.block, lv = BK.level, replay = lv < M.unlocked, rw = Rules.blockRewards(lv, replay), before = levelInfo().level, prev = new Set(BADGES.filter(b => b.ok()).map(b => b.id));
  M.cleared++; M.unlocked = Math.max(M.unlocked, lv + 1); M.bestScore = Math.max(M.bestScore, BK.score);
  if (lv >= 2 && !BK.usedRescue) M.clean = true;
  S.coins += rw.coins; S.xp += rw.xp;
  const after = levelInfo().level; let lvl = null;
  if (after > before) { lvl = grantLevels(before, after); if (UNLOCKS.some(u => u[0] > before && u[0] <= after)) S.pendingUnlock = { from: before, to: after }; }
  bkSave(); sound('win');
  const earned = BADGES.filter(b => b.ok() && !prev.has(b.id)), hasNext = lv + 1 < ECON.block.targets.length;
  openSheet(`<header class="sh-head win-hero"><button class="icon-btn sh-close win-x" data-act="close-sheet" aria-label="Close">${ic('close', 'sm')}</button><div class="win-badge bk-win">${ic('check')}</div><h2 id="sheet-title" style="font-size:26px">Level ${lv + 1} cleared</h2><div class="muted" style="font-size:14px">You reached ${nf(bkTarget())} points · score ${nf(BK.score)}</div></header>
    <div class="ledger"><div class="l" style="color:var(--ink);font-weight:700"><span>${replay ? 'Replay rewards' : 'First clear rewards'}</span><span><span style="color:var(--coin)">+${rw.coins} coin${rw.coins === 1 ? '' : 's'}</span> · <span style="color:var(--xp)">+${rw.xp} XP</span></span></div>${lvl ? `<div class="l"><span>Level ${after} reached</span><span class="num">+${nf(lvl.coins)} coins</span></div>` : ''}<div class="l"><span>League points come when this game ends (by score)</span><span></span></div></div>
    ${earned.length ? `<div class="rs-earned">${earned.map(b => `<span>${ic(b.i, 'xs')}${b.n}</span>`).join('')}</div>` : ''}
    ${!hasNext && !replay ? `<div class="sample-note" style="margin-top:10px">${ic('sparkle', 'sm')}Every level cleared. Endless is now open in the lobby.</div>` : ''}
    <div class="stack gap8" style="margin-top:16px">${hasNext ? `<button class="btn primary block" id="bc-next">Next level · reach ${nf(ECON.block.targets[lv + 1])}</button>` : ''}<button class="btn ${hasNext ? 'ghost' : 'primary'} block" id="bc-keep">Keep playing for a higher score</button></div>`, { onClose: () => { if (BK && Block.stuck(BK.b, BK.tray)) bkStuck(); } });
  const nx = $('#bc-next'); if (nx) nx.onclick = () => { closeSheet(true); const a = blockOver(true, true); if (a && a.given) toast(`+${a.given} League points`); startBlock(lv + 1); };
  $('#bc-keep').onclick = () => { closeSheet(true); if (BK && Block.stuck(BK.b, BK.tray)) bkStuck(); };
  if (earned.length) setTimeout(() => toast(`Badge earned: ${earned[0].n}`), 700);
}
// end the game. silent: no results sheet. payLeague: still add League points when silent (moving on to the next level)
function blockOver(silent, payLeague) {
  if (!BK || BK.over) return null;
  BK.over = true;
  const M = S.block, endless = BK.level === BK_ENDLESS, prev = new Set(BADGES.filter(b => b.ok()).map(b => b.id)), newBest = endless ? BK.score > M.endlessBest : BK.score > M.bestScore;
  M.games++; M.bestScore = Math.max(M.bestScore, BK.score); M.game = null;
  let lg = null, rw = null, lvl = null, after = 0;
  if (!silent || payLeague) lg = awardMiniLeague(Rules.blockLeague(BK.score));
  if (endless && !silent) {
    rw = Rules.blockEndlessRewards(BK.score); M.endlessGames++; M.endlessBest = Math.max(M.endlessBest, BK.score);
    const before = levelInfo().level; S.coins += rw.coins; S.xp += rw.xp; after = levelInfo().level;
    if (after > before) { lvl = grantLevels(before, after); if (UNLOCKS.some(u => u[0] > before && u[0] <= after)) S.pendingUnlock = { from: before, to: after }; }
  }
  save();
  if (silent) return lg;
  const earned = BADGES.filter(b => b.ok() && !prev.has(b.id)), lv = BK.level;
  openSheet(`<header class="sh-head win-hero"><button class="icon-btn sh-close win-x" data-act="close-sheet" aria-label="Close">${ic('close', 'sm')}</button><div class="win-badge bk-win">${ic('grid')}</div><h2 id="sheet-title" style="font-size:26px">${nf(BK.score)} points</h2><div class="muted" style="font-size:14px">${newBest ? 'New best · ' : ''}${bkLevelName(lv)}${endless ? '' : ` · ${BK.cleared ? 'cleared' : `target ${nf(bkTarget())} not reached`}`}</div></header>
    <div class="statgrid" style="margin:4px 0 10px"><div class="stat"><span>Best combo</span><b class="num">${BK.units}</b><small>this game</small></div><div class="stat"><span>Rescues</span><b class="num">${BK.rescues}</b><small>used</small></div><div class="stat"><span>${endless ? 'Endless best' : 'Best score'}</span><b class="num">${nf(endless ? M.endlessBest : M.bestScore)}</b><small>all games</small></div></div>
    <div class="ledger">${endless ? `${endlessRewardLine(rw, ECON.block.endless.minScore)}` : ''}${miniLeagueLine(lg)}${lvl ? `<div class="l"><span>Level ${after} reached</span><span class="num">+${nf(lvl.coins)} coins</span></div>` : ''}</div>
    ${!endless && !BK.cleared ? `<div class="sample-note" style="margin-top:10px">${ic('info', 'sm')}Coins and XP come with reaching the target. Try the level again.</div>` : ''}
    ${earned.length ? `<div class="rs-earned">${earned.map(b => `<span>${ic(b.i, 'xs')}${b.n}</span>`).join('')}</div>` : ''}
    <div class="row" style="gap:8px;margin-top:16px"><button class="btn ghost" style="flex:1" id="bo-done">Done</button><button class="btn primary" style="flex:2" id="bo-again">${ic('refresh', 'sm')}${endless ? 'Play Endless again' : `Play level ${lv + 1} again`}</button></div>`, { onClose: () => { BK = null; renderBlockLobby(); } });
  $('#bo-again').onclick = () => startBlock(lv);
  $('#bo-done').onclick = () => { closeSheet(true); BK = null; renderBlockLobby(); };
  return lg;
}

ACTIONS['block-open'] = () => openBlock();
ACTIONS['block-back'] = () => { BK = null; showTab('games'); };
ACTIONS['block-leave'] = () => { if (BK && !BK.tutorial) bkSave(); BK = null; renderBlockLobby(); };
ACTIONS['block-how'] = () => { blockSlide = 0; blockHow(false); };
ACTIONS['block-how-step'] = t => { blockSlide = Math.max(0, Math.min(BLOCK_HOW.length - 1, blockSlide + +t.dataset.d)); blockHow(blockHowFirst); };
ACTIONS['block-how-done'] = () => { closeSheet(true); S.block.intro = true; save(); if (blockHowFirst && !S.block.tutorial) startBlock(0, { tutorial: true }); };
ACTIONS['block-level'] = t => {
  const lv = +t.dataset.l, g = S.block.game;
  if (!S.block.tutorial) { startBlock(0, { tutorial: true }); return; }
  if (g && g.score > 0) confirmSheet({ title: 'Start a new board?', body: `Your ${bkLevelName(g.level)} board (score ${nf(g.score)}) is saved under Continue. Starting ${bkLevelName(lv)} replaces it.`, ok: 'Start new board', onOk: () => startBlock(lv) });
  else startBlock(lv);
};
ACTIONS['block-endless'] = () => {
  if (!blockAllCleared()) return;
  const g = S.block.game;
  if (g && g.level === BK_ENDLESS) { ACTIONS['block-continue'](); return; }
  if (g && g.score > 0) confirmSheet({ title: 'Start an Endless board?', body: `Your ${bkLevelName(g.level)} board (score ${nf(g.score)}) is saved under Continue. Starting Endless replaces it.`, ok: 'Start Endless', onOk: () => startBlock(BK_ENDLESS) });
  else startBlock(BK_ENDLESS);
};
ACTIONS['block-continue'] = () => { const g = S.block.game; if (!g) return; startBlock(g.level, { resume: { b: g.b, tray: g.tray, score: g.score, seed: g.seed, refills: g.refills, rescues: g.rescues, usedRescue: g.usedRescue, cleared: g.cleared, units: g.units || 0 } }); };
ACTIONS['block-cell'] = t => bkCell(+t.dataset.i);
ACTIONS['block-rot'] = t => { const k = +t.dataset.k; if (!BK || !BK.tray[k]) return; BK.tray[k] = { ...BK.tray[k], cells: Block.rotate(BK.tray[k].cells) }; bkPaint(); };
ACTIONS['block-end'] = () => { if (!BK || BK.over || BK.busy || BK.level !== BK_ENDLESS) return; endEndlessSheet(BK.score, Rules.blockEndlessRewards(BK.score), Rules.blockLeague(BK.score), ECON.block.endless.minScore, () => blockOver()); };
ACTIONS['block-restart'] = () => confirmSheet({ title: BK.level === BK_ENDLESS ? 'Restart Endless?' : 'Restart this level?', body: 'You get a fresh board. A restarted board counts as a game but pays no rewards.', ok: 'Restart', onOk: () => { const lv = BK.level; blockOver(true); startBlock(lv); } });
