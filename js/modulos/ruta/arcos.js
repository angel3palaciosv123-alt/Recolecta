/* ===== Recolección por calles (sin DOM: se prueba con Node) =====
   1. asignarDemanda: reparte los kg de cada manzana entre las calles que la rodean.
   2. planificar: el camión debe pasar por TODAS las calles requeridas (problema del cartero chino /
      de arcos rurales): se unen los tramos desconectados, se emparejan los nodos impares con los
      caminos más cortos y se arma un circuito euleriano. Luego se parte en viajes según la capacidad
      útil del camión, eligiendo el punto de inicio y el sentido que minimizan los viajes al sitio de
      disposición (programación dinámica). */
function aHeap(){const a=[];return{push(d,v){a.push([d,v]);let i=a.length-1;while(i>0){const p=(i-1)>>1;if(a[p][0]<=a[i][0])break;const t=a[p];a[p]=a[i];a[i]=t;i=p}},
 pop(){const t=a[0],l=a.pop();if(a.length){a[0]=l;let i=0;for(;;){let m=i;const L=2*i+1,R=L+1;if(L<a.length&&a[L][0]<a[m][0])m=L;if(R<a.length&&a[R][0]<a[m][0])m=R;if(m===i)break;const t2=a[m];a[m]=a[i];a[i]=t2;i=m}}return t},get size(){return a.length}}}
/* Dijkstra desde una o varias fuentes. stop(v) opcional: se detiene al sacar un nodo que cumpla */
function aDijkstra(N,adjC,ch,srcs,ok,stop){const d=new Float64Array(N).fill(Infinity),pe=new Int32Array(N).fill(-1),pn=new Int32Array(N).fill(-1),h=aHeap();let hit=-1;
 (Array.isArray(srcs)?srcs:[srcs]).forEach(s=>{d[s]=0;h.push(0,s)});
 while(h.size){const t=h.pop(),dv=t[0],v=t[1];if(dv>d[v])continue;if(stop&&stop(v)){hit=v;break}
  for(const c of adjC[v]){if(!ok(c))continue;const e=ch[c],w=e.a===v?e.b:e.a,nd=dv+e.len;if(nd<d[w]){d[w]=nd;pe[w]=c;pn[w]=v;h.push(nd,w)}}}
 return{d,pe,pn,hit}}
/* camino fuente→v como lista de {c,from,to} */
function aRuta(sp,v){const L=[];while(sp.pe[v]>=0){L.push({c:sp.pe[v],from:sp.pn[v],to:v});v=sp.pn[v]}return L.reverse()}
const aInv=l=>l.slice().reverse().map(x=>({c:x.c,from:x.to,to:x.from}));
/* ---------- 1. Demanda por tramo ---------- */
/* ch: tramos (con .pts en metros); ok(i): tramo utilizable; blocks: [{mz,kg,ring}] */
function asignarDemanda(ch,ok,blocks,o){o=o||{};const buf=o.buf||10,far=o.far||45,paso=5,n=ch.length;
 const mu=ch.map((c,i)=>{if(!ok(i))return null;const m=[];for(let k=0;k<c.pts.length-1;k++){const a=c.pts[k],b=c.pts[k+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),q=Math.max(1,Math.ceil(l/paso));for(let j=0;j<q;j++){const t=(j+.5)/q;m.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,l/q])}}return m});
 const cb=ch.map((c,i)=>mu[i]?gBox(c.pts):null),dem=new Float64Array(n),contrib=new Map(),sin=[];
 for(const B of blocks){const bb=gBox(B.ring);let W=null,tot=0;
  for(const rad of [buf,far]){W=new Map();tot=0;
   for(let i=0;i<n;i++){const b=cb[i];if(!b||b[2]<bb[0]-rad||b[0]>bb[2]+rad||b[3]<bb[1]-rad||b[1]>bb[3]+rad)continue;let w=0;
    for(const s of mu[i])if(gDistPoli(s[0],s[1],B.ring,true)<=rad)w+=s[2];if(w>0){W.set(i,w);tot+=w}}
   if(tot>0)break}
  if(!(tot>0)){if(B.kg>0)sin.push(B.mz);continue}
  W.forEach((w,i)=>{const kg=B.kg*w/tot;dem[i]+=kg;let l=contrib.get(i);if(!l)contrib.set(i,l=[]);l.push({mz:B.mz,kg})})}
 return{dem,contrib,sin}}
