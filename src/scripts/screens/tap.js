/* Tap in Order (mini-game 9), on the mini-game kit: tap 1…n² on a shuffled grid. Levels: finish within the par time.
   Endless: back-to-back 5×5 rounds; each must finish within ECON.tap.endless.limit seconds and scores Rules.tapRoundPoints.
   A wrong tap adds ECON.tap.penalty seconds. The PRD hook "Double coins": an ad after a win doubles the coins it paid. */
const tapSec = () => MK.ms / 1000;
mkRegister('tap', {
  short: 'Tap', unit: 'round', double: true, timed: true,
  intro: 'Tap the numbers in order, 1, 2, 3… as fast as you can.',
  art: () => `<div class="tap-art">${[7, 2, 9, 4, 1, 6, 3, 8, 5].map(v => `<i class="${v < 4 ? 'on' : ''}">${v}</i>`).join('')}</div>`,
  how: () => { const T = ECON.tap; return [
    ['target', 'Tap in order', 'The numbers are shuffled. Tap 1, then 2, then 3, up to the last one. Found numbers fade out.'],
    ['clock', 'Beat the par time', `Finish within the level's par time to clear it. A wrong tap adds ${T.penalty} second.`],
    ['coin', 'Endless and double coins', `After all levels, Endless plays 5×5 rounds back to back, each within ${T.endless.limit} seconds. After a win, watch an ad to double your coins.`]]; },
  chip: k => `${ECON.tap.levels[k][0]}×${ECON.tap.levels[k][0]}`,
  levelSub: k => { const [n, par] = ECON.tap.levels[k]; return `1–${n * n} within ${par} s`; },
  endlessSub: '5×5 rounds back to back',
  endsWhen: `a round takes over ${ECON.tap.endless.limit} s`,
  stats: M => [[M.best ? `${(M.best / 1000).toFixed(1)} s` : '–', 'Fastest 5×5'], [M.cleared, 'Levels won'], [nf(M.endlessBest), 'Endless best'], [M.games, 'Games']],
  rules: () => { const T = ECON.tap, E = T.endless; return [['Wrong tap', `+${T.penalty} s`], ['Clear a level', 'finish within its par time'], ['Endless round', `${E.round} − ${E.perSecond} a second (at least ${E.min})`], ['Endless ends', `when a round takes over ${E.limit} s`]]; },
  hookName: 'Double coins',
  make: (level, seed) => { const [n, par] = level === MK_ENDLESS ? [ECON.tap.endless.size, ECON.tap.endless.limit] : ECON.tap.levels[level]; return { n, par, order: Tap.layout(n, seed), next: 1 }; },
  tutorial: () => ({ n: 3, par: 600, order: [4, 9, 2, 7, 1, 5, 3, 8, 6], next: 1 }),
  coach: 'Tap 1, then 2, then 3… up to 9. No clock pressure on this one.',
  board: () => `<div class="tap-board" id="tap-board" style="--n:${MK.st.n}">${MK.st.order.map(v => `<button class="tap-c" data-act="tap-cell" data-v="${v}" aria-label="${v}">${v}</button>`).join('')}</div>`,
  paint: m => { $$('#tap-board .tap-c').forEach(b => { const done = +b.dataset.v < m.st.next; b.classList.toggle('done', done); b.disabled = done; }); },
  hud: m => { const t = ['Time', `${tapSec().toFixed(1)} s`, 'tap-time'];
    return m.level === MK_ENDLESS ? [mkScoreTile(), t, mkBestTile()] : [t, ['Par', `${m.st.par} s`], ['Next', m.st.next > m.st.n * m.st.n ? '✓' : m.st.next, 'tap-next']]; },
  help: m => m.st.next > m.st.n * m.st.n ? 'Done' : `Find ${m.st.next}. A wrong tap adds ${ECON.tap.penalty} s.`,
  tick: m => { const t = $('#tap-time'); if (t) { t.textContent = `${tapSec().toFixed(1)} s`; t.classList.toggle('over', !m.tutorial && tapSec() > m.st.par); } if (!m.tutorial && m.level === MK_ENDLESS && tapSec() > m.st.par) mkMoved(); },
  check: m => { if (m.tutorial) return m.st.next > 9 ? 'win' : null;
    if (m.level === MK_ENDLESS && tapSec() > m.st.par) return 'lose';
    return m.st.next > m.st.n * m.st.n ? (tapSec() <= m.st.par ? 'win' : 'lose') : null; },
  points: m => { const ms = Math.round(m.ms); if (m.st.n === 5 && (!S.tap.best || ms < S.tap.best)) S.tap.best = ms; m.last = ms; return Rules.tapRoundPoints(ms / 1000); },
  lostTitle: m => m.level === MK_ENDLESS ? 'Over the time limit' : 'Too slow',
  lostText: m => m.level === MK_ENDLESS ? `That round passed ${m.st.par} seconds. Your score so far counts.` : `${tapSec().toFixed(1)} s. The par time is ${m.st.par} s.`,
  overTitle: () => 'Too slow',
  overText: m => `${tapSec().toFixed(1)} s, par ${m.st.par} s`,
  winText: m => `${((m.last || m.ms) / 1000).toFixed(1)} s · par ${m.st.par} s`,
  resultStats: m => m.level === MK_ENDLESS ? [['Rounds', m.puzzles, 'finished'], ['Wrong taps', m.mistakes, 'this game'], ['Endless best', nf(S.tap.endlessBest), 'all games']]
    : [['Time', `${tapSec().toFixed(1)} s`, 'this game'], ['Par', `${m.st.par} s`, 'to clear'], ['Wrong taps', m.mistakes, `+${m.mistakes * ECON.tap.penalty} s`]],
  solve: m => { m.st.next = m.st.n * m.st.n + 1; m.ms = Math.min(m.ms, (m.st.par - 1) * 1000); mkMoved(); },
  lose: m => { m.ms = (m.st.par + 1) * 1000; if (m.level === MK_ENDLESS) mkMoved(); else { m.st.next = m.st.n * m.st.n + 1; mkMoved(); } }
});
ACTIONS['tap-cell'] = t => {
  if (!MK || MK.id !== 'tap' || MK.over || MK.busy) return;
  const v = +t.dataset.v, st = MK.st;
  if (v === st.next) { st.next++; haptic(); sound('tap'); mkMoved(); return; }
  if (v < st.next) return;
  if (!MK.tutorial) MK.ms += ECON.tap.penalty * 1000;
  t.classList.remove('no'); void t.offsetWidth; t.classList.add('no');
  mkSay(`That's ${v}. Find ${st.next}.`); mkMistake();
};
