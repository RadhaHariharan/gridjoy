/* Number Match (mini-game 3): lobby with levels, stats and badges, how to play, a tutorial board, play, Extra row, results. */
/* Levels: clear the whole board (ECON.match.levels = [rows, adds]); clearing a level pays Rules.matchRewards and opens the
   next; Endless (after every level) refills the board and pays by score. Stuck with no adds left: the PRD's Extra row hook,
   one more "add numbers" for an ad or ECON.miniGames.boostCoins, up to extra.perGame a game. The board in progress is
   saved in S.match.game for Continue. */
let MT = null;
const MT_ENDLESS = -1;
const matchOpen = () => { const g = MINI.find(x => x.id === 'match'); return levelInfo().level >= g.lvl || S.unlockedEarly.match; };
const matchAllCleared = () => S.match.unlocked >= ECON.match.levels.length;
const mtLevelName = lv => lv === MT_ENDLESS ? 'Endless' : `Level ${lv + 1}`;
const mtSave = () => { S.match.game = MT && !MT.tutorial && !MT.over ? { level: MT.level, b: MT.b, adds: MT.adds, hints: MT.hints, extras: MT.extras, score: MT.score, rows: MT.rows, seed: MT.seed } : null; save(); };
const mtArt = () => [1, 9, 0, 5, 5, 3, 7, 2, 8].concat([4, 0, 6, 0, 1, 1, 9, 0, 3]).map(v => `<i class="${v ? '' : 'gone'}">${v || ''}</i>`).join('');

