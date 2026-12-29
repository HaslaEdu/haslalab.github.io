/* The photo search's comparison of a photographed text with a bank statement. An olympiad problem is one long statement
   (up to 27,000 characters) and a photo shows one task of it, so the text is held against every passage of its own
   length, not against the statement's opening lines (which is all the phone sees of it).
   bestPassage(query, text) → {share, at, end}: the largest share (0–1) of the query's character 3-grams found together in
   one passage, and where that passage is in the text. Letters and digits of any script only, so a reader's stray symbols
   and the LaTeX markup weigh little. One pass over the text. */
function letters(s, keepAt) {
  /* LaTeX commands go first, blanked at their own length so positions still point into the text */
  const t = String(s || '').replace(/\\[a-zA-Z]+/g, m => ' '.repeat(m.length)).toLowerCase();
  let out = ''; const at = keepAt ? [] : null;
  for (let i = 0; i < t.length; i++) { const c = t[i]; if (/[\p{L}\p{N}]/u.test(c)) { out += c; if (at) at.push(i); } }
  return { out, at };
}
export function bestPassage(query, text) {
  const q = letters(query).out, d = letters(text, true), n = q.length - 2;
  if (n < 6 || d.out.length < 3) return { share: 0, at: 0, end: 0, chars: q.length };
  const need = new Map(); for (let i = 0; i < n; i++) { const g = q.slice(i, i + 3); need.set(g, (need.get(g) || 0) + 1); }
  const total = d.out.length - 2, width = Math.min(total, Math.ceil(n * 1.15)), have = new Map();
  let shared = 0, best = -1, from = 0;
  for (let i = 0; i < total; i++) {
    const g = d.out.slice(i, i + 3), k = need.get(g);
    if (k) { const h = (have.get(g) || 0) + 1; have.set(g, h); if (h <= k) shared++; }
    if (i >= width) { const o = d.out.slice(i - width, i - width + 3), ko = need.get(o); if (ko) { const h = have.get(o) - 1; have.set(o, h); if (h < ko) shared--; } }
    if (shared > best) { best = shared; from = Math.max(0, i - width + 1); }
  }
  return { share: best / n, at: d.at[from], end: d.at[Math.min(d.at.length - 1, from + width + 1)] + 1, chars: q.length };
}
/* how sure the search is that this is the photographed problem, 0–1. A short task ("Find the pressure.") says little by
   itself, so the page's setup text, when the reader gave one, counts beside it by length. */
export function problemMatch(query, context, text) {
  const a = bestPassage(query, text), b = context ? bestPassage(context, text) : null;
  let share = a.share;
  if (b && b.chars >= 30) { const w = Math.min(b.chars, 600), both = (a.share * a.chars + b.share * w) / (a.chars + w); share = a.chars >= 80 ? Math.max(share, both) : both; }
  return { match: Math.round(share * 100) / 100, at: a.at, end: a.end };
}
/* the matched passage as the result card shows it: from the start of its line or sentence, at most `max` characters */
export function passageOf(text, hit, max = 360) {
  const t = String(text || ''); if (!hit || hit.at < 200) return t.slice(0, max);
  const back = t.slice(Math.max(0, hit.at - 160), hit.at + 1), cut = Math.max(back.lastIndexOf('\n'), back.lastIndexOf('. '));
  return '… ' + t.slice(cut >= 0 ? hit.at - (back.length - 1) + cut + 1 : hit.at, hit.at + max).trim();
}

/* the page's own heading ("IPhO 2019 Q2-3", "제20회 아시아물리올림피아드", "51st International Physics Olympiad") as the bank's
   competition, year and problem number */
const CONTESTS = [
  ['eupho', /\beupho\b|european physics olympiad/i], ['nbpho', /\bnbpho\b|nordic[- ]baltic/i], ['usapho', /\busapho\b|usa? physics olympiad/i],
  ['fma', /\bf\s*=\s*ma\b/i], ['inpho', /\binpho\b|indian national physics olympiad/i], ['aupho', /\baupho\b|australian (?:science|physics) olympiad/i],
  ['jpho', /\bjpho\b|physics challenge|全国物理コンテスト|物理チャレンジ/i], ['cphosemi', /复赛/], ['cphoprelim', /预赛/], ['cpho', /\bcpho\b|chinese physics olympiad|全国中学生物理竞赛/i],
  ['kphe', /\bkphe\b|\bkpho\b|한국\s*물리\s*(?:올림피아드|인증)|물리\s*인증제/i], ['bpho', /\bbpho\b|british physics olympiad/i], ['spho', /\bspho\b|singapore physics olympiad/i],
  ['dpho', /\bdpho\b|physikolympiade/i], ['rupho', /\brupho\b|всероссийская олимпиада/i], ['opho', /\bopho\b|online physics olympiad/i], ['physicsbowl', /physics ?bowl/i],
  ['wopho', /\bwopho\b|world physics olympiad/i], ['izho', /\bizho\b|zhautykov/i], ['ispho', /\bispho\b/i], ['gpho', /\bgpho\b|gulf physics olympiad/i], ['rmph', /\brmph\b|romanian master/i],
  ['baupc', /\bbaupc\b/i], ['plancks', /\bplancks\b/i], ['ortvay', /\bortvay\b/i], ['jeea', /jee[ -]*(?:\(?adv|advanced)/i], ['jeem', /jee[ -]*(?:\(?main|mains)/i],
  ['apho', /\bapho\b|asian physics olympiad|아시아\s*물리\s*올림피아드/i], ['ipho', /\bipho\b|international physics olympiad|국제\s*물리\s*올림피아드/i],
];
export function pageClue(page) {
  if (!page || typeof page !== 'object') return null;
  const s = v => typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, 200) : '';
  const head = s(page.contest), hit = CONTESTS.find(([, re]) => re.test(head)); if (!hit) return null;
  const y = /\b(19[3-9]\d|20[0-4]\d)\b/.exec(s(page.year) || head), out = { competition: hit[0] };
  if (y) out.year = +y[1];
  const code = problemCode(s(page.code)); if (code) out.code = code;
  return out;
}
/* "Q2-3", "Theory 2", "T2", "Problem 2" → T2; "E1", "Experiment 1" → E1; a bare "2" → 2 */
export function problemCode(v) {
  const m = /^\s*(?:(e(?:xp(?:eriment(?:al)?)?)?|실험)|(t(?:heor(?:y|etical))?|q(?:uestion)?|p(?:roblem)?|이론|문제))?[\s.\-:]*(?:problem|question|q|문제)?[\s.\-:]*(\d{1,2})(?!\d)/i.exec(String(v || ''));
  return m ? (m[1] ? 'E' : m[2] ? 'T' : '') + +m[3] : '';
}
export function sameProblem(clue, item) {
  if (!clue || !clue.year || item.competition !== clue.competition || Number(item.year) !== clue.year) return 0;
  if (!clue.code) return 1;
  const mine = problemCode(item.problem_code || item.original_number); if (!mine) return 1;
  const kind = c => /^[ET]/.test(c) ? c[0] : '', num = c => c.replace(/^[ET]/, '');
  if (num(mine) !== num(clue.code)) return 0.5;
  const other = kind(mine) || (item.problem_type === 'experiment' ? 'E' : item.problem_type === 'theory' ? 'T' : '');
  return kind(clue.code) && other && kind(clue.code) !== other ? 0.5 : 2;
}
