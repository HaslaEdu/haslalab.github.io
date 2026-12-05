/* Static landing pages for the physics competition archive, in Korean and English:
     /<lang>/olympiad/                     every physics competition, by scope
     /<lang>/olympiad/<competition>/       its years, with the papers of years that have no page of their own
     /<lang>/olympiad/<competition>/<year>/ one year: its problems by name, links to the papers and solutions already in
                                           the archive, the simulators, the Korean problem-by-problem transcriptions
   plus sitemap-olympiad.xml. Everything comes from the archive data (archive.mjs); no text is written for a page that
   the data does not give. A year gets its own page only when the data names at least one of its problems; competitions
   the English site hides (EN_HIDDEN) get Korean pages only, so they carry no hreflang.
   usage: node tools/seo/build-olympiad-pages.mjs [--check] — normally through tools/seo/build.mjs */
import fs from 'node:fs';
import path from 'node:path';
import {root, esc, json, clip, page, sitemap, stamp, emit, crumbNav} from './shell.mjs';
import {physicsCompetitions} from './archive.mjs';

const LANG_NAMES = {
  en: {en: 'English', ko: 'Korean', hu: 'Hungarian', ru: 'Russian', zh: 'Chinese', ja: 'Japanese', de: 'German', pl: 'Polish', ro: 'Romanian',
    vi: 'Vietnamese', pt: 'Portuguese', es: 'Spanish', fr: 'French', it: 'Italian', et: 'Estonian', az: 'Azerbaijani', uz: 'Uzbek', hi: 'Hindi',
    as: 'Assamese', bn: 'Bengali', gu: 'Gujarati', kn: 'Kannada', ml: 'Malayalam', mr: 'Marathi', or: 'Odia', pa: 'Punjabi', ta: 'Tamil', te: 'Telugu', ur: 'Urdu', id: 'Indonesian'},
  ko: {en: '영어', ko: '한국어', hu: '헝가리어', ru: '러시아어', zh: '중국어', ja: '일본어', de: '독일어', pl: '폴란드어', ro: '루마니아어',
    vi: '베트남어', pt: '포르투갈어', es: '스페인어', fr: '프랑스어', it: '이탈리아어', et: '에스토니아어', az: '아제르바이잔어', uz: '우즈베크어', hi: '힌디어',
    as: '아삼어', bn: '벵골어', gu: '구자라트어', kn: '칸나다어', ml: '말라얄람어', mr: '마라티어', or: '오리야어', pa: '펀자브어', ta: '타밀어', te: '텔루구어', ur: '우르두어', id: '인도네시아어'}};
const ORDER = ['en', 'ko'];
const langOrder = (a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99) || a.localeCompare(b);
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

