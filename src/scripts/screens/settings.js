/* Settings screen. */
/* ---------------- SETTINGS ---------------- */
const OPTS = {
  checking: { t: 'Mistake checking', o: [{ v: 'auto', l: 'Auto-check', s: 'Flag numbers that differ from the solution' }, { v: 'conflicts', l: 'Conflicts only', s: 'Flag rule breaks only, not the hidden solution' }, { v: 'off', l: 'Off', s: 'Check only when the board is full' }] },
  limit: { t: 'Mistake limit', o: [{ v: 0, l: 'Off', s: 'Removes the Perfect bonus chance' }, { v: 3, l: '3 mistakes' }, { v: 5, l: '5 mistakes' }] },
  input: { t: 'Input mode', o: [{ v: 'cell', l: 'Cell first', s: 'Tap a cell, then a number' }, { v: 'number', l: 'Number first', s: 'Pick a number, then tap cells. Fast for experts.' }] },
  hintDepth: { t: 'Hint depth', o: [{ v: 3, l: 'Up to Level 3', s: 'Nudge, technique and answer' }, { v: 2, l: 'Up to Level 2', s: 'Never reveal answers' }, { v: 0, l: 'Off', s: 'Hides the Hint button' }] },
  theme: { t: 'Theme', o: [{ v: 'system', l: 'System' }, { v: 'light', l: 'Light' }, { v: 'dark', l: 'Dark' }, { v: 'truedark', l: 'True Dark', s: 'Black background for OLED screens' }, { v: 'sepia', l: 'Sepia' }, { v: 'contrast', l: 'High contrast' }] },
  numSize: { t: 'Number size', o: [{ v: 'small', l: 'Small' }, { v: 'medium', l: 'Medium' }, { v: 'large', l: 'Large' }, { v: 'xl', l: 'Extra large' }] },
  accent: { t: 'Highlight color', o: [{ v: 'blue', l: 'Blue' }, { v: 'teal', l: 'Teal' }, { v: 'violet', l: 'Violet' }, { v: 'amber', l: 'Amber' }] },
  haptics: { t: 'Haptics', o: [{ v: 'off', l: 'Off' }, { v: 'light', l: 'Light' }, { v: 'strong', l: 'Strong' }] },
  celebrations: { t: 'Celebrations', o: [{ v: 'full', l: 'Full' }, { v: 'simple', l: 'Simple' }, { v: 'off', l: 'Off' }] },
  motion: { t: 'Motion', o: [{ v: 'system', l: 'Follow system' }, { v: 'reduce', l: 'Reduce motion' }] }
};
const labelOf = k => (OPTS[k].o.find(o => String(o.v) === String(S.settings[k])) || {}).l || '';
function renderSettings() {
  const tg = (k, t, s) => `<button class="li" role="switch" aria-checked="${!!S.settings[k]}" data-act="tg" data-k="${k}"><div style="flex:1"><div class="t">${t}</div>${s ? `<div class="s">${s}</div>` : ''}</div><span class="switch" aria-checked="${!!S.settings[k]}" aria-hidden="true"></span></button>`;
  const ch = (k, s) => `<button class="li" data-act="ch" data-k="${k}"><div style="flex:1"><div class="t">${OPTS[k].t}</div>${s ? `<div class="s">${s}</div>` : ''}</div><span class="v">${labelOf(k)}${ic('chev', 'xs')}</span></button>`;
  const ac = (a, t, v, s, danger) => `<button class="li" data-act="${a}"><div style="flex:1"><div class="t" style="${danger ? 'color:var(--error)' : ''}">${t}</div>${s ? `<div class="s">${s}</div>` : ''}</div><span class="v">${v || ''}${ic('chev', 'xs')}</span></button>`;
  return `${appbar({ back: true, title: 'Settings' })}<div class="page" style="max-width:720px">
    <div class="sec-title">Gameplay</div><div class="list">
      ${ch('checking')}${ch('limit', S.settings.checking === 'off' ? 'Not used while checking is off' : '')}
      ${tg('dup', 'Highlight duplicates', 'Conflicting numbers turn red')}${tg('area', 'Highlight areas', "Shade the selected cell's row, column and box")}${tg('same', 'Highlight identical numbers', 'Matching numbers and notes light up')}
      ${tg('hideUsed', 'Hide used numbers', 'Remove a number from the pad once all nine are placed')}${tg('remaining', 'Show remaining count')}${tg('autoRemove', 'Auto-remove notes', 'Clean up notes when you place a number')}
      ${tg('autoNotes', 'Auto-notes', 'Fill all candidates at the start · coins ×0.8')}${ch('input')}${ch('hintDepth')}
      ${tg('showTimer', 'Show timer', 'Time still counts for rewards when hidden')}${tg('showScore', 'Show score', 'Live league points on the board')}${tg('confirmRestart', 'Confirm restart and new game')}
    </div>
    <div class="sec-title">Display</div><div class="list">${ch('theme')}${tg('senior', 'Senior mode', 'Bigger numbers, thicker lines, bigger number pad')}${ch('numSize')}${ch('accent')}${tg('coords', 'Show coordinates', 'Label rows and columns 1–9')}</div>
    <div class="sec-title">Sound, haptics and motion</div><div class="list">${tg('sound', 'Sound effects', 'Soft taps and a finish chime')}${tg('music', 'Music', 'Calm background music (in the app)')}${ch('haptics', 'Vibration on supported devices')}${ch('celebrations')}${ch('motion')}</div>
    <div class="sec-title">Controls</div><div class="list">${tg('lefty', 'Left-hand layout')}${tg('longPress', 'Long-press a number for notes')}${ac('pencil', 'Apple Pencil', 'Write to fill', 'iPad only')}${ac('kbd', 'Hardware keyboard', 'Shortcuts', '1–9 · arrows · N · Delete · ⌘Z · H · P')}</div>
    <div class="sec-title">Notifications</div><div class="list">${tg('reminder', 'Daily puzzle reminder', 'Prototype: no notifications are sent')}${tg('streakRisk', 'Streak at risk', '3 hours before midnight')}${tg('leagueNotif', 'League and duel results')}</div>
    <div class="sec-title">Account and data</div><div class="list">
      ${tg('icloud', 'iCloud sync', 'Prototype saves on this device only')}${ac('gc', 'Game Center', 'Not connected')}${ac('premium', 'GridJoy Premium', S.premium ? 'Active' : 'View plans')}${ac('restore', 'Restore purchases')}
      ${ac('demo', 'Load sample profile', '', 'Fills Level 12, stats and a 7-day streak to explore')}${ac('onboard', 'Show welcome again')}${ac('reset', 'Reset statistics', '', "Can't be undone", true)}
    </div>
    <div class="sec-title">About GridJoy</div><div class="list">
      <button class="li" data-act="guide-open"><span class="gd-ic">${ic('info', 'sm')}</span><div style="flex:1"><div class="t">How GridJoy works</div><div class="s">Coins, XP, League points, hints, streaks and mini-games</div></div><span class="v">${ic('chev', 'xs')}</span></button>
      <button class="li" data-act="calc-open"><span class="gd-ic">${ic('target', 'sm')}</span><div style="flex:1"><div class="t">Rewards calculator</div><div class="s">See the coins, XP and League points for any result</div></div><span class="v">${ic('chev', 'xs')}</span></button>
      <button class="li" data-act="academy-open"><span class="gd-ic">${ic('book', 'sm')}</span><div style="flex:1"><div class="t">Technique Academy</div><div class="s">Lessons and practice for every solving technique</div></div><span class="v">${ic('chev', 'xs')}</span></button>
    </div>
    <p class="muted" style="text-align:center;font-size:12.5px;margin:22px 0 0">GridJoy interactive prototype · progress is stored in this browser</p>
  </div>`;
}
ACTIONS['settings-back'] = () => showTab(prevTab || 'home');
ACTIONS['tg'] = t => { const k = t.dataset.k; S.settings[k] = !S.settings[k]; save(); applySettings(); render('settings'); if (G) { renderGame(); layoutGame(); } };
ACTIONS['ch'] = t => { const k = t.dataset.k; optionsSheet(OPTS[k].t, OPTS[k].o, S.settings[k], v => { S.settings[k] = v; save(); applySettings(); render('settings'); if (G) renderGame(); }); };
ACTIONS['pencil'] = () => toast('Apple Pencil writing works in the iPad app (PencilKit).');
ACTIONS['kbd'] = () => toast('Keyboard: 1–9 place · arrows move · N notes · Delete erase · ⌘Z undo · H hint · P pause');
ACTIONS['gc'] = () => toast('Game Center sign-in is offered after your 3rd puzzle in the app.');
ACTIONS['premium'] = () => showTab('store');
ACTIONS['restore'] = () => toast(S.premium || S.noAds ? 'Purchases restored' : 'No previous purchases found');
ACTIONS['demo'] = () => confirmSheet({ title: 'Load a sample profile?', body: 'Replaces your progress with a sample Level 12 player: stats, a 7-day streak and a Gold league spot. Good for exploring every screen.', ok: 'Load sample profile', onOk: () => { loadDemo(); showTab('home'); toast('Sample profile loaded'); } });
ACTIONS['onboard'] = () => showOnboarding();
ACTIONS['reset'] = () => confirmSheet({ title: 'Reset statistics?', body: 'This deletes your progress, coins, stats and saved game in this browser. It can\'t be undone.', ok: 'Reset everything', danger: true, onOk: () => { const st = S.settings; S = freshState(); S.settings = st; S.onboarded = true; G = null; save(); showTab('home'); toast('Statistics reset'); } });

