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
/* numbers in the running text (outside maths and figure markers, decimal comma read as a point) */
const NUMWORDS = {
  en: { twice: 2, double: 2, doubles: 2, doubled: 2, doubling: 2, triple: 3, triples: 3, tripled: 3, quadruple: 4, two: 2, three: 3, four: 4,
        // spelled-out numbers, ordinals and months, which a translation may write in digits (一月1日 → 1月1日, "ten times" → 10倍)
        one: 1, once: 1, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, twenty: 20, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, million: 1000000, hundred: 100, thousand: 1000,
        first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15, sixteenth: 16, seventeenth: 17, eighteenth: 18, nineteenth: 19, twentieth: 20, century: 100,
        january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 },
  es: { doble: 2, duplica: 2, duplicar: 2, dos: 2, triple: 3, triplica: 3, tres: 3, cuatro: 4, cuádruple: 4 },
  pt: { dobro: 2, dobra: 2, duplica: 2, dois: 2, duas: 2, triplo: 3, triplica: 3, três: 3, quatro: 4, quádruplo: 4 },
  id: { dua: 2, tiga: 3, empat: 4 },
};
/* Thai writes no spaces between words: its number words are found inside the text (the check only asks that each digit is accounted for) */
const TH_NUM = { 'หนึ่ง': 1, 'เดียว': 1, 'แรก': 1, 'สอง': 2, 'คู่': 2, 'เท่าตัว': 2, 'สาม': 3, 'สี่': 4, 'ห้า': 5, 'หก': 6, 'เจ็ด': 7, 'แปด': 8, 'เก้า': 9, 'สิบเอ็ด': 11, 'สิบสอง': 12, 'ยี่สิบ': 20, 'สิบ': 10, 'ศตวรรษ': 100, 'ร้อย': 100, 'พัน': 1000, 'ล้าน': 1000000,
  'มกราคม': 1, 'กุมภาพันธ์': 2, 'มีนาคม': 3, 'เมษายน': 4, 'พฤษภาคม': 5, 'มิถุนายน': 6, 'กรกฎาคม': 7, 'สิงหาคม': 8, 'กันยายน': 9, 'ตุลาคม': 10, 'พฤศจิกายน': 11, 'ธันวาคม': 12 };
