/* Profile, stats and badges. */
/* ---------------- PROFILE ---------------- */
const BADGES = [
  { id: 'first', n: 'First solve', i: 'check', c: '--success', ok: () => S.completed >= 1, d: 'Finish any puzzle.' },
  { id: 'perfect', n: 'Perfectionist', i: 'star', c: '--coin', ok: () => S.perfects >= 1, d: 'Finish with no mistakes and no hints.' },
  { id: 's7', n: '7-day streak', i: 'flame', c: '--error', ok: () => Math.max(S.bestStreak, streak()) >= 7, d: 'Solve the daily 7 days in a row.' },
  { id: 'speed', n: 'Speed solver', i: 'bolt', c: '--accent', ok: () => S.fastest >= 1, d: 'Finish in half the par time or less.' },
  { id: 'learner', n: 'Curious mind', i: 'bulb', c: '--xp', ok: () => S.hintsUsedTotal >= 1, d: 'Use a why-hint to learn a technique.' },
  { id: 'hard', n: 'Hard won', i: 'target', c: '--accent', ok: () => (S.stats.hard || {}).won >= 1, d: 'Solve a Hard puzzle.' },
  { id: 'duel', n: 'Duelist', i: 'sword', c: '--success', ok: () => S.duels.some(d => d.status === 'won'), d: 'Win a friend duel.' },
  { id: 'd10', n: 'Daily devotee', i: 'cal', c: '--coin', ok: () => Object.keys(S.dailyDone).length >= 10, d: 'Solve 10 daily challenges.' },
  { id: 'expert', n: 'Expert', i: 'trophy', c: '--xp', ok: () => (S.stats.expert || {}).won >= 1, d: 'Solve an Expert puzzle.' },
  { id: 'master', n: 'Master', i: 'crown', c: '--coin', ok: () => (S.stats.master || {}).won >= 1, d: 'Solve a Master puzzle.' },
  { id: 's30', n: '30-day streak', i: 'flame', c: '--error', ok: () => Math.max(S.bestStreak, streak()) >= 30, d: 'Solve the daily 30 days in a row.' },
  { id: 'killer1', n: 'Cage opener', i: 'grid', c: '--error', ok: () => LV.some((L, i) => (S.stats[statKey(i, 'killer')] || {}).won), d: 'Solve your first Killer Sudoku.' },
  { id: 'killerhard', n: 'Cage crusher', i: 'target', c: '--error', ok: () => LV.some((L, i) => i >= 3 && (S.stats[statKey(i, 'killer')] || {}).won), d: 'Solve a Killer Sudoku on Hard or harder.' },
  { id: 'killerperfect', n: 'Clean cages', i: 'star', c: '--error', ok: () => LV.some((L, i) => (S.stats[statKey(i, 'killer')] || {}).perfect), d: 'Finish a Killer Sudoku with no mistakes and no hints.' },
  { id: 'rush1', n: 'Rush starter', i: 'bolt', c: '--promo', ok: () => S.rush.runs >= 1, d: 'Finish a Sudoku Rush run.' },
  { id: 'rush10', n: 'Ten in a rush', i: 'clock', c: '--promo', ok: () => S.rush.bestPuzzles >= ECON.rush.ten, d: `Solve ${ECON.rush.ten} puzzles in one Rush run.` },
  { id: 'rushclean', n: 'Steady hands', i: 'check', c: '--promo', ok: () => S.rush.flawless, d: 'Solve 5 or more puzzles in a Rush run with no wrong numbers.' },
  { id: 'merge1', n: 'First merge', i: 'plus', c: '--coin', ok: () => S.merge.unlocked >= 1, d: `Clear Number Merge level 1 (reach ${ECON.merge.targets[0]}).` },
  { id: 'merge512', n: 'Five-twelve', i: 'star', c: '--coin', ok: () => S.merge.bestTile >= 512, d: 'Make a 512 tile in Number Merge.' },
  { id: 'mergeclean', n: 'No going back', i: 'target', c: '--coin', ok: () => S.merge.clean, d: 'Clear Number Merge level 3 or higher without an undo.' },
  { id: 'match1', n: 'First pairs', i: 'plus', c: '--error', ok: () => S.match.unlocked >= 1, d: 'Clear Number Match level 1.' },
  { id: 'matchrows', n: 'Row sweeper', i: 'grid', c: '--error', ok: () => S.match.rowsBest >= 5, d: 'Clear 5 rows in one Number Match game.' },
  { id: 'matchclean', n: 'No extras', i: 'check', c: '--error', ok: () => S.match.clean, d: 'Clear Number Match level 3 or higher without an Extra row.' },
  { id: 'block1', n: 'First clear', i: 'grid', c: '--accent', ok: () => S.block.unlocked >= 1, d: 'Clear Block Sudoku level 1.' },
  { id: 'blockcombo', n: 'Combo builder', i: 'bolt', c: '--accent', ok: () => S.block.comboBest >= 3, d: 'Clear 3 rows, columns or boxes with one piece.' },
  { id: 'blockclean', n: 'No rescue', i: 'check', c: '--accent', ok: () => S.block.clean, d: 'Clear Block Sudoku level 3 or higher without a rescue.' },
  { id: 'nono1', game: 'nono', n: 'First picture', i: 'grid', c: '--accent', ok: () => S.nono.unlocked >= 1, d: 'Clear Nonogram level 1.' },
  { id: 'nonoclean', game: 'nono', n: 'Clean canvas', i: 'check', c: '--accent', ok: () => S.nono.clean, d: 'Clear Nonogram level 3 or higher with no mistakes and no help.' },
  { id: 'nonobig', game: 'nono', n: 'Big picture', i: 'star', c: '--accent', ok: () => S.nono.best >= 10, d: 'Solve a 10×10 Nonogram.' },
  { id: 'coin1', game: 'coin', n: 'First stack', i: 'coin', c: '--accent', ok: () => S.coin.unlocked >= 1, d: 'Clear Coin Drop Merge level 1.' },
  { id: 'coinclean', game: 'coin', n: 'Steady hand', i: 'check', c: '--accent', ok: () => S.coin.clean, d: 'Clear Coin Drop Merge level 3 or higher without removing a coin.' },
  { id: 'coinbig', game: 'coin', n: 'Thousand', i: 'crown', c: '--accent', ok: () => S.coin.best >= 1024, d: 'Make a 1,024 coin.' },
  { id: 'kakuro1', game: 'kakuro', n: 'First runs', i: 'plus', c: '--accent', ok: () => S.kakuro.unlocked >= 1, d: 'Clear Kakuro level 1.' },
  { id: 'kakuroclean', game: 'kakuro', n: 'No slips', i: 'check', c: '--accent', ok: () => S.kakuro.clean, d: 'Clear Kakuro level 3 or higher with no mistakes and no help.' },
  { id: 'kakurobig', game: 'kakuro', n: 'Seven up', i: 'star', c: '--accent', ok: () => S.kakuro.best >= 7, d: 'Solve a 7×7 Kakuro.' },
  { id: 'path1', game: 'path', n: 'First path', i: 'target', c: '--accent', ok: () => S.path.unlocked >= 1, d: 'Clear Number Path level 1.' },
  { id: 'pathclean', game: 'path', n: 'Straight line', i: 'check', c: '--accent', ok: () => S.path.clean, d: 'Clear Number Path level 3 or higher without showing steps.' },
  { id: 'pathlong', game: 'path', n: 'Long way', i: 'flame', c: '--accent', ok: () => S.path.best >= 5, d: 'Finish 5 paths in one Endless game.' },
  { id: 'tap1', game: 'tap', n: 'Quick fingers', i: 'bolt', c: '--accent', ok: () => S.tap.unlocked >= 1, d: 'Clear Tap in Order level 1.' },
  { id: 'tapclean', game: 'tap', n: 'Spotless', i: 'check', c: '--accent', ok: () => S.tap.clean, d: 'Clear Tap in Order level 3 or higher with no wrong taps.' },
  { id: 'tapfast', game: 'tap', n: 'Lightning', i: 'clock', c: '--accent', ok: () => S.tap.best > 0 && S.tap.best <= 12000, d: 'Tap 1 to 25 in 12 seconds or less.' },
  { id: 'sum1', game: 'sum', n: 'First split', i: 'grid', c: '--accent', ok: () => S.sum.unlocked >= 1, d: 'Clear Hidden Sum level 1.' },
  { id: 'sumclean', game: 'sum', n: 'Exact', i: 'check', c: '--accent', ok: () => S.sum.clean, d: 'Clear Hidden Sum level 3 or higher with no mistakes and no help.' },
  { id: 'sumlong', game: 'sum', n: 'Sum streak', i: 'flame', c: '--accent', ok: () => S.sum.best >= 5, d: 'Finish 5 boards in one Endless game.' },
  { id: 'hundred', n: 'Centurion', i: 'grid', c: '--accent', ok: () => S.completed >= 100, d: 'Finish 100 puzzles.' }
];
function skills() {
  const won = LV.map(L => S.stats[L.id] || { won: 0, total: 0 });
  let parSum = 0, tSum = 0; LV.forEach((L, i) => { if (won[i].won) { parSum += L.par * 60 * won[i].won; tSum += won[i].total; } });
  const speed = tSum ? Math.min(100, Math.round(parSum / tSum * 62)) : 0;
  const accuracy = S.completed ? Math.max(0, Math.round(100 - ((S.mistTotal || 0) / S.completed) * 22)) : 0;
  // Technique: each technique counts fully once mastered in the Academy, and up to half from solved puzzles that
  // needed it (a tenth per puzzle). Harder techniques weigh more (first difficulty that needs it + 1).
  let tw = 0, tg = 0;
  TECHS.filter(practiceable).forEach(t => { const w = t.lvl + 1; tw += w; tg += w * (academyProgress(t).mastered ? 1 : Math.min(.5, (S.techSeen[t.name] || 0) * .1)); });
  const technique = Math.round(100 * tg / tw);
  const consistency = Math.min(100, Math.round(streak() * 6 + Math.max(S.bestStreak, streak()) * 2 + Math.min(30, S.completed / 4)));
  return [['Speed', speed], ['Accuracy', accuracy], ['Technique', technique], ['Consistency', consistency]];
}
/* 30-day trend: change since the oldest daily snapshot in the last 30 days (snapshots are saved after each solve) */
function skillTrend() {
  const keys = Object.keys(S.skillLog).filter(k => k >= dayKey(addDays(new Date(), -ECON.skillTrendDays)) && k < dayKey()).sort();
  if (!keys.length) return null;
  const old = S.skillLog[keys[0]];
  return skills().map(([, v], k) => v - old[k]);
}
function logSkills() {
  S.skillLog[dayKey()] = skills().map(s => s[1]);
  const cut = dayKey(addDays(new Date(), -ECON.skillTrendDays - 1));
  for (const k of Object.keys(S.skillLog)) if (k < cut) delete S.skillLog[k];
}
/* Technique Academy card: mastery by difficulty, what to do next, and the badge shelf (earned first). */
const ACP_SHELF = 5; // badge tiles in one row: the 4 most relevant, then "+N more"
function academyProfileCard() {
  const av = TECHS.filter(practiceable), prog = new Map(av.map(t => [t, academyProgress(t)])), m = [...prog.values()].filter(p => p.mastered).length;
  const levels = LV.map((L, lv) => { const ts = av.filter(t => t.lvl === lv); return { L, lv, n: ts.length, m: ts.filter(t => prog.get(t).mastered).length }; }).filter(x => x.n);
  const next = academyNext(), np = next && prog.get(next);
  const shelf = [...av].sort((a, b) => (prog.get(b).mastered - prog.get(a).mastered) || (prog.get(b).done - prog.get(a).done) || (a.lvl - b.lvl));
  return `<section class="card pad20 acp">
    <div class="acp-head"><span class="acp-ic">${ic('book')}</span><div class="acp-titles"><h2 class="h-sec">Technique Academy</h2><span>${m ? `${m} of ${av.length} badges earned` : `${av.length} badges to earn`}</span></div></div>
    <div class="acp-levels" role="list" aria-label="Mastery by difficulty">${levels.map(x => `<div class="acp-lvl" role="listitem" style="${lvlStyle(x.lv)}" aria-label="${x.L.name}: ${x.m} of ${x.n} mastered"><span>${x.L.name}</span><i><b style="width:${(x.m / x.n * 100).toFixed(0)}%"></b></i><em class="num">${x.m}/${x.n}</em></div>`).join('')}</div>
    ${next ? `<button class="acp-next" data-act="lesson" data-id="${next.id}" style="${lvlStyle(next.lvl)}">
        <span class="acp-ring">${acRing(np.done / np.total, 52, 5)}<b class="num">${np.done}/${np.total}</b></span>
        <span class="acp-next-txt"><span class="ac-eyebrow">${np.done ? 'Continue' : 'Up next'} · ${LV[next.lvl].name}</span><b>${next.name}</b><span>${np.done ? `${np.total - np.done} more to the badge` : `${np.total} practice puzzles to the badge`}</span></span>
        <span class="acp-go">${ic('chev', 'sm')}</span></button>`
      : `<div class="acp-done"><span class="ac-medal">${ic('check')}</span><span><b>Every badge earned</b><span>You've mastered all ${av.length} techniques the Academy teaches today.</span></span></div>`}
    <div class="acp-shelf-head"><span class="ac-eyebrow">Badges</span><button class="acp-all" data-act="academy-open" aria-label="See all lessons in the Technique Academy">See all${ic('chev', 'xs')}</button></div>
    <div class="acp-shelf" role="list">${shelf.slice(0, ACP_SHELF - 1).map(t => { const p = prog.get(t); return `<button class="acp-badge ${p.mastered ? 'on' : ''}" role="listitem" data-act="lesson" data-id="${t.id}" style="${lvlStyle(t.lvl)}" aria-label="${t.name}: ${p.mastered ? 'badge earned' : `${p.done} of ${p.total} practice puzzles`}"><span class="acp-medal">${p.mastered ? ic('check') : `${acRing(p.done / p.total, 48, 3)}<b class="num">${p.done}</b>`}</span><span class="acp-name">${t.name}</span></button>`; }).join('')}${shelf.length >= ACP_SHELF ? `<button class="acp-badge more" role="listitem" data-act="academy-open" aria-label="See all ${shelf.length} badges"><span class="acp-medal"><b class="num">+${shelf.length - ACP_SHELF + 1}</b></span><span class="acp-name">More</span></button>` : ''}</div>
  </section>`;
}
function renderProfile() {
  const li = levelInfo(), stk = streak();
  const next = UNLOCKS.filter(u => u[0] > li.level).slice(0, 3);
  const totalDaily = Object.keys(S.dailyDone).length;
  return `${appbar({ title: 'Profile', right: gearBtn() })}<div class="page">
    <div class="grid2">
      <div class="stack gap16">
        <section class="card pad20">
          <div class="prof-head">${avatar(S.name === 'You' ? 'Me' : S.name, 68, (FRAMES.find(f => f.id === S.equip.frame) || {}).c)}<div style="flex:1;min-width:0"><button data-act="rename" style="font-family:var(--font-display);font-size:22px;font-weight:750;display:flex;align-items:center;gap:6px" aria-label="Edit name">${esc(S.name === 'You' ? 'Your name' : S.name)}${ic('pencil', 'xs')}</button><div class="muted" style="font-size:13.5px">${li.title} · Level ${li.level}</div><div class="prof-chips">${li.level >= 5 || S.demo ? `<button class="chip prof-tier" data-act="to-league">${gem(TIERS[S.tier || 0].color, 14)}${TIERS[S.tier || 0].name} League · ${(S.tier || 0) + 1} of 6${S.bestTier > (S.tier || 0) ? ` · best ${TIERS[S.bestTier].name}` : ''}</button>` : `<span class="chip">${ic('lock', 'xs')}Leagues at Level 5</span>`}<div class="chip">${ic('users', 'xs')}Game Center not connected</div></div></div></div>
          <div style="margin-top:16px"><div class="between" style="font-size:13px"><b>Level ${li.level}</b><span class="muted num">${li.into} / ${li.need} XP · total ${nf(S.xp)}</span></div><div class="progress xp" style="margin-top:8px"><i style="width:${(li.into / li.need * 100).toFixed(1)}%"></i></div></div>
          <div class="statgrid" style="margin-top:16px;grid-template-columns:repeat(4,1fr)"><div class="stat"><span>Coins</span><b class="num" style="color:var(--coin);font-size:17px">${nf(S.coins)}</b></div><div class="stat"><span>Streak</span><b class="num" style="font-size:17px">${stk}</b></div><div class="stat"><span>Solved</span><b class="num" style="font-size:17px">${nf(S.completed)}</b></div><div class="stat"><span>Dailies</span><b class="num" style="font-size:17px">${totalDaily}</b></div></div>
        </section>
        <section class="card pad20"><div class="between" style="margin-bottom:14px"><h2 class="h-sec">Skill profile</h2><span class="muted" style="font-size:12.5px">0–100${skillTrend() ? ` · change in ${ECON.skillTrendDays} days` : ''}</span></div>
          <div class="stack gap12">${(() => { const tr = skillTrend(); return skills().map(([n, v], k) => { const d = tr ? tr[k] : null; return `<div class="skill${tr ? ' trend' : ''}"><span>${n}</span><div class="progress"><i style="width:${v}%"></i></div><b class="num" style="text-align:right">${v}</b>${tr ? `<em class="sk-d ${d > 0 ? 'up' : d < 0 ? 'down' : ''}" aria-label="${d > 0 ? 'up' : d < 0 ? 'down' : 'no change'} ${Math.abs(d)} in ${ECON.skillTrendDays} days">${d > 0 ? '+' + d : d < 0 ? '−' + Math.abs(d) : '±0'}</em>` : ''}</div>`; }).join(''); })()}</div>
          ${S.completed ? '' : '<p class="muted" style="font-size:13px;margin:12px 0 0">Finish a few puzzles to build your profile.</p>'}
        </section>
        ${academyProfileCard()}
        ${S.owned.frames.length || li.level >= ECON.milestones.from ? `<section class="card pad20"><div class="between"><h2 class="h-sec">Avatar frames</h2><span class="muted num" style="font-size:12.5px">${S.owned.frames.length} / ${FRAMES.length}</span></div>
          <p class="muted" style="font-size:13.5px;margin:6px 0 0">Every ${ECON.milestones.every} levels after Level ${ECON.milestones.from}: a new frame and +${ECON.milestones.coins} coins.</p>
          <div class="ac-badges">${FRAMES.map(f => { const own = S.owned.frames.includes(f.id), on = S.equip.frame === f.id; return `<button class="${on ? 'on' : ''}" ${own ? `data-act="equip-frame" data-id="${f.id}"` : 'aria-disabled="true"'} aria-label="${f.n} frame, ${on ? 'in use' : own ? 'owned' : 'Level ' + f.lvl}"><span class="fr-dot" style="background:${f.c}"></span>${own ? f.n : `${f.n} · Level ${f.lvl}`}</button>`; }).join('')}</div>
        </section>` : ''}
        <section class="card pad20"><h2 class="h-sec" style="margin-bottom:10px">Next unlocks</h2>
          <div class="stack gap8">${next.map(u => `<div class="row" style="gap:12px"><span class="lvl-badge" style="width:36px;height:36px;font-size:13px">${u[0]}</span><div style="flex:1;font-size:14.5px">${u[1]}</div><span class="muted num" style="font-size:12.5px">${nf(xpAt(u[0]) - S.xp)} XP</span></div>`).join('')}</div>
        </section>
      </div>
      <div class="stack gap16">
        <section class="card pad20"><h2 class="h-sec" style="margin-bottom:6px">Statistics</h2>
          <table class="tbl"><thead><tr><th>Level</th><th>Won</th><th>Best</th><th>Avg</th><th>Perfect</th></tr></thead><tbody>
          ${LV.map(L => { const s = S.stats[L.id]; return `<tr><td>${L.name}</td><td>${s ? s.won : 0}</td><td>${s && s.best ? fmtShort(s.best) : '—'}</td><td>${s && s.won ? fmtShort(s.total / s.won) : '—'}</td><td>${s ? s.perfect : 0}</td></tr>`; }).join('')}
          </tbody></table>
        </section>
        <section class="card pad20"><div class="between" style="margin-bottom:14px"><h2 class="h-sec">Badges</h2><span class="muted num" style="font-size:12.5px">${BADGES.filter(b => b.ok()).length} / ${BADGES.length}</span></div>
          <div class="badges">${BADGES.map(b => { const ok = b.ok(); return `<button class="badge-it ${ok ? '' : 'locked'}" data-act="badge" data-id="${b.id}" aria-label="${b.n}, ${ok ? 'earned' : 'locked'}"><span class="bm" style="background:color-mix(in srgb, var(${b.c}) 14%, transparent);color:var(${b.c})">${ok ? ic(b.i) : ic('lock', 'sm')}</span>${b.n}</button>`; }).join('')}</div>
        </section>
      </div>
    </div>
  </div>`;
}
ACTIONS['equip-frame'] = t => { S.equip.frame = S.equip.frame === t.dataset.id ? '' : t.dataset.id; save(); render('profile'); };
ACTIONS['badge'] = t => { const b = BADGES.find(x => x.id === t.dataset.id), ok = b.ok(); openSheet(`${sheetHead(b.n)}<div style="display:flex;justify-content:center;margin:6px 0 14px"><span style="width:84px;height:84px;border-radius:26px;display:flex;align-items:center;justify-content:center;background:color-mix(in srgb, var(${b.c}) 14%, transparent);color:var(${b.c})">${ic(ok ? b.i : 'lock')}</span></div><p style="text-align:center;margin:0 0 6px;font-size:16px">${b.d}</p><p class="muted" style="text-align:center;margin:0 0 16px">${ok ? 'Earned' : 'Not earned yet'}</p><button class="btn ghost block" data-act="close-sheet">Close</button>`); };
ACTIONS['rename'] = () => {
  openSheet(`${sheetHead('Your name', 'Shown in leagues, duels and on your profile.')}<label class="sr-only" for="nm">Name</label><input id="nm" maxlength="24" value="${esc(S.name === 'You' ? '' : S.name)}" placeholder="Your name" style="width:100%;height:50px;border-radius:14px;border:1.5px solid var(--line-2);background:var(--surface-2);padding:0 14px;font-size:16px;margin-bottom:12px"><button class="btn primary block" id="nm-save">Save</button>`);
  $('#nm').focus(); $('#nm-save').onclick = () => { const v = $('#nm').value.trim(); S.name = v || 'You'; save(); closeSheet(true); render('profile'); };
};
