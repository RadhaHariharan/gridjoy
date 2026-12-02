/* Coin Drop Merge (mini-game 5), on the mini-game kit: tap a column to drop the next coin; equal coins that touch merge
   and double (engine/coin.js). Levels: make the target coin (ECON.coin.levels). Endless: no target, ends when the jar is full.
   The PRD hook "Remove the top coin" takes the top coin off the tallest column, in play or when the jar is full. */
const COIN_COLORS = ['#8D6E63', '#2F5BEA', '#18804A', '#B45A00', '#6A3FD1', '#C0392B', '#0E7C70', '#8E3B8E', '#A67C00', '#1F6E8C', '#D4A017', '#111827'];
const coinColor = v => COIN_COLORS[Math.min(COIN_COLORS.length - 1, Math.round(Math.log2(v)))];
const coinHtml = (k, cls = '') => `<span class="cn-coin ${cls}" style="--cc:${coinColor(k.v)}">${nf(k.v)}</span>`;
let coinLast = [];
mkRegister('coin', {
  short: 'Coin Drop', unit: 'game',
  intro: 'Drop coins into the jar. Equal coins that touch merge into one worth double.',
  art: () => `<div class="cn-art">${[[2, 4], [8, 2, 16], [32, 8], [4, 64, 2]].map(col => `<div>${col.map(v => coinHtml({ v })).join('')}</div>`).join('')}</div>`,
  how: () => [
    ['coin', 'Drop a coin', 'Tap a column to drop the next coin on top. You can see the coin after it too.'],
    ['plus', 'Equal coins merge', 'Coins that touch and have the same value merge into one worth double. Merges can chain as coins fall.'],
    ['target', 'Make the target', `Each level asks for one coin: from ${ECON.coin.levels[0]} up to ${nf(ECON.coin.levels[ECON.coin.levels.length - 1])}. When every column is full, the game ends: remove the top coin for an ad or ${ECON.miniGames.boostCoins} coins.`]],
  chip: k => nf(ECON.coin.levels[k]),
  levelSub: k => `Make a ${nf(ECON.coin.levels[k])} coin`,
  endlessSub: 'No target: make the biggest score',
  endsWhen: 'the jar is full',
  stats: M => [[M.best ? nf(M.best) : '–', 'Biggest coin'], [M.cleared, 'Levels won'], [nf(M.endlessBest), 'Endless best'], [M.games, 'Games']],
  rules: () => [['Equal coins touch', 'they merge and double'], ['Score', 'the value of every merge'], ['Game over', 'every column is full']],
  hookName: 'Remove the top coin', hookBtn: 'Remove top', hookSub: 'Takes the top coin off the tallest column.', hookOnLoss: true,
  rescueText: 'Remove the top coin to keep going?', rescueToast: 'Top coin removed',
  hookReady: m => m.st.jar.some(c => c.length), hookNotReady: 'The jar is empty',
  make: (level, seed) => Coin.start(ECON.coin, seed),
  tutorial: () => { const st = Coin.start(ECON.coin, 1); st.jar[2] = [{ id: 900, v: 2 }]; st.next = 2; st.after = 1; return st; },
  coach: 'Tap the middle column to drop the 2 onto the other 2. Equal coins merge.',
  board: m => `<div class="cn-next" aria-label="Next coin ${m.st.next}, then ${m.st.after}"><span>Next</span><b id="cn-next"></b><span class="cn-after-l">then</span><b id="cn-after"></b></div>
    <div class="cn-jar" id="cn-jar" style="--cols:${m.st.cols};--rows:${m.st.rows}">${m.st.jar.map((_, c) => `<button class="cn-col" data-act="coin-col" data-c="${c}"></button>`).join('')}</div>`,
  paint: m => {
    $$('#cn-jar .cn-col').forEach(b => { const c = +b.dataset.c, col = m.st.jar[c]; b.innerHTML = col.map(k => coinHtml(k, coinLast.includes(k.id) ? 'merged' : '')).join(''); b.classList.toggle('full', col.length >= m.st.rows); b.setAttribute('aria-label', `Column ${c + 1}: ${col.length ? col.map(k => k.v).join(', ') : 'empty'}${col.length >= m.st.rows ? ', full' : ''}`); });
    const n = $('#cn-next'), a = $('#cn-after'); if (n) n.innerHTML = coinHtml({ v: m.st.next }); if (a) a.innerHTML = coinHtml({ v: m.st.after }, 'small');
  },
  hud: m => [mkScoreTile(), ['Biggest', nf(m.st.top || 0)], m.level === MK_ENDLESS ? mkBestTile() : ['Target', nf(ECON.coin.levels[m.level] || 0)]],
  help: () => 'Tap a column to drop the coin.',
  check: m => { if (m.tutorial) return m.st.merges ? 'win' : null;
    if (m.level !== MK_ENDLESS && m.st.top >= ECON.coin.levels[m.level]) return 'win';
    return Coin.full(m.st) ? 'lose' : null; },
  points: () => 0, // the score comes from merges as you play
  hook: m => { m.st = Coin.removeTop(m.st); },
  rescue: m => { m.st = Coin.removeTop(m.st); },
  onWin: (m, M) => { M.best = Math.max(M.best, m.st.top); },
  onOver: (m, M) => { M.best = Math.max(M.best, m.st.top); },
  lostTitle: () => 'The jar is full',
  lostText: m => `Score ${nf(m.score)}, biggest coin ${nf(m.st.top)}.`,
  overTitle: () => 'The jar is full',
  overText: m => `biggest coin ${nf(m.st.top)}`,
  winText: m => `You made a ${nf(ECON.coin.levels[m.level])} coin · score ${nf(m.score)}`,
  resultStats: m => [['Biggest coin', nf(m.st.top), 'this game'], ['Coins removed', m.hooks, 'used'], [m.level === MK_ENDLESS ? 'Endless best' : 'Best score', nf(m.level === MK_ENDLESS ? S.coin.endlessBest : S.coin.bestScore), 'all games']],
  solve: m => { m.st.jar[0] = [{ id: 9999, v: ECON.coin.levels[Math.max(0, m.level)] || 1024 }]; m.st.top = Math.max(m.st.top, m.st.jar[0][0].v); mkMoved(); },
  lose: m => { m.st.jar = m.st.jar.map((_, c) => [...Array(m.st.rows)].map((__, r) => ({ id: 5000 + c * 10 + r, v: (c + r) % 2 ? 8 : 16 }))); mkMoved(); }
});
ACTIONS['coin-col'] = t => {
  if (!MK || MK.id !== 'coin' || MK.over || MK.busy) return;
  const res = Coin.drop(ECON.coin, MK.st, +t.dataset.c);
  if (!res) { haptic('bad'); toast('That column is full'); return; }
  MK.st = res.state; MK.score = MK.tutorial ? 0 : MK.st.score; coinLast = res.merges.map(x => x.id);
  haptic(); sound(res.merges.length ? 'ok' : 'tap');
  if (res.merges.length > 1) toast(`Chain ×${res.merges.length} · +${nf(res.gained)}`);
  mkSay(res.merges.length ? `Merged into ${res.merges[res.merges.length - 1].v}, plus ${res.gained} points` : 'Coin dropped');
  mkMoved();
};
