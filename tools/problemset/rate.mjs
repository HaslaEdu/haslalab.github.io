// Rates every physics olympiad theory problem in the archive for the problem list (#/problems):
// field (mechanics, em, thermal, optics, waves, modern, astro), up to three topic tags and a starting difficulty
// rating on an 800–3500 scale. The rating is only the starting point; solvers' results move it on the server.
// Reads the problem paper's first pages where the archive has a PDF, else the title alone.
// Run: NODE_USE_ENV_PROXY=1 node tools/problemset/rate.mjs [--only ipho,apho] [--redo]
// Output: tools/problemset/ratings.json  (then: node tools/problemset/build.cjs)
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const OUT = path.join(ROOT, 'tools/problemset/ratings.json');
const CACHE = path.join(os.tmpdir(), 'hl-problemset-pdf');
fs.mkdirSync(CACHE, {recursive: true});
const PDF_BASE = 'https://haslalab-pdf.haslalab.workers.dev/pdf/';
const MODEL = process.env.RATE_MODEL || 'gemini-3.5-flash';
export const CONTESTS = ['ipho', 'apho', 'eupho', 'nbpho', 'opho', 'physcup', 'ruphox', 'ruphoy', 'ruphow', 'wopho', 'gpho', 'ispho', 'rmph', 'plancks', 'izho', 'inpho', 'oibf'];
const NAMES = {ipho: 'International Physics Olympiad', apho: 'Asian-Pacific Physics Olympiad', eupho: 'European Physics Olympiad',
  nbpho: 'Nordic-Baltic Physics Olympiad', opho: 'Online Physics Olympiad', physcup: 'Physics Cup (Jaan Kalda)', ruphox: 'All-Russian Physics Olympiad, final round',
  ruphoy: 'Russian olympiad (Moscow / regional round, grades 9-11)', ruphow: 'Russian olympiad (Leningrad / St Petersburg)', wopho: 'World Physics Olympiad',
  gpho: 'Gulf Physics Olympiad', ispho: 'International Science Physics Olympiad', rmph: 'Romanian Master of Physics', plancks: 'PLANCKS (university students)',
  izho: 'International Zhautykov Olympiad', inpho: 'Indian National Physics Olympiad', oibf: 'Ibero-American Physics Olympiad'};

const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
const redo = args.includes('--redo');

global.window = {};
for (const f of fs.readdirSync(path.join(ROOT, 'catalogue'))) if (f.startsWith('theory-')) eval(fs.readFileSync(path.join(ROOT, 'catalogue', f), 'utf8'));
const THEORY = window.THEORY;

