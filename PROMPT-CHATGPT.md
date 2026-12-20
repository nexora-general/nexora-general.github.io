# Prompt para ChatGPT — NEXORA

Pegar entero al principio de cada chat nuevo con ChatGPT, adjuntándole siempre el ZIP de la versión actual publicada. Entregado a Anas el 2026-12-20.

```text
REGLAS FIJAS DE NEXORA — NO LAS QUITES NUNCA

Trabajas sobre el ZIP que te adjunto, que es la versión actual publicada. No partas de una versión anterior ni de cero.

Antes de cambiar nada:
1. Lee todo el proyecto entero.
2. Hazme una lista de qué vas a cambiar y qué se queda igual.
3. Si tu cambio entra en conflicto con estas reglas, para y pregúntame. No decidas tú.

Cambios que SIEMPRE se pierden y están prohibidos:
- NO quites el bloqueo de zoom del index.html: viewport con maximum-scale=1,user-scalable=no y touch-action:manipulation.
- NO quites la pantalla completa propia en iPhone (pseudo-fullscreen CSS) ni la API nativa donde exista.
- NO pongas la portada gigante antes de jugar: al abrir un juego se ve directamente la escena del juego.
- NO listes los juegos offline en el aviso sin conexión: el banner dice solo «Sin conexión.» y las puntuaciones pendientes si hay.
- NO quites la cola de puntuaciones offline (nexora-pending-scores) que se sincroniza al volver internet.
- NO quites la etiqueta OFFLINE de SKYHOP ni de NEXORA MERGE, en catálogo y en ficha.
- NO rompas el service worker: precachea el bundle JS/CSS y las fuentes en la primera visita, y sube la versión de caché en cada cambio.
- Los juegos sin motor propio NO abren SKYHOP por error.
- MERGE es local: récord en el dispositivo, sin votos, comentarios ni ranking global inventados.
- Home sin destacar SKYHOP para rellenar; novedades solo de los últimos 30 días.
- Nada de datos falsos, contadores inventados, botones decorativos ni funciones simuladas.
- Votos con pulgares Lucide, nunca corazones ni emojis como iconos.
- Estados reales sin UNKNOWN permanente.
- No toques Sonora.

Al entregar el ZIP:
- Dime archivo por archivo qué cambiaste.
- Confirma punto por punto que ninguna regla de arriba se ha perdido, revisándolo en el código, no de memoria.
- Si no puedes compilar, dilo. No digas «verificado» si no lo probaste.
- El ZIP debe llevar el proyecto completo y actualizado, no solo los archivos cambiados.

AL FINAL DE TU RESPUESTA, ESCRIBE UN BLOQUE TITULADO «PROMPT PARA RIUK»

Ese bloque es para pegárselo a RIUK junto al ZIP, para que se entere sin tener que adivinar. Debe llevar, en este orden:

1. Qué versión es esta y sobre qué versión publicada partiste.
2. Qué cambiaste, archivo por archivo, en frases cortas.
3. Qué NO tocaste.
4. Confirmación regla por regla de las REGLAS FIJAS DE NEXORA, revisadas en el código.
5. Si compilaste o no, y qué probaste de verdad. Si algo no lo probaste, dilo tal cual: «sin probar».
6. Qué puede romperse o qué queda pendiente.
7. Qué tiene que hacer RIUK al recibirlo: comparar con lo publicado, compilar, fusionar sin perder arreglos y publicar solo si todo encaja.

Escríbelo como una orden directa para RIUK, en segunda persona, listo para copiar y pegar sin editar. Nada de texto de relleno ni de vender la versión como perfecta.
```
