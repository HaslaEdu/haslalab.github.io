/* Typeset HaslaLab's unofficial translations of the Korean physics papers (KPhE / KPhC, Korean-only originals) as
 * A4 PDFs, from the transcriptions in tools/archive-text/results (format archive-text-v1: each problem's blocks
 * with the text in several languages) and the figure crops in tools/archive-text/figures/<id>/ (figN.png, and
 * figN_<lang>.png where the figure's Korean labels were relettered).
 *
 *     node tools/kphe-translate/build.cjs [--lang en] [--id kphe-2026-T2a ...] [--check]
 *
 * Writes pdfx/kphe/<original name with _<LANG> for _KO>.pdf. --check only reports which papers have a complete
 * text in the language. A paper is built only when every block has a text in that language.
 *
 * Mathematics ($…$, $$…$$) is typeset by the vendored KaTeX; the fonts are the Noto families in tools/ko/fonts
 * (Korean kept only where a figure keeps its Korean labels), so the build is reproducible offline.
 *
 * Clean-ups for a reader of the translation, applied here so the transcription stays as checked:
 *   - the statement letters ㄱ ㄴ ㄷ … become A B C … (in a statement list and in the choices alike)
 *   - <보기> becomes the language's word for "options"
 *   - a few Korean words left inside \text{} (렌즈, 공기, 처음, …) are translated, and the "(처음 = initial)" glosses
 *     that explained them are dropped
 *   - a "[Figure: 한국어 = English …]" gloss is dropped when the figure has a relettered copy in the language
 * Panel labels (가) (나) (다) are kept, because the figures print them; the first page says how to read them. */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const RESULTS = path.join(ROOT, 'tools/archive-text/results');
const FIGS = path.join(ROOT, 'tools/archive-text/figures');
const FONTS = path.join(ROOT, 'tools/ko/fonts');
const KATEX = path.join(ROOT, 'vendor/katex');
const url = p => 'file://' + p;

const LANGS = require('./langs.cjs');
const { recordNote } = require('./source-notes.cjs');
const { inline } = require('./emphasis.cjs');

/* which contest: kphe (default) or any contest transcribed in tools/archive-text (--contest usapho, or CONTEST=…) */
const contestArg = () => { const a = process.argv.indexOf('--contest'); return a >= 0 ? process.argv[a + 1] : process.env.CONTEST || 'kphe'; };
/* answer choices a transcription keeps beside the blocks (problem.choices: [{label, text}]) are set as the problem's last
   block, "(A) …" a line, as the other papers write them; a problem whose blocks already hold its choices stays as it is */
function choiceBlock(p) {
  if (!Array.isArray(p.choices) || !p.choices.length || p.blocks.some(b => /^\([A-E1-9]\)/m.test((b.text || {}).en || ''))) return p;
  const text = {};
  for (const lang of Object.keys(p.choices[0].text))
    text[lang] = p.choices.map(c => `(${c.label}) ${String(c.text[lang]).replace(/\s*\n\s*/g, ' ')}`).join('\n');
  return { ...p, blocks: [...p.blocks, { label: null, points: null, text }] };
}

/* the papers: the archive-text records of the contest */
function records(contest = contestArg()) {
  const out = [];
  for (const f of fs.readdirSync(RESULTS).filter(f => f.endsWith('.jsonl')).sort())
    for (const line of fs.readFileSync(path.join(RESULTS, f), 'utf8').split('\n')) {
      if (!line.trim()) continue;
      const r = JSON.parse(line);
      if (r.contest === contest) out.push({ ...r, problems: r.problems.map(choiceBlock) });
    }
  return out.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));   // problem 2 before problem 10
}

/* overlay translations (tools/kphe-translate/text/<lang>/<id>.json: {"<problem n>": ["block text", …]}) for the
   languages the transcription does not carry */
