/* A paragraph with $…$ math and markdown emphasis (***x***, **x**, *x*) into HTML. The maths is set aside first, so that
   an emphasised phrase may contain formulas and line breaks. */
const MATH = /(\$\$[\s\S]*?\$\$|\$[^$\n]*\$)/g;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/* scripts without an italic: a short phrase is printed bold, a whole sentence plain */
const UPRIGHT = new Set(['ja', 'zh', 'ko', 'ar', 'hi', 'bn', 'th']);
function emphasis(t, lang) {
  const italic = x => {
    if (!UPRIGHT.has(lang)) return '<i>' + x + '</i>';
    return x.replace(/<[^>]+>/g, '').length <= 40 ? '<b>' + x + '</b>' : x;
  };
  return t
    .replace(/\*\*\*(?![\s*])([^*]+?)\*\*\*/g, '<b>$1</b>')
    .replace(/\*\*(?![\s*])((?:[^*]|\*(?!\*))+?)\*\*/g, '<b>$1</b>')
    // a lone * (a footnote mark, "(*)", a product) is not emphasis
    .replace(/(?<![A-Za-z0-9*])\*(?![\s*)|])([^*]*?[^\s*(])\*(?!\*)/g, (m, x) => italic(x))
    // part of a word: Relativ*geschwindigkeit*
    .replace(/(?<!\*)\*(\p{L}{2,})\*(?!\*)/gu, (m, x) => italic(x));
}
function inline(s, lang) {
  const math = [];
  let t = s.replace(MATH, m => { math.push(m); return '\uE010' + (math.length - 1) + '\uE011'; });
  t = esc(t).replace(/\\([*_+|])/g, (m, c) => `&#${c.charCodeAt(0)};`);
  t = emphasis(t, lang).replace(/\n/g, '<br>');
  return t.replace(/\uE010(\d+)\uE011/g, (m, i) => esc(math[+i]));
}
module.exports = { inline, emphasis };
