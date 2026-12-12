/* 하슬라랩 서칭: Haneul (ai-assistant.js) finds the HaslaLab problem a member asks about and reads the site's own text,
   answer and solution before it explains, instead of answering from memory.
   What it searches, all bundled with the Worker (no fetch per request):
     ai/problem-index.json       Korean exam items (practice/data: body, choices, answer) and the exam tracks (practice/track:
                                 AP, F=ma, USAPhO, JEE, university; question, answer, solution); tools/build-ai-index.cjs
     practice/problemset.json    the olympiad archive (id, contest, year, code, title, field, tags) with
     practice/archive-links.json its paper and solution PDFs, and MODEL_TEST_EXAMS (Korean titles, experiments, other subjects)
     the community's shared problem sets (creations + share_meta, public only), by link or by words, when a DB is given
   Order: a link or id (#/learn/practice?item=…, #/problems?open=…, #/workshop/share/12, #/ipho/2019), then contest + year +
   problem («IPhO 2019 T1», «USAPhO 2021 A3»), then a Korean exam and its number («2024 수능 물리1 20번», «2023년 6월 모평
   물리학Ⅱ 7번»), then words (a description, or the text read from a photo). A reference that finds nothing is reported as
   missing, so the answer can say so plainly. */
import IDX from '../../ai/problem-index.json' with {type: 'json'};
import PS from '../../practice/problemset.json' with {type: 'json'};
import LINKS from '../../practice/archive-links.json' with {type: 'json'};
import { MODEL_TEST_EXAMS } from './model-test-catalog.js';