function overlay(rec, lang) {
  const f = path.join(__dirname, 'text', lang, rec.id + '.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
}
function blockText(rec, p, i, lang) {
  rec = p._rec || rec;
  const t = p.blocks[i].text || {};
  if (t[lang]) return t[lang];
  const o = overlay(rec, lang);
  return o && o[p.n] && typeof o[p.n][i] === 'string' ? o[p.n][i] : null;
}
function complete(rec, lang) {
  for (const p of rec.problems) for (let i = 0; i < p.blocks.length; i++) if (!blockText(rec, p, i, lang)) return false;
  return true;
}

/* the original's name in the site's manifest (tools/theory/<contest>.json), e.g. KPhE_2026_T2a_KO.pdf, FMA_2013_T_EN.pdf;
   the transcription may record the organiser's own URL instead */
const manifestPaper = (() => { const cache = {}; return rec => {
  const m = cache[rec.contest] || (cache[rec.contest] = (() => { const f = path.join(ROOT, 'tools/theory', rec.contest + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { years: [] }; })());
  const y = m.years.find(y => y.y === rec.year);
  const own = y ? y.files.filter(f => f.kind === 'paper' && !f.beside_original && /_[A-Z]{2}\.pdf$/.test(f.file)) : [];
  // a problem transcribed on its own (NBPhO_2026_P1_EN.pdf, code T1) belongs to the year's whole paper (part T)
  const base = path.basename(new URL(rec.paper).pathname);
  const f = own.find(f => f.file === base) || own.find(f => f.part === rec.code) || (/^T\d+$/.test(rec.code) && own.find(f => f.part === 'T'));
  return f && f.file; }; })();
/* the manifest's name first: a translation under any other name would never be listed on the site */
const pdfName = rec => manifestPaper(rec) || (/_[A-Z]{2}\.pdf$/.test(path.basename(new URL(rec.paper).pathname)) ? path.basename(new URL(rec.paper).pathname) : undefined);
const outName = (rec, lang) => pdfName(rec).replace(/_[A-Z]{2}\.pdf$/, '_' + lang.toUpperCase() + '.pdf');
const outDir = rec => rec.contest === 'kphe' ? 'pdfx/kphe' : 'pdfx/' + rec.contest;
/* problems published together in one original (EuPhO 2024–: theory problems 1–3 in EuPhO_<y>_T_EN.pdf) are translated
   as separate records but printed as one paper, like the original; each problem keeps its own record (overlay, figures) */
function merged(recs) {
  const groups = new Map();
  // a record whose original the site does not list (vpho-2025-T3) has no name to be printed under
  recs = recs.filter(pdfName);
  for (const r of recs) { const k = outDir(r) + '/' + outName(r, 'xx'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
  // a paper transcribed both whole (PLANCKS-<y>-T) and problem by problem is printed once, from the whole record
  for (const [k, g] of groups) {
    const whole = g.find(r => r.code === 'T');
    if (whole && g.length > 1) groups.set(k, [whole, ...g.filter(r => r !== whole && r.problems.some(p => !whole.problems.some(q => String(q.n) === String(p.n))))]);
  }
  return [...groups.values()].map(g => g.length === 1 ? g[0] : Object.assign({}, g[0], { id: g.map(r => r.id).join('+'), code: 'T',
    problems: g.flatMap(r => r.problems.map(p => Object.assign({}, p, { _rec: r }))) }));
}
/* the contests' names as their papers print them */
const CONTEST_NAMES = { usapho: 'USAPhO', fma: 'F = ma', eupho: 'EuPhO', ipho: 'IPhO', apho: 'APhO', nbpho: 'NBPhO', bpho: 'BPhO',
  bphoii: 'BPhO Round 2', opho: 'OPhO', physcup: 'Physics Cup', inpho: 'INPhO', plancks: 'PLANCKS', wopho: 'WoPhO', panpho: 'PanPhO',
  cpho: 'CPhO', jpho: 'JPhO', rmph: 'RMPh', capphysics: 'CAP Physics', physicsbowl: 'PhysicsBowl', baupc: 'BAUPC', gpho: 'GPhO' };

/* any other contest: the name the site shows for it (tools/theory/<contest>.json), e.g. SwissPhO, RuPhO (X) */
const contestName = c => { if (CONTEST_NAMES[c]) return CONTEST_NAMES[c];
  try { const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/theory', c + '.json'), 'utf8')); CONTEST_NAMES[c] = m.abbr || m.prefix; } catch { /* no manifest */ }
  return CONTEST_NAMES[c] || (CONTEST_NAMES[c] = c.toUpperCase()); };

/* the paper's title in the language */
function title(rec, L) {
  if (rec.contest !== 'kphe') return { comp: contestName(rec.contest), line: rec.code && rec.code !== 'T' ? rec.code : '', year: String(rec.year) };
  const m = /^kphe-(\d{4})(?:-\d)?-(T(\d)?)([a-d])?$/.exec(rec.id);
  const year = m[1], round = m[3], level = m[4];
  if (+year >= 2023) return { comp: L.league, line: L.round(round) + (level ? ' · ' + L.levels[level] : ''), year };
  if (year === '2015') return { comp: L.kphc, line: L.period2015(round), year };
  if (year === '2022') return { comp: L.kphc, line: L.period(round), year };
  return { comp: L.kphc, line: '', year };
}

const JAMO = 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊ', LATIN = 'ABCDEFGHIJ';
const WORDS = { 렌즈: 'lens', 공기: 'air', 물: 'water', 수은: 'mercury', 처음: 'initial', 나중: 'final', 전: 'before', 후: 'after' };

/* the Chinese and Japanese words of the CPhO and JPhO formulas (math-words.cjs), and the glosses that explained them:
   "(一定 = constant)", "(前: front, 后: rear)", "spaceship A (甲)" */
const { WORD } = require('./math-words.cjs');
const KEYS = Object.keys(WORD).sort((a, b) => b.length - a.length).join('|');
const GLOSS = '[(（](?:(?:' + KEYS + ')(?:…の仕事率)? ?[=:：] ?[^,،、，()（）]+[,،、，]? ?)+[)）]';
const CJK_GLOSS = new RegExp('(^|\\n)' + GLOSS + '[.,;:।。、，]? ?|[ ]?' + GLOSS + '|[ ]?[(（][甲乙丙][)）]| ?\\(内는 ‘안쪽’\\)', 'g');
/* the same for the subscripts of other papers (F_{\text{тр}}, T_{\text{aer}}), paper by paper: math-words-papers.json holds
   { "<paper>": { "<word>": "<subscript>" or { "<lang>": … }, "#<problem>": { overrides } } } */
const PAPER_WORDS = fs.existsSync(path.join(__dirname, 'math-words-papers.json')) ? JSON.parse(fs.readFileSync(path.join(__dirname, 'math-words-papers.json'), 'utf8')) : {};
const reEsc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function paperWords(text, rec, lang, n) {
  const own = PAPER_WORDS[rec.id];
  if (!own || (rec.source_language || '').toLowerCase() === lang) return text;
  const map = Object.assign({}, own, own['#' + n]), keys = Object.keys(map).filter(k => k[0] !== '#' && k[0] !== '@' && k !== 'figures').sort((a, b) => b.length - a.length);
  const say = k => typeof map[k] === 'string' ? map[k] : map[k][lang] ?? map[k].en;
  const bare = keys.filter(k => /^[\u0400-\u04ff]+$/.test(k)), run = bare.length ? new RegExp('(?<![\\u0400-\\u04ff])(?:' + bare.map(reEsc).join('|') + ')(?![\\u0400-\\u04ff])', 'g') : null;
  // "@": words of the running text; and the glosses the replaced words had: "(õhk = air)"
  const prose = t => Object.entries(own['@'] || {}).reduce((t, [a, b]) => t.replaceAll(a, b), t);
  const gloss = keys.length ? new RegExp('\\s?[(（](?:' + keys.map(reEsc).join('|') + ') ?[=:：] ?[^()（）$]+[)）]', 'g') : null;
  if (gloss) text = text.replace(gloss, '');
  return text.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]*\$)/).map((m, i) => {
    if (i % 2 === 0) return prose(m);
    for (const [a, b] of Object.entries(own['@math'] || {})) m = m.replaceAll(a, b);   // "@math": whole formulas
    const t = m.replace(/(\\(?:text|mathrm|textrm|mbox|operatorname|mathit|textit|mathbf)\*?)\{([^{}]+)\}/g, (all, cmd, w) => keys.includes(w) ? cmd + '{' + say(w) + '}' : all)
      .replace(/_\{([^{}]+)\}/g, (all, w) => keys.includes(w) ? '_{' + say(w) + '}' : all);
    return run ? t.replace(run, w => say(w)) : t;
  }).join('');
}
function mathWords(text, rec, lang) {
  const from = (rec.source_language || '').toLowerCase();
  if (!/^(ja|zh)$/.test(from) || from === lang) return text;
  let hit = false;
  const t = text.replace(/\$\$[\s\S]*?\$\$|\$[^$\n]*\$/g, m => m
    .replace(/\\text\{([^{}]+)\}/g, (all, w) => { if (!WORD[w]) return all; hit = true; return WORD[w][lang] ? '\\text{' + WORD[w][lang] + '}' : ''; })
    .replace(/\/日\}/g, () => { hit = true; return '}/\\text{' + WORD['日'][lang] + '}'; }));
  return hit ? t.replace(CJK_GLOSS, (m, start) => start || '').replace(/(\\text\{([^{}]+)\}\$) ?[(（]\2[)）]/g, '$1') : t;   // "= constant (constant)"
}
function clean(text, rec, lang, L, n) {
  let t = paperWords(mathWords(text, rec, lang), rec, lang, n);
  // a long list of numbers in one formula cannot break across lines: give each number its own
  t = t.replace(/\$([-\d., ;]{60,})\$/g, (m, list) => list.trim().split(/(?<=[,;])\s*(?=[-\d])/).map(x => '$' + x.trim() + '$').join(' '));
  if (lang === 'ko') return t;   // nothing Korean to replace or explain
  // statement letters
  // (not where the letter names a shape: "an ㄴ-shaped hole", "en forma de ㄷ", "berbentuk ㄷ")
  /* a letter used as a shape (an ㄴ-shaped hole, forma de ㄷ, ㄴ字形, chữ ㄷ, буквы ㄷ, ㄷ-образный, ㄴ-förmig, ㄴ-आकार,
     حرف ㄷ) stays Korean; a statement letter (ㄱ. ㄴ. ㄷ.) becomes A B C */
  const SHAPE = new RegExp('((?:shaped like an? (?:reversed )?|forma de |berbentuk |forme de |umgekehrten |буквы |chữ |उलटे |উল্টানো |حرف |الحرف )[ㄱ-ㅊ]'
    + '|[ㄱ-ㅊ](?=-shaped|-förmig|-образн|-आकार|-আকৃতি| আকৃতি| ?字| ?形| ?の字))', 'g');
  const kept = [];
  t = t.replace(SHAPE, m => { kept.push(m); return '\uE000' + (kept.length - 1) + '\uE001'; });
  t = t.replace(/[ㄱ-ㅊ]/g, c => JAMO.includes(c) ? LATIN[JAMO.indexOf(c)] : c);
  t = t.replace(/\uE000(\d+)\uE001/g, (m, i) => kept[+i]);
  // <보기>
  t = t.replace(/<보기>/g, '<' + L.options + '>');
  // Korean words inside \text{…}
  t = t.replace(/\\text\{([가-힣]+)\}/g, (all, w) => WORDS[w] && lang !== 'ko' ? '\\text{' + (L.words?.[w] || WORDS[w]) + '}' : all);
  // the glosses that explained them: "(처음 = initial, 나중 = final)", "(물 = water.)"
  t = t.replace(/\s*\((?:[가-힣]+ = [^,()]+?(?:, |; )?)+\.?\)/g, '');
  // a figure gloss, when the figure is relettered in the language
  t = t.replace(/\n?[ \t]*\[[^\]\n]*[가-힣][^\]\n]*=[^\]\n]*\]/g, m => {
    const prev = t.slice(0, t.indexOf(m));
    const fig = [...prev.matchAll(/\{\{fig:([\w-]+)\}\}/g)].pop();
    return fig && fs.existsSync(path.join(FIGS, rec.id, fig[1] + '_' + lang + '.png')) ? '' : m;
  });
  return t;
}

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/* text with $…$ math, **bold**, | tables |, line breaks, {{fig:…}} figures, into HTML */
/* under a figure that still prints the original's letters: "R_н = R_L" (math-words-papers.json, "figures") */
function figureKey(rec, id, lang) {
  const k = PAPER_WORDS[rec.id]?.figures?.[id];
  return !k || (rec.source_language || '').toLowerCase() === lang ? '' : '<figcaption>' + k.map(([a, b]) => esc(a) + ' = ' + esc(b)).join(', ') + '</figcaption>';
}
function figureHtml(rec, id, lang) {
  const own = path.join(FIGS, rec.id, id + '_' + lang + '.png'), base = path.join(FIGS, rec.id, id + '.png');
  const f = fs.existsSync(own) ? own : base;
  if (!fs.existsSync(f)) throw new Error(rec.id + ': figure missing ' + id);
  const { width } = pngSize(f);
  return `<figure><img src="${url(f)}" style="width:${Math.min(170, width * 0.127).toFixed(1)}mm">${figureKey(rec, id, lang)}</figure>`;
}
function pngSize(f) { const b = fs.readFileSync(f); return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) }; }

