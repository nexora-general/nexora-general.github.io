# NEXORA V2.0.0 — Informe QA

Base: NEXORA V1.2.5. Presupuesto 0 €. Sin publicar: GitHub Pages sigue en V1.2.5 (verificado, web 200 y caché `nexora-shell-v1-2-5`).

## Cambios de esta entrega
- Catálogo estático integrado de verdad: la app carga `/catalog.json` al arrancar y lo usa como fuente inicial/fallback honesto junto a Supabase, que sigue siendo la fuente viva de votos, récords y datos de cuenta.
- `package.json`: `prebuild` genera el catálogo antes de compilar; sin variables públicas usa fallback y no rompe el build.
- `.github/workflows/deploy.yml`: genera el catálogo antes de compilar solo con variables públicas `VITE_*`, sin secretos.
- Ranking social global eliminado de portada y navegación; se conserva la clasificación específica por juego en `/rankings`.
- Voto negativo retirado de la interfaz; los votos históricos de Supabase no se tocan.
- Continuar jugando en Home solo con historial local real (`nexora-last-access`).
- Motores `Skyhop.tsx` y `NexoraMerge.tsx` sin tocar, idénticos a la base por diff.

## Pruebas reales ejecutadas
- `npm ci`: correcto, 37 paquetes.
- `npm run build`: correcto, incluye `prebuild` generando `catalog.json` con 2 juegos (fallback, sin variables en este entorno).
- Preview local con curl, 200 en: `/`, `/games`, `/games/skyhop`, `/games/nexora-merge`, `/play/skyhop`, `/play/nexora-merge`, `/category/arcade`, `/category/puzzle`, `/search?q=sky`, `/library`, `/rankings`, `/catalog.json`, `/sw.js`.
- Motores idénticos a `~/workspace/nexora` por diff: sin diferencias.
- Búsqueda de secretos en código, scripts, workflow y públicos: sin `service_role` ni claves secretas.
- GitHub Pages publicado intacto: 200 y service worker en `nexora-shell-v1-2-5`.

## 14 reglas fijas verificadas en código
1. Zoom bloqueado en `index.html`; `touch-action:manipulation` en CSS.
2. Fullscreen nativo y pseudo-fullscreen iPhone en motores sin tocar.
3. Escena directa al jugar, sin portada gigante previa.
4. Banner solo «Sin conexión.» con pendientes si hay.
5. Cola `nexora-pending-scores` con sincronización por RPC.
6. Etiquetas OFFLINE en SKYHOP y MERGE (`OFFLINE_SLUGS`).
7. Service worker precarga bundle, fuentes y `catalog.json`; caché `nexora-shell-v2-0-0`.
8. Juego sin motor no abre SKYHOP (`hasGameEngine`).
9. MERGE local, sin votos ni ranking global.
10. Home sin destacado; novedades solo últimos 30 días.
11. Sin datos falsos ni botones decorativos nuevos.
12. Me gusta con Lucide `ThumbsUp`; voto negativo retirado de la UI.
13. Sin estado UNKNOWN en UI (solo aparece el tipo `unknown` de TypeScript).
14. SONORA intacto, ni se abrió.

## Pendientes
- Prueba en iPhone real: sin probar.
- Prueba en Android real: sin probar.
- Modo avión tras primera visita: sin probar.
- Pantalla completa en Safari iOS: sin probar.
- Despliegue en Cloudflare Pages: sin probar, no publicar hasta autorización.
- Catálogo generado con variables públicas reales: sin probar en este entorno; con fallback sí.

## Última corrección técnica (estabilidad)
- `.github/workflows/deploy.yml`: sin trigger push a main, solo `workflow_dispatch` manual. Paso duplicado de generación de catálogo eliminado: una sola generación efectiva en el `prebuild` de `npm run build`, solo variables públicas VITE_*.
- `public/sw.js`: manejador fetch para `/catalog.json` stale-while-revalidate (caché primero, actualización segura con conexión, fallback a caché sin conexión). Precarga JS/CSS/fuentes intacta. Caché `nexora-shell-v2-0-1`.
- Pruebas reales: npm ci y build correctos, sintaxis SW correcta, preview 200 en /, /games, fichas, reproductor SKYHOP/MERGE, búsqueda, /catalog.json y /sw.js con caché v2-0-1. Motores idénticos a la base por diff. GitHub Pages publicado intacto (200, caché v1-2-5).
- Sin probar: iPhone real, Android real, modo avión real con catalog.json, pantalla completa Safari, despliegue Cloudflare Pages, workflow manual en GitHub Actions.
