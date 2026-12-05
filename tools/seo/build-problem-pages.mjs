/* One static, indexable page per Learn problem, so a search for a problem can land on it: the site itself is a single page
   with hash routes, which a crawler cannot index one by one.
     /en/problems/<id>/  the exam-track problems (AP Physics 1 · 2 · C: Mechanics, JEE Main, F=ma, USAPhO), written by
                         HaslaLab in English only (practice/track/*.json)
     /ko/problems/<id>/  the competition problems transcribed in Korean (EuPhO, BAUPC, Eötvös, Physics Cup, WoPhO, OPhO);
                         the repository holds only these Korean transcriptions, the originals exist as the official PDFs
                         (linked from each page), so there is no English page to pair them with
     /en/topics/<area>/  the exam-track problems grouped by the Learn topic each one is filed under (its `unit`)
   plus an index page per language and sitemap-learn.xml. A page exists in one language only, so none carries hreflang.
   Each page links into the interactive practice page (hints, grading, the AI tutor).
   usage: node tools/seo/build-problem-pages.mjs [--check] — normally through tools/seo/build.mjs */
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {root, ORIGIN, esc, json, clip, page, sitemap, stamp, emit, crumbNav} from './shell.mjs';

/* the math stays as $…$ and is typeset in the browser by KaTeX's auto-render (pre-rendering it made the pages four
   times larger); a reader without script sees the LaTeX itself */
export const mathHtml = text => esc(text);
const paras = t => String(t ?? '').split(/\n{2,}/).map(p => `<p>${mathHtml(p).replace(/\n/g, '<br>')}</p>`).join('');
const describe = t => clip(t, 155);
/* the archive's short names of the six competitions (index.html DATA[key].abbr; a test keeps them equal) */
export const CONTEST_ABBR = {eotvos: 'Eötvös', opho: 'OPhO', wopho: 'WoPhO', baupc: 'BAUPC', physcup: 'Physics Cup', eupho: 'EuPhO'};
/* the topic hubs: Learn areas with enough exam-track problems to be worth a page */
export const HUB_MIN = 15;

const T = {
  en: {site: 'HaslaLab', all: 'Practice problems', solve: 'Solve it on HaslaLab and have your answer checked →', hints: 'Hints', hint: 'Hint',
    solution: 'Solution', answer: 'Answer', step: 'Step', topic: 'Topic', topics: 'Problems by topic', crumb: 'Breadcrumb',
    orig: 'Original problem written by HaslaLab in the style of the exam. AP and Advanced Placement are trademarks of College Board; F=ma and USAPhO are run by the AAPT; JEE Main is run by the NTA. HaslaLab is not affiliated with any of them.',
    indexTitle: 'Physics practice problems: AP Physics 1, 2, C, JEE Main, F=ma and USAPhO', indexLede: 'Original problems written in the style of each exam, with hints and worked solutions. On HaslaLab your answer is graded as soon as you submit it, and an AI tutor can help when you are stuck.'},
  ko: {site: '하슬라랩', all: '대회 문제', solve: '하슬라랩에서 풀고 스스로 채점하기 →', crumb: '이동 경로', olympiad: '물리 올림피아드',
    orig: '각 대회의 공식 문제를 하슬라랩이 문항별로 옮겨 적고 번역한 것입니다. 원문과 다르면 공식 PDF를 기준으로 하세요.',
    source: '출처', paper: '문제지', sol: '해설', langs: {en: '영어', ko: '한국어', hu: '헝가리어'},
    indexTitle: '물리 대회 기출 문제: EuPhO · BAUPC · Eötvös · Physics Cup · WoPhO · OPhO', indexLede: '유럽 물리올림피아드와 여러 국제 물리 대회의 본선 문제를 문항마다 글과 그림으로 옮겨 적었습니다. 하슬라랩에서 풀고 풀이를 보며 스스로 채점합니다.'}
};

function learnAreas() {
  const P = createRequire(import.meta.url)(path.join(root, 'learn-path.js'));
  return P.AREAS;
}