function loadDemo() {
  const st = S.settings; S = freshState(); S.settings = st; S.onboarded = true; S.demo = true;
  S.xp = 4260; S.coins = 248; S.completed = 186; S.perfects = 41; S.fastest = 12; S.hintsUsedTotal = 23; S.mistTotal = 140; S.bestStreak = 23; S.freezes = 1; S.name = 'Radha'; S.tier = 3; S.bestTier = 3; S.leagueResult = null;
  S.techSeen = { 'Hidden Single': 186, 'Naked Single': 120, 'Pointing Pair': 64, 'Naked Pair': 41, 'Hidden Pair': 22, 'Box-Line Reduction': 18, 'Naked Triple': 9, 'Hidden Triple': 3, 'X-Wing': 6, 'Swordfish': 1 };
  S.academy = {}; for (const [id, n] of [['hidden-single', 5], ['naked-single', 5], ['pointing-pair', 5], ['naked-pair', 3]]) { const t = TECHS.find(x => x.id === id); S.academy[id] = { done: Engine.practiceSet(t.name, ECON.academy.practice).slice(0, n).map(p => `${p.level}:${p.idx}`) }; }
  { const wk = k => dayKey(addDays(mondayOf(new Date()), -7 * k)); S.tierHistory = [{ wk: wk(1), rank: 9, n: 30, pts: 9120, from: 3, to: 3, outcome: 'stay', coins: 150 }, { wk: wk(2), rank: 3, n: 30, pts: 12480, from: 2, to: 3, outcome: 'up', coins: 200, bonus: 300 }, { wk: wk(3), rank: 14, n: 30, pts: 7340, from: 2, to: 2, outcome: 'stay', coins: 40 }, { wk: wk(4), rank: 2, n: 30, pts: 13950, from: 1, to: 2, outcome: 'up', coins: 150, bonus: 200 }]; }
  const mk = (p, w, b, avg, pf) => ({ played: p, won: w, best: b, total: avg * w, perfect: pf });
  S.stats = { beginner: mk(12, 12, 212, 290, 9), easy: mk(38, 38, 255, 360, 20), medium: mk(72, 70, 531, 690, 9), hard: mk(41, 38, 912, 1180, 3), expert: mk(19, 15, 1420, 1800, 0), master: mk(4, 2, 2390, 2900, 0) };
  const r = Engine.rng(7);
  for (let k = 1; k <= 7; k++) S.dailyDone[dayKey(addDays(new Date(), -k))] = { t: 540 + ((r() * 300) | 0), m: (r() * 2) | 0, h: 0 };
  for (let k = 9; k <= 40; k++) if (r() > .25) S.dailyDone[dayKey(addDays(new Date(), -k))] = { t: 560 + ((r() * 320) | 0), m: (r() * 3) | 0, h: 0 };
  S.weekKey = dayKey(mondayOf(new Date())); S.leagueBase = 6200; S.weekScore = 0; S.lastDiff = 2;
  { const now = skills().map(x => x[1]), past = (k, d) => now.map((v, i) => Math.max(0, v - d[i] * k)); S.skillLog = { [dayKey(addDays(new Date(), -28))]: past(1, [4, 2, 6, 5]), [dayKey(addDays(new Date(), -12))]: past(.5, [4, 2, 6, 5]) }; } // sample 30-day trend: steady gains
  save();
}
