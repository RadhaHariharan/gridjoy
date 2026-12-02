/* Level sheet. */
/* ---------------- LEVEL ---------------- */
ACTIONS['level'] = () => {
  const li = levelInfo();
  const road = [[li.level + 1, `+${ECON.levelUpCoins} coins`], ...UNLOCKS.filter(u => u[0] > li.level + 1)].slice(0, 6);
  const past = UNLOCKS.filter(u => u[0] <= li.level).slice(-2);
  openSheet(`${sheetHead('Your level')}
    <div class="lv-hero">${ART.hex(li.level, 84)}<div><div class="lv-title">${li.title}</div><div class="muted" style="font-size:13.5px">Level ${li.level} · ${nf(S.xp)} XP total</div></div></div>
    <div class="between" style="font-size:13.5px;margin:14px 2px 8px"><b>${nf(li.need - li.into)} XP to Level ${li.level + 1}</b><span class="muted num">${li.into} / ${li.need}</span></div>
    <div class="progress xp" style="height:10px"><i style="width:${(li.into / li.need * 100).toFixed(1)}%"></i></div>
    <div class="sec-title">Rewards road</div>
    <div class="road">${past.map(u => `<div class="rd done"><span class="rd-n">${u[0]}</span><span class="rd-t">${u[1]}</span><span class="rd-s">${ic('check', 'xs')}</span></div>`).join('')}
      ${road.map((u, k) => `<div class="rd ${k === 0 ? 'next' : ''}"><span class="rd-n">${u[0]}</span><span class="rd-t">${u[1]}</span><span class="rd-s num">${nf(xpAt(u[0]) - S.xp) + ' XP'}</span></div>`).join('')}</div>
    <div class="sec-title">Earn XP</div>
    <div class="xp-grid"><div><b>20–100</b><span>Finish a puzzle</span></div><div><b>+${ECON.daily.xp}</b><span>Daily challenge</span></div><div><b>+${ECON.firstSolveXp}</b><span>First puzzle of the day</span></div><div><b>+25%</b><span>Perfect solve</span></div></div>
    <p class="muted" style="font-size:12.5px;text-align:center;margin:14px 0 0">XP never goes down, and hints don't reduce it.</p>`);
};
ACTIONS['pick-diff'] = t => { S.lastDiff = +t.dataset.i; save(); render('home'); };
ACTIONS['start-new'] = () => pickDifficulty();
ACTIONS['continue'] = () => resumeGame();
ACTIONS['play-daily'] = () => startGameFlow(dailyLevel(), { daily: true, dayKey: dayKey() });
ACTIONS['goto-friends'] = () => { leagueTab = 'friends'; showTab('leagues'); };
