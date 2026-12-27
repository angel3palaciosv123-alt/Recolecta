# Recolecta

Aplicación web para el diseño de microrrutas de recolección de residuos sólidos: delimitación del sector, detección de manzanas, estimación de viviendas y generación, trazado de la ruta por viajes y generación de informes (PDF, KML, GeoJSON, CSV).

La interfaz está construida con HTML, CSS y JavaScript estáticos. Para usar el asistente Gemini necesita además la función serverless incluida para Vercel.

## Publicación
Para disponer de todas las funciones, despliegue el proyecto en **Vercel** desde la raíz del repositorio, donde se encuentran `index.html` y `api/`. GitHub puede alojar el código fuente, pero un hosting exclusivamente estático (por ejemplo GitHub Pages) no ejecutará `/api/gemini`.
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
- Asistente: Gemini mediante una función serverless de Vercel; la clave permanece en el servidor.
- El proyecto se guarda en el navegador y se puede exportar o cargar como archivo JSON desde la pestaña Proyecto.

## Informe PDF
El PDF se dibuja en vectores (A4 horizontal) y se genera en el navegador con jsPDF y svg2pdf.js, cargados desde CDN. Si no cargan, el botón «Imprimir» usa «Guardar como PDF» del navegador.


## Asistente (Gemini en Vercel)

El asistente envía las consultas a `/api/gemini`, implementado en `api/gemini.mjs`. La clave nunca se incluye en el frontend ni se guarda en el navegador.

1. Importe el repositorio en Vercel y despliegue el proyecto desde la raíz (donde están `index.html` y la carpeta `api/`).
2. En el proyecto de Vercel abra **Settings → Environment Variables**.
3. Cree `GEMINI_API_KEY` y pegue allí la clave privada de Google AI Studio. Seleccione Production, Preview y Development según los entornos que vaya a utilizar.
4. Guarde la variable y vuelva a desplegar desde **Deployments → Redeploy** (o realice un nuevo despliegue).
5. Abra el dominio de Vercel, entre al asistente y envíe una pregunta de prueba.

El endpoint acepta únicamente solicitudes POST, valida el origen cuando está presente, limita el tamaño del cuerpo y aplica un límite básico de 12 solicitudes por minuto y por IP en cada instancia activa. Como las funciones serverless pueden escalar a varias instancias, este límite en memoria es una protección básica y no un sistema global de cuotas.

Modelo predeterminado: `gemini-2.5-flash`. El historial de los últimos mensajes se mantiene en memoria mientras la página permanece abierta; el contexto del proyecto se vuelve a adjuntar en cada consulta. Si la función de Vercel no está disponible, el asistente conserva su respuesta local de respaldo.
