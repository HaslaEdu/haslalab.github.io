// Read-only checks for the Private books import workflow, on wrangler `d1 execute --json` output.
// wrangler can print a banner, warnings or progress lines before the JSON ("⛅️ wrangler …", "▲ [WARNING] …"),
// so the output is parsed from the first line that starts a JSON array or object, not as a whole.
//   node verify-counts.mjs hidden OUTPUT MIN          the visibility count (SELECT count(*) AS n …) is at least MIN
//   node verify-counts.mjs counts SUMMARY REGISTRY SEARCH
//        compares apply/verify/registry.sql and search.sql results with summary.json's expected counts per source
// Prints source ids and numbers only, never book text; exits 1 on any difference.
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

export function wranglerJson(text) {
  const lines = String(text).split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (!/^\s*[[{]/.test(lines[i])) continue;
    try { return JSON.parse(lines.slice(i).join('\n')); } catch {}
  }
  throw Error('no JSON result in the wrangler output');
}

// wrangler prints one result object per statement: [{results:[…], success, meta}]
export function wranglerRows(text) {
  const out = wranglerJson(text), list = Array.isArray(out) ? out : [out];
  if (!list.length || list.some(r => r?.success === false || !Array.isArray(r?.results))) throw Error('wrangler reported a failed query');
  return list.flatMap(r => r.results);
}

export function compareCounts(summary, registry, search) {
  const expected = summary.expected ?? {}, problems = [];
  const ids = Object.keys(expected);
  const byId = rows => new Map(rows.map(r => [r.source_id, r]));
  const r = byId(registry), s = byId(search);
  for (const id of ids) {
    const e = expected[id], x = r.get(id), y = s.get(id);
    if (!x) problems.push({source_id: id, missing: 'registry'});
    else for (const [k, want] of [['questions', e.questions], ['versions', e.versions], ['figures', e.figures], ['visibility', 'members']])
      if (x[k] !== want) problems.push({source_id: id, field: 'registry.' + k, want, got: x[k] ?? null});
    if (!y) problems.push({source_id: id, missing: 'search'});
    else for (const [k, want] of [['questions', e.questions], ['documents', e.documents], ['rated', e.rated], ['hidden', 1]])
      if (y[k] !== want) problems.push({source_id: id, field: 'search.' + k, want, got: y[k] ?? null});
  }
  for (const id of new Set([...r.keys(), ...s.keys()])) if (!expected[id]) problems.push({source_id: id, unexpected: true});
  if (!ids.length) problems.push({missing: 'summary.expected'});
  return problems;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const [mode, ...args] = process.argv.slice(2), text = f => readFile(f, 'utf8');
  if (mode === 'hidden' && args.length === 2) {
    const n = wranglerRows(await text(args[0]))[0]?.n, min = Number(args[1]);
    console.log('members-only sources hidden: ' + n);
    if (!Number.isInteger(n) || !Number.isInteger(min) || n < min) { console.error('visibility rows missing'); process.exit(1); }
  } else if (mode === 'counts' && args.length === 3) {
    const problems = compareCounts(JSON.parse(await text(args[0])), wranglerRows(await text(args[1])), wranglerRows(await text(args[2])));
    if (problems.length) { console.error('count mismatch: ' + JSON.stringify(problems)); process.exit(1); }
    console.log('all sources match');
  } else {
    console.error('usage: verify-counts.mjs hidden OUTPUT MIN | counts SUMMARY REGISTRY SEARCH');
    process.exit(2);
  }
}