const SITE = 'https://haslalab.org/', PDF = 'https://haslalab-pdf.haslalab.workers.dev/pdf/';
export const REF_CHARS = 7000;
const norm = s => String(s || '').toLowerCase().normalize('NFKC');
const pdf = f => !f ? null : /^https?:/.test(f) ? f : PDF + String(f).replace(/^pdf\//, '').replace(/^pdfx\/(?:([a-z]+)\/)?/, (m, d) => 'l/' + (d ? d + '/' : ''));
const practiceUrl = id => `${SITE}#/learn/practice?item=${encodeURIComponent(id)}`;

/* ── the archive: problemset rows, then the catalogue's other papers (experiments, other subjects) ─────────── */
let ARCHIVE = null, BY_ID = null, ALIASES = null;
function archive() {
  if (ARCHIVE) return ARCHIVE;
  const ko = new Map(), rows = new Map();
  for (const e of MODEL_TEST_EXAMS) ko.set(`${e.comp}-${e.year}-${e.task}`, e);
  for (const r of PS.items) {
    const [id, comp, year, code, title, field, tags] = r, l = LINKS.links[id] || [], e = ko.get(id);
    rows.set(id, {kind: 'archive', id, comp, year: +year, code: String(code), contest: PS.contests[comp] || comp.toUpperCase(),
      title: String(title || ''), titleKo: e?.title?.ko || '', field, tags: tags || [], url: `${SITE}#/problems?open=${encodeURIComponent(id)}`,
      paper: pdf(l[0]), solutionPdf: pdf(l[1]), paperKo: pdf(l[3]), solutionKo: pdf(l[4]), whole: !!l[2]});
  }
  for (const e of MODEL_TEST_EXAMS) {
    const id = `${e.comp}-${e.year}-${e.task}`;
    if (rows.has(id)) continue;
    rows.set(id, {kind: 'archive', id, comp: e.comp, year: +e.year, code: String(e.task || ''), contest: PS.contests[e.comp] || e.competition?.en || e.comp.toUpperCase(),
      title: e.title?.en || e.title?.ko || '', titleKo: e.title?.ko || '', field: e.kind || '', tags: [], url: `${SITE}#/${e.comp}/${e.year}`,
      paper: pdf(e.paper), solutionPdf: pdf(e.solution), paperKo: pdf(e.paperKo), solutionKo: null, whole: !!e.wholePaper});
  }
  ARCHIVE = [...rows.values()];
  BY_ID = new Map(ARCHIVE.map(r => [r.id, r]));
  /* contest names: the code, the archive's short name, the catalogue's Korean and English names (spaces dropped) */
  const al = new Map();
  const add = (name, code) => { const n = norm(name).replace(/\s+/g, ''); if (n.length >= 3 && !al.has(n)) al.set(n, code); };
  for (const [code, name] of Object.entries(PS.contests)) { add(code, code); add(name, code); }
  for (const e of MODEL_TEST_EXAMS) { add(e.comp, e.comp); add(e.competition?.ko, e.comp); add(e.competition?.en, e.comp); }
  for (const [n, c] of [['국제물리올림피아드', 'ipho'], ['국제물리', 'ipho'], ['아시아물리올림피아드', 'apho'], ['아시아물리', 'apho'], ['유럽물리올림피아드', 'eupho'],
    ['미국물리올림피아드', 'usapho'], ['physicscup', 'physcup'], ['피직스컵', 'physcup'], ['f=ma', 'fma'], ['kpho', 'kphe'], ['한국물리올림피아드', 'kphe']]) add(n, c);
  ALIASES = [...al].sort((a, b) => b[0].length - a[0].length);
  return ARCHIVE;
}
export const archiveRows = () => archive();
/* the contest a message names: a short code must stand alone («ipho»), a longer name may sit inside words («국제물리올림피아드에서») */
export function contestIn(text) {
  archive();
  const t = norm(text), squeezed = t.replace(/\s+/g, '');
  for (const [name, code] of ALIASES) {
    if (/^[a-z0-9=]+$/.test(name) && name.length <= 7) { if (new RegExp(`(^|[^a-z])${name.replace(/[=]/g, '\\=')}([^a-z]|$)`).test(t)) return code; }
    else if (squeezed.includes(name)) return code;
  }
  return '';
}

/* ── the practice index (Korean exams, tracks) ────────────────────────────────────────────────────────────── */
let KR = null, TRACK = null, PRACTICE = null;
function practice() {
  if (PRACTICE) return PRACTICE;
  KR = IDX.kr.map(([id, src, exam, year, month, subject, number, text, choices, answer]) =>
    ({kind: 'kr', id, title: src, exam, year, month, subject, number, text, choices, answer, url: practiceUrl(id)}));
  TRACK = IDX.track.map(([id, track, unit, text, choices, answer, solution]) =>
    ({kind: 'track', id, title: `${IDX.tracks[track] || track.toUpperCase()} · ${unit} · ${id}`, track, text, choices, answer, solution, url: practiceUrl(id)}));
  PRACTICE = new Map([...KR, ...TRACK].map(r => [r.id, r]));
  return PRACTICE;
}

/* ── references in a message ───────────────────────────────────────────────────────────────────────────────── */
const ID_RE = /[a-z][a-z0-9]*-[A-Za-z0-9]+(?:-[A-Za-z0-9_.~]+)+/g;
/** ids and links: practice items, archive problems, shared sets, a contest-year page */
export function linkRefs(text) {
  const t = String(text || ''), out = {ids: [], shares: [], pages: []};
  for (const m of t.matchAll(/[?&](?:item|open)=([a-z0-9]+-[A-Za-z0-9~._-]{1,80})/g)) out.ids.push(decodeURIComponent(m[1]));
  for (const m of t.matchAll(/#\/workshop\/share\/(\d{1,10})\b/g)) out.shares.push(+m[1]);
  for (const m of t.matchAll(/#\/([a-z]{2,12})\/((?:19|20)\d{2})\b/g)) out.pages.push({comp: m[1], year: +m[2]});
  for (const m of t.matchAll(ID_RE)) out.ids.push(m[0]);
  out.ids = [...new Set(out.ids)];
  return out;
}

/** «T1», «Problem 2», «문제 3», «3번», «Q4», «E1», «실험 2», «A3»: the codes it may be in the archive, most likely first */
export function problemCodes(text) {
  const t = norm(text).replace(/\b(?:19|20)\d{2}\b/g, ' ');
  let m = t.match(/(?:^|[^a-z])(ti|t|q|p|e|a|b|c)\s*-?\s*(\d{1,2})([a-d])?(?![\d])/);
  if (m) {
    const [, p, n, sub = ''] = m;
    if (p === 'e') return {codes: [`E${n}${sub}`, `E${n}`], label: `E${n}${sub}`};
    if (/[abc]/.test(p)) return {codes: [`${p.toUpperCase()}${n}`], label: `${p.toUpperCase()}${n}`, part: true};
    const base = p === 'q' ? [`Q${n}`, `T${n}`] : [`T${n}`, `Q${n}`];
    return {codes: [...base.map(c => c + sub), ...(sub ? base : []), String(n), `Ti${n}`], label: `${p === 'q' ? 'Q' : 'T'}${n}${sub}`};
  }
  if ((m = t.match(/(?:실험|experiment|exp\.?)\s*(\d{1,2})/))) return {codes: [`E${m[1]}`], label: `E${m[1]}`};
  if ((m = t.match(/(?:problem|문제|이론|theory|task|문항)\s*(\d{1,2})/) || t.match(/(\d{1,2})\s*번/))) return {codes: [`T${m[1]}`, `Q${m[1]}`, m[1], `Ti${m[1]}`], label: `T${m[1]}`};
  return null;
}

/** a Korean exam item named in words: «2024 수능 물리1 20번», «2023년 6월 모평 물2 7번», «2022년 4월 학평 물리학Ⅰ 3번» */
export function koreanExamRef(text) {
  const t = String(text || '');
  const exam = /수능|대학\s*수학\s*능력/.test(t) ? 'csat' : /모의\s*평가|모평|평가원|[69]\s*모(?![가-힣])/.test(t) ? 'mock' : /학력\s*평가|학평|교육청|전국\s*연합/.test(t) ? 'edu' : '';
  const subj = /물리\s*(?:학)?\s*(?:Ⅱ|II|2)(?![0-9])|물\s*2(?![0-9])/i.test(t) ? 2 : /물리\s*(?:학)?\s*(?:Ⅰ|I|1)(?![0-9])|물\s*1(?![0-9])/i.test(t) ? 1 : 0;
  if (!exam && !(subj && /\d\s*번/.test(t))) return null;
  const yearM = t.match(/((?:19|20)\d{2})\s*(학년도)?/), year = yearM ? +yearM[1] : 0, schoolYear = !!yearM?.[2];
  const month = +(t.match(/(\d{1,2})\s*월/) || t.match(/([69])\s*모/) || [])[1] || 0;
  const number = +(t.match(/(\d{1,2})\s*번/) || [])[1] || 0;
  return {exam, subject: subj, year, schoolYear, month, number,
    label: [year ? `${year}${schoolYear ? '학년도' : ''}` : '', month && exam !== 'csat' ? `${month}월` : '', {csat: '수능', mock: '모의평가', edu: '학력평가'}[exam] || '', subj ? `물리학${subj === 2 ? 'Ⅱ' : 'Ⅰ'}` : '', number ? `${number}번` : ''].filter(Boolean).join(' ')};
}
function matchKoreanExam(ref) {
  practice();
  const pick = year => KR.filter(r => (!ref.exam || r.exam === ref.exam) && (!ref.subject || r.subject === ref.subject) && (!ref.number || r.number === ref.number)
    && (!year || r.year === year) && (!ref.month || ref.exam === 'csat' || r.month === ref.month));
  if (!ref.year) return ref.number && ref.exam ? pick(0) : [];
  /* 수능 is named by its 학년도 (the year after it is sat) and that is what the site stores; «2024 수능» is read that way
     first, then as the year it was sat. The mock exams' labels on the site are not consistent about 학년도 versus the year
     sat, so a year that finds nothing is tried one either side. */
  if (ref.exam === 'csat') { const a = pick(ref.year); return a.length || ref.schoolYear ? a : pick(ref.year + 1); }
  for (const y of [ref.year, ref.year + (ref.schoolYear ? -1 : 1), ref.year + (ref.schoolYear ? 1 : -1)]) { const a = pick(y); if (a.length) return a; }
  return [];
}

/* ── words ────────────────────────────────────────────────────────────────────────────────────────────────── */
const STOP = new Set(['문제', '풀이', '해설', '설명', '알려줘', '알려', '주세요', '해줘', '해주세요', '어떻게', '이거', '이것', '그림', '같이', '다음', '것은', '것', '수', '때', '있는', '대한',
  '옳은', '고른', '보기', '대로', '같은', '나타낸', '이다', '한다', 'the', 'and', 'for', 'with', 'what', 'this', 'that', 'from', 'find', 'where', 'when', 'why', 'who', 'does', 'about', 'can', 'you', 'one', 'problem', 'solve', 'explain', 'please', 'how', 'which', 'are', 'its', 'into', 'show']);
export function words(text) {
  const out = norm(text).replace(/\$[^$]*\$/g, ' ').replace(/https?:\/\/\S+/g, ' ').split(/[^\p{L}\p{N}]+/u)
    .map(w => w.replace(/(에서|으로|에게|이랑|하고|이다|에는|와|과|은|는|을|를|이|가|에|의|로)$/u, ''))
    .filter(w => w.length >= 2 && !STOP.has(w) && !/^\d+$/.test(w));
  return [...new Set(out)].sort((a, b) => b.length - a.length).slice(0, 30);
}
const HAY = new WeakMap();
const hayOf = r => {
  let h = HAY.get(r);
  if (!h) { h = norm(r.kind === 'archive' ? [r.contest, r.comp, r.year, r.code, r.title, r.titleKo, ...(r.tags || [])].join(' ') : [r.title, r.text, ...(r.choices || [])].join(' ')); HAY.set(r, h); }
  return h;
};
/* a long text (a problem typed out, or read from a photo) is matched by its 4-character pieces, spaces and signs left out:
   the same problem shares most of them, another problem on the same topic only its common words */
const squeeze = t => norm(t).replace(/\$[^$]*\$/g, ' ').replace(/[^\p{L}\p{N}]+/gu, '');
const grams = (t, cap = Infinity) => { const out = new Set(); for (let i = 0; i + 4 <= t.length && out.size < cap; i++) out.add(t.slice(i, i + 4)); return out; };
const GRAMS = new WeakMap();
const gramsOf = r => { let g = GRAMS.get(r); if (!g) { g = grams(squeeze(r.kind === 'archive' ? hayOf(r) : [r.text, ...(r.choices || [])].join(' '))); GRAMS.set(r, g); } return g; };
export const LONG_WORDS = 6, LONG_COVER = 0.4;
/** the best matches for words: a short description by its words (most of them must be there), a long text by its pieces
   (LONG_COVER of them); a weak match is dropped */
export function textSearch(text, {limit = 3} = {}) {
  const ws = words(text);
  if (ws.length < 2) return [];
  practice(); archive();
  const long = ws.length >= LONG_WORDS, need = long ? 2 : Math.max(2, Math.ceil(ws.length * 0.5));
  const q = long ? grams(squeeze(text), 400) : null;
  const scored = [];
  for (const r of [...KR, ...TRACK, ...ARCHIVE]) {
    const h = hayOf(r);
    let n = 0, s = 0;
    for (const w of ws) if (h.includes(w)) { n++; s += w.length > 3 ? 2 : 1; }
    if (n < need) continue;
    if (!long) { scored.push([s + n / ws.length, r]); continue; }
    const g = gramsOf(r);
    let hit = 0;
    for (const x of q) if (g.has(x)) hit++;
    const cover = q.size ? hit / q.size : 0;
    if (cover >= LONG_COVER) scored.push([10 * cover + n / ws.length, r]);
  }
  scored.sort((a, b) => b[0] - a[0]);
  return scored.slice(0, limit).map(([score, r]) => ({...r, score: +score.toFixed(2), how: 'words'}));
}

/* ── community shared problem sets (public only) ─────────────────────────────────────────────────────────── */
const SHARE_COLS = `c.id,c.title,COALESCE(NULLIF(s.descr,''),c.summary,'') AS descr,s.payload`;
const SHARE_FROM = `FROM creations c LEFT JOIN share_meta s ON s.creation_id=c.id WHERE c.status='public' AND c.kind='set' AND COALESCE(s.mod_hidden,0)=0`;
function shareHit(row) {
  let payload = null; try { payload = JSON.parse(row.payload || 'null'); } catch {}
  const items = (payload?.items || []).filter(i => i?.own).slice(0, 3).map((i, k) => `(${k + 1}) ${String(i.own.q || '').slice(0, 1200)}`
    + (i.own.answer ? `\nAnswer: ${String(i.own.answer).slice(0, 200)}${i.own.unit ? ' ' + i.own.unit : ''}` : '')
    + (i.own.sol ? `\nSolution: ${String(i.own.sol).slice(0, 1500)}` : ''));
  return {kind: 'share', id: `share-${row.id}`, title: String(row.title || '').slice(0, 120), url: `${SITE}#/workshop/share/${row.id}`,
    text: [String(row.descr || '').slice(0, 400), ...items].filter(Boolean).join('\n\n')};
}
async function shareById(db, id) {
  try { const row = await db.prepare(`SELECT ${SHARE_COLS} ${SHARE_FROM} AND c.id=?`).bind(id).first(); return row ? shareHit(row) : null; } catch { return null; }
}
async function shareByWords(db, ws) {
  const w = ws.find(x => x.length >= 3) || ws[0];
  if (!w) return [];
  try {
    const like = `%${w.replace(/[%_]/g, '')}%`;
    const r = await db.prepare(`SELECT ${SHARE_COLS} ${SHARE_FROM} AND (c.title LIKE ? OR s.descr LIKE ? OR s.tags LIKE ?) ORDER BY c.likes DESC, c.id DESC LIMIT 2`).bind(like, like, like).all();
    return (r?.results || []).map(row => ({...shareHit(row), how: 'words'}));
  } catch { return []; }
}

export const ASKS_PROBLEM = /문제|문항|기출|problem|question\b|task\b/i;
/* ── the lookup ────────────────────────────────────────────────────────────────────────────────────────────── */
const byIds = ids => { practice(); archive(); return ids.map(id => PRACTICE.get(id) || BY_ID.get(id)).filter(Boolean); };
function archiveRef(text, comp) {
  const year = +(String(text).match(/\b((?:19|20)\d{2})\b/) || [])[1] || 0;
  if (!year) return null;
  const all = archive().filter(r => r.comp === comp && r.year === year), pc = problemCodes(text);
  const label = `${PS.contests[comp] || comp.toUpperCase()} ${year}${pc ? ' ' + pc.label : ''}`;
  if (!pc) return {label, hits: all.slice(0, 6), paper: true};
  if (!all.length) return {label, hits: []};
  const codes = pc.codes.map(c => c.toLowerCase());
  let hits = [];
  for (const c of codes) { hits = all.filter(r => r.code.toLowerCase() === c); if (hits.length) break; }
  /* a paper split into questions: «USAPhO 2021 A3» is its question T-QA3 */
  if (!hits.length) for (const c of codes) { hits = all.filter(r => r.code.toLowerCase().endsWith('-q' + c)); if (hits.length) break; }
  if (!hits.length) hits = all.filter(r => codes.some(c => r.code.toLowerCase().startsWith(c) && /^[a-d]$/.test(r.code.toLowerCase().slice(c.length))));
  /* «USAPhO 2021 A3»: the site keeps that year as one paper; the problem is a part of it */
  if (!hits.length) hits = all.filter(r => r.whole || r.code === 'T' || /^[A-Z]?$/.test(r.code)).map(r => ({...r, note: `${pc.label} is inside this paper`}));
  return {label, hits};
}

/**
 * Finds the problems a message is about.
 * text: the member's message (and what was read from a photo); page: the address the chat was opened on (location.hash);
 * item: the practice problem on screen; photo: {contest, exam, year, number} read from a photo; search: false skips the
 * word search (a greeting needs none).
 * → {hits: [...], explicit: the member named a problem, missing: what they named when nothing matched, from: how}
 */
export async function lookupProblems({text = '', page = '', item = '', photo = null, db = null, search = true} = {}) {
  const out = {hits: [], explicit: false, missing: null, from: '', page: []};
  const add = (list, how) => { for (const h of list) if (h && !out.hits.some(x => x.id === h.id)) out.hits.push({...h, how: h.how || how}); };
  const q = String(text || '').slice(0, 6000);
  /* 1. ids and links in the message */
  const L = linkRefs(q);
  add(byIds(L.ids), 'id');
  if (db) for (const id of L.shares.slice(0, 2)) add([await shareById(db, id)], 'id');
  for (const p of L.pages.slice(0, 1)) add(archive().filter(r => r.comp === p.comp && r.year === p.year).slice(0, 6), 'id');
  if (out.hits.length) { out.explicit = true; out.from = 'id'; }
  /* 2. contest + year + problem (the message, else what was read from a photo) */
  if (!out.hits.length) {
    const sources = [q, photo ? [photo.contest, photo.year, photo.number].filter(Boolean).join(' ') : ''].filter(Boolean);
    for (const s of sources) {
      const comp = contestIn(s), ref = comp ? archiveRef(s, comp) : null;
      if (!ref) continue;
      /* «IPhO 2019 T1» names a problem; «IPhO 2026» alone names a paper (or asks when it is held): its problems are
         candidates, and a year the site lacks is not reported as a missing problem */
      out.explicit = !ref.paper;
      if (ref.hits.length) { add(ref.hits, ref.paper ? 'paper' : 'contest'); out.from = ref.paper ? 'paper' : 'contest'; }
      else if (!ref.paper) out.missing = ref.label;
      break;
    }
  }
  /* 3. a Korean exam item */
  if (!out.hits.length && !out.missing) {
    for (const s of [q, photo ? [photo.exam, photo.year, photo.number].filter(Boolean).join(' ') : ''].filter(Boolean)) {
      const ref = koreanExamRef(s);
      if (!ref || !ref.year) continue;   /* «물리1 20번» alone could be any year: words decide below */
      out.explicit = !!ref.number;
      const hits = matchKoreanExam(ref);
      if (hits.length && (ref.number ? hits.length <= 4 : true)) { add(hits.slice(0, ref.number ? 3 : 5), 'exam'); out.from = 'exam'; }
      else if (ref.number) out.missing = ref.label;
      break;
    }
  }
  /* 4. the problem on the page the chat was opened from */
  const P = linkRefs(String(page || '').slice(0, 400));
  const pageHits = [...byIds([...(item && /^[a-z0-9]+-[A-Za-z0-9~._-]{1,80}$/.test(item) ? [item] : []), ...P.ids])];
  if (db) for (const id of P.shares.slice(0, 1)) { const h = await shareById(db, id); if (h) pageHits.push(h); }
  out.page = pageHits.slice(0, 2).map(h => ({...h, how: 'page'}));
  /* 5. words: a description, or the text of a photo */
  /* a short description is searched only when it is about a problem («…하는 문제»): «에너지 보존 설명해줘» is a concept, and
     two common words match many problems; a long text (a statement typed out or read from a photo) is matched by its pieces */
  const asks = !!photo || words(q).length >= LONG_WORDS || ASKS_PROBLEM.test(q);
  if (search && asks && !out.hits.length && !out.explicit && !out.from) {
    const found = textSearch(q);
    if (found.length) { add(found, 'words'); out.from = 'words'; }
    else if (db && /공유|커뮤니티\s*문제|워크샵|workshop|shared/i.test(q)) { const s = await shareByWords(db, words(q)); if (s.length) { add(s, 'words'); out.from = 'words'; } }
  }
  out.hits = out.hits.slice(0, 6);
  return out;
}

/* ── what the model reads ──────────────────────────────────────────────────────────────────────────────────── */
const CIRCLED = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'];
export function hitTitle(h) {
  if (h.kind === 'archive') return `${h.contest} ${h.year} ${h.code}${h.title ? ` «${h.titleKo || h.title}»` : ''}`.trim();
  return h.title;
}
function hitText(h, i) {
  const lines = [`[${i + 1}] ${hitTitle(h)} — ${h.url}`];
  if (h.note) lines.push(`Note: ${h.note}`);
  if (h.kind === 'kr') {
    lines.push(`Problem (from the site): ${h.text}`);
    if (h.choices?.length) lines.push('Choices: ' + h.choices.map((c, k) => `${CIRCLED[k] || k + 1} ${c}`).join('  '));
    if (h.answer != null) lines.push(`Answer (from the site): ${CIRCLED[h.answer - 1] || h.answer}${h.choices?.[h.answer - 1] ? ` ${h.choices[h.answer - 1]}` : ''}. The site has no written solution for this item: explain how to reach this answer.`);
  } else if (h.kind === 'track') {
    lines.push(`Problem (from the site): ${h.text}`);
    if (h.choices?.length) lines.push('Choices: ' + h.choices.map((c, k) => `(${String.fromCharCode(65 + k)}) ${c}`).join('  '));
    if (h.answer) lines.push(`Answer (from the site): ${h.answer}`);
    if (h.solution) lines.push(`Solution (from the site): ${h.solution}`);
  } else if (h.kind === 'archive') {
    if (h.field || h.tags?.length) lines.push(`Topic (catalogue): ${[h.field, ...(h.tags || [])].filter(Boolean).join(', ')}`);
    const pdfs = [h.paper && `paper ${h.paper}`, h.paperKo && `Korean paper ${h.paperKo}`, h.solutionPdf && `official solution ${h.solutionPdf}`, h.solutionKo && `Korean solution ${h.solutionKo}`].filter(Boolean);
    lines.push(pdfs.length ? `PDFs: ${pdfs.join('; ')}` : 'PDFs: none on the site yet');
    lines.push('The site holds this problem as a PDF: its statement and solution text are not given here. Give these links; do not invent the statement, numbers or official answers.');
  } else if (h.kind === 'share') lines.push(`Shared by a member (community problem set): ${h.text}`);
  return lines.join('\n');
}
/** the block of site data put in front of the model, with a heading that says how it was found */
export function referenceBlock(look, {photoText = ''} = {}) {
  const parts = [];
  if (look.hits.length) {
    const how = look.explicit ? 'These are the HaslaLab problems the member named.' : 'These HaslaLab problems match the member\'s words; use one only if it is clearly the problem they mean, otherwise say it may be a different problem.';
    parts.push(`${how}\n${look.hits.map(hitText).join('\n\n')}`);
  } else if (look.missing) parts.push(`The member named «${look.missing}», but HaslaLab has no such problem (searched the archive, the Korean exams and the practice tracks). Say plainly that you could not find it on HaslaLab; do not pretend to have its text.`);
  if (look.page?.length && !look.hits.some(h => look.page.some(p => p.id === h.id)))
    parts.push(`The member opened the chat on this problem (it may be what «this problem» means):\n${look.page.map(hitText).join('\n\n')}`);
  if (photoText) parts.push(`Read from the member's photo (may contain reading mistakes):\n${photoText}`);
  return parts.join('\n\n').slice(0, REF_CHARS);
}
