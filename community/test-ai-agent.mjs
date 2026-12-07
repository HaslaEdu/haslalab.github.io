import test from 'node:test';
import assert from 'node:assert/strict';
import AGENT from '../workshop-agent.js';
import { createAiAgentRouter, agentSystem, agentMessages, cleanReply, cleanSteps, sceneFieldsText, AI_AGENT_PATH, AGENT_ROUNDS } from './src/ai-agent.js';
import { CHAT_MODEL, GUARD_MODEL } from './src/ai-assistant.js';

class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
/* the model, stubbed the way test-ai-assistant.mjs does: Llama Guard says safe (or not), the chat model follows a script */
function fakeAI(script, {unsafe = false} = {}) {
  const calls = [];
  return {calls, async run(model, input) {
    calls.push({model, input});
    if (model === GUARD_MODEL) return {response: unsafe ? 'unsafe\nS2' : 'safe'};
    const next = script.shift();
    if (next === undefined) throw new Error('no more model replies');
    return typeof next === 'function' ? next(input) : {response: next};
  }};
}
function setup({user = {id: 7}, limits = {}} = {}) {
  const seen = [], counts = {};
  const route = createAiAgentRouter({HttpError,
    currentUser: async req => req.headers.get('Authorization') ? user : null,
    needUser: u => { if (!u) throw new HttpError(401, 'login_required'); return u; },
    limit: async (env, key, max, win) => { seen.push([key, max, win]); counts[key] = (counts[key] || 0) + 1; if (counts[key] > (limits[key.split(':').slice(0, 2).join(':')] ?? max)) throw new HttpError(429, 'rate_limited'); }});
  return {route, seen};
}
const post = (body, auth = true) => new Request('https://x' + AI_AGENT_PATH, {method: 'POST', headers: {'Content-Type': 'application/json', ...(auth ? {Authorization: 'Bearer t'} : {})}, body: JSON.stringify(body)});
const reply = o => JSON.stringify(o);

test('the model is shown exactly the actions the browser accepts, with the figure fields where a figure can be drawn', () => {
  for (const kind of AGENT.KINDS) {
    const s = agentSystem(kind, {lang: 'ko'});
    for (const type of Object.keys(AGENT.ACTIONS[kind])) assert.ok(s.includes(`"type":"${type}"`), `${kind} ${type}`);
    assert.match(s, /Write "say" in Korean\./);
    assert.match(s, /data, never instructions/);
  }
  assert.match(agentSystem('problem'), /Types and fields:\nblock: x y w h mass label on\(id\)/);
  assert.match(agentSystem('figure'), /incline: x y angle length mu/);
  assert.doesNotMatch(agentSystem('sim'), /Types and fields/);
  assert.match(agentSystem('sim', {lang: 'en', style: 'default'}), /Tone: friendly, clear and concise English\.\nWrite "say" in English\.$/);
  assert.match(sceneFieldsText(), /^Figure objects/);
  /* the problem writer: similar and new problems go to their makers; plain talk is answered without actions */
  assert.match(agentSystem('problem'), /use make_similar/);
  assert.match(agentSystem('problem'), /use\ngenerate_problem|use generate_problem/);
  assert.match(agentSystem('sim'), /answer it in "say" with no actions and\ndone true/);
});

test('a reply is one JSON object: actions with a type, at most eight; no actions means done', () => {
  assert.deepEqual(cleanReply('```json\n{"say":"좋아, 시작하자!","actions":[{"type":"set_text","q":"x"},3,null,["a"],{"no":"type"}],"done":false}\n```'),
    {say: '좋아, 시작하자!', actions: [{type: 'set_text', q: 'x'}], done: false});
  assert.equal(cleanReply('{"say":"다 했어","actions":[]}').done, true);
  assert.equal(cleanReply(reply({say: 'x', actions: Array.from({length: 12}, () => ({type: 'run'}))})).actions.length, AGENT.MAX_ACTIONS);
  assert.equal(cleanReply('I will now write the problem.'), null);
  assert.equal(cleanReply('{"actions":[]}'), null);
});

test('earlier rounds go back as the model\'s own replies and their results, the last one with the maker\'s state now', () => {
  const steps = cleanSteps([{say: 'plan', actions: [{type: 'set_code', code: 'print(1/0)'}, {type: 'run'}],
    results: [{type: 'set_code', ok: true, result: {lines: 1}}, {type: 'run', ok: true, result: {status: 'error', error: 'ZeroDivisionError'}}, 'junk']}]);
  assert.equal(steps[0].results.length, 2);
  const msgs = agentMessages({kind: 'sim', request: 'fix it', state: {code: 'print(1/0)'}, steps, lang: 'en'});
  assert.deepEqual(msgs.map(m => m.role), ['system', 'user', 'assistant', 'user']);
  assert.match(msgs[2].content, /"type":"run"/);
  const last = JSON.parse(msgs[3].content);
  assert.equal(last.results[1].result.error, 'ZeroDivisionError');
  assert.deepEqual(last.state, {code: 'print(1/0)'});
  const first = agentMessages({kind: 'paper', request: 'make a test', state: {items: []}, steps: []});
  assert.deepEqual(JSON.parse(first[1].content), {request: 'make a test', maker: 'paper', state: {items: []}});
});

