/* ===== Almacén de proyectos =====
   Contrato: cargar() -> proyecto|null  ·  guardar(proyecto)
   Hoy usa el localStorage del navegador. Para conectar una base de datos (Supabase, Firebase, API propia)
   se reemplaza SOLO este archivo manteniendo estas dos funciones; el resto de la app no cambia. */
const Almacen=(()=>{const KEY='recolecta.v1',VIEJA='traza.v2';
 return{
  nombre:'localStorage',
  cargar(){const t=localStorage.getItem(KEY)||localStorage.getItem(VIEJA);return t?JSON.parse(t):null},
  guardar(proyecto){localStorage.setItem(KEY,JSON.stringify(proyecto))}
 }})();
