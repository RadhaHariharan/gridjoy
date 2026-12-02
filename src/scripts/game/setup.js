/* Starting, resuming and saving a puzzle. */
let G = null;
// Sudoku variants share this screen, the levels and the rewards. Stats are kept per variant.
const variantName = v => v === 'killer' ? 'Killer' : '';
const levelLabel = (lvl, v) => (v ? variantName(v) + ' · ' : '') + LV[lvl].name;
const levelTech = (lvl, v) => v === 'killer' ? Killer.SPEC[lvl].desc : LV[lvl].tech;
const statKey = (lvl, v) => (v ? v + '-' : '') + LV[lvl].id;
function newGame(levelIdx, opts = {}) {
  const daily = !!opts.daily;
  const seed = opts.seed ?? (daily ? Engine.hashStr('gridjoy-daily-' + opts.dayKey) : (Math.random() * 2 ** 31) | 0);
  const lvl = daily ? dailyLevel(opts.dayKey || dayKey()) : levelIdx;
  // opts.puzzle: a fresh puzzle from game/puzzle-pool.js (the normal path); otherwise Academy's bank puzzle, or a seeded bank puzzle (tests, Dev mode)
  const p = opts.puzzle || (opts.variant === 'killer' ? Killer.generate(lvl, seed, { fixed: true }) : opts.bank ? Engine.fromBank(opts.bank.level, opts.bank.idx, seed) : Engine.generate(lvl, seed));
  G = {
    level: lvl, seed, daily, dayKey: opts.dayKey || null, practice: !!opts.practice, duelId: opts.duelId || null, academy: opts.academy || null, bankIdx: p.bankIdx ?? null,
    variant: opts.variant || null, cages: p.cages || null, cageOf: p.cageOf || null,
    puzzle: p.puzzle, solution: p.solution, values: p.puzzle.slice(), notes: new Array(81).fill(0),
    given: p.puzzle.map(v => !!v), mistakes: 0, hintsL1: 0, hintsL2: 0, hintsL3: 0, paidHints: 0, time: 0, started: false,
    paused: false, sel: -1, undo: [], redo: [], score: 0, combo: 0, lastCorrect: 0, errors: [], notesMode: false, lock: 0,
    autoNotesUsed: false, relax: false, secondChance: false, finished: false, scored: [], doneUnits: [], doneNums: [], hintCells: [], moves: 0
  };
  if (S.settings.autoNotes) { fillAllNotes(); G.autoNotesUsed = true; }
  S.lastDiff = daily || opts.academy ? S.lastDiff : lvl;
  saveGame(); openGame();
}
function startGameFlow(levelIdx, opts = {}) {
  const inProgress = S.game && !S.game.finished && S.game.moves > 0;
  const same = S.game && opts.daily && S.game.daily && S.game.dayKey === opts.dayKey;
  if (same) { resumeGame(); return; }
  if (inProgress && S.settings.confirmRestart) {
    confirmSheet({ title: 'Start a new game?', body: `Your ${LV[S.game.level].name}${S.game.daily ? ' daily' : ''} game at ${fmt(S.game.time)} is saved for 7 days under Continue. Starting a new one replaces it.`, ok: 'Start new game', onOk: () => beginGame(levelIdx, opts) });
  } else beginGame(levelIdx, opts);
}
function resumeGame() { if (!S.game) return; G = S.game; G.paused = false; openGame(); }
function saveGame() { if (!G) return; G.savedAt = Date.now(); S.game = G.finished ? null : G; save(); }
function openGame() {
  G.hintView = null; G.hint = null; if (!G.finished) G.started = true;
  $('.g-main').classList.remove('hinting'); $('#hint-panel').innerHTML = ''; $('#side-hint').innerHTML = ''; $('#side-hint').style.display = '';
  showScreen('game'); buildBoard(); buildControls(); renderGame(); layoutGame();
  $('#board').classList.toggle('paused', !!G.paused);
}
function fillAllNotes() {
  for (let i = 0; i < 81; i++) if (!G.values[i]) { let m = Engine.candidates(G.values, i); G.notes[i] = m; }
}
