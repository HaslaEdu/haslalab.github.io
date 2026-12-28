#!/usr/bin/env node
/* Checks archive-text result files (format archive-text-v1; see tools/archive-text/README.md).

   node tools/archive-text/check.mjs --check                 every results/*.jsonl
   node tools/archive-text/check.mjs --check results/b001.jsonl [more files]

   Checks: one record per batch line (problem count, ids, paper URL and hash), required languages in every block,
   math spans ($…$, $$…$$) byte-identical and in the same order in every language of a block, KaTeX syntax,
   figure references ({{fig:ID}} markers and problem.figures), figure files and their SHA-256 and size, page/bbox
   bounds and points. Prints one line per problem found, then the errors. Exit code 1 when there is any error. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const require = createRequire(import.meta.url);
let katex = null;
try { katex = require(path.join(ROOT, 'vendor/katex/katex.min.js')); } catch { /* syntax check skipped */ }

export const FORMAT = 'archive-text-v1';
export const LANG = /^[a-z]{2}$/;
export const MATH = /\$\$[\s\S]+?\$\$|\$[^$\n]+?\$/g;
export const FIG_MARK = /\{\{fig:([a-z0-9][a-z0-9_-]{0,40})\}\}/g;
export const mathSpans = t => String(t).match(MATH) || [];
const sha = b => crypto.createHash('sha256').update(b).digest('hex');

export function batchIndex(dir = path.join(HERE, 'batches')) {
  const map = new Map();
  if (!fs.existsSync(dir)) return map;
  // fix-* batches re-list ids an older batch could not finish; read them last so they win.
  const files = fs.readdirSync(dir).filter(f => /\.jsonl$/.test(f)).sort((a, b) => (a.startsWith('fix-') - b.startsWith('fix-')) || (a < b ? -1 : a > b ? 1 : 0));
  for (const f of files) {
    const batch = f.replace(/\.jsonl$/, '');
    fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach(l => {
      if (!l.trim()) return;
      const x = JSON.parse(l);
      map.set(x.id, {...x, batch});
    });
  }
  return map;
}

function katexErrors(math) {
  if (!katex) return null;
  const display = math.startsWith('$$');
  const body = display ? math.slice(2, -2) : math.slice(1, -1);
  try { katex.renderToString(body, {displayMode: display, throwOnError: true, strict: 'ignore'}); return null; }
  catch (e) { return e.message.replace(/\s+/g, ' ').slice(0, 160); }
}

/** The problem list's rating areas and scale (tools/problemset/ratings.json, tools/problem-bank/bank-rating-scale.py). */
export const RATING_FIELDS = ['mechanics', 'em', 'thermal', 'optics', 'waves', 'modern', 'astro'];
function checkRating(r, at, E) {
  if (!r || typeof r !== 'object') return E(`${at}: {rating, field, tags, why} is required (the problem list's 800-3500 scale)`);
  if (!Number.isInteger(r.rating) || r.rating < 800 || r.rating > 3500 || r.rating % 10) E(`${at}: rating must be a multiple of 10 in 800..3500`);
  if (!RATING_FIELDS.includes(r.field)) E(`${at}: field must be one of ${RATING_FIELDS.join(', ')}`);
  if (!Array.isArray(r.tags) || !r.tags.length || r.tags.length > 3 || !r.tags.every(t => typeof t === 'string' && t.trim() && t === t.toLowerCase())) E(`${at}: tags must be 1-3 lower-case topic words`);
  if (typeof r.why !== 'string' || r.why.trim().length < 10) E(`${at}: why (one sentence on what makes it easy or hard) is required`);
}
/** An answer from an official key: {kind: "choice", accepted: [[labels]]}, {kind: "numeric", accepted: [{value} | {min, max}]}, {kind: "dropped"}. */
function checkAnswer(a, labels, at, E) {
  if (!a || typeof a !== 'object') return E(`${at}: must be an object`);
  if (a.kind === 'choice') {
    if (!Array.isArray(a.accepted) || !a.accepted.length || !a.accepted.every(x => Array.isArray(x) && x.length && x.every(l => typeof l === 'string'))) E(`${at}: choice answers list the accepted label sets`);
    else if (labels.length) for (const l of a.accepted.flat()) if (!labels.includes(l)) E(`${at}: ${l} is not a choice label`);
    if (!labels.length) E(`${at}: a choice answer needs the problem's choices`);
  } else if (a.kind === 'numeric') {
    if (!Array.isArray(a.accepted) || !a.accepted.length || !a.accepted.every(x => Number.isFinite(x?.value) || (Number.isFinite(x?.min) && Number.isFinite(x?.max) && x.min <= x.max))) E(`${at}: numeric answers list {value} or {min, max}`);
  } else if (a.kind !== 'dropped') E(`${at}: kind must be choice, numeric or dropped`);
}