const L = {
  en: {crumb: 'Breadcrumb', olympiad: 'Physics olympiads', theory: 'Theory', papers: 'Papers', experiments: 'Experimental problems', problems: 'Problems',
    named: 'Problems in these papers', transcripts: 'Korean transcriptions, problem by problem', transcriptsNote: 'Each problem typed out in Korean with its figures (Korean only).',
    paper: 'Paper', sol: 'Solution', withSol: 'Paper with solutions', run: 'Run the simulator', simTheory: 'theory problem on a simulator',
    open: (a, y) => `Open ${a}${y ? ' ' + y : ''} in the HaslaLab archive →`, official: 'Official website', scope: 'Scope', since: 'First held',
    years: 'Years in the archive', comp: 'Competition', hostL: 'Host', stageOf: 'Part of', stages: 'Also in the archive',
    scopes: {international: 'International', regional: 'Regional', national: 'National'},
    paperLabel: (k, round) => round ? `Theory paper (${round} round)` : /^T$/.test(k) ? 'Theory paper' : /^T\d+$/.test(k) ? `Theory problem ${k.slice(1)}` : `Paper ${k}`,
    credit: (c, src) => `Problems and solutions are the work of the ${c.full.en} organisers and their authors; the links above lead to their papers${src ? `, as published at ${src}` : ''}. Where a Korean version is linked next to the original, the original paper is authoritative.`,
    yearTitle: (c, y) => `${c.abbr} ${y.year} problems and solutions${y.host?.en ? ` (${y.host.en})` : ''}`,
    compTitle: c => `${c.full.en.includes(c.abbr) ? c.full.en : `${c.abbr} — ${c.full.en}`}: past problems and solutions by year`,
    indexTitle: 'Physics olympiad past papers and solutions',
    indexLede: (n, y) => `${n} physics competitions and ${y} years of papers in the HaslaLab archive: theory and experimental problems, official solutions where they are published, Korean versions and browser simulators of the experiments.`,
    counts: (t, e, n) => [t && `${t} theory paper${t > 1 ? 's' : ''}`, n && `${n} named problem${n > 1 ? 's' : ''}`, e && `${e} experimental`].filter(Boolean).join(' · '),
    prev: 'Earlier year', next: 'Later year'},
  ko: {crumb: '이동 경로', olympiad: '물리 올림피아드', theory: '이론', papers: '시험지', experiments: '실험 문제', problems: '문제',
    named: '시험지에 실린 문제', transcripts: '문항별 한국어 전사', transcriptsNote: '문제를 그림과 함께 한 문항씩 한국어로 옮겨 적었습니다.',
    paper: '문제지', sol: '해설', withSol: '문제·해설 합본', run: '시뮬레이터 실행', simTheory: '시뮬레이터로 푸는 이론 문제',
    open: (a, y) => `하슬라랩 아카이브에서 ${a}${y ? ' ' + y : ''} 열기 →`, official: '공식 웹사이트', scope: '범위', since: '첫 대회',
    years: '아카이브의 연도', comp: '대회', hostL: '개최지', stageOf: '상위 대회', stages: '함께 보기',
    scopes: {international: '국제 대회', regional: '지역 대회', national: '국가 대회'},
    paperLabel: (k, round) => round ? `이론 시험지 (${round === 'open' ? '오픈' : round === 'invitational' ? '초청' : round})` : /^T$/.test(k) ? '이론 시험지' : /^T\d+$/.test(k) ? `이론 ${k.slice(1)}번` : `시험지 ${k}`,
    credit: (c, src) => `문제와 해설은 ${c.full.ko} 주최 측과 출제자의 저작물입니다. 위 링크는 그 문제지${src ? `(출처: ${src})` : ''}로 이어집니다. 원문 옆에 한국어본이 있으면, 둘이 다를 때는 원문을 기준으로 하세요.`,
    yearTitle: (c, y) => `${c.full.ko.includes(c.abbr) ? `${c.full.ko} ${y.year}` : `${c.abbr} ${y.year} ${c.full.ko}`} 기출 문제와 해설${y.host?.ko ? ` (${y.host.ko})` : ''}`,
    compTitle: c => `${c.full.ko.includes(c.abbr) ? c.full.ko : `${c.abbr} ${c.full.ko}`} 연도별 기출 문제와 해설`,
    indexTitle: '물리 올림피아드 기출 문제와 해설',
    indexLede: (n, y) => `하슬라랩 아카이브에 있는 물리 대회 ${n}개, ${y}개 연도의 문제지입니다. 이론·실험 문제와 공개된 해설, 한국어본, 실험 문제의 브라우저 시뮬레이터로 이어집니다.`,
    counts: (t, e, n) => [t && `이론 시험지 ${t}`, n && `문제 ${n}`, e && `실험 ${e}`].filter(Boolean).join(' · '),
    prev: '이전 연도', next: '다음 연도'}};
const SITE = {ko: '하슬라랩', en: 'HaslaLab'};

/* the Korean problem-by-problem transcriptions (practice/contest/*.json) by competition and year */
export function transcriptions() {
  const out = new Map();
  for (const c of json('practice/contests.json').contests) {
    const file = `practice/contest/${c.key}.json`;
    if (!fs.existsSync(path.join(root, file))) continue;
    for (const it of json(file).items) {
      const k = `${c.key}/${it.year}`;
      if (!out.has(k)) out.set(k, []);
      out.get(k).push({key: it.key, title: it.title, paper: it.pdf.split('-').slice(2).join('-'), slug: it.id.replace(/~/g, '-').toLowerCase()});
    }
  }
  return out;
}

