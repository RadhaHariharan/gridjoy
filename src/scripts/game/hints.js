/* Hint ladder (nudge, technique, answer), who pays for a hint, and the not-enough-coins sheet. */
/* ---- hints ---- */
function hintCost(level) {
  const c = Rules.hintPrice(G.level, level, G.paidHints);
  if (S.devLearner != null ? S.devLearner : S.completed < ECON.hints.learnerPuzzles) return { cost: 0, label: 'Free while you learn', learner: true };
  if (S.premium) { const t = dayKey(); if (S.premHints.day !== t) S.premHints = { day: t, used: 0 }; if (S.premHints.used < ECON.hints.premiumPerDay) return { cost: 0, label: `Premium · ${ECON.hints.premiumPerDay - S.premHints.used} left`, prem: true }; }
  if (!S.freeHintUsed) return { cost: 0, label: 'Free today', daily: true };
  if (S.hintTokens > 0) return { cost: 0, label: `Hint token · ${S.hintTokens} left`, token: true };
  return { cost: Math.round(c), label: `${Math.round(c)} coins` };
}
function openHint() {
  if (!G || G.finished || G.paused) return;
  if (S.settings.hintDepth === 0) return;
  if (!G.started) G.started = true;
  const wrong = G.values.findIndex((v, i) => v && !G.given[i] && v !== G.solution[i]);
  if (wrong >= 0) {
    G.sel = wrong; G.hintView = { area: [wrong], proof: [], target: wrong, keep: true }; renderGame();
    const r = Engine.ROW(wrong) + 1, c = Engine.COL(wrong) + 1;
    showHintUI({
      tone: 'warn', icon: 'info', title: 'Mistake check', sub: 'Always free',
      body: `<h3 class="hp-h">This ${G.values[wrong]} doesn't fit</h3><p class="hp-p">The ${G.values[wrong]} in row ${r}, column ${c} isn't part of the solution. Fix it first, then ask for a hint again.</p>`,
      foot: `<button class="btn ghost" data-act="hint-close">Keep it</button><button class="btn primary" id="h-fix">${ic('erase', 'sm')}Remove it</button>`
    });
    $('#h-fix').onclick = () => { G.sel = wrong; G.hintView = null; erase(); closeHint(); };
    return;
  }
  const H = Engine.explain(G.values, G.solution);
  if (!H) return;
  G.hint = { H, level: 1 }; G.hintsL1++;
  G.hintView = { area: H.nudgeArea, proof: [], target: -1, keep: true };
  renderGame(); paintHint();
}
function paintHint() {
  const { H, level } = G.hint, depth = S.settings.hintDepth;
  const names = ['Nudge', 'Technique', 'Answer'];
  const prog = `<ol class="hp-prog" aria-label="Hint steps">${names.map((n, k) => { const s = k + 1; const st = s < level ? 'done' : s === level ? 'cur' : (s === 3 && depth < 3 ? 'off' : ''); return `<li class="hp-seg ${st}" ${s === level ? 'aria-current="step"' : ''}><i></i><span>${s < level ? ic('check', 'xs') : `<em>${s}</em>`}${n}</span></li>`; }).join('')}</ol>`;
  const costTag = c => c.cost ? `<span class="hp-cost">${ic('coin', 'xs')}${c.cost}</span>` : `<span class="hp-cost free">${c.prem ? 'Premium' : 'Free'}</span>`;
  const r = Engine.ROW(H.i) + 1, c = Engine.COL(H.i) + 1;
  let body = '', foot = '';
  if (level === 1) {
    body = `<h3 class="hp-h">Where to look</h3><p class="hp-p">${H.nudge}</p>`;
    foot = `<button class="btn ghost" data-act="hint-close">I'll look</button><button class="btn primary" data-act="hint-next">Technique${costTag(hintCost(2))}</button>`;
  } else if (level === 2) {
    const digits = H.missing ? `<div class="hp-digits" role="img" aria-label="This cell already sees every digit except ${H.missing}">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => d === H.missing ? `<i class="q">?</i>` : `<i>${d}</i>`).join('')}</div>` : '';
    body = `<div class="hp-hrow"><h3 class="hp-h">${H.tech}</h3><button class="hp-link" data-act="academy">${ic('book', 'xs')}Learn</button></div><p class="hp-p">${H.technique}</p>${digits}`;
    foot = `<button class="btn ghost" data-act="hint-close">I'll try it</button>${depth >= 3 ? `<button class="btn primary" data-act="hint-next">Answer${costTag(hintCost(3))}</button>` : ''}`;
  } else {
    const why = H.steps.filter(s => !/^So the/.test(s));
    body = `<div class="hp-answer"><span class="hp-digit">${H.d}</span><div><b>Placed in row ${r}, column ${c}</b><span>Highlighted cells show why</span></div></div>
      <ol class="hp-why">${why.map(s => `<li>${s}</li>`).join('')}</ol>`;
    foot = `<button class="btn primary" data-act="hint-close">Continue playing</button>`;
  }
  const assists = Math.max(.5, 1 - .1 * G.hintsL2 - .2 * G.hintsL3 - (G.autoNotesUsed ? .2 : 0));
  body += `<p class="hp-note">${ic('info', 'xs')}<span>Nudges are free and never lower rewards. Coin reward for this puzzle: <b>×${assists.toFixed(1)}</b></span></p>`;
  showHintUI({ icon: 'bulb', title: 'Hint', sub: `Step ${level} of ${depth >= 3 ? 3 : 2} · ${names[level - 1]}`, prog, body, foot });
}
function showHintUI({ tone = '', icon, title, sub, prog = '', body, foot }) {
  const land = $('#game').classList.contains('landscape');
  const html = `<div class="hp ${tone}">
    <header class="hp-head"><span class="hp-ico">${ic(icon, 'sm')}</span><div class="hp-tt"><b>${title}</b><span>${sub}</span></div><button class="hp-x" data-act="hint-close" aria-label="Close hint">${ic('close', 'sm')}</button></header>
    ${prog}<div class="hp-body">${body}</div><footer class="hp-foot">${foot}</footer></div>`;
  let host;
  if (land) {
    host = $('#side-hint');
    $('#game').classList.add('hinting');
    const bf = $('#board-frame').getBoundingClientRect(), si = $('#side-info').getBoundingClientRect(), gap = 14;
    host.style.height = Math.max(260, Math.round(bf.height - si.height - gap)) + 'px';
  } else { host = $('#hint-panel'); $('.g-main').classList.add('hinting'); }
  host.innerHTML = html;
  const bd = host.querySelector('.hp-body');
  const fade = () => bd.classList.toggle('more', bd.scrollTop + bd.clientHeight < bd.scrollHeight - 2);
  bd.addEventListener('scroll', fade, { passive: true }); requestAnimationFrame(fade);
}
function closeHint() {
  closeSheet(true); const s = $('#side-hint'); s.innerHTML = ''; s.style.height = ''; $('#game').classList.remove('hinting');
  $('#hint-panel').innerHTML = ''; $('.g-main').classList.remove('hinting');
  if (G) { G.hintView = null; G.hint = null; renderGame(); }
}
function hintNext() {
  const next = G.hint.level + 1, c = hintCost(next);
  const go = () => {
    G.hint.level = next; const H = G.hint.H;
    if (next === 2) { G.hintsL2++; G.hintView = { area: H.area, proof: H.proof, target: H.i, keep: true }; }
    if (next === 3) {
      G.hintsL3++; pushUndo(); G.values[H.i] = H.d; G.notes[H.i] = 0; G.hintCells.push(H.i); G.errors = G.errors.filter(x => x !== H.i);
      if (S.settings.autoRemove) for (const p of Engine.PEERS[H.i]) G.notes[p] &= ~(1 << H.d);
      G.combo = 0; G.sel = H.i; G.hintView = { area: H.area, proof: H.proof, target: -1, keep: true };
      unitBonusesSilent(H.i, H.d);
    }
    S.hintsUsedTotal++; save(); saveGame(); renderGame(); paintHint();
    if (next === 3) setTimeout(checkComplete, 50);
  };
  if (c.cost === 0) { if (c.prem) S.premHints.used++; else if (c.daily) S.freeHintUsed = true; else if (c.token) S.hintTokens--; go(); return; }
  if (S.coins >= c.cost) { S.coins -= c.cost; G.paidHints++; toast(`−${c.cost} coins`); go(); return; }
  insufficient(c.cost, next, go);
}
function unitBonusesSilent(i, d) { const units = [['row', Engine.ROW(i)], ['col', Engine.COL(i)], ['box', Engine.BOX(i)]]; for (const [t, u] of units) { const k = t + u; if (!G.doneUnits.includes(k) && Engine.UNITS[t][u].every(c => G.values[c] === G.solution[c])) G.doneUnits.push(k); } }
const AD_HINTS_PER_DAY = ECON.hints.adPerDay;
function adHintsLeft() { const t = dayKey(); if (!S.adHints || S.adHints.day !== t) S.adHints = { day: t, used: 0 }; return Math.max(0, AD_HINTS_PER_DAY - S.adHints.used); }
function insufficient(cost, level, go) {
  closeSheet(true);
  openSheet(`${sheetHead('Not enough coins', `This hint costs ${cost} coins and you have ${nf(S.coins)}. Pick another way, your puzzle stays open.`)}
  <div class="list">
    ${(() => { const left = adHintsLeft(); return `<button class="li" id="ins-ad" ${left ? '' : 'disabled aria-disabled="true"'}><span class="qi" style="color:var(--accent)">${ic('video')}</span><div style="flex:1"><div class="t">Watch a short ad for this hint</div><div class="s">${left ? `${left} of ${AD_HINTS_PER_DAY} ad hints left today` : 'No ad hints left today · back tomorrow'}</div></div>${left ? ic('chev', 'sm') : ''}</button>`; })()}
    <button class="li" id="ins-nudge"><span style="color:var(--success)">${ic('bulb')}</span><div style="flex:1"><div class="t">Use the free nudge instead</div><div class="s">Level 1 is always free</div></div>${ic('chev', 'sm')}</button>
    <button class="li" id="ins-coins"><span style="color:var(--coin)">${ic('coin')}</span><div style="flex:1"><div class="t">Get coins</div><div class="s">1,000 / 3,000 / 10,000 coin packs</div></div>${ic('chev', 'sm')}</button>
    <button class="li" id="ins-prem"><span style="color:var(--xp)">${ic('sparkle')}</span><div style="flex:1"><div class="t">Try GridJoy Premium</div><div class="s">${ECON.hints.premiumPerDay} free hints a day, no banners</div></div>${ic('chev', 'sm')}</button>
  </div>`, { onClose: () => { if (G) { G.hintView = null; G.hint = null; renderGame(); } } });
  $('#ins-ad').onclick = () => { if (!adHintsLeft()) return; closeSheet(true); showAd(`Level ${level} hint`, () => { adHintsLeft(); S.adHints.used++; save(); go(); }); };
  $('#ins-nudge').onclick = () => { closeSheet(true); G.hint.level = 1; paintHint(); };
  $('#ins-coins').onclick = () => { closeSheet(true); saveGame(); showTab('store'); };
  $('#ins-prem').onclick = () => { closeSheet(true); saveGame(); showTab('store'); };
}
