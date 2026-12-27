/* ===== Red vial → nodos y tramos → caras (manzanas). Sin DOM: se prueba con Node ===== */
/* roads: [{g:[[lat,lng],…], ow:0|1|-1, nox:bool, hw, nm}]   o: {pr, hueco (m), cruces (bool), snap (m)} */
function redConstruir(roads,o){o=o||{};const pr=o.pr,tolSnap=o.snap==null?.6:o.snap,gap=o.hueco||0,cruces=o.cruces!==false,cell=40;
 const VX=[],VY=[],key=new Map(),sk=(a,b)=>a<b?a+'_'+b:b+'_'+a;
 const vid=(x,y)=>{const k=Math.round(x*20)+','+Math.round(y*20);let i=key.get(k);if(i===undefined){i=VX.length;VX.push(x);VY.push(y);key.set(k,i)}return i};
 let SG=[];
 {const seen=new Set();roads.forEach((rd,ri)=>{const ids=[];for(const p of rd.g){const q=pr.xy(p[0],p[1]),v=vid(q[0],q[1]);if(ids.length&&ids[ids.length-1]===v)continue;ids.push(v)}
  for(let i=0;i<ids.length-1;i++){const a=ids[i],b=ids[i+1],k=sk(a,b);if(seen.has(k))continue;seen.add(k);SG.push({a,b,r:ri,nox:!!rd.nox,ow:rd.ow||0})}})}
 const dedupe=()=>{const sn=new Set();SG=SG.filter(s=>{if(s.a===s.b)return false;const k=sk(s.a,s.b);if(sn.has(k))return false;sn.add(k);return true})};
 const grid=()=>{const G=new Map();SG.forEach((s,i)=>{const x1=Math.min(VX[s.a],VX[s.b]),x2=Math.max(VX[s.a],VX[s.b]),y1=Math.min(VY[s.a],VY[s.b]),y2=Math.max(VY[s.a],VY[s.b]);
  for(let cx=Math.floor(x1/cell);cx<=Math.floor(x2/cell);cx++)for(let cy=Math.floor(y1/cell);cy<=Math.floor(y2/cell);cy++){const k=cx+','+cy;let l=G.get(k);if(!l)G.set(k,l=[]);l.push(i)}});return G};
 /* parte los segmentos en los puntos indicados: spl = Map(índice → [{t, v}]) */
 const aplicar=spl=>{const out=[];SG.forEach((s,i)=>{const l=spl.get(i);if(!l||!l.length){out.push(s);return}l.sort((p,q)=>p.t-q.t);let prev=s.a;
  for(const p of l){if(p.v===prev||p.v===s.b)continue;out.push({a:prev,b:p.v,r:s.r,nox:s.nox,ow:s.ow});prev=p.v}out.push({a:prev,b:s.b,r:s.r,nox:s.nox,ow:s.ow})});SG=out;dedupe()};
 const adder=spl=>(i,t,v)=>{let l=spl.get(i);if(!l)spl.set(i,l=[]);l.push({t,v})};
 /* 1) cruces sin nodo y extremos apoyados sobre otra calle (T mal conectadas) */
 {const G=grid(),spl=new Map(),add=adder(spl),done=new Set(),NS=SG.length;
  for(const l of G.values())for(let ii=0;ii<l.length;ii++){const i=l[ii],s=SG[i];for(let jj=ii+1;jj<l.length;jj++){const j=l[jj],u=SG[j],pk=i<j?i*NS+j:j*NS+i;if(done.has(pk))continue;done.add(pk);
   if(s.a===u.a||s.a===u.b||s.b===u.a||s.b===u.b)continue;let hit=false;
   for(const e of [s.a,s.b]){const r=gSegPt(VX[e],VY[e],VX[u.a],VY[u.a],VX[u.b],VY[u.b]);if(r[0]<tolSnap&&r[1]>.001&&r[1]<.999){add(j,r[1],e);hit=true}}
   for(const e of [u.a,u.b]){const r=gSegPt(VX[e],VY[e],VX[s.a],VY[s.a],VX[s.b],VY[s.b]);if(r[0]<tolSnap&&r[1]>.001&&r[1]<.999){add(i,r[1],e);hit=true}}
   if(hit||!cruces||s.nox||u.nox)continue;
   const x=gSegX([VX[s.a],VY[s.a]],[VX[s.b],VY[s.b]],[VX[u.a],VY[u.a]],[VX[u.b],VY[u.b]]);
   if(x){const px=VX[s.a]+(VX[s.b]-VX[s.a])*x[0],py=VY[s.a]+(VY[s.b]-VY[s.a])*x[0],v=vid(px,py);add(i,x[0],v);add(j,x[1],v)}}}
  aplicar(spl)}
 /* 1b) cortes: las calles que cruzan el borde de un polígono (el sector) se parten ahí, de modo
    que cada tramo quede entero dentro o entero fuera. o.cortes = [anillo en xy, …] */
 const fuerza=new Set();
 if(o.cortes&&o.cortes.length){const G=grid(),spl=new Map(),add=adder(spl);
  for(const R of o.cortes)for(let k=0;k<R.length;k++){const p=R[k],q=R[(k+1)%R.length];if(p[0]===q[0]&&p[1]===q[1])continue;
   const seen=new Set();for(let cx=Math.floor(Math.min(p[0],q[0])/cell);cx<=Math.floor(Math.max(p[0],q[0])/cell);cx++)for(let cy=Math.floor(Math.min(p[1],q[1])/cell);cy<=Math.floor(Math.max(p[1],q[1])/cell);cy++){const l=G.get(cx+','+cy);if(!l)continue;
    for(const i of l){if(seen.has(i))continue;seen.add(i);const s=SG[i],x=gSegX([VX[s.a],VY[s.a]],[VX[s.b],VY[s.b]],p,q);
     if(x&&x[0]>.0005&&x[0]<.9995){const px=VX[s.a]+(VX[s.b]-VX[s.a])*x[0],py=VY[s.a]+(VY[s.b]-VY[s.a])*x[0],v=vid(px,py);add(i,x[0],v);fuerza.add(v)}}}}
  aplicar(spl)}
 /* 2) cierre de huecos: cada calle sin salida se une a la calle más cercana si queda a menos de «hueco» m */
 let cerrados=0;
 if(gap>0){const deg=new Int32Array(VX.length),vr=new Int32Array(VX.length).fill(-2);SG.forEach(s=>{deg[s.a]++;deg[s.b]++;vr[s.a]=s.r;vr[s.b]=s.r});
  const G=grid(),spl=new Map(),add=adder(spl),con=[],need=Math.ceil(gap/cell);
  for(let v=0;v<deg.length;v++){if(deg[v]!==1)continue;let best=null,bd=gap;const cx=Math.floor(VX[v]/cell),cy=Math.floor(VY[v]/cell);
   for(let dx=-need;dx<=need;dx++)for(let dy=-need;dy<=need;dy++){const l=G.get((cx+dx)+','+(cy+dy));if(!l)continue;
    for(const i of l){const s=SG[i];if(s.a===v||s.b===v||s.r===vr[v])continue;const r=gSegPt(VX[v],VY[v],VX[s.a],VY[s.a],VX[s.b],VY[s.b]);if(r[0]<bd){bd=r[0];best={i,t:r[1],qx:r[2],qy:r[3]}}}}
   if(!best)continue;const s=SG[best.i],len=Math.hypot(VX[s.b]-VX[s.a],VY[s.b]-VY[s.a]);let tg;
   if(best.t*len<=1.5)tg=s.a;else if((1-best.t)*len<=1.5)tg=s.b;else{tg=vid(best.qx,best.qy);add(best.i,best.t,tg)}con.push([v,tg])}
  aplicar(spl);con.forEach(([a,b])=>{if(a!==b){SG.push({a,b,r:-1,nox:false,ow:0});cerrados++}});dedupe()}
 /* 3) tramos: se funden los vértices de grado 2 entre cruces / extremos */
 const adj=VX.map(()=>[]);SG.forEach((s,i)=>{adj[s.a].push(i);adj[s.b].push(i)});
 const isN=v=>adj[v].length!==2||fuerza.has(v),used=new Uint8Array(SG.length),chains=[];
 const walk=(start,si)=>{const vs=[start];let cur=start,seg=si,len=0,own=0,conf=false,r0=-1;
  for(;;){used[seg]=1;const s=SG[seg],fwd=s.a===cur,nx=fwd?s.b:s.a;len+=Math.hypot(VX[nx]-VX[cur],VY[nx]-VY[cur]);vs.push(nx);
   const d=s.ow?(fwd?s.ow:-s.ow):0;if(d){if(own&&own!==d)conf=true;else own=d}if(r0<0&&s.r>=0)r0=s.r;
   cur=nx;if(isN(cur)||cur===start)break;const o2=adj[cur][0]===seg?adj[cur][1]:adj[cur][0];if(o2===undefined||used[o2])break;seg=o2}
  chains.push({a:start,b:cur,v:vs,len,ow:conf?0:own,r:r0})};
 for(let v=0;v<adj.length;v++)if(adj[v].length&&isN(v))for(const si of adj[v])if(!used[si])walk(v,si);
 for(let si=0;si<SG.length;si++)if(!used[si])walk(SG[si].a,si);
 chains.forEach(c=>{c.pts=c.v.map(v=>[VX[v],VY[v]]);const rd=c.r>=0?roads[c.r]:null;c.hw=rd?rd.hw||'':'';c.nm=rd?rd.nm||'':''});
 return{pr,VX,VY,chains,cerrados,segs:SG.length}}