/* ---------- lobby ---------- */
function renderMatchLobby() {
  const M = S.match, E = ECON.match, g = M.game, badges = BADGES.filter(b => b.id.startsWith('match')), all = matchAllCleared();
  $('#match').innerHTML = `<div class="scroll">${appbar({ title: 'Number Match', sub: `Mini-game · unlocks at Level ${MINI.find(x => x.id === 'match').lvl}`, left: `<button class="icon-btn ab-back" data-act="match-back" aria-label="Back to Games">${ic('back')}</button>`, right: `<button class="icon-btn filled" data-act="match-how" aria-label="How to play">${ic('info')}</button>` })}<div class="rs-lobby">
    <section class="rs-hero">
      <div class="mt-hero-art" aria-hidden="true">${mtArt()}</div>
      <p>Pair numbers that are equal or add up to 10. Clear every number on the board to win a level.</p>
      ${g ? `<div class="mg-continue"><div><span class="ac-eyebrow">In progress</span><b>${mtLevelName(g.level)}</b><span>Score ${nf(g.score)} · ${Match.left(g.b)} numbers left</span></div><button class="btn primary sm" data-act="match-continue">Continue</button></div>` : ''}
    </section>
    <section class="card pad20"><div class="between"><h2 class="h-sec">Levels</h2><span class="muted num" style="font-size:12.5px">${all ? 'All cleared · Endless open' : `${M.unlocked} of ${E.levels.length} cleared`}</span></div>
      <div class="mg-levels">${E.levels.map(([rows, adds], k) => { const done = k < M.unlocked, open = k <= M.unlocked, rw = Rules.matchRewards(k, done);
        return `<button class="mg-level ${done ? 'done' : open ? 'next' : 'locked'}" ${open ? `data-act="match-level" data-l="${k}"` : 'aria-disabled="true"'} aria-label="Level ${k + 1}: ${rows} rows, ${done ? 'cleared' : open ? 'ready' : 'locked'}">
          <span class="mt-chip">${rows}×9</span><span class="mg-level-txt"><b>Level ${k + 1}</b><span>${rows} rows, ${adds} adds · ${done ? 'replay ' : ''}+${rw.coins} coin${rw.coins === 1 ? '' : 's'}, +${rw.xp} XP</span></span>${done ? `<span class="ac-pill done">${ic('check', 'xs')}Cleared</span>` : open ? `<span class="ac-pill lvl" style="--lvl:var(--accent)">Play</span>` : ic('lock', 'sm')}</button>`; }).join('')}
        <button class="mg-level endless ${all ? 'next' : 'locked'}" ${all ? 'data-act="match-endless"' : 'aria-disabled="true"'} aria-label="Endless: ${all ? 'the board refills, beat your best' : 'clear all levels to unlock'}"><span class="mg-chip mg-inf" aria-hidden="true">∞</span><span class="mg-level-txt"><b>Endless</b><span>${all ? `The board refills. Play until you're stuck or tap End${M.endlessBest ? ` · best ${nf(M.endlessBest)}` : ''}` : `Clear all ${E.levels.length} levels to unlock`}</span></span>${all ? `<span class="ac-pill lvl" style="--lvl:var(--accent)">Play</span>` : ic('lock', 'sm')}</button></div>
      <p class="mg-note">Full coins and XP the first time you clear a level; replays pay ${Math.round(E.replay.coinShare * 100)}% of the coins and ${E.replay.xp} XP. Every level is checked to be clearable.</p>
    </section>
    <section class="card pad20"><div class="between"><h2 class="h-sec">Your stats</h2><span class="muted" style="font-size:12.5px">${M.games} game${M.games === 1 ? '' : 's'}</span></div>
      <div class="rs-stat-grid"><div><b class="num">${nf(M.bestScore)}</b><span>Best score</span></div><div><b class="num">${M.rowsBest}</b><span>Most rows</span></div><div><b class="num">${M.cleared}</b><span>Levels won</span></div><div><b class="num">${M.games}</b><span>Games</span></div></div>
    </section>
    <section class="card pad20"><div class="between"><h2 class="h-sec">Match badges</h2><span class="muted num" style="font-size:12.5px">${badges.filter(b => b.ok()).length} / ${badges.length}</span></div>
      <div class="rs-badges">${badges.map(b => { const ok = b.ok(); return `<button class="rs-badge mt-badge ${ok ? 'on' : ''}" data-act="badge" data-id="${b.id}" aria-label="${b.n}, ${ok ? 'earned' : 'not earned yet'}"><span>${ic(ok ? b.i : 'lock', 'sm')}</span><b>${b.n}</b><em>${b.d}</em></button>`; }).join('')}</div>
    </section>
    <section class="card pad20 rs-rules"><h2 class="h-sec" style="margin-bottom:8px">Scoring and help</h2>
      <div class="rs-rule"><span>Each pair</span><b>+${E.points.pair}</b></div><div class="rs-rule"><span>A row cleared</span><b>+${E.points.row}</b></div><div class="rs-rule"><span>The whole board cleared</span><b>+${E.points.clear}</b></div>
      <div class="rs-rule"><span>Hints (show a pair)</span><b>${E.hints} free a game</b></div><div class="rs-rule"><span>Extra row when you're out of adds</span><b>an ad or ${ECON.miniGames.boostCoins} coins · up to ${E.extra.perGame}</b></div>
    </section>
  </div></div>`;
}
function openMatch() {
  if (!matchOpen()) return;
  showScreen('match'); renderMatchLobby();
  if (!S.match.intro) { matchSlide = 0; matchHow(true); }
}

/* ---------- how to play (3 slides) and the tutorial ---------- */
const MATCH_HOW = [
  ['plus', 'Pair the numbers', 'Tap two numbers that are equal (4 and 4) or add up to 10 (3 and 7). Both disappear.'],
  ['grid', 'Nothing in between', 'A pair must touch along a row, a column or a diagonal, or in reading order, where the end of one row runs on to the start of the next. Only cleared cells may be between them.'],
  ['refresh', 'Out of pairs?', `Add numbers: every number left is copied to the end of the board. Each level has a few adds; when they run out, get an Extra row for an ad or ${ECON.miniGames.boostCoins} coins.`]
];
let matchSlide = 0, matchHowFirst = false;
function matchHow(first) {
  matchHowFirst = first;
  const [i, t, d] = MATCH_HOW[matchSlide], last = matchSlide === MATCH_HOW.length - 1;
  openSheet(`${sheetHead('How to play Match', `${matchSlide + 1} of ${MATCH_HOW.length}`)}
    <div class="kh"><span class="kh-ic">${ic(i)}</span><h3>${t}</h3><p>${d}</p></div>
    <div class="kh-dots" aria-hidden="true">${MATCH_HOW.map((_, k) => `<i class="${k === matchSlide ? 'on' : ''}"></i>`).join('')}</div>
    <div class="row" style="gap:8px;margin-top:16px"><button class="btn ghost" style="flex:1" data-act="match-how-step" data-d="-1" ${matchSlide ? '' : 'disabled'}>Back</button><button class="btn primary" style="flex:2" data-act="${last ? 'match-how-done' : 'match-how-step'}" data-d="1">${last ? (first && !S.match.tutorial ? 'Try a practice board' : 'Got it') : 'Next'}</button></div>`);
}
function startMatch(level, opts = {}) {
  closeSheet(true);
  const E = ECON.match, tutorial = !!opts.tutorial, seed = opts.seed ?? ((Math.random() * 2 ** 31) | 0);
  const [rows, adds] = tutorial ? [2, 1] : level === MT_ENDLESS ? [E.endless.rows, E.endless.adds] : E.levels[level];
  // the tutorial board can be cleared with obvious pairs in reading order
  const b = tutorial ? [1, 9, 5, 5, 3, 7, 2, 8, 4, 6, 6, 4, 7, 3, 9, 1, 2, 8] : (Match.generate(rows, adds, seed) || { board: [...Array(rows * Match.W)].map((_, k) => 1 + (k % 9)) }).board;
  MT = { level, tutorial, seed, b, adds, hints: E.hints, extras: 0, score: 0, rows: 0, sel: -1, over: false, busy: false };
  if (opts.resume) Object.assign(MT, opts.resume);
  showScreen('match'); renderMatchPlay(); mtSave();
}

/* ---------- play ---------- */
function renderMatchPlay() {
  const E = ECON.match, endless = MT.level === MT_ENDLESS;
  $('#match').innerHTML = `<div class="rs-play-wrap mt-play">
    <header class="rs-bar"><button class="icon-btn" data-act="match-leave" aria-label="${MT.tutorial ? 'Leave practice' : 'Save and go back'}">${ic('back')}</button><b>${MT.tutorial ? 'Practice board' : mtLevelName(MT.level)}</b><button class="icon-btn" data-act="match-how" aria-label="How to play">${ic('info')}</button></header>
    ${MT.tutorial ? `<div class="rs-coach">${ic('bulb', 'sm')}<span>Tap 1, then 9 next to it: they add up to 10. Then 5 and 5. Keep pairing until the board is empty.</span></div>`
      : `<div class="rs-hud mg-hud"><div class="rs-sc"><span>Score</span><b id="mt-score" class="num">${nf(MT.score)}</b></div><div class="rs-sc"><span>Left</span><b id="mt-left" class="num">${Match.left(MT.b)}</b></div><div class="rs-sc"><span>${endless ? 'Best' : 'Adds left'}</span><b id="mt-adds" class="num">${endless ? nf(S.match.endlessBest) : MT.adds}</b></div></div>`}
    <div class="mt-board-wrap" id="mt-wrap"><div class="mt-board" id="mt-board" role="grid" aria-label="Number Match board"></div></div>
    ${MT.tutorial ? '' : `<div class="mt-tools ${endless ? 'endless' : ''}"><button class="btn ghost" data-act="match-add" ${MT.adds > 0 ? '' : 'disabled'}>${ic('plus', 'sm')}Add numbers<span class="mg-left">${MT.adds} left</span></button><button class="btn ghost" data-act="match-hint" ${MT.hints > 0 ? '' : 'disabled'}>${ic('bulb', 'sm')}Hint<span class="mg-left">${MT.hints}</span></button>${endless ? `<button class="btn ghost mt-end" data-act="match-end">${ic('check', 'sm')}End game</button>` : `<button class="btn ghost mt-restart" data-act="match-restart" aria-label="Restart">${ic('refresh', 'sm')}</button>`}</div>`}
    <p class="sr-only" id="mt-live" aria-live="polite"></p>
  </div>`;
  mtPaint();
}
function mtPaint(flash, way) { // flash: hint cells; way: numbers in the way of a pair
  const el = $('#mt-board'); if (!el) return;
  el.innerHTML = MT.b.map((v, i) => `<button class="mt-c ${v ? '' : 'gone'} ${i === MT.sel ? 'sel' : ''} ${flash && flash.includes(i) ? 'hint' : ''} ${way && way.includes(i) ? 'way' : ''}" data-act="match-cell" data-i="${i}" aria-label="${v ? `Number ${v}, row ${Match.rowOf(i) + 1}, column ${Match.colOf(i) + 1}${i === MT.sel ? ', selected' : ''}` : 'cleared'}" ${v ? '' : 'tabindex="-1" aria-hidden="true"'}>${v || ''}</button>`).join('');
  const s = $('#mt-score'); if (s) { s.textContent = nf(MT.score); s.parentElement.classList.toggle('nb', MT.level === MT_ENDLESS && MT.score > S.match.endlessBest); }
  const l = $('#mt-left'); if (l) l.textContent = Match.left(MT.b);
  const a = $('#mt-adds'); if (a && MT.level !== MT_ENDLESS) a.textContent = MT.adds;
  const ab = $('#match [data-act="match-add"]'); if (ab) { ab.disabled = MT.adds <= 0; ab.querySelector('.mg-left').textContent = `${MT.adds} left`; }
  const hb = $('#match [data-act="match-hint"]'); if (hb) { hb.disabled = MT.hints <= 0; hb.querySelector('.mg-left').textContent = MT.hints; }
}
const mtSay = t => { const l = $('#mt-live'); if (l) l.textContent = t; };
function mtTap(i) {
  if (!MT || MT.busy || MT.over || !MT.b[i]) return;
  if (MT.sel < 0 || MT.sel === i) { MT.sel = MT.sel === i ? -1 : i; mtPaint(); return; }
  const a = MT.sel;
  if (!Match.canPair(MT.b, a, i)) {
    const way = Match.fits(MT.b[a], MT.b[i]) ? Match.blockers(MT.b, a, i) : null, nums = way && way.map(k => MT.b[k]);
    const why = way ? `${nums.length > 3 ? `${nums.length} numbers are` : `${nums.slice(0, -1).join(', ')}${nums.length > 1 ? ' and ' : ''}${nums[nums.length - 1]} ${nums.length > 1 ? 'are' : 'is'}`} in the way. Clear ${nums.length > 1 ? 'them' : 'it'} first.` : `${MT.b[a]} and ${MT.b[i]} are not equal and don't add up to 10`;
    const c = $(`#mt-board [data-i="${i}"]`); if (c) { c.classList.remove('no'); void c.offsetWidth; c.classList.add('no'); }
    haptic('bad'); mtSay(why); toast(why);
    if (way) { MT.sel = -1; setTimeout(() => mtPaint(null, way), 260); const game = MT; setTimeout(() => { if (MT === game && !MT.busy) mtPaint(); }, 1800); }
    else { MT.sel = i; setTimeout(mtPaint, 260); }
    return;
  }
  // clear the pair: fade both, then remove any fully cleared rows
  MT.busy = true; haptic(); sound('ok');
  [a, i].forEach(k => { const c = $(`#mt-board [data-i="${k}"]`); if (c) c.classList.add('pop'); });
  const game = MT;
  setTimeout(() => {
    if (MT !== game) return;
    const E = ECON.match, res = Match.pair(MT.b, a, i);
    MT.b = res.board; MT.sel = -1; MT.score += E.points.pair + res.rows * E.points.row; MT.rows += res.rows; MT.busy = false;
    if (res.rows && !MT.tutorial) { toast(`Row cleared · +${E.points.row}`); }
    mtSay(`Pair cleared${res.rows ? `, ${res.rows} row${res.rows > 1 ? 's' : ''} removed` : ''}`);
    if (!Match.left(MT.b)) { mtBoardCleared(); return; }
    mtPaint(); mtSave(); mtCheckStuck();
  }, 180);
}
function mtCheckStuck() {
  if (Match.findPair(MT.b)) return;
  if (MT.adds > 0) { toast('No pairs left: add numbers'); const ab = $('#match [data-act="match-add"]'); if (ab) { ab.classList.remove('pulse'); void ab.offsetWidth; ab.classList.add('pulse'); } return; }
  setTimeout(() => mtStuck(), 250);
}
function mtAdd() {
  if (!MT || MT.adds <= 0 || MT.busy) return;
  MT.adds--; MT.b = Match.addNumbers(MT.b); MT.sel = -1; sound('tap');
  mtPaint(); mtSave(); mtSay('Numbers added to the end of the board');
  const w = $('#mt-wrap'); if (w) w.scrollTo({ top: w.scrollHeight, behavior: 'smooth' });
  mtCheckStuck();
}
function mtStuck() {
  if (!MT || MT.over || Match.findPair(MT.b) || MT.adds > 0) return;
  const E = ECON.match, c = ECON.miniGames.boostCoins, left = E.extra.perGame - MT.extras, can = left > 0;
  openSheet(`${sheetHead('Out of pairs', `Score ${nf(MT.score)} · ${Match.left(MT.b)} numbers left. ${can ? 'Add one more row of numbers?' : 'No extra rows left this game.'}`)}
    ${can ? `<div class="list">
      <button class="li" id="mx-ad"><span style="color:var(--accent)">${ic('video')}</span><div style="flex:1"><div class="t">Watch a short ad · Extra row</div><div class="s">${left} extra row${left === 1 ? '' : 's'} left this game</div></div>${ic('chev', 'sm')}</button>
      <button class="li" id="mx-coins" ${S.coins < c ? 'aria-disabled="true"' : ''}><span style="color:var(--coin)">${ic('coin')}</span><div style="flex:1"><div class="t">${c} coins · Extra row</div><div class="s">You have ${nf(S.coins)}</div></div>${ic('chev', 'sm')}</button></div>` : ''}
    <button class="btn ${can ? 'ghost' : 'primary'} block" style="margin-top:14px" id="mx-end">End game and see results</button>`, { onClose: () => { if (MT && !MT.over && !Match.findPair(MT.b) && MT.adds <= 0) matchOver(); } });
  const extra = () => { MT.extras++; MT.usedExtra = true; MT.adds++; closeSheet(true); mtAdd(); toast('Extra row added'); };
  const ad = $('#mx-ad'); if (ad) ad.onclick = () => { closeSheet(true); showAd('An extra row', extra); };
  const co = $('#mx-coins'); if (co) co.onclick = () => { if (S.coins < c) { toast(`Not enough coins: an extra row costs ${c}`); return; } closeSheet(true); spendCoins(c, 'an extra row', extra); };
  $('#mx-end').onclick = () => { closeSheet(true); matchOver(); };
}
function mtHint() {
  if (!MT || MT.hints <= 0 || MT.busy) return;
  const p = Match.findPair(MT.b);
  if (!p) { toast(MT.adds > 0 ? 'No pairs: add numbers' : 'No pairs left'); return; }
  MT.hints--; MT.sel = -1; mtPaint(p); mtSave(); mtSay(`Try ${MT.b[p[0]]} and ${MT.b[p[1]]}`);
  const c = $(`#mt-board [data-i="${p[0]}"]`); if (c) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  setTimeout(() => { if (MT) mtPaint(); }, 1600);
}
function mtBoardCleared() {
  const E = ECON.match;
  MT.score += E.points.clear;
  if (MT.tutorial) { S.match.tutorial = true; S.match.intro = true; MT = null; save(); renderMatchLobby(); showScreen('match'); toast('Board cleared. Pick a level to start.'); return; }
  if (MT.level === MT_ENDLESS) { // Endless: the board refills with fresh rows
    MT.b = Match.generate(E.endless.refill, 0, (Math.random() * 2 ** 31) | 0)?.board || [...Array(E.endless.refill * Match.W)].map(() => 1 + ((Math.random() * 9) | 0));
    toast(`Board cleared · +${E.points.clear}. New rows!`); mtPaint(); mtSave(); mtCheckStuck(); return;
  }
  matchCleared();
}
function matchCleared() {
  const M = S.match, lv = MT.level, replay = lv < M.unlocked, rw = Rules.matchRewards(lv, replay), before = levelInfo().level, prev = new Set(BADGES.filter(b => b.ok()).map(b => b.id));
  M.cleared++; M.unlocked = Math.max(M.unlocked, lv + 1); M.bestScore = Math.max(M.bestScore, MT.score); M.rowsBest = Math.max(M.rowsBest, MT.rows); M.games++;
  if (lv >= 2 && !MT.usedExtra) M.clean = true;
  S.coins += rw.coins; S.xp += rw.xp; const lg = awardMiniLeague(Rules.matchLeague(lv));
  const after = levelInfo().level; let lvl = null;
  if (after > before) { lvl = grantLevels(before, after); if (UNLOCKS.some(u => u[0] > before && u[0] <= after)) S.pendingUnlock = { from: before, to: after }; }
  MT.over = true; M.game = null; save(); sound('win');
  const earned = BADGES.filter(b => b.ok() && !prev.has(b.id)), hasNext = lv + 1 < ECON.match.levels.length;
  openSheet(`<header class="sh-head win-hero"><button class="icon-btn sh-close win-x" data-act="close-sheet" aria-label="Close">${ic('close', 'sm')}</button><div class="win-badge mt-win">${ic('check')}</div><h2 id="sheet-title" style="font-size:26px">Level ${lv + 1} cleared</h2><div class="muted" style="font-size:14px">Board cleared · score ${nf(MT.score)} · ${MT.rows} row${MT.rows === 1 ? '' : 's'}</div></header>
    <div class="ledger"><div class="l" style="color:var(--ink);font-weight:700"><span>${replay ? 'Replay rewards' : 'First clear rewards'}</span><span><span style="color:var(--coin)">+${rw.coins} coin${rw.coins === 1 ? '' : 's'}</span> · <span style="color:var(--xp)">+${rw.xp} XP</span></span></div>${miniLeagueLine(lg)}${lvl ? `<div class="l"><span>Level ${after} reached</span><span class="num">+${nf(lvl.coins)} coins</span></div>` : ''}</div>
    ${earned.length ? `<div class="rs-earned">${earned.map(b => `<span>${ic(b.i, 'xs')}${b.n}</span>`).join('')}</div>` : ''}
    ${!hasNext && !replay ? `<div class="sample-note" style="margin-top:10px">${ic('sparkle', 'sm')}Every level cleared. Endless is now open in the lobby.</div>` : ''}
    <div class="row" style="gap:8px;margin-top:16px"><button class="btn ghost" style="flex:1" id="mc2-done">Done</button>${hasNext ? `<button class="btn primary" style="flex:2" id="mc2-next">Next level</button>` : `<button class="btn primary" style="flex:2" id="mc2-done2">Back to levels</button>`}</div>`, { onClose: () => { MT = null; renderMatchLobby(); } });
  const done = () => { closeSheet(true); MT = null; renderMatchLobby(); };
  $('#mc2-done').onclick = done; const d2 = $('#mc2-done2'); if (d2) d2.onclick = done;
  const nx = $('#mc2-next'); if (nx) nx.onclick = () => startMatch(lv + 1);
  if (earned.length) setTimeout(() => toast(`Badge earned: ${earned[0].n}`), 700);
}
function matchOver(silent) {
  if (!MT || MT.over) return;
  MT.over = true;
  const M = S.match, endless = MT.level === MT_ENDLESS, prev = new Set(BADGES.filter(b => b.ok()).map(b => b.id)), newBest = endless ? MT.score > M.endlessBest : MT.score > M.bestScore;
  M.games++; M.bestScore = Math.max(M.bestScore, MT.score); M.rowsBest = Math.max(M.rowsBest, MT.rows); M.game = null;
  let rw = null, lvl = null, after = 0;
  if (endless && !silent) {
    rw = Rules.matchEndlessRewards(MT.score); rw.lg = awardMiniLeague(Rules.matchLeague(MT_ENDLESS, MT.score)); M.endlessGames++; M.endlessBest = Math.max(M.endlessBest, MT.score);
    const before = levelInfo().level; S.coins += rw.coins; S.xp += rw.xp; after = levelInfo().level;
    if (after > before) { lvl = grantLevels(before, after); if (UNLOCKS.some(u => u[0] > before && u[0] <= after)) S.pendingUnlock = { from: before, to: after }; }
  }
  save();
  if (silent) return;
  const earned = BADGES.filter(b => b.ok() && !prev.has(b.id)), lv = MT.level;
  openSheet(`<header class="sh-head win-hero"><button class="icon-btn sh-close win-x" data-act="close-sheet" aria-label="Close">${ic('close', 'sm')}</button><div class="win-badge mt-win">${ic('grid')}</div><h2 id="sheet-title" style="font-size:26px">${nf(MT.score)} points</h2><div class="muted" style="font-size:14px">${newBest ? 'New best · ' : ''}${mtLevelName(lv)}${endless ? '' : ` · ${Match.left(MT.b)} numbers were left`}</div></header>
    <div class="statgrid" style="margin:4px 0 10px"><div class="stat"><span>Rows cleared</span><b class="num">${MT.rows}</b><small>this game</small></div><div class="stat"><span>Extra rows</span><b class="num">${MT.extras}</b><small>used</small></div><div class="stat"><span>${endless ? 'Endless best' : 'Best score'}</span><b class="num">${nf(endless ? M.endlessBest : M.bestScore)}</b><small>all games</small></div></div>
    ${endless ? `<div class="ledger">${endlessRewardLine(rw, ECON.match.endless.minScore)}${miniLeagueLine(rw.lg)}${lvl ? `<div class="l"><span>Level ${after} reached</span><span class="num">+${nf(lvl.coins)} coins</span></div>` : ''}</div>`
      : `<div class="sample-note">${ic('info', 'sm')}Coins, XP and League points come with clearing the board. Try the level again.</div>`}
    ${earned.length ? `<div class="rs-earned">${earned.map(b => `<span>${ic(b.i, 'xs')}${b.n}</span>`).join('')}</div>` : ''}
    <div class="row" style="gap:8px;margin-top:16px"><button class="btn ghost" style="flex:1" id="mo2-done">Done</button><button class="btn primary" style="flex:2" id="mo2-again">${ic('refresh', 'sm')}${endless ? 'Play Endless again' : `Play level ${lv + 1} again`}</button></div>`, { onClose: () => { MT = null; renderMatchLobby(); } });
  $('#mo2-again').onclick = () => startMatch(lv);
  $('#mo2-done').onclick = () => { closeSheet(true); MT = null; renderMatchLobby(); };
}

