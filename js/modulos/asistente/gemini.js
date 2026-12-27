/* Asistente Recolecta: Gemini se consulta exclusivamente mediante el backend de Vercel. */
const CFG=window.RECOLECTA_CFG||{};
const AI={model:CFG.GEMINI_MODEL||'gemini-3.5-flash-lite'};
let aiHist=[];
const SYS=`Eres el asistente técnico de «Recolecta», una aplicación web para diseñar microrrutas de recolección de residuos sólidos domiciliarios en Colombia. Respondes en español, con tono de ingeniero sanitario y ambiental: claro, preciso y práctico.
Puedes explicar la metodología (caracterización por manzanas, población = viviendas × hab/vivienda, generación = población × PPC, carga por recolección, capacidad del vehículo y límite operativo, número de viajes, rutas sobre la red vial, combustible), interpretar los resultados del proyecto, detectar inconsistencias y sugerir mejoras (balance de carga entre viajes, frecuencias, sectorización, validación en campo) y orientar sobre normatividad y buenas prácticas del servicio de aseo en Colombia (por ejemplo el Decreto 1077 de 2015, el PGIRS municipal y la Resolución 0754 de 2014), citándolas solo si estás seguro y recomendando verificar la versión vigente.
Reglas: usa los datos del proyecto que se te entregan en JSON y no inventes cifras que no estén ahí; si falta un dato, dilo y pide o sugiere cómo obtenerlo. Todas las cifras de la app son estimaciones de planificación, no mediciones. La app usa OSRM (perfil automóvil) que no considera peso ni altura del camión, y las calles prohibidas solo se detectan, no se evitan. Sé conciso (máximo unos 150 palabras salvo que pidan más) y usa listas cortas o **negrita** cuando ayude.`;
function ctx(){const c=calc();return{proyecto:S.proj,parametros:{hab_por_vivienda:S.hab,PPC_kg_hab_dia:S.ppc,recolecciones_por_semana:S.frec,limite_operativo_pct:S.lim,frente_por_vivienda_m:FR(),metodo_conteo:S.met,min_servicio_por_manzana:S.tSvc||null,min_descarga:S.tDesc||null,precio_combustible:S.precio||null},
 manzanas:S.mz.map(m=>({n:m.n,tipo:m.t,viviendas:m.c,origen:m.src||'Manual',incluida:m.inc,generacion_kg_dia:+c.g(m).toFixed(1)})),
 totales:{manzanas:S.mz.length,viviendas:c.viv,habitantes:c.pob,generacion_kg_dia:+c.G.toFixed(1),carga_por_recoleccion_kg:+c.Gcol.toFixed(1)},
 vehiculo:c.v,capacidad:c.cap?{carga_kg:c.cap,limite_kg:c.usable,viajes_en_ruta:c.nt,kg_por_viaje:+c.perTrip.toFixed(0),ocupacion_pct:+c.occ.toFixed(1),viajes_requeridos:c.trips,viable:c.ok}:null,
 viajes:S.trips.map(t=>({nombre:t.name,puntos:t.wps.length,distancia_km:t.route?+(t.route.alts[t.route.sel].dist/1000).toFixed(2):null,carga_kg:t.route&&t.route.kg!=null?Math.round(t.route.kg):null,km_recoleccion:t.route&&t.route.svcM!=null?+(t.route.svcM/1000).toFixed(2):null,km_desplazamiento:t.route&&t.route.dhM!=null?+(t.route.dhM/1000).toFixed(2):null,tiempo_min_osrm:t.route?Math.round(t.route.alts[t.route.sel].dur/60):null})),
 resultados:{distancia_total_km:c.km!=null?+c.km.toFixed(2):null,tiempo_total_min:c.tot!=null?Math.round(c.tot):null,combustible_L:c.L!=null?+c.L.toFixed(1):null,costo_combustible:c.cost!=null?Math.round(c.cost):null},
 alertas:alertas(c).map(a=>a[1].replace(/<[^>]+>/g,''))}}
const md=t=>{let h=esc(t).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'<code>$1</code>'),out=[],li=false;
 h.split('\n').forEach(l=>{const m=l.match(/^\s*(?:[-*•]|\d+\.)\s+(.*)/);if(m){if(!li){out.push('<ul>');li=true}out.push('<li>'+m[1]+'</li>')}else{if(li){out.push('</ul>');li=false}if(l.trim())out.push('<p>'+l+'</p>')}});if(li)out.push('</ul>');return out.join('')};


async function gemAsk(q){
 const pending=[...aiHist,{role:'user',parts:[{text:q}]}].slice(-12);
 const payload={
  model:AI.model,
  systemInstruction:{parts:[{text:SYS+'\n\nDATOS ACTUALES DEL PROYECTO (JSON):\n'+JSON.stringify(ctx())}]},
  contents:pending,
  generationConfig:{temperature:.4,maxOutputTokens:4096}
 };
 const r=await fetch('/api/gemini',{
  method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify(payload)
 });
 const j=await r.json().catch(()=>({}));
 if(!r.ok) throw new Error((j.error&&j.error.message)||('Error '+r.status));
 const t=((j.candidates||[])[0]?.content?.parts||[]).map(p=>p.text||'').join('').trim();
 if(!t) throw new Error(j.promptFeedback?.blockReason?'La respuesta fue bloqueada ('+j.promptFeedback.blockReason+').':'Respuesta vacía del modelo.');
 aiHist=[...pending,{role:'model',parts:[{text:t}]}].slice(-12);
 return t;
}
function aiMode(){
 $('#aiSub').textContent='Gemini · '+AI.model;
}
async function aiAsk(q){
 q=q.trim();if(!q)return;
 aiMsg(esc(q),'u');
 const w=aiMsg('<span class="dots"><i></i><i></i><i></i></span>','a');
 try{
  w.innerHTML=md(await gemAsk(q));
 }catch(e){
  w.className='bu err';
  w.innerHTML='No se pudo consultar Gemini: '+esc(e.message)+'<div style="margin-top:6px;font-size:12px">Respuesta local: '+aiAnswer(q)+'</div>';
 }
 $('#aim').scrollTop=1e9;
}
aiMsg('Soy el asistente de Recolecta. Respondo dudas de recolección de residuos usando los datos de su proyecto.<div class="sg">'+SUG.map(x=>`<button type="button">${x}</button>`).join('')+'</div>','a');
aiMode();
$('#aiFab').onclick=()=>$('#ai').classList.toggle('on');
$('#aiX').onclick=()=>$('#ai').classList.remove('on');
$('#aif').onsubmit=e=>{e.preventDefault();aiAsk($('#aiq').value);$('#aiq').value=''};
$('#aim').onclick=e=>{if(e.target.closest('.sg')&&e.target.tagName=='BUTTON')aiAsk(e.target.textContent)};
