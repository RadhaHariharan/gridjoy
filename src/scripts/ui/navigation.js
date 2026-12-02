/* Tabs, sidebar, screen switching and the main render function. */
/* ---------------- navigation ---------------- */
const TABS = [{ id: 'home', label: 'Home', icon: 'home' }, { id: 'daily', label: 'Daily', icon: 'cal' }, { id: 'games', label: 'Games', icon: 'games' }, { id: 'leagues', label: 'Leagues', icon: 'trophy' }, { id: 'profile', label: 'Profile', icon: 'user' }];
let curTab = 'home', prevTab = 'home';
function buildNav() {
  const dual = n => `<svg class="i ic-o" aria-hidden="true"><use href="#i-${n}"/></svg><svg class="i ic-f" aria-hidden="true"><use href="#i-${n}-f"/></svg>`;
  $('#tabbar').innerHTML = TABS.map(t => `<button class="tab" data-tab="${t.id}">${dual(t.icon)}<span>${t.label}</span></button>`).join('');
  $('#side-items').innerHTML = [...TABS, { id: 'store', label: 'Store', icon: 'bag' }, { id: 'settings', label: 'Settings', icon: 'gear' }].map(t => `<button class="side-item" data-tab="${t.id}">${dual(t.icon)}${t.label}</button>`).join('');
}
function showTab(id) {
  if (id !== 'settings' && id !== 'store') prevTab = id; curTab = id;
  $$('#main .scroll[data-tab]').forEach(s => s.hidden = s.dataset.tab !== id);
  $$('[data-tab].tab, [data-tab].side-item').forEach(b => b.dataset.tab === id ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  showScreen('main');
  render(id);
  const sc = $(`#tab-${id}`); if (sc) sc.scrollTop = 0;
  if (id === 'home' && S.pendingUnlock && !$('#sheet').classList.contains('show')) setTimeout(unlockSheet, 350);
}
function render(id = curTab) {
  ensureToday(); ensureWeek();
  const fn = { home: renderHome, daily: renderDaily, games: renderGames, leagues: renderLeagues, profile: renderProfile, settings: renderSettings, store: renderStore }[id];
  if (fn) $(`#tab-${id}`).innerHTML = fn();
  const li = levelInfo();
  $('#side-foot').innerHTML = `<div class="between"><b>Level ${li.level}</b><span class="chip coin">${ic('coin', 'xs')}${nf(S.coins)}</span></div><div class="progress xp" style="margin:10px 0 6px"><i style="width:${(li.into / li.need * 100).toFixed(1)}%"></i></div><span class="muted">${li.into} / ${li.need} XP · ${li.title}</span>`;
  afterRender(id);
}
document.addEventListener('scroll', e => { const sc = e.target; if (sc && sc.classList && sc.classList.contains('scroll')) { const ab = sc.querySelector('.appbar'); if (ab) ab.classList.toggle('scrolled', sc.scrollTop > 4); } }, true);
function showScreen(id) {
  $$('#app > .screen').forEach(s => s.classList.toggle('active', s.id === id));
  if (id === 'game') { layoutGame(); }
}
