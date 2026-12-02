/* Fresh puzzles: a background worker makes graded puzzles, keeps one ready per difficulty, and the loader covers any wait. */
/* Every new game gets a brand-new graded puzzle (Engine.generateGraded), made off the main thread so the app never freezes.
   - S.pool[level] holds ready puzzles (POOL.perLevel each). New game takes one instantly, then the worker makes the next.
   - If none is ready (mostly the very first time), the puzzle screen shows the loader until the worker finishes.
   - Daily and duel puzzles are made on demand from their seed, so everyone gets the same puzzle; the loader covers that too.
   - Academy practice uses PUZZLE_BANK (puzzles that need one specific technique), so it never waits. */
const POOL = { perLevel: 1, minLoaderMs: 900 };
let poolWorker = null, fgWorker = null, poolBusy = false, poolJobs = {}, poolNextId = 1;

function makeWorker() {
  try {
    const src = `const Engine = (${makeEngine.toString()})(); const Killer = (${makeKiller.toString()})(Engine);
      onmessage = e => { const { id, level, seed, variant } = e.data;
        if (variant === 'killer') { const k = Killer.generate(level, seed); postMessage({ id, level, seed, variant, puzzle: k.puzzle, solution: k.solution, cages: k.cages, cageOf: k.cageOf, grade: k.grade }); return; }
        const want = Engine.LEVELS[level].grade;
        let s = seed, p = Engine.generateGraded(level, s);
        for (let k = 1; k < 6 && p.grade !== want; k++) { s = Engine.hashStr(seed + ':' + k); p = Engine.generateGraded(level, s); }
        postMessage({ id, level, seed, puzzle: p.puzzle, solution: p.solution, grade: p.grade }); };`;
    const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    w.onmessage = e => { const job = poolJobs[e.data.id]; delete poolJobs[e.data.id]; if (job) job(e.data); };
    return w;
  } catch (e) { return null; } // e.g. a browser without workers: fall back to the main thread below
}
// Ask a worker for one puzzle. `fg` uses a separate worker so a player's request never waits behind background work.
function workerPuzzle(level, seed, fg, variant) {
  return new Promise(resolve => {
    let w = fg ? (fgWorker || (fgWorker = makeWorker())) : (poolWorker || (poolWorker = makeWorker()));
    if (!w) { setTimeout(() => { const p = variant === 'killer' ? Killer.generate(level, seed) : Engine.generateGraded(level, seed); resolve({ level, seed, variant, puzzle: p.puzzle, solution: p.solution, cages: p.cages, cageOf: p.cageOf, grade: p.grade }); }, 60); return; }
    const id = poolNextId++; poolJobs[id] = resolve; w.postMessage({ id, level, seed, variant });
  });
}
const randomSeed = () => (Math.random() * 2 ** 31) | 0;

/* Background top-up: one level at a time, easiest first, until each has POOL.perLevel ready. */
async function fillPool() {
  if (poolBusy) return; poolBusy = true;
  try {
    for (let guard = 0; guard < 24; guard++) {
      // classic first; Killer too once the player has started a Killer game (S.killerOn)
      const keys = [...LV.map((_, i) => String(i)), ...(S.killerOn ? LV.map((_, i) => 'k' + i) : [])];
      const key = keys.find(k => (S.pool[k] || []).length < POOL.perLevel);
      if (key == null) break;
      const killer = key[0] === 'k', lv = +key.replace('k', '');
      const p = await workerPuzzle(lv, randomSeed(), false, killer ? 'killer' : undefined);
      (S.pool[key] || (S.pool[key] = [])).push({ puzzle: p.puzzle, solution: p.solution, seed: p.seed, cages: p.cages, cageOf: p.cageOf });
      save(); if (typeof insOpen === 'function' && insOpen()) renderInspector(true);
    }
  } finally { poolBusy = false; }
}
function takePuzzle(level, variant) { const list = S.pool[(variant === 'killer' ? 'k' : '') + level] || []; const p = list.shift(); if (p) { save(); setTimeout(fillPool, 300); } return p || null; }

