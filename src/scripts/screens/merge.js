/* Number Merge (mini-game 2): lobby with levels, stats and badges, how to play, a tutorial board, play with swipes, undo and results. */
/* Levels: reach ECON.merge.targets[level] on a 4×4 board; clearing a level pays Rules.mergeRewards and unlocks the next.
   Out of moves (or any time): undo the last ECON.merge.undo.moves moves for an ad or ECON.miniGames.boostCoins coins,
   up to undo.perGame times a game. The board in progress is saved in S.merge.game, so leaving keeps it for Continue. */
let MG = null;
const MG_ENDLESS = -1; // the level index used for Endless (no target), open once every level is cleared
const mergeAllCleared = () => S.merge.unlocked >= ECON.merge.targets.length;
const mergeOpen = () => { const g = MINI.find(x => x.id === 'merge'); return levelInfo().level >= g.lvl || S.unlockedEarly.merge; };
const MG_COLORS = { 2: ['#EEF2FB', '#2A3346'], 4: ['#DCE5FA', '#2A3346'], 8: ['#A9C0F6', '#14213D'], 16: ['#6E93FF', '#fff'], 32: ['#2F5BEA', '#fff'], 64: ['#6A3FD1', '#fff'], 128: ['#8E3B8E', '#fff'], 256: ['#C0392B', '#fff'], 512: ['#E4572E', '#fff'], 1024: ['#0E7C70', '#fff'], 2048: ['#D4A017', '#fff'] };
const mgColor = v => MG_COLORS[v] || ['#1F2532', '#fff'];
const mgTile = (v, cls = '') => `<span class="mg-chip ${cls}" style="background:${mgColor(v)[0]};color:${mgColor(v)[1]}">${v}</span>`;
const mgTarget = () => MG.tutorial ? ECON.merge.tutorialTarget : MG.level === MG_ENDLESS ? Infinity : ECON.merge.targets[MG.level];
const mgLevelName = lv => lv === MG_ENDLESS ? 'Endless' : `Level ${lv + 1}`;
const mgSave = () => { S.merge.game = MG && !MG.tutorial && !MG.over ? { st: MG.st, level: MG.level, history: MG.history, undosUsed: MG.undosUsed, usedUndo: MG.usedUndo, cleared: MG.cleared } : null; save(); };

