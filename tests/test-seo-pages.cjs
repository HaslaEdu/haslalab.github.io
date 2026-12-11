/* The static SEO pages (tools/seo/build.mjs): up to date and independent of the clock, one page per problem and per
   archive year that names its problems, canonical and hreflang that only ever point at pages that exist (and back),
   BreadcrumbList as the only structured data, sitemaps that list exactly these pages with a lastmod, an index of
   them, robots.txt naming it, and a 404 page that stays out of the index. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const {execFileSync} = require('child_process');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const ORIGIN = 'https://haslalab.org';
const run = (args, env = {}) => execFileSync(process.execPath, args, {cwd: root, encoding: 'utf8', env: {...process.env, ...env}});

function walk(dir) {
  const out = [], abs = path.join(root, dir);
  if (!fs.existsSync(abs)) return out;
  for (const e of fs.readdirSync(abs, {withFileTypes: true})) {
    const rel = dir + '/' + e.name;
    if (e.isDirectory()) out.push(...walk(rel)); else if (e.name === 'index.html') out.push(rel);
  }
  return out;
}
const SECTIONS = ['en/problems', 'ko/problems', 'en/topics', 'en/olympiad', 'ko/olympiad'];
const files = SECTIONS.flatMap(walk).sort();
const urlOf = f => ORIGIN + '/' + f.replace(/index\.html$/, '');
const fileOf = u => u.startsWith(ORIGIN + '/') ? u.slice(ORIGIN.length + 1) + 'index.html' : null;
const pages = new Map(files.map(f => [urlOf(f), read(f)]));
const head = h => h.slice(0, h.indexOf('</head>'));
const alternates = h => [...head(h).matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map(m => [m[1], m[2]]);
const loc = xml => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);

test('the generated pages, sitemaps, lastmod manifests and robots.txt are up to date, whatever the date', () => {
  /* --check rebuilds everything in memory; a different build date must not change one byte */
  assert.match(run(['tools/seo/build.mjs', '--check'], {SEO_LASTMOD_DATE: '2031-01-01'}), /up to date/);
  assert.match(run(['tools/seo/build-problem-pages.mjs', '--check']), /up to date/);
  assert.match(run(['tools/seo/build-olympiad-pages.mjs', '--check']), /up to date/);
});

test('page counts: one per Learn problem, one per archive year that names a problem, both languages unless English hides it', () => {
  const tracks = JSON.parse(read('practice/tracks.json')).tracks;
  const trackItems = tracks.flatMap(t => JSON.parse(read(`practice/track/${t.key}.json`)).items);
  const contests = JSON.parse(read('practice/contests.json')).contests.filter(c => fs.existsSync(path.join(root, `practice/contest/${c.key}.json`)));
  const contestItems = contests.flatMap(c => JSON.parse(read(`practice/contest/${c.key}.json`)).items);
  const count = dir => files.filter(f => f.startsWith(dir + '/')).length;
  assert.equal(count('en/problems'), trackItems.length + 1, 'every exam-track problem and the index');
  assert.equal(count('ko/problems'), contestItems.length + 1, 'every Korean transcription and the index');
  for (const i of trackItems) assert.ok(pages.has(`${ORIGIN}/en/problems/${i.id}/`), i.id);
  for (const i of contestItems) assert.ok(pages.has(`${ORIGIN}/ko/problems/${i.id.replace(/~/g, '-').toLowerCase()}/`), i.id);
  /* the olympiad section: the same competitions and years in both languages, except those the English site hides */
  const hidden = new Set(JSON.parse(/const EN_HIDDEN=new Set\((\[[^\]]*\])\)/.exec(read('index.html'))[1]));
  const ko = files.filter(f => f.startsWith('ko/olympiad/')).map(f => f.slice(3)), en = new Set(files.filter(f => f.startsWith('en/olympiad/')).map(f => f.slice(3)));
  for (const f of ko) assert.equal(en.has(f), !hidden.has(f.split('/')[1]), f);
  assert.ok(ko.length >= 700 && en.size >= 700, `olympiad pages: ko ${ko.length}, en ${en.size}`);
  for (const k of ['ipho', 'apho', 'eupho']) for (const l of ['ko', 'en']) assert.ok(pages.has(`${ORIGIN}/${l}/olympiad/${k}/2019/`), `${l} ${k} 2019`);
  /* every year with a Korean transcription has its year page (the problem pages' breadcrumbs lead there) */
  for (const i of contestItems) assert.ok(pages.has(`${ORIGIN}/ko/olympiad/${i.pdf.split('-')[0]}/${i.year}/`), i.id);
  /* and nothing gets out of hand */
  const sizes = files.map(f => fs.statSync(path.join(root, f)).size);
  assert.ok(Math.max(...sizes) < 120e3, 'no page over 120 kB');
  assert.ok(sizes.reduce((a, b) => a + b, 0) < 40e6, 'all pages together under 40 MB');
  assert.ok(files.length < 5000, `${files.length} pages`);
});

