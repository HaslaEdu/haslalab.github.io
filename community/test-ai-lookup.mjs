/* 하슬라랩 서칭 and photos in Haneul's chat: ai-lookup.js (the site search), ai-photo.js (checking and reading photos) and
   how ai-assistant.js answers from them. The models are stubbed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { answer, createAiAssistantRouter, CHAT_MODEL, FAST_MODEL, useLookup } from './src/ai-assistant.js';
import { lookupProblems, koreanExamRef, problemCodes, contestIn, textSearch, referenceBlock, linkRefs } from './src/ai-lookup.js';
import { cleanImages, photoModelOf, parseRead, MAX_PHOTOS, PhotoError } from './src/ai-photo.js';

const GUARD = '@cf/meta/llama-guard-3-8b';
/* a fake Workers AI: the guard says safe, the classifier says `intent`, a photo is read as `read`, everything else is
   answered by reply(input); every call is kept */
function fakeAI({intent = 'explain', reply = () => '답', read = null, failVision = false} = {}) {
  const calls = [];
  return {calls, async run(model, input) {
    calls.push({model, input});
    if (model === GUARD) return {response: 'safe'};
    if (model === FAST_MODEL) return {response: intent};
    if (Array.isArray(input.messages?.at(-1)?.content)) {
      if (failVision) throw new Error('vision down');
      return {response: JSON.stringify(read)};
    }
    return {response: reply(input)};
  }};
}
const one = content => [{role: 'user', content}];
const prompt = calls => calls.filter(c => c.model !== GUARD && c.model !== FAST_MODEL && !Array.isArray(c.input.messages?.at(-1)?.content))
  .map(c => c.input.messages.map(m => typeof m.content === 'string' ? m.content : '').join('\n')).join('\n');
const JPEG = b64 => 'data:image/jpeg;base64,' + b64;
const jpegBytes = n => { const b = new Uint8Array(n); b.set([0xff, 0xd8, 0xff, 0xe0]); return Buffer.from(b).toString('base64'); };
const PNG = 'data:image/png;base64,' + Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]).toString('base64');

test('photos are checked: type, first bytes, size and count', () => {
  assert.deepEqual(cleanImages(undefined), []);
  const ok = cleanImages([JPEG(jpegBytes(3000)), PNG]);
  assert.deepEqual(ok.map(i => i.mime), ['image/jpeg', 'image/png']);
  const bad = (v, code) => assert.throws(() => cleanImages(v), e => e instanceof PhotoError && e.code === code);
  bad('x', 'invalid_image');
  bad(['data:image/gif;base64,R0lGODlhAQABAAAAACw='], 'invalid_image');
  bad(['data:image/png;base64,' + jpegBytes(30)], 'invalid_image');   /* says PNG, is JPEG */
  bad(['data:text/html;base64,PHNjcmlwdD4='], 'invalid_image');
  bad([JPEG('not base64!')], 'invalid_image');
  bad(Array(MAX_PHOTOS + 1).fill(PNG), 'too_many_images');
  bad([JPEG(jpegBytes(1600 * 1024))], 'image_too_large');
  bad([JPEG(jpegBytes(1400 * 1024)), JPEG(jpegBytes(1400 * 1024)), JPEG(jpegBytes(1400 * 1024))], 'image_too_large');
});

test('the CHAT role reads photos when its model takes images; otherwise Gemma 4 does', () => {
  assert.equal(photoModelOf({}), CHAT_MODEL);
  assert.equal(photoModelOf({AI_CHAT_MODEL: '@cf/meta/llama-3.2-11b-vision-instruct'}), '@cf/meta/llama-3.2-11b-vision-instruct');
  assert.equal(photoModelOf({AI_CHAT_MODEL: '@cf/meta/llama-3.1-8b-instruct'}), CHAT_MODEL, 'a text-only model falls back');
  assert.deepEqual(parseRead('```json\n{"text":"문제","year":"2019","contest":"IPhO","number":"T1","kind":"problem","unsafe":false}\n```'),
    {text: '문제', figure: '', contest: 'IPhO', exam: '', year: 2019, number: 'T1', kind: 'problem', unsafe: false});
});

