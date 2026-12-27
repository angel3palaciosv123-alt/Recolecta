/* ===== Ruta sobre red vial (OSRM público) ===== */
let routeBusy=false;
/* flechas de sentido cada «cada» metros sobre una polilínea */
function arrows(pts,color,cada){if(ptsLen(pts)<45)return;const k=Math.cos(pts[0][0]*Math.PI/180)*111320;let acc=cada/2;
 for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=(b[1]-a[1])*k,dy=(b[0]-a[0])*110540,l=Math.hypot(dx,dy);if(l<1e-6)continue;let d=cada-acc;
  while(d<l){const f=d/l,deg=Math.atan2(dx,dy)*180/Math.PI;L.marker([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],{interactive:false,keyboard:false,icon:L.divIcon({className:'',html:`<div class="ar" style="transform:rotate(${deg.toFixed(0)}deg);border-bottom-color:${color}"></div>`,iconSize:[10,10],iconAnchor:[5,5]})}).addTo(rg);d+=cada}
  acc=l-(d-cada)}}
function drawAuto(t,k){const on=k==S.at,r=t.route;
 r.segs.forEach(s=>{if(s.t=='svc'){L.polyline(s.pts,{color:'#fff',weight:on?8:6,opacity:on?.95:.7,interactive:false}).addTo(rg);L.polyline(s.pts,{color:t.color,weight:on?4.2:3,opacity:on?1:.75,interactive:false}).addTo(rg);if(on)arrows(s.pts,t.color,130)}
  else if(s.t=='dh')L.polyline(s.pts,{color:t.color,weight:on?3:2,opacity:on?.85:.5,dashArray:'7 7',interactive:false}).addTo(rg);
  else L.polyline(s.pts,{color:'#64748B',weight:2.5,opacity:on?.9:.5,dashArray:s.est?'2 7':'10 5',interactive:false}).addTo(rg)});
 const p=t.wps[0];L.marker(p,{interactive:false,icon:L.divIcon({className:'',html:`<div class="wp" style="background:${t.color};${on?'':'opacity:.75'}">${k+1}</div>`,iconSize:[22,22],iconAnchor:[11,11]})}).addTo(rg)}
function drawRoute(){rg.clearLayers();S.trips.forEach((t,k)=>{if(t.auto&&t.route&&t.route.segs){drawAuto(t,k);return}t.wps.forEach((p,i)=>L.marker(p,{interactive:false,icon:L.divIcon({className:'',html:`<div class="wp" style="background:${t.color};${k==S.at?'':'opacity:.7'}">${i+1}</div>`,iconSize:[22,22],iconAnchor:[11,11]})}).addTo(rg));
 if(t.route)t.route.alts.forEach((x,i)=>{if(i==t.route.sel){L.polyline(x.coords,{color:'#fff',weight:6.5,opacity:.95,interactive:false}).addTo(rg);L.polyline(x.coords,{color:t.color,weight:3.2,interactive:false}).addTo(rg)}else if(k==S.at)L.polyline(x.coords,{color:'#789',weight:2,dashArray:'4 6',interactive:false}).addTo(rg)})})}
const dseg=(c,a,b)=>{const k=Math.cos(c[0]*Math.PI/180)*111320,P=(x,y)=>[(x-c[1])*k,(y-c[0])*110540],p=P(c[1],c[0]),A=P(a.lng,a.lat),B=P(b.lng,b.lat),dx=B[0]-A[0],dy=B[1]-A[1],L2=dx*dx+dy*dy;let t=L2?((p[0]-A[0])*dx+(p[1]-A[1])*dy)/L2:0;t=Math.max(0,Math.min(1,t));return Math.hypot(A[0]+t*dx-p[0],A[1]+t*dy-p[1])};
function viol(coords){const hit=[];fg.getLayers().filter(l=>l.props.tipo=='prohibida').forEach(l=>{const q=l.getLatLngs();if(coords.some(c=>q.some((_,i)=>i<q.length-1&&dseg(c,q[i],q[i+1])<15)))hit.push(l.props.nombre)});return hit}
async function doRoute(silent){const ts=S.trips.filter(t=>t.wps.length>1);if(!ts.length)return silent||toast('Agregue al menos 2 puntos a un viaje.');routeBusy=true;renderPanel();const bad=[];
 for(const t of ts){try{const q=t.wps.map(p=>p[1]+','+p[0]).join(';');const j=await(await fetch('https://router.project-osrm.org/route/v1/driving/'+q+'?overview=full&geometries=geojson&alternatives=true')).json();if(j.code!='Ok')throw new Error(j.message||j.code);
  t.route={alts:j.routes.map(x=>({dist:x.distance,dur:x.duration,coords:rv(x.geometry.coordinates)})),sel:0,snap:j.waypoints.map(w=>w.distance),at:new Date().toLocaleString('es-CO')}}catch(e){t.route=null;bad.push(t.name+': '+e.message)}}
 routeBusy=false;drawRoute();save();render();const rs=S.trips.filter(t=>t.route);if(rs.length)map.fitBounds(L.latLngBounds(rs.flatMap(t=>t.route.alts[t.route.sel].coords)));
 if(bad.length&&!silent)toast('No se pudo calcular la ruta vial:\n'+bad.join('\n')+'\nNo se muestra ningún recorrido estimado.')}
function armar(){const by=t=>fg.getLayers().filter(l=>l.props.tipo==t).map(l=>l.getLatLng());const b=by('base')[0],d=(by('disposicion')[0]||by('transferencia')[0]);
 if(!b||!d)return toast('Dibuje al menos una base operativa y un sitio de disposición (o estación de transferencia).');
 S.wps=[b,...by('punto'),d,b].map(p=>[p.lat,p.lng]);S.route=null;drawRoute();save();render()}
