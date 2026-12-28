const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const PaperLanguages = require('../paper-languages.js');
const root = path.resolve(__dirname, '..');
const window = {};
vm.runInNewContext(fs.readFileSync(path.join(root, 'theory.js'), 'utf8'), {window});
const catalogue = window.THEORY;

// An English layout edition must retain its original Chinese source.
const cpho = catalogue.cpho['2023'].f.T;
assert.match(cpho.papers.zh, /CPhO_2023_T_ZH\.pdf$/);
assert.equal(cpho.papers.en, cpho.paper);
assert.equal(PaperLanguages.files(cpho).ko, cpho.ko.paper);
const ru = catalogue.rupho['2026'].f.T1;
assert.equal(PaperLanguages.files(ru).ru, 'RuPhO_2026_T1_RU.pdf');
const hu = catalogue.eotvos['2026'].f.T;
assert.equal(PaperLanguages.files(hu).hu, 'pdfx/eotvos/Eotvos_2026_T_HU.pdf');
assert.equal(PaperLanguages.label('ru','en'), 'Русский');
assert.equal(PaperLanguages.label('zh','en'), '中文');
assert.equal(PaperLanguages.label('hu','en'), 'Magyar');
// The 2024 Chinese original is not on the site: what is offered is HaslaLab's own translation, not a made-up original's name.
assert.equal(PaperLanguages.files(catalogue.cpho['2024'].f.T).zh, 'pdfx/cpho/CPhO_2024_T_ZH.pdf');

const bundle = PaperLanguages.bundle([cpho], 'en');
assert.equal(bundle.language, 'en');
assert.equal(bundle.papers.zh[0], cpho.papers.zh);
assert.equal(PaperLanguages.bundle([cpho], 'ko').language, 'ko');
// HaslaLab's English translation comes first for an English reader; without one the original is offered.
assert.equal(PaperLanguages.bundle([ru], 'en').language, 'en');
assert.equal(PaperLanguages.bundle([hu], 'en').language, 'en');
const untranslated = part => ({...part, papers:{[part.paperLang]:part.paper}});
assert.equal(PaperLanguages.bundle([untranslated(ru)], 'en').language, 'ru');
assert.equal(PaperLanguages.bundle([untranslated(hu)], 'en').language, 'hu');
const oneLanguage = {paper:'Other_2023_T_EN.pdf',paperLang:'en',papers:{en:'Other_2023_T_EN.pdf'}};
assert.deepEqual(Object.keys(PaperLanguages.bundle([cpho,oneLanguage], 'en').papers), ['en']);
assert.deepEqual(PaperLanguages.normalize({ru:['javascript:alert(1)'], en:['../secrets.pdf'],zh:['CPhO_2023_T_ZH.pdf','extra.pdf']},1), {});
assert.deepEqual(PaperLanguages.normalize({ru:['RuPhO_2026_T1_RU.pdf']},1), {ru:['RuPhO_2026_T1_RU.pdf']});

// Combined translated booklets stay readable, while timed sessions use clean papers.
const combinedKo={paper:'IChO_2009_T_EN.pdf',paperLang:'en',
  papers:{en:'IChO_2009_T_EN.pdf',ko:'IChO_2009_T_KO.pdf'},paperContainsSolutions:{ko:true}};
assert.equal(PaperLanguages.files(combinedKo).ko,'IChO_2009_T_KO.pdf');
assert.equal(PaperLanguages.containsSolutions(combinedKo,'ko'),true);
assert.equal(PaperLanguages.containsSolutions(combinedKo,'en'),false);
assert.deepEqual(PaperLanguages.bundle([combinedKo],'ko'),{papers:{en:['IChO_2009_T_EN.pdf']},language:'en'});
assert.deepEqual(PaperLanguages.bundle([{paper:'IChO_2008_T_EN.pdf',containsSolutions:true}],'en'),{papers:{},language:''});

// The actual competition links keep interface and paper language independent.
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const hrefStart = html.indexOf('function theoryHref(');
const hrefEnd = html.indexOf('/* a problem card', hrefStart);
const context = {PaperLanguages,URLSearchParams,lang:'en',THY_WHOLE:new Set(),KO_TYPESET:new Set(['ispho']),
  thyOf:(key,year)=>catalogue[key][year],compOf:()=>({abbr:'Test'}),yearPair:()=>false};
vm.createContext(context);
vm.runInContext(html.slice(hrefStart,hrefEnd), context);
const link = (key,year,parts) => new URL(context.theoryHref(key,{y:year},parts), 'https://haslalab.org/');
const enLink = link('cpho',2023,['T']);
assert.equal(enLink.searchParams.get('lang'), 'en');
assert.equal(enLink.searchParams.get('pl'), 'en');
assert.equal(JSON.parse(enLink.searchParams.get('papers')).zh[0], cpho.papers.zh);
const ruLink = link('rupho',2026,['T1','T2','T3']);
assert.equal(ruLink.searchParams.get('pl'), 'en');
assert.equal(JSON.parse(ruLink.searchParams.get('papers')).en.length,3);
assert.equal(JSON.parse(ruLink.searchParams.get('papers')).ru.length,3);
const iboKeyLink=link('ibo',2021,['T']);
assert.equal(iboKeyLink.searchParams.get('s'),'');
assert.equal(iboKeyLink.searchParams.get('k'),catalogue.ibo['2021'].f.T.key);

