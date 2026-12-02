/* Home screen. */
/* ---------------- HOME ---------------- */
function renderHome() {
  const li = levelInfo(), stk = streak(), today = dayKey(), done = S.dailyDone[today], now = new Date();
  const g = S.game && !S.game.finished ? S.game : null;
  let pct = 0; if (g) { const empty = g.puzzle.filter(v => !v).length, filled = g.values.filter((v, i) => v && !g.given[i]).length; pct = empty ? filled / empty : 0; }
  const monthDone = Object.keys(S.dailyDone).filter(k => k.startsWith(today.slice(0, 7))).length;
  const leaguesOpen = li.level >= ECON.league.unlockLevel || S.demo, lg = leagueData();
  const left = lg.ends - Date.now(), dLeft = Math.floor(left / 864e5), hLeft = Math.floor(left % 864e5 / 36e5);
  return `${appbar({ left: `<button class="lv-chip" data-act="level" aria-label="Level ${li.level}, ${li.into} of ${li.need} XP. Open level details">${ART.hex(li.level, 34)}<span class="lv-txt"><b>Level ${li.level}</b><span class="lv-bar"><i style="width:${(li.into / li.need * 100).toFixed(1)}%"></i></span></span></button>`, right: coinBtn() + gearBtn() })}<div class="home2">
    <div class="h2-hello">
      <span class="logo md" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
      <div style="min-width:0"><h1>${greeting()}${S.name && S.name !== 'You' ? ', ' + esc(S.name) : ''}</h1><p>${now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p></div>
    </div>
    <div class="h2-body"><div class="h2-col">
    <div class="h2-cards">
      <button class="tile" data-act="daily-tile" aria-label="Daily challenge, ${done ? 'solved' : 'not played yet'}">
        <div class="tile-art">${ART.calendar(now.getDate(), 58)}${done ? `<span class="tile-check">${ic('check', 'xs')}</span>` : ''}</div>
        <b>Daily challenge</b><span class="tile-sub">${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · ${done ? 'Solved in ' + fmtShort(done.t) : LV[dailyLevel()].name}</span>
        <span class="tile-foot ${stk ? 'hot' : ''}">${ic('flame', 'xs')}${stk ? `${stk}-day streak` : 'Start a streak'}</span>
      </button>
      <button class="tile" data-tab="leagues" aria-label="${leaguesOpen ? lg.tier.name + ' league, rank ' + lg.myRank : 'Leagues, unlock at level 5'}">
        <div class="tile-art">${ART.gem(leaguesOpen ? lg.tier.color : '#8A92A0', 58, !leaguesOpen)}</div>
        <b>${leaguesOpen ? lg.tier.name + ' League' : 'Weekly leagues'}</b><span class="tile-sub">${leaguesOpen ? `Rank #${lg.myRank} of ${lg.all.length}` : 'Unlocks at Level 5'}</span>
        <span class="tile-foot">${ic(leaguesOpen ? 'clock' : 'star', 'xs')}${leaguesOpen ? `${dLeft}d ${hLeft}h left` : `${nf(Math.max(0, xpAt(5) - S.xp))} XP to go`}</span>
      </button>
    </div>
    ${homeExtra(li)}
    <button class="trophy-strip" data-tab="daily" aria-label="${now.toLocaleDateString('en-US', { month: 'long' })} trophy, ${monthDone} of ${ECON.trophy.monthlyTarget} dailies">
      ${ART.trophy(40)}
      <span class="ts-body"><span class="between"><b>${now.toLocaleDateString('en-US', { month: 'long' })} trophy</b><span class="num ts-count">${monthDone}/20</span></span><span class="progress gold"><i style="width:${Math.min(100, monthDone / 20 * 100)}%"></i></span></span>
      ${ic('chev', 'sm')}
    </button>
    <section class="stat-row" aria-label="Your stats">${homeStats(stk)}</section>
    </div><div class="h2-col">
    <div class="h2-sec"><b>Quick start</b><span>Tap to play</span></div>
    <div class="quick-grid">${LV.map((L, i) => { const st = S.stats[L.id]; return `<button class="qs" data-act="quick" data-lv="${i}"><span class="meter sm" aria-hidden="true" style="--lv:${DIFF_COLORS[i]}">${[0, 1, 2, 3, 4, 5].map(k => `<i class="${k <= i ? 'on' : ''}" style="height:${5 + k * 2}px"></i>`).join('')}</span><b>${L.name}</b><span>${st && st.best ? 'Best ' + fmtShort(st.best) : 'Par ' + L.par + ' min'}</span></button>`; }).join('')}</div>
    ${nextBadges()}
    </div></div>
    <div class="h2-actions">
      ${g ? `<div class="act-pair"><button class="btn second big" data-act="new-game"><span class="big-txt"><b>New game</b></span></button><button class="btn primary big" data-act="continue"><span class="big-txt"><b>Continue</b><small>${levelLabel(g.level, g.variant)} · ${fmt(g.time)}</small></span></button></div>`
      : `<button class="btn primary big" data-act="new-game"><span class="big-txt"><b>New game</b><small>Last played: ${LV[S.lastDiff].name}</small></span></button>`}
    </div>
  </div>`;
}

let todPreview = null; // desktop Inspector only: id of a technique to show on Home instead of today's
function todCard(t) {
  return `<button class="duel-card tip" data-act="lesson" data-id="${t.id}" aria-label="Technique of the day: ${t.name}. Open the lesson"><span class="sq" style="background:var(--xp-soft);color:var(--xp)">${ic('book')}</span><span class="dc-body"><b>Technique of the day · ${t.name}</b><span>${t.tip}</span></span>${ic('chev', 'sm')}</button>`;
}
function homeExtra(li) {
  if (todPreview) return todCard(TECHS.find(t => t.id === todPreview));
  if (li.level >= 3 || S.demo) {
    ensureDuels();
    const d = S.duels.find(x => x.status === 'incoming' || x.status === 'sent');
    if (d) return `<section class="duel-card"><span class="dc-av">${avatar(d.opp, 46)}<span class="dc-sw">${ic('sword', 'xs')}</span></span>
      <span class="dc-body"><b>${d.status === 'incoming' ? esc(d.opp.split(' ')[0]) + ' challenged you' : 'Your turn vs ' + esc(d.opp.split(' ')[0])}</b><span>${LV[d.level].name}${d.status === 'incoming' ? ` · beat ${fmtShort(d.oppTime)}` : ''} · same puzzle</span></span>
      <button class="btn primary sm" data-act="play-duel" data-id="${d.id}">Play</button></section>`;
  }
  return todCard(Engine.techOfDay());
}
function nextBadges() {
  const prog = { first: [S.completed, 1], perfect: [S.perfects, 1], s7: [Math.max(S.bestStreak, streak()), 7], speed: [S.fastest, 1], learner: [S.hintsUsedTotal, 1], hard: [(S.stats.hard || {}).won || 0, 1], d10: [Object.keys(S.dailyDone).length, 10], expert: [(S.stats.expert || {}).won || 0, 1], s30: [Math.max(S.bestStreak, streak()), 30], hundred: [S.completed, 100], master: [(S.stats.master || {}).won || 0, 1], duel: [S.duels.filter(d => d.status === 'won').length, 1] };
  const list = BADGES.filter(b => !b.ok() && prog[b.id]).map(b => ({ b, v: Math.min(prog[b.id][0], prog[b.id][1]), t: prog[b.id][1] })).sort((x, y) => y.v / y.t - x.v / x.t).slice(0, 2);
  if (!list.length) return '';
  return `<div class="h2-sec"><b>Next badges</b><button data-tab="profile">See all</button></div><section class="badge-card">${list.map(({ b, v, t }) => `<div class="nb"><span class="nb-ic" style="background:color-mix(in srgb, var(${b.c}) 14%, transparent);color:var(${b.c})">${ic(b.i, 'sm')}</span><span class="nb-body"><span class="between"><b>${b.n}</b><span class="num">${v}/${t}</span></span><span class="progress"><i style="width:${v / t * 100}%;background:var(${b.c})"></i></span><small>${b.d}</small></span></div>`).join('')}</section>`;
}
function homeStats(stk) {
  let played = 0, won = 0; LV.forEach(L => { const s = S.stats[L.id]; if (s) { played += s.played; won += s.won; } });
  return [[nf(S.completed), 'Solved'], [played ? Math.round(won / played * 100) + '%' : '—', 'Win rate'], [Math.max(S.bestStreak, stk), 'Best streak'], [nf(S.perfects), 'Perfect']].map(([v, l]) => `<div><b class="num">${v}</b><span>${l}</span></div>`).join('');
}
ACTIONS['new-game'] = () => pickDifficulty();
ACTIONS['quick'] = t => { S.lastDiff = +t.dataset.lv; save(); startGameFlow(+t.dataset.lv); };
ACTIONS['daily-tile'] = () => { if (S.dailyDone[dayKey()]) showTab('daily'); else startGameFlow(dailyLevel(), { daily: true, dayKey: dayKey() }); };