const CHOICE = /^[①②③④⑤⑥⑦⑧⑨⑩]/;
// some transcriptions carry a written-out "\n" for a line break: outside $…$ it can only be one (\nu, \neq live in maths)
const realBreaks = t => t.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]*\$)/g).map((x, i) => i % 2 ? x : x.replace(/\\n/g, '\n')).join('');
/* "① a ② b" on one line is two choices, but "⑤ none of ① to ④" is one: inside a line a marker opens a new choice
   only when it is the next number */
function splitChoices(lines) {
  const items = [];
  for (const line of lines) {
    let start = 0, n = MARKS.indexOf(line[0]);
    for (let i = 1; i < line.length; i++) if (n >= 0 && MARKS[n + 1] === line[i] && /\s/.test(line[i - 1])) { items.push(line.slice(start, i)); start = i; n++; }
    items.push(line.slice(start));
  }
  return items.map(x => x.trim()).filter(Boolean);
}
const MARKS = '①②③④⑤⑥⑦⑧⑨⑩';
function blockHtml(rec, text, lang) {
  const lines = realBreaks(text).split('\n'), out = [];
  let para = [], table = [];
  const flushPara = () => { if (para.length) out.push('<p>' + inline(para.join('\n'), lang) + '</p>'); para = []; };
  const flushTable = () => {
    if (!table.length) return;
    const rows = table.filter(r => !/^\|?\s*:?-{3,}/.test(r)).map(r => r.replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
    out.push('<table class="tb">' + rows.map((r, i) => '<tr>' + r.map(c => (i ? '<td>' : '<th>') + inline(c, lang) + (i ? '</td>' : '</th>')).join('') + '</tr>').join('') + '</table>');
    table = [];
  };
  let choices = [];
  const flushChoices = () => {
    if (!choices.length) return;
    // choices may share a line: "① a ② b"
    const items = splitChoices(choices);
    const longest = Math.max(...items.map(x => x.replace(/\$[^$]*\$/g, 'xxxx').length));
    const cols = longest <= 14 ? Math.min(5, items.length) : longest <= 34 ? 2 : 1;
    out.push(`<div class="ch" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">` + items.map(x => '<div>' + inline(x, lang) + '</div>').join('') + '</div>');
    choices = [];
  };
  // a choice that is a figure, "(A) {{fig:…}}": its letter on a line, the figure under it
  for (const raw of lines.flatMap(l => { const m = /^\s*(\([A-E1-9]\))\s*(\{\{fig:[\w-]+\}\})\s*$/.exec(l); return m ? ['', m[1], m[2]] : [l]; })) {
    const line = raw.trimEnd();
    const fig = /^\s*\{\{fig:([\w-]+)\}\}\s*$/.exec(line);
    if (fig) { flushPara(); flushTable(); flushChoices(); out.push(figureHtml(rec, fig[1], lang)); continue; }
    if (/^\s*\|/.test(line)) { flushPara(); flushChoices(); table.push(line.trim()); continue; }
    flushTable();
    if (CHOICE.test(line.trim())) { flushPara(); choices.push(line.trim()); continue; }
    flushChoices();
    if (!line.trim()) { flushPara(); continue; }
    if (/^\$\$/.test(line.trim()) && /\$\$$/.test(line.trim())) { flushPara(); out.push('<div class="dm">' + esc(line.trim()) + '</div>'); continue; }
    para.push(line);
  }
  flushPara(); flushTable(); flushChoices();
  return out.join('\n');
}

/* Runs in the page. A table or formula wider than its column is cut off at the page edge (or, left to right, shrinks the
   whole paper): give a choice row fewer columns, then set what is still too wide smaller. */
function fitWidth() {
  // a displayed formula's own box is as wide as the column whatever it holds: measure its parts
  const span = e => {
    const rs = [...(e.matches('.katex-html') ? e.querySelectorAll('.base, .tag') : [])].map(x => x.getBoundingClientRect()).filter(r => r.width);
    if (!rs.length) rs.push(e.getBoundingClientRect());
    return [Math.min(...rs.map(r => r.left)), Math.max(...rs.map(r => r.right))];
  };
  const wide = (e, box) => { const [l, r] = span(e), b = box.getBoundingClientRect(); return Math.max(b.left - l, r - b.right) > 1; };
  const parts = c => [...c.querySelectorAll('.katex-html')];
  for (const ch of document.querySelectorAll('.ch')) {
    let cols = getComputedStyle(ch).gridTemplateColumns.split(' ').length;
    const tight = d => parts(d).some(k => wide(k, d) || (span(k)[1] - span(k)[0] + 26 > d.clientWidth));   // the marker needs room too
    while (cols > 1 && [...ch.children].some(tight)) { cols = cols > 2 ? 2 : 1; ch.style.gridTemplateColumns = 'repeat(' + cols + ',minmax(0,1fr))'; }
  }
  const shrink = (e, box) => { for (let f = 95; f >= 40 && wide(e, box); f -= 5) (e.closest('.katex') || e).style.fontSize = f + '%'; };
  for (const t of document.querySelectorAll('.tb')) shrink(t, t.parentElement);
  for (const k of document.querySelectorAll('.katex-html')) { const box = k.closest('.ch > div, .dm, p, .b, .sh'); if (box && !k.closest('.tb')) shrink(k, box); }
  document.body.dataset.fit = '1';
}

/* the points printed beside a question */
const few = n => Number.isInteger(n) && n >= 3 && n <= 10;
const POINTS = { en: n => n + (n === 1 ? ' point' : ' points'), ko: n => n + '점', es: n => n + (n === 1 ? ' punto' : ' puntos'), pt: n => n + (n === 1 ? ' ponto' : ' pontos'),
  fr: n => n + (n < 2 ? ' point' : ' points'), de: n => n + (n === 1 ? ' Punkt' : ' Punkte'), ru: n => n + ' балл.', id: n => n + ' poin', vi: n => n + ' điểm',
  ja: n => n + '点', zh: n => n + '分', ar: n => n + (few(n) ? ' نقاط' : ' نقطة'), hi: n => n + ' अंक', bn: n => n + ' নম্বর', th: n => n + ' คะแนน' };
// not where the text gives them itself: "(2 marks)", "**Problem 2 (100 points)**"
const saysPoints = (text, n) => new RegExp('(?<![\\d.])' + reEsc(String(n)) + '(?:\\.0)?[\\s~-]*(?:points?|marks?|pts?|p)\\b|^\\W*\\(' + reEsc(String(n)) + '\\)|\\(' + reEsc(String(n)) + "['′]\\)", 'i').test(text || '');
const pointsHtml = (n, text, lang) => n == null || !+n || saysPoints(text, n) ? '' : `<span class="pt">(${esc(POINTS[lang](+n))})</span> `;
/* the number of a sub-question as printed: a, 2, iii → (a), (2), (iii); A.1, 2b, a(ii) as they are. '' where the text begins with it. */
function labelHtml(label, text) {
  if (label == null || !String(label).trim()) return '';
  const l = String(label).trim(), core = l.replace(/^[([]|[)\].]$/g, '');
  if (new RegExp('^[*\\s(\\[]*' + reEsc(core) + (/\d$|\)$/.test(core) ? '(?![\\w])(?!\\.\\d)(?!\\s*[-+=×\\\\])' : '\\s*[.):\\]]')).test(text || '')) return '';
  return `<b class="q"><bdi dir="ltr">${esc(/^(?:[a-z]|\d{1,2}|[ivx]+)$/.test(l) ? '(' + l + ')' : l)}</bdi></b> `;
}
/* a mark set before the first words of a block */
const lead = (mark, html) => !mark ? html : /^<p>/.test(html) ? html.replace('<p>', () => '<p>' + mark) : '<p>' + mark.trim() + '</p>\n' + html;
/* the problem's printed title: translations by the English title (titles/<lang>.json) */
const TITLES = {};
function titleOf(p, lang) {
  /* "Long problem 2.1: Magnus effect" under the number 2.1. is the title "Magnus effect", "Question 1.1 (MC)" is none */
  const bare = t => String(t || '').replace(/^(?:Long problem|Short question|Problem|Question|Experiment|장문 문제|긴 문제|짧은 문제|단답형|문제|문항|실험)[^:]{0,12}\d+\.\d+[^:]{0,8}: */, '').trim();
  const en = bare(p.title && p.title.en);
  if (!en || /^Question [\d.]+ \(MC\)$/.test(en)) return '';
  const plain = t => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  // not where the text itself opens with the title: a first line, or bold words, holding little else
  const first = String((p.blocks[0].text || {}).en || '').trim().split('\n')[0], bold = /^\*\*([^*]+)\*\*/.exec(first);
  if ([first, bold && bold[1]].some(x => x && plain(x).includes(plain(en)) && plain(x).length <= plain(en).length + 30)) return '';
  if (lang === 'en' || lang === 'ko') return bare(p.title[lang]) || en;
  const all = TITLES[lang] || (TITLES[lang] = JSON.parse(fs.readFileSync(path.join(__dirname, 'titles', lang + '.json'), 'utf8')));
  if (!all[en]) throw new Error(lang + ': no title for "' + en + '"');
  return all[en];
}