/* ---------- 2. Emparejamiento de nodos impares ---------- */
function aEmparejar(D,m){if(m===0)return[];
 if(m<=18){const full=(1<<m)-1,memo=new Float64Array(1<<m).fill(-1),pick=new Int8Array(1<<m);
  const f=mask=>{if(mask===full)return 0;if(memo[mask]>=0)return memo[mask];let i=0;while(mask&(1<<i))i++;let best=Infinity,bj=-1;
   for(let j=i+1;j<m;j++){if(mask&(1<<j))continue;const c=D[i][j]+f(mask|(1<<i)|(1<<j));if(c<best){best=c;bj=j}}memo[mask]=best;pick[mask]=bj;return best};
  f(0);const P=[];let mask=0;while(mask!==full){let i=0;while(mask&(1<<i))i++;const j=pick[mask];P.push([i,j]);mask|=(1<<i)|(1<<j)}return P}
 const al=[];for(let i=0;i<m;i++)for(let j=i+1;j<m;j++)al.push([D[i][j],i,j]);al.sort((a,b)=>a[0]-b[0]);const used=new Uint8Array(m),P=[];
 for(const [,i,j] of al){if(used[i]||used[j])continue;used[i]=used[j]=1;P.push([i,j])}
 for(let pass=0;pass<40;pass++){let imp=false;
  for(let p=0;p<P.length;p++)for(let q=p+1;q<P.length;q++){const [a,b]=P[p],[c,d]=P[q],cur=D[a][b]+D[c][d],x1=D[a][c]+D[b][d],x2=D[a][d]+D[b][c];
   if(x1<cur-1e-9&&x1<=x2){P[p]=[a,c];P[q]=[b,d];imp=true}else if(x2<cur-1e-9){P[p]=[a,d];P[q]=[b,c];imp=true}}
  if(!imp)break}
 return P}
/* ---------- 3. Planificación ----------
   red: {chains, VX, VY}; los tramos con .x=true están excluidos (calles prohibidas).
   o: {req:Set de tramos obligatorios, dem:Float64Array kg por tramo, cap (kg útiles) , base:[x,y], disp:[x,y], factorAcceso} */
