/* HaslaLab sky engine: time, frames, Sun/Moon/planet positions and the stereographic camera.
   Pure maths, no DOM: loads in the browser as window.HL_SKY.engine and in Node with require().

   Frames
     J2000      catalogue frame (HYG, OpenNGC and the planets below all give J2000 positions)
     of date    mean equator and equinox of date (IAU 1976 precession)
     ENU        observer's horizon: x east, y north, z up; azimuth from north through east
   Accuracy (1800–2050): planets from JPL's approximate Keplerian elements (Standish, "Approximate Positions of the
   Planets", table 1) with light time; the Moon from the main periodic terms of the ELP-2000/82 series as given in
   Meeus, Astronomical Algorithms ch. 47; GMST from IAU 1982 with a two-term nutation for apparent sidereal time.
   No aberration (≤20″) and no nutation of positions (≤17″): the tests hold every body within a few arcminutes. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else{root.HL_SKY=root.HL_SKY||{};root.HL_SKY.engine=api;}
})(typeof self!=='undefined'?self:this,function(){
'use strict';
const D2R=Math.PI/180,R2D=180/Math.PI,AS2R=D2R/3600;
const J2000=2451545.0,AU_KM=149597870.7,C_AU_PER_DAY=173.1446327,EARTH_KM=6378.14;
const norm360=a=>((a%360)+360)%360;
const norm180=a=>{a=norm360(a);return a>180?a-360:a;};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* ---------- time ---------- */
const jdFromMs=ms=>ms/86400000+2440587.5;
const msFromJd=jd=>(jd-2440587.5)*86400000;
/* ΔT = TT − UT in seconds: smoothed values from the historical record (Morrison & Stephenson; IERS) interpolated
   linearly; after 2025 a slow extrapolation. Errors of a few seconds move the Moon by ~1″, so this is ample. */
const DT_TABLE=[[1800,13.7],[1820,11.9],[1840,5.7],[1860,7.9],[1880,-5.4],[1900,-2.7],[1920,21.2],[1940,24.3],[1960,33.2],[1980,50.5],[2000,63.8],[2010,66.1],[2020,69.4],[2025,69.2],[2050,80]];
function deltaT(jd){
  const y=2000+(jd-J2000)/365.25;
  if(y<=DT_TABLE[0][0])return DT_TABLE[0][1];
  for(let i=1;i<DT_TABLE.length;i++){const [y1,v1]=DT_TABLE[i];if(y<=y1){const [y0,v0]=DT_TABLE[i-1];return v0+(v1-v0)*(y-y0)/(y1-y0);}}
  return DT_TABLE[DT_TABLE.length-1][1];
}
const ttFromUt=jd=>jd+deltaT(jd)/86400;
const centuries=jdTT=>(jdTT-J2000)/36525;

/* mean obliquity of the ecliptic (IAU 1980), degrees */
const meanObliquity=T=>23.43929111-(46.8150*T+0.00059*T*T-0.001813*T*T*T)/3600;
/* nutation in longitude and obliquity, degrees (the four largest terms, ~0.5″) */
function nutation(T){
  const om=(125.04452-1934.136261*T)*D2R,L=(280.4665+36000.7698*T)*D2R,Lm=(218.3165+481267.8813*T)*D2R;
  return{dpsi:(-17.20*Math.sin(om)-1.32*Math.sin(2*L)-0.23*Math.sin(2*Lm)+0.21*Math.sin(2*om))/3600,
    deps:(9.20*Math.cos(om)+0.57*Math.cos(2*L)+0.10*Math.cos(2*Lm)-0.09*Math.cos(2*om))/3600};
}
/* Greenwich mean sidereal time (IAU 1982), degrees, from a UT1 Julian date */
function gmst(jdUT){
  const d=jdUT-J2000,T=d/36525;
  return norm360(280.46061837+360.98564736629*d+0.000387933*T*T-T*T*T/38710000);
}
/* apparent sidereal time: GMST plus the equation of the equinoxes */
function gast(jdUT){
  const T=centuries(ttFromUt(jdUT)),n=nutation(T);
  return norm360(gmst(jdUT)+n.dpsi*Math.cos((meanObliquity(T)+n.deps)*D2R));
}
const lst=(jdUT,lonDeg)=>norm360(gast(jdUT)+lonDeg);

