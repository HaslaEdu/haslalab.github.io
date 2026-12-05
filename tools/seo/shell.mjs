/* What every static SEO page shares: the HTML shell (canonical, hreflang pairs, Open Graph, BreadcrumbList JSON-LD),
   escaping, short descriptions, and the sitemap writer. Used by build-problem-pages.mjs and build-olympiad-pages.mjs. */
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';

export const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
export const ORIGIN = 'https://haslalab.org';
export const {stamp} = createRequire(import.meta.url)('./lastmod.cjs');
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
export const json = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
export const abs = p => ORIGIN + p;
/* plain text from text with $…$ math, for descriptions */
export const plain = t => String(t ?? '').replace(/\$\$?([^$]+)\$\$?/g, (m, x) => x.replace(/\\[a-zA-Z]+/g, ' ').replace(/[{}^_\\]/g, '')).replace(/\s+/g, ' ').trim();
export const clip = (s, n = 155) => { s = plain(s); return s.length > n ? s.slice(0, n - 3).replace(/[\s,·;:]+\S*$/, '') + '…' : s; };
export const SITE = {ko: '하슬라랩', en: 'HaslaLab'};
export const HOME = {ko: '하슬라랩', en: 'HaslaLab'};

/* BreadcrumbList: [[name, path]…]; the last crumb is the page itself and carries no URL (Google's guidance) */
export function breadcrumbLd(crumbs) {
  return {'@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, p], i) => ({
    '@type': 'ListItem', position: i + 1, name, ...(p && i < crumbs.length - 1 ? {item: abs(p)} : {})}))};
}
export const crumbNav = (crumbs, label) => `<nav aria-label="${esc(label)}">${crumbs.map(([name, p], i) => i < crumbs.length - 1 ? `<a href="${p}">${esc(name)}</a>` : `<span aria-current="page">${esc(name)}</span>`).join(' / ')}</nav>`;
const ldScript = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

const KATEX = `<link rel="stylesheet" href="/vendor/katex/katex.min.css">
<script defer src="/vendor/katex/katex.min.js"></script>
<script defer src="/vendor/katex/contrib/auto-render.min.js" onload="renderMathInElement(document.body,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],throwOnError:false})"></script>
`;

/* alternates: {ko: path, en: path} — only languages that really have this page; with one language there is none */
export function page({lang, title, desc, path: p, body, crumbs, alternates = null, math = false}) {
  const langs = alternates ? Object.keys(alternates) : [];
  const alt = langs.length > 1 ? [...langs.map(l => [l, alternates[l]]), ['x-default', alternates.en || alternates[langs[0]]]]
    .map(([l, h]) => `<link rel="alternate" hreflang="${l}" href="${abs(h)}">`).join('\n') + '\n' : '';
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${abs(p)}">
${alt}<meta property="og:type" content="website">
<meta property="og:site_name" content="HaslaLab">
<meta property="og:locale" content="${lang === 'ko' ? 'ko_KR' : 'en_US'}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${abs(p)}">
<meta property="og:image" content="${ORIGIN}/og.png">
<link rel="icon" href="/logo/brand/haslalab-light.svg" type="image/svg+xml">
${math ? KATEX : ''}${crumbs ? ldScript(breadcrumbLd(crumbs)) + '\n' : ''}<style>
:root{color-scheme:light dark;--ink:#263247;--muted:#657187;--line:#d5dbe6;--paper:#fbfcfd;--accent:#7059a4}
@media(prefers-color-scheme:dark){:root{--ink:#ebe8f5;--muted:#aca6bd;--line:#3b344d;--paper:#111017;--accent:#bca0ed}}
body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.7 system-ui,-apple-system,"Segoe UI",Roboto,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;overflow-wrap:anywhere}
main{max-width:760px;margin:auto;padding:24px 16px 48px}a{color:var(--accent)}nav{font-size:14px;color:var(--muted)}h1{font-size:1.45rem;line-height:1.35;margin:10px 0 6px}
h2{font-size:1.1rem;margin:28px 0 6px;padding-top:12px;border-top:1px solid var(--line)}h3{font-size:1rem;margin:18px 0 4px}
.meta{color:var(--muted);font-size:14px}.q{margin:18px 0}ol.ch{padding-left:1.4em}ol.ch li{margin:6px 0}
details{margin:12px 0;border:1px solid var(--line);border-radius:10px;padding:10px 14px}summary{cursor:pointer;font-weight:600}
.cta{display:inline-block;margin:18px 0;padding:11px 18px;border-radius:10px;background:var(--accent);color:#fff;text-decoration:none;font-weight:650}
figure{margin:12px 0;text-align:center}figure img{max-width:100%;height:auto;background:#fff;border-radius:6px}.note{font-size:12.5px;color:var(--muted);margin-top:28px}
ul.list{padding-left:1.2em}ul.list li{margin:4px 0}.katex-display{overflow-x:auto;overflow-y:hidden}
ul.rows{list-style:none;padding:0;margin:0}ul.rows li{padding:8px 0;border-bottom:1px dotted var(--line)}
.k{font:13px ui-monospace,Consolas,monospace;color:var(--muted);margin-right:6px}.lk{font-size:14px}.lk a{white-space:nowrap}.d{font-size:14px;color:var(--muted);margin:2px 0 0}
dl.facts{display:grid;grid-template-columns:max-content 1fr;gap:2px 14px;font-size:14px;margin:10px 0}dl.facts dt{color:var(--muted)}dl.facts dd{margin:0}
</style>
</head>
<body><main>
${body}
</main></body>
</html>
`;
}

/* a sitemap: urls = [{path, alternates?}], dates = Map(path → YYYY-MM-DD) */
export function sitemap(urls, dates) {
  const xhtml = urls.some(u => u.alternates);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${xhtml ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : ''}>
${urls.map(u => {
    const a = u.alternates && Object.keys(u.alternates).length > 1
      ? [...Object.entries(u.alternates), ['x-default', u.alternates.en]].map(([l, h]) => `\n    <xhtml:link rel="alternate" hreflang="${l}" href="${abs(h)}"/>`).join('') : '';
    return `  <url>\n    <loc>${esc(abs(u.path))}</loc>\n    <lastmod>${dates.get(u.path)}</lastmod>${a}\n  </url>`;
  }).join('\n')}
</urlset>
`;
}

/* write or --check a set of generated files; owned directories may hold nothing else */
export function emit(files, {owned = [], check = false, label = 'pages'} = {}) {
  if (check) {
    const stale = [...files].filter(([f, v]) => !fs.existsSync(path.join(root, f)) || fs.readFileSync(path.join(root, f), 'utf8') !== v).map(([f]) => f);
    for (const dir of owned) for (const f of walk(dir)) if (!files.has(f)) stale.push(f + ' (no longer generated)');
    return stale;
  }
  for (const dir of owned) fs.rmSync(path.join(root, dir), {recursive: true, force: true});
  for (const [f, v] of files) { fs.mkdirSync(path.dirname(path.join(root, f)), {recursive: true}); fs.writeFileSync(path.join(root, f), v); }
  return [];
}
export function walk(dir) {
  const out = [], abs = path.join(root, dir);
  if (!fs.existsSync(abs)) return out;
  for (const e of fs.readdirSync(abs, {withFileTypes: true})) {
    const rel = dir + '/' + e.name;
    if (e.isDirectory()) out.push(...walk(rel)); else out.push(rel);
  }
  return out;
}
