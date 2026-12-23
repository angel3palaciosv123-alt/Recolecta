/* ===== Geometría plana en metros (sin DOM: se prueba con Node) ===== */
/* Proyección local equirectangular alrededor de un origen */
function gProj(lat0,lon0){const ky=110540,kx=111320*Math.cos(lat0*Math.PI/180);
 return{lat0,lon0,kx,ky,xy:(lat,lng)=>[(lng-lon0)*kx,(lat-lat0)*ky],ll:(x,y)=>[lat0+y/ky,lon0+x/kx]}}
/* Área con signo (positiva si el anillo va en sentido antihorario) */
function gArea(r){let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=r[j][0]*r[i][1]-r[i][0]*r[j][1];return s/2}
function gPerim(r){let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=Math.hypot(r[i][0]-r[j][0],r[i][1]-r[j][1]);return s}
function gCentroid(r){const A=gArea(r);if(Math.abs(A)<1e-6){return[r.reduce((a,p)=>a+p[0],0)/r.length,r.reduce((a,p)=>a+p[1],0)/r.length]}
 let cx=0,cy=0;for(let i=0,j=r.length-1;i<r.length;j=i++){const f=r[j][0]*r[i][1]-r[i][0]*r[j][1];cx+=(r[j][0]+r[i][0])*f;cy+=(r[j][1]+r[i][1])*f}return[cx/(6*A),cy/(6*A)]}
function gPip(x,y,r){let o=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])o=!o}return o}
function gBox(r){let x1=1e18,y1=1e18,x2=-1e18,y2=-1e18;for(const p of r){if(p[0]<x1)x1=p[0];if(p[0]>x2)x2=p[0];if(p[1]<y1)y1=p[1];if(p[1]>y2)y2=p[1]}return[x1,y1,x2,y2]}
/* Distancia de un punto a un segmento → [d, t, qx, qy] (t∈[0,1] a lo largo del segmento) */
function gSegPt(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy;let t=L2>0?((px-ax)*dx+(py-ay)*dy)/L2:0;t=t<0?0:t>1?1:t;const qx=ax+t*dx,qy=ay+t*dy;return[Math.hypot(px-qx,py-qy),t,qx,qy]}
/* Cruce propio entre AB y CD → [t,u] o null (no cuenta los extremos) */
function gSegX(a,b,c,d,eps){eps=eps||1e-7;const rx=b[0]-a[0],ry=b[1]-a[1],sx=d[0]-c[0],sy=d[1]-c[1],den=rx*sy-ry*sx;if(Math.abs(den)<1e-12)return null;
 const qx=c[0]-a[0],qy=c[1]-a[1],t=(qx*sy-qy*sx)/den,u=(qx*ry-qy*rx)/den;return t>eps&&t<1-eps&&u>eps&&u<1-eps?[t,u]:null}
/* ¿El anillo se corta a sí mismo? */
function gSelfX(r){const n=r.length;for(let i=0;i<n;i++){const a=r[i],b=r[(i+1)%n];for(let j=i+2;j<n;j++){if(i===0&&j===n-1)continue;if(gSegX(a,b,r[j],r[(j+1)%n]))return true}}return false}
/* Douglas-Peucker sobre una polilínea abierta */
function gDP(P,eps){if(P.length<3)return P.slice();const a=P[0],b=P[P.length-1],dx=b[0]-a[0],dy=b[1]-a[1],Lg=Math.hypot(dx,dy);let mi=0,md=-1;
 for(let i=1;i<P.length-1;i++){const d=Lg>0?Math.abs((P[i][0]-a[0])*dy-(P[i][1]-a[1])*dx)/Lg:Math.hypot(P[i][0]-a[0],P[i][1]-a[1]);if(d>md){md=d;mi=i}}
 if(md<=eps)return[a,b];return gDP(P.slice(0,mi+1),eps).slice(0,-1).concat(gDP(P.slice(mi),eps))}
/* Douglas-Peucker sobre un anillo cerrado (sin repetir el primer punto) */
function gDPring(r,eps){if(r.length<4)return r.slice();let f=0,fd=-1;for(let i=1;i<r.length;i++){const d=Math.hypot(r[i][0]-r[0][0],r[i][1]-r[0][1]);if(d>fd){fd=d;f=i}}
 const A=gDP(r.slice(0,f+1),eps),B=gDP(r.slice(f).concat([r[0]]),eps);return A.slice(0,-1).concat(B.slice(0,-1))}
/* Desplaza hacia adentro un anillo antihorario una distancia d (esquinas en inglete) */
function gInset(r,d){const n=r.length;if(n<3)return null;const out=[];
 for(let i=0;i<n;i++){const p=r[(i-1+n)%n],q=r[i],s=r[(i+1)%n],e1x=q[0]-p[0],e1y=q[1]-p[1],e2x=s[0]-q[0],e2y=s[1]-q[1],l1=Math.hypot(e1x,e1y),l2=Math.hypot(e2x,e2y);if(l1<1e-9||l2<1e-9)continue;
  const n1x=-e1y/l1,n1y=e1x/l1,n2x=-e2y/l2,n2y=e2x/l2,k=d/Math.max(1+n1x*n2x+n1y*n2y,.35);out.push([q[0]+(n1x+n2x)*k,q[1]+(n1y+n2y)*k])}
 return out.length>=3?out:null}
/* Inset validado: si se cruza o colapsa, prueba con la mitad y, si no, devuelve null */
function gInsetSafe(r,d){const A=gArea(r);if(A<=0)r=r.slice().reverse();const A0=Math.abs(gArea(r));
 for(const k of [1,.5,.25]){const q=gInset(r,d*k);if(q&&gArea(q)>.3*A0&&gArea(q)<A0&&!gSelfX(q))return q}return null}
/* Puntos de muestra dentro de un anillo (rejilla n×n) */
function gMuestras(r,n){const b=gBox(r),o=[];for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x=b[0]+(b[2]-b[0])*(i+.5)/n,y=b[1]+(b[3]-b[1])*(j+.5)/n;if(gPip(x,y,r))o.push([x,y])}return o}
/* Distancia de un punto a una polilínea (abierta o cerrada) */
function gDistPoli(x,y,P,cerrada){let m=1e18;const n=cerrada?P.length:P.length-1;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%P.length],d=gSegPt(x,y,a[0],a[1],b[0],b[1])[0];if(d<m)m=d}return m}
/* Haversine en metros */
function gHav(a,b){const R=6371008.8,t=Math.PI/180,dl=(b[0]-a[0])*t,dn=(b[1]-a[1])*t,h=Math.sin(dl/2)**2+Math.cos(a[0]*t)*Math.cos(b[0]*t)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
