/* Desktop preview: device sizes, scaling and the preview bar buttons. */
/* ---------------- device preview ---------------- */
const DEVICES = { se: { w: 375, h: 667, t: 20, b: 0 }, phone: { w: 393, h: 852, t: 54, b: 34, island: 1 }, ipadp: { w: 820, h: 1180, t: 24, b: 20, tablet: 1 }, ipadl: { w: 1180, h: 820, t: 24, b: 20, tablet: 1 }, fit: {} };
let curDev = 'fit';
function applyDevice(id) {
  curDev = id; try { localStorage.setItem('gridjoy.preview', id); } catch (e) { }
  const dev = $('#device'), app = $('#app'), d = DEVICES[id];
  $$('#preview-bar [data-dev]').forEach(b => b.setAttribute('aria-pressed', b.dataset.dev === id));
  dev.querySelectorAll('.island,.homebar').forEach(x => x.remove());
  if (id === 'fit') { document.body.classList.add('fit'); app.style.removeProperty('--sim-top'); app.style.removeProperty('--sim-bottom'); dev.style.width = ''; dev.style.height = ''; dev.style.transform = ''; dev.classList.remove('tablet'); layoutGame(); return; }
  document.body.classList.remove('fit');
  dev.style.width = d.w + 'px'; dev.style.height = d.h + 'px'; dev.classList.toggle('tablet', !!d.tablet);
  app.style.setProperty('--sim-top', d.t + 'px'); app.style.setProperty('--sim-bottom', d.b + 'px');
  if (d.island) { const i = document.createElement('div'); i.className = 'island'; dev.appendChild(i); }
  if (d.b) { const h = document.createElement('div'); h.className = 'homebar'; dev.appendChild(h); }
  scaleDevice();
}
function scaleDevice() {
  if (curDev === 'fit') return; const d = DEVICES[curDev];
  const sw = $('#stage').clientWidth || innerWidth;
  const bh = ($('#preview-bar').classList.contains('placed') ? 0 : $('#preview-bar').offsetHeight) + 50;
  const s = Math.min((sw - 60) / d.w, (innerHeight - bh) / d.h, 1);
  $('#device').style.transform = `translateY(${Math.round((bh - 50) / 2 + 8)}px) scale(${s})`;
}
addEventListener('resize', scaleDevice);
const _applyDevice = applyDevice; applyDevice = d => { _applyDevice(d); requestAnimationFrame(() => stickCols()); };
$$('#preview-bar [data-dev]').forEach(b => b.onclick = () => applyDevice(b.dataset.dev));
function paintThemeBtn() { const d = ['dark', 'truedark'].includes(S.settings.theme) || (S.settings.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches); const b = $('#pv-theme'); b.innerHTML = `<em class="lf">${d ? 'Light theme' : 'Dark theme'}</em><em class="ls" aria-hidden="true">${d ? 'Light' : 'Dark'}</em>`; b.title = d ? 'Light theme' : 'Dark theme'; }
$$('#preview-bar [data-pv]').forEach(b => b.onclick = () => {
  const a = b.dataset.pv;
  closeSheet(true);
  if (a === 'sample') { loadDemo(); G = null; applySettings(); buildNav(); showTab('home'); toast('Sample data loaded: Level 12, 7-day streak, Gold league'); }
  if (a === 'fresh') { const st = { ...S.settings }; S = freshState(); S.settings = st; G = null; save(); applySettings(); buildNav(); obPick = 'some'; showOnboarding(); }
  if (a === 'theme') { const d = ['dark', 'truedark'].includes(S.settings.theme) || (S.settings.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches); S.settings.theme = d ? 'light' : 'dark'; save(); applySettings(); render(curTab); if (G) renderGame(); }
  paintThemeBtn();
});
