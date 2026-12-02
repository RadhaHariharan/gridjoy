/* Leagues: league ladder, weekly groups and week settlement, friends and duels, global ranking. */
/* ---------------- LEAGUES ---------------- */
// The 6 leagues. Moving up = bigger weekly rewards (mult), tougher rivals (strength), and a one-time bonus the first time you get there.
const TIERS = [
  { name: 'Pebble', color: '#6B7280', bg: '#4B5160', mult: 1, bonus: 0, strength: .55, rivals: 'Relaxed' },
  { name: 'Bronze', color: '#B0703C', bg: '#7A4A26', mult: 1.5, bonus: 100, strength: .7, rivals: 'Casual' },
  { name: 'Silver', color: '#9AA5B8', bg: '#5A6478', mult: 2, bonus: 200, strength: .85, rivals: 'Steady' },
  { name: 'Gold', color: '#E0A82E', bg: '#8A6512', mult: 3, bonus: 300, strength: 1, rivals: 'Strong' },
  { name: 'Emerald', color: '#2FAF7F', bg: '#14664A', mult: 4, bonus: 500, strength: 1.2, rivals: 'Fierce' },
  { name: 'Diamond', color: '#6E9BFF', bg: '#2B4AA3', mult: 5, bonus: 1000, strength: 1.45, rivals: 'Elite' }];
