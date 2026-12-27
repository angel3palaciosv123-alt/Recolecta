/* ===== Estimación automática de viviendas ===== */
const lados=t=>(String(t??'').match(/\d+/g)||[]).map(Number),FR=()=>+S.frente>0?+S.frente:8,bg=L.layerGroup().addTo(map);
const manzs=()=>fg.getLayers().filter(l=>l.props.tipo=='manzana');
function estFrente(l){const r=l.getLatLngs()[0],ls=r.map((a,i)=>map.distance(a,r[(i+1)%r.length])),c=ls.map(x=>Math.round(x/FR())),k=c.map((n,i)=>n>0?i:-1).filter(i=>i>=0),cc=k.map(i=>c[i]);return{str:cc.join('x'),tot:cc.reduce((a,b)=>a+b,0),dim:k.map(i=>Math.round(ls[i]))}}
const pip=(y,x,r)=>{let o=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a.lat>y)!=(b.lat>y)&&x<(b.lng-a.lng)*(y-a.lat)/(b.lat-a.lat)+a.lng)o=!o}return o};
