/* ===== Informe en PDF =====
   Las páginas se dibujan como SVG vectorial en milímetros (A4 horizontal, 297 × 210). El mismo dibujo sirve para
   la vista previa en pantalla, para descargar el PDF (jsPDF + svg2pdf) y para imprimir. Los mapas no usan teselas:
   se dibujan con la geometría del proyecto (manzanas, viajes, calles de OSM), así el PDF es nítido y no depende de internet. */
const PW=297,PH=210,PF='Helvetica,Arial,sans-serif';
const PC={g1:'#0E4D27',g2:'#15803D',g3:'#16A34A',g4:'#4ADE80',g5:'#BBF7D0',g6:'#DCFCE7',g7:'#F0FDF4',tx:'#17221B',gr:'#64748B',ln:'#D5DCD7',rd:'#DC2626',bl:'#2563EB'};
let pgId=0;
const n2=v=>(+v).toFixed(2);
const tx=(x,y,t,o)=>{o=o||{};return `<text x="${n2(x)}" y="${n2(y)}" font-family="${PF}" font-size="${o.s||3.4}" font-weight="${o.w||400}" fill="${o.c||PC.tx}" text-anchor="${o.a||'start'}">${esc(String(t))}</text>`};
const rc=(x,y,w,h,f,o)=>{o=o||{};return `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" rx="${o.r||0}" fill="${f||'none'}"${o.st?` stroke="${o.st}" stroke-width="${o.sw||.25}"`:''}${o.op!=null?` opacity="${o.op}"`:''}/>`};
const wrapT=(t,mm,s)=>{const mx=Math.max(8,Math.floor(mm/(s*.52))),w=String(t).split(/\s+/),L=[];let c='';w.forEach(x=>{if((c+' '+x).trim().length>mx&&c){L.push(c);c=x}else c=(c+' '+x).trim()});if(c)L.push(c);return L};
const parr=(t,x,y,mm,o)=>{o=o||{};const s=o.s||3,L=wrapT(t,mm,s);return L.map((l,i)=>tx(x,y+i*(s*1.5),l,o)).join('')+'|'+L.length};
const sinTags=h=>String(h).replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/≈/g,'aprox. ').replace(/[→⇒]/g,'a').replace(/≥/g,'>=').replace(/≤/g,'<=');
const slug=t=>String(t||'proyecto').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,48)||'proyecto';

/* ---------- datos del informe ---------- */
function repDatos(){const c=calc(),sec=getSector(),f=k=>{const l=feat1(k);return l?[l.getLatLng().lat,l.getLatLng().lng]:null};
 const trips=S.trips.filter(t=>t.route).map((t,i)=>{const r=t.route,al=r.alts[r.sel||0]||r.alts[0];
  return{i,name:t.name,color:t.color,auto:!!t.auto,segs:r.segs||[{t:'svc',pts:al.coords}],mz:r.mz||[],kg:r.kg!=null?r.kg:null,dist:al.dist,dur:al.dur,svcM:r.svcM||0,dhM:r.dhM||0,accM:r.accM||0,est:(r.segs||[]).some(s=>s.est),contra:r.contra||null}});
 const per=m=>{const g=(+m.c||0)*S.hab*S.ppc;return{c:+m.c||0,hab:(+m.c||0)*S.hab,kgd:g,kgr:g*7/(+S.frec||7)}};
 const blocks=manzs().map(l=>{const m=S.mz.find(x=>x.n==l.props.mz)||{n:l.props.mz,c:0,inc:true};return Object.assign({n:l.props.mz,nombre:l.props.nombre,ring:mzRing(l).map(p=>[p.lat,p.lng]),src:m.src||'',inc:m.inc!==false},per(m))});
 const mzSin=S.mz.filter(m=>!blocks.some(b=>b.n==m.n)).map(m=>Object.assign({n:m.n,nombre:'Manzana '+m.n,ring:null,src:m.src||'',inc:m.inc!==false},per(m)));
 return{c,p:S.proj,v:c.v,trips,blocks,rows:blocks.concat(mzSin).sort((a,b)=>a.n-b.n),sec:sec?secRing(sec):null,base:f('base'),disp:f('disposicion'),trans:f('transferencia'),
  pro:fg.getLayers().filter(l=>l.props.tipo=='prohibida').map(l=>l.getLatLngs().map(p=>[p.lat,p.lng])),roads:DET?DET.roads:[],blds:DET?DET.blds:[],fecha:new Date().toLocaleDateString('es-CO',{day:'2-digit',month:'long',year:'numeric'})}}