/* ---------- vectors and matrices ---------- */
function vec(raDeg,decDeg){const a=raDeg*D2R,d=decDeg*D2R,c=Math.cos(d);return[c*Math.cos(a),c*Math.sin(a),Math.sin(d)];}
function radec(v){const r=Math.hypot(v[0],v[1],v[2])||1;return{ra:norm360(Math.atan2(v[1],v[0])*R2D),dec:Math.asin(clamp(v[2]/r,-1,1))*R2D};}
const mul=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];
const mulT=(m,v)=>[m[0]*v[0]+m[3]*v[1]+m[6]*v[2],m[1]*v[0]+m[4]*v[1]+m[7]*v[2],m[2]*v[0]+m[5]*v[1]+m[8]*v[2]];
const mmul=(a,b)=>{const r=new Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++)r[i*3+j]=a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j];return r;};
const transpose=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=v=>{const r=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/r,v[1]/r,v[2]/r];};
/* the angle between two directions, degrees; stable for tiny and near-180° angles */
function sepVec(a,b){a=unit(a);b=unit(b);const c=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];return Math.atan2(Math.hypot(c[0],c[1],c[2]),dot(a,b))*R2D;}
const separation=(ra1,dec1,ra2,dec2)=>sepVec(vec(ra1,dec1),vec(ra2,dec2));
const horVec=(alt,az)=>{const a=alt*D2R,z=az*D2R,c=Math.cos(a);return[c*Math.sin(z),c*Math.cos(z),Math.sin(a)];};
const horOf=v=>{const r=Math.hypot(v[0],v[1],v[2])||1;return{alt:Math.asin(clamp(v[2]/r,-1,1))*R2D,az:norm360(Math.atan2(v[0],v[1])*R2D)};};
const separationHor=(alt1,az1,alt2,az2)=>sepVec(horVec(alt1,az1),horVec(alt2,az2));

/* IAU 1976 precession from epoch jd0 to epoch jd (both TT), Meeus 21.2–21.4: new = P·old */
function precessionMatrix(jd0,jd){
  const T=(jd0-J2000)/36525,t=(jd-jd0)/36525;
  const k=2306.2181+1.39656*T-0.000139*T*T;
  const zeta=(k*t+(0.30188-0.000344*T)*t*t+0.017998*t*t*t)*AS2R;
  const z=(k*t+(1.09468+0.000066*T)*t*t+0.018203*t*t*t)*AS2R;
  const th=((2004.3109-0.85330*T-0.000217*T*T)*t-(0.42665+0.000217*T)*t*t-0.041833*t*t*t)*AS2R;
  const cz=Math.cos(zeta),sz=Math.sin(zeta),cZ=Math.cos(z),sZ=Math.sin(z),ct=Math.cos(th),st=Math.sin(th);
  return[cz*ct*cZ-sz*sZ,-sz*ct*cZ-cz*sZ,-st*cZ,
         cz*ct*sZ+sz*cZ,-sz*ct*sZ+cz*cZ,-st*sZ,
         cz*st,-sz*st,ct];
}
const besselianJd=year=>2415020.31352+(year-1900)*365.242198781;

