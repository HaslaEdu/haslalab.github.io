/* Sky engine accuracy and question logic (sky/). Reference values: Meeus, Astronomical Algorithms (2nd ed.) worked
   examples, and geocentric positions computed with Astronomy Engine 2.1.19 (VSOP87/ELP based; aberration off,
   light time on, J2000 equator) — so the comparisons measure this engine's simplified formulas. */
const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path');
const E=require('../sky/sky-engine.js'),C=require('../sky/sky-catalog.js'),X=require('../sky/sky-exam.js');
const data=f=>require(path.join('..','sky','data',f));
const cat=C.load({stars:data('stars.json'),dso:data('dso.json'),constellations:data('constellations.json')});
const seed=require('../sky/items/seed.json');
const hms=(h,m,s)=>(h+m/60+s/3600)*15,dms=(d,m,s,neg)=>(neg?-1:1)*(d+m/60+s/3600);
const arcmin=d=>d*60;

/* [utc, body, ra°, dec°] geocentric J2000 (Astronomy Engine) */
const PLANETS=[["1850-03-01T00:00:00Z","sun",343.5787,-6.9922],
  ["1850-03-01T00:00:00Z","mercury",317.7497,-15.9372],
  ["1850-03-01T00:00:00Z","venus",343.648,-8.5081],
  ["1850-03-01T00:00:00Z","mars",86.3423,26.0896],
  ["1850-03-01T00:00:00Z","jupiter",172.5857,4.8281],
  ["1850-03-01T00:00:00Z","saturn",9.2895,1.5825],
  ["1850-03-01T00:00:00Z","uranus",24.1774,9.4902],
  ["1850-03-01T00:00:00Z","neptune",338.8152,-9.6776],
  ["1925-11-20T06:00:00Z","sun",236.2114,-19.8238],
  ["1925-11-20T06:00:00Z","mercury",259.1401,-25.6488],
  ["1925-11-20T06:00:00Z","venus",287.1914,-25.6165],
  ["1925-11-20T06:00:00Z","mars",213.3836,-12.8168],
  ["1925-11-20T06:00:00Z","jupiter",292.8649,-22.1789],
  ["1925-11-20T06:00:00Z","saturn",227.421,-15.5655],
  ["1925-11-20T06:00:00Z","uranus",353.5532,-3.6303],
  ["1925-11-20T06:00:00Z","neptune",148.2057,13.2649],
  ["1992-12-20T00:00:00Z","sun",268.3173,-23.4302],
  ["1992-12-20T00:00:00Z","mercury",248.6036,-20.9066],
  ["1992-12-20T00:00:00Z","venus",316.2709,-18.8595],
  ["1992-12-20T00:00:00Z","mars",117.2436,24.5773],
  ["1992-12-20T00:00:00Z","jupiter",191.8776,-3.7358],
  ["1992-12-20T00:00:00Z","saturn",318.022,-17.2332],
  ["1992-12-20T00:00:00Z","uranus",288.5576,-22.7611],
  ["1992-12-20T00:00:00Z","neptune",289.4162,-21.5572],
  ["2000-01-01T12:00:00Z","sun",281.2889,-23.0345],
  ["2000-01-01T12:00:00Z","mercury",272.0846,-24.4213],
  ["2000-01-01T12:00:00Z","venus",239.8991,-18.4526],
  ["2000-01-01T12:00:00Z","mars",330.5263,-13.1808],
  ["2000-01-01T12:00:00Z","jupiter",23.8708,8.5979],
  ["2000-01-01T12:00:00Z","saturn",38.7667,12.6164],
  ["2000-01-01T12:00:00Z","uranus",317.4813,-17.021],
  ["2000-01-01T12:00:00Z","neptune",305.4447,-19.2098],
  ["2024-04-08T18:00:00Z","sun",17.5808,7.4603],
  ["2024-04-08T18:00:00Z","mercury",21.5973,12.1204],
  ["2024-04-08T18:00:00Z","venus",4.351,0.254],
  ["2024-04-08T18:00:00Z","mars",344.538,-7.9396],
  ["2024-04-08T18:00:00Z","jupiter",46.4823,16.6162],
  ["2024-04-08T18:00:00Z","saturn",346.0256,-7.804],
  ["2024-04-08T18:00:00Z","uranus",48.4785,17.7013],
  ["2024-04-08T18:00:00Z","neptune",358.5219,-1.9698],
  ["2045-08-12T03:00:00Z","sun",141.6246,15.0609],
  ["2045-08-12T03:00:00Z","mercury",122.6716,18.1358],
  ["2045-08-12T03:00:00Z","venus",176.8553,2.2298],
  ["2045-08-12T03:00:00Z","mars",114.1326,22.4644],
  ["2045-08-12T03:00:00Z","jupiter",341.0847,-9.4214],
  ["2045-08-12T03:00:00Z","saturn",242.8925,-19.3039],
  ["2045-08-12T03:00:00Z","uranus",148.6153,13.4657],
  ["2045-08-12T03:00:00Z","neptune",44.5159,15.0599],
  ["1850-03-01T00:00:00Z","moon",195.4546,-2.2653],
  ["1925-11-20T06:00:00Z","moon",292.6187,-21.1663],
  ["1992-12-20T00:00:00Z","moon",215.9894,-18.0382],
  ["2000-01-01T12:00:00Z","moon",222.4559,-10.9029],
  ["2024-04-08T18:00:00Z","moon",17.2626,7.6859],
  ["2045-08-12T03:00:00Z","moon",133.2634,18.6284]];
