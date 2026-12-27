/* ===== Exportar / importar ===== */
function dl(n,t,m){const u=URL.createObjectURL(new Blob([t],{type:m||'text/plain'})),a=document.createElement('a');a.href=u;a.download=n;a.click()}
const csvmz=()=>'n;tipo;casas\n'+S.mz.map(m=>[m.n,m.t,m.c].join(';')).join('\n');
function xGeo(){const f=serFeats();S.trips.forEach(t=>t.route&&f.push({type:'Feature',properties:{tipo:'ruta',nombre:t.name,color:t.color},geometry:{type:'LineString',coordinates:t.route.alts[t.route.sel].coords.map(c=>[c[1],c[0]])}}));dl('recolecta.geojson',JSON.stringify({type:'FeatureCollection',features:f}),'application/geo+json')}
function xKml(){const pm=(n,g)=>`<Placemark><name>${esc(n)}</name>${g}</Placemark>`,cs=a=>a.map(c=>c[1]+','+c[0]+',0').join(' ');let k='';
 serFeats().forEach(g=>{const t=g.geometry.type,c=g.geometry.coordinates,n=g.properties.nombre;k+=pm(n,t=='Point'?`<Point><coordinates>${c[0]},${c[1]},0</coordinates></Point>`:t=='LineString'?`<LineString><coordinates>${c.map(x=>x.join(',')).join(' ')}</coordinates></LineString>`:`<Polygon><outerBoundaryIs><LinearRing><coordinates>${c[0].map(x=>x.join(',')).join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon>`)});
 S.trips.forEach(t=>{if(t.route)k+=pm(t.name,`<LineString><coordinates>${cs(t.route.alts[t.route.sel].coords)}</coordinates></LineString>`)});
 dl('recolecta.kml','<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>'+k+'</Document></kml>','application/vnd.google-earth.kml+xml')}
const xProj=()=>{save();dl('proyecto-recolecta.json',JSON.stringify(S))};
function loadS(o){S=o;fixS();fg.clearLayers();S.feats.forEach(g=>{const c=g.geometry.coordinates,t=g.geometry.type;addFeat(t=='Point'?L.marker([c[1],c[0]]):t=='LineString'?L.polyline(rv(c)):L.polygon(rv(c[0])),g.properties)});drawRoute();save();render();if(fg.getLayers().length)fitSafe(fg.getBounds())}
