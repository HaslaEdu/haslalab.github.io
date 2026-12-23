#!/usr/bin/env node
/* The archive text for the site's practice pages, written at publish time (pages.yml, preview.yml), not committed:
   <site>/practice/paper-text/<paper id>.json  {id, src, problems:[{n, title, blocks:[{label, points, text}], choices?, answer?}], figs}
   <site>/practice/paper-fig/<paper id>/<file>.png  the figures cut from the paper (tools/archive-text/figures), and
     <file>_<lang>.png for a figure whose labels were redrawn in that language (figs[id].v = {lang: file})
   practice.js (paperShow) shows a rated archive problem from these, text and figures only, instead of drawing the
   whole paper with pdf.js; the PDF stays one tap away. A problem split out of a paper (`<paper id>-Q<n>`) reads its
   paper's file and takes problem n.
   Run: node tools/archive-text/site-text.mjs --site <published site directory> */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
/* --sol: the official solutions (tools/archive-sol, archive-sol-v1) the same way, into practice/paper-sol and
   practice/paper-sol-fig; practice.js shows them after "I can't solve this" */
const SOL = process.argv.includes('--sol');
const HERE = path.join(path.dirname(fileURLToPath(import.meta.url)), SOL ? '../archive-sol' : ''), RES = path.join(HERE, 'results');
const at = process.argv.indexOf('--site'), site = at > 0 ? process.argv[at + 1] : null;
if (!site) { console.error('usage: site-text.mjs --site <dir> [--sol]'); process.exit(2); }
const textDir = path.join(site, SOL ? 'practice/paper-sol' : 'practice/paper-text'), figDir = path.join(site, SOL ? 'practice/paper-sol-fig' : 'practice/paper-fig');
const ID = /^[a-z0-9][a-z0-9._-]{0,80}$/i;
/* later batch files and .runN reruns win for the same paper */
const recs = new Map();
for (const f of fs.readdirSync(RES).filter(f => f.endsWith('.jsonl') && f !== 'pilot.jsonl').sort())
  for (const line of fs.readFileSync(path.join(RES, f), 'utf8').split('\n')) {
    if (!line.trim()) continue;
    let r; try { r = JSON.parse(line); } catch { continue; }
    if (r && ID.test(r.id || '') && Array.isArray(r.problems) && r.problems.length) recs.set(r.id, r);
  }
/* --sol: solutions HaslaLab wrote where the official one prints none or breaks off (tools/archive-sol/authored/*.jsonl,
   {id, n, mode: "replace" | "append", blocks}); "replace" swaps the problem's blocks, "append" adds after them.
   Their blocks carry by: "haslalab" and practice.js labels them as not official */
if (SOL) {
  const AUTH = path.join(HERE, 'authored');
  for (const f of fs.existsSync(AUTH) ? fs.readdirSync(AUTH).filter(f => f.endsWith('.jsonl')).sort() : [])
    for (const line of fs.readFileSync(path.join(AUTH, f), 'utf8').split('\n')) {
      if (!line.trim()) continue;
      let a; try { a = JSON.parse(line); } catch { continue; }
      const r = recs.get(a?.id), p = r?.problems.find(p => String(p.n) === String(a.n));
      if (!p || !Array.isArray(a.blocks) || !a.blocks.length) { console.warn(`authored: no problem ${a?.id} ${a?.n}`); continue; }
      const mine = a.blocks.map(b => ({ ...b, by: 'haslalab' }));
      p.blocks = a.mode === 'replace' ? mine : [...(p.blocks || []), ...mine];
    }
}
fs.mkdirSync(textDir, { recursive: true });
if (!fs.existsSync(RES)) fs.mkdirSync(RES, { recursive: true });
let papers = 0, figs = 0;
/* practice/paper-text/index.json: {paper id: [problem numbers]}, so the page offers only the problems it can show as text */
const index = {};
for (const [id, r] of recs) {
  const out = { id, src: r.source_language || 'en', problems: [], figs: {} };
  for (const fg of r.figures || []) {
    const from = path.join(HERE, fg.file || ''), name = path.basename(fg.file || '');
    if (!ID.test(fg.id || '') || !/^[\w.-]+\.png$/.test(name) || !fs.existsSync(from)) continue;
    fs.mkdirSync(path.join(figDir, id), { recursive: true });
    fs.copyFileSync(from, path.join(figDir, id, name));
    out.figs[fg.id] = { f: `${id}/${name}`, w: fg.width | 0, h: fg.height | 0 };
    figs++;
    /* the same figure with its labels in another language (relabel.py): {lang: file}, the reader's language wins */
    for (const [lang, v] of Object.entries(fg.variants || {})) {
      const vf = path.join(HERE, v?.file || ''), vn = path.basename(v?.file || '');
      if (!/^[a-z]{2}$/.test(lang) || !/^[\w.-]+\.png$/.test(vn) || !fs.existsSync(vf)) continue;
      fs.copyFileSync(vf, path.join(figDir, id, vn));
      (out.figs[fg.id].v ||= {})[lang] = `${id}/${vn}`;
    }
  }
  for (const p of r.problems)
    out.problems.push({ n: String(p.n ?? ''), title: p.title || null,
      blocks: (p.blocks || []).map(b => ({ label: b.label ?? null, points: b.points ?? null, text: b.text || {}, ...(b.by ? { by: b.by } : {}) })),
      /* a multiple-choice problem's options ({label, text}), and the official key's answer where there is one (JEE:
         {kind: choice, accepted: [[labels]]} or {kind: numeric, accepted: [{value} | {min, max}]}), so the page can check it */
      ...(!SOL && Array.isArray(p.choices) && p.choices.length ? { choices: p.choices.map(c => ({ label: String(c.label ?? ''), text: c.text || {} })) } : {}),
      ...(!SOL && p.answer && ['choice', 'numeric', 'dropped'].includes(p.answer.kind) ? { answer: { kind: p.answer.kind, ...(p.answer.accepted ? { accepted: p.answer.accepted } : {}) } } : {}) });
  fs.writeFileSync(path.join(textDir, id + '.json'), JSON.stringify(out));
  index[id] = out.problems.map(p => p.n);
  papers++;
}
fs.writeFileSync(path.join(textDir, 'index.json'), JSON.stringify(index));
console.log(`${SOL ? 'paper solutions' : 'paper text'}: ${papers} papers, ${figs} figures → ${path.relative(process.cwd(), textDir)}`);