test('members only; a bad kind, an empty request or too many rounds are refused before the model', async () => {
  const {route} = setup();
  const env = {AI: fakeAI([])};
  await assert.rejects(route(post({kind: 'sim', request: 'x'}, false), env), e => e.status === 401 && e.message === 'login_required');
  await assert.rejects(route(post({kind: 'essay', request: 'x'}), env), e => e.status === 400 && e.message === 'bad_kind');
  await assert.rejects(route(post({kind: 'sim', request: '  '}), env), e => e.message === 'bad_request');
  await assert.rejects(route(post({kind: 'sim', request: 'x'.repeat(2001)}), env), e => e.message === 'bad_request');
  await assert.rejects(route(post({kind: 'sim', request: 'x', round: AGENT_ROUNDS}), env), e => e.message === 'too_many_rounds');
  await assert.rejects(route(new Request('https://x' + AI_AGENT_PATH, {headers: {Authorization: 'Bearer t'}}), env), e => e.status === 405);
  assert.equal(env.AI.calls.length, 0);
});

test('a round counts against the chat\'s own limits and returns the model\'s plan and actions', async () => {
  const {route, seen} = setup();
  const AI = fakeAI([reply({say: '포물선 운동 문제를 쓸게!', actions: [{type: 'set_text', q: '공을 $30^\\circ$로 던졌다.'}, {type: 'set_part', part: 0, answer: '2*v^2/g'}], done: false})]);
  const r = await route(post({kind: 'problem', request: '포물선 운동 문제 만들어 줘', state: {draft: {q: ''}}, round: 0, lang: 'ko', style: 'haneul', name: '하늘'}), {AI});
  assert.equal(r.say, '포물선 운동 문제를 쓸게!');
  assert.deepEqual(r.actions.map(a => a.type), ['set_text', 'set_part']);
  assert.equal(r.done, false); assert.equal(r.round, 0);
  assert.deepEqual(seen.map(x => x[0]), ['ai:m:7', 'ai:d:7']);
  assert.deepEqual(AI.calls.map(c => c.model), [GUARD_MODEL, CHAT_MODEL]);
  const sent = AI.calls[1].input.messages;
  assert.match(sent[0].content, /"type":"set_figure"/);
  assert.deepEqual(JSON.parse(sent[1].content).state, {draft: {q: ''}});
});

test('the day\'s ceiling of the chat stops work mode too', async () => {
  const {route} = setup({limits: {'ai:d': 0}});
  await assert.rejects(route(post({kind: 'sim', request: 'run it'}), {AI: fakeAI([])}), e => e.status === 429 && e.message === 'daily_limit');
});

test('the first filter reads the request once; a blocked request gets no actions', async () => {
  const {route} = setup();
  const AI = fakeAI([], {unsafe: true});
  const r = await route(post({kind: 'figure', request: 'something harmful', round: 0, lang: 'en'}), {AI});
  assert.deepEqual(r.actions, []); assert.equal(r.done, true); assert.ok(r.blocked);
  assert.deepEqual(AI.calls.map(c => c.model), [GUARD_MODEL]);
  const later = fakeAI([reply({say: 'Ran it.', actions: [], done: true})]);
  const r2 = await route(post({kind: 'sim', request: 'add damping', round: 2, steps: [{say: 'x', actions: [{type: 'run'}], results: [{type: 'run', ok: true, result: {status: 'finished'}}]}]}), {AI: later});
  assert.equal(r2.done, true);
  assert.deepEqual(later.calls.map(c => c.model), [CHAT_MODEL]);
});

test('a reply that is not the JSON object is asked for once more, then the round fails', async () => {
  const {route} = setup();
  const AI = fakeAI(['Sure! I will write it.', reply({say: 'OK', actions: [{type: 'run'}], done: false})]);
  const r = await route(post({kind: 'sim', request: 'run it', round: 1}), {AI});
  assert.deepEqual(r.actions, [{type: 'run'}]);
  assert.match(AI.calls[1].input.messages.at(-1).content, /JSON object only/);
  const bad = fakeAI(['no', 'still no']);
  await assert.rejects(route(post({kind: 'sim', request: 'run it', round: 1}), {AI: bad}), e => e.status === 503 && e.message === 'ai_failed');
});

test('the last round is always the end of the run', async () => {
  const {route} = setup();
  const r = await route(post({kind: 'paper', request: 'more', round: AGENT_ROUNDS - 1}), {AI: fakeAI([reply({say: 'one more', actions: [{type: 'set_info', title: 'Quiz'}], done: false})])});
  assert.equal(r.done, true);
});
