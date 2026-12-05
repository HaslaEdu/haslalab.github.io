/* HaslaLab sky catalogue: loads sky/data/*.json into fast arrays and names objects in Korean and English.
   Browser: window.HL_SKY.catalog; Node: require(). The JSON comes from tools/sky/build-sky-data.mjs (CC BY-SA 4.0). */
(function(root,factory){
  const api=factory(typeof module==='object'&&module.exports?require('./sky-engine.js'):root.HL_SKY.engine);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else{root.HL_SKY=root.HL_SKY||{};root.HL_SKY.catalog=api;}
})(typeof self!=='undefined'?self:this,function(E){
'use strict';
const GREEK={Alp:'α',Bet:'β',Gam:'γ',Del:'δ',Eps:'ε',Zet:'ζ',Eta:'η',The:'θ',Iot:'ι',Kap:'κ',Lam:'λ',Mu:'μ',Nu:'ν',Xi:'ξ',Omi:'ο',Pi:'π',Rho:'ρ',Sig:'σ',Tau:'τ',Ups:'υ',Phi:'φ',Chi:'χ',Psi:'ψ',Ome:'ω'};
const CON_KO={And:'안드로메다자리',Ant:'공기펌프자리',Aps:'극락조자리',Aql:'독수리자리',Aqr:'물병자리',Ara:'제단자리',Ari:'양자리',Aur:'마차부자리',Boo:'목동자리',Cae:'조각칼자리',Cam:'기린자리',Cap:'염소자리',Car:'용골자리',Cas:'카시오페이아자리',Cen:'센타우루스자리',Cep:'케페우스자리',Cet:'고래자리',Cha:'카멜레온자리',Cir:'컴퍼스자리',CMa:'큰개자리',CMi:'작은개자리',Cnc:'게자리',Col:'비둘기자리',Com:'머리털자리',CrA:'남쪽왕관자리',CrB:'북쪽왕관자리',Crt:'컵자리',Cru:'남십자자리',Crv:'까마귀자리',CVn:'사냥개자리',Cyg:'백조자리',Del:'돌고래자리',Dor:'황새치자리',Dra:'용자리',Equ:'조랑말자리',Eri:'에리다누스자리',For:'화로자리',Gem:'쌍둥이자리',Gru:'두루미자리',Her:'헤르쿨레스자리',Hor:'시계자리',Hya:'바다뱀자리',Hyi:'물뱀자리',Ind:'인디언자리',Lac:'도마뱀자리',Leo:'사자자리',Lep:'토끼자리',Lib:'천칭자리',LMi:'작은사자자리',Lup:'이리자리',Lyn:'살쾡이자리',Lyr:'거문고자리',Men:'테이블산자리',Mic:'현미경자리',Mon:'외뿔소자리',Mus:'파리자리',Nor:'직각자자리',Oct:'팔분의자리',Oph:'뱀주인자리',Ori:'오리온자리',Pav:'공작자리',Peg:'페가수스자리',Per:'페르세우스자리',Phe:'봉황새자리',Pic:'화가자리',PsA:'남쪽물고기자리',Psc:'물고기자리',Pup:'고물자리',Pyx:'나침반자리',Ret:'그물자리',Scl:'조각가자리',Sco:'전갈자리',Sct:'방패자리',Ser:'뱀자리',Sex:'육분의자리',Sge:'화살자리',Sgr:'궁수자리',Tau:'황소자리',Tel:'망원경자리',TrA:'남쪽삼각형자리',Tri:'삼각형자리',Tuc:'큰부리새자리',UMa:'큰곰자리',UMi:'작은곰자리',Vel:'돛자리',Vir:'처녀자리',Vol:'날치자리',Vul:'여우자리'};
const STAR_KO={Sirius:'시리우스',Canopus:'카노푸스',Arcturus:'아르크투루스','Rigil Kentaurus':'리길 켄타우루스',Vega:'베가',Capella:'카펠라',Rigel:'리겔',Procyon:'프로키온',Achernar:'아케르나르',Betelgeuse:'베텔게우스',Hadar:'하다르',Altair:'알타이르',Acrux:'아크룩스',Aldebaran:'알데바란',Spica:'스피카',Antares:'안타레스',Pollux:'폴룩스',Fomalhaut:'포말하우트',Mimosa:'미모사',Deneb:'데네브',Toliman:'톨리만',Regulus:'레굴루스',Adhara:'아다라',Castor:'카스토르',Gacrux:'가크룩스',Shaula:'샤울라',Bellatrix:'벨라트릭스',Elnath:'엘나트',Miaplacidus:'미아플라키두스',Alnilam:'알닐람',Alnair:'알나이르',Alnitak:'알니탁',Alioth:'알리오트',Mirfak:'미르파크','Kaus Australis':'카우스 아우스트랄리스',Dubhe:'두베',Wezen:'웨젠',Alkaid:'알카이드',Avior:'아비오르',Sargas:'사르가스',Menkalinan:'멘칼리난',Atria:'아트리아',Alhena:'알헤나',Peacock:'피콕',Polaris:'북극성(폴라리스)',Mirzam:'미르잠',Alphard:'알파르드',Hamal:'하말',Algieba:'알기에바',Diphda:'디프다',Nunki:'눈키',Menkent:'멘켄트',Alpheratz:'알페라츠',Mirach:'미라크',Saiph:'사이프',Kochab:'코카브',Rasalhague:'라스알하게',Algol:'알골',Almach:'알마크',Denebola:'데네볼라',Naos:'나오스',Alphecca:'알페카',Mizar:'미자르',Sadr:'사드르',Schedar:'셰다르',Eltanin:'엘타닌',Mintaka:'민타카',Caph:'카프',Dschubba:'즈주바',Merak:'메라크',Izar:'이자르',Enif:'에니프',Ankaa:'안카',Phecda:'펙다',Sabik:'사비크',Scheat:'셰아트',Alderamin:'알데라민',Markab:'마르카브',Menkar:'멘카르',Zosma:'조스마',Acrab:'아크라브',Arneb:'아르네브',Gienah:'기에나',Ascella:'아스켈라',Albireo:'알비레오',Alcor:'알코르',Thuban:'투반',Mira:'미라',Megrez:'메그레즈',Vindemiatrix:'빈데미아트릭스',Unukalhai:'우눅알하이',Rasalgethi:'라스알게티',Algenib:'알게니브',Sheratan:'셰라탄',Zubenelgenubi:'주벤엘게누비',Zubeneschamali:'주벤에샤말리',Sadalmelik:'사달멜리크',Sadalsuud:'사달수드','Deneb Algedi':'데네브 알게디',Nashira:'나시라',Tarazed:'타라제드',Alshain:'알샤인',Sulafat:'술라파트',Sheliak:'셸리아크'};
const BODY_NAMES={sun:['태양','Sun'],moon:['달','Moon'],mercury:['수성','Mercury'],venus:['금성','Venus'],mars:['화성','Mars'],jupiter:['목성','Jupiter'],saturn:['토성','Saturn'],uranus:['천왕성','Uranus'],neptune:['해왕성','Neptune']};
const DSO_KO={M1:'게 성운',M8:'석호 성운',M11:'야생오리 성단',M13:'헤르쿨레스자리 구상성단',M16:'독수리 성운',M17:'오메가 성운',M20:'삼렬 성운',M22:'궁수자리 구상성단',M24:'궁수자리 은하수 구름',M27:'아령 성운',M31:'안드로메다 은하',M33:'삼각형자리 은하',M42:'오리온 대성운',M44:'벌집 성단',M45:'플레이아데스성단(좀생이별)',M51:'소용돌이 은하',M57:'고리 성운',M63:'해바라기 은하',M64:'검은눈 은하',M74:'유령 은하',M76:'작은 아령 성운',M81:'보데 은하',M82:'시가 은하',M83:'남쪽 바람개비 은하',M97:'올빼미 성운',M101:'바람개비 은하',M104:'솜브레로 은하','NGC 5139':'오메가 센타우리','NGC 104':'큰부리새자리 47','NGC 869':'페르세우스 이중성단 h','NGC 884':'페르세우스 이중성단 χ','NGC 3372':'용골자리 에타 성운','NGC 7000':'북아메리카 성운'};
const DSO_TYPE_NAMES={open:['산개성단','open cluster'],globular:['구상성단','globular cluster'],galaxy:['은하','galaxy'],planetary:['행성상성운','planetary nebula'],nebula:['성운','nebula'],'cluster-neb':['성단과 성운','cluster with nebula'],snr:['초신성 잔해','supernova remnant'],double:['이중성','double star'],asterism:['성군','asterism'],star:['별','star'],dark:['암흑성운','dark nebula'],other:['천체','object']};

/* Build the in-memory catalogue from the three JSON payloads. */
function load({stars,dso,constellations}){
  const S=stars.stars,n=S.length;
  const ra=new Float64Array(n),dec=new Float64Array(n),mag=new Float32Array(n),bv=new Float32Array(n),pmra=new Float32Array(n),pmdec=new Float32Array(n),hip=new Int32Array(n);
  const con=new Array(n),bayer=new Array(n),flam=new Int16Array(n),name=new Array(n),byHip=new Map(),named=[];
  for(let i=0;i<n;i++){const s=S[i];hip[i]=s[1];ra[i]=s[2];dec[i]=s[3];mag[i]=s[4];bv[i]=s[5]==null?NaN:s[5];pmra[i]=s[6];pmdec[i]=s[7];con[i]=s[8];bayer[i]=s[9];flam[i]=s[10];name[i]=s[11];
    if(s[1])byHip.set(s[1],i);if(s[11])named.push(i);}
  /* a named star with a brighter named star within 0.2° (α Cen B beside α Cen A) is a companion: never a distractor */
  const companion=new Uint8Array(n);
  for(const i of named)for(const j of named)if(j!==i&&mag[j]<mag[i]&&Math.abs(dec[i]-dec[j])<0.2&&E.separation(ra[i],dec[i],ra[j],dec[j])<0.2){companion[i]=1;break;}
  const D=dso.objects.map(o=>({id:o[0],ngc:o[1],type:o[2],ra:o[3],dec:o[4],mag:o[5],maj:o[6],min:o[7],pa:o[8],con:o[9],common:o[10]}));
  const dsoById=new Map(D.map(o=>[o.id,o]));
  for(const o of D)if(o.ngc&&!dsoById.has(o.ngc))dsoById.set(o.ngc,o);
  const figures=constellations.figures.map(f=>({...f,ko:CON_KO[f.abbr]||f.latin}));
  /* label position of a figure: the mean direction of its stars */
  for(const f of figures){let v=[0,0,0];for(const l of f.lines)for(const h of l){const i=byHip.get(h);if(i==null)continue;const u=E.vec(ra[i],dec[i]);v[0]+=u[0];v[1]+=u[1];v[2]+=u[2];}
    const p=E.radec(v);f.ra=p.ra;f.dec=p.dec;}
  const edges=(constellations.edges||[]).map(e=>e.p);
  return{n,ra,dec,mag,bv,pmra,pmdec,hip,con,bayer,flam,name,byHip,named,companion,dso:D,dsoById,figures,edges,licence:{stars:stars.source,dso:dso.source,constellations:constellations.source}};
}

const isKo=lang=>lang==='ko';
function bayerLabel(cat,i){const b=cat.bayer[i];if(b){const m=b.match(/^([A-Z][a-z]{1,2})(?:-(\d))?$/);if(m&&GREEK[m[1]])return GREEK[m[1]]+(m[2]?String.fromCharCode(0x2080+ +m[2]):'')+' '+cat.con[i];}
  return cat.flam[i]?cat.flam[i]+' '+cat.con[i]:'';}
function starName(cat,i,lang){
  const p=cat.name[i];
  if(p)return isKo(lang)?(STAR_KO[p]||p):p;
  return bayerLabel(cat,i)||('HIP '+cat.hip[i]);
}
function dsoName(o,lang){
  if(!o)return'';
  const common=isKo(lang)?(DSO_KO[o.id]||DSO_KO[o.ngc]||''):(o.common||'');
  return common?`${o.id} ${common}`:o.id;
}
const bodyName=(id,lang)=>(BODY_NAMES[id]||[id,id])[isKo(lang)?0:1];
const typeName=(type,lang)=>(DSO_TYPE_NAMES[type]||DSO_TYPE_NAMES.other)[isKo(lang)?0:1];
const conName=(abbr,lang)=>isKo(lang)?(CON_KO[abbr]||abbr):abbr;

/* A target reference {kind:'star'|'planet'|'dso', id}: star ids are "HIP<n>", planets their names, DSOs "M42"/"NGC 7000". */
function resolve(cat,target){
  if(!target)return null;
  if(target.kind==='star'){const h=+String(target.id).replace(/^HIP\s*/i,''),i=cat.byHip.get(h);return i==null?null:{kind:'star',id:'HIP'+h,index:i,ra:cat.ra[i],dec:cat.dec[i],mag:cat.mag[i],con:cat.con[i],pmra:cat.pmra[i],pmdec:cat.pmdec[i]};}
  if(target.kind==='planet'){return E.BODIES.includes(target.id)?{kind:'planet',id:target.id}:null;}
  if(target.kind==='dso'){const o=cat.dsoById.get(target.id);return o?{kind:'dso',id:o.id,ra:o.ra,dec:o.dec,mag:o.mag,con:o.con,type:o.type}:null;}
  return null;
}
function label(cat,target,lang){
  const t=resolve(cat,target);if(!t)return String(target?.id||'');
  if(t.kind==='star')return starName(cat,t.index,lang);
  if(t.kind==='planet')return bodyName(t.id,lang);
  return dsoName(cat.dsoById.get(t.id),lang);
}
/* the object's horizon position for an observer: {alt, az, enu, mag} */
function place(cat,obs,target){
  const t=resolve(cat,target);if(!t)return null;
  if(t.kind==='planet'){const b=obs.body(t.id);return{...t,alt:b.alt,az:b.az,enu:b.enu,mag:b.mag};}
  const p=t.kind==='star'?E.starRadec(t.ra,t.dec,t.pmra,t.pmdec,obs.yearsSinceJ2000):{ra:t.ra,dec:t.dec};
  const enu=obs.hor(E.vec(p.ra,p.dec)),h=E.horOf(enu);
  return{...t,alt:h.alt,az:h.az,enu,mag:t.mag};
}
/* objects a quiz or the editor may use as a target: named stars (to maxStarMag), planets, Sun/Moon, Messier objects */
function candidates(cat,{maxStarMag=3.5,includeSunMoon=false,messier=true,dsoMaxMag=99}={}){
  const out=[];
  for(const i of cat.named)if(cat.mag[i]<=maxStarMag&&cat.hip[i]&&!cat.companion[i])out.push({kind:'star',id:'HIP'+cat.hip[i]});
  for(const p of E.PLANETS)out.push({kind:'planet',id:p});
  if(includeSunMoon){out.push({kind:'planet',id:'moon'});}
  if(messier)for(const o of cat.dso)if(/^M\d/.test(o.id)&&(o.mag==null||o.mag<=dsoMaxMag))out.push({kind:'dso',id:o.id});
  return out;
}
/* Every object the editor or the free view may snap to: all catalogue stars with a HIP number to maxStarMag
   (companions of a brighter named star left out), the Sun, Moon and planets, and every deep-sky object. */
function snapPool(cat,{maxStarMag=6.5}={}){
  const out=[];
  for(let i=0;i<cat.n;i++)if(cat.hip[i]&&cat.mag[i]<=maxStarMag&&!cat.companion[i])out.push({kind:'star',id:'HIP'+cat.hip[i]});
  for(const p of E.BODIES)out.push({kind:'planet',id:p});
  for(const o of cat.dso)out.push({kind:'dso',id:o.id});
  return out;
}
/* How well known an object is: 0 = Sun, Moon, planets, stars with a Korean name, Messier objects and deep-sky
   objects with a common name; 1 = other stars with a proper name and other deep-sky objects; 2 = stars known only by a
   Bayer/Flamsteed designation or HIP number. */
function tier(cat,target){
  const t=resolve(cat,target);if(!t)return 3;
  if(t.kind==='planet')return 0;
  if(t.kind==='dso'){const o=cat.dsoById.get(t.id);return(/^M\d/.test(o.id)||DSO_KO[o.id]||DSO_KO[o.ngc]||o.common)?0:1;}
  const p=cat.name[t.index];
  return p?(STAR_KO[p]?0:1):2;
}
/* Bayer/Flamsteed designation of a star (or its HIP number), '' for anything else */
function designation(cat,target){
  const t=resolve(cat,target);if(!t||t.kind!=='star')return'';
  return bayerLabel(cat,t.index)||('HIP '+cat.hip[t.index]);
}
/* Nearest catalogue object to a horizon direction, within maxDeg. With prefer:'named' (the default) a well-known
   object anywhere inside the radius beats a less-known one (see tier); within a tier a faint star loses to a bright
   one at a similar distance. prefer:'closest' ranks by that distance score alone. */
function nearest(cat,obs,enu,{maxDeg=3,pool,prefer='named'}={}){
  let best=null;
  for(const c of pool||candidates(cat,{maxStarMag:6.5,includeSunMoon:true})){
    const p=place(cat,obs,c);if(!p)continue;
    const d=E.sepVec(enu,p.enu);if(d>maxDeg)continue;
    const score=d+Math.max(0,(p.mag??0))*0.05,rank=prefer==='named'?tier(cat,c):0;
    if(!best||rank<best.tier||(rank===best.tier&&score<best.score))best={target:{kind:c.kind,id:c.id},sep:d,score,tier:rank,place:p};
  }
  return best;
}

/* Korean particles chosen by whether the word ends in a final consonant (batchim): josa('베텔게우스','을/를') → '를'.
   Pairs: 을/를, 이/가, 은/는, 과/와, 으로/로 (ㄹ counts as no batchim for 으로/로). A trailing "(...)" is ignored;
   digits, Latin letters and Greek letters are read the Korean way (M42 → 사십이, M31 → 삼십일, Vega → 베가). */
const DIGIT_BATCHIM=[1,8,0,1,0,0,1,8,8,0];       /* 영 일 이 삼 사 오 육 칠 팔 구: 0 = none, 8 = ㄹ, 1 = other */
const LETTER_BATCHIM={L:8,M:1,N:1,R:8};         /* 엘 엠 엔 알; every other letter name ends in a vowel */
const GREEK_BATCHIM={'ε':1,'ο':1,'υ':1};          /* 엡실론 오미크론 입실론 */
function finalSound(word){
  let w=String(word??'').replace(/<[^>]*>/g,'').trim();
  for(let k=0;k<4;k++)w=w.replace(/\s*[\(\[（][^\)\]）]*[\)\]）]\s*$/,'').replace(/[\s.,!?'"’”·:;-]+$/,'');
  const ch=w.slice(-1);if(!ch)return 0;
  const code=ch.charCodeAt(0);
  if(code>=0xAC00&&code<=0xD7A3){const j=(code-0xAC00)%28;return j===0?0:j===8?8:1;}
  let sub=code>=0x2080&&code<=0x2089?code-0x2080:-1;
  if(/[0-9]/.test(ch)||sub>=0){
    const digits=(w.match(/[0-9]+$/)||[''])[0];
    if(sub<0&&/^0+$/.test(digits)===false&&/0$/.test(digits))return 1;  /* 십 백 천 만 */
    return DIGIT_BATCHIM[sub>=0?sub:+ch];
  }
  if(GREEK_BATCHIM[ch]!=null)return GREEK_BATCHIM[ch];
  if(/[A-Za-z]/.test(ch)){
    const token=(w.match(/[A-Za-z]+$/)||[''])[0];
    if(token===token.toUpperCase())return LETTER_BATCHIM[ch]||0;   /* an abbreviation is read letter by letter */
    if(/ng$/i.test(token))return 1;
    return/[mn]$/i.test(token)?1:/l$/i.test(token)?8:0;
  }
  return 0;
}
function josa(word,pair){
  const [a,b]=String(pair).split('/'),f=finalSound(word);
  if(a==='으로')return f===1?'으로':'로';
  return f?a:b;
}
return{GREEK,CON_KO,STAR_KO,BODY_NAMES,DSO_KO,load,starName,bayerLabel,designation,dsoName,bodyName,typeName,conName,resolve,label,place,candidates,snapPool,tier,nearest,josa};
});
