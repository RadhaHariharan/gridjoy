/* Bottom sheets and dialogs: open, close, confirm and option pickers. */
/* ---------------- sheets ---------------- */
let sheetClose = null;
function openSheet(html, { onClose, wide, dialog } = {}) {
  const body = $('#sheet-body'), head = $('#sheet-head');
  body.innerHTML = html; body.scrollTop = 0; $('#sheet').classList.toggle('dialog', !!dialog);
  const h = body.firstElementChild && body.firstElementChild.classList.contains('sh-head') ? body.firstElementChild : null;
  head.innerHTML = ''; if (h) head.appendChild(h); // the title row stays fixed; only the content scrolls
  head.classList.remove('scrolled'); $('#sheet').classList.toggle('headed', !!h);
  $('#sheet').classList.add('show'); $('#scrim').classList.add('show');
  sheetClose = onClose || null;
  setTimeout(() => { const f = $('#sheet-body').querySelector('button,[tabindex],input') || $('#sheet-head').querySelector('button'); f && f.focus({ preventScroll: true }); }, 60);
}
function closeSheet(silent) {
  if (!$('#sheet').classList.contains('show')) return;
  $('#sheet').classList.remove('show'); $('#scrim').classList.remove('show');
  const cb = sheetClose; sheetClose = null; if (!silent && cb) cb();
}
$('#scrim').addEventListener('click', () => closeSheet());
$('#sheet-body').addEventListener('scroll', e => $('#sheet-head').classList.toggle('scrolled', e.target.scrollTop > 2), { passive: true });
// A sheet's title row. openSheet moves it into the fixed header (#sheet-head), so only the content below scrolls.
// opts.back: an action name for a back button on the left (e.g. 'academy-open'); opts.extra: HTML under the subtitle.
const sheetHead = (title, sub, opts = {}) => `<header class="sh-head${opts.back ? ' has-back' : ''}">${opts.back ? `<button class="icon-btn sh-back" data-act="${opts.back}" aria-label="${opts.backLabel || 'Back'}">${ic('back', 'sm')}</button>` : ''}<div class="sh-titles"><h2 id="sheet-title">${title}</h2>${sub ? `<p class="sh-sub">${sub}</p>` : ''}</div><button class="icon-btn sh-close" data-act="close-sheet" aria-label="Close">${ic('close', 'sm')}</button>${opts.extra || ''}</header>`;
function confirmSheet({ title, body, ok, cancel = 'Cancel', danger, onOk, icon }) {
  openSheet(`<div style="text-align:center"><div class="dlg-icon ${danger ? 'danger' : ''}">${ic(icon || (danger ? 'info' : 'sparkle'))}</div><h2 id="sheet-title" style="margin-bottom:8px">${title}</h2><p style="margin:0 0 20px;color:var(--ink-2);line-height:1.45;font-size:15px">${body}</p></div>
  <div class="stack gap8"><button class="btn ${danger ? 'dark' : 'primary'} block" id="cf-ok">${ok}</button><button class="btn ghost block" data-act="close-sheet">${cancel}</button></div>`, { dialog: true });
  $('#cf-ok').onclick = () => { closeSheet(true); onOk(); };
}
// Mini-game Endless: ending a game by choice. Shows what the score pays now, then ends it (onOk).
function endEndlessSheet(score, rw, league, minScore, onOk) {
  const lg = Math.min(league, Math.max(0, miniLeagueLeft()));
  confirmSheet({ title: 'End this Endless game?', icon: 'check', ok: 'End game', cancel: 'Keep playing', onOk,
    body: score < minScore ? `Your score is ${nf(score)}. Endless pays from ${nf(minScore)} points, so ending now earns nothing.`
      : `Your score is ${nf(score)}. You get +${rw.coins} coin${rw.coins === 1 ? '' : 's'}, +${rw.xp} XP${lg ? ` and +${nf(lg)} League points` : ''}.` });
}
// The rewards line of an Endless results sheet; explains a score below the minimum instead of showing +0.
const endlessRewardLine = (rw, minScore) => `<div class="l" style="color:var(--ink);font-weight:700"><span>Rewards</span><span>${rw.coins || rw.xp ? `<span style="color:var(--coin)">+${rw.coins} coin${rw.coins === 1 ? '' : 's'}</span> · <span style="color:var(--xp)">+${rw.xp} XP</span>` : `from ${nf(minScore)} points`}</span></div>`;
// Every coin spend goes through here: spends over ECON.confirmSpendOver ask first (PRD), smaller ones are one tap.
function spendCoins(cost, what, onOk) {
  if (S.coins < cost) { toast(`Not enough coins: ${what} costs ${nf(cost)}`); return false; }
  const pay = () => { S.coins -= cost; save(); onOk(); };
  if (cost > ECON.confirmSpendOver) confirmSheet({ title: `Spend ${nf(cost)} coins?`, body: `${what.charAt(0).toUpperCase() + what.slice(1)} costs ${nf(cost)} coins. You'll have ${nf(S.coins - cost)} left.`, ok: `Spend ${nf(cost)} coins`, icon: 'coin', onOk: pay });
  else pay();
  return true;
}
function optionsSheet(title, opts, cur, onPick, note) {
  openSheet(`${sheetHead(title)}${note ? `<p class="muted" style="margin:-6px 0 12px;font-size:13.5px">${note}</p>` : ''}<div class="list">${opts.map(o => `<button class="li" data-opt="${esc(o.v)}" role="radio" aria-checked="${String(o.v) === String(cur)}"><div style="flex:1"><div class="t">${o.l}</div>${o.s ? `<div class="s">${o.s}</div>` : ''}</div>${String(o.v) === String(cur) ? `<span style="color:var(--accent)">${ic('check', 'sm')}</span>` : ''}</button>`).join('')}</div>`);
  $$('#sheet-body [data-opt]').forEach(b => b.onclick = () => { const o = opts.find(x => String(x.v) === b.dataset.opt); closeSheet(true); onPick(o.v); });
}
