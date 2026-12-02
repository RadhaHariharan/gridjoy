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
/* Killer Sudoku: a Sudoku variant (PRD P2), so it uses the Sudoku screen, levels, hints and rewards */
function killerCard() {
  const won = LV.reduce((a, L, i) => a + ((S.stats[statKey(i, 'killer')] || {}).won || 0), 0);
  const cg = [[0, 0, 1, 1], [0, 2, 2, 1], [3, 3, 2, 4], [5, 3, 4, 4]], sums = { '0,0': 11, '0,2': 9, '1,1': 14, '2,0': 8, '2,3': 15, '3,0': 6 };
  const art = cg.map((row, r) => row.map((k, c) => { const b = (dr, dc) => cg[r + dr] && cg[r + dr][c + dc] === k; return `<i style="border-top:${b(-1, 0) ? 0 : 1.5}px dashed rgba(255,255,255,.85);border-left:${b(0, -1) ? 0 : 1.5}px dashed rgba(255,255,255,.85);border-right:${b(0, 1) ? 0 : 1.5}px dashed rgba(255,255,255,.85);border-bottom:${b(1, 0) ? 0 : 1.5}px dashed rgba(255,255,255,.85)">${sums[r + ',' + c] ? `<em>${sums[r + ',' + c]}</em>` : ''}</i>`; }).join('')).join('');
  const kg = savedGame('killer');
  return `<section class="card featured-game killer-game" style="margin-bottom:20px">
      <div class="kg-art" aria-hidden="true">${art}</div>
      <div style="flex:1;min-width:0">${kg ? `<div class="chip accent" style="margin-bottom:6px">In progress · ${LV[kg.level].name}</div>` : '<div class="chip accent" style="margin-bottom:6px">New · Sudoku variant</div>'}<div style="font-weight:700;font-size:17px">Killer Sudoku</div><div class="muted" style="font-size:13px;margin-top:2px">${kg ? `${fmt(kg.time)} · ${gameProgress(kg)}` : `Cages add up to their sums. Same six levels, hints that explain cage logic.${won ? ` ${won} solved.` : ''}`}</div>
        <div class="gm-actions">${kg ? `<button class="btn primary sm" data-act="resume-mode" data-mode="killer">Continue</button><button class="btn ghost sm" data-act="killer-play">New</button>` : '<button class="btn primary sm" data-act="killer-play">Play</button>'}<button class="icon-btn gm-how" data-act="killer-how" aria-label="How to play Killer Sudoku">${ic('info', 'sm')}</button></div></div>
    </section>`;
}
const KILLER_HOW = [
  ['Normal Sudoku rules', 'Fill every row, column and 3×3 box with 1 to 9, once each.', 'grid'],
  ['Cages add up', 'Each dotted cage shows a sum in its corner. The numbers inside add up to it, and no number repeats inside a cage.', 'target'],
  ['Two ideas get you far', 'Small cages have few possible sets: a 2-cell cage of 3 must be 1 and 2. And every row, column and box adds up to 45 (the Rule of 45).', 'bulb']
];
let killerSlide = 0;
function killerHow(thenPlay) {
  const [t, d, i] = KILLER_HOW[killerSlide], last = killerSlide === KILLER_HOW.length - 1;
  openSheet(`${sheetHead('How to play Killer', `${killerSlide + 1} of ${KILLER_HOW.length}`)}
    <div class="kh"><span class="kh-ic">${ic(i)}</span><h3>${t}</h3><p>${d}</p></div>
    <div class="kh-dots" aria-hidden="true">${KILLER_HOW.map((_, k) => `<i class="${k === killerSlide ? 'on' : ''}"></i>`).join('')}</div>
    <div class="row" style="gap:8px;margin-top:16px"><button class="btn ghost" style="flex:1" data-act="killer-how-step" data-d="-1" ${killerSlide ? '' : 'disabled'}>Back</button><button class="btn primary" style="flex:2" data-act="${last ? (thenPlay ? 'killer-how-done' : 'close-sheet') : 'killer-how-step'}" data-d="1">${last ? (thenPlay ? 'Choose a level' : 'Got it') : 'Next'}</button></div>`);
  killerHowThenPlay = thenPlay;
}
let killerHowThenPlay = false;
ACTIONS['resume-mode'] = t => resumeGame(t.dataset.mode);
ACTIONS['killer-play'] = () => { if (!S.killerIntro) { killerSlide = 0; killerHow(true); return; } pickDifficulty('killer'); };
ACTIONS['killer-how'] = () => { killerSlide = 0; killerHow(false); };
ACTIONS['killer-how-step'] = t => { killerSlide = Math.max(0, Math.min(KILLER_HOW.length - 1, killerSlide + +t.dataset.d)); killerHow(killerHowThenPlay); };
ACTIONS['killer-how-done'] = () => { S.killerIntro = true; save(); closeSheet(true); pickDifficulty('killer'); };
// the chip on a playable mini-game card: Continue, the next level, Endless, or the best score
function miniCardLabel(id) {
  const st = S[id], E = ECON[id], levels = E && (E.targets || E.levels);
  if (!st) return 'Play now';
  if (st.game) return 'Continue';
  if (levels && st.unlocked >= levels.length) return 'Play · Endless';
  if (levels && st.unlocked) return `Play · level ${st.unlocked + 1}`;
  const best = st.bestScore ?? st.best;
  return best ? `Play · best ${nf(best)}` : 'Play now';
}
function renderGames() {
  const li = levelInfo();
  const unlocked = MINI.filter(g => li.level >= g.lvl || S.unlockedEarly[g.id]).length;
  return `${appbar({ title: 'Games', sub: `Level ${li.level} · ${unlocked} of ${MINI.length} unlocked`, right: coinBtn() })}<div class="page">
    <section class="card featured-game" style="margin-bottom:20px">
      <div style="width:84px;height:84px;border-radius:20px;background:var(--accent);display:grid;grid-template-columns:repeat(3,1fr);gap:3px;padding:10px;flex:none" aria-hidden="true">${[5, 3, '', '', 7, '', 6, '', 9].map(v => `<i style="background:rgba(255,255,255,${v ? 1 : .25});border-radius:4px;font:600 13px/19px var(--font-num);color:var(--accent);text-align:center;font-style:normal">${v}</i>`).join('')}</div>
      <div style="flex:1;min-width:0">${savedGame('classic') ? `<div class="chip accent" style="margin-bottom:6px">In progress · ${levelLabel(savedGame('classic').level)}${savedGame('classic').daily ? ' daily' : ''}</div>` : '<div class="chip good" style="margin-bottom:6px">Available now</div>'}<div style="font-weight:700;font-size:17px">Classic Sudoku</div><div class="muted" style="font-size:13px;margin-top:2px">${savedGame('classic') ? `${fmt(savedGame('classic').time)} · ${gameProgress(savedGame('classic'))}` : `Six levels, why-hints, daily challenge`}</div>
        <div class="gm-actions">${savedGame('classic') ? `<button class="btn primary sm" data-act="resume-mode" data-mode="classic">Continue</button><button class="btn ghost sm" data-act="start-new">New</button>` : '<button class="btn primary sm" data-act="start-new">Play</button>'}</div></div>

    </section>
    ${killerCard()}
    <div class="between" style="margin:0 4px 10px"><h2 class="h-sec">Mini-games</h2><span class="muted" style="font-size:12.5px">One new game every 4–6 weeks</span></div>
    <div class="games">${MINI.map((g, i) => {
    const open = li.level >= g.lvl || S.unlockedEarly[g.id];
    const live = (['rush', 'merge', 'match', 'block'].includes(g.id) || !!MK_GAMES[g.id]) && !!S[g.id]; // built so far (and with saved stats)
    return `<button class="game-card ${open ? '' : 'locked'}" data-act="${live && open ? g.id + '-open' : 'mini'}" data-id="${g.id}" aria-label="${g.name}, ${open ? (live ? 'play' : 'unlocked, coming soon') : 'unlocks at level ' + g.lvl}">
        <div class="game-art" style="background:${g.color}">${miniArt(g, i)}</div>
        ${open ? '' : `<span class="lock">${ic('lock', 'xs')}</span>`}
        <b>${g.name}</b><p>${g.desc}</p>
        <span class="chip ${open ? (live ? 'good' : 'accent') : ''}" style="align-self:flex-start;margin-top:auto">${open ? (live ? (g.id === 'rush' ? (S.rush.best ? `Play · best ${nf(S.rush.best)}` : 'Play now') : miniCardLabel(g.id)) : 'Coming soon') : 'Unlocks at Level ' + g.lvl}</span>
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
  const u = $('#unlock-early'); if (u) u.onclick = () => { closeSheet(true); spendCoins(ECON.miniGames.unlockEarly, `unlocking ${g.name} early`, () => { S.unlockedEarly[g.id] = true; save(); render('games'); toast(`${g.name} unlocked`); ({ rush: openRush, merge: openMerge, match: openMatch, block: openBlock, ...Object.fromEntries(Object.keys(MK_GAMES).map(id => [id, () => mkOpen(id)])) })[g.id]?.(); }); };
};
