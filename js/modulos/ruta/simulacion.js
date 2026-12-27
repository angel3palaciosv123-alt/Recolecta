/* ===== Simulación del recorrido =====
   Dos vistas: «mapa» (el mapa fijo con el camión de lado) y «navegación» (como Waze: el mapa gira para que
   el rumbo del camión apunte siempre hacia arriba, el camión queda fijo en la parte baja y un tablero
   muestra el viaje, la carga a bordo y el estado). */
let sim=null,simSpeed=1,navOn=false,navPref=true,hd=0;const ag=L.layerGroup().addTo(map);
const NAV_V=25,NAV_ZOOM=18;
/* rumbo en grados (0 = norte, horario) entre dos puntos [lat,lng]; null si casi coinciden */
const brg=(a,b)=>{const dx=(b[1]-a[1])*Math.cos(a[0]*Math.PI/180)*111320,dy=(b[0]-a[0])*110540;return Math.hypot(dx,dy)<.3?null:Math.atan2(dx,dy)*180/Math.PI};
const angd=(to,from)=>((to-from+540)%360)-180;
/* camión visto desde arriba: cabina al frente (arriba), tolva con el nivel de carga que sube desde atrás */
const truckTop=()=>`<svg viewBox="0 0 44 96" width="22" height="48" aria-hidden="true"><ellipse cx="22" cy="52" rx="20" ry="45" fill="#0B1F17" opacity=".22"/>
<g fill="#17221B"><rect x="2" y="14" width="5" height="16" rx="2"/><rect x="37" y="14" width="5" height="16" rx="2"/><rect x="2" y="62" width="5" height="18" rx="2"/><rect x="37" y="62" width="5" height="18" rx="2"/></g>
<rect x="7" y="36" width="30" height="56" rx="6" fill="#16A34A" stroke="#0E4D27" stroke-width="1.4"/>
<rect x="11" y="40" width="22" height="44" rx="3" fill="#F0FDF4" opacity=".92"/><rect class="tkf" x="11" y="84" width="22" height="0" rx="3" fill="#4ADE80"/>
<path d="M11 52h22M11 62h22M11 72h22" stroke="#0E4D27" stroke-width=".8" opacity=".35"/><rect x="13" y="86" width="18" height="4" rx="1.5" fill="#0E4D27"/>
<path d="M9 8q0-5 6-5h14q6 0 6 5v26H9z" fill="#15803D" stroke="#0E4D27" stroke-width="1.2"/>
<path d="M12 9q0-2.5 3-2.5h14q3 0 3 2.5v7H12z" fill="#DCFCE7"/><path d="M14 8.5h5l-3 7h-3z" fill="#fff" opacity=".6"/>
<rect x="16" y="22" width="12" height="5" rx="2.5" fill="#F59E0B" class="tkb"/><circle cx="13" cy="4.5" r="2" fill="#FEF3C7"/><circle cx="31" cy="4.5" r="2" fill="#FEF3C7"/><rect x="10" y="92" width="6" height="2.5" rx="1" fill="#DC2626"/><rect x="28" y="92" width="6" height="2.5" rx="1" fill="#DC2626"/></svg>`;
const sideIcon=()=>L.divIcon({className:'',html:'<div class="tk">'+truck(calc().occ)+'</div>',iconSize:[64,29],iconAnchor:[32,22]});
const navIcon=()=>L.divIcon({className:'',html:'<div class="tkn"><div class="tkr">'+truckTop()+'</div></div>',iconSize:[22,48],iconAnchor:[11,24]});

function simUI(){const b=$('#spb'),t=$('#spt');if(!sim||!b)return;const c=calc();b.style.width=sim.prog*100+'%';t.textContent=sim.prog>=1?'Jornada completada: '+fmt(c.km,2)+' km':`${sim.bd[sim.cur].name} · ${fmt(sim.prog*c.km,2)} de ${fmt(c.km,2)} km · ${fmt(sim.prog*c.tot)} de ${fmt(c.tot)} min (simulado)`}
/* posición a la distancia d desde el inicio (m) */
function simAt(d){const n=sim.pts.length;let j=Math.min(sim.i,n-2);while(j<n-2&&sim.cum[j+1]<d)j++;const a=sim.pts[j],b=sim.pts[j+1],sg=sim.cum[j+1]-sim.cum[j],f=sg?Math.max(0,Math.min(1,(d-sim.cum[j])/sg)):0;return{p:[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],j,f}}

