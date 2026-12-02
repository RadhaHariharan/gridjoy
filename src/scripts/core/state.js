/* Saved player state (localStorage), default settings and loading with migrations. */
/* ---------------- state ---------------- */
const KEY = 'gridjoy.prototype.v1';
const DEFAULT_SETTINGS = {
  checking: 'auto', limit: 3, dup: true, area: true, same: true, hideUsed: true, remaining: true,
  autoRemove: true, autoNotes: false, input: 'cell', hintDepth: 3, showTimer: true, showScore: false,
  confirmRestart: true, theme: 'light', senior: false, numSize: 'medium', accent: 'blue', coords: false,
  sound: true, music: false, haptics: 'light', celebrations: 'full', lefty: false, longPress: true,
  reminder: false, streakRisk: true, leagueNotif: true, icloud: true, motion: 'system', themeMigrated: true
};
function freshState() {
  return {
    v: 1, onboarded: false, demo: false, name: 'You', coins: ECON.startCoins, xp: 0, stats: {}, dailyDone: {}, frozen: {},
    freezes: 0, hintDay: '', freeHintUsed: false, completed: 0, weekKey: '', weekScore: 0, game: null,
    settings: { ...DEFAULT_SETTINGS }, duels: [], firstPlayDay: '', bestStreak: 0, lastDiff: 2,
    solvesToday: { day: '', byLevel: {} }, perfects: 0, fastest: 0, hintsUsedTotal: 0, unlockedEarly: {}, shield: '', leagueBase: 0, tier: 0, bestTier: 0, tierHistory: [], leagueResult: null, weekBump: 0,
    owned: { themes: ['classic'], fonts: ['rounded'], frames: [] }, equip: { theme: 'classic', font: 'rounded', frame: '' }, login: { last: '', idx: 0 }, adCoins: { day: '', n: 0 }, premium: false, noAds: false, premHints: { day: '', used: 0 },
    academy: {}, techSeen: {}, skillLog: {}, pendingUnlock: null, pool: {}, dailyPuzzle: null, killerOn: false, lastKiller: 2, killerIntro: false, saved: {}, miniLeague: null,
    rush: { intro: false, tutorial: false, runs: 0, best: 0, puzzles: 0, bestPuzzles: 0, flawless: false },
    merge: { intro: false, tutorial: false, games: 0, cleared: 0, unlocked: 0, bestScore: 0, bestTile: 0, clean: false, game: null, endlessBest: 0, endlessGames: 0 },
    match: { intro: false, tutorial: false, games: 0, cleared: 0, unlocked: 0, bestScore: 0, rowsBest: 0, clean: false, game: null, endlessBest: 0, endlessGames: 0 },
    block: { intro: false, tutorial: false, games: 0, cleared: 0, unlocked: 0, bestScore: 0, comboBest: 0, clean: false, game: null, endlessBest: 0, endlessGames: 0 },
    // the six kit mini-games (screens/minikit.js): the same fields; `best` holds a game's own record (fastest time, biggest coin…)
    ...Object.fromEntries(['nono', 'coin', 'kakuro', 'path', 'tap', 'sum'].map(id => [id, { intro: false, tutorial: false, games: 0, cleared: 0, unlocked: 0, bestScore: 0, best: 0, clean: false, game: null, endlessBest: 0, endlessGames: 0, hooks: 0 }]))
  };
}
let S = load();
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) { const f = freshState(); const m = { ...f, ...s }; m.settings = { ...DEFAULT_SETTINGS, ...s.settings }; if (!s.settings || !s.settings.themeMigrated) { m.settings.theme = 'light'; m.settings.themeMigrated = true; } if (s.tier === undefined) { m.tier = s.devTier != null ? s.devTier : s.demo ? 3 : 0; if (s.demo && !s.tierHistory) m.tierHistory = []; } if (s.bestTier === undefined) m.bestTier = Math.max(m.tier || 0, ...((m.tierHistory || []).map(h => h.to))); m.rush = { ...f.rush, ...(s.rush || {}) }; m.merge = { ...f.merge, ...(s.merge || {}) }; m.match = { ...f.match, ...(s.match || {}) }; m.block = { ...f.block, ...(s.block || {}) }; for (const id of ['nono', 'coin', 'kakuro', 'path', 'tap', 'sum']) m[id] = { ...f[id], ...(s[id] || {}) }; if (!s.saved && s.game && !s.game.finished) m.saved = { [s.game.variant === 'killer' ? 'killer' : 'classic']: s.game }; m.owned = { ...f.owned, ...(s.owned || {}) }; m.equip = { ...f.equip, ...(s.equip || {}) }; return m; } } catch (e) { }
  return freshState();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }

const DIFF_COLORS = ['#38BDF8', '#22C55E', '#EAB308', '#F97316', '#EF4444', '#A855F7'];
