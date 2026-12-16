// Copies the site's code into the app (app/www → android/app/src/main/assets/public on `cap sync`): the pages,
// scripts, styles, icons, fonts and the small data files, so the app runs its own screens. What is left out (the
// archive's texts and figures, PDFs, simulators, the search pages) the app fetches from haslalab.org
// (MainActivity.java). Run from app/: node tools/bundle.mjs
import fs from 'node:fs';
import path from 'node:path';

const app = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const site = path.dirname(app), out = path.join(app, 'www');
const EXT = /\.(html|js|mjs|css|json|svg|png|jpg|jpeg|webp|gif|ico|webmanifest|woff2?|ttf|txt|xml)$/i;
/* folders the screens use; everything else on the site comes over the network */
const DIRS = ['i18n', 'vendor', 'logo', 'flags', 'data', 'catalogue', 'sky', 'guide', 'weekly', 'go', 'archive-media', 'ai', 'schemes', 'practice', 'sim/labscan'];
const SKIP = new Set(['practice/tr', 'practice/paper-text', 'practice/paper-sol', 'practice/paper-fig', 'practice/paper-sol-fig']);
const LIMIT = 2 * 1024 * 1024;   /* a single file above this stays on the network */

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
let n = 0, bytes = 0;
const copy = rel => {
  const from = path.join(site, rel), st = fs.statSync(from);
  if (!EXT.test(rel) || st.size > LIMIT) return;
  const to = path.join(out, rel);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  n++; bytes += st.size;
};
const walk = rel => {
  if (SKIP.has(rel)) return;
  for (const e of fs.readdirSync(path.join(site, rel), { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const r = rel + '/' + e.name;
    if (e.isDirectory()) walk(r); else copy(r);
  }
};
for (const e of fs.readdirSync(site, { withFileTypes: true }))
  if (e.isFile() && !e.name.startsWith('.') && !/^(wrangler|package|tsconfig)/.test(e.name)) copy(e.name);
for (const d of DIRS) if (fs.existsSync(path.join(site, d))) walk(d);
/* the screen shown when the app starts without a connection and its page cannot load */
fs.copyFileSync(path.join(app, 'offline.html'), path.join(out, 'offline.html'));
if (!fs.existsSync(path.join(out, 'index.html'))) throw new Error('index.html missing: run from a full checkout of the site');
console.log(`app bundle: ${n} files, ${(bytes / 1048576).toFixed(1)} MB`);
