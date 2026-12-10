/* HaslaLab learning path: one topic taxonomy and one difficulty scale for every physics problem,
   from a middle-school first step to the national team. The browser reads window.HL_LEARN_PATH;
   Node tools (the problem bank's reclassification) require() the same file. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HL_LEARN_PATH=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';

  /* Ten steps in five stages. A step is the difficulty of a problem and the level a learner works at. */
  const STAGES=[
    {key:'intro',steps:[1,2],name:{ko:'입문',en:'First steps'},
      who:{ko:'중학생 · 물리를 처음 배우는 학생',en:'Middle school, or new to physics'},
      goal:{ko:'힘, 에너지, 전기, 빛을 말과 그림으로 설명하고 간단한 식을 세웁니다.',en:'Explain force, energy, electricity and light in words and pictures, and set up simple equations.'},
      sources:{ko:'중학 과학 · 통합과학 · KPhO 중등부 쉬운 문제',en:'Middle-school science · KPhO junior, easier problems'}},
    {key:'basic',steps:[3,4],name:{ko:'기초',en:'Foundations'},
      who:{ko:'고1–고2 · 고등학교 물리를 배우는 학생',en:'Grades 10–11, first physics course'},
      goal:{ko:'뉴턴 법칙, 보존 법칙, 회로, 파동 문제를 계산해서 답을 냅니다.',en:'Work out numerical answers on Newton’s laws, conservation laws, circuits and waves.'},
      sources:{ko:'AP Physics 1 · 한국 시험 계산 문제',en:'AP Physics 1 · calculation problems from Korean exams'}},
    {key:'advanced',steps:[5,6],name:{ko:'심화',en:'Advanced'},
      who:{ko:'AP Physics 2 · C, JEE Main, 올림피아드 1차 준비',en:'AP Physics 2 and C, JEE Main, first olympiad rounds'},
      goal:{ko:'여러 개념을 엮고, 미적분과 근사를 처음으로 씁니다.',en:'Combine several ideas and start using calculus and approximations.'},
      sources:{ko:'AP Physics C · JEE Main · F=ma · KPhO 1차',en:'AP Physics C · JEE Main · F=ma · KPhO first round'}},
    {key:'olympiad',steps:[7,8],name:{ko:'올림피아드',en:'Olympiad'},
      who:{ko:'KPhO 고등부 · 국가대표 선발 2차 준비',en:'KPhO senior and national selection'},
      goal:{ko:'대학 일반물리 수준으로 상황을 모델링하고, 실험 데이터를 다루고, 긴 서술형 풀이를 씁니다.',en:'Model a situation at first-year university level, handle experimental data and write long solutions.'},
      sources:{ko:'KPhO · 국가대표 선발 · 각국 국내 대회',en:'KPhO · national selection · other national olympiads'}},
    {key:'national',steps:[9,10],name:{ko:'국가대표',en:'National team'},
      who:{ko:'APhO · IPhO 준비',en:'APhO and IPhO preparation'},
      goal:{ko:'국제 대회 이론 · 실험 문제를 시험 시간 안에 풉니다.',en:'Solve international theory and experimental problems within the exam time.'},
      sources:{ko:'APhO · IPhO · EuPhO',en:'APhO · IPhO · EuPhO'}}
  ];
  const stageOf=step=>STAGES.find(stage=>step>=stage.steps[0]&&step<=stage.steps[1])||null;

  /* Areas and subtopics. `bank` is the problem bank's subject (BANK_SUBJECTS) used for search filters;
     `kw` are Korean/English phrases that identify the subtopic in an existing label. */
  const S=(key,ko,en,from,kw,bank)=>({key,name:{ko,en},from,kw,...(bank?{bank}:{})});
  const AREAS=[
    {key:'mechanics',bank:'classical_mechanics',name:{ko:'역학',en:'Mechanics'},subtopics:[
      S('kinematics','운동의 기술','Kinematics',1,['등가속도','등속도','속도와 가속도','위치-시간','운동의 분류','운동의 종류','여러 가지 운동','운동의 분석','포물선','던진 물체','평면에서','평면상의','2차원 운동','kinematic','projectile']),
      S('newton','뉴턴 법칙과 힘','Newton’s laws and forces',1,['뉴턴','운동 법칙','운동의 법칙','작용 반작용','힘의 합성','힘의 분해','마찰','빗면','구속 운동','물체에 작용하는 힘','newton']),
      S('energy','일과 에너지','Work and energy',1,['역학적 에너지','일-운동','일·운동','일․운동','일ㆍ운동','일 • 운동','일과 에너지','일과 운동 에너지','일과 역학적','에너지 보존','줄의 실험','work-energy']),
      S('momentum','운동량과 충돌','Momentum and collisions',3,['운동량','충격량','충돌','충격을','momentum','collision']),
      S('circular','원운동','Circular motion',3,['원운동','구심력','circular']),
      S('gravitation','중력과 행성 운동','Gravitation and orbits',3,['케플러','중력 법칙','행성','탈출 속','중력장','블랙홀','kepler','orbit']),
      S('statics','평형과 돌림힘','Equilibrium and torque',3,['평형','돌림힘','무게 중심','안정성','torque','equilibrium']),
      S('noninertial','관성력과 비관성계','Non-inertial frames',5,['관성력','가속 좌표계','비관성','엘리베이터','inertial force']),
      S('rigid_body','강체의 회전','Rigid-body rotation',6,['강체','회전 운동','관성 모멘트','각운동량','rolling','angular momentum']),
      S('fluids','유체','Fluids',5,['유체','부력','압력과 유체','베르누이','fluid','buoyancy'])]},
    {key:'waves',bank:'oscillations_waves',name:{ko:'진동과 파동',en:'Oscillations and waves'},subtopics:[
      S('shm','단진동과 진자','Simple harmonic motion',3,['단진동','단진자','진자','용수철','harmonic','pendulum']),
      S('wave_motion','파동의 진행','Wave propagation',2,['파동의 진행','파동의 요소','파동의 표현','파동의 기술','파동의 속력','파동의 이용','물결파','wave speed']),
      S('sound','소리와 도플러 효과','Sound and the Doppler effect',2,['소리','도플러','음파','doppler','sound']),
      S('superposition','중첩과 정상파','Superposition and standing waves',4,['파동의 중첩','정상파','공명','standing wave','resonance'])]},
    {key:'optics',bank:'optics',name:{ko:'광학',en:'Optics'},subtopics:[
      S('refraction','반사 · 굴절 · 전반사','Reflection and refraction',2,['굴절','전반사','반사','광섬유','refraction','total internal']),
      S('lenses','렌즈와 거울','Lenses and mirrors',2,['렌즈','거울','광학 현미경','lens','mirror']),
      S('interference','간섭과 회절','Interference and diffraction',4,['간섭','회절','이중 슬릿','슬릿','interference','diffraction']),
      S('polarization','편광','Polarisation',6,['편광','polariz','polaris'])]},
    {key:'em',bank:'electromagnetism',name:{ko:'전자기',en:'Electricity and magnetism'},subtopics:[
      S('electrostatics','전하와 전기장','Charge and electric field',2,['전기력','전기장','쿨롱','점전하','전하와','정전기','전기력선','coulomb','electric field']),
      S('capacitors','전위와 축전기','Potential and capacitors',4,['축전기','전위','전기 용량','유전체','capacitor']),
      S('dc_circuits','직류 회로','DC circuits',2,['저항','직류 회로','옴의 법칙','소비 전력','전력','회로 과도','resistor','circuit']),
      S('magnetic_field','전류와 자기장','Currents and magnetic fields',3,['전류에 의한 자기장','직선 전류','원형 전류','솔레노이드','자기장','오른나사','magnetic field']),
      S('lorentz','자기력과 하전 입자','Magnetic force on charges',5,['로렌츠','자기력','하전 입자','사이클로트론','lorentz']),
      S('induction','전자기 유도','Electromagnetic induction',3,['전자기 유도','유도 기전력','유도 전류','상호유도','상호 유도','변압기','자체 유도','induction','transformer']),
      S('ac_circuits','교류 회로','AC circuits',6,['교류','RLC','코일과 축전기','공명 진동수','ac circuit']),
      S('em_waves','전자기파','Electromagnetic waves',2,['전자기파','electromagnetic wave']),
      S('magnetic_materials','자성체','Magnetic materials',3,['자성체','물질의 자성','자성','강자성','상자성','반자성','magnetic material'])]},
    {key:'thermal',bank:'thermodynamics',name:{ko:'열과 통계',en:'Heat and statistics'},subtopics:[
      S('ideal_gas','이상 기체','Ideal gases',3,['이상 기체','기체의 상태','상태방정식','압력-부피','ideal gas']),
      S('first_law','열역학 법칙','Laws of thermodynamics',3,['열역학 제1법칙','열역학 제 1법칙','열역학 법칙','열역학 과정','일과 열','열과 일','열의 일당량','first law']),
      S('heat_engines','열기관과 효율','Heat engines',4,['열기관','열효율','카르노','heat engine','carnot']),
      S('heat_transfer','열전달','Heat transfer',5,['열전도','복사','대류','열전달','heat transfer','conduction']),
      S('kinetic_theory','분자 운동과 통계','Kinetic theory and statistics',7,['분자 운동','엔트로피','볼츠만','통계','kinetic theory','entropy','boltzmann'],'statistical_mechanics')]},
    {key:'modern',bank:'quantum_mechanics',name:{ko:'현대물리',en:'Modern physics'},subtopics:[
      S('special_relativity','특수 상대성 이론','Special relativity',3,['특수 상대성','상대성 이론','질량-에너지','질량 에너지','special relativity'],'special_relativity'),
      S('general_relativity','등가 원리와 일반 상대성','Equivalence principle and general relativity',4,['일반 상대성','등가원리','등가 원리','등가중력','중력 렌즈','general relativity'],'general_relativity'),
      S('photon','광전 효과와 빛의 이중성','Photons and the photoelectric effect',3,['광전','빛의 이중성','빛의 입자성','빛과 물질의 이중성','광자','photoelectric','photon']),
      S('matter_waves','물질파와 불확정성','Matter waves and uncertainty',4,['물질파','물질의 파동성','물질의 이중성','전자의 파동성','불확정성','전자 현미경','de broglie','uncertainty']),
      S('atoms','원자와 에너지 준위','Atoms and energy levels',3,['보어','수소 원자','에너지 준위','선 스펙트럼','스펙트럼','원자 모형','전자의 전이','bohr','energy level']),
      S('nuclear','핵반응','Nuclear reactions',3,['핵반응','핵분열','핵융합','질량 결손','방사성','nuclear']),
      S('solids','고체와 반도체','Solids and semiconductors',3,['에너지띠','다이오드','트랜지스터','반도체','p-n','n-p-n','발광 다이오드','고체의','절연체','semiconductor','diode','transistor'])]},
    {key:'experiment',bank:null,name:{ko:'실험',en:'Experiment'},subtopics:[
      S('uncertainty','측정과 불확도','Measurement and uncertainty',3,['불확도','불확실성','오차','uncertainty']),
      S('graphs','그래프와 선형화','Graphs and linearisation',4,['회귀','선형화','그래프 해석','자료 해석','regression','linearis','lineariz']),
      S('design','실험 설계','Experimental design',5,['탐구 설계','실험 설계','정상상태 측정','experimental design'])]},
    {key:'math',bank:'mathematical_methods',name:{ko:'수학 도구',en:'Mathematical tools'},subtopics:[
      S('vectors','벡터와 좌표','Vectors and coordinates',3,['벡터','vector']),
      S('calculus','미적분','Calculus',5,['미분','적분','calculus']),
      S('approximation','근사와 차원 분석','Approximation and dimensional analysis',6,['근사','차원 분석','approximation','dimensional']),
      S('ode','미분방정식','Differential equations',7,['미분방정식','differential equation'])]}
  ];
  const SUBTOPICS=new Map();
  for(const area of AREAS)for(const sub of area.subtopics)SUBTOPICS.set(area.key+'/'+sub.key,{area,sub});

  /* PhysLeague's top-level labels; used only when the subtopic text says nothing usable. */
  const LEAGUE_AREAS={'역학':'mechanics','전자기':'em','광학':'optics','열물리':'thermal','현대물리':'modern','실험':'experiment'};
  /* Words that are never evidence: PDF extraction noise and the CSAT inquiry-skill suffixes. */
  const NOISE=/(\{출제의도\}|\{오답풀이\}|\[ *\]|문항 \d+ 개념|\(검수 필요\)|탐구 설계 및 수행하기|문제 인식 및 가설 설정하기|자료 분석 및 해석하기|결론 도출 및 평가하기|를? ?이해한다\.?|이해하기|적용하기)/g;

  /* Finds the subtopic a free-text label describes. Returns null when nothing matches, so the
     caller can send the problem to review (or to the AI classifier) instead of guessing. */
  function classifyLabel(label,{area}={}){
    const text=String(label||'').replace(NOISE,' ').toLowerCase();
    if(!/[가-힣a-z]{2}/.test(text))return null;
    let best=null;
    for(const a of AREAS){
      if(area&&a.key!==area&&!matchesStrongly(a,text))continue;
      for(const sub of a.subtopics)for(const word of sub.kw){
        const w=word.toLowerCase();
        if(text.includes(w)&&(!best||w.length>best.length))best={area:a.key,subtopic:sub.key,length:w.length,matched:word};
      }
    }
    return best&&{area:best.area,subtopic:best.subtopic,matched:best.matched};
  }
  /* PhysLeague filed semiconductors and magnetism under 역학; a specific phrase from another area wins. */
  function matchesStrongly(area,text){return area.subtopics.some(sub=>sub.kw.some(word=>word.length>=3&&text.includes(word.toLowerCase())));}

  function classifyLeagueTopic(topic,subtopic){
    const found=classifyLabel(subtopic,{area:LEAGUE_AREAS[topic]});
    if(found)return{...found,confidence:'keyword'};
    return LEAGUE_AREAS[topic]?{area:LEAGUE_AREAS[topic],subtopic:null,confidence:'area_only'}:null;
  }

  /* PhysLeague's CSAT difficulty runs 2 (easiest) to 24 (hardest, from wrong-answer rates).
     Korean school exams span the 기초 and 심화 stages: steps 2 to 6. */
  function stepFromCsat(difficulty){
    const d=Number(difficulty);
    if(!Number.isFinite(d))return null;
    return Math.max(2,Math.min(6,2+Math.round(4*(Math.max(2,Math.min(24,d))-2)/22)));
  }
  /* Problem-bank stars (rubric-v1, 1–5) describe olympiad problems: steps 5 to 9.
     Step 10 is reserved for problems an editor marks as the hardest international ones. */
  function stepFromStars(stars){
    const s=Math.round(Number(stars));
    return s>=1&&s<=5?s+4:null;
  }

  /* Problem-bank ratings use the rated problem list's scale (800-3500). Learner steps sit on the difficulty ledger's
     scale, 1000+100*step. These anchors are the ones tools/problem-bank/bank-rating-scale.py used to convert the
     ledger to the list scale, read backwards. */
  const RATING_KNOTS=[[800,1100],[950,1300],[1100,1420],[1350,1500],[1650,1600],[2000,1700],[2250,1760],[2550,1820],[2850,1880],[3200,1950]];
  function stepFromRating(rating){
    const r=Number(rating);
    if(!Number.isFinite(r))return null;
    let ledger=RATING_KNOTS.at(-1)[1];
    if(r<=RATING_KNOTS[0][0])ledger=RATING_KNOTS[0][1];
    else for(let i=1;i<RATING_KNOTS.length;i++){const [x0,y0]=RATING_KNOTS[i-1],[x1,y1]=RATING_KNOTS[i];if(r<=x1){ledger=y0+(y1-y0)*(r-x0)/(x1-x0);break;}}
    return Math.max(1,Math.min(10,Math.round((ledger-1000)/100)));
  }

  function bankSubjectOf(areaKey,subtopicKey){
    const area=AREAS.find(item=>item.key===areaKey);
    return area?.subtopics.find(sub=>sub.key===subtopicKey)?.bank||area?.bank||null;
  }

  /* ── who the learner is → where they start. Each region studies for its own exams: Korea for AP-level physics (with the
     Korean exams' calculation problems, 'calc') and KPhO, India
     for JEE, the United States for F=ma and the USAPhO, everyone else for AP Physics. The onboarding asks for the
     region (guessed from the language and time zone), the school level, the goal and, for olympiad learners, how far they
     have got; startStep() turns that into the step every unit starts at, and the region's exams fill the first
     problems. The other exams stay one tap away. ── */
  const REGIONS={
    kr:{name:{ko:'한국',en:'Korea'},lang:'ko',exam:['calc'],olympiad:['fma','usapho','calc'],other:['ap1','ap2','apcm'],
      examName:{ko:'고등학교 물리 (한국 교육과정 · 기출 계산 문제)',en:'High-school physics (Korean curriculum)'},olyName:{ko:'물리올림피아드(KPhO · F=ma · USAPhO 형식)',en:'Physics olympiad (KPhO, F=ma, USAPhO style)'}},
    in:{name:{ko:'인도',en:'India'},lang:'en',exam:['jeem'],olympiad:['fma','usapho'],other:['ap1','ap2','apcm'],
      examName:{ko:'JEE Main · Advanced',en:'JEE Main · Advanced'},olyName:{ko:'F=ma · USAPhO',en:'F=ma · USAPhO'}},
    us:{name:{ko:'미국',en:'United States'},lang:'en',exam:['ap1','ap2','apcm'],olympiad:['fma','usapho'],other:[],
      examName:{ko:'AP Physics',en:'AP Physics'},olyName:{ko:'F=ma · USAPhO',en:'F=ma · USAPhO'}},
    global:{name:{ko:'그 밖의 나라',en:'Another country'},lang:'en',exam:['ap1','ap2','apcm'],olympiad:['fma','usapho'],other:[],
      examName:{ko:'AP Physics',en:'AP Physics'},olyName:{ko:'국제 올림피아드 준비',en:'International olympiad prep'}}
  };
  /* each country's own exam: JEE is India's alone, so it is offered only there; the contests (F=ma, BPhO, Physics
     Bowl, USAPhO) and university physics are the same everywhere */
  const trackAllowed=(key,region)=>!/^jee/.test(String(key||''))||region==='in';
  const LEVELS=[['middle',{ko:'중학생',en:'Middle school'},2],['high1',{ko:'고1',en:'High school, first years'},3],['high2',{ko:'고2 · 고3',en:'High school, final years'},4],['uni',{ko:'대학생 · 성인',en:'University or adult'},5]];
  const GOALS=['school','exam','olympiad','curious'];
  /* olympiad experience: 0 first time, 1 has sat the first round, 2 has reached the national final or beyond */
  /* a member's country (learner-form.js, saved on the account) decides first; the page language and time zone guess otherwise */
  function guessRegion(lang,timeZone,country){
    if(/^[A-Z]{2}$/.test(country||''))return country==='KR'?'kr':country==='IN'?'in':country==='US'?'us':'global';
    if(lang==='ko'||/^Asia\/Seoul$/.test(timeZone||''))return 'kr';
    if(/^Asia\/(Kolkata|Calcutta)$/.test(timeZone||''))return 'in';
    if(/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana|Kentucky|North_Dakota|Juneau|Sitka|Nome|Adak|Menominee|Metlakatla|Yakutat)|^Pacific\/Honolulu$/.test(timeZone||''))return 'us';
    return 'global';
  }
  function startStep(p){
    const level=LEVELS.find(l=>l[0]===p?.level),base=level?level[2]:3;
    const lift=p?.goal==='olympiad'?1+Math.max(0,Math.min(2,p.oly|0)):p?.goal==='exam'&&(p.region==='in'||p.level==='uni')?1:0;
    return Math.max(1,Math.min(9,base+lift));
  }
  /* the exams that fill the first problems: the goal's own, else the region's school exam */
  function startExams(p){const r=REGIONS[p?.region]||REGIONS.global;return p?.goal==='olympiad'?r.olympiad:r.exam;}

  /* each country's own school physics: the syllabus's sections, each a set of this file's subtopics. Practice builds a
     "my curriculum" set from the school-level tracks (AP 1, 2, C) by these sections, so a learner in Japan or the UK
     practises the units of their own syllabus. A section with no problems yet is left out of the list. Korea has its own past problems (the calculation bank), India JEE and
     the US AP; a country not listed here gets AP. The sections follow each syllabus at the level of whole topics. */
  const CUR_SECTIONS={
    mech:{ko:'운동과 힘',en:'Motion and forces',u:['mechanics/kinematics','mechanics/newton','mechanics/energy','mechanics/momentum','mechanics/statics','mechanics/circular','mechanics/gravitation']},
    rot:{ko:'회전 운동',en:'Rotation',u:['mechanics/rigid_body']},
    fluid:{ko:'유체',en:'Fluids',u:['mechanics/fluids']},
    osc:{ko:'진동과 파동',en:'Oscillations and waves',u:['waves/shm','waves/wave_motion','waves/sound','waves/superposition']},
    opt:{ko:'빛과 광학',en:'Light and optics',u:['optics/refraction','optics/lenses','optics/interference','optics/polarization']},
    therm:{ko:'열과 기체',en:'Heat and gases',u:['thermal/ideal_gas','thermal/kinetic_theory','thermal/first_law','thermal/heat_engines','thermal/heat_transfer']},
    elec:{ko:'전기',en:'Electricity',u:['em/electrostatics','em/capacitors','em/dc_circuits']},
    mag:{ko:'자기장과 전자기 유도',en:'Magnetism and induction',u:['em/magnetic_field','em/lorentz','em/induction','em/ac_circuits','em/em_waves']},
    mod:{ko:'원자 · 양자 · 핵',en:'Atoms, quanta and nuclei',u:['modern/photon','modern/matter_waves','modern/atoms','modern/nuclear']},
    rel:{ko:'특수 상대성 이론',en:'Special relativity',u:['modern/special_relativity']}};
  const CUR_SOURCES=['ap1','ap2','apcm','apce'];
  const CUR_ROWS=[
    ['GB','영국 A-level 물리','A-level Physics (UK)','GCSE · AS · A2 (AQA · OCR · Edexcel)','GCSE, AS and A2 (AQA, OCR, Edexcel)','mech osc opt therm elec mag mod'],
    ['IE','아일랜드 Leaving Certificate 물리','Leaving Certificate Physics (Ireland)','Higher Level','Higher Level','mech osc opt therm elec mag mod'],
    ['JP','일본 고등학교 물리','High-school physics (Japan)','物理基礎 · 物理, 대학입학공통테스트','Butsuri Kiso and Butsuri, the Common Test','mech osc opt therm elec mag mod'],
    ['CN','중국 고등학교 물리','High-school physics (China)','必修 · 选择性必修, 가오카오(高考)','Compulsory and elective modules, the gaokao','mech osc opt therm elec mag mod'],
    ['TW','대만 고등학교 물리','High-school physics (Taiwan)','108 課綱, 學測 · 分科測驗','The 108 curriculum, GSAT and AST','mech osc opt therm elec mag mod'],
    ['HK','홍콩 HKDSE 물리','HKDSE Physics (Hong Kong)','Compulsory part','Compulsory part','mech osc opt therm elec mag mod'],
    ['SG','싱가포르 A-level H2 물리','A-level H2 Physics (Singapore)','GCE A-Level','GCE A-Level','mech osc opt therm elec mag mod'],
    ['DE','독일 아비투어 물리','Abitur physics (Germany)','Oberstufe (Grund- · Leistungskurs)','Upper secondary, basic and advanced course','mech osc opt elec mag mod rel'],
    ['AT','오스트리아 마투라 물리','Matura physics (Austria)','AHS-Oberstufe','Upper secondary (AHS)','mech fluid osc opt therm elec mag mod rel'],
    ['CH','스위스 마투라 물리','Matura physics (Switzerland)','Gymnasium','Gymnasium','mech osc opt therm elec mag mod rel'],
    ['FR','프랑스 바칼로레아 물리화학','Baccalauréat physique-chimie (France)','Première · Terminale 전공','Première and Terminale specialty','mech fluid osc opt therm elec mod'],
    ['ES','스페인 바치예라토 물리','Bachillerato physics (Spain)','1 · 2학년, PAU','Years 1 and 2, the PAU','mech osc opt elec mag mod rel'],
    ['IT','이탈리아 리체오 시엔티피코 물리','Liceo scientifico physics (Italy)','Esame di Stato','The Esame di Stato','mech fluid osc opt therm elec mag mod rel'],
    ['NL','네덜란드 VWO 물리','VWO physics (Netherlands)','Centraal examen','The central exam','mech osc opt therm elec mag mod rel'],
    ['PL','폴란드 마투라 물리','Matura physics (Poland)','Poziom rozszerzony','Extended level','mech rot osc opt therm elec mag mod'],
    ['RU','러시아 통합국가시험(ЕГЭ) 물리','ЕГЭ physics (Russia)','10–11학년','Grades 10–11','mech fluid osc opt therm elec mag mod rel'],
    ['UA','우크라이나 НМТ 물리','НМТ physics (Ukraine)','10–11학년','Grades 10–11','mech fluid osc opt therm elec mag mod'],
    ['KZ','카자흐스탄 ЕНТ 물리','ЕНТ physics (Kazakhstan)','10–11학년','Grades 10–11','mech fluid osc opt therm elec mag mod'],
    ['VN','베트남 고등학교 물리','Vật lí THPT (Vietnam)','10–12학년, 고등학교 졸업시험','Grades 10–12, the graduation exam','mech osc therm elec mag mod'],
    ['ID','인도네시아 고등학교 물리','Fisika SMA (Indonesia)','Kurikulum Merdeka, 10–12학년','Kurikulum Merdeka, grades 10–12','mech rot fluid osc opt therm elec mag mod rel'],
    ['MY','말레이시아 SPM 물리','SPM Fizik (Malaysia)','Tingkatan 4–5','Forms 4 and 5','mech fluid osc opt therm elec mag mod'],
    ['TH','태국 고등학교 물리','High-school physics (Thailand)','ม.4–6, A-Level','Grades 10–12, the A-Level exam','mech rot fluid osc opt therm elec mag mod'],
    ['PH','필리핀 SHS 일반물리','General Physics, Senior High (Philippines)','STEM 계열, 11–12학년','STEM strand, grades 11–12','mech rot fluid osc opt therm elec mag mod'],
    ['TR','튀르키예 YKS 물리','YKS physics (Türkiye)','TYT · AYT','TYT and AYT','mech rot fluid osc opt therm elec mag mod rel'],
    ['IR','이란 콘쿠르 물리','Konkur physics (Iran)','10–12학년','Grades 10–12','mech osc opt therm elec mag mod'],
    ['EG','이집트 사나위야 암마 물리','Thanaweya Amma physics (Egypt)','고등학교 과정','Upper secondary','fluid osc opt therm elec mag mod'],
    ['BR','브라질 고등학교 물리','Física do ensino médio (Brazil)','ENEM','ENEM','mech fluid osc opt therm elec mag mod'],
    ['MX','멕시코 바치예라토 물리','Física de bachillerato (Mexico)','고등학교 과정','Upper secondary','mech fluid osc opt therm elec mag'],
    ['AU','호주 고등학교 물리','Senior secondary physics (Australia)','HSC · VCE · QCE 등','HSC, VCE, QCE and others','mech osc opt therm elec mag mod rel'],
    ['NZ','뉴질랜드 NCEA 물리','NCEA Physics (New Zealand)','Level 2 · 3','Levels 2 and 3','mech rot osc opt elec mag mod'],
    ['CA','캐나다 고등학교 물리','High-school physics (Canada)','11–12학년 (주별 교육과정)','Grades 11–12, by province','mech osc opt elec mag mod'],
    ['PK','파키스탄 FSc 물리','FSc physics (Pakistan)','Intermediate (11–12학년)','Intermediate, grades 11–12','mech rot fluid osc opt therm elec mag mod rel'],
    ['BD','방글라데시 HSC 물리','HSC physics (Bangladesh)','11–12학년','Grades 11–12','mech rot fluid osc opt therm elec mag mod rel'],
    ['NG','나이지리아 WASSCE 물리','WASSCE Physics (Nigeria)','SS1–SS3','SS1 to SS3','mech fluid osc opt therm elec mag mod'],
    ['GH','가나 WASSCE 물리','WASSCE Physics (Ghana)','SHS 1–3','SHS 1 to 3','mech fluid osc opt therm elec mag mod'],
    ['KE','케냐 KCSE 물리','KCSE Physics (Kenya)','Form 1–4','Forms 1 to 4','mech fluid osc opt therm elec mag mod'],
    ['ZA','남아공 NSC 물리과학','NSC Physical Sciences (South Africa)','10–12학년','Grades 10–12','mech osc opt elec mag mod']];
  const CURRICULA=Object.freeze(Object.fromEntries(CUR_ROWS.map(([c,ko,en,subKo,subEn,secs])=>[c,Object.freeze({code:c,name:{ko,en},sub:{ko:subKo,en:subEn},
    sections:secs.split(' ').map(k=>({key:k,name:{ko:CUR_SECTIONS[k].ko,en:CUR_SECTIONS[k].en},units:CUR_SECTIONS[k].u}))})])));
  const curriculumOf=country=>CURRICULA[String(country||'').toUpperCase()]||null;
  /* the rating areas: how ratings and the rated problem list are grouped. Units keep their keys (accounts store them);
     oscillations and mechanical waves count as mechanics, wave optics is already under optics, fluids, relativity and
     solids leave their old areas, the rest of modern physics is quantum. The olympiad archive's problems are placed
     from their field and tags (paperArea). */
  const RATING_AREAS=[
    {key:'mechanics',name:{ko:'역학',en:'Mechanics'}},{key:'em',name:{ko:'전자기',en:'Electromagnetism'}},
    {key:'thermal',name:{ko:'열 · 통계',en:'Thermal and statistical'}},{key:'optics',name:{ko:'광학',en:'Optics'}},
    {key:'fluids',name:{ko:'유체역학',en:'Fluid mechanics'}},{key:'quantum',name:{ko:'양자역학',en:'Quantum mechanics'}},
    {key:'relativity',name:{ko:'상대론',en:'Relativity'}},{key:'solid',name:{ko:'고체물리',en:'Solid-state physics'}},{key:'nuclear',name:{ko:'핵물리',en:'Nuclear physics'}},{key:'particle',name:{ko:'입자물리',en:'Particle physics'}},
    {key:'astro',name:{ko:'천체',en:'Astrophysics'}},{key:'experiment',name:{ko:'실험',en:'Experiment'}}];
  const RATING_UNIT={'mechanics/fluids':'fluids','modern/special_relativity':'relativity','modern/general_relativity':'relativity','modern/solids':'solid','modern/nuclear':'nuclear'};
  const RATING_FROM={mechanics:'mechanics',waves:'mechanics',em:'em',thermal:'thermal',optics:'optics',modern:'quantum',experiment:'experiment'};
  const RATING_KEYS=new Set(RATING_AREAS.map(a=>a.key));
  function ratingAreaOf(unit){
    const u=String(unit||''),a=u.split('/')[0];
    if(RATING_UNIT[u])return RATING_UNIT[u];
    if(u.endsWith('/*')&&RATING_KEYS.has(a))return a;
    return RATING_FROM[a]||null;
  }
  const ratingAreaName=(key,lang)=>{const a=RATING_AREAS.find(x=>x.key===key);return a?(lang==='en'?a.name.en:a.name.ko):key;};
  function paperArea(field,tags){
    const t=(Array.isArray(tags)?tags:[]).join(' | ').toLowerCase();
    if(field==='astro')return 'astro';
    if((field==='modern'||field==='mechanics')&&/relativ|lorentz transform|four-vector|spacetime/.test(t))return 'relativity';
    /* a modern-physics problem about frames, light clocks or simultaneity is relativity, not quantum */
    if(field==='modern'&&/reference frame|inertial frame|accelerat\w* frame|time dilation|length contraction|simultaneity|twin paradox|light clock|equivalence principle|gravitational (?:red|blue)shift|proper time|lorentz factor|lorentz contraction|invariant mass|rest energy|mass-energy|e ?= ?mc|michelson-morley|light cone|world ?line|rapidity|velocity addition/.test(t))return 'relativity';
    if(field==='modern'&&/particle physics|elementary particle|quark|neutrino|lepton|hadron|meson|baryon|muon|pion|kaon|positron|antiparticle|antimatter|standard model|higgs|boson|collider|pair production|annihilation|cherenkov|cosmic ray/.test(t))return 'particle';
    if(field==='modern'&&/nucle|radioactiv|half-life|isotope|fission|fusion|alpha decay|beta decay|gamma ray|neutron|binding energy|mass defect/.test(t))return 'nuclear';
    if(field==='modern')return /solid|semiconductor|crystal|band gap|band structure|lattice|superconduct|phonon|transistor|diode/.test(t)?'solid':'quantum';
    if(field==='waves')return /optic|light|interferen|diffraction|thin film|polariz|polaris|lens|slit|laser|refraction/.test(t)?'optics':'mechanics';
    if(field==='mechanics'&&/fluid|buoyan|hydrostat|surface tension|viscos|bernoulli|archimedes/.test(t))return 'fluids';
    return RATING_KEYS.has(field)?field:'mechanics';
  }
  return{VERSION:'learn-path-v1',CURRICULA,CUR_SOURCES,curriculumOf,STAGES,AREAS,SUBTOPICS,stageOf,classifyLabel,classifyLeagueTopic,stepFromCsat,stepFromStars,stepFromRating,bankSubjectOf,REGIONS,trackAllowed,LEVELS,GOALS,guessRegion,startStep,startExams,RATING_AREAS,ratingAreaOf,ratingAreaName,paperArea};
});
