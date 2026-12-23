/* ===== Detección de manzanas en el mapa: OpenStreetMap → red vial → manzanas =====
   El algoritmo vive en js/modulos/red/ (geometría, grafo y caras). Aquí solo se pide la
   información a OpenStreetMap, se dibujan las manzanas y se actualiza la tabla. */
let detBusy=false,DET=null,detNote='',clickMode=false;
const HWY_Q='motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|track|road|trunk_link|primary_link|secondary_link|tertiary_link';
const OVERPASS=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter'];
const getSector=()=>fg.getLayers().filter(l=>l.props.tipo=='sector').pop();
const secRing=s=>s.getLatLngs()[0].map(p=>[p.lat,p.lng]);
const mzRing=l=>l.props.full?l.props.full.map(p=>({lat:p[0],lng:p[1]})):l.getLatLngs()[0];
const feat1=t=>fg.getLayers().find(l=>l.props.tipo==t);
/* Overpass con varios servidores y tiempo máximo */
async function overpass(q){let err;
 for(const u of OVERPASS){try{const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),55000);
  const r=await fetch(u,{method:'POST',body:'data='+encodeURIComponent(q),headers:{'Content-Type':'application/x-www-form-urlencoded'},signal:ctl.signal});clearTimeout(to);
  if(!r.ok)throw new Error('HTTP '+r.status);const t=await r.text();if(t.trim()[0]!=='{')throw new Error('el servicio está ocupado');return JSON.parse(t)}catch(e){err=e}}
 throw err||new Error('sin conexión')}
const owOf=t=>{const v=t.oneway;if(v==='yes'||v==='1'||v==='true')return 1;if(v==='-1'||v==='reverse')return -1;return t.junction==='roundabout'?1:0};
const bArea=g=>{const k=Math.cos(g[0][0]*Math.PI/180)*111320;let s=0;for(let i=0,j=g.length-1;i<g.length;j=i++)s+=(g[j][1]*k)*(g[i][0]*110540)-(g[i][1]*k)*(g[j][0]*110540);return Math.abs(s/2)};
const NO_VIV=/^(garage|garages|shed|roof|carport|hut|service|ruins|greenhouse|cabin|kiosk|container|toilets|transformer_tower|bunker)$/;
function parseOSM(j){const roads=[],blds=[];
 (j.elements||[]).forEach(el=>{if(!el.geometry||!el.tags)return;const t=el.tags,g=el.geometry.map(p=>[p.lat,p.lon]);
  if(t.highway)roads.push({g,hw:t.highway,nm:t.name||'',ow:owOf(t),svc:t.service||'',acc:t.access||'',nox:!!(t.bridge&&t.bridge!=='no'),tn:!!(t.tunnel&&t.tunnel!=='no')});
  else if(t.building&&t.building!=='no'){const a=bArea(g);if(a<12||NO_VIV.test(t.building))return;blds.push({c:[g.reduce((s,p)=>s+p[0],0)/g.length,g.reduce((s,p)=>s+p[1],0)/g.length],a,t:t.building})}});
 return{roads,blds}}
async function loadOSM(bb){const bx=`(${bb.getSouth()},${bb.getWest()},${bb.getNorth()},${bb.getEast()})`,
 q=`[out:json][timeout:60];(way["highway"~"^(${HWY_Q})$"]${bx};way["building"]${bx};);out geom;`,d=parseOSM(await overpass(q)),c=bb.getCenter();
 DET={roads:d.roads,blds:d.blds,bb,pr:gProj(c.lat,c.lng),t:Date.now()};return DET}
/* Calles que se usan para cerrar manzanas (sin túneles ni accesos a predios) y las que puede recorrer un camión */
const viaBloque=r=>!r.tn&&!(r.hw==='service'&&/^(driveway|parking_aisle|drive-through)$/.test(r.svc));
const viaCamion=r=>{if(r.tn||r.hw==='track'||/^motorway/.test(r.hw)||/^(private|no)$/.test(r.acc))return false;
 if(r.hw==='service')return !!S.svc&&!/^(driveway|parking_aisle|drive-through|emergency_access)$/.test(r.svc);return true};
const bbo=bb=>({s:bb.getSouth(),w:bb.getWest(),n:bb.getNorth(),e:bb.getEast()});
/* Área a pedir: sector + margen (≥100 m) + base y disposición si están cerca */
function bboxFor(bb0){const m=Math.max(100,Math.max((bb0.getNorth()-bb0.getSouth())*110540,(bb0.getEast()-bb0.getWest())*108000)*.12),dy=m/110540,dx=m/108000;
 let b=L.latLngBounds([bb0.getSouth()-dy,bb0.getWest()-dx],[bb0.getNorth()+dy,bb0.getEast()+dx]);
 ['base','disposicion','transferencia'].forEach(t=>{const f=feat1(t);if(f&&bb0.getCenter().distanceTo(f.getLatLng())<1800)b.extend(f.getLatLng())});return b}
