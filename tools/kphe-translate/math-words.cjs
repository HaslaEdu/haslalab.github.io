'use strict';
/* Chinese and Japanese words inside the formulas of the CPhO and JPhO papers (T_{\text{观测}}, C (\text{一定})), which the
   transcriptions keep as printed: their wording in each language. Columns as in ORDER. A word a language shares with
   the original is left out of the replacement by being equal to it. */
const ORDER = ['en', 'ko', 'es', 'pt', 'fr', 'de', 'ru', 'id', 'vi', 'ja', 'zh', 'ar', 'hi', 'bn', 'th'];
const ROWS = {
  '地球': 'Earth|지구|Tierra|Terra|Terre|Erde|Земля|Bumi|Trái Đất|地球|地球|الأرض|पृथ्वी|পৃথিবী|โลก',
  '太陽': 'Sun|태양|Sol|Sol|Soleil|Sonne|Солнце|Matahari|Mặt Trời|太陽|太阳|الشمس|सूर्य|সূর্য|ดวงอาทิตย์',
  '太阳': 'Sun|태양|Sol|Sol|Soleil|Sonne|Солнце|Matahari|Mặt Trời|太陽|太阳|الشمس|सूर्य|সূর্য|ดวงอาทิตย์',
  '人体': 'body|인체|cuerpo|corpo|corps|Körper|тело|tubuh|cơ thể|人体|人体|الجسم|शरीर|দেহ|ร่างกาย',
  '一定': 'constant|일정|constante|constante|constante|konstant|const|konstan|không đổi|一定|常数|ثابت|नियत|ধ্রুব|คงตัว',
  'および': 'and|및|y|e|et|und|и|dan|và|および|和|و|और|এবং|และ',
  '光年': 'light years|광년|años luz|anos-luz|années-lumière|Lichtjahre|св. лет|tahun cahaya|năm ánh sáng|光年|光年|سنة ضوئية|प्रकाश वर्ष|আলোকবর্ষ|ปีแสง',
  '赤': 'red|빨강|rojo|vermelho|rouge|rot|красн.|merah|đỏ|赤|红|أحمر|लाल|লাল|แดง',
  '紫': 'violet|보라|violeta|violeta|violet|violett|фиол.|ungu|tím|紫|紫|بنفسجي|बैंगनी|বেগুনি|ม่วง',
  '外力': 'power of the external force|외력|potencia de la fuerza externa|potência da força externa|puissance de la force extérieure|Leistung der äußeren Kraft|мощность внешней силы|daya gaya luar|công suất của ngoại lực|外力|外力|قدرة القوة الخارجية|बाह्य बल की शक्ति|বাহ্যিক বলের ক্ষমতা|กำลังของแรงภายนอก',
  'の仕事率': '|의 일률||||||||の仕事率|的功率||||',
  '；真空の誘電率（電気定数）': '; permittivity of vacuum|; 진공의 유전율|; permitividad del vacío|; permissividade do vácuo|; permittivité du vide|; Permittivität des Vakuums|; диэлектрическая проницаемость вакуума|; permitivitas vakum|; hằng số điện môi của chân không|；真空の誘電率（電気定数）|；真空介电常数|; سماحية الفراغ|; निर्वात की विद्युतशीलता|; শূন্যস্থানের ভেদনযোগ্যতা|; สภาพยอมของสุญญากาศ',
  '日': 'day|일|día|dia|jour|Tag|сут|hari|ngày|日|天|يوم|दिन|দিন|วัน',
  '水': 'water|물|agua|água|eau|Wasser|вода|air|nước|水|水|الماء|जल|জল|น้ำ',
  '日地': 'SE|SE|SE|SE|SE|SE|SE|SE|SE|日地|日地|SE|SE|SE|SE',
  '日金': 'SV|SV|SV|SV|SV|SV|SV|SV|SV|日金|日金|SV|SV|SV|SV',
  '地': 'E|E|E|E|E|E|E|E|E|地|地|E|E|E|E',
  '金': 'V|V|V|V|V|V|V|V|V|金|金|V|V|V|V',
  '计算': 'calc|계산|calc|calc|calc|ber|расч|hitung|tính|計算|计算|حساب|परिकलित|গণিত|คำนวณ',
  '观测': 'obs|관측|obs|obs|obs|beob|набл|amat|quan sát|観測|观测|رصد|प्रेक्षित|পর্যবেক্ষিত|สังเกต',
  '稳': 'eq|안정|est|est|st|st|уст|stabil|bền|安定|稳|مستقر|स्थायी|স্থিত|สมดุล',
  '前': 'front|앞|del|diant|av|vorn|пер|depan|trước|前|前|أمام|अग्र|সামনে|หน้า',
  '后': 'rear|뒤|tras|tras|arr|hint|задн|belakang|sau|後|后|خلف|पश्च|পেছনে|หลัง',
  '安全': 'safe|안전|seg|seg|sûr|sicher|без|aman|an toàn|安全|安全|آمن|सुरक्षित|নিরাপদ|ปลอดภัย',
  '轮': 'wheel|바퀴|rueda|roda|roue|Rad|кол|roda|bánh|輪|轮|العجلة|पहिया|চাকা|ล้อ',
  '线圈': 'coil|코일|bobina|bobina|bobine|Spule|кат|kumparan|cuộn|コイル|线圈|الملف|कुंडली|কুণ্ডলী|ขดลวด',
  '内': 'in|내부|int|int|int|innen|вн|dalam|trong|内|内|داخلي|आंतरिक|অভ্যন্তর|ใน',
  '甲': 'A|A|A|A|A|A|A|A|A|甲|甲|A|A|A|A',
  '乙': 'B|B|B|B|B|B|B|B|B|乙|乙|B|B|B|B',
  '丙': 'C|C|C|C|C|C|C|C|C|丙|丙|C|C|C|C',
  '货': 'cargo|화물|carga|carga|cargo|Fracht|груз|kargo|hàng|貨物|货|الشحنة|माल|মাল|สินค้า',
  '光信号': 'light|광신호|luz|luz|lum|Licht|свет|cahaya|ánh sáng|光信号|光信号|ضوء|प्रकाश|আলো|แสง',
};
const WORD = {};
for (const [w, row] of Object.entries(ROWS)) { const c = row.split('|'); if (c.length !== ORDER.length) throw new Error('math-words: ' + w); WORD[w] = Object.fromEntries(ORDER.map((l, i) => [l, c[i]])); }
module.exports = { WORD };
