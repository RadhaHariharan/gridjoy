/* Mini-game kit: the shared lobby, how to play, levels + Endless, play shell, the PRD's rewarded hook, level cleared, results,
   saving and Continue for Nonogram, Coin Drop Merge, Kakuro, Number Path, Tap in Order and Hidden Sum.
   Each game registers MK_GAMES[id] = { …definition } (see mkRegister); numbers come from ECON[id], formulas from Rules.mini*.
   The game owns its board (make/board/paint/bind) and tells the kit what happened: mkMoved() after a move (the kit asks
   def.check for 'win' / 'lose'), mkMistake() for a wrong move. The kit pays rewards, keeps stats and saves the game.
   A definition:
     short, unit, intro, art(), how() [3 × [icon, title, text]], chip(k), levelSub(k), endlessSub, endsWhen,
     stats(M) [4 × [value, label]], rules() [[label, value]], hookName, hookBtn (a short label for the tool button), hookSub, hookOnLoss (bool), double (Tap: the hook doubles coins),
     make(level, seed) → st, tutorial() → st, coach, board(MK) → html, bind(MK), paint(MK), hud(MK) [3 × [label, value, id?]],
     tools(MK) → html, help(MK), check(MK) → 'win' | 'lose' | null, cells(st) (for points), points(MK) (optional override),
     hook(MK) (apply the hook in play), hookReady(MK), rescue(MK) (apply after a loss), lostTitle(MK), lostText(MK),
     timed (the kit runs MK.ms), onWin(MK, M), onOver(MK, M), resultStats(MK) [3 × [label, value, small]], solve(MK) (Dev). */
const MK_GAMES = {};
const MK_IDS = ['nono', 'coin', 'kakuro', 'path', 'tap', 'sum'];
const MK_ENDLESS = -1;
let MK = null, mkSlide = 0, mkHowFirst = false, mkClock = null;
const mkInfo = id => MINI.find(g => g.id === id);
const mkUnlocked = id => levelInfo().level >= mkInfo(id).lvl || !!S.unlockedEarly[id];
const mkAllCleared = id => S[id].unlocked >= ECON[id].levels.length;
const mkLevelName = lv => lv === MK_ENDLESS ? 'Endless' : `Level ${lv + 1}`;
const mkScreen = () => $('#' + MK.id);
const mkSay = t => { const l = $('#mk-live'); if (l) l.textContent = t; };
const mkPlural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function mkRegister(id, def) {
  MK_GAMES[id] = def;
  ACTIONS[`${id}-open`] = () => mkOpen(id);
}

