/* ===== Mapa ===== */
const TIPOS={manzana:{k:'poly',c:'#16A34A',l:'Manzana'},sector:{k:'poly',c:'#15803D',l:'Área de estudio'},prohibida:{k:'line',c:'#d33',l:'Calle prohibida'},base:{k:'pt',c:'#0E4D27',l:'Base operativa'},disposicion:{k:'pt',c:'#14532D',l:'Disposición final'},transferencia:{k:'pt',c:'#65A30D',l:'Estación de transferencia'},punto:{k:'pt',c:'#15803D',l:'Punto de recolección'}};
const map=L.map('map').setView([10.4,-74.4],8);
const sat=()=>L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Esri'});
const ov=u=>L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/'+u+'/MapServer/tile/{z}/{y}/{x}',{maxZoom:19});
/* Mapas base. El predeterminado es el mapa estándar de OpenStreetMap. OSM exige que la página envíe el origen (Referer);
   se fija la política de referencia para que las teselas no se rechacen en un sitio publicado con https. */
const REF={referrerPolicy:'strict-origin-when-cross-origin'};
const osm=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',Object.assign({maxZoom:19,attribution:'© OpenStreetMap'},REF));
const carto=L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',Object.assign({subdomains:'abcd',maxZoom:20,attribution:'© OpenStreetMap · © CARTO'},REF));
const osmFr=L.tileLayer('https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png',Object.assign({subdomains:'abc',maxZoom:20,attribution:'© OpenStreetMap · OSM Francia'},REF));
const esriC=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Esri'});
const gg=l=>L.tileLayer('https://mt{s}.google.com/vt/lyrs='+l+'&x={x}&y={y}&z={z}',{subdomains:'0123',maxZoom:21,maxNativeZoom:20,attribution:'© Google'});
const bases={'Calles (OpenStreetMap)':osm,'Calles (OSM Francia)':osmFr,'Calles (CARTO)':carto,'Calles (Esri)':esriC,'Calles (Google)':gg('m'),'Satélite (Esri)':sat(),'Satélite (Google)':gg('s'),'Híbrido (Google)':gg('y'),'Híbrido (Esri)':L.layerGroup([sat(),ov('World_Transportation'),ov('World_Boundaries_and_Places')])};
osm.addTo(map);L.control.layers(bases).addTo(map);
/* si el mapa base no carga, avisa; si es el predeterminado, pasa a Esri */
{let cur=osm;map.on('baselayerchange',e=>{cur=e.layer});
 Object.values(bases).forEach(l=>{if(l.getLayers)return;let ok=0,bad=0,av=false;l.on('tileload',()=>ok++);l.on('tileerror',()=>{bad++;if(!ok&&bad>=6&&!av&&cur===l&&map.hasLayer(l)){av=true;if(l===osm){map.removeLayer(l);esriC.addTo(map);cur=esriC;toast('OpenStreetMap rechazó las teselas (se bloquean fuera de un sitio web con https). Se cambió a Esri; puede elegir otro mapa en el selector de capas.',7000)}else toast('Este mapa base no cargó (bloqueo del navegador o de la red). Elija otro en el selector de capas.',6000)}})})}
L.control.scale({imperial:false}).addTo(map);
map.on('mousemove',e=>$('#co').textContent=e.latlng.lat.toFixed(6)+', '+e.latlng.lng.toFixed(6));
const icon=c=>L.divIcon({className:'',html:`<div class="pin" style="background:${c}"></div>`,iconSize:[16,16],iconAnchor:[8,8]});
const sty=t=>({color:TIPOS[t].c,weight:t=='prohibida'?4:2,dashArray:t=='prohibida'?'6 6':null,fillOpacity:.25});
const fg=L.featureGroup().addTo(map),rg=L.featureGroup().addTo(map);
/* encuadra solo si el mapa está visible; si no, queda pendiente hasta abrir la pestaña */
let pendFit=null;function fitSafe(b,o){if(!b||!b.isValid())return;const z=map.getSize();if(z.x>50&&z.y>50)map.fitBounds(b,o);else pendFit=[b,o]}
function area(l){const r=l.getLatLngs()[0],R=6371008.8;let s=0;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];s+=(b.lng-a.lng)*Math.PI/180*(2+Math.sin(a.lat*Math.PI/180)+Math.sin(b.lat*Math.PI/180))}return Math.abs(s*R*R/2)}
function popup(l){const p=l.props,t=TIPOS[p.tipo];let h=`<b>${esc(p.nombre)}</b><br>${t.l}`;
 if(t.k=='poly')h+=`<br>Área: ${fmt(area(l)/1e4,3)} ha`;
 if(p.tipo=='manzana'&&p.mz){const m=S.mz.find(x=>x.n==p.mz);h+=m?`<br>Viviendas: ${fmt(m.c)}<br>Población: ${fmt(m.c*S.hab)} hab<br>Generación: ${fmt(calc().g(m),1)} kg/día`:'<br><i>Sin fila en la caracterización</i>'}
 if(p.tipo=='manzana'&&p.est){const e=p.est;h+=`<br><i>Estimado: ${e.f?e.f.str+' = '+e.f.tot+' viv. (frente '+FR()+' m)':''}${e.o!=null?' · OSM: '+e.o:''}</i>`}if(t.k=='pt'){const q=l.getLatLng();h+=`<br>${q.lat.toFixed(6)}, ${q.lng.toFixed(6)}`}return h+`<br><a href="#" data-ren="${L.stamp(l)}" style="color:#15803D;font-weight:600">Renombrar</a> &nbsp;·&nbsp; <a href="#" data-delf="${L.stamp(l)}" style="color:#c0392b;font-weight:600">Eliminar</a>`}
