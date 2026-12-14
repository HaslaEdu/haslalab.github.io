/* The competitions a member can wear an olympiad badge for (community/src/olympiad-badges.js), built by
   tools/build-site-catalogue.cjs into community/src/olympiad-badge-catalog.js.
   Only international and regional olympiads (the site owner's rule): no national olympiads, national finals, team
   selection tests or qualifiers. The list is curated here by key; the names come from the archive catalogue
   (site-catalogue.js), and a curated key the catalogue no longer has stops the build. */
'use strict';
/* archive competitions, physics first, then the other subjects */
/* open-entry contests anyone can enter (OPhO, WoPhO, Physics Cup) are not badges */
const INTERNATIONAL=['ipho','apho','eupho','nbpho','ispho','rmph','gpho','fipho','bpo','oibf','izho','plancks','ortvay','iypt',
  'ijso','icho','imcho','ibo','ieso','ioaa','ioaajr','iao','apao','owao','imo','ioi'];
/* international olympiads the site names (achievements.js) without an archive card */
const EXTRA=[
  ['igeo','iGeo','국제지리올림피아드','International Geography Olympiad'],
  ['ilo','IOL','국제언어학올림피아드','International Linguistics Olympiad']];
const yearOf=v=>/^\d{4}$/.test(String(v))?+v:null;
/* competitions: HL_CATALOGUE.competitions (key → {data:{abbr,full:{ko,en},since}}) */
function buildBadgeCatalogue(competitions){
  const out=[];
  for(const key of INTERNATIONAL){
    const d=competitions[key]?.data;
    if(!d||!d.abbr)throw Error('Olympiad badge competition missing from the archive catalogue: '+key);
    const since=yearOf(d.since);
    out.push({key,abbr:String(d.abbr),ko:String(d.full?.ko||d.full?.en||d.abbr),en:String(d.full?.en||d.full?.ko||d.abbr),...(since?{since}:{})});
  }
  for(const [key,abbr,ko,en]of EXTRA)if(!out.some(c=>c.key===key))out.push({key,abbr,ko,en});
  return out;
}
module.exports={buildBadgeCatalogue,INTERNATIONAL};