function simPlay(){if(sim&&!sim.playing&&sim.prog<1){sim.playing=true;sim.last=performance.now();sim.raf=requestAnimationFrame(simTick);navBtn();return renderPanel()}
 const ts=S.trips.filter(t=>t.route);if(!ts.length)return toast('Primero trace la ruta con «Trazar recolección».');
 simStop();if(isMob())mapPanel(false);const pts=[],typ=[],sv=[],bd=[];
 /* tipo de cada tramo (svc/dh/acc) y metros recolectados acumulados dentro de cada viaje, para calcular la carga a bordo */
 ts.forEach(t=>{const st=pts.length,sg=t.route.segs;let acc=0;
  const feed=(ps,ty)=>ps.forEach(p=>{const n=pts.length;if(n){const q=pts[n-1];if(q[0]===p[0]&&q[1]===p[1])return;const l=map.distance(q,p);typ.push(n-1<st?'dh':ty);if(n-1>=st&&ty==='svc')acc+=l}pts.push(p);sv.push(n>st?acc:0)});
  if(sg)sg.forEach(s=>feed(s.pts,s.t));else feed(t.route.alts[t.route.sel].coords,'man');
  bd.push({s:st,e:pts.length-1,color:t.color,name:t.name,kg:t.route.kg||0,svc:acc,auto:!!sg})});
 if(pts.length<2)return toast('La ruta no tiene recorrido para simular.');
 const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+map.distance(pts[i-1],pts[i]));
 const cc=calc();
 sim={pts,typ,sv,cum,bd,total:cum.at(-1),prog:0,i:0,cur:0,playing:true,last:performance.now(),cap:cc.usable||0,vc:+S.vcol>0?+S.vcol:8,vel:cc.v&&has(cc.v.vel)?+cc.v.vel:25,tb:0};
 sim.tr=bd.map(x=>L.polyline([],{color:x.color,weight:5,opacity:.95}).addTo(ag));
 sim.mk=L.marker(pts[0],{icon:navIcon(),zIndexOffset:1000,interactive:false}).addTo(ag);sim.fill=sim.mk.getElement()&&sim.mk.getElement().querySelector('.tkf');{const b1=brg(pts[0],pts[1]);sim.tb=b1==null?0:b1;const r=sim.mk.getElement()&&sim.mk.getElement().querySelector('.tkr');if(r)r.style.transform=`rotate(${sim.tb.toFixed(1)}deg)`}
 hudBuild();
 if(navPref)navEnter();else map.setView(pts[0],Math.max(map.getZoom(),17));
 sim.raf=requestAnimationFrame(simTick);renderPanel()}

function simTick(n){if(!sim||!sim.playing)return;const dt=Math.min(.1,(n-sim.last)/1000);sim.last=n;
 const adv=navOn?NAV_V*simSpeed*dt:sim.total/Math.max(14,Math.min(100,sim.total/1000*6))*simSpeed*dt;sim.prog=Math.min(1,sim.prog+adv/sim.total);
 const d=sim.prog*sim.total;while(sim.i<sim.pts.length-2&&sim.cum[sim.i+1]<d)sim.i++;const a=sim.pts[sim.i],b=sim.pts[sim.i+1],sg=sim.cum[sim.i+1]-sim.cum[sim.i],f=sg?(d-sim.cum[sim.i])/sg:0,pos=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
 sim.mk.setLatLng(pos);
 sim.cur=Math.max(0,sim.bd.findIndex(x=>sim.i<=x.e));for(let k=0;k<=sim.cur;k++){const x=sim.bd[k];sim.tr[k].setLatLngs(sim.pts.slice(x.s,Math.min(sim.i,x.e)+1).concat(k==sim.cur?[pos]:[]))}
 if(navOn)navFrame(pos,d,dt,a,b,f);
 else{const sb=brg(a,b);if(sb!=null)sim.tb=(sim.tb+angd(sb,sim.tb)*Math.min(1,dt*9)+360)%360;const r=sim.mk.getElement()&&sim.mk.getElement().querySelector('.tkr');if(r)r.style.transform=`rotate(${sim.tb.toFixed(1)}deg)`;map.panTo(pos,{animate:false});hudUpdate(pos,d,a,b,f)}
 simUI();
 if(sim.prog>=1){sim.playing=false;if(navOn){navExit();toast('Jornada completada.')}renderPanel();simUI()}else sim.raf=requestAnimationFrame(simTick)}