function addFeat(l,p){l.props=p;const k=TIPOS[p.tipo].k;if(k=='pt')l.setIcon(icon(TIPOS[p.tipo].c));else l.setStyle(sty(p.tipo));l.bindPopup(()=>popup(l));fg.addLayer(l);if(!LV(p.tipo))map.removeLayer(l)}
const serFeats=()=>fg.getLayers().map(l=>{const g=l.toGeoJSON();g.properties=l.props;return g});
const rv=a=>a.map(c=>[c[1],c[0]]);
S.feats.forEach(g=>{const c=g.geometry.coordinates,t=g.geometry.type;addFeat(t=='Point'?L.marker([c[1],c[0]]):t=='LineString'?L.polyline(rv(c)):L.polygon(rv(c[0])),g.properties)});
if(fg.getLayers().length)fitSafe(fg.getBounds());
map.addControl(new L.Control.Draw({draw:false,edit:{featureGroup:fg}}));
let act=null,routeMode=false,meas=null;
function startDraw(t){if(act)act.disable();routeMode=false;clickMode=false;const k=TIPOS[t].k,o={shapeOptions:sty(t)};
 act=k=='poly'?new L.Draw.Polygon(map,o):k=='line'?new L.Draw.Polyline(map,o):new L.Draw.Marker(map,{icon:icon(TIPOS[t].c)});act.tipo=t;act.enable();renderPanel()}
const nextMz=()=>(S.mz.reduce((a,m)=>Math.max(a,+m.n||0),0))+1,nextN=t=>fg.getLayers().filter(l=>l.props.tipo==t).length+1;
map.on('draw:created',async e=>{const t=act.tipo,lay=e.layer,p={tipo:t};
 const nm=t=='sector'?'Área de estudio':t=='manzana'?'Manzana '+nextMz():TIPOS[t].l+(nextN(t)>1?' '+nextN(t):'');
 const fl=[{k:'nombre',l:'Nombre',v:nm}];if(t=='manzana')fl.push({k:'mz',l:'N.º de manzana (el de la tabla de caracterización)',v:nextMz(),type:'number'});
 const r=await ask('Nuevo elemento · '+TIPOS[t].l,fl);if(!r)return;
 p.nombre=r.nombre||nm;
 if(t=='manzana'){p.mz=r.mz||null;const ef=estFrente(lay);p.est={f:{str:ef.str,tot:ef.tot,dim:ef.dim}};if(p.mz&&!S.mz.find(x=>x.n==p.mz)){S.mz.push({n:p.mz,t:ef.str,c:ef.tot,inc:true,src:'Estimado por frente'});S.mz.sort((a,b)=>a.n-b.n)}}
 if(t=='sector')fg.getLayers().filter(l=>l.props.tipo=='sector').forEach(l=>fg.removeLayer(l));
 addFeat(lay,p);save();render();if(t=='sector')autoSector();else if(['prohibida','base','disposicion','transferencia','manzana'].includes(t))retrazar()});
/* Al dibujar el área de estudio: detecta manzanas, arma viajes y calcula la ruta */
async function autoSector(){const sc=fg.getLayers().filter(l=>l.props.tipo=='sector').pop(),cen=(sc?sc.getBounds():map.getBounds()).getCenter();
 await detectar();if(!S.mz.some(m=>m.auto))return;
 fg.getLayers().filter(l=>['base','disposicion'].includes(l.props.tipo)&&map.distance(l.getLatLng(),cen)>2500).forEach(l=>fg.removeLayer(l));
 const ok=k=>fg.getLayers().some(l=>l.props.tipo==k);
 if(!ok('base')||!ok('disposicion')){S.trips=[{name:'Viaje 1',color:'#14532D',wps:[],route:null}];S.at=0;drawRoute();save();render();
  return toast('Se detectaron '+S.mz.filter(m=>m.auto).length+' manzanas.\nAhora marque la Base operativa y la Disposición final (＋ Agregar) y el algoritmo trazará la ruta.')}
 await trazar(true,true)}