/* ---------- lobby ---------- */
function mkLobby(id) {
  const D = MK_GAMES[id], M = S[id], E = ECON[id], g = M.game, all = mkAllCleared(id), info = mkInfo(id), boost = ECON.miniGames.boostCoins;
  const badges = BADGES.filter(b => b.game === id);
  $('#' + id).innerHTML = `<div class="scroll">${appbar({ title: info.name, sub: `Mini-game · unlocks at Level ${info.lvl}`, left: `<button class="icon-btn ab-back" data-act="mk-back" aria-label="Back to Games">${ic('back')}</button>`, right: `<button class="icon-btn filled" data-act="mk-how" data-id="${id}" aria-label="How to play">${ic('info')}</button>` })}<div class="rs-lobby">
    <section class="rs-hero">
      <div class="mk-hero-art" aria-hidden="true">${D.art()}</div>
      <p>${D.intro}</p>
      ${g ? `<div class="mg-continue"><div><span class="ac-eyebrow">In progress</span><b>${mkLevelName(g.level)}</b><span>${g.level === MK_ENDLESS ? `Score ${nf(g.score)} · ${mkPlural(g.puzzles || 0, D.unit)} done` : D.levelSub(g.level)}</span></div><button class="btn primary sm" data-act="mk-continue" data-id="${id}">Continue</button></div>` : ''}
    </section>
    <section class="card pad20"><div class="between"><h2 class="h-sec">Levels</h2><span class="muted num" style="font-size:12.5px">${all ? 'All cleared · Endless open' : `${M.unlocked} of ${E.levels.length} cleared`}</span></div>
      <div class="mg-levels">${E.levels.map((_, k) => { const done = k < M.unlocked, open = k <= M.unlocked, rw = Rules.miniRewards(id, k, done);
        return `<button class="mg-level ${done ? 'done' : open ? 'next' : 'locked'}" ${open ? `data-act="mk-level" data-id="${id}" data-l="${k}"` : 'aria-disabled="true"'} aria-label="Level ${k + 1}: ${D.levelSub(k)}, ${done ? 'cleared' : open ? 'ready' : 'locked'}">
          <span class="mk-chip">${D.chip(k)}</span><span class="mg-level-txt"><b>Level ${k + 1}</b><span>${D.levelSub(k)} · ${done ? 'replay ' : ''}+${mkPlural(rw.coins, 'coin')}, +${rw.xp} XP</span></span>${done ? `<span class="ac-pill done">${ic('check', 'xs')}Cleared</span>` : open ? `<span class="ac-pill lvl" style="--lvl:var(--accent)">Play</span>` : ic('lock', 'sm')}</button>`; }).join('')}
        <button class="mg-level endless ${all ? 'next' : 'locked'}" ${all ? `data-act="mk-endless" data-id="${id}"` : 'aria-disabled="true"'} aria-label="Endless: ${all ? D.endlessSub : 'clear all levels to unlock'}"><span class="mg-chip mg-inf" aria-hidden="true">∞</span><span class="mg-level-txt"><b>Endless</b><span>${all ? `${D.endlessSub}. Play until ${D.endsWhen} or tap End game${M.endlessBest ? ` · best ${nf(M.endlessBest)}` : ''}` : `Clear all ${E.levels.length} levels to unlock`}</span></span>${all ? `<span class="ac-pill lvl" style="--lvl:var(--accent)">Play</span>` : ic('lock', 'sm')}</button></div>
      <p class="mg-note">Full coins and XP the first time you clear a level; replays pay ${Math.round(E.replay.coinShare * 100)}% of the coins and ${E.replay.xp} XP. Endless pays by score, from ${nf(E.endless.minScore)} points.</p>
    </section>
    <section class="card pad20"><div class="between"><h2 class="h-sec">Your stats</h2><span class="muted" style="font-size:12.5px">${mkPlural(M.games, 'game')}</span></div>
      <div class="rs-stat-grid">${D.stats(M).map(([v, l]) => `<div><b class="num">${v}</b><span>${l}</span></div>`).join('')}</div>
    </section>
    <section class="card pad20"><div class="between"><h2 class="h-sec">${D.short} badges</h2><span class="muted num" style="font-size:12.5px">${badges.filter(b => b.ok()).length} / ${badges.length}</span></div>
      <div class="rs-badges">${badges.map(b => { const ok = b.ok(); return `<button class="rs-badge mk-badge ${ok ? 'on' : ''}" data-act="badge" data-id="${b.id}" aria-label="${b.n}, ${ok ? 'earned' : 'not earned yet'}"><span>${ic(ok ? b.i : 'lock', 'sm')}</span><b>${b.n}</b><em>${b.d}</em></button>`; }).join('')}</div>
    </section>
    <section class="card pad20 rs-rules"><h2 class="h-sec" style="margin-bottom:8px">Scoring and help</h2>
      ${D.rules().map(([l, v]) => `<div class="rs-rule"><span>${l}</span><b>${v}</b></div>`).join('')}
      <div class="rs-rule"><span>${D.hookName}</span><b>${D.double ? `an ad after a win, ${mkPlural(E.hook.perGame, 'time')} a game` : `an ad or ${boost} coins · up to ${E.hook.perGame} a game`}</b></div>
    </section>
  </div></div>`;
}
function mkOpen(id) {
  if (!mkUnlocked(id)) return;
  showScreen(id); mkLobby(id);
  if (!S[id].intro) { mkSlide = 0; mkHow(id, true); }
}

