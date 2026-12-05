/* The physics competition archive as the site itself assembles it: index.html's bootstrap (DATA, the experimental
   problems and simulators; THEORY, the theory papers from theory.js and its companions; thyUrl, the PDF links;
   OFFICIAL_WEBSITES) is run in a sandbox exactly as tools/build-site-catalogue.cjs does, so these pages can never
   disagree with the archive. Only the physics competitions (index.html SUBJ "phys") are used. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {root} from './shell.mjs';

const read = f => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const PDF_BASE = 'https://haslalab-pdf.haslalab.workers.dev/pdf/';
const yNum = y => parseFloat(String(y).replace('-', '.'));

export function loadArchive() {
  const window = {}, scope = {window, URL, URLSearchParams, localStorage: {getItem: () => null}, console: {log() {}, warn() {}, error() {}}};
  vm.createContext(scope);
  for (const f of ['paper-languages.js', 'theory.js', 'contest-exams.js', 'iypt.js', 'usaco.js', 'rupho-selection.js', 'rupho-archive.js'])
    if (fs.existsSync(path.join(root, f))) vm.runInContext(read(f), scope, {filename: f});
  const html = read('index.html'), main = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].find(m => m[1].includes('const REL ='))[1];
  const begin = main.indexOf('const REL ='), end = main.indexOf('const UI_LANGS = [');
  if (begin < 0 || end < 0) throw Error('index.html: archive bootstrap markers changed');
  vm.runInContext(main.slice(begin, end) + '\nglobalThis.__seo={DATA,THEORY,thyUrl,OFFICIAL_WEBSITES};', scope, {filename: 'archive-bootstrap.js'});
  const {DATA, THEORY, thyUrl, OFFICIAL_WEBSITES} = scope.__seo;
  const subj = /const SUBJ=\[([\s\S]*?)\n\];/.exec(main);
  if (!subj) throw Error('index.html: SUBJ list not found');
  const SUBJ = vm.runInNewContext('[' + subj[1] + ']');
  const hidden = /const EN_HIDDEN=new Set\((\[[^\]]*\])\)/.exec(main);
  const EN_HIDDEN = new Set(hidden ? JSON.parse(hidden[1]) : []);
  const stages = /const CONTEST_STAGES=(\{[\s\S]*?\n\});/.exec(main);
  const CONTEST_STAGES = stages ? vm.runInNewContext('(' + stages[1] + ')') : {};
  const regional = /const REGIONAL_CONTESTS=new Set\((\[[^\]]*\])\)/.exec(main);
  const REGIONAL = new Set(regional ? JSON.parse(regional[1]) : []);
  return {DATA, THEORY, thyUrl, OFFICIAL_WEBSITES, SUBJ, EN_HIDDEN, CONTEST_STAGES, REGIONAL};
}

/* is a linked document really there? Release PDFs are listed in pdf-assets.json, the cut-out ones live in pdfx/ (or
   are released as X<dir>_<name>); other sites' links are taken as given */
