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