function simPause(){if(sim&&sim.playing){sim.playing=false;cancelAnimationFrame(sim.raf);navBtn();renderPanel()}}
function simStop(){if(sim)cancelAnimationFrame(sim.raf);navExit();hudOff();sim=null;ag.clearLayers();renderPanel()}

/* ---------- Vista de navegación ---------- */
const NAV_IX=['dragging','scrollWheelZoom','doubleClickZoom','touchZoom','boxZoom','keyboard'];
function navLayout(){const w=$('#mapw'),W=w.clientWidth,H=w.clientHeight,D=Math.ceil(Math.hypot(W,1.32*H))+8,m=$('#map');
 /* el mapa es un cuadrado centrado en el camión, que queda a dos tercios de la altura; así, al girarlo, no se ven bordes vacíos */
 m.style.width=m.style.height=D+'px';m.style.left=(W/2-D/2)+'px';m.style.top=(H*.66-D/2)+'px';m.style.transformOrigin='50% 50%';map.invalidateSize({animate:false,pan:false})}
function hudBuild(){const nv=$('#nav');nv.hidden=false;nv.classList.toggle('m-nav',navOn);nv.innerHTML=`<div class="nvtop"><div class="nvt"><i id="nvdot"></i><b id="nvname"></b></div><div id="nvst"></div><div class="bar2"><i id="nvbar"></i></div><small id="nvkm"></small></div>
<div class="nvside"><div class="nvcomp" id="nvcomp" title="Norte"><span>N</span></div><button class="nvz" id="nvzi" aria-label="Acercar">＋</button><button class="nvz" id="nvzo" aria-label="Alejar">−</button></div>
<div class="nvbot"><div class="nvld"><div class="nvkg"><b id="nvkg">0</b><span>kg a bordo</span></div><div class="nvocc"><i id="nvoc"></i></div><small id="nvpct"></small></div><div class="nvbt"><button class="b p" id="nvpl"></button><select id="nvsp" aria-label="Velocidad">${[1,2,4,8,16].map(x=>`<option value="${x}" ${x==simSpeed?'selected':''}>x${x}</option>`).join('')}</select><button class="b" id="nvmap"></button><button class="b x" id="nvstop">Detener</button></div></div>`;
 $('#nvpl').onclick=()=>sim&&(sim.playing?simPause():simPlay());$('#nvsp').onchange=e=>{simSpeed=+e.target.value};
 $('#nvzi').onclick=()=>map.setZoom(Math.min(map.getMaxZoom(),map.getZoom()+1),{animate:false});$('#nvzo').onclick=()=>map.setZoom(Math.max(15,map.getZoom()-1),{animate:false});
 $('#nvmap').onclick=()=>setNav(!navOn);$('#nvstop').onclick=simStop;navBtn()}
function hudOff(){const nv=$('#nav');nv.hidden=true;nv.innerHTML='';nv.classList.remove('m-nav')}
function navEnter(){if(!sim||navOn)return;navOn=true;const w=$('#mapw'),nv=$('#nav');w.classList.add('nav');NAV_IX.forEach(k=>map[k]&&map[k].disable());navLayout();
 nv.classList.add('m-nav');
 sim.mk.setIcon(navIcon());sim.fill=sim.mk.getElement().querySelector('.tkf');
 const ah=simAt(sim.prog*sim.total+30),p0=sim.pts[sim.i],b0=brg(p0,ah.p);hd=b0==null?0:b0;sim.tb=hd;
 map.setView(p0,NAV_ZOOM,{animate:false});$('#map').style.transform=`rotate(${-hd}deg)`;navBtn();navFrame(p0,sim.prog*sim.total,.016,sim.pts[sim.i],sim.pts[Math.min(sim.i+1,sim.pts.length-1)],0)}
