/* Daily screen, streaks, calendar and trophies. */
/* ---------------- DAILY ---------------- */
let calOffset = 0;
function nextPuzzleIn() { const n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1); const m = Math.max(1, Math.round((t - n) / 60000)); return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`; }
function monthSolved(y, m) { const dm = new Date(y, m + 1, 0).getDate(); let c = 0; for (let x = 1; x <= dm; x++) if (S.dailyDone[dayKey(new Date(y, m, x))]) c++; return c; }
function renderDaily() {
  const now = new Date(), base = new Date(now.getFullYear(), now.getMonth() + calOffset, 1);
  const y = base.getFullYear(), m = base.getMonth(), days = new Date(y, m + 1, 0).getDate(), lead = (base.getDay() + 6) % 7;
  const today = dayKey(), stk = streak(), best = Math.max(S.bestStreak, stk), todayDone = S.dailyDone[today];
  const L = Engine.LEVELS[dailyLevel()], target = ECON.trophy.monthlyTarget, isCur = calOffset === 0;
  /* today */
  const meta = `<span>${ic('clock', 'xs')}~${L.par} min</span><span class="c-coin">${ic('coin', 'xs')}+${ECON.daily.coins}</span><span class="c-xp">${ic('star', 'xs')}+${ECON.daily.xp} XP</span>`;
  const todayCard = `<section class="dl-card dl-today" aria-label="Today's challenge">
    <div class="dl-t-row">${ART.calendar(now.getDate(), 52)}<div class="dl-t-txt"><span class="dl-eyebrow">Today's challenge · ${L.name}</span><b>${now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</b><div class="dl-meta">${meta}</div></div></div>
    ${todayDone ? `<div class="dl-solved"><span class="dl-ok">${ic('check', 'sm')}</span><div><b>Solved in ${fmtShort(todayDone.t)}</b><span>${todayDone.m} mistake${todayDone.m === 1 ? '' : 's'} · streak extended to ${stk} day${stk === 1 ? '' : 's'}</span></div></div>
      <p class="dl-foot"><span>${ic('clock', 'xs')}Next puzzle in&nbsp;<b id="dl-next">${nextPuzzleIn()}</b></span></p>`
    : `<button class="dl-play" data-act="play-daily">${ic('play', 'sm')}<span>Play today's puzzle</span></button>
      <p class="dl-foot">${stk ? `<span>${ic('flame', 'xs')}Keeps your ${stk}-day streak</span><span class="dot">·</span>` : ''}<span>${ic('clock', 'xs')}Ends in&nbsp;<b id="dl-next">${nextPuzzleIn()}</b></span></p>`}
  </section>`;
  /* streak with rolling week */
  const wkDays = [...Array(7)].map((_, k) => { const d = addDays(now, k - 6), key = dayKey(d); return { d, key, st: S.dailyDone[key] ? 'done' : S.frozen[key] ? 'frozen' : key === today ? 'today' : 'miss' }; });
  const week = wkDays.map((w, k) => { const prev = wkDays[k - 1], on = s => s === 'done' || s === 'frozen'; const chain = k > 0 && on(w.st) && on(prev.st), next = k > 0 && w.st === 'today' && on(prev.st); return `<li class="wk ${w.st} ${chain ? 'chain' : ''} ${next ? 'next' : ''} ${w.key === today ? 'is-today' : ''}" aria-label="${w.d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}: ${w.st === 'done' ? 'solved' : w.st === 'frozen' ? 'streak freeze used' : w.st === 'today' ? 'not played yet' : 'not played'}"><span>${w.key === today ? 'Today' : w.d.toLocaleDateString('en-US', { weekday: 'narrow' })}</span><i>${w.st === 'done' ? ic('check', 'xs') : w.st === 'frozen' ? ic('snow', 'xs') : `<em>${w.d.getDate()}</em>`}</i></li>`; }).join('');
  const streakCard = `<section class="dl-card dl-streak" aria-label="Streak">
    <div class="dl-s-head"><span class="dl-flame ${stk ? 'on' : ''}">${ic('flame', 'sm')}</span><div class="dl-s-txt"><b>${stk ? `${stk}-day streak` : 'No streak yet'}</b><span>${stk ? `Best ${best} days` : 'Play today to start one'}</span></div>
      <button class="dl-freeze" data-act="buy-freeze" aria-label="Streak freezes: ${S.freezes} of ${ECON.freeze.max}. Buy one for ${ECON.freeze.cost} coins">${ic('snow', 'xs')}<b>${S.freezes}/${ECON.freeze.max}</b><span>${S.freezes >= ECON.freeze.max ? 'Full' : `${ic('coin', 'xs')}${ECON.freeze.cost}`}</span></button></div>
    <ol class="dl-week">${week}</ol>
  </section>`;
  /* calendar + monthly trophy */
  let cells = '';
  for (let k = 0; k < lead; k++) cells += `<span class="cd blank" aria-hidden="true"></span>`;
  for (let d = 1; d <= days; d++) {
    const dt = new Date(y, m, d), key = dayKey(dt), done = S.dailyDone[key], fz = S.frozen[key];
    const future = dt > now && key !== today;
    const cls = done ? 'done' : fz ? 'frozen' : key === today ? 'today' : future ? 'future' : 'missed';
    const label = `${dt.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}: ${done ? 'solved in ' + fmtShort(done.t) : fz ? 'streak freeze used' : key === today ? 'today' : future ? 'upcoming' : 'missed, tap to practice'}`;
    cells += `<button class="cd ${cls}" ${future ? 'disabled' : ''} data-act="cal-day" data-key="${key}" aria-label="${label}"><span>${d}</span></button>`;
  }
  const solved = monthSolved(y, m), pct = Math.min(100, solved / target * 100);
  const daysLeft = days - now.getDate() + (todayDone ? 0 : 1);
  const trophyLine = isCur
    ? (solved >= target ? `<b class="ok">Trophy earned</b>` : `${target - solved} more to earn it · ${daysLeft} day${daysLeft === 1 ? '' : 's'} left${target - solved > daysLeft ? ' (out of reach)' : ''}`)
    : (solved >= target ? `<b class="ok">Trophy earned</b>` : `Not earned · ${solved} of ${target}`);
  const calCard = `<section class="dl-card dl-cal" aria-label="Calendar">
    <div class="dl-c-head">
      <button class="dl-nav" data-act="cal-prev" aria-label="Previous month">${ic('back', 'sm')}</button>
      <b>${base.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</b>
      <button class="dl-nav" data-act="cal-next" aria-label="Next month" ${calOffset >= 0 ? 'disabled' : ''}>${ic('chev', 'sm')}</button>
    </div>
    <div class="dl-goal ${solved >= target ? 'won' : ''}">
      <span class="dl-cup">${ic('trophy', 'xs')}</span>
      <div class="dl-g-main"><div class="dl-g-top"><b>Monthly trophy</b><span class="num"><b>${solved}</b>/${target}</span></div>
      <div class="dl-bar"><i style="width:${pct}%"></i></div><span class="dl-g-sub">${trophyLine}</span></div>
    </div>
    <div class="dl-grid" role="group" aria-label="Days">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<span class="dw" aria-hidden="true">${d}</span>`).join('')}${cells}</div>
    <div class="dl-legend"><span><i class="l-done"></i>Solved</span><span><i class="l-today"></i>Today</span><span><i class="l-miss"></i>Missed · tap to practice</span></div>
  </section>`;
  /* trophy cabinet: last 6 months */
  const cab = [...Array(6)].map((_, k) => { const d = new Date(now.getFullYear(), now.getMonth() - 5 + k, 1), c = monthSolved(d.getFullYear(), d.getMonth()), cur = k === 5, won = c >= target; return { n: d.toLocaleDateString('en-US', { month: 'short' }), c, cur, won }; });
  const won = cab.filter(t => t.won).length;
  const cabCard = `<section class="dl-card dl-cab" aria-label="Trophy cabinet">
    <div class="dl-cab-head"><b>Trophy cabinet</b><span>${won} of 6 months</span></div>
    <ol class="dl-cups">${cab.map(t => `<li class="${t.won ? 'won' : t.cur ? 'cur' : ''}" aria-label="${t.n}: ${t.won ? 'trophy earned' : t.cur ? `${t.c} of ${target}, in progress` : `${t.c} of ${target}, not earned`}"><span class="cup">${ic('trophy', 'sm')}</span><b>${t.n}</b><small>${t.won ? 'Earned' : `${t.c}/${target}`}</small></li>`).join('')}</ol>
  </section>`;
  /* recent results */
  const recent = Object.keys(S.dailyDone).filter(k => k !== today || todayDone).sort().reverse().slice(0, 5);
  const parS = L.par * 60;
  const recentCard = `<section class="dl-card dl-recent" aria-label="Recent results">
    <div class="dl-cab-head"><b>Recent results</b><span>Par ${L.par}:00</span></div>
    ${recent.length ? `<ul class="dl-rows">${recent.map(k => { const r = S.dailyDone[k], d = new Date(k + 'T12:00'), diff = r.t - parS, under = diff <= 0; return `<li><button data-act="cal-day" data-key="${k}" aria-label="${d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}: ${fmtShort(r.t)}, ${r.m} mistakes. Tap to replay as practice">
      <span class="rd"><b>${d.getDate()}</b><small>${d.toLocaleDateString('en-US', { month: 'short' })}</small></span>
      <span class="rt"><b>${k === today ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'long' })}</b><small>${r.m ? `${r.m} mistake${r.m === 1 ? '' : 's'}` : 'No mistakes'}</small></span>
      <span class="rv"><b class="num">${fmtShort(r.t)}</b><small class="${under ? 'good' : 'over'}">${under ? `${fmtShort(-diff)} under par` : `${fmtShort(diff)} over par`}</small></span>${ic('chev', 'xs')}</button></li>`; }).join('')}</ul>`
    : `<p class="dl-empty">Your solved dailies will show here with your time against par.</p>`}
  </section>`;
  return `${appbar({ title: 'Daily', sub: 'A new puzzle every day', right: coinBtn() })}<div class="page dl">
    <div class="dl-cols"><div class="dl-col">${todayCard}${streakCard}${recentCard}</div><div class="dl-col">${calCard}${cabCard}</div></div>
  </div>`;
}
setInterval(() => { const e = document.getElementById('dl-next'); if (e) e.textContent = nextPuzzleIn(); }, 30000);
ACTIONS['cal-prev'] = () => { calOffset--; render('daily'); };
ACTIONS['cal-next'] = () => { if (calOffset < 0) { calOffset++; render('daily'); } };
ACTIONS['cal-day'] = t => {
  const key = t.dataset.key, today = dayKey();
  if (key === today) { if (!S.dailyDone[key]) startGameFlow(dailyLevel(key), { daily: true, dayKey: key }); else toast('Already solved today. Come back tomorrow!'); return; }
  const done = S.dailyDone[key];
  confirmSheet({ title: new Date(key + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }), body: done ? `You solved this daily in ${fmtShort(done.t)} with ${done.m} mistake${done.m === 1 ? '' : 's'}. Replay it as practice: no coins, XP or score.` : `You missed this daily. Play it as practice: it won't earn coins or extend your streak. Holding a streak freeze (${ECON.freeze.cost} coins) saves your streak automatically when you miss a day.`, ok: done ? 'Replay as practice' : 'Play as practice', onOk: () => startGameFlow(2, { daily: true, dayKey: key, practice: true }) });
};
ACTIONS['buy-freeze'] = () => {
  if (S.freezes >= ECON.freeze.max) { toast(`You can hold at most ${ECON.freeze.max} streak freezes`); return; }
  if (S.coins < ECON.freeze.cost) { toast(`Not enough coins: a streak freeze costs ${ECON.freeze.cost}`); return; }
  confirmSheet({ title: 'Buy a streak freeze?', body: `If you miss a day, a freeze keeps your streak alive automatically. Costs ${ECON.freeze.cost} coins. You can hold ${ECON.freeze.max}.${S.premium ? ` Premium adds ${ECON.freeze.premiumPerWeek} free each week.` : ''}`, ok: `Buy for ${ECON.freeze.cost} coins`, onOk: () => { S.coins -= ECON.freeze.cost; S.freezes++; save(); render(curTab); toast('Streak freeze added'); } });
};
