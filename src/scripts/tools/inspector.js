/* Inspector (desktop preview): explains every formula with live calculators. */
/* ---------------- INSPECTOR (desktop preview only) ----------------
   Explains GridJoy's numbers. Every figure is computed with the same Rules the game uses. */
const INS_TABS = [
  ['live', 'Live', 'bolt'], ['coins', 'Coins', 'coin'], ['score', 'Score', 'target'], ['xp', 'XP & levels', 'sparkle'],
  ['hints', 'Hints', 'bulb'], ['daily', 'Daily & streak', 'flame'], ['leagues', 'Leagues', 'trophy'], ['store', 'Earn & spend', 'bag']
];
let insTab = 'live', insTimer = null, insMode = 'explain';
const IC = { // calculator inputs
  c: { level: 2, min: 9, mistakes: 0, l2: 0, l3: 0, auto: false, daily: false, streak: 0, capped: false, today: 0 },
  s: { level: 2, min: 9, mistakes: 0, l2: 0, l3: 0, combo: 1 },
  x: { xp: 410 + 3600 },
  h: { level: 2, paid: 0 },
  l: { rank: 12, mine: 2220, fifth: 3100, tier: null, shield: false, reached: false }
};
const insOpen = () => document.body.classList.contains('ins-open');
const fmtMS = m => { const s = Math.round(m * 60); return `${Math.floor(s / 60)}:${pad2(s % 60)}`; };
const xm = v => '×' + (Number.isInteger(v) ? v.toFixed(1) : String(v)); // ×1.0, ×1.15, ×0.9
const E = ECON;
const insNum = v => typeof v === 'number' ? nf(v) : v;

/* building blocks */
const insCard = (title, body, sub = '') => `<section class="in-card"><header><h3>${title}</h3>${sub ? `<span>${sub}</span>` : ''}</header>${body}</section>`;
const insFormula = lines => `<div class="in-formula">${lines.map(l => `<div>${l}</div>`).join('')}</div>`;
const insTable = (head, rows, cls = '') => { const txt = rows.some(r => String(r[r.length - 1]).replace(/<[^>]+>/g, '').length > 16); return `<table class="in-table c${head.length} ${txt ? 'txt' : ''} ${cls}"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`; };
const insNote = (t, kind = '') => `<p class="in-note ${kind}">${ic(kind === 'warn' ? 'info' : 'info', 'xs')}<span>${t}</span></p>`;
const insLevels = (grp, key, val, disabled) => `<div class="in-seg six" role="radiogroup">${LV.map((L, i) => `<button role="radio" aria-checked="${val === i}" data-ic="${grp}.${key}" data-v="${i}" ${disabled ? 'disabled' : ''}>${L.name}</button>`).join('')}</div>`;
const insStep = (grp, key, val, label, max = 9, min = 0) => `<div class="in-field"><label>${label}</label><div class="in-step"><button data-ic="${grp}.${key}" data-d="-1" aria-label="Decrease ${label}" ${val <= min ? 'disabled' : ''}>−</button><b>${val}</b><button data-ic="${grp}.${key}" data-d="1" aria-label="Increase ${label}" ${val >= max ? 'disabled' : ''}>+</button></div></div>`;
const insRange = (grp, key, val, label, min, max, step, show) => `<div class="in-field wide"><label>${label}<b>${show}</b></label><input type="range" min="${min}" max="${max}" step="${step}" value="${val}" data-ic="${grp}.${key}" aria-label="${label}"></div>`;
const insToggle = (grp, key, val, label) => `<label class="in-toggle"><input type="checkbox" data-ic="${grp}.${key}" ${val ? 'checked' : ''}><i></i><span>${label}</span></label>`;
const insResult = (rows, total, unit, cap = '') => `<div class="in-result"><div class="in-lines">${rows.map(([a, b, k]) => `<div class="${k || ''}"><span>${a}</span><b>${insNum(b)}</b></div>`).join('')}</div><div class="in-total"><span>${cap || 'Total'}</span><b>${insNum(total)}<small>${unit}</small></b></div></div>`;