const cardStart = html.indexOf('function theoryHtml(');
const cardEnd = html.indexOf('/* the general instructions',cardStart);
Object.assign(context, {UI:{en:{thyPaper:'Problem paper',thySol:'Solutions',thyOrigChip:'Original'}},
  THY_YEARLY:new Set(),esc:String,thyUrl:x=>x,simsOf:()=>[],probCard:card=>JSON.stringify(card),archiveReportKey:(key,year,code)=>'archive:'+key+'-'+year+'-'+code,
  contestEntries:()=>[],theoryGroups:()=>[],reviewTheoryGroups:()=>[],examGroups:()=>[],TL:()=>'',thyCount:()=>1});
vm.runInContext(html.slice(cardStart,cardEnd),context);
const cards = context.theoryHtml('cpho',{y:2023});
// In English a card offers the English paper alone, untagged: «Problems», not «Problems English» beside «Problems · 中文»
// and «Problems · 한국어» (the exam still offers every language)
assert.ok(!cards.includes('Problem paper · 中文'));
assert.ok(!cards.includes('Problem paper · 한국어'));
assert.ok(cards.includes(cpho.papers.en));
const nativeCard = context.theoryHtml('eotvos',{y:2026});
assert.ok(nativeCard.includes('Magyar'));

// Korean archive cards use the translated paper once, without a redundant language badge.
context.lang='ko';
context.UI.ko={thyPaper:'문제지',thySol:'해설',thyOrigChip:'원문',thyKoChip:'한국어판',thyKo:'한국어'};
const renderedCards=[];context.probCard=card=>{renderedCards.push(card);return '';};
context.theoryHtml('cpho',{y:2023});
const koreanCards=renderedCards[0];
assert.ok(koreanCards.main[0].includes('href="'+cpho.ko.paper+'"'));
assert.match(koreanCards.main[0],/>문제지<\/a>/);
assert.ok(!koreanCards.main[0].includes('lgtag'));
assert.ok(!koreanCards.docs.some(doc=>doc.includes(cpho.paper)||doc.includes(cpho.papers.zh)));
// Untranslated papers remain available and identify their actual source language.
// Eötvös 1949 and 1994–2026 now have Korean editions; the 1962 entry (a later historical report) is still
// Hungarian only.
const huOnly=catalogue.eotvos['1962'].f.T;
assert.equal(huOnly.ko,undefined);
assert.equal(catalogue.eotvos['1949'].f.T.ko.paper,'Eotvos_1949_T_KO.pdf');
renderedCards.length=0;context.theoryHtml('eotvos',{y:1962});
const koreanNative=renderedCards[0];
assert.ok(koreanNative.main[0].includes(huOnly.paper));
assert.ok(koreanNative.main[0].includes('Magyar'));
// Official keys remain available for competitions that do not use the OMR interface.
renderedCards.length=0;context.theoryHtml('ibo',{y:2022});
for(const [index,part]of ['T1','T2'].entries()){
  const keyFile=catalogue.ibo['2022'].f[part].ko.key;
  const keyButton=renderedCards[index].main.find(button=>button.includes('href="'+keyFile+'"'));
  assert.ok(keyButton,'IBO '+part+' official key must be visible beside its paper');
  assert.match(keyButton,/>공식 정답표<\/a>/);
  assert.ok(!keyButton.includes('>해설<'));
}

// The English site never serves a Korean file as the default (generic) file, nor the Korean marking scheme or answer
// sheet in place of the official English one (APhO 2019: the owner saw 채점기준 and 답안지 on lang=en).
const KOREAN_FILE=/(?:^|[_/-])KO(?:[_.]|$)|_ko\.pdf$|korean/i;
const chunkWindow={};
for(const file of fs.readdirSync(path.join(root,'catalogue')).filter(name=>/^theory-[a-z]+\.js$/.test(name)))
  vm.runInNewContext(fs.readFileSync(path.join(root,'catalogue',file),'utf8'),{window:chunkWindow});
