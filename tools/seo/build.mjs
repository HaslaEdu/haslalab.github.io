/* All static SEO pages in one run, in a fixed order:
     build-problem-pages.mjs   /en/problems/, /ko/problems/, /en/topics/        → sitemap-learn.xml
     build-olympiad-pages.mjs  /ko/olympiad/…, /en/olympiad/…                   → sitemap-olympiad.xml
   then sitemap-index.xml (these two plus sitemap.xml from build_seo.js, each with the newest <lastmod> it holds) and
   robots.txt, which names only the index. The output depends only on the repository's files: building twice gives the
   same bytes (lastmod.cjs). --check writes nothing and exits 1 if any file differs.
   Run by hand after changing the archive or the Learn data, and by .github/workflows/pages.yml before publishing.
   usage: node tools/seo/build.mjs [--check] */
import fs from 'node:fs';
import path from 'node:path';
import {root, ORIGIN, emit} from './shell.mjs';
import * as problems from './build-problem-pages.mjs';
import * as olympiad from './build-olympiad-pages.mjs';

export const SITEMAPS = ['sitemap.xml', 'sitemap-learn.xml', 'sitemap-olympiad.xml'];
export const ROBOTS = `User-agent: *
Allow: /

# Naver
User-agent: Yeti
Allow: /

# Daum
User-agent: Daumoa
Allow: /

Sitemap: ${ORIGIN}/sitemap-index.xml
`;
const newest = xml => [...xml.matchAll(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/g)].map(m => m[1]).sort().pop();

export function sitemapIndex(contents) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${SITEMAPS.map(f => {
    const xml = contents.get(f) ?? (fs.existsSync(path.join(root, f)) ? fs.readFileSync(path.join(root, f), 'utf8') : null);
    if (xml == null) return '';
    const d = newest(xml);
    return `  <sitemap>\n    <loc>${ORIGIN}/${f}</loc>${d ? `\n    <lastmod>${d}</lastmod>` : ''}\n  </sitemap>`;
  }).filter(Boolean).join('\n')}
</sitemapindex>
`;
}

export function buildAll() {
  const p = problems.build(), o = olympiad.build().files;
  const files = new Map([...p, ...o]);
  files.set('sitemap-index.xml', sitemapIndex(files));
  files.set('robots.txt', ROBOTS);
  return files;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const check = process.argv.includes('--check'), files = buildAll();
  const stale = emit(files, {owned: [...problems.OWNED, ...olympiad.OWNED], check});
  if (stale.length) { console.error(`${stale.length} SEO files are stale (${stale.slice(0, 3).join(', ')}…): run node tools/seo/build.mjs`); process.exit(1); }
  const n = l => [...files.keys()].filter(f => f.startsWith(l + '/') && f.endsWith('index.html')).length;
  console.log(`${check ? 'SEO pages up to date' : 'SEO pages written'}: ${files.size} files, ko ${n('ko')} pages, en ${n('en')} pages`);
}
