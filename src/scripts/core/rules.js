/* Reward formulas in one place: coins, points, XP, hint prices, league rewards and moves. The game and the Inspector both use these. */
/* ---------------- rules (single source for rewards; used by the game and the Inspector) ---------------- */
const Rules = {
  // Number Merge: coins and XP for clearing a level (0-based), from ECON.merge.
  // Number Merge: coins and XP for clearing a level (0-based). Full rewards the first time; a replay pays a share of the coins and flat XP.
  mergeRewards: (level, replay) => { const M = ECON.merge, coins = M.coins[level], xp = Math.min(M.xp.max, M.xp.base + M.xp.per * level); return replay ? { coins: Math.max(1, Math.round(coins * M.replay.coinShare)), xp: Math.min(xp, M.replay.xp) } : { coins, xp }; },
  // Number Merge Endless (no target): coins by score (capped), XP by the biggest tile, within the PRD's 10–30.
  // Block Sudoku: level clear rewards (full the first time, less on replays), Endless by score, League points by score.
  blockRewards: (level, replay) => { const M = ECON.block, coins = M.coins[level], xp = Math.min(M.xp.max, M.xp.base + M.xp.per * level); return replay ? { coins: Math.max(1, Math.round(coins * M.replay.coinShare)), xp: Math.min(xp, M.replay.xp) } : { coins, xp }; },
  blockEndlessRewards: score => { const E = ECON.block.endless; if (score < E.minScore) return { coins: 0, xp: 0 }; return { coins: Math.min(E.coinCap, Math.floor(score / E.coinsPer)), xp: Math.min(E.xp.max, E.xp.base + E.xp.per * Math.floor(score / E.xp.every)) }; },
  blockLeague: score => Math.min(ECON.block.league.cap, Math.floor(score / ECON.block.league.per)),
  // Number Match: level clear rewards (full the first time, less on replays), Endless by score, and League points.
  matchRewards: (level, replay) => { const M = ECON.match, coins = M.coins[level], xp = Math.min(M.xp.max, M.xp.base + M.xp.per * level); return replay ? { coins: Math.max(1, Math.round(coins * M.replay.coinShare)), xp: Math.min(xp, M.replay.xp) } : { coins, xp }; },
  matchEndlessRewards: score => { const E = ECON.match.endless; if (score < E.minScore) return { coins: 0, xp: 0 }; return { coins: Math.min(E.coinCap, Math.floor(score / E.coinsPer)), xp: Math.min(E.xp.max, E.xp.base + E.xp.per * Math.floor(score / E.xp.every)) }; },
  matchLeague: (level, score) => { const L = ECON.match.league; return level < 0 ? Math.min(L.endlessCap, Math.floor(score / L.endlessPer)) : L.base + L.per * level; },
  // Number Merge League points: a level clear (0-based level), or an Endless game by score.
  mergeLeague: (level, score) => { const L = ECON.merge.league; return level < 0 ? Math.min(L.endlessCap, Math.floor(score / L.endlessPer)) : L.base + L.per * level; },
  mergeEndlessRewards: (score, top) => { const E = ECON.merge.endless; if (score < E.minScore) return { coins: 0, xp: 0 }; return { coins: Math.min(E.coinCap, Math.floor(score / E.coinsPer)), xp: Math.min(E.xp.max, E.xp.base + E.xp.perDoubling * Math.max(0, Math.log2(top / E.xp.from) + 1)) }; },
  // Kit mini-games (nono, coin, kakuro, path, tap, sum): the same formulas, numbers from ECON[id].
  miniRewards: (id, level, replay) => { const M = ECON[id], coins = M.coins[level], xp = Math.min(M.xp.max, M.xp.base + M.xp.per * level); return replay ? { coins: Math.max(1, Math.round(coins * M.replay.coinShare)), xp: Math.min(xp, M.replay.xp) } : { coins, xp }; },
  miniEndlessRewards: (id, score) => { const E = ECON[id].endless; if (score < E.minScore) return { coins: 0, xp: 0 }; return { coins: Math.min(E.coinCap, Math.floor(score / E.coinsPer)), xp: Math.min(E.xp.max, E.xp.base + E.xp.per * Math.floor(score / E.xp.every)) }; },
  miniLeague: (id, level, score) => { const L = ECON[id].league; return level < 0 ? Math.min(L.endlessCap, Math.floor(score / L.endlessPer)) : L.base + L.per * level; },
  // points for one solved puzzle: cells × perCell + solve − mistakes × mistake, never below 0
  miniPuzzlePoints: (id, cells, mistakes) => { const P = ECON[id].points; return Math.max(0, cells * P.perCell + P.solve - mistakes * P.mistake); },
  // Tap in Order Endless: one round's points by its time
  tapRoundPoints: seconds => { const E = ECON.tap.endless; return Math.max(E.min, Math.round(E.round - E.perSecond * seconds)); },
  // Sudoku Rush: points per solved puzzle by size; coins per puzzle (capped); XP base + per puzzle, within the PRD's 10–30.
  rushRewards: ({ solved4 = 0, solved6 = 0 }) => { const R = ECON.rush; return { points: solved4 * R.points[4] + solved6 * R.points[6], coins: Math.min(R.coinCap, solved4 * R.coins[4] + solved6 * R.coins[6]), xp: solved4 + solved6 ? Math.min(R.xp.max, R.xp.base + R.xp.per * (solved4 + solved6)) : 0, league: Math.min(R.league.perRun, solved4 * R.league[4] + solved6 * R.league[6]) }; },
  // Coins for levels gained: every level pays levelUpCoins; after milestones.from, every `every` levels also pays milestones.coins.
  levelRewards: (before, after) => { const M = ECON.milestones, ms = []; for (let L = before + 1; L <= after; L++) if (L > M.from && (L - M.from) % M.every === 0) ms.push(L); return { coins: ECON.levelUpCoins * Math.max(0, after - before) + M.coins * ms.length, milestones: ms }; },
  speed: pct => ECON.coins.speed.find(([upTo]) => pct <= upTo)[1],
  accuracy: (mistakes, capped) => { const A = ECON.coins.accuracy, a = mistakes === 0 ? A.none : mistakes <= A.fewMax ? A.few : A.many; return capped ? Math.min(a, 1) : a; },
  assists: (l2, l3, autoNotes) => { const A = ECON.coins.assists; return Math.max(A.floor, 1 - A.technique * l2 - A.answer * l3 - (autoNotes ? A.autoNotes : 0)); },
  coins(o) {
    const L = LV[o.level], pct = o.t / (L.par * 60), speed = Rules.speed(pct), acc = Rules.accuracy(o.mistakes, o.capped), as = Rules.assists(o.l2, o.l3, o.autoNotes);
    const F = ECON.coins.farmCap, farmed = o.level <= F.maxLevel && (o.solvesAtLevelToday || 0) >= F.after;
    const lines = [];
    let coins = L.base * speed * acc * as; if (farmed) coins *= F.mult;
    lines.push([`Base (${L.name})`, L.base]);
    lines.push([`Speed · ${Math.round(pct * 100)}% of par`, '×' + speed.toFixed(speed === 1 ? 1 : 2)]);
    lines.push([`Accuracy · ${o.mistakes} mistake${o.mistakes === 1 ? '' : 's'}`, '×' + acc.toFixed(1)]);
    lines.push([`Assists · ${o.l2 + o.l3} hint${o.l2 + o.l3 === 1 ? '' : 's'}${o.autoNotes ? ' + auto-notes' : ''}`, '×' + as.toFixed(1)]);
    if (farmed) lines.push(['Easy-puzzle daily cap', '×' + F.mult]);
    coins = Math.round(coins);
    if (o.daily) { coins += ECON.daily.coins; lines.push(['Daily puzzle', '+' + ECON.daily.coins]); }
    if (o.streak >= ECON.streak.bonusFrom) { coins = Math.round(coins * ECON.streak.bonusMult); lines.push([`${o.streak}-day streak`, '×' + ECON.streak.bonusMult]); }
    return { coins, lines, pct, speed, acc, assists: as, farmed };
  },
  finishScore(o) { // o.placed = points earned during play
    const L = LV[o.level]; if (o.relax || o.replay) return { score: 0, timeBonus: 0 };
    const parS = L.par * 60, timeBonus = parS > o.t ? Math.round((parS - o.t) * L.mult) : 0;
    let score = o.placed + timeBonus; if (o.perfect) score = Math.round(score * ECON.score.perfectMult);
    return { score, timeBonus };
  },
  xp(o) {
    const L = LV[o.level]; if (o.replay) return { xp: 0, lines: [] };
    const pm = ECON.perfectXpMult;
    let xp = Math.round(L.xp * (o.perfect ? pm : 1)); const lines = [o.perfect ? `${L.name} +${L.xp} ×${pm} perfect = +${xp}` : `${L.name} +${xp}`];
    if (o.firstOfDay) { xp += ECON.firstSolveXp; lines.push(`first of the day +${ECON.firstSolveXp}`); }
    if (o.daily) { xp += ECON.daily.xp; lines.push(`daily +${ECON.daily.xp}`); }
    return { xp, lines };
  },
  leagueReward: (rank, n, tier = 0) => { const G = ECON.league; return Math.round((rank <= G.baseRanks[0] ? G.base[0] : rank <= G.baseRanks[1] ? G.base[1] : rank <= n - G.demote ? G.base[2] : 0) * TIERS[tier].mult); },
  tierMove(rank, n, tier, shielded) { // returns { to, outcome }
    const top = TIERS.length - 1;
    if (rank <= ECON.league.promote) return tier < top ? { to: tier + 1, outcome: 'up' } : { to: tier, outcome: 'top' };
    if (rank > n - ECON.league.demote) return shielded ? { to: tier, outcome: 'shield' } : tier > 0 ? { to: tier - 1, outcome: 'down' } : { to: tier, outcome: 'bottom' };
    return { to: tier, outcome: 'stay' };
  },
  hintPrice: (level, step, paidHints) => { const H = ECON.hints; let p = step === 2 ? H.technique : H.answer; if (level <= H.easyMaxLevel) p *= H.easyMult; if (paidHints >= H.surgeAfter) p *= H.surgeMult; return Math.round(p); },
  isPerfect: g => g.mistakes === 0 && !g.hintsL2 && !g.hintsL3 && !g.restarted && !g.relax
};