function addBlockFeat(x,n,auto){const l=L.polygon(x.poly),ef=estFrente(l),useO=S.met!='frente'&&x.n>0;
 addFeat(l,{tipo:'manzana',nombre:'Manzana '+n,mz:n,auto:auto?true:undefined,full:x.full.map(p=>[+p[0].toFixed(6),+p[1].toFixed(6)]),big:x.grande?1:undefined,est:{f:{str:ef.str,tot:ef.tot,dim:ef.dim},o:x.n}});
 S.mz.push({n,t:ef.str,c:useO?x.n:ef.tot,inc:true,src:useO?'Edificaciones OSM':'Estimado por frente',auto:auto?1:undefined});return l}
async function detectar(silent){const sec=getSector();
 if(!sec)return silent||toast('Primero dibuje el área de estudio (Herramientas → Área de estudio).');
 const bb0=sec.getBounds();if((bb0.getNorth()-bb0.getSouth())*110540>2500||(bb0.getEast()-bb0.getWest())*108000>2500)return toast('El área es muy grande: use un sector de máximo 2,5 km por lado.');
 detBusy=true;detNote='Consultando OpenStreetMap…';renderPanel();let r;
 try{await loadOSM(bboxFor(bb0));r=detectarManzanas(DET.roads.filter(viaBloque),DET.blds,{pr:DET.pr,sector:secRing(sec),hueco:+S.hueco>=0?+S.hueco:8,ancho:+S.calle>=0?+S.calle:8})}
 catch(e){detBusy=false;detNote='No se pudo consultar OpenStreetMap ('+(e.message||'sin conexión')+'). No se inventó ninguna manzana.';renderPanel();return toast(detNote)}
 detBusy=false;const st=r.stats;
 if(!r.length){detNote=`No se detectaron manzanas cerradas por calles (${DET.roads.length} tramos viales en OSM). Pruebe aumentar «Cierre de huecos», o use «Manzana por clic» o dibújelas.`;renderPanel();return silent||toast(detNote)}
 fg.getLayers().filter(l=>l.props.tipo=='manzana'&&l.props.auto).forEach(l=>fg.removeLayer(l));S.mz=S.mz.filter(m=>!m.auto);bg.clearLayers();
 const base0=S.mz.reduce((a,m)=>Math.max(a,+m.n||0),0);r.forEach((x,i)=>addBlockFeat(x,base0+i+1,true));
 const gr=r.filter(x=>x.grande).length;
 detNote=`${r.length} manzanas detectadas con ${DET.roads.length} tramos viales y ${DET.blds.length} edificaciones de OSM.`+(st.cerrados?` Se cerraron ${st.cerrados} huecos (≤ ${S.hueco} m) entre calles.`:'')+(gr?` ${gr} son muy grandes (> 6 ha): puede faltar una calle en OSM; verifíquelas.`:'')+(st.grandes?` ${st.grandes} zonas abiertas sin edificaciones se omitieron.`:'');
 drawDots();S.detected=true;save();render();fitSafe(sec.getBounds().pad(.1))}
/* Manzana por clic: se cierra con las calles que rodean el punto (prueba con huecos cada vez mayores) */
async function addBlockAt(ll){if(manzs().some(l=>pip(ll.lat,ll.lng,mzRing(l))))return toast('Ahí ya hay una manzana.');
 detBusy=true;renderPanel();
 try{if(!DET||!DET.bb.contains(ll)){const d=.0030;await loadOSM(L.latLngBounds([ll.lat-d,ll.lng-d],[ll.lat+d,ll.lng+d]))}
  const h=+S.hueco>=0?+S.hueco:8,r=manzanaPorPunto(DET.roads.filter(viaBloque),DET.blds,[ll.lat,ll.lng],{pr:DET.pr,huecos:[h,Math.max(16,h*2),Math.max(28,h*3.5)],ancho:+S.calle>=0?+S.calle:8});
  detBusy=false;if(!r){renderPanel();return toast('No se pudo cerrar la manzana: las calles de OpenStreetMap no la rodean completa. Dibújela a mano con «Manzana».')}
  const n=(S.mz.reduce((a,m)=>Math.max(a,+m.n||0),0)||0)+1;addBlockFeat(r,n,false);S.mz.sort((a,b)=>a.n-b.n);drawDots();save();render();
  if(r.hueco>h)toast('Se cerró con un hueco de hasta '+r.hueco+' m entre calles.')}
 catch(e){detBusy=false;renderPanel();toast('No se pudo consultar OpenStreetMap ('+(e.message||'sin conexión')+').')}}
function syncDel(){S.mz=S.mz.filter(m=>!m.auto||manzs().some(l=>l.props.mz==m.n));drawDots();save();render();if(typeof retrazar==='function')retrazar()}
function aplicarMetodo(){manzs().forEach(l=>{const p=l.props,m=S.mz.find(x=>x.n==p.mz);if(m&&m.auto&&p.est){const o=S.met!='frente'&&p.est.o>0;m.c=o?p.est.o:p.est.f.tot;m.src=o?'Edificaciones OSM':'Estimado por frente'}})}