/* ---------- Sun, planets (JPL approximate elements, 1800–2050) ---------- */
/* a (au), e, I, L, ϖ (long. of perihelion), Ω, each with its rate per Julian century (J2000 ecliptic and equinox) */
const ELEMENTS={
  mercury:[[0.38709927,0.20563593,7.00497902,252.25032350,77.45779628,48.33076593],[0.00000037,0.00001906,-0.00594749,149472.67411175,0.16047689,-0.12534081]],
  venus:[[0.72333566,0.00677672,3.39467605,181.97909950,131.60246718,76.67984255],[0.00000390,-0.00004107,-0.00078890,58517.81538729,0.00268329,-0.27769418]],
  emb:[[1.00000261,0.01671123,-0.00001531,100.46457166,102.93768193,0.0],[0.00000562,-0.00004392,-0.01294668,35999.37244981,0.32327364,0.0]],
  mars:[[1.52371034,0.09339410,1.84969142,-4.55343205,-23.94362959,49.55953891],[0.00001847,0.00007882,-0.00813131,19140.30268499,0.44441088,-0.29257343]],
  jupiter:[[5.20288700,0.04838624,1.30439695,34.39644051,14.72847983,100.47390909],[-0.00011607,-0.00013253,-0.00183714,3034.74612775,0.21252668,0.20469106]],
  saturn:[[9.53667594,0.05386179,2.48599187,49.95424423,92.59887831,113.66242448],[-0.00125060,-0.00050991,0.00193609,1222.49362201,-0.41897216,-0.28867794]],
  uranus:[[19.18916464,0.04725744,0.77263783,313.23810451,170.95427630,74.01692503],[-0.00196176,-0.00004397,-0.00242939,428.48202785,0.40805281,0.04240589]],
  neptune:[[30.06992276,0.00859048,1.77004347,-55.12002969,44.96476227,131.78422574],[0.00026291,0.00005105,0.00035372,218.45945325,-0.32241464,-0.00508664]]
};
const EPS0=23.43928*D2R,cE0=Math.cos(EPS0),sE0=Math.sin(EPS0);
const eclToEqJ2000=v=>[v[0],cE0*v[1]-sE0*v[2],sE0*v[1]+cE0*v[2]];
const eqToEclJ2000=v=>[v[0],cE0*v[1]+sE0*v[2],-sE0*v[1]+cE0*v[2]];
/* heliocentric position in au, J2000 equatorial axes */
function heliocentric(name,T){
  const el=ELEMENTS[name];if(!el)throw Error('unknown planet '+name);
  const [b,r]=el,a=b[0]+r[0]*T,e=b[1]+r[1]*T,I=(b[2]+r[2]*T)*D2R,L=b[3]+r[3]*T,wb=b[4]+r[4]*T,Om=b[5]+r[5]*T;
  const w=(wb-Om)*D2R,M=norm180(L-wb)*D2R,O=Om*D2R;
  let E=M+e*Math.sin(M);
  for(let i=0;i<12;i++){const dE=(M-(E-e*Math.sin(E)))/(1-e*Math.cos(E));E+=dE;if(Math.abs(dE)<1e-12)break;}
  const xp=a*(Math.cos(E)-e),yp=a*Math.sqrt(1-e*e)*Math.sin(E);
  const cw=Math.cos(w),sw=Math.sin(w),cO=Math.cos(O),sO=Math.sin(O),cI=Math.cos(I),sI=Math.sin(I);
  return eclToEqJ2000([(cw*cO-sw*sO*cI)*xp+(-sw*cO-cw*sO*cI)*yp,(cw*sO+sw*cO*cI)*xp+(-sw*sO+cw*cO*cI)*yp,sw*sI*xp+cw*sI*yp]);
}