/* ---------- lobby ---------- */
function renderMergeLobby() {
  const M = S.merge, E = ECON.merge, g = M.game, badges = BADGES.filter(b => b.id.startsWith('merge'));
  // the shared app bar: sticky at the top of the scroll, like every tab (navigation.js adds the hairline on scroll)
  $('#merge').innerHTML = `<div class="scroll">${appbar({ title: 'Number Merge', sub: `Mini-game · unlocks at Level ${MINI.find(x => x.id === 'merge').lvl}`, left: `<button class="icon-btn ab-back" data-act="merge-back" aria-label="Back to Games">${ic('back')}</button>`, right: `<button class="icon-btn filled" data-act="merge-how" aria-label="How to play">${ic('info')}</button>` })}<div class="rs-lobby mg-lobby">
    <section class="rs-hero">
      <div class="mg-hero-art" aria-hidden="true">${[2, 4, 8, 16, 32, 64, 128, 0, 4, 0, 2, 256, 0, 2, 0, 8].map(v => v ? mgTile(v) : '<span class="mg-chip empty"></span>').join('')}</div>
      <p>Slide the tiles. Two equal numbers merge into their sum. Reach the target tile to clear a level.</p>
      ${g ? `<div class="mg-continue"><div><span class="ac-eyebrow">In progress</span><b>${g.level === MG_ENDLESS ? 'Endless · no target' : `Level ${g.level + 1} · reach ${E.targets[g.level]}`}</b><span>Score ${nf(g.st.score)} · best tile ${Merge.maxTile(g.st)}</span></div><button class="btn primary sm" data-act="merge-continue">Continue</button></div>` : ''}
    </section>
    <section class="card pad20"><div class="between"><h2 class="h-sec">Levels</h2><span class="muted num" style="font-size:12.5px">${mergeAllCleared() ? 'All cleared · Endless open' : `${M.unlocked} of ${E.targets.length} cleared`}</span></div>
      <div class="mg-levels">${E.targets.map((t, k) => { const done = k < M.unlocked, open = k <= M.unlocked, rw = Rules.mergeRewards(k, done);
        return `<button class="mg-level ${done ? 'done' : open ? 'next' : 'locked'}" ${open ? `data-act="merge-level" data-l="${k}"` : 'aria-disabled="true"'} aria-label="Level ${k + 1}: reach ${t}, ${done ? 'cleared' : open ? 'ready' : 'locked'}">
          ${mgTile(t)}<span class="mg-level-txt"><b>Level ${k + 1}</b><span>Reach ${t} · ${done ? 'replay ' : ''}+${rw.coins} coin${rw.coins === 1 ? '' : 's'}, +${rw.xp} XP</span></span>${done ? `<span class="ac-pill done">${ic('check', 'xs')}Cleared</span>` : open ? `<span class="ac-pill lvl" style="--lvl:var(--accent)">Play</span>` : ic('lock', 'sm')}</button>`; }).join('')}
        <button class="mg-level endless ${mergeAllCleared() ? 'next' : 'locked'}" ${mergeAllCleared() ? 'data-act="merge-endless"' : 'aria-disabled="true"'} aria-label="Endless: ${mergeAllCleared() ? 'no target, beat your best' : 'clear all levels to unlock'}">
          <span class="mg-chip mg-inf" aria-hidden="true">∞</span><span class="mg-level-txt"><b>Endless</b><span>${mergeAllCleared() ? `No target. Play until you're stuck or tap End game${M.endlessBest ? ` · best ${nf(M.endlessBest)}` : ''}` : `Clear all ${E.targets.length} levels to unlock`}</span></span>${mergeAllCleared() ? `<span class="ac-pill lvl" style="--lvl:var(--accent)">Play</span>` : ic('lock', 'sm')}</button></div>
      <p class="mg-note">Full coins and XP the first time you clear a level; replays pay ${Math.round(E.replay.coinShare * 100)}% of the coins and ${E.replay.xp} XP.</p>
    </section>
    <section class="card pad20"><div class="between"><h2 class="h-sec">Your stats</h2><span class="muted" style="font-size:12.5px">${M.games} game${M.games === 1 ? '' : 's'}</span></div>
      <div class="rs-stat-grid"><div><b class="num">${nf(M.bestScore)}</b><span>Best score</span></div><div><b class="num">${M.bestTile || '–'}</b><span>Best tile</span></div><div><b class="num">${M.cleared}</b><span>Levels won</span></div><div><b class="num">${M.games}</b><span>Games</span></div></div>
    </section>
    <section class="card pad20"><div class="between"><h2 class="h-sec">Merge badges</h2><span class="muted num" style="font-size:12.5px">${badges.filter(b => b.ok()).length} / ${badges.length}</span></div>
      <div class="rs-badges">${badges.map(b => { const ok = b.ok(); return `<button class="rs-badge mg-badge ${ok ? 'on' : ''}" data-act="badge" data-id="${b.id}" aria-label="${b.n}, ${ok ? 'earned' : 'not earned yet'}"><span>${ic(ok ? b.i : 'lock', 'sm')}</span><b>${b.n}</b><em>${b.d}</em></button>`; }).join('')}</div>
    </section>
    <section class="card pad20 rs-rules"><h2 class="h-sec" style="margin-bottom:8px">When you run out of moves</h2>
      <div class="rs-rule"><span>Undo the last ${E.undo.moves} moves</span><b>watch an ad or ${ECON.miniGames.boostCoins} coins</b></div><div class="rs-rule"><span>Undos per game</span><b>up to ${E.undo.perGame}</b></div><div class="rs-rule"><span>Keep playing after the target</span><b>for a higher score</b></div>
    </section>
  </div></div>`;
}
function openMerge() {
  if (!mergeOpen()) return;
  showScreen('merge'); renderMergeLobby();
  if (!S.merge.intro) { mergeSlide = 0; mergeHow(true); }
}

/* ---------- how to play (3 slides) and the tutorial ---------- */
const MERGE_HOW = [
  ['grid', 'Slide every tile', 'Swipe left, right, up or down (or use the arrow keys). All tiles slide as far as they can, and a new 2 or 4 appears.'],
  ['plus', 'Equal numbers merge', 'When two equal tiles meet, they merge into one tile with their sum: 2 + 2 = 4, 4 + 4 = 8, and so on.'],
  ['target', 'Reach the target', `Each level has a target tile, from ${ECON.merge.targets[0]} up to ${ECON.merge.targets[ECON.merge.targets.length - 1]}. Clear all ${ECON.merge.targets.length} to unlock Endless. Stuck? Undo your last ${ECON.merge.undo.moves} moves for an ad or ${ECON.miniGames.boostCoins} coins.`]
];
let mergeSlide = 0, mergeHowFirst = false;
function mergeHow(first) {
  mergeHowFirst = first;
  const [i, t, d] = MERGE_HOW[mergeSlide], last = mergeSlide === MERGE_HOW.length - 1;
  openSheet(`${sheetHead('How to play Merge', `${mergeSlide + 1} of ${MERGE_HOW.length}`)}
    <div class="kh"><span class="kh-ic">${ic(i)}</span><h3>${t}</h3><p>${d}</p></div>
    <div class="kh-dots" aria-hidden="true">${MERGE_HOW.map((_, k) => `<i class="${k === mergeSlide ? 'on' : ''}"></i>`).join('')}</div>
    <div class="row" style="gap:8px;margin-top:16px"><button class="btn ghost" style="flex:1" data-act="merge-how-step" data-d="-1" ${mergeSlide ? '' : 'disabled'}>Back</button><button class="btn primary" style="flex:2" data-act="${last ? 'merge-how-done' : 'merge-how-step'}" data-d="1">${last ? (first && !S.merge.tutorial ? 'Try a practice board' : 'Got it') : 'Next'}</button></div>`);
}
function startMerge(level, opts = {}) {
  closeSheet(true);
  const tutorial = !!opts.tutorial;
  const preset = tutorial ? [[4, 0, 0], [4, 0, 1], [2, 1, 3], [2, 2, 3]] : null; // a board where a 16 is a few merges away
  MG = { level, tutorial, st: Merge.start(ECON.merge.size, opts.seed ?? ((Math.random() * 2 ** 31) | 0), ECON.merge.fourChance, preset), history: [], undosUsed: 0, usedUndo: false, cleared: false, over: false, busy: false };
  if (opts.resume) Object.assign(MG, opts.resume);
  showScreen('merge'); renderMergePlay(); mgSave();
}

/* ---------- play ---------- */
function renderMergePlay() {
  const n = MG.st.size, E = ECON.merge, undoLeft = E.undo.perGame - MG.undosUsed;
  $('#merge').innerHTML = `<div class="rs-play-wrap mg-play">
    <header class="rs-bar"><button class="icon-btn" data-act="merge-leave" aria-label="${MG.tutorial ? 'Leave practice' : 'Save and go back'}">${ic('back')}</button><b>${MG.tutorial ? 'Practice board' : mgLevelName(MG.level)}</b><button class="icon-btn" data-act="merge-how" aria-label="How to play">${ic('info')}</button></header>
    ${MG.tutorial ? `<div class="rs-coach">${ic('bulb', 'sm')}<span>Swipe left to push the two 4s together, then keep merging until you make a ${E.tutorialTarget}. No score on this one.</span></div>`
      : `<div class="rs-hud mg-hud"><div class="rs-sc"><span>Score</span><b id="mg-score" class="num">${nf(MG.st.score)}</b></div>${MG.level === MG_ENDLESS ? `<div class="rs-sc"><span>Best tile</span><b id="mg-top" class="num">${Merge.maxTile(MG.st)}</b></div><div class="rs-sc"><span>Best</span><b class="num">${nf(S.merge.endlessBest)}</b></div>` : `<div class="rs-sc"><span>Best</span><b class="num">${nf(S.merge.bestScore)}</b></div><div class="rs-sc mg-goal"><span>Target</span>${mgTile(mgTarget(), MG.cleared ? 'won' : '')}</div>`}</div>`}
    <div class="mg-board" id="mg-board" style="--n:${n}" role="application" aria-label="Number Merge board. Swipe or use the arrow keys.">
      ${[...Array(n * n)].map(() => '<i class="mg-cell"></i>').join('')}<div class="mg-tiles" id="mg-tiles"></div>
    </div>
    ${MG.tutorial ? '' : `<div class="mg-tools"><button class="btn ghost" data-act="merge-undo" ${!MG.history.length || undoLeft <= 0 ? 'disabled' : ''}>${ic('undo', 'sm')}Undo ${E.undo.moves} moves<span class="mg-left">${undoLeft} left</span></button>${MG.level === MG_ENDLESS ? `<button class="btn ghost" data-act="merge-end">${ic('check', 'sm')}End game</button>` : `<button class="btn ghost" data-act="merge-restart">${ic('refresh', 'sm')}Restart</button>`}</div>`}
    <p class="mg-help">Swipe on the board, or use the arrow keys</p>
    <p class="sr-only" id="mg-live" aria-live="polite"></p>
  </div>`;
  mgPaintTiles(true); mgNewBest();
  mgSwipe($('#mg-board'));
}
function mgTileEl(t, cls) {
  const el = document.createElement('span'); el.className = 'mg-tile ' + (cls || ''); el.dataset.id = t.id;
  el.style.setProperty('--r', t.r); el.style.setProperty('--c', t.c);
  const [bg, fg] = mgColor(t.v); el.style.background = bg; el.style.color = fg; el.textContent = t.v;
  el.dataset.d = String(t.v).length; return el;
}
function mgPaintTiles() {
  const box = $('#mg-tiles'); if (!box) return; box.innerHTML = '';
  MG.st.tiles.forEach(t => box.appendChild(mgTileEl(t)));
  mgLabel();
}
function mgLabel() {
  const b = $('#mg-board'); if (!b) return;
  const rows = [...Array(MG.st.size)].map((_, r) => [...Array(MG.st.size)].map((_, c) => { const t = MG.st.tiles.find(x => x.r === r && x.c === c); return t ? t.v : 'empty'; }).join(', '));
  b.setAttribute('aria-description', rows.map((x, r) => `Row ${r + 1}: ${x}`).join('. '));
}
function mgMove(dir) {
  if (!MG || MG.busy || MG.over || $('#sheet').classList.contains('show')) return;
  const res = Merge.move(MG.st, dir, ECON.merge.fourChance);
  if (!res.moved) { const b = $('#mg-board'); if (b) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } return; }
  MG.history.push(MG.st); if (MG.history.length > ECON.merge.undo.moves) MG.history.shift();
  MG.st = res.state; MG.busy = true; haptic(); if (res.merges.length) sound('ok'); else sound('tap');
  const game = MG; // the board this move belongs to
  const box = $('#mg-tiles');
  // 1) slide existing tiles to their new cells
  res.slides.forEach(s => { const el = box.querySelector(`[data-id="${s.id}"]`); if (el) { el.style.setProperty('--r', s.r); el.style.setProperty('--c', s.c); } });
  // 2) after the slide: merged pairs become one tile (pop), and the new tile appears
  setTimeout(() => {
    if (MG !== game) return; // the board was closed or replaced during the slide
    res.merges.forEach(m => { m.from.forEach(id => { const el = box.querySelector(`[data-id="${id}"]`); if (el) el.remove(); }); box.appendChild(mgTileEl(m, 'merged')); });
    if (res.spawned) box.appendChild(mgTileEl(res.spawned, 'new'));
    const sc = $('#mg-score'); if (sc) { sc.textContent = nf(MG.st.score); mgNewBest(); }
    const tp = $('#mg-top'); if (tp) tp.textContent = Merge.maxTile(MG.st);
    if (res.gained && !MG.tutorial) mgFloat(`+${res.gained}`);
    mgLabel(); MG.busy = false; mgSave();
    const undoBtn = $('#merge [data-act="merge-undo"]'); if (undoBtn) undoBtn.disabled = !MG.history.length || MG.undosUsed >= ECON.merge.undo.perGame;
    const top = Merge.maxTile(MG.st);
    if (!MG.cleared && top >= mgTarget()) { MG.cleared = true; MG.busy = true; setTimeout(() => { if (MG === game) { MG.busy = false; mergeCleared(); } }, 250); return; }
    if (!Merge.canMove(MG.st)) setTimeout(mergeStuck, 300);
  }, 120);
}
// mark "New best" on the score while this game beats the saved best (the saved best only changes when a game ends)
function mgNewBest() { const s = $('#mg-score'); if (s && MG) s.parentElement.classList.toggle('nb', MG.st.score > (MG.level === MG_ENDLESS ? S.merge.endlessBest : S.merge.bestScore)); }
function mgFloat(t) {
  const s = $('#mg-score'); if (!s) return;
  const f = document.createElement('span'); f.className = 'rs-float good mg-float'; f.textContent = t;
  const a = s.getBoundingClientRect(), w = $('#merge').getBoundingClientRect();
  f.style.left = `${a.left - w.left + a.width / 2}px`; f.style.top = `${a.top - w.top + a.height / 2}px`;
  $('#merge').appendChild(f); setTimeout(() => f.remove(), 900);
}
function mgSwipe(el) {
  if (!el) return; let x0 = 0, y0 = 0, on = false;
  el.addEventListener('pointerdown', e => { on = true; x0 = e.clientX; y0 = e.clientY; el.setPointerCapture && el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointerup', e => {
    if (!on) return; on = false;
    const dx = e.clientX - x0, dy = e.clientY - y0; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    mgMove(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  });
  el.addEventListener('pointercancel', () => { on = false; });
}

/* ---------- undo (the rewarded-ad hook), out of moves, level cleared, results ---------- */
function mergeUndoSheet(stuck) {
  const E = ECON.merge, c = ECON.miniGames.boostCoins, left = E.undo.perGame - MG.undosUsed, can = MG.history.length > 0 && left > 0;
  openSheet(`${sheetHead(stuck ? 'Out of moves' : `Undo ${E.undo.moves} moves`, stuck ? `Score ${nf(MG.st.score)} · best tile ${Merge.maxTile(MG.st)}. ${can ? 'Undo and try another way?' : 'No undos left this game.'}` : `Go back ${MG.history.length} move${MG.history.length === 1 ? '' : 's'} and try another way. ${left} of ${E.undo.perGame} left this game.`)}
    ${can ? `<div class="list">
      <button class="li" id="mu-ad"><span style="color:var(--accent)">${ic('video')}</span><div style="flex:1"><div class="t">Watch a short ad · undo ${MG.history.length} move${MG.history.length === 1 ? '' : 's'}</div><div class="s">${left} undo${left === 1 ? '' : 's'} left this game</div></div>${ic('chev', 'sm')}</button>
      <button class="li" id="mu-coins" ${S.coins < c ? 'aria-disabled="true"' : ''}><span style="color:var(--coin)">${ic('coin')}</span><div style="flex:1"><div class="t">${c} coins · undo ${MG.history.length} move${MG.history.length === 1 ? '' : 's'}</div><div class="s">${S.coins < c ? `You have ${nf(S.coins)} coins` : `You have ${nf(S.coins)}`}</div></div>${ic('chev', 'sm')}</button>
    </div>` : ''}
    ${stuck ? `<button class="btn ${can ? 'ghost' : 'primary'} block" style="margin-top:14px" id="mu-end">End game and see results</button>` : ''}`, { onClose: () => { if (stuck && MG && !Merge.canMove(MG.st) && !MG.over) mergeOver(); } });
  const doUndo = () => { MG.st = MG.history[0]; MG.history = []; MG.undosUsed++; MG.usedUndo = true; closeSheet(true); renderMergePlay(); mgSave(); toast(`Undid ${ECON.merge.undo.moves} moves`); };
  const ad = $('#mu-ad'); if (ad) ad.onclick = () => { closeSheet(true); showAd(`Undo ${E.undo.moves} moves`, doUndo); };
  const co = $('#mu-coins'); if (co) co.onclick = () => { if (S.coins < c) { toast(`Not enough coins: an undo costs ${c}`); return; } closeSheet(true); spendCoins(c, `undoing ${E.undo.moves} moves`, doUndo); };
  const end = $('#mu-end'); if (end) end.onclick = () => { closeSheet(true); mergeOver(); };
}
const mergeStuck = () => { if (MG && !MG.over && !Merge.canMove(MG.st)) mergeUndoSheet(true); };
function mergeCleared() {
  if (MG.tutorial) { S.merge.tutorial = true; S.merge.intro = true; MG = null; save(); renderMergeLobby(); showScreen('merge'); toast(`You made a ${ECON.merge.tutorialTarget}. Pick a level to start.`); return; }
  const M = S.merge, lv = MG.level, replay = lv < M.unlocked, rw = Rules.mergeRewards(lv, replay), before = levelInfo().level, prev = new Set(BADGES.filter(b => b.ok()).map(b => b.id));
  M.cleared++; M.unlocked = Math.max(M.unlocked, lv + 1); M.bestTile = Math.max(M.bestTile, Merge.maxTile(MG.st));
  if (lv >= 2 && !MG.usedUndo) M.clean = true;
  S.coins += rw.coins; S.xp += rw.xp; const lg = awardMiniLeague(Rules.mergeLeague(lv));
  const after = levelInfo().level; let lvl = null;
  if (after > before) { lvl = grantLevels(before, after); if (UNLOCKS.some(u => u[0] > before && u[0] <= after)) S.pendingUnlock = { from: before, to: after }; }
  mgSave(); sound('win');
  const earned = BADGES.filter(b => b.ok() && !prev.has(b.id)), hasNext = lv + 1 < ECON.merge.targets.length;
  openSheet(`<header class="sh-head win-hero"><button class="icon-btn sh-close win-x" data-act="close-sheet" aria-label="Close">${ic('close', 'sm')}</button><div class="mg-win-tile">${mgTile(mgTarget())}</div><h2 id="sheet-title" style="font-size:26px">Level ${lv + 1} cleared</h2><div class="muted" style="font-size:14px">You reached ${mgTarget()} · score ${nf(MG.st.score)}</div></header>
    <div class="ledger"><div class="l" style="color:var(--ink);font-weight:700"><span>${replay ? 'Replay rewards' : 'First clear rewards'}</span><span><span style="color:var(--coin)">+${rw.coins} coin${rw.coins === 1 ? '' : 's'}</span> · <span style="color:var(--xp)">+${rw.xp} XP</span></span></div>${miniLeagueLine(lg)}${replay ? `<div class="l"><span>Replays pay ${Math.round(ECON.merge.replay.coinShare * 100)}% of the coins (first clear: ${Rules.mergeRewards(lv).coins})</span><span></span></div>` : ''}${lvl ? `<div class="l"><span>Level ${after} reached</span><span class="num">+${nf(lvl.coins)} coins</span></div>` : ''}</div>
    ${earned.length ? `<div class="rs-earned">${earned.map(b => `<span>${ic(b.i, 'xs')}${b.n}</span>`).join('')}</div>` : ''}
    ${!hasNext && !replay ? `<div class="sample-note" style="margin-top:10px">${ic('sparkle', 'sm')}Every level cleared. Endless is now open in the lobby.</div>` : ''}
    <div class="stack gap8" style="margin-top:16px">${hasNext ? `<button class="btn primary block" id="mc-next">Next level · reach ${ECON.merge.targets[lv + 1]}</button>` : ''}<button class="btn ${hasNext ? 'ghost' : 'primary'} block" id="mc-keep">Keep playing for a higher score</button></div>`, { onClose: () => { if (MG && !Merge.canMove(MG.st)) mergeStuck(); } });
  const nx = $('#mc-next'); if (nx) nx.onclick = () => { mergeOver(true); startMerge(lv + 1); };
  $('#mc-keep').onclick = () => { closeSheet(true); if (!Merge.canMove(MG.st)) mergeStuck(); };
  if (earned.length) setTimeout(() => toast(`Badge earned: ${earned[0].n}`), 700);
}
function mergeOver(silent) {
  if (!MG || MG.over) return;
  MG.over = true;
  const M = S.merge, score = MG.st.score, top = Merge.maxTile(MG.st), newBest = score > M.bestScore;
  const prev = new Set(BADGES.filter(b => b.ok()).map(b => b.id)), endless = MG.level === MG_ENDLESS, newEndless = endless && score > M.endlessBest;
  M.games++; M.bestScore = Math.max(M.bestScore, score); M.bestTile = Math.max(M.bestTile, top); M.game = null;
  let rw = null, lvl = null, after = 0;
  if (endless && !silent) { // Endless pays when a game ends (not when it's restarted)
    rw = Rules.mergeEndlessRewards(score, top); rw.lg = awardMiniLeague(Rules.mergeLeague(MG_ENDLESS, score)); M.endlessGames++; M.endlessBest = Math.max(M.endlessBest, score);
    const before = levelInfo().level; S.coins += rw.coins; S.xp += rw.xp; after = levelInfo().level;
    if (after > before) { lvl = grantLevels(before, after); if (UNLOCKS.some(u => u[0] > before && u[0] <= after)) S.pendingUnlock = { from: before, to: after }; }
  }
  save();
  if (silent) return;
  const earned = BADGES.filter(b => b.ok() && !prev.has(b.id));
  openSheet(`<header class="sh-head win-hero"><button class="icon-btn sh-close win-x" data-act="close-sheet" aria-label="Close">${ic('close', 'sm')}</button><div class="mg-win-tile">${mgTile(top)}</div><h2 id="sheet-title" style="font-size:26px">${nf(score)} points</h2><div class="muted" style="font-size:14px">${endless ? `${newEndless ? 'New Endless best · ' : ''}Endless` : `${newBest ? 'New best score · ' : ''}Level ${MG.level + 1} · ${MG.cleared ? 'cleared' : `target ${mgTarget()} not reached`}`}</div></header>
    <div class="statgrid" style="margin:4px 0 10px"><div class="stat"><span>Best tile</span><b class="num">${top}</b><small>this game</small></div><div class="stat"><span>Moves</span><b class="num">${MG.st.moves}</b><small>${MG.undosUsed} undo${MG.undosUsed === 1 ? '' : 's'}</small></div><div class="stat"><span>${endless ? 'Endless best' : 'Best score'}</span><b class="num">${nf(endless ? M.endlessBest : M.bestScore)}</b><small>all games</small></div></div>
    ${endless ? `<div class="ledger">${endlessRewardLine(rw, ECON.merge.endless.minScore)}
      <div class="l"><span>Coins: 1 per ${nf(ECON.merge.endless.coinsPer)} points (up to ${ECON.merge.endless.coinCap})</span><span class="num">+${rw.coins}</span></div><div class="l"><span>XP: by your biggest tile (${top})</span><span class="num">+${rw.xp}</span></div>${miniLeagueLine(rw.lg)}${lvl ? `<div class="l"><span>Level ${after} reached</span><span class="num">+${nf(lvl.coins)} coins</span></div>` : ''}</div>`
      : MG.cleared ? '' : `<div class="sample-note">${ic('info', 'sm')}Coins and XP come with clearing the level. Reach ${mgTarget()} next time.</div>`}
    ${earned.length ? `<div class="rs-earned">${earned.map(b => `<span>${ic(b.i, 'xs')}${b.n}</span>`).join('')}</div>` : ''}
    <div class="row" style="gap:8px;margin-top:16px"><button class="btn ghost" style="flex:1" id="mo-done">Done</button><button class="btn primary" style="flex:2" id="mo-again">${ic('refresh', 'sm')}${endless ? 'Play Endless again' : `Play level ${MG.level + 1} again`}</button></div>`, { onClose: () => renderMergeLobby() });
  const lv = MG.level;
  $('#mo-again').onclick = () => { closeSheet(true); startMerge(lv); };
  $('#mo-done').onclick = () => { closeSheet(true); MG = null; renderMergeLobby(); };
}
document.addEventListener('keydown', e => {
  if (!$('#merge').classList.contains('active') || !MG || $('#sheet').classList.contains('show')) return;
  const d = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' }[e.key];
  if (d) { e.preventDefault(); mgMove(d); }
});

ACTIONS['merge-open'] = () => openMerge();
ACTIONS['merge-back'] = () => { MG = null; showTab('games'); };
ACTIONS['merge-leave'] = () => { if (MG && MG.tutorial) { MG = null; renderMergeLobby(); return; } mgSave(); MG = null; renderMergeLobby(); };
ACTIONS['merge-how'] = () => { mergeSlide = 0; mergeHow(false); };
ACTIONS['merge-how-step'] = t => { mergeSlide = Math.max(0, Math.min(MERGE_HOW.length - 1, mergeSlide + +t.dataset.d)); mergeHow(mergeHowFirst); };
ACTIONS['merge-how-done'] = () => { closeSheet(true); S.merge.intro = true; save(); if (mergeHowFirst && !S.merge.tutorial) startMerge(0, { tutorial: true, seed: 7 }); };
ACTIONS['merge-level'] = t => {
  const lv = +t.dataset.l, g = S.merge.game;
  if (!S.merge.tutorial) { startMerge(0, { tutorial: true, seed: 7 }); return; }
  if (g && g.st.moves > 0) confirmSheet({ title: 'Start a new board?', body: `Your ${mgLevelName(g.level)} board (score ${nf(g.st.score)}) is saved under Continue. Starting Level ${lv + 1} replaces it.`, ok: 'Start new board', onOk: () => startMerge(lv) });
  else startMerge(lv);
};
ACTIONS['merge-continue'] = () => { const g = S.merge.game; if (!g) return; startMerge(g.level, { resume: { st: g.st, history: g.history || [], undosUsed: g.undosUsed || 0, usedUndo: !!g.usedUndo, cleared: !!g.cleared } }); };
ACTIONS['merge-endless'] = () => {
  if (!mergeAllCleared()) return;
  const g = S.merge.game;
  if (g && g.st.moves > 0 && g.level !== MG_ENDLESS) confirmSheet({ title: 'Start an Endless board?', body: `Your ${mgLevelName(g.level)} board (score ${nf(g.st.score)}) is saved under Continue. Starting Endless replaces it.`, ok: 'Start Endless', onOk: () => startMerge(MG_ENDLESS) });
  else if (g && g.level === MG_ENDLESS) ACTIONS['merge-continue']();
  else startMerge(MG_ENDLESS);
};
ACTIONS['merge-undo'] = () => { if (MG && !MG.busy) mergeUndoSheet(false); };
ACTIONS['merge-end'] = () => { if (!MG || MG.over || MG.busy || MG.level !== MG_ENDLESS) return; const sc = MG.st.score; endEndlessSheet(sc, Rules.mergeEndlessRewards(sc, Merge.maxTile(MG.st)), Rules.mergeLeague(MG_ENDLESS, sc), ECON.merge.endless.minScore, () => mergeOver()); };
ACTIONS['merge-restart'] = () => confirmSheet({ title: MG.level === MG_ENDLESS ? 'Restart Endless?' : 'Restart this level?', body: MG.level === MG_ENDLESS ? 'You get a fresh board. A restarted board counts as a game but pays no rewards.' : 'You get a fresh board. This board counts as a finished game.', ok: 'Restart', onOk: () => { const lv = MG.level; mergeOver(true); startMerge(lv); } });