const leagueRewards = i => { const G = ECON.league; return [Rules.leagueReward(1, G.group, i), Rules.leagueReward(G.baseRanks[0] + 1, G.group, i), Rules.leagueReward(G.baseRanks[1] + 1, G.group, i)]; };
const NAMES = ['Maya Chen', 'Arjun Rao', 'Sofia Rossi', 'Liam Walsh', 'Priya Nair', 'Ben Okafor', 'Hana Sato', 'Lucas Martin', 'Emma Fischer', 'Noah Kim', 'Ava Patel', 'Mateo García', 'Chloe Dubois', 'Ethan Brooks', 'Isla Murphy', 'Ravi Menon', 'Zoe Lambert', 'Omar Haddad', 'Grace Lee', 'Felix Wagner', 'Ananya Iyer', 'Jack Thompson', 'Mia Johansson', 'Leo Costa', 'Nora Berg', 'Sam Wright', 'Yuki Tanaka', 'Elena Petrova', 'Daniel Reyes', 'Ruth Adeyemi', 'Kai Müller', 'Lily Evans'];
const FRIENDS = ['Maya Chen', 'Arjun Rao', 'Sofia Rossi', 'Ben Okafor', 'Priya Nair', 'Hana Sato'];
let leagueTab = 'league', globalMode = 'daily';
function leagueStandings(weekKey, elapsed, myScore, tier = 0) {
  const str = TIERS[tier].strength;
  const r = Engine.rng(Engine.hashStr('league' + weekKey));
  const pool = [...NAMES].sort(() => r() - .5).filter(n => !FRIENDS.slice(0, 2).includes(n)).slice(0, ECON.league.group - 3).concat(FRIENDS.slice(0, 2));
  const players = pool.map((n, k) => ({ n, lvl: 6 + ((r() * 30) | 0), s: Math.round((900 + r() * 15000 * (1 - k / 40)) * elapsed * str / 10) * 10 }));
  const me = { n: S.name === 'You' ? 'You' : S.name, s: myScore, me: true, lvl: levelInfo().level };
  const all = [...players, me].sort((a, b) => b.s - a.s);
  return { all, me, myRank: all.indexOf(me) + 1 };
}
function leagueData() {
  ensureWeek();
  const tierIdx = S.tier || 0;
  const mon = mondayOf(new Date()), elapsed = Math.min(1, Math.max(.12, (Date.now() - mon.getTime()) / (7 * 864e5)));
  const st = leagueStandings(S.weekKey, elapsed, myWeek(), tierIdx);
  return { tierIdx, tier: TIERS[tierIdx], ...st, ends: new Date(addDays(mon, 7)) };
}
function settleWeek(weekKey, asShown) {
  // Final standings for a week: pay the rank reward and move tier. Only if you earned points that week.
  // A real week end uses full-week scores; asShown (dev "End this week now") locks the standings as currently displayed.
  const unlocked = levelInfo().level >= ECON.league.unlockLevel || S.demo;
  const cur = asShown ? leagueData() : null;
  const pts = asShown ? cur.me.s : (S.demo ? 8400 : 0) + S.weekScore;
  if (!unlocked || pts <= 0 || (asShown && S.weekScore <= 0 && !S.demo)) return null;
  const from = S.tier || 0, st = asShown ? cur : leagueStandings(weekKey, 1, pts, from), n = st.all.length, rank = st.myRank;
  const mv = Rules.tierMove(rank, n, from, S.shield === weekKey), coins = Rules.leagueReward(rank, n, from);
  const best = S.bestTier != null ? S.bestTier : from, bonus = mv.to > from && mv.to > best ? TIERS[mv.to].bonus : 0; // only on a real promotion into a league never reached before
  S.coins += coins + bonus; S.tier = mv.to; S.bestTier = Math.max(best, mv.to);
  const res = { wk: weekKey.split('+')[0], rank, n, pts, from, to: mv.to, outcome: mv.outcome, coins, bonus };
  S.tierHistory = [res, ...(S.tierHistory || [])].slice(0, 12);
  S.leagueResult = { ...res, seen: false };
  return res;
}
function leagueResultSheet() {
  const R = S.leagueResult; if (!R || R.seen) return false;
  R.seen = true; save();
  const T = TIERS[R.to], F = TIERS[R.from];
  const head = { up: [`Promoted to ${T.name} League!`, `You finished #${R.rank} in ${F.name} League.`], top: [`Top ${ECON.league.promote} in ${T.name} League`, 'Diamond is the highest league. You stay at the top.'], stay: [`You stay in ${T.name} League`, `You finished #${R.rank}, in the safe zone.`], shield: [`Your shield kept you in ${T.name} League`, `You finished #${R.rank}, in the demotion zone, but the shield stopped the drop.`], down: [`Moved down to ${T.name} League`, `You finished #${R.rank} in ${F.name} League.`], bottom: [`You stay in ${T.name} League`, `Pebble is the first league, so you can't move down.`] }[R.outcome];
  const change = R.to > R.from ? `Weekly rewards ×${F.mult} → ×${T.mult} · rivals ${F.rivals.toLowerCase()} → ${T.rivals.toLowerCase()}` : R.to < R.from ? `Weekly rewards ×${F.mult} → ×${T.mult} · easier rivals` : `Weekly rewards stay ×${T.mult}`;
  openSheet(`<div class="lres"><div class="lres-gem ${R.outcome}">${gem(T.color, 64)}</div><h2 id="sheet-title">${head[0]}</h2><p>${head[1]}</p>
    <div class="lres-move">${gem(F.color, 18)}<span>${F.name}</span>${R.from !== R.to ? `${ic('chev', 'xs')}${gem(T.color, 18)}<span>${T.name}</span>` : ''}</div>
    <p class="lres-chg">${change}</p>
    <div class="statgrid" style="margin:14px 0 ${R.bonus ? 10 : 18}px"><div class="stat"><span>Final rank</span><b class="num">#${R.rank}<small style="font-size:12px;color:var(--ink-3)">/${R.n}</small></b></div><div class="stat"><span>Points</span><b class="num">${nf(R.pts)}</b></div><div class="stat"><span>Week reward</span><b class="num" style="color:var(--coin)">${R.coins ? '+' + nf(R.coins) : '0'}</b></div></div>
    ${R.bonus ? `<div class="lres-bonus">${ic('gift', 'sm')}<span>First time in ${T.name} League</span><b>+${nf(R.bonus)} coins</b></div>` : ''}
    <button class="btn primary block" data-act="lres-go">See your new group</button></div>`, { dialog: true });
  return true;
}
ACTIONS['to-league'] = () => { leagueTab = 'league'; showTab('leagues'); };
ACTIONS['lres-go'] = () => { closeSheet(true); leagueTab = 'league'; showTab('leagues'); };
function myWeek() { const mon = mondayOf(new Date()), el = Math.min(1, Math.max(.12, (Date.now() - mon.getTime()) / (7 * 864e5))); return (S.demo ? Math.round(8400 * el / 10) * 10 : 0) + S.weekScore; }
function countdown(to) { let s = Math.max(0, (to - Date.now()) / 1000) | 0; const d = (s / 86400) | 0; s %= 86400; return `${d}d ${pad2((s / 3600) | 0)}:${pad2(((s % 3600) / 60) | 0)}:${pad2(s % 60)}`; }
const gem = (c, sz = 20) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z" fill="${c}"/><path d="M12 2.5l8.2 4.75L12 12 3.8 7.25z" fill="#fff" opacity=".28"/><path d="M12 12v9.5l-8.2-4.75v-9.5z" fill="#000" opacity=".12"/></svg>`;
function rankRow(p, i, extra = '') {
  const pos = i < 3 && !extra ? `<span class="lr-medal m${i + 1}">${i + 1}</span>` : `<span class="lr-pos">${i + 1}</span>`;
  return `<div class="lr ${p.me ? 'me' : ''}" ${p.me && !extra ? 'id="my-row"' : ''}>${pos}${avatar(p.n, 34)}<div class="lr-nm"><b>${esc(p.me ? (p.n === 'You' ? 'You' : p.n) : p.n)}${p.me && p.n !== 'You' ? '<em>You</em>' : ''}</b><span>Level ${p.lvl}${extra}</span></div><div class="lr-sc"><b class="num">${nf(p.s)}</b><small>pts</small></div></div>`;
}
const sampleNote = `<p class="lg-sample">${ic('info', 'xs')}Sample players for this prototype. The app syncs leagues with CloudKit and friends with Game Center.</p>`;
function renderLeagues() {
  const li = levelInfo();
  const tabs = `<div class="seg" role="tablist" aria-label="Leaderboards">${[['league', 'League'], ['friends', 'Friends'], ['global', 'Global']].map(([k, l]) => `<button role="tab" aria-selected="${leagueTab === k}" data-act="ltab" data-k="${k}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (leagueTab === 'league') body = li.level < ECON.league.unlockLevel && !S.demo ? leagueLocked(li) : leagueBody();
  else if (leagueTab === 'friends') body = friendsBody();
  else body = globalBody();
  return `${appbar({ title: 'Leagues', sub: `Week of ${mondayOf(new Date()).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`, right: coinBtn(), ext: tabs })}<div class="page lg">${body}${sampleNote}</div>`;
}
function leagueLocked(li) {
  const pct = Math.min(100, S.xp / xpAt(5) * 100);
  return `<div class="lg-cols"><div class="lg-col">
    <section class="dl-card lg-lock"><span class="lg-lock-ic">${gem(TIERS[0].color, 30)}</span><h3>Leagues unlock at Level ${ECON.league.unlockLevel}</h3><p>Each week you compete with ${ECON.league.group} players in your league. Finish in the top ${ECON.league.promote} to move up to a league with bigger rewards.</p>
      <div class="lg-lock-bar"><div class="dl-bar xp"><i style="width:${pct}%"></i></div><span>Level ${li.level} · ${nf(Math.max(0, xpAt(5) - S.xp))} XP to go</span></div>
      <button class="dl-play" data-act="start-new">${ic('play', 'sm')}<span>Play to earn XP</span></button></section></div>
    <div class="lg-col"><section class="dl-card"><div class="dl-cab-head"><b>The 6 leagues</b><span>Start in Pebble</span></div>
      <ol class="lg-tierlist">${TIERS.map((t, i) => `<li>${gem(t.color, 26)}<div><b>${t.name} League</b><span>Top ${ECON.league.promote} earn +${leagueRewards(i)[0]} coins a week${t.bonus ? ` · +${nf(t.bonus)} first time` : ''}</span></div></li>`).join('')}</ol></section></div></div>`;
}
function leagueBody() {
  const L = leagueData(), t = L.tier, all = L.all, n = all.length;
  const promoLine = all[4].s, toPromo = L.myRank > 5 ? promoLine - L.me.s + 10 : 0;
  const pct = L.myRank <= ECON.league.promote ? 100 : Math.max(4, Math.min(100, L.me.s / (promoLine + 10) * 100));
  const zone = L.myRank <= ECON.league.promote ? 'up' : L.myRank > n - ECON.league.demote ? 'down' : 'safe';
  const rw = Rules.leagueReward(L.myRank, n, L.tierIdx), mvNow = Rules.tierMove(L.myRank, n, L.tierIdx, S.shield === S.weekKey);
  const reward = rw ? `+${rw} coins` : mvNow.outcome === 'down' ? 'Move down' : 'No coins';
  const shieldOn = S.shield === S.weekKey;
  const hero = `<section class="dl-card lg-hero" style="--tier:${t.color}">
    <div class="lg-h-top"><span class="lg-gem">${gem(t.color, 40)}</span><div class="lg-h-txt"><span class="dl-eyebrow">Your league · ${L.tierIdx + 1} of ${TIERS.length}</span><b>${t.name} League</b></div>
      <div class="lg-h-cd"><span>Ends in</span><b class="num" id="cd" data-to="${L.ends.getTime()}">${countdown(L.ends)}</b></div></div>
    <div class="lg-stats"><div><span>Rank</span><b class="num">#${L.myRank}<small>/${n}</small></b></div><div><span>This week</span><b class="num">${nf(L.me.s)}<small> pts</small></b></div><div><span>Status</span><b class="st-${zone}">${zone === 'up' ? 'Promoting' : zone === 'down' ? 'At risk' : 'Safe'}</b></div></div>
    <div class="lg-promo"><div class="lg-promo-top"><span>${toPromo ? `<b>${nf(toPromo)} pts</b> to the promotion zone` : `<b>In the promotion zone</b> · hold your place`}</span><span>${L.tierIdx < TIERS.length - 1 ? `${TIERS[L.tierIdx + 1].name} ${gem(TIERS[L.tierIdx + 1].color, 14)}` : `Highest league ${gem(t.color, 14)}`}</span></div><div class="dl-bar lg-bar"><i style="width:${pct}%"></i></div></div>
    <div class="lg-facts"><span>${ic('coin', 'xs')}Rewards ×${t.mult}</span><span>${ic('users', 'xs')}${t.rivals} rivals</span></div>
  </section>`;
  const perks = `<div class="lg-perks">
    <div class="dl-card lg-perk"><span class="lg-pi coin">${ic('coin', 'sm')}</span><div><span>If it ended now</span><b>${reward}</b></div></div>
    <button class="dl-card lg-perk ${shieldOn ? 'on' : ''}" data-act="shield" aria-label="League shield. ${shieldOn ? 'Active this week' : `Prevents one demotion. Costs ${ECON.shield.cost} coins`}"><span class="lg-pi shield">${ic('shield', 'sm')}</span><div><span>League shield</span><b>${shieldOn ? 'Active this week' : `${ic('coin', 'xs')}${ECON.shield.cost} coins`}</b></div></button>
  </div>`;
  const hist = (S.tierHistory || []).slice(0, 4);
  const lab = o => ({ up: 'Promoted', top: `Top ${ECON.league.promote}`, stay: 'Stayed', shield: 'Shielded', down: 'Moved down', bottom: 'Stayed' })[o];
  const best = S.bestTier != null ? S.bestTier : L.tierIdx;
  const tierCard = `<section class="dl-card lg-tiercard" aria-label="All leagues"><div class="dl-cab-head"><b>All leagues</b><span>${L.tierIdx + 1} of ${TIERS.length}</span></div>
    <p class="lg-sub lg-why">Moving up a league means bigger weekly rewards and tougher rivals, plus a one-time bonus the first time you get there.</p>
    <ol class="lg-tl">${TIERS.map((x, i) => ({ x, i })).reverse().map(({ x, i }) => { const st = i < L.tierIdx ? 'past' : i === L.tierIdx ? 'cur' : i === L.tierIdx + 1 ? 'next' : 'up';
      const note = st === 'cur' ? `You are here · ${x.rivals.toLowerCase()} rivals` : st === 'next' ? `Next · finish in the top ${ECON.league.promote}${i > best && x.bonus ? ` · +${nf(x.bonus)} first time` : ''}` : st === 'past' ? `${x.rivals} rivals` : `${i > best && x.bonus ? `+${nf(x.bonus)} first time · ` : ''}${x.rivals.toLowerCase()} rivals`;
      return `<li class="${st}">${gem(st === 'up' ? 'var(--line-2)' : x.color, st === 'cur' ? 26 : 20)}<div><b>${x.name}${st === 'cur' ? `<em>${L.myRank <= ECON.league.promote && i < TIERS.length - 1 ? 'Promoting' : L.myRank > n - 5 && i > 0 ? (S.shield === S.weekKey ? 'Shielded' : 'At risk') : 'Holding'}</em>` : ''}</b><span>${note}</span></div><span class="lg-mult" title="Weekly reward multiplier">×${x.mult}</span></li>`; }).join('')}</ol>
    <div class="lg-subhead">Recent weeks</div>
    ${hist.length ? `<ul class="lg-hist">${hist.map(h => `<li><span class="lg-hw">${new Date(h.wk + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span><span class="lg-hr">#${h.rank}</span><span class="lg-ht">${gem(TIERS[h.from].color, 14)}${h.from !== h.to ? `${ic('chev', 'xs')}${gem(TIERS[h.to].color, 14)}` : ''}<i class="${h.outcome}">${lab(h.outcome)}</i></span><span class="lg-hc">${h.coins + (h.bonus || 0) ? '+' + nf(h.coins + (h.bonus || 0)) : '0'}</span></li>`).join('')}</ul>` : `<p class="dl-empty">Your first week. Results appear here every Monday.</p>`}
  </section>`;
  const rows = all.map((p, i) => {
    let z = '';
    if (i === 0) z = `<div class="lr-zone up">${ic('up', 'xs')}${L.tierIdx < TIERS.length - 1 ? 'Promotion zone' : `Top ${ECON.league.promote}`}<span>${L.tierIdx < TIERS.length - 1 ? `Move up to ${TIERS[L.tierIdx + 1].name} League` : 'Highest league'}</span></div>`;
    if (i === ECON.league.promote) z = `<div class="lr-zone safe">Safe zone</div>`;
    if (i === n - ECON.league.demote) z = `<div class="lr-zone down">${ic('down', 'xs')}Demotion zone<span>${L.tierIdx > 0 ? `Move down to ${TIERS[L.tierIdx - 1].name} League` : 'Pebble is the first league'}</span></div>`;
    return z + rankRow(p, i);
  }).join('');
  const how = `<section class="dl-card lg-how"><div class="dl-cab-head"><b>How points work</b></div><ul>
    <li><span class="lg-hi">${ic('grid', 'xs')}</span><div><b>${ECON.score.perNumber} points per correct number</b><span>Multiplied by difficulty, ${LV[0].name} ×${LV[0].mult} up to ${LV[LV.length - 1].name} ×${LV[LV.length - 1].mult}</span></div></li>
    <li><span class="lg-hi">${ic('bolt', 'xs')}</span><div><b>Bonuses</b><span>Combos within ${ECON.score.comboWindowS} s, finished rows, columns and boxes, speed and Perfect</span></div></li>
    <li><span class="lg-hi">${ic('bulb', 'xs')}</span><div><b>Hints score 0</b><span>Cells placed by a hint earn no points</span></div></li></ul></section>`;
  return `<div class="lg-cols lg-league"><div class="lg-col lg-side">${hero}${tierCard}${perks}${how}</div>
    <div class="lg-col"><section class="dl-card lg-board" aria-label="Standings"><div class="dl-cab-head"><b>Standings</b><span>${n} players</span></div><div class="lr-list">${rows}</div></section>
    <div class="me-sticky lg-me hide" aria-hidden="true">${rankRow(L.me, L.myRank - 1, ' · ' + (zone === 'up' ? 'promoting' : zone === 'down' ? 'at risk' : 'safe'))}</div></div></div>`;
}
ACTIONS['ltab'] = t => { leagueTab = t.dataset.k; render('leagues'); };
ACTIONS['shield'] = () => {
  if (S.shield === S.weekKey) { toast('Your shield is already active this week'); return; }
  if (S.coins < ECON.shield.cost) { toast(`Not enough coins: a league shield costs ${ECON.shield.cost}`); return; }
  confirmSheet({ title: 'Use a league shield?', body: `If you finish in the demotion zone this week, you stay in your league instead of moving down. Costs ${ECON.shield.cost} coins and lasts for this week.`, ok: `Activate for ${ECON.shield.cost} coins`, onOk: () => { S.coins -= ECON.shield.cost; S.shield = S.weekKey; save(); render(curTab); toast('League shield active'); } });
};
function ensureDuels() {
  if (S.duels.length) return;
  S.duels = [
    { id: 'd1', opp: 'Arjun Rao', level: 2, seed: 41721, oppTime: 552, oppPen: 1, status: 'incoming', ts: Date.now() - 3600e3 },
    { id: 'd2', opp: 'Sofia Rossi', level: 3, seed: 90233, oppTime: 940, oppPen: 0, status: 'incoming', ts: Date.now() - 7200e3 },
    { id: 'd3', opp: 'Maya Chen', level: 1, seed: 12007, oppTime: 301, oppPen: 0, myTime: 288, myPen: 0, status: 'won', ts: Date.now() - 86400e3 }
  ];
  save();
}
function friendsBody() {
  ensureDuels();
  const r = Engine.rng(Engine.hashStr('friends' + S.weekKey));
  const mon = mondayOf(new Date()), elapsed = Math.min(1, Math.max(.12, (Date.now() - mon.getTime()) / (7 * 864e5)));
  const fr = FRIENDS.map(n => ({ n, s: Math.round((2000 + r() * 11000) * elapsed / 10) * 10, lvl: 8 + ((r() * 25) | 0) }));
  const me = { n: S.name || 'You', s: myWeek(), me: true, lvl: levelInfo().level };
  const all = [...fr, me].sort((a, b) => b.s - a.s);
  const pod = [1, 0, 2].map(i => all[i] ? `<li class="pd p${i + 1} ${all[i].me ? 'me' : ''}"><div class="pd-who">${i === 0 ? `<span class="pd-crown">${ic('crown', 'xs')}</span>` : ''}${avatar(all[i].n, i === 0 ? 48 : 40)}<b>${esc(all[i].me ? 'You' : all[i].n.split(' ')[0])}</b><span class="num">${nf(all[i].s)} pts</span></div><div class="pd-step"><span>${i + 1}</span></div></li>` : '').join('');
  const duelRow = d => {
    const L = LV[d.level];
    let right = '', sub = '';
    if (d.status === 'incoming') { sub = `${L.name} · beat ${fmtShort(d.oppTime)}${d.oppPen ? ` (+${d.oppPen} penalty)` : ''}`; right = `<button class="lg-mini primary" data-act="play-duel" data-id="${d.id}">Play</button>`; }
    else if (d.status === 'sent') { sub = `${L.name} · your turn first`; right = `<button class="lg-mini" data-act="play-duel" data-id="${d.id}">Play</button>`; }
    else { sub = `${L.name} · ${fmtShort(d.myTime)} vs ${fmtShort(d.oppTime)}`; right = `<span class="lg-res ${d.status}">${d.status === 'won' ? 'Won' : 'Lost'}</span><button class="lg-mini" data-act="rematch" data-id="${d.id}" aria-label="Rematch ${esc(d.opp)}">${ic('refresh', 'xs')}</button>`; }
    return `<li class="lg-duel">${avatar(d.opp, 34)}<div class="lr-nm"><b>${esc(d.opp)}</b><span>${sub}</span></div>${right}</li>`;
  };
  const open = S.duels.filter(d => d.status === 'incoming' || d.status === 'sent'), done = S.duels.filter(d => d.status === 'won' || d.status === 'lost').slice(-5).reverse();
  const myR = all.indexOf(me) + 1;
  return `<div class="lg-cols"><div class="lg-col">
    <section class="dl-card lg-pod"><div class="dl-cab-head"><b>Friends this week</b><span>You're #${myR} of ${all.length}</span></div><ol class="pd-row">${pod}</ol></section>
    <section class="dl-card lg-board"><div class="lr-list">${all.map((p, i) => rankRow(p, i)).join('')}</div></section></div>
    <div class="lg-col">
    <section class="dl-card lg-duels"><div class="dl-cab-head"><b>Duels</b><button class="lg-mini primary" data-act="new-duel">${ic('sword', 'xs')}Challenge</button></div>
      <p class="lg-sub">Same puzzle, fastest time wins. Each mistake or hint adds 30 s.</p>
      ${open.length ? `<ul class="lg-dl">${open.map(duelRow).join('')}</ul>` : `<p class="dl-empty">No open duels. Challenge a friend to the same puzzle.</p>`}
      ${done.length ? `<div class="lg-subhead">Recent results</div><ul class="lg-dl">${done.map(duelRow).join('')}</ul>` : ''}</section>
    <section class="dl-card lg-invite"><span class="lg-pi gift">${ic('gift', 'sm')}</span><div><b>Invite a friend</b><span>You both get ${ECON.inviteCoins} coins when they join</span></div><button class="lg-mini" data-act="invite">${ic('share', 'xs')}Share</button></section></div></div>`;
}
ACTIONS['play-duel'] = t => { const d = S.duels.find(x => x.id === t.dataset.id); if (d) startGameFlow(d.level, { seed: d.seed, duelId: d.id }); };
ACTIONS['new-duel'] = () => {
  let who = FRIENDS[0], lv = 2;
  const paint = () => {
    openSheet(`${sheetHead('Challenge a friend', `You both get the same puzzle. Fastest time wins, with +${ECON.duel.penaltySeconds} s for each mistake or hint.`)}
    <div class="sec-title" style="margin-top:0">Friend</div>
    <div class="list">${FRIENDS.map(n => `<button class="li" data-who="${esc(n)}" role="radio" aria-checked="${n === who}">${avatar(n, 34)}<div style="flex:1"><div class="t">${esc(n)}</div><div class="s">Game Center friend (sample)</div></div>${n === who ? `<span style="color:var(--accent)">${ic('check', 'sm')}</span>` : ''}</button>`).join('')}</div>
    <div class="sec-title">Difficulty</div>
    <div class="seg" style="flex-wrap:wrap">${LV.map((L, i) => `<button data-lv="${i}" aria-pressed="${i === lv}">${L.name}</button>`).join('')}</div>
    <button class="btn primary block" id="send-duel" style="margin-top:16px">${ic('sword', 'sm')}Send challenge</button>
    <p class="muted" style="font-size:12.5px;text-align:center;margin:10px 0 0">Prototype: no real invite is sent. In the app this uses Game Center Challenges or a share link.</p>`);
    $$('#sheet-body [data-who]').forEach(b => b.onclick = () => { who = b.dataset.who; paint(); });
    $$('#sheet-body [data-lv]').forEach(b => b.onclick = () => { lv = +b.dataset.lv; paint(); });
    $('#send-duel').onclick = () => {
      const L = LV[lv];
      S.duels.push({ id: 'd' + Date.now(), opp: who, level: lv, seed: (Math.random() * 2 ** 31) | 0, oppTime: Math.round(L.par * 60 * (0.65 + Math.random() * .6)), oppPen: Math.random() < .5 ? 0 : 1, status: 'sent', ts: Date.now() });
      save(); closeSheet(true); render('leagues'); toast(`Challenge ready: play your turn against ${who.split(' ')[0]}`);
    };
  };
  paint();
};
// Rematch (PRD): a fresh puzzle is free; replaying the same puzzle costs ECON.duel.rematchSameSeed coins.
function sendRematch(d, sameSeed) {
  const L = LV[d.level];
  S.duels.push({ id: 'd' + Date.now(), opp: d.opp, level: d.level, seed: sameSeed ? d.seed : (Math.random() * 2 ** 31) | 0, oppTime: Math.round(L.par * 60 * (0.65 + Math.random() * .6)), oppPen: Math.random() < .5 ? 0 : 1, status: 'sent', ts: Date.now(), rematch: true, same: !!sameSeed });
  save(); render('leagues'); toast(`Rematch ready: play your turn against ${d.opp.split(' ')[0]}`);
}
ACTIONS['rematch'] = t => {
  const d = S.duels.find(x => x.id === t.dataset.id); if (!d) return;
  const cost = ECON.duel.rematchSameSeed;
  openSheet(`${sheetHead(`Rematch ${esc(d.opp.split(' ')[0])}`, `${LV[d.level].name} · you ${d.status} ${fmtShort(d.myTime)} vs ${fmtShort(d.oppTime)}`)}
    <div class="list">
      <button class="li" id="rm-fresh"><span style="color:var(--accent)">${ic('sword')}</span><div style="flex:1"><div class="t">New puzzle · free</div><div class="s">Same difficulty, a puzzle neither of you has seen</div></div>${ic('chev', 'sm')}</button>
      <button class="li" id="rm-same" ${S.coins < cost ? 'aria-disabled="true"' : ''}><span style="color:var(--coin)">${ic('refresh')}</span><div style="flex:1"><div class="t">Same puzzle · ${cost} coins</div><div class="s">${S.coins < cost ? `You have ${nf(S.coins)} coins` : 'Replay the exact puzzle for revenge'}</div></div>${ic('chev', 'sm')}</button>
    </div>
    <p class="muted" style="font-size:12.5px;text-align:center;margin:10px 0 0">Prototype: the opponent is a sample player and no invite is sent.</p>`);
  $('#rm-fresh').onclick = () => { closeSheet(true); sendRematch(d, false); };
  $('#rm-same').onclick = () => { closeSheet(true); spendCoins(cost, 'a same-puzzle rematch', () => sendRematch(d, true)); };
};
ACTIONS['invite'] = async () => { const txt = 'Play Sudoku with me on GridJoy: https://gridjoy.app/invite (prototype link)'; try { if (navigator.share) await navigator.share({ text: txt }); else { await navigator.clipboard.writeText(txt); toast('Invite link copied'); } } catch (e) { toast('Invite link: gridjoy.app/invite'); } };
function globalBody() {
  const today = dayKey(), r = Engine.rng(Engine.hashStr('global' + (globalMode === 'daily' ? today : S.weekKey)));
  const flags = [['US', 'United States'], ['GB', 'United Kingdom'], ['CA', 'Canada'], ['AU', 'Australia'], ['DE', 'Germany'], ['IN', 'India'], ['FR', 'France'], ['JP', 'Japan'], ['BR', 'Brazil'], ['ES', 'Spain'], ['NL', 'Netherlands'], ['SE', 'Sweden']];
  const rows = NAMES.slice(0, 30).map((n, k) => ({ n, v: globalMode === 'daily' ? 245 + k * 9 + ((r() * 8) | 0) : Math.round((32000 - k * 820 - r() * 300) / 10) * 10, c: flags[(r() * flags.length) | 0] }));
  const mine = globalMode === 'daily' ? (S.dailyDone[today] ? S.dailyDone[today].t : null) : (myWeek() || null);
  let myRank = null;
  if (mine) {
    if (globalMode === 'daily') myRank = rows.filter(x => x.v < mine).length + 1 + (mine > rows[rows.length - 1].v ? Math.round((mine - rows[rows.length - 1].v) * 14) : 0);
    else myRank = rows.filter(x => x.v > mine).length + 1 + (mine < rows[rows.length - 1].v ? Math.round((rows[rows.length - 1].v - mine) * .8) : 0);
  }
  const val = v => globalMode === 'daily' ? fmtShort(v) : nf(v);
  const unit = globalMode === 'daily' ? '' : '<small>pts</small>';
  const pos = i => i < 3 ? `<span class="lr-medal m${i + 1}">${i + 1}</span>` : `<span class="lr-pos">${i + 1}</span>`;
  const seg = `<div class="seg lg-seg"><button aria-pressed="${globalMode === 'daily'}" data-act="gmode" data-m="daily">Today's fastest</button><button aria-pressed="${globalMode === 'week'}" data-act="gmode" data-m="week">This week's score</button></div>`;
  const you = mine ? `<section class="dl-card lg-you"><span class="lg-pi rank">${ic('globe', 'sm')}</span><div class="lr-nm"><span>${globalMode === 'daily' ? 'Your time today' : 'Your score this week'}</span><b>Rank #${nf(myRank)} worldwide</b></div><div class="lr-sc"><b class="num">${val(mine)}</b>${unit}</div></section>`
    : `<section class="dl-card lg-you"><span class="lg-pi rank">${ic('globe', 'sm')}</span><div class="lr-nm"><b>${globalMode === 'daily' ? 'Get a global rank' : 'No score yet this week'}</b><span>${globalMode === 'daily' ? "Solve today's daily to join" : 'Finish a puzzle to score points'}</span></div><button class="lg-mini primary" data-act="${globalMode === 'daily' ? 'play-daily' : 'start-new'}">${ic('play', 'xs')}Play</button></section>`;
  const about = `<p class="lg-sub lg-about">${globalMode === 'daily' ? "Everyone plays the same daily puzzle, ranked by solve time." : 'Total points from every puzzle this week. Resets on Monday.'}</p>`;
  return `<div class="lg-cols"><div class="lg-col lg-side">${seg}${you}${about}</div>
    <div class="lg-col"><section class="dl-card lg-board"><div class="dl-cab-head"><b>Top 30</b><span>${globalMode === 'daily' ? 'Fastest time' : 'Weekly points'}</span></div><div class="lr-list">${rows.map((p, i) => `<div class="lr">${pos(i)}${avatar(p.n, 34)}<div class="lr-nm"><b>${esc(p.n)}</b><span>${p.c[1]}</span></div><div class="lr-sc"><b class="num">${val(p.v)}</b>${unit}</div></div>`).join('')}</div></section></div></div>`;
}
ACTIONS['gmode'] = t => { globalMode = t.dataset.m; render('leagues'); };
