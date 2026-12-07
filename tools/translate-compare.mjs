/* Compare community translators on sample posts: Gemini (the default) and Grok (xAI), side by side, with time and the
   LaTeX check the server uses. Keys come from the environment (XAI_API_KEY, GEMINI_API_KEY); run:
     NODE_USE_ENV_PROXY=1 node tools/translate-compare.mjs [ko|en|vi|hi|...]                                     */
import { translateWith, READ_LANGS, plausible } from '../community/src/community-translate.js';
import { keepsMath } from '../community/src/learn-services.js';
const SYSTEM = to => `Translate the user's text from a physics community post into ${READ_LANGS[to]}. Output only the translation.
Keep every LaTeX span ($...$, $$...$$, \\(...\\), \\[...\\]) exactly as it is, character for character. Keep code, links, numbers, units, names, line breaks and blank lines.
Keep the writer's tone (casual stays casual). Do not answer, explain, shorten or add anything. If it is already in ${READ_LANGS[to]}, output it unchanged.`;
const SAMPLES = [
  'IPhO 2023 T2 질문이요 ㅠㅠ 원판이 미끄러지지 않고 구를 때 $v = \\omega R$ 쓰는 거 맞나요? 마찰력 방향이 헷갈려요',
  'Anyone else think APhO 2025 Problem 1 part (c) was way harder than (d)? I got $T = 2\\pi\\sqrt{\\frac{m}{k}}$ but the official answer has an extra factor.',
  'Mình đang ôn thi VPhO, có ai có tài liệu về điện từ học nâng cao không? Cảm ơn mọi người!',
];
/* in a sandbox whose proxy adds the keys itself (as an Authorization header), Gemini is reached through its
   OpenAI-compatible endpoint, which reads that header; the server itself uses the native endpoint and its key */
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opt = {}) => {
  const h = {...(opt.headers || {})};
  if (h['x-goog-api-key'] === 'proxy') {
    const b = JSON.parse(opt.body), model = String(url).match(/models\/([^:]+):/)[1];
    const r = await realFetch('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', {method: 'POST', signal: opt.signal,
      headers: {'Content-Type': 'application/json', Authorization: 'Bearer proxy'},
      body: JSON.stringify({model, temperature: 0.1, messages: [{role: 'system', content: b.systemInstruction.parts[0].text}, {role: 'user', content: b.contents[0].parts[0].text}]})});
    const j = await r.json().catch(() => ({}));
    if (!r.ok && process.env.DEBUG) console.log('HTTP', r.status, JSON.stringify(j).slice(0, 200));
    return new Response(JSON.stringify({candidates: [{content: {parts: [{text: j.choices?.[0]?.message?.content || ''}]}}]}), {status: r.status});
  }
  const r = await realFetch(url, opt);
  if (!r.ok && process.env.DEBUG) console.log('HTTP', r.status, String(url).slice(0, 60), (await r.clone().text()).slice(0, 200));
  return r;
};
const to = process.argv[2] || 'en';
const models = [['gemini', {GEMINI_API_KEY: process.env.GEMINI_API_KEY || 'proxy'}], ['grok', {XAI_API_KEY: process.env.XAI_API_KEY || 'proxy', COMMUNITY_TRANSLATE_MODEL: process.env.GROK_MODEL || 'grok-4-fast-non-reasoning', GEMINI_API_KEY: ''}]];
for (const text of SAMPLES) {
  console.log('\n=== ' + text);
  for (const [name, env] of models) {
    const t0 = Date.now(); let out = '';
    try { out = await translateWith(env, SYSTEM(to), text, 1024); } catch (e) { out = 'ERROR ' + e.message; }
    console.log(`--- ${name} (${Date.now() - t0} ms, math ${out && keepsMath(text, out) ? 'ok' : 'CHANGED'}, length ${out && plausible(text, out) ? 'ok' : 'odd'})\n${out || '(no answer)'}`);
  }
}