function planificar(red,o){const ch=red.chains,N=red.VX.length,fa=o.factorAcceso||1.3,ok=c=>!ch[c].x;
 const adjC=Array.from({length:N},()=>[]);ch.forEach((c,i)=>{if(c.x)return;adjC[c.a].push(i);if(c.b!==c.a)adjC[c.b].push(i)});
 /* componentes de la red utilizable */
 const comp=new Int32Array(N).fill(-1);let nc=0;const cl=[];
 for(let s=0;s<N;s++){if(comp[s]>=0||!adjC[s].length)continue;const st=[s],ms=[];comp[s]=nc;while(st.length){const v=st.pop();ms.push(v);for(const c of adjC[v]){const w=ch[c].a===v?ch[c].b:ch[c].a;if(comp[w]<0){comp[w]=nc;st.push(w)}}}cl.push(ms);nc++}
 const reqAll=[...o.req].filter(ok);if(!reqAll.length)return{error:'No hay calles por recorrer: el área no contiene tramos viales utilizables.'};
 const reqLen=new Float64Array(nc);reqAll.forEach(c=>{reqLen[comp[ch[c].a]]+=ch[c].len});let main=0;for(let i=1;i<nc;i++)if(reqLen[i]>reqLen[main])main=i;
 const req=reqAll.filter(c=>comp[ch[c].a]===main),perd=reqAll.filter(c=>comp[ch[c].a]!==main);
 const near=(p)=>{let b=-1,bd=Infinity;for(const v of cl[main]){const d=Math.hypot(red.VX[v]-p[0],red.VY[v]-p[1]);if(d<bd){bd=d;b=v}}return{v:b,d:bd*fa}};
 const AB=near(o.base),AD=near(o.disp),spB=aDijkstra(N,adjC,ch,AB.v,ok),spD=aDijkstra(N,adjC,ch,AD.v,ok);
 const dB=v=>spB.d[v]+AB.d,dD=v=>spD.d[v]+AD.d;
 /* multigrafo M: cada tramo obligatorio una vez + caminos de enlace y de emparejamiento (recorridos sin recolectar) */
 const M=[];req.forEach(c=>M.push({c,u:ch[c].a,v:ch[c].b,t:'svc'}));
 {const uf=new Map(),fd=x=>{let r=x;while(uf.get(r)!==r)r=uf.get(r);let y=x;while(uf.get(y)!==r){const n=uf.get(y);uf.set(y,r);y=n}return r};
  const nodes=new Set();req.forEach(c=>{nodes.add(ch[c].a);nodes.add(ch[c].b)});nodes.forEach(v=>uf.set(v,v));req.forEach(c=>{uf.set(fd(ch[c].a),fd(ch[c].b))});
  const groups=new Map();nodes.forEach(v=>{const r=fd(v);if(!groups.has(r))groups.set(r,[]);groups.get(r).push(v)});
  if(groups.size>1){let g0=null,bd=Infinity;groups.forEach((vs,r)=>{for(const v of vs)if(spB.d[v]<bd){bd=spB.d[v];g0=r}});
   const conn=new Set(groups.get(g0)),pend=new Set([...groups.keys()].filter(r=>r!==g0));
   while(pend.size){const sp=aDijkstra(N,adjC,ch,[...conn],ok,v=>nodes.has(v)&&pend.has(fd(v)));if(sp.hit<0)break;
    aRuta(sp,sp.hit).forEach(l=>M.push({c:l.c,u:l.from,v:l.to,t:'dh'}));const r=fd(sp.hit);groups.get(r).forEach(v=>conn.add(v));pend.delete(r)}}}
 /* nodos impares → emparejar con los caminos más cortos */
 const deg=new Int32Array(N);M.forEach(e=>{deg[e.u]++;deg[e.v]++});const odd=[];for(let v=0;v<N;v++)if(deg[v]&1)odd.push(v);
 const sps=odd.map(v=>aDijkstra(N,adjC,ch,v,ok)),D=odd.map((_,i)=>odd.map((w,j)=>i===j?0:sps[i].d[w]));
 const pares=aEmparejar(D,odd.length);let dupM=0;
 pares.forEach(([i,j])=>aRuta(sps[i],odd[j]).forEach(l=>{M.push({c:l.c,u:l.from,v:l.to,t:'dh'});dupM+=ch[l.c].len}));
 /* circuito euleriano (Hierholzer) */
 const adjM=Array.from({length:N},()=>[]);M.forEach((e,i)=>{adjM[e.u].push(i);adjM[e.v].push(i)});
 const usedE=new Uint8Array(M.length),ptr=new Int32Array(N),sN=[M[0].u],sE=[null],circ=[];
 while(sN.length){const v=sN[sN.length-1];let mv=false;while(ptr[v]<adjM[v].length){const e=adjM[v][ptr[v]++];if(usedE[e])continue;usedE[e]=1;const w=M[e].u===v?M[e].v:M[e].u;sN.push(w);sE.push(e);mv=true;break}
  if(!mv){sN.pop();const pe=sE.pop();if(pe!==null)circ.push(pe)}}
 circ.reverse();if(circ.length!==M.length)return{error:'No se pudo cerrar el circuito de recolección (la red quedó desconectada).'};
 const L=circ.length,F0=new Int32Array(L),T0=new Int32Array(L),E0=new Int32Array(L);let cur=M[0].u;
 for(let k=0;k<L;k++){const e=M[circ[k]];F0[k]=cur;const nx=e.u===cur?e.v:e.u;T0[k]=nx;E0[k]=circ[k];cur=nx}
 const len0=Float64Array.from(E0,e=>ch[M[e].c].len),dem0=Float64Array.from(E0,e=>M[e].t==='svc'?(o.dem[M[e].c]||0):0);
 let tourM=0;len0.forEach(x=>tourM+=x);
 /* ambos sentidos del circuito */
 const dirs=[{F:F0,T:T0,E:E0,len:len0,dem:dem0},{F:Int32Array.from(T0).reverse(),T:Int32Array.from(F0).reverse(),E:Int32Array.from(E0).reverse(),len:Float64Array.from(len0).reverse(),dem:Float64Array.from(dem0).reverse()}];
 const cap=o.cap>0?o.cap:Infinity;
 const dp=(D0,s)=>{const cum=new Float64Array(L+1),xs=new Int32Array(L);for(let k=0;k<L;k++){const i=(s+k)%L;cum[k+1]=cum[k]+D0.dem[i];xs[k]=D0.F[i]}
  const g=new Float64Array(L+1).fill(Infinity),pv=new Int32Array(L+1);g[0]=0;
  if(cum[L]<=cap){g[L]=0;pv[L]=0}else
  for(let j=1;j<=L;j++)for(let i=j-1;i>=0;i--){if(cum[j]-cum[i]>cap&&i<j-1)break;const c=g[i]+(i>0?2*dD(xs[i]):0);if(c<g[j]){g[j]=c;pv[j]=i}}
  const end=D0.T[(s+L-1)%L];return{cost:g[L]+dB(xs[0])+dD(end),pv,s,xs,end}};
 const cand=new Set();const nC=Math.min(L,48);for(let i=0;i<nC;i++)cand.add(Math.floor(i*L/nC));
 const sc=[];for(let i=0;i<L;i++)sc.push([dB(F0[i])+dD(F0[i]),i]);sc.sort((a,b)=>a[0]-b[0]);sc.slice(0,24).forEach(x=>cand.add(x[1]));
 let best=null;dirs.forEach((D0,di)=>{cand.forEach(s0=>{const s=di?(L-s0)%L:s0,r=dp(D0,s);if(!best||r.cost<best.cost-1e-9)best=Object.assign(r,{di})})});
 /* cortes en viajes */
 const D0=dirs[best.di],br=[];{let j=L;const cuts=[];while(j>0){cuts.push(j);j=best.pv[j]}cuts.push(0);cuts.reverse();for(let k=0;k<cuts.length-1;k++)br.push([cuts[k],cuts[k+1]])}
 const stepAt=k=>{const i=(best.s+k)%L;return{c:M[D0.E[i]].c,t:M[D0.E[i]].t,from:D0.F[i],to:D0.T[i],dem:D0.dem[i]}};
 const trips=br.map(([i0,i1],k)=>{const legs=[],x0=stepAt(i0).from,xe=stepAt(i1-1).to,first=k===0,last=k===br.length-1;
  legs.push({t:'acc',who:first?'base':'disp',dir:'out',node:first?AB.v:AD.v,m:first?AB.d:AD.d});
  aRuta(first?spB:spD,x0).forEach(l=>legs.push({t:'dh',c:l.c,from:l.from,to:l.to}));
  let kg=0;const mz=new Set();
  for(let q=i0;q<i1;q++){const s=stepAt(q);legs.push({t:s.t,c:s.c,from:s.from,to:s.to});if(s.t==='svc'){kg+=s.dem;(o.contrib&&o.contrib.get(s.c)||[]).forEach(x=>mz.add(x.mz))}}
  aInv(aRuta(spD,xe)).forEach(l=>legs.push({t:'dh',c:l.c,from:l.from,to:l.to}));legs.push({t:'acc',who:'disp',dir:'in',node:AD.v,m:AD.d});
  if(last){legs.push({t:'acc',who:'disp',dir:'out',node:AD.v,m:AD.d});aRuta(spD,AB.v).forEach(l=>legs.push({t:'dh',c:l.c,from:l.from,to:l.to}));legs.push({t:'acc',who:'base',dir:'in',node:AB.v,m:AB.d})}
  let svcM=0,dhM=0,accM=0,cn=0,cm=0;
  legs.forEach(l=>{if(l.t==='acc'){accM+=l.m;return}const c=ch[l.c];if(l.t==='svc')svcM+=c.len;else dhM+=c.len;if(c.ow&&c.a!==c.b){const d=l.from===c.a?1:-1;if(d!==c.ow){cn++;cm+=c.len}}});
  return{legs,kg,mz:[...mz].sort((a,b)=>a-b),svcM,dhM,accM,contra:{n:cn,m:cm},excede:kg>cap+1e-9}});
 let reqM=0;req.forEach(c=>reqM+=ch[c].len);
 return{trips,stats:{reqM,reqN:req.length,tourM,dupM,impares:odd.length,perdidos:perd,perdidosM:perd.reduce((a,c)=>a+ch[c].len,0),accBase:AB.d,accDisp:AD.d,nodoBase:AB.v,nodoDisp:AD.v,coste:best.cost}}}
