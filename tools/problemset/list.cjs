/* The problems in the rated list (#/problems): every physics olympiad theory problem in the archive, national and
   international. A contest whose catalogue lists its problems gives one row per problem; one that has only whole
   papers (a national round with a PDF per year) gives one row per paper. Shared by rate.mjs and build.cjs. */
'use strict';
const ABBR={ipho:'IPhO',apho:'APhO',eupho:'EuPhO',nbpho:'NBPhO',opho:'OPhO',physcup:'Physics Cup',ruphox:'RusPhO Final',ruphoy:'Moscow PhO',ruphow:'St Petersburg PhO',
  wopho:'WoPhO',gpho:'GPhO',ispho:'ISPhO',rmph:'RMPh',plancks:'PLANCKS',izho:'IZhO',inpho:'INPhO',oibf:'OIbF',
  usapho:'USAPhO',fma:'F=ma',physicsbowl:'Physics Bowl',cpho:'CPhO',cphosemi:'CPhO R2',cphoprelim:'CPhO R1',jpho:'JPhO',kphe:'KPhE',twpho:'TWPhO',panpho:'PanPhO',vpho:'VPhO',vntst:'VN TST',
  spho:'SPhO',sphotst:'SPhO TST',aupho:'AuPhO',bpho:'BPhO R1',bphoii:'BPhO R2',dpho:'DPhO',polpho:'PolPhO',swpho:'SwPhO',efo:'EstPhO',
  obf:'OBF',soif:'SOIF',onf:'ONF',osn:'OSN',azpho:'AzPhO',capphysics:'CAP Physics',rupho:'RusPhO',bpo:'BPO',fipho:'FIPhO',eotvos:'Eötvös',ortvay:'Ortvay',baupc:'BAUPC',
  jeem:'JEE Main',jeea:'JEE Advanced'};
const NAMES={ipho:'International Physics Olympiad',apho:'Asian-Pacific Physics Olympiad',eupho:'European Physics Olympiad',
  nbpho:'Nordic-Baltic Physics Olympiad',opho:'Online Physics Olympiad',physcup:'Physics Cup (Jaan Kalda)',ruphox:'All-Russian Physics Olympiad, final round',
  ruphoy:'Russian olympiad (Moscow / regional round, grades 9-11)',ruphow:'Russian olympiad (Leningrad / St Petersburg)',wopho:'World Physics Olympiad',
  gpho:'Gulf Physics Olympiad',ispho:'International Science Physics Olympiad',rmph:'Romanian Master of Physics',plancks:'PLANCKS (university students)',
  izho:'International Zhautykov Olympiad',inpho:'Indian National Physics Olympiad',oibf:'Ibero-American Physics Olympiad',
  usapho:'US Physics Olympiad (USAPhO)',fma:'US F=ma exam (first round of the US olympiad)',physicsbowl:'AAPT Physics Bowl',cpho:'Chinese Physics Olympiad (national final)',cphosemi:'Chinese Physics Olympiad (semifinal, second round)',cphoprelim:'Chinese Physics Olympiad (preliminary round)',
  jpho:'Japan Physics Olympiad',kphe:'Korean Physics Olympiad',twpho:'Taiwan Physics Olympiad',panpho:'Pan Pearl River Delta Physics Olympiad',
  vpho:'Vietnam national physics olympiad',vntst:'Vietnam IPhO team selection test',spho:'Singapore Physics Olympiad',sphotst:'Singapore IPhO team selection test',
  aupho:'Australian Science Olympiad (physics)',bpho:'British Physics Olympiad, Round 1',bphoii:'British Physics Olympiad, Round 2',dpho:'German Physics Olympiad (IPhO selection)',
  polpho:'Polish Physics Olympiad',swpho:'Swiss Physics Olympiad',efo:'Estonian-Finnish / Estonian Physics Olympiad',obf:'Brazilian Physics Olympiad (OBF)',
  soif:'Brazilian IPhO team selection (SOIF)',onf:'Argentine national physics olympiad (ONF)',osn:'Indonesian national science olympiad, physics (OSN)',
  azpho:'Azerbaijan Physics Olympiad',capphysics:'Canadian Association of Physicists high-school prize exam',rupho:'All-Russian Physics Olympiad',
  bpo:'Benelux Physics Olympiad',fipho:'Finnish Physics Olympiad',eotvos:'Eötvös physics competition (Hungary)',ortvay:'Ortvay competition (Hungary, university)',
  baupc:'Boston Area Undergraduate Physics Competition',jeem:'Joint Entrance Examination (Main), India',jeea:'Joint Entrance Examination (Advanced), India'};
