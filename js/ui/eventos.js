/* ===== Eventos ===== */
const isMob=()=>matchMedia('(max-width:900px)').matches;
/* en el celular el panel es una hoja que sube desde abajo; en el PC es la columna de la derecha */
function mapPanel(v){const p=$('#panel');if(!p)return;const on=v===undefined?!p.classList.contains('open'):!!v;p.classList.toggle('open',on);setTimeout(()=>map.invalidateSize(),340)}
function mapWide(){const w=document.body.classList.toggle('wide');['#wide','#ptab'].forEach(q=>{const b=$(q);if(b){b.classList.toggle('on',w);b.title=w?'Mostrar el panel':'Ocultar el panel y ampliar el mapa'}});[60,360].forEach(t=>setTimeout(()=>map.invalidateSize(),t))}
/* sin zoom de página (iOS ignora user-scalable): se bloquean los gestos de pellizco fuera del mapa */
['gesturestart','gesturechange','gestureend'].forEach(g=>document.addEventListener(g,e=>e.preventDefault()));
document.addEventListener('touchmove',e=>{if(e.touches.length>1&&!(e.target.closest&&e.target.closest('#map')))e.preventDefault()},{passive:false});
/* cuadro de información: un solo contenedor fijo en <body> (el panel tiene transformaciones que recortan o desplazan a los hijos fijos) */
let infoPin=null;function infoHide(){const g=document.getElementById('ipg');if(g)g.hidden=true;infoPin=null;document.querySelectorAll('.ibtn.on').forEach(x=>x.classList.remove('on'))}
function infoShow(ib){let g=document.getElementById('ipg');if(!g){g=document.createElement('div');g.id='ipg';g.className='ipop';g.setAttribute('role','tooltip');document.body.appendChild(g)}
 const src=ib.querySelector('.ipop');g.innerHTML=src.innerHTML;g.hidden=false;const r=ib.getBoundingClientRect(),w=Math.min(340,innerWidth-24);g.style.width=w+'px';const h=g.offsetHeight;
 const l=Math.min(Math.max(12,r.right-w),innerWidth-w-12);let t=r.bottom+8;if(t+h>innerHeight-12)t=Math.max(12,r.top-h-8);if(t+h>innerHeight-12)t=Math.max(12,innerHeight-h-12);g.style.left=l+'px';g.style.top=t+'px'}
document.addEventListener('mouseover',e=>{const b=e.target.closest&&e.target.closest('.ibtn');if(b&&!infoPin)infoShow(b)});
document.addEventListener('mouseout',e=>{const b=e.target.closest&&e.target.closest('.ibtn');if(b&&!infoPin&&!(e.relatedTarget&&b.contains(e.relatedTarget)))infoHide()});
document.addEventListener('focusin',e=>{const b=e.target.closest&&e.target.closest('.ibtn');if(b)infoShow(b)});
document.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.hk;if(k)HO[k]=e.target.open},true);
document.addEventListener('gesturestart',e=>e.preventDefault());
document.addEventListener('change',e=>{const t=e.target;
 if(t.dataset.ly){S.lv=S.lv||{};S.lv[t.dataset.ly]=t.checked;applyLayers();save();return}
 if(t.id=='impmz'||/^openp/.test(t.id)){const f=t.files[0];if(!f)return;f.text().then(x=>{if(/^openp/.test(t.id)){try{loadS(JSON.parse(x))}catch(er){toast('Archivo de proyecto no válido')}}else{const r=x.split(/\r?\n/).map(l=>l.split(/[;,]/)).filter(l=>l.length>=3&&!isNaN(l[0]));if(!r.length)return toast('No se encontraron filas "n;tipo;casas".');S.mz=r.map(l=>({n:+l[0],t:l[1],c:+l[2],inc:true}));save();render()}});return}
 const k=t.dataset.k;if(!k)return;const v=t.type=='checkbox'?t.checked:t.type=='number'?(t.value===''?'':+t.value):t.value,p=k.split('.');let o=S;for(let i=0;i<p.length-1;i++)o=o[p[i]];o[p.at(-1)]=(k=='vsel')?+v:v;if(/^(hab|ppc|frec|lim|frente|vsel|svc|vcol|met)$/.test(k)||/^mz\.\d+\.(c|inc)$/.test(k))retrazar();
 if(k=='frente'){manzs().forEach(l=>{const e=estFrente(l);l.props.est=l.props.est||{};l.props.est.f={str:e.str,tot:e.tot,dim:e.dim}})}
 if(k=='met'||k=='frente')aplicarMetodo();if(/^mz\.\d+\.t$/.test(k)){const L2=lados(v);if(L2.length){const m=S.mz[+p[1]];m.c=L2.reduce((a,b)=>a+b,0);m.src='Manual'}}save();
 setTimeout(()=>{const a=document.activeElement&&document.activeElement.dataset.k;render();if(a){const el=document.querySelector(`[data-k="${a}"]`);el&&el.focus()}},0)});