/* Caras interiores del grafo planar (cada cara es una manzana candidata) */
function redCaras(red){const ch=red.chains,n=ch.length,alive=new Uint8Array(n).fill(1),inc=new Map();
 const push=(v,c)=>{let l=inc.get(v);if(!l)inc.set(v,l=[]);l.push(c)};ch.forEach((c,i)=>{push(c.a,i);push(c.b,i)});
 const deg=new Map();inc.forEach((l,v)=>deg.set(v,l.length));const st=[];deg.forEach((d,v)=>{if(d===1)st.push(v)});
 while(st.length){const v=st.pop();if(deg.get(v)!==1)continue;const c=inc.get(v).find(i=>alive[i]);if(c===undefined)continue;alive[c]=0;deg.set(v,0);const o=ch[c].a===v?ch[c].b:ch[c].a;deg.set(o,deg.get(o)-1);if(deg.get(o)===1)st.push(o)}
 const out=new Map(),pos=new Int32Array(2*n).fill(-1),dir=(i,d)=>{const p=ch[i].pts,m=p.length;return d?[p[m-2][0]-p[m-1][0],p[m-2][1]-p[m-1][1]]:[p[1][0]-p[0][0],p[1][1]-p[0][1]]};
 for(let i=0;i<n;i++)if(alive[i])for(let d=0;d<2;d++){const v=d?ch[i].b:ch[i].a,q=dir(i,d);let l=out.get(v);if(!l)out.set(v,l=[]);l.push({h:2*i+d,ang:Math.atan2(q[1],q[0])})}
 out.forEach(l=>{l.sort((a,b)=>a.ang-b.ang);l.forEach((e,k)=>{pos[e.h]=k})});
 const vis=new Uint8Array(2*n),faces=[],endOf=h=>(h&1)?ch[h>>1].a:ch[h>>1].b;
 for(let h0=0;h0<2*n;h0++){if(!alive[h0>>1]||vis[h0])continue;const hs=[];let h=h0,g=0;
  do{vis[h]=1;hs.push(h);const l=out.get(endOf(h)),k=pos[h^1];h=l[(k-1+l.length)%l.length].h}while(h!==h0&&g++<4*n+10);
  if(h!==h0)continue;
  const ring=[];for(const x of hs){const p=ch[x>>1].pts,q=(x&1)?p.slice().reverse():p;for(let i=0;i<q.length-1;i++)ring.push(q[i])}
  const A=gArea(ring);if(A>0)faces.push({ring,area:A,hs})}
 return faces}
