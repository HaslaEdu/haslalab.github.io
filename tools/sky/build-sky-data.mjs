#!/usr/bin/env node
/* Build the sky catalogues in sky/data/ from pinned upstream sources (see sky/data/LICENSE-DATA.md).
     node tools/sky/build-sky-data.mjs [--cache DIR] [--check]
   Downloads (with curl, through any configured proxy) into the cache directory (default: $TMPDIR/haslalab-sky-cache),
   then writes
     sky/data/stars.json          HYG v4.4 stars with V ≤ 6.5, plus every star a constellation figure uses
     sky/data/dso.json            OpenNGC: all Messier objects and NGC/IC objects brighter than V (or B) 10
     sky/data/constellations.json Stellarium "modern" sky culture figures (by HIP) and IAU boundaries precessed to J2000
   --check rebuilds in memory and fails if a committed file differs. Derived files are CC BY-SA 4.0. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const E = require(path.join(root, 'sky', 'sky-engine.js'));
const args = process.argv.slice(2);
const check = args.includes('--check');
const cache = args.includes('--cache') ? path.resolve(args[args.indexOf('--cache') + 1]) : path.join(os.tmpdir(), 'haslalab-sky-cache');
const out = path.join(root, 'sky', 'data');

export const SOURCES = {
  hyg: {file: 'hyg_v44.csv.gz', url: 'https://codeberg.org/astronexus/hyg/media/commit/53e3df311869e813ace5f1ad2ec4ce909f13256c/data/hyg/CURRENT/hyg_v44.csv.gz',
    name: 'HYG Database v4.4 (David Nash, astronexus)', licence: 'CC BY-SA 4.0'},
  ngc: {file: 'NGC.csv', url: 'https://raw.githubusercontent.com/mattiaverga/OpenNGC/be3cd6c5498806a2fbb2f7e0452ef802dbb02be0/database_files/NGC.csv',
    name: 'OpenNGC (Mattia Verga)', licence: 'CC BY-SA 4.0'},
  addendum: {file: 'addendum.csv', url: 'https://raw.githubusercontent.com/mattiaverga/OpenNGC/be3cd6c5498806a2fbb2f7e0452ef802dbb02be0/database_files/addendum.csv',
    name: 'OpenNGC addendum (Mattia Verga)', licence: 'CC BY-SA 4.0'},
  modern: {file: 'stellarium-modern.json', url: 'https://raw.githubusercontent.com/Stellarium/stellarium/8149c83cd436133d50b093721e875d8027da50ad/skycultures/modern/index.json',
    name: 'Stellarium sky culture "modern" (Stellarium team; boundaries from pbarbier.com edges_18)', licence: 'CC BY-SA 4.0'}
};

function fetchSource(key) {
  const s = SOURCES[key], file = path.join(cache, s.file);
  if (!fs.existsSync(file) || fs.statSync(file).size < 1000) {
    fs.mkdirSync(cache, {recursive: true});
    process.stderr.write(`downloading ${s.url}\n`);
    try { execFileSync('curl', ['-sSfL', '--retry', '2', '-o', file, s.url], {stdio: ['ignore', 'inherit', 'inherit']}); }
    catch (e) { throw Error(`download failed for ${new URL(s.url).host}: ${e.message}`); }
  }
  const buf = fs.readFileSync(file);
  return file.endsWith('.gz') ? zlib.gunzipSync(buf).toString('utf8') : buf.toString('utf8');
}

/* minimal CSV (quoted fields, no embedded newlines in these files) */
function parseCsv(text, sep = ',') {
  const lines = text.split(/\r?\n/).filter(Boolean), rows = [];
  const split = line => { const f = []; let cur = '', q = false;
    for (let i = 0; i < line.length; i++) { const ch = line[i];
      if (q) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true; else if (ch === sep) { f.push(cur); cur = ''; } else cur += ch; }
    f.push(cur); return f; };
  const head = split(lines[0]);
  for (let i = 1; i < lines.length; i++) { const f = split(lines[i]), o = {}; head.forEach((h, k) => { o[h] = f[k] ?? ''; }); rows.push(o); }
  return rows;
}
const num = s => (s === '' || s == null ? NaN : Number(s));
const r = (v, d) => Number.isFinite(v) ? Math.round(v * 10 ** d) / 10 ** d : null;
const sexa = (s, hours) => { const m = String(s).trim().match(/^([+-]?)(\d+):(\d+):([\d.]+)$/); if (!m) return NaN;
  const v = (+m[2] + +m[3] / 60 + +m[4] / 3600) * (m[1] === '-' ? -1 : 1); return hours ? v * 15 : v; };