/* ---------- mapa vectorial ---------- */
function mapaSVG(D,box,o){o=o||{};const hi=o.hi!=null?D.trips[o.hi]:null,show=hi?[hi]:D.trips,id='cp'+(++pgId);
 /* extensión: lo que se quiere ver (viaje resaltado o todos) */
 const pts=[];show.forEach(t=>t.segs.forEach(s=>s.pts.forEach(p=>pts.push(p))));if(!hi&&D.sec)D.sec.forEach(p=>pts.push(p));D.blocks.forEach(b=>{if(b.ring&&(!hi||hi.mz.includes(b.n)))b.ring.forEach(p=>pts.push(p))});[D.base,D.disp].forEach(p=>p&&pts.push(p));
 if(!pts.length)return{svg:rc(box.x,box.y,box.w,box.h,'#F7FAF8',{st:PC.ln,r:2})+tx(box.x+box.w/2,box.y+box.h/2,'Sin geometría para dibujar',{a:'middle',c:PC.gr}),leg:null};
 const la=pts.reduce((a,p)=>a+p[0],0)/pts.length,ln=pts.reduce((a,p)=>a+p[1],0)/pts.length,kx=Math.cos(la*Math.PI/180)*111320,ky=110540,X=p=>(p[1]-ln)*kx,Y=p=>-(p[0]-la)*ky;
 let x0=1e12,x1=-1e12,y0=1e12,y1=-1e12;pts.forEach(p=>{const x=X(p),y=Y(p);if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y});
 const pad=Math.max(40,(Math.max(x1-x0,y1-y0))*.04);x0-=pad;x1+=pad;y0-=pad;y1+=pad;
 const bw=Math.max(1,x1-x0),bh=Math.max(1,y1-y0),s=Math.min((box.w-4)/bw,(box.h-4)/bh),ox=box.x+(box.w-bw*s)/2,oy=box.y+(box.h-bh*s)/2;
 const P=p=>[ox+(X(p)-x0)*s,oy+(Y(p)-y0)*s],inb=q=>q[0]>=box.x-30&&q[0]<=box.x+box.w+30&&q[1]>=box.y-30&&q[1]<=box.y+box.h+30;
 const path=(arr,cl)=>{let d='',last=null;arr.forEach(p=>{const q=P(p);if(last&&Math.abs(q[0]-last[0])<.12&&Math.abs(q[1]-last[1])<.12)return;d+=(d?'L':'M')+n2(q[0])+' '+n2(q[1]);last=q});return d?d+(cl?'Z':''):''};
 let g='';
 if(D.sec)g+=`<path d="${path(D.sec,true)}" fill="${PC.g7}" fill-opacity=".55" stroke="${PC.g2}" stroke-width=".45" stroke-dasharray="2 1.3"/>`;
 /* calles de contexto (OpenStreetMap), si están cargadas */
 if(D.roads.length&&o.calles!==false){let mayor='',menor='';D.roads.forEach(r=>{const q=r.g.map(P);if(!q.some(inb))return;const d=path(r.g);if(!d)return;if(/^(motorway|trunk|primary|secondary|tertiary)/.test(r.hw||''))mayor+=d;else menor+=d});
  g+=`<path d="${menor}" fill="none" stroke="#CBD5D0" stroke-width=".28" stroke-linecap="round" stroke-linejoin="round"/><path d="${mayor}" fill="none" stroke="#B6C2BB" stroke-width=".6" stroke-linecap="round" stroke-linejoin="round"/>`}
 /* manzanas */
 const ctr=ring=>{let a=0,cx=0,cy=0;for(let i=0;i<ring.length;i++){const p=P(ring[i]),q=P(ring[(i+1)%ring.length]),w=p[0]*q[1]-q[0]*p[1];a+=w;cx+=(p[0]+q[0])*w;cy+=(p[1]+q[1])*w}return Math.abs(a)<1e-6?P(ring[0]):[cx/(3*a),cy/(3*a)]};
 D.blocks.forEach(b=>{if(!b.ring)return;const on=!hi||hi.mz.includes(b.n);g+=`<path d="${path(b.ring,true)}" fill="${on?PC.g5:PC.g6}" fill-opacity="${on?.85:.5}" stroke="#86EFAC" stroke-width=".25"/>`});
 /* viviendas identificadas (edificaciones de OSM dentro de cada manzana) */
 if(o.puntos!==false&&D.blds.length){let n=0,ds='';const bb=D.blocks.filter(b=>b.ring&&(!hi||hi.mz.includes(b.n))).map(b=>{const la2=b.ring.map(p=>p[0]),lo=b.ring.map(p=>p[1]);return[Math.min(...la2),Math.max(...la2),Math.min(...lo),Math.max(...lo),b.ring]});
  for(const e of D.blds){const p=e.c;for(const k of bb){if(p[0]>=k[0]&&p[0]<=k[1]&&p[1]>=k[2]&&p[1]<=k[3]&&gPip(p[0],p[1],k[4])){const q=P(p);ds+=`<circle cx="${n2(q[0])}" cy="${n2(q[1])}" r=".42"/>`;n++;break}}if(n>6000)break}
  g+=`<g fill="${PC.g1}" stroke="#fff" stroke-width=".12">${ds}</g>`}
 /* numeración de manzanas */
 if(o.etiquetas!==false)D.blocks.forEach(b=>{if(!b.ring)return;const on=!hi||hi.mz.includes(b.n);if(!on)return;const q=b.ring.map(P),w=Math.max(...q.map(a=>a[0]))-Math.min(...q.map(a=>a[0])),h=Math.max(...q.map(a=>a[1]))-Math.min(...q.map(a=>a[1]));if(Math.min(w,h)<(o.viv?9:5))return;const c=ctr(b.ring);
  g+=`<rect x="${n2(c[0]-(o.viv?4.6:2.6))}" y="${n2(c[1]-(o.viv?3.4:1.9))}" width="${o.viv?9.2:5.2}" height="${o.viv?6.8:3.8}" rx="1" fill="#fff" fill-opacity=".86"/>`+tx(c[0],c[1]+(o.viv?-.5:.9),b.n,{s:o.viv?2.7:2.3,w:700,c:PC.g1,a:'middle'})+(o.viv?tx(c[0],c[1]+2.4,b.c+' viv',{s:1.9,c:PC.gr,a:'middle'}):'')});
 D.pro.forEach(l=>{g+=`<path d="${path(l)}" fill="none" stroke="${PC.rd}" stroke-width=".7" stroke-dasharray="1.6 1" stroke-linecap="round"/>`});
 /* viajes: los no resaltados quedan al fondo */
 const ord=D.trips.map((t,i)=>i).sort((a,b)=>(hi?(D.trips[a]===hi)-(D.trips[b]===hi):0)),paso=17;let fl='';
 ord.forEach(i=>{const t=D.trips[i],on=!hi||t===hi,k=on?1:.22;
  t.segs.forEach(sg=>{const d=path(sg.pts);if(!d)return;
   if(sg.t==='svc'){g+=`<path d="${d}" fill="none" stroke="#fff" stroke-width="${on?1.9:1.5}" stroke-linecap="round" stroke-linejoin="round" opacity="${on?.95:.4}"/><path d="${d}" fill="none" stroke="${t.color}" stroke-width="${on?1.05:.8}" stroke-linecap="round" stroke-linejoin="round" opacity="${k}"/>`;
    if(on&&o.flechas!==false){const q=sg.pts.map(P);let acc=paso/2;for(let j=1;j<q.length;j++){const a=q[j-1],b=q[j],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<1e-6)continue;let d0=paso-acc;while(d0<L){const u=dx/L,v=dy/L,px=a[0]+u*d0,py=a[1]+v*d0;
      fl+=`<path d="M${n2(px+u*1.5)} ${n2(py+v*1.5)}L${n2(px-u*.9-v*1.05)} ${n2(py-v*.9+u*1.05)}L${n2(px-u*.9+v*1.05)} ${n2(py-v*.9-u*1.05)}Z" fill="${t.color}" stroke="#fff" stroke-width=".22" stroke-linejoin="round"/>`;d0+=paso}acc=L-(d0-paso)}}}
   else if(sg.t==='dh')g+=`<path d="${d}" fill="none" stroke="${t.color}" stroke-width=".5" stroke-dasharray="1.8 1.2" stroke-linecap="round" opacity="${on?.85:.3}"/>`;
   else g+=`<path d="${d}" fill="none" stroke="#64748B" stroke-width=".45" stroke-dasharray=".4 1.1" stroke-linecap="round" opacity="${on?.9:.35}"/>`})});
 g+=fl;
 /* inicio de cada viaje y puntos fijos */
 const mk=(p,t,c,sh)=>{if(!p)return '';const q=P(p);return (sh=='sq'?`<rect x="${n2(q[0]-2.4)}" y="${n2(q[1]-2.4)}" width="4.8" height="4.8" rx="1.1" fill="${c}" stroke="#fff" stroke-width=".4"/>`:`<circle cx="${n2(q[0])}" cy="${n2(q[1])}" r="2.4" fill="${c}" stroke="#fff" stroke-width=".4"/>`)+tx(q[0],q[1]+1.05,t,{s:3,w:700,c:'#fff',a:'middle'})};
 g+=mk(D.base,'B',PC.g1,'sq')+mk(D.disp,'D',PC.bl,'sq')+mk(D.trans,'T','#D97706','sq');
 show.forEach(t=>{const sv=t.segs.find(x=>x.t==='svc')||t.segs[0];if(sv&&sv.pts.length){const q=P(sv.pts[0]);g+=`<circle cx="${n2(q[0])}" cy="${n2(q[1]+4.6)}" r="2.3" fill="${t.color}" stroke="#fff" stroke-width=".4"/>`+tx(q[0],q[1]+5.6,t.i+1,{s:2.8,w:700,c:'#fff',a:'middle'})}});
 /* escala y norte */
 const nice=[5,10,20,25,50,100,200,250,500,1000,2000,5000],tgt=34/s,L0=nice.filter(v=>v<=tgt).pop()||nice[0],bl=L0*s,sx=box.x+4,sy=box.y+box.h-6;
 const sc=`<g>${rc(sx,sy,bl/2,1.5,PC.tx)}${rc(sx+bl/2,sy,bl/2,1.5,'#fff',{st:PC.tx,sw:.25})}${tx(sx,sy-1.2,'0',{s:2.4})}${tx(sx+bl,sy-1.2,(L0>=1000?L0/1000+' km':L0+' m'),{s:2.4,a:'end'})}</g>`;
 const nx=box.x+box.w-8,ny=box.y+9,nr=`<g><path d="M${n2(nx)} ${n2(ny-5)}L${n2(nx+2.6)} ${n2(ny+2.4)}L${n2(nx)} ${n2(ny+.8)}L${n2(nx-2.6)} ${n2(ny+2.4)}Z" fill="${PC.g1}"/>${tx(nx,ny+6.4,'N',{s:3,w:700,a:'middle',c:PC.g1})}</g>`;
 const svg=`<clipPath id="${id}"><rect x="${n2(box.x)}" y="${n2(box.y)}" width="${n2(box.w)}" height="${n2(box.h)}" rx="2"/></clipPath>${rc(box.x,box.y,box.w,box.h,'#F7FAF8',{r:2})}<g clip-path="url(#${id})">${g}</g>${rc(box.x,box.y,box.w,box.h,'none',{r:2,st:PC.ln,sw:.35})}<g>${rc(sx-1.5,sy-4.2,bl+3,7.4,'#fff',{r:1,op:.8})}</g>${sc}${nr}`;
 return{svg}}