/* ---------- how to play (3 slides) ---------- */
function mkHow(id, first) {
  mkHowFirst = first;
  const D = MK_GAMES[id], slides = D.how(), [i, t, d] = slides[mkSlide], last = mkSlide === slides.length - 1;
  openSheet(`${sheetHead(`How to play ${D.short}`, `${mkSlide + 1} of ${slides.length}`)}
    <div class="kh"><span class="kh-ic">${ic(i)}</span><h3>${t}</h3><p>${d}</p></div>
    <div class="kh-dots" aria-hidden="true">${slides.map((_, k) => `<i class="${k === mkSlide ? 'on' : ''}"></i>`).join('')}</div>
    <div class="row" style="gap:8px;margin-top:16px"><button class="btn ghost" style="flex:1" data-act="mk-how-step" data-id="${id}" data-d="-1" ${mkSlide ? '' : 'disabled'}>Back</button><button class="btn primary" style="flex:2" data-act="${last ? 'mk-how-done' : 'mk-how-step'}" data-id="${id}" data-d="1">${last ? (first && !S[id].tutorial ? 'Try a practice board' : 'Got it') : 'Next'}</button></div>`);
}

/* ---------- a game ---------- */
const mkSave = () => {
  if (!MK) return;
  S[MK.id].game = !MK.tutorial && !MK.over ? { level: MK.level, seed: MK.seed, st: MK.st, score: MK.score, lives: MK.lives, mistakes: MK.mistakes, pm: MK.pm, hooks: MK.hooks, usedHelp: MK.usedHelp, ms: MK.ms, puzzles: MK.puzzles } : null;
  save();
};
function mkStart(id, level, opts = {}) {
  closeSheet(true); mkStopClock();
  const D = MK_GAMES[id], E = ECON[id], seed = opts.seed ?? ((Math.random() * 2 ** 31) | 0);
  MK = { id, level, tutorial: !!opts.tutorial, seed, st: null, score: 0, lives: E.lives, mistakes: 0, pm: 0, hooks: 0, usedHelp: false, ms: 0, puzzles: 0, over: false, busy: false };
  if (opts.resume) { const r = opts.resume; Object.assign(MK, { st: r.st, score: r.score, lives: r.lives, mistakes: r.mistakes, pm: r.pm || 0, hooks: r.hooks, usedHelp: r.usedHelp, ms: r.ms || 0, puzzles: r.puzzles || 0, seed: r.seed }); }
  else MK.st = MK.tutorial ? D.tutorial() : D.make(level, level === MK_ENDLESS ? seed : seed);
  MK_IDS.forEach(o => { const el = o !== id && $('#' + o); if (el && el.querySelector('.mk-play')) el.innerHTML = ''; }); // one play screen at a time: ids like #mk-hook stay unique
  showScreen(id); mkPlay(); mkSave();
}
function mkPlay() {
  const D = MK_GAMES[MK.id], E = ECON[MK.id], endless = MK.level === MK_ENDLESS;
  mkScreen().innerHTML = `<div class="rs-play-wrap mk-play">
    <header class="rs-bar"><button class="icon-btn" data-act="mk-leave" aria-label="${MK.tutorial ? 'Leave practice' : 'Save and go back'}">${ic('back')}</button><b>${MK.tutorial ? 'Practice board' : mkLevelName(MK.level)}</b><button class="icon-btn" data-act="mk-how" data-id="${MK.id}" aria-label="How to play">${ic('info')}</button></header>
    ${MK.tutorial ? `<div class="rs-coach">${ic('bulb', 'sm')}<span>${D.coach}</span></div>` : `<div class="rs-hud mg-hud" id="mk-hud"></div>`}
    <div class="mk-stage" id="mk-stage">${D.board(MK)}</div>
    ${D.help ? `<p class="mg-help" id="mk-help">${D.help(MK)}</p>` : ''}
    ${MK.tutorial ? '' : `<div class="mk-tools">${D.tools ? D.tools(MK) : ''}${D.double ? '' : `<button class="btn ghost" data-act="mk-hook" id="mk-hook">${ic('bulb', 'sm')}<span class="mk-hook-t">${D.hookBtn || D.hookName}</span><span class="mg-left" id="mk-hook-n"></span></button>`}${endless ? `<button class="btn ghost" data-act="mk-end">${ic('check', 'sm')}End game</button>` : `<button class="btn ghost mk-restart" data-act="mk-restart" aria-label="Restart">${ic('refresh', 'sm')}</button>`}</div>`}
    <p class="sr-only" id="mk-live" aria-live="polite"></p>
  </div>`;
  if (D.bind) D.bind(MK);
  mkPaint();
  if (D.timed && !MK.over) mkStartClock();
}
// the HUD tiles a game can use: its score (marked "New best" in Endless while it beats the saved best), lives, the saved best
const mkScoreTile = () => ['Score', nf(MK.score), 'mk-score'];
const mkLivesTile = () => ['Lives', `${'♥'.repeat(Math.max(0, MK.lives))}${'♡'.repeat(Math.max(0, ECON[MK.id].lives - MK.lives))}`, 'mk-lives'];
const mkBestTile = () => ['Best', nf(S[MK.id].endlessBest), 'mk-best'];
function mkPaint() {
  if (!MK) return;
  const D = MK_GAMES[MK.id], E = ECON[MK.id];
  if (D.paint) D.paint(MK);
  const h = $('#mk-hud');
  if (h) {
    h.innerHTML = D.hud(MK).map(([l, v, id]) => `<div class="rs-sc"><span>${l}</span><b class="num" ${id ? `id="${id}"` : ''}>${v}</b></div>`).join('');
    const sc = $('#mk-score'); if (sc) sc.parentElement.classList.toggle('nb', MK.level === MK_ENDLESS && MK.score > S[MK.id].endlessBest);
  }
  const hb = $('#mk-hook'); if (hb) { const left = E.hook.perGame - MK.hooks; hb.disabled = left <= 0 || MK.over; $('#mk-hook-n').textContent = left; }
  const hp = $('#mk-help'); if (hp && D.help) hp.innerHTML = D.help(MK);
}
// the game calls this after every move
function mkMoved() {
  if (!MK || MK.over) return;
  const D = MK_GAMES[MK.id], r = D.check(MK);
  mkPaint();
  if (r === 'win') { mkSolved(); return; }
  if (r === 'lose') { MK.busy = true; mkStopClock(); setTimeout(() => { if (MK) { MK.busy = false; mkLost(); } }, 350); return; }
  mkSave();
}
// a wrong move: costs a life in games with lives (and points at the end of the puzzle)
function mkMistake(msg) {
  if (!MK || MK.over) return;
  MK.mistakes++; MK.pm++; haptic('bad'); sound('bad');
  if (msg) { toast(msg); mkSay(msg); }
  if (ECON[MK.id].lives && !MK.tutorial) {
    MK.lives--;
    if (MK.lives <= 0) { mkPaint(); MK.busy = true; setTimeout(() => { if (MK) { MK.busy = false; mkLost(); } }, 400); return; }
  }
  mkPaint(); mkSave();
}
// a puzzle (or round, or target) is done
function mkSolved() {
  const D = MK_GAMES[MK.id], id = MK.id;
  if (MK.tutorial) { S[id].tutorial = true; S[id].intro = true; MK = null; mkStopClock(); save(); mkLobby(id); showScreen(id); toast(`Practice done. Pick a level to start.`); return; }
  const pts = D.points ? D.points(MK) : Rules.miniPuzzlePoints(id, D.cells(MK.st), MK.pm);
  MK.score += pts; sound('win');
  if (MK.level !== MK_ENDLESS) { mkWin(); return; }
  MK.puzzles++; MK.pm = 0; if (D.timed) MK.ms = 0;
  MK.st = D.make(MK_ENDLESS, MK.seed + MK.puzzles * 7919);
  toast(`+${nf(pts)} · next ${D.unit}`); mkPlay(); mkSave();
}

