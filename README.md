# NEXORA V2.0.0

Plataforma web independiente de videojuegos. Base: NEXORA V1.2.5. Presupuesto 0 €: GitHub Free, Cloudflare Pages Free y Supabase Free, sin dominio comprado ni tarjeta.

Juegos actuales: SKYHOP (Supabase, récords por juego) y NEXORA MERGE (local, récord en el dispositivo, sin ranking global). Un juego sin motor integrado aparece como «Próximamente» y nunca abre SKYHOP por error.

## Desarrollo y compilación

```bash
npm ci
cp .env.example .env
npm run dev
npm run build
```

`npm run build` ejecuta antes `prebuild`, que genera `public/catalog.json`. Sin variables públicas usa un fallback honesto con SKYHOP y MERGE y no rompe la compilación.

## Catálogo estático

`scripts/generate-catalog.mjs` genera `public/catalog.json` solo con datos públicos, usando únicamente `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` si están en el entorno. Nunca claves secretas ni `service_role`. La app carga `/catalog.json` al arrancar como fuente inicial/fallback y Supabase sigue siendo la fuente viva de cuentas, me gusta y récords. Generación manual: `npm run catalog`.

## Supabase

Configura `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` con la URL del proyecto y la clave pública publishable. Nunca pongas claves secretas ni la contraseña de la base de datos en el frontend o el repositorio. Las migraciones de `supabase/migrations/` documentan el esquema; su presencia en el repo no confirma que estén aplicadas en producción.

## Despliegue

No publicar hasta completar pruebas y autorización. GitHub Pages sigue publicado en V1.2.5 como respaldo y origen de la PWA instalada.

- GitHub Actions (`.github/workflows/deploy.yml`): genera el catálogo antes de compilar solo con variables públicas `VITE_*` y publica `dist` en GitHub Pages al hacer push a `main`.
- Cloudflare Pages Free en paralelo: conectar el repositorio sin tarjeta, comando `npm run build`, salida `dist`, variables públicas `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`. Las rutas SPA se sirven con `public/_redirects` y las cabeceras de seguridad/CSP mínima con `public/_headers`.

## Reglas que se conservan

Bloqueo de zoom, pantalla completa iPhone, escena directa al jugar, banner «Sin conexión.» sin listar juegos, cola offline `nexora-pending-scores`, etiquetas OFFLINE en SKYHOP y MERGE, service worker con precarga y caché versionada, MERGE local, sin datos falsos y SONORA sin tocar.

## Pruebas

Ver `QA-REPORT.md`: pruebas reales ejecutadas y pendientes marcados «sin probar» (iPhone, Android, modo avión, Safari y Cloudflare Pages).