const TH_RE = new RegExp(Object.keys(TH_NUM).sort((a, b) => b.length - a.length).join('|'), 'g');
const words = (t, lang) => { if (lang === 'th') return (t.match(TH_RE) || []).map(w => String(TH_NUM[w])); const m = NUMWORDS[lang] || {}; return (t.toLowerCase().match(/[a-záéíóúâêôãõç]+/g) || []).filter(w => m[w]).map(w => String(m[w])); };
/* compare with number words read as digits on both sides: "twice" and "2 kali" agree */
const numbersMatch = (en, t, lang) => {
  const a = numbers(en).split(' ').filter(Boolean), b = numbers(t).split(' ').filter(Boolean);
  if (a.join(' ') === b.join(' ')) return true;
  const A = a.concat(words(en, 'en')).sort(), B = b.concat(words(t, lang)).sort();
  // every digit on one side is accounted for on the other, words included
  const covers = (x, y) => { const c = {}; y.forEach(v => c[v] = (c[v] || 0) + 1); return x.every(v => c[v]-- > 0); };
  if (covers(a, B) && covers(b, A)) return true;
  // large numbers in the units each language counts in: "7 billion" and "70億" / "70亿" / "7 mil millones" agree
  if (lang === 'th') { const U = { 'พันล้าน': 1e9, 'แสนล้าน': 1e11, 'ล้าน': 1e6, 'แสน': 1e5, 'หมื่น': 1e4, 'พัน': 1e3 }; t = t.replace(/(?<![\d.])(\d+(?:\.\d+)?)\s*(แสนล้าน|พันล้าน|ล้าน|แสน|หมื่น|พัน)/g, (m, n, u) => ' ' + String(Math.round(parseFloat(n) * U[u])) + ' '); }
  const big = (x, re, unit) => x.replace(re, (m, n, u) => ' ' + String(Math.round(parseFloat(n) * unit[u.toLowerCase()])) + ' ');
  const en2 = big(en, /(?<![\d.])(\d+(?:\.\d+)?)\s*(billion|million|thousand)\b/gi, { billion: 1e9, million: 1e6, thousand: 1e3 });
  const t2 = big(t, /(?<![\d.])(\d+(?:\.\d+)?)\s*(億|亿|萬|万)/g, { '億': 1e8, '亿': 1e8, '萬': 1e4, '万': 1e4 });
  if (en2 === en && t2 === t) return false;
  const a2 = numbers(en2).split(' ').filter(Boolean), b2 = numbers(t2).split(' ').filter(Boolean);
  return covers(a2, b2.concat(words(t, lang))) && covers(b2, a2.concat(words(en2, 'en')));
};
// a century in Roman numerals (siglo XIX, XVIII века, XIXe siècle) counts as its number
const ROMAN_CENTURY = { XI: 11, XII: 12, XIII: 13, XIV: 14, XV: 15, XVI: 16, XVII: 17, XVIII: 18, XIX: 19, XX: 20, XXI: 21 };
const numbers = t => (t.replace(/\$\$[\s\S]*?\$\$|\$[^$\n]*\$|\{\{fig:[^}]*\}\}|\[\d+\s*[-–~]\s*\d+\]/g, ' ')
  .replace(/(?<![A-Za-z])(XX?(?:IX|IV|V?I{0,3}))(?=e\b|th\b|[^A-Za-z]|$)/g, m => ROMAN_CENTURY[m] ? ' ' + ROMAN_CENTURY[m] + ' ' : m)
  .replace(/(?<![\d.,])0,(\d)/g, "0.$1").replace(/(?<=\d)[,\u202f](?=\d{3}(?!\d))/g, '').replace(/(\d),(\d)/g, '$1.$2').match(/\d+(?:\.\d+)?/g) || []).sort().join(' ');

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
        // an English ordinal written as maths ($18^{\mathrm{th}}$) may be written the language's own way: it counts as its number
        const ord = x => x.replace(/\$\s*(\d+)\s*\^\s*\{?\s*(?:\\(?:mathrm|text|rm)\s*\{\s*)?(?:st|nd|rd|th)\s*\}?\s*\}?\s*\$/g, ' $1 ').replace(/\$\s*([a-zA-Z])\s*\^\s*\{?\s*(?:\\(?:mathrm|text|rm)\s*\{\s*)?(?:st|nd|rd|th)\s*\}?\s*\}?\s*\$/g, '$$$1$$');
        // "XVIII$^{\mathrm{th}}$ century": the ending alone is set as maths, and another language has none
        const ending = x => x.replace(/\$\s*\^\s*\{?\s*(?:\\(?:mathrm|text|rm)\s*\{\s*)?(?:st|nd|rd|th)\s*\}?\s*\}?\s*\$/g, '');
        let en = ending(ord(b.text.en)), t = typeof tr[i] === 'string' ? ending(ord(tr[i])) : tr[i];
        // "$2.5$ billion" may become "$25$ 亿": the plain number leaves the maths and is compared with its unit
        if (typeof t === 'string' && /\$\d+(?:\.\d+)?\$\s*[億亿萬万]/.test(t)) {
          en = en.replace(/\$(\d+(?:\.\d+)?)\$(?=\s*(?:billion|million|thousand)\b)/gi, '$1');
          t = t.replace(/\$(\d+(?:\.\d+)?)\$(?=\s*[億亿萬万])/g, '$1');
        }
        if (typeof t !== 'string' || !t.trim()) { errs.push(`${rec.id} #${p.n}.${i}: empty`); ok = false; return; }
        for (const [name, fn] of [['figures', figs], ['math', maths], ['choices', marks], ['statement letters', letters], ['panels', panels]]) {
          if (fn(en) !== fn(t)) { errs.push(`${rec.id} #${p.n}.${i}: ${name} differ: en «${fn(en).slice(0, 160)}» vs «${fn(t).slice(0, 160)}»`); ok = false; }
        }
        /* choices that are only statement letters (② ㄱ, ㄷ) must match the English line for line */
        const letterChoices = x => (x.match(/[①-⑩][^\n①-⑩]*/g) || []).filter(c => /^[①-⑩]\s*[ㄱ-ㅎ][ㄱ-ㅎ ,，、]*$/.test(c)).map(c => c.replace(/[\s,，、]/g, '')).join('|');
        if (letterChoices(en) !== letterChoices(t)) { errs.push(`${rec.id} #${p.n}.${i}: letter choices differ: en «${letterChoices(en)}» vs «${letterChoices(t)}»`); ok = false; }
        if (!numbersMatch(en, t, lang)) { errs.push(`${rec.id} #${p.n}.${i}: numbers differ: en «${numbers(en)}» vs «${numbers(t)}»`); ok = false; }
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
    // the Korean is the authority for kphe; for the other contests the English (or the original language, when the
    // transcription carries it) is what the translator reads
    for (const p of rec.problems) out[p.n] = p.blocks.map(b => rec.contest === 'kphe' ? { ko: b.text.ko, en: b.text.en }
      : Object.assign({ en: b.text.en }, rec.source_language && rec.source_language !== 'en' ? { [rec.source_language]: b.text[rec.source_language] } : {}));
    fs.writeFileSync(path.join(dir, rec.id + '.json'), JSON.stringify(out, null, 1));
  }
}

if (require.main === module) {
  const args = process.argv.slice(2).filter((x, i, all) => x !== '--contest' && all[i - 1] !== '--contest');
  const langs = args.length ? args : fs.existsSync(TEXT) ? fs.readdirSync(TEXT) : [];
  let bad = 0;
  for (const lang of langs) {
    const r = checkLang(lang);
    console.log(`${lang}: ${r.done}/${r.total} papers clean`);
    for (const e of r.errs) console.log('  ' + e);
    bad += r.errs.length;
  }
  process.exit(bad ? 1 : 0);
}
module.exports = { checkLang, dump, numbersMatch, figs, maths, marks, letters, panels };