function checkBox(at, x, pages, errors) {
  if (!Number.isInteger(x?.page) || x.page < 1 || (pages && x.page > pages)) errors.push(`${at}: page ${x?.page} outside 1..${pages}`);
  const b = x?.bbox;
  if (!Array.isArray(b) || b.length !== 4 || !b.every(v => typeof v === 'number' && v >= 0 && v <= 1) || b[0] >= b[2] || b[1] >= b[3])
    errors.push(`${at}: bbox must be [x0,y0,x1,y1] within 0..1`);
}

/** Checks one record. Returns {errors, warnings, problems}. `want` is its batch line, if known. */
export function checkRecord(rec, want, {root = HERE, katexCheck = true, format = FORMAT} = {}) {
  const errors = [], warnings = [], at0 = rec?.id || '?';
  const E = m => errors.push(`${at0}: ${m}`), W = m => warnings.push(`${at0}: ${m}`);
  if (!rec || typeof rec !== 'object') return {errors: ['not an object'], warnings, problems: 0};
  if (rec.format !== format) E(`format must be "${format}"`);
  for (const k of ['id', 'contest', 'code', 'paper']) if (typeof rec[k] !== 'string' || !rec[k]) E(`missing ${k}`);
  if (!Number.isInteger(rec.year) && !/^\d{4}-\d+$/.test(String(rec.year))) E('missing year'); // an integer, or a session such as "2025-1" (KPhE)
  if (want) {
    for (const k of ['contest', 'year', 'code', 'paper']) if (want[k] !== undefined && rec[k] !== want[k]) E(`${k} ${JSON.stringify(rec[k])} differs from the batch (${JSON.stringify(want[k])})`);
    if (want.expected_problems && Array.isArray(rec.problems) && rec.problems.length !== want.expected_problems)
      E(`${rec.problems.length} problems, the paper's file name says ${want.expected_problems}`);
  }
  if (!/^[a-f0-9]{64}$/.test(rec.paper_sha256 || '')) E('paper_sha256 must be the SHA-256 of the PDF (info.json)');
  if (!Number.isInteger(rec.pages) || rec.pages < 1) E('pages must be the PDF page count');
  const src = rec.source_language;
  if (!LANG.test(src || '')) E('source_language must be a two-letter code');
  const langs = Array.isArray(rec.languages) ? rec.languages : [];
  if (!langs.length || !langs.every(l => LANG.test(l)) || new Set(langs).size !== langs.length) E('languages must list two-letter codes once');
  if (src && !langs.includes(src)) E('languages must include source_language');
  const need = [...new Set([src, ...(want?.need || ['en', 'ko'])])].filter(Boolean);
  for (const l of need) if (!langs.includes(l)) E(`language ${l} is required for this batch`);
  if (!['complete', 'partial'].includes(rec.status)) E('status must be "complete" or "partial"');
  if (rec.status === 'partial' && !rec.notes) E('a partial record needs notes saying what is missing');

  // Figures
  const figs = new Map();
  for (const [i, f] of (Array.isArray(rec.figures) ? rec.figures : []).entries()) {
    const at = `figures[${i}]`;
    if (!/^[a-z0-9][a-z0-9_-]{0,40}$/.test(f?.id || '')) { E(`${at}: id must be lower-case letters, digits, - or _`); continue; }
    if (figs.has(f.id)) E(`${at}: duplicate figure id ${f.id}`);
    figs.set(f.id, f);
    const fat = `${at} ${f.id}`, problemsAt = [];
    checkBox(fat, f, rec.pages, errors);
    if (typeof f.givens_only !== 'boolean') E(`${fat}: givens_only must be true (only data given in the problem) or false (shows an answer)`);
    if (f.label != null && (typeof f.label !== 'object' || !Object.entries(f.label).every(([l, t]) => LANG.test(l) && typeof t === 'string' && t.trim())))
      E(`${fat}: label must be {lang: text}`);
    const expect = `figures/${rec.id}/${f.id}.png`;
    if (f.file !== expect) { E(`${fat}: file must be ${expect} (run crop.py --apply)`); continue; }
    const file = path.join(root, f.file);
    if (!fs.existsSync(file)) { E(`${fat}: ${f.file} not found (run crop.py --apply)`); continue; }
    const bytes = fs.readFileSync(file);
    if (bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') E(`${fat}: not a PNG`);
    if (sha(bytes) !== f.sha256) E(`${fat}: sha256 does not match the file (run crop.py --apply again)`);
    if (bytes.length > 4 * 1024 * 1024) E(`${fat}: over 4 MiB`);
    const w = bytes.readUInt32BE(16), h = bytes.readUInt32BE(20);
    if (w !== f.width || h !== f.height) E(`${fat}: width/height do not match the file`);
  }

  // Problems
  const problems = Array.isArray(rec.problems) ? rec.problems : [];
  if (!problems.length) E('problems must list at least one problem');
  const ns = new Set(), used = new Set();
  let mathCount = 0;
  for (const [pi, p] of problems.entries()) {
    const pat = `problem ${p?.n ?? pi + 1}`;
    if (typeof p?.n !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,20}$/.test(p.n)) E(`problems[${pi}]: n must be the printed number as a short string ("1", "IV", "T2")`);
    else if (ns.has(p.n)) E(`${pat}: duplicate n`);
    ns.add(p?.n);
    if (p.points != null && !(typeof p.points === 'number' && p.points >= 0)) E(`${pat}: points must be a number`);
    if (p.title != null && (typeof p.title !== 'object' || !Object.keys(p.title).every(l => langs.includes(l)))) E(`${pat}: title must be {lang: text} in the record's languages`);
    if (p.title && need.some(l => !p.title[l])) E(`${pat}: title needs ${need.join(', ')}`);
    if (!Array.isArray(p.spans) || !p.spans.length) E(`${pat}: spans (pages and boxes of the statement) are required`);
    else {
      p.spans.forEach((s, i) => checkBox(`${pat} spans[${i}]`, s, rec.pages, errors));
      const sec = want?.section_pages;
      if (sec) for (const s of p.spans) if (s.page < sec[0] || s.page > sec[1]) E(`${pat}: span page ${s.page} is outside the ${want.section} section (pages ${sec.join('-')})`);
    }
    const pfigs = Array.isArray(p.figures) ? p.figures : [];
    for (const id of pfigs) { if (!figs.has(id)) E(`${pat}: figure ${id} is not in figures`); used.add(id); }
    const blocks = Array.isArray(p.blocks) ? p.blocks : [];
    if (!blocks.length) E(`${pat}: blocks are required`);
    // Choices (multiple-choice options, printed labels kept) are checked like blocks: every language, same math, same figures.
    const choices = p.choices == null ? [] : Array.isArray(p.choices) ? p.choices : (E(`${pat}: choices must be a list`), []);
    const labels = choices.map(c => c?.label);
    for (const [ci, c] of choices.entries()) if (typeof c?.label !== 'string' || !/^[A-Za-z0-9]{1,4}$/.test(c.label) || labels.indexOf(c.label) !== ci) E(`${pat}: choice #${ci + 1} needs its printed label ("A", "1"), once`);
    if (p.answer != null) checkAnswer(p.answer, labels, `${pat} answer`, E);
    const key = want?.answers?.[p.n];
    if (key && JSON.stringify(p.answer) !== JSON.stringify(key)) E(`${pat}: answer must be the official key's, as in the batch line (${JSON.stringify(key)})`);
    if (want?.answers && !key && p.answer != null) E(`${pat}: the batch has no official answer for this question: leave answer out`);
    if (want?.section) checkRating(p.rating, `${pat} rating`, E);
    else if (p.rating != null) checkRating(p.rating, `${pat} rating`, E);
    let partPoints = 0, anyPartPoints = false;
    for (const [bi, b] of [...blocks, ...choices.map(c => ({...c, choice: true}))].entries()) {
      const bat = `${pat} ` + (b.choice ? `choice (${b.label})` : b?.label != null ? `sub-question ${b.label}` : `block #${bi + 1} (no label)`);
      if (!b.choice && b.label != null && (typeof b.label !== 'string' || !b.label.trim() || b.label.length > 20)) E(`${bat}: label must be the printed sub-question label, or null`);
      if (b.points != null) { if (typeof b.points !== 'number' || b.points < 0) E(`${bat}: points must be a number`); else { partPoints += b.points; anyPartPoints = true; } }
      const text = b?.text;
      if (!text || typeof text !== 'object') { E(`${bat}: text {lang: …} missing`); continue; }
      for (const l of Object.keys(text)) if (!langs.includes(l)) E(`${bat}: language ${l} is not in languages`);
      for (const l of need) if (typeof text[l] !== 'string' || !text[l].trim()) E(`${bat}: ${l} text missing`);
      const base = text[src];
      if (typeof base !== 'string') continue;
      const ref = mathSpans(base);
      mathCount += ref.length;
      for (const [l, t] of Object.entries(text)) {
        if (typeof t !== 'string') continue;
        const ms = mathSpans(t);
        if (l !== src && (ms.length !== ref.length || ms.some((m, i) => m !== ref[i]))) {
          const i = ms.findIndex((m, i) => m !== ref[i]);
          E(`${bat}: ${l} math differs from ${src} (${ms.length} vs ${ref.length} spans; first difference ${JSON.stringify(ms[i] ?? null)} vs ${JSON.stringify(ref[i] ?? null)})`);
        }
        const stripped = t.replace(MATH, '');
        if (/(?<!\\)\$/.test(stripped)) E(`${bat}: ${l} has an unpaired $`);
        if (/\\n(?!(?:eq?|u|abla|ot|eg|i|mid|leq|geq|atural|ewline|onumber|otin)\b)/.test(stripped)) E(`${bat}: ${l} has a written-out \\n: use a real line break`);
        if (/\\["']/.test(stripped)) E(`${bat}: ${l} has a backslash before a quotation mark`);
        if (/\\(?:frac|sqrt|alpha|beta|omega|theta|cdot|times|mathrm|vec)\b/.test(stripped)) E(`${bat}: ${l} has LaTeX outside $…$`);
        for (const m of t.matchAll(FIG_MARK)) { if (!figs.has(m[1])) E(`${bat}: ${l} marker {{fig:${m[1]}}} has no figure`); else if (!pfigs.includes(m[1])) E(`${bat}: {{fig:${m[1]}}} not in this problem's figures`); }
        if (l === src && katexCheck) for (const m of ms) { const err = katexErrors(m); if (err) E(`${bat}: KaTeX cannot parse ${m.slice(0, 60)}: ${err}`); }
      }
      const marks = l => [...(text[l] || '').matchAll(FIG_MARK)].map(m => m[1]).join(',');
      for (const l of Object.keys(text)) if (marks(l) !== marks(src)) E(`${bat}: ${l} figure markers differ from ${src}`);
    }
    if (anyPartPoints && typeof p.points === 'number' && Math.abs(partPoints - p.points) > 1e-6) W(`${pat}: sub-question points add up to ${partPoints}, problem points ${p.points}`);
  }
  for (const id of figs.keys()) if (!used.has(id)) E(`figure ${id} is not used by any problem`);
  if (want?.numbers && JSON.stringify(problems.map(p => p.n)) !== JSON.stringify(want.numbers)) E(`problem numbers ${problems.map(p => p.n).join(',')} differ from the paper's (${want.numbers.join(',')})`);
  if (problems.length && !mathCount) W('no $…$ math in the whole record: formulas should be LaTeX');
  return {errors, warnings, problems: problems.length, math: mathCount, figures: figs.size};
}

export function checkFile(file, index = batchIndex()) {
  const errors = [], warnings = [], seen = new Set(), rows = [];
  const batch = path.basename(file).split('.')[0]; // results/<batch>.jsonl, <batch>.run2.jsonl, <batch>.<part>.jsonl
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  lines.forEach((l, i) => {
    if (!l.trim()) return;
    let rec;
    try { rec = JSON.parse(l); } catch { errors.push(`${batch}:${i + 1}: not JSON`); return; }
    const want = index.get(rec.id);
    if (!want) errors.push(`${batch}:${i + 1}: ${rec.id} is not in any batch`);
    else if (want.batch !== batch) errors.push(`${batch}:${i + 1}: ${rec.id} belongs to ${want.batch}`);
    if (seen.has(rec.id)) errors.push(`${batch}:${i + 1}: ${rec.id} appears twice`);
    seen.add(rec.id);
    const r = checkRecord(rec, want);
    errors.push(...r.errors); warnings.push(...r.warnings);
    rows.push({id: rec.id, problems: r.problems, figures: r.figures, math: r.math, languages: rec.languages, status: rec.status});
  });
  const missing = [...index.values()].filter(x => x.batch === batch && !seen.has(x.id)).map(x => x.id);
  return {batch, rows, errors, warnings, missing};
}

function main(argv) {
  if (!argv.includes('--check')) { console.error('Usage: node tools/archive-text/check.mjs --check [results/<batch>.jsonl ...]'); process.exit(2); }
  let files = argv.filter(a => a !== '--check');
  if (!files.length) {
    const d = path.join(HERE, 'results');
    files = fs.existsSync(d) ? fs.readdirSync(d).filter(f => /\.jsonl$/.test(f)).sort().map(f => path.join(d, f)) : [];
  }
  const index = batchIndex();
  let bad = 0, problems = 0, records = 0;
  for (const f of files) {
    const r = checkFile(path.resolve(f), index);
    for (const row of r.rows) console.log(`${row.id}: ${row.problems} problems, ${row.figures} figures, ${row.math} math spans, ${row.languages?.join('+')}, ${row.status}`);
    records += r.rows.length; problems += r.rows.reduce((s, x) => s + x.problems, 0);
    if (r.missing.length) console.log(`${r.batch}: not done yet (${r.missing.length}): ${r.missing.join(' ')}`);
    for (const w of r.warnings) console.log(`warning ${w}`);
    for (const e of r.errors) console.log(`ERROR ${e}`);
    bad += r.errors.length;
  }
  console.log(`${files.length} files, ${records} papers, ${problems} problems, ${bad} errors${katex ? '' : ' (KaTeX not found: syntax not checked)'}`);
  process.exit(bad ? 1 : 0);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
