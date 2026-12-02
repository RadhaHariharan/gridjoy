/* First-run onboarding. */
/* ---------------- ONBOARDING ---------------- */
let obPick = 'some';
function showOnboarding() {
  const opts = [['new', 'New to Sudoku', 'Start at Beginner with hints on and a quick tutorial', 'sparkle'], ['some', "I've played before", 'Start at Medium with hints available', 'grid'], ['expert', "I'm an expert", 'Start at Expert. Hints stay out of your way.', 'crown']];
  $('#ob').innerHTML = `<div style="display:flex;align-items:center;gap:12px"><span class="logo" style="width:52px;height:52px;border-radius:16px;padding:9px;gap:3px" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><div><div style="font-family:var(--font-display);font-weight:800;font-size:26px;letter-spacing:-.02em">GridJoy</div><div class="muted" style="font-size:13.5px">Sudoku, Blocks &amp; Numbers</div></div></div>
    <h1 class="h-page" style="margin-top:22px">The Sudoku app that teaches you.</h1>
    <p class="muted" style="margin:0;line-height:1.5;font-size:15.5px">Hints that explain the technique, friends to duel and ads that never interrupt a puzzle.</p>
    <h2 class="h-sec" style="margin-top:14px">Have you played Sudoku before?</h2>
    <div class="stack gap8" role="radiogroup" aria-label="Experience">${opts.map(([k, t, s, i]) => `<button class="ob-opt" role="radio" aria-checked="${obPick === k}" data-ob="${k}"><span class="qi" style="width:44px;height:44px;border-radius:14px;background:var(--accent-soft);color:var(--accent);display:flex;align-items:center;justify-content:center;flex:none">${ic(i)}</span><div style="flex:1"><div style="font-weight:650;font-size:16px">${t}</div><div class="muted" style="font-size:13px;margin-top:2px">${s}</div></div></button>`).join('')}</div>
    <div style="margin-top:auto;padding-top:20px" class="stack gap8"><button class="btn primary block" id="ob-go">Start playing</button><button class="btn block" id="ob-demo" style="color:var(--ink-2);height:44px">Explore with a sample profile</button></div>`;
  $$('#ob [data-ob]').forEach(b => b.onclick = () => { obPick = b.dataset.ob; showOnboarding(); });
  $('#ob-go').onclick = () => { S.onboarded = true; S.lastDiff = { new: 0, some: 2, expert: 4 }[obPick]; if (obPick === 'expert') S.settings.hintDepth = 2; save(); applySettings(); buildNav(); showTab('home'); if (obPick === 'new') setTimeout(() => toast('Tip: tap a cell, then a number. Hints explain every step.'), 400); };
  $('#ob-demo').onclick = () => { loadDemo(); buildNav(); showTab('home'); toast('Sample profile loaded'); };
  showScreen('onboard');
}