function buildConstellations(modern) {
  const figures = modern.constellations.map(c => {
    const abbr = c.id.split(' ').pop();
    return {abbr, latin: c.common_name?.native || abbr, en: c.common_name?.english || '', lines: c.lines.map(l => l.filter(x => typeof x === 'number'))};
  }).sort((a, b) => a.abbr.localeCompare(b.abbr));
  /* IAU boundaries: B1875 segments; meridian (M) segments hold RA fixed, parallel (P) segments hold Dec fixed. Sample
     each in the B1875 frame and precess the points to J2000. */
  const P = E.precessionMatrix(E.besselianJd(1875), E.J2000), edges = [];
  for (const line of modern.edges || []) {
    const m = line.match(/^\S+\s+([MP])([+-])\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\w+)\s+(\w+)/); if (!m) continue;
    const [, kind, dir, ra1s, de1s, ra2s, de2s, c1, c2] = m;
    const ra1 = sexa(ra1s, true), de1 = sexa(de1s), ra2 = sexa(ra2s, true), de2 = sexa(de2s);
    let pts = [];
    if (kind === 'M') { const n = Math.max(1, Math.ceil(Math.abs(de2 - de1) / 2)); for (let i = 0; i <= n; i++) pts.push([ra1, de1 + (de2 - de1) * i / n]); }
    else { let d = ra2 - ra1; if (dir === '+' && d < 0) d += 360; if (dir === '-' && d > 0) d -= 360;
      const n = Math.max(1, Math.ceil(Math.abs(d) * Math.cos(de1 * E.D2R) / 2)); for (let i = 0; i <= n; i++) pts.push([E.norm360(ra1 + d * i / n), de1]); }
    const flat = [];
    for (const [ra, de] of pts) { const p = E.radec(E.mul(P, E.vec(ra, de))); flat.push(r(p.ra, 3), r(p.dec, 3)); }
    edges.push({c: [c1.charAt(0) + c1.slice(1).toLowerCase(), c2.charAt(0) + c2.slice(1).toLowerCase()], p: flat});
  }
  return {figures, edges};
}

function buildStars(hygText, needHip) {
  const rows = parseCsv(hygText), stars = [];
  for (const s of rows) {
    const mag = num(s.mag), hip = num(s.hip) || 0;
    if (s.id === '0' || !Number.isFinite(mag)) continue;
    if (!(mag <= 6.5 || (hip && needHip.has(hip)))) continue;
    const pmra = num(s.pmra), pmdec = num(s.pmdec), big = Math.hypot(pmra || 0, pmdec || 0) >= 20;
    stars.push([+s.id, hip, r(num(s.ra) * 15, 4), r(num(s.dec), 4), r(mag, 2), r(num(s.ci), 2),
      big ? Math.round(pmra) : 0, big ? Math.round(pmdec) : 0, s.con || '', s.bayer || '', s.flam ? +s.flam : 0, s.proper || '']);
  }
  stars.sort((a, b) => a[4] - b[4] || a[0] - b[0]);
  return stars;
}

const DSO_TYPES = {'*': 'star', '**': 'double', '*Ass': 'asterism', OCl: 'open', GCl: 'globular', 'Cl+N': 'cluster-neb', G: 'galaxy', GPair: 'galaxy', GTrpl: 'galaxy', GGroup: 'galaxy',
  PN: 'planetary', HII: 'nebula', DrkN: 'dark', EmN: 'nebula', Neb: 'nebula', RfN: 'nebula', SNR: 'snr', Nova: 'star', NonEx: null, Dup: null, Other: 'other'};