test('references in words: contest names, problem codes, Korean exams, links', () => {
  assert.equal(contestIn('IPhO 2019 T1 설명해줘'), 'ipho');
  assert.equal(contestIn('국제물리올림피아드 2019년 2번'), 'ipho');
  assert.equal(contestIn('f=ma 2020 Q3'), 'fma');
  assert.equal(contestIn('안녕 하늘아'), '');
  assert.deepEqual(problemCodes('IPhO 2019 T1').codes.slice(0, 2), ['T1', 'Q1']);
  assert.equal(problemCodes('USAPhO 2021 A3').part, true);
  assert.equal(problemCodes('IPhO 2019 실험 2').label, 'E2');
  assert.equal(problemCodes('APhO 2018 3번').label, 'T3');
  assert.deepEqual(koreanExamRef('2024 수능 물리1 20번 알려줘'), {exam: 'csat', subject: 1, year: 2024, schoolYear: false, month: 0, number: 20, label: '2024 수능 물리학Ⅰ 20번'});
  assert.equal(koreanExamRef('2023년 6월 모평 물2 7번').exam, 'mock');
  assert.equal(koreanExamRef('뉴턴 법칙 알려줘'), null);
  assert.deepEqual(linkRefs('https://haslalab.org/?lang=ko#/learn/practice?item=ap1-u1-001').ids, ['ap1-u1-001']);
  assert.deepEqual(linkRefs('#/workshop/share/42').shares, [42]);
});

