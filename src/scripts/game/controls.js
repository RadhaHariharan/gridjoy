/* Difficulty picker, play-screen buttons, in-game settings and keyboard shortcuts. */
/* ---- game options (pause menu) ---- */
function pickDifficulty() {
  const cur = S.lastDiff;
  openSheet(`${sheetHead('New game', 'Each level is graded by the techniques it needs, not by how many numbers are given.')}
  <div class="dl" role="radiogroup" aria-label="Difficulty">${LV.map((L, i) => { const s = S.stats[L.id]; return `<button class="dl-row" data-lv="${i}" role="radio" aria-checked="${i === cur}">
    <span class="meter" aria-hidden="true" style="--lv:${DIFF_COLORS[i]}">${[0, 1, 2, 3, 4, 5].map(k => `<i class="${k <= i ? 'on' : ''}" style="height:${8 + k * 3}px"></i>`).join('')}</span>
    <span class="nm"><b>${L.name}</b><span>${L.tech}</span></span>
    <span class="rt"><b class="num">${s && s.best ? fmtShort(s.best) : L.par + ' min'}</b><span>${s && s.best ? 'your best' : 'par time'}</span></span>
    ${ic('chev', 'xs')}</button>`; }).join('')}</div>
  <p class="muted" style="font-size:12.5px;text-align:center;margin:14px 0 0">Every puzzle has exactly one solution · up to ${Math.round(LV[LV.length - 1].base * ECON.coins.speed[0][1] * ECON.coins.accuracy.none)} coins on ${LV[LV.length - 1].name}</p>`);
  $$('#sheet-body [data-lv]').forEach(b => b.onclick = () => { closeSheet(true); S.lastDiff = +b.dataset.lv; save(); startGameFlow(+b.dataset.lv); });
}

/* ---- delegated actions ---- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],button[data-tab]'); if (!t) return;
  if (t.dataset.tab && !t.dataset.act) { showTab(t.dataset.tab); return; }
  const a = t.dataset.act;
  const acts = {
    'close-sheet': () => closeSheet(),
    undo, redo, erase, notes: toggleNotes, hint: openHint,
    'hint-next': hintNext, 'hint-close': closeHint,
    resume: () => setPaused(false), restart: () => restartGame(), newpick: pickDifficulty,
    'pz-home': () => { saveGame(); showTab('home'); },
    academy: () => toast(`Technique Academy lessons arrive in P1. Hints already explain ${TECHS.filter(t => t.hint).length} techniques.`),
  };
  if (acts[a]) { e.preventDefault(); acts[a](); }
  else if (typeof ACTIONS !== 'undefined' && ACTIONS[a]) { e.preventDefault(); ACTIONS[a](t, e); }
});
$('#g-back').onclick = () => { if (G && !G.finished) saveGame(); showTab(prevTab === 'settings' ? 'home' : prevTab); };
$('#g-menu').onclick = () => quickSettings();
$('#g-timer-btn').onclick = () => setPaused(!G.paused);
$('#g-restart').onclick = () => { if (G && !G.finished) restartGame(); };
function quickSettings() {
  const rows = [['area', 'Highlight areas'], ['same', 'Highlight identical numbers'], ['dup', 'Highlight duplicates'], ['autoRemove', 'Auto-remove notes'], ['hideUsed', 'Hide used numbers'], ['showTimer', 'Show timer'], ['showScore', 'Show score']];
  const paint = () => {
    openSheet(`${sheetHead('Game settings')}<div class="list">${rows.map(([k, t]) => `<button class="li" role="switch" aria-checked="${!!S.settings[k]}" data-q="${k}"><div style="flex:1"><div class="t">${t}</div></div><span class="switch" aria-checked="${!!S.settings[k]}" aria-hidden="true"></span></button>`).join('')}</div>
      <button class="btn ghost block" id="q-all" style="margin-top:14px">${ic('gear', 'sm')}All settings</button>`);
    $$('#sheet-body [data-q]').forEach(b => b.onclick = () => { const k = b.dataset.q; S.settings[k] = !S.settings[k]; save(); renderGame(); paint(); });
    $('#q-all').onclick = () => { closeSheet(true); saveGame(); showTab('settings'); };
  };
  paint();
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if ($('#sheet').classList.contains('show')) { closeSheet(); return; } }
  if (!G || !$('#game').classList.contains('active') || $('#sheet').classList.contains('show')) return;
  const k = e.key, mod = e.metaKey || e.ctrlKey;
  if (mod && k.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (G.paused) return;
  if (/^[1-9]$/.test(k)) { e.preventDefault(); if (S.settings.input === 'number') { G.lock = +k; } if (G.sel >= 0) place(G.sel, +k, G.notesMode); else renderGame(); return; }
  if (k === 'Backspace' || k === 'Delete' || k === '0') { e.preventDefault(); erase(); return; }
  if (k === 'n' || k === 'N') { toggleNotes(); return; }
  if (k === 'h' || k === 'H') { openHint(); return; }
  if (k === 'p' || k === 'P' || k === ' ' || (k === 'Escape' && G.paused)) { e.preventDefault(); setPaused(!G.paused); return; }
  const mv = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[k];
  if (mv) { e.preventDefault(); let i = G.sel < 0 ? 40 : G.sel; const r = Engine.ROW(i), c = Engine.COL(i); if (mv === -9 && r > 0) i -= 9; if (mv === 9 && r < 8) i += 9; if (mv === -1 && c > 0) i--; if (mv === 1 && c < 8) i++; G.sel = i; G.hintView = null; renderGame(); cellEls[i]?.focus({ preventScroll: true }); }
});