const hasName = t => !!(t && (t.en || t.ko));
export const yearHasPage = y => y.papers.some(p => hasName(p.title)) || y.named.length > 0 || y.experiments.some(e => !e.generic && hasName(e.title)) || y.transcripts.length > 0;

function links(lang, p, t) {
  const n = LANG_NAMES[lang], out = [];
  const row = (label, m) => {
    const ls = Object.keys(m).sort(langOrder);
    if (ls.length) out.push(`${label}: ${ls.map(l => `<a href="${esc(m[l])}" hreflang="${l}" rel="noopener">${esc(n[l] || l)}</a>`).join(' · ')}`);
  };
  if (p.sim) out.push(`<a href="${esc(p.sim)}${p.sim.includes('?') ? '&amp;' : '?'}lang=${lang}">${t.run}</a>`);
  row(p.withSolutions ? t.withSol : t.paper, p.paper);
  row(t.sol, p.sol);
  return out.length ? `<div class="lk">${out.join(' <span aria-hidden="true">|</span> ')}</div>` : '';
}
const titleIn = (lang, t) => lang === 'ko' ? t.ko || t.en : t.en || t.ko;
const spanTitle = (lang, t) => { const s = titleIn(lang, t); return lang === 'ko' && !t.ko && t.en ? `<span lang="en">${esc(s)}</span>` : esc(s); };
/* a description from the data: "lead. Label: a, b, c. Label: d…" — whole titles only, never cut inside one */
function fit(lead, segs, tail, n, lang) {
  let out = lead + (lang === 'ko' ? ' ' : '. ');
  let first = true;
  for (const [label, items] of segs) {
    if (!items.length) continue;
    let part = (first ? '' : ' ') + `${label}: `, added = 0;
    for (const it of items) {
      const next = part + (added ? ', ' : '') + it;
      if ((out + next).length > n - 1) break;
      part = next; added++;
    }
    if (!added) break;
    out += part + (added < items.length ? '…' : '.');
    first = false;
    if (added < items.length) return out;
  }
  if (first) out = lead + '.';
  return tail && (out + ' ' + tail).length <= n ? out + ' ' + tail : out;
}

