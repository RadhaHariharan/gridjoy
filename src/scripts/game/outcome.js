/* Mistake limit and second chance, restart, finishing a puzzle and the win screen. */
/* ---- fail / restart ---- */
function failSheet() {
  openSheet(`${sheetHead('Out of mistakes', `You've reached the limit of ${S.settings.limit}. Choose how to carry on. Nothing is lost.`)}
  <div class="list">
    ${!G.secondChance ? `<button class="li" id="f-coins"><span style="color:var(--coin)">${ic('coin')}</span><div style="flex:1"><div class="t">Second chance · ${ECON.secondChance} coins</div><div class="s">Removes your last mistake. Once per game.</div></div>${ic('chev', 'sm')}</button>
    <button class="li" id="f-ad"><span style="color:var(--accent)">${ic('video')}</span><div style="flex:1"><div class="t">Second chance · watch an ad</div><div class="s">Same reward, no coins spent</div></div>${ic('chev', 'sm')}</button>` : ''}
    <button class="li" id="f-relax"><span style="color:var(--success)">${ic('eye')}</span><div style="flex:1"><div class="t">Continue in Relax mode</div><div class="s">No limit, no accuracy bonus, no score</div></div>${ic('chev', 'sm')}</button>
    <button class="li" id="f-restart"><span>${ic('refresh')}</span><div style="flex:1"><div class="t">Restart this puzzle</div><div class="s">Timer resets. Coins still count.</div></div>${ic('chev', 'sm')}</button>
    <button class="li" id="f-new"><span>${ic('plus')}</span><div style="flex:1"><div class="t">New game</div></div>${ic('chev', 'sm')}</button>
  </div>`, { onClose: () => { if (G && !G.relax && G.mistakes >= S.settings.limit) { G.relax = true; renderGame(); toast('Continuing in Relax mode'); } } });
  const second = () => { G.secondChance = true; const last = G.errors[G.errors.length - 1]; if (last !== undefined) { G.values[last] = 0; G.errors = G.errors.filter(x => x !== last); } G.mistakes = Math.max(0, G.mistakes - 1); saveGame(); renderGame(); toast('Second chance: last mistake removed'); };
  const fc = $('#f-coins'); if (fc) fc.onclick = () => { if (S.coins < ECON.secondChance) { toast('Not enough coins. Try the ad option.'); return; } S.coins -= ECON.secondChance; save(); closeSheet(true); second(); };
  const fa = $('#f-ad'); if (fa) fa.onclick = () => { closeSheet(true); showAd('Second chance', second); };
  $('#f-relax').onclick = () => { closeSheet(true); G.relax = true; G.score = 0; saveGame(); renderGame(); toast('Relax mode: no limit'); };
  $('#f-restart').onclick = () => { closeSheet(true); restartGame(true); };
  $('#f-new').onclick = () => { closeSheet(true); pickDifficulty(); };
}
function restartGame(force) {
  const doIt = () => {
    G.values = G.puzzle.slice(); G.notes = new Array(81).fill(0); G.mistakes = 0; G.time = 0; G.started = false; G.undo = []; G.redo = []; G.errors = [];
    G.score = 0; G.combo = 0; G.scored = []; G.doneUnits = []; G.doneNums = []; G.hintCells = []; G.relax = false; G.paused = false; G.sel = -1; G.restarted = true; G.hintView = null;
    if (S.settings.autoNotes) fillAllNotes();
    saveGame(); renderGame(); toast('Puzzle restarted');
  };
  if (!force && S.settings.confirmRestart) confirmSheet({ title: 'Restart this puzzle?', body: 'Your numbers, notes and timer reset. The Perfect bonus is no longer available after a restart.', ok: 'Restart', onOk: doIt });
  else doIt();
}

/* ---- finish ---- */
function finishGame() {
  const L = LV[G.level], st = S.settings, t = G.time || 1, today = dayKey();
  ensureToday(); ensureWeek();
  const pct = t / (L.par * 60);
  const perfect = Rules.isPerfect(G);
  const replay = G.practice || (G.daily && S.dailyDone[G.dayKey]);
  let coins = 0, lines = [];
  if (!replay) {
    const r = Rules.coins({ level: G.level, t, mistakes: G.mistakes, l2: G.hintsL2, l3: G.hintsL3, autoNotes: G.autoNotesUsed, capped: G.relax || G.restarted, solvesAtLevelToday: S.solvesToday.byLevel[G.level] || 0, daily: G.daily, streak: streak() + (G.daily ? 1 : 0) });
    coins = r.coins; lines = r.lines;
  }
  const score = Rules.finishScore({ level: G.level, placed: G.relax ? 0 : G.score, t, perfect, relax: G.relax, replay }).score;
  const X = Rules.xp({ level: G.level, perfect, firstOfDay: S.firstPlayDay !== today, daily: G.daily, replay });
  let xp = X.xp; const xpLines = X.lines;
  if (!replay && S.firstPlayDay !== today) S.firstPlayDay = today;
  // stats
  const sk = statKey(G.level, G.variant); const s = S.stats[sk] || (S.stats[sk] = { played: 0, won: 0, best: 0, total: 0, perfect: 0 });
  s.played++; s.won++; s.total += t; S.mistTotal = (S.mistTotal || 0) + G.mistakes; const pb = !s.best || t < s.best; if (pb) s.best = t; if (perfect) { s.perfect++; S.perfects++; }
  S.completed++; S.solvesToday.byLevel[G.level] = (S.solvesToday.byLevel[G.level] || 0) + 1;
  if (pct <= .5) S.fastest++;
  if (G.daily && !S.dailyDone[G.dayKey]) S.dailyDone[G.dayKey] = { t, m: G.mistakes, h: G.hintsL2 + G.hintsL3 };
  S.bestStreak = Math.max(S.bestStreak, streak());
  // techniques this puzzle needed (skill profile), and Academy practice progress
  const needed = (G.cages ? Killer.grade(G) : Engine.grade(G.puzzle)).used;
  for (const n of needed) S.techSeen[n] = (S.techSeen[n] || 0) + 1;
  const academy = G.academy ? academyRecord(G.academy, `${G.level}:${G.bankIdx}`) : null;
  logSkills();
  const before = levelInfo().level;
  S.coins += coins; S.xp += xp; S.weekScore += score;
  const after = levelInfo().level; let lvlCoins = 0;
  let newFrames = [];
  if (after > before) { const g = grantLevels(before, after); lvlCoins = g.coins; newFrames = g.frames; }
  // duel
  let duelRes = null;
  if (G.duelId) {
    const du = S.duels.find(d => d.id === G.duelId);
    if (du) { const P = ECON.duel.penaltySeconds, mine = t + P * (G.mistakes + G.hintsL2 + G.hintsL3), theirs = du.oppTime + P * du.oppPen; du.myTime = t; du.myPen = G.mistakes + G.hintsL2 + G.hintsL3; du.status = mine <= theirs ? 'won' : 'lost'; duelRes = du; S.xp += du.status === 'won' ? ECON.duel.xpWin : ECON.duel.xpLoss; }
  }
  const result = { L, t, coins, lines, xp, xpLines, score, perfect, pb, lvlCoins, before, after, replay, daily: G.daily, mistakes: G.mistakes, hints: G.hintsL2 + G.hintsL3, duelRes, best: s.best, level: G.level, variant: G.variant, academy, newFrames, needed, simple: S.completed <= ECON.intro.simpleWins };
  if (after > before && UNLOCKS.some(u => u[0] > before && u[0] <= after)) S.pendingUnlock = { from: before, to: after };
  const finished = G; G.finished = true; if (S.saved) S.saved[gameMode(G)] = null; S.game = savedGame(gameMode(G) === 'killer' ? 'classic' : 'killer'); save();
  sound('win'); if (st.celebrations !== 'off' && st.motion !== 'reduce') confetti(st.celebrations === 'simple' ? 24 : 70);
  winSheet(result, finished);
}
function confetti(n) {
  const box = $('#confetti'); box.innerHTML = '';
  const cols = ['#2F5BEA', '#18804A', '#F2B01E', '#E4572E', '#6A3FD1', '#0E7C70'];
  for (let k = 0; k < n; k++) { const i = document.createElement('i'); i.style.left = Math.random() * 100 + '%'; i.style.background = cols[k % cols.length]; i.style.animationDelay = Math.random() * .5 + 's'; i.style.animationDuration = 1.2 + Math.random() * .9 + 's'; box.appendChild(i); }
  setTimeout(() => box.innerHTML = '', 2600);
}
function winSheet(R, g) {
  const li = levelInfo();
  const share = `GridJoy ${R.daily ? 'Daily ' + g.dayKey : levelLabel(R.level, R.variant)} · ${fmtShort(R.t)} · ${R.mistakes} mistake${R.mistakes === 1 ? '' : 's'} · ${R.hints} hint${R.hints === 1 ? '' : 's'}`;
  let doubled = false;
  openSheet(`<header class="sh-head win-hero"><button class="icon-btn sh-close win-x" data-act="close-sheet" aria-label="Close">${ic('close', 'sm')}</button><div class="win-badge">${ic('check')}</div><h2 id="sheet-title" style="font-size:26px">${R.perfect ? 'Perfect solve!' : 'Solved!'}</h2><div class="muted" style="font-size:14px">${R.daily ? 'Daily challenge · ' : ''}${levelLabel(R.level, R.variant)}${R.pb ? ' · new personal best' : ''}</div></header>
    ${R.duelRes ? `<div class="sample-note" style="margin-top:12px;justify-content:center;border-style:solid;background:${R.duelRes.status === 'won' ? 'var(--success-soft)' : 'var(--error-soft)'}">${ic('sword', 'sm')}<b>${R.duelRes.status === 'won' ? 'You beat' : 'You lost to'} ${esc(R.duelRes.opp)}</b> · ${fmtShort(R.duelRes.myTime)} vs ${fmtShort(R.duelRes.oppTime)} (sample opponent)</div>` : ''}
    <div class="statgrid" style="margin:16px 0 10px"><div class="stat"><span>Time</span><b class="num">${fmtShort(R.t)}</b><small>Best ${fmtShort(R.best)}</small></div><div class="stat"><span>Mistakes</span><b>${R.mistakes}</b><small>${R.hints} hint${R.hints === 1 ? '' : 's'}</small></div><div class="stat"><span>Score</span><b class="num">${nf(R.score)}</b><small>League points</small></div></div>
    ${R.academy ? `<section class="ac-card ac-prac${R.academy.justMastered ? ' mastered' : ''}" style="margin:0 0 10px;${lvlStyle(R.level)}">${R.academy.justMastered ? `<div class="ac-medal">${ic('check')}</div><b>${R.academy.name} mastered</b><span>Badge earned. It's on your Profile.</span>` : `<div class="ac-card-head"><b>${R.academy.name} practice</b><span class="num">${R.academy.done} of ${R.academy.total}</span></div>`}<ol class="ac-track" style="margin:0">${[...Array(R.academy.total)].map((_, k) => `<li class="${k < R.academy.done ? 'on' : ''}">${k < R.academy.done ? ic('check', 'xs') : k + 1}</li>`).join('')}</ol></section>` : ''}
    ${R.replay ? `<div class="sample-note">${ic('info', 'sm')}${R.academy ? 'Academy practice earns no coins, XP or score.' : 'Replays and past daily puzzles are practice: no coins, XP or score.'}</div>` : `
    ${R.simple ? `<div class="win-simple"><div><b style="color:var(--coin)" id="w-coins-s">+${R.coins}</b><span>coins</span></div><div><b style="color:var(--xp)">+${R.xp}</b><span>XP</span></div></div><button class="btn block" style="height:44px;color:var(--accent)" id="w-how" aria-expanded="false">How it's counted</button>` : ''}
    <div id="w-detail" ${R.simple ? 'hidden' : ''}><div class="ledger"><div class="l" style="color:var(--ink);font-weight:700"><span>Coins earned</span><span style="color:var(--coin)" id="w-coins">+${R.coins}</span></div>${R.lines.map(l => `<div class="l"><span>${l[0]}</span><span class="num">${l[1]}</span></div>`).join('')}</div>
    <div class="ledger" style="margin-top:10px"><div class="between" style="font-weight:700"><span>Level ${li.level} · ${li.title}</span><span style="color:var(--xp)">+${R.xp} XP</span></div><div class="progress xp" style="margin:10px 0 6px"><i style="width:${(li.into / li.need * 100).toFixed(1)}%"></i></div><div class="muted" style="font-size:12.5px">${li.into} / ${li.need} XP${R.after > R.before ? ` · Level up! +${R.lvlCoins} coins` : ''} · ${R.xpLines.join(', ')}</div></div></div>`}
    ${(() => { const ts = R.needed.filter(n => !/Single/.test(n)).map(n => TECHS.find(t => t.name === n)).filter(Boolean); return `<div class="win-needs"><span>${ts.length ? 'This puzzle needed' : 'This puzzle needed singles only'}</span>${ts.map(t => `<button class="chip" data-act="lesson" data-id="${t.id}">${ic('book', 'xs')}${t.name}</button>`).join('')}</div>`; })()}
    <div class="stack gap8" style="margin-top:16px">
      ${!R.replay && R.coins > 0 ? `<button class="btn ghost block" id="w-double">${ic('video', 'sm')}Watch an ad to double to +${R.coins * 2}</button>` : ''}
      <div class="row" style="gap:8px"><button class="btn ghost" style="flex:1" id="w-share">${ic('share', 'sm')}Share</button><button class="btn primary" style="flex:2" id="w-next">Next puzzle</button></div>
      <button class="btn block" style="height:44px;color:var(--ink-2)" id="w-home">Back to Home</button>
    </div>`, { onClose: () => showTab('home') });
  const how = $('#w-how'); if (how) how.onclick = () => { const d = $('#w-detail'), open = d.hidden; d.hidden = !open; how.setAttribute('aria-expanded', open); how.textContent = open ? 'Hide details' : "How it's counted"; };
  const db = $('#w-double'); if (db) db.onclick = () => { if (doubled) return; showAd(`+${R.coins} coins`, () => { doubled = true; S.coins += R.coins; save(); db.disabled = true; db.innerHTML = `${ic('check', 'sm')}Doubled: +${R.coins * 2} coins`; $('#w-coins').textContent = '+' + R.coins * 2; const s = $('#w-coins-s'); if (s) s.textContent = '+' + R.coins * 2; }); };
  $('#w-share').onclick = async () => { try { if (navigator.share) await navigator.share({ text: share }); else { await navigator.clipboard.writeText(share); toast('Result copied to clipboard'); } } catch (e) { toast(share); } };
  if (R.academy && !R.academy.mastered) $('#w-next').textContent = 'Next practice puzzle';
  $('#w-next').onclick = () => { closeSheet(true); if (R.academy && !R.academy.mastered) startPractice(R.academy.id); else if (R.academy) openLesson(R.academy.id); else startGameFlow(R.daily ? S.lastDiff : R.level, R.variant ? { variant: R.variant } : {}); };
  $('#w-home').onclick = () => { closeSheet(true); showTab('home'); };
  if (R.academy && R.academy.justMastered) setTimeout(() => toast(`Badge earned: ${R.academy.name}`), 600);
  if (R.after > R.before) setTimeout(() => toast(`Level ${R.after} reached · ${titleFor(R.after)}${R.newFrames.length ? ` · ${R.newFrames.map(f => f.n).join(', ')} avatar frame` : ''}`), 900);
}