/* ---------- páginas ---------- */
const pgHead=(t,sub)=>rc(0,0,PW,19,PC.g1)+rc(0,17.2,PW,1.8,PC.g4)+tx(10,10.6,t,{s:5.4,w:700,c:'#fff'})+(sub?tx(10,15.2,sub,{s:2.9,c:PC.g5}):'')+tx(PW-10,10.6,'Recolecta',{s:4.6,w:700,c:PC.g4,a:'end'})+tx(PW-10,15.2,'Atlas de microrrutas',{s:2.7,c:PC.g5,a:'end'});
const pgFoot=D=>`<line x1="10" y1="201" x2="${PW-10}" y2="201" stroke="${PC.ln}" stroke-width=".3"/>`+tx(10,206,'Recolecta · '+D.p.name+' · '+D.p.muni+', '+D.p.dep,{s:2.5,c:PC.gr})+tx(PW-10,206,'Página %%P%% de %%N%%',{s:2.5,c:PC.gr,a:'end'});
const pgWrap=(inner)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PW} ${PH}" width="${PW}mm" height="${PH}mm">${rc(0,0,PW,PH,'#fff')}${inner}</svg>`;
const kv=(x,y,w,rows,o)=>{o=o||{};let s='',yy=y;rows.forEach((r,i)=>{s+=(i%2==0?rc(x,yy-3.7,w,5.4,PC.g7):'')+tx(x+2,yy,r[0],{s:3,c:PC.gr})+tx(x+w-2,yy,r[1],{s:3.1,w:700,a:'end'});yy+=5.4});return s};
const tile=(x,y,w,h,v,l,c)=>rc(x,y,w,h,'#fff',{r:2.5,st:PC.ln,sw:.3})+rc(x,y+2,1.4,h-4,c||PC.g3,{r:.7})+tx(x+5,y+h/2+.4,v,{s:6,w:700,c:PC.g1})+tx(x+5,y+h-3.4,l,{s:2.7,c:PC.gr});

