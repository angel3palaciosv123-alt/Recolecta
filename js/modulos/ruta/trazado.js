/* ===== Trazado automático de la recolección =====
   Toma las manzanas, las calles de OpenStreetMap y las calles prohibidas, y el algoritmo (arcos.js)
   arma los viajes: recorre todas las calles del área, reparte la carga según la capacidad útil del
   camión, y mide cada tramo con la geometría de la red. */
let trzBusy=false,trzNote='',trzTimer=null;
const TCOL=['#14532D','#2563EB','#D97706','#7C3AED','#0D9488','#BE185D','#65A30D','#475569'];
const retrazar=()=>{clearTimeout(trzTimer);if(!S.trips.some(t=>t.auto))return;trzTimer=setTimeout(()=>trazar(true),700)};
const aMuestras=(pts,paso)=>{const m=[];for(let k=0;k<pts.length-1;k++){const a=pts[k],b=pts[k+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),q=Math.max(1,Math.ceil(l/paso));for(let j=0;j<q;j++){const t=(j+.5)/q;m.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}return m};
const accCache=new Map();
async function osrmAcc(a,b){const k=[a,b].map(p=>p[0].toFixed(5)+','+p[1].toFixed(5)).join('>');if(accCache.has(k))return accCache.get(k);
 let r=null;try{const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),7000),
  j=await(await fetch(`https://router.project-osrm.org/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`,{signal:ctl.signal})).json();clearTimeout(to);
  if(j.code==='Ok')r={pts:rv(j.routes[0].geometry.coordinates),m:j.routes[0].distance}}catch(e){}
 accCache.set(k,r);return r}