const SIDEREAL=[["1850-03-01T00:00:00Z",10.562862],["1925-11-20T06:00:00Z",9.91574],["1992-12-20T00:00:00Z",5.921976],["2000-01-01T12:00:00Z",18.697136],["2024-04-08T18:00:00Z",7.165597],["2045-08-12T03:00:00Z",0.398609]];
const HORIZON=[["seoul",37.5665,126.978,"2025-01-15T12:00:00Z","moon",21.839,81.833],
  ["seoul",37.5665,126.978,"2025-01-15T12:00:00Z","jupiter",72.547,153.248],
  ["seoul",37.5665,126.978,"2025-01-15T12:00:00Z","sun",-39.714,272.895],
  ["seoul",37.5665,126.978,"2026-07-01T02:30:00Z","moon",-61.918,287.588],
  ["seoul",37.5665,126.978,"2026-07-01T02:30:00Z","jupiter",52.388,105.85],
  ["seoul",37.5665,126.978,"2026-07-01T02:30:00Z","sun",69.786,130.98],
  ["santiago",-33.45,-70.67,"2025-01-15T12:00:00Z","moon",-8.738,288.647],
  ["santiago",-33.45,-70.67,"2025-01-15T12:00:00Z","jupiter",-64.22,249.51],
  ["santiago",-33.45,-70.67,"2025-01-15T12:00:00Z","sun",25.143,99.49],
  ["santiago",-33.45,-70.67,"2026-07-01T02:30:00Z","moon",47.198,91.341],
  ["santiago",-33.45,-70.67,"2026-07-01T02:30:00Z","jupiter",-38.677,270.561],
  ["santiago",-33.45,-70.67,"2026-07-01T02:30:00Z","sun",-58.392,259.871]];