function pgPortada(D){const c=D.c,v=D.v,nT=D.trips.length,km=D.trips.reduce((a,t)=>a+t.dist,0)/1000,tot=D.trips.reduce((a,t)=>a+t.dur,0)/60;
 const tr=truck(c.occ||60).replace(/^<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'').replace(/letter-spacing="[^"]*"/g,'');
 let s=rc(0,0,PW,70,PC.g1)+`<circle cx="262" cy="8" r="52" fill="${PC.g2}" opacity=".5"/><circle cx="292" cy="62" r="34" fill="${PC.g3}" opacity=".35"/>`+rc(0,68,PW,2.4,PC.g4)
  +tx(12,18,'RECOLECTA',{s:4,w:700,c:PC.g4})+tx(12,32,'Memoria de diseño de microrrutas',{s:9.4,w:700,c:'#fff'})+tx(12,41,'de recolección de residuos sólidos',{s:9.4,w:700,c:'#fff'})
  +tx(12,52,D.p.name,{s:4.6,w:700,c:PC.g5})+tx(12,58.4,D.p.muni+', '+D.p.dep+(D.p.resp?'  ·  Responsable: '+D.p.resp:'')+'  ·  '+D.fecha,{s:3.3,c:PC.g6})
  +`<g transform="translate(212 30) scale(.27)">${tr}</g>`;
 const T=[[fmt(D.blocks.length||S.mz.length),'Manzanas'],[fmt(c.viv),'Viviendas'],[fmt(c.pob),'Habitantes'],[fmt(c.G,1)+' kg','Generación por día'],[String(nT||'-'),'Viajes'],[km?fmt(km,1)+' km':'-','Recorrido total']];
 T.forEach((t,i)=>{s+=tile(10+i*46.2,78,43,19,t[0],t[1],i%2?PC.g4:PC.g3)});
 s+=tx(10,108,'Parámetros de diseño',{s:4.4,w:700,c:PC.g1})+rc(10,109.4,128,.6,PC.g3);
 s+=kv(10,116,128,[['Habitantes por vivienda',S.hab],['Producción per cápita (PPC)',S.ppc+' kg/hab/día'],['Conteo de viviendas',S.met=='frente'?'Por frente ('+FR()+' m por vivienda)':'Edificaciones de OpenStreetMap'],['Frecuencia de recolección',S.frec+' por semana'],['Límite de capacidad del camión',S.lim+' %'],['Ancho de vía supuesto',S.calle+' m'],['Vehículo',v?v.placa+' · '+(c.cap?fmt(c.cap)+' kg':'sin capacidad'):'Sin vehículo'],['Carga por recolección',fmt(c.Gcol,1)+' kg']]);
 s+=tx(150,108,'Resultados',{s:4.4,w:700,c:PC.g1})+rc(150,109.4,137,.6,PC.g3);
 s+=kv(150,116,137,[['Viajes trazados',nT?String(nT):'Sin trazar'],['Distancia total',km?fmt(km,2)+' km':'-'],['Tiempo de conducción',tot?fmt(tot)+' min':'-'],['Calles recolectadas',S.plan?fmt(S.plan.reqM/1000,2)+' km':'-'],['Carga máxima de un viaje',c.cap&&c.perTrip?fmt(c.perTrip)+' kg ('+fmt(c.occ,1)+' %)':'-'],['Combustible estimado',c.L!=null?fmt(c.L,1)+' L':'Sin rendimiento'],['Costo de combustible',c.cost!=null?'$ '+fmt(c.cost):'-']]);
 const al=alertas(c).slice(0,4);let y=170;if(al.length){s+=tx(10,y,'Observaciones',{s:4,w:700,c:PC.g1});y+=6;al.forEach(a=>{if(y>190)return;const r=parr(sinTags(a[1]),16,y,266,{s:2.9}),i=r.lastIndexOf('|'),sv=r.slice(0,i),nl=+r.slice(i+1);
  s+=rc(10,y-3,1.2,nl*4.4+.6,a[0]=='e'?PC.rd:a[0]=='i'?PC.g4:PC.g3,{r:.5})+sv;y+=nl*4.4+2.2})}
 return{t:'Portada y resumen',svg:s+pgFoot(D)}}

