# NEXORA V1.2

Plataforma web independiente de videojuegos. Catálogo inicial: solo **SKYHOP**.

## Desarrollo
```bash
npm install
cp .env.example .env
npm run dev
```

## Supabase
Proyecto: `https://gerfnntzqeohzpzeatcy.supabase.co` (Fráncfort).

1. Ejecuta las migraciones de `supabase/migrations/` en orden en SQL Editor o con Supabase CLI. La V1.1 endurece comentarios/moderación sin borrar datos.
2. Copia la clave **publishable/anon pública** en `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. Nunca pongas `service_role` ni la contraseña de la base de datos en el frontend o repo.
4. Crea tu cuenta en la web y añade tu UUID a `admin_roles` desde Supabase para activar NEXORA ADMIN.
5. En GitHub, crea variables de repositorio `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`.

La migración crea perfiles, roles admin, juegos, votos únicos, comentarios con edición protegida de 5 minutos por hora del servidor, denuncias, releases, incidencias, RLS y Realtime.

## Despliegue
GitHub Actions compila React + TypeScript + Vite y despliega en GitHub Pages al hacer push a `main`.

## V1.2
- Rankings: ejecutar `supabase/migrations/20261218020000_nexora_v1_2_rankings_status.sql` tras las anteriores. Crea `game_scores`, vista `game_leaderboard` (mejor marca por usuario/juego) y RPC `submit_game_score` validada (login, rango 0–10000, juego jugable, límite 20/min y antiduplicado); sin inserción directa desde el cliente.
- Puntos NEXORA globales: 1000 al primer puesto de cada juego y escala lineal por percentil hasta 0; se suman entre juegos.
- Estados: comprobación real de Supabase (Auth health + consulta a `games`) con CHECKING/OPERATIVO/DEGRADADO/OFFLINE; sin UNKNOWN permanente.
- iOS: viewport sin zoom y `touch-action:manipulation`; la barra accesoria del teclado de Safari (tick/flechas) la controla iOS y no puede ocultarse desde una web estándar sin APIs privadas.