test('sidereal time: IAU 1982 GMST matches Meeus examples 12.a/12.b and apparent time matches the reference',()=>{
  assert.ok(Math.abs(E.gmst(2451545.0)-280.46061837)<1e-9);
  const a=E.gmst(E.jdFromMs(Date.parse('1987-04-10T00:00:00Z')));
  assert.ok(Math.abs(a-hms(13,10,46.3668))*240<0.001,'Meeus 12.a within 1 ms');
  const b=E.gmst(E.jdFromMs(Date.parse('1987-04-10T19:21:00Z')));
  assert.ok(Math.abs(b-hms(8,34,57.0896))*240<0.001,'Meeus 12.b mean');
  const g=E.gast(E.jdFromMs(Date.parse('1987-04-10T19:21:00Z')));
  assert.ok(Math.abs(g-hms(8,34,56.853))*240<0.05,'Meeus 12.b apparent within 0.05 s');
  for(const [utc,hours] of SIDEREAL){
    const s=E.gast(E.jdFromMs(Date.parse(utc)))/15;
    assert.ok(Math.abs(s-hours)*3600<0.1,`${utc}: GAST off by ${((s-hours)*3600).toFixed(3)} s`);
  }
  /* local sidereal time adds east longitude */
  const jd=E.jdFromMs(Date.parse('2025-01-15T12:00:00Z'));
  assert.ok(Math.abs(E.norm180(E.lst(jd,126.978)-E.gast(jd)-126.978))<1e-9);
});

test('alt/az conversion reproduces Meeus example 13.b (Venus from Washington)',()=>{
  const lst=hms(8,34,56.853)-dms(77,3,56);
  const h=E.equatorialToHorizontal(hms(23,9,16.641),dms(6,43,11.61,true),dms(38,55,17),lst);
  assert.ok(Math.abs(h.alt-15.1249)<0.0005,'altitude '+h.alt);
  assert.ok(Math.abs(h.az-(68.0337+180))<0.0005,'azimuth (Meeus counts from the south) '+h.az);
  /* the pole is at altitude = latitude, due north; the zenith has dec = latitude on the meridian */
  for(const lat of [37.5,-30.2,0.5]){
    const o=E.observer({lat,lon:20,utc:'2026-03-01T00:00:00Z'});
    const pole=E.radec(E.mul(o.P,[0,0,1]));/* the true pole of date, in J2000 */
    const p=E.horOf(o.hor(E.mulT(o.P,[0,0,1])));
    assert.ok(Math.abs(p.alt-lat)<1e-6,'pole altitude');
    if(lat>1)assert.ok(Math.abs(E.norm180(p.az))<1e-4,'pole due north');
    void pole;
    const z=o.radecOf(90,0),back=o.altaz(z.ra,z.dec);assert.ok(back.alt>89.9999);
  }
});

test('precession (IAU 1976) reproduces Meeus example 21.b (theta Persei to 2028 Nov 13.19)',()=>{
  const p=E.radec(E.mul(E.precessionMatrix(2451545.0,2462088.69),E.vec(41.054063,49.227750)));
  assert.ok(Math.abs(p.ra-41.547214)<2e-5&&Math.abs(p.dec-49.348483)<2e-5,JSON.stringify(p));
});

test('the Moon matches Meeus example 47.a and the reference to well under an arcminute',()=>{
  const m=E.moonEcliptic((2448724.5-E.J2000)/36525);
  assert.ok(Math.abs(m.lon-133.162655)<0.001,'longitude '+m.lon);
  assert.ok(Math.abs(m.lat+3.229126)<0.002,'latitude '+m.lat);
  assert.ok(Math.abs(m.distKm-368409.7)<5,'distance '+m.distKm);
});

test('Sun, Moon and planets stay within their stated error against the reference (1850–2045)',()=>{
  const limit={sun:1,moon:1,mercury:2,venus:2,mars:2,jupiter:10,saturn:10,uranus:2,neptune:2};/* arcminutes */
  const worst={};
  for(const [utc,body,ra,dec] of PLANETS){
    const p=E.bodyJ2000(body,E.jdFromMs(Date.parse(utc)));
    const err=arcmin(E.separation(ra,dec,p.ra,p.dec));worst[body]=Math.max(worst[body]||0,err);
    assert.ok(err<=limit[body],`${body} ${utc}: ${err.toFixed(2)}′ (limit ${limit[body]}′)`);
  }
  assert.equal(Object.keys(worst).length,9);
});