function pgRutaCompleta(D){const box={x:10,y:24,w:196,h:172},M=mapaSVG(D,box,{});let s=pgHead('Ruta completa','Todos los viajes sobre el sector de estudio · '+D.p.name)+M.svg;
 const x=212,w=75,cap=D.c.cap;s+=tx(x,28,'Viajes',{s:4.2,w:700,c:PC.g1})+rc(x,29.4,w,.5,PC.g3);let y=36;
 D.trips.forEach(t=>{s+=rc(x,y-4.2,w,11.4,PC.g7,{r:1.8})+`<circle cx="${x+4.4}" cy="${y+.6}" r="2.6" fill="${t.color}" stroke="#fff" stroke-width=".4"/>`+tx(x+4.4,y+1.6,t.i+1,{s:3,w:700,c:'#fff',a:'middle'})+tx(x+9,y,t.name,{s:3.3,w:700})+tx(x+w-2,y,fmt(t.dist/1000,2)+' km',{s:3.3,w:700,a:'end',c:PC.g1})
  +tx(x+9,y+4.6,(t.kg!=null?fmt(t.kg)+' kg':'-')+(cap&&t.kg!=null?' · '+fmt(t.kg/cap*100)+' % del camión':'')+' · '+t.mz.length+' mz',{s:2.6,c:PC.gr})+tx(x+w-2,y+4.6,fmt(t.dur/60)+' min',{s:2.6,c:PC.gr,a:'end'});y+=13.2});
 const tk=D.trips.reduce((a,t)=>a+t.dist,0)/1000,tg=D.trips.reduce((a,t)=>a+(t.kg||0),0);y+=1;s+=rc(x,y-4,w,11,PC.g1,{r:2})+tx(x+3,y+.4,'Total',{s:3.4,w:700,c:'#fff'})+tx(x+w-3,y+.4,fmt(tk,2)+' km',{s:3.4,w:700,c:PC.g4,a:'end'})+tx(x+3,y+4.8,fmt(tg)+' kg recolectados',{s:2.7,c:PC.g5});
 y+=16;s+=tx(x,y,'Convenciones',{s:4.2,w:700,c:PC.g1})+rc(x,y+1.4,w,.5,PC.g3);y+=8;
 const lg=(f,t)=>{s+=f(y)+tx(x+16,y+1,t,{s:2.8});y+=6.2};
 lg(yy=>`<line x1="${x+1}" y1="${yy}" x2="${x+12}" y2="${yy}" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/><line x1="${x+1}" y1="${yy}" x2="${x+12}" y2="${yy}" stroke="${PC.g2}" stroke-width="1.05" stroke-linecap="round"/><path d="M${x+8} ${yy-1.1}l2.4 1.1 -2.4 1.1z" fill="${PC.g2}"/>`,'Recolección (flecha = sentido)');
 lg(yy=>`<line x1="${x+1}" y1="${yy}" x2="${x+12}" y2="${yy}" stroke="${PC.g2}" stroke-width=".5" stroke-dasharray="1.8 1.2"/>`,'Desplazamiento sin recolectar');
 lg(yy=>`<line x1="${x+1}" y1="${yy}" x2="${x+12}" y2="${yy}" stroke="#64748B" stroke-width=".45" stroke-dasharray=".4 1.1" stroke-linecap="round"/>`,'Acceso a base y disposición');
 lg(yy=>`<line x1="${x+1}" y1="${yy}" x2="${x+12}" y2="${yy}" stroke="${PC.rd}" stroke-width=".7" stroke-dasharray="1.6 1"/>`,'Calle prohibida');
 lg(yy=>rc(x+1,yy-2.2,11,4.4,PC.g5,{r:1,st:'#86EFAC',sw:.25})+`<circle cx="${x+4}" cy="${yy}" r=".42" fill="${PC.g1}"/><circle cx="${x+8}" cy="${yy+.6}" r=".42" fill="${PC.g1}"/>`,'Manzana y viviendas detectadas');
 lg(yy=>rc(x+1,yy-2.4,4.8,4.8,PC.g1,{r:1.1})+tx(x+3.4,yy+1,'B',{s:3,w:700,c:'#fff',a:'middle'})+rc(x+8,yy-2.4,4.8,4.8,PC.bl,{r:1.1})+tx(x+10.4,yy+1,'D',{s:3,w:700,c:'#fff',a:'middle'}),'B = base · D = disposición final');
 return{t:'Ruta completa',svg:s+pgFoot(D)}}

