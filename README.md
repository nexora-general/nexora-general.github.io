# NEXORA V1.2

Plataforma web independiente de videojuegos. El catálogo inicial incluye **SKYHOP**. La interfaz permite administrar otros títulos, pero un juego nuevo no se puede lanzar hasta que su motor esté integrado en el cliente.

## Desarrollo

```bash
npm ci
cp .env.example .env
npm run dev
```

Para compilar y comprobar TypeScript:

```bash
npm run build
```

## Supabase

Proyecto configurado en `https://gerfnntzqeohzpzeatcy.supabase.co`.

1. Ejecuta las migraciones de `supabase/migrations/` en orden en el SQL Editor o con Supabase CLI.
2. Configura `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` con la URL del proyecto y la clave pública publishable/anon.
3. Nunca pongas `service_role`, claves secretas ni la contraseña de la base de datos en el frontend o en el repositorio.
4. Crea una cuenta desde la web y añade su UUID a `admin_roles` desde Supabase para habilitar NEXORA ADMIN.
5. En GitHub, crea las variables de repositorio `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` para el flujo de despliegue.

Las migraciones crean perfiles, roles de administración, juegos, votos, comentarios, denuncias, publicaciones, incidencias, RLS, Realtime y el sistema de puntuaciones. La RPC `submit_game_score` valida la sesión, el rango permitido, el estado del juego y la frecuencia de envío. La vista `game_leaderboard` devuelve la mejor puntuación de cada usuario por juego.

**Importante:** tener las migraciones en este repositorio no significa que ya estén aplicadas en el proyecto Supabase. Hay que comprobarlo en el panel de Supabase.

## Despliegue

GitHub Actions compila React + TypeScript + Vite y publica `dist` en GitHub Pages al hacer push a `main` o iniciar manualmente el workflow.

## Alcance actual de V1.2

- Rediseño visual oscuro con acentos violeta y lima, jerarquía tipográfica y componentes coherentes.
- Inicio reorganizado con juego destacado, actividad, rankings normalizados y estado.
- Tarjetas, fichas, comentarios, rankings, administración y páginas internas refinadas.
- Navegación móvil inferior y panel MORE adaptados a pantallas pequeñas y zonas seguras de iOS.
- SKYHOP mantiene controles de teclado, ratón y pantalla táctil; el cambio de orientación adapta las coordenadas del juego.
- Los juegos sin motor integrado aparecen como próximos y no lanzan SKYHOP por error.
- Los rankings globales muestran puntos NEXORA normalizados, no suman puntuaciones brutas de juegos diferentes.
- El estado del backend comprueba las consultas a `games` y `game_leaderboard`; no representa una comprobación completa de todos los servicios de Supabase.
- El almacenamiento local tolera datos corruptos o bloqueados por el navegador. El zoom del navegador no se deshabilita.
- Los juegos sin portada propia usan un marcador neutral, no reutilizan el arte de SKYHOP.

## Comprobaciones pendientes antes de publicar

- Ejecutar `npm ci` y `npm run build` en un entorno con acceso al registro de npm.
- Verificar las migraciones en el proyecto Supabase y probar login, RLS, comentarios, votos y envío de puntuaciones con cuentas de prueba.
- Probar la interfaz en iPhone, Android y escritorio; una compilación correcta no sustituye las pruebas reales en dispositivos.
