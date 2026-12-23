const truck=p=>{const v=Math.max(0,Math.min(+p||0,100)),w=Math.round(94*v/100*10)/10;
 const wh=cx=>`<circle cx="${cx}" cy="84" r="14.5" fill="#17221B"/><circle cx="${cx}" cy="84" r="9" fill="#2B3A31"/><circle cx="${cx}" cy="84" r="5.5" fill="#CBD5D0"/><circle cx="${cx}" cy="84" r="2" fill="#17221B"/>${[0,60,120,180,240,300].map(a=>`<circle cx="${(cx+7.2*Math.cos(a*Math.PI/180)).toFixed(1)}" cy="${(84+7.2*Math.sin(a*Math.PI/180)).toFixed(1)}" r="1" fill="#17221B"/>`).join('')}`;
 return `<svg viewBox="0 0 240 106" class="truck" role="img" aria-label="Camión compactador de residuos"><ellipse cx="122" cy="101" rx="112" ry="3.5" fill="#0E4D27" opacity=".2"/>
<rect x="6" y="70" width="216" height="8" rx="3" fill="#17221B"/>
<path d="M24 26q0-8 8-8h108q8 0 8 8v44H24z" fill="#16A34A"/><rect x="24" y="12" width="124" height="7" rx="3.5" fill="#0E4D27"/>
<path d="M5 72 8 42q1-8 9-8h17v38z" fill="#15803D"/><path d="M11 46q0-3 3-3h16v18H10z" fill="#0E4D27"/><path d="M14 52h14M14 57h14" stroke="#16A34A" stroke-width="1.5" opacity=".7"/>
<path d="M34 34V70" stroke="#0E4D27" stroke-width="2" opacity=".5"/>
<g stroke="#15803D" stroke-width="2" opacity=".55"><path d="M52 22v42M72 22v42M92 22v42M112 22v42M132 22v42"/></g>
<rect x="40" y="31" width="100" height="16" rx="8" fill="#F0FDF4"/><rect x="43" y="34" width="${w}" height="10" rx="5" fill="#16A34A"/><rect x="43" y="34" width="94" height="10" rx="5" fill="none" stroke="#15803D" stroke-width=".8" opacity=".6"/>
<text x="90" y="62" font-family="Segoe UI,Arial,sans-serif" font-size="8" font-weight="700" fill="#F0FDF4" text-anchor="middle" letter-spacing="1.6">RECOLECCIÓN</text>
<path d="M44 12l14-8h14l-4 8z" fill="#17221B" opacity=".85"/><rect x="18" y="64" width="10" height="4" rx="1.5" fill="#F59E0B"/>
<path d="M150 70V32q0-10 10-10h22q8 0 12 7l15 19q4 4 4 10v14z" fill="#15803D"/>
<path d="M158 31h22q4 0 7 4l11 14h-40z" fill="#DCFCE7"/><path d="M162 33h6l-8 14h-4z" fill="#fff" opacity=".55"/>
<rect x="156" y="52" width="32" height="18" rx="2.5" fill="none" stroke="#0E4D27" stroke-width="1.4"/><rect x="178" y="58" width="6" height="2.2" rx="1" fill="#0E4D27"/>
<rect x="148" y="32" width="3.2" height="14" rx="1.4" fill="#17221B"/><rect x="170" y="15" width="12" height="6" rx="3" fill="#F59E0B"/>
<rect x="208" y="55" width="6" height="7" rx="2" fill="#FEF3C7"/><rect x="209" y="66" width="15" height="9" rx="3" fill="#0E4D27"/><rect x="209" y="64" width="9" height="2" fill="#F0FDF4" opacity=".7"/>
${wh(58)}${wh(88)}${wh(186)}</svg>`};
function renderFlota(){const c=calc();$('#flota').innerHTML=`<div class="f"><label>Precio combustible ($/L)${inp('precio',S.precio)}</label><label>&nbsp;<button class="b p" id="addv">Agregar vehículo</button></label></div><div class="cards">${S.veh.map((v,i)=>`<div class="card"><div class="vs">${truck(i==S.vsel&&c.occ)}</div><b>${esc(v.placa)}</b> · ${i==S.vsel?'seleccionado':'<a href="#" data-sv="'+i+'">Seleccionar</a>'}
<div class="bar2"><i style="width:${Math.min(i==S.vsel&&c.occ||0,100)}%"></i></div><small>Ocupación ${i==S.vsel&&c.occ!=null?fmt(c.occ,1)+' %':'—'} · ${esc(v.estado)}</small>
<div class="f">${[['placa','Placa','text'],['tipo','Tipo','text'],['capKg','Capacidad de carga (kg)'],['capM3','Capacidad volumétrica (m³)'],['kmL','Rendimiento (km/L)'],['vel','Velocidad prom. (km/h)'],['cond','Conductor','text']].map(([k,l,t])=>`<label>${l}${inp(`veh.${i}.${k}`,v[k],t||'number','step="any"')}</label>`).join('')}
<label>Estado<select data-k="veh.${i}.estado">${['Disponible','En operación','Mantenimiento'].map(s=>`<option ${s==v.estado?'selected':''}>${s}</option>`).join('')}</select></label></div>${S.veh.length>1?`<a href="#" data-dv="${i}">Eliminar</a>`:''}</div>`).join('')}</div>
<p style="font-size:12px;color:#567">Carga (kg) y volumen (m³) son capacidades distintas: el control de capacidad usa solo la carga en kg.</p>`}