function pgViaje(D,i){const t=D.trips[i],c=D.c,cap=c.cap,box={x:10,y:24,w:180,h:166},M=mapaSVG(D,box,{hi:i,viv:true});
 const mzs=D.blocks.filter(b=>t.mz.includes(b.n)),viv=mzs.reduce((a,b)=>a+b.c,0),hab=mzs.reduce((a,b)=>a+b.hab,0);
 let s=pgHead(t.name+' · '+(i+1)+' de '+D.trips.length,'Recorrido de recolección · '+D.p.name)+M.svg
  +tx(10,194.6,'Las flechas indican el sentido de recorrido; el círculo numerado marca el inicio de la recolección. Cada manzana muestra su número y sus viviendas.',{s:2.4,c:PC.gr});
 const x=196,w=91,pc=cap&&t.kg!=null?t.kg/cap*100:null;
 s+=rc(x,24,w,34,PC.g1,{r:3})+tx(x+5,34,t.kg!=null?fmt(t.kg):'-',{s:10,w:700,c:'#fff'})+tx(x+5+(t.kg!=null?String(fmt(t.kg)).length*5.2+2:8),34,'kg recolectados',{s:3,c:PC.g5});
 if(pc!=null){s+=rc(x+5,40,w-10,3.4,'#fff',{r:1.7,op:.18})+rc(x+5,40,Math.min(100,pc)/100*(w-10),3.4,PC.g4,{r:1.7});const lm=S.lim/100*(w-10);s+=`<line x1="${n2(x+5+lm)}" y1="38.4" x2="${n2(x+5+lm)}" y2="45.4" stroke="#fff" stroke-width=".5"/>`+tx(x+5,50.6,fmt(pc,1)+' % de la capacidad ('+fmt(cap)+' kg)',{s:3,c:PC.g6})+tx(x+w-5,50.6,'límite '+S.lim+' %',{s:2.6,c:PC.g5,a:'end'})}
 else s+=tx(x+5,46,'Defina la capacidad del vehículo en Flota',{s:2.8,c:PC.g5});
 s+=kv(x,67,w,[['Recolección (calles)',fmt(t.svcM/1000,2)+' km'],['Desplazamiento sin recolectar',fmt(t.dhM/1000,2)+' km'],['Acceso a base y disposición',fmt(t.accM/1000,2)+' km'+(t.est?' (est.)':'')],['Distancia total',fmt(t.dist/1000,2)+' km'],['Tiempo estimado',fmt(t.dur/60)+' min'],['Manzanas atendidas',String(mzs.length)],['Viviendas en esas manzanas',fmt(viv)],['Habitantes',fmt(hab)]]);
 let y=115;s+=tx(x,y,'Manzanas del viaje',{s:4,w:700,c:PC.g1})+rc(x,y+1.4,w,.5,PC.g3);y+=7;
 const rows=mzs.slice().sort((a,b)=>a.n-b.n),per=19,colw=w/2;s+=tx(x,y,'Mz',{s:2.6,w:700,c:PC.gr})+tx(x+colw-13,y,'Viv',{s:2.6,w:700,c:PC.gr,a:'end'})+tx(x+colw-2,y,'kg',{s:2.6,w:700,c:PC.gr,a:'end'})+tx(x+colw+3,y,'Mz',{s:2.6,w:700,c:PC.gr})+tx(x+w-13,y,'Viv',{s:2.6,w:700,c:PC.gr,a:'end'})+tx(x+w-2,y,'kg',{s:2.6,w:700,c:PC.gr,a:'end'});y+=3.8;
 rows.slice(0,per*2).forEach((b,k)=>{const cx=x+(k>=per?colw+1:0),cy=y+(k%per)*3.6;if(k%per%2==0)s+=rc(cx,cy-2.6,colw-1,3.6,PC.g7);s+=tx(cx+1.5,cy,b.n,{s:2.7,w:700})+tx(cx+colw-13,cy,fmt(b.c),{s:2.7,a:'end'})+tx(cx+colw-3,cy,fmt(b.kgr,0),{s:2.7,a:'end'})});
 if(rows.length>per*2)s+=tx(x,y+per*3.6+1.4,'… y '+(rows.length-per*2)+' más (ver tabla de manzanas)',{s:2.5,c:PC.gr});
 return{t:t.name,svg:s+pgFoot(D)}}