document.addEventListener('click',e=>{const t=e.target,d=t.dataset||{};const ib=t.closest&&t.closest('.ibtn');if(ib){e.preventDefault();if(infoPin===ib){infoHide();return}infoHide();infoPin=ib;ib.classList.add('on');infoShow(ib);return}if(infoPin&&!(t.closest&&t.closest('#ipg')))infoHide();
 const tb=t.closest&&t.closest('[data-t]');if(tb)return goTab(tb.dataset.t);
 if(t.id=='pnl'){if(isMob())mapPanel();else mapWide();return}if(t.id=='pnlx'){mapPanel(false);return}if(t.closest&&t.closest('#wide,#ptab')){mapWide();return}
 if(!(t.closest&&t.closest('#aw')))closeAdd();
 if(t.closest&&t.closest('#addb')){$('#amenu').classList.toggle('on');return}
 const tl=t.closest&&t.closest('[data-tool]');if(tl){closeAdd();if(isMob())mapPanel(false);const k=tl.dataset.tool;if(k=='mzclick'){clickMode=!clickMode;routeMode=false;if(act)act.disable();renderPanel();if(clickMode)toast('Toque el interior de una manzana para cerrarla con las calles de OSM.')}else{startDraw(k);toast(TIPOS[k].k=='poly'?'Haga clic para marcar cada vértice; para cerrar, toque el primer punto.':TIPOS[k].k=='line'?'Haga clic en cada vértice; para terminar, toque de nuevo el último punto.':'Haga clic en el mapa para ubicarlo.')}return}
 const pt=t.closest&&t.closest('[data-pt]');if(pt){PT=pt.dataset.pt;return renderPanel()}
 if(d.ren){e.preventDefault();const l=fg.getLayer(+d.ren);if(l)ask('Renombrar',[{k:'nombre',l:'Nombre',v:l.props.nombre}]).then(r=>{if(r&&r.nombre){l.props.nombre=r.nombre;map.closePopup();save();render()}});return}
 if(d.zf){e.preventDefault();const l=fg.getLayer(+d.zf);if(l){if(l.getBounds)map.fitBounds(l.getBounds().pad(.3));else map.setView(l.getLatLng(),18);l.openPopup&&l.openPopup()}return}
 if(d.draw){if(isMob())mapPanel(false);return startDraw(d.draw)}
 if(t.id=='rm'){routeMode=!routeMode;if(act)act.disable();return renderPanel()}
 const pb=t.closest&&t.closest('[data-pdf]');if(pb){pdfBajar(pb.dataset.pdf);return}const pp=t.closest&&t.closest('[data-pdfp]');if(pp){pdfImprimir(pp.dataset.pdfp);return}const im=t.closest&&t.closest('[data-infm]');if(im){infModo=im.dataset.infm;renderInf();return}
 const mt=t.closest&&t.closest('[data-met]');if(mt){S.met=mt.dataset.met;aplicarMetodo();retrazar();save();return render()}
 if(t.id=='det')return autoSector();
 if(d.delf){e.preventDefault();const l=fg.getLayer(+d.delf);if(l){fg.removeLayer(l);map.closePopup();syncDel()}return}
 if(t.id=='mzclick'){clickMode=!clickMode;routeMode=false;if(act)act.disable();return renderPanel()}
 if(t.id=='delSec'){const ls=fg.getLayers().filter(l=>l.props.tipo=='sector');if(!ls.length)return toast('No hay un área de estudio dibujada.');ls.forEach(l=>fg.removeLayer(l));save();return render()}
 if(t.id=='delMz'){return uconfirm('Se quitarán las manzanas detectadas automáticamente.').then(ok=>{if(!ok)return;fg.getLayers().filter(l=>l.props.tipo=='manzana'&&l.props.auto).forEach(l=>fg.removeLayer(l));S.mz=S.mz.filter(m=>!m.auto);bg.clearLayers();detNote='';save();render()})}
 if(t.id=='gen'||t.id=='trz')return trazar(false,true);if(t.id=='trzz'){const r=S.trips.filter(x=>x.route);if(r.length)map.fitBounds(L.latLngBounds(r.flatMap(x=>x.route.alts[x.route.sel].coords)).pad(.08));return}if(t.id=='demo'){return uconfirm('Se reemplazará el proyecto actual por el escenario de ejemplo.').then(ok=>{if(ok){loadS(def());detectar(true).then(()=>trazar(true,true))}})}
 if(t.id=='rentrip'){const tr=S.trips[S.at];return ask('Renombrar viaje',[{k:'nombre',l:'Nombre',v:tr.name}]).then(r=>{if(r&&r.nombre){tr.name=r.nombre;save();render()}})}
 if(t.id=='deltrip'){const tr=S.trips[S.at];return uconfirm('¿Eliminar «'+tr.name+'»?','Eliminar').then(ok=>{if(!ok)return;if(S.trips.length<=1)S.trips[0]={name:'Viaje 1',color:'#14532D',wps:[],route:null};else{S.trips.splice(S.at,1);S.at=Math.min(S.at,S.trips.length-1)}drawRoute();save();render()})}
 const tp=t.closest&&t.closest('[data-trip]');if(tp){S.at=+tp.dataset.trip;drawRoute();save();const tr=S.trips[S.at];if(tr&&tr.route)map.fitBounds(L.latLngBounds(tr.route.alts[tr.route.sel].coords).pad(.1));return render()}if(t.id=='addtrip'){const n=S.trips.length;S.trips.push({name:'Viaje '+(n+1),color:['#14532D','#22C55E','#65A30D','#047857'][n%4],wps:[],route:null});S.at=n;save();return render()}if(t.id=='sp'){if(sim)simStop();return simPlay()}if(t.id=='clearAll')return uconfirm('Se borrará todo lo dibujado y calculado: área de estudio, manzanas, calles prohibidas, puntos, viajes y rutas. Los parámetros y los datos del proyecto se conservan. ¿Continuar?','Limpiar').then(ok=>{if(!ok)return;if(typeof simStop==='function')simStop();const d=def();d.feats=[];d.mz=[];d.trips=[{name:'Viaje 1',color:'#14532D',wps:[],route:null}];d.at=0;d.detected=false;d.veh=S.veh;d.vsel=S.vsel;['proj','hab','ppc','frec','lim','met','frente','calle','hueco','svc','vcol','tSvc','tDesc','precio'].forEach(k=>{if(S[k]!==undefined)d[k]=S[k]});bg.clearLayers();detNote='';trzNote='';loadS(d);toast('Proyecto limpio.')});if(false)if(t.id=='sps')return simPause();if(t.id=='sx')return simStop();if(t.id=='arm')return armar();if(t.id=='calc')return doRoute();
 if(t.id=='clr'){S.wps=[];S.route=null;drawRoute();save();return render()}
 if(d.rm!=null){e.preventDefault();S.wps.splice(+d.rm,1);S.route=null;drawRoute();save();return render()}
 const alt=t.closest&&t.closest('[data-alt]');if(alt){S.route.sel=+alt.dataset.alt;drawRoute();save();return render()}
 if(t.id=='addmz'){S.mz.push({n:(S.mz.at(-1)?.n||0)+1,t:'',c:0,inc:true});save();return render()}
 const dl=t.closest&&t.closest('[data-del]');if(dl){e.preventDefault();const i=+dl.dataset.del,m=S.mz[i];if(!m)return;return uconfirm('¿Eliminar la manzana '+m.n+'? Se quitará de la tabla y del mapa.','Eliminar').then(ok=>{if(!ok)return;fg.getLayers().filter(l=>l.props.tipo=='manzana'&&l.props.mz==m.n).forEach(l=>fg.removeLayer(l));const j=S.mz.indexOf(m);if(j>=0)S.mz.splice(j,1);drawDots();save();render();if(typeof retrazar==='function')retrazar()})}
 if(t.id=='expmz'||t.id=='expmz2')return dl('manzanas.csv',csvmz(),'text/csv');
 if(t.id=='addv'){S.veh.push({placa:'NUEVO-'+(S.veh.length+1),tipo:'',capKg:'',capM3:'',kmL:'',vel:'',estado:'Disponible',cond:''});save();return render()}
 if(d.sv!=null){e.preventDefault();S.vsel=+d.sv;save();return render()}
 if(d.dv!=null){e.preventDefault();S.veh.splice(+d.dv,1);S.vsel=0;save();return render()}
 if(t.id=='reset')return uconfirm('Se borrarán los datos actuales y se cargará el proyecto inicial. ¿Continuar?').then(ok=>{if(ok){loadS(def());detectar(true).then(()=>trazar(true,true))}})});
