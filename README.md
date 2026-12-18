# NEXORA V1.1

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
