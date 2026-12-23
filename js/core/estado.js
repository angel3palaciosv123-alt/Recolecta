const AN=[11.2475,-74.1728],P=(e,n)=>[AN[0]+n/110540,AN[1]+e/109185];
const def=()=>{const B=P(-210,-170),D=P(215,-150),pt=(tipo,nombre,q)=>({type:'Feature',properties:{tipo,nombre},geometry:{type:'Point',coordinates:[q[1],q[0]]}}),
sec=[P(-170,-130),P(170,-130),P(170,140),P(-170,140),P(-170,-130)].map(q=>[q[1],q[0]]);
return{proj:{name:'Proyecto nuevo',muni:'Santa Marta',dep:'Magdalena',resp:'',date:new Date().toISOString().slice(0,10)},hab:4,ppc:1,frec:7,lim:90,met:'osm',calle:8,hueco:8,svc:false,vcol:8,detected:false,precio:'',tSvc:'',tDesc:'',fieldOk:false,
mz:[],veh:[{placa:'VEH-01',tipo:'Camión compactador',capKg:4000,capM3:'',kmL:'',vel:'',estado:'Disponible',cond:''}],vsel:0,
feats:[{type:'Feature',properties:{tipo:'sector',nombre:'Área de estudio'},geometry:{type:'Polygon',coordinates:[sec]}},pt('base','Base operativa',B),pt('disposicion','Descarga',D)],
trips:[{name:'Viaje 1',color:'#14532D',wps:[],route:null}],at:0}};
function fixS(){if(S.calle==null)S.calle=8;if(S.hueco==null)S.hueco=8;if(S.svc==null)S.svc=false;if(S.vcol==null)S.vcol=8;if(!S.trips){S.trips=[{name:'Viaje 1',color:'#14532D',wps:S.wps||[],route:S.route||null}];S.at=0}delete S.wps;delete S.route;
Object.defineProperty(S,'wps',{get(){return S.trips[S.at].wps},set(v){S.trips[S.at].wps=v},configurable:true});Object.defineProperty(S,'route',{get(){return S.trips[S.at].route},set(v){S.trips[S.at].route=v},configurable:true})}
let S;try{S=Almacen.cargar()||def()}catch(e){S=def()}fixS();
const save=()=>{try{S.feats=serFeats();Almacen.guardar(S)}catch(e){}};
const LV=k=>!S.lv||S.lv[k]!==false;
