/* Official marking schemes for practice problems (practice-grade.js). A practice item listed here is graded on the
   paper's own point breakdown, the way APhO and IPhO marking schemes list each sub-part ("A.1  0.4 pt"), instead of a
   rubric the model wrote. The schemes live in the Worker bundle, keyed by the practice item id: a client never sends a
   scheme, so nobody can grade themselves on one they wrote.
   Shape: { "<item id>": { points: <total>, items: [{ id: "A.1", label: "A.1 …", desc: "what earns it", pts: 0.4 }] } }
   Add a problem's scheme only from its official marking scheme. */
export const PRACTICE_SCHEMES = Object.freeze({});

const ID = /^[A-Za-z0-9_.#-]{1,20}$/;
/* the scheme for this item as rubric items ({id, label, desc, pts, kind: 'part'}), or null when there is none or it is
   malformed (unique ids, positive points that add up to the stated total) */
export function officialRubric(item, schemes = PRACTICE_SCHEMES) {
  const sc = item && Object.prototype.hasOwnProperty.call(schemes, item.id) ? schemes[item.id] : null;
  if (!sc || !Array.isArray(sc.items) || !sc.items.length || sc.items.length > 40) return null;
  const seen = new Set(), out = [];
  for (const it of sc.items) {
    const id = String(it?.id ?? ''), pts = Number(it?.pts), desc = typeof it?.desc === 'string' ? it.desc.trim().slice(0, 400) : '';
    if (!ID.test(id) || seen.has(id) || !(pts > 0) || !Number.isFinite(pts) || !desc) return null;
    seen.add(id);
    const label = typeof it.label === 'string' && it.label.trim() ? it.label.trim().slice(0, 48) : id;
    out.push({id, label, desc, pts: Math.round(pts * 100) / 100, kind: 'part'});
  }
  const total = out.reduce((a, x) => a + x.pts, 0);
  if (Number(sc.points) > 0 && Math.abs(total - Number(sc.points)) > 0.01) return null;
  return out;
}
