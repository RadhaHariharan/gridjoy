/* Board DOM, fitting the board to the screen, and rendering the play screen. */
/* ---- board DOM ---- */
let cellEls = [];
function buildBoard() {
  const b = $('#board'); b.innerHTML = '';
  cellEls = new Array(81);
  for (let bx = 0; bx < 9; bx++) {
    const box = document.createElement('div'); box.className = 'box'; box.setAttribute('role', 'presentation');
    for (let k = 0; k < 9; k++) {
      const r = ((bx / 3) | 0) * 3 + ((k / 3) | 0), c = (bx % 3) * 3 + (k % 3), i = r * 9 + c;
      const el = document.createElement('button'); el.className = 'cell'; el.dataset.i = i; el.type = 'button';
      el.addEventListener('pointerdown', e => { e.preventDefault(); tapCell(i); });
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapCell(i); } });
      box.appendChild(el); cellEls[i] = el;
    }
    b.appendChild(box);
  }
  const fr = $('#board-frame');
  fr.querySelectorAll('.corner,.clabs,.rlabs').forEach(x => x.remove());
  const n9 = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<span>${n}</span>`).join('');
  fr.insertAdjacentHTML('afterbegin', `<span class="corner"></span><div class="clabs" aria-hidden="true">${n9}</div><div class="rlabs" aria-hidden="true">${n9}</div>`);
}
function buildControls() {
  const tools = () => `
    <button class="tool" data-act="undo" aria-label="Undo">${ic('undo')}Undo</button>
    <button class="tool" data-act="redo" aria-label="Redo">${ic('redo')}Redo</button>
    <button class="tool" data-act="erase" aria-label="Erase">${ic('erase')}Erase</button>
    <button class="tool" data-act="notes" aria-pressed="false" aria-label="Notes">${ic('pencil')}Notes<span class="badge">OFF</span></button>
    <button class="tool" data-act="hint" aria-label="Hint">${ic('bulb')}Hint<span class="badge free" data-hintbadge>FREE</span></button>`;
  $('#tools-a').innerHTML = tools(); $('#tools-b').innerHTML = tools();
  const keys = () => [1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button class="key" data-key="${d}" aria-label="Number ${d}"><b>${d}</b><small></small></button>`).join('');
  $('#pad-a').innerHTML = keys(); $('#pad-b').innerHTML = keys();
  $$('.key').forEach(k => {
    let lp = null, long = false;
    k.addEventListener('pointerdown', e => { long = false; if (!S.settings.longPress) return; lp = setTimeout(() => { long = true; inputDigit(+k.dataset.key, true); haptic(); }, 450); });
    const cancel = () => clearTimeout(lp);
    k.addEventListener('pointerup', cancel); k.addEventListener('pointerleave', cancel);
    k.addEventListener('click', e => { if (long) return; inputDigit(+k.dataset.key); });
  });
}

/* ---- layout (fit board to screen) ---- */
function layoutGame() {
  if (!G || !$('#game').classList.contains('active')) return;
  const app = $('#app'), W = app.clientWidth, H = app.clientHeight;
  const wrap = $('#g-wrap'), cs = getComputedStyle(wrap);
  const pt = parseFloat(cs.paddingTop), pb = parseFloat(cs.paddingBottom);
  const landscape = W >= 900 && W > H * 1.08;
  const tabletP = !landscape && W >= 700;
  const senior = S.settings.senior;
  $('#game').classList.toggle('landscape', landscape); $('#game').classList.toggle('tabletp', tabletP);
  const top = 48, status = 46;
  let board, keyH;
  const padA = $('#pad-a');
  if (landscape) {
    keyH = senior ? 74 : 66;
    board = Math.min(H - pt - pb - top - status - 8, W * 0.56, 780);
  } else if (tabletP) {
    keyH = senior ? 84 : 74; padA.classList.remove('grid3');
    board = Math.min(W - 56, H - pt - pb - top - status - 80 - keyH - 8, 760);
  } else {
    keyH = H < 700 ? (senior ? 50 : 44) : (senior ? 60 : 52); padA.classList.add('grid3');
    const padH = keyH * 3 + 16;
    board = Math.min(W - 32, H - pt - pb - top - status - 76 - padH - 2);
    const spare = H - pt - pb - top - status - 76 - board - 16 - 12;
    keyH = Math.max(keyH, Math.min(senior ? 72 : 64, Math.floor(spare / 3)));
    const left = H - pt - pb - top - status - 76 - board - (keyH * 3 + 16) - 4;
    $('#game').style.setProperty('--tgap', Math.max(10, Math.min(28, left * .4)) + 'px');
  }
  const coords = !!S.settings.coords; $('#board-frame').classList.toggle('coords', coords);
  if (coords) board -= 18;
  board = Math.max(240, Math.floor(board));
  const thick = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--thick')) || 2;
  const cell = (board - thick * 4 - 6) / 9;
  const g = $('#game'); g.style.setProperty('--board', board + 'px'); g.style.setProperty('--cell', cell + 'px'); g.style.setProperty('--key-h', keyH + 'px');
}
new ResizeObserver(() => layoutGame()).observe(document.getElementById('app'));

