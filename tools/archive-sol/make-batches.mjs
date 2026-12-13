#!/usr/bin/env node
/* Work batches for the archive solutions (archive-sol-v1): one line per archive paper that has its problem text
   (tools/archive-text/results) and an official solution PDF (practice/archive-links.json: [paper, solution, whole,
   paper ko, solution ko]). The solution is transcribed from the solution PDF in its own language, with English and
   Korean added, problem by problem, numbered like the paper's text record (`numbers`).

     s-NNN   batches of about --size problems (default 10); papers sharing one solution PDF stay together.

   node tools/archive-sol/make-batches.mjs [--size 10] */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const size = Number(process.argv[process.argv.indexOf('--size') + 1]) || 10;
const BASE = 'https://haslalab-pdf.haslalab.workers.dev/pdf/';
const url = x => !x ? '' : /^https:/.test(x) ? x : BASE + x;
const LANGS = {EN: 'en', KO: 'ko', KR: 'ko', RU: 'ru', VI: 'vi', VN: 'vi', ZH: 'zh', CN: 'zh', JA: 'ja', JP: 'ja', DE: 'de', FR: 'fr', ES: 'es', PL: 'pl', HU: 'hu', ET: 'et', RO: 'ro', PT: 'pt', IT: 'it', UK: 'uk', FI: 'fi', CS: 'cs', SK: 'sk', LT: 'lt', LV: 'lv', ID: 'id', TR: 'tr', BG: 'bg', HR: 'hr', SL: 'sl', SR: 'sr', NL: 'nl', SV: 'sv', DA: 'da', NO: 'no', AZ: 'az', KK: 'kk', MN: 'mn', TH: 'th', HE: 'he', FA: 'fa', AR: 'ar'};
const langOf = u => { const f = decodeURIComponent(String(u).split(/[?#]/)[0].split('/').pop() || '').replace(/\.pdf$/i, '');
  const t = f.split(/[_\-\s.]+/).reverse().find(t => LANGS[t] && t === t.toUpperCase()); return t ? LANGS[t] : null; };
const links = JSON.parse(fs.readFileSync(path.join(ROOT, 'practice/archive-links.json'), 'utf8')).links;
const recs = new Map();
const RES = path.join(ROOT, 'tools/archive-text/results');
for (const f of fs.readdirSync(RES).filter(f => f.endsWith('.jsonl') && f !== 'pilot.jsonl').sort())
  for (const l of fs.readFileSync(path.join(RES, f), 'utf8').split('\n')) {
    if (!l.trim()) continue; let r; try { r = JSON.parse(l); } catch { continue; }
    if (r?.id && Array.isArray(r.problems) && r.problems.length) recs.set(r.id, r);
  }
const lines = [];
for (const [id, r] of recs) {
  const own = links[id] || Object.entries(links).find(([k]) => k.startsWith(id + '-Q'))?.[1];
  if (!own) continue;
  const sol = url(own[1]), solKo = url(own[4]);
  if (!sol && !solKo) continue;
  // efo file names use LV for lõppvoor (final round), not Latvian
  const pick = sol || solKo, lang = (r.contest === 'efo' && langOf(pick) === 'lv' ? 'et' : langOf(pick)) || (pick === solKo ? 'ko' : r.source_language || 'en');
  lines.push({id, contest: r.contest, year: r.year, code: r.code, paper: pick, paper_language: lang,
    need: [...new Set([lang, 'en', 'ko'])], refs: sol && solKo && solKo !== sol ? {ko: solKo} : {},
    problem_paper: r.paper, numbers: r.problems.map(p => String(p.n)), whole_pdf: !!own[2] || Object.keys(links).some(k => k !== id && !k.startsWith(id + '-Q') && url(links[k][1]) === pick)});
}
/* papers sharing one solution PDF together, then by contest and year */
lines.sort((a, b) => a.contest.localeCompare(b.contest) || String(a.year).localeCompare(String(b.year)) || a.paper.localeCompare(b.paper) || a.id.localeCompare(b.id));
for (const f of fs.readdirSync(path.join(HERE, 'batches')).filter(f => /^s-\d+\.jsonl$/.test(f))) fs.unlinkSync(path.join(HERE, 'batches', f));
let batch = [], n = 0, count = 0;
const flush = () => { if (!batch.length) return; n++; fs.writeFileSync(path.join(HERE, 'batches', `s-${String(n).padStart(3, '0')}.jsonl`), batch.map(x => JSON.stringify(x)).join('\n') + '\n'); batch = []; count = 0; };
for (const [i, x] of lines.entries()) {
  batch.push(x); count += x.numbers.length;
  if (count >= size && lines[i + 1]?.paper !== x.paper) flush();
}
flush();
console.log(`${lines.length} papers, ${lines.reduce((s, x) => s + x.numbers.length, 0)} problems → ${n} batches`);