function paperHtml(rec, lang) {
  const L = LANGS[lang], T = title(rec, L);
  /* a stem shared by several problems ("[7-9] …") is repeated in each problem's transcription: print it once,
     above the first of them */
  let shared = null;
  const probs = rec.problems.map(p => {
    let head = '';
    const parts = p.blocks.map((b, i) => {
      const text = blockText(rec, p, i, lang), key = b.text.en;   // the stems compared as transcribed
      if (i === 0 && /^\s*\[\d+\s*[-–~]\s*\d+\]/.test(key)) {
        if (key === shared) return '';
        shared = key;
        head = `<section class="sh">${blockHtml(p._rec || rec, clean(text, p._rec || rec, lang, L, p.n), lang)}</section>`;
        return '';
      }
      const mark = labelHtml(b.label, key) + (i === 0 && b.label == null ? '' : pointsHtml(b.points, key, lang));
      return lead(mark, blockHtml(p._rec || rec, clean(text, p._rec || rec, lang, L, p.n), lang));
    });
    const ti = titleOf(p, lang), pts = pointsHtml(p.points, (ti && p.title.en) + ' ' + p.blocks[0].text.en, lang);
    if (ti) parts.unshift(`<div class="ti">${esc(ti)} ${pts}</div>`);
    else if (pts) { const k = parts.findIndex(Boolean); if (k >= 0) parts[k] = lead(pts, parts[k]); else parts.push('<p>' + pts + '</p>'); }
    if (!/^\s*\[\d+\s*[-–~]\s*\d+\]/.test(p.blocks[0].text.en)) shared = null;
    // A problem longer than about half a page may break across pages; otherwise a long first problem leaves page 1 empty.
    const long = parts.join('').replace(/<[^>]+>/g, '').length > 1200 || /<figure/.test(parts.join(''));
    return `${head}<section class="pr${long ? ' long' : ''}"><div class="n">${esc(String(p.n))}.</div><div class="b">${parts.join('\n')}</div></section>`;
  }).join('\n');
  const hasPanels = rec.problems.some(p => p.blocks.some((b, i) => /\((가|나|다|라)\)|\\text\{(가|나|다|라)\}/.test(blockText(rec, p, i, lang) || '')));
  return `<!doctype html><html lang="${L.htmlLang || lang}" dir="${L.dir || 'ltr'}"><head><meta charset="utf-8">
<link rel="stylesheet" href="${url(KATEX + '/katex.min.css')}">
<style>
@font-face{font-family:"HL Sans";src:url("${url(FONTS + '/NotoSans-Regular.ttf')}");font-weight:400}
@font-face{font-family:"HL Sans";src:url("${url(FONTS + '/NotoSans-Bold.ttf')}");font-weight:700}
@font-face{font-family:"HL KR";src:url("${url(FONTS + '/NotoSansKR-Regular.ttf')}");font-weight:400}
@font-face{font-family:"HL KR";src:url("${url(FONTS + '/NotoSansKR-Bold.ttf')}");font-weight:700}
${(L.faces || []).map(([family, file, weight]) => `@font-face{font-family:"${family}";src:url("${url(file.startsWith('/') ? file : path.join(__dirname, 'fonts', file))}");font-weight:${weight}}`).join('\n')}
.katex{direction:ltr;unicode-bidi:isolate}
.katex .katex-mathml{display:none}  /* the hidden copy still counts for the printed width: one long formula shrinks and cuts off the page */
*{box-sizing:border-box}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font-family:${L.font || "'HL Sans'"},'HL KR',sans-serif;font-size:10.2pt;line-height:1.5;color:#111${L.keepWords ? ';word-break:keep-all;overflow-wrap:anywhere' : ''}}
.cover{border-bottom:0.5mm solid #111;padding-bottom:3mm;margin-bottom:4mm}
.cover .c{font-size:9pt;color:#444;letter-spacing:.02em}
.cover h1{font-size:17pt;margin:1mm 0 0.5mm}
.cover .l{font-size:11pt;font-weight:700}
.cover .note{font-size:8.3pt;color:#444;margin-top:2.5mm;line-height:1.45}
.pr{display:grid;grid-template-columns:${Math.max(9, 3.4 + 2.4 * Math.max(...rec.problems.map(p => String(p.n).length))).toFixed(1)}mm minmax(0,1fr);margin:0 0 5mm;break-inside:avoid-page}
.pr .n{font-weight:700;font-size:11pt}
.pr.long{break-inside:auto}
.sh{border:0.3mm solid #888;border-radius:1.5mm;padding:2.5mm 3.5mm 1mm;margin:0 0 4mm;break-inside:avoid-page}
.sh p{margin:0 0 2mm}
.pr p{margin:0 0 2mm}
.ti{font-weight:700;font-size:11pt;line-height:1.35;margin:0 0 2mm;break-after:avoid}
.pt{font-weight:400;font-size:9pt;color:#444}
figure{margin:2mm 0 3mm;text-align:center}
figcaption{font-size:9pt;color:#444;margin-top:1mm}
figure img{max-width:100%;max-height:105mm;object-fit:contain}
.ch{display:grid;gap:1.2mm 6mm;margin:2mm 0 3mm}
.tb{border-collapse:collapse;margin:2mm auto 3mm;font-size:9.4pt}
.tb th,.tb td{border:0.25mm solid #555;padding:1mm 2.5mm;text-align:center}
.dm{margin:1mm 0 2mm;text-align:center}
.katex{font-size:1.04em}
</style>
<script src="${url(KATEX + '/katex.min.js')}"></script><script src="${url(KATEX + '/contrib/auto-render.min.js')}"></script>
</head><body>
<div class="cover"><div class="c">${esc(T.comp)} · ${T.year}</div><h1>${esc(T.line || T.comp)}</h1><div class="l">${esc(L.name)} · ${esc(L.unofficial)}</div>
<div class="note">${esc(rec.contest === 'kphe' ? L.note : recordNote(rec, lang))}${hasPanels && rec.contest === 'kphe' ? ' ' + esc(L.panels) : ''}</div></div>
${probs}
<script>renderMathInElement(document.body,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],throwOnError:false,errorColor:'#c00'});
document.fonts.ready.then(${fitWidth});</script>
</body></html>`;
}

