/* Bottom sheets and dialogs: open, close, confirm and option pickers. */
/* ---------------- sheets ---------------- */
let sheetClose = null;
function openSheet(html, { onClose, wide, dialog } = {}) {
  $('#sheet-body').innerHTML = html; $('#sheet').classList.toggle('dialog', !!dialog);
  $('#sheet').classList.add('show'); $('#scrim').classList.add('show');
  sheetClose = onClose || null;
  setTimeout(() => { const f = $('#sheet-body').querySelector('button,[tabindex]'); f && f.focus({ preventScroll: true }); }, 60);
}
function closeSheet(silent) {
  if (!$('#sheet').classList.contains('show')) return;
  $('#sheet').classList.remove('show'); $('#scrim').classList.remove('show');
  const cb = sheetClose; sheetClose = null; if (!silent && cb) cb();
}
$('#scrim').addEventListener('click', () => closeSheet());
const sheetHead = (title, sub) => `<div class="between" style="margin-bottom:${sub ? 4 : 14}px"><h2 id="sheet-title">${title}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close" style="margin-right:-10px">${ic('close', 'sm')}</button></div>${sub ? `<p class="muted" style="margin:0 0 16px;font-size:14px;line-height:1.4">${sub}</p>` : ''}`;
function confirmSheet({ title, body, ok, cancel = 'Cancel', danger, onOk, icon }) {
  openSheet(`<div style="text-align:center"><div class="dlg-icon ${danger ? 'danger' : ''}">${ic(icon || (danger ? 'info' : 'sparkle'))}</div><h2 id="sheet-title" style="margin-bottom:8px">${title}</h2><p style="margin:0 0 20px;color:var(--ink-2);line-height:1.45;font-size:15px">${body}</p></div>
  <div class="stack gap8"><button class="btn ${danger ? 'dark' : 'primary'} block" id="cf-ok">${ok}</button><button class="btn ghost block" data-act="close-sheet">${cancel}</button></div>`, { dialog: true });
  $('#cf-ok').onclick = () => { closeSheet(true); onOk(); };
}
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