const list = [];
for (const c of CONTESTS) {
  if (only && !only.includes(c)) continue;
  for (const [y, v] of Object.entries(THEORY[c] || {})) for (const [code, title] of v.p || []) {
    const f = v.f?.[code] || v.f?.T || {};
    const paper = f.papers?.en || f.paper || '';
    list.push({id: `${c}-${y}-${code}`, c, y, code, title, paper: /^pdfx\//.test(paper) ? '' : paper, whole: !v.f?.[code] && !!v.f?.T});
  }
}
const done = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {model: MODEL, items: {}};

const SYSTEM = `You rate physics olympiad theory problems for a problem list like a competitive-programming problemset.
Reply with JSON only: {"field":"...","tags":["..."],"rating":n,"why":"..."}
field: the main physics area, one of: mechanics, em, thermal, optics, waves, modern, astro.
  em = electricity, magnetism, circuits, electrodynamics. thermal = thermodynamics, statistical physics, fluids-as-heat.
  waves = oscillations, sound, wave mechanics of strings/water. optics = geometric and wave optics.
  modern = relativity, quantum, atomic, nuclear, particle, solid state. astro = astrophysics, cosmology, orbits at astronomical scale.
  Fluids and continuum mechanics go to mechanics. A problem in several areas: the one with most of the marks.
tags: 1 to 3 short lowercase English topic tags (e.g. "rigid body", "rc circuit", "adiabatic process", "special relativity").
rating: starting difficulty on this scale, a multiple of 100:
   800-1100  routine textbook / national first round (easy F=ma)
  1200-1500  national olympiad, early parts easy
  1600-1900  strong national final; easy IPhO/APhO problem
  2000-2400  typical IPhO / APhO / EuPhO problem
  2500-2900  hard IPhO problem; typical Physics Cup / EuPhO hard
  3000-3500  among the hardest olympiad problems ever set
  Judge the whole problem (all parts) for a strong high-school olympiad student, not for a university physicist.
  Use what you know about the actual problem and its medal statistics if you recognise it.
why: one short sentence.`;

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function chat(messages) {
  for (let i = 0; i < 5; i++) {
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', {method: 'POST',
        headers: {'Content-Type': 'application/json', Authorization: 'Bearer x'},
        body: JSON.stringify({model: MODEL, messages, temperature: 0.2, response_format: {type: 'json_object'}}), signal: AbortSignal.timeout(120000)});
      const j = await r.json();
      if (!r.ok) { await sleep(3000 * (i + 1)); continue; }
      const t = j.choices?.[0]?.message?.content || '';
      return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
    } catch (e) { await sleep(3000 * (i + 1)); }
  }
  return null;
}
async function paperText(p) {
  if (!p.paper) return '';
  const url = /^https?:/.test(p.paper) ? p.paper : PDF_BASE + p.paper;
  const file = path.join(CACHE, p.paper.replace(/[^\w.-]+/g, '_').slice(-120));
  try {
    if (!fs.existsSync(file)) {
      const r = await fetch(url, {signal: AbortSignal.timeout(60000)});
      if (!r.ok) return '';
      fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
    }
    const txt = execFileSync('pdftotext', ['-l', '4', '-enc', 'UTF-8', file, '-'], {maxBuffer: 1 << 24, timeout: 30000, stdio: ['ignore', 'pipe', 'ignore']}).toString();
    return txt.replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').slice(0, 6000);
  } catch (e) { return ''; }
}
async function rate(p) {
  const text = await paperText(p);
  const user = `Contest: ${NAMES[p.c]} ${p.y}, problem ${p.code}: "${p.title}"` + (p.whole ? '\n(The text below is the whole paper; rate only this problem.)' : '') +
    (text ? `\n\nStart of the paper (extracted text, figures missing):\n${text}` : '\n\n(No text available; rate from the title and what you know.)');
  const j = await chat([{role: 'system', content: SYSTEM}, {role: 'user', content: user}]);
  if (!j) return null;
  const field = ['mechanics', 'em', 'thermal', 'optics', 'waves', 'modern', 'astro'].includes(j.field) ? j.field : 'mechanics';
  const rating = Math.min(3500, Math.max(800, Math.round(Number(j.rating) / 100) * 100 || 2000));
  const tags = (Array.isArray(j.tags) ? j.tags : []).map(t => String(t).toLowerCase().trim().slice(0, 30)).filter(Boolean).slice(0, 3);
  return {field, tags, rating, why: String(j.why || '').slice(0, 200), src: text ? 'paper' : 'title'};
}

const todo = list.filter(p => redo || !done.items[p.id]);
console.error(`${list.length} problems, ${todo.length} to rate with ${MODEL}`);
let n = 0;
const save = () => { done.model = MODEL; done.items = Object.fromEntries(Object.entries(done.items).sort()); fs.writeFileSync(OUT, JSON.stringify(done, null, 0).replace(/\},"/g, '},\n"')); };
const queue = [...todo];
await Promise.all(Array.from({length: 8}, async () => {
  while (queue.length) {
    const p = queue.shift();
    const r = await rate(p);
    if (r) done.items[p.id] = r;
    if (++n % 25 === 0) { save(); console.error(n, '/', todo.length); }
  }
}));
save();
console.error('done', Object.keys(done.items).length);