test('topocentric alt/az of the Moon, Jupiter and the Sun over Seoul and Santiago match the reference',()=>{
  for(const [site,lat,lon,utc,body,alt,az] of HORIZON){
    const h=E.observer({lat,lon,utc}).body(body);
    const err=arcmin(E.separationHor(alt,az,h.alt,h.az));
    assert.ok(err<=(body==='jupiter'?6:1.5),`${site} ${utc} ${body}: ${err.toFixed(2)}′`);
  }
});

test('angular separation: Meeus example 17.a, tiny and antipodal angles',()=>{
  assert.ok(Math.abs(E.separation(213.9154,19.1825,201.2983,-11.1614)-32.7930)<0.0002);
  assert.ok(Math.abs(E.separation(10,20,10+1e-6/Math.cos(20*E.D2R),20)-1e-6)<1e-9);
  assert.ok(Math.abs(E.separation(0,10,180,-10)-180)<1e-9);
  assert.ok(Math.abs(E.separationHor(10,350,10,10)-E.separation(350,10,10,10))<1e-9);
});

test('stereographic camera: projection round-trips and the dome puts the horizon on the rim, north up and east left',()=>{
  const r=X.rng('proj');
  for(const view of [{alt:90,az:180,fov:190},{alt:35,az:120,fov:60},{alt:-10,az:300,fov:8},{alt:80,az:0,fov:120}]){
    const cam=E.camera(view,{w:390,h:700});
    for(let i=0;i<200;i++){
      const x=r()*390,y=r()*700,v=cam.unproject(x,y),p=cam.project(v);
      assert.ok(Math.hypot(p.x-x,p.y-y)<1e-6,'screen → sky → screen');
      const h=E.horVec((r()-0.5)*180,r()*360),q=cam.project(h);
      if(!q||E.sepVec(h,cam.f)>170)continue;
      assert.ok(E.sepVec(cam.unproject(q.x,q.y),h)<1e-7,'sky → screen → sky');
    }
    assert.ok(Math.abs(cam.degPerPxAt(cam.cx,cam.cy)-cam.degPerPx)<1e-12);
  }
  const dome=E.camera({alt:90,az:180,fov:180},{w:400,h:400});
  for(const az of [0,90,180,270]){const p=dome.project(E.horVec(0,az));assert.ok(Math.abs(Math.hypot(p.x-200,p.y-200)-200)<1e-9);}
  assert.ok(dome.project(E.horVec(0,0)).y<1e-9,'north at the top');
  assert.ok(dome.project(E.horVec(0,90)).x<1e-9,'east on the left');
  const south=E.camera({alt:20,az:180,fov:90},{w:400,h:400});
  assert.ok(south.project(E.horVec(20,200)).x>200,'a local view: azimuth grows to the right');
  assert.ok(south.project(E.horVec(40,180)).y<200,'and altitude upward');
});

test('catalogue data: bright stars, every figure star, Messier objects and boundaries are present',()=>{
  assert.ok(cat.n>8500&&cat.n<10000,'stars '+cat.n);
  const sirius=C.resolve(cat,{kind:'star',id:'HIP32349'});assert.ok(sirius&&sirius.mag<-1.4);
  assert.equal(C.label(cat,{kind:'star',id:'HIP32349'},'ko'),'시리우스');
  assert.equal(C.label(cat,{kind:'star',id:'HIP32349'},'en'),'Sirius');
  assert.equal(cat.figures.length,88);
  for(const f of cat.figures){assert.ok(C.CON_KO[f.abbr],f.abbr);for(const l of f.lines)for(const h of l)assert.ok(cat.byHip.has(h),f.abbr+' HIP'+h);}
  const messier=cat.dso.filter(d=>/^M\d/.test(d.id));assert.ok(messier.length>=109);
  assert.ok(cat.dsoById.get('M42')&&cat.dsoById.get('NGC 5139'));
  assert.ok(cat.edges.length>700);
  /* α Cen B (Toliman) sits beside α Cen A and is never offered as a distractor */
  const tol=cat.named.find(i=>cat.name[i]==='Toliman');assert.equal(cat.companion[tol],1);
  /* B−V colours: blue hot stars bluer than red giants */
  assert.ok(E.bvColor(-0.2)[2]>E.bvColor(1.6)[2]&&E.bvColor(1.6)[0]>=E.bvColor(-0.2)[0]);
});

