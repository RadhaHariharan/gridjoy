/* Store, cosmetics and simulated purchases. */
/* ---------------- STORE ---------------- */
const THEMES = [
  { id: 'classic', n: 'Classic', price: 0, c: ['#FFFFFF', '#D6DBE3', '#1F2532', '#12151C', '#2F5BEA'] },
  { id: 'paper', n: 'Paper', price: 500, c: ['#FBF7EE', '#E6DCC6', '#4A3F2E', '#3B3122', '#A0522D'] },
  { id: 'sakura', n: 'Sakura', price: 1000, c: ['#FFF7F9', '#F3D6DE', '#7A3B4E', '#4A2230', '#D6457A'] },
  { id: 'slate', n: 'Slate', price: 1500, c: ['#1E2330', '#363D4E', '#0B0E14', '#EEF1F6', '#8FAEFF'] },
  { id: 'gold', n: 'Gold', lvl: 50, c: ['#FFFBEF', '#EEDDAA', '#7A5A00', '#3D2E00', '#B8860B'] }
];
const FONTS = [{ id: 'rounded', n: 'Rounded', price: 0, ff: 'ui-rounded, -apple-system, sans-serif' }, { id: 'serif', n: 'Classic', price: 300, ff: 'Georgia, "Times New Roman", serif' }, { id: 'mono', n: 'Mono', price: 600, ff: 'ui-monospace, Menlo, Consolas, monospace' }];
const LOGIN = [20, 30, 40, 50, 60, 80, 100];
function renderStore() {
  const today = dayKey(), canClaim = S.login.last !== today;
  if (S.adCoins.day !== today) S.adCoins = { day: today, n: 0 };
  const idx = S.login.idx % 7;
  const themeCard = t => {
    const owned = S.premium && !t.lvl || S.owned.themes.includes(t.id), eq = S.equip.theme === t.id, lockLvl = t.lvl && levelInfo().level < t.lvl;
    const cells = [5, 0, 3, 0, 7, 0, 0, 9, 2].map((v, k) => `<i style="background:${t.c[0]};color:${k === 4 ? t.c[4] : t.c[3]}">${v || ''}</i>`).join('');
    return `<button class="cos" data-act="theme" data-id="${t.id}" aria-label="${t.n} board theme, ${eq ? 'equipped' : owned ? 'owned' : lockLvl ? 'level ' + t.lvl : t.price + ' coins'}"><span class="cos-prev" style="background:${t.c[2]};gap:1px;padding:2px"><span class="cos-grid" style="background:${t.c[1]}">${cells}</span></span><b>${t.n}</b><span class="cos-st ${eq ? 'eq' : ''}">${eq ? ic('check', 'xs') + 'Equipped' : owned ? 'Owned' : lockLvl ? ic('lock', 'xs') + 'Level ' + t.lvl : ic('coin', 'xs') + nf(t.price)}</span></button>`;
  };
  const fontCard = f => {
    const owned = S.premium || S.owned.fonts.includes(f.id), eq = S.equip.font === f.id;
    return `<button class="cos" data-act="font" data-id="${f.id}"><span class="cos-font" style="font-family:${f.ff}">1 2 3</span><b>${f.n}</b><span class="cos-st ${eq ? 'eq' : ''}">${eq ? ic('check', 'xs') + 'Equipped' : owned ? 'Owned' : ic('coin', 'xs') + nf(f.price)}</span></button>`;
  };
  return `${appbar({ back: true, title: 'Store', right: `<span class="bal">${ic('coin', 'sm')}<span class="num">${nf(S.coins)}</span></span>` })}<div class="page store">
    <section class="card pad16 login">
      <div class="between"><div><b style="font-size:16px">Daily reward</b><div class="muted" style="font-size:13px">Day ${idx + 1} of 7 · comes back every day</div></div>${canClaim ? `<button class="btn primary sm" data-act="claim">Claim +${LOGIN[idx]}</button>` : `<span class="chip good">${ic('check', 'xs')}Claimed today</span>`}</div>
      <div class="login-row">${LOGIN.map((v, k) => `<div class="lg-d ${k < idx || (k === idx && !canClaim) ? 'got' : k === idx ? 'now' : ''}"><span>${k < idx || (k === idx && !canClaim) ? ic('check', 'xs') : '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="9.5" fill="#F5B000"/><circle cx="11" cy="11" r="6.5" fill="#FFC53D"/><path d="M9 8.5h3a1.5 1.5 0 010 3h-2a1.5 1.5 0 000 3h3" stroke="#B57F00" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>'}</span><b class="num">${v}</b><small>Day ${k + 1}</small></div>`).join('')}</div>
    </section>
    <section class="prem">
      <div class="prem-top">${ART.crown(58)}<div><div class="prem-eyebrow">GridJoy Premium</div><h2>${S.premium ? "You're Premium" : 'Play without limits'}</h2></div></div>
      <ul class="prem-list">${['No banners or between-puzzle ads', `${ECON.hints.premiumPerDay} free hints every day`, '1 streak freeze every week', 'Every board theme and number font', 'Early access to new mini-games'].map(t => `<li>${ic('check', 'xs')}${t}</li>`).join('')}</ul>
      ${S.premium ? `<div class="chip good" style="align-self:flex-start">${ic('check', 'xs')}Active (simulated)</div>` : `<div class="plans"><button class="plan sel" data-act="buy" data-sku="prem-y"><span class="plan-tag">Save 58%</span><b>Yearly</b><span class="num">$14.99/yr</span><small>$1.25 a month</small></button><button class="plan" data-act="buy" data-sku="prem-m"><b>Monthly</b><span class="num">$2.99/mo</span><small>Cancel anytime</small></button></div>`}
    </section>
    <section class="card li-card"><span class="sq" style="background:var(--error-soft);color:var(--error)">${ic('video')}</span><div style="flex:1;min-width:0"><b>Remove ads</b><div class="muted" style="font-size:12.5px">One-time. Rewarded ads stay optional.</div></div>${S.noAds || S.premium ? `<span class="chip good">Owned</span>` : `<button class="btn soft sm" data-act="buy" data-sku="noads">$4.99</button>`}</section>
    <div class="sec-title">Coins</div>
    <div class="packs">
      ${[[1000, '$0.99', 1, ''], [3000, '$2.49', 2, 'Popular'], [10000, '$6.99', 3, 'Best value']].map(([n, p, a, tag]) => `<button class="pack" data-act="buy" data-sku="coins-${n}">${tag ? `<span class="pack-tag">${tag}</span>` : ''}${ART.coins(a, 56)}<b class="num">${nf(n)}</b><span class="pack-price">${p}</span></button>`).join('')}
    </div>
    <button class="card li-card free" data-act="ad-coins" ${S.adCoins.n >= ECON.adCoins.perDay ? 'disabled' : ''}><span class="sq" style="background:var(--accent-soft);color:var(--accent)">${ic('video')}</span><div style="flex:1;text-align:left"><b>Free coins</b><div class="muted" style="font-size:12.5px">Watch a short ad · ${ECON.adCoins.perDay - S.adCoins.n} of ${ECON.adCoins.perDay} left today</div></div><span class="chip coin">+${ECON.adCoins.amount}</span></button>
    <div class="sec-title">Power-ups</div>
    <div class="list">
      <button class="li" data-act="buy-freeze"><span class="sq" style="background:var(--accent-soft);color:var(--accent)">${ic('snow')}</span><div style="flex:1"><div class="t">Streak freeze</div><div class="s">Protects your streak for one missed day · you have ${S.freezes}/${ECON.freeze.max}</div></div><span class="chip coin">${ic('coin', 'xs')}${ECON.freeze.cost}</span></button>
      <button class="li" data-act="shield"><span class="sq" style="background:var(--promo-soft);color:var(--promo)">${ic('shield')}</span><div style="flex:1"><div class="t">League shield</div><div class="s">Prevents one demotion this week</div></div><span class="chip coin">${ic('coin', 'xs')}${ECON.shield.cost}</span></button>
    </div>
    <div class="sec-title">Board themes</div><div class="cos-grid-wrap">${THEMES.map(themeCard).join('')}</div>
    <div class="sec-title">Number fonts</div><div class="cos-grid-wrap three">${FONTS.map(fontCard).join('')}</div>
    <p class="muted" style="text-align:center;font-size:12.5px;margin:24px 0 0;line-height:1.5">Prototype: real-money purchases are simulated. In the app, Apple's purchase sheet shows your local price.<br><button data-act="restore" style="color:var(--accent);font-weight:650;margin-top:6px">Restore purchases</button></p>
  </div>`;
}
ACTIONS['store'] = () => showTab('store');
ACTIONS['claim'] = () => { const idx = S.login.idx % 7, v = LOGIN[idx]; S.coins += v; S.login = { last: dayKey(), idx: idx + 1 }; save(); render('store'); toast(`+${v} coins · see you tomorrow`); };
ACTIONS['ad-coins'] = () => { if (S.adCoins.n >= ECON.adCoins.perDay) return; showAd(`+${ECON.adCoins.amount} coins`, () => { S.adCoins.n++; S.coins += ECON.adCoins.amount; save(); render('store'); toast(`+${ECON.adCoins.amount} coins`); }); };
const SKUS = { 'prem-y': ['GridJoy Premium · Yearly', '$14.99 a year'], 'prem-m': ['GridJoy Premium · Monthly', '$2.99 a month'], noads: ['Remove ads', '$4.99 one-time'], 'coins-1000': ['1,000 coins', '$0.99'], 'coins-3000': ['3,000 coins', '$2.49'], 'coins-10000': ['10,000 coins', '$6.99'] };
ACTIONS['buy'] = t => {
  const sku = t.dataset.sku, [name, price] = SKUS[sku];
  openSheet(`<div style="text-align:center"><div class="dlg-icon">${ic('bag')}</div><h2 id="sheet-title" style="margin-bottom:6px">${name}</h2><div style="font-size:20px;font-weight:750;margin-bottom:10px">${price}</div><p style="margin:0 0 18px;color:var(--ink-2);line-height:1.45;font-size:14.5px">This is a prototype, so no money is charged. In the app, Apple's purchase sheet opens here with Face ID.</p></div>
    <div class="stack gap8"><button class="btn primary block" id="sim-buy">Simulate purchase</button><button class="btn ghost block" data-act="close-sheet">Cancel</button></div>`, { dialog: true });
  $('#sim-buy').onclick = () => {
    closeSheet(true);
    if (sku.startsWith('coins-')) { const n = +sku.split('-')[1]; S.coins += n; toast(`+${nf(n)} coins added`); }
    else if (sku === 'noads') { S.noAds = true; toast('Ads removed (simulated)'); }
    else { S.premium = true; S.noAds = true; premiumWeeklyFreeze(); toast('Welcome to Premium (simulated)'); }
    save(); render('store'); sound('win');
  };
};
function spendConfirm(title, cost, onOk) {
  if (S.coins < cost) { openSheet(`<div style="text-align:center"><div class="dlg-icon">${ic('coin')}</div><h2 id="sheet-title" style="margin-bottom:6px">Not enough coins</h2><p style="margin:0 0 18px;color:var(--ink-2);font-size:14.5px">${title} costs ${nf(cost)} coins. You have ${nf(S.coins)}.</p></div><div class="stack gap8"><button class="btn primary block" id="go-coins">Get coins</button><button class="btn ghost block" data-act="close-sheet">Not now</button></div>`, { dialog: true }); $('#go-coins').onclick = () => { closeSheet(true); showTab('store'); setTimeout(() => $('.packs')?.scrollIntoView({ block: 'center' }), 50); }; return; }
  confirmSheet({ title: `Buy ${title}?`, body: `Costs ${nf(cost)} coins. You'll have ${nf(S.coins - cost)} left.`, ok: `Buy for ${nf(cost)} coins`, icon: 'coin', onOk: () => { S.coins -= cost; onOk(); save(); render(curTab); sound('ok'); } });
}
ACTIONS['theme'] = t => {
  const th = THEMES.find(x => x.id === t.dataset.id), owned = S.premium && !th.lvl || S.owned.themes.includes(th.id);
  if (th.lvl && levelInfo().level < th.lvl) { toast(`${th.n} unlocks at Level ${th.lvl}`); return; }
  if (owned || th.lvl) { S.equip.theme = th.id; save(); applySettings(); render('store'); toast(`${th.n} board equipped`); return; }
  spendConfirm(`the ${th.n} board theme`, th.price, () => { S.owned.themes.push(th.id); S.equip.theme = th.id; applySettings(); toast(`${th.n} board equipped`); });
};
ACTIONS['font'] = t => {
  const f = FONTS.find(x => x.id === t.dataset.id), owned = S.premium || S.owned.fonts.includes(f.id);
  if (owned) { S.equip.font = f.id; save(); applySettings(); render('store'); toast(`${f.n} numbers equipped`); return; }
  spendConfirm(`the ${f.n} number font`, f.price, () => { S.owned.fonts.push(f.id); S.equip.font = f.id; applySettings(); toast(`${f.n} numbers equipped`); });
};
