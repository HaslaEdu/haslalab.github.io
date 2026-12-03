/* The daily problems' starting difficulty, owned by the server (docs/daily-practice/rating-model.md §1). A problem
   labelled in practice/item-priors.json (tools/problem-bank/import-difficulty.mjs writes both that file and the compact
   item-priors-data.js imported here) starts at its labelled rating, with a pseudo-count from how much the independent
   judgments agreed; any other problem starts at the step formula (1000 + 100·step, from the step the page sends). The
   page's own number is never the prior of a labelled problem. */
import DATA from './item-priors-data.js';
import { priorOf, shrinkOf, ITEM_SHRINK, PRIOR_MIN, PRIOR_MAX } from './practice-rating.js';

let data = DATA;
export const priorsVersion = () => data.v;
/* the tests swap in their own labels; null puts the generated ones back */
export function usePriors(d) { data = d && typeof d.p === 'object' && d.p ? d : DATA; }
const own = Object.prototype.hasOwnProperty;
/* {prior, shrink, src: 'label' | 'step'} */
export function serverPrior(id, step) {
  const e = typeof id === 'string' && own.call(data.p, id) ? data.p[id] : null;
  if (e && Number.isFinite(e[0])) {
    return { prior: Math.max(PRIOR_MIN, Math.min(PRIOR_MAX, e[0])), shrink: Number.isFinite(e[1]) ? e[1] : shrinkOf(null), src: 'label' };
  }
  return { prior: priorOf(step), shrink: ITEM_SHRINK, src: 'step' };
}
export const labelledCount = () => Object.keys(data.p).length;