export function build() {
  const files = new Map(), urls = [];
  const add = (p, html) => { files.set(p.slice(1) + 'index.html', html); urls.push({path: p, html}); };
  const areas = learnAreas(), areaOf = Object.fromEntries(areas.map(a => [a.key, a]));
  const subOf = u => { const [a, s] = String(u).split('/'); return {area: areaOf[a], sub: areaOf[a]?.subtopics.find(x => x.key === s)}; };

  /* exam tracks, in English */
  const tracks = json('practice/tracks.json').tracks, t = T.en;
  const all = [];
  for (const tr of tracks) for (const [i, it] of json(`practice/track/${tr.key}.json`).items.entries()) all.push({tr, it, i});
  const hubAreas = areas.filter(a => all.filter(x => x.it.unit.split('/')[0] === a.key).length >= HUB_MIN);
  const hubPath = a => `/en/topics/${a.key}/`;
  const index = [];
  for (const tr of tracks) {
    const group = [];
    for (const {it, i} of all.filter(x => x.tr === tr)) {
      const syl = tr.syl.find(u => u.key === it.syl), p = `/en/problems/${it.id}/`;
      const title = `${tr.name.en} · ${syl.name.en} — practice problem ${i + 1}`;
      const solve = `${ORIGIN}/?lang=en#/learn/practice?item=${it.id}`;
      const {area, sub} = subOf(it.unit), hub = area && hubAreas.includes(area);
      const crumbs = [[t.site, '/'], [t.all, '/en/problems/'], ...(hub ? [[area.name.en, hubPath(area)]] : []), [title, p]];
      const body = `${crumbNav(crumbs, t.crumb)}
<h1>${esc(title)}</h1><p class="meta">${esc(tr.name.en)} · ${esc(syl.name.en)} · ${t.step} ${it.step}${sub ? ` · ${t.topic}: ${hub ? `<a href="${hubPath(area)}#${sub.key}">${esc(sub.name.en)}</a>` : esc(sub.name.en)}` : ''}</p>
<div class="q">${paras(it.q)}</div>
${it.type === 'mc' ? `<ol class="ch" type="A">${it.choices.map(c => `<li>${mathHtml(c)}</li>`).join('')}</ol>` : ''}
<a class="cta" href="${solve}">${t.solve}</a>
<details><summary>${t.hints}</summary>${it.hints.map((h, k) => `<p><b>${t.hint} ${k + 1}.</b> ${mathHtml(h)}</p>`).join('')}</details>
<details><summary>${t.solution}</summary>${paras(it.sol)}<p><b>${t.answer}:</b> ${it.type === 'mc' ? 'ABCDE'[it.answer] + '. ' + mathHtml(it.choices[it.answer]) : esc(`${it.answer.value} ${it.answer.unit}`.trim())}</p></details>
<p class="note">${t.orig}</p>`;
      add(p, page({lang: 'en', title: `${title} | HaslaLab`, desc: describe(it.q), path: p, body, crumbs, math: true}));
      group.push(`<li><a href="${p}">${esc(syl.name.en)} · ${i + 1}</a> <span class="meta">${t.step} ${it.step}</span></li>`);
    }
    index.push(`<h2 id="${tr.key}">${esc(tr.name.en)}</h2><p class="meta">${esc(tr.blurb.en)}</p><ul class="list">${group.join('')}</ul>`);
  }
  {
    const crumbs = [[t.site, '/'], [t.all, '/en/problems/']];
    add('/en/problems/', page({lang: 'en', title: `${t.indexTitle} | HaslaLab`, desc: t.indexLede, path: '/en/problems/', crumbs,
      body: `${crumbNav(crumbs, t.crumb)}<h1>${t.indexTitle}</h1><p>${t.indexLede}</p>
<p class="lk"><a href="/en/topics/">${t.topics}</a> · <a href="/en/olympiad/">Physics olympiad past papers</a></p>${index.join('')}<p class="note">${t.orig}</p>`}));
  }

  /* topic hubs: the same problems, by the Learn topic each is filed under */
  {
    const hubsCrumbs = [[t.site, '/'], [t.topics, '/en/topics/']];
    const cards = [];
    for (const a of hubAreas) {
      const items = all.filter(x => x.it.unit.split('/')[0] === a.key), p = hubPath(a);
      const trackNames = [...new Set(items.map(x => x.tr.name.en))];
      const subs = a.subtopics.map(s => [s, items.filter(x => x.it.unit === `${a.key}/${s.key}`)]).filter(([, xs]) => xs.length);
      const lede = `${items.length} problems written by HaslaLab in the style of ${trackNames.join(', ')}, filed by topic. Each has hints and a worked solution, and HaslaLab grades your answer when you submit it.`;
      const crumbs = [...hubsCrumbs, [a.name.en, p]];
      const body = `${crumbNav(crumbs, t.crumb)}<h1>${esc(a.name.en)} practice problems</h1><p>${esc(lede)}</p>
<p class="lk">${subs.map(([s, xs]) => `<a href="#${s.key}">${esc(s.name.en)} (${xs.length})</a>`).join(' · ')}</p>
${subs.map(([s, xs]) => `<h2 id="${s.key}">${esc(s.name.en)}</h2><ul class="list">${xs.map(({tr, it, i}) => `<li><a href="/en/problems/${it.id}/">${esc(tr.name.en)} · ${esc(tr.syl.find(u => u.key === it.syl).name.en)} · ${i + 1}</a> <span class="meta">${t.step} ${it.step}</span></li>`).join('')}</ul>`).join('\n')}
<p class="note">${t.orig}</p>`;
      add(p, page({lang: 'en', title: `${a.name.en} practice problems: ${items.length} with worked solutions | HaslaLab`,
        desc: clip(`${lede} Topics: ${subs.map(([s, xs]) => `${s.name.en} (${xs.length})`).join(', ')}.`), path: p, body, crumbs}));
      cards.push(`<li><a href="${p}"><b>${esc(a.name.en)}</b></a> <span class="meta">${items.length} problems</span><p class="d">${subs.map(([s]) => esc(s.name.en)).join(' · ')}</p></li>`);
    }
    const lede = `The ${all.length} exam-track practice problems on HaslaLab, grouped by topic: ${hubAreas.map(a => a.name.en.toLowerCase()).join(', ')}.`;
    add('/en/topics/', page({lang: 'en', title: 'Physics practice problems by topic | HaslaLab', desc: clip(lede), path: '/en/topics/', crumbs: hubsCrumbs,
      body: `${crumbNav(hubsCrumbs, t.crumb)}<h1>Physics practice problems by topic</h1><p>${esc(lede)}</p><ul class="rows">${cards.join('')}</ul><p class="note"><a href="/en/problems/">All practice problems by exam →</a></p>`}));
  }

  /* competition problems, transcribed in Korean */
  const k = T.ko, contests = json('practice/contests.json').contests, kindex = [];
  for (const c of contests) {
    const file = `practice/contest/${c.key}.json`;
    if (!fs.existsSync(path.join(root, file))) continue;
    const items = json(file).items, group = [], papers = Object.fromEntries(c.problems.map(p => [p.id, p]));
    const abbr = CONTEST_ABBR[c.key] || c.name.en;
    for (const it of items) {
      const slug = it.id.replace(/~/g, '-').toLowerCase(), p = `/ko/problems/${slug}/`;
      const title = `${c.name.ko} ${it.year} ${it.key}${it.title ? ' · ' + it.title : ''}`;
      const text = it.b.filter(b => b.t).map(b => b.t).join('\n\n');
      const crumbs = [[k.site, '/'], [k.olympiad, '/ko/olympiad/'], [abbr, `/ko/olympiad/${c.key}/`], [String(it.year), `/ko/olympiad/${c.key}/${it.year}/`], [`${it.key}${it.title ? ' · ' + it.title : ''}`, p]];
      const src = papers[it.pdf] || {};
      const docLinks = (label, m) => Object.keys(m || {}).length ? `${label}: ${Object.entries(m).map(([l, u]) => `<a href="${esc(u)}" hreflang="${l}" rel="noopener">${esc(k.langs[l] || l)}</a>`).join(' · ')}` : '';
      const source = [docLinks(k.paper, src.papers), docLinks(k.sol, src.sols)].filter(Boolean).join(' | ');
      const body = `${crumbNav(crumbs, k.crumb)}
<h1>${esc(title)}</h1><p class="meta">${esc(c.name.ko)} · ${it.year} · ${it.key}</p>
<div class="q">${it.b.map(b => b.f ? `<figure><img src="/practice/contest/fig/${encodeURIComponent(b.f)}" width="${b.w}" height="${b.h}" alt="" loading="lazy"></figure>` : paras(b.t)).join('')}</div>
<a class="cta" href="${ORIGIN}/?lang=ko#/learn/practice?mode=contest">${k.solve}</a>
${source ? `<p class="lk">${k.source}: ${esc(abbr)} ${it.year} ${esc(src.key || '')}${src.title ? ` (<span lang="${src.papers?.en ? 'en' : 'und'}">${esc(src.title)}</span>)` : ''} — ${source}</p>` : ''}
<p class="note">${k.orig}</p>`;
      add(p, page({lang: 'ko', title: `${title} | 하슬라랩`, desc: describe(text), path: p, body, crumbs, math: true}));
      group.push(`<li><a href="${p}">${it.year} ${esc(it.key)}${it.title ? ' · ' + esc(it.title) : ''}</a></li>`);
    }
    kindex.push(`<h2 id="${c.key}">${esc(c.name.ko)}</h2><p class="meta"><a href="/ko/olympiad/${c.key}/">${esc(abbr)} 연도별 문제지와 해설 →</a></p><ul class="list">${group.join('')}</ul>`);
  }
  {
    const crumbs = [[k.site, '/'], [k.all, '/ko/problems/']];
    add('/ko/problems/', page({lang: 'ko', title: `${k.indexTitle} | 하슬라랩`, desc: k.indexLede, path: '/ko/problems/', crumbs,
      body: `${crumbNav(crumbs, k.crumb)}<h1>${k.indexTitle}</h1><p>${k.indexLede}</p><p class="lk"><a href="/ko/olympiad/">물리 올림피아드 연도별 기출 문제와 해설 →</a></p>${kindex.join('')}<p class="note">${k.orig}</p>`}));
  }

  const {dates, manifest, file} = stamp('learn', urls.map(u => [u.path, u.html]));
  files.set(file, manifest);
  files.set('sitemap-learn.xml', sitemap(urls, dates));
  return files;
}

export const OWNED = ['en/problems', 'ko/problems', 'en/topics'];

if (import.meta.url === `file://${process.argv[1]}`) {
  const files = build(), check = process.argv.includes('--check');
  const stale = emit(files, {owned: OWNED, check});
  if (stale.length) { console.error(`${stale.length} problem pages are stale (${stale.slice(0, 3).join(', ')}…): run node tools/seo/build.mjs`); process.exit(1); }
  console.log(check ? 'problem pages up to date' : 'pages', files.size);
}