/* ---------- the clock (timed games) ---------- */
function mkStartClock() {
  mkStopClock();
  let last = performance.now();
  mkClock = setInterval(() => {
    const now = performance.now(), dt = Math.min(250, now - last); last = now;
    if (!MK || MK.over || MK.busy || document.hidden || $('#sheet.show')) return;
    MK.ms += dt; const D = MK_GAMES[MK.id]; if (D.tick) D.tick(MK);
  }, 100);
}
function mkStopClock() { if (mkClock) clearInterval(mkClock); mkClock = null; }

/* ---------- the hook (in play), a loss and its rescue ---------- */
function mkHookSheet(title, sub, onDone, endRow) {
  const E = ECON[MK.id], c = ECON.miniGames.boostCoins, left = E.hook.perGame - MK.hooks;
  const row = (id, icon, col, t, s) => `<button class="li" id="${id}"><span style="color:${col}">${ic(icon)}</span><div style="flex:1"><div class="t">${t}</div><div class="s">${s}</div></div>${ic('chev', 'sm')}</button>`;
  const can = left > 0 && onDone;
  openSheet(`${sheetHead(title, sub)}
    ${can ? `<div class="list">${row('mk-h-ad', 'video', 'var(--accent)', `Watch an ad · ${MK_GAMES[MK.id].hookName}`, `${mkPlural(left, 'use')} left this game`)}${row('mk-h-c', 'coin', 'var(--coin)', `${c} coins · ${MK_GAMES[MK.id].hookName}`, `You have ${nf(S.coins)}`)}</div>` : ''}
    ${endRow ? `<button class="btn ${can ? 'ghost' : 'primary'} block" style="margin-top:14px" id="mk-h-end">End game and see results</button>` : ''}`, endRow ? { onClose: () => { if (MK && !MK.over && MK.lost) mkOver(); } } : {});
  const done = () => { MK.hooks++; MK.usedHelp = true; S[MK.id].hooks++; closeSheet(true); onDone(); };
  const ad = $('#mk-h-ad'); if (ad) ad.onclick = () => { closeSheet(true); showAd(MK_GAMES[MK.id].hookName, done); };
  const co = $('#mk-h-c'); if (co) co.onclick = () => { if (S.coins < c) { toast(`Not enough coins: ${MK_GAMES[MK.id].hookName} costs ${c}`); return; } closeSheet(true); spendCoins(c, MK_GAMES[MK.id].hookName.toLowerCase(), done); };
  const en = $('#mk-h-end'); if (en) en.onclick = () => { closeSheet(true); mkOver(); };
}
function mkHook() {
  if (!MK || MK.over || MK.busy) return;
  const D = MK_GAMES[MK.id], E = ECON[MK.id];
  if (MK.hooks >= E.hook.perGame) { toast(`No ${D.hookName.toLowerCase()} left this game`); return; }
  if (D.hookReady && !D.hookReady(MK)) { toast(D.hookNotReady || 'Nothing to show right now'); return; }
  mkHookSheet(D.hookName, D.hookSub, () => { D.hook(MK); mkPlay(); mkSave(); mkMoved(); });
}
function mkLost() {
  if (!MK || MK.over) return;
  const D = MK_GAMES[MK.id];
  MK.lost = true; mkStopClock(); mkSave();
  const offer = D.hookOnLoss && D.rescue && MK.level !== undefined;
  mkHookSheet(D.lostTitle(MK), `${D.lostText(MK)}${offer && MK.hooks < ECON[MK.id].hook.perGame ? ` ${D.rescueText}` : ''}`, offer ? () => { MK.lost = false; D.rescue(MK); mkPlay(); mkSave(); toast(D.rescueToast || 'Back in the game'); } : null, true);
}