/* ---------- Moon (Meeus ch. 47, main terms) ---------- */
/* D, M, M′, F, Σl (1e-6°), Σr (1e-3 km) */
const MOON_LR=[[0,0,1,0,6288774,-20905355],[2,0,-1,0,1274027,-3699111],[2,0,0,0,658314,-2955968],[0,0,2,0,213618,-569925],[0,1,0,0,-185116,48888],[0,0,0,2,-114332,-3149],[2,0,-2,0,58793,246158],[2,-1,-1,0,57066,-152138],[2,0,1,0,53322,-170733],[2,-1,0,0,45758,-204586],[0,1,-1,0,-40923,-129620],[1,0,0,0,-34720,108743],[0,1,1,0,-30383,104755],[2,0,0,-2,15327,10321],[0,0,1,2,-12528,0],[0,0,1,-2,10980,79661],[4,0,-1,0,10675,-34782],[0,0,3,0,10034,-23210],[4,0,-2,0,8548,-21636],[2,1,-1,0,-7888,24208],[2,1,0,0,-6766,30824],[1,0,-1,0,-5163,-8379],[1,1,0,0,4987,-16675],[2,-1,1,0,4036,-12831],[2,0,2,0,3994,-10445],[4,0,0,0,3861,-11650],[2,0,-3,0,3665,14403],[0,1,-2,0,-2689,-7003],[2,0,-1,2,-2602,0],[2,-1,-2,0,2390,10056],[1,0,1,0,-2348,6322],[2,-2,0,0,2236,-9884],[0,1,2,0,-2120,5751],[0,2,0,0,-2069,0],[2,-2,-1,0,2048,-4950],[2,0,1,-2,-1773,4130],[2,0,0,2,-1595,0],[4,-1,-1,0,1215,-3958],[0,0,2,2,-1110,0],[3,0,-1,0,-892,3258],[2,1,1,0,-810,2616],[4,-1,-2,0,759,-1897],[0,2,-1,0,-713,-2117],[2,2,-1,0,-700,2354],[2,1,-2,0,691,0],[2,-1,0,-2,596,0],[4,0,1,0,549,-1423],[0,0,4,0,537,-1117],[4,-1,0,0,520,-1571],[1,0,-2,0,-487,-1739],[2,1,0,-2,-399,0],[0,0,2,-2,-381,-4421],[1,1,1,0,351,0],[3,0,-2,0,-340,0],[4,0,-3,0,330,0],[2,-1,2,0,327,0],[0,2,1,0,-323,1165],[1,1,-1,0,299,0],[2,0,3,0,294,0],[2,0,-1,-2,0,8752]];
const MOON_B=[[0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],[2,0,-1,1,55413],[2,0,-1,-1,46271],[2,0,0,1,32573],[0,0,2,1,17198],[2,0,1,-1,9266],[0,0,2,-1,8822],[2,-1,0,-1,8216],[2,0,-2,-1,4324],[2,0,1,1,4200],[2,1,0,-1,-3359],[2,-1,-1,1,2463],[2,-1,0,1,2211],[2,-1,-1,-1,2065],[0,1,-1,-1,-1870],[4,0,-1,-1,1828],[0,1,0,1,-1794],[0,0,0,3,-1749],[0,1,-1,1,-1565],[1,0,0,1,-1491],[0,1,1,1,-1475],[0,1,1,-1,-1410],[0,1,0,-1,-1344],[1,0,0,-1,-1335],[0,0,3,1,1107],[4,0,0,-1,1021],[4,0,-1,1,833]];
/* geocentric ecliptic longitude/latitude (mean equinox of date, degrees) and distance (km) */
function moonEcliptic(T){
  const Lp=norm360(218.3164477+481267.88123421*T-0.0015786*T*T+T*T*T/538841-T*T*T*T/65194000);
  const D=norm360(297.8501921+445267.1114034*T-0.0018819*T*T+T*T*T/545868-T*T*T*T/113065000)*D2R;
  const M=norm360(357.5291092+35999.0502909*T-0.0001536*T*T+T*T*T/24490000)*D2R;
  const Mp=norm360(134.9633964+477198.8675055*T+0.0087414*T*T+T*T*T/69699-T*T*T*T/14712000)*D2R;
  const F=norm360(93.2720950+483202.0175233*T-0.0036539*T*T-T*T*T/3526000+T*T*T*T/863310000)*D2R;
  const E=1-0.002516*T-0.0000074*T*T;
  const A1=(119.75+131.849*T)*D2R,A2=(53.09+479264.290*T)*D2R,A3=(313.45+481266.484*T)*D2R,L=Lp*D2R;
  let sl=0,sr=0,sb=0;
  for(const [d,m,mp,f,l,r] of MOON_LR){const arg=d*D+m*M+mp*Mp+f*F,k=m===0?1:Math.abs(m)===1?E:E*E;sl+=l*k*Math.sin(arg);sr+=r*k*Math.cos(arg);}
  for(const [d,m,mp,f,b] of MOON_B){const k=m===0?1:Math.abs(m)===1?E:E*E;sb+=b*k*Math.sin(d*D+m*M+mp*Mp+f*F);}
  sl+=3958*Math.sin(A1)+1962*Math.sin(L-F)+318*Math.sin(A2);
  sb+=-2235*Math.sin(L)+382*Math.sin(A3)+175*Math.sin(A1-F)+175*Math.sin(A1+F)+127*Math.sin(L-Mp)-115*Math.sin(L+Mp);
  return{lon:norm360(Lp+sl/1e6),lat:sb/1e6,distKm:385000.56+sr/1000};
}
/* geocentric Moon, au, J2000 equatorial axes */
function moonGeocentric(jdTT){
  const T=centuries(jdTT),m=moonEcliptic(T),eps=meanObliquity(T)*D2R;
  const l=m.lon*D2R,b=m.lat*D2R,r=m.distKm/AU_KM;
  const ecl=[r*Math.cos(b)*Math.cos(l),r*Math.cos(b)*Math.sin(l),r*Math.sin(b)];
  const eqDate=[ecl[0],Math.cos(eps)*ecl[1]-Math.sin(eps)*ecl[2],Math.sin(eps)*ecl[1]+Math.cos(eps)*ecl[2]];
  return mulT(precessionMatrix(J2000,jdTT),eqDate);
}
const EMRAT=81.30056;
function earthHelio(jdTT){
  const emb=heliocentric('emb',centuries(jdTT)),m=moonGeocentric(jdTT),k=1/(1+EMRAT);
  return[emb[0]-m[0]*k,emb[1]-m[1]*k,emb[2]-m[2]*k];
}
const PLANETS=['mercury','venus','mars','jupiter','saturn','uranus','neptune'];
const BODIES=['sun','moon',...PLANETS];
/* geocentric astrometric position of a solar-system body at a UT Julian date: J2000 RA/Dec (deg), distance (au) */
function bodyJ2000(name,jdUT){
  const jdTT=ttFromUt(jdUT);
  if(name==='moon'){const v=moonGeocentric(jdTT),p=radec(v);return{...p,dist:Math.hypot(...v),vec:v};}
  const earth=earthHelio(jdTT);
  let tau=0,g;
  for(let i=0;i<3;i++){
    const p=name==='sun'?[0,0,0]:heliocentric(name,centuries(jdTT-tau));
    g=[p[0]-earth[0],p[1]-earth[1],p[2]-earth[2]];tau=Math.hypot(...g)/C_AU_PER_DAY;
  }
  return{...radec(g),dist:Math.hypot(...g),vec:g};
}
/* visual magnitudes (rough; for drawing only) */
function planetMag(name,body,jdUT){
  if(name==='sun')return -26.7;
  const jdTT=ttFromUt(jdUT),earth=earthHelio(jdTT);
  if(name==='moon'){
    const s=bodyJ2000('sun',jdUT),i=sepVec(s.vec,body.vec);/* elongation; phase angle ≈ 180 − elongation */
    const ph=180-i;return -12.73+0.026*Math.abs(ph)+4e-9*Math.pow(ph,4);
  }
  const g=body.vec,r=Math.hypot(...[g[0]+earth[0],g[1]+earth[1],g[2]+earth[2]]),d=body.dist,R=Math.hypot(...earth);
  const cosI=clamp((r*r+d*d-R*R)/(2*r*d),-1,1),i=Math.acos(cosI)*R2D;
  const base={mercury:-0.42+0.038*i-0.000273*i*i+0.000002*i*i*i,venus:-4.40+0.0009*i+0.000239*i*i-0.00000065*i*i*i,mars:-1.52+0.016*i,jupiter:-9.40+0.005*i,saturn:-8.88,uranus:-7.19,neptune:-6.87}[name];
  return base+5*Math.log10(r*d);
}