/* ---- rendering ---- */
function conflictsAt(i) { const v = G.values[i]; if (!v) return false; return Engine.PEERS[i].some(p => G.values[p] === v); }
function renderGame() {
  if (!G) return;
  const st = S.settings, L = LV[G.level];
  $('#g-name').textContent = (G.daily ? 'Daily · ' : G.duelId ? 'Duel · ' : '') + L.name;
  $('#g-sub').textContent = G.daily ? new Date(G.dayKey + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }) + (G.practice ? ' · practice' : '') : G.relax ? 'Relax mode' : `Par ${L.par} min`;
  const limit = G.relax || st.checking === 'off' ? 0 : st.limit;
  $('#g-mist').innerHTML = st.checking === 'off' ? 'Off' : limit ? `<b class="${G.mistakes ? 'bad' : ''}">${G.mistakes}</b>/${limit}` : `<b class="${G.mistakes ? 'bad' : ''}">${G.mistakes}</b>`;
  $('#g-timer').textContent = st.showTimer ? fmt(G.time) : '––:––';
  $('#g-mid').innerHTML = st.showScore && !G.relax ? `<span class="gs-l">Score</span><span class="gs-v num">${nf(G.score)}</span>` : `<span class="gs-l">Coins</span><span class="gs-v num" style="color:var(--coin)">${nf(S.coins)}</span>`;
  const bst = (S.stats[L.id] || {}).best;
  $('#g-best').innerHTML = `<span class="gs-l">${bst ? 'Best' : 'Par'}</span><span class="gs-v">${ic(bst ? 'trophy' : 'clock', 'xs')}<b class="num">${bst ? fmtShort(bst) : L.par + ':00'}</b></span>`;
  $('#g-best').setAttribute('aria-label', bst ? `Your best ${L.name} time ${fmtShort(bst)}` : `Par time ${L.par} minutes`);
  const sel = G.sel, selVal = st.input === 'number' && G.lock ? G.lock : sel >= 0 ? G.values[sel] : 0;
  const hv = G.hintView;
  const peers = sel >= 0 ? new Set([sel, ...Engine.PEERS[sel]]) : new Set();
  const errSet = new Set(G.errors);
  for (let i = 0; i < 81; i++) {
    const el = cellEls[i]; if (!el) continue;
    const v = G.values[i], cls = ['cell'];
    if (v) cls.push(G.given[i] ? 'given' : 'player');
    if (hv) {
      if (hv.area && hv.area.includes(i)) cls.push('area');
      if (hv.proof && hv.proof.includes(i)) cls.push('proof');
      if (hv.target === i) cls.push('target');
    } else {
      if (st.area && peers.has(i) && i !== sel) cls.push('area');
      if (st.same && selVal && v === selVal && i !== sel) cls.push('same');
      if (i === sel) cls.push('sel');
    }
    if (errSet.has(i)) cls.push('err');
    else if (st.checking === 'conflicts' && st.dup && conflictsAt(i) && !G.given[i]) cls.push('err');
    else if (st.dup && st.checking !== 'off' && v && conflictsAt(i) && G.given[i] && Engine.PEERS[i].some(p => errSet.has(p) && G.values[p] === v)) cls.push('conflict');
    el.className = cls.join(' ');
    let html = '';
    if (v) html = `<span class="v">${v}</span>`;
    else if (G.notes[i]) {
      html = '<div class="notes" aria-hidden="true">';
      for (let d = 1; d <= 9; d++) {
        const on = G.notes[i] & (1 << d);
        const c = !on ? '' : (st.same && selVal === d && !hv ? 'hl' : (st.dup && Engine.PEERS[i].some(p => G.values[p] === d) ? 'bad' : ''));
        html += `<i class="${c}">${on ? d : ''}</i>`;
      }
      html += '</div>';
    }
    if (el._h !== html) { el.innerHTML = html; el._h = html; }
    const r = Engine.ROW(i) + 1, c = Engine.COL(i) + 1;
    el.setAttribute('aria-label', `Row ${r}, column ${c}, ${v ? v + (G.given[i] ? ', given' : '') + (errSet.has(i) ? ', mistake' : '') : G.notes[i] ? 'notes ' + Engine.digitsOf(G.notes[i]).join(' ') : 'empty'}`);
    el.tabIndex = i === (sel >= 0 ? sel : 0) ? 0 : -1;
  }
  // controls state
  const counts = {}; for (let i = 0; i < 81; i++) if (G.values[i] && (st.checking !== 'auto' || G.values[i] === G.solution[i])) counts[G.values[i]] = (counts[G.values[i]] || 0) + 1;
  $$('.key').forEach(k => {
    const d = +k.dataset.key, left = 9 - (counts[d] || 0);
    k.querySelector('small').textContent = st.remaining && left > 0 ? left : '';
    k.classList.toggle('hidden', st.hideUsed && left <= 0);
    k.classList.toggle('done', !st.hideUsed && left <= 0);
    k.setAttribute('aria-pressed', st.input === 'number' && G.lock === d ? 'true' : 'false');
    k.setAttribute('aria-label', `Number ${d}${left > 0 ? `, ${left} left` : ', all placed'}${G.notesMode ? ', notes mode' : ''}`);
  });
  $$('.pad').forEach(p => p.classList.toggle('notes-on', G.notesMode));
  $$('[data-act="notes"]').forEach(b => { b.setAttribute('aria-pressed', G.notesMode); b.querySelector('.badge').textContent = G.notesMode ? 'ON' : 'OFF'; });
  $$('[data-act="undo"]').forEach(b => b.disabled = !G.undo.length);
  $$('[data-act="redo"]').forEach(b => b.disabled = !G.redo.length);
  $$('[data-act="hint"]').forEach(b => b.hidden = st.hintDepth === 0);
  const hb = hintBadge(); $$('[data-hintbadge]').forEach(b => { b.textContent = hb.t; b.className = 'badge' + (hb.free ? ' free' : ''); });
  renderSideInfo();
  // pause overlay
  const ov = $('#pause-ov');
  if (G.paused) {
    ov.innerHTML = `<div class="pz-card"><div class="pz-icon">${ic('pause')}</div><h2 id="pz-title">Game paused</h2>
      <div class="pz-stats"><div><span>Difficulty</span><b>${G.daily ? 'Daily · ' : ''}${L.name}</b></div><div><span>Time</span><b class="num">${fmt(G.time)}</b></div><div><span>Mistakes</span><b>${G.mistakes}${limit ? '/' + limit : ''}</b></div></div>
      <button class="btn primary block" data-act="resume" style="height:54px;font-size:17px">${ic('play', 'sm')}Resume</button>
      <div class="pz-row"><button class="btn ghost" data-act="restart">${ic('refresh', 'sm')}Restart</button><button class="btn ghost" data-act="newpick">${ic('plus', 'sm')}New game</button></div>
      <button class="btn block pz-link" data-act="pz-home">Save and go Home</button></div>`;
    ov.classList.add('show');
  } else ov.classList.remove('show');
  $('#board').classList.toggle('paused', !!G.paused);
  const tb = $('#g-timer-btn'); tb.setAttribute('aria-label', G.paused ? 'Resume game' : 'Pause game');
  tb.querySelector('.pz').innerHTML = ic(G.paused ? 'play' : 'pause');
  tb.classList.toggle('on', !!G.paused); $('#g-timer').classList.toggle('paused', !!G.paused);
}
function hintBadge() {
  if (!G) return { t: '' };
  if (S.completed < ECON.hints.learnerPuzzles) return { t: 'FREE', free: true };
  return { t: 'L1 FREE', free: true };
}
function renderSideInfo() {
  if (!$('#game').classList.contains('landscape')) return;
  const L = LV[G.level];
  $('#side-info').innerHTML = `<div class="between"><div><div style="font-weight:700;font-size:17px">${G.daily ? 'Daily challenge' : L.name}</div><div class="muted" style="font-size:13px">${L.tech} · par ${L.par} min</div></div><span class="chip coin">${ic('coin', 'xs')}${nf(S.coins)}</span></div>
  <div class="row" style="margin-top:12px;gap:8px;flex-wrap:wrap"><span class="chip">${G.hintsL2 + G.hintsL3} hints</span><span class="chip">${nf(G.score)} pts</span>${G.notesMode ? '<span class="chip accent">Notes on</span>' : ''}</div>
  <div class="muted" style="font-size:12px;margin-top:12px">Keyboard: 1–9 place · arrows move · N notes · Delete erase · ⌘Z undo · H hint · P pause</div>`;
}