/* Cara → manzana: filtra, cuenta edificaciones, simplifica y retira media calle */
function manzanasDeCaras(caras,blds,o){o=o||{};const pr=o.pr,MIN=o.min==null?250:o.min,SOFT=o.soft||60000,HARD=o.hard||400000,ancho=o.ancho==null?8:o.ancho,DELG=o.delg==null?.04:o.delg;
 const bx=blds.map(b=>pr.xy(b.c[0],b.c[1])),bell=60,bgm=new Map();
 bx.forEach((p,i)=>{const k=Math.floor(p[0]/bell)+','+Math.floor(p[1]/bell);let l=bgm.get(k);if(!l)bgm.set(k,l=[]);l.push(i)});
 const sec=o.sector&&o.sector.length>2?o.sector.map(p=>pr.xy(p[0],p[1])):null,out=[];out.stats={caras:caras.length,chicas:0,delgadas:0,grandes:0,fuera:0};
 for(const f of caras){const a=f.area;if(a<MIN){out.stats.chicas++;continue}
  const P=gPerim(f.ring);if(DELG&&4*Math.PI*a/(P*P)<DELG){out.stats.delgadas++;continue}
  const b=gBox(f.ring);let n=0;
  for(let cx=Math.floor(b[0]/bell);cx<=Math.floor(b[2]/bell);cx++)for(let cy=Math.floor(b[1]/bell);cy<=Math.floor(b[3]/bell);cy++){const l=bgm.get(cx+','+cy);if(!l)continue;
   for(const i of l){const p=bx[i];if(p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3]&&gPip(p[0],p[1],f.ring))n++}}
  if(a>HARD||(a>SOFT&&!n)){out.stats.grandes++;continue}
  if(sec){const m=gMuestras(f.ring,6),c0=gCentroid(f.ring),fr=m.length?m.filter(p=>gPip(p[0],p[1],sec)).length/m.length:(gPip(c0[0],c0[1],sec)?1:0);if(fr<.5){out.stats.fuera++;continue}}
  let r=gDPring(f.ring,1.2);if(r.length<3||Math.abs(gArea(r))<.85*a)r=f.ring;
  const ins=ancho>0?gInsetSafe(r,ancho/2):null,c=gCentroid(f.ring);
  out.push({full:r.map(p=>pr.ll(p[0],p[1])),poly:(ins||r).map(p=>pr.ll(p[0],p[1])),area:a,areaIn:ins?Math.abs(gArea(ins)):a,n,x:c[0],y:c[1],inset:!!ins,grande:a>SOFT})}
 /* orden de lectura: filas de norte a sur, de oeste a este */
 out.sort((p,q)=>q.y-p.y);const rows=[];out.forEach(m=>{const r=rows.find(R=>Math.abs(R.y-m.y)<45);if(r)r.l.push(m);else rows.push({y:m.y,l:[m]})});
 const res=[];rows.sort((p,q)=>q.y-p.y).forEach(R=>R.l.sort((p,q)=>p.x-q.x).forEach(m=>res.push(m)));res.stats=out.stats;return res}
function detectarManzanas(roads,blds,o){o=o||{};const red=redConstruir(roads,{pr:o.pr,hueco:o.hueco==null?8:o.hueco,cruces:true}),caras=redCaras(red),r=manzanasDeCaras(caras,blds,o);r.stats.tramos=red.chains.length;r.stats.cerrados=red.cerrados;return r}
/* Manzana que rodea un punto [lat,lng] (la cara más pequeña que lo contiene) */
function manzanaPorPunto(roads,blds,pt,o){o=o||{};const pr=o.pr,tryH=o.huecos||[o.hueco==null?8:o.hueco,20];
 for(const h of tryH){const red=redConstruir(roads,{pr,hueco:h,cruces:true}),q=pr.xy(pt[0],pt[1]),fs=redCaras(red).filter(f=>gPip(q[0],q[1],f.ring)).sort((a,b)=>a.area-b.area);
  if(fs.length){const r=manzanasDeCaras([fs[0]],blds,Object.assign({},o,{min:60,hard:1e7,soft:1e7,delg:0,sector:null}));if(r.length)return Object.assign(r[0],{hueco:h})}}
 return null}