/* ---------- tabs ---------- */
function insLive() {
  const li = levelInfo(), stk = streak(), L5 = levelInfo().level >= ECON.league.unlockLevel || S.demo;
  let league = '';
  if (L5) { const d = leagueData(); league = `<div><span>League</span><b>${d.tier.name} League · #${d.myRank} of ${E.league.group}</b></div>`; }
  const me = insCard('Player', `<div class="in-kv">
      <div><span>Level</span><b>${li.level} · ${li.title}</b></div><div><span>XP</span><b>${nf(S.xp)}</b></div>
      <div><span>Coins</span><b>${nf(S.coins)}</b></div><div><span>Streak</span><b>${stk} day${stk === 1 ? '' : 's'}</b></div>
      <div><span>Week points</span><b>${nf(myWeek())}</b></div>${league || `<div><span>League</span><b>Locked until Level 5</b></div>`}
    </div><div class="in-bar"><i style="width:${Math.min(100, li.into / li.need * 100)}%"></i></div><p class="in-cap">${nf(li.into)} of ${nf(li.need)} XP to Level ${li.level + 1}</p>`);
  if (!G || G.finished) return me + insCard('Current puzzle', `<p class="in-empty">Start a puzzle in the phone to watch its rewards update here every second.</p>`);
  const Lv = LV[G.level], t = Math.max(1, G.time), perfect = Rules.isPerfect(G), today = dayKey();
  const replay = G.practice || (G.daily && S.dailyDone[G.dayKey]);
  const r = replay ? { coins: 0, lines: [['Practice replay', 'no coins']] } : Rules.coins({ level: G.level, t, mistakes: G.mistakes, l2: G.hintsL2, l3: G.hintsL3, autoNotes: G.autoNotesUsed, capped: G.relax || G.restarted, solvesAtLevelToday: (S.solvesToday.day === today ? S.solvesToday.byLevel[G.level] : 0) || 0, daily: G.daily, streak: streak() + (G.daily ? 1 : 0) });
  const sc = Rules.finishScore({ level: G.level, placed: G.relax ? 0 : G.score, t, perfect, relax: G.relax, replay });
  const x = Rules.xp({ level: G.level, perfect, firstOfDay: S.firstPlayDay !== today, daily: G.daily, replay });
  const filled = G.values.filter((v, i) => v && !G.given[i]).length, empty = G.given.filter(g => !g).length;
  const game = insCard('Current puzzle', `<div class="in-kv">
      <div><span>Puzzle</span><b>${G.daily ? 'Daily · ' : ''}${Lv.name}${G.practice ? ' · practice' : ''}</b></div><div><span>Time</span><b>${fmt(t)} · ${Math.round(t / (Lv.par * 60) * 100)}% of par</b></div>
      <div><span>Mistakes</span><b>${G.mistakes}</b></div><div><span>Hints used</span><b>${G.hintsL2} technique · ${G.hintsL3} answer</b></div>
      <div><span>Progress</span><b>${filled} of ${empty} cells</b></div><div><span>Points so far</span><b>${nf(G.relax ? 0 : G.score)}</b></div>
    </div>${G.paused ? insNote('Paused. The timer is stopped, so these numbers are frozen.') : ''}`, 'live');
  const proj = insCard('If you finished right now', insResult(r.lines.map(l => [l[0], l[1]]), r.coins, ' coins') +
    `<div class="in-kv two"><div><span>League points</span><b>${nf(sc.score)}</b><em>${nf(G.relax ? 0 : G.score)} placed + ${nf(sc.timeBonus)} time bonus${perfect && sc.score ? ' · ×1.2 perfect' : ''}</em></div><div><span>XP</span><b>+${x.xp}</b><em>${x.lines.join(' · ') || 'none'}</em></div></div>` +
    (perfect ? insNote('Still a Perfect solve: no mistakes, no Technique or Answer hints, no restart.', 'good') : '') + (replay ? insNote('Replays and practice earn no coins, XP or points.') : '') + insNote('Placed points grow as you fill cells. The time bonus and speed multiplier shrink as the clock runs.'), 'projection');
  return me + game + proj;
}

