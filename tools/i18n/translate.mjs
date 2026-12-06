#!/usr/bin/env node
/* Translates i18n/strings.json (tools/i18n/collect.cjs) into every reader language of site-i18n.js and writes
   i18n/<lang>.json as {"strings": {english template: translation}}. Only strings missing from a dictionary are sent, so
   a run after a small change costs little. Each translation must keep the template's {0}, {1}, … exactly; one that does
   not is dropped (the page then shows the English).

   The writing rules are the site's own (no "AI voice", in any language): plain words, the register a good teacher uses
   on a school website, short labels, no hype. They are in STYLE below and apply to every language.

   Model: Gemini through its OpenAI-compatible endpoint. Key: GEMINI_API_KEY, or a proxy that adds it.
   Run: node tools/i18n/translate.mjs [es fr …] [--limit N] */
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const I = require(path.join(ROOT, 'site-i18n.js'));
const MODEL = process.env.I18N_MODEL || 'gemini-3.5-flash';
const URL_ = process.env.I18N_URL || 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
const KEY = process.env.GEMINI_API_KEY || 'proxy';
const BATCH = 70, PARALLEL = 6;

const STYLE = `How to write (these rules matter as much as accuracy):
- Plain, everyday words. Never use inflated words or their equivalents in the target language: delve, boast, leverage, harness, unleash, elevate, unlock, navigate (figuratively), foster, underscore, showcase, vibrant, robust, seamless, dynamic, comprehensive, invaluable, pivotal, intricate, nuanced, multifaceted, game-changer, testament to, "in today's fast-paced world", "ever-evolving landscape".
- No filler openers ("It's important to note that", "It's worth mentioning").
- Do not add anything: no extra adjectives, no lists of three that the English does not have, no "not just X but Y", no exclamation marks the English does not have, no emoji, no em-dashes where the English has none.
- Keep the length and tone of the English. A button label stays a short label (a verb or a noun, not a sentence). Casual stays casual.
- Sound like a careful teacher writing for students on a school website, not like marketing copy.`;

const system = lang => `You translate the interface text of HaslaLab, a physics practice and physics olympiad website for school and university students, from English into ${I.LANGS.find(l => l.code === lang).en}.
You get a JSON array of strings. Reply with a JSON array of the same length and order, each item the translation of the item at that position. Output the JSON array only.
Rules:
- Keep every placeholder like {0}, {1} exactly as written, once each. They stand for numbers.
- Keep unchanged: product and contest names (HaslaLab, HaslaEdu, HPhO, IPhO, APhO, EuPhO, USAPhO, F=ma, JEE, AP Physics, Physics Cup, PLANCKS, …), people's names, units, symbols, formulas, keyboard shortcuts, file names and anything in Latin script that is a code or an abbreviation.
- Physics terms: use the standard term that textbooks in that language use.
- Items can be fragments of a sentence (split around a number or a link); translate each so it reads naturally where it stands.
- Use the polite but friendly register the site uses with students${lang === 'ja' ? ' (です/ます)' : lang === 'de' || lang === 'fr' || lang === 'ru' ? ' (address the reader informally only if the English is casual; otherwise the polite form)' : ''}.
${STYLE}`;

const placeholders = s => (s.match(/\{\d+\}/g) || []).sort().join(',');
async function ask(lang, list, tries = 3) {
  for (let t = 0; t < tries; t++) {
    try {
      const r = await fetch(URL_, {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + KEY},
        body: JSON.stringify({model: MODEL, temperature: 0.2,
          messages: [{role: 'system', content: system(lang)}, {role: 'user', content: JSON.stringify(list)}]})});
      const j = await r.json();
      if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 300));
      let text = j.choices?.[0]?.message?.content || '';
      text = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
      const arr = JSON.parse(text);
      if (!Array.isArray(arr) || arr.length !== list.length) throw new Error('length ' + (arr?.length) + ' ≠ ' + list.length);
      return arr;
    } catch (e) {
      if (t === tries - 1) { console.warn(lang, 'batch failed:', e.message.slice(0, 160)); return null; }
      await new Promise(r => setTimeout(r, 1500 * (t + 1)));
    }
  }
}

const args = process.argv.slice(2), limitAt = args.indexOf('--limit'), LIMIT = limitAt >= 0 ? +args[limitAt + 1] : Infinity;
const wanted = args.filter((a, i) => !a.startsWith('--') && (limitAt < 0 || i !== limitAt + 1));
const langs = (wanted.length ? wanted : I.CODES).filter(l => l !== 'ko' && l !== 'en');
const strings = JSON.parse(fs.readFileSync(path.join(ROOT, 'i18n', 'strings.json'), 'utf8'));

for (const lang of langs) {
  const file = path.join(ROOT, 'i18n', lang + '.json');
  const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).strings || {} : {};
  const dict = {};
  for (const k of strings) if (old[k] != null) dict[k] = old[k];
  const need = strings.filter(k => dict[k] == null).slice(0, LIMIT);
  const batches = [];
  for (let i = 0; i < need.length; i += BATCH) batches.push(need.slice(i, i + BATCH));
  let done = 0, dropped = 0;
  const work = async () => {
    for (let b; (b = batches.shift());) {
      let out = await ask(lang, b);
      if (!out && b.length > 10) {   /* a batch that keeps failing: halves */
        const h = Math.ceil(b.length / 2), a = await ask(lang, b.slice(0, h)), c = await ask(lang, b.slice(h));
        out = a && c ? [...a, ...c] : null;
      }
      if (out) b.forEach((k, i) => {
        const v = typeof out[i] === 'string' ? out[i].trim() : '';
        if (v && placeholders(v) === placeholders(k)) dict[k] = v; else dropped++;
      });
      done += b.length;
    }
  };
  await Promise.all(Array.from({length: PARALLEL}, work));
  const sorted = Object.fromEntries(strings.filter(k => dict[k] != null).map(k => [k, dict[k]]));
  fs.writeFileSync(file, JSON.stringify({lang, model: MODEL, strings: sorted}, null, 0).replace(/","/g, '",\n"') + '\n');
  console.log(`${lang}: ${Object.keys(sorted).length}/${strings.length} (${need.length} asked, ${dropped} dropped)`);
}