map.on('draw:edited',()=>{save();render();retrazar()});map.on('draw:deleted',()=>syncDel());
map.on('click',e=>{
 if(clickMode){addBlockAt(e.latlng);return}
 if(meas){meas.push(e.latlng);L.circleMarker(e.latlng,{radius:3,color:'#15803D'}).addTo(rg.mg||(rg.mg=L.layerGroup().addTo(map)));let d=0;meas.forEach((p,i)=>{if(i)d+=map.distance(meas[i-1],p)});$('#mres').textContent=' '+fmt(d,1)+' m ('+fmt(d/1000,3)+' km)';return}
 if(routeMode){S.wps.push([e.latlng.lat,e.latlng.lng]);S.route=null;drawRoute();save();render()}});
$('#meas').onclick=()=>{if(meas){meas=null;rg.mg&&rg.mg.clearLayers();$('#mres').textContent='';$('#meas').classList.remove('on')}else{meas=[];routeMode=false;$('#meas').classList.add('on');$('#mres').textContent=' Haga clic en el mapa'}};
/* Ir al área marcada */
$('#zoomA').onclick=()=>{const sec=fg.getLayers().filter(l=>l.props.tipo=='sector').pop();let b=sec?sec.getBounds():null;if(!b){if(fg.getLayers().length)b=fg.getBounds();else if(rg.getLayers().length)b=rg.getBounds()}if(b&&b.isValid())map.fitBounds(b.pad(.12));else toast('Aún no hay un área marcada en el mapa.')};
/* Autocompletado del buscador (Photon, basado en OpenStreetMap) */
let sgT=null,sgN=0,sgL=[],sgI=-1;const sug=$('#sug');
const sgClose=()=>{sug.classList.remove('on');sgI=-1};
function sgPick(f){const p=f.properties,e=p.extent,c=f.geometry.coordinates;$('#q').value=[p.name||p.street,p.city||p.county,p.state].filter(Boolean).join(', ');if(e)map.fitBounds([[e[3],e[0]],[e[1],e[2]]]);else map.setView([c[1],c[0]],17);sgClose()}
function sgDraw(){if(!sgL.length){sug.innerHTML='<div class="nr">Sin coincidencias. Pruebe con otro nombre.</div>';sug.classList.add('on');return}
 sug.innerHTML=sgL.map((f,i)=>{const p=f.properties,t=p.name||[p.street,p.housenumber].filter(Boolean).join(' ')||'Lugar sin nombre',s=[...new Set([p.street&&p.name?p.street:'',p.district,p.city||p.county,p.state,p.country].filter(Boolean))].join(', ');return `<div data-i="${i}" class="${i==sgI?'hl':''}"><b>${esc(t)}</b><small>${esc(s)}</small></div>`}).join('');sug.classList.add('on')}
async function sgFetch(v){const n=++sgN;try{const c=map.getCenter(),j=await(await fetch('https://photon.komoot.io/api/?limit=6&lat='+c.lat.toFixed(4)+'&lon='+c.lng.toFixed(4)+'&q='+encodeURIComponent(v))).json();if(n!=sgN)return;sgL=j.features||[];sgI=-1;sgDraw()}catch(e){if(n!=sgN)return;sgL=[];sug.innerHTML='<div class="nr">No se pudo consultar el buscador (sin conexión).</div>';sug.classList.add('on')}}
$('#q').addEventListener('input',()=>{clearTimeout(sgT);const v=$('#q').value.trim();if(v.length<3)return sgClose();sgT=setTimeout(()=>sgFetch(v),280)});
$('#q').addEventListener('keydown',e=>{const on=sug.classList.contains('on')&&sgL.length;
 if(e.key=='ArrowDown'&&on){e.preventDefault();sgI=(sgI+1)%sgL.length;sgDraw()}else if(e.key=='ArrowUp'&&on){e.preventDefault();sgI=(sgI-1+sgL.length)%sgL.length;sgDraw()}
 else if(e.key=='Enter'){e.preventDefault();if(on)sgPick(sgL[sgI<0?0:sgI]);else $('#go').click()}else if(e.key=='Escape')sgClose()});
sug.addEventListener('mousedown',e=>{const d=e.target.closest('[data-i]');if(d){e.preventDefault();sgPick(sgL[+d.dataset.i])}});
document.addEventListener('click',e=>{if(!e.target.closest('#qw'))sgClose()});
$('#go').onclick=async()=>{try{const r=await(await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q='+encodeURIComponent($('#q').value))).json();if(!r[0])return toast('Sin resultados');const b=r[0].boundingbox;map.fitBounds([[+b[0],+b[2]],[+b[1],+b[3]]])}catch(e){toast('No se pudo buscar (sin conexión).')}};