/* ---------- level cleared, results ---------- */
function mkGrantLevels(before) {
  const after = levelInfo().level; let lvl = null;
  if (after > before) { lvl = grantLevels(before, after); if (UNLOCKS.some(u => u[0] > before && u[0] <= after)) S.pendingUnlock = { from: before, to: after }; }
  return { after, lvl };
}
const mkEarned = prev => BADGES.filter(b => b.ok() && !prev.has(b.id));
const mkPrevBadges = () => new Set(BADGES.filter(b => b.ok()).map(b => b.id));
function mkDoubleRow(rw) { return MK_GAMES[MK.id].double && MK.hooks < ECON[MK.id].hook.perGame && rw.coins ? `<button class="li" id="mk-double" style="margin-top:10px"><span style="color:var(--accent)">${ic('video')}</span><div style="flex:1"><div class="t">Watch an ad · double coins</div><div class="s">+${mkPlural(rw.coins, 'more coin')}</div></div>${ic('chev', 'sm')}</button>` : ''; }
// Tap in Order's hook: after a win (or an Endless game), an ad doubles the coins it paid
function mkBindDouble(rw) {
  const b = $('#mk-double'); if (!b) return;
  const game = MK, id = MK.id;
  b.onclick = () => showAd('Double coins', () => {
    S.coins += rw.coins; S[id].hooks++; if (game) game.hooks++; save();
    const row = $('#mk-double'); if (row) row.outerHTML = `<div class="sample-note" style="margin-top:10px">${ic('coin', 'sm')}Coins doubled: +${mkPlural(rw.coins, 'more coin')}</div>`;
    toast(`+${mkPlural(rw.coins, 'coin')}`);
  });
}
function mkWin() {
  const id = MK.id, D = MK_GAMES[id], M = S[id], lv = MK.level, replay = lv < M.unlocked, rw = Rules.miniRewards(id, lv, replay), before = levelInfo().level, prev = mkPrevBadges();
  mkStopClock(); MK.over = true;
  M.cleared++; M.games++; M.unlocked = Math.max(M.unlocked, lv + 1); M.bestScore = Math.max(M.bestScore, MK.score);
  if (lv >= 2 && !MK.usedHelp && !MK.mistakes) M.clean = true;
  if (D.onWin) D.onWin(MK, M);
  S.coins += rw.coins; S.xp += rw.xp; const lg = awardMiniLeague(Rules.miniLeague(id, lv)), { after, lvl } = mkGrantLevels(before);
  M.game = null; save();
  const earned = mkEarned(prev), hasNext = lv + 1 < ECON[id].levels.length, game = MK;
  openSheet(`<header class="sh-head win-hero"><button class="icon-btn sh-close win-x" data-act="close-sheet" aria-label="Close">${ic('close', 'sm')}</button><div class="win-badge mk-win">${ic('check')}</div><h2 id="sheet-title" style="font-size:26px">Level ${lv + 1} cleared</h2><div class="muted" style="font-size:14px">${D.winText ? D.winText(MK) : `Score ${nf(MK.score)}`}</div></header>
    <div class="ledger"><div class="l" style="color:var(--ink);font-weight:700"><span>${replay ? 'Replay rewards' : 'First clear rewards'}</span><span><span style="color:var(--coin)">+${mkPlural(rw.coins, 'coin')}</span> · <span style="color:var(--xp)">+${rw.xp} XP</span></span></div>${miniLeagueLine(lg)}${lvl ? `<div class="l"><span>Level ${after} reached</span><span class="num">+${nf(lvl.coins)} coins</span></div>` : ''}</div>
    ${mkDoubleRow(rw)}
    ${earned.length ? `<div class="rs-earned">${earned.map(b => `<span>${ic(b.i, 'xs')}${b.n}</span>`).join('')}</div>` : ''}
    ${!hasNext && !replay ? `<div class="sample-note" style="margin-top:10px">${ic('sparkle', 'sm')}Every level cleared. Endless is now open in the lobby.</div>` : ''}
    <div class="row" style="gap:8px;margin-top:16px"><button class="btn ghost" style="flex:1" id="mk-w-done">Done</button>${hasNext ? `<button class="btn primary" style="flex:2" id="mk-w-next">Next level</button>` : `<button class="btn primary" style="flex:2" id="mk-w-back">Back to levels</button>`}</div>`, { onClose: () => { if (MK === game) { MK = null; mkLobby(id); } } });
  mkBindDouble(rw);
  const done = () => { closeSheet(true); MK = null; mkLobby(id); };
  $('#mk-w-done').onclick = done; const bk = $('#mk-w-back'); if (bk) bk.onclick = done;
  const nx = $('#mk-w-next'); if (nx) nx.onclick = () => mkStart(id, lv + 1);
  if (earned.length) setTimeout(() => toast(`Badge earned: ${earned[0].n}`), 700);
}
// the game ends without a level clear: lost, ended in Endless, or restarted (silent: no rewards, no sheet)
function mkOver(silent) {
  if (!MK || MK.over) return;
  const id = MK.id, D = MK_GAMES[id], M = S[id], endless = MK.level === MK_ENDLESS, prev = mkPrevBadges(), newBest = endless ? MK.score > M.endlessBest : MK.score > M.bestScore;
  mkStopClock(); MK.over = true; MK.lost = false;
  M.games++; M.bestScore = Math.max(M.bestScore, MK.score); M.game = null;
  if (!silent && D.onOver) D.onOver(MK, M); // a game's own record (biggest coin, most puzzles…)
  let rw = null, lg = null, lvl = null, after = 0;
  if (endless && !silent) {
    rw = Rules.miniEndlessRewards(id, MK.score); lg = awardMiniLeague(Rules.miniLeague(id, MK_ENDLESS, MK.score)); M.endlessGames++; M.endlessBest = Math.max(M.endlessBest, MK.score);
    const before = levelInfo().level; S.coins += rw.coins; S.xp += rw.xp; ({ after, lvl } = mkGrantLevels(before));
  }
  save();
  if (silent) return;
  const earned = mkEarned(prev), lv = MK.level, game = MK;
  openSheet(`<header class="sh-head win-hero"><button class="icon-btn sh-close win-x" data-act="close-sheet" aria-label="Close">${ic('close', 'sm')}</button><div class="win-badge mk-win">${ic(endless ? 'star' : 'refresh')}</div><h2 id="sheet-title" style="font-size:26px">${endless ? `${nf(MK.score)} points` : D.overTitle ? D.overTitle(MK) : 'Not cleared'}</h2><div class="muted" style="font-size:14px">${endless ? `${newBest ? 'New best · ' : ''}Endless · ${mkPlural(MK.puzzles, D.unit)} done` : `${mkLevelName(lv)} · ${D.overText ? D.overText(MK) : 'try again'}`}</div></header>
    <div class="statgrid" style="margin:4px 0 10px">${(D.resultStats ? D.resultStats(MK) : [['Mistakes', MK.mistakes, 'this game'], [D.hookName, MK.hooks, 'used'], [endless ? 'Endless best' : 'Best score', nf(endless ? M.endlessBest : M.bestScore), 'all games']]).map(([l, v, s]) => `<div class="stat"><span>${l}</span><b class="num">${v}</b><small>${s}</small></div>`).join('')}</div>
    ${endless ? `<div class="ledger">${endlessRewardLine(rw, ECON[id].endless.minScore)}${miniLeagueLine(lg)}${lvl ? `<div class="l"><span>Level ${after} reached</span><span class="num">+${nf(lvl.coins)} coins</span></div>` : ''}</div>${mkDoubleRow(rw)}`
      : `<div class="sample-note">${ic('info', 'sm')}Coins, XP and League points come with clearing the level. Try it again.</div>`}
    ${earned.length ? `<div class="rs-earned">${earned.map(b => `<span>${ic(b.i, 'xs')}${b.n}</span>`).join('')}</div>` : ''}
    <div class="row" style="gap:8px;margin-top:16px"><button class="btn ghost" style="flex:1" id="mk-o-done">Done</button><button class="btn primary" style="flex:2" id="mk-o-again">${ic('refresh', 'sm')}${endless ? 'Play Endless again' : `Play level ${lv + 1} again`}</button></div>`, { onClose: () => { if (MK === game) { MK = null; mkLobby(id); } } });
  if (endless) mkBindDouble(rw);
  $('#mk-o-again').onclick = () => mkStart(id, lv);
  $('#mk-o-done').onclick = () => { closeSheet(true); MK = null; mkLobby(id); };
  if (earned.length) setTimeout(() => toast(`Badge earned: ${earned[0].n}`), 700);
}