export function build() {
  const comps = physicsCompetitions(), tr = transcriptions();
  for (const c of comps) {
    for (const y of c.years) y.transcripts = tr.get(`${c.key}/${y.year}`) || [];
    /* a year with transcriptions always has a page, even if none of its papers can be linked */
    for (const [k, items] of tr) {
      const [ck, yr] = k.split('/');
      if (ck === c.key && !c.years.some(y => y.year === yr)) c.years.push({year: yr, host: null, source: '', papers: [], named: [], experiments: [], transcripts: items});
    }
    c.years.sort((a, b) => parseFloat(b.year.replace('-', '.')) - parseFloat(a.year.replace('-', '.')));
    c.langs = c.enHidden ? ['ko'] : ['ko', 'en'];
  }
  const byKey = Object.fromEntries(comps.map(c => [c.key, c]));
  const files = new Map(), urls = [];
  const add = (lang, p, html, alternates) => { files.set(p.slice(1) + 'index.html', html); urls.push({path: p, alternates, html}); };
  const alt = (c, p) => c.langs.length > 1 ? Object.fromEntries(c.langs.map(l => [l, p(l)])) : null;
  const P = {index: l => `/${l}/olympiad/`, comp: (l, c) => `/${l}/olympiad/${c.key}/`, year: (l, c, y) => `/${l}/olympiad/${c.key}/${y.year}/`};

  for (const lang of ['ko', 'en']) {
    const t = L[lang], list = comps.filter(c => c.langs.includes(lang));
    const totalYears = list.reduce((n, c) => n + c.years.length, 0);
    /* index */
    {
      const crumbs = [[SITE[lang], '/'], [t.olympiad, P.index(lang)]];
      const sections = ['international', 'regional', 'national'].map(s => {
        const cs = list.filter(c => c.scope === s);
        if (!cs.length) return '';
        return `<h2>${t.scopes[s]}</h2><ul class="rows">${cs.map(c => `<li><a href="${P.comp(lang, c)}"><b>${esc(c.abbr)}</b></a> ${c.abbr !== c.full[lang] ? esc(c.full[lang]) : ''}<p class="d">${esc(c.scopeLabel[lang])} · ${t.since} ${c.since} · ${t.years} ${c.years.length}</p></li>`).join('')}</ul>`;
      }).join('');
      const body = `${crumbNav(crumbs, t.crumb)}<h1>${t.indexTitle}</h1><p>${esc(t.indexLede(list.length, totalYears))}</p>${sections}
<p class="note"><a href="/${lang}/problems/">${lang === 'ko' ? '문항별로 읽는 대회 문제 →' : 'Practice problems with worked solutions →'}</a></p>`;
      const desc = lang === 'ko'
        ? fit(`물리 대회 ${list.length}개, ${totalYears}개 연도의 기출 문제지와 해설.`, [['대회', list.map(c => c.abbr)]], '', 120, 'ko')
        : fit(`Past papers and solutions of ${list.length} physics competitions, ${totalYears} years in all`, [['Including', list.map(c => c.abbr)]], '', 155, 'en');
      add(lang, P.index(lang), page({lang, title: `${t.indexTitle} | ${SITE[lang]}`, desc, path: P.index(lang), body, crumbs, alternates: {ko: P.index('ko'), en: P.index('en')}}),
        {ko: P.index('ko'), en: P.index('en')});
    }
    for (const c of list) {
      const compCrumbs = [[SITE[lang], '/'], [t.olympiad, P.index(lang)], [c.abbr, P.comp(lang, c)]];
      const facts = `<dl class="facts"><dt>${t.comp}</dt><dd>${esc(c.full[lang])}</dd><dt>${t.scope}</dt><dd>${esc(c.scopeLabel[lang])}</dd><dt>${t.since}</dt><dd>${c.since}</dd>${c.official ? `<dt>${t.official}</dt><dd><a href="${esc(c.official)}" rel="noopener">${esc(host(c.official))}</a></dd>` : ''}${
        c.parent && byKey[c.parent]?.langs.includes(lang) ? `<dt>${t.stageOf}</dt><dd><a href="${P.comp(lang, byKey[c.parent])}">${esc(byKey[c.parent].abbr)}</a></dd>` : ''}${
        (() => { const kids = list.filter(k => k.parent === c.key); return kids.length ? `<dt>${t.stages}</dt><dd>${kids.map(k => `<a href="${P.comp(lang, k)}">${esc(k.abbr)}</a>`).join(' · ')}</dd>` : ''; })()}</dl>`;
      const paged = c.years.filter(yearHasPage);
      /* competition page */
      {
        const rows = c.years.map(y => {
          const has = yearHasPage(y);
          const count = t.counts(y.papers.length, y.experiments.filter(e => !e.generic).length, y.named.length + y.transcripts.length);
          const head = has ? `<a href="${P.year(lang, c, y)}"><b>${esc(c.abbr)} ${esc(y.year)}</b></a>` : `<b>${esc(c.abbr)} ${esc(y.year)}</b>`;
          const inline = has ? '' : [...y.papers, ...y.experiments].map(p => {
            const name = hasName(p.title) ? spanTitle(lang, p.title) : esc(y.experiments.includes(p) ? p.key : t.paperLabel(p.key, p.round));
            return `<p class="d">${name}</p>${links(lang, p, t)}`;
          }).join('');
          return `<li>${head}${y.host?.[lang] ? ` <span class="meta">${esc(y.host[lang])}</span>` : ''}${count ? `<p class="d">${esc(count)}</p>` : ''}${inline}</li>`;
        }).join('');
        const first = c.years[c.years.length - 1].year, last = c.years[0].year;
        const nT = c.years.reduce((n, y) => n + y.papers.length, 0), nE = c.years.reduce((n, y) => n + y.experiments.filter(e => !e.generic).length, 0);
        const langsAvail = [...new Set(c.years.flatMap(y => [...y.papers, ...y.experiments].flatMap(p => [...Object.keys(p.paper), ...Object.keys(p.sol)])))].sort(langOrder);
        const name = c.full[lang].includes(c.abbr) ? c.full[lang] : lang === 'ko' ? `${c.full.ko}(${c.abbr})` : `${c.full.en} (${c.abbr})`;
        const span = first === last ? first : lang === 'ko' ? `${first}–${last}년` : `from ${first} to ${last}`;
        const desc = lang === 'ko'
          ? fit(`${name} ${span} 기출: ${c.years.length}개 연도, 시험지 ${nT}${nE ? `, 실험 문제 ${nE}` : ''}`, [], `${langsAvail.slice(0, 3).map(l => LANG_NAMES.ko[l] || l).join('·')} 문제지와 해설.`, 120, 'ko')
          : fit(`${name} papers ${span}: ${c.years.length} year${c.years.length === 1 ? '' : 's'}, ${nT} paper${nT === 1 ? '' : 's'}${nE ? ` and ${nE} experimental problem${nE === 1 ? '' : 's'}` : ''}, with solutions where published`, [], `Languages: ${langsAvail.slice(0, 3).map(l => LANG_NAMES.en[l] || l).join(', ')}.`, 155, 'en');
        const src = [...new Set(c.years.map(y => host(y.source)).filter(Boolean))].slice(0, 3).join(', ');
        const body = `${crumbNav(compCrumbs, t.crumb)}<h1>${esc(t.compTitle(c))}</h1>${facts}
<h2>${t.years}</h2><ul class="rows">${rows}</ul>
<a class="cta" href="/?lang=${lang}#/${c.key}">${esc(t.open(c.abbr))}</a>
<p class="note">${esc(t.credit(c, src))}</p>`;
        add(lang, P.comp(lang, c), page({lang, title: `${t.compTitle(c)} | ${SITE[lang]}`, desc, path: P.comp(lang, c), body, crumbs: compCrumbs, alternates: alt(c, l => P.comp(l, c))}),
          alt(c, l => P.comp(l, c)));
      }
      /* year pages */
      paged.forEach((y, i) => {
        const crumbs = [...compCrumbs, [y.year, P.year(lang, c, y)]];
        const theory = y.papers.map(p => `<li><span class="k">${esc(p.key)}</span>${hasName(p.title) ? spanTitle(lang, p.title) : esc(t.paperLabel(p.key, p.round))}${links(lang, p, t)}</li>`).join('');
        const named = y.named.map(n => `<li><span class="k">${esc(n.key)}</span>${spanTitle(lang, n)}</li>`).join('');
        const exp = y.experiments.map(e => `<li><span class="k">${esc(e.key)}</span>${hasName(e.title) ? spanTitle(lang, e.title) : ''}${e.theory ? ` <span class="meta">(${t.simTheory})</span>` : ''}${e.desc?.[lang] ? `<p class="d">${esc(e.desc[lang])}</p>` : ''}${links(lang, e, t)}</li>`).join('');
        const trs = y.transcripts.map(x => `<li><a href="/ko/problems/${x.slug}/" hreflang="ko"><span class="k">${esc(x.key)}</span>${esc(x.title || x.key)}</a></li>`).join('');
        const older = paged[i + 1], newer = paged[i - 1];
        const pager = older || newer ? `<p class="lk">${older ? `<a href="${P.year(lang, c, older)}" rel="prev">← ${esc(c.abbr)} ${esc(older.year)}</a>` : ''}${older && newer ? ' · ' : ''}${newer ? `<a href="${P.year(lang, c, newer)}" rel="next">${esc(c.abbr)} ${esc(newer.year)} →</a>` : ''}</p>` : '';
        const names = list => list.map(x => titleIn(lang, x.title || x)).filter(Boolean);
        const tn = names(y.papers), en = names(y.experiments.filter(e => !e.generic)), nn = y.named.map(n => titleIn(lang, n)), xn = y.transcripts.map(x => x.title).filter(Boolean);
        const langsAvail = [...new Set([...y.papers, ...y.experiments].flatMap(p => [...Object.keys(p.paper), ...Object.keys(p.sol)]))].sort(langOrder);
        const lead = lang === 'ko' ? `${c.abbr} ${y.year}${y.host?.ko ? `(${y.host.ko})` : ''}` : `${c.abbr} ${y.year}${y.host?.en ? ` in ${y.host.en}` : ''}`;
        const segs = lang === 'ko'
          ? (xn.length ? [['문항', xn], ['실험', en]] : [[en.length ? '이론' : '시험지', tn], ['문제', nn], ['실험', en]])
          : [[en.length ? 'Theory' : 'Papers', tn], ['Problems', nn], ['Experiments', en], ...(!tn.length && !nn.length && !en.length ? [['Korean transcriptions', xn]] : [])];
        const tail = langsAvail.length ? (lang === 'ko' ? `${langsAvail.slice(0, 3).map(l => LANG_NAMES.ko[l] || l).join('·')} 문제지와 해설.` : `Papers and solutions in ${langsAvail.slice(0, 3).map(l => LANG_NAMES.en[l] || l).join(', ')}.`) : '';
        const desc = fit(lead, segs, tail, lang === 'ko' ? 120 : 155, lang);
        const body = `${crumbNav(crumbs, t.crumb)}<h1>${esc(t.yearTitle(c, y))}</h1>
<dl class="facts"><dt>${t.comp}</dt><dd><a href="${P.comp(lang, c)}">${esc(c.full[lang])}</a></dd>${y.host?.[lang] ? `<dt>${t.hostL}</dt><dd>${esc(y.host[lang])}</dd>` : ''}${c.official ? `<dt>${t.official}</dt><dd><a href="${esc(c.official)}" rel="noopener">${esc(host(c.official))}</a></dd>` : ''}</dl>
${theory ? `<h2>${y.experiments.length ? t.theory : t.papers}</h2><ul class="rows">${theory}</ul>` : ''}${named ? `<h3>${t.named}</h3><ul class="rows">${named}</ul>` : ''}${exp ? `<h2>${c.key === 'iypt' ? t.problems : t.experiments}</h2><ul class="rows">${exp}</ul>` : ''}${trs ? `<h2>${t.transcripts}</h2><p class="meta">${t.transcriptsNote}</p><ul class="rows">${trs}</ul>` : ''}
<a class="cta" href="/?lang=${lang}#/${c.key}/${esc(y.year)}">${esc(t.open(c.abbr, y.year))}</a>
${pager}<p class="note">${esc(t.credit(c, host(y.source)))}</p>`;
        add(lang, P.year(lang, c, y), page({lang, title: `${t.yearTitle(c, y)} | ${SITE[lang]}`, desc, path: P.year(lang, c, y), body, crumbs, alternates: alt(c, l => P.year(l, c, y))}),
          alt(c, l => P.year(l, c, y)));
      });
    }
  }
  const {dates, manifest, file} = stamp('olympiad', urls.map(u => [u.path, u.html]));
  files.set(file, manifest);
  files.set('sitemap-olympiad.xml', sitemap(urls, dates));
  return {files, urls, dates, comps};
}

export const OWNED = ['ko/olympiad', 'en/olympiad'];

if (import.meta.url === `file://${process.argv[1]}`) {
  const {files} = build(), check = process.argv.includes('--check');
  const stale = emit(files, {owned: OWNED, check});
  if (stale.length) { console.error(`${stale.length} olympiad pages are stale (${stale.slice(0, 3).join(', ')}…): run node tools/seo/build.mjs`); process.exit(1); }
  console.log(check ? 'olympiad pages up to date' : 'olympiad pages written', files.size);
}