function buildDso(ngcText, addText) {
  const rows = [...parseCsv(ngcText, ';'), ...parseCsv(addText, ';')], out = [], seen = new Set();
  for (const d of rows) {
    const type = DSO_TYPES[d.Type]; if (type === null || type === undefined) continue;
    const vmag = num(d['V-Mag']), bmag = num(d['B-Mag']), mag = Number.isFinite(vmag) ? vmag : bmag;
    const messier = d.M ? 'M' + Number(d.M) : '';
    if (!messier && !(mag <= 10)) continue;
    if (!messier && !/^(NGC|IC)\d/.test(d.Name)) continue;
    const id = messier || d.Name.replace(/^(NGC|IC)0*(\d+)(.*)$/, '$1 $2$3');
    if (seen.has(id)) continue; seen.add(id);
    const ra = sexa(d.RA, true), dec = sexa(d.Dec); if (!Number.isFinite(ra)) continue;
    const ngc = /^(NGC|IC)/.test(d.Name) ? d.Name.replace(/^(NGC|IC)0*(\d+)(.*)$/, '$1 $2$3') : (d.NGC ? 'NGC ' + Number(d.NGC) : '');
    out.push([id, ngc, type, r(ra, 4), r(dec, 4), r(mag, 1), r(num(d.MajAx), 1), r(num(d.MinAx), 1), Number.isFinite(num(d.PosAng)) ? +d.PosAng : null, d.Const || '', (d['Common names'] || '').split(',')[0].trim()]);
  }
  out.sort((a, b) => (a[0][0] === 'M' && b[0][0] === 'M') ? +a[0].slice(1) - +b[0].slice(1) : a[0][0] === 'M' ? -1 : b[0][0] === 'M' ? 1 : a[0].localeCompare(b[0], 'en', {numeric: true}));
  return out;
}

/* one row per line keeps diffs readable and the files small */
const rowsJson = (meta, key, rows) => '{' + Object.entries(meta).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',') + ',' + JSON.stringify(key) + ':[\n' + rows.map(x => JSON.stringify(x)).join(',\n') + '\n]}\n';

export function build() {
  const modern = JSON.parse(fetchSource('modern'));
  const cons = buildConstellations(modern);
  const needHip = new Set(cons.figures.flatMap(c => c.lines.flat()));
  const stars = buildStars(fetchSource('hyg'), needHip);
  const have = new Set(stars.map(s => s[1]));
  const missing = [...needHip].filter(h => !have.has(h));
  const dso = buildDso(fetchSource('ngc'), fetchSource('addendum'));
  const src = k => ({name: SOURCES[k].name, url: SOURCES[k].url, licence: SOURCES[k].licence});
  const files = {
    'stars.json': rowsJson({v: 1, licence: 'CC BY-SA 4.0', source: src('hyg'), epoch: 'J2000', fields: ['id', 'hip', 'ra', 'dec', 'mag', 'bv', 'pmra', 'pmdec', 'con', 'bayer', 'flam', 'name'],
      units: 'ra/dec degrees (ICRS/J2000, epoch 2000.0); pmra (incl. cos dec) and pmdec mas/yr, given only when ≥ 20 mas/yr'}, 'stars', stars),
    'dso.json': rowsJson({v: 1, licence: 'CC BY-SA 4.0', source: [src('ngc'), src('addendum')], epoch: 'J2000', fields: ['id', 'ngc', 'type', 'ra', 'dec', 'mag', 'maj', 'min', 'pa', 'con', 'common'],
      units: 'ra/dec degrees; maj/min arcmin; pa degrees'}, 'objects', dso),
    'constellations.json': JSON.stringify({v: 1, licence: 'CC BY-SA 4.0', source: src('modern'), epoch: 'J2000', note: 'figures list HIP numbers; edges are IAU boundaries (B1875) sampled and precessed to J2000 as flat [ra,dec,…] in degrees',
      figures: cons.figures}) .slice(0, -1) + ',"edges":[\n' + cons.edges.map(x => JSON.stringify(x)).join(',\n') + '\n]}\n'
  };
  return {files, counts: {stars: stars.length, dso: dso.length, messier: dso.filter(d => /^M\d/.test(d[0])).length, figures: cons.figures.length, edges: cons.edges.length, missingLineStars: missing}};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const {files, counts} = build();
  let bad = 0;
  for (const [name, text] of Object.entries(files)) {
    const file = path.join(out, name);
    if (check) { const cur = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''; if (cur !== text) { console.error(`${name} is out of date`); bad++; } }
    else { fs.mkdirSync(out, {recursive: true}); fs.writeFileSync(file, text); }
    console.log(`${name}: ${(Buffer.byteLength(text) / 1024).toFixed(0)} KiB (gzip ${(zlib.gzipSync(text).length / 1024).toFixed(0)} KiB)`);
  }
  console.log(JSON.stringify(counts));
  if (bad) process.exit(1);
}