function navExit(){if(!navOn)return;navOn=false;const w=$('#mapw'),m=$('#map');w.classList.remove('nav');$('#nav').classList.remove('m-nav');
 ['width','height','left','top','transform','transformOrigin'].forEach(k=>m.style[k]='');NAV_IX.forEach(k=>map[k]&&map[k].enable());map.invalidateSize({animate:false});
 if(sim&&sim.mk){sim.mk.setIcon(navIcon());sim.fill=sim.mk.getElement().querySelector('.tkf');const r=sim.mk.getElement().querySelector('.tkr');if(r)r.style.transform=`rotate(${sim.tb.toFixed(1)}deg)`}navBtn()}
function setNav(v){navPref=!!v;if(!sim)return;if(navPref)navEnter();else{navExit();map.panTo(sim.mk.getLatLng(),{animate:false})}}
function navBtn(){const b=$('#nvpl');if(b&&sim)b.textContent=sim.playing?'Pausa':'Continuar';const m=$('#nvmap');if(m)m.textContent=navOn?'Vista mapa':'Vista navegación'}
/* cada cuadro: gira el mapa hacia el rumbo, mueve el centro al camión y actualiza el tablero */
function navFrame(pos,d,dt,a,b,f){
 const ah=simAt(d+30),tg=brg(pos,ah.p);if(tg!=null)hd=(hd+angd(tg,hd)*Math.min(1,dt*3.2)+360)%360;
 const sb=brg(a,b);if(sb!=null)sim.tb=(sim.tb+angd(sb,sim.tb)*Math.min(1,dt*9)+360)%360;
 $('#map').style.transform=`rotate(${-hd.toFixed(2)}deg)`;map.panTo(pos,{animate:false});
 const el=sim.mk.getElement(),r=el&&el.querySelector('.tkr');if(r)r.style.transform=`rotate(${sim.tb.toFixed(1)}deg)`;
 hudUpdate(pos,d,a,b,f)}
function hudUpdate(pos,d,a,b,f){
 const x=sim.bd[sim.cur],i=sim.i,svNow=sim.sv[i]+((i+1<=x.e?sim.sv[i+1]:sim.sv[i])-sim.sv[i])*f,kg=x.auto&&x.svc>0?x.kg*Math.min(1,svNow/x.svc):0,pc=sim.cap>0?Math.min(100,kg/sim.cap*100):0,ty=sim.typ[i];
 const st=ty==='svc'?'Recolectando':ty==='dh'?'Desplazamiento sin recolectar':ty==='acc'?(sim.sv[i]>0?'Hacia la disposición final':'Saliendo hacia el sector'):'En ruta',
  v=ty==='svc'?sim.vc:sim.vel,tr=(sim.cum[Math.min(x.e,sim.cum.length-1)]-sim.cum[x.s]),dn=Math.max(0,d-sim.cum[x.s]);
 const set=(id,t)=>{const e=$('#'+id);if(e&&e.textContent!==t)e.textContent=t};
 const dot=$('#nvdot');if(dot)dot.style.background=x.color;set('nvname',x.name);set('nvst',st+' · '+Math.round(v)+' km/h');set('nvkm',`${fmt(dn/1000,2)} de ${fmt(tr/1000,2)} km del viaje`);set('nvkg',fmt(kg,0));set('nvpct',sim.cap>0?`${fmt(pc,0)} % de la capacidad útil`:'');
 const bar=$('#nvbar');if(bar)bar.style.width=(tr>0?Math.min(100,dn/tr*100):0)+'%';const oc=$('#nvoc');if(oc)oc.style.width=pc+'%';
 const cp=$('#nvcomp');if(cp)cp.style.transform=`rotate(${-hd.toFixed(1)}deg)`;
 if(sim.fill){const H=44*pc/100;sim.fill.setAttribute('y',84-H);sim.fill.setAttribute('height',H)}}
window.addEventListener('resize',()=>{if(navOn)navLayout()});
