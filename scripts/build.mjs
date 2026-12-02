// Builds dist/gridjoy.html: one self-contained file with all styles, markup and scripts inlined.
// Order comes from src/manifest.json (styles cascade and scripts share globals, so order matters).
// Usage: node scripts/build.mjs          No dependencies. scripts/dev.mjs imports buildHtml() from here.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = p => {
  const f = join(root, 'src', p);
  if (!existsSync(f)) throw new Error(`Missing file src/${p} (listed in src/manifest.json or an @include)`);
  return readFileSync(f, 'utf8');
};
const joinFiles = list => list.map(p => src(p).replace(/\n+$/, '')).join('\n');

/** Returns { html, styles, scripts, manifest }. Throws with a readable message when a file is missing. */
export function buildHtml() {
  const manifest = JSON.parse(src('manifest.json'));
  const styles = joinFiles(manifest.styles), scripts = joinFiles(manifest.scripts);
  const html = src('index.html')
    .replace('<!-- @styles -->', () => styles)
    .replace('<!-- @scripts -->', () => scripts)
    .replace(/<!-- @include (\S+) -->/g, (_, p) => src(p).replace(/\n+$/, ''));
  return { html, styles, scripts, manifest };
}

export function writeDist(html) {
  mkdirSync(join(root, 'dist'), { recursive: true });
  writeFileSync(join(root, 'dist', 'gridjoy.html'), html);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { html, manifest } = buildHtml();
  writeDist(html);
  console.log(`dist/gridjoy.html  ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB  (${manifest.styles.length} style files, ${manifest.scripts.length} script files)`);
}
