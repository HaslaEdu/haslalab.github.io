// Puts every contest problem in Practice (practice/contest/*.json) into one of the standard units of
// learn-path.js (mechanics/energy, em/induction, …), so "skills by unit" counts it under physics, not under
// its contest's name. Reads the problem text; an AI picks the unit that carries most of the marks.
// Run: NODE_USE_ENV_PROXY=1 node tools/practice/classify-contest-units.mjs [--redo]
// Output: practice/contest-units.json  {"version":1,"units":{"<item id>":"<area>/<subtopic>"}}
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const LP = createRequire(import.meta.url)(path.join(ROOT, 'learn-path.js'));
const OUT = path.join(ROOT, 'practice/contest-units.json');
const MODEL = process.env.UNIT_MODEL || 'gemini-3.5-flash';
const AREAS = LP.AREAS.filter(a => !['math', 'experiment'].includes(a.key));
const KEYS = new Set(AREAS.flatMap(a => a.subtopics.map(s => a.key + '/' + s.key)));
const LIST = AREAS.map(a => `${a.key}: ${a.subtopics.map(s => `${a.key}/${s.key} (${s.name.en})`).join(', ')}`).join('\n');

const done = fs.existsSync(OUT) && !process.argv.includes('--redo') ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {version: 1, units: {}};
const text = b => (b || []).map(x => typeof x === 'string' ? x : x.t || (x.p || []).map(y => y.t || (y.m ? '$' + y.m + '$' : '')).join('') || '').join('\n');
const items = [];
for (const f of fs.readdirSync(path.join(ROOT, 'practice/contest')).filter(f => f.endsWith('.json'))) {
  const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'practice/contest', f), 'utf8'));
  for (const it of d.items) if (!done.units[it.id]) items.push({id: it.id, title: it.title || '', body: text(it.b).slice(0, 3500)});
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ask(it) {
  const prompt = `Pick the one physics unit that carries most of this olympiad problem. Reply with JSON only: {"unit":"area/subtopic"}.\nUnits:\n${LIST}\n\nProblem "${it.title}":\n${it.body}`;
  for (let i = 0; i < 5; i++) {
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', {method: 'POST',
        headers: {'Content-Type': 'application/json', Authorization: 'Bearer x'}, signal: AbortSignal.timeout(90000),
        body: JSON.stringify({model: MODEL, messages: [{role: 'user', content: prompt}], temperature: 0, response_format: {type: 'json_object'}})});
      const j = await r.json();
      if (!r.ok) { await sleep(3000 * (i + 1)); continue; }
      const t = j.choices?.[0]?.message?.content || '';
      const u = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)).unit;
      if (KEYS.has(u)) return u;
    } catch (e) { await sleep(3000 * (i + 1)); }
  }
  return null;
}
const save = () => fs.writeFileSync(OUT, JSON.stringify({version: 1, units: Object.fromEntries(Object.entries(done.units).sort())}).replace(/","/g, '",\n"') + '\n');
console.error(items.length, 'to classify');
let n = 0;
const q = [...items];
await Promise.all(Array.from({length: 8}, async () => { while (q.length) { const it = q.shift(); const u = await ask(it); if (u) done.units[it.id] = u; if (++n % 50 === 0) { save(); console.error(n); } } }));
save();
console.error('done', Object.keys(done.units).length);
