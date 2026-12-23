/* ===== Alertas de validación ===== */
function alertas(c){const A=[],pm=fg.getLayers().filter(l=>l.props.tipo=='manzana').map(l=>l.props.mz),sel=S.mz.filter(m=>m.inc);
 const sin=sel.filter(m=>!pm.includes(m.n)).length;if(sin)A.push(['','Georreferenciación: '+sin+' de '+sel.length+' manzanas incluidas aún no están dibujadas en el mapa.']);
 if(!c.cap)A.push(['e','El vehículo seleccionado no tiene capacidad de carga (kg).']);
 else if(!c.ok)A.push(['e','No viable: cada viaje llevaría ≈'+fmt(c.perTrip)+' kg y el límite operativo es '+fmt(c.usable)+' kg. Se requieren al menos '+c.trips+' viajes.']);
 else A.push(['o','Capacidad suficiente: '+c.nt+' viaje(s); el más cargado lleva ≈'+fmt(c.perTrip)+' kg ('+fmt(c.occ,1)+' % de la capacidad'+(c.auto?', carga real por viaje':', carga repartida en partes iguales')+').']);
 if(!has(S.frec))A.push(['e','Falta la frecuencia de recolección.']);
 if(!fg.getLayers().some(l=>['disposicion','transferencia'].includes(l.props.tipo)))A.push(['','No hay sitio de disposición ni estación de transferencia marcado.']);
 const rts=S.trips.filter(t=>t.route);if(!rts.length)A.push(['i','Ruta no calculada. No se muestra ningún recorrido simulado.']);
 else{const v=[...new Set(rts.filter(t=>!t.auto).flatMap(t=>viol(t.route.alts[t.route.sel].coords)))];if(v.length)A.push(['e','El recorrido pasa a menos de 15 m de calles prohibidas: '+v.map(esc).join(', ')+'.']);
  if(rts.some(t=>t.route.snap.some(d=>d>50)))A.push(['','Algún punto quedó a más de 50 m de la red vial: revise que esté sobre una calle.']);
  if(!S.fieldOk)A.push(['','Recorrido no validado en campo.']);
  if(!c.v||!has(c.v.kmL))A.push(['i','Sin rendimiento (km/L): no se calcula combustible.']);else if(!has(S.precio))A.push(['i','Sin precio del combustible: no se calcula costo.']);
  if(rts.some(t=>t.auto)){const p=S.plan||{};A.push(['i','Trazado automático sobre la red de OpenStreetMap: recorre cada calle del área una vez (recolección por ambos lados), excluye las calles prohibidas y mide cada tramo. No considera pendientes, ancho de vía ni radio de giro del camión.']);if(p.perdidos)A.push(['','Hay '+p.perdidos+' tramo(s) desconectados de la base que no se recorren.']);if(p.contra&&p.contra.n)A.push(['','Hay '+p.contra.n+' tramo(s) de sentido único recorridos en contravía ('+fmt(p.contra.m)+' m).']);if(p.est)A.push(['','Acceso a base y disposición estimado en línea recta × 1,3.'])}
  if(rts.some(t=>!t.auto))A.push(['i','Ruta manual con OSRM público (perfil automóvil): respeta sentidos de circulación pero NO considera altura, peso ni ancho del camión.'])}
 if(S.mz.some(m=>/OSM/.test(m.src||'')))A.push(['i','Manzanas y viviendas detectadas con datos de OpenStreetMap, que pueden estar incompletos. Verifique en campo.']);A.push(['i','Todos los resultados son estimaciones de planificación, no mediciones reales.']);return A}