test('find grading uses the angular separation between the tap and the target, with a touch-size floor',()=>{
  const it=X.normalize(seed.items.find(i=>i.type==='find'&&i.target.kind==='star'));
  const o=X.observerOf(it),p=C.place(cat,o,it.target);
  let g=X.gradeFind(it,cat,p.enu,{obs:o,degPerPx:0.01});
  assert.ok(g.correct&&g.sepDeg<1e-9);
  const off=d=>E.horVec(p.alt+d,p.az);
  g=X.gradeFind(it,cat,off(1.2),{obs:o,degPerPx:0.01});assert.ok(g.correct&&Math.abs(g.sepDeg-1.2)<1e-6&&g.toleranceDeg===1.5);
  g=X.gradeFind(it,cat,off(2),{obs:o,degPerPx:0.01});assert.ok(!g.correct);
  /* zoomed out on a phone (0.5°/px) a finger's 8 px count, but never more than three times the item's tolerance */
  assert.equal(X.effectiveTolerance(1.5,0.25),2);
  assert.equal(X.effectiveTolerance(1.5,0.5),4);
  assert.equal(X.effectiveTolerance(1.5,2),4.5);
  assert.equal(X.effectiveTolerance(1.5,0.01),1.5);
  g=X.gradeFind(it,cat,off(3.5),{obs:o,degPerPx:0.5});assert.ok(g.correct,'within the zoomed-out allowance');
  /* the tap is reported back in RA/Dec as well */
  assert.ok(Math.abs(E.separation(g.tap.ra,g.tap.dec,...Object.values(E.starRadec(p.ra,p.dec,p.pmra,p.pmdec,o.yearsSinceJ2000)).slice(0,2)))<3.6);
  /* a find question never shows names, figures or grids while it is open */
  const n=X.normalize({...it,show:{names:true,lines:true,grid:'eq',horizon:true}});
  assert.equal(n.show.names,false);assert.equal(n.show.lines,false);assert.equal(n.show.grid,false);assert.equal(n.show.horizon,true);
  assert.ok(X.gradeName({target:{kind:'planet',id:'mars'}},{kind:'planet',id:'mars'}).correct);
  assert.ok(!X.gradeName({target:{kind:'planet',id:'mars'}},{kind:'planet',id:'venus'}).correct);
  assert.ok(!X.gradeName({target:{kind:'planet',id:'mars'}},null).correct);
});

test('seed items are valid, original, above the horizon at night, and cover both hemispheres and both types',()=>{
  const items=seed.items;assert.ok(items.length>=30,'items '+items.length);
  assert.equal(new Set(items.map(i=>i.id)).size,items.length,'unique ids');
  for(const it of items){
    assert.deepEqual(X.validate(it,cat),[],it.id);
    const o=X.observerOf(it),p=C.place(cat,o,it.target);
    assert.ok(p.alt>10,`${it.id}: target altitude ${p.alt.toFixed(1)}°`);
    assert.ok(o.body('sun').alt<-6,it.id+': after dusk');
    /* the target is on screen in the item's opening view (a 390×700 phone stage) */
    const v=X.viewOf(it,o),q=E.camera(v,{w:390,h:700}).project(p.enu);
    assert.ok(q&&q.x>0&&q.x<390&&q.y>0&&q.y<700,it.id+' on screen');
    if(it.type==='name'){
      const labels=it.choices.map(c=>C.label(cat,c,'ko'));
      assert.ok(it.choices.length>=4&&it.choices.length<=6&&new Set(labels).size===labels.length,it.id+' choices');
    }
  }
  assert.ok(items.some(i=>i.observer.lat<0)&&items.some(i=>i.observer.lat>0));
  assert.ok(items.some(i=>i.type==='name')&&items.some(i=>i.type==='find'));
  for(const k of ['star','planet','dso'])assert.ok(items.some(i=>i.target.kind===k),k);
});

