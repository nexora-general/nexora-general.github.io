# NEXORA V1.2 — Informe de revisión

## Cambios aplicados en esta entrega

- Refinamiento visual de la interfaz y de sus puntos de ruptura para escritorio y móvil.
- Manejo seguro de `localStorage`: si está bloqueado o contiene JSON inválido, la aplicación utiliza valores predeterminados en lugar de bloquear el inicio.
- Detección mejorada de iPadOS, que puede identificarse como macOS en el agente de usuario.
- La rotación de SKYHOP adapta las coordenadas del pájaro y los obstáculos al nuevo lienzo.
- El callback de fin de partida utiliza siempre la función más reciente, evitando capturar una referencia antigua.
- Los rankings de inicio muestran puntos NEXORA normalizados, no puntuaciones brutas de juegos diferentes; los empates reciben la misma puntuación y comparten posición.
- Los juegos sin motor integrado aparecen como «Próximamente» y no abren SKYHOP por error.
- Se añadieron mensajes de error y validaciones básicas a varias operaciones de autenticación, votos, comentarios y puntuaciones.
- Se corrigió la descripción técnica del README para que coincida con las comprobaciones reales.

## Comprobaciones ejecutadas

- Sintaxis TS/TSX de los archivos principales: correcta mediante el transpilador TypeScript disponible.
- Comprobación estática adicional con declaraciones temporales para las dependencias externas: correcta. No sustituye al chequeo con los tipos reales de React y Supabase.
- Sintaxis CSS: 0 errores de análisis; llaves equilibradas.
- `package.json` y `package-lock.json`: JSON válido.
- `index.html`: estructura HTML analizable.
- Recursos locales referenciados: los recursos de SKYHOP y el marcador de NEXORA están presentes.

## Comprobaciones que no se han podido completar

- `npm run build`: bloqueado porque el entorno no tiene instaladas las dependencias completas. `npm ci` no pudo descargar paquetes del registro de npm por un error de resolución DNS (`EAI_AGAIN`).
- No se ha conectado ni modificado el proyecto Supabase real. La presencia de migraciones en el repositorio no confirma que estén aplicadas.
- No se han ejecutado pruebas de navegador real en iPhone, Android o escritorio.
- No se ha publicado ningún cambio en GitHub Pages.

## Revisión necesaria antes de publicar

1. Ejecutar `npm ci` y `npm run build` en GitHub Actions o en un equipo con acceso al registro de npm.
2. Verificar en Supabase que las tres migraciones existentes estén aplicadas y probar con cuentas de prueba las operaciones protegidas por RLS.
3. Probar SKYHOP en orientación vertical y horizontal, pausa, reinicio, pantalla completa y envío de puntuación.
4. Confirmar navegación, formularios, rankings, comentarios y votos en Safari iOS, Chrome Android y escritorio.

## Límite funcional actual

SKYHOP es el único motor de juego integrado. El panel puede registrar metadatos de otros títulos, pero estos se mantienen como próximos hasta que se desarrolle e integre su motor específico. Esto evita que una ficha de otro juego ejecute accidentalmente SKYHOP.


## Cambios añadidos en esta revisión
- Portada reorganizada: no presenta SKYHOP como destacado; solo muestra actualizaciones de juegos de los últimos 30 días y el nuevo NEXORA MERGE.
- Nuevo juego NEXORA MERGE: puzzle 4x4 offline con controles de teclado/táctiles y récord local.
- Añadido manifiesto PWA y service worker para cachear app shell y recursos estáticos después de la primera visita online.
- Pendiente: `npm ci` no pudo finalizar en el entorno de trabajo por timeout de red. Es obligatorio ejecutar `npm ci && npm run build` antes de desplegar.
- Pendiente: probar instalación del service worker, recarga en modo avión y juego en dispositivos reales.


## Entrega V1.2.5 — cambios sobre el ZIP `main` recibido

- `package.json`: versión de plataforma incrementada a 1.2.5.
- `package-lock.json`: versión raíz sincronizada a 1.2.5; dependencias sin cambios.
- `public/manifest.webmanifest`: metadato de versión 1.2.5.
- `public/sw.js`: nombre de caché incrementado a `nexora-shell-v1-2-5`; se conserva la estrategia previa de precache de HTML, bundle, CSS y fuentes.
- `src/App.tsx`: versión de plataforma centralizada en 1.2.5, visible en About y en Actualizaciones; se mantiene el historial de juegos procedente de Supabase sin fabricar registros de juegos.
- `src/NexoraMerge.tsx`: control de pantalla completa nativa con fallback pseudo-fullscreen CSS; MERGE sigue siendo local, sin pausa artificial, votos, comentarios ni ranking global.
- `src/styles.css`: reglas de estabilidad para orientación horizontal, contención del desplazamiento lateral, safe areas y pseudo-fullscreen de MERGE; se conserva el bloqueo de gestos de zoom mediante `touch-action:manipulation`.

### Reglas fijas preservadas por inspección estática

- `index.html` conserva `maximum-scale=1,user-scalable=no` y `viewport-fit=cover`.
- `src/styles.css` conserva pseudo-fullscreen de SKYHOP y añade pseudo-fullscreen para MERGE.
- SKYHOP continúa abriendo su escena de juego; no se añade una portada previa.
- El banner offline conserva el texto `Sin conexión.` y solo añade el número de puntuaciones pendientes.
- `nexora-pending-scores`, `queueScore` y `syncPending` permanecen en `src/App.tsx`.
- `OFFLINE_SLUGS` mantiene SKYHOP y MERGE.
- `public/sw.js` conserva precarga de bundle JS/CSS y fuentes y cambia el identificador de caché.
- `hasGameEngine` sigue evitando que juegos sin motor abran SKYHOP.
- MERGE continúa sin votos/comentarios/ranking global.
- Home no destaca SKYHOP; novedades de juegos en Home siguen limitadas a 30 días.
- No se añaden datos falsos ni contadores inventados.
- Votos siguen usando iconos Lucide `ThumbsUp`/`ThumbsDown`.
- Estados de backend siguen usando estados reales y fallback temporal legible.
- No se modifica ningún archivo de SONORA.

### Pruebas

- Inspección estática de reglas y recursos: realizada.
- Validación JSON de package/lock/manifest: realizada.
- Compilación TypeScript/Vite: sin probar en este entorno (dependencias no instaladas; requiere `npm ci`).
- Pruebas reales de navegador, rotación y pantalla completa en dispositivos: sin probar.