/* Start a game with a fresh puzzle: instant from the pool, otherwise the loader while one is made. */
let loaderToken = 0;
async function beginGame(levelIdx, opts = {}) {
  if (opts.bank) { newGame(levelIdx, opts); return; } // Academy practice: bank puzzle, instant
  if (opts.variant === 'killer' && !S.killerOn) { S.killerOn = true; save(); }
  const daily = !!opts.daily, lvl = daily ? dailyLevel(opts.dayKey || dayKey()) : levelIdx;
  const fixedSeed = daily ? Engine.hashStr('gridjoy-daily-' + opts.dayKey) : opts.seed; // daily and duels: same for everyone
  if (fixedSeed == null) { const ready = takePuzzle(lvl, opts.variant); if (ready) { newGame(lvl, { ...opts, puzzle: ready, seed: ready.seed }); return; } }
  if (daily && S.dailyPuzzle && S.dailyPuzzle.dayKey === opts.dayKey) { newGame(lvl, { ...opts, puzzle: S.dailyPuzzle, seed: fixedSeed }); return; }
  const token = ++loaderToken, t0 = Date.now();
  showPuzzleLoader(lvl, { daily, duel: !!opts.duelId, variant: opts.variant });
  const p = await workerPuzzle(lvl, fixedSeed ?? randomSeed(), true, opts.variant);
  await new Promise(r => setTimeout(r, Math.max(0, POOL.minLoaderMs - (Date.now() - t0)))); // let the animation land instead of flashing
  if (token !== loaderToken) return; // the player cancelled
  if (daily) S.dailyPuzzle = { dayKey: opts.dayKey, puzzle: p.puzzle, solution: p.solution };
  hidePuzzleLoader();
  newGame(lvl, { ...opts, puzzle: p, seed: p.seed });
  setTimeout(fillPool, 500);
}

/* ---- the loader: an animated mini board filling in, shown over the puzzle screen ---- */
const LOADER_LINES = ['Building a full grid', 'Taking numbers away', 'Checking it has exactly one answer', 'Grading the logic it needs', 'Polishing the last few cells'];
let loaderTimer = null;
function showPuzzleLoader(lvl, { daily, duel, variant } = {}) {
  hidePuzzleLoader(true);
  const L = LV[lvl], T = Engine.GRADES[L.grade];
  const cells = [5, 3, 8, 6, 1, 9, 2, 7, 4];
  const el = document.createElement('div');
  el.id = 'pz-loader'; el.className = 'pzl'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
  el.style.setProperty('--lvl', DIFF_COLORS[lvl]);
  el.innerHTML = `<button class="pzl-x" data-act="loader-cancel" aria-label="Cancel and go back">${ic('back', 'sm')}</button>
    <div class="pzl-core">
      <div class="pzl-board" aria-hidden="true">${cells.map((d, i) => `<i style="--k:${i}"><b>${d}</b></i>`).join('')}<span class="pzl-sweep"></span></div>
      <div class="pzl-eyebrow">${daily ? "Today's daily challenge" : duel ? 'Your duel puzzle' : 'New puzzle'}</div>
      <h2 class="pzl-title">Crafting ${/^[AEIOU]/.test(L.name) ? 'an' : 'a'} <span>${L.name}</span> ${variant === 'killer' ? 'Killer ' : ''}puzzle</h2>
      <p class="pzl-line" id="pzl-line">${LOADER_LINES[0]}</p>
      <div class="pzl-bar" aria-hidden="true"><i></i></div>
      <p class="pzl-note">${variant === 'killer' ? `${Killer.SPEC[lvl].desc}. Solved by logic alone, so every step can be explained by a hint.` : L.grade ? `It will need ${T.charAt(0).toLowerCase() + T.slice(1)}, so every step can be explained by a hint.` : 'Singles only: every step is a number with one place to go.'}${daily ? ' Everyone gets the same puzzle today.' : ''}</p>
    </div>`;
  $('#app').appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  let k = 0; loaderTimer = setInterval(() => { const ln = $('#pzl-line'); if (!ln) return; k = (k + 1) % LOADER_LINES.length; ln.classList.remove('in'); void ln.offsetWidth; ln.textContent = LOADER_LINES[k]; ln.classList.add('in'); }, 1100);
}
function hidePuzzleLoader(now) {
  clearInterval(loaderTimer); const el = $('#pz-loader'); if (!el) return;
  if (now) { el.remove(); return; }
  el.classList.remove('show'); el.classList.add('hide'); setTimeout(() => el.remove(), 260);
}
ACTIONS['loader-cancel'] = () => { loaderToken++; hidePuzzleLoader(); };