function insCoins() {
  const c = IC.c, lvl = c.daily ? dailyLevel() : c.level, L = LV[lvl];
  const r = Rules.coins({ level: lvl, t: c.min * 60, mistakes: c.mistakes, l2: c.l2, l3: c.l3, autoNotes: c.auto, capped: c.capped, solvesAtLevelToday: c.today, daily: c.daily, streak: c.streak });
  return insCard('Formula', insFormula([
    `<b>coins</b> = base × speed × accuracy × assists`,
    `        rounded to a whole number`,
    `      + <i>${E.daily.coins}</i>  if it's the daily puzzle`,
    `      × <i>${E.streak.bonusMult}</i> if your streak is ${E.streak.bonusFrom}+ days`
  ]) + insNote(`Practice and replays of an already-solved daily earn 0 coins. Each level gained also pays +${E.levelUpCoins} coins.`)) +
    insCard('Calculator', `<div class="in-form" data-calc="c">
      ${insLevels('c', 'level', lvl, c.daily)}
      ${insRange('c', 'min', c.min, 'Solve time', 1, 60, .5, `${fmtMS(c.min)} · ${Math.round(c.min / L.par * 100)}% of par`)}
      <div class="in-grid3">${insStep('c', 'mistakes', c.mistakes, 'Mistakes', 9)}${insStep('c', 'l2', c.l2, 'Technique hints', 9)}${insStep('c', 'l3', c.l3, 'Answer hints', 9)}</div>
      ${insRange('c', 'streak', c.streak, 'Streak after this solve', 0, 30, 1, c.streak + ' days')}
      ${lvl <= 1 ? insRange('c', 'today', c.today, `Earlier ${L.name} solves today`, 0, 15, 1, c.today) : ''}
      <div class="in-toggles">${insToggle('c', 'daily', c.daily, `Today's daily puzzle (${LV[dailyLevel()].name})`)}${insToggle('c', 'auto', c.auto, 'Used auto-notes')}${insToggle('c', 'capped', c.capped, 'Restarted or Relax mode')}</div>
    </div>` + insResult(r.lines, r.coins, ' coins', 'You earn'), 'try it') +
    insCard('Reference', insTable(['Difficulty', 'Base', 'Par'], LV.map(l => [l.name, l.base, l.par + ' min'])) +
      insTable(['Speed (time ÷ par)', 'Multiplier'], E.coins.speed.map(([upTo, m]) => [upTo === Infinity ? 'Over par' : `${Math.round(upTo * 100)}% or less`, xm(m)])) +
      insTable(['Accuracy', 'Multiplier'], [['0 mistakes', xm(E.coins.accuracy.none)], [`1–${E.coins.accuracy.fewMax} mistakes`, xm(E.coins.accuracy.few)], [`${E.coins.accuracy.fewMax + 1} or more`, xm(E.coins.accuracy.many)], ['After a restart or in Relax mode', 'capped at ×1.0']]) +
      insTable(['Assists', 'Change'], [['Each technique hint (level 2)', '−' + E.coins.assists.technique], ['Each answer hint (level 3)', '−' + E.coins.assists.answer], ['Auto-notes used', '−' + E.coins.assists.autoNotes], ['Lowest possible', xm(E.coins.assists.floor)]]) +
      insNote(`${LV.slice(0, E.coins.farmCap.maxLevel + 1).map(l => l.name).join(' and ')} pay ${E.coins.farmCap.mult === .5 ? 'half' : xm(E.coins.farmCap.mult)} after your ${E.coins.farmCap.after}th solve at that level on the same day.`));
}

function insScore() {
  const s = IC.s, L = LV[s.level], m = L.mult, givens = L.givens, cells = Math.max(0, 81 - givens - s.l3);
  const per = Math.round(E.score.perNumber * m * (1 + E.score.comboStep * s.combo)), placed = cells * per, units = 27 * E.score.unit * m, digits = 9 * E.score.digit * m, pen = E.score.mistake * m * s.mistakes;
  const during = Math.max(0, placed + units + digits - pen), perfect = s.mistakes === 0 && !s.l2 && !s.l3;
  const f = Rules.finishScore({ level: s.level, placed: during, t: s.min * 60, perfect, relax: false, replay: false });
  const ref = insCard('Reference', insTable(['While you play', 'Points'], [['Correct number', `${E.score.perNumber} × mult × (1 + ${E.score.comboStep} × combo)`], ['Combo', `+1 per correct number within ${E.score.comboWindowS} s, up to ${E.score.comboMax}`], ['Finish a row, column or box', `${E.score.unit} × mult`], ['Place all nine of a digit', `${E.score.digit} × mult`], ['Mistake', `−${E.score.mistake} × mult (never below 0)`], ['Cell filled by an answer hint', '0']]) +
    insTable(['When you finish', 'Points'], [['Time bonus', '(par − time) in seconds × mult, if under par'], ['Perfect solve', `× ${E.score.perfectMult} (no mistakes, no Technique or Answer hints, no restart)`], ['Relax mode, practice, replays', '0']]) +
    insTable(['Difficulty', 'mult', 'Empty cells'], LV.map(l => [l.name, '×' + l.mult, `about ${81 - l.givens}`])));
  return insCard('Formula', insFormula([`<b>points</b> = points placed while playing`, `       + (par − time) s × mult  if under par`, `       × <i>${E.score.perfectMult}</i> if it's a Perfect solve`]) + insNote('Points are your League points. They add up across the week and reset every Monday.')) +
    insCard('Calculator', `<div class="in-form" data-calc="s">
      ${insLevels('s', 'level', s.level)}
      ${insRange('s', 'min', s.min, 'Solve time', 1, 60, .5, `${fmtMS(s.min)} · par ${L.par}:00`)}
      <div class="in-grid3">${insStep('s', 'mistakes', s.mistakes, 'Mistakes', 9)}${insStep('s', 'l2', s.l2, 'Technique hints', 9)}${insStep('s', 'l3', s.l3, 'Answer hints', 9)}</div>
      ${insRange('s', 'combo', s.combo, 'Typical combo', 0, E.score.comboMax, 1, s.combo ? `×${(1 + E.score.comboStep * s.combo).toFixed(1)} per number` : 'none')}
    </div>` + insResult([[`${cells} numbers × ${per}`, placed], ['27 rows, columns and boxes', units], ['9 completed digits', digits], ...(pen ? [[`${s.mistakes} mistake${s.mistakes > 1 ? 's' : ''}`, -pen, 'neg']] : []), ['Time bonus', f.timeBonus], ...(perfect ? [['Perfect solve', '×' + E.score.perfectMult, 'good']] : [])], f.score, ' pts', 'Estimated points') +
    insNote('Estimate: assumes every row, column, box and digit is completed by a number you placed. A unit finished by a hint gets no bonus.'), 'try it') + ref;
}

function insXP() {
  const x = IC.x, li = levelInfo(x.xp);
  const rows = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 30, 50].map(L => [L, nf(xpAt(L)), L > 1 ? '+' + nf(xpAt(L) - xpAt(L - 1)) : '–', titleFor(L)]);
  const unlocks = [[E.league.unlockLevel, 'Leagues'], ...MINI.map(g => [g.lvl, g.name + ' (mini-game)']), [50, 'Gold board theme'], ...FRAMES.map(f => [f.lvl, `${f.n} avatar frame + ${E.milestones.coins} coins`])].sort((a, b) => a[0] - b[0]);
  const curve = insCard('Level curve', insTable(['Level', 'Total XP', 'Step', 'Title'], rows) + insNote(`Every level gained also pays +${E.levelUpCoins} coins. After Level ${E.milestones.from}, every ${E.milestones.every} levels also pay +${E.milestones.coins} coins and an avatar frame.`));
  return insCard('Formula', insFormula([`<b>XP for level L</b> = 100 × (L − 1)`, `                + 25 × (L − 1) × (L − 2)`])) +
    insCard('XP per puzzle', insTable(['Source', 'XP'], [...LV.map(l => [l.name + ' solve', `+${l.xp} (×${E.perfectXpMult} if perfect = +${Math.round(l.xp * E.perfectXpMult)})`]), ['First solve of the day', '+' + E.firstSolveXp], ['Daily puzzle', '+' + E.daily.xp], ['Duel won / lost', `+${E.duel.xpWin} / +${E.duel.xpLoss}`], ['Practice or replay', '0']])) +
    insCard('Calculator', `<div class="in-form" data-calc="x">${insRange('x', 'xp', x.xp, 'Total XP', 0, 30000, 10, nf(x.xp))}</div>` +
      insResult([['Title', li.title], ['Progress', `${nf(li.into)} / ${nf(li.need)} XP`], ['To next level', nf(li.need - li.into) + ' XP'], ['Medium solves to get there', Math.ceil((li.need - li.into) / LV[2].xp)]], 'Level ' + li.level, '', 'You are'), 'try it') + curve +
    insCard('Unlocks', insTable(['Level', 'Unlocks'], unlocks));
}