/* ---------- actions ---------- */
ACTIONS['mk-back'] = () => { mkStopClock(); MK = null; showTab('games'); };
ACTIONS['mk-how'] = t => { mkSlide = 0; mkHow(t.dataset.id, false); };
ACTIONS['mk-how-step'] = t => { mkSlide = Math.max(0, Math.min(2, mkSlide + +t.dataset.d)); mkHow(t.dataset.id, mkHowFirst); };
ACTIONS['mk-how-done'] = t => { const id = t.dataset.id; closeSheet(true); S[id].intro = true; save(); if (mkHowFirst && !S[id].tutorial) mkStart(id, 0, { tutorial: true }); };
ACTIONS['mk-level'] = t => {
  const id = t.dataset.id, lv = +t.dataset.l, g = S[id].game;
  if (!S[id].tutorial) { mkStart(id, 0, { tutorial: true }); return; }
  if (g) confirmSheet({ title: 'Start a new game?', body: `Your ${mkLevelName(g.level)} game is saved under Continue. Starting ${mkLevelName(lv)} replaces it.`, ok: 'Start new game', onOk: () => mkStart(id, lv) });
  else mkStart(id, lv);
};
ACTIONS['mk-endless'] = t => {
  const id = t.dataset.id, g = S[id].game;
  if (!mkAllCleared(id)) return;
  if (g && g.level === MK_ENDLESS) { mkStart(id, MK_ENDLESS, { resume: g }); return; }
  if (g) confirmSheet({ title: 'Start Endless?', body: `Your ${mkLevelName(g.level)} game is saved under Continue. Starting Endless replaces it.`, ok: 'Start Endless', onOk: () => mkStart(id, MK_ENDLESS) });
  else mkStart(id, MK_ENDLESS);
};
ACTIONS['mk-continue'] = t => { const id = t.dataset.id, g = S[id].game; if (g) mkStart(id, g.level, { resume: g }); };
ACTIONS['mk-leave'] = () => { if (!MK) return; const id = MK.id; mkStopClock(); if (!MK.tutorial && !MK.over) mkSave(); MK = null; mkLobby(id); };
ACTIONS['mk-hook'] = () => mkHook();
ACTIONS['mk-end'] = () => { if (!MK || MK.over || MK.busy || MK.level !== MK_ENDLESS) return; const id = MK.id; endEndlessSheet(MK.score, Rules.miniEndlessRewards(id, MK.score), Rules.miniLeague(id, MK_ENDLESS, MK.score), ECON[id].endless.minScore, () => mkOver()); };
ACTIONS['mk-restart'] = () => { if (!MK || MK.over) return; confirmSheet({ title: 'Restart this level?', body: 'You get a fresh puzzle. A restarted game counts as a game but pays no rewards.', ok: 'Restart', onOk: () => { const { id, level } = MK; mkOver(true); mkStart(id, level); } }); };