test('each page: its own canonical, the language of its folder, a title and description from the data, no duplicate titles', () => {
  const titles = new Map();
  for (const [url, h] of pages) {
    const f = fileOf(url), lang = f.slice(0, 2);
    assert.match(h, new RegExp(`^<!doctype html>\\n<html lang="${lang}">`), f);
    const canon = [...head(h).matchAll(/<link rel="canonical" href="([^"]+)">/g)].map(m => m[1]);
    assert.deepEqual(canon, [url], `${f}: one canonical, the page itself`);
    const title = /<title>([^<]{10,})<\/title>/.exec(h)?.[1];
    assert.ok(title, f);
    assert.ok(!titles.has(title), `${f} repeats the title of ${titles.get(title)}`);
    titles.set(title, f);
    assert.match(h, /<meta name="description" content="[^"]{30,}">/, f);
    assert.doesNotMatch(h, /<meta name="robots" content="[^"]*noindex/, f);
  }
});

test('hreflang: pairs only, reciprocal, self-referencing, with x-default; a page in one language has none', () => {
  let paired = 0;
  for (const [url, h] of pages) {
    const alt = alternates(h), f = fileOf(url);
    if (!alt.length) continue;
    paired++;
    const map = Object.fromEntries(alt);
    assert.deepEqual(Object.keys(map).sort(), ['en', 'ko', 'x-default'], f);
    assert.equal(map[f.slice(0, 2)], url, `${f} lists itself`);
    assert.equal(map['x-default'], map.en, f);
    for (const [l, target] of alt) {
      assert.ok(pages.has(target), `${f}: hreflang ${l} → ${target}, which is not a page`);
      assert.deepEqual(Object.fromEntries(alternates(pages.get(target))), map, `${target} does not point back to ${url}`);
    }
  }
  assert.ok(paired >= 1400, `${paired} paired pages`);
  /* the single-language sets: the exam-track problems are English only, the transcriptions Korean only */
  for (const [url, h] of pages) if (/\/(problems|topics)\//.test(url)) assert.equal(alternates(h).length, 0, url);
  const hidden = JSON.parse(/const EN_HIDDEN=new Set\((\[[^\]]*\])\)/.exec(read('index.html'))[1]);
  for (const k of hidden) for (const [url, h] of pages) if (url.includes(`/ko/olympiad/${k}/`)) assert.equal(alternates(h).length, 0, url);
});

