// Makes src/scripts/engine/puzzle-bank.js: pre-graded puzzles for every difficulty, found with Engine.generateGraded.
// Usage: npm run puzzles [-- perLevel]   (default 200 per level; takes about 7 minutes). Re-run after changing
// the grader, the techniques or LEVELS[].grade / givens, then run npm test.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { root } from './build.mjs';

const per = +process.argv[2] || 200;
const ctx = {};
runInNewContext(readFileSync(join(root, 'src/scripts/engine/sudoku.js'), 'utf8') + '\nthis.Engine = Engine;', ctx);
const E = ctx.Engine, bank = [];
for (let lv = 0; lv < E.LEVELS.length; lv++) {
  const L = E.LEVELS[lv], seen = new Set(), list = [], t = Date.now();
  for (let s = 1; list.length < per; s++) {
    const p = E.generateGraded(lv, s * 1000003 + lv), key = p.puzzle.join('');
    if (seen.has(key)) continue;
    if (E.grade(p.puzzle).grade !== L.grade || E.countSolutions(p.puzzle, 2) !== 1) continue; // only exact, unique puzzles
    seen.add(key); list.push(key);
  }
  bank.push(list);
  console.log(`${L.name.padEnd(9)} ${list.length} puzzles, grade ${L.grade}, ${(list.reduce((a, k) => a + k.replace(/0/g, '').length, 0) / list.length).toFixed(1)} givens avg, ${((Date.now() - t) / 1000).toFixed(1)}s`);
}
const body = bank.map((list, lv) => `  // ${E.LEVELS[lv].name} (grade ${E.LEVELS[lv].grade})\n  [\n${list.map(k => `    '${k}'`).join(',\n')}\n  ]`).join(',\n');
writeFileSync(join(root, 'src/scripts/engine/puzzle-bank.js'),
  `/* Pre-graded puzzles per difficulty, made by scripts/make-puzzles.mjs. Do not edit by hand: run npm run puzzles. */\n` +
  `// Each entry: 81 digits, row by row, 0 = empty. Engine.generate() picks one by seed and disguises it.\n` +
  `const PUZZLE_BANK = [\n${body}\n];\n`);
console.log('wrote src/scripts/engine/puzzle-bank.js');
