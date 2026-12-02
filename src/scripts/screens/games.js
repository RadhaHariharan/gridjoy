/* Games hub. */
/* ---------------- GAMES ---------------- */
const miniArt = (g, i) => {
  const c = g.color;
  const arts = {
    rush: `<div style="display:grid;grid-template-columns:repeat(4,12px);gap:2px">${[1, 0, 3, 0, 0, 4, 0, 2, 2, 0, 4, 0, 0, 1, 0, 3].map(v => `<i style="width:12px;height:12px;border-radius:3px;background:${v ? '#fff' : 'rgba(255,255,255,.25)'};font:700 9px/12px var(--font-num);color:${c};text-align:center;font-style:normal">${v || ''}</i>`).join('')}</div>`,
    merge: `<div style="display:grid;grid-template-columns:repeat(3,18px);gap:3px">${[2, 4, '', 8, 16, 2, '', 32, 4].map(v => `<i style="width:18px;height:18px;border-radius:4px;background:${v ? '#fff' : 'rgba(255,255,255,.25)'};font:700 8px/18px var(--font-num);color:${c};text-align:center;font-style:normal">${v}</i>`).join('')}</div>`,
    block: `<div style="display:grid;grid-template-columns:repeat(5,11px);gap:2px">${'1100101110001000111101101'.split('').map(v => `<i style="width:11px;height:11px;border-radius:2px;background:${v === '1' ? '#fff' : 'rgba(255,255,255,.22)'}"></i>`).join('')}</div>`,
    nono: `<div style="display:grid;grid-template-columns:repeat(5,10px);gap:2px">${'0111011111101011111001110'.split('').map(v => `<i style="width:10px;height:10px;background:${v === '1' ? '#fff' : 'rgba(255,255,255,.22)'}"></i>`).join('')}</div>`
  };
  return arts[g.id] || `<span style="font:800 26px var(--font-num);color:#fff">${{ match: '3+7', coin: '16', kakuro: '∑', path: '1→9', tap: '1·25', sum: '=12' }[g.id] || ''}</span>`;
};
function renderGames() {
  const li = levelInfo();
  const unlocked = MINI.filter(g => li.level >= g.lvl || S.unlockedEarly[g.id]).length;
  return `${appbar({ title: 'Games', sub: `Level ${li.level} · ${unlocked} of ${MINI.length} unlocked`, right: coinBtn() })}<div class="page">
    <section class="card featured-game" style="margin-bottom:20px">
      <div style="width:84px;height:84px;border-radius:20px;background:var(--accent);display:grid;grid-template-columns:repeat(3,1fr);gap:3px;padding:10px;flex:none" aria-hidden="true">${[5, 3, '', '', 7, '', 6, '', 9].map(v => `<i style="background:rgba(255,255,255,${v ? 1 : .25});border-radius:4px;font:600 13px/19px var(--font-num);color:var(--accent);text-align:center;font-style:normal">${v}</i>`).join('')}</div>
      <div style="flex:1;min-width:0"><div class="chip good" style="margin-bottom:6px">Available now</div><div style="font-weight:700;font-size:17px">Classic Sudoku</div><div class="muted" style="font-size:13px;margin-top:2px">Six levels, why-hints, daily challenge</div></div>
      <button class="btn primary sm" data-act="start-new">Play</button>
    </section>
    <div class="between" style="margin:0 4px 10px"><h2 class="h-sec">Mini-games</h2><span class="muted" style="font-size:12.5px">One new game every 4–6 weeks</span></div>
    <div class="games">${MINI.map((g, i) => {
    const open = li.level >= g.lvl || S.unlockedEarly[g.id];
    return `<button class="game-card ${open ? '' : 'locked'}" data-act="mini" data-id="${g.id}" aria-label="${g.name}, ${open ? 'unlocked, coming soon' : 'unlocks at level ' + g.lvl}">
        <div class="game-art" style="background:${g.color}">${miniArt(g, i)}</div>
        ${open ? '' : `<span class="lock">${ic('lock', 'xs')}</span>`}
        <b>${g.name}</b><p>${g.desc}</p>
        <span class="chip ${open ? 'accent' : ''}" style="align-self:flex-start;margin-top:auto">${open ? 'Coming soon' : 'Unlocks at Level ' + g.lvl}</span>
      </button>`;
  }).join('')}</div>
  </div>`;
}
ACTIONS['mini'] = t => {
  const g = MINI.find(x => x.id === t.dataset.id), li = levelInfo(), open = li.level >= g.lvl || S.unlockedEarly[g.id];
  openSheet(`${sheetHead(g.name)}
    <div class="game-art" style="background:${g.color};height:120px;border-radius:18px;margin-bottom:14px">${miniArt(g)}</div>
    <p style="margin:0 0 12px;color:var(--ink-2);line-height:1.45">${g.desc}</p>
    <div class="list" style="margin-bottom:14px">
      <div class="li"><span style="color:var(--accent)">${ic('video', 'sm')}</span><div style="flex:1"><div class="t">Rewarded-ad boost</div><div class="s">${g.hook} · or ${ECON.miniGames.boostCoins} coins</div></div></div>
      <div class="li"><span style="color:var(--xp)">${ic('star', 'sm')}</span><div style="flex:1"><div class="t">${open ? 'Unlocked' : 'Unlocks at Level ' + g.lvl}</div><div class="s">${open ? 'Ready when this game launches' : `You're Level ${li.level}. ${xpAt(g.lvl) - S.xp > 0 ? nf(xpAt(g.lvl) - S.xp) + ' XP to go.' : ''}`}</div></div></div>
    </div>
    <div class="sample-note" style="margin-bottom:14px">${ic('info', 'sm')}Mini-games launch one at a time after Classic Sudoku. This prototype includes Classic Sudoku only.</div>
    ${open ? `<button class="btn ghost block" data-act="close-sheet">Got it</button>` : `<button class="btn primary block" id="unlock-early" ${S.coins < ECON.miniGames.unlockEarly ? 'disabled' : ''}>${ic('lock', 'sm')}Unlock early · ${nf(ECON.miniGames.unlockEarly)} coins</button>${S.coins < ECON.miniGames.unlockEarly ? `<p class="muted" style="text-align:center;font-size:12.5px;margin:8px 0 0">You have ${nf(S.coins)} coins</p>` : ''}`}`);
  const u = $('#unlock-early'); if (u) u.onclick = () => { closeSheet(true); spendCoins(ECON.miniGames.unlockEarly, `unlocking ${g.name} early`, () => { S.unlockedEarly[g.id] = true; save(); render('games'); toast(`${g.name} unlocked`); }); };
};
