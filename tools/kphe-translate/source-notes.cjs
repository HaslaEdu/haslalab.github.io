/* The line under a translated paper's title says which language the official original is in. langs.cjs carries it for a
   Korean original (note) and an English one (noteEn); for any other original the Korean word is replaced by that
   language's, in the same grammatical form as the sentence needs. */
const LANGS = require('./langs.cjs');
const KO = { en: 'Korean', es: 'coreano', pt: 'coreano', id: 'Korea', fr: 'coréen', de: 'koreanischen', ru: 'корейского',
  vi: 'tiếng Hàn', ja: '韓国語', zh: '韩文', hi: 'कोरियाई', bn: 'কোরীয়', ar: 'الكورية', ko: '한국어', th: 'เกาหลี' };
const NAMES = {
  zh: { en: 'Chinese', es: 'chino', pt: 'chinês', id: 'Tionghoa', fr: 'chinois', de: 'chinesischen', ru: 'китайского', vi: 'tiếng Trung', ja: '中国語', hi: 'चीनी', bn: 'চীনা', ar: 'الصينية', ko: '중국어', th: 'จีน' },
  hu: { en: 'Hungarian', es: 'húngaro', pt: 'húngaro', id: 'Hungaria', fr: 'hongrois', de: 'ungarischen', ru: 'венгерского', vi: 'tiếng Hungary', ja: 'ハンガリー語', zh: '匈牙利文', hi: 'हंगेरियाई', bn: 'হাঙ্গেরীয়', ar: 'المجرية', ko: '헝가리어', th: 'ฮังการี' },
  ru: { en: 'Russian', es: 'ruso', pt: 'russo', id: 'Rusia', fr: 'russe', de: 'russischen', vi: 'tiếng Nga', ja: 'ロシア語', zh: '俄文', hi: 'रूसी', bn: 'রুশ', ar: 'الروسية', ko: '러시아어', th: 'รัสเซีย' },
  id: { en: 'Indonesian', es: 'indonesio', pt: 'indonésio', fr: 'indonésien', de: 'indonesischen', ru: 'индонезийского', vi: 'tiếng Indonesia', ja: 'インドネシア語', zh: '印尼文', hi: 'इंडोनेशियाई', bn: 'ইন্দোনেশীয়', ar: 'الإندونيسية', ko: '인도네시아어', th: 'อินโดนีเซีย' },
  ja: { en: 'Japanese', es: 'japonés', pt: 'japonês', id: 'Jepang', fr: 'japonais', de: 'japanischen', ru: 'японского', vi: 'tiếng Nhật', zh: '日文', hi: 'जापानी', bn: 'জাপানি', ar: 'اليابانية', ko: '일본어', th: 'ญี่ปุ่น' },
  vi: { en: 'Vietnamese', es: 'vietnamita', pt: 'vietnamita', id: 'Vietnam', fr: 'vietnamien', de: 'vietnamesischen', ru: 'вьетнамского', ja: 'ベトナム語', zh: '越南文', hi: 'वियतनामी', bn: 'ভিয়েতনামি', ar: 'الفيتنامية', ko: '베트남어', th: 'เวียดนาม' },
  ro: { en: 'Romanian', es: 'rumano', pt: 'romeno', id: 'Rumania', fr: 'roumain', de: 'rumänischen', ru: 'румынского', vi: 'tiếng Romania', ja: 'ルーマニア語', zh: '罗马尼亚文', hi: 'रोमानियाई', bn: 'রোমানীয়', ar: 'الرومانية', ko: '루마니아어', th: 'โรมาเนีย' },
  es: { en: 'Spanish', pt: 'espanhol', id: 'Spanyol', fr: 'espagnol', de: 'spanischen', ru: 'испанского', vi: 'tiếng Tây Ban Nha', ja: 'スペイン語', zh: '西班牙文', hi: 'स्पेनी', bn: 'স্প্যানিশ', ar: 'الإسبانية', ko: '스페인어', th: 'สเปน' },
  az: { en: 'Azerbaijani', es: 'azerbaiyano', pt: 'azerbaijano', id: 'Azerbaijan', fr: 'azerbaïdjanais', de: 'aserbaidschanischen', ru: 'азербайджанского', vi: 'tiếng Azerbaijan', ja: 'アゼルバイジャン語', zh: '阿塞拜疆文', hi: 'अज़रबैजानी', bn: 'আজারবাইজানি', ar: 'الأذربيجانية', ko: '아제르바이잔어', th: 'อาเซอร์ไบจาน' },
  et: { en: 'Estonian', es: 'estonio', pt: 'estoniano', id: 'Estonia', fr: 'estonien', de: 'estnischen', ru: 'эстонского', vi: 'tiếng Estonia', ja: 'エストニア語', zh: '爱沙尼亚文', hi: 'एस्टोनियाई', bn: 'এস্তোনীয়', ar: 'الإستونية', ko: '에스토니아어', th: 'เอสโตเนีย' },
  de: { en: 'German', es: 'alemán', pt: 'alemão', id: 'Jerman', fr: 'allemand', ru: 'немецкого', vi: 'tiếng Đức', ja: 'ドイツ語', zh: '德文', hi: 'जर्मन', bn: 'জার্মান', ar: 'الألمانية', ko: '독일어', th: 'เยอรมัน' },
  pl: { en: 'Polish', es: 'polaco', pt: 'polonês', id: 'Polandia', fr: 'polonais', de: 'polnischen', ru: 'польского', vi: 'tiếng Ba Lan', ja: 'ポーランド語', zh: '波兰文', hi: 'पोलिश', bn: 'পোলিশ', ar: 'البولندية', ko: '폴란드어', th: 'โปแลนด์' },
  it: { en: 'Italian', es: 'italiano', pt: 'italiano', id: 'Italia', fr: 'italien', de: 'italienischen', ru: 'итальянского', vi: 'tiếng Ý', ja: 'イタリア語', zh: '意大利文', hi: 'इतालवी', bn: 'ইতালীয়', ar: 'الإيطالية', ko: '이탈리아어', th: 'อิตาลี' },
  pt: { en: 'Portuguese', es: 'portugués', id: 'Portugis', fr: 'portugais', de: 'portugiesischen', ru: 'португальского', vi: 'tiếng Bồ Đào Nha', ja: 'ポルトガル語', zh: '葡萄牙文', hi: 'पुर्तगाली', bn: 'পর্তুগিজ', ar: 'البرتغالية', ko: '포르투갈어', th: 'โปรตุเกส' },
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
/* Contests whose organisers publish no English paper: a record transcribed from English there comes from a translation, so
   the line names the real original and says that an English version stood in between. */
const VIA_ENGLISH = { oibf: 'es', obf: 'pt', ruphow: 'ru', cpho: 'zh', twpho: 'zh', eotvos: 'hu', azpho: 'az' };
const VIA = {
  es: 'La traducción se hizo a través de una versión en inglés.', pt: 'A tradução foi feita por meio de uma versão em inglês.',
  id: 'Terjemahan ini dibuat melalui versi bahasa Inggris.', fr: 'La traduction est passée par une version anglaise.',
  de: 'Die Übersetzung entstand über eine englische Fassung.', ru: 'Перевод выполнен через английскую версию.',
  vi: 'Bản dịch được thực hiện qua một bản tiếng Anh.', ja: '翻訳は英語版を介して行いました。', zh: '本译文经由英文版译出。',
  hi: 'यह अनुवाद अंग्रेज़ी संस्करण के माध्यम से किया गया है।', bn: 'অনুবাদটি একটি ইংরেজি সংস্করণের মাধ্যমে করা হয়েছে।',
  ar: 'أُنجزت الترجمة عبر نسخة إنجليزية.',
  ko: '영어판을 거쳐 번역했습니다.',
  th: 'การแปลนี้ทำผ่านฉบับภาษาอังกฤษ',
};
/* papers known only from what participants wrote down afterwards: there is no official text to call authoritative */
const RECONSTRUCTED = new Set(['spho-2025-T1', 'spho-2026-T']);
const RECON = {
  th: 'แปลโดย HaslaLab จากฉบับที่ผู้เข้าแข่งขันเขียนขึ้นใหม่จากความจำ ซึ่งไม่เป็นทางการและอาจมีข้อผิดพลาด',
  ko: '참가자들이 복원한 비공식 문제를 HaslaLab이 번역한 것으로, 오류가 있을 수 있습니다.',
  en: 'Translated by HaslaLab from an unofficial reconstruction by participants; it may contain errors.',
  es: 'Traducción de HaslaLab de una reconstrucción no oficial hecha por participantes; puede contener errores.',
  pt: 'Tradução da HaslaLab de uma reconstrução não oficial feita por participantes; pode conter erros.',
  id: 'Diterjemahkan oleh HaslaLab dari rekonstruksi tidak resmi oleh peserta; mungkin mengandung kesalahan.',
  fr: "Traduction de HaslaLab d'une reconstitution non officielle faite par des participants ; elle peut contenir des erreurs.",
  de: 'Übersetzt von HaslaLab nach einer inoffiziellen Rekonstruktion durch Teilnehmende; sie kann Fehler enthalten.',
  ru: 'Перевод HaslaLab с неофициальной реконструкции, составленной участниками; возможны ошибки.',
  vi: 'HaslaLab dịch từ bản khôi phục không chính thức do thí sinh ghi lại; có thể có sai sót.',
  ja: '参加者が復元した非公式の問題文を HaslaLab が翻訳したものです。誤りを含む可能性があります。',
  zh: 'HaslaLab 根据参赛者回忆整理的非官方版本翻译，可能有误。',
  hi: 'HaslaLab द्वारा प्रतिभागियों के अनौपचारिक पुनर्निर्माण से अनुवादित; इसमें त्रुटियाँ हो सकती हैं।',
  bn: 'অংশগ্রহণকারীদের করা অনানুষ্ঠানিক পুনর্গঠন থেকে HaslaLab অনুবাদ করেছে; ভুল থাকতে পারে।',
  ar: 'ترجمة HaslaLab عن نسخة غير رسمية أعاد المشاركون كتابتها من الذاكرة، وقد تحتوي على أخطاء.',
};
/* the source line of record rec in lang */
function recordNote(rec, lang) {
  if (RECONSTRUCTED.has(rec.id) && RECON[lang]) return RECON[lang];
  const s = (rec.source_language || 'en').toLowerCase(), original = VIA_ENGLISH[rec.contest];
  if (s !== 'en' || !original || original === lang || !VIA[lang]) return sourceNote(s, lang);
  return sourceNote(original, lang) + (lang === 'ja' || lang === 'zh' ? '' : ' ') + VIA[lang];
}
module.exports = { sourceNote, recordNote, NAMES };