test('name choices: the answer plus distinct, plausible distractors, the same for the same seed',()=>{
  const it={id:'t',type:'name',observer:{lat:37.5665,lon:126.978,utc:'2025-01-15T12:00:00Z'},target:{kind:'star',id:'HIP27989'}};
  const a=X.makeChoices(cat,it,{count:5}),b=X.makeChoices(cat,it,{count:5});
  assert.deepEqual(a,b);assert.equal(a.length,5);
  assert.equal(a.filter(c=>X.sameTarget(c,it.target)).length,1);
  const o=X.observerOf(it);
  for(const c of a)assert.ok(C.place(cat,o,c).alt>-5,'distractors are up in the same sky');
  const pl=X.makeChoices(cat,{...it,target:{kind:'planet',id:'mars'}},{count:4});assert.ok(pl.every(c=>c.kind==='planet'));
  assert.deepEqual(X.validate({...it,choices:[{kind:'planet',id:'mars'},{kind:'planet',id:'venus'}]},cat),['choices must include the target']);
});

test('the "find tonight" generator makes valid, visible items and is repeatable for a seed',()=>{
  const args={lat:37.5665,lon:126.978,utc:'2026-02-10T12:30:00Z',count:8,seed:'fixed'};
  const a=X.generateTonight(cat,args),b=X.generateTonight(cat,args);
  assert.deepEqual(a,b);assert.equal(a.length,8);
  for(const it of a){assert.deepEqual(X.validate(it,cat),[],it.id);assert.ok(C.place(cat,X.observerOf(it),it.target).alt>=20);}
  /* daytime: nothing qualifies except perhaps a bright planet */
  const day=X.generateTonight(cat,{...args,utc:'2026-02-10T03:00:00Z'});
  for(const it of day)assert.equal(it.target.kind,'planet');
  assert.ok(X.validate({id:'x',type:'find',observer:{lat:0,lon:0,utc:'1700-01-01T00:00:00Z'},target:{kind:'star',id:'HIP1'}},cat).includes('observer.utc outside 1800–2050'));
});

test('Korean particles follow the final syllable: 별 베텔게우스를, 화성을, M31을, M42를, 북극성(폴라리스)을',()=>{
  const cases=[['베텔게우스','를','가','는','로'],['화성','을','이','은','으로'],['달','을','이','은','로'],['북극성(폴라리스)','을','이','은','으로'],
    ['M42','를','가','는','로'],['M31','을','이','은','로'],['M10','을','이','은','으로'],['NGC 7000','을','이','은','으로'],['HIP 1234','를','가','는','로'],
    ['α Ori','를','가','는','로'],['ε Eri','를','가','는','로'],['안드로메다 은하','를','가','는','로'],['오리온 대성운','을','이','은','으로'],['M','을','이','은','으로'],
    ['Vega','를','가','는','로'],['Orion','을','이','은','으로']];
  for(const [w,a,b,c,d] of cases){
    assert.equal(C.josa(w,'을/를'),a,w);assert.equal(C.josa(w,'이/가'),b,w);assert.equal(C.josa(w,'은/는'),c,w);assert.equal(C.josa(w,'으로/로'),d,w);
  }
  assert.equal(C.josa('<b>시리우스</b>','을/를'),'를');
});

