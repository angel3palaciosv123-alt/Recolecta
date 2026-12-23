/* ===== Asistente con Gemini (clave del usuario, llamada directa desde el navegador) ===== */
const GAPI='https://generativelanguage.googleapis.com/v1beta/';
/* el asistente usa el servidor del sitio (función de Netlify con la clave); sin servidor (archivo local o demostración) responde en modo local */
const PROXY='/.netlify/functions/gemini';
const CFG=window.RECOLECTA_CFG||{};
let AI={key:CFG.GEMINI_KEY||'',model:CFG.GEMINI_MODEL||'gemini-2.5-flash',proxy:/^https?:$/.test(location.protocol)&&!window.__ART};
const aiSave=()=>{try{localStorage.setItem('recolecta.ai',JSON.stringify(AI))}catch(e){}};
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

async function gem(path,opt){let r;
 /* 1) función del propio sitio (Netlify, la clave queda en el servidor); 2) si no existe, llamada directa con la clave de js/config.js */
 if(AI.proxy&&opt&&opt.body&&!AI.noFn){try{const b=JSON.parse(opt.body);b.model=decodeURIComponent(path.replace(/^models\//,'').replace(/:generateContent$/,''));r=await fetch(PROXY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});if(r.status==404||r.status==405||r.status==403)r=null}catch(e){r=null}if(!r&&AI.key)AI.noFn=true}
 if(!r){if(!AI.key)throw new Error('el asistente no está configurado en este sitio');r=await fetch(GAPI+path,Object.assign({headers:{'Content-Type':'application/json','x-goog-api-key':AI.key}},opt))}
 const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error((j.error&&j.error.message)||('Error '+r.status));return j}
async function gemAsk(q){aiHist.push({role:'user',parts:[{text:q}]});aiHist=aiHist.slice(-12);
 const j=await gem('models/'+encodeURIComponent(AI.model)+':generateContent',{method:'POST',body:JSON.stringify({systemInstruction:{parts:[{text:SYS+'\n\nDATOS ACTUALES DEL PROYECTO (JSON):\n'+JSON.stringify(ctx())}]},contents:aiHist,generationConfig:{temperature:.4}})});
 const t=((j.candidates||[])[0]?.content?.parts||[]).map(p=>p.text||'').join('').trim();if(!t){aiHist.pop();throw new Error(j.promptFeedback?.blockReason?'La respuesta fue bloqueada ('+j.promptFeedback.blockReason+').':'Respuesta vacía del modelo.')}
 aiHist.push({role:'model',parts:[{text:t}]});return t}
function aiMode(){const on=!!(AI.key||AI.proxy);$('#aiSub').textContent=on?'Gemini · '+AI.model:'Modo local · respuestas con los datos del proyecto';fillModels([AI.model])}
function fillModels(l){const s=$('#aimod');s.innerHTML=[...new Set([AI.model,...l])].map(m=>`<option ${m==AI.model?'selected':''}>${esc(m)}</option>`).join('')}
async function aiAsk(q){q=q.trim();if(!q)return;aiMsg(esc(q),'u');const w=aiMsg('<span class="dots"><i></i><i></i><i></i></span>','a');
 if(!AI.key&&!AI.proxy){setTimeout(()=>{w.innerHTML=aiAnswer(q)+'<div style="margin-top:8px;font-size:12px;color:#64748B">Respuesta local con los datos del proyecto.</div>';$('#aim').scrollTop=1e9},350);return}
 try{w.innerHTML=md(await gemAsk(q))}catch(e){w.className='bu err';w.innerHTML='No se pudo consultar Gemini: '+esc(e.message)+'<div style="margin-top:6px;font-size:12px">Respuesta local: '+aiAnswer(q)+'</div>'}$('#aim').scrollTop=1e9}
aiMsg('Soy el asistente de Recolecta. Respondo dudas de recolección de residuos usando los datos de su proyecto.<div class="sg">'+SUG.map(x=>`<button type="button">${x}</button>`).join('')+'</div>','a');
$('#aiS').onclick=()=>$('#ais').classList.toggle('on');
$('#ail').onclick=async()=>{AI.proxy=false;AI.key=$('#aik').value.trim();if(!AI.key&&!AI.proxy)return $('#aist').textContent='Pegue primero la clave de API.';$('#aist').textContent='Consultando modelos…';
 try{const j=await gem('models?pageSize=200'),l=(j.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')&&/gemini/i.test(m.name)).map(m=>m.name.replace('models/','')).sort((a,b)=>(/pro/.test(b)-/pro/.test(a))||b.localeCompare(a));if(!l.length)throw new Error('No se encontraron modelos disponibles.');if(!l.includes(AI.model))AI.model=l[0];fillModels(l);$('#aist').textContent=l.length+' modelos disponibles. Elija uno y pulse «Guardar y probar».'}catch(e){$('#aist').textContent='Error: '+e.message}};
$('#aimod').onchange=e=>{AI.model=e.target.value};
$('#aisv').onclick=async()=>{AI.proxy=false;AI.key=$('#aik').value.trim();AI.model=$('#aimod').value||AI.model;if(!AI.key&&!AI.proxy)return $('#aist').textContent='Pegue primero la clave de API.';$('#aist').textContent='Probando…';aiHist=[];
 try{await gem('models/'+encodeURIComponent(AI.model)+':generateContent',{method:'POST',body:JSON.stringify({contents:[{role:'user',parts:[{text:'Responde solo: ok'}]}]})});aiSave();aiMode();$('#aist').textContent='Conectado con '+AI.model+'.';aiMsg('Gemini conectado ('+esc(AI.model)+'). Pregúnteme lo que necesite sobre su proyecto o sobre recolección de residuos.','a');$('#ais').classList.remove('on')}catch(e){$('#aist').textContent='No se pudo conectar: '+e.message}};
$('#aioff').onclick=()=>{AI.key='';AI.proxy=false;aiHist=[];aiSave();aiMode();$('#aist').textContent='Clave eliminada de este navegador.'};
aiMode();
$('#aiFab').onclick=()=>$('#ai').classList.toggle('on');$('#aiX').onclick=()=>$('#ai').classList.remove('on');
$('#aif').onsubmit=e=>{e.preventDefault();aiAsk($('#aiq').value);$('#aiq').value=''};$('#aim').onclick=e=>{if(e.target.closest('.sg')&&e.target.tagName=='BUTTON')aiAsk(e.target.textContent)};
