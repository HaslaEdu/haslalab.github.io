/* The strings of the translated KPhE / KPhC papers, per language: the competition names, the round and level
 * names, the first-page note. Add a language here before building it. */
module.exports = {
  en: {
    name: 'English',
    unofficial: 'unofficial translation',
    league: 'The Physics League (Korean Physical Society)',
    kphc: 'Korean Middle-School Physics Competition',
    round: r => r ? (r === '1' ? 'Round 1' : 'Round 2') : '',
    levels: { a: 'Beginner', b: 'Intermediate', c: 'Advanced', d: 'Expert' },
    period: r => r ? 'Period ' + r : '',
    period2015: r => 'Second stage · Period ' + r,
    options: 'Options',
    note: 'Translated by HaslaLab from the official Korean paper, which is the authoritative version. Figures, numbers and answer choices follow the original.',
    panels: 'Panels marked (가), (나), (다), (라) in the figures are read as (a), (b), (c), (d); statements ㄱ, ㄴ, ㄷ are given as A, B, C.',
  },
};

const ext = {
  es: {
    name: 'Español', unofficial: 'traducción no oficial',
    league: 'Liga de Física (Sociedad Coreana de Física)', kphc: 'Competición Coreana de Física para Secundaria',
    round: r => r ? (r === '1' ? '1.ª ronda' : '2.ª ronda') : '',
    levels: { a: 'Inicial', b: 'Intermedio', c: 'Avanzado', d: 'Experto' },
    period: r => r ? 'Sesión ' + r : '', period2015: r => 'Segunda etapa · Sesión ' + r,
    options: 'Opciones',
    note: 'Traducción de HaslaLab a partir del examen oficial en coreano, que es la versión de referencia. Las figuras, los números y las opciones siguen el original.',
    panels: 'Los paneles (가), (나), (다), (라) de las figuras se leen como (a), (b), (c), (d); las afirmaciones ㄱ, ㄴ, ㄷ aparecen como A, B, C.',
    words: { 렌즈: 'lente', 공기: 'aire', 물: 'agua', 수은: 'mercurio', 처음: 'inicial', 나중: 'final', 전: 'antes', 후: 'después' },
  },
  pt: {
    name: 'Português', unofficial: 'tradução não oficial',
    league: 'Liga de Física (Sociedade Coreana de Física)', kphc: 'Competição Coreana de Física do Ensino Fundamental',
    round: r => r ? (r === '1' ? '1ª fase' : '2ª fase') : '',
    levels: { a: 'Iniciante', b: 'Intermediário', c: 'Avançado', d: 'Especialista' },
    period: r => r ? 'Sessão ' + r : '', period2015: r => 'Segunda etapa · Sessão ' + r,
    options: 'Opções',
    note: 'Tradução da HaslaLab a partir da prova oficial em coreano, que é a versão de referência. Figuras, números e alternativas seguem o original.',
    panels: 'Os painéis (가), (나), (다), (라) das figuras correspondem a (a), (b), (c), (d); as afirmações ㄱ, ㄴ, ㄷ aparecem como A, B, C.',
    words: { 렌즈: 'lente', 공기: 'ar', 물: 'água', 수은: 'mercúrio', 처음: 'inicial', 나중: 'final', 전: 'antes', 후: 'depois' },
  },
  id: {
    name: 'Bahasa Indonesia', unofficial: 'terjemahan tidak resmi',
    league: 'Liga Fisika (Himpunan Fisika Korea)', kphc: 'Kompetisi Fisika SMP Korea',
    round: r => r ? 'Babak ' + r : '',
    levels: { a: 'Pemula', b: 'Menengah', c: 'Lanjut', d: 'Ahli' },
    period: r => r ? 'Sesi ' + r : '', period2015: r => 'Tahap kedua · Sesi ' + r,
    options: 'Pernyataan',
    note: 'Diterjemahkan oleh HaslaLab dari soal resmi berbahasa Korea, yang menjadi acuan. Gambar, angka, dan pilihan jawaban mengikuti aslinya.',
    panels: 'Panel (가), (나), (다), (라) pada gambar dibaca sebagai (a), (b), (c), (d); pernyataan ㄱ, ㄴ, ㄷ ditulis sebagai A, B, C.',
    words: { 렌즈: 'lensa', 공기: 'udara', 물: 'air', 수은: 'raksa', 처음: 'awal', 나중: 'akhir', 전: 'sebelum', 후: 'sesudah' },
  },
};
Object.assign(module.exports, ext);