/* ---------- observer ---------- */
/* equatorial (of date) → horizontal for a local sidereal time, all in degrees; azimuth from north through east */
function equatorialToHorizontal(raDeg,decDeg,latDeg,lstDeg){
  const H=(lstDeg-raDeg)*D2R,d=decDeg*D2R,p=latDeg*D2R;
  const e=-Math.cos(d)*Math.sin(H),n=Math.sin(d)*Math.cos(p)-Math.cos(d)*Math.cos(H)*Math.sin(p),u=Math.sin(d)*Math.sin(p)+Math.cos(d)*Math.cos(H)*Math.cos(p);
  return horOf([e,n,u]);
}
/* An observer at lat/lon (deg, east positive) at a UTC instant. hor() maps a J2000 unit vector to ENU. */
function observer({lat,lon,utc}){
  const ms=typeof utc==='number'?utc:Date.parse(utc);
  if(!Number.isFinite(ms))throw Error('bad utc');
  const jd=jdFromMs(ms),jdTT=ttFromUt(jd),theta=lst(jd,lon)*D2R,phi=lat*D2R;
  const P=precessionMatrix(J2000,jdTT);
  const st=Math.sin(theta),ct=Math.cos(theta),sp=Math.sin(phi),cp=Math.cos(phi);
  const H=[-st,ct,0,-sp*ct,-sp*st,cp,cp*ct,cp*st,sp];
  const M=mmul(H,P),Mt=transpose(M);
  const o={lat,lon,ms,jd,jdTT,lstDeg:theta*R2D,P,M,Mt,yearsSinceJ2000:(jdTT-J2000)/365.25};
  o.hor=v=>mul(M,v);
  o.j2000=enu=>mulT(M,enu);
  o.altaz=(ra,dec)=>horOf(mul(M,vec(ra,dec)));
  /* RA/Dec (J2000) of a horizon direction */
  o.radecOf=(alt,az)=>radec(mulT(M,horVec(alt,az)));
  o.body=name=>bodyHorizontal(o,name);
  return o;
}
/* a body's topocentric ENU direction (the Moon's parallax reaches 1°) */
function bodyHorizontal(o,name){
  const b=bodyJ2000(name,o.jd),g=mul(o.M,b.vec);
  const re=EARTH_KM/AU_KM,t=[g[0],g[1],g[2]-re];
  const enu=unit(t),h=horOf(enu);
  return{name,ra:b.ra,dec:b.dec,dist:b.dist,enu,alt:h.alt,az:h.az,mag:planetMag(name,b,o.jd)};
}
/* atmospheric refraction, degrees, for a true altitude (Saemundsson) and its inverse (Bennett) */
function refraction(alt){if(alt<-1.5)return 0;return 1.02/Math.tan((alt+10.3/(alt+5.11))*D2R)/60;}
function unrefract(app){if(app<-1.5)return 0;return 1/Math.tan((app+7.31/(app+4.4))*D2R)/60;}
/* star position at the observer's epoch with proper motion (mas/yr; pmra includes cos δ) */
function starRadec(ra,dec,pmra,pmdec,years){
  if(!pmra&&!pmdec)return{ra,dec};
  const c=Math.cos(dec*D2R)||1e-9;
  return{ra:norm360(ra+(pmra||0)*years/3.6e6/c),dec:clamp(dec+(pmdec||0)*years/3.6e6,-90,90)};
}