export function availability() {
  const assets = new Set(Object.keys(JSON.parse(read('pdf-assets.json'))));
  /* the publishing workflow checks the site out without its PDFs (sparse checkout): git's index still lists them */
  let tracked = new Set();
  try { tracked = new Set(execFileSync('git', ['ls-files', '-z', '--', 'pdfx'], {cwd: root, encoding: 'utf8', maxBuffer: 64 << 20}).split('\0').filter(Boolean)); } catch {}
  const pdfx = p => tracked.has(p.split(/[?#]/)[0]) || fs.existsSync(path.join(root, p.split(/[?#]/)[0])) || assets.has(p.split(/[?#]/)[0].replace(/^pdfx\/(?:([a-z]+)\/)?/, (m, d) => 'X' + (d || 'root') + '_'));
  return file => {
    if (!file || typeof file !== 'string') return false;
    const f = file.split(/[?#]/)[0];
    if (f.startsWith(PDF_BASE)) { const r = f.slice(PDF_BASE.length); return r.startsWith('l/') ? pdfx('pdfx/' + r.slice(2)) : assets.has(r); }
    if (/^https?:\/\//.test(f)) return true;
    if (f.startsWith('pdf/')) return assets.has(f.slice(4));
    if (f.startsWith('pdfx/')) return pdfx(f);
    if (/\.pdf$/i.test(f) && !f.includes('/')) return assets.has(f);
    return fs.existsSync(path.join(root, f));
  };
}

const generic = t => !t || /^(practical paper|theory paper|실기 시험지|이론 시험지)$/i.test(String(t).trim());
const nat = (a, b) => String(a).localeCompare(String(b), 'en', {numeric: true});

/* One competition, ready for the pages: years newest first, each with its theory papers (by paper key), the named
   problems of those papers, and the experimental problems / simulators. */
export function physicsCompetitions(A = loadArchive()) {
  const {DATA, THEORY, thyUrl, OFFICIAL_WEBSITES, SUBJ, EN_HIDDEN, CONTEST_STAGES, REGIONAL} = A;
  const ok = availability();
  const phys = SUBJ.find(s => s.k === 'phys').comps.filter(k => DATA[k]);
  const parentOf = Object.fromEntries(Object.entries(CONTEST_STAGES).map(([p, s]) => [s.key, p]));
  const link = f => ok(f) ? thyUrl(f) : null;
  const out = [];
  for (const key of phys) {
    const c = DATA[key], T = THEORY[key] || {};
    const yearKeys = [...new Set([...Object.keys(T), ...c.years.map(y => String(y.y))])].sort((a, b) => yNum(b) - yNum(a));
    const years = [];
    for (const y of yearKeys) {
      const t = T[y] || {}, dy = c.years.find(x => String(x.y) === y) || {};
      const titles = new Map((t.p || []).map(([k, s]) => [String(k), s])), titlesKo = new Map((t.pk || []).map(([k, s]) => [String(k), s]));
      const papers = [];
      for (const [fk, f] of Object.entries(t.f || {}).sort(([a], [b]) => nat(a, b))) {
        if (f.component && !['theory', 'mixed'].includes(f.component)) continue;
        const paper = {}, sol = {};
        const orig = f.papers && Object.keys(f.papers).length ? f.papers : f.paper ? {[f.paperLang || 'en']: f.paper} : {};
        for (const [l, file] of Object.entries(orig)) paper[l] = link(file);
        if (f.en?.paper && !paper.en) paper.en = link(f.en.paper);
        if (f.ko?.paper) paper.ko = link(f.ko.paper);
        if (f.sol) sol[f.solLang || (f.en?.sol ? f.paperLang || 'en' : 'en')] = link(f.sol);
        if (f.en?.sol) sol.en = link(f.en.sol);
        if (f.ko?.sol) sol.ko = link(f.ko.sol);
        for (const m of [paper, sol]) for (const l of Object.keys(m)) if (!m[l]) delete m[l];
        if (!Object.keys(paper).length && !Object.keys(sol).length) continue;
        const ft = typeof f.title === 'string' ? {en: f.title} : f.title || {};
        papers.push({key: fk, title: {en: ft.en || titles.get(fk) || '', ko: ft.ko || titlesKo.get(fk) || ''}, paper, sol,
          withSolutions: !!(f.containsSolutions || Object.values(f.paperContainsSolutions || {}).some(Boolean)),
          original: f.paperLang || Object.keys(orig)[0] || 'en', round: f.round || ''});
      }
      const paperKeys = new Set(papers.map(p => p.key));
      /* problems named in the paper list that are not papers of their own (OPhO 1…35 inside the paper T) */
      const named = [...titles].filter(([k]) => !paperKeys.has(k)).map(([k, en]) => ({key: k, en, ko: titlesKo.get(k) || ''})).sort((a, b) => nat(a.key, b.key));
      const experiments = [];
      for (const p of [...(dy.problems || []), ...(dy.sims || [])]) {
        const files = p.files || {}, pick = v => typeof v === 'string' ? {en: v} : v || {};
        const paper = Object.fromEntries(Object.entries(pick(files.pdf)).map(([l, f]) => [l, link(f)]).filter(([, u]) => u));
        const sol = Object.fromEntries(Object.entries(pick(files.sol)).map(([l, f]) => [l, link(f)]).filter(([, u]) => u));
        const simFile = files.sim ? files.sim.split('?')[0] : null;
        const sim = !p.hold && simFile && fs.existsSync(path.join(root, simFile)) ? '/' + files.sim : null;
        if (!sim && !Object.keys(paper).length && !Object.keys(sol).length) continue;
        const title = typeof p.title === 'string' ? {en: p.title, ko: p.title} : p.title || {en: p.en, ko: p.ko};
        experiments.push({key: p.id, title: {en: title.en || '', ko: title.ko || ''}, desc: p.desc || null, sim, paper, sol,
          generic: !!p.archivePaper && generic(title.en), theory: !!p.theory || (dy.sims || []).includes(p)});
      }
      experiments.sort((a, b) => nat(a.key, b.key));
      if (!papers.length && !experiments.length) continue;
      years.push({year: y, host: dy.host || t.h || null, note: t.note || '', source: t.sourcePage || '', papers, named, experiments});
    }
    if (!years.length) continue;
    const scope = REGIONAL.has(key) || c.scope.en.startsWith('Regional') ? 'regional' : c.scope.en.startsWith('International') ? 'international' : 'national';
    out.push({key, abbr: c.abbr, full: c.full, scopeLabel: c.scope, scope, since: c.since, official: c.officialWebsite || OFFICIAL_WEBSITES[key] || '',
      parent: parentOf[key] || null, enHidden: EN_HIDDEN.has(key), years});
  }
  return out;
}