function pgTabla(D,rows,k,K){let s=pgHead('Manzanas y viviendas identificadas','Detalle por manzana · '+D.p.name)+tx(10,26,'Habitantes por vivienda: '+S.hab+'  ·  PPC: '+S.ppc+' kg/hab/día  ·  Frecuencia: '+S.frec+' por semana',{s:2.9,c:PC.gr});
 const cols=[['Mz',10,'start'],['Viviendas',48,'end'],['Fuente del conteo',54,'start'],['Habitantes',150,'end'],['kg por día',184,'end'],['kg por recolección',226,'end'],['Viaje(s)',234,'start']];
 s+=rc(10,29,277,6.2,PC.g1,{r:1.4});cols.forEach(c=>{s+=tx(c[1]+(c[0]=='Mz'?2:0),33.1,c[0],{s:2.9,w:700,c:'#fff',a:c[2]})});
 let y=40.4;rows.forEach((b,i)=>{if(i%2==0)s+=rc(10,y-3.5,277,4.8,PC.g7);const vj=D.trips.filter(t=>t.mz.includes(b.n)).map(t=>t.i+1).join(', ')||'-';
  s+=tx(12,y,b.n,{s:2.9,w:700})+tx(48,y,fmt(b.c),{s:2.9,a:'end'})+tx(54,y,b.src||'-',{s:2.8,c:PC.gr})+tx(150,y,fmt(b.hab),{s:2.9,a:'end'})+tx(184,y,fmt(b.kgd,1),{s:2.9,a:'end'})+tx(226,y,fmt(b.kgr,1),{s:2.9,a:'end'})+tx(234,y,vj,{s:2.9});y+=4.8});
 if(k==K-1){const tv=D.rows.reduce((a,b)=>a+b.c,0),th=D.rows.reduce((a,b)=>a+b.hab,0),tk=D.rows.reduce((a,b)=>a+b.kgd,0),tr=D.rows.reduce((a,b)=>a+b.kgr,0);s+=rc(10,y-3.5,277,5.4,PC.g1,{r:1.2})+tx(12,y,'Total',{s:3,w:700,c:'#fff'})+tx(48,y,fmt(tv),{s:3,w:700,c:'#fff',a:'end'})+tx(150,y,fmt(th),{s:3,w:700,c:'#fff',a:'end'})+tx(184,y,fmt(tk,1),{s:3,w:700,c:'#fff',a:'end'})+tx(226,y,fmt(tr,1),{s:3,w:700,c:'#fff',a:'end'})}
 return{t:'Manzanas'+(K>1?' ('+(k+1)+'/'+K+')':''),svg:s+pgFoot(D)}}