/* ---------- camera: stereographic projection about a view centre ---------- */
/* view {alt, az, fov, roll?}, size {w,h} in CSS px. The dome view is alt 90 with az 180 (north up, east left), fov
   180°, which puts the horizon on the circle of radius min(w,h)/2. Azimuth increases to the right in a local view. */
function camera(view,size){
  const alt=clamp(view.alt,-90,90),az=view.az,fov=clamp(view.fov,0.5,230);
  const f=horVec(alt,az),r=[Math.cos(az*D2R),-Math.sin(az*D2R),0];
  const u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
  const w=size.w,h=size.h,cx=w/2,cy=h/2,scale=(Math.min(w,h)/2)/(2*Math.tan(fov*D2R/4));
  const cam={alt,az,fov,w,h,cx,cy,scale,f,r,u};
  /* degrees per pixel at the centre */
  cam.degPerPx=2*R2D/scale/2;
  cam.project=v=>{
    const c=dot(v,f);if(c<-0.9999)return null;
    const k=2/(1+c);return{x:cx+scale*k*dot(v,r),y:cy-scale*k*dot(v,u),c};
  };
  cam.unproject=(x,y)=>{
    const X=(x-cx)/scale,Y=-(y-cy)/scale,rho=Math.hypot(X,Y);
    if(rho<1e-12)return f.slice();
    const c=2*Math.atan(rho/2),s=Math.sin(c)/rho,co=Math.cos(c);
    return unit([co*f[0]+s*(X*r[0]+Y*u[0]),co*f[1]+s*(X*r[1]+Y*u[1]),co*f[2]+s*(X*r[2]+Y*u[2])]);
  };
  /* local scale (deg per px) at a screen point: stereographic magnifies away from the centre */
  cam.degPerPxAt=(x,y)=>{const X=(x-cx)/scale,Y=(y-cy)/scale,rho2=X*X+Y*Y;return R2D/scale/(1+rho2/4)*1;};
  return cam;
}

/* ---------- small helpers for catalogues ---------- */
/* B−V colour index → RGB (approximate blackbody colours) */
const BV_STOPS=[[-0.4,[155,176,255]],[-0.1,[180,198,255]],[0.15,[222,228,255]],[0.45,[255,250,240]],[0.7,[255,236,210]],[1.0,[255,214,165]],[1.4,[255,190,120]],[2.0,[255,150,85]]];
function bvColor(bv){
  if(!Number.isFinite(bv))bv=0.6;
  if(bv<=BV_STOPS[0][0])return BV_STOPS[0][1].slice();
  for(let i=1;i<BV_STOPS.length;i++){const [b1,c1]=BV_STOPS[i];if(bv<=b1){const [b0,c0]=BV_STOPS[i-1],t=(bv-b0)/(b1-b0);return c0.map((c,k)=>Math.round(c+(c1[k]-c)*t));}}
  return BV_STOPS[BV_STOPS.length-1][1].slice();
}
/* angle between two screen-unprojected directions in degrees (alias) */
const angularSeparation=separation;

return{D2R,R2D,J2000,BODIES,PLANETS,norm360,norm180,clamp,jdFromMs,msFromJd,deltaT,ttFromUt,gmst,gast,lst,meanObliquity,nutation,
  vec,radec,mul,mulT,mmul,transpose,dot,unit,sepVec,separation,angularSeparation,separationHor,horVec,horOf,
  precessionMatrix,besselianJd,equatorialToHorizontal,heliocentric,moonEcliptic,moonGeocentric,bodyJ2000,planetMag,observer,bodyHorizontal,
  refraction,unrefract,starRadec,camera,bvColor,eclToEqJ2000,eqToEclJ2000};
});
