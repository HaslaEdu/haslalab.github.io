/* The line under a translated paper's title says which language the official original is in. langs.cjs carries it for a
   Korean original (note) and an English one (noteEn); for any other original the Korean word is replaced by that
   language's, in the same grammatical form as the sentence needs. */
const LANGS = require('./langs.cjs');
const KO = { en: 'Korean', es: 'coreano', pt: 'coreano', id: 'Korea', fr: 'coréen', de: 'koreanischen', ru: 'корейского',
  vi: 'tiếng Hàn', ja: '韓国語', zh: '韩文', hi: 'कोरियाई', bn: 'কোরীয়', ar: 'الكورية' };
const NAMES = {
  zh: { en: 'Chinese', es: 'chino', pt: 'chinês', id: 'Tionghoa', fr: 'chinois', de: 'chinesischen', ru: 'китайского', vi: 'tiếng Trung', ja: '中国語', hi: 'चीनी', bn: 'চীনা', ar: 'الصينية' },
  hu: { en: 'Hungarian', es: 'húngaro', pt: 'húngaro', id: 'Hungaria', fr: 'hongrois', de: 'ungarischen', ru: 'венгерского', vi: 'tiếng Hungary', ja: 'ハンガリー語', zh: '匈牙利文', hi: 'हंगेरियाई', bn: 'হাঙ্গেরীয়', ar: 'المجرية' },
  ru: { en: 'Russian', es: 'ruso', pt: 'russo', id: 'Rusia', fr: 'russe', de: 'russischen', vi: 'tiếng Nga', ja: 'ロシア語', zh: '俄文', hi: 'रूसी', bn: 'রুশ', ar: 'الروسية' },
  id: { en: 'Indonesian', es: 'indonesio', pt: 'indonésio', fr: 'indonésien', de: 'indonesischen', ru: 'индонезийского', vi: 'tiếng Indonesia', ja: 'インドネシア語', zh: '印尼文', hi: 'इंडोनेशियाई', bn: 'ইন্দোনেশীয়', ar: 'الإندونيسية' },
  ja: { en: 'Japanese', es: 'japonés', pt: 'japonês', id: 'Jepang', fr: 'japonais', de: 'japanischen', ru: 'японского', vi: 'tiếng Nhật', zh: '日文', hi: 'जापानी', bn: 'জাপানি', ar: 'اليابانية' },
  vi: { en: 'Vietnamese', es: 'vietnamita', pt: 'vietnamita', id: 'Vietnam', fr: 'vietnamien', de: 'vietnamesischen', ru: 'вьетнамского', ja: 'ベトナム語', zh: '越南文', hi: 'वियतनामी', bn: 'ভিয়েতনামি', ar: 'الفيتنامية' },
  ro: { en: 'Romanian', es: 'rumano', pt: 'romeno', id: 'Rumania', fr: 'roumain', de: 'rumänischen', ru: 'румынского', vi: 'tiếng Romania', ja: 'ルーマニア語', zh: '罗马尼亚文', hi: 'रोमानियाई', bn: 'রোমানীয়', ar: 'الرومانية' },
  es: { en: 'Spanish', pt: 'espanhol', id: 'Spanyol', fr: 'espagnol', de: 'spanischen', ru: 'испанского', vi: 'tiếng Tây Ban Nha', ja: 'スペイン語', zh: '西班牙文', hi: 'स्पेनी', bn: 'স্প্যানিশ', ar: 'الإسبانية' },
  az: { en: 'Azerbaijani', es: 'azerbaiyano', pt: 'azerbaijano', id: 'Azerbaijan', fr: 'azerbaïdjanais', de: 'aserbaidschanischen', ru: 'азербайджанского', vi: 'tiếng Azerbaijan', ja: 'アゼルバイジャン語', zh: '阿塞拜疆文', hi: 'अज़रबैजानी', bn: 'আজারবাইজানি', ar: 'الأذربيجانية' },
  et: { en: 'Estonian', es: 'estonio', pt: 'estoniano', id: 'Estonia', fr: 'estonien', de: 'estnischen', ru: 'эстонского', vi: 'tiếng Estonia', ja: 'エストニア語', zh: '爱沙尼亚文', hi: 'एस्टोनियाई', bn: 'এস্তোনীয়', ar: 'الإستونية' },
  de: { en: 'German', es: 'alemán', pt: 'alemão', id: 'Jerman', fr: 'allemand', ru: 'немецкого', vi: 'tiếng Đức', ja: 'ドイツ語', zh: '德文', hi: 'जर्मन', bn: 'জার্মান', ar: 'الألمانية' },
  pl: { en: 'Polish', es: 'polaco', pt: 'polonês', id: 'Polandia', fr: 'polonais', de: 'polnischen', ru: 'польского', vi: 'tiếng Ba Lan', ja: 'ポーランド語', zh: '波兰文', hi: 'पोलिश', bn: 'পোলিশ', ar: 'البولندية' },
  it: { en: 'Italian', es: 'italiano', pt: 'italiano', id: 'Italia', fr: 'italien', de: 'italienischen', ru: 'итальянского', vi: 'tiếng Ý', ja: 'イタリア語', zh: '意大利文', hi: 'इतालवी', bn: 'ইতালীয়', ar: 'الإيطالية' },
  pt: { en: 'Portuguese', es: 'portugués', id: 'Portugis', fr: 'portugais', de: 'portugiesischen', ru: 'португальского', vi: 'tiếng Bồ Đào Nha', ja: 'ポルトガル語', zh: '葡萄牙文', hi: 'पुर्तगाली', bn: 'পর্তুগিজ', ar: 'البرتغالية' },
};
/* the source line of a translation into lang from an original in source */
function sourceNote(source, lang) {
  const L = LANGS[lang], s = (source || 'en').toLowerCase();
  if (s === 'en') return L.noteEn;
  if (s === 'ko') return L.note;
  const word = NAMES[s] && NAMES[s][lang];
  if (!word || !L.note.includes(KO[lang])) throw new Error(`source-notes.cjs: no name of ${s} in ${lang}`);
  return L.note.split(KO[lang]).join(word);
}
module.exports = { sourceNote, NAMES };
