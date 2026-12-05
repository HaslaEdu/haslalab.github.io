/* <lastmod> for the sitemaps, without making the build depend on the clock.
   Each sitemap keeps a small manifest in tools/seo/lastmod/<name>.json: URL → [content digest, date]. A page whose
   content is unchanged keeps its date, so building twice gives byte-identical files; a new or changed page gets the
   build date (SEO_LASTMOD_DATE=YYYY-MM-DD overrides it). `--check` builds never need a date: a changed digest is
   already a stale build. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const DIR = path.join(__dirname, 'lastmod');
const digest = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const today = () => {
  const d = process.env.SEO_LASTMOD_DATE;
  if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  return new Date().toISOString().slice(0, 10);
};

function load(name) {
  try { return JSON.parse(fs.readFileSync(path.join(DIR, name + '.json'), 'utf8')); } catch { return {}; }
}

/* entries: [[url, content]] in sitemap order. Returns {dates: Map(url → date), manifest: string (the file to keep)}. */
function stamp(name, entries, {seed} = {}) {
  const old = load(name), next = {}, dates = new Map();
  let date;
  for (const [url, content] of entries) {
    const d = digest(content), prev = old[url];
    const when = prev && prev[0] === d ? prev[1] : (!prev && seed && seed(url)) || (date ??= today());
    next[url] = [d, when];
    dates.set(url, when);
  }
  const keys = Object.keys(next).sort();
  const manifest = '{\n' + keys.map(k => `  ${JSON.stringify(k)}: ${JSON.stringify(next[k])}`).join(',\n') + '\n}\n';
  return {dates, manifest, file: path.join('tools/seo/lastmod', name + '.json')};
}

module.exports = {stamp, digest, load, DIR};