const CONTESTS=Object.keys(ABBR);
/* whole exams of which only the physics questions are listed: a paper row only stands for its questions
   (tools/archive-text/jee.py, text-questions.json) and is never rated as a whole */
const SPLIT_ONLY=new Set(['jeem','jeea']);
/* booklets split by hand (booklet-questions.json) and papers split by the archive text (text-questions.json, text-questions.mjs) */
const BOOKLETS={...(()=>{try{return require('./text-questions.json');}catch(e){return {};}})(),...require('./booklet-questions.json')};
/* an invitational split over several papers: which paper holds each problem (OPhO 2025: Ti1-3 in T1i, Ti4 in T2i) */
const SPLIT_PAPER={'opho-2025':{Ti1:'T1i',Ti2:'T1i',Ti3:'T1i',Ti4:'T2i'}};
function list(THEORY,only){
  const out=[];
  for(const c of CONTESTS){
    if(only&&!only.includes(c))continue;
    for(const [y,v] of Object.entries(THEORY[c]||{})){
      const probs=v.p||[];
      if(probs.length)for(const [code,title] of probs){
        /* a numbered problem of a lettered paper (OPhO's invitational Ti1, Ti2 … in its paper Ti) is in that paper, not the open one */
        const part=String(code).replace(/\d+$/,''),own=v.f?.[code]||(part&&part!==code?v.f?.[part]:null)||v.f?.[SPLIT_PAPER[`${c}-${y}`]?.[code]];
        const f=own||v.f?.T||{};
        out.push({id:`${c}-${y}-${code}`,c,y,code,title:String(title),f,paper:f.papers?.en||f.paper||'',whole:!v.f?.[code]&&!!(own||v.f?.T)});
      }
      else for(const [code,f] of Object.entries(v.f||{})){
        if(!/^T/.test(code)||!(f.paper||f.papers))continue;
        const t=f.title?.en||(code==='T'?'Theory paper':'Theory '+code.slice(1));
        out.push({id:`${c}-${y}-${code}`,c,y,code,title:t,f,paper:f.papers?.en||f.paper||'',whole:false,isPaper:true,...(SPLIT_ONLY.has(c)?{splitOnly:true}:{})});
      }
    }
  }
  const existing=new Set(out.map(p=>p.id));
  const children=[];
  for(const parent of out){
    const booklet=BOOKLETS[parent.id];
    if(!booklet)continue;
    for(const question of booklet.questions){
      const code=`${parent.code}-Q${question.number}`, id=`${parent.c}-${parent.y}-${code}`;
      if(existing.has(id))throw new Error(`Duplicate archive problem ID: ${id}`);
      existing.add(id);
      const paper=booklet.paper||parent.paper;
      const solution=question.solution===false?'':booklet.solution||parent.f.sol;
      children.push({
        id,c:parent.c,y:parent.y,code,
        title:parent.c==='kphe'?`${question.number}번`:`Question ${question.number}`,
        f:{paper,sol:solution,ko:parent.f.ko},
        paper,whole:true,parentId:parent.id,batch:booklet.batch,question,
      });
    }
  }
  return out.concat(children);
}
module.exports={ABBR,NAMES,CONTESTS,SPLIT_ONLY,list};