ACTIONS['match-open'] = () => openMatch();
ACTIONS['match-back'] = () => { MT = null; showTab('games'); };
ACTIONS['match-leave'] = () => { if (MT && !MT.tutorial) mtSave(); MT = null; renderMatchLobby(); };
ACTIONS['match-how'] = () => { matchSlide = 0; matchHow(false); };
ACTIONS['match-how-step'] = t => { matchSlide = Math.max(0, Math.min(MATCH_HOW.length - 1, matchSlide + +t.dataset.d)); matchHow(matchHowFirst); };
ACTIONS['match-how-done'] = () => { closeSheet(true); S.match.intro = true; save(); if (matchHowFirst && !S.match.tutorial) startMatch(0, { tutorial: true }); };
ACTIONS['match-level'] = t => {
  const lv = +t.dataset.l, g = S.match.game;
  if (!S.match.tutorial) { startMatch(0, { tutorial: true }); return; }
  if (g && g.score > 0) confirmSheet({ title: 'Start a new board?', body: `Your ${mtLevelName(g.level)} board (score ${nf(g.score)}) is saved under Continue. Starting ${mtLevelName(lv)} replaces it.`, ok: 'Start new board', onOk: () => startMatch(lv) });
  else startMatch(lv);
};
ACTIONS['match-endless'] = () => {
  if (!matchAllCleared()) return;
  const g = S.match.game;
  if (g && g.level === MT_ENDLESS) { ACTIONS['match-continue'](); return; }
  if (g && g.score > 0) confirmSheet({ title: 'Start an Endless board?', body: `Your ${mtLevelName(g.level)} board (score ${nf(g.score)}) is saved under Continue. Starting Endless replaces it.`, ok: 'Start Endless', onOk: () => startMatch(MT_ENDLESS) });
  else startMatch(MT_ENDLESS);
};
ACTIONS['match-continue'] = () => { const g = S.match.game; if (!g) return; startMatch(g.level, { resume: { b: g.b, adds: g.adds, hints: g.hints, extras: g.extras, score: g.score, rows: g.rows, seed: g.seed, usedExtra: g.extras > 0 } }); };
ACTIONS['match-end'] = () => { if (!MT || MT.over || MT.busy || MT.level !== MT_ENDLESS) return; endEndlessSheet(MT.score, Rules.matchEndlessRewards(MT.score), Rules.matchLeague(MT_ENDLESS, MT.score), ECON.match.endless.minScore, () => matchOver()); };
ACTIONS['match-cell'] = t => mtTap(+t.dataset.i);
ACTIONS['match-add'] = () => mtAdd();
ACTIONS['match-hint'] = () => mtHint();
ACTIONS['match-restart'] = () => confirmSheet({ title: MT.level === MT_ENDLESS ? 'Restart Endless?' : 'Restart this level?', body: 'You get a fresh board. A restarted board counts as a game but pays no rewards.', ok: 'Restart', onOk: () => { const lv = MT.level; matchOver(true); startMatch(lv); } });
