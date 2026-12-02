/* Technique Academy: a lesson per technique (rule, how to spot it, a worked example) and practice puzzles that earn its badge. */
/* Lessons are sheets. Practice puzzles come from PUZZLE_BANK (Engine.practiceSet) and always need the technique.
   Progress lives in S.academy[id].done (bank keys "level:index"); finishing ECON.academy.practice of them masters it. */
let lesson = { id: null, step: 0 };
// techniques with Academy practice sets and badges (Killer techniques have lessons; you practise them in Killer Sudoku)
const practiceable = t => t.hint && !t.variant;
const practiceTotal = () => ECON.academy.practice;
const practiceKey = p => `${p.level}:${p.idx}`;
function academyProgress(t) {
  const set = practiceable(t) ? Engine.practiceSet(t.name, practiceTotal()) : [];
  const done = ((S.academy[t.id] || {}).done || []).filter(k => set.some(p => practiceKey(p) === k));
  return { set, done: done.length, total: set.length, available: set.length > 0, mastered: set.length > 0 && done.length >= set.length };
}
const masteredTechs = () => TECHS.filter(t => practiceable(t) && academyProgress(t).mastered);

/* a small read-only board; `v` = { area, proof, target, place, digit } */
function miniBoard(g, v = {}) {
  const A = new Set(v.area || []), P = new Set(v.proof || []), K = v.cages;
  return `<div class="mb" role="img" aria-label="${v.label || 'Example board'}">${g.map((d, i) => {
    const r = Engine.ROW(i), c = Engine.COL(i), cls = ['mb-c'];
    if (A.has(i)) cls.push('area'); if (P.has(i)) cls.push('proof'); if (i === v.target) cls.push('target'); if (i === v.place) cls.push('placed');
    if (c % 3 === 2 && c < 8) cls.push('br'); if (r % 3 === 2 && r < 8) cls.push('bb');
    let inner = d || '';
    if (i === v.place) inner = v.digit;
    else if (!d && (P.has(i) || i === v.target)) inner = `<span class="mb-n">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<em>${Engine.candidates(g, i) & (1 << k) ? k : ''}</em>`).join('')}</span>`;
    if (K) { // Killer: dotted cage outline and the sum in the cage's first cell
      const k = K.cageOf[i], same = j => j >= 0 && j < 81 && K.cageOf[j] === k;
      const sides = [!(Engine.ROW(i) > 0 && same(i - 9)) && 't', !(c < 8 && same(i + 1)) && 'r', !(Engine.ROW(i) < 8 && same(i + 9)) && 'b', !(c > 0 && same(i - 1)) && 'l'].filter(Boolean);
      inner += `<span class="cg ${sides.map(x => 'cg-' + x).join(' ')}"></span>${K.cages[k].cells[0] === i ? `<em class="cg-sum">${K.cages[k].sum}</em>` : ''}`;
    }
    return `<i class="${cls.join(' ')}">${inner}</i>`;
  }).join('')}</div>`;
}

const lvlStyle = lvl => `--lvl:${DIFF_COLORS[lvl]}`;
/* progress ring: `pct` 0–1 */
const acRing = (pct, size, stroke = 4) => { const r = size / 2 - stroke, C = 2 * Math.PI * r; return `<svg class="ac-ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--surface-3)" stroke-width="${stroke}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--lvl, var(--success))" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${(C * pct).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`; };
/* the technique to suggest next: one already started, else the easiest one not mastered */
function academyNext() {
  const av = TECHS.filter(practiceable).map(t => ({ t, p: academyProgress(t) })).filter(x => !x.p.mastered);
  return (av.find(x => x.p.done > 0) || av.sort((a, b) => a.t.lvl - b.t.lvl)[0] || {}).t || null;
}
function academyNextCard(t) {
  if (!t) return '';
  const p = academyProgress(t);
  return `<button class="ac-next" data-act="lesson" data-id="${t.id}" style="${lvlStyle(t.lvl)}"><span class="ac-tile">${ic('book', 'sm')}</span><span class="ac-next-txt"><span class="ac-eyebrow">${p.done ? 'Continue' : 'Up next'}</span><b>${t.name}</b><span>${p.done} of ${p.total} practice puzzles · ${LV[t.lvl].name}</span></span>${ic('chev', 'sm')}</button>`;
}

let academyFilter = 'all';
function academyRow(t) {
  const p = academyProgress(t);
  const end = p.mastered ? `<span class="ac-pill done">${ic('check', 'xs')}Mastered</span>`
    : p.available ? `<span class="ac-count" aria-label="${p.done} of ${p.total} practice puzzles">${acRing(p.done / p.total, 30, 3)}<b>${p.done}</b></span>`
    : '<span class="ac-pill">Lesson</span>';
  return `<button class="ac-row" data-act="lesson" data-id="${t.id}" style="${lvlStyle(t.lvl)}"><span class="ac-tile ${p.mastered ? 'done' : ''}">${ic(p.mastered ? 'check' : 'book', 'sm')}</span><span class="ac-row-txt"><b>${t.name}</b><span>${t.tip}</span></span>${end}</button>`;
}
function academyList() {
  const keep = t => academyFilter === 'all' || (academyFilter === 'done' ? academyProgress(t).mastered : !academyProgress(t).mastered);
  const groups = LV.map((L, lv) => ({ L, lv, all: TECHS.filter(t => t.lvl === lv) })).filter(g => g.all.length);
  const html = groups.map(({ L, lv, all }) => {
    const list = all.filter(keep); if (!list.length) return '';
    const withPractice = all.filter(t => t.hint), m = withPractice.filter(t => academyProgress(t).mastered).length;
    return `<section class="ac-group" style="${lvlStyle(lv)}"><div class="ac-sec"><i></i>${L.name}<span>${withPractice.length ? `${m} of ${withPractice.length} mastered` : 'Lessons only'}</span></div>${list.map(academyRow).join('')}</section>`;
  }).join('');
  return html || `<div class="ac-empty">${ic(academyFilter === 'done' ? 'star' : 'check')}<b>${academyFilter === 'done' ? 'No badges yet' : 'Everything mastered'}</b><span>${academyFilter === 'done' ? `Finish the ${practiceTotal()} practice puzzles of a technique to earn its badge.` : 'You have every badge the Academy offers today.'}</span></div>`;
}
function openAcademy() {
  const av = TECHS.filter(practiceable), m = masteredTechs().length;
  openSheet(`${sheetHead('Technique Academy', 'Learn it, practise it, earn the badge.')}
    <section class="ac-hero" style="--lvl:var(--success)">
      <div class="ac-hero-ring">${acRing(av.length ? m / av.length : 0, 76, 7)}<div><b>${m}</b><span>of ${av.length}</span></div></div>
      <div class="ac-hero-txt"><span class="ac-eyebrow">Your progress</span><b>${m ? `${m} technique${m > 1 ? 's' : ''} mastered` : 'Start with the basics'}</b><span>${TECHS.length} lessons, ${av.length} with practice puzzles. Each badge takes ${practiceTotal()} solves.</span></div>
    </section>
    ${academyNextCard(academyNext())}
    <div class="seg ac-seg" role="radiogroup" aria-label="Show">${[['all', 'All'], ['learn', 'To learn'], ['done', 'Mastered']].map(([k, n]) => `<button role="radio" aria-checked="${academyFilter === k}" aria-pressed="${academyFilter === k}" data-act="academy-filter" data-f="${k}">${n}</button>`).join('')}</div>
    <div id="ac-list">${academyList()}</div>
    <p class="ac-foot">Practice puzzles earn no coins, XP or League points. "Lesson" techniques get practice puzzles once hints can explain them.</p>`);
}

/* ---- lesson ---- */
const killerExamples = {};
function killerExampleFor(name) {
  if (name in killerExamples) return killerExamples[name];
  let found = null;
  for (let k = 0; k < 6 && !found; k++) {
    const K = Killer.generate(name === 'Rule of 45' ? 2 : 1, Engine.hashStr(`academy-killer-${name}-${k}`), { fixed: true }), g = K.puzzle.slice();
    for (let guard = 0; guard < 81 && !found && g.some(v => !v); guard++) { const H = Killer.explain(g, K.solution, null, K); if (H.tech === name) found = { g: g.slice(), H, cages: K }; else g[H.i] = H.d; }
  }
  return (killerExamples[name] = found);
}
const STEP_NAMES = ['Where to look', 'The technique', 'The answer'], STEP_SHORT = ['Look', 'Technique', 'Answer'];
function lessonExample(t) {
  const ex = t.variant === 'killer' ? killerExampleFor(t.name) : Engine.exampleFor(t.name);
  if (!ex) return `<section class="ac-card ac-noex">${ic('book', 'sm')}<span>A worked example arrives with this technique's practice puzzles. Use the rule above and the "how to spot it" tip for now.</span></section>`;
  const { g, H } = ex, s = lesson.step, p = academyProgress(t);
  const views = [{ area: H.nudgeArea }, { area: H.area, proof: H.proof, target: H.i }, { area: H.area, proof: H.proof, place: H.i, digit: H.d }];
  const legend = [[['area', 'Look here']], [['area', 'Area'], ['proof', 'Why'], ['target', 'Cell to solve']], [['area', 'Area'], ['proof', 'Why'], ['placed', 'Answer']]][s];
  const text = [`<p>${H.nudge}</p>`, `<p>${H.technique}</p>`, `<ol>${H.steps.map(x => `<li>${x}</li>`).join('')}</ol>`][s];
  return `<section class="ac-card">
    <div class="ac-card-head stack"><b>Worked example</b><span>A real position from a graded ${t.variant === 'killer' ? 'Killer ' : ''}puzzle</span></div>
    <div class="ac-steps" role="tablist" aria-label="Example steps">${STEP_NAMES.map((n, k) => `<button role="tab" aria-selected="${k === s}" aria-label="Step ${k + 1}: ${n}" class="${k < s ? 'past' : ''}" data-act="lesson-goto" data-s="${k}"><em>${k < s ? ic('check', 'xs') : k + 1}</em>${STEP_SHORT[k]}</button>`).join('')}</div>
    ${miniBoard(g, { ...views[s], cages: ex.cages, label: `Example board, step ${s + 1}: ${STEP_NAMES[s]}` })}
    <div class="ac-legend" aria-hidden="true">${legend.map(([c, n]) => `<span><i class="sw ${c}"></i>${n}</span>`).join('')}</div>
    <div class="ac-ex-text" aria-live="polite">${text}</div>
    <div class="ac-nav"><button class="btn ghost" data-act="lesson-step" data-d="-1" ${s === 0 ? 'disabled' : ''}>Back</button>${s < 2 ? `<button class="btn primary" data-act="lesson-step" data-d="1">Next: ${STEP_NAMES[s + 1]}</button>` : t.variant === 'killer' ? `<button class="btn primary" data-act="killer-play">Play Killer Sudoku</button>` : p.available ? `<button class="btn primary" data-act="practice" data-id="${t.id}">Try it yourself</button>` : `<button class="btn second" data-act="lesson-goto" data-s="0">Start over</button>`}</div>
  </section>`;
}
function lessonPractice(t) {
  const p = academyProgress(t);
  if (t.variant === 'killer') return `<section class="ac-card ac-later"><span class="ac-later-ic">${ic('grid', 'sm')}</span><div><b>Practise it in Killer Sudoku</b><span>Every Killer puzzle uses cage logic, and hints point out ${t.name} when it's the next step. Find Killer Sudoku in the Games tab.</span><button class="btn second sm" style="margin-top:10px" data-act="killer-play">Play Killer Sudoku</button></div></section>`;
  if (!p.available) return `<section class="ac-card ac-later"><span class="ac-later-ic">${ic('lock', 'sm')}</span><div><b>Practice puzzles later</b><span>Hints can't explain ${t.name} yet, so there are no practice puzzles for it. The lesson is here so you can learn it now.</span></div></section>`;
  const track = `<ol class="ac-track" aria-label="${p.done} of ${p.total} practice puzzles solved">${[...Array(p.total)].map((_, k) => `<li class="${k < p.done ? 'on' : k === p.done ? 'cur' : ''}">${k < p.done ? ic('check', 'xs') : k + 1}</li>`).join('')}</ol>`;
  if (p.mastered) return `<section class="ac-card ac-prac mastered"><div class="ac-medal">${ic('check')}</div><b>Badge earned</b><span>You solved all ${p.total} ${t.name} practice puzzles.</span>${track}<button class="btn ghost block" data-act="practice" data-id="${t.id}">Practise again</button></section>`;
  return `<section class="ac-card ac-prac"><div class="ac-card-head"><b>Practice set</b><span class="num">${p.done} of ${p.total}</span></div>${track}
    <p>Every puzzle here needs ${t.name} at least once. Hints explain it if you get stuck. Solve all ${p.total} to earn the badge.</p>
    <button class="btn primary block" data-act="practice" data-id="${t.id}">${p.done ? 'Continue' : 'Start'} · puzzle ${p.done + 1} of ${p.total}</button></section>`;
}
function renderLesson() {
  const t = TECHS.find(x => x.id === lesson.id); if (!t) return;
  const p = academyProgress(t), L = LV[t.lvl];
  const more = TECHS.filter(x => x.lvl === t.lvl && x.id !== t.id);
  openSheet(`${sheetHead(t.name, `${L.name} · ${t.launch ? 'core technique' : 'advanced technique'}`, { back: 'academy-open', backLabel: 'All lessons' })}
    <div class="ac-lesson" style="${lvlStyle(t.lvl)}">
      <div class="ac-tags"><span class="ac-pill lvl">${L.name}</span>${t.hint ? `<span class="ac-pill">${ic('bulb', 'xs')}Hints explain it</span>` : ''}${p.mastered ? `<span class="ac-pill done">${ic('check', 'xs')}Mastered</span>` : ''}</div>
      <section class="ac-rule"><span class="ac-eyebrow">The rule</span><p>${t.tip}</p></section>
      <section class="ac-spot"><span class="ac-spot-ic">${ic('target', 'sm')}</span><div><span class="ac-eyebrow">How to spot it</span><p>${t.spot}</p></div></section>
      <div id="ls-ex">${lessonExample(t)}</div>
      ${lessonPractice(t)}
      ${more.length ? `<section class="ac-related"><span class="ac-eyebrow">More at ${L.name}</span><div>${more.map(x => `<button class="ac-chip" data-act="lesson" data-id="${x.id}">${academyProgress(x).mastered ? ic('check', 'xs') : ''}${x.name}</button>`).join('')}</div></section>` : ''}
    </div>`);
}
function openLesson(id) { lesson = { id, step: 0 }; renderLesson(); }
function setLessonStep(s) { lesson.step = Math.max(0, Math.min(2, s)); $('#ls-ex').innerHTML = lessonExample(TECHS.find(x => x.id === lesson.id)); }