test('snapping prefers well-known objects inside the radius and falls back to a designated star',()=>{
  const obs=E.observer({lat:37.5665,lon:126.978,utc:Date.parse('2026-01-15T12:00:00Z')});
  const pool=C.snapPool(cat);
  assert.ok(pool.length>8000,'every catalogue star can be picked');
  const bet=C.place(cat,obs,{kind:'star',id:'HIP27989'});
  /* the unnamed star nearest Betelgeuse */
  let near=null;
  for(const c of pool){if(c.kind!=='star'||c.id==='HIP27989'||C.tier(cat,c)<2)continue;const p=C.place(cat,obs,c),d=E.sepVec(p.enu,bet.enu);if(d>0.3&&(!near||d<near.d))near={c,d,p};}
  assert.ok(near&&near.d<5);
  /* a wide snap radius with the tap right on that faint star still picks Betelgeuse */
  const wide=C.nearest(cat,obs,near.p.enu,{maxDeg:near.d+0.5,pool});
  assert.equal(wide.target.id,'HIP27989');assert.equal(wide.tier,0);
  /* zoomed in (small radius), the faint star is chosen and shows its designation */
  const tight=C.nearest(cat,obs,near.p.enu,{maxDeg:Math.min(0.2,near.d/2),pool});
  assert.equal(tight.target.id,near.c.id);assert.equal(tight.tier,2);
  assert.match(C.designation(cat,tight.target),/^([α-ω]|\d+ |HIP )/);
  assert.equal(C.designation(cat,{kind:'star',id:'HIP27989'}),'α Ori');
  assert.equal(C.designation(cat,{kind:'planet',id:'mars'}),'');
  /* tiers */
  assert.equal(C.tier(cat,{kind:'planet',id:'moon'}),0);
  assert.equal(C.tier(cat,{kind:'dso',id:'M42'}),0);
  assert.equal(C.tier(cat,{kind:'star',id:'HIP32349'}),0);   /* Sirius */
});

test('label layout: priority order, no overlaps, a budget, and the answer named once',()=>{
  const vm=require('node:vm'),fs=require('node:fs');
  const ctx={self:{HL_SKY:{engine:E,catalog:C}}};vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','sky','sky-view.js'),'utf8'),ctx);
  const {layoutLabels}=ctx.self.HL_SKY.view,measure=t=>t.length*7;
  const items=[
    {text:'Messier 42',x:100,y:100,r:3,px:11,prio:4,rank:4,key:'dso:M42'},
    {text:'Betelgeuse',x:100,y:100,r:3,px:11,prio:2,rank:0.5,key:'star:HIP27989'},
    {text:'Betelgeuse',x:100,y:100,r:12,px:13,prio:0,rank:0,key:'star:HIP27989',force:true,marker:true},
    {text:'Mars',x:104,y:100,r:6,px:12,prio:1,rank:0,key:'planet:mars'},
    {text:'Orion',x:300,y:300,px:11,prio:3,rank:0,center:true},
    {text:'Rigel',x:300,y:301,r:3,px:11,prio:2,rank:0.1,key:'star:HIP24436'}];
  const out=[...layoutLabels(items,{w:400,h:400,measure})];  /* copy out of the vm realm for deepEqual */
  assert.equal(out.filter(o=>o.text==='Betelgeuse').length,1,'the answer is drawn once');
  assert.ok(out.find(o=>o.text==='Betelgeuse').marker);
  assert.deepEqual(out.map(o=>o.prio),[...out.map(o=>o.prio)].sort((a,b)=>a-b));
  for(let i=0;i<out.length;i++)for(let j=i+1;j<out.length;j++){const a=out[i].box,b=out[j].box;
    assert.ok(!(a.x0<b.x1&&a.x1>b.x0&&a.y0<b.y1&&a.y1>b.y0),`${out[i].text} overlaps ${out[j].text}`);}
  const few=[...layoutLabels(items,{w:400,h:400,measure,budget:1})];
  assert.deepEqual(few.map(o=>o.text),['Betelgeuse','Mars'],'forced marker plus the single most important label');
});
