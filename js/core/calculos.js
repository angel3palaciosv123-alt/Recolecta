/* ===== Cálculos ===== */
function calc(){
 const g=m=>(+m.c||0)*S.hab*S.ppc,sel=S.mz.filter(m=>m.inc),v=S.veh[S.vsel]||null;
 const c={viv:S.mz.reduce((a,m)=>a+(+m.c||0),0)};c.pob=c.viv*S.hab;c.G=S.mz.reduce((a,m)=>a+g(m),0);
 c.Gsel=sel.reduce((a,m)=>a+g(m),0);c.Gcol=c.Gsel*7/S.frec;c.g=g;c.v=v;
 c.cap=v&&has(v.capKg)?+v.capKg:null;
 if(c.cap){c.usable=c.cap*S.lim/100;c.nt=Math.max(1,S.trips.filter(t=>t.wps.length>1).length);c.perTrip=c.Gcol/c.nt;c.occ=c.perTrip/c.cap*100;c.teo=c.Gcol/c.cap;c.trips=Math.ceil(c.Gcol/c.usable-1e-9);c.ok=c.perTrip<=c.usable;const at=S.trips.filter(t=>t.auto&&t.route);if(at.length){c.nt=at.length;c.perTrip=Math.max(...at.map(t=>t.route.kg));c.occ=c.perTrip/c.cap*100;c.ok=c.perTrip<=c.usable+1e-6;c.auto=true}}
 const rs=S.trips.filter(t=>t.route).map(t=>t.route.alts[t.route.sel]);const a=rs.length?{dist:rs.reduce((x,y)=>x+y.dist,0),dur:rs.reduce((x,y)=>x+y.dur,0)}:null;
 if(a){c.km=a.dist/1000;c.durOsrm=a.dur/60;c.drive=!S.trips.some(t=>t.auto&&t.route)&&v&&has(v.vel)?c.km/ +v.vel*60:c.durOsrm;c.svc=(+S.tSvc||0)*sel.length;c.desc=(+S.tDesc||0)*rs.length;c.tot=c.drive+c.svc+c.desc;
  if(v&&has(v.kmL)){c.L=c.km/+v.kmL;if(has(S.precio))c.cost=c.L*+S.precio}}
 return c}