function pgNotas(D){const c=D.c;let s=pgHead('Observaciones y metodología','Alcance y supuestos del cálculo'),y=30;
 const blk=(t,items)=>{s+=tx(10,y,t,{s:4.4,w:700,c:PC.g1})+rc(10,y+1.5,277,.5,PC.g3);y+=8;items.forEach(it=>{const r=parr(it[1],17,y,262,{s:3}),i=r.lastIndexOf('|'),sv=r.slice(0,i),nl=+r.slice(i+1);s+=rc(10,y-3.2,1.3,nl*4.5+.4,it[0]=='e'?PC.rd:it[0]=='i'?PC.g4:PC.g3,{r:.6})+sv;y+=nl*4.5+2.6});y+=4};
 blk('Observaciones del algoritmo',alertas(c).map(a=>[a[0],sinTags(a[1])]));
 blk('Metodología',[['o','Manzanas: se cierran las calles de OpenStreetMap en el área de estudio y cada cara cerrada del grafo vial es una manzana (se descartan las muy pequeñas o delgadas).'],['o',S.met=='frente'?'Viviendas: el perímetro de cada manzana se divide entre el frente promedio de '+FR()+' m por vivienda.':'Viviendas: cada edificación de OpenStreetMap dentro de la manzana cuenta como una vivienda; si no hay ninguna mapeada se estima por frente.'],['o','Generación: viviendas × habitantes por vivienda × PPC. La carga por recolección es la generación diaria multiplicada por 7 y dividida entre la frecuencia semanal.'],['o','Ruta: el camión recorre todas las calles del área de estudio una vez (problema del cartero rural), excluye las calles prohibidas y parte el recorrido en viajes cuando alcanza la capacidad útil del vehículo ('+S.lim+' % de su capacidad).'],['o','Las distancias se miden sobre la geometría de las calles; los accesos a la base y a la disposición final se miden con OSRM o se estiman en línea recta por 1,3 si no hay conexión. Todos los valores son estimados y deben validarse en campo.']]);
 return{t:'Observaciones',svg:s+pgFoot(D)}}

/* arma las páginas del modo pedido: completo | ruta | viajes */
function repPaginas(modo){const D=repDatos();if(!D.trips.length)return[];const P=[];
 if(modo=='completo')P.push(pgPortada(D));
 if(modo=='completo'||modo=='ruta')P.push(pgRutaCompleta(D));
 if(modo=='completo'||modo=='viajes')D.trips.forEach((t,i)=>P.push(pgViaje(D,i)));
 if(modo=='completo'||modo=='viajes'){const per=34,K=Math.max(1,Math.ceil(D.rows.length/per));for(let k=0;k<K;k++)P.push(pgTabla(D,D.rows.slice(k*per,(k+1)*per),k,K))}
 if(modo=='completo')P.push(pgNotas(D));
 return P.map((p,i)=>({t:p.t,svg:pgWrap(p.svg.replace(/%%P%%/g,i+1).replace(/%%N%%/g,P.length))}))}

/* ---------- descarga e impresión ---------- */
const PDF_LIBS=[['https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js','https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'],['https://cdn.jsdelivr.net/npm/svg2pdf.js@2.2.3/dist/svg2pdf.umd.min.js','https://cdnjs.cloudflare.com/ajax/libs/svg2pdf.js/2.2.3/svg2pdf.umd.min.js']];
const cargaJS=us=>us.reduce((p,u)=>p.catch(()=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>no(new Error('no se pudo cargar '+u.split('/').pop()));document.head.appendChild(s)})),Promise.reject());
async function pdfLibs(){if(!(window.jspdf&&window.jspdf.jsPDF))await cargaJS(PDF_LIBS[0]);if(!(window.jspdf.jsPDF.API&&window.jspdf.jsPDF.API.svg))await cargaJS(PDF_LIBS[1])}
const PDF_NOM={completo:'informe-completo',ruta:'ruta-completa',viajes:'viajes'};
async function pdfBajar(modo){if(window.__ART)return toast('En esta versión de demostración las descargas están desactivadas. La vista previa muestra el informe tal como saldría en el PDF.',6500);
 const pg=repPaginas(modo);if(!pg.length)return toast('Primero trace la ruta en el mapa.');const w=$('#pdfwait');w.classList.add('on');
 try{await pdfLibs();const doc=new window.jspdf.jsPDF({orientation:'landscape',unit:'mm',format:'a4',compress:true}),host=document.createElement('div');host.style.cssText='position:fixed;left:-99999px;top:0;width:297mm;height:210mm';document.body.appendChild(host);
  try{for(let i=0;i<pg.length;i++){host.innerHTML=pg[i].svg;const el=host.firstElementChild;if(i)doc.addPage('a4','landscape');if(doc.svg)await doc.svg(el,{x:0,y:0,width:PW,height:PH});else await window.svg2pdf.svg2pdf(el,doc,{x:0,y:0,width:PW,height:PH})}}finally{host.remove()}
  doc.save('Recolecta-'+slug(S.proj.name)+'-'+PDF_NOM[modo]+'.pdf');toast('PDF generado: '+pg.length+' página(s).')}
 catch(e){toast('No se pudo crear el PDF ('+(e.message||e)+'). Use «Imprimir» y elija «Guardar como PDF».',7000)}
 finally{w.classList.remove('on')}}
function pdfImprimir(modo){if(window.__ART)return toast('La impresión está desactivada en esta versión de demostración.',5000);const pg=repPaginas(modo);if(!pg.length)return toast('Primero trace la ruta en el mapa.');
 let a=$('#printarea');if(!a){a=document.createElement('div');a.id='printarea';document.body.appendChild(a)}a.innerHTML=pg.map(p=>p.svg).join('');document.body.classList.add('printing');
 const fin=()=>{document.body.classList.remove('printing');a.innerHTML='';removeEventListener('afterprint',fin)};addEventListener('afterprint',fin);setTimeout(()=>print(),80)}