function insHints() {
  const h = IC.h, p2 = Rules.hintPrice(h.level, 2, h.paid), p3 = Rules.hintPrice(h.level, 3, h.paid);
  const calc = insCard('Calculator', `<div class="in-form" data-calc="h">${insLevels('h', 'level', h.level)}${insStep('h', 'paid', h.paid, 'Paid hints already used this puzzle', 9)}</div>` +
      insResult([['Technique hint', p2 + ' coins'], ['Answer hint', p3 + ' coins'], ['Rule applied', [h.level <= E.hints.easyMaxLevel ? 'half price' : '', h.paid >= E.hints.surgeAfter ? `×${E.hints.surgeMult} after ${E.hints.surgeAfter} paid` : ''].filter(Boolean).join(' · ') || 'standard']], `${p2} / ${p3}`, ' coins', 'Prices') +
      insNote('Before paying: the learner, daily and Premium free hints are used first.'), 'try it');
  return insCard('The hint ladder', insTable(['Step', 'Shows', 'Price'], [['1 · Nudge', 'Where to look', `Free, up to ${E.hints.nudgePerPuzzle} per puzzle`], ['2 · Technique', 'The technique and highlighted proof', `${E.hints.technique} coins`], ['3 · Answer', 'Places the number and explains why', `${E.hints.answer} coins`]]) +
    insTable(['Price rule', 'Effect'], [[LV.slice(0, E.hints.easyMaxLevel + 1).map(l => l.name).join(' or '), `half price (${Rules.hintPrice(0, 2, 0)} / ${Rules.hintPrice(0, 3, 0)})`], [`After ${E.hints.surgeAfter} paid hints in a puzzle`, `× ${E.hints.surgeMult}`], [`First ${E.hints.learnerPuzzles} puzzles you ever finish`, 'free'], ['One hint each day', 'free'], ['Premium', `${E.hints.premiumPerDay} free a day`], ['Mistake check (wrong number on the board)', 'always free'], ['Note check (notes that leave out the answer)', 'always free']]) +
    insNote('Not enough coins? Watch a short ad for that hint, use the free nudge, or buy coins.')) + calc +
    insCard('Effect on rewards', insTable(['Hint', 'Coins', 'Points', 'Perfect'], [['Nudge', 'no change', 'no change', 'kept'], ['Technique', `assists −${E.coins.assists.technique}`, 'no change', 'lost'], ['Answer', `assists −${E.coins.assists.answer}`, 'that cell scores 0', 'lost']]));
}
function insDaily() {
  return insCard('Daily challenge', insTable(['Rule', 'Value'], [['Puzzle', `Same for everyone; difficulty by weekday (today ${LV[dailyLevel()].name})`], ['Extra reward', `+${E.daily.coins} coins and +${E.daily.xp} XP`], ['Resets', 'Local midnight'], ['Missed days', 'Playable as practice: no coins, XP or streak'], ['Global ranking', 'By solve time']])) +
    insCard('Daily difficulty by weekday', insTable(['Day', 'Difficulty', 'Base coins'], [1, 2, 3, 4, 5, 6, 0].map(d => [['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d], LV[E.daily.byWeekday[d]].name, LV[E.daily.byWeekday[d]].base])) + insNote('A gentle start to the week and a harder weekend. Rewards follow the difficulty, plus the daily bonus.')) +
    insCard('Streak', insTable(['Rule', 'Value'], [['Streak', 'Days in a row with the daily solved'], ['Streak bonus', `×${E.streak.bonusMult} coins on every puzzle once the streak is ${E.streak.bonusFrom}+`], ['Streak freeze', `${E.freeze.cost} coins, hold up to ${E.freeze.max}`], ['How a freeze works', 'Used automatically when you open the app after missing up to 2 days'], ['Best streak', 'Kept on your profile']])) +
    insCard('Monthly trophy', insTable(['Rule', 'Value'], [['Goal', `Solve ${E.trophy.monthlyTarget} dailies in a calendar month`], ['Shown', 'Daily tab calendar and trophy cabinet']]));
}

function insLeagues() {
  const l = IC.l, n = E.league.group, tier = l.tier != null ? l.tier : (S.tier || 0), T = TIERS[tier];
  const zone = l.rank <= E.league.promote ? 'Promotion' : l.rank > n - E.league.demote ? 'Demotion' : 'Safe';
  const mv = Rules.tierMove(l.rank, n, tier, l.shield), rw = Rules.leagueReward(l.rank, n, tier), need = Math.max(0, l.fifth - l.mine + 10);
  const bonus = mv.to > tier && !l.reached ? TIERS[mv.to].bonus : 0;
  const nextTxt = mv.to === tier ? `${T.name} League${mv.outcome === 'shield' ? ' (shield)' : ''}` : `${TIERS[mv.to].name} League`;
  return insCard('Two ideas: league and group', `<ol class="in-steps"><li><b>League</b><span>Your level in the competition. There are 6, from Pebble to Diamond. You stay in a league until you move up or down.</span></li><li><b>Group</b><span>Each week you compete against 30 players from your league. Your rank in this group decides what happens on Monday.</span></li></ol>` +
      insNote('Promotion matters because each league up pays bigger weekly rewards, has tougher rivals, and gives a one-time bonus the first time you reach it.')) +
    insCard('The 6 leagues', insTable(['League', `Top ${E.league.promote}`, `${E.league.baseRanks[0] + 1}–${E.league.baseRanks[1]}`, `${E.league.baseRanks[1] + 1}–${E.league.group - E.league.demote}`, 'First time'], TIERS.map((t, i) => [`${gem(t.color, 14)} ${t.name}${i === (S.tier || 0) ? ' <em class="in-you">You</em>' : ''}`, '+' + leagueRewards(i)[0], '+' + leagueRewards(i)[1], '+' + leagueRewards(i)[2], t.bonus ? '+' + nf(t.bonus) : 'start'])) +
      insTable(['League', 'Reward multiplier', 'Rivals'], TIERS.map(t => [t.name, '×' + t.mult, `${t.rivals} (score ×${t.strength})`])) +
      insNote(`Rewards = base reward × league multiplier. Base: ${E.league.base[0]} for ranks 1–${E.league.baseRanks[0]}, ${E.league.base[1]} for ${E.league.baseRanks[0] + 1}–${E.league.baseRanks[1]}, ${E.league.base[2]} for ${E.league.baseRanks[1] + 1}–${E.league.group - E.league.demote}, 0 for ${E.league.group - E.league.demote + 1}–${E.league.group}. Rivals in higher leagues score more points per week, so holding your place takes more play.`) +
      insNote(`Moving up takes one week in the top ${E.league.promote}, so Pebble to Diamond takes at least 5 weeks. The first-time bonus is paid once per league, even if you drop and climb back.`)) +
    insCard('When the week ends', `<ol class="in-steps"><li><b>Ranks are final</b><span>At Monday 00:00 your place in the group is locked.</span></li><li><b>Week reward is paid</b><span>Base reward for your rank × your league's multiplier.</span></li><li><b>You move league</b><span>Top ${E.league.promote} move up, bottom ${E.league.demote} move down. An active League shield blocks the drop. Diamond can't go higher and Pebble can't go lower.</span></li><li><b>First-time bonus</b><span>Paid if you just reached a league for the first time.</span></li><li><b>New group</b><span>A results screen shows what happened, then a new group starts at 0 points.</span></li></ol>` +
      insNote('If you earned no points in a week, you are not ranked: no reward, and you stay in your league.')) +
    insCard('Calculator', `<div class="in-form" data-calc="l"><div class="in-field"><label>League this week</label><div class="in-seg six">${TIERS.map((t, i) => `<button role="radio" aria-checked="${tier === i}" data-ic="l.tier" data-v="${i}">${t.name}</button>`).join('')}</div></div>
      ${insRange('l', 'rank', l.rank, 'Final rank in the group', 1, E.league.group, 1, '#' + l.rank)}
      ${insRange('l', 'mine', l.mine, 'Your points', 0, 20000, 10, nf(l.mine))}${insRange('l', 'fifth', l.fifth, '5th place points', 0, 20000, 10, nf(l.fifth))}
      <div class="in-toggles">${insToggle('l', 'shield', l.shield, 'League shield active')}${insToggle('l', 'reached', l.reached, 'Already reached the next league before')}</div></div>` +
      insResult([['Zone', zone, zone === 'Promotion' ? 'good' : zone === 'Demotion' ? 'neg' : ''], [`Week reward (${l.rank <= E.league.baseRanks[0] ? E.league.base[0] : l.rank <= E.league.baseRanks[1] ? E.league.base[1] : l.rank <= n - E.league.demote ? E.league.base[2] : 0} × ${T.mult})`, rw ? '+' + rw : '0'], ...(bonus ? [[`First time in ${TIERS[mv.to].name}`, '+' + nf(bonus), 'good']] : []), ['Next week', nextTxt, mv.outcome === 'up' ? 'good' : mv.outcome === 'down' ? 'neg' : ''], ['Points to reach 5th', l.rank <= 5 ? 'already there' : nf(need)]], '+' + nf(rw + bonus), ' coins', 'You get') +
      insNote('Points to promotion = 5th place points − your points + 10.'), 'try it') +
    insCard('Mini-game points', insTable(['Game', 'League points'], miniLeagueRows()) +
      insNote(`All mini-games together add at most ${nf(E.miniLeague.dailyCap)} League points a day, so Sudoku stays the main way to climb.`)) +
    insCard('League shield', insTable(['Rule', 'Value'], [['Price', `${E.shield.cost} coins`], ['Lasts', 'The current week'], ['Effect', `If you finish in the bottom ${E.league.demote}, you stay in your league`]]) +
      insNote('Prototype: rivals are sample players. In the app, groups sync through CloudKit.', 'warn'));
}

function insStore() {
  return insCard('Ways to earn coins', insTable(['Source', 'Coins'], [['Solving a puzzle', 'See the Coins tab'], ['Daily puzzle', '+' + E.daily.coins], ['Level up', `+${E.levelUpCoins} per level`], [`Every ${E.milestones.every} levels after ${E.milestones.from}`, `+${E.milestones.coins} and an avatar frame`], ['League week (by rank and league)', `+${nf(Rules.leagueReward(E.league.baseRanks[1] + 1, E.league.group, 0))} to +${nf(Rules.leagueReward(1, E.league.group, TIERS.length - 1))} (see Leagues)`], ['First time reaching a league', `+${nf(TIERS[1].bonus)} to +${nf(TIERS[TIERS.length - 1].bonus)}`], ['Daily reward (7-day cycle)', LOGIN.map(v => '+' + v).join(', ')], ['Watch an ad in the Store', `+${E.adCoins.amount}, up to ${E.adCoins.perDay} a day`], ['Double a win (ad)', '× 2 that puzzle\'s coins'], ['Sudoku Rush run', `${E.rush.coins[4]} per 4×4, ${E.rush.coins[6]} per 6×6 solved (up to ${E.rush.coinCap}), ${E.rush.xp.base}–${E.rush.xp.max} XP, up to ${E.rush.league.perRun} League points a run`], ['Number Merge level cleared (first time)', `${E.merge.coins[0]}–${E.merge.coins[E.merge.coins.length - 1]} by level (targets ${E.merge.targets[0]}–${E.merge.targets[E.merge.targets.length - 1]}) and ${Rules.mergeRewards(0).xp}–${Rules.mergeRewards(E.merge.targets.length - 1).xp} XP`], ['Number Merge level replayed', `${Math.round(E.merge.replay.coinShare * 100)}% of its coins (at least 1) and ${E.merge.replay.xp} XP`], ['Number Merge Endless game', `from ${nf(E.merge.endless.minScore)} points: 1 coin per ${nf(E.merge.endless.coinsPer)} points (up to ${E.merge.endless.coinCap}) and ${E.merge.endless.xp.base}–${E.merge.endless.xp.max} XP by biggest tile`], ['Number Match level cleared (first time)', `${E.match.coins[0]}–${E.match.coins[E.match.coins.length - 1]} by level and ${Rules.matchRewards(0).xp}–${Rules.matchRewards(E.match.levels.length - 1).xp} XP (replays ${Math.round(E.match.replay.coinShare * 100)}% of the coins, ${E.match.replay.xp} XP)`], ['Number Match Endless game', `from ${nf(E.match.endless.minScore)} points: 1 coin per ${nf(E.match.endless.coinsPer)} points (up to ${E.match.endless.coinCap}) and ${E.match.endless.xp.base}–${E.match.endless.xp.max} XP`], ['Block Sudoku level cleared (first time)', `${E.block.coins[0]}–${E.block.coins[E.block.coins.length - 1]} by level and ${Rules.blockRewards(0).xp}–${Rules.blockRewards(E.block.targets.length - 1).xp} XP (replays ${Math.round(E.block.replay.coinShare * 100)}% of the coins, ${E.block.replay.xp} XP)`], ['Block Sudoku Endless game', `from ${nf(E.block.endless.minScore)} points: 1 coin per ${nf(E.block.endless.coinsPer)} points (up to ${E.block.endless.coinCap}) and ${E.block.endless.xp.base}–${E.block.endless.xp.max} XP`], ...MK_IDS.flatMap(id => { const K = E[id], n = MINI.find(g => g.id === id).name, EN = K.endless; return [[`${n} level cleared (first time)`, `${K.coins[0]}–${K.coins[K.coins.length - 1]} by level and ${Rules.miniRewards(id, 0).xp}–${Rules.miniRewards(id, K.levels.length - 1).xp} XP (replays ${Math.round(K.replay.coinShare * 100)}% of the coins, ${K.replay.xp} XP)`], [`${n} Endless game`, `from ${nf(EN.minScore)} points: 1 coin per ${nf(EN.coinsPer)} points (up to ${EN.coinCap}) and ${EN.xp.base}–${EN.xp.max} XP`]]; }), ['Invite a friend', `+${E.inviteCoins} each (shown, not active in the prototype)`]])) +
    insCard('Ways to spend coins', insTable(['Item', 'Coins'], [['Technique / answer hint', `${E.hints.technique} / ${E.hints.answer} (see Hints)`], ['Second chance after the mistake limit', `${E.secondChance}, or watch an ad`], ['Check my board (when checking isn\'t Auto)', `${E.boardCheck.cost}, once per ${E.boardCheck.everyMin} min`], ['Sudoku Rush +' + E.rush.boostSeconds + ' seconds (once per run)', `${E.miniGames.boostCoins}, or watch an ad`], ['Number Merge: undo the last ' + E.merge.undo.moves + ' moves', `${E.miniGames.boostCoins}, or watch an ad (up to ${E.merge.undo.perGame} a game)`], ['Number Match Extra row (out of adds)', `${E.miniGames.boostCoins}, or watch an ad (up to ${E.match.extra.perGame} a game)`], ['Block Sudoku rescue (no piece fits): rotate or 3 new pieces', `${E.miniGames.boostCoins}, or watch an ad (up to ${E.block.rescue.perGame} a game)`], ...MK_IDS.map(id => { const D = MK_GAMES[id], n = MINI.find(g => g.id === id).name; return D.double ? [`${n}: double a level's coins`, `watch an ad (once a game)`] : [`${n}: ${D.hookName.toLowerCase()}`, `${E.miniGames.boostCoins}, or watch an ad (up to ${E[id].hook.perGame} a game)`]; }), ['Duel rematch on the same puzzle', `${E.duel.rematchSameSeed} (a new puzzle is free)`], ['Streak freeze', String(E.freeze.cost)], ['League shield', String(E.shield.cost)], ['Unlock a mini-game early', nf(E.miniGames.unlockEarly)], ...THEMES.filter(t => t.id !== 'classic').map(t => [t.n + ' board theme', t.lvl ? 'Unlocks at Level ' + t.lvl : nf(t.price)]), ...FONTS.filter(f => f.price).map(f => [f.n + ' number font', nf(f.price)])])) +
    insCard('Purchases', insTable(['Item', 'Price'], Object.values(SKUS).map(([a, b]) => [a, b])) + insNote(`Any spend over ${E.confirmSpendOver} coins asks to confirm first; smaller ones are one tap.`) + insNote('Prototype: purchases are simulated. In the app, Apple shows your local price.', 'warn'));
}

/* ---------- Technique of the day mode ---------- */
const todShowBtn = t => todPreview === t.id
  ? `<button class="dv-btn" data-tod="today">${ic('refresh', 'xs')}Back to today</button>`
  : `<button class="dv-btn ${t === Engine.techOfDay() && !todPreview ? '' : 'ghost'}" data-tod="${t.id}">Show on Home</button>`;
function insTod() {
  const today = Engine.techOfDay(), set = Engine.TOD_SET, now = new Date();
  const chips = t => `<span class="tod-chips">${t.launch ? '<em class="on">Launch · P0</em>' : '<em>Technique Academy · P1</em>'}${t.hint ? '<em class="on">Hints explain it</em>' : '<em>Hints don\'t explain it yet</em>'}</span>`;
  const shown = todPreview ? TECHS.find(t => t.id === todPreview) : null;
  const head = insCard('Today', `<div class="tod-hero"><b>${today.name}</b><span>From ${LV[today.lvl].name}</span></div><p class="tod-tip">${today.tip}</p><p class="tod-spot"><b>How to spot it:</b> ${today.spot}</p>
      <div class="dv-row">${todShowBtn(today)}</div>` +
    (shown ? insNote(`Home is showing <b>${shown.name}</b> as a preview. Players see ${today.name} today.`, 'warn') : '') +
    insNote('Shown on Home under the Continue button. From Level 3, a waiting duel takes its place. "Show on Home" forces the card so you can see it in the device.'), dayKey(now));
  const week = insCard('Next 7 days', insTable(['Day', 'Technique', 'From'], [...Array(7)].map((_, i) => { const d = addDays(now, i), t = Engine.techOfDay(d); return [i ? d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : 'Today', t.name, LV[t.lvl].name]; })) +
    insNote(`Rotates through all ${set.length} techniques in list order (easiest first), one per day, changing at local midnight. Everyone sees the same technique on the same day.`));
  const all = insCard(`All techniques (${TECHS.length})`, `<div class="tod-list">${TECHS.map(t => `<div class="tod-item${t === today ? ' today' : ''}">
      <div class="tod-top"><b>${t.name}${t === today ? ' <em class="in-you">Today</em>' : ''}</b><span>From ${LV[t.lvl].name}</span></div>${chips(t)}
      <p class="tod-tip">${t.tip}</p><p class="tod-spot"><b>How to spot it:</b> ${t.spot}</p><div class="dv-row">${todShowBtn(t)}</div></div>`).join('')}</div>` +
    insNote(`All ${set.length} techniques rotate on Home, so a full cycle takes ${set.length} days. ${TECHS.filter(t => t.launch).length} are in the launch set (PRD P0); the other ${TECHS.filter(t => !t.launch).length} arrive with Technique Academy (P1). Hints explain ${TECHS.filter(t => t.hint).length} of them (marked "Hints explain it"). When a step needs any other technique, the hint says so and points to the cell with the fewest options.`));
  const byLevel = insCard('By difficulty', insTable(['Difficulty', 'Every puzzle needs', 'Givens'], LV.map((l, i) => [l.name, Engine.GRADES[l.grade], typeof PUZZLE_BANK !== 'undefined' ? Math.round(PUZZLE_BANK[i].reduce((a, k) => a + k.replace(/0/g, '').length, 0) / PUZZLE_BANK[i].length) : l.givens])) +
    insNote(`Puzzles are graded by the hardest step a solver needs, trying the easiest technique first. Each level's puzzles need exactly that step: a Hard puzzle can't be solved with pairs alone, and never needs an X-Wing. ${typeof PUZZLE_BANK !== 'undefined' ? `They come from a bank of ${PUZZLE_BANK[0].length} graded puzzles per level, each shuffled into a new-looking grid (same logic, different numbers and layout).` : ''}`));
  return head + week + all + byLevel;
}
document.addEventListener('click', e => {
  const b = e.target.closest('#inspector [data-tod]'); if (!b) return;
  todPreview = b.dataset.tod === 'today' ? null : b.dataset.tod;
  if ($('#game').classList.contains('active')) toast('Leave the puzzle to see Home');
  else showTab('home');
  renderInspector(true);
});

/* ---------- shell ---------- */
function renderInspector(keepScroll) {
  const el = $('#inspector'); if (!el) return;
  const dev = insMode === 'dev', tod = insMode === 'tod';
  const body = dev ? insDev() : tod ? insTod() : { live: insLive, coins: insCoins, score: insScore, xp: insXP, hints: insHints, daily: insDaily, leagues: insLeagues, store: insStore }[insTab]();
  $('#ins-mode').innerHTML = [['explain', 'Explain', 'book'], ['dev', 'Dev mode', 'gear'], ['tod', 'Technique of the day', 'bulb']].map(([k, n, i]) => `<button role="tab" aria-selected="${insMode === k}" data-insmode="${k}">${ic(i, 'xs')}${n}</button>`).join('');
  $('#ins-tabs').hidden = dev || tod; el.classList.toggle('dev', dev); el.classList.toggle('tod', tod);
  const bd = $('#ins-body'), top = bd ? bd.scrollTop : 0;
  $('#ins-tabs').innerHTML = INS_TABS.map(([k, n, i]) => `<button role="tab" aria-selected="${insTab === k}" data-ins="${k}">${ic(i, 'xs')}<span>${n}</span></button>`).join('');
  bd.innerHTML = body;
  if (keepScroll) bd.scrollTop = top; else bd.scrollTop = 0;
  clearInterval(insTimer); if (insOpen() && !dev && insTab === 'live') insTimer = setInterval(() => renderInspector(true), 1000);
}
function setInspector(open) {
  document.body.classList.toggle('ins-open', open);
  $('#pv-ins').setAttribute('aria-pressed', open);
  try { localStorage.setItem('gridjoy.inspector', open ? '1' : '0'); } catch (e) { }
  if (open) renderInspector(); else clearInterval(insTimer);
  scaleDevice();
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-ins]'); if (t) { insTab = t.dataset.ins; renderInspector(); return; }
  const b = e.target.closest('#inspector button[data-ic]'); if (!b) return;
  const [g, k] = b.dataset.ic.split('.');
  if (b.dataset.d) IC[g][k] = Math.max(0, Math.min(9, IC[g][k] + +b.dataset.d)); else IC[g][k] = +b.dataset.v;
  renderInspector(true);
});
document.addEventListener('input', e => {
  const t = e.target.closest('#inspector input[data-ic]'); if (!t) return;
  const [g, k] = t.dataset.ic.split('.');
  IC[g][k] = t.type === 'checkbox' ? t.checked : +t.value;
  if (t.type === 'range') { // patch labels and results only, so the slider keeps being dragged
    const tmp = document.createElement('div'); tmp.innerHTML = insMode === 'dev' ? insDev() : insMode === 'tod' ? insTod() : { coins: insCoins, score: insScore, xp: insXP, hints: insHints, leagues: insLeagues }[insTab]();
    const live = $('#ins-body');
    ['.in-field label', '.in-result', '.in-note'].forEach(sel => { const a = live.querySelectorAll(sel), b = tmp.querySelectorAll(sel); a.forEach((n, i) => { if (b[i] && n.innerHTML !== b[i].innerHTML) n.innerHTML = b[i].innerHTML; }); });
  } else renderInspector(true);
});
$('#pv-ins').onclick = () => setInspector(!insOpen());
$('#ins-close').onclick = () => setInspector(false);
(() => {
  let pref = null; try { pref = localStorage.getItem('gridjoy.inspector'); } catch (e) { }
  const wide = matchMedia('(hover:hover) and (min-width:1100px)').matches;
  if (wide && (pref === '1' || (pref === null && innerWidth >= 1280))) setInspector(true);
})();