test('lookup by id or link, by contest-year-problem and by Korean exam number', async () => {
  let r = await lookupProblems({text: '#/learn/practice?item=ap1-u1-001 이거 왜 4배야?'});
  assert.equal(r.explicit, true);
  assert.equal(r.hits[0].id, 'ap1-u1-001');
  assert.match(r.hits[0].solution, /\\Delta x/);
  r = await lookupProblems({text: 'ipho-2019-T2 해설'});
  assert.equal(r.hits[0].title, 'The Physics of a Microwave Oven');

  r = await lookupProblems({text: 'IPhO 2019 T1 설명해줘'});
  assert.deepEqual([r.from, r.explicit, r.hits.map(h => h.id)], ['contest', true, ['ipho-2019-T1']]);
  assert.equal(r.hits[0].url, 'https://haslalab.org/#/problems?open=ipho-2019-T1');
  assert.match(r.hits[0].paper, /^https:\/\/haslalab-pdf\.haslalab\.workers\.dev\/pdf\/IPhO_2019_T1/);
  assert.match(r.hits[0].solutionPdf, /^https:\/\/haslalab-pdf\.haslalab\.workers\.dev\/pdf\//);
  r = await lookupProblems({text: 'USAPhO 2021 A3 풀이 알려줘'});
  assert.equal(r.hits[0].id, 'usapho-2021-T-QA3', 'the paper is split into its questions; A3 is one of them');
  r = await lookupProblems({text: 'IPhO 2026 언제 열려?'});
  assert.equal(r.explicit, false, 'a contest and year alone is a paper, not a named problem');
  assert.equal(r.from, 'paper');

  r = await lookupProblems({text: '2024 수능 물리1 20번 해설해줘'});
  assert.deepEqual([r.from, r.explicit, r.hits.map(h => h.id)], ['exam', true, ['kr-kice-csat-2024-11-g3-physics1-20']]);
  assert.equal(r.hits[0].answer, 2);
  assert.match(r.hits[0].text, /높이 9h/);
  r = await lookupProblems({text: '2021학년도 대학수학능력시험 물리학Ⅱ 6번'});
  assert.equal(r.hits[0].id, 'kr-kice-csat-2021-12-g3-physics2-06');
});

test('nothing found is reported as missing; words find a described problem; the page the chat opened on is kept', async () => {
  let r = await lookupProblems({text: 'IPhO 2031 T2 풀이 줘'});
  assert.deepEqual([r.hits.length, r.explicit, r.missing], [0, true, 'IPhO 2031 T2']);
  assert.match(referenceBlock(r), /HaslaLab has no such problem/);
  r = await lookupProblems({text: '2019 수능 물리1 20번'});
  assert.equal(r.missing, '2019 수능 물리학Ⅰ 20번');
  r = await lookupProblems({text: '안녕!'});
  assert.deepEqual([r.hits.length, r.explicit, r.missing], [0, false, null]);
  assert.equal(textSearch('zero-length springs and slinky coils')[0].id, 'ipho-2019-T1');
  r = await lookupProblems({text: '이 문제 모르겠어', page: '#/learn/practice', item: 'kr-kice-csat-2024-11-g3-physics1-20'});
  assert.equal(r.page[0].id, 'kr-kice-csat-2024-11-g3-physics1-20');
  assert.match(referenceBlock(r), /opened the chat on this problem/);
  assert.equal(useLookup(r, 'solve'), true);
  assert.equal(useLookup(r, 'chat'), false, 'a greeting on a problem page is just a greeting');
});

test('the retrieved text, answer and link reach the prompt, and the answer lists the problems it used', async () => {
  const AI = fakeAI({intent: 'explain', reply: () => '좋아, 같이 보자! 출처: https://haslalab.org/#/learn/practice?item=kr-kice-csat-2024-11-g3-physics1-20'});
  const deltas = [];
  const r = await answer({AI}, one('2024 수능 물리1 20번 설명해줘'), {onDelta: t => deltas.push(t)});
  assert.equal(r.route, 'lookup');
  assert.deepEqual(r.refs, [{title: '2024학년도 대학수학능력시험 물리학Ⅰ 20번', url: 'https://haslalab.org/#/learn/practice?item=kr-kice-csat-2024-11-g3-physics1-20'}]);
  assert.ok(r.tools.includes('search_haslalab'));
  const p = prompt(AI.calls);
  assert.match(p, /높이 9h인 지점에 가만히 놓았더니/, 'the problem text');
  assert.match(p, /Answer \(from the site\): ② \$\\frac\{7\}\{17\}\$/, 'the answer');
  assert.match(p, /HaslaLab data/);
  assert.match(p, /Haneul|하늘/, 'the tone is kept');
  assert.ok(deltas.join('').includes('같이 보자'));

  /* a track item: its official solution reaches the solver */
  const S = fakeAI({intent: 'solve', reply: () => '풀이야'});
  const s = await answer({AI: S}, one('https://haslalab.org/#/learn/practice?item=ap1-u1-001 이거 풀어줘'));
  assert.equal(s.route, 'lookup');
  assert.match(prompt(S.calls), /Solution \(from the site\): From rest/);
  assert.ok(s.tools.includes('solve_problem'));

  /* nothing on the site: the model is told to say so */
  const N = fakeAI({intent: 'explain', reply: () => '하슬라랩에서는 그 문제를 찾지 못했어.'});
  const n = await answer({AI: N}, one('IPhO 2031 T2 설명해줘'));
  assert.equal(n.route, 'lookup');
  assert.deepEqual(n.refs, []);
  assert.match(prompt(N.calls), /HaslaLab has no such problem/);

  /* a greeting is not searched */
  const G = fakeAI({intent: 'chat', reply: () => '안녕!'});
  const g = await answer({AI: G}, one('안녕'));
  assert.equal(g.route, 'chat');
  assert.deepEqual(g.refs, []);
});

test('a photo is read by the vision model, looked up on the site and answered from it; the photo text goes on as text', async () => {
  const read = {text: '높이 9h인 지점에서 물체 A를 놓는다 ... H는?', figure: '마찰 구간 두 개', contest: '', exam: '2024학년도 대학수학능력시험 물리학Ⅰ', year: 2024, number: '20번', kind: 'problem', unsafe: false};
  const AI = fakeAI({intent: 'solve', read, reply: () => '이 문제는 2024학년도 수능 물리학Ⅰ 20번이야.'});
  const images = cleanImages([JPEG(jpegBytes(2000))]);
  const r = await answer({AI}, one('이거 풀어줘'), {images});
  const vision = AI.calls.find(c => Array.isArray(c.input.messages?.at(-1)?.content));
  assert.equal(vision.model, CHAT_MODEL);
  assert.match(vision.input.messages.at(-1).content[1].image_url.url, /^data:image\/jpeg;base64,\/9j\//);
  assert.equal(r.route, 'lookup');
  assert.equal(r.refs[0].url, 'https://haslalab.org/#/learn/practice?item=kr-kice-csat-2024-11-g3-physics1-20');
  assert.match(r.photo.text, /사진 1장에서 읽은 내용/);
  assert.match(prompt(AI.calls), /마찰 구간 두 개/);
  const guard = AI.calls.find(c => c.model === GUARD);
  assert.match(guard.input.messages[0].content, /높이 9h/, 'what the photo shows goes through the first filter');

  /* an unsafe photo is refused; a photo that cannot be read still gets an answer */
  const U = fakeAI({read: {...read, unsafe: true}});
  assert.equal((await answer({AI: U}, one('이거 뭐야'), {images})).route, 'blocked');
  const F = fakeAI({intent: 'explain', failVision: true, reply: () => '사진을 읽지 못했어. 문제를 글로 적어 줄래?'});
  const f = await answer({AI: F}, one('이 사진 설명해줘'), {images});
  assert.match(prompt(F.calls), /읽지 못함/);
  assert.ok(f.answer);
});

test('the chat route checks photos before counting, passes the page, keeps no photo and returns the refs', async () => {
  class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
  const limits = [];
  const route = createAiAssistantRouter({HttpError, currentUser: async () => ({id: 7}), needUser: u => u, trainAllowed: async () => false,
    limit: async (env, key) => { limits.push(key); }});
  const env = {AI: fakeAI({intent: 'explain', reply: () => '설명할게!', read: {text: 'IPhO 2019 T1 문제', contest: 'IPhO', year: 2019, number: 'T1', kind: 'problem', unsafe: false}})};
  const post = body => new Request('https://x/api/ai/chat', {method: 'POST', headers: {Authorization: 'Bearer t'}, body: JSON.stringify(body)});
  await assert.rejects(route(post({messages: one('봐 줘'), images: ['data:image/gif;base64,R0lG']}), env), e => e.status === 400 && e.message === 'invalid_image');
  await assert.rejects(route(post({messages: one('봐 줘'), images: Array(4).fill(PNG)}), env), e => e.status === 400 && e.message === 'too_many_images');
  await assert.rejects(route(post({messages: one('봐 줘'), images: [JPEG(jpegBytes(2e6))]}), env), e => e.status === 413);
  assert.deepEqual(limits, [], 'a refused photo is not counted');
  /* a photo with no words still asks; one message counts once */
  const r = await route(post({messages: [{role: 'user', content: ''}], images: [JPEG(jpegBytes(500))]}), env);
  assert.equal(r.route, 'lookup');
  assert.equal(r.refs[0].url, 'https://haslalab.org/#/problems?open=ipho-2019-T1');
  assert.ok(r.photo.text);
  assert.deepEqual(limits, ['ai:m:7', 'ai:d:7']);
  /* opened on a problem page */
  const p = await route(post({messages: one('이 문제 힌트 줘'), page: '#/learn/practice?item=ap1-u1-001'}), {AI: fakeAI({intent: 'solve', reply: () => '힌트: $\\Delta x\\propto t^2$'})});
  assert.equal(p.route, 'lookup');
  assert.equal(p.refs[0].url, 'https://haslalab.org/#/learn/practice?item=ap1-u1-001');
});
