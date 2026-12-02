/* Cell taps, number entry, notes, undo and redo, mistakes, pause and the timer. */
/* ---- input ---- */
function tapCell(i) {
  if (!G || G.finished || G.paused || Date.now() < tapGuardUntil) return;
  if (G.hintView && !G.hintView.keep) { G.hintView = null; }
  const st = S.settings;
  if (st.input === 'number' && G.lock && !G.given[i]) { G.sel = i; place(i, G.lock, G.notesMode); return; }
  G.sel = i; sound('tap'); renderGame();
  cellEls[i]?.focus({ preventScroll: true });
}
function inputDigit(d, forceNote = false) {
  if (!G || G.finished || G.paused || Date.now() < tapGuardUntil) return;
  const st = S.settings;
  if (st.input === 'number' && !forceNote) { G.lock = G.lock === d ? 0 : d; renderGame(); return; }
  if (G.sel < 0) { toast('Select a cell first'); return; }
  place(G.sel, d, G.notesMode || forceNote);
}
function snapshot() { return { v: G.values.slice(), n: G.notes.slice(), e: G.errors.slice() }; }
function pushUndo() { G.undo.push(snapshot()); if (G.undo.length > 400) G.undo.shift(); G.redo = []; }
function place(i, d, asNote) {
  if (G.given[i]) { haptic(); return; }
  if (!G.started) G.started = true;
  G.hintView = null;
  if (asNote) {
    if (G.values[i]) return;
    pushUndo(); G.notes[i] ^= (1 << d); G.moves++; sound('tap'); saveGame(); renderGame(); return;
  }
  if (G.values[i] === d) return;
  pushUndo(); G.moves++;
  G.values[i] = d; G.notes[i] = 0; G.errors = G.errors.filter(x => x !== i);
  if (S.settings.autoRemove) for (const p of Engine.PEERS[i]) G.notes[p] &= ~(1 << d);
  const L = LV[G.level], st = S.settings, correct = G.solution[i] === d;
  let mistake = false;
  if (st.checking === 'auto' && !correct) { G.errors.push(i); mistake = true; }
  if (st.checking === 'conflicts' && conflictsAt(i)) mistake = true;
  if (mistake) {
    G.mistakes++; G.combo = 0; if (!G.relax) G.score = Math.max(0, G.score - ECON.score.mistake * L.mult);
    sound('bad'); haptic('bad');
  } else sound('ok'), haptic();
  if (correct && !G.scored.includes(i) && !G.hintCells.includes(i) && !G.relax) {
    G.scored.push(i);
    const now = Date.now();
    G.combo = now - G.lastCorrect < ECON.score.comboWindowS * 1000 ? Math.min(G.combo + 1, ECON.score.comboMax) : 0; G.lastCorrect = now;
    G.score += Math.round(ECON.score.perNumber * L.mult * (1 + ECON.score.comboStep * G.combo));
    unitBonuses(i, d);
  }
  const el = cellEls[i]; el && el.classList.add('pop'); setTimeout(() => el && el.classList.remove('pop'), 250);
  saveGame(); renderGame();
  const limit = G.relax || st.checking === 'off' ? 0 : st.limit;
  if (mistake && limit && G.mistakes >= limit) { setTimeout(failSheet, 280); return; }
  checkComplete();
}
function unitBonuses(i, d) {
  const L = LV[G.level];
  const units = [['row', Engine.ROW(i)], ['col', Engine.COL(i)], ['box', Engine.BOX(i)]];
  for (const [t, u] of units) {
    const key = t + u; if (G.doneUnits.includes(key)) continue;
    if (Engine.UNITS[t][u].every(c => G.values[c] === G.solution[c])) {
      G.doneUnits.push(key); G.score += ECON.score.unit * L.mult;
      Engine.UNITS[t][u].forEach(c => { const e = cellEls[c]; if (e) { e.classList.remove('flash'); void e.offsetWidth; e.classList.add('flash'); } });
    }
  }
  if (!G.doneNums.includes(d)) { let n = 0; for (let c = 0; c < 81; c++) if (G.values[c] === d && G.solution[c] === d) n++; if (n === 9) { G.doneNums.push(d); G.score += ECON.score.digit * L.mult; } }
}
function erase() {
  if (!G || G.sel < 0 || G.given[G.sel] || G.paused) return;
  const i = G.sel; if (!G.values[i] && !G.notes[i]) return;
  pushUndo(); G.values[i] = 0; G.notes[i] = 0; G.errors = G.errors.filter(x => x !== i); G.moves++;
  saveGame(); renderGame();
}
function undo() { if (!G || !G.undo.length || G.paused) return; G.redo.push(snapshot()); const s = G.undo.pop(); G.values = s.v; G.notes = s.n; G.errors = s.e; G.hintView = null; saveGame(); renderGame(); }
function redo() { if (!G || !G.redo.length || G.paused) return; G.undo.push(snapshot()); const s = G.redo.pop(); G.values = s.v; G.notes = s.n; G.errors = s.e; saveGame(); renderGame(); checkComplete(); }
function toggleNotes() { if (!G) return; G.notesMode = !G.notesMode; renderGame(); }
function setPaused(p) { if (!G || G.finished) return; G.paused = p; saveGame(); renderGame(); }
function checkComplete() {
  if (G.values.some(v => !v)) return;
  if (G.values.every((v, i) => v === G.solution[i])) { G.finished = true; setTimeout(finishGame, 350); return; }
  if (S.settings.checking !== 'auto') {
    G.errors = []; for (let i = 0; i < 81; i++) if (G.values[i] !== G.solution[i]) G.errors.push(i);
    renderGame(); toast(`The board is full, but ${G.errors.length} number${G.errors.length > 1 ? 's are' : ' is'} wrong (marked).`);
  }
}

/* ---- timer & lifecycle ---- */
setInterval(() => {
  if (!G || G.finished || G.paused || !G.started || G.devFreeze || document.hidden) return;
  if (!$('#game').classList.contains('active')) return;
  if ($('#ad-veil').classList.contains('show')) return;
  G.time++;
  if (S.settings.showTimer) $('#g-timer').textContent = fmt(G.time);
  if (G.time === 1 && !G.paused) { const t = $('#g-timer'); t && t.classList.add('running'); }
  if (G.time % 5 === 0) saveGame();
}, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden && G && !G.finished && $('#game').classList.contains('active')) { setPaused(true); } });
