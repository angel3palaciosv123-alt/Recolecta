/* ===== Diálogos propios (el visor bloquea prompt/alert/confirm) ===== */
function toast(m,ms){let t=document.getElementById('toast');if(!t){t=document.createElement('div');t.id='toast';document.body.appendChild(t)}t.textContent=m;t.className='on';clearTimeout(toast.h);toast.h=setTimeout(()=>t.className='',ms||Math.max(3500,String(m).length*55))}
window.alert=m=>toast(String(m));
function ask(title,fields,o){o=o||{};return new Promise(res=>{const m=document.createElement('div');m.className='mdl';
 m.innerHTML=`<form class="mbox"><h4>${esc(title)}</h4>${o.msg?`<p>${esc(o.msg)}</p>`:''}${(fields||[]).map(f=>`<label>${esc(f.l)}<input name="${f.k}" type="${f.type||'text'}" value="${esc(f.v??'')}" autocomplete="off"></label>`).join('')}<div class="mb"><button type="button" class="b" data-c>Cancelar</button><button class="b p">${esc(o.ok||'Aceptar')}</button></div></form>`;
 document.body.appendChild(m);const f=m.querySelector('form'),first=f.querySelector('input'),done=v=>{m.remove();res(v)};
 f.onsubmit=e=>{e.preventDefault();const r={};(fields||[]).forEach(x=>{const v=f.elements[x.k].value;r[x.k]=x.type=='number'?+v:v.trim()});done(fields&&fields.length?r:true)};
 m.querySelector('[data-c]').onclick=()=>done(null);m.addEventListener('mousedown',e=>{if(e.target==m)done(null)});f.addEventListener('keydown',e=>{if(e.key=='Escape')done(null)});
 setTimeout(()=>{if(first){first.focus();first.select()}else f.querySelector('.p').focus()},30)})}
const uconfirm=(msg,ok)=>ask('Confirmar',[],{msg,ok:ok||'Aceptar'});
