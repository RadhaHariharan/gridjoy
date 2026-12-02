/* Technique Academy: a lesson per technique (rule, how to spot it, a worked example) and practice puzzles that earn its badge. */
/* Lessons are sheets. Practice puzzles come from PUZZLE_BANK (Engine.practiceSet) and always need the technique.
   Progress lives in S.academy[id].done (bank keys "level:index"); finishing ECON.academy.practice of them masters it. */
let lesson = { id: null, step: 0 };
const practiceTotal = () => ECON.academy.practice;
const practiceKey = p => `${p.level}:${p.idx}`;
function academyProgress(t) {
  const set = t.hint ? Engine.practiceSet(t.name, practiceTotal()) : [];
  const done = ((S.academy[t.id] || {}).done || []).filter(k => set.some(p => practiceKey(p) === k));
  return { set, done: done.length, total: set.length, available: set.length > 0, mastered: set.length > 0 && done.length >= set.length };
}
const masteredTechs = () => TECHS.filter(t => t.hint && academyProgress(t).mastered);

/* a small read-only board; `v` = { area, proof, target, place, digit } */
function miniBoard(g, v = {}) {
  const A = new Set(v.area || []), P = new Set(v.proof || []);
  return `<div class="mb" role="img" aria-label="${v.label || 'Example board'}">${g.map((d, i) => {
    const r = Engine.ROW(i), c = Engine.COL(i), cls = ['mb-c'];
    if (A.has(i)) cls.push('area'); if (P.has(i)) cls.push('proof'); if (i === v.target) cls.push('target'); if (i === v.place) cls.push('placed');
    if (c % 3 === 2 && c < 8) cls.push('br'); if (r % 3 === 2 && r < 8) cls.push('bb');
    let inner = d || '';
    if (i === v.place) inner = v.digit;
    else if (!d && (P.has(i) || i === v.target)) inner = `<span class="mb-n">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<em>${Engine.candidates(g, i) & (1 << k) ? k : ''}</em>`).join('')}</span>`;
    return `<i class="${cls.join(' ')}">${inner}</i>`;
  }).join('')}</div>`;
}

function academyRow(t) {
  const p = academyProgress(t);
  const right = p.mastered ? `<span class="chip ac-done">${ic('check', 'xs')}Mastered</span>` : p.available ? `<span class="chip num">${p.done}/${p.total}</span>` : '<span class="chip">Lesson</span>';
  return `<button class="li" data-act="lesson" data-id="${t.id}"><span class="ac-ic ${p.mastered ? 'on' : ''}">${ic(p.mastered ? 'check' : 'book', 'sm')}</span><div style="flex:1;min-width:0"><div class="t">${t.name}</div><div class="s">From ${LV[t.lvl].name}${p.available ? '' : ' · practice later'}</div></div>${right}</button>`;
}
function openAcademy() {
  const n = masteredTechs().length, avail = TECHS.filter(t => t.hint).length;
  openSheet(`${sheetHead('Technique Academy', `Learn a technique, then solve ${practiceTotal()} practice puzzles that need it to earn its badge. ${n} of ${avail} mastered.`)}
    ${LV.map((L, lv) => { const list = TECHS.filter(t => t.lvl === lv); return list.length ? `<div class="ac-sec">${L.name}</div><div class="list">${list.map(academyRow).join('')}</div>` : ''; }).join('')}
    <p class="muted" style="font-size:12.5px;margin:12px 2px 0">Practice puzzles earn no coins, XP or League points. Techniques marked "practice later" have a lesson now; their practice puzzles arrive when hints can explain them.</p>`);
}

function lessonExample(t) {
  const ex = Engine.exampleFor(t.name);
  if (!ex) return '';
  const { g, H } = ex, s = lesson.step;
  const views = [
    { area: H.nudgeArea },
    { area: H.area, proof: H.proof, target: H.i },
    { area: H.area, proof: H.proof, place: H.i, digit: H.d }
  ];
  const text = [`<p class="ac-p">${H.nudge}</p>`, `<p class="ac-p">${H.technique}</p>`, `<ol class="ac-why">${H.steps.map(x => `<li>${x}</li>`).join('')}</ol>`][s];
  const names = ['Where to look', 'The technique', 'The answer'];
  return `<div class="ac-ex">
    <div class="between" style="margin-bottom:8px"><b>Worked example</b><span class="muted num" style="font-size:12.5px">Step ${s + 1} of 3 · ${names[s]}</span></div>
    ${miniBoard(g, { ...views[s], label: `Example board, step ${s + 1}: ${names[s]}` })}
    <div class="ac-ex-text">${text}</div>
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn ghost" style="flex:1" data-act="lesson-step" data-d="-1" ${s === 0 ? 'disabled' : ''}>Back</button><button class="btn second" style="flex:1" data-act="lesson-step" data-d="1" ${s === 2 ? 'disabled' : ''}>Next step</button></div>
  </div>`;
}
function lessonPractice(t) {
  const p = academyProgress(t);
  if (!p.available) return `<div class="sample-note">${ic('info', 'sm')}Hints can't explain ${t.name} yet, so there are no practice puzzles for it. The lesson is here so you can learn it now.</div>`;
  const dots = [...Array(p.total)].map((_, k) => `<i class="${k < p.done ? 'on' : ''}"></i>`).join('');
  return `<div class="ac-prac"><div class="between"><b>Practice</b><span class="muted num" style="font-size:12.5px">${p.done} of ${p.total}${p.mastered ? ' · badge earned' : ''}</span></div>
    <div class="ac-dots" aria-hidden="true">${dots}</div>
    <p class="muted" style="font-size:13px;margin:6px 0 10px">Every practice puzzle needs ${t.name} at least once. Hints explain it if you get stuck. No coins, XP or League points.</p>
    <button class="btn primary block" data-act="practice" data-id="${t.id}">${p.mastered ? 'Practice again' : `Start practice puzzle ${p.done + 1} of ${p.total}`}</button></div>`;
}
function renderLesson() {
  const t = TECHS.find(x => x.id === lesson.id); if (!t) return;
  openSheet(`${sheetHead(t.name, `From ${LV[t.lvl].name}${t.launch ? '' : ' · Technique Academy'}`)}
    <p class="ac-rule">${t.tip}</p>
    <p class="muted" style="font-size:14px;margin:0 0 14px"><b style="color:var(--ink-2)">How to spot it:</b> ${t.spot}</p>
    <div id="ls-ex">${lessonExample(t)}</div>
    ${lessonPractice(t)}
    <button class="btn block" style="height:44px;color:var(--ink-2);margin-top:8px" data-act="academy-open">${ic('book', 'sm')}All lessons</button>`);
}
function openLesson(id) { lesson = { id, step: 0 }; renderLesson(); }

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
ACTIONS['lesson-step'] = t => { lesson.step = Math.max(0, Math.min(2, lesson.step + +t.dataset.d)); const tt = TECHS.find(x => x.id === lesson.id); $('#ls-ex').innerHTML = lessonExample(tt); };
ACTIONS['practice'] = t => startPractice(t.dataset.id);
