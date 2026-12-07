#!/usr/bin/env node
/* Builds ai/problem-index.json, the problems Haneul (the AI chat, community/src/ai-lookup.js) can look up and read:
   the Korean exam items of practice/data/*.json (body, choices, answer) and the exam-track items of
   practice/track/*.json (question, choices, answer, solution), as plain text with formulas in $…$. The olympiad archive
   (practice/problemset.json, practice/archive-links.json) is read by the Worker as it is and is not copied here.
   One row per problem:
     kr:    [id, src, exam, year, month, subject, number, text, choices, answer]
            exam: csat (수능; year is the 학년도), mock (평가원 모의평가), edu (교육청 학력평가); subject 1 | 2 (물리학Ⅰ, Ⅱ)
     track: [id, track, unit, text, choices, answer, solution]
   Run: node tools/build-ai-index.cjs [--check] */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'ai/problem-index.json');
const TEXT = 1600, SOL = 2400, CHOICE = 160;

const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const segs = p => (p || []).map(s => s.m != null ? `$${s.m}$` : s.t || '').join('');
const blocks = b => (b || []).map(x => x.p ? segs(x.p) : x.mb != null ? `$$${x.mb}$$` : x.f ? `[그림: ${x.alt || ''}]` : '').filter(Boolean).join('\n');

/* «2021학년도 대학수학능력시험 물리학Ⅱ 6번», «2020년 6월 평가원 모의평가 물리학Ⅰ 3번», «2020년 4월 전국연합학력평가 물리학Ⅱ 1번» */
function parseSrc(src) {
  const s = String(src || ''), subject = /물리학?\s*(?:Ⅱ|II|2)/.test(s) ? 2 : /물리학?\s*(?:Ⅰ|I|1)/.test(s) ? 1 : 0;
  const number = +(s.match(/(\d+)\s*번/) || [])[1] || 0;
  let m = s.match(/(\d{4})학년도\s*대학수학능력시험/);
  if (m) return {exam: 'csat', year: +m[1], month: 11, subject, number};
  m = s.match(/(\d{4})년\s*(\d{1,2})월\s*(평가원|전국연합)/);
  if (m) return {exam: m[3] === '평가원' ? 'mock' : 'edu', year: +m[1], month: +m[2], subject, number};
  return {exam: '', year: +(s.match(/(\d{4})/) || [])[1] || 0, month: 0, subject, number};
}

const kr = [];
for (const f of fs.readdirSync(path.join(ROOT, 'practice/data')).filter(f => f.endsWith('.json')).sort()) {
  for (const i of JSON.parse(fs.readFileSync(path.join(ROOT, 'practice/data', f), 'utf8')).items || []) {
    const p = parseSrc(i.src);
    kr.push([i.id, i.src || '', p.exam, p.year, p.month, p.subject, p.number, clip(blocks(i.b), TEXT),
      (i.ch || []).map(c => clip(blocks(c.c), CHOICE)), i.a ?? null]);
  }
}
kr.sort((a, b) => a[0].localeCompare(b[0]));

const answerOf = i => i.type === 'mc' ? (Number.isInteger(i.answer) && i.choices ? `(${String.fromCharCode(65 + i.answer)}) ${clip(i.choices[i.answer], CHOICE)}` : String(i.answer))
  : i.answer && typeof i.answer === 'object' ? `${i.answer.value}${i.answer.unit ? ' ' + i.answer.unit : ''}` : String(i.answer ?? '');
const track = [];
for (const f of fs.readdirSync(path.join(ROOT, 'practice/track')).filter(f => f.endsWith('.json')).sort()) {
  const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'practice/track', f), 'utf8'));
  for (const i of j.items || []) track.push([i.id, j.track || f.replace(/\.json$/, ''), i.unit || '', clip(i.q, TEXT),
    (i.choices || []).map(c => clip(c, CHOICE)), answerOf(i), clip(i.sol, SOL)]);
}
track.sort((a, b) => a[0].localeCompare(b[0]));

const tracks = Object.fromEntries((JSON.parse(fs.readFileSync(path.join(ROOT, 'practice/tracks.json'), 'utf8')).tracks || []).map(t => [t.key, t.name?.en || t.key]));
const body = JSON.stringify({version: 1, tracks, kr, track}).replace(/\],\["/g, '],\n["') + '\n';
if (process.argv.includes('--check')) {
  if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== body) { console.error('ai/problem-index.json is out of date: node tools/build-ai-index.cjs'); process.exit(1); }
  console.log('ai index ok', kr.length + track.length);
} else {
  fs.mkdirSync(path.dirname(OUT), {recursive: true});
  fs.writeFileSync(OUT, body);
  console.log(kr.length, 'exam items,', track.length, 'track items,', (body.length / 1024).toFixed(0), 'KB');
}
