/* Check the overlay translations in tools/kphe-translate/text/<lang>/<id>.json against the transcription: every
 * problem and block present, and in each block the same figure markers, the same mathematics ($…$ segments,
 * compared as written), the same answer-choice markers ①…⑩, the same statement letters ㄱ ㄴ ㄷ … and the same
 * panel labels (가) (나) … as the English text.
 *
 *     node tools/kphe-translate/check.cjs [lang ...]      (default: every language with a text/ folder)
 *
 * Also exports dump(dir): one source file per paper ({"<n>": [{"ko": …, "en": …}, …]}) for the translators. */
const fs = require('fs'), path = require('path');
const { records } = require('./build.cjs');
const TEXT = path.join(__dirname, 'text');

const figs = t => (t.match(/\{\{fig:[\w-]+\}\}/g) || []).join(' ');
const maths = t => (t.match(/\$\$[\s\S]*?\$\$|\$[^$\n]*\$/g) || []).map(m => m.replace(/\s+/g, '')).sort().join(' ');
const marks = t => (t.match(/[①②③④⑤⑥⑦⑧⑨⑩]/g) || []).join('');
const letters = t => (t.match(/(?<![가-힣])[ㄱ-ㅊ](?![가-힣])/g) || []).sort().join('');
const panels = t => (t.match(/\((?:가|나|다|라|마|바)\)/g) || []).sort().join('');

function checkLang(lang) {
  const errs = [];
  let done = 0;
  const recs = records();
  for (const rec of recs) {
    const f = path.join(TEXT, lang, rec.id + '.json');
    if (!fs.existsSync(f)) continue;
    let o;
    try { o = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { errs.push(rec.id + ': not JSON: ' + e.message); continue; }
    let ok = true;
    for (const p of rec.problems) {
      const tr = o[p.n];
      if (!Array.isArray(tr) || tr.length !== p.blocks.length) { errs.push(`${rec.id} #${p.n}: ${Array.isArray(tr) ? tr.length : 'no'} blocks, want ${p.blocks.length}`); ok = false; continue; }
      p.blocks.forEach((b, i) => {
        const en = b.text.en, t = tr[i];
        if (typeof t !== 'string' || !t.trim()) { errs.push(`${rec.id} #${p.n}.${i}: empty`); ok = false; return; }
        for (const [name, fn] of [['figures', figs], ['math', maths], ['choices', marks], ['statement letters', letters], ['panels', panels]]) {
          if (fn(en) !== fn(t)) { errs.push(`${rec.id} #${p.n}.${i}: ${name} differ: en «${fn(en).slice(0, 160)}» vs «${fn(t).slice(0, 160)}»`); ok = false; }
        }
        if (/[가-힣]{2,}/.test(t.replace(/<보기>/g, '').replace(/\\text\{[^}]*\}/g, '').replace(/\[[^\]]*\]/g, '')) && !/[가-힣]{2,}/.test(en.replace(/\\text\{[^}]*\}/g, '').replace(/\[[^\]]*\]/g, '')))
          { errs.push(`${rec.id} #${p.n}.${i}: Korean words left`); ok = false; }
      });
    }
    for (const n of Object.keys(o)) if (!rec.problems.some(p => String(p.n) === n)) { errs.push(`${rec.id}: unknown problem ${n}`); ok = false; }
    if (ok) done++;
  }
  return { lang, done, total: recs.length, errs };
}

function dump(dir) {
  fs.mkdirSync(dir, { recursive: true });
  for (const rec of records()) {
    const out = {};
    for (const p of rec.problems) out[p.n] = p.blocks.map(b => ({ ko: b.text.ko, en: b.text.en }));
    fs.writeFileSync(path.join(dir, rec.id + '.json'), JSON.stringify(out, null, 1));
  }
}

if (require.main === module) {
  const langs = process.argv.slice(2).length ? process.argv.slice(2) : fs.existsSync(TEXT) ? fs.readdirSync(TEXT) : [];
  let bad = 0;
  for (const lang of langs) {
    const r = checkLang(lang);
    console.log(`${lang}: ${r.done}/${r.total} papers clean`);
    for (const e of r.errs) console.log('  ' + e);
    bad += r.errs.length;
  }
  process.exit(bad ? 1 : 0);
}
module.exports = { checkLang, dump };