const ptsLen=p=>{let s=0;for(let i=1;i<p.length;i++)s+=gHav(p[i-1],p[i]);return s};
async function trazar(silent,fit){if(trzBusy)return;
 const sec=getSector(),B=feat1('base'),D=feat1('disposicion')||feat1('transferencia'),mzl=manzs().filter(l=>l.props.mz!=null);
 if(!mzl.length)return silent||toast('Primero detecte o dibuje las manzanas.');
 if(!B||!D){trzNote='Marque la base operativa y la disposición final para trazar la ruta.';renderPanel();return silent||toast(trzNote)}
 trzBusy=true;trzNote='Trazando la recolección…';renderPanel();
 try{
  const need=sec?sec.getBounds():L.featureGroup(mzl).getBounds();if(!DET||!DET.bb.contains(need))await loadOSM(bboxFor(need));
  const pr=DET.pr,xy=p=>pr.xy(p.lat!=null?p.lat:p[0],p.lng!=null?p.lng:p[1]),secXY=sec?secRing(sec).map(p=>pr.xy(p[0],p[1])):null,
   /* las calles se parten en el borde del sector: cada tramo queda entero dentro o entero fuera */
   red=redConstruir(DET.roads.filter(viaCamion),{pr,hueco:0,cruces:false,cortes:secXY?[secXY]:null}),ch=red.chains;
  if(!ch.length)throw new Error('OpenStreetMap no tiene calles transitables en esta zona');
  /* calles prohibidas: se sacan de la red (el camión no las recorre ni las usa para desplazarse) */
  const pl=fg.getLayers().filter(l=>l.props.tipo=='prohibida').map(l=>l.getLatLngs().map(xy));let nx=0;
  if(pl.length)ch.forEach(c=>{const m=aMuestras(c.pts,6);let h=0;for(const s of m)if(pl.some(P=>gDistPoli(s[0],s[1],P,false)<=12))h++;if(m.length&&h/m.length>=.35){c.x=true;nx++}});
  /* carga de cada manzana → calles que la rodean */
  const cc=calc(),blocks=[];mzl.forEach(l=>{const m=S.mz.find(x=>x.n==l.props.mz);if(m&&m.inc)blocks.push({mz:m.n,kg:cc.g(m)*7/(+S.frec||7),ring:mzRing(l).map(xy)})});
  /* ¿cada tramo está dentro del sector? (tras el corte, todo dentro o todo fuera) */
  const dentro=ch.map(c=>{if(!secXY)return true;const m=aMuestras(c.pts,8);return m.length>0&&m.filter(s=>gPip(s[0],s[1],secXY)).length/m.length>=.5}),bf=Math.max(10,(+S.calle||8)/2+6);
  /* la carga de cada manzana se reparte solo entre las calles de adentro; si una manzana del borde no tiene ninguna, se usan las vecinas */
  const dm=asignarDemanda(ch,c=>!ch[c].x&&dentro[c],blocks,{buf:bf});
  if(dm.sin.length&&secXY){const d2=asignarDemanda(ch,c=>!ch[c].x,blocks.filter(b=>dm.sin.includes(b.mz)),{buf:bf});
   d2.dem.forEach((v,i)=>{dm.dem[i]+=v});d2.contrib.forEach((l,i)=>{const o=dm.contrib.get(i);dm.contrib.set(i,o?o.concat(l):l)});dm.sin=d2.sin}
  /* calles que el camión debe pasar: solo las del área de estudio (más las que sirven a una manzana sin calle propia) */
  const req=new Set();ch.forEach((c,i)=>{if(!c.x&&(dentro[i]||dm.dem[i]>0))req.add(i)});
  const res=planificar(red,{req,dem:dm.dem,contrib:dm.contrib,cap:cc.usable||0,base:xy(B.getLatLng()),disp:xy(D.getLatLng())});
  if(res.error)throw new Error(res.error);
  /* geometría de cada viaje */
  const BL=B.getLatLng(),DL=D.getLatLng(),dep=w=>w==='base'?[BL.lat,BL.lng]:[DL.lat,DL.lng],nodeLL=v=>pr.ll(red.VX[v],red.VY[v]);
  const legPts=l=>{if(l.t==='acc'){const d=dep(l.who),n=nodeLL(l.node);return l.dir==='out'?[d,n]:[n,d]}const c=ch[l.c];let p=c.pts;if(l.from!==c.a)p=p.slice().reverse();return p.map(q=>pr.ll(q[0],q[1]))};
  const trips=res.trips.map(tr=>{const segs=[];tr.legs.forEach(l=>{const p=legPts(l),la=segs[segs.length-1];if(la&&la.t===l.t&&l.t!=='acc')p.slice(1).forEach(q=>la.pts.push(q));else segs.push({t:l.t,pts:p,m:l.t==='acc'?l.m:0,est:l.t==='acc',who:l.who,dir:l.dir})});return{tr,segs}});
  /* los tramos de acceso a la base y a la disposición se miden con OSRM; sin conexión, línea recta × 1,3 */
  const jobs=[];trips.forEach(t=>t.segs.forEach(s=>{if(s.t==='acc')jobs.push(osrmAcc(s.pts[0],s.pts[s.pts.length-1]).then(r=>{if(r){s.pts=[s.pts[0]].concat(r.pts,[s.pts[s.pts.length-1]]);s.m=r.m;s.est=false}}))}));await Promise.all(jobs);
  const vel=cc.v&&has(cc.v.vel)?+cc.v.vel:25,vc=+S.vcol>0?+S.vcol:8;
  const nt=trips.map(({tr,segs},i)=>{const accM=segs.reduce((a,s)=>a+(s.t==='acc'?s.m:0),0),dist=tr.svcM+tr.dhM+accM,dur=tr.svcM/1000/vc*3600+(tr.dhM+accM)/1000/vel*3600,coords=[];
   segs.forEach(s=>s.pts.forEach(p=>{const q=coords[coords.length-1];if(!q||q[0]!==p[0]||q[1]!==p[1])coords.push(p)}));
   const sv=segs.filter(s=>s.t==='svc'),a0=(sv[0]||segs[0]).pts[0],a1=(sv.at(-1)||segs.at(-1)).pts.at(-1);
   return{name:'Viaje '+(i+1),color:TCOL[i%TCOL.length],auto:true,wps:[a0,a1],
    route:{alts:[{dist,dur,coords}],sel:0,snap:[0],at:new Date().toLocaleString('es-CO'),auto:true,segs:segs.map(s=>({t:s.t,est:!!s.est,pts:s.pts.map(p=>[+p[0].toFixed(6),+p[1].toFixed(6)])})),
     kg:tr.kg,svcM:tr.svcM,dhM:tr.dhM,accM,mz:tr.mz,contra:tr.contra,excede:tr.excede}}});
  S.trips=nt.concat(S.trips.filter(t=>!t.auto&&t.route));S.at=0;
  const est=nt.some(t=>t.route.segs.some(s=>s.est)),ct=nt.reduce((a,t)=>({n:a.n+t.route.contra.n,m:a.m+t.route.contra.m}),{n:0,m:0});
  S.plan={at:new Date().toLocaleString('es-CO'),reqM:res.stats.reqM,reqN:res.stats.reqN,dupM:res.stats.dupM,perdidos:res.stats.perdidos.length,perdidosM:res.stats.perdidosM,sinCalle:dm.sin,excl:nx,contra:ct,est,cap:cc.usable||0,kg:nt.reduce((a,t)=>a+t.route.kg,0)};
  const tk=nt.reduce((a,t)=>a+t.route.alts[0].dist,0)/1000;
  trzNote=`${nt.length} viaje(s) · ${fmt(tk,2)} km en total · ${fmt(res.stats.reqM/1000,2)} km de calles recolectadas.`;
  drawRoute();save();render();if(fit||!silent)fitSafe(L.latLngBounds(nt.flatMap(t=>t.route.alts[0].coords)).pad(.08))
 }catch(e){trzNote='No se pudo trazar la ruta: '+(e.message||e);toast(trzNote)}
 finally{trzBusy=false;renderPanel()}}