for(const [source,theory] of [['theory.js',catalogue],['catalogue/',chunkWindow.THEORY]]){
  for(const [key,years] of Object.entries(theory)) for(const [year,entry] of Object.entries(years)) for(const [part,slot] of Object.entries(entry.f||{})){
    const where=`${source} ${key} ${year} ${part}`;
    // a Korean file in a generic field is allowed only where the original itself is Korean and says so
    for(const field of ['paper','sol','mark','answer','key']){
      const file=slot[field];
      if(typeof file!=='string'||!KOREAN_FILE.test(file)) continue;
      const declared=field==='sol'?slot.solLang==='ko'||slot.paperLang==='ko':slot.paperLang==='ko';
      assert.ok(declared,`${where}: Korean file ${file} stored as the default ${field} without a Korean language tag`);
    }
    if(slot.papers?.en) assert.doesNotMatch(slot.papers.en,KOREAN_FILE,`${where}: Korean file listed as the English paper`);
  }
}
const apho2019=catalogue.apho['2019'];
for(const part of ['T1','T2','T3']){
  const slot=apho2019.f[part];
  assert.equal(slot.mark,`APhO_2019_${part}M.pdf`,`APhO 2019 ${part}: official English marking scheme`);
  assert.equal(slot.answer,`APhO_2019_${part}A.pdf`,`APhO 2019 ${part}: official English answer sheet`);
  assert.equal(slot.ko.mark,`APhO_2019_${part}_M_KO.pdf`);
  assert.equal(slot.ko.answer,`APhO_2019_${part}_A_KO.pdf`);
}
// The rendered cards: English links the English files (or none), Korean the Korean ones.
const hrefs=card=>[...(card.main||[]),...(card.docs||[])].join('\n');
const anchors=card=>[...hrefs(card).matchAll(/<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g)].map(match=>({href:match[1],text:match[2]}));
const renderCards=(language,key,year)=>{
  context.lang=language; renderedCards.length=0; context.theoryHtml(key,{y:year}); return renderedCards.slice();
};
Object.assign(context,{MARK_HIDDEN:new Set(['ispho']),TL:(competition,name)=>name==='thyCnt'?count=>count+' problems':'',kpheSolutionNote:()=>'',contestHref:()=>'#',ORIGINAL_LAYOUT_PDF_VERSIONS:{}});
context.UI.en=Object.assign({thyMark:'Marking scheme',thyAns:'Answer sheet',thyKo:'Korean',thyOrig:'Original',thyKoChip:'Korean',thyRev:'Revision',thyData:'Data',omrKey:'Answer key',omrGo:'OMR'},context.UI.en);
context.UI.ko=Object.assign({thyMark:'채점 기준',thyAns:'답안지',thyOrig:'원문',thyRev:'수정',thyData:'데이터',omrKey:'정답',omrGo:'OMR'},context.UI.ko);
const englishCards=renderCards('en','apho',2019);
assert.equal(englishCards.length,3);
for(const [index,part] of ['T1','T2','T3'].entries()){
  const links=anchors(englishCards[index]);
  assert.ok(links.some(link=>link.href===`APhO_2019_${part}M.pdf`&&/Marking scheme/.test(link.text)),`APhO 2019 ${part}: English marking scheme on lang=en`);
  assert.ok(links.some(link=>link.href===`APhO_2019_${part}A.pdf`&&/Answer sheet/.test(link.text)),`APhO 2019 ${part}: English answer sheet on lang=en`);
  for(const link of links) assert.doesNotMatch(link.href,KOREAN_FILE,`APhO 2019 ${part}: Korean file ${link.href} on lang=en`);
}
const koreanCardsApho=renderCards('ko','apho',2019);
for(const [index,part] of ['T1','T2','T3'].entries()){
  const links=anchors(koreanCardsApho[index]).map(link=>link.href);
  assert.ok(links.includes(`APhO_2019_${part}_M_KO.pdf`),`APhO 2019 ${part}: Korean marking scheme on lang=ko`);
  assert.ok(links.includes(`APhO_2019_${part}_A_KO.pdf`),`APhO 2019 ${part}: Korean answer sheet on lang=ko`);
  assert.ok(!links.includes(`APhO_2019_${part}M.pdf`)&&!links.includes(`APhO_2019_${part}A.pdf`));
}
// Every competition and year: on lang=en no card links a Korean translation's marking scheme or answer sheet, and a
// Korean file that is offered at all (a solution only published in Korean, a Korean paper beside the original) is
// labelled as Korean.
let englishCardCount=0;
for(const [key,years] of Object.entries(catalogue)) for(const year of Object.keys(years)){
  const entry=years[year], translated=new Set();
  for(const slot of Object.values(entry.f||{})) for(const field of ['mark','answer']) if(slot.ko?.[field]&&slot.ko[field]!==slot[field]) translated.add(slot.ko[field]);
  let cards;
  try{ cards=renderCards('en',key,year); }catch(error){ throw new Error(`${key} ${year}: ${error.message}`); }
  for(const card of cards){
    englishCardCount++;
    for(const link of anchors(card)){
      assert.ok(!translated.has(link.href),`${key} ${year} ${card.code}: Korean ${link.href} linked on lang=en`);
      const native=Object.values(entry.f||{}).some(slot=>slot.paperLang==='ko');
      if(KOREAN_FILE.test(link.href)&&!native) assert.match(link.text,/Korean|한국어/,`${key} ${year} ${card.code}: unlabelled Korean ${link.href} on lang=en`);
    }
  }
}
assert.ok(englishCardCount>1000,'every theory card rendered in English');
context.lang='en';
console.log('Paper language catalogue, practice links, official keys, exam URLs and input validation passed.');