/* the Korean edition the site already has for the paper (tools/theory_ko.json, or a paper of the manifest) */
const KOREAN = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/theory_ko.json'), 'utf8'));
function koreanEdition(rec) {
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/theory', rec.contest + '.json'), 'utf8')), y = m.years.find(y => y.y === rec.year), name = pdfName(rec);
  const own = y && y.files.find(f => f.file === name), part = own ? own.part : rec.code, k = ((KOREAN[rec.contest] || {})[rec.year] || {})[part];
  if (k && k.paper) return k.paper;
  const listed = y && y.files.find(f => f.kind === 'paper' && f.part === part && /_KO\.pdf$/.test(f.file) && !f.beside_original);
  return listed ? listed.file : '';
}

async function main() {
  const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
  const langs = (opt('--lang', 'en')).split(','), ids = args.filter((a, i) => args[i - 1] === '--id'), check = args.includes('--check');
  /* --id picks papers, not records: a paper printed from several records is always built whole, or the problems of
     the records left out would vanish from its PDF */
  const everyPaper = records(), all = everyPaper.filter(r => pdfName(r)), key = r => outDir(r) + '/' + outName(r, 'xx'), wanted = new Set(all.filter(r => ids.includes(r.id)).map(key));
  for (const id of ids) if (!all.some(r => r.id === id)) throw new Error('no record ' + id);
  const nameless = everyPaper.filter(r => !pdfName(r)).map(r => r.id);   // no original on the site to stand beside: nothing to list
  if (nameless.length) console.log('skip (not on the site)', nameless.join(' '));
  const recs = merged(all.filter(r => !ids.length || wanted.has(key(r))));
  for (const lang of langs) if (!LANGS[lang]) throw new Error('no strings for ' + lang);
  if (check) { for (const lang of langs) console.log(lang, recs.filter(r => complete(r, lang)).length + '/' + recs.length); return; }
  const browser = await chromium.launch();
  const built = [];
  try {
    for (const lang of langs) for (const rec of recs) {
      /* the paper's own language is the original, not a translation: never typeset it as one (it would also
         overwrite an original kept under the same name, e.g. CPhO_2026_T_ZH.pdf) */
      if ((rec.source_language || '').toLowerCase() === lang) { console.log('skip (original language)', rec.id, lang); continue; }
      if (lang === 'ko' && koreanEdition(rec)) { console.log('skip (Korean edition exists)', rec.id); continue; }
      if (!complete(rec, lang)) { console.log('skip (text missing)', rec.id, lang); continue; }
      const L = LANGS[lang], T = title(rec, L);
      const ctx = await browser.newContext(), p = await ctx.newPage(), errors = [];
      p.on('pageerror', e => errors.push(String(e)));
      const tmp = path.join(require('os').tmpdir(), 'kphe-tr-' + process.pid + '.html');
      fs.writeFileSync(tmp, paperHtml(rec, lang));
      await p.setViewportSize({ width: Math.floor(178 / 25.4 * 96), height: 1000 });   // the text column of the printed page
      await p.emulateMedia({ media: 'print' });
      await p.goto(url(tmp), { waitUntil: 'load' });
      await p.waitForFunction(() => document.body.dataset.fit);
      const bad = await p.$$eval('.katex-error', xs => xs.map(x => x.title || x.textContent).slice(0, 5));
      for (const img of await p.$$eval('img', xs => xs.filter(x => !x.complete || !x.naturalWidth).map(x => x.src))) errors.push('image not loaded: ' + img);
      if (errors.length) throw new Error(rec.id + ' ' + lang + ': ' + errors.join('; '));
      if (bad.length) console.log('  math errors', rec.id, lang, bad);
      fs.mkdirSync(path.join(ROOT, outDir(rec)), { recursive: true });
      const out = path.join(ROOT, outDir(rec), outName(rec, lang));
      const foot = `${T.comp} ${T.year}${T.line ? ' · ' + T.line : ''} · ${L.name} (${L.unofficial})`;
      await p.pdf({ path: out, format: 'A4', printBackground: true, displayHeaderFooter: true,
        headerTemplate: '<div></div>',
        footerTemplate: `<div style="width:100%;font-family:'Noto Sans','DejaVu Sans',sans-serif;font-size:7pt;color:#666;padding:0 16mm;display:flex;justify-content:space-between"><span>${esc(foot)}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
        margin: { top: '15mm', bottom: '17mm', left: '16mm', right: '16mm' } });
      await ctx.close();
      built.push({ id: rec.id, lang, file: path.relative(ROOT, out), bytes: fs.statSync(out).size });
      console.log('built', path.relative(ROOT, out));
    }
  } finally { await browser.close(); }
  // the figure crops go in as lossless PNG: recompress them (tools/kphe-translate/compress.py)
  if (built.length) {
    const r = require('child_process').spawnSync('python3', ['-W', 'ignore', path.join(__dirname, 'compress.py'), ...built.map(b => path.join(ROOT, b.file))], { stdio: ['ignore', 'ignore', 'inherit'] });
    if (r.status) throw new Error('compress.py failed');
  }
  return built;
}
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
module.exports = { records, merged, complete, outName, outDir, paperHtml, clean, contestArg };
