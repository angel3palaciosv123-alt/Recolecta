# Recolecta

Aplicación web para el diseño de microrrutas de recolección de residuos sólidos: delimitación del sector, detección de manzanas, estimación de viviendas y generación, trazado de la ruta por viajes y generación de informes (PDF, KML, GeoJSON, CSV).

No requiere servidor ni instalación de dependencias: es HTML, CSS y JavaScript estáticos.

## Publicación
Suba el contenido de esta carpeta a cualquier alojamiento estático con **https** (GitHub Pages, Netlify, etc.). `index.html` debe quedar en la raíz.
Con https el navegador permite **instalarla como aplicación** (Chrome/Edge: «Instalar»; Safari iOS: Compartir → «Agregar a pantalla de inicio») y el mapa base de OpenStreetMap acepta las solicitudes de teselas.

## Estructura
```
index.html              Interfaz
manifest.webmanifest    Datos de instalación (nombre, colores, íconos)
sw.js                   Caché para abrir la aplicación sin conexión
icons/                  Logotipo e íconos (SVG y PNG)
css/                    Estilos
js/core/                Estado, cálculos y utilidades
js/modulos/manzanas/    Detección de manzanas y estimación de viviendas
js/modulos/red/         Grafo vial (OSM) y caras del grafo
js/modulos/ruta/        Trazado de la ruta, división en viajes y simulación
js/modulos/informe/     Informe PDF, exportaciones y alertas
js/modulos/...          Mapa, panel, flota, caracterización, inicio, asistente
js/services/almacen.js  Persistencia (localStorage); punto de cambio para una base de datos
```

## Datos y servicios externos
- Calles y edificaciones: OpenStreetMap (Overpass API). Rutas viales: OSRM. Búsqueda de lugares: Photon.
- Mapas base: OpenStreetMap (predeterminado), OSM Francia, CARTO, Esri y Google. Los de Google no son una API oficial.
- Asistente: Gemini. La clave de API se guarda solo en el navegador (localStorage); restrinja la clave por dominio en Google AI Studio.
- El proyecto se guarda en el navegador y se puede exportar o cargar como archivo JSON desde la pestaña Proyecto.

## Informe PDF
El PDF se dibuja en vectores (A4 horizontal) y se genera en el navegador con jsPDF y svg2pdf.js, cargados desde CDN. Si no cargan, el botón «Imprimir» usa «Guardar como PDF» del navegador.


## Asistente (Gemini)

El asistente consulta a Gemini a través de la función `netlify/functions/gemini.js`, que se ejecuta en el servidor de Netlify y es la única que usa la clave. El navegador nunca la recibe.

- Defina la variable de entorno `GEMINI_API_KEY` en Netlify (Site configuration, Environment variables). Si no existe, la función usa la constante `CLAVE_RESPALDO` del archivo.
- Modelo por defecto: `gemini-2.5-flash` (cambiable en `js/modulos/asistente/gemini.js`).
- Sin Netlify (archivo local, otro hosting) el asistente responde en modo local con los datos del proyecto.
- No suba esta carpeta a un repositorio público mientras la clave esté en `gemini.js`: Google la detecta y la revoca.

**Cualquier hosting:** si la función de Netlify no existe (GitHub Pages, por ejemplo), el asistente llama a Gemini directo con la clave de `js/config.js`. Esa clave queda visible en el código de la página, así que use un repositorio privado o una clave con restricciones.
