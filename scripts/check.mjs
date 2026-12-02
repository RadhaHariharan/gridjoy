// Static checks that catch the mistakes agents and people make most often. Fast (<1 s), no dependencies.
//   npm run check
// Exit code 1 if any ERROR. Warnings are printed but do not fail.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { buildHtml, root } from './build.mjs';
import { Script } from 'node:vm';

const SRC = join(root, 'src');
const errors = [], warns = [];
const err = (rule, where, msg) => errors.push(`  ✗ [${rule}] ${where}: ${msg}`);
const warn = (rule, where, msg) => warns.push(`  ! [${rule}] ${where}: ${msg}`);
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const rel = p => relative(SRC, p).split('\\').join('/');
const read = p => readFileSync(join(SRC, p), 'utf8');

// 1. Build works and every file in the manifest exists.
let out;
try { out = buildHtml(); } catch (e) { err('build', 'manifest', e.message); report(); }
const { manifest } = out;

// 2. Manifest and disk agree: no forgotten files, no duplicates.
const listed = [...manifest.styles, ...manifest.scripts];
const onDisk = walk(SRC).map(rel).filter(f => /^(styles|scripts)\//.test(f));
for (const f of onDisk) if (!listed.includes(f)) err('manifest', f, 'file exists but is not listed in src/manifest.json, so it is not in the build');
for (const f of listed) if (listed.indexOf(f) !== listed.lastIndexOf(f)) err('manifest', f, 'listed twice');
const order = manifest.scripts;
const mustPrecede = [['scripts/engine/sudoku.js', 'scripts/core/config.js'], ['scripts/core/config.js', 'scripts/core/state.js'], ['scripts/core/config.js', 'scripts/core/rules.js'], ['scripts/app/init.js', 'scripts/tools/inspector.js']];
for (const [a, b] of mustPrecede) if (order.indexOf(a) > order.indexOf(b)) err('manifest', a, `must load before ${b}`);

// 3. Every source file starts with a one-line /* description */ header.
for (const f of listed) if (!/^\/\*[^\n]*\S[^\n]*/.test(read(f))) err('header', f, 'first line must be a /* one-line description */ comment');

// 4. Every script parses on its own (classic scripts; a parse error kills the whole app).
for (const f of manifest.scripts) { try { new Script(read(f), { filename: f }); } catch (e) { err('syntax', f, e.message); } }

// 5. No debug leftovers.
for (const f of manifest.scripts) read(f).split('\n').forEach((l, i) => {
  if (/\bconsole\.(log|debug)\(|\bdebugger\b|window\.__[a-z]/.test(l)) err('debug', `${f}:${i + 1}`, l.trim().slice(0, 80));
});

// 6. Every data-act in markup or templates has a handler (ACTIONS or the game dispatcher in game/controls.js).
const allJs = manifest.scripts.map(read).join('\n'), markup = ['markup/app.html', 'markup/preview-tools.html'].map(read).join('\n');
const handled = new Set([...allJs.matchAll(/ACTIONS\['([a-z0-9-]+)'\]\s*=/g)].map(m => m[1]));
const ctl = read('scripts/game/controls.js'); const block = ctl.slice(ctl.indexOf('const acts = {'), ctl.indexOf('};', ctl.indexOf('const acts = {')));
for (const m of block.matchAll(/'([a-z0-9-]+)'\s*:|(?:^|[\s,{])([a-z]+)(?=\s*[,:])/gm)) handled.add(m[1] || m[2]);
for (const m of (allJs + markup).matchAll(/data-act="([a-z0-9-]+)"/g)) if (!handled.has(m[1])) err('action', `data-act="${m[1]}"`, 'no ACTIONS handler and not in the game dispatcher');

// 7. Economy numbers come from ECON (core/config.js). Catches the usual ways a number gets typed by hand.
const econFiles = manifest.scripts.filter(f => /^scripts\/(screens|game|ui|tools)\//.test(f));
const econRules = [
  [/S\.coins\s*(?:[-+]=|<=?|>=?)\s*\d+/, 'coins changed or compared with a typed number; use ECON'],
  [/(?:['`>]|\s)[+−-]?\d{2,}\s+coins\b/, 'a coin amount typed into text; use ${ECON.…}'],
  [/\b\d+\s+free hints\b/, 'hint allowance typed into text; use ECON.hints'],
  [/S\.freezes\s*>=?\s*\d/, 'freeze limit typed by hand; use ECON.freeze.max'],
  [/level\s*>=?\s*5\b|level\s*<\s*5\b/, 'League unlock level typed by hand; use ECON.league.unlockLevel'],
];
for (const f of econFiles) read(f).split('\n').forEach((l, i) => {
  if (/econ-ok/.test(l)) return; // explicit opt-out for a deliberate literal, e.g. an IAP price
  for (const [re, msg] of econRules) if (re.test(l.replace(/\$\{[^}]*\}/g, '${}'))) err('econ', `${f}:${i + 1}`, msg + ' → ' + (l.match(re) || [''])[0].trim());
});

// 8. Copy rules for text people read: "League" and "group", never "tier"; no placeholder text.
//    A small tokenizer pulls out every string literal and the text parts of template literals (nested ${…} handled).
function literals(src) {
  const out = [], stack = []; let i = 0, buf = '', mode = null; // mode: "'", '"', '`' or null (code)
  const flush = () => { if (buf) out.push(buf); buf = ''; };
  while (i < src.length) {
    const c = src[i];
    if (mode === "'" || mode === '"') { if (c === '\\') { buf += src[i + 1] || ''; i += 2; continue; } if (c === mode) { flush(); mode = stack.pop() ?? null; } else buf += c; i++; continue; }
    if (mode === '`') { if (c === '\\') { buf += src[i + 1] || ''; i += 2; continue; } if (c === '`') { flush(); mode = stack.pop() ?? null; i++; continue; }
      if (c === '$' && src[i + 1] === '{') { flush(); stack.push('`'); stack.push('{'); mode = null; i += 2; continue; } buf += c; i++; continue; }
    // code
    if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2); i = i < 0 ? src.length : i + 2; continue; }
    if (c === "'" || c === '"' || c === '`') { stack.push(mode); mode = c; i++; continue; }
    if (c === '{') stack.push('{');
    if (c === '}') { if (stack[stack.length - 1] === '{') { stack.pop(); if (stack[stack.length - 1] === '`') { mode = stack.pop(); } } }
    i++;
  }
  return out;
}
const lineAt = (src, text) => src.slice(0, Math.max(0, src.indexOf(text))).split('\n').length;
for (const f of econFiles) {
  const src = read(f);
  for (const lit of literals(src)) {
    // Drop markup: whole tags, a tag cut off by ${…} at either end, attributes and CSS custom properties.
    const text = lit.replace(/<[^>]*>/g, ' ').replace(/<[^>]*$/, ' ').replace(/^[^<>]*>/, ' ').replace(/[\w-]+="[^"]*"?/g, ' ').replace(/--[\w-]+\s*:/g, ' ');
    if (!/[A-Za-z]{2}/.test(text) || /^[\w.-]*$/.test(text.trim())) continue; // identifiers, class names, keys
    if (/\btiers?\b/i.test(text)) err('copy', `${f}:${lineAt(src, lit)}`, `user-facing text says "tier"; say "League" (one of the 6) or "group" (the weekly 30) → "${text.trim().slice(0, 60)}"`);
    if (/\b(lorem|TODO|FIXME|xxx)\b/i.test(text)) err('copy', `${f}:${lineAt(src, lit)}`, `placeholder text → "${text.trim().slice(0, 60)}"`);
  }
}

// 9. Storage keys: only the documented ones.
const KEYS = ['gridjoy.prototype.v1', 'gridjoy.preview', 'gridjoy.inspector', 'gridjoy.pvpos'];
for (const m of allJs.matchAll(/(?:local|session)Storage\.(?:get|set|remove)Item\('([^']+)'/g)) if (!KEYS.includes(m[1])) err('storage', m[1], 'undocumented storage key; add it to AGENTS.md §State and to this list');

// 10. CSS hygiene: no visible scrollbars, no !important outside overrides, no hard-coded difficulty colours outside tokens.
for (const f of manifest.styles) read(f).split('\n').forEach((l, i) => {
  if (/!important/.test(l) && !/important-ok/.test(l)) warn('css', `${f}:${i + 1}`, '!important without a reason; prefer specificity, or add /* important-ok: why */');
  if (/overflow(-y|-x)?:\s*scroll\b/.test(l)) warn('css', `${f}:${i + 1}`, 'overflow:scroll shows scrollbars on some platforms; use auto (scrollbars are hidden globally)');
});
const diffHex = ['#38BDF8', '#22C55E', '#EAB308', '#F97316', '#EF4444', '#A855F7'];
for (const f of listed.filter(f => f !== 'scripts/core/state.js')) // DIFF_COLORS in core/state.js is the one source { const s = read(f).toUpperCase(); for (const h of diffHex) if (s.includes(h) && !/engine\/sudoku/.test(f)) warn('colour', f, `difficulty colour ${h} typed by hand; use DIFF_COLORS[i] (core/state.js), passed to CSS as --lv`); }

// 11. dist is current (warning only: tests and the dev server rebuild it anyway).
try { if (readFileSync(join(root, 'dist', 'gridjoy.html'), 'utf8') !== out.html) warn('dist', 'dist/gridjoy.html', 'out of date; run npm run build'); } catch { warn('dist', 'dist/gridjoy.html', 'missing; run npm run build'); }

// 12. AGENTS.md stays in sync: every script and style file is documented, and every top-level ECON key is in the §6 table.
try {
  const agents = readFileSync(join(root, 'AGENTS.md'), 'utf8');
  for (const f of manifest.scripts) { const short = f.replace(/^scripts\//, ''); if (!agents.includes(short) && !agents.includes(short.split('/').pop())) err('docs', f, 'not described in AGENTS.md §5.2 (script table)'); }
  for (const dir of new Set(manifest.styles.map(f => f.split('/').slice(0, -1).join('/')))) if (!agents.includes(dir)) err('docs', dir, 'style folder not described in AGENTS.md §3/§10.4');
  const cfg = read('scripts/core/config.js'); const body = cfg.slice(cfg.indexOf('Object.freeze({'));
  let depth = 0; const top = [];
  for (const m of body.matchAll(/([{}])|^\s{2}([a-zA-Z]+):/gm)) { if (m[1] === '{') depth++; else if (m[1] === '}') depth--; else if (depth === 1) top.push(m[2]); }
  for (const k of top) if (!agents.includes('`' + k + '`') && !agents.includes('`' + k + '.')) err('docs', 'ECON.' + k, 'missing from the ECON table in AGENTS.md §6');
} catch (e) { err('docs', 'AGENTS.md', 'cannot read: ' + e.message); }

report();
function report() {
  if (warns.length) console.log(`Warnings (${warns.length}):\n` + warns.join('\n'));
  if (errors.length) { console.log(`\nErrors (${errors.length}):\n` + errors.join('\n') + '\n\ncheck: FAILED'); process.exit(1); }
  console.log(`check: OK  (${listed.length} source files, ${handled.size} actions, 12 rule groups)`);
  process.exit(0);
}