test('structured data is BreadcrumbList only, matching the visible trail, and never the retired practice-problem markup', () => {
  for (const [url, h] of pages) {
    const blocks = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
    assert.equal(blocks.length, 1, url);
    const [ld] = blocks;
    assert.equal(ld['@type'], 'BreadcrumbList', url);
    const items = ld.itemListElement;
    assert.ok(items.length >= 2, url);
    items.forEach((it, i) => {
      assert.equal(it['@type'], 'ListItem'); assert.equal(it.position, i + 1); assert.ok(it.name, url);
      if (i === items.length - 1) assert.equal(it.item, undefined, `${url}: the last crumb is the page itself`);
      else assert.ok(it.item === ORIGIN + '/' || pages.has(it.item), `${url}: crumb ${it.item}`);
    });
    const nav = /<nav aria-label="[^"]+">([\s\S]*?)<\/nav>/.exec(h)[1];
    assert.equal([...nav.matchAll(/<a href="/g)].length, items.length - 1, `${url}: visible trail`);
    assert.doesNotMatch(h, /"@type":"(Quiz|Question|Answer|LearningResource|Course|FAQPage)"/, url);
    assert.doesNotMatch(h, /<script(?![^>]*(vendor\/katex|application\/ld\+json))/, `${url}: only KaTeX and JSON-LD scripts`);
  }
});

test('internal links lead to pages that exist', () => {
  for (const [url, h] of pages) for (const m of h.matchAll(/href="(\/(?:en|ko)\/[^"#?]*)/g)) {
    const target = ORIGIN + m[1];
    assert.ok(pages.has(target), `${url} links to ${m[1]}`);
  }
});

test('sitemaps: exactly the generated pages, each with a lastmod; alternates as on the pages; an index of all sitemaps; robots.txt names it', () => {
  const learn = read('sitemap-learn.xml'), oly = read('sitemap-olympiad.xml'), index = read('sitemap-index.xml');
  for (const [name, xml] of [['sitemap-learn.xml', learn], ['sitemap-olympiad.xml', oly], ['sitemap.xml', read('sitemap.xml')]]) {
    assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/, name);
    assert.ok(xml.trimEnd().endsWith('</urlset>'), name);
    const urls = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m => m[1]);
    assert.equal(urls.length, (xml.match(/<url>/g) || []).length, name);
    assert.ok(urls.length > 0 && urls.length <= 50000 && Buffer.byteLength(xml) < 50 * 1024 * 1024, name);
    for (const u of urls) {
      assert.match(u, /<loc>https:\/\/haslalab\.org\/[^<]*<\/loc>/, name);
      assert.match(u, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/, `${name}: ${u}`);
      assert.doesNotMatch(u, /[<>]&(?!amp;|lt;|gt;|quot;|apos;)/);
    }
    const locs = loc(xml);
    assert.equal(new Set(locs).size, locs.length, `${name}: no URL twice`);
    assert.ok(!locs.some(l => /404/.test(l)), `${name}: no 404 page`);
  }
  const listed = [...loc(learn), ...loc(oly)];
  assert.deepEqual([...listed].sort(), [...pages.keys()].sort(), 'the two sitemaps list exactly the generated pages');
  for (const m of oly.matchAll(/<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?<\/url>/g)) {
    const inMap = [...m[0].matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map(x => [x[1], x[2]]);
    assert.deepEqual(Object.fromEntries(inMap), Object.fromEntries(alternates(pages.get(m[1]))), m[1]);
  }
  assert.doesNotMatch(learn, /xhtml:link/, 'single-language pages: no alternates in the sitemap either');
  /* the index: every sitemap once, each with the newest lastmod it holds */
  assert.match(index, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<sitemapindex xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  const entries = [...index.matchAll(/<sitemap>\s*<loc>([^<]+)<\/loc>\s*<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>\s*<\/sitemap>/g)].map(m => [m[1], m[2]]);
  assert.deepEqual(entries.map(e => e[0]), ['sitemap.xml', 'sitemap-learn.xml', 'sitemap-olympiad.xml'].map(f => `${ORIGIN}/${f}`));
  for (const [u, d] of entries) {
    const dates = [...read(u.slice(ORIGIN.length + 1)).matchAll(/<lastmod>([^<]+)</g)].map(m => m[1]).sort();
    assert.equal(d, dates.pop(), u);
  }
  const robots = read('robots.txt');
  assert.match(robots, /^Sitemap: https:\/\/haslalab\.org\/sitemap-index\.xml$/m);
  assert.doesNotMatch(robots, /^Disallow: \/(en|ko|vendor)?\/?$/m, 'nothing the pages need is blocked');
});

test('the 404 page stays out of the index', () => {
  const h = read('404.html');
  assert.match(h, /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(h, /<link rel="canonical"/);
  for (const f of ['sitemap.xml', 'sitemap-learn.xml', 'sitemap-olympiad.xml']) assert.doesNotMatch(read(f), /404\.html/);
});

test('the 404 page sends an experiment link of a shared-simulator year to that simulator', () => {
  const js = read('404.html').match(/<script>([\s\S]*?)<\/script>/)[1];
  const go = (pathname, search = '') => { let to = null; new Function('location', js)({ pathname, search, hash: '', replace: u => { to = u; } }); return to; };
  assert.ok(fs.existsSync(path.join(root, 'sim/ipho2021_web.html')) && !fs.existsSync(path.join(root, 'sim/ipho2021_E1_web.html')));
  assert.equal(go('/sim/ipho2021_E1_web.html', '?lang=en'), '/sim/ipho2021_web.html?lang=en');
  assert.equal(go('/sim/ipho2021_E2_web.html'), '/sim/ipho2021_web.html');
  assert.equal(go('/sim/ipho2021_web.html'), null, 'the shared page itself is never sent on, so a missing one cannot loop');
  assert.equal(go('/pdf/IPhO_2021_E1_EN.pdf'), 'https://haslalab-pdf.haslalab.workers.dev/pdf/IPhO_2021_E1_EN.pdf');
});

test('the problem pages name the six competitions as the archive does', () => {
  const out = JSON.parse(run(['--input-type=module', '-e', `import {CONTEST_ABBR} from './tools/seo/build-problem-pages.mjs';
import {loadArchive} from './tools/seo/archive.mjs';
const {DATA} = loadArchive();
console.log(JSON.stringify(Object.keys(CONTEST_ABBR).map(k => [CONTEST_ABBR[k], DATA[k] && DATA[k].abbr])));`]));
  assert.equal(out.length, 6);
  for (const [mine, archive] of out) assert.equal(mine, archive);
});

test('a Korean transcription credits its source and links the official paper; a year page links the papers and its transcriptions', () => {
  const p = pages.get(`${ORIGIN}/ko/problems/eupho-2017-t1-t1/`);
  assert.match(p, /출처: EuPhO 2017 T1 \(<span lang="en">Oscillating rope<\/span>\)/);
  assert.match(p, /href="https:\/\/haslalab-pdf\.haslalab\.workers\.dev\/pdf\/EuPhO_2017_T1_EN\.pdf" hreflang="en"/);
  const y = pages.get(`${ORIGIN}/en/olympiad/ipho/2019/`);
  assert.match(y, /<title>IPhO 2019 problems and solutions \(Tel Aviv, Israel\) \| HaslaLab<\/title>/);
  assert.match(y, /Zero-length springs and slinky coils/);
  assert.match(y, /href="https:\/\/haslalab-pdf\.haslalab\.workers\.dev\/pdf\/IPhO_2019_T1_EN\.pdf"/);
  assert.match(y, /href="\/sim\/ipho2019_E1_web\.html\?lang=en">Run the simulator/);
  assert.match(y, /the links above lead to their papers/);
  assert.match(pages.get(`${ORIGIN}/ko/olympiad/eupho/2017/`), /href="\/ko\/problems\/eupho-2017-t1-t1\/" hreflang="ko"/);
});
