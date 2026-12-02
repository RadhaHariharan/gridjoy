/* App start-up. */
/* ---------------- init ---------------- */
(function init() {
  setTimeout(fillPool, 1200); // fresh puzzles for every difficulty, made in the background
  applySettings(); applyFreezes(); ensureWeek(); if (premiumWeeklyFreeze()) setTimeout(() => toast('Premium: your free streak freeze for this week is ready'), 800); buildNav(); paintThemeBtn();
  if (S.onboarded && S.leagueResult && !S.leagueResult.seen) setTimeout(() => { if (!$('#sheet').classList.contains('show')) leagueResultSheet(); }, 900);
  if (S.freezeUsed && S.freezeUsed.day === dayKey() && !S.freezeUsed.told) { S.freezeUsed.told = true; save(); setTimeout(() => toast(`Streak freeze used for ${S.freezeUsed.n} missed day${S.freezeUsed.n > 1 ? 's' : ''}. Your streak is safe.`), 600); }
  let pref = null; try { pref = localStorage.getItem('gridjoy.preview'); } catch (e) { }
  const touch = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
  applyDevice(touch ? 'fit' : (pref && DEVICES[pref] ? pref : 'phone'));
  if (touch) $('#preview-bar').style.display = 'none';
  if (!S.onboarded) showOnboarding(); else showTab('home');
})();