function startPractice(id) {
  const t = TECHS.find(x => x.id === id), p = academyProgress(t);
  const done = (S.academy[id] || {}).done || [];
  const pick = p.set.find(q => !done.includes(practiceKey(q))) || p.set[0];
  closeSheet(true);
  startGameFlow(pick.level, { practice: true, academy: id, bank: pick, seed: Engine.hashStr(`academy-${id}-${practiceKey(pick)}`) });
}
/* called by finishGame for an Academy practice puzzle; returns what the win sheet shows */
function academyRecord(id, key) {
  const t = TECHS.find(x => x.id === id); if (!t) return null;
  const before = academyProgress(t).mastered;
  const a = S.academy[id] || (S.academy[id] = { done: [] });
  if (!a.done.includes(key)) a.done.push(key);
  const p = academyProgress(t);
  return { id, name: t.name, done: p.done, total: p.total, mastered: p.mastered, justMastered: p.mastered && !before };
}

ACTIONS['academy'] = () => { const t = G && G.hint && TECHS.find(x => x.name === G.hint.H.tech); if (t) openLesson(t.id); else openAcademy(); };
ACTIONS['academy-open'] = () => openAcademy();
ACTIONS['lesson'] = t => openLesson(t.dataset.id);
ACTIONS['lesson-step'] = t => setLessonStep(lesson.step + +t.dataset.d);
ACTIONS['lesson-goto'] = t => setLessonStep(+t.dataset.s);
ACTIONS['academy-filter'] = t => { academyFilter = t.dataset.f; $$('.ac-seg button').forEach(b => { const on = b.dataset.f === academyFilter; b.setAttribute('aria-checked', on); b.setAttribute('aria-pressed', on); }); $('#ac-list').innerHTML = academyList(); };
ACTIONS['practice'] = t => startPractice(t.dataset.id);
